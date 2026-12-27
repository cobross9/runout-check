// Sounding sure and being wrong is the worst thing this app can do, so a problem that comes up right away has to be sure. This tries to catch it:
//   1  Every test is walked through the way the pages ask it, with random questions skipped or not asked yet. A problem has to stay the same
//      problem, whatever those questions could have been answered with. A fine answer has to say what it leans on, and a check first that asks
//      for one of them has to hang on it for real.
//   2  With every question answered, the answers are the ones of Version 4 (and with that v205's), but for what the owner ordered on 27 December
//      2026. Those rules are written down here a second time, from the owner's own words and not from the app.
//   3  The owner's own cases, with the numbers they gave.
// For Claude's checks only; no part of the app.   node app/tests/sure.js [how many readings] [seed]
const T = require('./load'), { FILES } = require('./house'), RC = T.app(...FILES), W4 = T.was('5fa17a8'), OLD = W4.app(...W4.house.FILES);
const many = Number(process.argv[2]) || 6000, seed = Number(process.argv[3]) || 1, r = T.random(seed), C = RC.checks, W = RC.words, P = RC.pt, copy = v => JSON.parse(JSON.stringify(v)), has = C.has;
let bad = 0; const wrong = (...t) => { bad++; if (bad < 16) console.log('WRONG ', ...t.map(x => typeof x === 'string' ? x : JSON.stringify(x))); }, is = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) wrong(what + ':', got, 'and not', want); };
const count = {}, tally = k => { count[k] = (count[k] || 0) + 1; }, round = (x, d = 0) => String(+x.toFixed(d));

// ---- units, with and without a model number that answers a question by itself
const unit = (kind, model = '', more = {}) => ({ kind, model, serial: '', rla: '', lra: '', ...more });
const OUT = [null, () => unit('ac'), () => unit('hp'), () => unit('ac', 'EL16XC1-048-230A04', { rla: '20', lra: '110' }), () => unit('hp', '5TWR5036')], IN = [null, () => unit('furnace'), () => unit('furnace', 'ML180UH090P48C'), () => unit('furnace', 'S9V2B080U3PSBA'), () => unit('furnace', 'GMEC960803BN'), () => unit('ah'), () => unit('ah', 'CBA25UHV-036')];
const system = K => { const s = K.system(); for (const [p, list] of [['out', OUT], ['in', IN]]) { const u = r.pick(list); if (u) s.units[p] = u(); } return s; };

// ---- numbers a call could really have. In the pressures they're made from the temperatures behind them, so every answer comes up
const likely = { flame: [0, 7, 2], ohms: [20, 110], manifold: [1, 12, 2], inlet: [2, 16, 1], onPlate: [2.5, 10.5, 1], kit: [5, 20], kitVolts: [200, 246], kitAmps: [0, 100, 1], gasInput: [40000, 120000], gasSeconds: [15, 110], gasReturn: [62, 76], gasSupply: [80, 160], riseFrom: [25, 45], riseTo: [50, 80],
  supply: [0, .8, 2], ret: [0, .8, 2], rated: [.5, 1, 1], filter: [0, .4, 2], coil: [0, .5, 2], returnAir: [60, 95], wetBulb: [48, 80], supplyAir: [38, 80], supplyWet: [36, 70], rla: [10, 30, 1], amps: [4, 34, 1], lra: [60, 150], startAmps: [30, 170], zoneSet: [.3, .9, 2], zoneSupply: [.1, .7, 2], zoneReturn: [.05, .5, 2], zoneAir: [38, 62] };
