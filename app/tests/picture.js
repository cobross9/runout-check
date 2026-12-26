// Readings from a picture: what each screen puts in, what's asked after it, several at once, and one it can't read. Nothing goes in before
// Use it, and only a capacitor's picture and the one of the starting amps stay. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/picture.js [part of a name]    PICTURES=<folder outside the repo>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./serve'), { open, run } = require('./tap'), { JOBS, job, tool } = require('./screens'), { shot } = require('./shots');
const KEEP = process.env.PICTURES;

// ---- the made-up pictures
const COOL = { suction: 118, head: 332, suctionLine: 51, liquidLine: 92, vapor: 40.4, liquid: 102.6 }, AIR = { returnAir: 76.4, wetBulb: 64.1, supplyAir: 57.3, supplyWet: 55.6 };
const DRAW = {
  cool: b => tool(b, 'cool', COOL), later: b => tool(b, 'cool', { ...COOL, suction: 124.6, head: 340.2, suctionLine: 54.1, vapor: 43.1 }, { width: 1440 }), r22: b => tool(b, 'cool', { suction: 68.4, head: 226, suctionLine: 52, liquidLine: 98, vapor: 40.2, liquid: 109.6, refr: 'R-22' }),
  r404: b => tool(b, 'cool', { ...COOL, refr: 'R-404A' }), bare: b => tool(b, 'cool', { ...COOL, refr: 'System 1' }), dash: b => tool(b, 'cool', { ...COOL, head: '--', liquid: '--', subcooling: '--' }), wrong: b => tool(b, 'cool', { ...COOL, superheat: 24.8 }), frost: b => tool(b, 'cool', { ...COOL, suction: 88, head: 318, suctionLine: 34.2, vapor: 25.4 }),
  cap: b => tool(b, 'cap', { amps: 5.2, volts: 361, rated: 45 }), fan: b => tool(b, 'cap', { amps: .7, volts: 372, rated: 5, measured: 4.9 }, { width: 720, jpeg: 80 }), start: b => tool(b, 'cap', { amps: 6.1, volts: 370, rated: 45, measured: '--', variation: '--' }),
  air: b => tool(b, 'split', AIR), warm: b => tool(b, 'split', { returnAir: 68.2, wetBulb: 'LINK TOOL', supplyAir: 117.4, supplyWet: 'LINK TOOL' }, { width: 1440 }), back: b => tool(b, 'split', { returnAir: 75.1, wetBulb: 'LINK TOOL', supplyAir: '--', supplyWet: 'LINK TOOL', delta: '--' }),
  meter: b => shot(b, 'meter'), job: b => job(b, JOBS.noise), broken: async () => Buffer.from('this is no picture')
};
const UNITS = {
  gas: { out: { kind: 'ac', brand: 'Goodman', model: 'GSX140361', serial: '', amps: null }, in: { kind: 'furnace', brand: 'Goodman', model: 'GMVC960803BN', serial: '', amps: null } },
  plate: { out: { kind: 'ac', brand: 'Trane', model: '4TTR4036L1000A', serial: '', amps: null } },
  ah: { out: { kind: 'ac', brand: 'Goodman', model: 'GSX140361', serial: '', amps: null }, in: { kind: 'ah', brand: 'Goodman', model: 'ASPT36C14', serial: '', amps: null } },
  hp: { out: { kind: 'hp', brand: 'Goodman', model: 'GSZ140361', serial: '', amps: null }, in: { kind: 'ah', brand: 'Goodman', model: 'ASPT36C14', serial: '', amps: null } }
};

