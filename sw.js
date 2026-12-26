/* Service Worker — تحرّي تريدنج (PWA) v37 — عدّاد قياس معطّل حتى توكن المالك + إنجليزي وصفحتا خصوصية/شروط إنجليزية (محلي بلا نشر)
 * إصلاح جذري للكاش (2026-12-22): النسخ القديمة كانت cache-first فالهاتف ظل على
 * index.html القديمة رغم نشر نسخة أحدث. الآن:
 * - التنقل وHTML: شبكة-أولًا دائمًا (تتجاوز كاش HTTP)، والكاش رجوعٌ دون اتصال فقط.
 * - التهيئة المسبقة precache بطلبات cache:"reload" تتجاوز كاش HTTP.
 * - بقية ملفات نفس الأصل: كاش مع تحديث خلفي (stale-while-revalidate).
 * - عند التفعيل تُحذف كل الكاشات القديمة ويُستلم التحكم فورًا.
 * لا يُمسح أي تخزين محلي أو رقم سري أو بيانات مستخدم أبدًا — الكاش هنا ملفات التطبيق فقط.
 */
"use strict";
var CACHE_NAME = "sharia-trading-v37";
var PRECACHE = [
  "./",
  "./index.html",
  "./chart.html",
  "./screen.html",
  "./portfolio.html",
  "./auto.html",
  "./funds.html",
  "./lists.html",
  "./radar.html",
  "./learn.html",
  "./course.html",
  "./calculators.html",
  "./news.html","./pricing.html","./login.html",
  "./landing.html", "./landing-en.html",
  "./privacy-en.html", "./terms-en.html",
  "./app-shared.css",
  "./app-shared.js",
  "./landing-i18n.js",
  "./logic.js",
  "./auto-engine.js",
  "./funds.js",
  "./market-data.js",
  "./chart-data.js",
  "./news-data.js",
  "./manifest.webmanifest",
  "./manifest-en.webmanifest",
  "./icons/icon-192.svg",
  "./icons/icon-512.svg",
  "./icons/icon-maskable-512.svg",
  "./icons/apple-touch-icon.svg",
  "./icons/icon-32.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(PRECACHE.map(function (url) {
        return fetch(new Request(url, { cache: "reload" })).then(function (res) {
          if (res && res.ok) return cache.put(url, res);
          return null;
        }).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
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

function isHtml(req, url) {
  if (req.mode === "navigate") return true;
  var accept = req.headers.get("accept") || "";
  return accept.indexOf("text/html") > -1 || /\.html$/.test(url.pathname) || /\/$/.test(url.pathname);
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* خارجي: يمر كما هو */
  if (isHtml(req, url)) {
    /* شبكة-أولًا: أحدث نسخة دائمًا عند وجود اتصال، والكاش دون اتصال فقط */
    event.respondWith(
      fetch(req.url, { cache: "reload", credentials: "same-origin" }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }
  /* أصول ثابتة: كاش فوري مع تحديث خلفي من الشبكة */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit || Response.error(); });
      return hit || network;
    })
  );
});
