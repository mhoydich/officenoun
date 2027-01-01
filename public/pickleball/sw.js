/* so it opens at a court with no signal. The network goes first, so nobody's stuck on an old one. CC0 */
const SHELF = "pickleball-1", KEEP = ["./", "index.html", "pickleball.css", "page.js", "parts.js", "player.js", "parts.webp", "app.webmanifest", "icon.png", "court/", "court/court.css", "court/court.js", "court/night.js", "court/questions.js", "/poach/cards.js", "/poach/fonts/barlow-condensed-800.woff2", "/poach/fonts/barlow-500.woff2", "/poach/fonts/barlow-600.woff2", ...Array.from({ length: 10 }, (_, i) => `court-${i}.webp`)];
addEventListener("install", (e) => { skipWaiting(); e.waitUntil(caches.open(SHELF).then((c) => Promise.allSettled(KEEP.map((u) => c.add(new Request(u, { cache: "reload" })))))); });
addEventListener("activate", (e) => e.waitUntil(Promise.all([clients.claim(), caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith("pickleball-") && k !== SHELF).map((k) => caches.delete(k))))])));
addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return; const net = fetch(e.request).then((r) => { if (r.ok && r.type === "basic") { const copy = r.clone(); e.waitUntil(caches.open(SHELF).then((c) => c.put(e.request, copy))); } return r; });
  const kept = () => caches.match(e.request, { ignoreSearch: true }); e.respondWith(Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 3500))]).then(async (r) => r ?? (await kept()) ?? net));
});
