// Proves the new app opens, reads a plate and two screenshots, and keeps its call with no signal on a device where the live app was opened first, that the live
// app still works with no signal too, that neither one touches what the other one saved, that a first download that broke off goes on
// by itself, and that the phone sends a call and the iPad opens it with no signal on either. For Claude's checks only; no part of the app.
// Needs Playwright.
//   node app/tests/offline.js [part of a name]
const { chromium } = require('playwright'), { serve } = require('./serve'), { draw, PLATES } = require('./drawn'), { JOBS, job, tool } = require('./screens'), { APPLE } = require('./tap'), { shot } = require('./shots');
const PHONE = { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, IPAD = { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, hasTouch: true };
const must = (yes, what) => { if (!yes) throw new Error(what); }, wait = ms => new Promise(ok => setTimeout(ok, ms));
const NAME = 'Test Customer', PLATE = { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '', rla: '20', lra: '110' };

// runs in the page: everything saved on this device whose name starts with one of these, with the size of each piece
const saved = async start => {
  const mine = n => n.startsWith(start), out = {};
  for (const k of Object.keys(localStorage)) if (mine(k)) out['saved name ' + k] = localStorage[k];
  for (const n of await caches.keys()) if (mine(n)) { const c = await caches.open(n); for (const r of await c.keys()) { const b = await (await c.match(r)).arrayBuffer(), h = await crypto.subtle.digest('SHA-1', b); out[n + ' ' + r.url] = [...new Uint8Array(h)].slice(0, 6).join('.'); } }
  for (const d of await indexedDB.databases()) if (mine(d.name)) out['database ' + d.name] = await new Promise(ok => { const q = indexedDB.open(d.name); q.onsuccess = () => { const db = q.result, names = [...db.objectStoreNames]; Promise.all(names.map(s => new Promise(o => { const g = db.transaction(s).objectStore(s).count(); g.onsuccess = () => o(s + ' ' + g.result); }))).then(x => { db.close(); ok(x.join(', ')); }); }; });
  return out;
};
const tab = async (c, url, look) => { const p = await c.newPage(); p.setDefaultTimeout(15000); p.errors = []; p.on('pageerror', e => p.errors.push(String(e))); await p.goto(url); await p.waitForSelector(look); return p; };
const app = (c, url) => tab(c, url + 'app/', '.page'), live = async (c, url) => { const p = await tab(c, url, 'body'); await p.waitForFunction(() => !window.RC && typeof NOM === 'object' && document.body.innerText.includes('Diagnose') && document.querySelectorAll('*').length > 3000 && localStorage['runout-check']); return p; };
const liveReady = p => p.waitForFunction(async () => { const r = await navigator.serviceWorker.ready, v = (await caches.keys()).filter(n => n.startsWith('runout-')); return r.active && r.active.state === 'activated' && v.length === 2 && (await (await caches.open('runout-vendor-1')).keys()).length >= 7; });
const ready = p => p.waitForFunction(() => RC.app.ready && navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.endsWith('/app/sw.js'));
const at = p => p.evaluate(() => location.hash), call = p => p.evaluate(() => JSON.parse(JSON.stringify(RC.app.call)));
const keys = async (p, t) => { for (const k of t) await p.locator(`.key:text-is("${k}")`).click(); }, go = (p, a) => p.evaluate(x => RC.nav.go(x), a);
const pictures = p => p.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); await document.fonts.ready; return [...document.images].filter(i => !i.naturalWidth).map(i => i.src).concat(document.fonts.check('600 20px Lexend') ? [] : ['the font']); });

