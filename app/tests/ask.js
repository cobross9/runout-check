// Type any readings and see what the app says. For Claude's own checks; it keeps nothing.
//   node app/tests/ask.js cool suction=118 head=332 outdoor=85 suctionLine=51 liquidLine=92
//   node app/tests/ask.js air supply=.38 ret=.42        kind=hp makes the outdoor unit a heat pump
const T = require('./load'), RC = T.app(...T.RULES, 'js/words.js', 'js/plate.js', 'js/checks.js', 'js/answers.js', 'js/call.js');
const [check, ...rest] = process.argv.slice(2), call = RC.call.fresh(), s = call.sys[0];
if (!check) { console.log('Checks: ' + RC.checks.ORDER.join(', ')); process.exit(); }
s.did[check] = 1; s.v.refr = '410';
for (const r of rest) { const [k, v] = r.split('='); if (k === 'kind') s.units.out = { kind: v, model: '', serial: '' }; else s.v[k] = v; }
const a = RC.answers.get(s, check), x = RC.call.found(call, RC.call.nothing())[0];
console.log(`${{ fault: 'PROBLEM', check: 'CHECK FIRST', ok: 'FINE', note: 'NUMBER ONLY', wait: 'WAITING' }[a.kind]}: ${a.name}\n  ${a.why}${a.say ? '\n  ' + a.say : ''}${a.more ? '\n  ' + a.more : ''}`);
if (a.lead) console.log('  First: ' + a.lead);
if (a.look.length) console.log('Look at:\n  ' + a.look.join('\n  '));
if (x && x.open) console.log('What did you find?\n  ' + x.others.map(id => RC.call.words(s, RC.words.PROBLEMS[id].name)).join('\n  '));
if (x && !x.open) console.log(`Recommends: ${x.rec || 'asks what to recommend'}\nCustomer reads: ${x.reads}`);
console.log('Numbers:\n  ' + [...RC.answers.typed(s, check).map(r => `${r.l}${r.n ? ' (' + r.n + ')' : ''}: ${r.v}`), ...a.rows.map(r => `${r.l}${r.n ? ' (' + r.n + ')' : ''}: ${r.v}${r.tone ? '  ' + r.tone : ''}`), ...a.notes].join('\n  '));
console.log('Still asks: ' + (RC.checks.open(s, check).map(f => RC.checks.FIELDS[f].label).join(', ') || 'nothing'));
