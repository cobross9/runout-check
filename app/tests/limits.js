// Every limit that came in with Version 5: right at it, just under and just over, for each brand, for a brand nothing was found for and with
// no brand known. And what the app calls it, says, asks to look at and recommends. The numbers and the words below were copied from the
// owner's own list (step 5) and from what they ordered on 27 December 2026, not from the app. What a skipped question does to an answer is in
// sure.js. For Claude's checks only; no part of the app.   node app/tests/limits.js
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
  const [from, least] = FLAME[b] || [1.5, .5], state = x => x < least ? 'Flame signal is too low' : x < from ? 'Flame signal is low' : 'Flame sensor looks right';
  for (const at of new Set([from, least])) for (const x of [at - .01, at, at + .01]) {
    const v = +x.toFixed(2), a = said(house('flame', { flame: v }, b), 'flame'), what = `${b} flame ${v}`;
    is(a.title, state(v), what); is(a.kind, { 'Flame signal is too low': 'fault', 'Flame signal is low': 'check', 'Flame sensor looks right': 'ok' }[state(v)], what); is(a.why, `The flame signal is ${v} µA. Normal${ON(FLAME, b)} is ${from} or more.`, what); is(a.notes, LEANS(FLAME, b), what);
    if (a.kind !== 'ok') is(a.look, ['Clean the sensor with fine steel wool, then read it again', 'The sensor’s wire and the burner’s ground'], what);
    is(RC.answers.typed(house('flame', { flame: v }, b), 'flame').map(r => [r.l, r.n, r.v]), [['Flame signal', `${from} or more`, `${v} µA`]], what + ' under See the numbers');
  }
  is(said(house('flame', { flame: 0 }, b), 'flame').title, 'Flame signal is too low', `${b} flame 0`);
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
// ---- 3. the gas pressure. With a brand that has numbers of its own, an inlet that's off is a problem. With none it only is when it's off for
// every brand in the list. A manifold under 80 % of what it should be may just be on low fire. Without the inlet, an off manifold isn't sure
const GOOD = { ng: [4.5, 10], lp: [11, 13] }, MANIFOLD = { ng: 3.5, lp: 10 }, IN = { ng: { Goodman: GOOD.ng, Amana: GOOD.ng, Daikin: GOOD.ng, Lennox: [4.5, 13], Trane: [5, 13.8], 'American Standard': [5, 13.8] }, lp: { Goodman: GOOD.lp, Amana: GOOD.lp, Daikin: GOOD.lp, Lennox: [11, 13], Trane: [11, 13.8], 'American Standard': [11, 13.8] } }, ANY = { ng: [4.5, 10], lp: [11, 13] };
const EVERY = { ng: [4.5, 13.8], lp: [11, 13.8] }, PLATE = 'The furnace’s plate and papers say what it takes', HIGH = ['Run it on high, then read it again', 'If it only has one stage, the gas is too low'], NOINLET = 'The inlet pressure isn’t in, so this is only the manifold.', NOMANIFOLD = 'The manifold pressure isn’t in, so this is only the inlet.';
const GAS = ['Not enough gas is coming in', 'Too much gas pressure is coming in', 'Under-fired', 'Over-fired', 'Gas pressure looks right', 'Check the gas pressure', 'Is it on low fire?'], step = (...at) => at.flatMap(x => [x - .01, x, x + .01]).map(x => +x.toFixed(2));
for (const b of BRANDS) for (const fuel of ['ng', 'lp']) for (const plate of ['', '3.2', '9.5']) {
  const [lo, hi] = IN[fuel][b] || ANY[fuel], [least, most] = IN[fuel][b] || EVERY[fuel], man = plate ? +plate : MANIFOLD[fuel], onGood = inlet => `The inlet pressure is ${inlet} in, and${ON(IN[fuel], b)} it should be ${lo} to ${hi}.`;
  const get = (manifold, inlet) => { const s = house('press', { fuel, ...(manifold !== null ? { manifold } : {}), ...(inlet !== null ? { inlet } : {}) }, b); if (plate) s.v.onPlate = plate; return { a: said(s, 'press'), s }; }, some = i => i !== null && (i < lo || i > hi), state = (m, i) => i !== null && i < least ? 0 : i !== null && i > most ? 1 : m !== null && m < +(man * .8).toFixed(3) ? 6 : m !== null && m < +(man - .3).toFixed(2) ? 2 : m !== null && m > +(man + .3).toFixed(2) ? 3 : some(i) ? 5 : 4;
  const look = (m, i) => { const { a, s } = get(m, i), n = state(m, i), what = `${b} ${fuel}${plate && ' plate ' + plate} manifold ${m} inlet ${i}`, alone = i === null ? NOINLET : m === null ? NOMANIFOLD : '', reads = `The manifold pressure is ${m} in`, open = i === null && (n === 2 || n === 3), check = open || n > 4, also = some(i) ? [`The inlet pressure is ${i} in. That’s fine on some brands. ${PLATE}`] : [];
    is([a.title, a.kind], open ? [GAS[5], 'check'] : [GAS[n], check ? 'check' : n < 4 ? 'fault' : 'ok'], what);
    is(a.why, open ? reads + '. The inlet pressure isn’t in yet, and that could change this.' : n === 6 ? reads + '. A two-stage can read that on low.' : n === 5 ? `The inlet pressure is ${i} in. That’s fine on some brands.` : n < 2 ? (onGood(i) + ' ' + alone).trim() : n < 4 ? `${reads}, and ${plate ? 'its plate says' : 'it should be'} ${man}.` : alone ? 'It’s where it should be.' : 'Manifold and inlet are both where they should be.', what);
    if (n === 4) is(a.more, alone || 'Nothing to do here.', what); is([...a.notes].sort(), [...(i === null ? [] : LEANS(IN[fuel], b)), ...(check && alone ? [alone] : [])].sort(), what + ', its notes');
    is(a.look, n === 6 ? [...HIGH, ...also] : n === 5 ? [PLATE] : n === 2 || n === 3 ? also : [], what + ', what to look at'); is([a.ask || '', !!a.again], [open ? 'press.inlet' : '', n === 6], what + ', what the yellow button does');
    if (check) is(a.finds.map(k => W.PROBLEMS[k].name), [n === 5 ? GAS[1] : n === 3 ? GAS[3] : GAS[2]], what + ', what could be found');
    is(RC.answers.typed(s, 'press').map(r => [r.l, r.n]), [['Gas', ''], ['Manifold pressure', `${+(man - .3).toFixed(2)} to ${+(man + .3).toFixed(2)}`], ['Inlet pressure', `${lo} to ${hi}`], ['Manifold on the plate', '']], what + ' under See the numbers'); };
  for (const i of step(lo, hi, least, most)) { look(man, i); look(null, i); look(+(man - .4).toFixed(2), i); look(+(man * .5).toFixed(2), i); } // an inlet that's off for sure leads over the manifold
  for (const m of [...step(man - .3, man + .3), ...step(man * .8)]) { look(m, lo); look(m, null); look(m, hi); look(m, +(hi + .5).toFixed(2)); }
}
{ // right at 80 %, just under and just over: natural gas, propane, and a number from the plate
  const at = (fuel, manifold, plate) => { const s = house('press', { fuel, manifold, inlet: fuel === 'lp' ? 12 : 7 }, 'Goodman'); if (plate) s.v.onPlate = plate; const a = said(s, 'press'); return [a.title, a.kind]; }, LOW = ['Is it on low fire?', 'check'], UNDER = ['Under-fired', 'fault'];
  is([at('ng', 2.79), at('ng', 2.8), at('ng', 2.81), at('ng', 1.7)], [LOW, UNDER, UNDER, LOW], 'natural gas at 80 %'); is([at('lp', 7.99), at('lp', 8), at('lp', 8.01), at('lp', 4.9)], [LOW, UNDER, UNDER, LOW], 'propane at 80 %'); is([at('ng', 2.55, '3.2'), at('ng', 2.56, '3.2'), at('ng', 2.57, '3.2')], [LOW, UNDER, UNDER], 'the plate’s number at 80 %');
  is(said(house('press', { fuel: 'ng', manifold: 1.7, inlet: 7 }, 'Goodman'), 'press').why, 'The manifold pressure is 1.7 in. A two-stage can read that on low.', 'the line about low fire');
  is(said(house('press', { fuel: 'ng', manifold: 3.5, inlet: 11 }, null), 'press').why, 'The inlet pressure is 11 in. That’s fine on some brands.', 'the line about the inlet');
}
{ // skipped, or never said: it counts as natural gas and says so
  const s = house('press', { manifold: 3.5, inlet: 7 }, 'Goodman'); is(said(s, 'press').notes, ['Counted as natural gas, because it hasn’t been said.'], 'no kind of gas'); s.skip['press.fuel'] = 1; is([said(s, 'press').title, said(s, 'press').notes], ['Gas pressure looks right', ['Counted as natural gas, because you skipped it.']], 'the kind of gas skipped');
  is([said(house('press', { fuel: 'ng' }, 'Goodman'), 'press').kind, said(house('press', { fuel: 'ng' }, 'Goodman'), 'press').title], ['wait', 'Need the gas pressure'], 'neither of the two'); is(C.flow(house('press', { fuel: 'ng' }, 'Goodman'), 'press').includes('onPlate'), false, 'the plate’s manifold pressure being asked');
  // Under-fired and Over-fired are the ones Gas input has
  const g = (secs, more = {}) => said(house('gas', { fuel: 'ng', gasInput: 80000, gasDial: 1, gasSeconds: secs, ...more }, 'Goodman'), 'gas'); is([g(52).title, g(36).title], ['Under-fired', 'Over-fired'], 'what Gas input calls them');
  // the meter at 80 %: one turn of a 1 foot dial in 45 seconds is 80 feet an hour, and that's 82,400 BTU
  const big = secs => { const a = g(secs, { gasInput: 103000 }); return [a.title, a.kind]; }; is([big(45.1), big(45), big(44.9)], [['Is it on low fire?', 'check'], ['Under-fired', 'fault'], ['Under-fired', 'fault']], 'the meter at 80 %');
  const low = g(70.23); is([low.why, low.look, low.again, low.finds.map(k => W.PROBLEMS[k].name)], ['It’s burning 66 % of its nameplate input. A two-stage can do that on low.', HIGH, true, ['Under-fired']], 'the meter on low fire');
  // other appliances that are running make it read high, not low
  is([g(52), g(36)].map(a => a.look.some(t => t.startsWith('Other appliances'))), [false, true], 'the line about other appliances');
  for (const secs of [30, 45, 70]) { const a = g(secs, { fuel: 'lp' }); is([a.kind, a.numbersOnly, a.name, a.why], ['note', true, 'Gas input', 'This only works for natural gas.'], `the meter on propane, ${secs} seconds`); }
}
// ---- 4. the heat strips. From 10 up to 85 % some of its steps may just not be on
const tenth = x => String(+x.toFixed(1)), STRIPS = ['The heat strips aren’t heating', 'Are all the strips on?', 'Heat strips look right', 'The numbers don’t agree yet'];
for (const [kit, volts, should] of [[9.6, 240, 40], [4.8, 240, 20], [19.2, 240, 80], [5, 208, 18.0556], [5, 230, 19.9653], [10, 240, 41.6667], [7.5, 220, 28.6458]]) for (const brand of ['Trane', 'Goodman', '']) {
  if (Math.abs(kit * 1000 * volts / 240 / 240 - should) > 1e-3) throw new Error('this check’s own number is off');
  const state = x => { const p = x / should * 100; return p < 10 - 1e-3 ? 0 : p < 85 - 1e-3 ? 1 : p > 115 + 1e-3 ? 3 : 2; };
  for (const p of [.1, .85, 1.15]) for (const x of [Math.floor(should * p * 10 - 1e-6) / 10, ...(Number.isInteger(+(should * p * 10).toFixed(6)) ? [should * p] : []), Math.ceil(should * p * 10 + 1e-6) / 10].map(x => +x.toFixed(1))) {
    const s = house('strips', { kit, kitVolts: volts, kitAmps: x }, brand, 'ah'), a = said(s, 'strips'), n = state(x), what = `${kit} kW at ${volts} V pulling ${x}`;
    is([a.title, a.kind, !!a.again], [STRIPS[n], ['fault', 'check', 'ok', 'check'][n], n === 1 || n === 3], what); if (n === 1) is([a.look, a.finds.map(k => W.PROBLEMS[k].name)], [['Some kits turn on in steps. Make sure every step is on, then read it again'], ['Some of the heat strips are out']], what); is(a.why, n === 3 ? `They’re pulling ${x} A. That’s more than a kit that size can pull.` : `They’re making ${tenth(volts * x / 1000)} of their ${kit} kW.`, what); if (n === 3) is(a.look, ['Check the size on its label'], what);
    is(a.rows.map(r => r.v), [tenth(should) + ' A', tenth(volts * x / 1000) + ' kW'], what + ' under See the numbers');
  }
}
is(said(house('strips', { kit: 9.6, kitVolts: 240, kitAmps: 20 }, '', 'ah'), 'strips').why, 'They’re making 4.8 of their 9.6 kW.', 'the line on the answer');
is(said(house('strips', { kit: 9.6, kitVolts: 240, kitAmps: 0 }, '', 'ah'), 'strips').title, STRIPS[0], 'no amps at all');
is(said(house('strips', { kit: 10, kitVolts: 240, kitAmps: 19.6 }, '', 'ah'), 'strips').why, 'They’re making 4.7 of their 10 kW.', 'the owner’s own line');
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

