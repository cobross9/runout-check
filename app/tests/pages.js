// Opens every page at the phone's and the iPad's size with made-up calls, and checks that nothing is cut off, covered, wider than the
// screen, squeezed to a sliver, too small to tap (44 by 44), or a tap that leads nowhere. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/pages.js [phone|ipad|ipadtouch|small|tall|sideways|standing|half|typing|ipadtyping]     the sizes to look at; none = phone and iPad
//   PICTURES=<folder outside the repo> node app/tests/pages.js   also keeps a picture of every page
//   JUST='photo|plate' node app/tests/pages.js   only the pages with that in their name, to look at a few again quickly
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { serve } = require('./serve'), { APPLE } = require('./tap');
const SIZES = { phone: [384, 638, true], ipad: [1376, 893], ipadtouch: [1376, 893, true], small: [360, 560, true], tall: [430, 780, true], sideways: [832, 304, true], standing: [1032, 1237], half: [688, 893],
  // with the on-screen keyboard up. Android makes the page itself shorter; on an iPad the app does (js/start.js, fit).
  typing: [384, 338, true], ipadtyping: [1376, 893] }, TYPING = { typing: 338, ipadtyping: 470 };
const KEEP = process.env.PICTURES, JUST = process.env.JUST ? new RegExp(process.env.JUST) : null;

// ---- made-up calls. Each page is an address, with what's on the screen while it's open.
const AC = { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5818C01234', rla: '20', lra: '110' }, HP = { kind: 'hp', model: 'EL16XP1-048-230A04', serial: '', rla: '20', lra: '110' }, FU = { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }, AH = { kind: 'ah', model: 'CBA25UHV-048', serial: '' }, COIL = { kind: 'coil', model: 'CX35-48C-6F', serial: '' };
const FULL = { units: { out: AC, in: FU, coil: COIL }, did: { cap: 1, cool: 1, comp: 1, split: 1, air: 1 }, v: { capRated: '45', capMeasured: '41.5', suction: '118', head: '332', suctionLine: '51', liquidLine: '92', outdoor: '85', meter: 'txv', amps: '16', startAmps: '104', returnAir: '77', wetBulb: '65', supplyAir: '58', supplyWet: '55', supply: '.38', ret: '.42', filter: '.15' } };
const marks = (...list) => Object.fromEntries(list.map(p => [p, 'Needs attention']));
const LONG = { name: 'Alexandria Montgomery-Featherstonehaugh', addr: '12345 North Sampleville Boulevard, Building 4, Unit 210', why: 'Upstairs never gets cool after 3 pm and the fan is loud' };

// runs once inside the page: made-up photos and made-up readings of a plate, so every page about them can be opened without a camera and
// without reading anything. What the reader and the camera really do is in scan.js, and what's kept of a photo in photos.js
const pretend = () => {
  const A = RC.app, T = RC.photos, R = RC.reader, draw = (w, h, text) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#7d868c'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9ecee'; x.fillRect(w * .1, h * .2, w * .8, h * .6); x.fillStyle = '#111'; x.font = '600 ' + Math.round(h / 12) + 'px Lexend'; (text || ['MADE UP']).forEach((t, i) => x.fillText(t, w * .16, h * (.36 + i * .14))); return c; };
  const pair = (w = 1600, h = 1200) => { const c = draw(w, h); return { big: T.copy(c, 1600, .6), small: T.copy(c, 400, .6) }; }, saw = (v, o) => ({ v, known: true, alts: [], sug: [], ...o });
  // a photo on the call, of something; the technician's own one of a new part
  const put = async (...a) => { const id = await T.put(...a); A.draw(); return id; };
  window.snap = (of, s = 0, w, h) => put(pair(w, h), { s, of }); window.mine = name => put(pair(), { own: name });
  // a photo of a plate, held upright or on its side, and what comes of it: a reading, 'never' (still reading), 'none', or what went wrong
  const read = R.read, open = R.open, close = R.close, pick = A.pick;
  window.plate = async (key, rep, tall) => {
    const src = draw(tall ? 1200 : 1600, tall ? 1600 : 1200, ['MODEL NO.  ML14XC1-036-230A02', 'SERIAL NO.  5819C04512', 'RLA 16.7   LRA 79']); A.pick = (o, then) => then(['photo']); R.open = async () => { if (rep === 'photo') throw { code: 'photo' }; return src; };
    R.read = async () => { if (rep === 'never') return new Promise(() => {}); if (rep === 'load' || rep === 'broken') throw { code: rep }; if (rep === 'none') return { near: {}, words: {}, from: { src } }; return { near: {}, words: { hits: {} }, from: { src }, ...rep }; };
    R.close = () => ({ canvas: draw(1200, 1000, ['MODEL NO.  ML14XC1-036', 'SERIAL NO.  5819C04512']), ar: 1.2, need: [.1, .2, .8, .6], rings: [[.1, .25, .7, .12], [.1, .39, .7, .12]] });
    RC.acts.fromPhoto(key); for (let i = 0; i < 200; i++) { await new Promise(ok => setTimeout(ok, 5)); const s = document.querySelector(rep === 'never' ? '.sweep' : '.saids, .p-read .rows, .box, .p-read .foot [data-act^=typeIt]'); if (s) break; } Object.assign(R, { read, open, close }); A.pick = pick;
  };
  window.saw = saw; window.RIGHT = { model: saw('ML14XC1-036-230A02'), serial: saw('5819C04512'), rla: saw('16.7'), lra: saw('79'), refr: saw('R-410A') };
  // a screenshot of a call with made-up words, and what comes of it: 'read', 'never' (still reading), 'none', or what went wrong. wide: an iPad's
  window.job = async (what, wide, rows) => {
    const size = wide ? [2752, 2064] : [1080, 2340], tall = wide ? 34 : 42, c = document.createElement('canvas'); [c.width, c.height] = size; const x = c.getContext('2d'); x.fillStyle = '#f3f5f7'; x.fillRect(0, 0, ...size); x.fillStyle = '#1c242c'; x.font = `500 ${tall}px Lexend`;
    const L = (rows || SCREEN).map(([t, right], i) => { const x0 = wide && right ? 1420 : 80, y0 = 150 + (wide ? right ? (i - 7) * 74 : i * 74 : i * 88); x.fillText(t, x0, y0 + tall * .8); return { t, x0, x1: x0 + x.measureText(t).width, y0, y1: y0 + tall }; }), { lines, open } = R; A.pick = (o, then) => then(['picture']);
    R.open = async () => { if (what === 'photo') throw { code: 'photo' }; return c; }; let asked = 0; R.lines = async () => { asked = 1; if (what === 'never') return new Promise(() => {}); if (what === 'load' || what === 'slow') throw { code: what }; return what === 'none' ? [] : L; };
    RC.acts.fromScreen(); for (let i = 0; i < 200; i++) { await new Promise(ok => setTimeout(ok, 5)); if (what === 'never' ? asked : document.querySelector('.p-screenshot [data-act=useShot], .p-screenshot .foot [data-act=up]')) break; } Object.assign(R, { lines, open }); A.pick = pick;
  };
  const SCREEN = [['DASHBOARD'], ['LOCATION / BILL TO'], ['Test Customer'], ['Ask Atlas'], ['Contact details'], ['SCHEDULED'], ['Mon, Jan 5'], ['Type: Service', 1], ['Business Unit: HVAC Service', 1], ['Job summary: No cooling', 1], ['Issue: No cooling', 1], ['Special Instruc: Gate code on file', 1], ['Address', 1], ['123 Sample St', 1], ['Sampletown, TX 75000', 1], ['TAX ZONE', 1], ['Sample County', 1]];
  window.LONGER = SCREEN.map(([t, r]) => [t === 'Test Customer' ? 'Alexandria Montgomery-Featherstonehaugh' : t === 'Issue: No cooling' ? 'Issue: Loud noise, customer says it starts at night and stops in the morning' : t === '123 Sample St' ? '12345 North Sampleville Boulevard, Building 4' : t.replace('Job summary: No cooling', 'Job summary: Outdoor unit makes a loud noise'), r]);
  // Readings from pictures, picked from the list ('1') or from a number ('1.cool', 'ask/head'). Each one is what js/shot.js would say of it: [which
  // screen, its numbers, the refrigerant (null: still looking), false when they don't fit together], or 'wide', 'tall' and 'long' for one it can't
  // read, 'photo' for one that won't open, 'never' while it's still reading
  const PART = { cool: [.0398, .1557, .9204, .1591], split: [.0399, .1243, .9203, .1583], cap: [.04, .3546, .92, .1549] }, SPOT = { suction: [.1657, .1701, .2077, .0348], head: [.6266, .1701, .2077, .0348], suctionLine: [.1876, .25, .164, .0352], liquidLine: [.6484, .25, .1648, .0352], returnAir: [.1867, .1379, .1665, .0348], supplyAir: [.6493, .1379, .164, .0352], wetBulb: [.1867, .2182, .1581, .0352], supplyWet: [.6493, .2182, .164, .0352], rated: [.185, .4447, .1665, .0352], measured: [.3019, .3678, .2069, .0424], amps: [.12, .3678, .12, .0424], volts: [.62, .3678, .16, .0424] };
  window.picked = async (key, from, list) => {
    const [how, f] = from.split('/'), { open, wake } = R, { scan, which } = RC.shot, saw = new Map(), wait = () => new Promise(() => {}); let n = 0, over = false; A.pick = (o, then) => then(list);
    R.wake = async () => {}; R.open = async x => { if (x === 'photo') { n++; throw { code: 'photo' }; } const c = x === 'wide' ? draw(1600, 1200) : x === 'tall' ? draw(1200, 1600) : draw(1080, 2398); saw.set(c, x); return c; };
    RC.shot.scan = async c => { const x = saw.get(c); n++; if (x === 'never') { over = true; return wait(); } return Array.isArray(x) ? { kind: x[0], v: x[1], own: {}, fits: x[3] !== false, low: .9, part: PART[x[0]], marks: Object.keys(x[1]).map(k => SPOT[k]), size: 1189 } : null; };
    RC.shot.which = async (c, size, x) => x[2] === null ? wait() : x[2] || '';
    RC.acts.addPicture(key, how, f); for (let i = 0; i < 400 && !(over || n === list.length); i++) await new Promise(ok => setTimeout(ok, 5));
    for (let i = 0; i < 60 && !document.querySelector('[data-act=usePicture], [data-act=noPicture], .beside, .sweep'); i++) await new Promise(ok => setTimeout(ok, 5)); await new Promise(ok => setTimeout(ok, 30)); Object.assign(R, { open, wake }); Object.assign(RC.shot, { scan, which }); A.pick = pick;
  };
  window.COOL = ['cool', { suction: '118.0', head: '332.0', suctionLine: '51.0', liquidLine: '92.0' }, '410']; window.AIR = ['split', { returnAir: '76.4', supplyAir: '57.3', wetBulb: '64.1', supplyWet: '55.6' }]; window.WARM = ['split', { returnAir: '68.2', supplyAir: '117.4' }]; window.CAP = ['cap', { rated: '45.0', measured: '38.2' }]; window.UNDER = ['cap', { rated: '45.0', amps: '5.2', volts: '361.0' }];
  // the part of a screen that stays with a capacitor's reading
  window.clip = (of, s = 0) => put({ ...pair(994, 371), fit: true }, { s, of });
  // The other device: its call, the file it sends of it, and that file being picked here. comes: one that can't be read when it's a word
  const G = RC.merge, OTHER = 'dotherdevice', tidy = c => { RC.call.settle(c, RC.call.nothing()); G.stamp(c, OTHER); return c; }, until = async f => { for (let i = 0; !f(); i++) { if (i > 800) throw new Error('it never came: ' + f); await new Promise(ok => setTimeout(ok, 5)); } };
  window.theirs = (sys, o) => tidy(Object.assign(RC.call.fresh(), { name: 'Test Customer', addr: '123 Sample St', why: 'No cooling', sys: sys.map(x => Object.assign(RC.call.system(), JSON.parse(JSON.stringify(x)))) }, o));
  window.parcel = async (c, at = Date.now()) => (await RC.parcel.make({ call: c, learned: RC.call.nothing(), dev: OTHER, by: RC.store.phone() ? 'iPad' : 'phone', at, app: 4, photo: id => RC.store.photos.get(id), pic: () => null, had: new Map() })).file;
  window.comes = async f => { const was = A.pickFile, open = RC.parcel.open; if (typeof f === 'string') RC.parcel.open = async () => { if (f === 'never') return new Promise(() => {}); throw { code: f }; }; A.pickFile = then => then([f]); RC.acts.openCall(); A.pickFile = was; await until(() => RC.nav.here() === '#/open' && (f === 'never' || document.querySelector('.h').innerText !== 'Opening it')); RC.parcel.open = open; if (typeof f !== 'string' && /won’t open/.test(document.querySelector('.h').innerText)) throw new Error('its own file won’t open'); };
  // the same call on both: it came from there, then here and there (what each one does to it), and it's sent once more
  window.both = async (sys, o, here, there, at) => { const c = theirs(sys, o); await comes(await parcel(c)); await RC.acts.useFile(); await until(() => !RC.nav.moving() && RC.nav.here() === '#/call'); if (here) A.change(here, true); if (there) there(c); await comes(await parcel(tidy(c), at)); return c; };
  // the nth thing it asks about
  window.asks = async n => { await RC.acts.useFile(); await until(() => !RC.nav.moving() && RC.nav.here() === '#/differ/1'); for (let i = 1; i < n; i++) { RC.acts.differs('mine'); await until(() => !RC.nav.moving()); } };
  // a photo that's on a call but not on this device, and some that are
  window.shots = async (n, of = '') => { const out = []; for (let i = 0; i < n; i++) { const id = 'p' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(36).padStart(2, '0')).join(''), x = pair(200, 150), rec = q => ({ bytes: q.bytes.buffer, type: 'image/jpeg', w: q.w, h: q.h, put: Date.now() }); await RC.store.photos.put([[id, rec(x.big)], [id + '.s', rec(x.small)]]); out.push({ id, s: 0, of, at: Date.now() }); } return out; };
  // the window that sends it: ready, or how: 'slow' (it takes a moment), 'failed', 'saved' (to Downloads)
  window.sends = async how => { const { make } = RC.parcel, { send } = RC, say = console.error; if (how === 'slow') RC.parcel.make = () => new Promise(() => {}); if (how === 'failed') { console.error = () => {}; RC.parcel.make = async () => { throw new Error('made up'); }; } if (how === 'saved') RC.send = async f => ({ how: 'saved', name: f.name }); RC.acts.send(); await new Promise(ok => setTimeout(ok, how ? 330 : 60)); if (how === 'saved') { RC.acts.sendIt(); await until(() => /Downloads/.test(document.querySelector('.card .h').innerText)); } RC.parcel.make = make; RC.send = send; console.error = say; };
  window.sent = (at, more) => { const c = A.call; G.stamp(c, A.me); c.sent = { at, n: c.log.seen[A.me] || 0, own: A.ownPhotos(c), ...more }; A.draw(); };
  // the camera without a camera: only what its page shows
  RC.camera.start = () => {};
  window.cam = o => { Object.assign(RC.camera.at, { on: false, why: '', says: '', canLight: false, light: false, taking: false }, o); A.draw(); };
};

