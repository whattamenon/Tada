// Tadá service worker: app shell cached on first visit, audio cached as it plays. Bump VERSION on every release.
const VERSION = 'tada-0.7.0';
const SHELL = ['./', 'index.html', 'css/fonts.css', 'css/tokens.css', 'css/app.css', 'js/main.js', 'js/store.js', 'js/session.js', 'js/media.js', 'js/ui.js', 'js/wordmark.js',
  'data/es.js', 'data/de.js', 'data/it.js', 'content/ll-credits.json', 'fonts/inter-latin.woff2', 'fonts/unbounded-latin.woff2', 'favicon.svg', 'site.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return res; };
  if (u.pathname.includes('/audio/') || u.pathname.endsWith('.woff2')) {
    // Audio and fonts never change: cache first.
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(keep)));
  } else {
    // App files: network first so updates arrive, cache when offline.
    // no-cache: always ask GitHub Pages if the file changed, instead of trusting the browser's 10-minute HTTP cache.
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