// ---- what the customer reads, what to recommend, what goes with it, and what else can have been found
const P = [
  ['Flame signal is too low', 'Your furnace can’t see its flame well, so it can shut itself off.', ['Flame sensor cleaning', 'New flame sensor']], ['Low on refrigerant', 'There isn’t enough of it in your system, so your home can’t cool the way it should.', ['Find and repair the leak', 'New evaporator coil', 'Add refrigerant']],
  ['Flame sensor is dirty', 'It’s dirty, so the furnace shuts itself off.', ['Flame sensor cleaning', 'New flame sensor']], ['Igniter is broken', 'It’s worn out, so your heat may not come on.', ['New igniter']],
  ['Not enough gas is coming in', 'Not enough gas is reaching your furnace, so it can’t heat the way it should.', ['Check the gas supply']], ['Too much gas pressure is coming in', 'The gas comes in stronger than your furnace is built for.', ['Check the gas supply']],
  ['Some of the heat strips are out', 'Part of your electric heat isn’t working, so your home warms up slower.', ['Heat strip repair', 'New heat strips']], ['The heat strips aren’t heating', 'Your electric heat isn’t coming on.', ['Heat strip repair', 'New heat strips']]
];
for (const [name, reads, rec] of P) is([FIND[name] && FIND[name].reads, FIND[name] && FIND[name].rec], [reads, rec], name);
const finds = id => [RC.answers.FIRST[id].name, ...RC.answers.FIRST[id].finds.map(k => W.PROBLEMS[k].name)];
is(['flamelow', 'ignoff', 'headhigh'].map(finds), [['Flame signal is low', 'Flame sensor is dirty'], ['Igniter reads off', 'Igniter is broken'], ['Check why head pressure is high', 'Condenser can’t shed heat', 'Condenser fan is weak', 'Too much refrigerant', 'Air got into the refrigerant']], 'What did you find?');
is([finds('coil').includes('Evaporator coil is dirty'), finds('coil')[0], finds('speed').includes('The supply isn’t building pressure'), finds('speed')[0]], [true, 'Check the evaporator coil', true, 'Check the blower speed'], 'What did you find? for the airflow'); is(W.PROBLEMS.flamesignal.also.map(k => W.PROBLEMS[k].name), ['Flame sensor is dirty'], 'Change on Flame signal is too low');
is([W.PARTS['Heat strips'].does, W.PARTS['Heat strips'].reads, W.PARTS['Heat strips'].rec], ['They warm your air when the heat is on.', 'Part of them isn’t heating, so your home warms up slower.', ['Heat strip repair', 'New heat strips']], 'the part Heat strips');
const LINES = {
  'New flame sensor': ['It tells your furnace the flame is lit.', 'The furnace stays on until your home is warm.', 'Inside your furnace.'], 'Check the gas supply': ['We find out why the gas isn’t reaching your furnace the way it should.', 'Your furnace gets what it’s built for, and heats the way it should.', 'From your gas meter to your furnace.'],
  'Heat strip repair': ['We get every one of the electric heaters working again.', 'You get all of your heat back.', 'Inside your indoor unit.'], 'New heat strips': ['They’re the electric heaters that warm your air.', 'Your home warms up the way it should.', 'Inside your indoor unit.']
};
LINES['Surge protector'] = ['It helps catch spikes from lightning or the power grid before they reach your equipment.', 'A spike can damage the control board or the compressor. This is made to take the hit first, and its light shows you it’s still working.', 'At the power shut-off beside your unit.'];
for (const n in LINES) { const l = W.LINES[n] || {}; is([l.is, l.does, l.where], LINES[n], 'the line ' + n); }
is(W.LINES['Surge protector'].film, ['Lightning or the power grid can send a spike down the line.', 'This is made to catch it before it gets to your equipment.', 'It takes the hit first.'], 'how a surge protector works');
// what goes with a problem on the furnace or the air handler: a surge protector on Mid-range, a media air filter on Premium. A hard start kit does
// nothing there. First by what the readings said, then by a part that was marked, with every problem that can be behind it
const M = RC.call.nothing(), GOES = ['Surge protector', 'Media air filter'], INDOOR = ['Flame sensor', 'Igniter', 'Gas valve', 'Blower', 'Heat strips'], offered = (s, more = {}) => { const c = Object.assign(RC.call.fresh(), more, { sys: [s] }); RC.call.settle(c, M); return c; }, tiers = c => c.os.map(o => [o.t, o.it.map(l => l.n)]);
const three = (rec, [a, b] = GOES) => [['eco', [rec]], ['mid', [rec, a]], ['prem', [rec, a, b]]];
for (const [s, rec] of [[house('flame', { flame: '.2' }, 'Lennox'), 'Flame sensor cleaning'], [house('ignite', { ohms: 'OL' }), 'New igniter'], [house('press', { fuel: 'ng', manifold: '3', inlet: '7' }), 'Set the gas pressure'], [house('press', { fuel: 'ng', manifold: '3.9', inlet: '7' }), 'Set the gas pressure'], [house('press', { fuel: 'ng', inlet: '2' }), 'Check the gas supply'], [house('press', { fuel: 'ng', inlet: '20' }), 'Check the gas supply'],
  [house('gas', { gasInput: '100000', gasDial: '1', gasSeconds: '43', fuel: 'ng' }), 'Set the gas pressure'], [house('strips', { kit: '10', kitVolts: '240', kitAmps: '0' }, '', 'ah'), 'Heat strip repair']]) is(tiers(offered(s)), three(rec), 'what goes with ' + rec);