const any = f => { const F = C.FIELDS[f]; if (F.choices) return r.pick(F.choices)[0]; if (/^cap/.test(f)) return round(r.between(...(/Amps$/.test(f) ? [1, 12, 1] : /Volts$/.test(f) ? [250, 420] : [3, 60, 1])), 1); if (f === 'ohms' && r.chance(.15)) return 'OL'; const [a, b, d = 0] = likely[f] || [40, 100]; return round(r.between(a, b, d), d); };
const pressures = s => {
  const refr = C.get(s, 'refr') || r.pick(P.ORDER), outdoor = r.between(55, 118), coil = r.between(16, 70), over = r.between(-4, 44), v = { refr, outdoor: String(outdoor), suction: round(Math.max(21, P.psigAtMiddle(refr, coil)), 1), head: round(P.psigAtMiddle(refr, outdoor + over), 1) };
  return { ...v, ...lines(v), meter: r.pick(['txv', 'piston']), returnAir: String(r.between(62, 92)), wetBulb: String(r.between(50, 76)), stages: r.pick(['1', '2', 'v']) };
};
// a line temperature that can be right: the suction line isn't colder than the refrigerant in it, the liquid line is between the air outside and the condenser
const lines = (v, real) => { const dew = P.temp(v.refr, Number(v.suction), 'dew'), top = P.temp(v.refr, Number(v.head), 'bubble'), low = Number(v.outdoor); return { suctionLine: round(dew + r.between(real ? 0 : -6, 45), 1), liquidLine: round(real ? top > low ? r.between(low, top) : low : top - r.between(-5, 34), 1) }; };

// ---- walking through a test the way the pages do: the next question that's open is answered, skipped, or the page is left there
const walk = (K, s, id, how) => { const all = id === 'cool' ? pressures(s) : {}; for (let n = 0; n < 14; n++) { const f = K.next(s, id); if (!f) break; const p = r(); if (p < how.skip) s.skip[id + '.' + f] = 1; else if (p < how.skip + how.stop) break; else K.put(s, id, f, all[f] !== undefined ? all[f] : any(f)); } s.did[id] = 1; };
// the questions that are blank and belong to the test, and something each of them could be. What the plates say isn't blank. A capacitor's amps
// and volts are only another way to its measured size, so they're never what an answer leans on
const blanks = (s, id) => { if (C.CAPS[id]) return []; const l = C.HAS[id].filter(f => f !== 'rated' && f !== 'onPlate' && !has(C.get(s, f)) && (id !== 'air' || f !== 'coil' || C.gasIn(s))); return id === 'cool' && s.did.comp ? [...l, ...['rla', 'amps'].filter(f => !has(C.get(s, f)))] : l; };
// the wet bulb is under the return air. When that one isn't in either, it can be a hot house
const wet = s => { const back = C.val(s, 'returnAir'), x = r.between(50, back ? Math.max(51, back - 1) : 94); if (!back && x > 76) s.v.returnAir = String(Math.min(95, x + r.between(1, 6))); return String(x); };
const fill = (s, id, fs) => { const v = f => C.val(s, f); for (const f of fs) s.v[f] = f === 'suctionLine' || f === 'liquidLine' ? lines({ refr: C.get(s, 'refr'), suction: v('suction'), head: v('head'), outdoor: v('outdoor') }, true)[f] : f === 'wetBulb' ? wet(s) : f === 'filter' ? round(r.between(0, v('ret') || 0, 2), 2) : f === 'coil' ? round(r.between(0, v('supply') || 0, 2), 2)
  : f === 'amps' ? round((v('rla') || 20) * r.between(30, 130) / 100, 1) : f === 'rla' ? round((v('amps') || 12) / r.between(30, 130) * 100, 1) : any(f); };
const same = (a, b) => a.kind === b.kind && a.id === b.id, tell = (s, id) => id + ' ' + JSON.stringify([Object.values(s.units).map(u => u.kind + ' ' + u.model), s.v, s.skip]);
const TESTS = [...C.ORDER.filter(id => !/^cap[fbi]$/.test(id)), 'cool', 'cool', 'cool', 'air', 'air', 'press', 'gas'];

