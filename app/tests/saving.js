// Tries to lose a call: closing the app in the middle of typing, a dead battery, the app open twice, no room left, storage that won't
// open, a newer version, what every version before this one saved (it also has to go over to the iPad whole), and finished calls after 7 days. For Claude's checks only; no part of the app. Needs
// Playwright.
//   node app/tests/saving.js [part of a name]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), { serve } = require('./serve');
const PHONE = { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, IPAD = { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, hasTouch: true };
const must = (yes, what) => { if (!yes) throw new Error(what); }, wait = ms => new Promise(ok => setTimeout(ok, ms));
const NAME = 'Test Customer', PLATE = { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '', rla: '20', lra: '110' };

const open = async (c, url) => { const p = await c.newPage(); p.setDefaultTimeout(6000); p.errors = []; p.on('pageerror', e => p.errors.push(String(e))); await p.goto(url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(() => { RC.app.guard = 0; }); return p; };
const go = (p, at) => p.evaluate(a => RC.nav.go(a), at), at = p => p.evaluate(() => location.hash), call = p => p.evaluate(() => JSON.parse(JSON.stringify(RC.app.call)));
const keys = async (p, t) => { for (const k of t) await p.locator(`.key:text-is("${k}")`).click(); };
const saved = (p, box, key) => p.evaluate(([b, k]) => new Promise((ok, no) => { const q = indexedDB.open('rc2-app'); q.onsuccess = () => { const r = q.result.transaction(b).objectStore(b), g = k ? r.get(k) : r.getAll(); g.onsuccess = () => { q.result.close(); ok(g.result); }; g.onerror = no; }; }), [box, key]);
const plate = p => p.evaluate(u => RC.app.change(c => { c.sys[0].units.out = u; }), PLATE);

const TESTS = {
  // the page goes away right after the last letter, with nothing pressed to finish it
  async 'closed in the middle of typing'(b, s) {
    const c = await b.newContext(PHONE); let p = await open(c, s.url);
    const again = async (where, look) => { await wait(60); await p.close(); p = await open(c, s.url); must(await at(p) === where, `it came back to ${await at(p)}, not ${where}`); must(await look(), `what was typed on ${where} is gone`); };
    await go(p, '#/customer'); await p.locator('.field').first().fill(NAME); await p.locator('.chip:text-is("No cooling")').click();
    await again('#/customer', async () => await p.locator('.field').first().inputValue() === NAME && await p.locator('.chip.on').innerText() === 'No cooling');
    await p.locator('.big').click(); must((await call(p)).name === NAME, 'the name didn’t go in');
    await go(p, '#/plate/1.out'); await p.locator('.field').first().fill('EL16XC1-048');
    await again('#/plate/1.out', async () => await p.locator('.field').first().inputValue() === 'EL16XC1-048');
    await p.locator('.big').click(); must((await call(p)).sys[0].units.out.model === 'EL16XC1-048', 'the plate didn’t go in');
    await p.evaluate(() => { RC.app.call.sys[0].did.cap = 1; }); await go(p, '#/ask/1.cap/capRated'); await keys(p, '45'); await p.locator('.big').click(); await keys(p, '41');
    await again('#/ask/1.cap/capMeasured', async () => /^41\b/.test(await p.locator('.number').innerText()));
    must((await call(p)).sys[0].v.capMeasured === undefined, 'a number went in without Next'); await keys(p, '.5'); await p.locator('.big').click(); must((await call(p)).sys[0].v.capMeasured === '41.5', 'the number didn’t go in');
    await go(p, '#/about/1.cap/words'); await p.locator('.field').first().fill('Capacitor is tired "for real" <b>');
    await again('#/about/1.cap/words', async () => await p.locator('.field').first().inputValue() === 'Capacitor is tired "for real" <b>');
    await p.locator('.big').click(); must(await p.locator('.h').innerText() === 'Capacitor is tired "for real" <b>', 'the words changed on the way');
    await go(p, '#/options'); await p.locator('.cell .link').first().click(); await keys(p, '28');
    await again('#/options', async () => await p.locator('.money').innerText() === '$28');
    await keys(p, '5'); await p.locator('.card .big').click(); must((await call(p)).os.every(o => o.it[0].p === '285'), 'the price isn’t on every option');
    // a box read off a screenshot, or here off pasted words, that's being typed over: it opens on The customer with what was in the boxes
    await go(p, '#/customer'); await p.evaluate(() => { const e = new ClipboardEvent('paste', { clipboardData: new DataTransfer(), bubbles: true }); e.clipboardData.setData('text/plain', 'New job for you\n9 Sample Rd, Sampletown\nNo heat'); document.body.dispatchEvent(e); }); await p.locator('.link:text-is("Type it")').click(); await p.locator('.field').fill('9 Sample');
    await again('#/customer', async () => (await p.locator('.field').first().inputValue()) + ', ' + await p.locator('.field').nth(1).inputValue() === NAME + ', 9 Sample'); must((await call(p)).addr === '', 'the address went in without Use it'); await p.locator('.big').click(); must((await call(p)).addr === '9 Sample', 'the address off the screenshot didn’t go in');
    // the device's own Back still leads through the pages, and never out of the app before the call page
    await p.evaluate(() => { location.hash; }); for (let i = 0; i < 40 && await at(p) !== '#/call'; i++) { await p.goBack(); await wait(20); } must(await at(p) === '#/call', 'Back didn’t lead to the call page');
    must(!p.errors.length, p.errors.join(' ')); await c.close();
  },
  // Back never leads out of the app: tapped again while the browser is still slow to go back, and in a call with more pages behind it
  // than a browser remembers
  async 'Back in a slow browser and a very long call'(b, s) {
    const c = await b.newContext(PHONE), p = await open(c, s.url), here = async (want, when) => { await p.waitForFunction(x => location.hash === x && RC.nav.here() === x && !RC.nav.moving(), want).catch(async () => { throw new Error(`${when} it was on ${await at(p) || p.url()}, not ${want}`); }); must(await p.evaluate(() => !!document.querySelector('.page')), 'the page is empty'); };
    await plate(p); await p.evaluate(() => { const go = history.go.bind(history); window.slow = null; history.go = n => window.slow ? window.slow.push(() => go(n)) : go(n); });
    await go(p, '#/unit/1.out'); await go(p, '#/plate/1.out'); await p.evaluate(() => { window.slow = []; });
    // both taps come before the browser has gone back at all
    await p.locator('.back').click(); await p.locator('.back').click({ force: true }); must(await at(p) === '#/plate/1.out', 'the browser went back too soon for this check'); await p.evaluate(() => { const all = window.slow; window.slow = null; all.forEach(f => f()); }); await wait(150); await here('#/unit/1.out', 'after two taps on a slow Back');
    // a window closed with the device's Back, after going back a few pages
    await go(p, '#/plate/1.out'); await p.locator('.back').click(); await here('#/unit/1.out', 'after Back'); await go(p, '#/call'); await go(p, '#/check/1'); await go(p, '#/customer');
    await p.goBack(); await p.goBack(); await here('#/call', 'after the device’s Back twice'); await p.evaluate(() => { RC.app.now.sheet = { kind: 'learned' }; RC.app.hold(); }); await p.goBack(); await wait(100); must(await at(p) === '#/call' && !await p.locator('.card').count(), 'the window didn’t close first');
    // the same after a jump of several pages, and the next house still starts right on top of the call page
    for (const a of ['#/unit/1.out', '#/customer', '#/check/1', '#/found']) await go(p, a); await p.evaluate(() => { RC.acts.finish(); history.go(-3); }); await wait(100); must(await at(p) === '#/found' && !await p.locator('.card').count(), 'the window didn’t close first after a jump');
    await p.evaluate(() => { RC.app.change(c => { c.name = 'Test Customer'; }); RC.acts.finish(); }); await p.locator('.card .big').click(); await here('#/next', 'after a jump and Start a new house'); await p.goBack(); await here('#/call', 'after the device’s Back from the next house');
    // 130 pages one after the other: the first ones are gone from the browser
    for (const end of ['back', 'house']) {
      await p.evaluate(() => { RC.app.change(c => { c.name = 'Test Customer'; }); for (let i = 0; i < 65; i++) { RC.nav.go('#/unit/1.out'); RC.nav.go('#/plate/1.out'); } });
      if (end === 'back') { for (let i = 0; i < 6 && await at(p) !== '#/call'; i++) { await p.locator('.back').click(); await wait(60); } await here('#/call', 'after Back from 130 pages deep'); must((await call(p)).name === NAME, 'the call is gone'); }
      else { await p.evaluate(() => RC.acts.finish()); await p.locator('.card .big').click(); await here('#/next', 'after Start a new house from 130 pages deep'); await p.evaluate(() => { RC.app.guard = 0; }); await p.locator('.big').click(); await here('#/call', 'after Start the next call'); must((await call(p)).name === '', 'the old call is still there'); }
    }
    must(!p.errors.length, p.errors.join(' ')); await c.close();
  },
  // the battery dies: the whole browser is killed a moment after the last tap
  async 'a dead battery'(b, s) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rc2-battery-')), start = () => chromium.launchPersistentContext(dir, PHONE);
    try {
      let c = await start(), p = await open(c, s.url); await plate(p);
      const list = [['cap', 'capRated', '45'], ['cap', 'capMeasured', '41.5'], ['cool', 'suction', '118'], ['cool', 'head', '332']], took = [];
      for (let i = 0; i < list.length; i++) {
        const [check, f, v] = list[i]; await p.evaluate(k => { RC.app.call.sys[0].did[k] = 1; }, check); await go(p, `#/ask/1.${check}/${f}`); await keys(p, v); await p.locator('.big').click();
        took.push(await p.evaluate(async () => { const t = performance.now(); await RC.store.waiting(); return performance.now() - t; }));
        await wait(150); execFileSync('pkill', ['-9', '-f', dir]); await wait(300);
        for (const x of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) fs.rmSync(path.join(dir, x), { force: true });
        c = await start(); p = await open(c, s.url); const got = (await call(p)).sys[0].v;
        for (const [, g, w] of list.slice(0, i + 1)) must(got[g] === w, `${g} was ${w} before the battery died, and ${got[g]} after`);
      }
      await c.close(); return `saved ${Math.max(...took).toFixed(0)} ms after a tap at the latest`;
    } finally { try { execFileSync('pkill', ['-9', '-f', dir]); } catch (e) { /* none left */ } fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  },
  // the same app open twice: the one that comes to the front shows what the other one did, and nothing gets written over
  async 'open twice'(b, s) {
    const c = await b.newContext(PHONE), one = await open(c, s.url), two = await open(c, s.url), front = async p => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(250); };
    await plate(one); await wait(100); await front(two); must((await call(two)).sys[0].units.out, 'the second one didn’t take the plate over');
    await two.evaluate(() => RC.app.change(c => { c.name = 'Test Customer'; })); await wait(100); await front(one); must((await call(one)).name === NAME, 'the first one didn’t take the name over');
    await one.evaluate(() => RC.app.change(c => { c.addr = '123 Sample St'; })); await wait(100); const x = (await saved(one, 'now', 'call')).call; must(x.name && x.addr && x.sys[0].units.out, 'something was written over'); await c.close();
  },
  // no room left: it says so once, nothing before it is lost, and it saves again when there's room
  async 'no room left'(b, s) {
    const c = await b.newContext(PHONE), p = await open(c, s.url), full = yes => p.evaluate(x => { window.noRoom = x; }, yes);
    // the browser's answer when there's no room: the write is taken back, with this error
    await p.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a), t = this.transaction; if (window.noRoom) { Object.defineProperty(t, 'error', { value: new DOMException('no room', 'QuotaExceededError') }); t.abort(); } return r; }; });
    await plate(p); await p.evaluate(() => RC.store.waiting()); await go(p, '#/customer'); await p.locator('.field').first().fill(NAME); await p.locator('.big').click(); await p.evaluate(() => RC.store.waiting());
    await go(p, '#/customer'); await p.evaluate(() => RC.store.waiting()); await full(true); await p.locator('.field').nth(1).fill('9 Sample Rd'); await p.waitForFunction(() => location.hash === '#/full', null, { timeout: 5000 }).catch(() => { throw new Error('it never said it couldn’t save'); });
    must(await p.locator('.h').innerText() === 'This phone is out of room', 'it says: ' + await p.locator('.h').innerText()); must((await saved(p, 'now', 'call')).call.name === NAME, 'what was saved before is gone');
    // sending it needs no room (send.js does that), and trying again is beside it
    must(await p.locator('.big').innerText() === 'Send this call', 'the way out isn’t there'); const again = () => p.locator('.link:text-is("Try again")').click();
    await again(); await wait(2600); must(await at(p) === '#/full', 'it went on with still no room');
    await full(false); await again(); await p.waitForFunction(() => location.hash !== '#/full').catch(() => {}); await wait(100); must(await at(p) === '#/customer', 'it didn’t go back to where it was, but to ' + await at(p)); must(await p.locator('.field').nth(1).inputValue() === '9 Sample Rd', 'what was typed is gone');
    await p.locator('.big').click(); await wait(100); must((await saved(p, 'now', 'call')).call.addr === '9 Sample Rd', 'it didn’t save again'); must(!p.errors.length, p.errors.join(' ')); await c.close();
  },
  // storage that won't open at all: it says so instead of pretending
  async 'storage that won’t open'(b, s) {
    const c = await b.newContext(PHONE); let p = await open(c, s.url); await plate(p); await p.evaluate(() => RC.store.waiting()); await p.close();
    await c.addInitScript(() => { if (!sessionStorage.fixed) IDBFactory.prototype.open = () => { throw new Error('no'); }; });
    p = await c.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); must(await p.locator('.h').innerText() === 'This phone isn’t saving', 'it says: ' + await p.locator('.h').innerText());
    await p.evaluate(() => { sessionStorage.fixed = 1; }); await wait(400); await p.locator('.big').click(); await p.waitForFunction(() => location.hash === '#/call' || window.RC && RC.app && RC.app.call.sys[0].units.out, null, { timeout: 5000 }); must((await call(p)).sys[0].units.out.model === PLATE.model, 'the call is gone'); await c.close();
  },
  // a saved call this version can't show isn't thrown away
  async 'a saved call that can’t be shown'(b, s) {
    // one from an older version, too: it's put aside just as it was, and a finished one that's broken doesn't take the others with it
    { const c = await b.newContext(PHONE); let p = await open(c, s.url); const broken = { id: 'x', name: NAME, sys: [{ units: {}, did: { gas: 1 }, v: { gasReturn: '70' } }] };
      await p.evaluate(async x => { const f = RC.call.fresh(); f.name = 'Whole'; await RC.store.done.put({ id: 'whole', at: Date.now(), call: f }); await RC.store.done.put({ id: 'broken', at: Date.now() - 1000, call: x }); await RC.store.save('call', { call: x, place: '#/about/1.gas', now: {} }); }, broken); await p.close();
      p = await open(c, s.url); must(await at(p) === '#/call' && (await call(p)).name === '' && !await p.evaluate(() => RC.app.off), 'it didn’t start a new call'); must(JSON.stringify((await saved(p, 'now', 'aside')).call) === JSON.stringify(broken), 'the old one wasn’t put aside just as it was'); must((await p.evaluate(() => RC.app.done.map(x => x.id))).join() === 'whole,broken', 'a finished call is gone'); await c.close(); }
    const c = await b.newContext(PHONE); let p = await open(c, s.url);
    // only the page it was left on is the trouble: the call itself comes back
    await plate(p); await p.evaluate(async () => { await RC.store.save('call', { call: RC.app.call, place: '#/customer', now: { who: {} } }); }); await p.close();
    p = await open(c, s.url); must((await call(p)).sys[0].units.out && await at(p) === '#/call', 'a page that can’t be shown took the call with it');
    await p.evaluate(async () => { await RC.store.save('call', { call: { id: 'x', name: 'Test Customer' }, place: '#/found', now: {} }); }); await p.close();
    p = await open(c, s.url); must(await at(p) === '#/call' && (await call(p)).name === '', 'it didn’t start a new call'); must((await saved(p, 'now', 'aside')).call.name === NAME, 'the old one wasn’t put aside'); await c.close();
  },
  // finishing, putting back, and the 7 days
  async 'finished calls'(b, s) {
    const made = (id, days, sent) => ({ id, at: Date.now() - days * 864e5, sent, name: id });
    const look = async (size, want) => {
      const c = await b.newContext(size); let p = await open(c, s.url);
      await p.evaluate(async list => { for (const x of list) { const f = RC.call.fresh(); f.name = x.name; f.sys[0].units.out = { kind: 'ac', model: 'EL16XC1-048', serial: '', rla: '', lra: '' }; await RC.store.done.put({ ...x, call: f }); } }, [made('new', 1, false), made('new and sent', 6.9, true), made('old', 7.1, false), made('old and sent', 7.1, true), made('very old', 40, false)]);
      await p.close(); p = await open(c, s.url); const got = (await saved(p, 'done')).map(x => x.id).sort().join(', '); must(got === want, `kept ${got}, not ${want}`); return { c, p };
    };
    const i = await look(IPAD, 'new, new and sent'); await i.c.close();
    const { c, p } = await look(PHONE, 'new, new and sent, old, very old');
    // finish one, and put another one back with everything in it
    await plate(p); await go(p, '#/options'); await p.evaluate(() => RC.acts.finish()); await p.locator('.card .big').click(); await p.waitForFunction(() => location.hash === '#/next'); must((await saved(p, 'done')).length === 5, 'the finished call isn’t on the list'); must((await call(p)).sys[0].units.out === undefined, 'the new call isn’t empty');
    await p.locator('.big').click(); await go(p, '#/back'); await p.locator('.old', { hasText: 'very old' }).click(); await wait(150); must((await call(p)).name === 'very old', 'it didn’t come back'); must((await saved(p, 'done')).length === 4, 'it’s still on the list too'); must(!p.errors.length, p.errors.join(' ')); await c.close();
  },
  // what a published version saved opens in this one as it is: the call on every page it can be left on, the finished ones, what was learned,
  // the photos and the lessons. The commits are the ones that were published
  'what Version 1 saved': b => older(b, '1', '411958e'), 'what Version 2 saved': b => older(b, '2', 'b5275e5'), 'what Version 3 saved': b => older(b, '3', '14b0b3c'), 'what Version 4 saved': b => older(b, '4', '5fa17a8'),
  // A call that Version 4 sends opens here, with the temperature rise it had in Gas input. And Version 4 turns one from here away and says why
  async 'files between Version 4 and this one'(b) {
    let old = true; const s = await published('5fa17a8', () => old); try {
      const there = async (size, was) => { old = was; const c = await b.newContext({ ...size, serviceWorkers: 'block' }), p = await open(c, s.url); must(await p.evaluate(() => RC.app.version) === '4' === was, 'the wrong version opened'); return p; }, v4 = await there(PHONE, true), pad4 = await there(IPAD, true), v5 = await there(PHONE, false), pad5 = await there(IPAD, false);
      for (const p of [v4, v5]) { await plate(p); await p.evaluate(() => RC.app.change(c => { const s = c.sys[0]; c.name = 'Test Customer'; Object.assign(s.did, { gas: 1, ...(RC.checks.LIST.rise ? { rise: 1 } : {}) }); Object.assign(s.v, { gasInput: '88000', gasDial: '1', gasSeconds: '41', gasReturn: '70', gasSupply: '142', riseFrom: '35', riseTo: '65' }); })); }
      const f4 = await file(v4), f5 = await file(v5), says = async (p, f) => { const [ch] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-act=openCall]').first().click()]); await ch.setFiles(f); await p.waitForFunction(() => location.hash === '#/open' && document.querySelector('.foot .big')); return (await p.locator('.page .words').innerText()).replace(/\u2060/g, ''); };
      must((await says(pad4, f5)).includes('It’s from a newer Runout Check. Open this app once with signal, then pick the file again. Nothing here changed.'), 'Version 4 doesn’t say that the file is newer');
      must(/3 readings|2 readings/.test(await says(pad5, f4)), 'the file from Version 4 doesn’t open'); await pad5.locator('.foot .big').click(); await pad5.waitForFunction(() => location.hash === '#/call' && !RC.nav.moving()); await go(pad5, '#/found'); const t = (await pad5.locator('.page').innerText()).replace(/\s+/g, ' ');
      must(/Temperature rise is too high/.test(t) && /Input is right/.test(t), 'what the iPad found: ' + t); must(JSON.stringify(Object.keys((await call(pad5)).sys[0].did).sort()) === '["gas","rise"]', 'the tests that were taken'); for (const p of [v4, pad4, v5, pad5]) { must(!p.errors.length, p.errors.join(' ')); await p.context().close(); }
    } finally { await s.stop(); }
  },
  // a newer version comes in by itself, the call stays, and the old copy goes
  async 'a newer version'(b) {
    let v = 1; const s = await serve((f, body) => f === 'app/sw.js' ? String(body).replace(/const VERSION = \d+/, 'const VERSION = ' + v) : f === 'app/index.html' ? String(body).replace(/(name="version" content=")\d+/, '$1' + v) : body);
    try {
      const c = await b.newContext(PHONE); let p = await open(c, s.url); await p.waitForFunction(() => RC.app.ready, null, { timeout: 15000 }); await p.evaluate(() => caches.open('runout-v205')); await plate(p); await p.evaluate(() => RC.store.waiting()); await p.close();
      v = 2; p = await open(c, s.url); must(await p.evaluate(() => RC.app.version) === '1', 'it mixed two versions'); await p.waitForFunction(() => RC.app.newer, null, { timeout: 15000 }); must((await call(p)).sys[0].units.out, 'the call is gone'); await p.close();
      p = await open(c, s.url); must(await p.evaluate(() => RC.app.version) === '2', 'the newer one didn’t come'); must((await call(p)).sys[0].units.out, 'the call is gone after it'); const names = (await p.evaluate(() => caches.keys())).sort().join(', '); must(names === 'rc2-app-2, rc2-reader-1, runout-v205', 'kept copies: ' + names); must(!p.errors.length, p.errors.join(' ')); await c.close();
    } finally { await s.stop(); }
  }
};
// the app of a published version (its commit) while old() says so, and the one in this folder after that
const published = (commit, old) => {
  const ROOT = path.join(__dirname, '../..'), was = {}, git = f => { try { return execFileSync('git', ['-C', ROOT, 'show', commit + ':' + f], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } }; must(git('app/index.html'), `${commit} isn’t in this copy of the repo: git fetch --unshallow`);
  return serve((f, body) => { if (!old() || !f.startsWith('app/')) return body; if (!(f in was)) was[f] = git(f); if (!was[f]) throw 0; return was[f]; }, 0);
};
// the file that the phone gives its share menu
const file = async p => {
  await go(p, '#/call'); await p.evaluate(() => { RC.app.guard = 0; window.SHARED = []; navigator.canShare = () => true; navigator.share = async o => { SHARED.push(o); }; }); await p.locator('.top [data-act^="send"]').click(); await p.locator('.card .big').click(); await p.waitForFunction(() => SHARED.length && /^Sent/.test(document.querySelector('.card .h').innerText)); await p.locator('.card .big').click();
  const f = await p.evaluate(async () => { const f = SHARED[0].files[0], v = new Uint8Array(await f.arrayBuffer()); let x = ''; for (let k = 0; k < v.length; k += 32768) x += String.fromCharCode(...v.subarray(k, k + 32768)); return { name: f.name, mimeType: f.type, b: btoa(x) }; }); return { name: f.name, mimeType: f.mimeType, buffer: Buffer.from(f.b, 'base64') };
};
// a call goes from the phone (p) to an iPad that has nothing on it yet, and once more after one change
const sent = async (b, s, p) => {
  const c = await b.newContext({ ...IPAD, serviceWorkers: 'block' }), t = await open(c, s.url), things = x => x.evaluate(() => JSON.stringify([...RC.merge.things(RC.app.call)].sort((a, z) => a[0] < z[0] ? -1 : 1))), pics = x => x.evaluate(async () => { const out = []; for (const { id } of RC.app.call.photos) for (const k of [id, id + '.s']) { const r = await RC.store.photos.get(k); out.push(k + ' ' + (r ? new Uint8Array(await crypto.subtle.digest('SHA-1', r.bytes)).join('.') : 'gone')); } return out.sort().join(' '); });
  const over = async big => {
    const f = await file(p), [ch] = await Promise.all([t.waitForEvent('filechooser'), t.locator('[data-act=openCall]').first().click()]); await ch.setFiles(f); await t.waitForFunction(x => location.hash === '#/open' && document.querySelector('.foot .big').innerText === x, big); const said = await t.locator('.page .holds').innerText();
    await t.locator('.foot .big').click(); await t.waitForFunction(() => location.hash === '#/call' && !RC.nav.moving()); const [x, y] = [await things(p), await things(t)]; if (x !== y) { let i = 0; while (x[i] === y[i]) i++; throw new Error(`${big}: on the phone it’s ${x.slice(Math.max(0, i - 80), i + 120)} and on the iPad ${y.slice(Math.max(0, i - 80), i + 120)}`); } must(await pics(p) === await pics(t) && !/gone/.test(await pics(t)), big + ': the photos aren’t the same'); return said.replace(/\s+/g, ' ');
  };
  await over('Use it'); await p.evaluate(() => { RC.app.change(c => { c.sys[0].marks.Drain = 'Needs attention'; }); }); const said = await over('Add what’s new'); must(said === 'Marked Drain', 'what’s new is: ' + said); must(!t.errors.length, t.errors.join(' ')); await c.close();
};
// what an older version saved, opened in this one. commit: where that version was published
const older = async (b, version, commit) => {
  let old = true; const s = await published(commit, () => old);
  try {
    const plain = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v), all = async p => { await p.evaluate(() => RC.store.waiting()); return p.evaluate(() => ({ call: RC.app.call, learned: RC.app.learned, recent: RC.app.recent, done: RC.app.done })); };
    // What this version adds to a call and to what it learned, empty, is all that may be new. And the temperature rise in Gas input is a test of
    // its own now: this one was a problem, so the line on the options goes with it. js/older.js has a check of its own for all of that (older.js)
    const today = c => { if (c.v >= 2) return; c.v = 2; c.sys.forEach((s, i) => { if (!s.did.gas) return; s.did.rise = 1; const was = i + 1 + '.gas', is = i + 1 + '.rise'; c.keys = c.keys.map(k => k === was ? is : k); for (const o of c.os) for (const l of o.it) if (l.k === was) l.k = is; }); };
    const same = (a, z, when) => { const strip = x => { const y = JSON.parse(JSON.stringify(x)); for (const c of [y.call, ...y.done.map(d => d.call)]) { today(c); if (c.log) for (const k of Object.keys(c.log.at)) if (/"(gas|rise)["A-Z.]/.test(k)) delete c.log.at[k]; delete c.changed; if (c.photos && !c.photos.length) delete c.photos; } for (const k of ['pics', 'places']) if (y.learned[k] && !Object.keys(y.learned[k]).length) delete y.learned[k]; return plain(y); }; if (strip(a) !== strip(z)) throw new Error(`${when} it isn’t the same: ${strip(a).slice(0, 300)} ... ${strip(z).slice(0, 300)}`); };
    for (const size of [PHONE, IPAD]) {
      old = true; const c = await b.newContext({ ...size, serviceWorkers: 'block' }); let p = await open(c, s.url); must(await p.evaluate(() => RC.app.version) === version, 'it isn’t Version ' + version);
      // a finished call with its own words, prices and lines, then a new one with everything in it, a second system too
      await plate(p); await p.evaluate(() => { const A = RC.app, s = A.call.sys[0]; Object.assign(s.did, { cap: 1, cool: 1 }); Object.assign(s.v, { capRated: '45', capMeasured: '41.5', suction: '118', head: '332', suctionLine: '51', liquidLine: '92', outdoor: '85', meter: 'txv' }); s.marks.Contactor = 'Needs attention'; A.change(c => { c.name = 'Test Customer'; c.addr = '123 Sample St'; c.why = 'No cooling'; }); });
      await go(p, '#/about/1.cap/words'); await p.locator('.field').first().fill('Capacitor is tired'); await p.locator('.big').click(); await go(p, '#/options'); await p.locator('.cell .link').first().click(); await keys(p, '285'); await p.locator('.card .big').click();
      await p.evaluate(() => RC.acts.finish()); await p.locator('.card .big').click(); await p.waitForFunction(() => location.hash === '#/next' && !RC.nav.moving()); await p.evaluate(() => { RC.app.guard = 0; }); await p.locator('.page .foot .big').click(); await p.waitForFunction(() => location.hash === '#/call' && !RC.nav.moving());
      for (const [at, model] of [['1.out', PLATE.model], ['1.in', 'ML180UH090P48C']]) { await go(p, '#/plate/' + at); await p.locator('.field').first().fill(model); await p.locator('.page .foot .big').click(); await p.waitForFunction(() => location.hash === '#/call' && !RC.nav.moving()); }
      await p.evaluate(() => { const A = RC.app; A.change(c => { c.name = 'Sample House'; c.sys.push(RC.call.system()); const s = c.sys[0], t = c.sys[1]; s.did.cap = 1; Object.assign(s.v, { capRated: '45', capMeasured: '38' }); s.marks.Contactor = 'Needs attention'; s.did.gas = 1; Object.assign(s.v, { gasInput: '88000', gasDial: '1', gasSeconds: '41', gasReturn: '70', gasSupply: '142', riseFrom: '35', riseTo: '65' }); t.units.out = { kind: 'hp', model: '4TWR4036G1000A', serial: '', rla: '', lra: '' }; t.did.comp = 1; Object.assign(t.v, { amps: '16', startAmps: '104' }); }); });
      // from Version 2 on: photos on the call, the technician's own one of a new part, and lessons
      const snap = (what, w, h) => p.evaluate(async ([what, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#89a'; x.fillRect(0, 0, w, h); return RC.photos.put({ big: RC.photos.copy(c, 1600, .7), small: RC.photos.copy(c, 400, .7) }, what); }, [what, w, h]);
      if (version > 1) { await snap({ s: 0, of: 'Run capacitor' }, 1600, 1200); await snap({ s: 0, of: 'cap' }, 1200, 1600); await snap({ s: 1, of: 'Attic' }, 1600, 1200); await snap({ own: 'New capacitor' }, 1600, 1200); await p.evaluate(() => RC.lessons.keep([{ id: 'ls-1', at: Date.now(), field: 'model', text: 'ML180UH090P48C', read: 'ML18OUH090P48C', saw: 'ML18OUH090P48C', changed: true, practice: false, line: 'AAAA', strip: 'AAAA' }])); }
      const kept = () => p.evaluate(async () => { const A = RC.app, ids = [...A.call.photos.map(q => q.id), ...Object.values(A.learned.pics)], names = (await RC.store.photos.names()).map(String); return { lessons: await RC.store.lessons.count(), gone: ids.filter(i => !names.includes(i) || !names.includes(i + '.s')), photos: ids.length, shown: (await Promise.all(ids.map(async i => { const im = new Image(); im.src = RC.photos.src(i) || await new Promise(ok => { const t = setInterval(() => { const u = RC.photos.src(i); if (u) { clearInterval(t); ok(u); } }, 20); }); await im.decode(); return im.naturalWidth > 0; }))).filter(Boolean).length }; });
      const want = await all(p); must(want.done.length === 1 && Object.keys(want.learned.words).length === 1 && Object.keys(want.learned.price).length === 1 && want.recent.length === 2, `Version ${version} didn’t save what this check needs: ` + plain(want).slice(0, 400));
      // the older version always opens what it saved itself, and not what this one made of it: a device never goes back a version
      const disk = f => p.evaluate(f), kept0 = await disk(() => new Promise((ok, no) => { const q = indexedDB.open('rc2-app'); q.onerror = no; q.onsuccess = () => { const d = q.result, t = d.transaction(['now', 'done']), out = {}; for (const b of ['now', 'done']) { const k = t.objectStore(b).getAllKeys(), v = t.objectStore(b).getAll(); v.onsuccess = () => { out[b] = v.result.map((x, i) => [k.result[i], x]); }; } t.oncomplete = () => { d.close(); ok(out); }; }; }));
      const putBack = async () => { const q = await c.newPage(); await q.goto(s.url + 'app/icons/icon-192.png'); await q.evaluate(all => new Promise((ok, no) => { const r = indexedDB.open('rc2-app'); r.onerror = no; r.onsuccess = () => { const d = r.result, t = d.transaction(['now', 'done'], 'readwrite'); for (const b in all) { const o = t.objectStore(b); o.clear(); for (const [k, v] of all[b]) o.keyPath ? o.put(v) : o.put(v, k); } t.oncomplete = () => { d.close(); ok(); }; t.onerror = no; }; }), kept0); await q.close(); };
      const L = await p.evaluate(() => RC.app.call.os[1].id), places = ['#/call', '#/customer', '#/unit/1.out', '#/plate/1.out', '#/check/1', '#/ask/2.comp/amps', '#/found', '#/about/1.cap', '#/about/1.cap/change', '#/about/1.cap/words', '#/numbers/1.cap', '#/options', '#/options/edit', `#/line/${L}/0`, '#/show/1.cap', '#/about/1.gas', '#/show/1.gas'], now = x => x.replace('1.gas', '1.rise');
      for (const at0 of places) {
        old = true; await p.close(); await putBack(); p = await open(c, s.url); await go(p, at0); await p.evaluate(() => RC.store.waiting()); const there = await at(p), title = () => p.evaluate(() => (document.querySelector('.h, .q') || { textContent: '' }).textContent.replace(/\u2060/g, '')), t = await title(); await p.close();
        old = false; p = await open(c, s.url); must(await p.evaluate(() => RC.app.version) !== version, 'it’s still Version ' + version); must(await at(p) === now(there), `left on ${there}, it opened on ${await at(p)}`); must(await title() === t, `${there} said "${t}", and now "${await title()}"`); same(want, await all(p), 'opened on ' + there); must(!p.errors.length, there + ': ' + p.errors.join(' '));
      }
      if (version > 1) { const k = await kept(); must(k.photos === 4 && k.shown === 4 && !k.gone.length && k.lessons === 1, 'the photos and the lessons: ' + JSON.stringify(k)); }
      if (size === PHONE) await sent(b, s, p);
      // the finished one comes back whole, and a photo goes in like in any other
      await p.evaluate(() => { RC.app.change(c => { Object.assign(c, RC.call.fresh()); }); RC.nav.swap('#/call'); }); await go(p, '#/back'); await p.locator('.old').first().click(); await p.waitForFunction(() => location.hash === '#/call' && RC.app.call.name === 'Test Customer'); same({ ...want, call: want.done[0].call, done: [] }, await all(p), 'put back');
      must(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; const x = RC.photos.copy(c, 40, .7); await RC.photos.put({ big: x, small: x }, { s: 0, of: 'Attic' }); return RC.app.call.photos.length; }) === 1, 'a photo didn’t go in'); must(!p.errors.length, p.errors.join(' ')); await c.close();
    }
  } finally { await s.stop(); }
};

(async () => {
  const only = process.argv[2], s = await serve(), b = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(TESTS).filter(([n]) => !only || n.includes(only)).map(async ([name, t]) => { try { const more = await t(b, s); console.log(`ok      ${name}${more ? ': ' + more : ''}`); } catch (e) { bad++; console.log(`FAILED  ${name}: ${String(e.message).split('\n').slice(0, 3).join(' ')}`); } }));
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
