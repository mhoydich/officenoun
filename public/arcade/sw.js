// Only known public assets from this arcade. Never cache score links, requests to other
// origins, API responses or pages from other parts of the office.
const PREFIX = 'office-noun-arcade-';
const CACHE = PREFIX + 'v2';
const games = ['air-mail', 'pencil-putt', 'night-garden'];
const classics = ['stamp-rush', 'desk-bells', 'drum-line', 'stamp-merge', 'passport-dash'];
const assets = new Set([
  '/swing/alfa-slab.woff2', '/certificates/plex-mono.woff2', '/nouns/mailbox.svg',
  ...[
    '', 'arcade.webmanifest', 'icon-192.png', 'icon-512.png',
    'shelf.js', 'shelf.css', 'common.css', 'game.css', 'game.js', 'sound.js',
    'offline.js', 'records.js', 'cards.js', 'icons.svg', 'postmark.svg',
    ...classics.map(slug => slug + '-icon.webp'),
    ...games.map(slug => slug + '.webp'),
    ...games.flatMap(slug => ['', 'style.css', 'app.js', 'art.js', 'model.js'].map(file => slug + '/' + file)),
    'air-mail/coast.js', 'pencil-putt/course.js', 'night-garden/roof.svg'
  ].map(file => '/arcade/' + file)
]);

self.addEventListener('install', event => {
  // The host may keep an earlier HTML or module response fresh for ten minutes.
  // Install a complete new set without reusing that browser cache.
  const sources = [...assets].map(path => new Request(new URL(path, self.location.origin), {cache:'reload'}));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(sources)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/index\.html$/, '/');
  if (url.origin !== self.location.origin || !assets.has(path)) return;

  // Use live files whenever connected. A fallback only covers network failure and never
  // turns a server error into a successful response or stores query-specific content.
  const live = fetch(request);
  event.respondWith(live.catch(async error => {
    const cached = await (await caches.open(CACHE)).match(path);
    if (cached) return cached;
    throw error;
  }));
  if (!url.search) {
    event.waitUntil(live.then(async response => {
      if (response.status !== 200 || response.redirected || response.type !== 'basic') return;
      const copy = response.clone();
      await (await caches.open(CACHE)).put(path, copy);
    }).catch(() => {}));
  }
});
