/* Kadai Tracker — cloud sync (v18+).
 *
 * When FIREBASE_CONFIG is null this file does NOTHING on the network: no script is loaded, no request is made, the app is
 * 100 % offline (phone storage + JSON backup).
 *
 * Design: one Firestore document per entry under shops/{shopId}/..., updatedAt + tombstones, owner = Google sign-in,
 * worker = anonymous sign-in + 8-char shop invite code, members/{uid} roles, local queue "kadai-sync-queue-v1".
 * Rules: source/firestore.rules.
 */
(function (root) {
  "use strict";

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyBLyDek_2RTpLLQcQVY-QHAd1L7yIq6j00",
    authDomain: "kadai-tracker.firebaseapp.com",
    projectId: "kadai-tracker",
    storageBucket: "kadai-tracker.firebasestorage.app",
    messagingSenderId: "451692698260",
    appId: "1:451692698260:web:3cea2adc8e67a9e0b33281"
  };

  var SDK_VERSION = "10.14.1";
  var SDK_BASE = "https://www.gstatic.com/firebasejs/" + SDK_VERSION + "/";
  var QUEUE_KEY = "kadai-sync-queue-v1";
  var META_KEY = "kadai-cloud-meta-v1";
  var DAY_MS = 86400000;
  var CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0 O 1 I L

  // ---------- pure helpers ----------
  function ts(v) {
    if (typeof v === "number" && isFinite(v)) return v;
    var n = Date.parse(v || "");
    return isNaN(n) ? 0 : n;
  }
  /** Version stamp of a record: updatedAt, else deletedAt, else createdAt. */
  function stamp(r) {
    if (!r) return 0;
    return Math.max(ts(r.updatedAt), ts(r.deletedAt), 0) || ts(r.createdAt);
  }
  function isTomb(r) { return !!(r && r.deleted); }

  /** The newer record wins. Equal stamps: a tombstone beats a live copy (a delete is never silently undone). */
  function mergeRecord(mine, theirs) {
    if (!mine) return theirs || null;
    if (!theirs) return mine;
    var a = stamp(mine); var b = stamp(theirs);
    if (b > a) return theirs;
    if (b === a && isTomb(theirs) && !isTomb(mine)) return theirs;
    return mine;
  }
  /** Merge two lists of {id,...} records. Order: mine first, then new ids from theirs. */
  function mergeLists(mine, theirs) {
    var map = {}; var order = [];
    (Array.isArray(mine) ? mine : []).forEach(function (r) { if (r && r.id != null) { map[r.id] = r; order.push(r.id); } });
    (Array.isArray(theirs) ? theirs : []).forEach(function (r) {
      if (!r || r.id == null) return;
      if (map[r.id]) map[r.id] = mergeRecord(map[r.id], r);
      else { map[r.id] = r; order.push(r.id); }
    });
    return order.map(function (id) { return map[id]; });
  }
  /** Drop tombstones older than `days` (default 60). */
  function purgeTombs(list, now, days) {
    var limit = (now == null ? Date.now() : now) - (days == null ? 60 : days) * DAY_MS;
    return (Array.isArray(list) ? list : []).filter(function (r) { return !(isTomb(r) && stamp(r) < limit); });
  }

  // ---------- local queue (kadai-sync-queue-v1) ----------
  function makeOp(kind, id, data, now) {
    return { id: kind + "/" + id, kind: kind, docId: String(id), at: now == null ? Date.now() : now, data: data || null };
  }
  /** Add an op; one pending op per document: the newest stamp wins (a tombstone op is never replaced by an older live op). */
  function queueAdd(queue, op) {
    var q = Array.isArray(queue) ? queue.slice() : [];
    for (var i = 0; i < q.length; i++) {
      if (q[i].id === op.id) {
        if (stamp(q[i].data) > stamp(op.data) || (stamp(q[i].data) === stamp(op.data) && isTomb(q[i].data) && !isTomb(op.data))) return q;
        q[i] = op; return q;
      }
    }
    q.push(op);
    return q;
  }
  /** Remove ops that were sent. An op that changed after it was sent (newer `at`) stays queued. */
  function queueDone(queue, sent) {
    var done = {};
    (sent || []).forEach(function (o) { done[o.id] = o.at; });
    return (Array.isArray(queue) ? queue : []).filter(function (o) { return !(o.id in done && o.at <= done[o.id]); });
  }
  /** Ops needed to go from `prev` to `next` entry lists (new id, changed stamp, or newly deleted). */
  function diffOps(kind, prev, next, now) {
    var before = {};
    (Array.isArray(prev) ? prev : []).forEach(function (r) { if (r && r.id != null) before[r.id] = r; });
    var ops = [];
    (Array.isArray(next) ? next : []).forEach(function (r) {
      if (!r || r.id == null) return;
      var p = before[r.id];
      if (!p || stamp(p) !== stamp(r) || isTomb(p) !== isTomb(r) || JSON.stringify(p) !== JSON.stringify(r)) ops.push(makeOp(kind, r.id, r, now));
    });
    return ops;
  }
  function queueLoad(storage) {
    try { var v = JSON.parse(storage.getItem(QUEUE_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function queueSave(storage, q) {
    try { storage.setItem(QUEUE_KEY, JSON.stringify(q)); return true; } catch (e) { return false; }
  }
  function metaLoad(storage) {
    try { var v = JSON.parse((storage || root.localStorage).getItem(META_KEY) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; }
  }
  function metaSave(storage, m) {
    try { (storage || root.localStorage).setItem(META_KEY, JSON.stringify(m || {})); return true; } catch (e) { return false; }
  }

  // ---------- roles ----------
  /** May this role do `action` ("create" | "edit" | "delete") on an entry created at `createdAtMs`? Mirrors firestore.rules. */
  function canWrite(role, action, createdAtMs, now) {
    if (role === "owner") return true;
    if (role !== "worker") return false;
    if (action === "create") return true;
    var age = (now == null ? Date.now() : now) - (Number(createdAtMs) || 0);
    return age >= 0 && age < DAY_MS; // a worker may fix only entries made in the last 24 h
  }
  function makeShopCode(rand) {
    var r = typeof rand === "function" ? rand : Math.random;
    var s = "";
    for (var i = 0; i < 8; i++) s += CODE_CHARS.charAt(Math.floor(r() * CODE_CHARS.length) % CODE_CHARS.length);
    return s;
  }
  function normCode(s) { return String(s == null ? "" : s).toUpperCase().replace(/[\s-]/g, ""); }
  function validShopCode(s) {
    var c = normCode(s);
    if (c.length !== 8) return false;
    for (var i = 0; i < 8; i++) if (CODE_CHARS.indexOf(c.charAt(i)) < 0) return false;
    return true;
  }
  /** Entry -> Firestore doc fields (id is the document id). */
  function toDoc(entry, uid, now) {
    var d = {}; for (var k in entry) if (Object.prototype.hasOwnProperty.call(entry, k) && k !== "id") d[k] = entry[k];
    d.updatedBy = uid || null;
    if (d.updatedAt == null) d.updatedAt = new Date(now == null ? Date.now() : now).toISOString();
    if (d.createdAtMs == null) d.createdAtMs = ts(d.createdAt) || ts(d.updatedAt) || (now == null ? Date.now() : now);
    return d;
  }
  function fromDoc(id, d) {
    var e = {}; for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k !== "updatedBy" && k !== "createdAtMs") e[k] = d[k];
    e.id = id;
    return e;
  }

  // ---------- status ----------
  var S = {
    state: "off", user: null, email: null, role: null, shopId: null, inviteCode: null,
    sdk: null, error: null, unsubs: [], onRemote: null, onStatus: null, storage: null, shopName: "Kadai Tracker"
  };
  function notifyStatus() { if (typeof S.onStatus === "function") { try { S.onStatus(status()); } catch (e) { /* ignore */ } } }
  function enabled() { return !!FIREBASE_CONFIG && S.state !== "error"; }
  function configured(cfg) { return !!(cfg && typeof cfg === "object" && cfg.apiKey && cfg.projectId && cfg.appId); }
  /** off = no config | loading | signedout | ready | offline | error */
  function status() {
    return {
      state: S.state, role: S.role, shopId: S.shopId, inviteCode: S.inviteCode,
      email: S.email, configured: configured(FIREBASE_CONFIG), error: S.error
    };
  }
  function stopSubs() {
    while (S.unsubs.length) {
      var u = S.unsubs.pop();
      try { if (typeof u === "function") u(); } catch (e) { /* ignore */ }
    }
  }

  function startListeners() {
    stopSubs();
    if (!S.sdk || !S.shopId) return;
    var fs = S.sdk.fs;
    var entriesCol = fs.collection(S.sdk.db, "shops", S.shopId, "entries");
    var unsubEntries = fs.onSnapshot(entriesCol, function (snap) {
      var list = [];
      snap.forEach(function (docSnap) { list.push(fromDoc(docSnap.id, docSnap.data())); });
      if (S.state === "offline") { S.state = "ready"; notifyStatus(); }
      if (typeof S.onRemote === "function") S.onRemote({ entries: list });
    }, function (err) {
      S.error = String(err && err.message || err);
      S.state = "offline";
      notifyStatus();
    });
    var setRef = fs.doc(S.sdk.db, "shops", S.shopId, "settings", "main");
    var unsubSet = fs.onSnapshot(setRef, function (docSnap) {
      if (docSnap.exists() && typeof S.onRemote === "function") S.onRemote({ settings: docSnap.data() });
    }, function () { /* optional */ });
    S.unsubs.push(unsubEntries, unsubSet);
  }

  function ensureOwnerShop(user) {
    if (!S.sdk || !user) return Promise.resolve(status());
    var fs = S.sdk.fs;
    var uid = user.uid;
    var meta = metaLoad(S.storage);
    var shopId = (meta.role === "owner" && meta.shopId) ? meta.shopId : uid;
    var shopRef = fs.doc(S.sdk.db, "shops", shopId);
    var memRef = fs.doc(S.sdk.db, "shops", shopId, "members", uid);
    // Do NOT read shops/{uid} before membership exists (rules are members-only).
    // Check members/{uid} first: if already a member it succeeds; if permission-denied, create shop then owner member.
    return fs.getDoc(memRef).then(function (msnap) {
      if (msnap.exists()) return true;
      return false;
    }).catch(function () {
      return false;
    }).then(function (hasMember) {
      if (hasMember) return;
      return fs.setDoc(shopRef, {
        ownerUid: uid,
        name: S.shopName || "Kadai Tracker",
        createdAt: new Date().toISOString()
      }).catch(function () {
        // Shop may already exist from another device — proceed to create/verify member doc
      }).then(function () {
        return fs.setDoc(memRef, {
          role: "owner",
          email: user.email || null,
          joinedAt: new Date().toISOString()
        });
      });
    }).then(function () {
      S.user = uid;
      S.email = user.email || null;
      S.role = "owner";
      S.shopId = shopId;
      S.error = null;
      return fs.getDoc(shopRef).then(function (ssnap) {
        if (ssnap.exists() && ssnap.data().activeInviteCode) return ssnap.data().activeInviteCode;
        return meta.inviteCode || null;
      }).catch(function () { return meta.inviteCode || null; }).then(function (code) {
        S.inviteCode = code;
        S.state = "ready";
        metaSave(S.storage, { shopId: S.shopId, role: "owner", inviteCode: S.inviteCode, email: S.email });
        startListeners();
        notifyStatus();
        return flush(S.storage).then(function () { return status(); });
      });
    }).catch(function (e) {
      S.error = String(e && e.message || e);
      S.state = "offline";
      notifyStatus();
      return status();
    });
  }

  function restoreWorkerSession(user) {
    var meta = metaLoad(S.storage);
    if (!S.sdk || !user || meta.role !== "worker" || !meta.shopId) {
      S.user = user ? user.uid : null;
      S.role = null; S.shopId = null; S.state = "signedout";
      notifyStatus();
      return Promise.resolve(status());
    }
    var fs = S.sdk.fs;
    var memRef = fs.doc(S.sdk.db, "shops", meta.shopId, "members", user.uid);
    return fs.getDoc(memRef).then(function (snap) {
      if (!snap.exists()) {
        S.role = null; S.shopId = null; S.state = "signedout";
        metaSave(S.storage, {});
        notifyStatus();
        return status();
      }
      S.user = user.uid;
      S.role = "worker";
      S.shopId = meta.shopId;
      S.inviteCode = meta.inviteCode || null;
      S.error = null;
      S.state = "ready";
      startListeners();
      notifyStatus();
      return flush(S.storage).then(function () { return status(); });
    }).catch(function (e) {
      S.error = String(e && e.message || e);
      S.state = "offline";
      notifyStatus();
      return status();
    });
  }

  // ---------- Firebase runtime ----------
  function init(opts) {
    opts = opts || {};
    if (opts.storage) S.storage = opts.storage;
    else if (!S.storage && typeof root.localStorage !== "undefined") S.storage = root.localStorage;
    if (typeof opts.onRemote === "function") S.onRemote = opts.onRemote;
    if (typeof opts.onStatus === "function") S.onStatus = opts.onStatus;
    if (opts.shopName) S.shopName = opts.shopName;

    var cfg = opts.config !== undefined ? opts.config : FIREBASE_CONFIG;
    if (!configured(cfg)) { S.state = "off"; notifyStatus(); return Promise.resolve(status()); } // zero network when unconfigured
    S.state = "loading";
    notifyStatus();
    var load = opts.importer || function (u) { return import(u); };
    return Promise.all([load(SDK_BASE + "firebase-app.js"), load(SDK_BASE + "firebase-auth.js"), load(SDK_BASE + "firebase-firestore.js")])
      .then(function (m) {
        var app = m[0].getApps && m[0].getApps().length ? m[0].getApps()[0] : m[0].initializeApp(cfg);
        var auth = m[1].getAuth(app);
        var db;
        try {
          db = m[2].initializeFirestore(app, { localCache: m[2].persistentLocalCache({ tabManager: m[2].persistentMultipleTabManager() }) });
        } catch (e) {
          db = m[2].getFirestore(app);
        }
        S.sdk = { app: m[0], auth: m[1], fs: m[2], a: auth, db: db };
        S.state = "signedout";
        // Handle redirect result if mobile fell back to redirect
        if (typeof m[1].getRedirectResult === "function") {
          m[1].getRedirectResult(auth).catch(function () { /* handled by onAuthStateChanged */ });
        }
        if (typeof m[1].onAuthStateChanged === "function") {
          m[1].onAuthStateChanged(auth, function (user) {
            if (!user) {
              stopSubs();
              S.user = null; S.email = null; S.role = null; S.shopId = null; S.state = "signedout";
              notifyStatus();
              return;
            }
            if (user.isAnonymous) restoreWorkerSession(user);
            else ensureOwnerShop(user);
          });
        }
        notifyStatus();
        return status();
      })
      .catch(function (e) {
        S.state = "error"; S.error = String(e && e.message || e); S.sdk = null;
        notifyStatus();
        return status();
      });
  }

  function signInOwner() {
    if (!S.sdk) return Promise.resolve(status());
    var A = S.sdk.auth;
    var provider = new A.GoogleAuthProvider();
    return A.signInWithPopup(S.sdk.a, provider)
      .then(function (cred) { return ensureOwnerShop(cred && cred.user); })
      .catch(function (e) {
        var code = e && e.code ? String(e.code) : "";
        if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
          return A.signInWithRedirect(S.sdk.a, provider).then(function () { return status(); });
        }
        S.error = String(e && e.message || e);
        notifyStatus();
        return status();
      });
  }

  function createInvite() {
    if (!S.sdk || S.state !== "ready" || S.role !== "owner" || !S.shopId) return Promise.resolve(null);
    var fs = S.sdk.fs;
    var shopRef = fs.doc(S.sdk.db, "shops", S.shopId);
    var code = makeShopCode();
    return fs.getDoc(shopRef).then(function (snap) {
      return snap.exists() && snap.data().activeInviteCode ? snap.data().activeInviteCode : null;
    }).catch(function () { return null; }).then(function (serverOld) {
      var toRevoke = [];
      if (S.inviteCode && S.inviteCode !== code) toRevoke.push(S.inviteCode);
      if (serverOld && serverOld !== code && toRevoke.indexOf(serverOld) < 0) toRevoke.push(serverOld);
      return Promise.all(toRevoke.map(function (old) {
        return fs.setDoc(fs.doc(S.sdk.db, "invites", old), {
          shopId: S.shopId, active: false, revokedAt: new Date().toISOString()
        }, { merge: true }).catch(function () {});
      }));
    }).then(function () {
      return fs.setDoc(fs.doc(S.sdk.db, "invites", code), {
        shopId: S.shopId, active: true, createdAt: new Date().toISOString()
      });
    }).then(function () {
      return fs.setDoc(shopRef, { activeInviteCode: code }, { merge: true });
    }).then(function () {
      S.inviteCode = code;
      metaSave(S.storage, { shopId: S.shopId, role: "owner", inviteCode: code, email: S.email });
      notifyStatus();
      return code;
    }).catch(function (e) {
      S.error = String(e && e.message || e);
      notifyStatus();
      return null;
    });
  }

  function joinAsWorker(code) {
    var clean = normCode(code);
    if (!S.sdk || !validShopCode(clean)) return Promise.resolve(status());
    var fs = S.sdk.fs;
    S.state = "loading"; S.error = null; notifyStatus();
    return S.sdk.auth.signInAnonymously(S.sdk.a).then(function (cred) {
      var user = cred && cred.user;
      if (!user) throw new Error("Anonymous sign-in failed");
      return fs.getDoc(fs.doc(S.sdk.db, "invites", clean)).then(function (invSnap) {
        if (!invSnap.exists() || invSnap.data().active !== true) {
          throw new Error("Invalid or expired shop code");
        }
        var shopId = invSnap.data().shopId;
        var memRef = fs.doc(S.sdk.db, "shops", shopId, "members", user.uid);
        return fs.setDoc(memRef, {
          role: "worker", inviteCode: clean, joinedAt: new Date().toISOString()
        }).then(function () {
          S.user = user.uid;
          S.role = "worker";
          S.shopId = shopId;
          S.inviteCode = clean;
          S.state = "ready";
          metaSave(S.storage, { shopId: shopId, role: "worker", inviteCode: clean, email: null });
          startListeners();
          notifyStatus();
          return flush(S.storage).then(function () { return status(); });
        });
      });
    }).catch(function (e) {
      S.error = String(e && e.message || e);
      S.state = "signedout";
      notifyStatus();
      return status();
    });
  }

  /** Send queued ops (setDoc, one document per entry). Failed ops stay in the queue. */
  function flush(storage) {
    var st = storage || S.storage;
    if (!S.sdk || S.state !== "ready" || !S.shopId || !S.user || !st) return Promise.resolve({ sent: 0 });
    var q = queueLoad(st);
    if (!q.length) return Promise.resolve({ sent: 0 });
    var sent = [];
    var hadPermErr = false;
    var fs = S.sdk.fs;
    var ALLOWED = { settings: "settings", entries: "entries", stock: "stock", stockMoves: "stockMoves", staff: "staff", wages: "wages", snapshots: "snapshots" };
    return q.reduce(function (p, op) {
      return p.then(function () {
        if (S.state !== "ready" || !S.user) return;
        var col = ALLOWED[op.kind];
        if (!col) { sent.push(op); return; }
        var ref = fs.doc(S.sdk.db, "shops", S.shopId, col, op.docId);
        var docData = toDoc(Object.assign({}, op.data), S.user);
        var prep = Promise.resolve();
        if (S.role === "worker" && col === "entries") {
          // On update: preserve the server's exact createdAtMs (rules forbid changing it).
          // On create: if queued offline > 4 min ago, stamp createdAtMs to upload time so the 5-min create window allows syncing.
          prep = fs.getDoc(ref).then(function (snap) {
            if (snap.exists() && snap.data() && typeof snap.data().createdAtMs === "number") {
              docData.createdAtMs = snap.data().createdAtMs;
            } else if (!snap.exists() && Date.now() - Number(docData.createdAtMs || 0) > 240000) {
              docData.createdAtMs = Date.now();
            }
          }).catch(function () {
            // If offline/unreadable, keep original createdAtMs
          });
        }
        return prep.then(function () {
          return fs.setDoc(ref, docData, { merge: true }).then(function () { sent.push(op); });
        });
      }).catch(function (e) {
        var code = e && e.code ? String(e.code) : "";
        S.error = String(e && e.message || e);
        if (code === "permission-denied") { hadPermErr = true; }
        else { S.state = "offline"; }
        notifyStatus();
      });
    }, Promise.resolve()).then(function () {
      if (!hadPermErr && S.state === "ready") { S.error = null; notifyStatus(); }
      queueSave(st, queueDone(queueLoad(st), sent));
      return { sent: sent.length, permissionDenied: hadPermErr };
    });
  }

  /** Strip local-only PIN / secret fields before syncing settings to Firestore. */
  function sanitizeSettings(settings) {
    var out = {};
    Object.keys(settings || {}).forEach(function (k) {
      if (/pin|passcode|secret|password/i.test(k)) return;
      out[k] = settings[k];
    });
    return out;
  }

  function pushSettings(settings) {
    if (!S.sdk || S.state !== "ready" || S.role !== "owner" || !S.shopId || !settings) return Promise.resolve(false);
    var fs = S.sdk.fs;
    var ref = fs.doc(S.sdk.db, "shops", S.shopId, "settings", "main");
    var payload = sanitizeSettings(settings);
    payload.updatedBy = S.user;
    payload.updatedAt = new Date().toISOString();
    return fs.setDoc(ref, payload, { merge: true }).then(function () { return true; }).catch(function () { return false; });
  }

  function syncNow(storage) {
    if (!S.sdk || S.state !== "ready" || !S.shopId) return Promise.resolve(status());
    return flush(storage || S.storage).then(function () {
      var fs = S.sdk.fs;
      return fs.getDocs(fs.collection(S.sdk.db, "shops", S.shopId, "entries")).then(function (snap) {
        var list = [];
        snap.forEach(function (docSnap) { list.push(fromDoc(docSnap.id, docSnap.data())); });
        if (typeof S.onRemote === "function") S.onRemote({ entries: list });
        return status();
      });
    }).catch(function (e) {
      S.error = String(e && e.message || e);
      S.state = "offline";
      notifyStatus();
      return status();
    });
  }

  function signOut() {
    stopSubs();
    metaSave(S.storage, {});
    S.user = null; S.email = null; S.role = null; S.shopId = null; S.inviteCode = null; S.error = null;
    S.state = "signedout";
    notifyStatus();
    if (S.sdk && S.sdk.auth && typeof S.sdk.auth.signOut === "function") {
      return S.sdk.auth.signOut(S.sdk.a).then(function () { return status(); }).catch(function () { return status(); });
    }
    return Promise.resolve(status());
  }

  var api = {
    FIREBASE_CONFIG: FIREBASE_CONFIG, QUEUE_KEY: QUEUE_KEY, META_KEY: META_KEY, DAY_MS: DAY_MS,
    stamp: stamp, isTomb: isTomb, mergeRecord: mergeRecord, mergeLists: mergeLists, purgeTombs: purgeTombs,
    makeOp: makeOp, queueAdd: queueAdd, queueDone: queueDone, diffOps: diffOps, queueLoad: queueLoad, queueSave: queueSave,
    canWrite: canWrite, makeShopCode: makeShopCode, validShopCode: validShopCode, normCode: normCode, toDoc: toDoc, fromDoc: fromDoc,
    configured: configured, enabled: enabled, status: status, init: init, signInOwner: signInOwner,
    createInvite: createInvite, joinAsWorker: joinAsWorker, flush: flush, sanitizeSettings: sanitizeSettings, pushSettings: pushSettings, syncNow: syncNow, signOut: signOut
  };
  root.KadaiSync = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
