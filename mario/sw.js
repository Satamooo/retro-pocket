/* sw.js — keeps Super Mario Bros. on the phone so it plays with no internet.
   Bump VERSION whenever a game file changes, so phones fetch the new copy. */
var VERSION = "mario-v7";
var FILES = [
  "./", "index.html", "style.css", "jsnes.min.js", "rom.js", "pad.js", "app.js",
  "manifest.webmanifest", "icon-180.png", "icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  // sw.js itself: network-first with a cache-bypassing fetch, so a new build
  // replaces the old worker on the next visit instead of sticking for 10 min.
  if (e.request.url.indexOf("sw.js") !== -1) {
    e.respondWith(fetch(e.request, { cache: "reload" }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true });
    }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request);
  }));
});