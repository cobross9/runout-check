// Does this app read a call's screenshot by the same rules as the live app?   node app/tests/job.js
// The lines are made up here: a job screen with other names, places and words every time, moved around and misread the way a reader does it.
// One thing is different on purpose: a line that goes on in the next ones is taken whole, and once (see goesOn() and place() in js/rules/job.js).
// Then the quick choices: which reasons fit one, and which ones stay in the screen's own words. And names whose capital I was read as a small l.
const path = require('path'), T = require('./load'), rnd = T.random(29), J = T.app('js/rules/job.js').rules.job;
const read = f => T.read(path.join(T.LIVE, f)), start = read('src/state/04-load-a-save.js').split('\n').filter(l => /^const CALL_K=|^function callClean/.test(l)).join('\n'), box = {};
const live = new Function('S', 'localStorage', 'isObj', `${start}\n${read('src/call/01-reading.js')}\nreturn {callPrep,callGuess,callRuleOf,callTidyVal,callLineVal,callLearn,callRules,callRun,CALL_CORE,CV};`)({}, { getItem: k => box[k] || null, setItem: (k, v) => { box[k] = v; } }, o => !!o && typeof o === 'object' && !Array.isArray(o));
const KEY = { name: 'callN', addr: 'callA', why: 'callR' }, bad = [], same = (what, a, b, more) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push([what, a, b, more]); };

