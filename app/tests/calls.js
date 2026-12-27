// Taps through whole calls the way a technician would, at the phone's and the iPad's size, and checks what each page says and what goes
// into the call. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/calls.js [part of a name]
const { chromium } = require('playwright'), { serve } = require('./serve'), { open, run } = require('./tap');
const ODD = 'New "45/5" can | <b>440 V</b> & cover: today';

const number = async (h, t) => { await h.keys(t); await h.big('Next'); }, plate = async (h, m = 'EL16XC1-048-230A04') => { await h.tap('Condenser'); await h.tap('Type it'); await h.type('plate:model', m); await h.type('plate:rla', '20'); await h.type('plate:lra', '110'); await h.big('Use it'); };
const cap = async (h, a = '45', b = '41.5') => { await h.tap('Capacitor'); await h.tap('Compressor'); await number(h, a); await number(h, b); }, more = async h => { await h.p.evaluate(() => RC.nav.go('#/found')); await h.tap('Check something else'); };

const CALLS = {
  async 'a whole call'(h) {
    const phone = await h.p.evaluate(() => RC.store.phone()); await h.has('New call', 'Version ' + await h.p.evaluate(() => RC.app.version), ...(phone ? ['Scan a plate', 'Open a call'] : ['Scan plate', 'Open the call from my phone'])); await h.not('Send'); await h.tap('New call'); await h.big('Skip this one'); await h.tap('New call'); await h.type('who:name', 'Test Customer'); await h.type('who:addr', '123 Sample St'); await h.tap('No cooling'); await h.big('Use it'); await h.has('Test Customer', '123 Sample St', 'No cooling');
    await plate(h); await h.has('Lennox EL16XC1', '4 ton'); await h.big('Take the readings'); await cap(h); await h.page('#/about/1.cap', 'Compressor capacitor is weak');
    // pressures, with one number skipped and filled in from the call page
    await more(h); await h.tap('Pressures'); await h.page('#/ask/1.cool/suction'); for (const n of ['118', '', '85', '51', '92']) if (n) await number(h, n); else await h.big('Skip this one'); await h.has('TXV or piston?'); await h.tap('TXV'); await h.has('Need both pressures');
    await h.tap('Call'); await h.has('1 missing'); await h.big('Looks right'); await h.page('#/missing/1.cool/head'); await h.has('One number is missing'); await number(h, '332'); await h.page('#/found', 'Found 1 problem'); await h.has('Pressures look right');
    // the problem, its numbers, what the customer sees, and the options
    await h.big(); await h.page('#/about/1.cap'); await h.tap('41.5'); await h.has('Tap a number to change it.', 'Rated size', '45', '41.5', '92 %'); await h.not('Hide them'); await h.big('Done'); await h.page('#/about/1.cap'); await h.big('Show the customer'); await h.page('#/show/1.cap'); await h.big('See the options'); await h.page('#/options'); const c = await h.call(); h.is(c.os.map(o => o.t), ['eco', 'mid', 'prem'], 'the options'); h.is(c.os.every(o => o.it.length > 0), true, 'every option having a line');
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
    await h.tap('Change'); await h.has('What you marked'); await h.tap('It struggles to start'); await h.page('#/about/1.compressor', 'It struggles to start'); await h.tap('It pulled 104 amps'); await h.page('#/about/1.comp/numbers', 'Compressor amps are at 80 %'); await h.has('Tap a number to change it.', '16', '104', '110');
    // a number changed from there comes back to the same page
    await h.tap('Starting amps'); await h.page('#/fix/1.comp/startAmps'); for (let i = 0; i < 3; i++) await h.p.locator('.page .key').last().tap(); await number(h, '98'); await h.page('#/about/1.comp/numbers'); await h.has('98'); await h.big('Done'); await h.page('#/about/1.compressor'); await h.has('It pulled 98 amps to start.');
  },
  async 'a unit put in, changed and taken off'(h) {
    await plate(h); await h.tap('Gas furnace'); await h.has('What’s inside?', 'Scan plate', 'From a photo'); await h.tap('Type it'); await h.type('plate:model', 'CBA25UHV-048'); await h.has('Lennox CBA25UHV'); await h.big('Use it'); await h.has('Air handler'); await h.not('Evaporator coil'); h.is(Object.keys((await h.call()).sys[0].units), ['out', 'in'], 'the units');
    await h.tap('Air handler'); await h.tap('Type it'); await h.type('plate:model', 'ML180UH090P48C'); await h.big('Use it'); await h.has('Gas furnace', 'Evaporator coil'); await h.tap('Gas furnace'); await h.tap('Type it'); await h.type('plate:model', ''); await h.type('plate:serial', ''); await h.big('Take it off'); await h.page('#/call'); h.is(Object.keys((await h.call()).sys[0].units), ['out'], 'the units after taking one off'); await h.has('None yet');
    // Back leaves what was typed out of the call
    await h.tap('Condenser'); await h.tap('Type it'); await h.type('plate:model', 'ZZ1'); await h.tap('Back'); await h.tap('Back'); h.is((await h.call()).sys[0].units.out.model, 'EL16XC1-048-230A04', 'the model after Back');
  },
  async 'air with the heat on'(h) {
    // supply air warmer than the return is the temperature rise, on every system. On a heat pump that's numbers only, and the wet bulbs aren't asked
    const rise = async (at, ...more) => { await h.page(at, 'Temperature rise'); await h.has('Numbers only. It doesn’t judge heat yet.', 'Return air temp', 'Supply air temp', ...more); await h.not('Read it again', 'cooling running', 'wet bulb'); };
    await plate(h, 'XP16-036-230A05'); await h.has('Heat pump'); await h.big('Take the readings'); await h.tap('Temperature split'); await number(h, '68'); await h.big('Skip this one'); await number(h, '94'); await rise('#/about/1.rise', '26 °F'); h.is(await h.p.evaluate(() => [RC.app.gaps().length, Object.keys(RC.app.call.sys[0].did)]), [0, ['rise']], 'what is missing and what was taken'); await h.big('Check something else'); await h.page('#/check/1'); await h.tap('Call'); await h.has('1 reading'); await h.not('missing'); await h.tap('Readings'); await h.has('Temperature rise'); await h.not('Temperature split');
    await h.tap('Temperature rise'); await rise('#/about/1.rise/numbers', '26 °F'); await h.tap('Supply air temp'); await h.page('#/fix/1.rise/gasSupply'); await h.has('Temperature rise'); await h.keys('95'); await h.big('Next'); await rise('#/about/1.rise/numbers', '27 °F'); await h.big('Done'); await h.page('#/readings/1');
    // with a furnace the plate's range is next, and it says why
    await h.p.evaluate(() => { const A = RC.app; A.change(c => { const s = c.sys[0]; s.units.out = { kind: 'ac', model: 'EL16XC1-048', serial: '', rla: '', lra: '' }; s.did = {}; s.v = {}; s.skip = {}; }); RC.nav.go('#/check/1'); });
    await h.tap('Temperature split'); await number(h, '70'); await h.big('Skip this one'); await number(h, '121'); await h.has('The supply air is warmer, so the heat is on.', 'Temperature rise'); if (!/^#\/ask\/1\.rise\//.test(await h.at())) throw new Error('it went to ' + await h.at()); await number(h, '30'); await number(h, '60'); await h.page('#/about/1.rise', 'Temperature rise is right');
    // straight cooling with no supply air that's warmer is still the split
    await h.p.evaluate(() => { const A = RC.app; A.change(c => { const s = c.sys[0]; s.did = {}; s.v = {}; s.skip = {}; }); RC.nav.go('#/check/1'); }); await h.tap('Temperature split'); await number(h, '75'); await h.big('Skip this one'); await number(h, '57'); while (/^#\/ask/.test(await h.at())) await h.big(); await h.page('#/about/1.split');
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
  // the page and its switch are about the same system, however it was opened, and the call page stays on that one
  async 'the switch follows the page'(h) {
    const heat = s => { s.units.out = { kind: 'hp', model: 'ML14XP1-036-230A01', serial: '', rla: '', lra: '' }; for (const [f, v] of [['heatSuction', '75'], ['heatHead', '340'], ['heatOutdoor', '38'], ['heatReturn', '70']]) RC.checks.put(s, 'heat', f, v); }, on = () => h.p.evaluate(() => { const w = document.querySelector('.page .which'); return [w.querySelector('[aria-pressed="true"]').innerText.replace(/\s+/g, ' ').trim(), RC.app.call.at + 1]; });
    const fresh = () => h.p.evaluate(heat => { RC.app.call = RC.call.fresh(); RC.app.change(c => { c.name = 'Test Customer'; c.side = 'heat'; c.sys.push(RC.call.system()); c.sys.forEach((0, eval)(`(${heat})`)); c.sys[1].marks.Blower = 'Needs attention'; c.at = 0; }, true); RC.nav.go('#/call'); }, String(heat)), sys2 = async (at = '#/check/2') => { await h.page(at, 'What are you checking?'); h.is(await on(), ['System 2', 2], 'the switch and the call'); };
    // the owner's own way: System 1 is on, Found, System 2's heating pressures, Check something else
    await fresh(); h.is(await on(), ['System 1', 1], 'the switch on the call page'); await h.p.evaluate(() => RC.nav.go('#/found')); await h.tap('System 2: Heating pressures'); await h.page('#/about/2.heat'); await h.big('Check something else'); await sys2(); await h.has('Heating pressures'); await h.tap('Call'); h.is(await on(), ['System 2', 2], 'the switch on the call page after it'); await h.p.evaluate(() => RC.nav.go('#/found')); await h.tap('Check something else'); await sys2();
    // tapping the other one, going Back to a page from before, opening the app again, and by the Which motor? page
    await h.tap('System 1'); await h.page('#/check/1'); h.is(await on(), ['System 1', 1], 'the switch after a tap'); await h.p.evaluate(() => RC.nav.go('#/check/2/cap')); h.is((await h.call()).at, 1, 'the system after Which motor?'); await h.tap('Back'); await sys2();
    await fresh(); await h.p.evaluate(() => RC.nav.go('#/readings/2')); await h.p.evaluate(() => RC.nav.go('#/about/2.heat')); await h.big('Check something else'); await sys2(); await h.p.waitForTimeout(300); await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); await sys2();
    // a test that's started there goes in on that system, and a photo or a picture too
    await h.tap('Temperature rise'); await h.page('#/ask/2.rise/gasSupply'); await number(h, '94'); await h.page('#/about/2.rise'); h.is((await h.call()).sys.map(s => Object.keys(s.did)), [['heat'], ['heat', 'rise']], 'the tests taken'); await h.big('Check something else'); await sys2();
  },
  // a test that found nothing goes back to the tests of its system, also when the call has problems. Finish this call is on Found and Options
  async 'after a test that’s fine'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h, '45', '45'); await h.page('#/about/1.cap', 'Compressor capacitor is good'); await h.big('Check something else'); await h.page('#/check/1'); await h.tap('Found'); h.is(await h.p.locator('.page .foot > .big').innerText(), 'Finish this call', 'the yellow button on Found with nothing wrong');
    await more(h); await h.tap('Condenser'); await h.tap('Contactor'); await h.tap('Needs attention'); await h.p.evaluate(() => RC.nav.go('#/found')); await h.tap('Compressor capacitor is good'); await h.big('Check something else'); await h.page('#/check/1'); await h.p.evaluate(() => RC.nav.go('#/options')); h.is(await h.p.locator('.page .foot > .big').innerText(), 'Finish this call', 'the yellow button on Options');
    // numbers only is the same, and so is a second system
    await h.p.evaluate(() => RC.nav.go('#/check/1')); await h.tap('Compressor amps'); await number(h, '9'); await h.big('Skip this one'); await h.page('#/about/1.comp'); await h.big('Check something else'); await h.page('#/check/1'); await h.p.evaluate(() => { RC.app.change(c => { c.sys.push(RC.call.system()); for (const [f, v] of [['capbRated', '10'], ['capbMeasured', '10']]) RC.checks.put(c.sys[1], 'capb', f, v); }, true); RC.nav.go('#/found'); }); await h.tap('System 2: Blower capacitor is good'); await h.big('Check something else'); await h.page('#/check/2');
  },
  // the customer page has no Back arrow, so its yellow button always leads on, also with nothing on the options, and back from there
  async 'the customer, with nothing on the options'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.p.evaluate(() => RC.app.change(c => { c.touched = true; for (const o of c.os) { o.cut = o.it.map(l => l.k).filter(Boolean); o.it = []; } }, true));
    await h.big('Show the customer'); await h.page('#/show/1.cap'); await h.not('Finish this call'); await h.big('See the options'); await h.page('#/options/edit'); await h.big('Finish this call'); await h.tap('Cancel'); await h.page('#/options/edit'); await h.tap('Back'); await h.page('#/about/1.cap');
    // one that nothing was picked for yet, behind another one
    await h.p.evaluate(() => { RC.app.change(c => { for (const [f, v] of [['supply', '0.45'], ['ret', '0.40'], ['filter', '0.15'], ['coil', '0.25']]) RC.checks.put(c.sys[0], 'air', f, v); }, true); RC.nav.go('#/show/1.cap'); });
    await h.big('Next'); await h.page('#/about/1.air', 'Both sides are too tight'); await h.big('Show the customer'); await h.page('#/show/1.air'); await h.big('See the options'); await h.page('#/options/edit'); await h.tap('Back'); await h.page('#/about/1.air');
  },
  async 'the options, changed by hand'(h) {
    await plate(h); await h.big('Take the readings'); await cap(h); await h.big('Show the customer'); await h.big('See the options'); await h.tap('Edit'); await h.page('#/options/edit'); const was = (await h.call()).os.map(o => o.it.length); await h.tap('Add something'); await h.tap('Surge protector'); h.is((await h.call()).os.map(o => o.it.length).reduce((a, b) => a + b) > was.reduce((a, b) => a + b), true, 'a line being added');
    await h.tap('+ Another mid-range'); h.is((await h.call()).os.map(o => o.t), ['eco', 'mid', 'mid', 'prem'], 'the options'); await h.has('Mid-range 2'); await h.tap('Remove Mid-range 2'); h.is((await h.call()).os.map(o => o.t), ['eco', 'mid', 'prem'], 'the options after taking it off'); await h.tap('Done editing'); await h.page('#/options');
    // what was changed by hand stays when another problem comes in
    const lines = (await h.call()).os.map(o => o.it.length); await more(h); await h.tap('Condenser'); await h.tap('Contactor'); await h.tap('Needs attention'); const now = (await h.call()).os.map(o => o.it.length); h.is(now.every((n, i) => n >= lines[i]), true, 'nothing being taken off'); h.is((await h.call()).os.some(o => o.it.length > lines[0]), true, 'the new problem being on the options');
  },
  // the price it has on this call and the changed words come along, and not what was learned from another call
  async 'a line that another option has already'(h) {
    const where = async t => { const os = (await h.call()).os, o = os.find(x => x.t === t), j = o.it.findIndex(l => l.n === 'Surge protector'); return j < 0 ? null : { id: o.id, at: `#/line/${o.id}/${j}`, j, l: o.it[j] }; }, go = async to => { await h.p.evaluate(x => RC.nav.go(x), to); await h.page(to); };
    await plate(h); await h.big('Take the readings'); await cap(h); await h.big('Show the customer'); await h.big('See the options'); await h.p.evaluate(() => { RC.app.learned.price['Surge protector'] = '195'; });
    const prem = await where('prem'); h.is([!!prem, await where('mid')], [true, null], 'the surge protector being on the premium option only');
    await go(prem.at + '/words'); await h.type('line:does', 'Takes the hit from a bad storm.'); await go('#/options/edit'); await h.p.evaluate(x => RC.acts.price(x.id, x.j), prem); await h.keys('240'); await h.big('Done');
    await h.p.evaluate(() => RC.acts.choose(RC.app.call.os.find(o => o.t === 'mid').id)); await h.tap('Add something'); await h.tap('Surge protector'); const mid = await where('mid'); h.is(mid && [mid.l.p, mid.l.does], ['240', 'Takes the hit from a bad storm.'], 'the line on the mid-range option'); await go(mid.at); await h.has('Takes the hit from a bad storm.', '$240');
  }
};

(async () => {
  const s = await serve(), b = await chromium.launch(), bad = await run(CALLS, size => open(b, s.url, size), { only: process.argv[2] });
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
