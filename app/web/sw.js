/* FlightBull Service Worker – App-Shell offline, API network-first mit ehrlichem Offline-Hinweis. */
const CACHE = "flightbull-shell-4.18.0";
const SHELL = [
  "./",
  "index.html",
  "logik.js",
  "lokal.js",
  "ui.js",
  "wurf.js",
  "zuschauer.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "flightbull-mark-white.svg",
  "flightbull-logo-white.svg",
  "flightbull-logo-dark-bg.svg",
  "flightbull-app-icon.svg",
  "flightbull-android-foreground.svg",
  "fonts/barlow-condensed-600.woff2",
  "fonts/barlow-condensed-700.woff2",
  "fonts/barlow-condensed-800.woff2",
  "avatars/bot-leicht.svg",
  "avatars/bot-mittel.svg",
  "avatars/bot-stark.svg",
  "avatars/milo-meucke.svg",
  "avatars/toni-tueftler.svg",
  "avatars/lena-locker.svg",
  "avatars/ben-bumerang.svg",
  "avatars/nora-nervenstark.svg",
  "avatars/paul-praezise.svg",
  "avatars/sven-scharf.svg",
  "avatars/mara-meisterhand.svg",
  "avatars/kai-kontrolliert.svg",
  "avatars/ida-eisern.svg",
  "avatars/oskar-ohnefehler.svg",
  "avatars/zara-zen.svg",
  "avatars/luke-littler.svg",
  "avatars/luke-humphries.svg",
  "avatars/gian-van-veen.svg",
  "avatars/gerwyn-price.svg",
  "avatars/stephen-bunting.svg",
  "avatars/josh-rock.svg",
  "avatars/chris-dobey.svg",
  "avatars/gary-anderson.svg",
  "avatars/michael-van-gerwen.svg",
  "avatars/rob-cross.svg",
  "avatars/damon-heta.svg",
  "avatars/nathan-aspinall.svg",
  "avatars/eigener-bot.svg",
  "avatars/coach.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function offlineJson() {
  return new Response(JSON.stringify({ ok: false, offline: true, fehler: "Offline – keine Verbindung zum Server." }), {
    status: 503,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

self.addEventListener("fetch", function (event) {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method !== "GET") {
    if (url.pathname.indexOf("/api/") === 0) {
      event.respondWith(fetch(req).catch(function () { return offlineJson(); }));
    }
    return;
  }

  if (url.pathname.indexOf("/api/") === 0) {
    event.respondWith(fetch(req).catch(function () { return offlineJson(); }));
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        const ziel = url.pathname === "/zuschauer" || url.pathname === "/zuschauer.html" ? "zuschauer.html" : "index.html";
        return caches.open(CACHE).then(function (cache) {
          return cache.match(ziel).then(function (hit) {
            return hit || new Response("<!DOCTYPE html><meta charset=\"utf-8\"><title>FlightBull</title><p>FlightBull ist offline nicht geladen. Bitte einmal online öffnen.</p>", {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" }
            });
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return new Response("", { status: 504, statusText: "Offline" });
      });
    })
  );
});