// ---- a made-up job screen
const some = (n, list) => Array.from({ length: n }, () => rnd.pick(list)).join(' '), WORDS = 'sample customer states unit upstairs not cooling since monday call before coming two systems gate code dog in yard second floor water by the furnace noise when it starts tune up due filter 16x25'.split(' ');
const NAMES = ['Test Customer', 'SAMPLE, ALEX', 'Jordan Sample-Test', 'O’Sample Family', 'Sample Dental PLLC', 'TEST CUSTOMER', 'Pat & Lee Sample'], STREETS = ['123 Sample St', '4567 N Test Loop #12', '89 SAMPLE COVE CT', '10201 Example Pkwy Apt 210', 'PO BOX 45'], TOWNS = ['Sampletown, TX 75000', 'SAMPLEVILLE, TX 75000-1234', 'Test City, Tx 75001', 'N. Sampleton TX 75002'];
const misread = t => t.replace(/[A-Za-z]/g, c => rnd.chance(.02) ? rnd.pick(['l', 'I', 'o', 'c', 'e', 'rn', '']) : c);
const screen = () => {
  const h = rnd.between(14, 60), L = [], put = (t, x, y, tall = h) => { if (!t) return; let at = x; const ws = t.split(' ').map(w => { const wide = w.length * tall * .55, o = [at, at + wide, w]; at += wide + tall * .32; return o; }); L.push({ t, x0: x, y0: y + rnd.between(-1, 1), x1: at - tall * .32, y1: y + tall + rnd.between(-1, 1), c: 90, ws }); return at; };
  const left = rnd.between(10, 60), right = left + h * rnd.between(18, 40), lost = p => rnd.chance(p), row = h * rnd.pick([1.4, 1.6, 2]); let y = rnd.between(10, 80), z = y;
  const label = (t, x, v) => { if (lost(.08)) return; put(misread(t), x, v); };
  if (!lost(.1)) put(rnd.pick(['9:41', 'Dashboard', 'DASHBOARD', 'Job 12345678']), left, y); y += row * 2; z = y + (lost(.5) ? 0 : row * 9);
  label(rnd.pick(['LOCATION / BILL TO', 'Location / Bill To', 'LOCATION/BILL TO']), left, y); y += row; put(misread(rnd.pick(NAMES)), left + rnd.between(-4, 8), y); y += row;
  if (!lost(.5)) { put(rnd.pick(['Ask Atlas', 'Contact details']), left, y); y += row; }
  y += row * rnd.between(0, 3); label('SCHEDULED', left, y); label('JOB#', left + h * 9, y); y += row; put('Mon Jan 5, 8:00 AM', left, y); put(String(rnd.between(1e7, 9e7)), left + h * 11, y); y += row * 1.5;
  for (const [t, v] of [['Type:', rnd.pick(['No Cool', 'Service', 'Maintenance'])], ['Business Unit:', 'HVAC Service'], ['Job summary:', some(rnd.between(2, 9), WORDS)], ['Issue:', some(rnd.between(1, 4), WORDS)], ['No. of System(s):', '2'], ['Age:', '12'], ['Special Instruc:', some(3, WORDS)]]) {
    if (lost(.12)) continue; const how = rnd.between(0, 2), n = misread(t); // behind it, beside it, or going on under it
    if (how === 0) put(n + ' ' + v, left, y); else { const e = put(n, left, y); put(v, how === 1 ? right : e, y); if (rnd.chance(.4)) { y += row * .95; put(some(rnd.between(2, 6), WORDS), how === 1 ? right : e, y); } } y += row * rnd.pick([1, 1, 1.4]);
  }
  const x = lost(.5) ? left : right + h * 12; if (x === left) z = y + row; label('Address', x, z); z += row;
  const pin = rnd.pick(['', '', 'Q', '©', '9', '@']), s = rnd.pick(STREETS); if (pin) { put(pin + ' ' + s, x - h * .9, z); } else put(s, x, z); z += row; if (!lost(.2)) put(misread(rnd.pick(TOWNS)), x, z); z += row;
  label(rnd.pick(['TAX ZONE', 'Tax Zone']), x, z); z += row; put('Sample County', x, z); z += row; label('Calculate Distance and Drive Time', x, z); if (rnd.chance(.4)) put('Arrival Window 8 to 12', left, y + row * 12); if (rnd.chance(.3)) put('Less', left, y + row * 13); if (rnd.chance(.3)) put('Pinned notes', x, z + row * 2);
  // a line that comes back in two pieces, and stray marks
  for (const q of L.slice()) if (q.ws.length > 2 && rnd.chance(.08)) { const k = rnd.between(1, q.ws.length - 1), b = q.ws.slice(k); L.push({ ...q, t: b.map(w => w[2]).join(' '), x0: b[0][0], ws: b }); q.ws = q.ws.slice(0, k); q.t = q.ws.map(w => w[2]).join(' '); q.x1 = q.ws[k - 1][1]; } else if (rnd.chance(.03)) L.push({ t: rnd.pick(['|', '•', '—', 'x']), x0: q.x1 + 90, y0: q.y0, x1: q.x1 + 99, y1: q.y1 });
  if (rnd.chance(.1)) for (const q of L) delete q.ws;
  return L.sort(() => rnd.between(0, 1) - .5);
};
let guessed = 0, picked = 0, other = 0, counts = {}; const ROUNDS = 2500;
// Where the live app and this one may differ: a line that goes on in the next ones. was and now: the lines each of them takes, q: this app's lines.
// Here every line comes once. One that's new here goes on right below another one. One that isn't here has a label of its own beside it, or it
// stands neither under the start of the line it was taken for, nor under the first word behind that one's label, or there's a gap above it
const uniq = l => [...new Set(l)].sort((x, y) => x - y), wrapped = (q, was, now) => {
  const a = uniq(was), more = now.filter(i => !a.includes(i)), less = a.filter(i => !now.includes(i)), near = (i, j) => q[j].y0 < q[i].y0 && q[i].y0 - q[j].y1 <= .9 * Math.max(q[i].h, q[j].h) * 1.6 && q[i].x0 >= q[j].x0 - 24 * q[j].h, starts = v => { const k = v.ws ? v.ws.findIndex(w => /:$/.test(w[2])) : -1; return [v.x0, ...(k >= 0 && v.ws[k + 1] ? [v.ws[k + 1][0]] : v.an && v.an.rest ? [v.x0 + 9 * v.h] : [])]; };
  return (was.length > a.length || more.length > 0 || less.length > 0) && now.length === uniq(now).length && more.every(i => !q[i].an && now.some(j => near(i, j))) && less.every(i => q.some(l => l.an && l.x1 < q[i].x0 && Math.abs(l.cy - q[i].cy) < l.h) || now.some(j => q[j].y0 < q[i].y0 && starts(q[j]).every(x => Math.abs(q[i].x0 - x) > .9 * q[j].h)) || now.every(j => q[i].y0 < q[j].y0 || q[i].y0 - q[j].y1 > .8 * q[j].h));
};
const run = (a, place) => { const v = live.callRun(a, 'callR', place); return v ? v.src : []; };
// the place of some lines: the same, or a shorter one that gives this app the same lines, once
const places = (a, b, src) => { const p = live.callRuleOf(a, src), q = J.place(b, src); if (p === q) return; if (!q.split('+').every(x => p.split('+').includes(x)) || !(run(a, p).length > uniq(run(a, p)).length || run(a, p).length > src.length || run(a, q).length > src.length)) same('their place', p, q, src); else other++; };
for (let i = 0; i < ROUNDS; i++) {
  if (i % 40 === 0) { counts = {}; delete box['runout-call-rules']; }
  const raw = screen(), a = live.callPrep(JSON.parse(JSON.stringify(raw))), b = J.lines(JSON.parse(JSON.stringify(raw))), line = q => [q.t, q.x0, q.y0, q.x1, q.y1, q.h, q.cy, q.i, q.an ? [q.an.a ? q.an.a.id : q.an.id, q.an.rest] : null];
  same('the lines', a.map(line), b.map(line)); if (a.length !== b.length) continue;
  same('is it a job screen', new Set(a.filter(q => q.an && live.CALL_CORE.includes(q.an.a.id)).map(q => q.an.a.id)).size >= 3, J.known(b));
  const g = live.callGuess(a), o = J.guess(b, counts); live.CV.L = a; live.CV.f = {}; const used = {};
  for (const f of J.FIELDS) {
    const x = g[KEY[f]], y = o[f]; if (x && y && /\.r0/.test(y.place) && wrapped(b, x.src, y.src)) { other++; same('the place it guessed from', x.rule, y.place); } else same('a guess for ' + f, x && [x.v, x.src, x.rule], y && [y.v, y.src, y.place]); if (y) guessed++;
    // the technician takes the guess, or picks one or two lines
    let src = y ? y.src : null, v = y ? y.v : ''; if (!y || rnd.chance(.25)) { src = [...new Set(Array.from({ length: rnd.between(1, 2) }, () => rnd.between(0, b.length - 1)))].sort((p, q) => p - q); v = J.value(f, src.map(j => J.said(b[j]))); picked++; same('the words of the lines picked for ' + f, live.callTidyVal(KEY[f], src.map(j => live.callLineVal(a[j]))), v); places(a, b, src); }
    live.CV.f[KEY[f]] = { v, src }; used[f] = v ? src : null;
  }
  const longer = J.FIELDS.some(f => used[f] && live.callRuleOf(a, used[f]) !== J.place(b, used[f])); live.callLearn(); counts = J.learn(counts, b, used) || counts;
  if (longer) box['runout-call-rules'] = JSON.stringify(Object.fromEntries(J.FIELDS.map(f => [KEY[f], counts[f] || {}]))); // from here on both know the same places
  const R = live.callRules(), entries = m => Object.entries(m || {});
  for (const f of J.FIELDS) same('what it learned for ' + f, entries(R[KEY[f]]), entries(counts[f]));
  for (const t of [rnd.pick(NAMES), rnd.pick(STREETS), rnd.pick(TOWNS), 'TAX ZONE 5', '• 12 Sample St Tax Zone', 'A 12 Sample St', '<b>hi</b>', some(60, WORDS)]) for (const f of J.FIELDS) same('the words for ' + f, live.callTidyVal(KEY[f], [t, 'x']), J.value(f, [t, 'x']));
}
// what there is to pick from: every line once, and never a label alone
for (let i = 0; i < 400; i++) { const L = J.lines(screen()), P = J.pieces(L), src = P.flatMap(p => p.src); same('a line offered twice', src.length, new Set(src).size); same('a line that is missing', [], L.filter(q => !q.an && !src.includes(q.i)).map(q => q.t)); if (P.some(p => !p.t.trim())) same('an empty piece', 0, 1); const g = J.guess(L, {}); for (const f of J.FIELDS) if (g[f]) same('the guess for ' + f + ', put together from the pieces', g[f].v, J.value(f, P.filter(p => p.src.some(i => g[f].src.includes(i))).map(p => p.t)), [g[f].src, P.map(p => p.src)]); }
console.log(`${ROUNDS.toLocaleString('en-US')} made-up job screens: ${guessed.toLocaleString('en-US')} guesses and ${picked.toLocaleString('en-US')} picks, with what they teach, against the live app. ${other.toLocaleString('en-US')} times a line that goes on in the next ones came out whole, and once, where it didn't there.`);

