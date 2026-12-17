/* Runout Check offline cache.
   Bump VERSION whenever any app file changes so installed copies update. */
const VERSION = 'looks-5';
const CACHE = 'runout-' + VERSION;
const APP = [
  './',
  'index.html',
  'css/app.css',
  'js/app.js',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
// Outside files the app already loads: kept after first use so they work offline too.
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  // 'reload': straight from the server, never the browser's own copy (GitHub Pages lets it keep one for 10 minutes,
  // which would put the old files under the new version's name)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('runout-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // App files: served from the cache at once (no waiting on a server that is out of reach
  // on a service call); refreshed in the background whenever the server can be reached.
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/_blob/')) return; // not ours to cache
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(hit => {
        // (a page load's own request can't be copied with options: a new one for its address)
        const fresh = fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache' }) : new Request(req, { cache: 'no-cache' })).then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
          return res;
        });
        if (hit) { fresh.catch(() => {}); return hit; }
        return fresh.catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error());
      })
    );
    return;
  }

  // Fonts and pdf.js: cache first, filled the first time they load online.
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
