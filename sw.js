/* Pawnstorm offline cache. Version changes with every build, so phones pick up updates. */
var VERSION = 'pawnstorm-e0efd140b43e';
var FILES = [
"./",
"./css/app.css",
"./css/mobile.css",
"./css/path.css",
"./data/lessons.json",
"./data/puzzles.json",
"./engine/COPYING.txt",
"./engine/stockfish-19-lite-single.js",
"./engine/stockfish-19-lite-single.wasm",
"./img/favicon.svg",
"./img/icon-180.png",
"./img/icon-192.png",
"./img/icon-512.png",
"./img/icon-maskable-512.png",
"./index.html",
"./js/app.js",
"./js/board.js",
"./js/bots.js",
"./js/chess.js",
"./js/engine.js",
"./js/learn.js",
"./js/openings.js",
"./js/pathui.js",
"./js/pieces.js",
"./js/play.js",
"./js/puzzles.js",
"./js/review.js",
"./js/sound.js",
"./manifest.webmanifest"
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request).catch(function () { return caches.match('./index.html'); });
  }));
});