for (const p of INDOOR) for (const id of ['part:' + p, ...Object.keys(W.PROBLEMS).filter(k => W.PROBLEMS[k].part === p)]) {
  const kind = p === 'Heat strips' ? 'ah' : 'furnace', rec = (W.PROBLEMS[id] || W.PARTS[p]).rec[0], s = () => Object.assign(house('flame', {}, '', kind), { marks: { [p]: 'Needs attention' }, fixes: { ['p:' + p]: { ...(W.PROBLEMS[id] ? { id } : {}), rec } } });
  is(tiers(offered(s())), three(rec), `what goes with ${p}, ${id}`);
  // options that were changed by hand, and words that were typed, stay as they are
  const c = offered(s()); c.touched = true; c.os[1].it[1] = { n: 'Hard start kit', p: '285', k: '', s: 0, is: 'My own words', typed: 1 }; RC.call.cutLine(c, c.os[2], 2, M); const was = JSON.stringify(c.os.map(o => o.it)); RC.call.settle(c, M); is(JSON.stringify(c.os.map(o => o.it)), was, `options changed by hand, ${p}, ${id}`);
}
// the outdoor unit still gets the hard start kit, and with both of them the first problem leads
is(tiers(offered(Object.assign(house('flame', {}), { marks: { Contactor: 'Needs attention' } }))), three('New contactor', ['Hard start kit', 'Surge protector']), 'what goes with a contactor');
is(tiers(offered(Object.assign(house('flame', { flame: '.2' }, 'Lennox'), { marks: { Contactor: 'Needs attention' } })))[0], ['eco', ['New contactor', 'Flame sensor cleaning']], 'a contactor and a flame sensor');
// the small line under each question
const g = house('flame', { flame: 1 }, 'Goodman'), e = house('strips', { kit: 5 }, '', 'ah');
const BURN = 'With the burners on. On a two-stage or modulating one, on high.', RISE = 'On the furnace’s nameplate. On a two-stage, for the stage it’s on.', HINT = [[g, 'flame', 'flame', 'In line with the sensor’s wire, with the burners on.'], [g, 'ignite', 'ohms', 'Unplugged and cool. If it lights with a spark, skip this one.'], [g, 'press', 'manifold', BURN], [g, 'press', 'inlet', BURN], [g, 'gas', 'gasSeconds', 'Time one full turn of the dial, with all other gas off. On a two-stage, on high.'], [g, 'rise', 'riseFrom', RISE], [g, 'rise', 'riseTo', RISE],
  [g, 'air', 'supply', 'Between the furnace and the coil.'], [e, 'air', 'supply', 'Right after the air handler.'], [g, 'air', 'ret', 'Between the filter and the unit.'], [e, 'air', 'ret', 'Between the filter and the unit.'], [e, 'strips', 'kit', 'On the heat kit’s label.'], [e, 'strips', 'kitVolts', 'At the kit, while it runs.'], [e, 'strips', 'kitAmps', 'One wire to the strips, with all of them on. With two breakers, add them up.'], [g, 'rise', 'gasReturn', 'After 10 minutes of heat.']];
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
