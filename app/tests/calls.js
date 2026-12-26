// Taps through whole calls the way a technician would, at the phone's and the iPad's size, and checks what each page says and what goes
// into the call. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/calls.js [part of a name]
const { chromium } = require('playwright'), { serve } = require('./serve');
const PHONE = { viewport: { width: 384, height: 638 }, screen: { width: 384, height: 854 }, isMobile: true, hasTouch: true }, IPAD = { viewport: { width: 1376, height: 893 }, screen: { width: 1376, height: 1032 }, isMobile: true, hasTouch: true };
const plain = t => t.replace(/\u2060/g, '').replace(/\s+/g, ' ').trim(); // a page keeps words with a dash together with an invisible character
const ODD = 'New "45/5" can | <b>440 V</b> & cover: today';

const open = async (b, url, size) => {
  const c = await b.newContext({ ...size, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(), errors = []; p.setDefaultTimeout(4000);
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(() => { RC.app.guard = 0; });
  const layer = async () => await p.locator('.card').count() ? '.card ' : '.page ', settle = () => p.waitForFunction(() => !RC.app.busy && !RC.nav.moving());
  const h = {
    p, errors, at: () => p.evaluate(() => location.hash), call: () => p.evaluate(() => JSON.parse(JSON.stringify(RC.app.call))), text: async () => plain(await p.locator(await layer()).innerText()),
    // the thing with exactly these words on it, or starting with them
    tap: async (t, i = 0) => { await settle(); const l = await layer(), all = p.locator(`${l}button`), n = await all.count(); let at = -1, k = 0; for (const exact of [true, false]) { for (let j = 0; j < n && at < 0; j++) { const s = plain(await all.nth(j).innerText()), a = await all.nth(j).getAttribute('aria-label') || ''; if ((exact ? s === t || a === t : s.startsWith(t)) && k++ === i) at = j; } if (at >= 0) break; k = 0; } if (at < 0) throw new Error(`there's no "${t}" on ${await h.at()}: ${await h.text()}`); await all.nth(at).tap(); await settle(); },
    big: async want => { await settle(); const b = p.locator(await layer() === '.card ' ? '.card .big' : '.page .foot > .big'); if (want) h.is((await b.innerText()).trim(), want, 'the big button'); await b.tap(); await settle(); },
    keys: async t => { const l = await layer(); for (const k of String(t)) await p.locator(`${l}.key:text-is("${k}")`).tap(); }, type: async (label, t) => p.locator(`${await layer()}.field[data-in="${label}"]`).fill(t),
    title: () => p.locator('.page .h').first().innerText(), page: async (hash, title) => { h.is(await h.at(), hash, 'the page'); if (title) h.is(await h.title(), title, 'its title'); },
    has: async (...list) => { const t = await h.text(); for (const x of list) if (!t.includes(x)) throw new Error(`${await h.at()} doesn't say "${x}": ${t}`); }, not: async (...list) => { const t = await h.text(); for (const x of list) if (t.includes(x)) throw new Error(`${await h.at()} says "${x}": ${t}`); },
    is: (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what} is ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); }, close: () => c.close()
  };
  return h;
};
const number = async (h, t) => { await h.keys(t); await h.big('Next'); }, plate = async (h, m = 'EL16XC1-048-230A04') => { await h.tap('Condenser'); await h.tap('Type it'); await h.type('plate:model', m); await h.type('plate:rla', '20'); await h.type('plate:lra', '110'); await h.big('Use it'); };
const cap = async (h, a = '45', b = '41.5') => { await h.tap('Capacitor'); await h.tap('Compressor'); await number(h, a); await number(h, b); }, more = async h => { await h.p.evaluate(() => RC.nav.go('#/found')); await h.tap('Check something else'); };