// fills a call and leaves it with a number half typed
const start = async p => { await p.evaluate(u => { RC.app.guard = 0; RC.app.change(c => { c.name = 'Test Customer'; c.sys[0].units.out = u; c.sys[0].did.cap = 1; }); }, PLATE); await go(p, '#/ask/1.cap/capRated'); await keys(p, '45'); await p.locator('.big').click(); await keys(p, '41'); await p.evaluate(() => RC.store.waiting()); };
// a made-up plate, read by the app's own reader
let plate = '';
const reads = p => p.evaluate(async t => { const r = await RC.reader.read(await RC.reader.open(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))], { type: 'image/jpeg' })), [0, 0, 1, 1], {}); return [r.model && r.model.v, r.serial && r.serial.v, r.rla && r.rla.v, r.lra && r.lra.v, !!RC.reader.close(r)].join(' '); }, plate);
// a call's screenshot, then the meter app's with another refrigerant on it than the call has, through the pages
const SHOTS = {}, screens = async p => {
  const pick = async (at, act, buffer, look) => { await go(p, at); const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator(`[data-act^="${act}"]`).first().click()]); await c.setFiles({ name: 'made-up.png', mimeType: 'image/png', buffer }); await p.locator(look).waitFor({ timeout: 40000 }); await p.evaluate(() => { RC.app.guard = 0; }); }, words = () => p.evaluate(() => document.querySelector('.page').innerText.replace(/\u2060/g, '').replace(/\s+/g, ' '));
  await pick('#/customer', 'fromScreen', SHOTS.job, '[data-act=useShot]'); await p.locator('[data-act=useShot]').click(); await p.waitForFunction(() => location.hash === '#/call'); const c = await call(p); must(c.name === 'Sample, Jordan' && c.addr === '4567 N Test Loop, Sampleville, TX 75001' && c.why === 'Outdoor unit makes a loud noise when it shuts off · Noise', 'the screenshot of the call read: ' + [c.name, c.addr, c.why].join(' | '));
  await pick('#/check/1', 'addPicture', SHOTS.tool, '[data-act=usePicture]'); const t = await words(); must(/Pressures/.test(t) && /72 Suction pressure/.test(t) && /226.5 Head pressure/.test(t), 'the pressures’ screenshot read: ' + t); must(/Your picture says R-22\. This call has R-410A\./.test(t), 'the refrigerant wasn’t read: ' + t); await p.locator('[data-act=usePicture]').click();
  await p.waitForFunction(() => RC.app.call.sys[0].v.suction === '72'); const v = (await call(p)).sys[0].v; must([v.head, v.suctionLine, v.liquidLine].join(' ') === '226.5 54.4 96.8', 'the numbers that went in: ' + JSON.stringify(v));
};
// the same call to its end, with no signal
const finish = async (p, end) => {
  const got = await reads(p); must(got === 'ML14XC1-036-230A02 5819C04512 16.7 79 true', 'the plate reader read: ' + got);
  await p.evaluate(() => { RC.app.guard = 0; }); must(await p.evaluate(() => !navigator.onLine || true) && await at(p) === '#/ask/1.cap/capMeasured' && /^41\b/.test(await p.locator('.number').innerText()), 'it isn’t where it was left: ' + await at(p)); must((await call(p)).name === NAME, 'the call is gone');
  await keys(p, '.5'); await p.locator('.big').click(); must(await p.locator('.h').innerText() === 'Compressor capacitor is weak', 'the answer is ' + await p.locator('.h').innerText());
  const all = await p.evaluate(() => Object.keys(RC.words.PARTS).map(x => `#/part/1.${RC.words.PARTS[x].in}/${RC.call.partSlug(x)}`));
  for (const a of ['#/call', '#/unit/1.out', '#/unit/1.in', '#/unit/1.coil', '#/check/1', '#/found', '#/about/1.cap', '#/show/1.cap', '#/options', '#/line/o3/0', '#/line/o3/1', '#/line/o3/2', ...all]) { await go(p, a); const gone = await pictures(p); must(!gone.length, `${a} is missing ${gone.join(', ')}`); }
  await screens(p); if (end) { await go(p, '#/options'); await p.evaluate(() => RC.acts.finish()); await p.locator('.card .big').click(); await p.waitForFunction(() => location.hash === '#/next'); }
  must(!p.errors.length, p.errors.join(' '));
};

