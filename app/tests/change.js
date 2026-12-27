// Changing what was put in, tapped through at the phone's and the iPad's size: the numbers of a test, taking a test or a unit off the call and
// putting it back, numbers that don't agree or have to be read again, and a question that was skipped and could change the answer. For
// Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/change.js [part of a name]
const { chromium } = require('playwright'), { serve } = require('./serve'), { open, run, PHONE } = require('./tap'), { shot } = require('./shots');

const go = (h, at) => h.p.evaluate(x => RC.nav.go(x), at), number = async (h, t) => { await h.keys(t); await h.big('Next'); }, see = h => h.p.locator('.page .reading').tap();
// a condenser and a gas furnace, with these readings typed in: { cap: { capRated: 45 … } … }
const house = (h, tests, why = 'No cooling') => h.p.evaluate(([tests, why]) => RC.app.change(c => { const s = c.sys[0]; c.why = why; c.name = 'Test Customer'; s.units = { out: { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5819C04512', rla: '20', lra: '110' }, in: { kind: 'furnace', model: 'GMEC960803BNAA', serial: '', rla: '', lra: '' } }; for (const id in tests) for (const f in tests[id]) RC.checks.put(s, id, f, String(tests[id][f])); }), [tests, why]);
const WEAK = { cap: { capRated: 45, capMeasured: 41.5 } }, BOTH = { cap: { capRated: 45, capMeasured: 40 }, capf: { capfRated: 5, capfMeasured: 4.4 } }, CLASH = { cool: { refr: '410', suction: 128, head: 269.1, outdoor: 89, suctionLine: 51.1, liquidLine: 80.2, meter: 'txv' } };
// all of the call but when it was changed, and all of the app that's on the disk
const whole = async h => { const c = await h.call(); delete c.changed; return c; }, saved = async h => { await h.p.evaluate(() => RC.store.waiting()); return h.p.evaluate(async () => { const c = (await RC.store.load('call')).call; delete c.changed; return c; }); };
const values = h => h.p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.page .value')].map(v => [v.querySelector('span').firstChild.textContent, v.querySelector('b').innerText.replace(/\u2060/g, '')])));
const photo = (h, jpeg, of) => h.p.evaluate(async ([b, of]) => { const f = new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' }); await RC.app.addPhotos([f], { s: 0, of }); }, [jpeg.toString('base64'), of]);
let JPEG = null;

const STORIES = {
  async 'the numbers, changed, and Done'(h) {
    // from the answer
    await house(h, WEAK); await go(h, '#/found'); await h.tap('Compressor capacitor is weak'); await h.page('#/about/1.cap'); await see(h); await h.page('#/about/1.cap/numbers', 'Compressor capacitor is weak'); await h.has('Tap a number to change it.', 'Take this reading out', 'Done'); await h.not('Hide them'); h.is(await values(h), { 'Rated size': '45 µF', 'Measured size': '41.5 µF', Measured: '41.5 µF', Strength: '92 %' }, 'its numbers');
    await h.tap('Measured size'); await h.page('#/fix/1.cap/capMeasured'); await number(h, '44.6'); await h.page('#/about/1.cap/numbers', 'Compressor capacitor is good'); await h.big('Done'); await h.page('#/about/1.cap', 'Compressor capacitor is good');
    // from the tests, the readings and Found: back to each of them
    await go(h, '#/check/1'); await h.tap('Capacitor'); await h.tap('Compressor'); await h.page('#/about/1.cap/numbers'); await h.big('Done'); await h.page('#/check/1/cap'); await go(h, '#/readings/1'); await h.tap('Compressor capacitor'); await h.page('#/about/1.cap/numbers'); await h.tap('Rated size'); await number(h, '45'); await h.big('Done'); await h.page('#/readings/1');
    // Back does the same as Done
    await h.tap('Compressor capacitor'); await h.tap('Back'); await h.page('#/readings/1');
    // one that was never typed can be put in there too
    await house(h, { comp: { amps: 12.8 } }); await go(h, '#/about/1.comp/numbers'); h.is((await values(h))['Starting amps'], '—', 'the starting amps'); await h.tap('Starting amps'); await number(h, '104'); await h.page('#/about/1.comp/numbers'); h.is((await values(h))['Starting amps'], '104 A', 'the starting amps after typing them');
  },
  async 'every test that was taken has them'(h) {
    await house(h, { ...BOTH, ...CLASH, split: { returnAir: 75, supplyAir: 57 }, comp: { amps: 12.8 }, air: { supply: .3, ret: .3 }, zone: { zoneExtra: 'dump' }, flame: { flame: 3 }, ignite: { ohms: 'OL' }, press: { fuel: 'ng', manifold: 3.5 }, rise: { gasReturn: 68, gasSupply: 110, riseFrom: 35, riseTo: 65 }, gas: { gasDial: 1, gasSeconds: 45 } });
    const ids = await h.p.evaluate(() => RC.checks.taken(RC.app.call.sys[0])); h.is(ids.length, 12, 'the tests taken'); for (const id of ids) { await go(h, `#/about/1.${id}/numbers`); await h.page(`#/about/1.${id}/numbers`); await h.has('Tap a number to change it.', 'Take this reading out', 'Done'); const n = await h.p.locator('.page button.value').count(); for (let i = 0; i < n; i++) { await h.p.locator('.page button.value').nth(i).tap(); if (!new RegExp(`^#/fix/1\\.${id}/`).test(await h.at())) throw new Error(`a tap on number ${i} of ${id} went to ${await h.at()}`); await h.tap('Back'); await h.page(`#/about/1.${id}/numbers`); } }
  },
  async 'a reading out, and back in'(h) {
    // from each page it can be opened from: gone from the call, and Put it back is there until something else is tapped
    for (const from of ['#/found', '#/readings/1', '#/check/1/cap']) {
      await house(h, { ...WEAK, comp: { amps: 12.8 } }); await photo(h, JPEG, 'cap'); await go(h, from); const was = await whole(h); h.is(was.photos.length, 1, 'the photos'); if (from === '#/found') { await h.tap('Compressor capacitor is weak'); await see(h); } else await h.tap(from.startsWith('#/check') ? 'Compressor' : 'Compressor capacitor'); await h.page('#/about/1.cap/numbers'); await h.tap('Take this reading out');
      await h.page(from === '#/found' ? '#/found' : from); await h.has('Put it back'); const c = await h.call(); h.is([c.sys[0].did, Object.keys(c.sys[0].v), c.photos, c.os.map(o => o.it.length)], [{ comp: 1 }, ['amps'], [], [0, 0, 0]], 'what’s left on the call'); const kept = await saved(h); h.is(kept.sys[0].did, { comp: 1 }, 'what’s left on the disk');
      await h.tap('Put it back'); h.is(await whole(h), was, 'the call after Put it back'); h.is(await saved(h), was, 'the disk after Put it back'); await h.not('Put it back'); await h.p.evaluate(() => RC.photos.tidy()); h.is(await h.p.evaluate(async () => (await RC.store.photos.names()).length > 0), true, 'the picture still being there');
      await h.p.evaluate(() => RC.app.change(c => { RC.checks.takeOut(c.sys[0], 'cap'); c.photos = []; })); await go(h, '#/call');
    }
  },
  async 'until something else is tapped'(h) {
    const out = async () => { await house(h, WEAK); await go(h, '#/check/1'); await h.tap('Capacitor'); await h.tap('Compressor'); await h.tap('Take this reading out'); await h.page('#/check/1/cap'); await h.has('Put it back'); };
    // another page, a switch, Back, the device's own Back, a page opened again, and a change that comes from somewhere else
    await out(); await h.tap('Blower'); await h.tap('Back'); await h.page('#/check/1/cap'); await h.not('Put it back'); await out(); await h.big('Go back'); await h.page('#/check/1'); await h.not('Put it back'); await out(); await h.p.goBack(); await h.p.waitForTimeout(80); await h.not('Put it back');
    await out(); await h.p.evaluate(() => RC.store.waiting()); await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); await h.not('Put it back'); h.is((await h.call()).sys[0].did, {}, 'the reading after opening the app again'); await out(); await h.p.evaluate(() => RC.app.change(c => { c.addr = '123 Sample St'; })); await h.not('Put it back'); h.is([(await h.call()).addr, (await h.call()).sys[0].did], ['123 Sample St', {}], 'the call after a change from somewhere else');
    // on What are you checking? the switch ends it too
    await house(h, { split: { returnAir: 75, supplyAir: 57 } }); await go(h, '#/check/1'); await h.tap('Temperature split'); await h.tap('Take this reading out'); await h.page('#/check/1'); await h.has('Put it back'); await h.tap('Heating'); await h.not('Put it back'); await h.tap('Cooling'); await h.not('Put it back');
  },
  async 'both sides of a capacitor'(h) {
    await house(h, BOTH); await go(h, '#/found'); const was = await whole(h); await h.p.locator('.page .thing-go').first().tap(); await see(h); await h.page('#/about/1.cap/both'); h.is(await h.p.locator('.page button.value').count(), 4, 'the numbers of the two sides'); await h.tap('Take this reading out'); await h.page('#/found'); h.is((await h.call()).sys[0].did, {}, 'the readings'); await h.tap('Put it back'); h.is(await whole(h), was, 'the call after Put it back');
  },
  async 'a number another test uses stays'(h) {
    await house(h, { ...CLASH, split: { returnAir: 75, wetBulb: 63, supplyAir: 57 } }); await h.p.evaluate(() => RC.app.change(c => { RC.checks.put(c.sys[0], 'cool', 'returnAir', '75'); })); await go(h, '#/readings/1'); await h.tap('Pressures'); await h.tap('Take this reading out'); await h.page('#/readings/1'); const s = (await h.call()).sys[0]; h.is([s.did, s.v], [{ split: 1 }, { returnAir: '75', wetBulb: '63', supplyAir: '57' }], 'what’s left'); await h.has('Temperature split'); await h.not('Pressures');
    // the last one on the page
    await h.tap('Put it back'); await h.has('Pressures'); await h.tap('Pressures'); await h.tap('Take this reading out'); await h.tap('Temperature split'); await h.tap('Take this reading out'); h.is((await h.call()).sys[0].v, {}, 'the numbers'); await h.has('Put it back'); await h.tap('Put it back'); await h.has('Temperature split');
  },
  async 'a unit off the call, and back'(h) {
    await house(h, WEAK); await go(h, '#/call'); const was = await whole(h); await h.tap('Condenser'); await h.page('#/unit/1.out'); await h.tap('Take it off this call'); await h.page('#/call'); h.is(Object.keys((await h.call()).sys[0].units), ['in'], 'the units'); await h.has('Put it back'); await h.tap('Put it back'); h.is(await whole(h), was, 'the call after Put it back'); h.is(await saved(h), was, 'the disk');
    // it's gone after another tap, and the reading that was taken stays
    await h.tap('Condenser'); await h.tap('Take it off this call'); await h.tap('Gas furnace'); await h.tap('Back'); await h.not('Put it back'); h.is([Object.keys((await h.call()).sys[0].units), (await h.call()).sys[0].did], [['in'], { cap: 1 }], 'what’s left'); await h.tap('Condenser'); await h.not('Take it off this call'); await h.has('Scan plate', 'From a photo', 'Type it');
    // emptied on the page where it's typed
    await go(h, '#/unit/1.in'); await h.tap('Type it'); await h.type('plate:model', ''); await h.big('Take it off'); await h.page('#/call'); await h.has('Put it back'); await h.tap('Put it back'); h.is((await h.call()).sys[0].units.in.model, 'GMEC960803BNAA', 'the furnace');
  },
  async 'in the same moment the page is drawn again'(h) {
    // a photo that comes in or the share menu's answer draws the page, right while the browser goes back: it still stops where it should
    const at = (t, back) => h.p.evaluate(t => { [...document.querySelectorAll('.page button')].find(b => b.innerText.replace(/\u2060/g, '').trim() === t).click(); RC.app.draw(); }, t).then(() => h.p.waitForTimeout(80)).then(() => h.page(back));
    for (const [pages, back] of [[['#/found', '#/about/1.cap', '#/about/1.cap/numbers'], '#/found'], [['#/readings/1', '#/about/1.cap/numbers'], '#/readings/1'], [['#/found', '#/about/1.cap/numbers'], '#/found']]) {
      await house(h, { ...WEAK, comp: { amps: 12.8 } }); await go(h, '#/call'); const was = await whole(h); for (const p of pages) await go(h, p); await at('Take this reading out', back); await h.has('Put it back'); await h.tap('Put it back'); h.is(await whole(h), was, 'the call after Put it back');
    }
    await go(h, '#/call'); await go(h, '#/unit/1.out'); await at('Take it off this call', '#/call'); await h.has('Put it back'); await h.tap('Put it back');
    // two Backs at once, one of them from something that was still under way: the app goes back once
    for (const p of ['#/found', '#/about/1.cap', '#/about/1.cap/numbers']) await go(h, p); await h.p.evaluate(() => { RC.acts.back(); RC.nav.back('#/found'); }); await h.p.waitForTimeout(80); await h.page('#/about/1.cap');
  },
  async 'the numbers don’t agree yet'(h) {
    await house(h, CLASH); await go(h, '#/about/1.cool'); await h.has('Check first', 'The numbers don’t agree yet', 'With 269 psi of head, it can’t be 89 °F outside. One of those two is off.'); h.is(await h.p.locator('.page .foot > .big').innerText(), 'Change the numbers', 'the yellow button'); await h.tap('What did you find?'); await h.page('#/about/1.cool/change', 'What did you find?'); await h.tap('Back'); await h.page('#/about/1.cool');
    await h.big('Change the numbers'); await h.page('#/about/1.cool/numbers'); await h.tap('Outdoor temp'); await number(h, '74'); await h.page('#/about/1.cool/numbers'); await h.not('The numbers don’t agree yet'); await h.big('Done'); await h.page('#/about/1.cool'); await h.not('One of those two is off');
    // right at the outdoor temp it clashes, and a degree and a half over it doesn't: then it's an answer like any other
    const at = async t => { await h.p.evaluate(t => RC.app.change(c => { c.sys[0].v.outdoor = t; }), t); return (await h.text()).includes('it can’t be ' + t + ' °F outside'); }, sat = await h.p.evaluate(() => RC.rules.cooling({ ...RC.checks.cooling(RC.app.call.sys[0]) }).condensing || null); const over = [await at('95'), await at('70')]; h.is(over, [true, false], 'what it says at 95 and at 70, with it condensing at ' + sat);
  },
  // It leans on a question that was skipped: check first, the line says which one, and the yellow button opens it. After that it's back on the
  // answer, which knows more now. what was skipped, what's asked, and what comes of it
  async 'a question that was skipped, answered now'(h) {
    const yellow = () => h.p.locator('.page .foot > .big').innerText(), small = () => h.p.evaluate(() => [...document.querySelectorAll('.page .words .link')].map(b => b.innerText.replace(/\u2060/g, '').trim()));
    await house(h, {}, 'No heat'); await go(h, '#/check/1'); await h.tap('Gas pressure'); await h.page('#/ask/1.press/fuel', 'Natural gas or propane?'); await h.big('Skip this one'); await number(h, '10'); await h.big('Skip this one'); await h.page('#/about/1.press', 'Check the gas pressure'); await h.has('Check first', 'The manifold pressure is 10 in. You skipped natural gas or propane, and that could change this.');
    h.is([await yellow(), await small()], ['Answer it now', ['What did you find?']], 'the yellow button and the small link'); await h.tap('What did you find?'); await h.page('#/about/1.press/change', 'What did you find?'); await h.has('Over-fired'); await h.tap('Back'); await h.page('#/about/1.press');
    // Back, and skipping it once more, change nothing
    const was = await whole(h); await h.big('Answer it now'); await h.page('#/ask/1.press/fuel'); await h.tap('Back'); await h.page('#/about/1.press', 'Check the gas pressure'); await h.big('Answer it now'); await h.big('Skip this one'); await h.page('#/about/1.press', 'Check the gas pressure'); h.is(await whole(h), was, 'the call'); await h.tap('Back'); await h.page('#/found', 'One thing to check'); await h.tap('Check the gas pressure'); await h.page('#/about/1.press');
    // on propane 10 in. is right, and on natural gas it's a problem
    await h.big('Answer it now'); await h.tap('Propane'); await h.page('#/about/1.press', 'Gas pressure looks right'); await h.has('The inlet pressure isn’t in, so this is only the manifold.'); await h.not('Counted as'); await go(h, '#/about/1.press/numbers'); await h.tap('Gas'); await h.tap('Natural gas'); await h.big('Done'); await h.page('#/about/1.press', 'Check the gas pressure'); await h.has('You skipped the inlet pressure, and that could change this.'); await h.big('Answer it now'); await h.page('#/ask/1.press/inlet'); await number(h, '7'); await h.page('#/about/1.press', 'Over-fired'); await h.has('The problem', 'The manifold pressure is 10 in, and it should be 3.5.'); h.is(await yellow(), 'Show the customer', 'the yellow button of a problem');
    // the meter's dial, the filter's drop, a line temperature, TXV or piston
    await go(h, '#/check/1'); await h.tap('Gas input'); await h.page('#/ask/1.gas/gasDial'); await h.big('Skip this one'); await number(h, '23'); await h.page('#/about/1.gas', 'Check the gas pressure'); await h.has('It’s burning 202 % of its nameplate input. You skipped which dial you timed, and that could change this.'); await h.big('Answer it now'); await h.page('#/ask/1.gas/gasDial'); await h.p.locator('.page .row').first().tap(); await h.page('#/about/1.gas', 'Input is right');
    // the kind of gas, asked by the meter. It never asks for it by itself
    await h.p.evaluate(() => RC.app.change(c => { const s = c.sys[0]; for (const f of ['fuel', 'manifold', 'inlet', 'gasDial', 'gasSeconds']) delete s.v[f]; s.did = {}; s.skip = {}; })); await go(h, '#/check/1'); await h.tap('Gas input'); await h.p.locator('.page .row').nth(1).tap(); await number(h, '30'); await h.page('#/about/1.gas', 'Check the gas pressure'); await h.has('It’s burning 155 % of its nameplate input. Natural gas or propane hasn’t been said, and that could change this.');
    await h.big('Answer it now'); await h.page('#/ask/1.gas/fuel', 'Natural gas or propane?'); await h.tap('Natural gas'); await h.page('#/about/1.gas', 'Over-fired'); await see(h); await h.tap('Gas'); await h.tap('Propane'); await h.has('This only works for natural gas.'); await h.big('Done');
    // the compressor's RLA, asked by the pressures: right back after it, also with more of that test still open
    await h.p.evaluate(() => { RC.app.change(c => { const s = c.sys[0]; s.units.out.rla = ''; for (const [f, v] of Object.entries({ refr: '410', suction: '140', head: '318', outdoor: '94', suctionLine: '69', liquidLine: '98', meter: 'txv', returnAir: '74', stages: '1' })) RC.checks.put(s, 'cool', f, v); RC.checks.put(s, 'comp', 'amps', '14'); s.skip['comp.rla'] = 1; }, true); }); await go(h, '#/about/1.cool'); await h.has('Check for a low charge', 'Superheat is 20 °F. You skipped the nameplate RLA, and that could change this.');
    await h.big('Answer it now'); await h.page('#/ask/1.comp/rla', 'Nameplate RLA'); await number(h, '16.7'); await h.page('#/about/1.cool', 'Low on refrigerant'); await h.p.evaluate(() => RC.app.change(c => { const s = c.sys[0]; for (const id of ['cool', 'comp']) RC.checks.takeOut(s, id); s.units.out.rla = '20'; }));
    await h.p.evaluate(() => RC.app.change(c => { c.side = 'cool'; })); await go(h, '#/check/1'); await h.tap('Airflow'); await number(h, '0.45'); await h.has('Between the filter and the unit.'); await number(h, '0.40'); await h.big('Skip this one'); await number(h, '0.25'); await h.page('#/about/1.air', 'Check why static is high'); await h.has('Total static is 0.85. You skipped the filter’s pressure drop, and that could change this.'); await h.big('Answer it now'); await h.page('#/ask/1.air/filter'); await number(h, '0.35'); await h.page('#/about/1.air', 'Check the filter'); h.is(await yellow(), 'What did you find?', 'the yellow button of a check that leans on nothing');
    await h.tap('See the numbers'); await h.tap('Filter pressure drop'); await number(h, '0.15'); await h.page('#/about/1.air/numbers', 'Both sides are too tight'); await h.big('Done'); await h.page('#/about/1.air', 'Both sides are too tight');
    await go(h, '#/check/1'); await h.tap('Pressures'); for (const n of ['95', '300', '85', '65', '']) if (n) await number(h, n); else await h.big('Skip this one'); await h.tap('TXV'); while (/^#\/ask/.test(await h.at())) await h.big(); await h.page('#/about/1.cool', 'Check for a low charge'); await h.has('Superheat is 36 °F. You skipped the liquid line temp, and that could change this.'); await h.big('Answer it now'); await h.page('#/ask/1.cool/liquidLine'); await number(h, '94'); await h.page('#/about/1.cool', 'Low on refrigerant'); await h.has('Problem 1 of 2'); h.is(await yellow(), 'Show the customer', 'the yellow button of a problem');
    // on the second system it stays on that one
    await h.p.evaluate(() => RC.app.change(c => { c.sys.push(RC.call.system()); c.side = 'heat'; })); await go(h, '#/check/2'); await h.tap('Gas pressure'); await h.big('Skip this one'); await number(h, '10'); await h.big('Skip this one'); await h.page('#/about/2.press'); await h.has('Check first, System 2'); await h.big('Answer it now'); await h.page('#/ask/2.press/fuel'); await h.has('System 2'); await h.tap('Propane'); await h.page('#/about/2.press', 'Gas pressure looks right');
  },
  // numbers that have to be read again: low fire on the manifold and on the meter, and strips that come on in steps
  async 'on low fire, and strips in steps: change the numbers'(h) {
    const LOW = ['Run it on high, then read it again', 'If it only has one stage, the gas is too low'];
    for (const [id, typed, title, line, look, found, f, to, now] of [
      ['press', { fuel: 'ng', manifold: 1.7, inlet: 7 }, 'Is it on low fire?', 'The manifold pressure is 1.7 in. A two-stage can read that on low.', LOW, 'Under-fired', 'Manifold pressure', '3.5', 'Gas pressure looks right'],
      ['gas', { gasDial: 1, gasSeconds: 70, fuel: 'ng' }, 'Is it on low fire?', 'It’s burning 66 % of its nameplate input. A two-stage can do that on low.', LOW, 'Under-fired', 'Seconds for one turn', '46', 'Input is right'],
      ['strips', { kit: 10, kitVolts: 240, kitAmps: 19.6 }, 'Are all the strips on?', 'They’re making 4.7 of their 10 kW.', ['Some kits turn on in steps. Make sure every step is on, then read it again'], 'Some of the heat strips are out', 'Amps', '41', 'Heat strips look right']]) {
      await h.p.evaluate(() => { RC.app.call = RC.call.fresh(); RC.app.keep(); }); await house(h, { [id]: typed }, 'No heat'); if (id === 'strips') await h.p.evaluate(() => RC.app.change(c => { c.sys[0].units.in = { kind: 'ah', model: 'CBA25UHV-036', serial: '', rla: '', lra: '' }; }));
      await go(h, '#/found'); await h.has('One thing to check'); await h.tap(title); await h.page('#/about/1.' + id, title); await h.has('Check first', line, ...look); h.is([await h.p.locator('.page .foot > .big').innerText(), (await h.call()).os.map(o => o.it.length)], ['Change the numbers', [0, 0, 0]], 'the yellow button, and the options');
      await h.tap('What did you find?'); await h.page(`#/about/1.${id}/change`, 'What did you find?'); await h.has(found); await h.tap('Back'); await h.big('Change the numbers'); await h.page(`#/about/1.${id}/numbers`, title); await h.tap(f); await number(h, to); await h.page(`#/about/1.${id}/numbers`, now); await h.big('Done'); await h.page('#/about/1.' + id, now);
      // and when it was right, what was found makes it a problem
      await h.p.evaluate(([id, f, v]) => RC.app.change(c => { RC.checks.put(c.sys[0], id, f, v); }), [id, Object.keys(typed).pop() === 'inlet' ? 'manifold' : id === 'gas' ? 'gasSeconds' : Object.keys(typed).pop(), String(id === 'press' ? 1.7 : id === 'gas' ? 70 : 19.6)]); await h.has(title); await h.tap('What did you find?'); await h.tap(found); await h.page('#/about/1.' + id, found); await h.has('The problem');
    }
  },
  async 'nothing new to send after Put it back'(h, size) {
    if (size !== PHONE) return; // only the phone has Send at the top
    await house(h, WEAK); await go(h, '#/call'); await h.tap('Send'); await h.big('Send it'); await h.p.waitForFunction(() => /^Sent/.test(document.querySelector('.card .h').innerText)); await h.big('Done'); await h.has('Sent'); const dot = () => h.p.evaluate(() => RC.app.sendButton()), sent = await dot();
    await go(h, '#/check/1/cap'); await h.tap('Compressor'); await h.tap('Take this reading out'); if (await dot() === sent) throw new Error('a reading that was taken out isn’t something new to send'); await h.tap('Put it back'); h.is(await dot(), sent, 'Send after Put it back');
  }
};
const MENU = () => { navigator.canShare = () => true; navigator.share = () => Promise.resolve(); };
(async () => { const s = await serve(), b = await chromium.launch(); JPEG = await shot(b, 'meter').catch(() => shot(b, 'worn')); const bad = await run(STORIES, size => open(b, s.url, size, { before: MENU }), { only: process.argv[2], many: 4 }); await b.close(); await s.stop(); console.log(bad ? bad + ' FAILED' : 'Nothing failed.'); process.exitCode = bad ? 1 : 0; })();
