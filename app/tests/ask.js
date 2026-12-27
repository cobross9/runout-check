// Type any readings and see what the app says. For Claude's own checks; it keeps nothing.
//   node app/tests/ask.js cool suction=118 head=332 outdoor=85 suctionLine=51 liquidLine=92
//   node app/tests/ask.js air supply=.38 ret=.42 skip=filter,coil
//   out=hp makes the outdoor unit a heat pump, in=ah puts an air handler in, in=ML180UH090P48C a furnace by its model number
const T = require('./load'), RC = T.app(...T.RULES, 'js/words.js', 'js/plate.js', 'js/checks.js', 'js/answers.js', 'js/call.js');
const [check, ...rest] = process.argv.slice(2), call = RC.call.fresh(), s = call.sys[0];
if (!check) { console.log('Checks: ' + RC.checks.ORDER.join(', ')); process.exit(); }
s.did[check] = 1; s.v.refr = '410';
for (const r of rest) {
  const [k, v] = r.split('=');
  if (k === 'out') s.units.out = { kind: v, model: '', serial: '' }; else if (k === 'in') s.units.in = { kind: v === 'ah' ? 'ah' : 'furnace', model: v === 'ah' ? '' : v, serial: '' };
  else if (k === 'skip') for (const f of v.split(',')) s.skip[(f.includes('.') ? '' : check + '.') + f] = 1; else s.v[k] = v;
}
const a = RC.answers.get(s, check), x = RC.call.found(call, RC.call.nothing())[0], label = q => RC.checks.FIELDS[q.split('.')[1]].label;
console.log(`${{ fault: 'PROBLEM', check: 'CHECK FIRST', ok: 'FINE', note: 'NUMBER ONLY', wait: 'WAITING' }[a.kind]}: ${a.name}\n  ${a.why}${a.leans.map(t => '\n  ' + t).join('')}${a.say && a.say !== a.why ? '\n  ' + a.say : ''}${a.more ? '\n  ' + a.more : ''}`);
if (a.lead) console.log('  First: ' + a.lead);
if (a.look.length) console.log('Look at:\n  ' + a.look.join('\n  '));
if (a.ask || a.again) console.log(a.ask ? 'Answer it now: ' + label(a.ask) : 'Change the numbers');
if (x && x.open) console.log('What did you find?\n  ' + x.others.map(id => RC.call.words(s, RC.words.PROBLEMS[id].name)).join('\n  '));
if (x && !x.open) console.log(`Recommends: ${x.rec || 'asks what to recommend'}\nCustomer reads: ${x.reads}`);
console.log('Numbers:\n  ' + [...RC.answers.typed(s, check).map(r => `${r.l}${r.n ? ' (' + r.n + ')' : ''}: ${r.v}`), ...a.rows.map(r => `${r.l}${r.n ? ' (' + r.n + ')' : ''}: ${r.v}${r.tone ? '  ' + r.tone : ''}`), ...a.notes].join('\n  '));
console.log('Still asks: ' + (RC.checks.open(s, check).map(f => RC.checks.FIELDS[f].label).join(', ') || 'nothing'));
