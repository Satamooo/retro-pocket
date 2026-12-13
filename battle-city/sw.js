/* sw.js — keeps Battle City on the phone so it plays with no internet.
   Bump VERSION whenever a game file changes, so phones fetch the new copy. */
var VERSION = "battle-city-v1";
var FILES = [
  "./", "index.html", "style.css", "data.js", "atlas_manifest.js", "sheet.js",
  "audio.js", "sprites.js", "render.js", "game.js", "pad.js", "app.js",
  "manifest.webmanifest", "icon-180.png", "icon-512.png", "img/sprites_atlas32.png"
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
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request);
  }));
});