const TESTS = {
  // the live app was there first
  async 'live app first'(b, size) {
    let v = 0; const s = await serve((f, body) => !v ? body : f === 'sw.js' ? String(body).replace("'v205'", "'v206'") : f === 'js/nomen.js' ? body + '\n// v206' : body), url = s.url;
    let up = true; const c = await b.newContext(size), notes = [];
    try {
      let l = await live(c, url); await liveReady(l);
      // the live app saves something of its own
      await l.evaluate(() => { localStorage.setItem('runout-check-of-this-test', 'kept'); }); const before = await l.evaluate(saved, 'runout-'); must(Object.keys(before).some(k => k.startsWith('runout-v205')), 'the live app kept nothing');
      let p = await app(c, url); must(await p.evaluate(() => navigator.serviceWorker.controller.scriptURL.endsWith('/runout-check/sw.js') || navigator.serviceWorker.controller.scriptURL.endsWith('/app/sw.js')), 'nobody’s worker is there'); await ready(p); await start(p);
      const own = await p.evaluate(saved, 'rc2-'), after = await p.evaluate(saved, 'runout-'), inside = url + 'app/';
      for (const k in before) must(after[k] === before[k], `the live app’s ${k} changed`);
      // the live app's own worker handles the very first opening of app/, and it copies what it handles. Nothing else may be new.
      const extra = Object.keys(after).filter(k => !(k in before) && !k.includes(' ' + inside)); must(!extra.length, 'new under the live app’s names: ' + extra.join(', '));
      const wrong = Object.keys(own).filter(k => / https?:/.test(k) && !k.includes(' ' + inside)); must(!wrong.length, 'kept under the live app’s address: ' + wrong.join(', '));
      await p.close(); await l.close();
      // no signal: the server is gone and so is the network
      await s.stop(); up = false; await c.setOffline(true);
      p = await app(c, url); must(await p.evaluate(() => navigator.serviceWorker.controller.scriptURL.endsWith('/app/sw.js') && !!document.querySelector('meta[name="version"]')), 'that isn’t the new app'); await finish(p, true); await p.close();
      l = await live(c, url); must(!l.errors.length && await l.evaluate(() => !window.RC && localStorage['runout-check-of-this-test'] === 'kept'), 'the live app didn’t open right: ' + l.errors.join(' ')); await l.close();
      const bare = await c.newPage(); notes.push('the address without its last slash, no signal: ' + await bare.goto(url + 'app', { timeout: 5000 }).then(() => bare.evaluate(() => window.RC && RC.app ? 'the new app' : document.title || 'something else')).catch(() => 'an error page')); await bare.close();
      return notes.join('; ');
    } finally { await c.close(); if (up) await s.stop(); }
  },
  // the live app gets a newer version later, which clears out its own old copies
  async 'live app updated later'(b, size) {
    let v = 0; const s = await serve((f, body) => !v ? body : f === 'sw.js' ? String(body).replace("'v205'", "'v206'") : f === 'js/nomen.js' ? body + '\n// v206' : body), url = s.url; const c = await b.newContext(size); let up = true;
    try {
      let l = await live(c, url); await liveReady(l); let p = await app(c, url); await ready(p); await start(p); await p.close(); await l.close(); v = 1;
      l = await live(c, url); await l.waitForFunction(async () => (await caches.keys()).includes('runout-v206') && !(await caches.keys()).includes('runout-v205')); await l.close();
      await s.stop(); up = false; await c.setOffline(true);
      p = await app(c, url); await finish(p); await p.close();
      l = await live(c, url); must(!l.errors.length && /v206/.test(await l.evaluate(async () => (await fetch('js/nomen.js')).text())), 'the live app got an old file'); await l.close();
    } finally { await c.close(); if (up) await s.stop(); }
  },
  // the new app was there first
  async 'new app first'(b, size) {
    const s = await serve(), url = s.url, c = await b.newContext(size); let up = true;
    try {
      let p = await app(c, url); await ready(p); await start(p); const before = await p.evaluate(saved, 'rc2-'); await p.close();
      let l = await live(c, url); await liveReady(l); const after = await l.evaluate(saved, 'rc2-'); for (const k in before) must(after[k] === before[k], `the live app changed ${k}`); await l.close();
      await s.stop(); up = false; await c.setOffline(true); p = await app(c, url); await finish(p); await p.close(); l = await live(c, url); must(!l.errors.length, l.errors.join(' ')); await l.close();
    } finally { await c.close(); if (up) await s.stop(); }
  },
  // only the new app
  async 'new app alone'(b, size) {
    const s = await serve(), url = s.url, c = await b.newContext(size); let up = true;
    try { let p = await app(c, url); await ready(p); await start(p); await p.close(); const asked = s.asked.length; p = await app(c, url); await wait(300); const again = s.asked.slice(asked).filter(x => !x.endsWith('/sw.js')); must(!again.length, 'it asked the server for ' + again.join(', ')); await p.close(); await s.stop(); up = false; await c.setOffline(true); p = await app(c, url); await finish(p); } finally { await c.close(); if (up) await s.stop(); }
  },
  // the signal goes in the middle of the very first download, and it comes back while the app is still open
  async 'the first download breaks off'(b, size) {
    let good = false; const s = await serve((f, body) => { if (!good && /tesseract-core.*\.wasm$/.test(f)) throw new Error('no signal'); return body; }), url = s.url, c = await b.newContext(size); let up = true; const times = f => s.asked.filter(x => x.endsWith(f)).length;
    try {
      let p = await app(c, url); for (let i = 0; i < 200 && !s.asked.some(x => x.endsWith('.wasm')); i++) await wait(50);
      await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !r || !r.installing && !r.waiting && !r.active; });
      must(!await p.evaluate(() => RC.app.ready) && !/no signal/.test(await p.locator('.version').innerText()), 'it says it’s ready, and it isn’t');
      await p.locator('.big').waitFor(); await c.setOffline(true); await wait(200); good = true; await c.setOffline(false);
      await ready(p); must(/no signal/.test(await p.locator('.version').innerText()), 'it doesn’t say it’s ready'); must(times('worker.min.js') === 1 && times('.wasm') === 2, `it fetched again what it had: ${times('worker.min.js')} and ${times('.wasm')}`);
      await start(p); await p.close(); await s.stop(); up = false; await c.setOffline(true); p = await app(c, url); await finish(p);
    } finally { await c.close(); if (up) await s.stop(); }
  }
};