// ---- the quick choices
const FITS = {
  'No cooling': ['No cooling', 'NO COOL', 'AC not cooling', 'A/C is not cooling upstairs', 'Unit not cooling properly', 'System isn’t cooling', "AC won't cool", 'No AC', 'No A/C', 'no a.c.', 'AC is out', 'A/C went out last night', 'AC not working', 'AC unit is not working', 'Air conditioner not working', 'Air conditioning is out', 'AC blowing warm air', 'Blowing hot air', 'warm air coming out of the vents', 'not blowing cold air', 'AC down', 'AC upstairs not working', 'No cooling, upstairs', 'Customer states the unit upstairs is not cooling, set at 72 and it is 80', 'No cooling · No cool', 'heat pump not cooling', 'stopped cooling', 'house AC quit', 'AC won’t turn on', 'AC doesn’t work'],
  'No heat': ['No heat', 'NO HEAT', 'Heater not working', 'Heat is not working', 'heater is out', 'Furnace not working', 'furnace won’t come on', 'not heating', 'No heat downstairs', 'heater blowing cold air', 'Heat went out', 'no warm air', 'furnace is blowing cold', 'not blowing hot air', 'furnace not heating', 'AC heat not working'],
  'Water leak': ['Water leak', 'WATER LEAK', 'Leaking water', 'AC leaking water', 'water leaking from the ceiling', 'Water dripping from the unit', 'Unit is dripping from the ceiling', 'drain line clogged', 'Clogged drain line', 'drain pan is full', 'water in the pan', 'condensate line backed up', 'ceiling leak', 'water damage from AC'],
  Maintenance: ['Maintenance', 'Tune-up', 'tune up', 'AC Tuneup', 'Spring tune up', 'seasonal maintenance', 'Fall heating check', 'annual service', 'Heating check-up', 'Preventative maintenance visit', '2 system maintenance'],
  '': ['', 'Noise outside', 'AC making a loud noise', 'Second opinion on a quote', 'No cooling and water leaking from the ceiling', 'Tune-up, not cooling well', 'no heat and no AC', 'not cooling or heating', 'refrigerant leak', 'freon leak', 'AC is leaking', 'leaking out of the unit', 'thermostat not working', 'heat pump not working', 'Upstairs never gets below 78', 'Install new system', 'Estimate for a new AC', 'No air', 'Smells like something is burning', 'Duct cleaning', 'AC runs all day', 'out of town until Friday', 'heat works, AC does not', 'install a drain pan']
};
let reasons = 0; for (const [want, list] of Object.entries(FITS)) for (const t of list) { reasons++; same(`the quick choice for "${t}"`, want, J.choice(t)); }
console.log(`${reasons} reasons: each one the quick choice it clearly is, or the screen's own words.`);

