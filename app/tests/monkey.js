// Taps and types at random, thousands of times, and watches for anything that breaks: an error, a page with no big button, a page wider
// than the screen, a call that doesn't come back the same after closing the app, a photo that's gone, a camera that stays on, or a Back
// arrow that never gets to the call page. The camera sees a made-up plate, and what's read off it, off a call's screenshot and off a meter's
// is made up right here, so it's quick. The other device is made up too: it changes the same call or sends another one, and those are real files.
// For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/monkey.js [taps on each] [first seed] [phone or ipad]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./serve'), { film, shoot, tidy } = require('./film'), { PLATES } = require('./drawn');
const SIZES = { phone: { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, ipad: { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, hasTouch: true } };
const TAPS = Number(process.argv[2]) || 1500, FIRST = Number(process.argv[3]) || 1, ONLY = process.argv[4];

// runs in the page once it's open: photos to pick, and a reader that answers in no time with something right, something odd, nothing, or
// an error. What the real reader does is in scan.js, customer.js and picture.js, and what's kept of a photo in photos.js. The camera and the
// rest are the app's own
const pretend = async ([seed, make, HOUSE]) => {
  const out = {}, r = (0, eval)('(' + make + ')')(seed); (0, eval)(`(function (exports, require) { ${HOUSE}\n})`)(out, () => ({ RULES: [] })); r.pick = L => L[Math.floor(r() * L.length)]; r.chance = p => r() < p; r.between = (a, b, d = 0) => +(a + (b - a) * r()).toFixed(d);
  const H = out.house(RC, r), G = RC.merge, F = RC.parcel, A = RC.app, R = RC.reader, one = L => L[Math.floor(r() * L.length)], wait = () => new Promise(ok => setTimeout(ok, r() * 40)), JOBS = window.JOBS = new Set();
  const draw = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#e8eaec'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = '30px Lexend'; x.fillText('MADE UP', 10, h / 2); return c; };
  const file = c => new Promise(ok => c.toBlob(b => ok(new File([b], 'photo.jpg', { type: 'image/jpeg' })), 'image/jpeg', .5)), files = [await file(draw(640, 480)), await file(draw(480, 640))];
  // the technician picks some, or goes back without one, or one of them isn't a picture
  A.pick = (o, then) => { if (r() < .15) return; const list = Array.from({ length: o.many ? 1 + Math.floor(r() * 3) : 1 }, () => r() < .06 ? new File(['not a picture'], 'notes.jpg', { type: 'image/jpeg' }) : one(files)), job = wait().then(() => then(list)); JOBS.add(job); job.finally(() => JOBS.delete(job)); };
  const saw = (v, o) => ({ v, read: v, known: !o, alts: [], sug: [], strip: draw(200, 40), cut: { a: 30, b: 170, read: v }, ...o }), odd = (v, ...other) => saw(v, { known: false, sug: other.map(x => ({ v: x })), alts: other.slice(1).map(x => ({ v: x })) });
  const SEEN = [() => ({ model: saw('ML14XC1-036-230A02'), serial: saw('5819C04512'), rla: { v: 16.7 }, lra: { v: 79 }, refr: { v: 'R-410A' } }), () => ({ model: saw('ML180UH090P48C'), serial: saw('5918E0/7733') }), () => ({ model: saw('CX35-36B') }), () => ({ model: saw('CBA25UHV-036') }), () => ({ serial: saw('5819C04512') }), () => ({ near: { model: odd('4ATB5O36A1OOOAA', '4A7B5036A1000AA', '4ATB5036A1000AA') }, serial: saw('5919C12345') }), () => ({ near: { model: odd('HX4827KT'), serial: odd('58I9CO45I2', '5819C04512') } }), () => ({ near: { serial: odd('58I9CO45I2', '5819C04512') } })];
  let now = one(SEEN);
  R.read = async (src, box, o) => { await wait(); if (o && o.signal && o.signal.aborted) throw { code: 'cancelled' }; if (r() < .04) throw { code: one(['load', 'other']) }; if (r() < .3) now = one(SEEN); return { near: {}, words: { hits: {} }, log: [], tk: [], spots: { amps: [] }, view: draw(300, 200), from: { src, box }, ...(r() < .15 ? {} : now()) }; };
  R.over = async (base, got) => ({ ...base, ...got }); R.close = () => r() < .1 ? null : { canvas: draw(300, 220), ar: 1.36, need: [.1, .2, .8, .5], rings: [[.1, .2, .5, .1], [.1, .4, .5, .1]] };
  // a call's screenshot: one it knows, a message without labels, or nothing. Picked or pasted, as a picture or as words
  const CALL = [['LOCATION / BILL TO', 'Sample, Jordan', 'Ask Atlas', 'SCHEDULED', 'Type: Service', 'Job summary: Outdoor unit makes a loud noise', 'Issue: Noise', 'Special Instruc: Gate code on file', 'Address', '4567 N Test Loop', 'Sampleville, TX 75001', 'TAX ZONE'], ['LOCATION / BILL TO', 'Test Customer', 'Job summary: No cooling', 'Address', '123 Sample St', 'Sampletown, TX 75000', 'TAX ZONE'], ['New job', 'Pat Example', '9 Sample Rd', 'No heat'], []];
  R.wake = async () => {}; R.lines = async (f, o) => { await wait(); await wait(); if (o && o.signal && o.signal.aborted) throw { code: 'cancelled' }; if (r() < .08) throw { code: one(['load', 'slow', 'other']) }; return one(CALL).map((t, i) => ({ t, x0: 40, x1: 40 + t.length * 12, y0: 30 + i * 30, y1: 50 + i * 30 })); };
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { read: async () => { await wait(); if (r() < .15) throw new DOMException('no', 'NotAllowedError'); const picture = r() < .6, words = one(CALL).join('\n'); return r() < .15 ? [] : [{ types: [picture ? 'image/png' : 'text/plain'], getType: async t => picture ? one(files) : new Blob([words], { type: t }) }]; } } });
  // the meter's three screens with random numbers, some of them missing, or one it can't read
  const n = (a, b) => (a + r() * (b - a)).toFixed(1), KIND = { cap: () => ({ rated: one(['5.0', '45.0', '80.0']), ...(r() < .7 ? { measured: n(4, 60) } : { amps: n(1, 9), volts: n(300, 460) }) }), cool: () => ({ suction: n(60, 180), head: n(200, 500), suctionLine: n(30, 80), liquidLine: n(70, 120) }), split: () => ({ returnAir: n(60, 85), supplyAir: n(45, 130), wetBulb: n(50, 70), supplyWet: n(45, 68) }) };
  RC.shot.scan = async () => { await wait(); if (r() < .25) return null; const kind = one(Object.keys(KIND)), v = KIND[kind](); for (const k of Object.keys(v)) if (r() < .12 && Object.keys(v).length > 1) delete v[k]; return { kind, v, own: {}, fits: r() < .8, low: .9, part: [.05, .2, .9, .4], marks: Object.keys(v).map((k, i) => [.1 + .45 * (i % 2), .25 + .15 * (i >> 1), .2, .06]), size: 1189 }; };
  RC.shot.which = async () => { await wait(); await wait(); if (r() < .05) throw { code: 'load' }; return one(['', '410', '410', '22', '454', 'R-404A']); };
  // a share menu that takes the file, that's closed again, that can't take it, or that isn't there. It's open for a moment, and the file takes
  // one too: the call only says that it's sent, and when, after both
  const busy = job => { const over = job.then(() => {}, () => {}); JOBS.add(over); over.then(() => JOBS.delete(over)); return job; }, write = F.make; F.make = (...a) => busy(write(...a));
  navigator.canShare = () => r() > .1; navigator.share = o => busy((async () => { await wait(); if (Object.keys(o).join() !== 'files' || o.files.length !== 1) throw new Error('the share menu got more than a file'); const x = r(); if (x < .3) throw new DOMException('no', x < .2 ? 'AbortError' : 'NotAllowedError'); })());
  // a file from the other device: this call with a few things changed over there, now and then the same thing as here, or the one it kept from
  // before, a finished one, another one, one that came before, or none
  const DEV = 'dotherdevice', HAS = window.HAS = new Map(), OLD = window.OLD = window.OLD || [], copy = v => JSON.parse(JSON.stringify(v)), made = await (async () => { const c = draw(64, 48), b = await file(c); return { bytes: await b.arrayBuffer(), type: 'image/jpeg', w: 64, h: 48, put: 1 }; })();
  const sends = async () => {
    const x = r(), on = x < .55 && !RC.call.empty(A.call) ? A.call : x < .7 && A.done.length ? one(A.done).call : null, M = H.learned(); let c; if (x > .92) return new File([one(['nothing', '%PDF-1.7 and nothing', '{"kind":"runout-job"}'])], 'x.pdf'); if (x > .8 && OLD.length) return one(OLD);
    if (on && HAS.has(on.id) && r() < .5) c = HAS.get(on.id); else if (on) { c = G.stamp(copy(on), A.me); delete c.sent; delete c.asks; } else c = RC.call.fresh();
    if (on && on === A.call) for (let i = Math.floor(r() * 4); i > 0; i--) { try { A.change(me => H.clash(me, c, A.learned, M), true); } catch (e) { throw new Error('the same thing on both: ' + e.stack); } }
    for (let i = Math.floor(r() * (on ? 6 : 25)); i >= 0; i--) H.change(c, M); while (RC.call.empty(c)) H.change(c, M, 'unit'); G.stamp(c, DEV); HAS.set(c.id, c);
    const f = (await F.make({ call: c, learned: M, dev: DEV, by: RC.store.phone() ? 'iPad' : 'phone', at: Date.now(), app: 4, photo: async id => await RC.store.photos.get(id).catch(() => null) || made, pic: () => ({ px: 30, w: 64, h: 48, up: 36, bytes: made.bytes }), had: new Map() })).file; if (OLD.length > 5) OLD.shift(); OLD.push(f); return f;
  };
  A.pickFile = then => { if (r() < .1) return; const job = (async () => { await wait(); await then([await sends()]); await wait(); })(); JOBS.add(job); job.catch(e => window.__errs.push('the other device: ' + e.stack)).finally(() => JOBS.delete(job)); };
  const m = navigator.mediaDevices, ask = m.getUserMedia.bind(m); window.STREAMS = []; m.getUserMedia = async o => { const s = await ask(o); STREAMS.push(s); return s; };
};