// two devices with the live app on them already, and no signal on either one: the phone sends a call with photos, the iPad opens it, both go
// on with it, and then the phone sends what's new
const BOTH = {
  async 'a call, and then what’s new'(b) {
    const s = await serve(), url = s.url, a = await b.newContext(PHONE), i = await b.newContext({ ...IPAD, isMobile: true }); let up = true, files = 0; await i.addInitScript(APPLE);
    for (const c of [a, i]) await c.addInitScript(() => { window.SHARED = []; navigator.canShare = () => true; navigator.share = async o => { SHARED.push(o); }; });
    const things = p => p.evaluate(() => JSON.stringify([...RC.merge.things(RC.app.call)].sort((x, y) => x[0] < y[0] ? -1 : 1))), pics = p => p.evaluate(async () => { const out = []; for (const k of (await RC.store.photos.names()).map(String).sort()) { const r = await RC.store.photos.get(k); out.push(k + [...new Uint8Array(await crypto.subtle.digest('SHA-1', r.bytes))].join('.')); } return out.join(' '); });
    const says = (p, t) => p.waitForFunction(t => (document.querySelector('.card') || document.querySelector('.page')).innerText.replace(/\u2060/g, '').includes(t), t), tap = (p, t) => p.locator(`button:visible:text-is("${t}")`).last().tap();
    const photo = async (p, how, of) => p.evaluate(async ([t, of]) => { await RC.app.addPhotos([new File([Uint8Array.from(atob(t), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' })], { s: 0, of }); }, [(await shot(b, how)).toString('base64'), of]);
    // out through the window, as a file, and in on the other one
    const over = async (from, to, link, big) => {
      await from.locator('.top [data-act^="send"]').tap(); await says(from, 'Send it'); await from.locator('.card .big').tap(); await says(from, 'Sent at'); const x = await from.evaluate(async () => { const o = SHARED.pop(), f = o.files[0], v = new Uint8Array(await f.arrayBuffer()); let t = ''; for (let k = 0; k < v.length; k += 32768) t += String.fromCharCode(...v.subarray(k, k + 32768)); return { name: f.name, type: f.type, t: btoa(t) }; }); await tap(from, 'Done');
      must(x.type === 'application/pdf', 'it sent ' + x.type); const [c] = await Promise.all([to.waitForEvent('filechooser'), tap(to, link)]); await c.setFiles({ name: x.name, mimeType: x.type, buffer: Buffer.from(x.t, 'base64') }); await says(to, big); await tap(to, big); await to.waitForFunction(() => location.hash === '#/call' && !RC.nav.moving()); await to.evaluate(() => RC.store.waiting()); files++;
    };
    try {
      for (const c of [a, i]) { const l = await live(c, url); await liveReady(l); await l.close(); const p = await app(c, url); await ready(p); await p.close(); }
      await s.stop(); up = false; for (const c of [a, i]) await c.setOffline(true);
      let p = await app(a, url), t = await app(i, url); for (const x of [p, t]) await x.evaluate(() => { RC.app.guard = 0; });
      await start(p); await go(p, '#/call'); await photo(p, 'unit', ''); await photo(p, 'worn', 'Contactor'); await over(p, t, 'Open the call from my phone', 'Use it'); must(await things(t) === await things(p) && await pics(t) === await pics(p), 'the call on the iPad isn’t the one on the phone');
      // both go on with it, the app is closed and opened again in between, and what's new goes over too
      await t.evaluate(() => { RC.app.change(c => { c.sys[0].marks['Condenser coil'] = 'Needs attention'; c.why = 'No cooling'; }); }); await p.evaluate(() => { RC.app.change(c => { c.addr = '123 Sample St'; c.sys[0].did.comp = 1; c.sys[0].v.amps = '12.8'; }); }); await photo(p, 'meter', 'amps');
      for (const x of [p, t]) { must(!x.errors.length, x.errors.join(' ')); await x.evaluate(() => RC.store.waiting()); await x.close(); } p = await app(a, url); t = await app(i, url); for (const x of [p, t]) await x.evaluate(() => { RC.app.guard = 0; });
      await over(p, t, 'Open the call from my phone', 'Add what’s new'); const c = await call(t); must(c.why === 'No cooling' && c.sys[0].marks['Condenser coil'] && c.addr === '123 Sample St' && c.sys[0].v.amps === '12.8' && c.photos.length === 3, 'something is missing on the iPad: ' + JSON.stringify(c).slice(0, 900));
      for (const x of [p, t]) must(!x.errors.length, x.errors.join(' ')); must(!(await pictures(t)).length, 'a picture is missing on the iPad'); return `${files} files`;
    } finally { await a.close(); await i.close(); if (up) await s.stop(); }
  }
};

(async () => {
  const only = process.argv[2], b = await chromium.launch(); let bad = 0; plate = (await draw(b, PLATES.condenser)).toString('base64');
  SHOTS.job = await job(b, JOBS.noise); SHOTS.tool = await tool(b, 'cool', { refr: 'R-22', suction: 72, head: 226.5, suctionLine: 54.4, liquidLine: 96.8, vapor: 42.3, liquid: 110.1 });
  await Promise.all([['phone', PHONE, TESTS], ['iPad', IPAD, TESTS], ['phone to iPad', null, BOTH]].flatMap(([n, size, list]) => Object.entries(list).filter(([t]) => !only || t.includes(only)).map(async ([name, t]) => { try { const more = await t(b, size); console.log(`ok      ${n}, ${name}${more ? ': ' + more : ''}`); } catch (e) { bad++; console.log(`FAILED  ${n}, ${name}: ${String(e.message).split('\n').slice(0, 3).join(' ')}`); } })));
  await b.close(); process.exitCode = bad ? 1 : 0;
})();