// ---- heating or cooling: the reason decides it when it's clear, and else the month does
const SIDES = {
  heat: [...FITS['No heat'], 'Fall heating check', 'Heating check-up', 'Furnace tune-up', 'furnace making noise', 'Furnace short cycling', 'Pilot light keeps going out', 'Ignitor glows, no flame', 'burner won’t stay lit', 'Emergency heat stays on', 'heat pump not heating', 'Heat pump, no heat', 'heater smells'],
  cool: [...FITS['No cooling'], 'AC Tuneup', 'AC making a loud noise', 'Estimate for a new AC', 'AC leaking water', 'AC is leaking', 'AC runs all day', 'A/C freezing up', 'a.c. short cycling', 'Air conditioner check', 'heat pump won’t cool', 'cooling check', 'Tune-up, not cooling well', 'No cooling and water leaking from the ceiling'],
  '': ['', 'Maintenance', 'Tune-up', 'Water leak', 'Water leaking from the furnace', 'Heat pump making noise', 'heat pump not working', 'Water heater leaking', 'no heat and no AC', 'not cooling or heating', 'heat works, AC does not', 'Noise outside', 'Estimate', 'Place is hot', 'Black dust on the vents', 'Acme Building', 'Machine room', 'refrigerant leak']
};
let sides = 0; for (const [want, list] of Object.entries(SIDES)) for (const t of list) { sides++; same(`the side for "${t}"`, want, J.side(t)); }
const K = T.app(...T.RULES, 'js/words.js', 'js/plate.js', 'js/checks.js', 'js/answers.js', 'js/call.js', 'js/rules/job.js').call;
for (let m = 0; m < 12; m++) for (const [why, want] of [['', m < 3 || m > 9 ? 'heat' : 'cool'], ['Something else', m < 3 || m > 9 ? 'heat' : 'cool'], ['No heat', 'heat'], ['No cooling', 'cool'], ['Furnace noise', 'heat']]) for (const day of [1, 28]) { const now = new Date(2026, m, day); same(`the side in month ${m + 1} for "${why}"`, want, K.side({ why }, now)); for (const tapped of ['heat', 'cool']) same('the side that was tapped', tapped, K.side({ why, side: tapped }, now)); }
console.log(`${sides} reasons open on the right side, and the rest go by the month. What was tapped leads over both.`);

