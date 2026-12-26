// Every limit that came in with Version 5: right at it, just under and just over, for each brand, for a brand nothing was found for and with
// no brand known. And what the app calls it, says, asks to look at and recommends. The numbers and the words below were copied from the
// owner's own list (step 5), not from the app. For Claude's checks only; no part of the app.   node app/tests/limits.js
const { app, RULES } = require('./load');
const RC = app(...RULES, 'js/rules/job.js', 'js/words.js', 'js/plate.js', 'js/checks.js', 'js/answers.js', 'js/call.js', 'js/pics.js'), C = RC.checks, W = RC.words;
RC.photos = { own: () => '' }; // no photo of the technician's own stands in for a picture
let bad = 0, seen = 0; const text = x => JSON.stringify(x), is = (got, want, what) => { seen++; if (text(got) !== text(want)) { bad++; console.log(`WRONG  ${what}: ${text(got)}, not ${text(want)}`); } };

// ---- a house with this furnace or air handler, and these numbers typed in
const FURNACES = { Lennox: 'ML180UH090P48C', Carrier: '59SC5A080E17--16', Bryant: '912SC48080E17', Payne: 'PG92ESAA48080C', Goodman: 'GMEC960803BN', Amana: 'AMEC960803BN', Daikin: 'DM80SN0803BN', Trane: 'S9V2B080U3PSBA', 'American Standard': 'S9V2B080U3PSBB', Rheem: 'R96VA0852317MSA', Ruud: 'R96VA0852317MSB', York: 'TM9E080B12MP11' };
const house = (id, typed, brand, kind = 'furnace', more = {}) => { const s = RC.call.system(); if (brand !== null) s.units.in = { kind, model: '', serial: '', rla: '', lra: '', ...(brand ? { brand: Object.keys(RC.plate.BRANDS).find(b => RC.plate.BRANDS[b] === brand) } : {}), ...more }; for (const f in typed) C.put(s, id, f, String(typed[f])); return s; };
const FIND = Object.fromEntries(Object.entries(W.PROBLEMS).map(([k, p]) => [p.name, { ...p, k }]));
// what it comes to: [name, kind, why, more or null]
const said = (s, id) => { const a = RC.answers.get(s, id); return { ...a, title: a.kind === 'fault' ? W.PROBLEMS[a.id].name : a.name }; };
// a brand that isn't in a table (t) goes by any furnace, and the app says so
const AN = b => (/^[AEIOU]/.test(b) ? 'an ' : 'a ') + b, LEANS = (t, b) => t[b] ? [] : [(b ? 'Nothing was found for ' + AN(b) : 'The furnace’s brand isn’t on the call') + ', so this goes by what’s normal on any furnace.'], ON = (t, b) => t[b] ? ' on ' + AN(b) : '';
const BRANDS = [...Object.keys(FURNACES), '', null]; // '' is a furnace that doesn't say its brand, null is no indoor unit on the call yet

// the brand really is what the plate's model number or its print says
for (const b in FURNACES) { const s = house('flame', { flame: 5 }, b), got = C.plate(s, 'in').brand; is(RC.plate.BRANDS[got], b, `the brand printed on a ${b} plate`); }