for (let i = 0; i < many; i++) {
  const s = system(RC.call), id = r.pick(TESTS.filter(x => C.fits(s, x))); if (id === 'cool' && r.chance(.25)) walk(C, s, 'comp', { skip: .3, stop: .1 });
  walk(C, s, id, { skip: r.pick([0, .1, .25, .5]), stop: .04 }); const a = RC.answers.get(s, id), open = blanks(s, id); tally(id + ' ' + a.kind);
  if (a.ask) {
    // it says which one, in words that fit whether it was skipped, and that question is really blank
    const [test, f] = a.ask.split('.'), said = !!s.skip[a.ask] || f === 'fuel' && !!(s.skip['press.fuel'] || s.skip['gas.fuel']);
    if (a.kind !== 'check' || has(C.get(s, f)) || !C.FIELDS[f] || !C.HAS[test].includes(f)) wrong('it asks for something that isn’t blank', a.ask, tell(s, id));
    if (!/ and that could change this\.$/.test(a.why) || said !== a.why.includes('You skipped ')) wrong('the line doesn’t say what’s blank', a.why, tell(s, id));
    // and another answer to it really changes something: with it the problem is sure, or it's another one, or none at all. What else is blank gets
    // an answer first, because the app asks for one at a time
    let moved = false, kinds; for (let n = 0; n < 40 && !moved; n++) { const plain = copy(s); if (n) fill(plain, id, open.filter(x => x !== f && !(f === 'wetBulb' && x === 'returnAir'))); const add = x => { const b = RC.answers.get(x, id); kinds.add(b.kind + ' ' + b.id); moved = kinds.size > 1; }; kinds = new Set(); add(plain); for (let m = 0; m < 60 && !moved; m++) { const t = copy(plain); fill(t, id, [f]); add(t); } } if (!moved) wrong('nothing it could be changes the answer', a.ask, a.why, [...kinds], tell(s, id));
  }
  if (!open.length) continue;
  // everything that's blank gets filled in, one by itself and all sorts of them together
  let other = null; for (let n = 0; n < (id === 'cool' ? 60 : 40) && !other; n++) { const t = copy(s), some = n % 3 === 0 ? [r.pick(open)] : open.filter(() => r.chance(.6)); if (!some.length) continue; fill(t, id, some); const b = RC.answers.get(t, id); if (!same(a, b) && b.kind !== 'wait') other = [some.map(f => f + '=' + t.v[f]), b.kind + ' ' + b.name]; }
  if (a.kind === 'fault') { tally('sure with something blank'); if (other) wrong('a sure answer leaned on something:', a.name, 'became', other, tell(s, id)); }
  if (a.kind === 'ok' && other) { tally('fine and leaning'); if (!a.leans.length && !/ isn’t in, so /.test(a.more)) wrong('a fine answer doesn’t say what it leans on:', a.name, 'became', other, tell(s, id)); }
}

