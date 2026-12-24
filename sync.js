/* Kadai Tracker — cloud sync scaffold (v18). OFF by default.
 *
 * While FIREBASE_CONFIG is null this file does NOTHING on the network: no script is loaded, no request is made, the app is
 * 100 % offline (phone storage + JSON backup). Settings shows "Cloud Sync: not set up yet".
 *
 * Design: /workspace/kadai-tracker-cloud-plan.md  (one Firestore document per entry under shops/{shopId}/..., updatedAt +
 * tombstones, owner = Google sign-in, worker = anonymous sign-in + shop code, members/{uid} roles, local queue
 * "kadai-sync-queue-v1"). Rules: source/firestore.rules.
 *
 * The pure parts (merge / queue / tombstone / role checks / shop code) are unit-tested in tests/run.js.
 * The Firebase calls (init / signIn / flush / pull) are a scaffold: they are written against the modular web SDK but have not
 * been run against a real project, because no Firebase project exists yet. Every one of them is wrapped so a failure can only
 * turn the status to "error"/"offline" — never break the app.
 */
(function (root) {
  "use strict";

  // ===== PASTE the Firebase web-app config object here when the project exists, e.g.
  //   { apiKey: "...", authDomain: "<project>.firebaseapp.com", projectId: "<project>", appId: "..." }
  // authorizedDomain must be exactly galla.rajalabs.in. Leave it null = cloud sync OFF, zero network requests.
  var FIREBASE_CONFIG = null;

  var SDK_VERSION = "10.14.1";
  var SDK_BASE = "https://www.gstatic.com/firebasejs/" + SDK_VERSION + "/";
  var QUEUE_KEY = "kadai-sync-queue-v1";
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
    if (d.createdAtMs == null) d.createdAtMs = ts(d.createdAt) || ts(d.updatedAt);
    return d;
  }
  function fromDoc(id, d) {
    var e = {}; for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k !== "updatedBy" && k !== "createdAtMs") e[k] = d[k];
    e.id = id;
    return e;
  }

  // ---------- status ----------
  var S = { state: "off", user: null, role: null, shopId: null, sdk: null, error: null };
  function enabled() { return !!FIREBASE_CONFIG && S.state !== "error"; }
  function configured(cfg) { return !!(cfg && typeof cfg === "object" && cfg.apiKey && cfg.projectId && cfg.appId); }
  /** off = no config (default) | loading | signedout | ready | offline | error */
  function status() { return { state: S.state, role: S.role, shopId: S.shopId, configured: configured(FIREBASE_CONFIG), error: S.error }; }

  // ---------- Firebase scaffold (only ever runs when FIREBASE_CONFIG is set) ----------
  function init(opts) {
    opts = opts || {};
    var cfg = opts.config !== undefined ? opts.config : FIREBASE_CONFIG;
    if (!configured(cfg)) { S.state = "off"; return Promise.resolve(status()); } // no SDK, no request
    S.state = "loading";
    var load = opts.importer || function (u) { return import(u); };
    return Promise.all([load(SDK_BASE + "firebase-app.js"), load(SDK_BASE + "firebase-auth.js"), load(SDK_BASE + "firebase-firestore.js")])
      .then(function (m) {
        var app = m[0].initializeApp(cfg);
        S.sdk = { app: m[0], auth: m[1], fs: m[2], a: m[1].getAuth(app), db: m[2].initializeFirestore(app, { localCache: m[2].persistentLocalCache({ tabManager: m[2].persistentMultipleTabManager() }) }) };
        S.state = "signedout";
        return status();
      })
      .catch(function (e) { S.state = "error"; S.error = String(e && e.message || e); S.sdk = null; return status(); }); // offline-safe: the app never depends on this
  }
  function signInOwner() {
    if (!S.sdk) return Promise.resolve(status());
    var A = S.sdk.auth;
    return A.signInWithRedirect(S.sdk.a, new A.GoogleAuthProvider()).then(function () { return status(); }).catch(function (e) { S.error = String(e && e.message || e); return status(); });
  }
  function joinAsWorker(code) {
    if (!S.sdk || !validShopCode(code)) return Promise.resolve(status());
    return S.sdk.auth.signInAnonymously(S.sdk.a).then(function (cred) { S.user = cred && cred.user ? cred.user.uid : null; S.role = "worker"; S.shopId = null; S.state = S.user ? "signedout" : "error"; return status(); })
      .catch(function (e) { S.error = String(e && e.message || e); S.state = "offline"; return status(); });
  }
  /** Send queued ops (setDoc, one document per entry). Failed ops stay in the queue. */
  function flush(storage) {
    if (!S.sdk || S.state !== "ready" || !S.shopId) return Promise.resolve({ sent: 0 });
    var q = queueLoad(storage); var sent = [];
    var fs = S.sdk.fs;
    var ALLOWED = { settings: "settings", entries: "entries", stock: "stock", stockMoves: "stockMoves", staff: "staff", wages: "wages", snapshots: "snapshots" };
    return q.reduce(function (p, op) {
      return p.then(function () {
        if (S.state !== "ready" || !S.user) return;
        var col = ALLOWED[op.kind];
        if (!col) { sent.push(op); return; }
        var ref = fs.doc(S.sdk.db, "shops", S.shopId, col, op.docId);
        return fs.setDoc(ref, toDoc(Object.assign({}, op.data), S.user), { merge: true }).then(function () { sent.push(op); });
      }).catch(function () { S.state = "offline"; });
    }, Promise.resolve()).then(function () { queueSave(storage, queueDone(queueLoad(storage), sent)); return { sent: sent.length }; });
  }

  var api = {
    FIREBASE_CONFIG: FIREBASE_CONFIG, QUEUE_KEY: QUEUE_KEY, DAY_MS: DAY_MS,
    stamp: stamp, isTomb: isTomb, mergeRecord: mergeRecord, mergeLists: mergeLists, purgeTombs: purgeTombs,
    makeOp: makeOp, queueAdd: queueAdd, queueDone: queueDone, diffOps: diffOps, queueLoad: queueLoad, queueSave: queueSave,
    canWrite: canWrite, makeShopCode: makeShopCode, validShopCode: validShopCode, normCode: normCode, toDoc: toDoc, fromDoc: fromDoc,
    configured: configured, enabled: enabled, status: status, init: init, signInOwner: signInOwner, joinAsWorker: joinAsWorker, flush: flush
  };
  root.KadaiSync = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
