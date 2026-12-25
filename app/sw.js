/* Runout Check, the new app: what keeps it working with no signal.

   Bump VERSION here and in index.html (<meta name="version">) whenever a file in app/ changes, or js/nomen.js does.
   app/tests/files.js checks that the two match and that FILES holds everything the app loads.

   The live app's worker covers this folder too, and it looks through every cache on the device. So this one:
   - reads only its own cache, by name, never caches.match() across all of them
   - never touches a cache whose name doesn't start with rc2-
   - keeps the live app's files it uses under names of its own (LIVE below), so the live app can never be handed an old copy */
const VERSION = 1;
const CACHE = 'rc2-app-' + VERSION;
const FILES = [
  './',
  'css/app.css',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/rules/pt.js',
  'js/rules/cooling.js',
  'js/rules/heating.js',
  'js/rules/capacitor.js',
  'js/rules/gas.js',
  'js/rules/airflow.js',
  'js/rules/zones.js',
  'js/rules/split.js',
  'js/rules/air.js',
  'js/words.js',
  'js/plate.js',
  'js/checks.js',
  'js/answers.js',
  'js/hear.js',
  'js/call.js',
  'js/store.js',
  'js/nav.js',
  'js/ui.js',
  'js/pics.js',
  'js/app.js',
  'js/pages/call.js',
  'js/pages/check.js',
  'js/pages/found.js',
  'js/pages/options.js',
  'js/pages/done.js',
  'js/start.js',
  'lib/lexend.woff2',
  'pictures/air-handler.webp',
  'pictures/air-purifier.webp',
  'pictures/capacitor-failing.webp',
  'pictures/capacitor-new.webp',
  'pictures/capacitor-single-failing.webp',
  'pictures/capacitor-single-new.webp',
  'pictures/clamp-meter.webp',
  'pictures/compressor.webp',
  'pictures/contactor-new.webp',
  'pictures/contactor-worn.webp',
  'pictures/duct-joint-sealed.webp',
  'pictures/evaporator-coil.webp',
  'pictures/filter-dirty.webp',
  'pictures/filter-drier.webp',
  'pictures/filter-new.webp',
  'pictures/float-switch.webp',
  'pictures/gas-furnace.webp',
  'pictures/hard-start-kit.webp',
  'pictures/outdoor-unit.webp',
  'pictures/refrigerant.webp',
  'pictures/supply-register.webp',
  'pictures/surge-protector.webp'
];
// The live app's own files, loaded from where they are: real address -> the name the copy is kept under.
const LIVE = { '../js/nomen.js': '_live/nomen.js' };

const full = path => new URL(path, self.location.href).href;
const KEPT_AS = new Map(Object.entries(LIVE).map(([from, as]) => [full(from), full(as)]));
const HOME = full('./');

// All or nothing: a version is only ready once every one of its files is on the device.
// 'reload' = straight from the server, never the browser's own older copy.
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(path => new Request(full(path), { cache: 'reload' })));
  await Promise.all([...KEPT_AS].map(async ([from, as]) => {
    const res = await fetch(new Request(from, { cache: 'reload' }));
    if (!res.ok) throw new Error('Could not fetch ' + from);
    await cache.put(as, res);
  }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('rc2-app-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

// A newer version waits until the page that's open has finished loading, so a page never mixes two versions' files.
self.addEventListener('message', e => { if (e.data === 'take over') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), at = url.origin + url.pathname, key = page ? HOME : KEPT_AS.get(at) || at;
    const kept = await cache.match(key);
    if (kept) return kept;
    const res = await fetch(page ? HOME : req);
    // a file this version should have had: put it back
    if (res.ok && (page || KEPT_AS.has(at) || FILES.some(path => full(path) === at))) await cache.put(key, res.clone());
    return res;
  })());
});