const CALLS = {
  async 'a whole call'(h) {
    await h.has('New call', 'Version ' + await h.p.evaluate(() => RC.app.version), 'Scan a plate'); await h.tap('New call'); await h.big('Skip this one'); await h.tap('New call'); await h.type('who:name', 'Test Customer'); await h.type('who:addr', '123 Sample St'); await h.tap('No cooling'); await h.big('Use it'); await h.has('Test Customer', '123 Sample St', 'No cooling');
    await plate(h); await h.has('Lennox EL16XC1', '4 ton'); await h.big('Take the readings'); await cap(h); await h.page('#/about/1.cap', 'Compressor capacitor is weak');
    // pressures, with one number skipped and filled in from the call page
    await more(h); await h.tap('Pressures'); await h.page('#/ask/1.cool/suction'); for (const n of ['118', '', '85', '51', '92']) if (n) await number(h, n); else await h.big('Skip this one'); await h.has('TXV or piston?'); await h.tap('TXV'); await h.has('Need both pressures');
    await h.tap('Call'); await h.has('1 missing'); await h.big('Looks right'); await h.page('#/missing/1.cool/head'); await h.has('One number is missing'); await number(h, '332'); await h.page('#/found', 'Found 1 problem'); await h.has('Pressures look right');
    // the problem, its numbers, what the customer sees, and the options
    await h.big(); await h.page('#/about/1.cap'); await h.tap('41.5'); await h.has('Rated size', '45', '41.5', '92 %'); await h.big('Show the customer'); await h.page('#/show/1.cap'); await h.big('See the options'); await h.page('#/options'); const c = await h.call(); h.is(c.os.map(o => o.t), ['eco', 'mid', 'prem'], 'the options'); h.is(c.os.every(o => o.it.length > 0), true, 'every option having a line');
    await h.tap('Price'); await h.keys('285'); await h.big('Done'); h.is((await h.call()).os.map(o => o.it[0].p), ['285', '285', '285'], 'the same price on every option'); const priced = (await h.call()).os; await h.big('Finish this call'); await h.big('Start a new house'); await h.page('#/next', 'Ready for the next house.'); await h.big('Start the next call'); await h.has('New call', 'Put 123 Sample St back');
    // putting it back brings all of it, and the next call starts empty
    await h.tap('Put 123 Sample St back'); await h.tap('Test Customer, 123 Sample St'); await h.has('Test Customer', '2 readings'); h.is((await h.call()).os, priced, 'the options put back');
  },
  async 'left out and brought back'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.big('Show the customer'); await h.big('See the options'); await h.tap('Back'); await h.page('#/about/1.cap');
    await h.tap('Change'); await h.has('What’s wrong?', 'What the readings say'); await h.tap('Leave it out'); await h.page('#/found', 'All good so far'); await h.has('Compressor capacitor is weak, left out'); h.is((await h.call()).os.map(o => o.it.length), [0, 0, 0], 'lines on the options after leaving it out');
    await h.tap('Compressor capacitor is weak, left out'); await h.page('#/about/1.cap', 'Compressor capacitor is weak'); h.is((await h.call()).os.every(o => o.it.length > 0), true, 'the lines being back');
    // the same for a part marked by hand
    await more(h); await h.tap('Condenser'); await h.tap('Contactor'); await h.tap('Needs attention'); await h.tap('Found'); await h.page('#/found', 'Found 2 problems'); await h.tap('Contactor'); await h.tap('Change'); await h.tap('Leave it out'); await h.tap('Found'); await h.page('#/found', 'Found 1 problem'); await h.has('left out'); const row = (await h.text()).match(/Contactor[^,]*, left out/)[0]; await h.tap(row); await h.tap('Found'); await h.page('#/found', 'Found 2 problems');
    // Good on a part leaves out what was found on it, and Needs attention brings it back
    await more(h); await h.tap('Condenser'); await h.tap('Run capacitor'); await h.has('Needs attention'); await h.tap('Good'); await h.tap('Found'); await h.page('#/found', 'Found 1 problem'); await more(h); await h.tap('Condenser'); await h.tap('Run capacitor'); await h.tap('Needs attention'); await h.tap('Found'); await h.page('#/found', 'Found 2 problems');
  },
  async 'a check, and what was found'(h) {
    // superheat too high with normal pressures: a check first, never a problem by itself
    await plate(h); await h.big('Take the readings'); await h.tap('Pressures'); for (const n of ['130', '330', '90', '70', '95']) await number(h, n); await h.tap('TXV'); while (/^#\/ask/.test(await h.at())) await h.big(); await h.page('#/about/1.cool'); await h.has('Check first'); const name = await h.title(); await h.tap('Found'); await h.page('#/found', 'One thing to check'); h.is((await h.call()).os.map(o => o.it.length), [0, 0, 0], 'lines on the options for a check');
    await h.p.evaluate(() => RC.nav.go('#/show/1.cool')); if ((await h.at()).startsWith('#/show')) throw new Error('a check can be shown to the customer'); await h.p.evaluate(() => RC.nav.go('#/about/1.cool')); await h.big('What did you find?'); await h.has('Nothing wrong', 'Not sure yet'); const first = await h.p.locator('.page .row').first().innerText(); await h.tap(first.trim()); h.is((await h.title()) !== name, true, 'the name changing to what was found'); await h.has('The problem'); await h.tap('Found'); await h.page('#/found', 'Found 1 problem');
    // nothing wrong after all
    await h.tap(first.trim()); await h.tap('Change'); await h.tap('Leave it out'); await h.page('#/found', 'All good so far');
  },
  async 'a compressor marked by hand'(h) {
    // starting amps close to its LRA are never a problem by themselves
    await plate(h); await h.big('Take the readings'); await h.tap('Compressor amps'); await number(h, '16'); await number(h, '104'); while (/^#\/ask/.test(await h.at())) await h.big(); await h.page('#/about/1.comp', 'Compressor amps are at 80 %'); await h.tap('Found'); await h.page('#/found', 'All good so far');
    // marked by hand it's a problem, with what it pulled to start and the numbers behind it
    await more(h); await h.tap('Condenser'); await h.tap('Compressor'); await h.tap('Needs attention'); await h.tap('Found'); await h.page('#/found', 'Found 1 problem'); await h.big(); await h.page('#/about/1.compressor', 'Compressor needs attention'); await h.has('It pulled 104 amps to start. Its nameplate LRA is 110.');
    await h.tap('Change'); await h.has('What you marked'); await h.tap('It struggles to start'); await h.page('#/about/1.compressor', 'It struggles to start'); await h.tap('It pulled 104 amps'); await h.page('#/about/1.compressor/numbers', 'It struggles to start'); await h.has('You marked this one.', '16', '104', '110');
    // a number changed from there comes back to the same page
    await h.tap('Starting amps'); await h.page('#/fix/1.comp/startAmps'); for (let i = 0; i < 3; i++) await h.p.locator('.page .key').last().tap(); await number(h, '98'); await h.page('#/about/1.compressor/numbers'); await h.has('98'); await h.tap('Hide them'); await h.page('#/about/1.compressor'); await h.has('It pulled 98 amps to start.');
  },
  async 'a unit put in, changed and taken off'(h) {
    await plate(h); await h.tap('Gas furnace'); await h.has('What’s inside?', 'Scan plate', 'From a photo'); await h.tap('Type it'); await h.type('plate:model', 'CBA25UHV-048'); await h.has('Lennox CBA25UHV'); await h.big('Use it'); await h.has('Air handler'); await h.not('Evaporator coil'); h.is(Object.keys((await h.call()).sys[0].units), ['out', 'in'], 'the units');
    await h.tap('Air handler'); await h.tap('Type it'); await h.type('plate:model', 'ML180UH090P48C'); await h.big('Use it'); await h.has('Gas furnace', 'Evaporator coil'); await h.tap('Gas furnace'); await h.tap('Type it'); await h.type('plate:model', ''); await h.type('plate:serial', ''); await h.big('Take it off'); await h.page('#/call'); h.is(Object.keys((await h.call()).sys[0].units), ['out'], 'the units after taking one off'); await h.has('None yet');
    // Back leaves what was typed out of the call
    await h.tap('Condenser'); await h.tap('Type it'); await h.type('plate:model', 'ZZ1'); await h.tap('Back'); await h.tap('Back'); h.is((await h.call()).sys[0].units.out.model, 'EL16XC1-048-230A04', 'the model after Back');
  },
  async 'talking instead of tapping'(h) {
    await plate(h); await h.big('Take the readings'); await h.tap('Capacitor'); await h.tap('Compressor'); await h.tap('Say it'); await h.type('said', 'forty five'); await h.has('45µF'); await h.big('Next'); await h.tap('Say it'); await h.type('said', '41.5 microfarads'); await h.big('Next'); await h.page('#/about/1.cap', 'Compressor capacitor is weak'); h.is([(await h.call()).sys[0].v.capRated, (await h.call()).sys[0].v.capMeasured], ['45', '41.5'], 'what was said');
    // several in one go: looked over first, and nothing goes in on Cancel
    await more(h); await h.tap('Pressures'); await h.tap('Say them'); await h.type('sayAll', 'suction 118 head 332.5 outdoor 85 suction line 51 liquid line 92'); await h.has('Use these 5', '332.5'); await h.tap('Cancel'); h.is((await h.call()).sys[0].v.suction, undefined, 'suction after Cancel');
    await h.tap('Say them'); await h.type('sayAll', 'suction 118 head 332.5 outdoor 85 suction line 51 liquid line 92'); await h.tap('Use these 5'); h.is((await h.call()).sys[0].v.head, '332.5', 'the head pressure'); await h.has('TXV or piston?');
  },
  async 'its own words, used every time'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.tap('Change'); await h.tap('Say it my way'); await h.type('words:name', 'Cap is "tired" <i>'); await h.type('words:reads', 'It’s wearing out & won’t last.'); await h.big('Use it'); await h.page('#/about/1.cap', 'Cap is "tired" <i>');
    await h.p.locator('.recommend').tap(); await h.tap('Something else'); await h.type('own', ODD); await h.big('Use it'); await h.has(ODD); await h.big('Show the customer'); await h.has('It’s wearing out & won’t last.', ODD); await h.big('See the options'); await h.has(ODD); await h.tap('Price'); await h.keys('310'); await h.big('Done');
    await h.big('Finish this call'); await h.big('Start a new house'); await h.has('It learned 3 things from you'); await h.tap('See what it learned'); await h.has('You call it: Cap is "tired" <i>', 'You recommend: ' + ODD, 'Your price: $310'); await h.tap('Done'); await h.big('Start the next call');
    // the next house, the same problem
    await plate(h); await h.big('Take the readings'); await cap(h, '35', '32'); await h.page('#/about/1.cap', 'Cap is "tired" <i>'); await h.has('in your words', 'You recommend, like last time', ODD); await h.big('Show the customer'); await h.big('See the options'); await h.has(ODD, '$310');
    // the app's own words can be had back, for this call
    await h.p.evaluate(() => RC.nav.go('#/about/1.cap/words')); await h.tap('Use the app’s words'); await h.page('#/about/1.cap', 'Compressor capacitor is weak');
    // forgetting is one tap, and then it's the app's words again
    await h.p.evaluate(() => { RC.acts.finish(); }); await h.big('Start a new house'); await h.tap('See what it learned'); await h.tap('Forget all of it'); await h.has('Nothing yet'); await h.tap('Done'); await h.big('Start the next call'); await plate(h); await h.big('Take the readings'); await cap(h); await h.page('#/about/1.cap', 'Compressor capacitor is weak'); await h.not(ODD, 'like last time');
  },
  async 'two systems in one house'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.tap('Call'); await h.not('System 1'); await h.tap('Condenser'); await h.tap('This house has another system'); await h.page('#/call'); await h.has('System 1', 'System 2', 'None yet'); h.is((await h.call()).at, 1, 'the system on the screen');
    await h.tap('Condenser'); await h.tap('Type it'); await h.type('plate:model', '24ACC636A003'); await h.big('Use it'); await h.has('Carrier'); await h.tap('Readings'); await h.has('What are you checking?', 'System 2'); await h.tap('Capacitor'); await h.has('System 2'); await h.tap('Condenser fan'); await number(h, '5'); await number(h, '3.9'); await h.has('System 2'); await h.tap('Found'); await h.page('#/found', 'Found 2 problems'); await h.has('System 1', 'System 2');
    await h.tap('Options'); await h.has('System 1', 'System 2'); h.is([...new Set((await h.call()).os[1].it.map(l => l.s))].length, 2, 'the systems on one option'); await h.tap('Call'); await h.tap('System 1'); await h.has('Lennox EL16XC1');
  },
  async 'the options, changed by hand'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.big('Show the customer'); await h.big('See the options'); await h.tap('Edit'); await h.page('#/options/edit'); const was = (await h.call()).os.map(o => o.it.length); await h.tap('Add something'); await h.tap('Surge protector'); h.is((await h.call()).os.map(o => o.it.length).reduce((a, b) => a + b) > was.reduce((a, b) => a + b), true, 'a line being added');
    await h.tap('+ Another mid-range'); h.is((await h.call()).os.map(o => o.t), ['eco', 'mid', 'mid', 'prem'], 'the options'); await h.has('Mid-range 2'); await h.tap('Remove Mid-range 2'); h.is((await h.call()).os.map(o => o.t), ['eco', 'mid', 'prem'], 'the options after taking it off'); await h.tap('Done editing'); await h.page('#/options');
    // what was changed by hand stays when another problem comes in
    const lines = (await h.call()).os.map(o => o.it.length); await more(h); await h.tap('Condenser'); await h.tap('Contactor'); await h.tap('Needs attention'); const now = (await h.call()).os.map(o => o.it.length); h.is(now.every((n, i) => n >= lines[i]), true, 'nothing being taken off'); h.is((await h.call()).os.some(o => o.it.length > lines[0]), true, 'the new problem being on the options');
  }
};

(async () => {
  const only = process.argv[2], s = await serve(), b = await chromium.launch(); let bad = 0;
  const jobs = [['phone', PHONE], ['iPad', IPAD]].flatMap(([n, size]) => Object.entries(CALLS).filter(([t]) => !only || t.includes(only)).map(([name, f]) => async () => { const h = await open(b, s.url, size); try { await f(h); if (h.errors.length) throw new Error(h.errors.join(' ')); console.log(`ok      ${n}, ${name}`); } catch (e) { bad++; console.log(`FAILED  ${n}, ${name}: ${String(e.message).split('\n').slice(0, 4).join(' ').slice(0, 700)}`); } await h.close(); }));
  await Promise.all([0, 1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
