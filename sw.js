/* Service Worker — تحرّي تريدنج (PWA) v38 — عدّاد قياس معطّل حتى توكن المالك + إنجليزي وصفحتا خصوصية/شروط إنجليزية (محلي بلا نشر)
 * إصلاح جذري للكاش (2026-12-22): النسخ القديمة كانت cache-first فالهاتف ظل على
 * index.html القديمة رغم نشر نسخة أحدث. الآن:
 * - التنقل وHTML: شبكة-أولًا دائمًا (تتجاوز كاش HTTP)، والكاش رجوعٌ دون اتصال فقط.
 * - التهيئة المسبقة precache بطلبات cache:"reload" تتجاوز كاش HTTP.
 * - بقية ملفات نفس الأصل: كاش مع تحديث خلفي (stale-while-revalidate).
 * - عند التفعيل تُحذف كل الكاشات القديمة ويُستلم التحكم فورًا.
 * لا يُمسح أي تخزين محلي أو رقم سري أو بيانات مستخدم أبدًا — الكاش هنا ملفات التطبيق فقط.
 */
"use strict";
var CACHE_NAME = "sharia-trading-v39";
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
  "./course-1.html",
  "./course-2.html",
  "./course-3.html",
  "./course-4.html",
  "./course-5.html",
  "./course-6.html",
  "./course-7.html",
  "./crypto.html",
  "./demo.html",
  "./fiq-quiz-2.html",
  "./fiq-quiz.html",
  "./fiq.html",
  "./invest-plans.html",
  "./landing-en-faq.html",
  "./landing-en-features.html",
  "./landing-en-free.html",
  "./landing-en-how.html",
  "./landing-en-trust.html",
  "./landing-faq.html",
  "./landing-features.html",
  "./landing-free.html",
  "./landing-how.html",
  "./landing-trust.html",
  "./learn-checklist.html",
  "./learn-contracts.html",
  "./learn-million.html",
  "./learn-project.html",
  "./learn-rules.html",
  "./markets.html",
  "./methods-aaoifi.html",
  "./methods-egx33.html",
  "./methods-maqasid.html",
  "./methods-rajhi.html",
  "./methods.html",
  "./paper.html",
  "./privacy-en-cookies.html",
  "./privacy-en-data.html",
  "./privacy-en-rights.html",
  "./privacy-en-sharing.html",
  "./purify.html",
  "./radar-eg-abuk.html",
  "./radar-eg-acgc.html",
  "./radar-eg-adib.html",
  "./radar-eg-amoc.html",
  "./radar-eg-arcc.html",
  "./radar-eg-atqa.html",
  "./radar-eg-clho.html",
  "./radar-eg-comi.html",
  "./radar-eg-east.html",
  "./radar-eg-efid.html",
  "./radar-eg-efih.html",
  "./radar-eg-egal.html",
  "./radar-eg-egas.html",
  "./radar-eg-etel.html",
  "./radar-eg-etrs.html",
  "./radar-eg-fait.html",
  "./radar-eg-faita.html",
  "./radar-eg-fwry.html",
  "./radar-eg-gour.html",
  "./radar-eg-hrho.html",
  "./radar-eg-icfc.html",
  "./radar-eg-ifap.html",
  "./radar-eg-isph.html",
  "./radar-eg-jufo.html",
  "./radar-eg-lcsw.html",
  "./radar-eg-masr.html",
  "./radar-eg-mcqe.html",
  "./radar-eg-mpco.html",
  "./radar-eg-mtie.html",
  "./radar-eg-ocdi.html",
  "./radar-eg-oras.html",
  "./radar-eg-orhd.html",
  "./radar-eg-orwe.html",
  "./radar-eg-phdc.html",
  "./radar-eg-racc.html",
  "./radar-eg-rmda.html",
  "./radar-eg-saud.html",
  "./radar-eg-skpc.html",
  "./radar-eg-swdy.html",
  "./radar-eg-tmgh.html",
  "./radar-eg.html",
  "./radar-log.html",
  "./radar-sa-1120.html",
  "./radar-sa-1180.html",
  "./radar-sa-1211.html",
  "./radar-sa-2010.html",
  "./radar-sa-2020.html",
  "./radar-sa-2222.html",
  "./radar-sa-2280.html",
  "./radar-sa-4002.html",
  "./radar-sa-5110.html",
  "./radar-sa-7010.html",
  "./radar-sa.html",
  "./radar-us-aapl.html",
  "./radar-us-amzn.html",
  "./radar-us-cost.html",
  "./radar-us-googl.html",
  "./radar-us-hd.html",
  "./radar-us-hlal.html",
  "./radar-us-meta.html",
  "./radar-us-msft.html",
  "./radar-us-nvda.html",
  "./radar-us-wmt.html",
  "./radar-us-xom.html",
  "./radar-us.html",
  "./radar-watch.html",
  "./sharia-funds.html",
  "./terms-en-crypto.html",
  "./terms-en-disclaimer.html",
  "./terms-en-guarantee.html",
  "./terms-en-ip.html",
  "./terms-en-liability.html",
  "./terms-en-outputs.html",
  "./terms-en-use.html",
  "./zakat.html",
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
