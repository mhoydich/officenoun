// Revalidate online; keep exact successful responses for offline use.
const C = 'stamp-v3';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './nouns-all.js'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('stamp-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (r.method !== 'GET' || (url.origin !== self.location.origin && !font)) return;
  // Register the cache write with the event before any asynchronous work begins.
  const response = fetch(r, {cache: 'no-cache'});
  e.waitUntil(response.then(async res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      await (await caches.open(C)).put(r, copy);
    }
  }).catch(() => {}));
  e.respondWith(response.catch(async () => {
    const cache = await caches.open(C), exact = await cache.match(r);
    if (exact) return exact;
    // Only the two app-shell URLs can share the offline shell. Never send HTML as JS/images.
    const scope = new URL('./', self.location.href).pathname;
    if (r.mode === 'navigate' && (url.pathname === scope || url.pathname === scope + 'index.html')) {
      const shell = await cache.match('./');
      if (shell) return shell;
    }
    return Response.error();
  }));
});