// ---- 1. the flame sensor: normal from, too low under
const FLAME = { Lennox: [1.5, .5], Carrier: [4, .5], Bryant: [4, .5], Payne: [4, .5], Goodman: [1, 1], Amana: [1, 1], Daikin: [1, 1], Trane: [.75, .75], 'American Standard': [.75, .75] };
for (const b of BRANDS) {
  const [from, least] = FLAME[b] || [1.5, .5], state = x => x < least ? 'Flame sensor is dirty' : x < from ? 'Flame signal is low' : 'Flame sensor looks right';
  for (const at of new Set([from, least])) for (const x of [at - .01, at, at + .01]) {
    const v = +x.toFixed(2), a = said(house('flame', { flame: v }, b), 'flame'), what = `${b} flame ${v}`;
    is(a.title, state(v), what); is(a.kind, { 'Flame sensor is dirty': 'fault', 'Flame signal is low': 'check', 'Flame sensor looks right': 'ok' }[state(v)], what); is(a.why, `The flame signal is ${v} µA. Normal${ON(FLAME, b)} is ${from} or more.`, what); is(a.notes, LEANS(FLAME, b), what);
    if (a.kind === 'check') is(a.look, ['Clean the sensor with fine steel wool, then read it again', 'The sensor’s wire and the burner’s ground'], what);
    is(RC.answers.typed(house('flame', { flame: v }, b), 'flame').map(r => [r.l, r.n, r.v]), [['Flame signal', `${from} or more`, `${v} µA`]], what + ' under See the numbers');
  }
  is(said(house('flame', { flame: 0 }, b), 'flame').title, 'Flame sensor is dirty', `${b} flame 0`);
}
// ---- 2. the igniter: from, to
const OHMS = { Lennox: [39, 70], Goodman: [37, 68], Amana: [37, 68], Daikin: [37, 68], Carrier: [40, 90], Bryant: [40, 90], Payne: [40, 90] };
for (const b of BRANDS) {
  const [from, to] = OHMS[b] || [37, 90];
  for (const x of [from - .1, from, from + .1, to - .1, to, to + .1]) {
    const v = +x.toFixed(1), a = said(house('ignite', { ohms: v }, b), 'ignite'), off = v < from || v > to, what = `${b} igniter ${v}`;
    is([a.title, a.kind], off ? ['Igniter reads off', 'check'] : ['Igniter looks right', 'ok'], what); is(a.why, `The igniter reads ${v} Ω. Normal${ON(OHMS, b)} is ${from} to ${to}.`, what); is(a.notes, LEANS(OHMS, b), what);
    if (off) is(a.look, ['Read it again, unplugged and cool', 'Look for a crack or a white spot', 'An older one can read higher'], what); else is(a.more, 'It can still have a crack, so look it over.', what);
  }
  const a = said(house('ignite', { ohms: 'OL' }, b), 'ignite'); is([a.title, a.kind, a.why], ['Igniter is broken', 'fault', `The igniter reads OL. Normal${ON(OHMS, b)} is ${from} to ${to}.`], `${b} igniter OL`);
}
// ---- 3. the gas pressure
const GOOD = { ng: [4.5, 10], lp: [11, 13] }, MANIFOLD = { ng: 3.5, lp: 10 }, IN = { ng: { Goodman: GOOD.ng, Amana: GOOD.ng, Daikin: GOOD.ng, Lennox: [4.5, 13], Trane: [5, 13.8], 'American Standard': [5, 13.8] }, lp: { Goodman: GOOD.lp, Amana: GOOD.lp, Daikin: GOOD.lp, Lennox: [11, 13], Trane: [11, 13.8], 'American Standard': [11, 13.8] } }, ANY = { ng: [4.5, 10], lp: [11, 13] };
const GAS = ['Not enough gas is coming in', 'Too much gas pressure is coming in', 'Under-fired', 'Over-fired', 'Gas pressure looks right'], step = (...at) => at.flatMap(x => [x - .01, x, x + .01]).map(x => +x.toFixed(2));
for (const b of BRANDS) for (const fuel of ['ng', 'lp']) for (const plate of ['', '3.2', '9.5']) {
  const [lo, hi] = IN[fuel][b] || ANY[fuel], man = plate ? +plate : MANIFOLD[fuel], onGood = inlet => `The inlet pressure is ${inlet} in, and${ON(IN[fuel], b)} it should be ${lo} to ${hi}.`;
  const get = (manifold, inlet) => { const s = house('press', { fuel, ...(manifold !== null ? { manifold } : {}), ...(inlet !== null ? { inlet } : {}) }, b); if (plate) s.v.onPlate = plate; return { a: said(s, 'press'), s }; }, state = (m, i) => i !== null && i < lo ? 0 : i !== null && i > hi ? 1 : m !== null && m < +(man - .3).toFixed(2) ? 2 : m !== null && m > +(man + .3).toFixed(2) ? 3 : 4;
  const look = (m, i) => { const { a, s } = get(m, i), n = state(m, i), what = `${b} ${fuel}${plate && ' plate ' + plate} manifold ${m} inlet ${i}`, alone = i === null ? ' The inlet pressure isn’t in, so this is only the manifold.' : m === null ? ' The manifold pressure isn’t in, so this is only the inlet.' : '';
    is([a.title, a.kind], [GAS[n], n < 4 ? 'fault' : 'ok'], what); is(a.why, n < 2 ? onGood(i) + alone : n < 4 ? `The manifold pressure is ${m} in, and ${plate ? 'its plate says' : 'it should be'} ${man}.` + alone : alone ? 'It’s where it should be.' : 'Manifold and inlet are both where they should be.', what); if (n === 4) is(a.more, alone.trim() || 'Nothing to do here.', what); is(a.notes, i === null ? [] : LEANS(IN[fuel], b), what);
    is(RC.answers.typed(s, 'press').map(r => [r.l, r.n]), [['Gas', ''], ['Manifold pressure', `${+(man - .3).toFixed(2)} to ${+(man + .3).toFixed(2)}`], ['Inlet pressure', `${lo} to ${hi}`], ['Manifold on the plate', '']], what + ' under See the numbers'); };
  for (const i of step(lo, hi)) { look(man, i); look(null, i); look(+(man - .4).toFixed(2), i); } // an inlet that's off leads over the manifold
  for (const m of step(man - .3, man + .3)) { look(m, lo); look(m, null); look(m, hi); }
}
{ // skipped, or never said: it counts as natural gas and says so
  const s = house('press', { manifold: 3.5, inlet: 7 }, 'Goodman'); is(said(s, 'press').notes, ['Counted as natural gas, because it hasn’t been said.'], 'no kind of gas'); s.skip['press.fuel'] = 1; is([said(s, 'press').title, said(s, 'press').notes], ['Gas pressure looks right', ['Counted as natural gas, because you skipped it.']], 'the kind of gas skipped');
  is([said(house('press', { fuel: 'ng' }, 'Goodman'), 'press').kind, said(house('press', { fuel: 'ng' }, 'Goodman'), 'press').title], ['wait', 'Need the gas pressure'], 'neither of the two'); is(C.flow(house('press', { fuel: 'ng' }, 'Goodman'), 'press').includes('onPlate'), false, 'the plate’s manifold pressure being asked');
  // Under-fired and Over-fired are the ones Gas input has
  const g = secs => said(house('gas', { gasInput: 80000, gasDial: 1, gasSeconds: secs }, 'Goodman'), 'gas').title; is([g(60), g(36)], ['Under-fired', 'Over-fired'], 'what Gas input calls them');
}
// ---- 4. the heat strips
const tenth = x => String(+x.toFixed(1)), STRIPS = ['The heat strips aren’t heating', 'Some of the heat strips are out', 'Heat strips look right', 'The numbers don’t agree yet'];
for (const [kit, volts, should] of [[9.6, 240, 40], [4.8, 240, 20], [19.2, 240, 80], [5, 208, 18.0556], [5, 230, 19.9653], [10, 240, 41.6667], [7.5, 220, 28.6458]]) for (const brand of ['Trane', 'Goodman', '']) {
  if (Math.abs(kit * 1000 * volts / 240 / 240 - should) > 1e-3) throw new Error('this check’s own number is off');
  const state = x => { const p = x / should * 100; return p < 10 - 1e-3 ? 0 : p < 85 - 1e-3 ? 1 : p > 115 + 1e-3 ? 3 : 2; };
  for (const p of [.1, .85, 1.15]) for (const x of [Math.floor(should * p * 10 - 1e-6) / 10, ...(Number.isInteger(+(should * p * 10).toFixed(6)) ? [should * p] : []), Math.ceil(should * p * 10 + 1e-6) / 10].map(x => +x.toFixed(1))) {
    const s = house('strips', { kit, kitVolts: volts, kitAmps: x }, brand, 'ah'), a = said(s, 'strips'), n = state(x), what = `${kit} kW at ${volts} V pulling ${x}`;
    is([a.title, a.kind], [STRIPS[n], ['fault', 'fault', 'ok', 'check'][n]], what); is(a.why, n === 3 ? `They’re pulling ${x} A. That’s more than a kit that size can pull.` : `They’re making ${tenth(volts * x / 1000)} of their ${kit} kW.`, what); if (n === 3) is(a.look, ['Check the size on its label'], what);
    is(a.rows.map(r => r.v), [tenth(should) + ' A', tenth(volts * x / 1000) + ' kW'], what + ' under See the numbers');
  }
}
is(said(house('strips', { kit: 9.6, kitVolts: 240, kitAmps: 20 }, '', 'ah'), 'strips').why, 'They’re making 4.8 of their 9.6 kW.', 'the line on the answer');
is(said(house('strips', { kit: 9.6, kitVolts: 240, kitAmps: 0 }, '', 'ah'), 'strips').title, STRIPS[0], 'no amps at all');
is(RC.rules.strips({ size: 5, volts: 208, amps: 1 }).should.toFixed(2) + ' ' + RC.rules.strips({ size: 5, volts: 230, amps: 1 }).should.toFixed(2), '18.06 19.97', 'what Lennox 508923-01 has for a 5 kW kit'); // it says 18.06 at 208 V and 19.97 at 230 V
// one dead strip out of four, and out of five
is([.75, .8].map(p => said(house('strips', { kit: 9.6, kitVolts: 240, kitAmps: 40 * p }, '', 'ah'), 'strips').title), [STRIPS[1], STRIPS[1]], 'one dead strip');

