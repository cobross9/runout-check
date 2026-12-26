// Taps and types in the app the way a technician would, for the other checks. For Claude's checks only; no part of the app.
//   const { open, PHONE, IPAD, run } = require('./tap'); const h = await open(browser, url, PHONE); await h.tap('New call')
const PHONE = { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, IPAD = { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, isMobile: true, hasTouch: true };
const plain = t => t.replace(/\u2060/g, '').replace(/\s+/g, ' ').trim(); // a page keeps words with a dash together with an invisible character

// what tells an iPad from another computer (js/store.js, js/send.js)
const APPLE = () => { for (const [k, v] of [['platform', 'MacIntel'], ['maxTouchPoints', 5], ['userAgentData', undefined]]) Object.defineProperty(navigator, k, { configurable: true, get: () => v }); };
// opens the app in a new, empty browser profile. o: { before (runs in the page before the app does), first (gets the page before it opens anything), wait (how long a page may take), more (for the profile) }
const open = async (b, url, size, o = {}) => {
  const c = await b.newContext({ ...size, reducedMotion: 'reduce', serviceWorkers: 'block', ...o.more }), p = await c.newPage(), errors = []; p.setDefaultTimeout(o.wait || 4000); if (size === IPAD) await p.addInitScript(APPLE); if (o.before) await p.addInitScript(o.before); if (o.first) await o.first(p);
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(() => { RC.app.guard = 0; });
  const layer = async () => await p.locator('.card').count() ? '.card ' : '.page ', settle = () => p.waitForFunction(() => !RC.app.busy && !RC.nav.moving());
  const h = {
    p, errors, at: () => p.evaluate(() => location.hash), call: () => p.evaluate(() => JSON.parse(JSON.stringify(RC.app.call))), text: async () => plain(await p.locator(await layer()).innerText()),
    // the thing with exactly these words on it, or starting with them
    find: async (t, i = 0) => { const l = await layer(), all = p.locator(`${l}button`), n = await all.count(); for (const exact of [true, false]) { let k = 0; for (let j = 0; j < n; j++) { const s = plain(await all.nth(j).innerText()), a = await all.nth(j).getAttribute('aria-label') || ''; if ((exact ? s === t || a === t : s.startsWith(t)) && k++ === i) return all.nth(j); } } return null; },
    // What are you checking? opens on Heating or Cooling by the month: what isn't on that side is on the other one
    tap: async (t, i = 0) => {
      await settle(); let b = await h.find(t, i);
      if (!b && /^#\/check\/\d+$/.test(await h.at()) && await layer() === '.page ') { await p.locator('.page .which').last().locator('[aria-pressed="false"]').tap(); await settle(); b = await h.find(t, i); }
      if (!b) throw new Error(`there's no "${t}" on ${await h.at()}: ${await h.text()}`); await b.tap(); await settle();
    },
    big: async want => { await settle(); const b = p.locator(await layer() === '.card ' ? '.card .big' : '.page .foot > .big'); if (want) h.is((await b.innerText()).trim(), want, 'the big button'); await b.tap(); await settle(); },
    keys: async t => { const l = await layer(); for (const k of String(t)) await p.locator(`${l}.key:text-is("${k}")`).tap(); }, type: async (label, t) => p.locator(`${await layer()}.field[data-in="${label}"]`).fill(t),
    title: async () => plain(await p.locator('.page .h').first().innerText()), page: async (hash, title) => { h.is(await h.at(), hash, 'the page'); if (title) h.is(await h.title(), title, 'its title'); },
    has: async (...list) => { const t = await h.text(); for (const x of list) if (!t.includes(x)) throw new Error(`${await h.at()} doesn't say "${x}": ${t}`); }, not: async (...list) => { const t = await h.text(); for (const x of list) if (t.includes(x)) throw new Error(`${await h.at()} says "${x}": ${t}`); },
    is: (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what} is ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); }, close: () => c.close()
  };
  return h;
};
// runs the stories ({ name: async (h, o) => ... }) at both sizes, a few at a time, and says how each one went. make: opens the app for one
const run = async (stories, make, { only, sizes = [['phone', PHONE], ['iPad', IPAD]], many = 5 } = {}) => {
  let bad = 0; const jobs = sizes.flatMap(([n, size]) => Object.entries(stories).filter(([t]) => !only || (n + ', ' + t).includes(only)).map(([name, f]) => async () => {
    let h = null; const t0 = Date.now();
    try { h = await make(size, name, n); await f(h, size); if (h.errors.length) throw new Error(h.errors.join(' ')); console.log(`ok      ${n}, ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
    catch (e) { bad++; console.log(`FAILED  ${n}, ${name}: ${String(e.message).split('\n').slice(0, 4).join(' ').slice(0, 700)}`); }
    if (h) await h.close();
  }));
  await Promise.all(Array.from({ length: many }, async () => { while (jobs.length) await jobs.shift()(); }));
  return bad;
};
Object.assign(exports, { PHONE, IPAD, APPLE, plain, open, run });