// ---- helpers
const WARM = 'The supply is warmer than the return, so the heat is on.', COLD = 'The supply is colder than the return, so the cooling is on.';
// a call with these units and readings in it, opened at that page. side: where the switch on What are you checking? is
const at = async (h, to, { units, v = {}, two, side = 'cool' } = {}) => {
  await h.p.evaluate(([to, units, v, two, side]) => {
    const A = RC.app, c = A.call = RC.call.fresh(), s = c.sys[0]; A.now = A.blank(); c.name = 'Test Customer'; c.side = side; Object.assign(s.units, units); if (two) c.sys.push({ ...JSON.parse(JSON.stringify(s)), units: {} });
    for (const id in v) for (const f in v[id]) RC.checks.put(s, id, f, v[id][f]); A.change(() => {}); RC.nav.swap('#/call'); if (to.startsWith('#/ask')) RC.nav.go('#/check/' + to[6]); if (to.startsWith('#/fix')) RC.nav.go(`#/about/${to.split('/')[2]}/numbers`); RC.nav.go(to);
  }, [to, units && UNITS[units], v, two, side]); await h.p.waitForFunction(to => location.hash === to && !RC.nav.moving(), to);
};
const done = h => h.p.waitForFunction(() => !document.querySelector('.sweep') && document.querySelector('[data-act=usePicture], [data-act=noPicture], .beside'), null, { timeout: 60000 });
const pick = async (h, o, ...names) => {
  const w = h.p.waitForEvent('filechooser'); w.catch(() => {}); await h.p.locator('.page [data-act^=addPicture]').tap(); const c = await w, how = { way: await c.element().getAttribute('capture'), many: c.isMultiple() };
  await c.setFiles(names.map((n, i) => ({ name: `${n}-${i}.${n === 'meter' ? 'jpg' : 'png'}`, mimeType: n === 'meter' ? 'image/jpeg' : 'image/png', buffer: o.pics[n] }))); await done(h); return how;
};
const v = async (h, i = 0) => (await h.call()).sys[i].v, use = async h => { await h.p.waitForSelector('[data-act=usePicture]'); await h.big('Use it'); }, photos = async h => (await h.call()).photos.map(({ s, of, fit }) => ({ s, of, fit }));
// what's on the page as [number, its name, what it replaces], once the refrigerant is known too
const cells = async h => { await h.p.waitForFunction(() => ![...document.querySelectorAll('.big')].some(b => b.textContent === 'Reading it')); return h.p.locator('.cells > div').evaluateAll(l => l.map(d => ['b', 'span', 'i'].map(t => d.querySelector(t)).filter(Boolean).map(x => x.textContent.replace(/\u2060/g, '')))); };
// what's kept on the device of any picture, and whether one is still in the page
const kept = h => h.p.evaluate(async () => { const db = await new Promise((ok, no) => { const r = indexedDB.open('rc2-photos'); r.onsuccess = () => ok(r.result); r.onerror = no; }); if (!db.objectStoreNames.contains('photos')) { db.close(); return 0; } const n = await new Promise(ok => { const r = db.transaction('photos').objectStore('photos').count(); r.onsuccess = () => ok(r.result); }); db.close(); return n / 2; }); // each one is there large and small
const type = async (h, t) => { await h.keys(t); await h.big('Next'); };

