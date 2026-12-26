// Does this app read a typed model and serial number like the live app does?   node app/tests/plates.js
const fs = require('fs'), path = require('path'), vm = require('vm'), T = require('./load'), rnd = T.random(17);
const read = f => T.read(path.join(T.LIVE, f));
const live = new Function('const S={uBrandX:""};' + read('src/equipment/04-brand-and-serial.js') + read('src/equipment/05-model-patterns.js') + ';return {modelInfo,serialDate,modelSpan}')();
const window = {}, ctx = vm.createContext({ window, console, Date, Map });
let ours = null; ctx.RCLabel = window.RCLabel = { setup: k => { ours = k; } };
for (const f of ['../js/nomen.js', 'js/rules/pt.js', 'js/plate.js', 'js/models.js', 'js/reader.js']) vm.runInContext(read('app/' + f), ctx, { filename: f });
const P = window.RC.plate, bad = [];

// every model written in the live app's own notes, and each with its digits and letters shuffled a little
const src = read('src/equipment/05-model-patterns.js'), models = [...new Set(src.slice(src.indexOf('const MP'), src.indexOf('const KINDN')).match(/\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9]{4,}(?:-[A-Z0-9]+)*\b/g))];
const all = [...models], AB = 'ABCDEFGHKLMNPQRSTUVWXYZ', sizes = ['18', '24', '30', '36', '42', '48', '60'];
for (let i = 0; i < 20000; i++) all.push(rnd.pick(models).replace(/./g, c => !rnd.chance(.12) ? c : /\d/.test(c) ? String(rnd.between(0, 9)) : /[A-Z]/.test(c) ? rnd.pick(AB.split('')) : c).replace(/36/, rnd.pick(sizes)));
for (const m of all) for (const place of ['out', 'in']) {
  const a = live.modelInfo(m, place === 'out' ? 'O' : 'I'), b = P.read({ model: m }, place);
  if (!a || a.generic && b.kind) continue; // a family this app knows, where the live app only saw size digits
  const f = a.kind === 'furnace', want = [a.brand, a.kind, f ? undefined : a.tons, a.refr, a.stages, a.afue, a.eff, a.kbtu, !!a.generic], got = [a.brand ? b.brand : '', a.kind ? b.kind : '', b.tons, b.refr, b.stages, b.afue, b.eff, b.kbtu, !!b.sizeOnly];
  if (JSON.stringify(want) !== JSON.stringify(got)) bad.push([m, place, want, got]);
}
let years = 0;
for (const brand of ['lennox', 'carrier', 'bryant', 'payne', 'trane', 'amstd', 'goodman', 'amana', 'daikin', 'rheem', 'ruud', 'york']) for (let i = 0; i < 4000; i++) {
  const n = k => Array.from({ length: k }, () => rnd.between(0, 9)).join(''), L = () => rnd.pick(AB.split('')), s = rnd.pick([() => n(4) + L() + n(5), () => n(9), () => n(10), () => L() + n(8), () => n(4) + L() + n(4), () => '21' + n(2) + L() + n(5)])();
  const a = live.serialDate(brand, s), b = P.year(brand, s); if (a) years++; if ((a ? a.y : 0) !== b) bad.push([brand, s, a, b]);
}
// what tells TXV from piston, and only when a maker's chart or the line card says so
const meters = { 'CBX32MV-036-230-6-01': 'txv', 'CBX32MV-036-230-2-01': 'piston', 'CAPF3636B6': 'piston', 'CAPT3636B4': 'txv', '5MXCB003AS3': 'piston', 'C33-36B-2F': '', 'CX35-36B-6F': 'txv' };
for (const m in meters) { const r = P.read({ model: m }, 'coil'); if (r.meter !== meters[m]) bad.push([m, 'metering device', meters[m], r.meter]); }
// what the plate reader is told: the same as the live app tells it (its own set-up, run as it is)
const box = {}; vm.createContext(box); vm.runInContext(read('js/specs.js'), box);
const theirs = (() => { let k = null; new Function('RCLabel', 'RC_SPECS', 'window', 'const S={uBrandX:""},SPX=()=>RC_SPECS;' + ['equipment/01-family-table', 'equipment/04-brand-and-serial', 'equipment/05-model-patterns'].map(f => read(`src/${f}.js`)).join('\n') + `;const eqNz=p=>p.replace(/[^A-Z0-9]/g,''),spNz=s=>String(s).toUpperCase().replace(/[^A-Z0-9*]/g,'');` + read('src/label/13-reader-setup.js'))({ setup: x => { k = x; } }, box.RC_SPECS, { RCLabel: 1 }); return k; })();
const told = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(['the reader is told something else', what, a, b]); };
const list = k => k.prefixes.map(p => `${p.b} ${p.kind} ${p.p}`); told('families', list(theirs), list(ours));
const known = [...new Set(box.RC_SPECS.P.flatMap(d => d[3]).map(m => m.toUpperCase().replace(/[^A-Z0-9*]/g, '')))].sort(); told('whole model numbers', known, window.RC.models.trim().split(/\s+/));
const spare = read('app/js/models.js').replace(/^\/\/.*$/gm, '').replace(window.RC.models, '').replace(/\s/g, ''); if (spare !== '(RC=>{RC.models=``;})(window.RC=window.RC||{});') bad.push(['js/models.js holds more than model numbers', spare]);
for (const m of [...all, ...known]) { const q = m.replace(/[^A-Z0-9]/g, ''), a = theirs.modelInfo(q), b = ours.modelInfo(q); told(q, a && [a.brand || '', a.kind || '', theirs.span(q), theirs.exact(q)], b && [b.brand || '', b.kind || '', ours.span(q), ours.exact(q)]); }
for (const t of ['AMERICAN STANDARD', 'Lennox Industries', 'CARRIER', 'TRANE', 'Goodman Mfg', 'AMANA', 'RHEEM', 'RUUD', 'BRYANT', 'PAYNE', 'YORK', 'DAIKIN', 'HEIL', 'TEMPSTAR', 'Nobody', '', 'R-410A']) told(t, theirs.brandKey(t), ours.brandKey(t));
for (const brand of ['lennox', 'carrier', 'trane', 'goodman', 'rheem', 'york', 'heil', 'tempstar', '']) for (let i = 0; i < 500; i++) { const s = rnd.pick(['5819C04512', '19204KX23F', '1808123456', 'W341912345', '3215E12345']).replace(/\d/g, c => rnd.chance(.4) ? String(rnd.between(0, 9)) : c), a = theirs.serialYear(brand, s), b = ours.serialYear(brand, s); told(brand + ' ' + s, a && a.y || 0, b && b.y || 0); }
console.log(`The plate reader is told the same as in the live app: ${ours.prefixes.length} families, ${known.length.toLocaleString('en-US')} whole model numbers, the patterns, the serial rules and the brand words.`);
console.log(`${all.length.toLocaleString('en-US')} models on two pages, ${years.toLocaleString('en-US')} serials with a year, ${Object.keys(meters).length} metering devices.`);
for (const u of [{ kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5819X00001' }, { kind: 'hp', model: '5TWR5036A1000A', serial: '24101ABCDE' }, { kind: 'furnace', model: 'ML180UH070P36B', serial: '' }, { kind: 'ah', model: 'CBA25UHV-036' }, { kind: 'coil', model: 'CX35-48C-6F' }, { kind: 'coil', model: 'CAPF3642C6' }, { kind: 'ac', model: 'Sample XX16-048' }]) console.log('  ' + P.line(u) + '   |   ' + P.says(u));
if (bad.length) { console.log(`\n${bad.length} DIFFERENT. The first ones:`); bad.slice(0, 12).forEach(b => console.log(JSON.stringify(b))); process.exit(1); }
console.log('Every one the same.');
