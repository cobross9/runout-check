// Changing what was put in, tapped through at the phone's and the iPad's size: the numbers of a test, taking a test or a unit off the call and
// putting it back, and numbers that don't agree. For Claude's checks only; no part of the app. Needs Playwright.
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
  async 'nothing new to send after Put it back'(h, size) {
    if (size !== PHONE) return; // only the phone has Send at the top
    await house(h, WEAK); await go(h, '#/call'); await h.tap('Send'); await h.big('Send it'); await h.p.waitForFunction(() => /^Sent/.test(document.querySelector('.card .h').innerText)); await h.big('Done'); await h.has('Sent'); const dot = () => h.p.evaluate(() => RC.app.sendButton()), sent = await dot();
    await go(h, '#/check/1/cap'); await h.tap('Compressor'); await h.tap('Take this reading out'); if (await dot() === sent) throw new Error('a reading that was taken out isn’t something new to send'); await h.tap('Put it back'); h.is(await dot(), sent, 'Send after Put it back');
  }
};
const MENU = () => { navigator.canShare = () => true; navigator.share = () => Promise.resolve(); };
(async () => { const s = await serve(), b = await chromium.launch(); JPEG = await shot(b, 'meter').catch(() => shot(b, 'worn')); const bad = await run(STORIES, size => open(b, s.url, size, { before: MENU }), { only: process.argv[2], many: 4 }); await b.close(); await s.stop(); console.log(bad ? bad + ' FAILED' : 'Nothing failed.'); process.exitCode = bad ? 1 : 0; })();
