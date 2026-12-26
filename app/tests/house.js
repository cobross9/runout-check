// Made-up calls for the checks of sending and opening: every change that can be made to a call, one at a time and picked at random, done the
// way the pages do it. For Claude's checks only; no part of the app.
//   const RC = T.app(...FILES), H = house(RC, T.random(1)); const c = H.call(M, 40)
const T = require('./load');
exports.FILES = [...T.RULES, 'js/rules/job.js', 'js/words.js', 'js/plate.js', 'js/models.js', 'js/checks.js', 'js/answers.js', 'js/call.js'];
const NAMES = ['Test Customer', 'Sample Person', 'Zoë O’Sample', 'Ana Muñoz-Test', '', 'Łukasz Próba', '测试 Customer', 'Test (Two) \\ Customer', 'A. Very Long Sample Name With A Lot Of Words In It'], STREETS = ['123 Sample St', '456 Sample Ave, Unit 7', '', '9 Test | Pipe Rd', '77 Sample Blvd, Sampleville'];
const WHYS = ['No cooling', 'No heat', 'Water leak', 'Maintenance', '', 'It’s loud at night 🙂', 'Says "it smells"'], OWN = ['Worn out part', 'It’s done: | needs a new one', 'Loose <b>wire</b>', 'Bad “cap”'], READS = ['We found this part worn out.', 'It works,\nbut not for long.', ''], RECS = ['New capacitor', 'Hard start kit', 'New filter', 'My own fix | special: one', ''];
const MODELS = { ac: ['EL16XC1-048', 'XX14-036', '24ACC636A003'], hp: ['ML14XP1-036', '25HCC536A003'], furnace: ['ML180UH090P48C', '58STA090'], ah: ['CBA25UHV-036', 'TEM4A0B36S31SA'], coil: ['CAPF3636B6', 'CX35-48'] };
exports.house = (RC, r) => {
  const C = RC.checks, W = RC.words, K = RC.call, PARTS = Object.keys(W.PARTS), hex = n => Array.from({ length: n }, () => Math.floor(r() * 36).toString(36)).join('');
  const system = c => c.sys[Math.floor(r() * c.sys.length)], lines = c => c.os.flatMap(o => o.it.map(l => ({ o, l })));
  const DO = {
    customer: c => { for (const [f, list] of [['name', NAMES], ['addr', STREETS], ['why', WHYS]]) if (r.chance(.5)) c[f] = r.pick(list); },
    unit: c => { const s = system(c), kind = r.pick(Object.keys(MODELS)), place = RC.plate.PLACE[kind]; if (kind === 'ah') delete s.units.coil; if (place === 'coil' && (s.units.in || {}).kind === 'ah') delete s.units.in; const out = place === 'out'; s.units[place] = { kind, model: r.pick(MODELS[kind]), serial: r.chance(.7) ? '58' + hex(8).toUpperCase() : '', rla: out && r.chance(.6) ? String(r.between(8, 25, 1)) : '', lra: out && r.chance(.6) ? String(r.between(60, 150)) : '', ...(r.chance(.2) ? { brand: 'lennox' } : {}), ...(out && r.chance(.3) ? { refr: '410' } : {}) }; },
    serial: c => { const s = system(c), p = r.pick(Object.keys(s.units).length ? Object.keys(s.units) : ['']); if (p) s.units[p] = { ...s.units[p], serial: hex(9).toUpperCase() }; },
    unitOff: c => { const s = system(c), p = r.pick(Object.keys(s.units).length ? Object.keys(s.units) : ['']); if (p) delete s.units[p]; },
    another: c => { if (c.sys.length < 3 && Object.keys(c.sys[c.sys.length - 1].units).length) { c.sys.push(K.system()); c.at = c.sys.length - 1; } },
    look: c => { c.at = Math.floor(r() * c.sys.length); },
    reading: c => { const s = system(c), id = r.pick(C.ORDER.filter(x => C.fits(s, x))); for (const f of C.flow(s, id)) if (r.chance(.8)) DO.number(s, id, f); else C.put(s, id, f, undefined); if (id === 'split') C.toRise(s); },
    oneNumber: c => { const s = system(c), id = r.pick(C.ORDER.filter(x => C.fits(s, x))), f = r.pick(C.flow(s, id)); DO.number(s, id, f); },
    noNumber: c => { const s = system(c), id = r.pick(C.taken(s).length ? C.taken(s) : ['']); if (id) C.put(s, id, r.pick(C.flow(s, id)), ''); },
    // the switch on What are you checking?, a number only See the numbers has, and Take this reading out
    side: c => { c.side = r.pick(['cool', 'heat']); },
    shownNumber: c => { const s = system(c), id = r.pick(C.taken(s).filter(x => /^(air|press)$/.test(x)).concat('')); if (id) DO.number(s, id, id === 'air' ? 'rated' : 'onPlate'); },
    takeOut: c => { const s = system(c), id = r.pick(C.taken(s).concat('')); if (id) { C.takeOut(s, id); const of = C.CAPS[id] ? id : id === 'comp' ? 'amps' : ''; if (of) c.photos = c.photos.filter(p => p.s !== c.sys.indexOf(s) || p.of !== of); } },
    mark: c => { const s = system(c), p = r.pick(PARTS), how = r.pick(['Good', 'Needs attention', 'Missing']); if (s.marks[p] === how) delete s.marks[p]; else s.marks[p] = how; delete s.left['p:' + p]; },
    leave: (c, M) => { const L = K.found(c, M); if (L.length) { const x = r.pick(L); for (const k of [x.k, ...x.checks, ...x.also]) c.sys[x.si].left[k] = 1; } },
    fix: (c, M) => { const L = K.found(c, M); if (!L.length) return; const x = r.pick(L), s = c.sys[x.si], now = { ...(s.fixes[x.k] || {}) }, how = r.pick(['cause', 'words', 'rec']); if (how === 'cause' && x.others.length) s.fixes[x.k] = { id: r.pick(x.others) }; else if (how === 'words') s.fixes[x.k] = { ...now, name: r.pick(OWN), reads: r.pick(READS) }; else if (!x.open) s.fixes[x.k] = { ...now, rec: r.pick([...x.recs, ...RECS]) }; },
    price: c => { const L = lines(c); if (!L.length) return; const { l } = r.pick(L), v = r.chance(.9) ? String(r.between(80, 1500)) : ''; for (const { l: m } of L) if (m.n === l.n && (m.s === l.s || v && !m.p)) { m.p = v; m.typed = 1; } if (v) c.touched = true; },
    cutLine: (c, M) => { const L = lines(c); if (L.length) { const { o, l } = r.pick(L); K.cutLine(c, o, o.it.indexOf(l), M); } },
    // from the window: what's recommended (which puts a problem's line back), or one of the usual extras
    addLine: (c, M) => { const o = r.pick(c.os), x = r.chance(.4) && r.pick(K.problems(c, M).filter(y => y.rec).concat(null)), n = x ? x.rec : r.pick([...W.ADDS, ...RECS.filter(Boolean)]), s = x ? x.si : Math.floor(r() * c.sys.length); if (o.it.some(l => l.n === n && l.s === s)) return; K.addLine(c, o, { n, p: K.know(c, M).price[n] || '', k: x ? x.key : '', s }); },
    lineWords: c => { const L = lines(c); if (!L.length) return; const { l } = r.pick(L), k = r.pick(['is', 'does']), t = r.pick(READS) || 'New words.'; c.touched = true; for (const { l: m } of L) if (m.n === l.n && m.s === l.s) m[k] = t; },
    anotherOption: c => { if (c.os.length > 5) return; const o = r.pick(c.os); c.touched = true; c.os.splice(c.os.indexOf(o) + 1, 0, { ...JSON.parse(JSON.stringify(o)), id: 'o' + hex(8) }); },
    cutOption: c => { const o = c.os.find(x => c.os.filter(y => y.t === x.t).length > 1); if (o) { c.touched = true; c.os = c.os.filter(x => x !== o); } },
    ours: c => { c.rec = r.pick(c.os).id; },
    photo: c => { c.photos.push({ id: 'p' + hex(16), s: Math.floor(r() * c.sys.length), of: r.pick(['', 'unit:out', 'cap', 'amps', 'Run capacitor', 'Filter', 'Something else']), t: 1 + Math.max(0, ...c.photos.map(p => p.t)), ...(r.chance(.2) ? { fit: 1 } : {}) }); },
    photoOf: c => { if (c.photos.length) { const p = r.pick(c.photos); p.of = r.pick(['', 'unit:in', 'capf', 'Contactor', 'Attic']); p.t = 1 + Math.max(0, ...c.photos.map(x => x.t)); } },
    photoOut: c => { if (c.photos.length) c.photos = c.photos.filter(p => p !== c.photos[0]); }
  };
  DO.number = (s, id, f) => { const F = C.FIELDS[f]; C.put(s, id, f, F.choices ? r.pick(F.choices)[0] : /Rated$/.test(f) ? r.pick(['5', '35', '45', '7.5']) : F.ol && r.chance(.2) ? 'OL' : String(r.between(...({ flame: [0, 6, 1], ohms: [30, 100], manifold: [2.5, 11, 1], inlet: [3, 14, 1], onPlate: [3.2, 10.5, 1], kit: [5, 20], kitVolts: [200, 245], kitAmps: [0, 90, 1], gasSupply: [60, 140, 1], suction: [90, 160, 1], head: [250, 450, 1], heatSuction: [60, 130, 1], heatHead: [250, 450, 1], outdoor: [70, 110], supplyAir: [50, 70, 1], returnAir: [62, 82, 1], gasReturn: [60, 75, 1], heatReturn: [60, 75, 1], riseFrom: [30, 40], riseTo: [60, 75], wetBulb: [58, 68, 1] }[f] || (/static|pressure drop|setpoint/i.test(F.label) ? [0, 1, 2] : /Measured$/.test(f) ? [3, 50, 1] : [20, 120, 1]))))); };
  const NAMES_OF = Object.keys(DO).filter(k => k !== 'number');
  const change = (c, M, what = r.pick(NAMES_OF)) => { DO[what](c, M); K.settle(c, M); c.changed = Date.now(); return what; };
  // a random start for what a device has learned
  const learned = () => { const M = K.nothing(); for (let i = r.between(0, 6); i > 0; i--) { const id = r.pick(Object.keys(W.PROBLEMS)); if (r.chance(.4)) M.words[id] = { name: r.pick(OWN), reads: r.pick(READS) }; else if (r.chance(.5)) M.rec[id] = r.pick(RECS); else M.price[r.pick([...Object.keys(W.LINES), 'My own fix | special: one'])] = String(r.between(80, 1500)); } return M; };
  const call = (M, n) => { const c = K.fresh(); for (let i = 0; i < n; i++) change(c, M); return c; };
  // the same thing changed on two calls, each in its own way
  const clash = (a, b, Ma, Mb) => {
    const two = [[a, Ma], [b, Mb]], what = r.pick(['customer', 'number', 'number', 'mark', 'unit', 'serial', 'price', 'lineWords', 'fix', 'fix', 'fix', 'line', 'ours']), i = Math.floor(r() * Math.min(a.sys.length, b.sys.length)), A = a.sys[i], B = b.sys[i];
    if (what === 'customer') { const f = r.pick(['name', 'addr', 'why']); for (const [c] of two) c[f] = r.pick(NAMES); }
    if (what === 'number') { const id = r.pick(C.ORDER.filter(x => C.fits(A, x) && C.fits(B, x))), f = r.pick(C.flow(A, id)); for (const [c] of two) if (C.flow(c.sys[i], id).includes(f)) DO.number(c.sys[i], id, f); }
    if (what === 'mark') { const p = r.pick(PARTS); for (const [c] of two) { c.sys[i].marks[p] = r.pick(['Good', 'Needs attention', 'Missing']); delete c.sys[i].left['p:' + p]; } }
    if (what === 'unit') { const kind = r.pick(['ac', 'hp']); for (const [c] of two) c.sys[i].units.out = { kind: r.chance(.8) ? kind : 'ac', model: r.pick(['', ...MODELS[kind]]), serial: r.chance(.5) ? '58' + hex(8).toUpperCase() : '', rla: r.chance(.5) ? String(r.between(8, 25, 1)) : '', lra: '', ...(r.chance(.3) ? { refr: r.pick(['410', '22']) } : {}) }; }
    if (what === 'serial') { const p = r.pick(['out', 'in', 'coil'].filter(x => A.units[x] && B.units[x]).concat('')); if (p) for (const [c] of two) c.sys[i].units[p] = { ...c.sys[i].units[p], [r.pick(['serial', 'serial', 'rla'])]: String(r.between(10, 99)) }; }
    const both = lines(a).map(x => x.l).filter(l => lines(b).some(y => y.l.n === l.n && y.l.s === l.s)), l = both.length ? r.pick(both) : null;
    // typed on both, now and then the very same, and now and then one of them took the line off one of its options just before
    if ((what === 'price' || what === 'lineWords') && l && r.chance(.3)) { const [c, M] = r.pick(two), on = lines(c).filter(x => x.l.n === l.n && x.l.s === l.s); if (on.length > 1) { const x = r.pick(on); K.cutLine(c, x.o, x.o.it.indexOf(x.l), M); } }
    const alike = r.chance(.4); let one = null;
    if (what === 'price' && l) for (const [c] of two) { const v = one = alike && one !== null ? one : r.chance(.9) ? String(r.between(80, 1500)) : ''; for (const { l: m } of lines(c)) if (m.n === l.n && m.s === l.s) { m.p = v; m.typed = 1; } if (v) c.touched = true; }
    if (what === 'lineWords' && l) { const k = r.pick(['is', 'does']); for (const [c] of two) { const t = one = alike && one !== null ? one : r.pick([...READS, 'New words.', 'Other words.']) || 'More words.'; for (const { l: m } of lines(c)) if (m.n === l.n && m.s === l.s) m[k] = t; c.touched = true; } }
    if (what === 'line') { const n = r.pick(W.ADDS), o = r.pick(a.os); for (const [c, M] of two) { const y = c.os.find(z => z.id === o.id), at = y ? y.it.findIndex(z => z.n === n && z.s === i) : -1; if (!y) continue; if (at >= 0) K.cutLine(c, y, at, M); else K.addLine(c, y, { n, p: K.know(c, M).price[n] || '', k: '', s: i }); } }
    if (what === 'ours') for (const [c] of two) c.rec = r.pick(c.os).id;
    if (what === 'fix') { const La = K.found(a, Ma), Lb = K.found(b, Mb), same = La.filter(x => Lb.some(y => y.key === x.key)); if (same.length) { const k = r.pick(same).key, how = r.pick(['cause', 'words', 'rec']); for (const [c, M] of two) { const x = K.found(c, M).find(y => y.key === k), s = c.sys[x.si], now = { ...(s.fixes[x.k] || {}) }; if (how === 'cause' && x.others.length) s.fixes[x.k] = { id: r.pick(x.others) }; else if (how === 'words') s.fixes[x.k] = { ...now, name: r.pick(OWN), reads: r.pick(READS) }; else if (!x.open) s.fixes[x.k] = { ...now, rec: r.pick([...x.recs, ...RECS]) }; } } }
    for (const [c, M] of two) { K.settle(c, M); c.changed = Date.now(); }
    return what;
  };
  return { change, call, learned, clash, DO: NAMES_OF, hex };
};
