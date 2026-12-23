/* built by node build.js from sw.src.js — do not edit */
/* Kadai Tracker service worker — generated into sw.js by node build.js (do not edit sw.js).
 * Goals: the app opens with no internet, a new version always wins when online, voice is never touched.
 *  - Only same-origin GET requests for the app page (index.html / the folder URL), manifest.webmanifest and (v13) the help manual
 *    (help.html, help-core.js, help-img-<lang>.js) are handled. The help pictures are cache-first (they only change with a build).
 *    Everything else (Google speech, fonts, other origins, sw.js itself) goes straight to the network — untouched.
 *  - NETWORK-FIRST: ask the network (revalidated, never the HTTP cache); only if it fails or takes > 4 s use the copy saved last time.
 *  - The cache name carries the build id; old caches are deleted on activate, so nothing stale lives forever.
 *  - No skipWaiting on install: the page shows "Update available — tap to refresh" and then sends SKIP_WAITING.
 *  - v19: home-screen shortcuts open "./?go=voice|sale|expense": the query is ignored below, so they get the same cached page offline.
 *  - v18: cloud sync (Firebase: firestore / identitytoolkit / securetoken / gstatic) is cross-origin, so it is NEVER intercepted here.
 */
"use strict";
const BUILD = "6dc8b429";
const CACHE = "kadai-" + BUILD;
const SCOPE = self.registration.scope;               // e.g. https://user.github.io/
const INDEX = new URL("index.html", SCOPE).href;
const MANIFEST = new URL("manifest.webmanifest", SCOPE).href;
const NETWORK_TIMEOUT_MS = 4000;
const HELP_FILES = ["help.html", "help-core.js", "help-img-ta.js", "help-img-en.js", "help-img-hi.js", "help-img-mr.js"].map((f) => new URL(f, SCOPE).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all([INDEX, MANIFEST].map((u) =>
        fetch(new Request(u, { cache: "reload" })).then((r) => (r.ok ? cache.put(u, r) : null))
      ).concat(HELP_FILES.map((u) =>
        // the manual is a bonus: if one file cannot be fetched now, install still succeeds
        fetch(new Request(u, { cache: "reload" })).then((r) => (r.ok ? cache.put(u, r) : null)).catch(() => null)
      )))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf("kadai-") === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function cacheKeyFor(request) {
  const url = new URL(request.url);
  if (url.origin !== new URL(SCOPE).origin) return null;
  if (request.method !== "GET") return null;
  if (url.href.indexOf(SCOPE) !== 0) return null;
  const rel = url.pathname.slice(new URL(SCOPE).pathname.length);
  if (rel === "" || rel === "index.html") return INDEX;
  if (rel === "manifest.webmanifest") return MANIFEST;
  if (rel === "help.html" || rel === "help-core.js" || /^help-img-(ta|en|hi|mr)\.js$/.test(rel)) return new URL(rel, SCOPE).href;
  return null;
}

function networkFirst(event, key) {
  const network = fetch(new Request(key, { cache: "no-cache" })).then((resp) => {
    if (resp && resp.ok) {
      const copy = resp.clone();
      const saved = caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
      try { event.waitUntil(saved); } catch (e) { /* event already finished: the copy is still saved */ }
    }
    return resp;
  });
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NETWORK_TIMEOUT_MS));
  return Promise.race([network.catch(() => null), timeout]).then((resp) => {
    if (resp && resp.ok) return resp;
    return caches.match(key).then((hit) => {
      if (hit) return hit;
      // nothing saved yet: wait for the real network answer (or fail normally)
      return network.catch(() => Response.error());
    });
  });
}

function cacheFirst(event, key) {
  return caches.match(key).then((hit) => hit || networkFirst(event, key));
}

self.addEventListener("fetch", (event) => {
  const key = cacheKeyFor(event.request);
  if (!key) return;                                   // not ours → browser handles it normally
  if (/\/help-img-(ta|en|hi|mr)\.js$/.test(key)) { event.respondWith(cacheFirst(event, key)); return; }
  event.respondWith(networkFirst(event, key));
});