// ---- 2. everything answered: Version 4's answer, and what the owner changed about it
const REASON = {
  cool: (s, a) => {
    const v = f => C.val(s, f), refr = C.get(s, 'refr'), sh = v('suctionLine') === undefined ? null : +(v('suctionLine') - P.temp(refr, v('suction'), 'dew')).toFixed(0), sc = v('liquidLine') === undefined ? null : +(P.temp(refr, v('head'), 'bubble') - v('liquidLine')).toFixed(0);
    const off = v('outdoor') < 70 || sh !== null && sh < 0 || sc !== null && sc < 0 || v('liquidLine') < v('outdoor'); // nothing is sure on a cold day, or with a reading that can't be right
    if (a.id === 'pump' || a.id === 'compressor') return ['check', 'compressor']; // never sure
    if (a.id === 'low' && a.kind === 'fault') return !off && sc !== null && sc < 5 ? ['fault', 'low'] : ['check', 'lowcharge']; // only with subcooling under 5
    if (a.id === 'block' && a.kind === 'fault') return !off && sc !== null && sc > 16 ? ['fault', 'block'] : ['check', 'restriction']; // only with subcooling over 16
    if (/^(hot|overair)$/.test(a.id) && a.kind === 'fault' && off) return ['check', 'headhigh'];
    return [a.kind, a.id];
  },
  air: (s, a) => {
    const v = f => C.val(s, f) || 0, furnace = C.gasIn(s), ret = v('ret') - v('filter'), sup = v('supply') - (furnace ? v('coil') : 0), near = 1e-6;
    if (a.id === 'nosupply') return ['check', 'speed']; // low static is always check first
    if (a.kind !== 'fault') return [a.kind, a.id];
    if (v('filter') > .2) return ['check', 'filter']; if (furnace && v('coil') > .3) return ['check', 'coil']; // the filter leads, then the coil
    if (ret < -near || sup < -near) return ['check', 'static']; // a drop that's bigger than the static it's a part of
    return ['fault', ret > sup * 1.5 + near ? 'tightret' : sup > ret * 1.5 + near ? 'tightsup' : 'tightboth']; // and then the ducts alone
  },
  gas: (s, a) => { const v = f => C.val(s, f), share = 3600 / v('gasSeconds') * v('gasDial') * 1030 / v('gasInput') * 100; return s.v.fuel === 'lp' ? ['note', ''] : share < 80 - 1e-6 ? ['check', 'lowfire'] : [a.kind, a.id]; }
};
const FIRSTS = RC.answers.FIRST, moved = {}; let kept = 0;
for (let i = 0; i < many; i++) {
  const id = r.pick(['cool', 'cool', 'cool', 'air', 'air', 'gas', 'gas', 'cap', 'capf', 'comp', 'split', 'zone', 'heat']), s = system(RC.call); if (!C.fits(s, id)) continue;
  walk(C, s, id, { skip: 0, stop: 0 }); if (id === 'split' && C.toRise(s)) continue; // warmer supply air is the temperature rise
  if (id === 'gas') s.v.fuel = r.chance(.85) ? 'ng' : 'lp'; if (id === 'cool' && r.chance(.3)) walk(C, s, 'comp', { skip: 0, stop: 0 });
  // the questions that are only asked when they count are blank, and that's as good as an answer
  const old = OLD.call.system(); old.units = copy(s.units); old.v = { ...s.v }; delete old.v.fuel; old.did = { ...s.did }; if (id === 'heat') old.run = 'heat'; const was = OLD.answers.get(old, id), now = RC.answers.get(s, id); if (now.ask) continue;
  const want = REASON[id] ? REASON[id](s, was) : [was.kind, was.id]; is([now.kind, now.id], want, `${was.kind} ${was.id || was.name} in Version 4, ${tell(s, id)}`);
  if (was.kind !== now.kind || was.id !== now.id) { const k = `${was.name}  →  ${now.kind === 'fault' ? 'a problem' : now.kind === 'check' ? 'check first' : 'numbers only'}: ${now.name}`; moved[k] = (moved[k] || 0) + 1; continue; }
  // the same answer, in the same words. What was a problem says why the same way, and the lines to look at are still there
  kept++; if (!REASON[id]) is([now.name, now.why, now.look, now.rows, now.say], [was.name, was.why, was.look, was.rows, was.say], 'the words of ' + tell(s, id));
  else if (id === 'cool') { is([now.name, now.rows], [was.name, was.rows], 'the numbers of ' + tell(s, id)); const gone = was.look.filter(t => !now.look.includes(t)); if (gone.length) wrong('a line to look at is gone', gone, tell(s, id)); }
}