// ---- 5. the temperature rise: right at the plate's range, just under and just over, and by how much it moves
for (const [from, to] of [[35, 65], [30, 60], [40, 70]]) for (const up of [from - .1, from, from + .1, to - .1, to, to + .1]) {
  const a = said(house('rise', { gasReturn: 68, gasSupply: +(68 + up).toFixed(1), riseFrom: from, riseTo: to }, 'Goodman'), 'rise'); is(a.title, up < from ? 'Check why the rise is low' : up > to ? 'Temperature rise is too high' : 'Temperature rise is right', `a rise of ${up.toFixed(1)} on a plate with ${from} to ${to}`);
}
{ // electric heat: numbers only, and the air it moves with the strips' numbers in: 4.8 kW x 3413 / (1.08 x 25)
  const s = house('rise', { gasReturn: 68, gasSupply: 93 }, '', 'ah'); is([said(s, 'rise').numbersOnly, said(s, 'rise').rows.map(r => [r.l, r.v])], [true, [['Temperature rise', '25 °F']]], 'the rise of electric heat'); for (const [f, v] of [['kit', '9.6'], ['kitVolts', '240'], ['kitAmps', '20']]) C.put(s, 'strips', f, v);
  is(said(s, 'rise').rows.map(r => [r.l, r.v]), [['Temperature rise', '25 °F'], ['Air it moves in heat', `about ${Math.round(4.8 * 3413 / (1.08 * 25) / 10) * 10} CFM`]], 'the air it moves');
}

