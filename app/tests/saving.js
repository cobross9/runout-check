// Tries to lose a call: closing the app in the middle of typing, a dead battery, the app open twice, no room left, storage that won't
// open, a newer version, and finished calls after 7 days. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/saving.js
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
    await p.locator('.big').click(); await wait(200); must(await at(p) === '#/full', 'it went on with still no room');
    await full(false); await p.locator('.big').click(); await wait(300); must(await at(p) === '#/customer', 'it didn’t go back to where it was, but to ' + await at(p)); must(await p.locator('.field').nth(1).inputValue() === '9 Sample Rd', 'what was typed is gone');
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

(async () => {
  const only = process.argv[2], s = await serve(), b = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(TESTS).filter(([n]) => !only || n.includes(only)).map(async ([name, t]) => { try { const more = await t(b, s); console.log(`ok      ${name}${more ? ': ' + more : ''}`); } catch (e) { bad++; console.log(`FAILED  ${name}: ${String(e.message).split('\n').slice(0, 3).join(' ')}`); } }));
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
