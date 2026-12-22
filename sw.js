/* Service Worker — أداة التداول الشرعية (PWA)
 * يخزّن هيكل التطبيق وملفاته للعمل دون اتصال. استراتيجية تحديث آمنة:
 * كاش مرقّم النسخة — عند تغيّر النسخة تُحذف الكاشات القديمة كاملة.
 */
"use strict";
var CACHE_NAME = "sharia-trading-v21";
var PRECACHE = [
  "./",
  "./index.html",
  "./landing.html", "./landing-en.html",
  "./logic.js",
  "./auto-engine.js",
  "./funds.js",
  "./market-data.js",
  "./chart-data.js",
  "./news-data.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-32.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE_NAME ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && new URL(req.url).origin === self.location.origin) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        if (req.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      });
    })
  );
});