// ---- what the customer reads, what to recommend, and what else can have been found
const P = [
  ['Flame sensor is dirty', 'It’s dirty, so the furnace shuts itself off.', ['Flame sensor cleaning', 'New flame sensor']], ['Igniter is broken', 'It’s worn out, so your heat may not come on.', ['New igniter']],
  ['Not enough gas is coming in', 'Not enough gas is reaching your furnace, so it can’t heat the way it should.', ['Check the gas supply']], ['Too much gas pressure is coming in', 'The gas comes in stronger than your furnace is built for.', ['Check the gas supply']],
  ['Some of the heat strips are out', 'Part of your electric heat isn’t working, so your home warms up slower.', ['Heat strip repair', 'New heat strips']], ['The heat strips aren’t heating', 'Your electric heat isn’t coming on.', ['Heat strip repair', 'New heat strips']]
];
for (const [name, reads, rec] of P) is([FIND[name] && FIND[name].reads, FIND[name] && FIND[name].rec], [reads, rec], name);
is([RC.answers.FIRST.flamelow.finds, RC.answers.FIRST.ignoff.finds].map(l => l.map(k => W.PROBLEMS[k].name)), [['Flame sensor is dirty'], ['Igniter is broken']], 'What did you find?');
is([W.PARTS['Heat strips'].does, W.PARTS['Heat strips'].reads, W.PARTS['Heat strips'].rec], ['They warm your air when the heat is on.', 'Part of them isn’t heating, so your home warms up slower.', ['Heat strip repair', 'New heat strips']], 'the part Heat strips');
const LINES = {
  'New flame sensor': ['It tells your furnace the flame is lit.', 'The furnace stays on until your home is warm.', 'Inside your furnace.'], 'Check the gas supply': ['We find out why the gas isn’t reaching your furnace the way it should.', 'Your furnace gets what it’s built for, and heats the way it should.', 'From your gas meter to your furnace.'],
  'Heat strip repair': ['We get every one of the electric heaters working again.', 'You get all of your heat back.', 'Inside your indoor unit.'], 'New heat strips': ['They’re the electric heaters that warm your air.', 'Your home warms up the way it should.', 'Inside your indoor unit.']
};
for (const n in LINES) { const l = W.LINES[n] || {}; is([l.is, l.does, l.where], LINES[n], 'the line ' + n); }
// the small line under each question
const g = house('flame', { flame: 1 }, 'Goodman'), e = house('strips', { kit: 5 }, '', 'ah');
const HINT = [[g, 'flame', 'flame', 'In line with the sensor’s wire, with the burners on.'], [g, 'ignite', 'ohms', 'Unplugged and cool. If it lights with a spark, skip this one.'], [g, 'press', 'manifold', 'With the burners on. On a two-stage, on high.'], [g, 'press', 'inlet', 'With the burners on. On a two-stage, on high.'], [e, 'strips', 'kit', 'On the heat kit’s label.'], [e, 'strips', 'kitVolts', 'At the kit, while it runs.'], [e, 'strips', 'kitAmps', 'One wire to the strips, with all of them on. With two breakers, add them up.'], [g, 'rise', 'gasReturn', 'After 10 minutes of heat.']];
for (const [s, id, f, want] of HINT) is(C.hint(s, id, f), want, `the hint of ${id} ${f}`);
is([['flame', 'flame'], ['ignite', 'ohms'], ['press', 'fuel'], ['press', 'manifold'], ['press', 'inlet'], ['strips', 'kit'], ['strips', 'kitVolts'], ['strips', 'kitAmps']].map(([, f]) => [C.FIELDS[f].label, C.FIELDS[f].unit || '']), [['Flame signal', 'µA'], ['Igniter ohms', 'Ω'], ['Natural gas or propane?', ''], ['Manifold pressure', 'in'], ['Inlet pressure', 'in'], ['Heat kit size', 'kW'], ['Volts', 'V'], ['Amps', 'A']], 'the questions');
// their pictures
is(['flame', 'ignite', 'press', 'strips'].map(id => C.LIST[id].pic), ['flame-sensor', 'igniter', 'gas-valve', 'heat-strips'], 'the pictures of the tests');
is(['Flame sensor cleaning', 'New flame sensor', 'New igniter', 'Set the gas pressure', 'New gas valve', 'Check the gas supply', 'Heat strip repair', 'New heat strips'].map(n => RC.pics.line(n, g)), ['flame-sensor', 'flame-sensor', 'igniter', 'gas-valve', 'gas-valve', 'gas-valve', 'heat-strips', 'heat-strips'], 'the pictures of the lines');

