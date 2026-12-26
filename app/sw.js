/* Runout Check, the new app: what keeps it working with no signal.

   Bump VERSION here and in index.html (<meta name="version">) whenever a file in app/ changes, or js/nomen.js does.
   app/tests/files.js checks that the two match and that FILES holds everything the app loads.

   The live app's worker covers this folder too, and it looks through every cache on the device. So this one:
   - reads only its own caches, by name, never caches.match() across all of them
   - never touches a cache whose name doesn't start with rc2-
   - keeps the live app's files it uses under names of its own (LIVE and ENGINE below), so the live app can never be handed an old copy */
const VERSION = 5;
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
  'js/rules/furnace.js',
  'js/rules/strips.js',
  'js/rules/job.js',
  'js/words.js',
  'js/plate.js',
  'js/models.js',
  'js/reader.js',
  'js/shot.js',
  'js/checks.js',
  'js/answers.js',
  'js/hear.js',
  'js/call.js',
  'js/merge.js',
  'js/older.js',
  'js/pdf.js',
  'js/parcel.js',
  'js/store.js',
  'js/nav.js',
  'js/ui.js',
  'js/pics.js',
  'js/app.js',
  'js/photos.js',
  'js/send.js',
  'js/lessons.js',
  'js/camera.js',
  'js/pages/call.js',
  'js/pages/customer.js',
  'js/pages/plate.js',
  'js/pages/photos.js',
  'js/pages/picture.js',
  'js/pages/check.js',
  'js/pages/found.js',
  'js/pages/options.js',
  'js/pages/send.js',
  'js/pages/open.js',
  'js/pages/done.js',
  'js/start.js',
  'lib/lexend.woff2',
  'pictures/air-handler.webp',
  'pictures/air-purifier.webp',
  'pictures/capacitor-failing.webp',
  'pictures/capacitor-new.webp',
  'pictures/capacitor-single-failing.webp',
  'pictures/capacitor-single-new.webp',
  'pictures/compressor.webp',
  'pictures/contactor-new.webp',
  'pictures/contactor-worn.webp',
  'pictures/duct-joint-sealed.webp',
  'pictures/evaporator-coil.webp',
  'pictures/filter-dirty.webp',
  'pictures/filter-drier.webp',
  'pictures/filter-new.webp',
  'pictures/flame-sensor.webp',
  'pictures/float-switch.webp',
  'pictures/gas-furnace.webp',
  'pictures/gas-valve.webp',
  'pictures/hard-start-kit.webp',
  'pictures/heat-strips.webp',
  'pictures/igniter.webp',
  'pictures/outdoor-unit.webp',
  'pictures/refrigerant.webp',
  'pictures/supply-register.webp',
  'pictures/surge-protector.webp'
];
// The live app's own files, loaded from where they are: real address -> the name the copy is kept under.
const LIVE = { '../js/nomen.js': '_live/nomen.js', '../js/label.js': '_live/label.js' };
// The plate reader's engine, about 6 MB, from the live app's vendor/tesseract. It has a cache of its own, so a new version of this app
// doesn't fetch it again, and a first download that broke off goes on where it stopped. Raise the number when a file in there changes.
// (app/tests/files.js says so.) Of the engine's two builds only the one this device can run is kept; js/label.js picks it the same way.
const READER = 'rc2-reader-1';
const FAST = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
const ENGINE = ['tesseract.min.js', 'worker.min.js', ...['.js', '.wasm'].map(x => (FAST ? 'tesseract-core-simd-lstm' : 'tesseract-core-lstm') + x), 'eng.traineddata.gz'];

const full = path => new URL(path, self.location.href).href;
const KEPT_AS = new Map(Object.entries(LIVE).map(([from, as]) => [full(from), full(as)]));
const ENGINE_AS = new Map(ENGINE.map(f => [full('../vendor/tesseract/' + f), full('_live/tesseract/' + f)]));
const HOME = full('./');
// 'reload' = straight from the server, never the browser's own older copy.
const fetchTo = async (cache, from, as) => {
  const res = await fetch(new Request(from, { cache: 'reload' }));
  if (!res.ok) throw new Error('Could not fetch ' + from);
  await cache.put(as, res);
};

// All or nothing: a version is only ready once every one of its files is on the device, the plate reader's too.
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), engine = await caches.open(READER);
  await cache.addAll(FILES.map(path => new Request(full(path), { cache: 'reload' })));
  await Promise.all([...KEPT_AS].map(([from, as]) => fetchTo(cache, from, as)));
  for (const [from, as] of ENGINE_AS) if (!await engine.match(as)) await fetchTo(engine, from, as);
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('rc2-app-') && name !== CACHE || name.startsWith('rc2-reader-') && name !== READER) await caches.delete(name);
  await self.clients.claim();
})()));

// A newer version waits until the page that's open has finished loading, so a page never mixes two versions' files.
self.addEventListener('message', e => { if (e.data === 'take over') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = req.mode === 'navigate';
  e.respondWith((async () => {
    const at = url.origin + url.pathname, engine = ENGINE_AS.get(at), cache = await caches.open(engine ? READER : CACHE), key = page ? HOME : engine || KEPT_AS.get(at) || at;
    const kept = await cache.match(key);
    if (kept) return kept;
    const res = await fetch(page ? HOME : req);
    // a file this version should have had: put it back
    if (res.ok && (page || engine || KEPT_AS.has(at) || FILES.some(path => full(path) === at))) await cache.put(key, res.clone());
    return res;
  })());
});
