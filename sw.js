/* Runout Check offline cache.
   Bump VERSION whenever any app file changes so installed copies update. */
const VERSION = 'v179';
const CACHE = 'runout-' + VERSION;
const APP = [
  './',
  'index.html',
  'css/app.css',
  'js/app.js',
  'js/codes.js',
  'js/specs.js','js/label.js','js/nomen.js',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
// pdf.js and the text reader for scanned manuals (v168), about 7 MB: a cache of their own, kept from one app version to the
// next and fetched again only when this name changes (new library files). The text reader's engine comes in two builds; only
// the one this device runs is stored ahead.
const VENDOR_CACHE = 'runout-vendor-1';
const SIMD = (() => { try { return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])); } catch (e) { return false; } })();
const VENDOR = [
  'vendor/pdfjs/pdf.min.js',
  'vendor/pdfjs/pdf.worker.min.js',
  'vendor/tesseract/tesseract.min.js',
  'vendor/tesseract/worker.min.js',
  'vendor/tesseract/eng.traineddata.gz',
  ...(SIMD ? ['vendor/tesseract/tesseract-core-simd-lstm.js', 'vendor/tesseract/tesseract-core-simd-lstm.wasm']
           : ['vendor/tesseract/tesseract-core-lstm.js', 'vendor/tesseract/tesseract-core-lstm.wasm'])
];
const isVendor = url => url.origin === location.origin && url.pathname.includes('/vendor/');
// Outside files the app already loads: kept after first use so they work offline too.
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  // 'reload': straight from the server, never the browser's own copy (GitHub Pages lets it keep one for 10 minutes,
  // which would put the old files under the new version's name)
  // the library files missing from their cache come too; if they can't be fetched now, they're fetched the first time they're used
  const vendor = caches.open(VENDOR_CACHE).then(c => Promise.all(VENDOR.map(u => c.match(u).then(hit => hit || c.add(new Request(u, { cache: 'reload' })))))).catch(() => {});
  e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))), vendor]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('runout-') && k !== CACHE && k !== VENDOR_CACHE).map(k => caches.delete(k))))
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
    // library files never change under the same name: from their cache, fetched (and kept) only the first time
    if (isVendor(url)) {
      e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VENDOR_CACHE).then(c => c.put(req, copy)); }
        return res;
      })));
      return;
    }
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