// runs in the page: n random taps, each followed by a look. Hands back where it got to, or what broke.
const play = async ([n, seed, make]) => {
  const r = (0, eval)('(' + make + ')')(seed), A = RC.app, trail = { list: [], push(x) { this.list.push(x); window.lastTaps(this.list.slice(-12).join('  >  ')); }, slice(...a) { return this.list.slice(...a); }, get length() { return this.list.length; } }, fail = why => ({ why, trail: trail.slice(-12), call: JSON.stringify(A.call).slice(0, 3000) }), rest = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });
  const SAY = ['', 'EL16XC1-048-230A04', 'EL16XP1-048', 'ML180UH090P48C', 'CBA25UHV-048', 'CX35-48C-6F', '24ACC636A003', 'ZZ1', '"quotes" & <b>tags</b> | bars: too', 'Test Customer', '123 Sample St', 'suction 101 head 320 outdoor 85 suction line 45 liquid line 90', 'forty five 45.5', '.38', '-5', '285', 'x'.repeat(120), 'ünïcode — 日本 🙂'];
  let most = 6, seen = {}, errs = window.__errs = window.__errs || [];
  // every other time it starts from a call that's already full, so the pages at the end get their share too
  if (r() < .6) {
    const num = (a, b, d) => (a + r() * (b - a)).toFixed(d || 0), one = list => list[Math.floor(r() * list.length)], system = () => {
      const s = RC.call.system(); s.units = { out: { kind: one(['ac', 'hp']), model: one(['EL16XC1-048-230A04', 'EL16XP1-048', 'ZZ9948A1']), serial: '', rla: '20', lra: '110' }, ...(r() < .5 ? { in: { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }, coil: { kind: 'coil', model: 'CX35-48C-6F', serial: '' } } : r() < .5 ? { in: { kind: 'ah', model: 'CBA25UHV-048', serial: '' } } : {}) };
      const all = { cap: { capRated: '45', capMeasured: num(36, 52, 1) }, capf: { capfRated: '5', capfMeasured: num(4, 6, 1) }, cool: { refr: one(['410', '454', '32', '407', '22']), suction: num(70, 170), head: num(200, 480), outdoor: num(70, 105), suctionLine: num(35, 85), liquidLine: num(75, 115), returnAir: num(70, 85), wetBulb: num(58, 72), meter: one(['txv', 'piston']) }, comp: { amps: num(8, 26), startAmps: num(80, 130) }, split: { returnAir: num(70, 85), supplyAir: num(48, 70) }, air: { supply: num(.05, .6, 2), ret: num(.05, .6, 2), filter: num(.05, .4, 2) }, gas: { gasInput: '90000', gasDial: '1', gasSeconds: num(30, 55), gasReturn: '70', gasSupply: num(100, 150), riseFrom: '40', riseTo: '70' }, zone: { zoneExtra: 'bypass', zoneSet: '.5', zoneSupply: num(.05, .7, 2), zoneReturn: num(.05, .4, 2), zoneAir: num(42, 60) } };
      for (const c in all) if (r() < .55) { s.did[c] = 1; Object.assign(s.v, all[c]); }
      for (const p of Object.keys(RC.words.PARTS)) if (r() < .08) s.marks[p] = one(['Needs attention', 'Missing', 'Good']); return s;
    };
    await RC.photos.drop(RC.photos.list(A.call).map(p => p.id)); A.now = A.blank(); A.call = Object.assign(RC.call.fresh(), { name: 'Test Customer', addr: '123 Sample St', why: 'No cooling', sys: r() < .3 ? [system(), system()] : [system()] }); A.change(() => {}, true); RC.nav.go(one(['#/found', '#/found', '#/photos', '#/unit/1.out', '#/unit/1.in', '#/options']));
  }
  const PHOTO = /^(fromPhoto|takePhotos|fromPhotos|needPhoto|usePhoto|yourPhotos|slotPhoto|snap|useRead|fixIt|mean|also|fromScreen|pasteIt|shot|useShot|addPicture|usePicture|noPicture|itShows|forMotor|itRuns|send|sendIt|sendAgain|openCall|useFile|differs)/;
  for (let i = 0; i < n; i++) {
    A.guard = 0;
    const root = document.querySelector('.card') || document.querySelector('.page'), taps = [...root.querySelectorAll('[data-go],[data-act]')].filter(b => !(b.dataset.act === 'newHouse' && r() < .6) && !(b.dataset.act === 'forgetAll' && r() < .7) && !(b.dataset.act === 'outLessons' && r() < .95)), fields = [...root.querySelectorAll('input,textarea')];
    if (!taps.length) return fail('nothing to tap on ' + RC.nav.here());
    const pics = /^#\/(customer|check|ask|picture|screenshot)/.test(RC.nav.here()); if (fields.length && r() < (pics ? .3 : .6)) { const f = fields[Math.floor(r() * fields.length)]; f.focus(); f.value = f.type === 'range' ? String(20 + Math.floor(r() * 500)) : SAY[Math.floor(r() * SAY.length)]; trail.push('type ' + f.dataset.in + ' ' + f.value.slice(0, 20)); f.dispatchEvent(new Event('input', { bubbles: true })); if (r() < .3) f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
    // now and then straight to where pictures, screenshots and files are picked, or it would hardly ever get there
    else if (r() < .03 && !A.now.sheet && !/^#\/(full|next|back|open|differ)/.test(RC.nav.here())) { trail.push('open a file @' + RC.nav.here()); RC.acts.openCall(); }
    else if (r() < .05 && !A.now.sheet && !/^#\/(full|next|back|picture|screenshot)/.test(RC.nav.here())) { const L = ['#/check/1', '#/check/1', '#/customer', '#/ask/1.cool/suction', '#/ask/1.cap/capMeasured', '#/ask/1.split/supplyAir', '#/ask/1.comp/startAmps'], to = L[Math.floor(r() * L.length)]; trail.push('go ' + to); RC.nav.go(to); }
    // (on the first page the device's Back leaves the app, also when the same page is under it once more: a window puts it there)
    else if (r() < .06 && history.state && history.state.rc2 > 0 && (A.now.sheet || JSON.parse(sessionStorage.getItem('rc2-trail')).slice(0, history.state.rc2).some(x => x !== RC.nav.here()))) { trail.push('device back'); await new Promise(ok => { addEventListener('popstate', ok, { once: true }); setTimeout(ok, 4000); history.back(); }); }
    else { const big = root.querySelector('.foot > .big, .card .big'), new2 = taps.filter(b => PHOTO.test(b.dataset.act || '')), from = new2.length && r() < (pics ? .7 : .3) ? new2 : taps, b = big && r() < (pics ? .2 : .35) ? big : from[Math.floor(r() * from.length)]; trail.push((b.dataset.go || b.dataset.act) + ' @' + RC.nav.here()); b.click(); }
    await rest(); for (const t = performance.now(); (A.busy || RC.nav.moving()) && performance.now() - t < 8000;) await new Promise(ok => setTimeout(ok, 2));
    if (errs.length) return fail(errs.join(' | '));
    const at = RC.nav.here(), pg = document.querySelector('.page'); seen[at.split('/')[1]] = (seen[at.split('/')[1]] || 0) + 1;
    if (location.hash !== at && !(trail.list[trail.length - 1] || '').startsWith('device')) { await new Promise(ok => setTimeout(ok, 30)); if (location.hash !== RC.nav.here()) return fail(`the address says ${location.hash}, the app says ${RC.nav.here()}`); }
    const big = pg && pg.querySelector('.foot > .big'); if (!big) return fail('no big button on ' + at);
    const q = big.getBoundingClientRect(); if (q.bottom > innerHeight + 1 || q.width < 100) return fail('the big button is off the screen on ' + at);
    if (document.documentElement.scrollWidth > innerWidth + 1) return fail('wider than the screen on ' + at);
    if (/undefined|NaN|\[object|null\b/.test(pg.innerText.replace(/x{20,}/g, ''))) return fail(`"${pg.innerText.match(/.{0,30}(undefined|NaN|\[object|null\b).{0,20}/)[0]}" on ` + at);
    if (A.trouble && A.trouble !== 'picture') return fail('it stopped saving: ' + A.trouble);
    if (!at.startsWith('#/scan/') && RC.camera.at.on) return fail('the camera is on, and it’s on ' + at);
    // now and then the technician looks at it for a moment, so what's under way gets its time
    if (JOBS.size && r() < .6) { await Promise.all([...JOBS]); for (const t = performance.now(); /^Opening it$/m.test(document.querySelector('.page').innerText) && performance.now() - t < 3000;) await new Promise(ok => setTimeout(ok, 5)); const now = RC.nav.here().split('/')[1]; if (now === 'open') seen.open = (seen.open || 0) + 1; } else if (r() < .06) await new Promise(ok => setTimeout(ok, r() * 260)); else if (at.startsWith('#/scan/') && r() < .4) for (const t = performance.now(); RC.nav.here() === at && RC.camera.at.on !== !!RC.camera.at.why && performance.now() - t < 2500;) await new Promise(ok => setTimeout(ok, 20));
    if (A.call.sys.length > 6) return fail('more than six systems'); if (A.call.os.length > most) return fail(A.call.os.length + ' options');
  }
  // what's still under way comes to its end, also what starts right after it: a file that's ready goes to the share menu
  for (let t = performance.now(), still = 0; performance.now() - t < 9000 && still < 3;) { still = JOBS.size || /Adding |Reading the plate|Reading your picture|Reading it/.test(document.querySelector('.page').innerText) ? 0 : still + 1; await new Promise(ok => setTimeout(ok, 20)); }
  if (JOBS.size) return fail('a photo never got in'); if (errs.length) return fail(errs.join(' | '));
  await RC.store.waiting(); const live = STREAMS.filter(s => s.getTracks().some(t => t.readyState === 'live')).length; if (live > (RC.nav.here().startsWith('#/scan/') ? 1 : 0)) return fail(live + ' cameras are on, and it’s on ' + RC.nav.here());
  // every photo that a call or the technician's own parts name is there, both copies of it
  const named = [...[A.call, ...A.done.map(x => x.call)].flatMap(c => (c.photos || []).map(p => p.id)), ...Object.values(A.learned.pics)], kept = (await RC.store.photos.names()).map(String), gone = named.filter(id => !kept.includes(id) || !kept.includes(id + '.s')); if (gone.length) return fail('photos that are gone: ' + gone.join(', ')); if (kept.length / 2 > new Set(named).size) return fail(kept.length / 2 - new Set(named).size + ' photos nobody names');
  // only in memory, so it's not there any more after opening the app again: what the last picture or the last paste left to say, a picture beside a number,
  // Say it that was open (what was said is kept), the other side of a picture, and Show how it works that was still playing
  const here = RC.nav.here(), text = document.querySelector('.page').innerText, loose = !!A.now.note || A.now.talk || A.now.face === 'new' || A.now.film >= 0 || !!document.querySelector('.beside') || /nothing to paste yet|Nothing was pasted|Pasting is turned off/.test(text);
  return { seen, loose, call: JSON.stringify(A.call), here, text, photos: named.length, lessons: await RC.store.lessons.count(), got: !!(A.now.plate && A.now.plate.got) };
};

(async () => {
  const maker = await chromium.launch(), reel = await film(maker, [[PLATES.condenser, 20]], { w: 480, h: 640 }); await maker.close();
  const HOUSE = fs.readFileSync(path.join(__dirname, 'house.js'), 'utf8'), s = await serve(), b = await shoot(reel), make = `seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }`; let bad = 0; const went = {};
  await Promise.all(Object.keys(SIZES).filter(z => !ONLY || z === ONLY).flatMap(z => [0, 1].map(async k => {
    const seed = FIRST + k, c = await b.newContext({ ...SIZES[z], serviceWorkers: 'block', reducedMotion: 'reduce' }); await c.addInitScript(() => { window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message))); addEventListener('unhandledrejection', e => window.__errs.push(String(e.reason))); });
    let taps = ''; await c.exposeFunction('lastTaps', t => { taps = t; });
    const start = async n => { const p = await c.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(pretend, [seed * 77 + n, make, HOUSE]); return p; }; let p = await start(0), last = null;
    try {
      const PART = 250;
      for (let n = 0; n < TAPS; n += PART) {
        const got = await p.evaluate(play, [PART, seed * 1000 + n, make]); if (got.why) throw new Error(`${got.why}\n    after ${got.trail.join('  >  ')}\n    ${got.call}`);
        for (const x in got.seen) went[x] = (went[x] || 0) + got.seen[x];
        // close the app and open it again: the same call, the same page, the same words
        await p.evaluate(() => RC.store.waiting()); await p.close(); p = await start(n + 1); last = got;
        const now = await p.evaluate(() => ({ call: JSON.stringify(RC.app.call), here: RC.nav.here(), text: document.querySelector('.page').innerText }));
        if (now.call !== got.call) { const a = JSON.parse(got.call), b = JSON.parse(now.call); throw new Error('the call isn’t the same after opening it again: ' + [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => `${k} was ${String(JSON.stringify(a[k])).slice(0, 500)} and is ${String(JSON.stringify(b[k])).slice(0, 500)}`).join('\n    ') + '\n    after ' + taps); }
        // a photo of a plate is only in memory: with nothing read off it yet, that page goes back to where it was started from. So is a file that was picked
        const photo = got.here.startsWith('#/read/') && !got.got, [, name, , key, how, f] = got.here.split('/'), home = photo && [got.here.replace('/read/', '/unit/'), '#/call'].includes(now.here) || got.here === '#/open' && now.here === '#/call' || got.here === '#/screenshot' && now.here === '#/customer' || name === 'picture' && now.here === (f ? `#/${how}/${key}/${f}` : '#/check/' + key); if (now.here !== got.here && got.here !== '#/full' && !home) throw new Error(`it was left on ${got.here} and opened on ${now.here}`);
        if (now.here === got.here && !now.here.startsWith('#/scan/') && !got.loose && now.text !== got.text) throw new Error(`${now.here} said "${got.text}", and now "${now.text}"`);
        // the app's own Back arrow gets to the call page, however deep it was
        const deep = await p.evaluate(async () => { for (let i = 0; i < 60; i++) { if (RC.app.now.sheet) RC.acts.shut(); if (RC.nav.here() === '#/call') return 0; const k = document.querySelector('.back'); if (k) k.click(); else document.querySelector('.foot > .big').click(); await new Promise(ok => setTimeout(ok, 8)); } return RC.nav.here(); }); if (deep) throw new Error('Back never got to the call page, but to ' + deep);
      }
      console.log(`ok      ${z}, seed ${seed}: ${TAPS} taps. ${last.photos} photos and ${last.lessons} lessons at the end`);
    } catch (e) { bad++; console.log(`FAILED  ${z}, seed ${seed}: ${String(e.message).slice(0, 2600)}${/navigation/.test(e.message) ? '\n    after ' + taps : ''}`); }
    await c.close();
  })));
  console.log('Pages it saw: ' + Object.entries(went).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + ' ' + n).join(', ')); await b.close(); await s.stop(); tidy(reel); process.exitCode = bad ? 1 : 0;
})();
