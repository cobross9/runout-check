// Checks the files themselves: the version, what's kept for no signal, the names things are saved under, and what must never be in
// here. For Claude's checks only; no part of the app.
//   node app/tests/files.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), APP = path.join(__dirname, '..'), bad = [];
const say = t => bad.push(t), read = f => fs.readFileSync(path.join(APP, f), 'utf8');
const walk = d => fs.readdirSync(path.join(APP, d), { withFileTypes: true }).flatMap(x => x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]), all = walk('').sort();
const html = read('index.html'), sw = read('sw.js'), css = read('css/app.css'), code = all.filter(f => f.startsWith('js/') && f.endsWith('.js'));
// a file without its notes: what the app really says and does
const bare = t => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;,{}()\[\]])\/\/[^\n]*/g, '$1');

// ---- the version is in two places, and FILES in sw.js holds everything the app loads and nothing that isn't there
const v = [sw.match(/const VERSION = (\d+)/)[1], html.match(/name="version" content="(\d+)"/)[1]]; if (v[0] !== v[1]) say(`sw.js says version ${v[0]}, index.html says ${v[1]}`);
const kept = [...sw.match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), live = [...sw.match(/const LIVE = \{([\s\S]*?)\}/)[1].matchAll(/'([^']+)': '/g)].map(m => m[1]);
for (const f of kept) if (f !== './' && !all.includes(f)) say(`sw.js keeps ${f}, which isn't there`);
const used = [...new Set([...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]).concat([...css.matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => m[1]), [...read('manifest.webmanifest').matchAll(/"src": "([^"]+)"/g)].map(m => m[1])))];
for (const f of used) if (!kept.includes(f) && !live.includes(f)) say(`${f} is loaded, but sw.js doesn't keep it`);
for (const f of all.filter(f => /^(js|css|pictures|icons|lib)\//.test(f) && !/\.txt$/.test(f))) if (!kept.includes(f)) say(`${f} isn't in sw.js's list`);
for (const f of live) if (!fs.existsSync(path.join(APP, f))) say(`the live app's ${f} is gone`);
// the plate reader's engine has a cache of its own (READER in sw.js). A changed file in vendor/tesseract needs a new number there, and its fingerprint here
const VENDOR = path.join(APP, '../vendor/tesseract'), ENGINE = { 'rc2-reader-1': 'fc9231d3abed0f64' }, reader = sw.match(/const READER = '([^']+)'/)[1], print = crypto.createHash('sha256');
for (const f of fs.readdirSync(VENDOR).filter(x => !x.startsWith('LICENSE')).sort()) print.update(f).update(fs.readFileSync(path.join(VENDOR, f)));
const now = print.digest('hex').slice(0, 16); if (ENGINE[reader] !== now) say(`vendor/tesseract isn't what ${reader} was made for: raise READER in sw.js and write ${now} here`);
for (const f of ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.js', 'tesseract-core-simd-lstm.wasm', 'tesseract-core-lstm.js', 'tesseract-core-lstm.wasm', 'eng.traineddata.gz']) if (!fs.existsSync(path.join(VENDOR, f))) say(`the plate reader's ${f} is gone`);
for (const m of [...code.map(read).join('\n').matchAll(/'([a-z]+(?:-[a-z]+)+)'/g)].map(m => m[1])) if (/^(capacitor|contactor|filter|duct|gas|air|outdoor|evaporator|supply|float|surge|hard|clamp)-/.test(m) && !kept.includes(`pictures/${m}.webp`) && /-(new|worn|dirty|drier|failing|sealed|furnace|handler|purifier|unit|coil|register|switch|protector|kit|meter)$/.test(m)) say(`no picture called ${m}`);

// ---- what must never be in here
for (const f of ['index.html', 'manifest.webmanifest', 'css/app.css', 'sw.js', ...code]) {
  // the lessons file has the live app's name and kind, so the tool on the laptop reads it. It's a file that goes out, nothing is saved under it
  const t = f === 'js/lessons.js' ? bare(read(f)).replace(/kind: 'runout-lessons'|`runout-lessons-\$/g, '') : bare(read(f)), no = (re, what) => { const m = t.match(re); if (m) say(`${f}: ${what}: ${m[0].slice(0, 60)}`); };
  no(/['"`]runout-/, 'a saved name of the live app'); no(/https?:\/\/(?!www\.w3\.org)[^\s'"`)]+/, 'an address outside'); no(/\bManual [DJ]\b|\bACCA\b|\bASHRAE\b/i, 'a book it can’t name'); no(/70 ?(?:%|percent)|0?\.15 to 0?\.35/, 'a line from Manual D');
  no(/\beval\(|new Function|innerHTML\s*=(?!\s*html\b)/, 'code made from text'); no(/caches\.match/, 'a look through every app’s copies'); no(/localStorage/, 'storage it doesn’t use');
}
for (const m of bare(code.map(read).join('\n') + sw).matchAll(/(?:indexedDB\.open|caches\.open|sessionStorage\.\w+)\(([^,)]+)/g)) if (!/^(name|CACHE|KEY|READER|engine \? READER : CACHE)$/.test(m[1].trim())) say('something is saved under ' + m[1]);
for (const m of read('js/store.js').matchAll(/\bbase\(([^,)]+)/g)) if (!/^'rc2-/.test(m[1])) say('js/store.js: a database called ' + m[1]);
for (const [f, re] of [['js/store.js', /base\('rc2-app'/], ['js/nav.js', /KEY = 'rc2-/], ['sw.js', /CACHE = 'rc2-/], ['sw.js', /READER = 'rc2-/]]) if (!re.test(read(f))) say(f + ': its saved name doesn’t start with rc2-');
for (const f of all) {
  if (/\.(pdf|zip|docx?|xlsx?|heic|jpe?g|mp4|mov)$/i.test(f)) say(`${f} doesn't belong here`);
  if (/\.(webp|png)$/.test(f)) { const b = fs.readFileSync(path.join(APP, f)); if (/EXIF|XMP |<x:xmpmeta|GPS/.test(b.toString('latin1'))) say(`${f} still holds a camera's notes`); }
}
if (all.some(f => /(^|\/)(runout|math)/.test(f)) || /ducts?\s*size|friction rate/i.test(bare(code.map(read).join('\n')))) say('something of One duct is in here');

// ---- nothing outside app/ is changed, compared with the point where this branch last took in the live one (git fetch origin pwa-split first)
const git = (...a) => execFileSync('git', ['-C', path.join(APP, '..'), ...a], { encoding: 'utf8' }).split('\n').filter(Boolean); let from = '';
try { from = git('merge-base', 'HEAD', 'origin/pwa-split')[0]; for (const f of [...git('diff', '--name-only', from).filter(f => !f.startsWith('app/')), ...git('status', '--porcelain').filter(l => !/^.. "?app\//.test(l))]) say('changed outside app/: ' + f); } catch (e) { say('couldn’t compare with the live branch: ' + String(e.message).split('\n')[0]); }

console.log(bad.length ? bad.map(t => 'WRONG  ' + t).join('\n') : `Version ${v[0]}. ${all.length} files, ${kept.length + live.length} of them kept for no signal. Only app/ differs from ${from.slice(0, 7)}. Nothing wrong.`); process.exitCode = bad.length ? 1 : 0;
