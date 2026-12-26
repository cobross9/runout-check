// Loads this app's files, and the live app's own rules, outside a browser. For Claude's checks only; no part of the app.
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..'), LIVE = path.join(APP, '..');
const read = file => fs.readFileSync(file, 'utf8');
exports.APP = APP; exports.LIVE = LIVE; exports.read = read;

// This app: runs the files given (paths inside app/) and hands back RC
exports.app = (...files) => {
  const window = {}, ctx = vm.createContext({ window, console, setTimeout, clearTimeout, Date, URL, crypto, TextEncoder, TextDecoder, Blob, File });
  window.window = window;
  for (const f of files) vm.runInContext(read(path.join(APP, f)), ctx, { filename: 'app/' + f });
  return ctx.window.RC;
};
exports.RULES = ['pt', 'cooling', 'heating', 'capacitor', 'gas', 'airflow', 'zones', 'split', 'air', 'furnace', 'strips'].map(n => `js/rules/${n}.js`);

// The live app: its rules exactly as they are in src/, with stand-ins for the page they draw on
exports.live = () => {
  const start = read(path.join(LIVE, 'src/state/01-starting-values.js')), a = start.indexOf('const S={'), b = start.indexOf('\nconst S_INIT');
  const S0 = vm.runInNewContext('(' + start.slice(a + 8, b).replace(/;\s*(\/\*[\s\S]*\*\/)?\s*$/, '') + ')', {});
  const els = {}, $ = id => els[id] || (els[id] = { style: {}, textContent: '', innerHTML: '', value: '', className: '', classList: { add() {}, remove() {}, toggle() {} } });
  const fmt = (n, d = 0) => Number.isFinite(n) ? n.toFixed(d) : '—', S = JSON.parse(JSON.stringify(S0)), none = () => {};
  const src = ['diagnose/01-pressure-tables.js', 'diagnose/02-readings.js', 'system/02-screen.js'].map(f => read(path.join(LIVE, 'src', f))).join('\n');
  const f = new Function('S', '$', 'document', 'fmt', 'drawGauges', 'renderComm', 'renderPT', 'drawPmap', src + '\nreturn {renderDiag,renderCapTest,renderGas,renderSystem,satT,satP,satM,satPM,satNow,PTD}')(S, $, { activeElement: null }, fmt, none, none, none, none);
  const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), KIND = { good: 'normal', warn: 'check', bad: 'fault' };
  const cards = h => [...h.matchAll(/<div class="cause (\w+)"><h3>(.*?)<\/h3><p>(.*?)<\/p>(?:<ul>(.*?)<\/ul>)?<\/div>/g)].map(m => ({ kind: KIND[m[1]], name: plain(m[2]), why: plain(m[3]), look: m[4] ? [...m[4].matchAll(/<li>(.*?)<\/li>/g)].map(x => plain(x[1])) : [] }));
  const set = o => { for (const k in S) delete S[k]; Object.assign(S, JSON.parse(JSON.stringify(S0)), o); for (const k in els) els[k].innerHTML = els[k].textContent = ''; };
  return {
    f, S, S0,
    pressures(o) {
      set(o); f.renderDiag();
      const rows = [...els.dNums.innerHTML.matchAll(/<tr><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)].map(m => [plain(m[1]), plain(m[2])]);
      return { kind: { Normal: 'normal', Check: 'check', Fault: 'fault', Waiting: 'waiting' }[els.dPill.textContent], pattern: els.dPattern.textContent, cards: cards(els.dDiag.innerHTML), rows };
    },
    capacitor(o) { set(o); f.renderCapTest(); return cards(els.capOut.innerHTML)[0] || null; },
    gas(o) { set(o); f.renderGas(); return cards(els.gasOut.innerHTML); },
    system(o) { set(o); f.renderSystem(); return cards(els.sDiag.innerHTML); }
  };
};

// The same random numbers every time, so a run can be repeated
exports.random = seed => { let s = seed >>> 0; const next = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const r = next; r.between = (a, b, d = 0) => +(a + (b - a) * next()).toFixed(d); r.pick = list => list[Math.floor(next() * list.length)]; r.chance = p => next() < p; return r; };

// A version that was published before: its files as they are in that commit. was('5fa17a8').app('js/…') hands back its RC, and .house its made-up calls
exports.was = commit => {
  const show = f => require('child_process').execFileSync('git', ['show', `${commit}:app/${f}`], { cwd: LIVE, encoding: 'utf8', maxBuffer: 3e7 });
  const app = (...files) => { const window = {}, ctx = vm.createContext({ window, console, setTimeout, clearTimeout, Date, URL, crypto, TextEncoder, TextDecoder, Blob, File }); window.window = window; for (const f of files) vm.runInContext(show(f), ctx, { filename: commit + ':' + f }); return ctx.window.RC; };
  const load = f => { const m = { exports: {} }; new Function('exports', 'require', '__dirname', show(f))(m.exports, x => x === './load' ? T : x === './house' ? load('tests/house.js') : require(x), __dirname); return m.exports; }, T = load('tests/load.js');
  return { app, RULES: T.RULES, house: load('tests/house.js') };
};