// runs inside the page: hands back what's wrong with what's on the screen
const look = () => {
  const bad = [], W = innerWidth, H = innerHeight, layer = document.querySelector('.card') || document.querySelector('.page'), TAP = '[data-go],[data-act],input,textarea,[role=slider]', name = el => `"${(el.getAttribute('aria-label') || el.innerText || el.dataset.in || el.className || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const scrollers = [...document.querySelectorAll('.words, .card-in, .compare, .wide-table, .things.long, .strip')], tops = scrollers.map(e => [e, e.scrollTop, e.scrollLeft]);
  for (const e of scrollers) if (e.scrollWidth > e.clientWidth + 1 && !e.matches('.wide-table, .strip')) bad.push(`.${e.className} is ${e.scrollWidth - e.clientWidth} too wide`);
  if (document.documentElement.scrollWidth > W) bad.push('the page is wider than the screen');
  // every tap leads to a page that exists or does something, and what's typed goes somewhere
  for (const el of document.querySelectorAll('[data-go],[data-act],[data-in]')) {
    const { go, act, in: field } = el.dataset;
    if (go && !RC.pages[go.split('/')[1]] || act && typeof RC.acts[act.split(':')[0]] !== 'function' || field && typeof RC.inputs[field.split(':')[0]] !== 'function') bad.push(`${name(el)} leads nowhere: ${go || act || field}`);
  }
  for (const el of layer.querySelectorAll(TAP)) {
    if (!el.getClientRects().length) continue; // not on this size
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect(), hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h.closest(TAP) === el || h.closest('label') && h.closest('label').contains(el)); };
    // the middle, or any other spot of it: a big area may have a smaller button standing on it
    let cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (!hit(cx, cy)) { cy = r.bottom - 23; if (!hit(cx, cy)) { bad.push(`${name(el)} is covered`); continue; } }
    let a = 0, b = 0, c = 0, d = 0;
    while (a < 60 && hit(cx - a - 1, cy)) a++; while (b < 60 && hit(cx + b + 1, cy)) b++; while (c < 60 && hit(cx, cy - c - 1)) c++; while (d < 60 && hit(cx, cy + d + 1)) d++;
    if (a + b + 1 < 43.5 || c + d + 1 < 43.5) bad.push(`${name(el)} is only ${a + b + 1} by ${c + d + 1}`);
  }
  for (const [e, t, l] of tops) { e.scrollTop = t; e.scrollLeft = l; }
  const big = layer.querySelector('.foot > .big'); if (big) { const r = big.getBoundingClientRect(); if (r.bottom > H + .5 || r.top < 0 || r.right > W + .5) bad.push('the big button is off the screen'); if (big.scrollWidth > big.clientWidth + 1) bad.push('the big button cuts its words'); }
  // words that only a computer would say
  const odd = layer.innerText.match(/.{0,30}(undefined|NaN|\[object|Infinity|\bnull\b).{0,20}/); if (odd) bad.push(`it says "${odd[0]}"`);
  // words: cut off by their own box, past the edge of the screen, or lying on other words
  const seen = [], walk = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement, st = getComputedStyle(el); if (st.visibility === 'hidden' || el.closest('textarea')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 1 || r.bottom <= 0 || r.top >= H) continue;
      if (/hidden|clip/.test(st.overflowY) && r.top >= el.getBoundingClientRect().bottom - 1) continue; // past the last line that shows, which ends with …
      const b = { left: 0, right: W, top: 0, bottom: H }; for (let e = el; (e = e.parentElement.closest('.words, .card-in, .wide-table, .compare, .things, .foot, .top, .picture')); ) { const q = e.getBoundingClientRect(); b.left = Math.max(b.left, q.left); b.right = Math.min(b.right, q.right); b.top = Math.max(b.top, q.top); b.bottom = Math.min(b.bottom, q.bottom); }
      if (!el.closest('.wide-table') && (r.left < b.left - 1 || r.right > b.right + 1)) { if (!el.closest('.fact')) bad.push(`"${n.nodeValue.trim().slice(0, 40)}" runs past its edge`); }
      if (r.top < b.top - 1 || r.bottom > b.bottom + 1) continue; // scrolled away for now
      const own = /hidden|clip/.test(st.overflowX) ? el.getBoundingClientRect().right : W; // shortened with …, so it ends where its box does
      seen.push({ n, r: { left: r.left, right: Math.min(r.right, own), top: r.top, bottom: r.bottom }, t: n.nodeValue.trim().slice(0, 30) });
    }
    if (/hidden|clip/.test(st.overflowX) && el.scrollWidth > el.clientWidth + 1 && !el.closest('.fact')) bad.push(`"${n.nodeValue.trim().slice(0, 40)}" is cut off`);
  }
  const stuck = el => el.closest('.item, .table-title');
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const x = seen[i], y = seen[j]; if (x.n === y.n || stuck(x.n.parentElement) !== stuck(y.n.parentElement)) continue;
    const w = Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left), h = Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top);
    if (w > 2 && h > 6) bad.push(`"${x.t}" lies on "${y.t}"`);
  }
  // pictures squeezed to a sliver: how tall and wide each one is really drawn inside its box
  const drawn = [...layer.querySelectorAll('.picture img, .band img, .slider img')].map(e => { const r = e.getBoundingClientRect(), k = e.naturalWidth ? Math.min(r.width / e.naturalWidth, r.height / e.naturalHeight) : 0; return [e.src.split('/').pop(), e.naturalWidth * k, e.naturalHeight * k, !!e.closest('.one, .still, .slider')]; });
  for (const [n, w, h, alone] of drawn) if (w && Math.max(w, h) < (alone ? 80 : 30)) bad.push(`the picture ${n} is only ${Math.round(w)} by ${Math.round(h)}`);
  const goes = scrollers.filter(e => e.matches('.words, .card-in, .compare') && e.scrollHeight > e.clientHeight + 1).map(e => e.scrollHeight - e.clientHeight);
  if (!document.fonts.check('600 20px Lexend')) bad.push('the font isn’t there');
  return { bad: [...new Set(bad)], scrolls: Math.max(0, ...goes) };
};

// the same for each field on the page, with the keyboard up: the field and the big button are both in sight, and neither covers the other
const type = high => {
  const root = document.getElementById('app'), bad = [], layer = document.querySelector('.card') || document.querySelector('.page'), fields = [...layer.querySelectorAll('.field')], before = [root.style.height, root.style.top];
  if (high < innerHeight) { root.style.height = high + 'px'; root.style.top = '0px'; }
  for (const f of fields) {
    f.focus(); f.scrollIntoView({ block: 'nearest' }); const r = f.getBoundingClientRect(), nm = f.getAttribute('aria-label') || f.dataset.in, big = layer.querySelector('.foot > .big'), q = big && big.getBoundingClientRect(), at = (x, y) => { const h = document.elementFromPoint(x, y); return h === f; };
    if (r.top < 0 || r.bottom > high + .5) bad.push(`${nm} isn't in sight (${r.top.toFixed(0)} to ${r.bottom.toFixed(0)} of ${high})`); else if (![r.top + 5, r.top + r.height / 2, r.bottom - 5].every(y => at(r.left + 20, y))) bad.push(`${nm} is partly covered`);
    if (q && (q.bottom > high + .5 || q.top < 0)) bad.push('the big button is off the screen'); if (q && q.top < r.bottom - .5 && q.bottom > r.top) bad.push('the big button lies on ' + nm);
  }
  const more = high < innerHeight ? [] : look().bad; [root.style.height, root.style.top] = before; return { bad: [...new Set([...bad, ...more])], fields: fields.length };
};