// ---- a name off a picture never starts with a small l. Each one as the reader gives it, and what it has to become. The made-up ones were read off pictures
const PEOPLE = [['lan Sample', 'Ian Sample'], ['Sample, lan', 'Sample, Ian'], ['lan', 'Ian'], ['|an Sample', 'Ian Sample'], ['llene Example', 'Ilene Example'], ['lliana Test', 'Iliana Test'], ['lona Sample', 'Iona Sample'], ['lke Test', 'Ike Test'], ['Paula lacono', 'Paula Iacono'], ['lnterstate Sample Co', 'Interstate Sample Co'],
  ['lAN SAMPLE', 'IAN SAMPLE'], ['lan & lris Sample', 'Ian & Iris Sample'], ['John (lan) Sample', 'John (Ian) Sample'], ['John | Sample', 'John I Sample'], ['Sample, John |', 'Sample, John I'], ['John Sample ll', 'John Sample II'], ['John Sample lI', 'John Sample II'], ['John Sample lll', 'John Sample III'], ['John Sample lil', 'John Sample III'], ['Sample lll, John', 'Sample III, John'], ['John Sample lV', 'John Sample IV'],
  ['Pat Mclntyre', 'Pat McIntyre'], ['Pat Mcllroy', 'Pat McIlroy'], ['Test-lbarra, Al', 'Test-Ibarra, Al'], ['lan sample', 'Ian sample'], ['lris sample', 'Iris sample'],
  // a true l, and the small words of a name
  ['larry sample', 'Larry sample'], ['lloyd example', 'Lloyd example'], ['lisa Example', 'Lisa Example'], ['la Rosa, Test', 'La Rosa, Test'], ['lawn care plus', 'Lawn care plus'], ...['Maria de la Sample', 'Juan de los Tests', 'Johnson law office', 'Mary-lynn Test', 'Jean-luc Test', 'Pat Mclean', 'Al Little', 'Lan Test', 'Kim Il Test', 'Bruce Li', 'Larry Sample', 'Test Customer', '123 Main ln', ''].map(t => [t, t])];
for (const [t, want] of PEOPLE) { same(`the name "${t}"`, want, J.person(t)); same(`the name "${want}", once more`, want, J.person(want)); }
console.log(`${PEOPLE.length} names off a picture: a capital I that was read as a small l is an I again, and every other name stays as it is.`);
if (bad.length) { console.log(`\n${bad.length} DIFFERENT (the live app's first). The first ones:`); bad.slice(0, 10).forEach(x => console.log(JSON.stringify(x).slice(0, 900))); process.exit(1); }
console.log('Every one the same.');
