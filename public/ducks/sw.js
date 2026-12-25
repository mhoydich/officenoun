// Keeps Ducks in a Row working offline once loaded. Skips HEAD clock probes so server sync stays fresh.
const CACHE = "ducks-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./ducks.css",
  "./nouns-data.js",
  "./qr.js",
  "./show.js",
  "./ducks.js",
  "./news.js",
  "./plane-words.js",
  "../track/horses.js",
  "../just-now/rules.js",
  "../just-now/kind-words.js",
  "../just-now/last-rules.js",
  "../just-now/sky.js",
  "../fire/rules.js",
  "../fire/careful.js",
  "../returns/rules.js",
  "../commercials/commercials.js",
  "../clock/rules.js",
  "../lights/jost-latin-500-normal.woff2",
  "../lights/jost-latin-700-normal.woff2"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.searchParams.has("clock")) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((m) => m || caches.match("./")))
  );
});