(async () => {
  const sizes = process.argv.slice(2).filter(x => SIZES[x]), s = await serve(), b = await chromium.launch(); let failed = 0;
  const one = async size => {
    const [width, height, isMobile] = SIZES[size], log = [], long = []; let pages = 0;
    const c = await b.newContext({ viewport: { width, height }, screen: isMobile && width > height ? { width: height + 60, height: width } : { width, height: height + 60 }, isMobile: !!isMobile, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(), errors = [];
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); if (!isMobile || Math.min(width, height) >= 600) await p.addInitScript(APPLE);
    await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(() => document.fonts.ready); await p.evaluate(`window.look = ${look}; window.typeIn = ${type}; (${pretend})()`);
    // puts a call on the screen and opens an address, then maybe does one more thing (then runs in the page)
    const page = async (name, sys, go, o = {}, then = '') => {
      if (JUST && !JUST.test(name)) return;
      const t0 = Date.now(), got = await p.evaluate(async ([sys, go, o, then, high]) => {
        const A = RC.app; A.now = A.blank(); A.trouble = '';
        if (sys) { A.call = Object.assign(RC.call.fresh(), { name: 'Test Customer', addr: '123 Sample St', why: 'No cooling', sys: sys.map(x => Object.assign(RC.call.system(), JSON.parse(JSON.stringify(x)))) }, o); if (!sys.length) A.call.sys = [RC.call.system()]; A.change(() => {}, true); }
        if (o.trouble) A.trouble = o.trouble;
        // always from another page, so nothing of the time before is left on it
        if (RC.nav.here() === go) RC.nav.swap(go === '#/call' ? '#/customer' : '#/call'); RC.nav.swap(go);
        if (then) { await (0, eval)(`(async () => { const A = RC.app, D = RC.acts; ${then} })()`); }
        await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
        if (high) { const t = typeIn(high); return { bad: t.bad, fields: t.fields, scrolls: 0, at: RC.nav.here() }; }
        return { ...look(), at: RC.nav.here() };
      }, [sys, go, o, then, TYPING[size]]);
      if (TYPING[size] && !got.fields) return;
      pages++; if (process.env.SLOW && Date.now() - t0 > 700) console.log(`${size}, ${name}: ${Date.now() - t0} ms`);
      if (got.at !== go && !then) got.bad.push('it went to ' + got.at);
      if (got.bad.length) { failed++; log.push(`  ${name} (${go}): ${got.bad.join('; ')}`); }
      if (got.scrolls) long.push(`${name} ${got.scrolls}`);
      if (KEEP) { fs.mkdirSync(KEEP, { recursive: true }); await p.screenshot({ path: path.join(KEEP, `${size}-${name.replace(/[^a-z0-9]+/gi, '-')}.png`) }); }
    };
    const none = { name: '', addr: '', why: '' };
    // ---- the call
    await page('empty call', [], '#/call', none);
    await page('empty call with one to put back', [], '#/call', none, `A.done = [{ id: 'a', at: Date.now() - 864e5, sent: false, call: { name: 'Sample Two', addr: '456 Sample Ave' } }]; A.ready = true; A.draw();`);
    await page('put a call back', null, '#/back');
    await page('put a call back, delete', null, '#/back', {}, `D.delOn();`);
    await p.evaluate(() => { RC.app.done = []; });
    await page('call, a plate', [{ units: { out: AC } }], '#/call'); await page('call, full', [FULL], '#/call'); await page('call, heat pump', [{ units: { out: HP, in: AH } }], '#/call');
    await page('call, a long name', [FULL], '#/call', LONG); await page('call, two systems', [FULL, { units: { out: AC } }], '#/call', { at: 1 }); await page('call, six systems', [FULL, FULL, FULL, FULL, FULL, FULL], '#/call');
    await page('call, a lot marked', [{ ...FULL, marks: marks('Contactor', 'Compressor', 'Igniter', 'Filter', 'Drain') }], '#/call');
    await page('customer', [], '#/customer', none); await page('customer, filled', [], '#/customer'); await page('customer, own reason', [], '#/customer', LONG); await page('customer, a very long reason', [], '#/customer', { ...LONG, why: (LONG.why + '. ').repeat(5).trim() }); await page('call, a very long reason', [FULL], '#/call', { ...LONG, why: (LONG.why + '. ').repeat(5).trim() });
    // ---- the customer, from a screenshot
    const nothing = no => `Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { read: async () => { ${no ? `throw new DOMException('x', 'NotAllowedError')` : 'return []'}; } } }); D.pasteIt(); await new Promise(ok => setTimeout(ok, 60));`;
    await page('customer, nothing to paste', [], '#/customer', none, nothing()); await page('customer, pasting not allowed', [], '#/customer', none, nothing(1));
    for (const wide of [0, 1]) {
      const t = wide ? ', an iPad’s' : '', J = (what, rows) => `await job('${what}', ${wide}, ${rows || 'null'});`;
      await page('a screenshot, reading' + t, [], '#/customer', none, J('never')); await page('a screenshot, read' + t, [], '#/customer', none, J('read')); await page('a screenshot, long words' + t, [], '#/customer', none, J('read', 'LONGER')); await page('a screenshot, was' + t, [], '#/customer', LONG, J('read')); await page('a screenshot, not known' + t, [], '#/customer', none, J('read', 'LONGER.slice(2, 12)')); await page('a screenshot, nothing in it' + t, [], '#/customer', none, J('none'));
      for (const f of ['name', 'addr', 'why']) { const own = f === 'why' ? `if (!A.now.shot.own) D.whyOwn();` : ''; await page(`a screenshot, the lines for ${f}${t}`, [], '#/customer', none, J('read', 'LONGER') + `${own} D.shotBox('${f}');`); await page(`a screenshot, all lines for ${f}${t}`, [], '#/customer', LONG, J('read', 'LONGER') + `${own} D.shotBox('${f}'); D.shotMore();`); await page(`a screenshot, typing ${f}${t}`, [], '#/customer', none, J('read', 'LONGER') + `${own} D.shotBox('${f}'); D.shotType();`); }
    }
    for (const bad of ['photo', 'load', 'slow']) await page('a screenshot, ' + bad, [], '#/customer', none, `await job('${bad}', 0);`);
    await page('pasted words', [], '#/customer', none, `const e = new ClipboardEvent('paste', { clipboardData: new DataTransfer(), bubbles: true }); e.clipboardData.setData('text/plain', 'New job for you\\nTest Customer\\n123 Sample St, Sampletown\\nNo cooling, upstairs, and the customer would like a call before you come\\nTomorrow 8 to 10 AM'); document.body.dispatchEvent(e); D.shotLine(1); D.shotBox('addr'); D.shotLine(2);`);
    for (const [k, u] of [['out', AC], ['in', FU], ['coil', COIL]]) {
      await page('unit ' + k, [{ units: {} }], '#/unit/1.' + k, {}, `A.recent = [{ kind: 'ac', model: 'EL16XC1-048-230A04' }, { kind: 'furnace', model: 'ML180UH090P48C' }, { kind: 'coil', model: 'CX35-48C-6F' }]; A.draw();`); await page('unit, in ' + k, [{ units: { [k]: u } }], '#/unit/1.' + k);
      await page('plate ' + k, [{ units: {} }], '#/plate/1.' + k); await page('plate, typed ' + k, [{ units: { [k]: u } }], '#/plate/1.' + k);
    }
    await page('plate, not known', [{ units: { out: { kind: 'ac', model: 'ZZ9948A1', serial: '', rla: '', lra: '' } } }], '#/plate/1.out');
    await page('readings', [FULL], '#/readings/1'); await page('marked', [FULL], '#/marked/1');
    // ---- scanning a plate, what it read, and what can go wrong
    const NEAR = `{ near: { model: saw('4ATB5O36A1OOOAA', { known: false, sug: ['4A7B5O36A1OOOAA', '4ATB5036A1000AA'].map(v => ({ v })), alts: [{ v: '4AT85O36A1OOOAA' }] }) }, serial: saw('5919C12345') }`, FIX = `{ ...RIGHT, model: saw('ML180UH090P48C', { alts: [{ v: 'ML180UH09OP48C' }, { v: 'ML18OUH090P48C' }] }), serial: saw('5918E0/7733') }`, ODD = `{ near: { model: saw('HX4827KT', { known: false }) }, serial: saw('2105123456'), rla: saw('17.9'), lra: saw('96') }`;
    for (const [k, u] of [['out', {}], ['in', {}], ['any', {}]]) await page('scan ' + k, [{ units: u }], '#/scan/1.' + k, {}, `cam({ on: true });`); await page('scan, starting', [{ units: {} }], '#/scan/1.out', {}, `cam({});`);
    await page('scan, light and a hint', [FULL, { units: {} }], '#/scan/2.coil', {}, `cam({ on: true, canLight: true, says: 'Reading the photo' });`); for (const why of ['denied', 'nocam', 'none', 'busy']) await page('scan, ' + why, [{ units: {} }], '#/scan/1.out', {}, `cam({ why: '${why}' });`); await p.evaluate(() => cam({}));
    for (const tall of [0, 1]) { const t = tall ? ', upright' : ''; await page('reading a plate' + t, [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', 'never', ${tall});`); await page('no plate, the box' + t, [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', 'none', ${tall});`); await page('the box, once more' + t, [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', 'none', ${tall}); const was = RC.reader.read; RC.reader.read = async () => ({ near: {} }); D.readBox(); await new Promise(ok => setTimeout(ok, 120)); RC.reader.read = was;`); }
    for (const bad of ['photo', 'load', 'broken']) await page('reading, ' + bad, [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', '${bad}');`);
    await page('what it read', [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', RIGHT);`); await page('what it read, a furnace', [{ units: { in: AH } }, { units: {} }], '#/unit/1.in', {}, `await plate('1.in', { model: saw('ML180UH090P48C'), serial: saw('5918E07733') });`); await page('what it read, not known', [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', ${ODD}); D.right('model');`); await page('what it read, from the call', [{ units: {} }], '#/call', {}, `await plate('1.any', ${ODD}); D.right('model');`);
    await page('what it read, a coil for an air handler', [{ units: { in: AH } }], '#/unit/1.in', {}, `await plate('1.in', { model: saw('CX35-36B'), serial: saw('6019D05678') });`); await page('what it read, no model', [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', { serial: saw('5819C04512') });`);
    await page('a near miss', [{ units: {} }], '#/unit/1.in', {}, `await plate('1.in', ${NEAR});`); await page('a near miss, the serial', [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', { model: RIGHT.model, near: { serial: saw('58I9CO45I2', { sug: [{ v: '5819C04512' }], alts: [{ v: '5819CO4512' }] }) } });`);
    await page('fix what it read', [{ units: {} }], '#/unit/1.out', {}, `await plate('1.out', RIGHT); D.fixIt('model');`); await page('fix it, with the other ways', [{ units: {} }], '#/unit/1.in', {}, `await plate('1.in', ${FIX}); D.fixIt('serial');`); await page('fix it, not known, from the call', [{ units: {} }], '#/call', {}, `await plate('1.any', ${ODD}); D.right('model'); D.fixIt('');`);
    for (const [k, u, rep] of [['out', AC, 'RIGHT'], ['in', FU, `{ model: saw('ML196UH110XE60C'), serial: saw('5918E07733') }`]]) await page('the same unit, ' + k, [{ units: { [k]: u } }], '#/unit/1.' + k, {}, `await plate('1.${k}', ${rep}); D.fixIt('model'); RC.inputs.plate('${k === 'out' ? 'ML14XC1-047-230A02' : 'ML196UH110XE48C'}', 'model'); D.useRead();`);
    // ---- photos
    await page('photos, none', [{ units: { out: AC } }], '#/photos'); await page('photos, problems', [{ ...FULL, marks: marks('Compressor') }], '#/photos'); await page('photos, problems on two systems', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter') }, { ...FULL, marks: marks('Igniter') }], '#/photos', {}, `await snap('Run capacitor'); await snap('Igniter', 1);`);
    await page('photos, five', [{ units: { out: AC } }], '#/photos', {}, `for (const of of ['unit:out', 'Attic', 'Filter', '', 'Something else']) await snap(of);`); await page('photos, twenty, two systems', [{ units: { out: AC }, marks: marks('Contactor') }, { units: { out: AC } }], '#/photos', {}, `for (let i = 0; i < 20; i++) await snap('Attic', i % 2, i % 3 ? 1600 : 1200, i % 3 ? 1200 : 1600);`); await page('photos, on the call', [FULL], '#/call', {}, `for (let i = 0; i < 12; i++) await snap('Attic');`);
    await page('one photo', [{ units: { out: AC } }], '#/photos', {}, `const id = await snap(''); await snap('Attic'); RC.nav.go('#/photo/' + id);`); await page('one photo, a lot to pick, two systems', [FULL, { ...FULL, marks: marks('Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain') }], '#/photos', {}, `const id = await snap('Igniter', 1, 1200, 1600); RC.nav.go('#/photo/' + id);`);
    await page('a problem with its photo', [FULL], '#/about/1.cap', {}, `await snap('Run capacitor');`); await page('a problem with an upright photo', [FULL], '#/about/1.cap', {}, `await snap('Run capacitor', 0, 1200, 1600);`); await page('a compressor with a photo of the meter', [{ ...FULL, marks: { Compressor: 'Needs attention' }, fixes: { 'p:Compressor': { id: 'start' } } }], '#/about/1.compressor', {}, `await snap('amps');`); await page('found, with photos', [{ ...FULL, marks: marks('Contactor') }], '#/found', {}, `await snap('Run capacitor'); await snap('Contactor', 0, 1200, 1600);`);
    await page('the customer, theirs and a new one', [FULL], '#/show/1.cap', {}, `await snap('Run capacitor');`); await page('the customer, your reading', [{ ...FULL, marks: { Compressor: 'Needs attention' }, fixes: { 'p:Compressor': { id: 'start' } } }], '#/show/1.compressor', {}, `await snap('amps');`); await page('the customer, a capacitor reading', [FULL], '#/show/1.cap', {}, `await snap('cap', 0, 1200, 1600); await snap('Run capacitor'); ${`for (const o of A.call.os) for (const l of o.it) l.p = '1285'; A.draw();`}`); await page('the customer, the new one after the reading', [FULL], '#/show/1.cap', {}, `await snap('cap'); await snap('Run capacitor'); D.face('new');`);
    const line = n => `const o = A.call.os.find(x => x.it.some(l => l.n === '${n}')), i = o.it.findIndex(l => l.n === '${n}');`; await page('a line with your photos', [FULL], '#/options', {}, `await snap('Run capacitor'); await mine('New capacitor'); ${line('New capacitor')} RC.nav.go('#/line/' + o.id + '/' + i);`); await page('options with your own photo', [FULL], '#/options', {}, `await mine('New capacitor');`);
    for (const [t, first] of [['none yet', ''], ['all three', `await snap('cap'); await snap('Run capacitor', 0, 1200, 1600); await mine('New capacitor');`]]) await page('window, your photos, ' + t, [FULL], '#/options', {}, `${first} ${line('New capacitor')} D.yourPhotos(o.id, i);`); await page('window, your photos, a line of its own', [FULL], '#/options/edit', {}, `D.add(); const add = document.querySelector('.adds button[data-act^="addLine"][data-act$="Surge protector"]'); D.addLine(...add.dataset.act.split(':').slice(1)); ${line('Surge protector')} D.yourPhotos(o.id, i);`);
    await p.evaluate(() => { RC.app.learned.pics = {}; });
    // ---- checking
    await page('what are you checking', [{ units: { out: HP } }], '#/check/1'); await page('what are you checking, six systems', [FULL, FULL, FULL, FULL, FULL, FULL], '#/check/2'); await page('which motor', [FULL], '#/check/1/cap');
    const asks = await p.evaluate(() => Object.keys(RC.checks.LIST).flatMap(id => { const s = { ...RC.call.system(), units: { out: { kind: 'hp', model: '' } } }, all = Object.keys(RC.checks.FIELDS); const f = new Set(); for (let i = 0; i < 40; i++) { s.v = {}; for (const k of all) if (Math.random() < .5) s.v[k] = RC.checks.FIELDS[k].choices ? RC.checks.FIELDS[k].choices[0][0] : '60'; RC.checks.flow(s, id).forEach(x => f.add(x)); } return [...f].map(x => [id, x, RC.checks.isHP(s) ? 1 : 0]); }));
    for (const [id, f] of asks) await page(`ask ${id} ${f}`, [{ units: { out: { kind: 'hp', model: 'ZZ9948A1', serial: '', rla: '', lra: '' } } }], `#/ask/1.${id}/${f}`);
    await page('ask, a long number', [{ units: { out: AC }, did: { gas: 1 }, v: { gasInput: '120000' } }], '#/ask/1.gas/gasInput'); await page('ask, talking', [FULL], '#/ask/1.cap/capRated', {}, 'D.talk();');
    await page('missing one, two systems', [FULL, { ...FULL, v: { ...FULL.v, amps: undefined, suction: undefined } }], '#/missing/2.cool/suction'); await page('changing one', [FULL], '#/fix/1.cool/suction');
    // ---- readings from a picture: what each one says, the ones it can't read, a number typed beside one, and what comes after
    const GAS = { units: { out: AC, in: FU } }, PUMP = { units: { out: HP, in: AH } }, L = '#/check/1', from = (name, sys, list, then = '') => page('a picture, ' + name, sys, L, {}, `await picked('1', '', [${list}]); ${then}`), WAS = { ...FULL, v: { ...FULL.v, suction: '121', head: '340.5', suctionLine: '49', liquidLine: '95', returnAir: '80', wetBulb: '70', supplyAir: '61', supplyWet: '58' } };
    await from('reading', [GAS], `'never'`); await from('reading the second', [GAS], `COOL, 'never'`, 'D.usePicture();');
    await from('pressures', [GAS], 'COOL'); await from('pressures, no refrigerant yet', [GAS], `['cool', COOL[1], null]`); await from('pressures, was', [WAS], 'COOL'); await from('pressures, another refrigerant, not sure', [WAS, WAS], `['cool', COOL[1], 'R-404A', false], AIR, CAP`); await from('pressures, no chart', [GAS], `['cool', COOL[1], 'R-404A', false]`);
    await from('a heat pump', [PUMP], 'COOL'); await from('a heat pump, not sure, two systems', [{ ...PUMP, did: { heat: 1, cool: 1 }, v: { suction: '121', head: '340' } }, PUMP], `['cool', COOL[1], '22', false], AIR`); for (const run of ['cool', 'heat']) await from('a heat pump, ' + run, [PUMP], 'COOL', `D.itRuns('${run}');`);
    await from('a capacitor', [WAS], 'CAP'); await from('a capacitor, two systems, not sure', [WAS, WAS], `['cap', CAP[1], '', false], AIR`); await from('a capacitor, picked', [WAS], 'CAP', `D.forMotor('cap');`); await from('a capacitor, amps and volts', [WAS], 'UNDER', `D.forMotor('cap');`);
    await from('air', [GAS], 'AIR'); await from('air, was', [WAS], 'AIR'); await from('air, under zero', [GAS], `['split', { returnAir: '-14.2', supplyAir: '-18.6', wetBulb: '-15.1', supplyWet: '-19.9' }, '', false]`); await from('heat on', [WAS], 'WARM'); await from('heat on, a heat pump', [PUMP], `['split', { returnAir: '68.2', supplyAir: '117.4', wetBulb: '55.1', supplyWet: '71.9' }]`);
    for (const shape of ['wide', 'tall', 'long']) { await from(`can’t read, ${shape}`, [GAS], `'${shape}'`); await from(`can’t read, ${shape}, two systems`, [PUMP, PUMP], `'${shape}', '${shape}'`); await from(`beside Which motor, ${shape}`, [WAS], `'${shape}'`, `D.itShows('cap');`); await from(`beside the numbers, ${shape}`, [WAS], `'${shape}'`, `D.itShows('cool');`); await from(`beside a heat pump’s numbers, ${shape}`, [{ ...PUMP, did: { heat: 1 }, v: { heatSuction: '118', heatHead: '332', heatOutdoor: '35', heatReturn: '68' } }], `'${shape}'`, `D.itShows('heat');`); }
    await from('won’t open', [GAS], `'photo'`); await from('won’t open, the next one', [GAS], `AIR, 'photo', 'photo'`, 'D.usePicture();'); await page('a picture, won’t open, for a number', [GAS], '#/ask/1.cool/suction', {}, `await picked('1.cool', 'ask/suction', ['photo']);`);
    const number = (name, sys, at, list, then = '') => { const [, how, key, f] = at.split('/'); return page('a picture, ' + name, sys, at, {}, `await picked('${key}', '${how}/${f}', [${list}]); ${then}`); };
    await number('without the number', [GAS], '#/ask/1.cool/head', `['cool', { suction: '118.0', suctionLine: '51.0', liquidLine: '92.0' }, '22']`); await number('for the rise, the cooling’s on', [WAS], '#/ask/1.gas/gasReturn', 'AIR'); await number('for its capacitor', [WAS, WAS], '#/fix/2.cap/capMeasured', 'CAP'); await number('for the blower’s capacitor', [GAS], '#/ask/1.capb/capbMeasured', 'UNDER');
    for (const [id, f] of asks) if (await p.evaluate(f => RC.checks.shown(f), f)) for (const shape of ['wide', 'long']) await number(`beside ${id} ${f}, ${shape}`, [WAS, { ...PUMP, v: {}, did: {} }], `#/${id === 'heat' ? 'ask/2' : 'fix/1'}.${id}/${f}`, `'${shape}'`);
    await number('beside one that’s missing', [WAS, { ...PUMP, did: { cool: 1 }, v: { suction: '118' } }], '#/missing/2.cool/head', `'tall'`); await number('beside it, talking', [WAS], '#/fix/1.cap/capRated', `'wide'`, 'D.talk();');
    await from('the next question', [GAS], 'COOL', 'D.usePicture();'); await page('a picture, the next question, two systems', [WAS, { units: {} }], '#/check/2', {}, `await picked('2', '', [['split', { returnAir: '76.4', wetBulb: '64.1' }]]); D.usePicture();`); await page('a picture, still missing, two systems', [WAS, { units: {} }], '#/check/2', {}, `await picked('2', '', [COOL, AIR]); D.usePicture(); await new Promise(ok => setTimeout(ok, 60)); D.usePicture();`); await from('the answer', [WAS], 'AIR', 'D.usePicture();');
    // the part of the screen that stays with a capacitor
    await page('a screen that stays, the customer', [FULL], '#/show/1.cap', {}, `await clip('cap'); ${`for (const o of A.call.os) for (const l of o.it) l.p = '1285'; A.draw();`}`); await page('a screen that stays, with their part', [FULL], '#/show/1.cap', {}, `await clip('cap'); await snap('Run capacitor');`); await page('a screen that stays, photos', [FULL], '#/photos', {}, `await clip('cap'); await snap('Attic'); await clip('capb');`); await page('a screen that stays, by itself', [FULL], '#/photos', {}, `const id = await clip('cap'); RC.nav.go('#/photo/' + id);`); await page('a screen that stays, the problem', [FULL], '#/about/1.cap', {}, `await clip('cap');`); await page('a screen that stays, your photos', [FULL], '#/options', {}, `await clip('cap'); ${line('New capacitor')} D.yourPhotos(o.id, i);`);
    for (const g of ['out', 'fur', 'coil', 'duct', 'ret']) await page('parts ' + g, [FULL], '#/parts/1.' + g);
    for (const part of await p.evaluate(() => Object.keys(RC.words.PARTS).map(x => [RC.words.PARTS[x].in, RC.call.partSlug(x)]))) await page('part ' + part[1], [FULL], `#/part/1.${part[0]}/${part[1]}`);
    // ---- found, and every answer there is, with every page behind it
    await page('found nothing', [{ units: { out: AC } }], '#/found');
    for (const [n, list] of [[1, []], [2, ['Compressor']], [3, ['Compressor', 'Contactor']], [4, ['Compressor', 'Contactor', 'Filter']], [6, ['Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain']], [10, ['Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain', 'Blower', 'Fan motor', 'Condenser coil', 'Gas valve']]]) await page('found ' + n, [{ ...FULL, did: { ...FULL.did, air: 0 }, marks: marks(...list) }], '#/found');
    await page('a marked compressor', [{ ...FULL, marks: marks('Compressor') }], '#/about/1.compressor'); await page('a marked compressor, numbers', [{ ...FULL, marks: marks('Compressor') }], '#/about/1.compressor/numbers');
    await page('found on two systems', [FULL, { ...FULL, marks: marks('Compressor', 'Contactor') }], '#/found');
    const kinds = await p.evaluate(() => {
      const R = n => Math.random() * n, C = RC.checks, got = {}, hp = { kind: 'hp', model: 'EL16XP1-048-230A04', serial: '', rla: '20', lra: '110' }, range = { suction: [60, 190], head: [180, 520], outdoor: [70, 110], suctionLine: [30, 90], liquidLine: [70, 120], returnAir: [68, 88], wetBulb: [55, 75], supplyAir: [45, 90], supplyWet: [44, 70], rla: [15, 25], amps: [6, 30], lra: [90, 130], startAmps: [60, 130], supply: [.02, .6], ret: [.05, .6], filter: [.05, .4], coil: [.05, .5], gasSeconds: [25, 60], gasReturn: [65, 72], gasSupply: [90, 150], heatSuction: [40, 120], heatHead: [250, 420], heatOutdoor: [10, 60], heatReturn: [65, 75], zoneSet: [.4, .7], zoneSupply: [.05, .7], zoneReturn: [.05, .4], zoneAir: [40, 60] };
      for (let i = 0; i < 5000; i++) for (const id of Object.keys(C.LIST)) {
        const s = RC.call.system(); s.units.out = hp; s.did[id] = 1;
        for (const f in range) if (Math.random() < .9) s.v[f] = (range[f][0] + R(range[f][1] - range[f][0])).toFixed(range[f][1] < 2 ? 2 : 0);
        Object.assign(s.v, { gasInput: '90000', gasDial: '1', riseFrom: '40', riseTo: '70', zoneExtra: ['bypass', 'dump', 'none'][Math.floor(R(3))], meter: Math.random() < .5 ? 'txv' : 'piston' });
        for (const c of Object.keys(C.CAPS)) { s.v[c + 'Rated'] = '45'; if (Math.random() < .9) s.v[c + 'Measured'] = (30 + R(22)).toFixed(1); }
        const a = RC.answers.get(s, id), k = id + ' ' + a.kind + ' ' + (a.id || a.name); if (!got[k]) got[k] = { id, kind: a.kind, sys: s };
      }
      return Object.entries(got);
    });
    for (const [k, { id, kind, sys }] of kinds) {
      const at = '#/about/1.' + id, x = kind === 'fault' || kind === 'check';
      await page(k, [sys], at); if (!(id === 'heat')) await page(k + ', numbers', [sys], at + '/numbers');
      if (x) await page(k + ', change', [sys], at + '/change');
      if (kind === 'fault') { await page(k + ', recommend', [sys], at + '/recommend'); await page(k + ', show', [sys], '#/show/1.' + id, {}, `for (const o of A.call.os) for (const l of o.it) l.p = '1285'; A.draw();`); }
    }
    const mine = then => `const was = A.learned; A.learned = { ...was, words: { weakcap: { name: 'Capacitor is tired', reads: 'It’s wearing out.' } }, rec: { weakcap: 'New capacitor' } }; A.change(() => {}, true); ${then} A.draw(); A.learned = was;`;
    await page('in its own words', [FULL], '#/about/1.cap', {}, mine('')); await page('in its own words, two systems, many problems', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter') }, { ...FULL, marks: marks('Compressor') }], '#/about/2.cap', {}, mine('')); await page('in its own words, change', [FULL], '#/about/1.cap/change', {}, mine(''));
    await page('say it my way', [FULL], '#/about/1.cap/words'); await page('own recommendation', [FULL], '#/about/1.cap/own');
    // ---- the options
    const priced = `for (const o of A.call.os) for (const l of o.it) l.p = '12850';`, more = n => `${priced} while (A.call.os.length < ${n}) { A.now.foc = 'o2'; D.another(); }`;
    await page('options', [FULL], '#/options'); await page('options with prices', [FULL], '#/options', {}, priced + 'A.draw();'); await page('options, two systems', [FULL, FULL], '#/options'); await page('options, a lot', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain', 'Blower') }], '#/options');
    for (const n of [4, 6]) { await page(n + ' options', [FULL], '#/options', {}, more(n) + 'A.draw();'); await page(n + ' options, edit', [FULL], '#/options/edit', {}, more(n) + 'A.draw();'); }
    // one device makes 6 at most, but when both added some there can be more
    const nine = more(6) + `for (const t of ['eco', 'mid', 'prem']) { const L = A.call.os, i = L.map(o => o.t).lastIndexOf(t); L.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(L[i])), id: 'o9' + t }); } A.draw();`;
    await page('9 options', [FULL], '#/options', {}, nine); await page('9 options, edit', [FULL], '#/options/edit', {}, nine); await page('9 options, two systems', [FULL, FULL], '#/options', {}, nine);
    await page('options, edit', [FULL], '#/options/edit'); await page('options, edit, empty', [{ units: { out: AC } }], '#/options/edit'); await page('one line', [FULL], '#/line/o3/0', {}, priced + 'A.draw();'); await page('one line, its words', [FULL], '#/line/o3/0/words'); await page('how it works', [FULL], '#/line/o3/0', {}, 'D.film();'); await page('another option picked', [FULL], '#/options', {}, `${priced} D.choose('o3');`);
    // ---- the small windows, and the pages after a call
    await page('window, price', [FULL], '#/options', {}, `D.price('o2', 0);`); await page('window, add', [FULL], '#/options/edit', {}, 'D.add();'); await page('window, finish', [FULL], '#/options', {}, 'D.finish();');
    await page('window, pressure chart', [FULL], '#/check/1', {}, `D.pt(1); D.ptRef('454');`); await page('window, say them', [FULL], '#/ask/1.cool/suction', {}, `D.sayAll(); RC.inputs.sayAll('suction 120 head 335 outdoor 90 suction line 52 liquid line 93 return 78 wet bulb 66');`); await page('window, say them, empty', [FULL], '#/ask/1.air/supply', {}, 'D.sayAll();');
    await page('the next house', [], '#/next', none, 'A.now.learnt = 3; A.learned.price["New capacitor"] = "285"; A.draw();');
    await page('window, what it learned', [], '#/next', none, `Object.assign(A.learned, { words: { weakcap: { name: 'Capacitor is tired', reads: 'x' } }, rec: { weakcap: 'New capacitor' }, last: { 'first:airflow': { id: 'dirtycoil' } }, own: { weakcap: ['A new capacitor and a new contactor'] }, price: { 'New capacitor': '285' } }); D.learned();`);
    await page('window, what it learned, with lessons and a photo', [], '#/next', none, `await mine('New capacitor'); RC.lessons.at.n = 12; D.learned(); D.cutLessons();`); await page('window, what it learned, delete the lessons', [], '#/next', none, `A.learned.pics = {}; RC.lessons.at.n = 12; D.learned(); D.cutLessons(); document.querySelector('.card-in').scrollTop = 1e4;`); await page('window, what it learned, one lesson', [], '#/next', none, `A.learned.pics = {}; for (const k of ['words', 'rec', 'last', 'own', 'price']) A.learned[k] = {}; RC.lessons.at.n = 1; D.learned(); RC.lessons.at.says = 'Saved to this device’s Downloads as runout-lessons-2026-07-04-1.json'; A.draw();`); await p.evaluate(() => { RC.lessons.at.n = 0; });
    await page('out of room', [FULL], '#/full', { trouble: 'full' }); const refuse = n => `const put = RC.photos.put; RC.photos.put = async () => { throw Object.assign(new Error('x'), { name: 'QuotaExceededError' }); }; const two = RC.photos.two; RC.photos.two = async f => { if (f === 'bad') throw { code: 'photo' }; return {}; }; const pick = A.pick; A.pick = (o, then) => then(${n}); D.fromPhotos(); await new Promise(ok => setTimeout(ok, 60)); Object.assign(RC.photos, { put, two }); A.pick = pick;`;
    await page('out of room, a photo', [FULL], '#/photos', {}, refuse(`['a']`)); await page('out of room, photos', [FULL], '#/photos', {}, refuse(`['a', 'b', 'c']`)); await page('a picture that won’t open', [FULL], '#/photos', {}, refuse(`['bad']`)); await page('some pictures that won’t open', [FULL], '#/photos', {}, refuse(`['bad', 'a', 'bad']`)); await page('no picture that opens', [FULL], '#/photos', {}, refuse(`['bad', 'bad', 'bad']`));
    await page('adding photos', [FULL], '#/photos', {}, `const two = RC.photos.two; RC.photos.two = () => new Promise(() => {}); const pick = A.pick; A.pick = (o, then) => then(['a', 'b', 'c']); D.fromPhotos(); D.needPhoto(0); await new Promise(ok => setTimeout(ok, 40)); RC.photos.two = two; A.pick = pick;`);
    // ---- phone to iPad: Send and its window, what's in a file, what's new, what doesn't match, and a file it can't use
    const DAY = 864e5, many6 = [FULL, FULL, FULL, FULL, FULL, FULL], HURT = { ...FULL, marks: marks('Contactor', 'Igniter', 'Drain', 'Filter') };
    for (const [t, sys, o] of [['', [FULL], {}], [', long words', [HURT, HURT], LONG], [', a lot of problems', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain', 'Blower', 'Fan motor') }], {}]]) {
      await page('sent' + t, sys, '#/call', o, `sent(Date.now());`); await page('sent, and something new' + t, sys, '#/call', o, `sent(Date.now()); A.change(c => { c.sys[0].v.head = '340'; }, true);`); await page('sent, on a problem' + t, sys, '#/about/1.cap', o, `sent(Date.now()); A.change(c => { c.sys[0].v.head = '340'; }, true);`);
      await page('window, send' + t, sys, '#/call', o, `await sends();`); await page('window, sent' + t, sys, '#/call', o, `sent(Date.now()); await sends();`); await page('window, sent a while ago' + t, sys, '#/call', o, `sent(new Date('2026-09-30T12:48').getTime()); await sends();`);
      await page('window, something new to send' + t, sys, '#/call', o, `sent(Date.now() - 3 * ${DAY}); A.change(c => { const s = c.sys[0]; Object.assign(s.v, { head: '340', supply: '.42', gasInput: '90000', gasSeconds: '41', amps: '17' }); s.did.gas = 1; s.marks.Compressor = 'Missing'; s.marks.Blower = 'Needs attention'; c.why = 'It’s loud at night'; c.name = 'Sample Two'; s.units.coil = { kind: 'coil', model: 'CX35-60', serial: '', rla: '', lra: '' }; c.touched = true; for (const x of c.os) for (const l of x.it) { l.p = '1285'; l.typed = 1; } c.rec = 'o3'; delete s.v.wetBulb; }, true); A.call.photos.push(...await shots(3)); A.keep(); await sends();`);
      await page('window, finish, sent' + t, sys, '#/options', o, `sent(Date.now() - ${DAY}); D.finish();`); await page('window, finish, changed since' + t, sys, '#/options', o, `sent(Date.now() - 2 * ${DAY}); A.change(c => { c.sys[0].v.head = '340'; }, true); D.finish();`);
    }
    await page('window, making the file', [FULL], '#/call', {}, `await sends('slow');`); await page('window, the file failed', [FULL], '#/call', {}, `await sends('failed');`); await page('window, in Downloads', [FULL], '#/call', LONG, `await sends('saved');`); await page('window, in Downloads before', [FULL], '#/call', {}, `sent(Date.now() - ${DAY}, { down: Date.now() }); A.change(c => { c.sys[0].v.head = '340'; }, true); await sends();`);
    for (const n of [1, 3]) await page(`window, ${n} lost`, [FULL], '#/call', {}, `for (let i = 0; i < ${n}; i++) A.call.photos.push({ id: 'gone' + i, s: 0, of: '', at: 1 }); await sends();`); await page('window, sent and one lost', [FULL], '#/call', {}, `A.call.photos.push({ id: 'gone', s: 0, of: '', at: 1 }); sent(Date.now()); await sends();`);
    await page('window, send from the finish window', [FULL], '#/options', {}, `D.finish(); await sends();`); await page('window, send when it’s out of room', [FULL], '#/full', { trouble: 'full' }, `await sends();`);
    // what's in it: one unit, everything, two systems, six, no name, no address, nothing but the customer, and another call that's open
    const here = (sys, o = {}) => `A.call = Object.assign(RC.call.fresh(), ${JSON.stringify(o)}, { sys: ${JSON.stringify(sys)}.map(x => Object.assign(RC.call.system(), x)) }); A.change(() => {}, true);`, NO = JSON.stringify(none);
    for (const [t, sys, o, open] of [['one unit', [{ units: { out: AC } }]], ['everything', [HURT]], ['a heat pump', [{ units: { out: HP, in: AH }, did: { cap: 1 }, v: { capRated: '45', capMeasured: '44' } }]], ['two systems', [HURT, { units: { out: HP, in: AH } }]], ['three systems', [FULL, { units: { out: AC } }, FULL]], ['six systems', many6], ['long words', [HURT, HURT], LONG, LONG], ['no name', [FULL], { name: '' }], ['no address', [FULL], { addr: '' }], ['no name at all', [FULL], { name: '', addr: '' }], ['only the customer', [{}]], ['only a photo', [{}], none], ['another one is open', [FULL], {}, { addr: '456 Sample Ave' }], ['another one with the same address', [FULL], {}, { addr: '123 Sample St' }], ['another one with no name', [HURT, HURT], {}, {}]])
      await page('a call that came, ' + t, [], '#/call', none, `${open ? here([FULL], open) : ''} const c = theirs(${JSON.stringify(sys)}, ${JSON.stringify(o || {})}); ${/unit|only the/.test(t) ? '' : `c.photos = await shots(${t === 'everything' ? 1 : 12});`} await comes(await parcel(c));`);
    // what's new in it, with one or many things that don't match, sent today or a while ago, and with nothing new
    const NEW = `c => { c.sys[0].units.in = ${JSON.stringify(FU)}; c.sys[0].did.air = 1; Object.assign(c.sys[0].v, { supply: '0.31', ret: '0.24', filter: '0.11', coil: '0.28' }); }`, ALL = `c => { const s = c.sys[0]; Object.assign(c, { name: 'Sample Two', addr: '98765 South Example Avenue, Building 12, Unit 1140', why: 'Loud at night, and it stops by itself in the morning' }); s.units.out = ${JSON.stringify(HP)}; s.units.in = ${JSON.stringify(AH)}; delete s.units.coil; s.did.gas = 1; Object.assign(s.v, { gasInput: '90000', gasSeconds: '41', amps: '17', supply: '.44', suction: '131' }); delete s.v.wetBulb; Object.assign(s.marks, { Blower: 'Missing', Filter: 'Good', Contactor: 'Missing', Igniter: 'Needs attention' }); delete s.marks.Drain; s.fixes.cap = { left: 1 }; s.fixes['p:Contactor'] = { name: 'Contactor is burned and pitted', reads: 'Its points are worn.', rec: 'New contactor' }; c.touched = true; for (const o of c.os) for (const l of o.it) Object.assign(l, { p: '12850', typed: 1, is: 'A better one with a longer warranty' }); c.rec = 'o3'; }`;
    for (const [t, sys, o] of [['', [FULL], {}], [', two systems', [HURT, FULL], {}], [', long words', [HURT, HURT], LONG], [', six systems', many6, {}]]) {
      await page('what’s new' + t, [], '#/call', none, `await both(${JSON.stringify(sys)}, ${JSON.stringify(o)}, null, ${NEW});`); await page('what’s new, a lot' + t, [], '#/call', none, `const p = await shots(14); await both(${JSON.stringify(sys)}, ${JSON.stringify(o)}, null, c => { (${ALL})(c); c.photos = p; }, Date.now() - ${DAY});`);
      await page('what’s new, a number doesn’t match' + t, [], '#/call', none, `await both(${JSON.stringify(sys)}, ${JSON.stringify(o)}, c => { c.sys[0].v.head = '340'; }, c => { (${NEW})(c); c.sys[0].v.head = '351'; }, new Date('2026-09-30T12:48').getTime());`); await page('nothing new' + t, [], '#/call', none, `await both(${JSON.stringify(sys)}, ${JSON.stringify(o)});`);
      await page('what’s new, a lot doesn’t match' + t, [], '#/call', none, `await both(${JSON.stringify(sys)}, ${JSON.stringify(o)}, c => { Object.assign(c, { name: 'A', addr: 'B', why: 'C' }); Object.assign(c.sys[0].v, { head: '340', suction: '99' }); }, ${ALL});`);
    }
    await page('nothing new for a finished call', [], '#/call', none, `const c = theirs([${JSON.stringify(HURT)}]); await comes(await parcel(c)); await D.useFile(); RC.nav.go('#/call'); await A.putAway(A.call); A.call = RC.call.fresh(); A.now = A.blank(); A.keep(); ${here([FULL], { addr: '456 Sample Ave' })} await comes(await parcel(c));`); await p.evaluate(() => { RC.app.done = []; });
    for (const why of ['old', 'newer', 'none', 'cut', 'broken', 'read']) await page('a file it can’t use, ' + why, [], '#/call', none, `await comes('${why}');`); await page('opening the file', [], '#/call', none, `await comes('never');`);
    // no room for its photos, and a lot of them going in
    for (const [n, e] of [[1, 'QuotaExceededError'], [12, 'QuotaExceededError'], [12, 'Error']]) await page(`its photos don’t fit, ${n}, ${e}`, [], '#/call', none, `const c = theirs([${JSON.stringify(HURT)}]); c.photos = await shots(${n}); const f = await parcel(c); for (const x of c.photos) await RC.store.photos.drop([x.id]); await comes(f); const S = RC.store.photos, put = S.put; S.put = async () => { throw Object.assign(new Error('x'), { name: '${e}' }); }; await D.useFile(); S.put = put;`);
    await page('its photos going in', [], '#/call', none, `const c = theirs([${JSON.stringify(HURT)}]); c.photos = await shots(12); const f = await parcel(c); for (const x of c.photos) await RC.store.photos.drop([x.id]); await comes(f); const S = RC.store.photos, put = S.put; let n = 0; S.put = (...a) => n++ < 10 ? put(...a) : new Promise(() => {}); D.useFile(); await new Promise(ok => setTimeout(ok, 150)); S.put = put;`);
    // every kind of question, on one system and on two, short and long
    const MINE = `c => { Object.assign(c, { name: 'Test One', addr: '1 Sample St', why: 'Water leak' }); const s = c.sys[0]; s.units.coil = { kind: 'coil', model: 'CX35-36', serial: '', rla: '', lra: '' }; Object.assign(s.units.out, { serial: '5819C04519', rla: '21', lra: '111' }); s.units.in = ${JSON.stringify(AH)}; Object.assign(s.v, { head: '340', suction: '99', refr: '22', capMeasured: '40', capAmps: '5.2', capVolts: '361', gasDial: '1', gasSeconds: '50', supply: '.41', startAmps: '106', zoneExtra: 'dump' }); s.did.gas = 1; s.did.zone = 1; Object.assign(s.marks, { Contactor: 'Missing', Drain: 'Good' }); s.fixes['p:Filter'] = { name: 'Filter one', reads: 'It’s dirty.' }; s.fixes['p:Igniter'] = { rec: 'New igniter' }; c.photos[0].of = 'Ducts'; c.touched = true; for (const o of c.os) for (const l of o.it) Object.assign(l, { p: '285', typed: 1, is: 'A new one', does: 'It runs again.' }); c.rec = 'o1'; }`;
    const OTHER = `c => { Object.assign(c, ${JSON.stringify(LONG)}); const s = c.sys[0]; s.units.coil = { kind: 'coil', model: 'CX35-60', serial: '', rla: '', lra: '' }; Object.assign(s.units.out, { serial: '5819C04518', rla: '22', lra: '112' }); s.units.in = ${JSON.stringify(FU)}; Object.assign(s.v, { head: '351', suction: '131', refr: '454', capMeasured: '39', gasDial: '2', gasSeconds: '49', supply: '.44', startAmps: '107', zoneExtra: 'bypass' }); s.did.gas = 1; s.did.zone = 1; Object.assign(s.marks, { Contactor: 'Good', Drain: 'Missing' }); s.fixes['p:Filter'] = { name: 'The filter is so dirty that it hardly lets any air through', reads: 'It’s dirty.' }; s.fixes['p:Igniter'] = { rec: 'My own fix for this one, with everything that goes with it and a year of checks' }; c.photos[0].of = 'Filter'; c.touched = true; for (const o of c.os) for (const l of o.it) Object.assign(l, { p: '12850', typed: 1, is: 'A better one, with a longer warranty and the parts that go with it', does: 'It runs again, and it’s quieter than it was, also at night.' }); c.rec = 'o3'; }`;
    const how = async sys => p.evaluate(async ([sys, MINE, OTHER]) => { const A = RC.app, mine = (0, eval)(`(${MINE})`), other = (0, eval)(`(${OTHER})`); A.now = A.blank(); A.call = RC.call.fresh(); A.change(() => {}, true); RC.nav.swap('#/call'); await both(sys, { photos: await shots(1, 'Attic') }, mine, other); await RC.acts.useFile(); return RC.merge.open(A.call).length; }, [sys, MINE, OTHER]);
    for (const [t, sys] of [['', [HURT]], [', two systems', [HURT, FULL]]]) if (!JUST || /question/.test(JUST.source)) { const n = await how(sys); if (n < 24) { failed++; log.push(`  only ${n} questions${t}`); } for (let i = 1; i <= n; i++) await page(`a question ${i}${t}`, [], '#/call', none, `await both(${JSON.stringify(sys)}, { photos: await shots(1, 'Attic') }, ${MINE}, ${OTHER}); await asks(${i});`); }
    // calls to put back, with long names, sent or not
    await page('put a call back, a lot', [], '#/call', none, `const day = n => Date.now() - n * ${DAY}; A.done = [['a', 0, false, 'Sample Two', '456 Sample Ave'], ['b', 1, true, ${JSON.stringify(LONG.name)}, ${JSON.stringify(LONG.addr)}], ['c', 3, false, '', '1 Sample St'], ['d', 6, true, 'Test Customer', ''], ['e', 7, true, 'Pat Example', '9 Sample Rd'], ['f', 12, false, 'Jordan Sample', '12 Test Loop']].map(([id, ago, sent, name, addr]) => ({ id, at: day(ago), sent, call: { name, addr } })); RC.nav.go('#/back');`); await p.evaluate(() => { RC.app.done = []; });
    if (errors.length) { failed++; log.push('  errors: ' + [...new Set(errors)].slice(0, 5).join(' | ')); }
    await c.close();
    console.log(`${size}, ${width} by ${height}: ${pages} pages, ${log.length ? log.length + ' with something wrong' : 'nothing wrong'}`); if (log.length) console.log(log.join('\n'));
    if (long.length) console.log(`  longer than the screen, so they scroll: ${long.join(', ')}`);
  };
  try { await Promise.all((sizes.length ? sizes : ['phone', 'ipad']).map(one)); } finally { await b.close(); await s.stop(); }
  process.exitCode = failed ? 1 : 0;
})();