// ---- 3. the owner's own cases
const at = (id, typed, more = {}) => { const s = RC.call.system(); s.units = more.units || {}; for (const f in typed) C.put(s, id, f, String(typed[f])); for (const f of more.skip || []) s.skip[id + '.' + f] = 1; s.did[id] = 1; return RC.answers.get(s, id); }, said = a => [a.name, a.kind], names = a => a.finds.map(k => W.PROBLEMS[k].name);
const STATIC = { supply: .45, ret: .4, filter: .15, coil: .25 }, FURNACE = { in: unit('furnace') }, HANDLER = { in: unit('ah') };
is(said(at('air', STATIC, { units: FURNACE })), ['Both sides are too tight', 'fault'], 'static on a furnace'); is(said(at('air', { ...STATIC, filter: .35 }, { units: FURNACE })), ['Check the filter', 'check'], 'static with the filter at 0.35');
{ const { filter, ...rest } = STATIC, a = at('air', rest, { units: FURNACE, skip: ['filter'] }); is([a.kind, a.why, a.ask], ['check', 'Total static is 0.85. You skipped the filter’s pressure drop, and that could change this.', 'air.filter'], 'static with the filter skipped'); }
{ const { coil, ...rest } = STATIC, a = at('air', rest, { units: FURNACE, skip: ['coil'] }); is([a.kind, a.ask], ['check', 'air.coil'], 'static with the coil skipped'); }
{ const a = at('air', { ...STATIC, coil: .35 }, { units: FURNACE }); is([said(a), names(a)], [['Check the evaporator coil', 'check'], ['Evaporator coil is dirty']], 'static with the coil at 0.35'); }
{ const s = RC.call.system(); s.units = HANDLER; for (const f of ['supply', 'ret', 'filter']) C.put(s, 'air', f, String(STATIC[f])); is([C.flow(s, 'air').includes('coil'), RC.answers.get(s, 'air').kind], [false, 'fault'], 'an air handler’s coil isn’t asked'); s.v.coil = '0.4'; is([RC.answers.get(s, 'air').name, RC.answers.get(s, 'air').rows.some(x => x.l === 'Coil')], ['The supply is too tight', false], 'and it isn’t taken off'); }
for (const [supply, ret] of [[.06, .08], [.12, .05], [.02, .03]]) { const a = at('air', { supply, ret, filter: .05 }, { units: FURNACE }); is([said(a), names(a).includes('The supply isn’t building pressure')], [['Check the blower speed', 'check'], true], `low static, ${supply} and ${ret}`); }
// the limits of the filter and the coil: right at them the ducts count, just over the filter or the coil does
is([.2, .21].map(filter => at('air', { supply: .5, ret: .5, filter, coil: .2 }, { units: FURNACE }).name), ['Both sides are too tight', 'Check the filter'], 'the filter at 0.20'); is([.3, .31].map(coil => at('air', { supply: .6, ret: .3, filter: .1, coil }, { units: FURNACE }).name), ['Both sides are too tight', 'Check the evaporator coil'], 'the coil at 0.30');
is([[.3, .3], [.31, .3]].map(([supply, ret]) => at('air', { supply, ret, filter: .1, coil: .1 }, { units: FURNACE }).kind), ['check', 'fault'], 'static at 120 % of its rating');
// natural gas or propane, and the dial
{ const a = at('press', { manifold: 10, inlet: 12 }, { units: { in: unit('furnace', 'GMEC960803BN') }, skip: ['fuel'] }), b = at('press', { manifold: 10 }, { units: FURNACE, skip: ['fuel'] }); is([a, b].map(x => [x.kind, x.why, x.ask]), Array(2).fill(['check', 'The manifold pressure is 10 in. You skipped natural gas or propane, and that could change this.', 'press.fuel']).map((x, i) => i ? x : [x[0], a.why, x[2]]), 'natural gas or propane skipped'); }
{ const s = RC.call.system(); for (const [f, v] of [['gasInput', 80000], ['gasSeconds', 36]]) C.put(s, 'gas', f, String(v)); s.skip['gas.gasDial'] = 1; const a = RC.answers.get(s, 'gas'); is([a.kind, a.why, a.ask], ['check', 'It’s burning 129 % of its nameplate input. You skipped which dial you timed, and that could change this.', 'gas.gasDial'], 'which dial skipped'); s.v.gasDial = '1'; is([RC.answers.get(s, 'gas').kind, RC.answers.get(s, 'gas').ask], ['check', 'gas.fuel'], 'natural gas or propane never said, for the meter'); s.v.fuel = 'ng'; is(said(RC.answers.get(s, 'gas')), ['Over-fired', 'fault'], 'both said'); }
is(at('press', { manifold: 3.5, inlet: 7 }, { units: FURNACE, skip: ['fuel'] }).leans, ['Counted as natural gas, because you skipped it.'], 'a fine answer says what it leans on');
// pressures. The owner's own reading first: it stays a check, with too much refrigerant in the list
{ const a = at('cool', { refr: '410', suction: 101.6, head: 326.5, outdoor: 85, suctionLine: 34.4, liquidLine: 85 }); is([said(a), names(a).includes('Too much refrigerant')], [['Check the airflow', 'check'], true], 'the owner’s reading'); }
const COLD = 'Under 70 °F outside: check this unit’s lowest outdoor temperature for charging', FULL = 'Run it at full speed, then read again', psi = (t, x) => round(P.psigAtMiddle('410', t), 1), reading = (coil, over, outdoor, sh, sc, more = {}) => { const v = { refr: '410', suction: psi(coil), head: psi(outdoor + over), outdoor }; return at('cool', { ...v, suctionLine: round(P.temp('410', Number(v.suction), 'dew') + sh, 1), liquidLine: round(P.temp('410', Number(v.head), 'bubble') - sc, 1), meter: 'txv', returnAir: 75, stages: '1', ...more }); };
is([4, 5, 10, 16, 17].map(sc => said(reading(28, 20, 95, 30, sc))), [['Low on refrigerant', 'fault'], ['Check for a low charge', 'check'], ['Check for a restriction', 'check'], ['Check for a restriction', 'check'], ['Something is restricting it', 'fault']].map((x, i) => i === 2 || i === 3 ? said(reading(28, 20, 95, 30, i === 2 ? 10 : 16)) : x), 'high superheat, by its subcooling');
for (const meter of ['txv', 'piston']) for (const sc of [5, 8, 12, 16]) { const a = reading(28, 20, 95, 34, sc, { meter, wetBulb: 60 }); if (a.kind !== 'check') wrong('high superheat with normal subcooling is sure', meter, sc, a.name); }
for (const meter of ['txv', 'piston']) is([reading(28, 20, 95, 34, 3, { meter, wetBulb: 60 }), reading(28, 20, 95, 34, 18, { meter, wetBulb: 60 })].map(said), [['Low on refrigerant', 'fault'], ['Something is restricting it', 'fault']], 'under 5 and over 16 on a ' + meter);
for (const [over, sc, name] of [[36, 10, 'Condenser can’t shed heat'], [36, 20, 'Too much refrigerant, or air in it']]) { const warm = reading(42, over, 70, 12, sc), cold = reading(42, over, 69, 12, sc); is([warm.kind, W.PROBLEMS[warm.id] && W.PROBLEMS[warm.id].name === warm.name, cold.kind, cold.name, cold.look[0], names(cold)], ['fault', true, 'check', 'Check why head pressure is high', COLD, ['Condenser can’t shed heat', 'Condenser fan is weak', 'Too much refrigerant', 'Air got into the refrigerant']], `${name} at 70 and at 69 °F outside`); }
{ const cold = reading(28, 20, 69, 30, 3); is([cold.kind, cold.look[0]], ['check', COLD], 'a low charge at 69 °F outside'); const off = reading(42, 36, 95, -3, 10); is([off.kind, /^Superheat below 0/.test(off.look[0])], ['check', true], 'superheat under 0'); const sub = reading(42, 36, 95, 12, -2); is([sub.kind, /^Subcooling below 0/.test(sub.look[0])], ['check', true], 'subcooling under 0'); const line = reading(42, 32, 95, 12, 33); is([line.kind, /^Liquid line reads colder/.test(line.look[0])], ['check', true], 'a liquid line colder than the air outside'); }
for (const stages of ['1', '2', 'v', '']) { const a = reading(60, 6, 95, 12, 10, { stages }); is([said(a), a.look[0] === FULL, names(a).slice(0, 2)], [['Check the compressor', 'check'], stages !== '1', names(a).slice(0, 2)], 'a weak compressor, ' + (stages || 'speeds not said')); }

console.log(Object.entries(moved).sort((a, b) => b[1] - a[1]).map(([k, n]) => String(n).padStart(6) + '  ' + k).join('\n'));
console.log(`${many} walks with questions left blank: ${count['sure with something blank'] || 0} problems were still sure with something blank and ${count['fine and leaning'] || 0} fine answers leaned on something. ${kept} answers with everything said are Version 4’s, and what moved is above.`);
if (process.env.ALL) console.log(Object.entries(count).sort().map(([k, n]) => n + ' ' + k).join(', '));
console.log(bad ? `${bad} WRONG` : 'All as it should be.'); process.exitCode = bad ? 1 : 0;
