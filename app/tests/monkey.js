// Taps and types at random, thousands of times, and watches for anything that breaks: an error, a page with no big button, a page wider
// than the screen, a call that doesn't come back the same after closing the app, or a Back arrow that never gets to the call page.
// For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/monkey.js [taps on each] [first seed] [phone or ipad]
const { chromium } = require('playwright'), { serve } = require('./serve'), { random } = require('./load');
const SIZES = { phone: { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, ipad: { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, hasTouch: true } };
const TAPS = Number(process.argv[2]) || 1500, FIRST = Number(process.argv[3]) || 1, ONLY = process.argv[4];

// runs in the page: n random taps, each followed by a look. Hands back where it got to, or what broke.
const play = async ([n, seed, make]) => {
  const r = (0, eval)('(' + make + ')')(seed), A = RC.app, trail = [], fail = why => ({ why, trail: trail.slice(-12), call: JSON.stringify(A.call).slice(0, 3000) }), rest = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });
  const SAY = ['', 'EL16XC1-048-230A04', 'EL16XP1-048', 'ML180UH090P48C', 'CBA25UHV-048', 'CX35-48C-6F', '24ACC636A003', 'ZZ1', '"quotes" & <b>tags</b> | bars: too', 'Test Customer', '123 Sample St', 'suction 101 head 320 outdoor 85 suction line 45 liquid line 90', 'forty five 45.5', '.38', '-5', '285', 'x'.repeat(120), 'ünïcode — 日本 🙂'];
  let seen = {}, errs = window.__errs = window.__errs || [];
  // every other time it starts from a call that's already full, so the pages at the end get their share too
  if (r() < .6) {
    const num = (a, b, d) => (a + r() * (b - a)).toFixed(d || 0), one = list => list[Math.floor(r() * list.length)], system = () => {
      const s = RC.call.system(); s.units = { out: { kind: one(['ac', 'hp']), model: one(['EL16XC1-048-230A04', 'EL16XP1-048', 'ZZ9948A1']), serial: '', rla: '20', lra: '110' }, ...(r() < .5 ? { in: { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }, coil: { kind: 'coil', model: 'CX35-48C-6F', serial: '' } } : r() < .5 ? { in: { kind: 'ah', model: 'CBA25UHV-048', serial: '' } } : {}) };
      const all = { cap: { capRated: '45', capMeasured: num(36, 52, 1) }, capf: { capfRated: '5', capfMeasured: num(4, 6, 1) }, cool: { refr: one(['410', '454', '32', '407', '22']), suction: num(70, 170), head: num(200, 480), outdoor: num(70, 105), suctionLine: num(35, 85), liquidLine: num(75, 115), returnAir: num(70, 85), wetBulb: num(58, 72), meter: one(['txv', 'piston']) }, comp: { amps: num(8, 26), startAmps: num(80, 130) }, split: { returnAir: num(70, 85), supplyAir: num(48, 70) }, air: { supply: num(.05, .6, 2), ret: num(.05, .6, 2), filter: num(.05, .4, 2) }, gas: { gasInput: '90000', gasDial: '1', gasSeconds: num(30, 55), gasReturn: '70', gasSupply: num(100, 150), riseFrom: '40', riseTo: '70' }, zone: { zoneExtra: 'bypass', zoneSet: '.5', zoneSupply: num(.05, .7, 2), zoneReturn: num(.05, .4, 2), zoneAir: num(42, 60) } };
      for (const c in all) if (r() < .55) { s.did[c] = 1; Object.assign(s.v, all[c]); }
      for (const p of Object.keys(RC.words.PARTS)) if (r() < .08) s.marks[p] = one(['Needs attention', 'Missing', 'Good']); return s;
    };
    A.now = A.blank(); A.call = Object.assign(RC.call.fresh(), { name: 'Test Customer', addr: '123 Sample St', why: 'No cooling', sys: r() < .3 ? [system(), system()] : [system()] }); A.change(() => {}, true); RC.nav.go('#/found');
  }
  for (let i = 0; i < n; i++) {
    A.guard = 0;
    const root = document.querySelector('.card') || document.querySelector('.page'), taps = [...root.querySelectorAll('[data-go],[data-act]')].filter(b => !(b.dataset.act === 'newHouse' && r() < .6) && !(b.dataset.act === 'forgetAll' && r() < .7)), fields = [...root.querySelectorAll('input,textarea')];
    if (!taps.length) return fail('nothing to tap on ' + RC.nav.here());
    if (fields.length && r() < .6) { const f = fields[Math.floor(r() * fields.length)]; f.focus(); f.value = f.type === 'range' ? String(20 + Math.floor(r() * 500)) : SAY[Math.floor(r() * SAY.length)]; trail.push('type ' + f.dataset.in + ' ' + f.value.slice(0, 20)); f.dispatchEvent(new Event('input', { bubbles: true })); if (r() < .3) f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
    else if (r() < .06 && history.state && history.state.rc2 > 0) { trail.push('device back'); await new Promise(ok => { addEventListener('popstate', ok, { once: true }); setTimeout(ok, 4000); history.back(); }); }
    else { const big = root.querySelector('.foot > .big, .card .big'), b = big && r() < .35 ? big : taps[Math.floor(r() * taps.length)]; trail.push((b.dataset.go || b.dataset.act) + ' @' + RC.nav.here()); b.click(); }
    await rest(); for (const t = performance.now(); (A.busy || RC.nav.moving()) && performance.now() - t < 8000;) await new Promise(ok => setTimeout(ok, 2));
    if (errs.length) return fail(errs.join(' | '));
    const at = RC.nav.here(), pg = document.querySelector('.page'); seen[at.split('/')[1]] = (seen[at.split('/')[1]] || 0) + 1;
    if (location.hash !== at && !(trail[trail.length - 1] || '').startsWith('device')) { await new Promise(ok => setTimeout(ok, 30)); if (location.hash !== RC.nav.here()) return fail(`the address says ${location.hash}, the app says ${RC.nav.here()}`); }
    const big = pg && pg.querySelector('.foot > .big'); if (!big) return fail('no big button on ' + at);
    const q = big.getBoundingClientRect(); if (q.bottom > innerHeight + 1 || q.width < 100) return fail('the big button is off the screen on ' + at);
    if (document.documentElement.scrollWidth > innerWidth + 1) return fail('wider than the screen on ' + at);
    if (/undefined|NaN|\[object|null\b/.test(pg.innerText.replace(/x{20,}/g, ''))) return fail(`"${pg.innerText.match(/.{0,30}(undefined|NaN|\[object|null\b).{0,20}/)[0]}" on ` + at);
    if (A.trouble) return fail('it stopped saving');
    if (A.call.os.length > 6 || A.call.sys.length > 6) return fail('more than six');
  }
  return { seen, call: JSON.stringify(A.call), here: RC.nav.here(), text: document.querySelector('.page').innerText };
};

(async () => {
  const s = await serve(), b = await chromium.launch(), make = `seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }`; let bad = 0; const went = {};
  await Promise.all(Object.keys(SIZES).filter(z => !ONLY || z === ONLY).flatMap(z => [0, 1].map(async k => {
    const seed = FIRST + k, c = await b.newContext({ ...SIZES[z], serviceWorkers: 'block', reducedMotion: 'reduce' }); await c.addInitScript(() => { window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message))); addEventListener('unhandledrejection', e => window.__errs.push(String(e.reason))); });
    let p = await c.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page');
    try {
      const PART = 250;
      for (let n = 0; n < TAPS; n += PART) {
        const got = await p.evaluate(play, [PART, seed * 1000 + n, make]); if (got.why) throw new Error(`${got.why}\n    after ${got.trail.join('  >  ')}\n    ${got.call}`);
        for (const x in got.seen) went[x] = (went[x] || 0) + got.seen[x];
        // close the app and open it again: the same call, the same page, the same words
        await p.evaluate(() => RC.store.waiting()); await p.close(); p = await c.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page');
        const now = await p.evaluate(() => ({ call: JSON.stringify(RC.app.call), here: RC.nav.here(), text: document.querySelector('.page').innerText }));
        if (now.call !== got.call) throw new Error('the call isn’t the same after opening it again'); if (now.here !== got.here && got.here !== '#/full') throw new Error(`it was left on ${got.here} and opened on ${now.here}`);
        // the app's own Back arrow gets to the call page, however deep it was
        const deep = await p.evaluate(async () => { for (let i = 0; i < 60; i++) { if (RC.app.now.sheet) RC.acts.shut(); if (RC.nav.here() === '#/call') return 0; const k = document.querySelector('.back'); if (k) k.click(); else document.querySelector('.foot > .big').click(); await new Promise(ok => setTimeout(ok, 8)); } return RC.nav.here(); }); if (deep) throw new Error('Back never got to the call page, but to ' + deep);
      }
      console.log(`ok      ${z}, seed ${seed}: ${TAPS} taps`);
    } catch (e) { bad++; console.log(`FAILED  ${z}, seed ${seed}: ${String(e.message).slice(0, 2600)}`); }
    await c.close();
  })));
  console.log('Pages it saw: ' + Object.entries(went).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + ' ' + n).join(', ')); await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