const STORIES = {
  async 'the pressures, from the list'(h, o) {
    await at(h, '#/check/1'); const how = await pick(h, o, 'cool'); h.is(how, { way: null, many: true }, 'how it asks for pictures'); await h.page('#/picture/1/1', 'Pressures'); await cells(h); await h.has('Read from your picture', 'Don’t use it'); await o.pic('read');
    h.is(await cells(h), [['118', 'Suction pressure'], ['332', 'Head pressure'], ['51', 'Suction line temp'], ['92', 'Liquid line temp'], ['R-410A', 'Refrigerant']], 'what it says'); h.is(await v(h), {}, 'the call before Use it'); h.is(await h.p.locator('.cutout .ring').count(), 4, 'the rings');
    await use(h); await h.page('#/ask/1.cool/outdoor', 'Outdoor temp'); await h.has('Pressures are in. Still missing:'); await h.not('Photo or screenshot'); h.is(await v(h), { refr: '410', suction: '118', head: '332', suctionLine: '51', liquidLine: '92' }, 'the call'); await o.pic('still missing');
    h.is([await photos(h), await kept(h), await h.p.locator('[src^="blob:"]').count()], [[], 0, 0], 'what is kept of the picture'); await type(h, '85'); await h.not('are in.'); await h.p.waitForFunction(() => !location.hash.startsWith('#/picture'));
  },
  async 'what it replaces'(h, o) {
    await at(h, '#/check/1', { v: { cool: { refr: '410', suction: '121', head: '332', outdoor: '88' } } }); await pick(h, o, 'cool'); h.is(await cells(h), [['118', 'Suction pressure', 'was 121'], ['332', 'Head pressure'], ['51', 'Suction line temp'], ['92', 'Liquid line temp']], 'what it says'); await o.pic('was');
    h.is((await v(h)).suction, '121', 'the call before Use it'); await use(h); const now = await v(h); h.is([now.suction, now.head, now.outdoor], ['118', '332', '88'], 'the call'); if (!/^#\/(about|ask)\//.test(await h.at())) throw new Error('it went to ' + await h.at());
  },
  async 'not used'(h, o) {
    await at(h, '#/check/1', { v: { cool: { refr: '410', suction: '121' } } }); await pick(h, o, 'cool'); await h.tap('Don’t use it'); await h.page('#/check/1'); h.is((await v(h)).suction, '121', 'the call'); h.is(await h.p.locator('[src^="blob:"]').count(), 0, 'pictures left');
    // Back, and coming forward again to a page whose pictures are gone
    await pick(h, o, 'cool'); await h.p.locator('.back').tap(); await h.page('#/check/1'); await h.p.evaluate(() => history.forward()); await h.p.waitForTimeout(200); await h.page('#/check/1'); h.is((await v(h)).suction, '121', 'the call after Back');
  },
  async 'from a number'(h, o) {
    await at(h, '#/ask/1.cool/suction', { v: { cool: { refr: '410' } } }); await h.has('Photo or screenshot', 'Say them'); await pick(h, o, 'cool'); await h.page('#/picture/1/1.cool/ask/suction', 'Pressures'); await use(h); await h.page('#/ask/1.cool/outdoor'); await h.has('Pressures are in. Still missing:');
    // Back goes to the question before, not to the picture
    await h.p.locator('.back').tap(); if ((await h.at()).startsWith('#/picture')) throw new Error('Back went to the picture'); h.is((await v(h)).suction, '118', 'the call');
  },
  async 'one that was missing'(h, o) {
    await at(h, '#/missing/1.split/supplyAir', { v: { split: { returnAir: '75', wetBulb: '63' } } }); await pick(h, o, 'air'); h.is(await cells(h), [['76.4', 'Return air temp', 'was 75'], ['57.3', 'Supply air temp'], ['64.1', 'Return wet bulb', 'was 63'], ['55.6', 'Supply wet bulb']], 'what it says'); await use(h); await h.page('#/found'); h.is(await v(h), { returnAir: '76.4', wetBulb: '64.1', supplyAir: '57.3', supplyWet: '55.6' }, 'the call');
  },
  async 'from the numbers'(h, o) {
    await at(h, '#/fix/1.cool/head', { v: { cool: { refr: '410', suction: '121', head: '340', outdoor: '88' } } }); const back = await h.p.evaluate(() => RC.app.numbersOf(0, 'cool')); await pick(h, o, 'cool'); await use(h); await h.page(back); h.is([(await v(h)).suction, (await v(h)).head], ['118', '332'], 'the call');
  },
  async 'a box with dashes'(h, o) {
    await at(h, '#/ask/1.cool/head', { v: { cool: { refr: '410' } } }); await pick(h, o, 'dash'); await h.has('Head pressure is still missing.'); h.is((await cells(h)).map(c => c[1]), ['Suction pressure', 'Suction line temp', 'Liquid line temp'], 'what it says'); await o.pic('dashes'); await use(h);
    await h.page('#/ask/1.cool/head', 'Head pressure'); await h.has('Pressures are in. Still missing:'); await type(h, '332'); await h.page('#/ask/1.cool/outdoor'); await h.has('Pressures'); await h.not('Still missing:');
  },
  async 'its math doesn’t fit'(h, o) { await at(h, '#/check/1'); await pick(h, o, 'wrong'); await h.has('Check these against your picture'); await h.not('Read from your picture'); await h.p.waitForSelector('[data-act=usePicture]'); await use(h); h.is((await v(h)).suctionLine, '51', 'the call'); },
  async 'the refrigerant'(h, o) {
    const has = { v: { cool: { refr: '410', outdoor: '88' } } };
    await at(h, '#/check/1', has); await pick(h, o, 'r22'); await cells(h); await h.has('Your picture says R-22. This call has R-410A.'); await o.pic('another refrigerant'); await use(h); h.is((await v(h)).refr, '410', 'the refrigerant');
    await at(h, '#/check/1'); await pick(h, o, 'r404'); await h.p.waitForSelector('[data-act=usePicture]'); await h.has('Your picture says R-404A. The app has no pressure chart for it.'); await use(h); h.is((await v(h)).refr, undefined, 'the refrigerant'); await h.page('#/ask/1.cool/refr'); await h.has('Pressures are in. Still missing:');
    await at(h, '#/check/1'); await pick(h, o, 'bare'); await h.p.waitForSelector('[data-act=usePicture]'); h.is((await cells(h)).length, 4, 'what it says'); await h.not('Refrigerant'); await use(h); await h.page('#/ask/1.cool/refr');
    // off the plate counts as the call's
    await at(h, '#/check/1', { units: 'plate' }); const plate = await h.p.evaluate(() => RC.checks.get(RC.app.call.sys[0], 'refr')); h.is(plate, '410', 'what the plate says'); await pick(h, o, 'cool'); await h.p.waitForSelector('[data-act=usePicture]'); h.is((await cells(h)).length, 4, 'what it says');
  },
  async 'which motor'(h, o) {
    await at(h, '#/check/1', { units: 'gas', v: { cap: { capRated: '45', capMeasured: '41.5' } } }); await pick(h, o, 'cap'); await h.page('#/picture/1/1', 'Capacitor'); await h.has('Which motor is it for?', 'Now 41.5 of 45', 'Condenser fan', 'Blower', 'Inducer'); h.is(await h.p.locator('[data-act=usePicture]').count(), 0, 'Use it, before a motor is picked'); await o.pic('which motor');
    await h.tap('Compressor'); h.is(await h.title(), 'Compressor capacitor', 'the title'); h.is(await cells(h), [['45', 'Rated'], ['38.2', 'Measured', 'was 41.5']], 'what it says'); h.is((await v(h)).capMeasured, '41.5', 'the call before Use it'); await o.pic('a motor picked');
    await h.tap('Condenser fan'); h.is([await h.title(), await cells(h)], ['Condenser fan capacitor', [['45', 'Rated'], ['38.2', 'Measured']]], 'another motor'); await h.tap('Compressor'); await use(h); await h.p.waitForFunction(() => RC.app.call.photos.length === 1); h.is([(await v(h)).capMeasured, (await v(h)).capfMeasured], ['38.2', undefined], 'the call');
    if (!(await h.at()).startsWith('#/about/')) throw new Error('it went to ' + await h.at()); h.is([await photos(h), await kept(h)], [[{ s: 0, of: 'cap', fit: 1 }], 1], 'the picture that stays'); // the customer sees it as the reading, without the rings
    await h.p.evaluate(() => RC.nav.go('#/show/1.cap')); await h.p.waitForSelector('.still img.photo.fit'); await h.has('Your reading', 'A new one', 'It measured 38.2 µF. It’s rated for 45 µF.'); await o.pic('what the customer sees');
    // a newer one takes its place
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'cap'); await h.tap('Compressor'); await use(h); await h.p.waitForFunction(() => RC.app.call.photos.length === 1); const was = (await h.call()).photos[0].id; await h.p.evaluate(() => RC.nav.go('#/check/1')); await pick(h, o, 'start'); await h.tap('Compressor');
    await h.has('Your measured size was 38.2. These take its place.'); await use(h); await h.p.waitForFunction(was => RC.app.call.photos.length === 1 && RC.app.call.photos[0].id !== was, was); const now = await v(h); h.is([now.capMeasured, now.capAmps, now.capVolts], [undefined, '6.1', '370'], 'the call');
  },
  async 'a capacitor, from its number'(h, o) {
    await at(h, '#/ask/1.capf/capfRated', { units: 'gas' }); await h.has('Photo or screenshot', 'Say it'); await pick(h, o, 'fan'); await h.page('#/picture/1/1.capf/ask/capfRated', 'Condenser fan capacitor'); await h.not('Which motor is it for?'); await use(h); await h.p.waitForFunction(() => RC.app.call.photos.length === 1);
    h.is([(await v(h)).capfRated, (await v(h)).capfMeasured, await photos(h)], ['5', '4.9', [{ s: 0, of: 'capf', fit: 1 }]], 'the call'); if (!(await h.at()).startsWith('#/about/')) throw new Error('it went to ' + await h.at());
    // two of them in one go: the second one is another motor's
    await at(h, '#/ask/1.cap/capRated', { units: 'gas' }); await pick(h, o, 'cap', 'fan'); await h.has('Compressor capacitor', '1 of 2'); await use(h); await done(h); await h.has('Which motor is it for?', '2 of 2'); await h.tap('Condenser fan'); await use(h); await h.p.waitForFunction(() => RC.app.call.photos.length === 2); const now = await v(h); h.is([now.capMeasured, now.capfMeasured], ['38.2', '4.9'], 'the call');
  },
  async 'a heat pump'(h, o) {
    // the switch on What are you checking? says which way it runs, so nothing is asked
    const pressures = [['88', 'Suction pressure'], ['318', 'Head pressure']], none = () => h.not('Is it cooling or heating?');
    await at(h, '#/check/1', { units: 'hp', side: 'heat' }); await pick(h, o, 'frost'); await none(); h.is([await h.title(), (await cells(h)).slice(0, 2)], ['Heating pressures', pressures], 'on Heating'); h.is(await h.p.locator('.cutout .ring').count(), 2, 'the rings'); await o.pic('heating');
    await use(h); await h.page('#/ask/1.heat/heatOutdoor'); await h.has('Heating pressures are in. Still missing:'); const now = await v(h); h.is([now.heatSuction, now.heatHead, now.suction, now.suctionLine], ['88', '318', undefined, undefined], 'the call');
    await at(h, '#/check/1', { units: 'hp' }); await pick(h, o, 'cool'); await none(); h.is(await h.title(), 'Pressures', 'on Cooling'); await h.tap('Don’t use it');
    // started from a number, that says it
    await at(h, '#/ask/1.cool/suction', { units: 'hp', side: 'heat' }); await pick(h, o, 'cool'); await none(); h.is(await h.title(), 'Pressures', 'from a pressure'); await h.p.locator('.back').tap();
    await at(h, '#/ask/1.heat/heatHead', { units: 'hp' }); await pick(h, o, 'frost'); await none(); h.is(await h.title(), 'Heating pressures', 'from a heating pressure'); await use(h); await h.page('#/ask/1.heat/heatOutdoor');
    // warm supply air: the two temperatures and the rise, numbers only. The return air of the heating pressures comes from it
    await at(h, '#/check/1', { units: 'hp' }); await pick(h, o, 'warm'); await h.page('#/picture/1/1', 'Temperature rise'); await h.has(WARM); await use(h); await h.page('#/about/1.rise', 'Temperature rise'); await h.has('Numbers only. It doesn’t judge heat yet.', '68.2', '117.4', '49 °F', 'Check something else'); await h.not('Read it again', 'wet bulb', 'cooling running', 'split'); h.is(await h.p.evaluate(() => RC.app.gaps().length), 0, 'what is missing'); await o.pic('a heat pump’s rise'); h.is((await v(h)).gasReturn, '68.2', 'the return air'); h.is(await h.p.evaluate(() => RC.checks.get(RC.app.call.sys[0], 'heatReturn')), '68.2', 'the return air of the heating pressures');
  },
  async 'the heat is on'(h, o) {
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'warm'); await h.page('#/picture/1/1', 'Temperature rise'); await h.has(WARM); h.is(await cells(h), [['68.2', 'Return air temp'], ['117.4', 'Supply air temp']], 'what it says'); await o.pic('the heat is on'); await use(h);
    await h.page('#/ask/1.rise/riseFrom'); await h.has('Temperature rise is in. Still missing:'); const now = await v(h); h.is([now.gasReturn, now.gasSupply, now.returnAir, now.supplyAir], ['68.2', '117.4', undefined, undefined], 'the call'); h.is(await h.p.evaluate(() => RC.app.gaps().map(g => g.field)), ['riseFrom', 'riseTo'], 'what is missing');
    await type(h, '35'); await type(h, '65'); await h.has('Temperature rise is right');
    // from the split's own number, it goes on with the rise too
    await at(h, '#/ask/1.split/returnAir', { units: 'gas' }); await pick(h, o, 'warm'); await h.has('Temperature rise', WARM); await use(h); await h.page('#/ask/1.rise/riseFrom');
    // on an air handler it's the rise as well, and there's no range to ask for
    await at(h, '#/check/1', { units: 'ah' }); await pick(h, o, 'warm'); await h.has('Temperature rise', WARM); await use(h); await h.page('#/about/1.rise', 'Temperature rise'); await h.has('49 °F');
    // on Heating it's no news that the heat is on. That the cooling is on is news there, and the split goes in
    await at(h, '#/check/1', { units: 'gas', side: 'heat' }); await pick(h, o, 'warm'); await h.page('#/picture/1/1', 'Temperature rise'); await h.not('so the heat is on'); await h.tap('Don’t use it'); await pick(h, o, 'air'); await h.page('#/picture/1/1', 'Temperature split'); await h.has(COLD); await o.pic('the cooling is on'); await h.tap('Don’t use it');
    // from the rise's own number, with the cooling on: the split goes in, and that number is still missing
    await at(h, '#/ask/1.rise/gasReturn', { units: 'gas', v: { rise: { riseFrom: '35', riseTo: '65' } } }); await pick(h, o, 'air'); await h.has('Temperature split', COLD); await use(h); await h.page('#/ask/1.rise/gasReturn'); await h.has('Temperature split is in. Still missing:'); h.is([(await v(h)).supplyAir, (await v(h)).gasSupply], ['57.3', undefined], 'the call');
    // one of the two is missing: it goes where the switch says
    await at(h, '#/check/1', { units: 'gas', side: 'heat' }); await pick(h, o, 'back'); await h.page('#/picture/1/1', 'Temperature rise'); await h.tap('Don’t use it'); await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'back'); await h.page('#/picture/1/1', 'Temperature split');
  },
  async 'several at once'(h, o) {
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'meter', 'cap', 'cool', 'air'); await h.has('1 of 4'); await done(h); const seen = [];
    // the one it can't read waits for the end
    for (let i = 1; i <= 3; i++) { await done(h); await h.has(`${i} of 4`); seen.push(await h.title()); if (i === 1) { await o.pic('the first of several'); await h.tap('Compressor'); } await h.p.waitForSelector('[data-act=usePicture]'); await use(h); }
    h.is(seen.sort(), ['Capacitor', 'Pressures', 'Temperature split'], 'the ones it read'); await done(h); await h.page('#/picture/4/1', 'What does it show?'); await h.has('I can’t read this one yet, 4 of 4'); await o.pic('the one it can’t read'); await h.tap('Compressor amps'); await h.page('#/ask/1.comp/rla'); h.is(await h.p.locator('.beside img').count(), 1, 'the picture beside it');
    await type(h, '15'); await type(h, '14'); await type(h, '86'); await h.page('#/ask/1.comp/startAmps'); await type(h, '104'); await h.p.waitForFunction(() => RC.app.call.photos.length === 2); h.is((await photos(h)).map(p => p.of).sort(), ['amps', 'cap'], 'the pictures that stay'); await h.page('#/missing/1.cool/outdoor'); await h.has('Your pictures are in. Still missing:'); await o.pic('all of them are in');
    await type(h, '88'); const now = await v(h); h.is([now.capMeasured, now.suction, now.supplyAir, now.startAmps, now.outdoor], ['38.2', '118', '57.3', '104', '88'], 'the call'); h.is(await kept(h), 2, 'pictures on the device');
  },
  async 'a number it can’t read'(h, o) {
    await at(h, '#/ask/1.capb/capbMeasured', { units: 'gas', v: { capb: { capbRated: '10' } } }); await pick(h, o, 'meter'); await h.page('#/ask/1.capb/capbMeasured', 'Measured size'); await h.has('I can’t read this one yet. Type what it says. Your picture stays with it.'); h.is(await h.p.locator('.beside img').count(), 1, 'the picture beside it'); await o.pic('typed beside it'); h.is((await photos(h)).length, 0, 'photos before Next');
    await type(h, '9.6'); await h.p.waitForFunction(() => RC.app.call.photos.length === 1); h.is([(await v(h)).capbMeasured, await photos(h)], ['9.6', [{ s: 0, of: 'capb', fit: undefined }]], 'the call'); if (!(await h.at()).startsWith('#/about/')) throw new Error('it went to ' + await h.at()); await o.pic('the answer with their photo');
    // any other number: the picture shows while it's typed, and doesn't stay
    await at(h, '#/ask/1.split/supplyAir', { units: 'gas', v: { split: { returnAir: '75' } } }); await pick(h, o, 'job'); await h.page('#/ask/1.split/supplyAir'); await h.has('I can’t read this one yet. Type what it says.'); await h.not('Your picture stays with it.'); await type(h, '57'); await h.page('#/ask/1.split/supplyWet'); h.is(await h.p.locator('.beside img').count(), 1, 'the picture at the next number'); await h.big('Skip this one'); h.is([await photos(h), await h.p.locator('.beside, [src^="blob:"]').count()], [[], 0], 'what is left of it');
  },
  async 'one from the list it can’t read'(h, o) {
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'job'); await h.page('#/picture/1/1', 'What does it show?'); await h.has('I can’t read this one yet', 'Capacitor', 'Pressures', 'More tests'); await h.not('Gas input', 'PT chart'); await o.pic('what does it show'); await h.tap('More tests'); await h.has('Gas input', 'Flame sensor', 'Igniter', 'Gas pressure', 'Temperature rise'); await h.not('Pressures', 'Capacitor'); await o.pic('more tests'); await h.tap('More tests'); await h.not('Gas input'); await h.tap('Capacitor'); await h.page('#/check/1/cap'); h.is(await h.p.locator('.beside img').count(), 1, 'the picture beside it'); await h.tap('Inducer'); await h.page('#/ask/1.capi/capiRated'); h.is(await h.p.locator('.beside img').count(), 1, 'the picture beside it');
    await type(h, '4'); await h.p.waitForFunction(() => RC.app.call.photos.length === 1); await type(h, '3.9'); await h.p.waitForFunction(() => location.hash.startsWith('#/about/')); h.is(await photos(h), [{ s: 0, of: 'capi', fit: 1 }], 'the picture that stays');
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'job'); await h.big('Don’t use it'); await h.page('#/check/1');
  },
  async 'of a check that has all its numbers'(h, o) {
    // it goes to the numbers, and the picture stays there while one of them is typed over
    await at(h, '#/check/1', { units: 'gas', v: { split: { returnAir: '75', wetBulb: '63', supplyAir: '58', supplyWet: '55' } } }); await pick(h, o, 'job'); await h.tap('Temperature split'); const to = await h.at(); if (!/^#\/about\/.*\/numbers$/.test(to)) throw new Error('it went to ' + to); await h.has('Tap the number your picture shows.'); await o.pic('tap the number');
    await h.p.locator('[data-go="#/fix/1.split/supplyAir"]').tap(); h.is(await h.p.locator('.beside img').count(), 1, 'the picture beside it'); await type(h, '56'); await h.page(to); h.is((await v(h)).supplyAir, '56', 'the call'); await h.p.locator('.back').tap(); await h.p.waitForFunction(() => !document.querySelector('[src^="blob:"]')); h.is(await photos(h), [], 'what is kept');
  },
  async 'a full device'(h, o) {
    // the reading is in, only its picture isn't. Then the ones after it, and it goes in once there's room
    await h.p.evaluate(() => { const put = IDBObjectStore.prototype.put; window.full = true; IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a), t = this.transaction; if (t.db.name === 'rc2-photos' && window.full) { Object.defineProperty(t, 'error', { value: new DOMException('no room', 'QuotaExceededError') }); t.abort(); } return r; }; });
    await at(h, '#/check/1', { units: 'gas' }); await pick(h, o, 'cap', 'cool'); await h.tap('Compressor'); await use(h); await h.p.waitForFunction(() => location.hash === '#/full'); await h.has('is out of room', 'Your last photo didn’t save. Everything before it did.'); h.is([(await v(h)).capMeasured, await photos(h)], ['38.2', []], 'the call'); await o.pic('out of room');
    await h.tap('Try again'); await h.page('#/full'); await h.p.evaluate(() => { window.full = false; }); await h.tap('Try again'); await h.p.waitForFunction(() => location.hash === '#/picture/2/1'); await h.has('Pressures', '2 of 2'); h.is(await photos(h), [{ s: 0, of: 'cap', fit: 1 }], 'the picture that stays'); await use(h); await h.page('#/missing/1.cool/outdoor'); await h.has('Your pictures are in. Still missing:');
  },
  async 'without the reader’s engine'(h, o) {
    // the numbers don't need it. Only the refrigerant does, and that one gets asked then
    await at(h, '#/check/1'); await h.p.evaluate(() => { RC.reader.print = RC.reader.lines = RC.reader.wake = async () => { throw { code: 'load' }; }; }); await pick(h, o, 'cool'); h.is((await cells(h)).length, 4, 'what it says'); await use(h); await h.page('#/ask/1.cool/refr'); await h.has('Pressures are in. Still missing:');
    // and one that never answers holds nothing up for longer than 6 seconds
    await at(h, '#/check/1'); await h.p.evaluate(() => { RC.reader.print = () => new Promise(() => {}); }); await pick(h, o, 'cool'); const t = Date.now(); await h.has('Reading it'); await h.p.waitForSelector('[data-act=usePicture]'); if (Date.now() - t > 8000) throw new Error(`it held Use it up for ${Date.now() - t} ms`); await use(h); await h.page('#/ask/1.cool/refr');
  },
  async 'one that isn’t a picture'(h, o) {
    await at(h, '#/check/1'); await pick(h, o, 'broken'); await h.has('I couldn’t open it', 'Try another one, or type it.'); await o.pic('not a picture'); await h.big('Go back'); await h.page('#/check/1'); await at(h, '#/ask/1.cool/suction', { v: { cool: { refr: '410' } } }); await pick(h, o, 'broken', 'cool'); await h.has('Pressures', '1 of 2'); await use(h); await h.has('Your picture, 2 of 2', 'I couldn’t open it'); await h.big('Go back'); await h.page('#/ask/1.cool/outdoor'); await h.has('Pressures are in. Still missing:');
  },
  async 'on another system'(h, o) {
    await at(h, '#/check/2', { units: 'gas', two: true, v: { cool: { refr: '410', suction: '121' } } }); await h.p.evaluate(() => { RC.app.call.sys[1] = { ...RC.call.fresh().sys[0] }; RC.app.draw(); }); await pick(h, o, 'cool'); await h.p.waitForSelector('[data-act=usePicture]'); await h.has('Read from your picture, System 2'); await h.not('was'); await use(h); await h.page('#/ask/2.cool/outdoor'); await h.has('Pressures are in for System 2. Still missing:'); h.is([(await v(h)).suction, (await v(h, 1)).suction], ['121', '118'], 'the two systems');
  },
  async 'closed in the middle'(h, o) {
    await at(h, '#/ask/1.cool/suction', { v: { cool: { refr: '410' } } }); await pick(h, o, 'cool'); await h.p.evaluate(() => RC.store.waiting()); await h.p.reload(); await h.p.waitForSelector('.page'); await h.page('#/ask/1.cool/suction', 'Suction pressure'); h.is((await v(h)).suction, undefined, 'the call'); await pick(h, o, 'cool'); await use(h); h.is((await v(h)).suction, '118', 'the call');
  }
};

(async () => {
  const s = await serve(), b = await chromium.launch(), pics = {}, only = process.argv[2]; await Promise.all(Object.entries(DRAW).map(async ([n, f]) => { pics[n] = await f(b); })); if (KEEP) fs.mkdirSync(KEEP, { recursive: true });
  const bad = await run(Object.fromEntries(Object.entries(STORIES).map(([name, f]) => [name, (h, size) => f(h, { pics, pic: async what => { if (KEEP) { await h.p.waitForTimeout(400); await h.p.screenshot({ path: path.join(KEEP, `${size.viewport.width < 700 ? 'phone' : 'iPad'}-${name}-${what}.png`.replace(/[^\w.-]+/g, '-')) }); } } })])), size => open(b, s.url, size, { wait: 20000 }), { only });
  await b.close(); await s.stop(); console.log(bad ? `${bad} went wrong` : 'All good.'); process.exitCode = bad ? 1 : 0;
})();
