// Does this app answer like the live app? Runs both on made-up readings and compares every answer, kind and line.
//   node app/tests/same-answers.js [how many readings per refrigerant, 20000 to start] [another number, for other readings]
// It runs its parts side by side: each refrigerant's pressures, then the chart, capacitors, gas, airflow, zones and the split.
const T = require('./load'), N = +process.argv[2] || 20000, SEED = +process.argv[3] || 205, PART = process.argv[4];
const PARTS = ['410', '454', '32', '407', '22', 'chart', 'capacitor', 'airflow', 'split'];
if (!PART) {
  const { fork } = require('child_process'), all = { count: {}, seen: {}, fails: [] };
  const run = part => new Promise(done => { let got = null; const c = fork(__filename, [N, SEED, part], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); c.on('message', m => got = m); c.on('exit', () => { if (!got) all.fails.push({ what: part + ' stopped', input: {}, live: '', app: '' }); else { for (const k in got.count) all.count[k] = (all.count[k] || 0) + got.count[k]; for (const k in got.seen) all.seen[k] = (all.seen[k] || 0) + got.seen[k]; all.fails.push(...got.fails); } done(); }); });
  (async () => { const left = [...PARTS], hands = Math.max(1, Math.min(PARTS.length, require('os').cpus().length)); await Promise.all(Array.from({ length: hands }, async () => { while (left.length) await run(left.shift()); })); report(all); })();
} else {
const RC = T.app(...T.RULES), live = T.live(), rnd = T.random(SEED * 1000 + PARTS.indexOf(PART));
const fails = [], seen = {}, count = {};
const same = (what, a, b, input) => { count[what] = (count[what] || 0) + 1; if (JSON.stringify(a) !== JSON.stringify(b)) fails.push({ what, input, live: a, app: b }); };

// ---- the pressure chart: every refrigerant, both lines, any pressure or temperature
if (PART === 'chart') for (const ref of RC.pt.ORDER) for (let i = 0; i < 4000; i++) {
  live.S.refr = ref; const p = rnd.between(0, 700, 1), t = rnd.between(-50, 160, 1), side = rnd.pick(['dew', 'bubble']);
  same('chart', [live.f.satT(p, side), live.f.satP(t, side), live.f.satM(p), live.f.satPM(t)], [RC.pt.temp(ref, p, side), RC.pt.psig(ref, t, side), RC.pt.middle(ref, p), RC.pt.psigAtMiddle(ref, t)], { ref, p, t, side });
}

// ---- cooling pressures
// Cards and lines of the live app this app leaves out on purpose: two lines about the live app's own screens, and three
// cards that only ask for more readings (here the app asks for them itself).
const ASKS = ['Add return wet bulb', 'Add line temperatures', 'Add compressor amps and RLA'], SCREENS = ['Then re-check with the Runout and System screens', 'If the complaint is comfort, go to the System and Runout screens'];
const cooling = o => {
  const L = live.pressures({ refr: o.refr, psuc: o.suction, phead: o.head, odt: o.outdoor, tsuc: o.suctionLine || 0, tliq: o.liquidLine || 0, rat: o.returnAir, rwb: o.wetBulb || 0, camp: o.amps || 0, rla: o.rla || 0, meter: o.meter, stages: o.stages, sysType: o.heatPump ? 'hp' : 'ac', mode: 'cool' }), A = RC.rules.cooling(o);
  same('cooling, the answer', [L.kind, L.kind === 'waiting' ? '' : L.pattern], [A.kind, A.pattern], o);
  if (L.kind === 'waiting') return;
  same('cooling, every line', L.cards.filter(c => !ASKS.includes(c.name)).map(c => ({ ...c, look: c.look.filter(t => !SCREENS.includes(t)) })), A.cards, o);
  // the numbers and their normal ranges
  const row = re => { const r = L.rows.find(x => re.test(x[0])); return r ? r[1] + ' | ' + (r[0].match(/\((.*)\)$/) || [])[1] : ''; }, n = id => A.numbers.find(x => x.id === id), f = v => v == null ? '—' : Math.round(v) === 0 ? (+v).toFixed(0) : (+v).toFixed(0), out = [];
  const w = n('coil'), x = n('returnOverCoil'), y = n('condensing'), z = n('lift'), s = n('superheat'), c = n('subcooling'), a = n('amps');
  same('cooling, the numbers', [row(/^Expected/), row(/^Evaporator sat/).split(' | ')[0], row(/^Return air minus/), row(/^Condensing over/).replace(' with a coil this cold', ''), row(/^Lift/), row(/^Superheat/).split(' | ')[0], row(/^Subcooling/).split(' | ')[0], row(/^Compressor amps/).split(' at ')[0]],
    [`${f(A.psi.suction[0])}–${f(A.psi.suction[1])} / ${f(A.psi.head[0])}–${f(A.psi.head[1])} psig | undefined`, f(w.value) + ' °F', `${f(x.value)} °F | ${f(x.from)}–${f(x.to)} normal`, `${f(y.value)} °F | ${y.from}–${y.to} normal`, `${f(z.value)} °F | ${z.from} or more normal`, s ? f(s.value) + ' °F' : '', c ? f(c.value) + ' °F' : '', a ? `${f(a.value)}% | ${a.from}–${a.to}%` : ''], o);
  // no number is marked as out of range while the answer says everything is fine, unless the live app says so in words too
  if (A.kind === 'normal') same('cooling, a good answer has no number marked off', [], A.numbers.filter(q => q.off && q.id !== 'amps').map(q => q.id), o);
  const key = L.cards[0].name + ', ' + L.kind; seen[key] = (seen[key] || 0) + 1;
};
const near = list => { const v = rnd.pick(list); return v + rnd.between(-.7, .7, 2); };
if (RC.pt.ORDER.includes(PART)) for (let i = 0; i < N; i++) {
  const refr = PART;
  const style = i % 4, o = { refr, meter: rnd.chance(.65) ? 'txv' : 'piston', stages: rnd.pick(['u', 'u', '1', '2', 'v']), returnAir: 78, heatPump: rnd.chance(.3) };
  o.outdoor = rnd.between(55, 115, rnd.chance(.3) ? 1 : 0);
  if (rnd.chance(.6)) o.returnAir = rnd.chance(.2) ? near([80, 81, 90]) : rnd.between(62, 92, rnd.chance(.3) ? 1 : 0);
  if (rnd.chance(.4)) o.wetBulb = rnd.between(48, 82, 1);
  let coil, over;
  if (style === 0) { o.suction = rnd.between(10, 300, 1); o.head = rnd.between(40, 620, 1); }                                     // anything at all
  else if (style === 1) { coil = rnd.between(33, 57, 1); over = rnd.between(6, 30, 1); }                                             // a unit that's about right
  else if (style === 2) { coil = near([33, 48, 49, 57, 58, 36]); over = near([6, 14, 30, 13, 31]); }                                 // right at the limits
  else { coil = rnd.between(10, 72, 1); over = rnd.between(-6, 55, 1); }                                                            // a bad unit
  if (style) { o.suction = +RC.pt.psigAtMiddle(refr, coil).toFixed(1); o.head = +RC.pt.psigAtMiddle(refr, o.outdoor + over).toFixed(1); }
  if (rnd.chance(.85)) o.suctionLine = +(RC.pt.temp(refr, o.suction, 'dew') + (style === 2 || rnd.chance(.3) ? near([5, 4, 14, 18, 19, 0, 8]) : rnd.between(-6, 45, 1))).toFixed(1);
  if (rnd.chance(.85)) o.liquidLine = +(RC.pt.temp(refr, o.head, 'bubble') - (style === 2 || rnd.chance(.3) ? near([5, 4, 14, 16, 17, 8, 0]) : rnd.between(-5, 32, 1))).toFixed(1);
  if (o.suctionLine <= 0) delete o.suctionLine; if (o.liquidLine <= 0) delete o.liquidLine;
  if (rnd.chance(.5)) { o.rla = rnd.between(5, 40, 1); o.amps = +(o.rla * (rnd.chance(.3) ? near([100, 60, 45]) / 100 : rnd.between(.1, 1.4, 2))).toFixed(1); }
  if (rnd.chance(.02)) o.outdoor = null;
  cooling(o);
}

// ---- capacitors
if (PART === 'capacitor') for (let i = 0; i < 40000; i++) {
  const rated = rnd.pick([5, 7.5, 10, 35, 40, 45, 50, 60, 70, 80]), o = { rated }, share = rnd.chance(.5) ? near([90, 94, 100, 106, 108, 110]) / 100 : rnd.between(.2, 1.4, 3);
  if (rnd.chance(.7)) o.measured = +(rated * share).toFixed(1); if (rnd.chance(.5)) { o.volts = rnd.between(280, 420); o.amps = +(rated * share * o.volts / 2652).toFixed(2); }
  const L = live.capacitor({ cRated: rated, cMeas: o.measured || 0, cAmps: o.amps || 0, cVolts: o.volts || 0 }), A = RC.rules.capacitor(o);
  same('capacitor', L ? [{ normal: 'good', check: 'weak', fault: 'failed' }[L.kind], L.name, /clamp caught/.test(L.why)] : ['waiting'],
    A.level === 'waiting' ? ['waiting'] : [A.level, `${A.size.toFixed(1)} µF ${A.underLoad ? 'under load' : 'on the meter'} · ${A.percent.toFixed(0)} % of ${rated.toFixed(1)} µF`, A.wrongWire], o);
}

// ---- gas
if (PART === 'capacitor') for (let i = 0; i < 30000; i++) {
  const o = { nameplate: rnd.pick([40, 60, 70, 80, 88, 100, 110, 120]) * 1000, dial: rnd.pick([.5, 1, 2]) }, want = rnd.chance(.5) ? near([90, 95, 100, 105, 110]) / 100 : rnd.between(.5, 1.6, 3);
  o.seconds = rnd.chance(.95) ? +(o.dial * 1030 * 3600 / (o.nameplate * want)).toFixed(1) : 0;
  const rise = rnd.between(15, 95), from = rnd.pick([25, 30, 35, 40]), to = from + 30, KIND = { normal: 'good', check: 'check', fault: 'fault' };
  const L = live.gas({ gIn: o.nameplate, gDial: o.dial, gSec: o.seconds, gRise: rise, gRiseLo: from, gRiseHi: to, gAfue: 80 }), A = RC.rules.gas(o), R = RC.rules.rise({ rise, from, to });
  const g = L.find(c => /^Firing/.test(c.name)), r = L.find(c => /^Rise/.test(c.name));
  same('gas', g ? [KIND[g.kind], g.name] : ['waiting'], A.level === 'waiting' ? ['waiting'] : [A.level, `Firing at ${(A.input / 1000).toFixed(1)}k BTU/h · ${A.percent.toFixed(0)} % of nameplate`], o);
  same('rise', [KIND[r.kind], (r.name.match(/about (\d+) CFM/) || [])[1]], [R.level, RC.rules.riseAir(o.nameplate, 80, rise).toFixed(0)], { rise, from, to });
}

// ---- airflow, and zones
const BOOK = 'Past the Manual D design point'; // left out here on purpose
if (PART === 'airflow') for (let i = 0; i < 40000; i++) {
  const edge = rnd.chance(.4), sup = edge ? +(rnd.pick([.1, .15, .2, .3]) + rnd.between(-.02, .02, 2)).toFixed(2) : rnd.between(.01, 1, 2), ret = edge ? +(rnd.pick([.05, .1, .2, .3, .4]) + rnd.between(-.02, .02, 2)).toFixed(2) : rnd.between(.01, 1, 2);
  const o = { supply: sup, ret, rated: rnd.pick([.5, .5, .5, .8, 1]), filter: rnd.chance(.6) ? rnd.between(.02, .5, 2) : 0, coil: rnd.chance(.4) ? rnd.between(.05, .6, 2) : 0 };
  const L = live.system({ sup, ret, rated: o.rated, fdrop: o.filter, cdrop: o.coil, zones: 1 }).filter(c => c.name !== BOOK).map(c => ({ ...c, why: c.why.replace(' Use the Runout screen.', '') })), A = RC.rules.airflow(o);
  same('airflow', L, A.cards.map(c => ({ kind: c.level, name: c.name, why: c.why, look: c.look })), o);
  const z = { extra: rnd.pick(['bypass', 'bypass', 'dump', 'none']), setpoint: rnd.pick([.3, .4, .5, .6]), supply: sup, ret, supplyAir: rnd.chance(.7) ? rnd.between(38, 65) : 0 };
  const Z = live.system({ sup, ret, rated: o.rated, zones: 2, zcall: 'one', bypass: { bypass: 'baro', dump: 'dump', none: 'none' }[z.extra], bset: z.setpoint, satemp: z.supplyAir }).filter(c => /bypass|Dump zone|Bypass/.test(c.name)), B = RC.rules.zones(z);
  same('zones', Z.map(c => [c.name, c.why, c.look]), B.cards.map(c => [c.name, c.why, c.look]), z);
}

// ---- the split's target, and which side of it counts
if (PART === 'split') for (let i = 0; i < 20000; i++) {
  const o = { returnAir: rnd.between(66, 88, 1), supplyAir: rnd.between(45, 75, 1), wetBulb: rnd.chance(.6) ? rnd.between(50, 80, 1) : 0 }, dt = +(o.returnAir - o.supplyAir).toFixed(1); if (dt <= 0) continue;
  // a good unit's pressures, so the live app says what it thinks of the split
  const L = live.pressures({ refr: '410', psuc: 125, phead: 340, odt: 85, rat: o.returnAir, rwb: o.wetBulb, dt }), t = (L.cards[0].why.match(/ΔT of [\d.]+ °F is (low|high)/) || [])[1], target = (L.rows.find(r => /^Target ΔT/.test(r[0])) || [])[1], A = RC.rules.split({ ...o, supplyAir: o.returnAir - dt });
  if (L.kind !== 'normal' || [A.from, A.to].some(x => Math.abs(x - dt) < 1e-6)) continue; // (right on the limit it's down to the computer's rounding)
  same('split', [t || 'good', target], [A.level, A.target == null ? undefined : `${A.target.toFixed(0)} °F (±3)`], o);
}

process.send({ count, seen, fails: fails.slice(0, 200) });
}

function report({ count, seen, fails }) {
  console.log('Compared:', Object.entries(count).map(([k, n]) => `${k} ${n.toLocaleString('en-US')}`).join(', '));
  console.log('Answers seen:'); Object.entries(seen).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log('  ' + String(n).padStart(7) + '  ' + k));
  if (!fails.length) return console.log('\nEvery one the same.');
  console.log(`\n${fails.length} DIFFERENT. The first ones:`);
  const by = {}; fails.forEach(f => (by[f.what] = by[f.what] || []).push(f));
  for (const k in by) { console.log('\n== ' + k + ': ' + by[k].length); by[k].slice(0, 2).forEach(f => console.log(JSON.stringify(f, null, 1).slice(0, 2600))); }
  process.exitCode = 1;
}