// ---- which tests each side has, in order, and never more than seven
const sys = (out, inn) => { const s = RC.call.system(); if (out) s.units.out = { kind: out, model: '', serial: '', rla: '', lra: '' }; if (inn) s.units.in = { kind: inn, model: '', serial: '', rla: '', lra: '' }; return s; }, names = l => l.map(id => ({ cap: 'Capacitor', pt: 'PT chart' })[id] || C.name(id));
const COOL = ['Pressures', 'Temperature split', 'Capacitor', 'Compressor amps', 'Airflow', 'PT chart'], FUR = ['Flame sensor', 'Igniter', 'Gas pressure', 'Temperature rise', 'Gas input', 'Capacitor', 'Airflow'], HP = ['Heating pressures', 'Temperature rise', 'Heat strips', 'Capacitor', 'Compressor amps', 'Airflow', 'PT chart'];
for (const out of ['ac', 'hp', '']) for (const inn of ['furnace', 'ah', '']) {
  const s = sys(out, inn), h = C.tests(s, 'heat'), c = C.tests(s, 'cool'), what = `${out || 'no outdoor unit'}, ${inn || 'no indoor unit'}`; is([names(c.list), c.more], [COOL, []], what + ', Cooling');
  if (out !== 'hp') is([names(h.list), names(h.more)], [inn === 'ah' ? ['Heat strips', 'Temperature rise', 'Capacitor', 'Airflow'] : FUR, []], what + ', Heating'); else is([names(h.list), names(h.more)], [HP.filter(t => inn !== 'furnace' || t !== 'Heat strips'), inn === 'ah' ? [] : ['Flame sensor', 'Igniter', 'Gas pressure', 'Gas input']], what + ', Heating'); // a furnace has no strips
}
// ---- which side it opens on: by the reason, else by the month
const opens = (why, month, sideSet) => RC.call.side({ why, ...(sideSet ? { side: sideSet } : {}) }, new Date(2026, month - 1, 15));
for (let m = 1; m <= 12; m++) { is([opens('No heat', m), opens('No cooling', m), opens('', m), opens('Maintenance', m)], ['heat', 'cool', ...Array(2).fill(m >= 11 || m <= 3 ? 'heat' : 'cool')], 'month ' + m); is([opens('No heat', m, 'cool'), opens('No cooling', m, 'heat')], ['cool', 'heat'], 'after a tap, month ' + m); }
for (const [why, side] of [['Furnace won’t light', 'heat'], ['No heat upstairs', 'heat'], ['AC blowing warm air', 'cool'], ['Not cooling, 85 inside', 'cool'], ['House is cold, heater quit', 'heat'], ['The air conditioner is leaking', 'cool']]) is([opens(why, 7), opens(why, 1)], [side, side], `“${why}”`);
for (const why of ['Water on the floor', 'Making a noise', 'Thermostat is blank', 'Heating and cooling tune-up']) is([opens(why, 7), opens(why, 1)], ['cool', 'heat'], `“${why}”`);

console.log(`${seen} things looked at.`); console.log(bad ? `${bad} WRONG` : 'All as it should be.'); process.exitCode = bad ? 1 : 0;
