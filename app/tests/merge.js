// Add what's new, on two devices at random: both change the same call, files go both ways, late, twice or never, and questions get an answer
// or not. The test keeps the whole history of every change beside it (each change has its own number, and each device a list of the ones it
// has seen), and holds the app to it:
//   what was done here and not seen over there never goes without a question, what's new over there never gets lost without one,
//   and nothing is asked when only one side changed it.
// For Claude's checks only; no part of the app.   node app/tests/merge.js [how many calls] [seed] [only this one of them]
// ONEWAY=1: files only go from the phone to the iPad, the way it's used most, and at the end everything that's on the phone is on the iPad
// OPTIONS=1: mostly prices, lines, recommendations and marks get changed. What goes wrong there is rare, and comes up far more often this way
const T = require('./load'), { FILES, house } = require('./house');
const many = Number(process.argv[2]) || 300, seed = Number(process.argv[3]) || 5, only = Number(process.argv[4]) || 0, ONEWAY = process.env.ONEWAY === '1', MOSTLY = process.env.OPTIONS === '1' && ['fix', 'fix', 'fix', 'price', 'price', 'price', 'cutLine', 'cutLine', 'addLine', 'lineWords', 'anotherOption', 'cutOption', 'mark', 'mark', 'leave', 'reading'], RC = T.app(...FILES, 'js/merge.js', 'js/older.js', 'js/pdf.js', 'js/parcel.js'), G = RC.merge, copy = v => JSON.parse(JSON.stringify(v));
const plain = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
let bad = 0, joins = 0, came = 0, asked = 0, answered = 0; const kinds = {}, said = {};
const parts = k => JSON.parse(k), kind = k => parts(k)[0], texts = c => { const m = {}; for (const [k, v] of G.things(c)) m[k] = G.text(k, v); return m; };
const ON = /^(option|line|cut|price|is|does)$/, TYPED = /^(price|is|does)$/, has = (c, s, n) => c.os.some(o => o.it.some(l => l.s === s && l.n === n)), opt = (c, id) => c.os.find(o => o.id === id);
// it only went away with its line or its option: nobody changed it
const gone = (c, k) => { const [x, a, b] = parts(k); return TYPED.test(x) ? !has(c, a, b) : /^(line|cut)$/.test(x) && !opt(c, a); };

const play = game => {
  const r = T.random(seed * 100003 + game), H = house(RC, r), wrong = (what, ...t) => { bad++; said[what] = (said[what] || 0) + 1; if (bad < 12) console.log(`WRONG in call ${game}, step ${step}:`, what, ...t); };
  const D = { phone: { me: 'dphone' + H.hex(8), M: H.learned() }, iPad: { me: 'dipad' + H.hex(8), M: H.learned() } }; let writes = 0, step = 0;
  for (const n in D) Object.assign(D[n], { n, cur: {}, know: new Set([0]), open: {} });
  D.phone.call = K0(H, D.phone, r.between(1, 40));
  function K0(H, d, n) { const c = RC.call.fresh(); for (let i = 0; i < n; i++) { H.change(c, d.M); G.stamp(c, d.me); } return c; }
  const SIDE = '["call","side"]'; // which side the switch is on: it goes along, and it's never asked and nothing to send for by itself
  const word = (d, k, t) => { d.cur[k] = { id: ++writes, t, by: d.n }; d.know.add(writes); };
  // the history: every thing that isn't what it was gets a new number, made by this device. 0 is the app's own, on options nobody touched
  // yet, until something is typed for that line (only: that's the one reason it has a number)
  const look = d => {
    for (const o of d.call.os) for (const l of o.it) if (d.call.os.some(q => q.it.some(m => m.n === l.n && m.s === l.s && plain({ ...m, k: 0 }) !== plain({ ...l, k: 0 })))) wrong('the same line isn’t the same on two options', d.n, l.n);
    G.stamp(d.call, d.me); const t = texts(d.call);
    for (const k of new Set([...Object.keys(t), ...Object.keys(d.cur)])) { const now = t[k] || '', [x, , s, n] = parts(k); if (now === (d.cur[k] ? d.cur[k].t : '') && !(now && d.cur[k].id === 0 && d.call.touched && x === 'line' && ['price', 'is', 'does'].some(w => t[JSON.stringify([w, s, n])]))) continue; if (!now && gone(d.call, k)) delete d.cur[k]; else if (d.call.touched || !ON.test(kind(k))) { const only = now === (d.cur[k] ? d.cur[k].t : ''); word(d, k, now); if (only) d.cur[k].only = 1; } else if (now) d.cur[k] = { id: 0, t: now, by: '' }; else delete d.cur[k]; }
    d.open = Object.fromEntries((d.call.asks || []).flatMap(q => q.k.filter(k => d.open[k]).map(k => [k, d.open[k]])));
  };
  // what's new to send: nothing right after sending, and something once something was changed by hand
  const news = (d, any) => { const n = G.unsent(d.call, d.me).length; if (!!n !== any) wrong(any ? 'something was changed and it doesn’t say so' : 'nothing was changed and it says there’s something to send', G.unsent(d.call, d.me).slice(0, 3).join(' ')); };
  const send = d => { look(d); d.call.sent = { at: 1, n: (d.call.log.seen || {})[d.me] || 0 }; news(d, false); return JSON.parse(JSON.stringify({ by: d.n, dev: d.me, call: RC.parcel.pack(d.call, d.M), log: d.call.log, asked: Object.assign({}, ...G.open(d.call).map(q => q.d)), was: { cur: d.cur, know: [...d.know], open: d.open } })); };
  const take = (d, f) => {
    const was = f.was, theirs = new Set(was.know);
    if (!d.call) { // it comes in whole: everything on it is what was sent
      d.call = G.first(f, d.me, d.M); d.cur = copy(was.cur); d.know = new Set(was.know);
      const a = texts(f.call), b = texts(d.call); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k] && (f.call.touched || !ON.test(kind(k)))) wrong('the first time something isn’t what was sent', k, 'came in as', b[k], 'and was', a[k]);
      if (f.call.touched && plain(f.call.os.map(o => o.it.map(l => [l.n, l.s, l.k]))) !== plain(d.call.os.map(o => o.it.map(l => [l.n, l.s, l.k])))) wrong('the first time the options aren’t what was sent');
      for (const o of d.call.os) for (const l of o.it) { const x = (opt(f.call, o.id) || { it: [] }).it.find(y => y.n === l.n && y.s === l.s); if (x && x.p && x.p !== l.p) wrong('the first time a price isn’t what was sent', l.n, x.p, l.p); if (!l.p && d.M.price[l.n]) wrong('a line without a price doesn’t get the one this device knows', l.n); }
      look(d); return;
    }
    look(d); joins++;
    const before = copy(d.call), t0 = texts(d.call), t1 = texts(f.call), x = G.join(d.call, f, d.me, d.M), t2 = texts(x.call), qs = new Set((x.call.asks || []).flatMap(q => q.k));
    if (plain(d.call) !== plain(before)) wrong('adding what’s new changed the call that was handed in');
    came += x.came.length; asked += x.asks.length; for (const q of x.asks) kinds[kind(q.k[0])] = (kinds[kind(q.k[0])] || 0) + 1;
    const newOver = k => { const b = was.cur[k]; return !!b && b.id > 0 && (!d.know.has(b.id) || d.open[k] === b.id); }, seenThere = k => { const a = d.cur[k]; return !a || theirs.has(a.id) && was.open[k] !== a.id || !!a.only && !dear(...parts(k).slice(2)); };
    // each has seen the other's, and they still differ: neither is the newer one
    const crossed = k => { const a = d.cur[k], b = was.cur[k]; return !!a && !!b && a.id > 0 && b.id > 0 && a.t !== b.t && d.know.has(b.id) && theirs.has(a.id) && was.open[k] !== a.id; };
    const story = k => { const a = d.cur[k], b = was.cur[k]; if (crossed(k)) return 'both'; if (!newOver(k) && !(b && b.id > 0 && !a)) return 'here'; if ((a ? a.t : '') === b.t) return 'same'; return seenThere(k) ? 'theirs' : 'both'; };
    const touched = f.call.touched && d.call.touched, dear = (s, n) => ['price', 'is', 'does'].some(w => { const k = JSON.stringify([w, s, n]); return t0[k] && !seenThere(k) && t0[k] !== t1[k]; }), brought = (id, s, n) => opt(f.call, id) && opt(f.call, id).it.some(l => l.s === s && l.n === n) && ['price', 'is', 'does'].some(w => { const k = JSON.stringify([w, s, n]); return t1[k] && newOver(k); });
    for (const k of new Set([...Object.keys(t0), ...Object.keys(t1), ...Object.keys(d.cur), ...Object.keys(was.cur)])) {
      const [kd, p1, p2, p3] = parts(k), s = story(k), now = t2[k] || '', a = t0[k] || '', b = t1[k] || '', want = s === 'theirs' || s === 'same' ? b : a;
      if (!ON.test(kd) && now !== a && now !== b && kd !== 'did' && kd !== 'skip' && kd !== 'unit' && !(p1 === 'rec' && ![a, b].some(y => y && opt(x.call, JSON.parse(y))))) wrong('something is what it was on neither', k, 'is', now, 'and was', a, 'here and', b, 'there');
      if (/^(call|v|marks)$/.test(kd) || TYPED.test(kd) && touched) {
        if (TYPED.test(kd) && !has(x.call, p1, p2)) { if (newOver(k) && b && f.call.os.some(o => o.it.some(l => l.s === p1 && l.n === p2 && !l.k) && opt(d.call, o.id) && opt(x.call, o.id))) wrong('something typed over there got lost with its line', k, b); continue; }
        if (k === '["call","rec"]' && !(opt(x.call, JSON.parse(a || '""')) && opt(x.call, JSON.parse(b || '""')))) continue; // one of the two isn't there any more
        if (now !== want) wrong('it isn’t what it should be', k, s, 'should be', want, 'and is', now, '(here', a, 'there', b + ')');
        if ((s === 'both' && k !== SIDE) !== qs.has(k) && !(s === 'here' && qs.has(k))) wrong(qs.has(k) ? 'it’s asked without a reason' : 'it isn’t asked', k, s, '(here', a, 'there', b + ')');
      }
      if (kd === 'photo') { if (s === 'both' && a && b ? !qs.has(k) || now !== a : now !== want) wrong('a photo isn’t what it should be', k, s, 'should be', want, 'and is', now); }
      // options that both have: a line that was added or taken off
      if (touched && /^(line|cut)$/.test(kd) && [d.call, f.call, x.call].every(c => opt(c, p1))) {
        const l = opt(x.call, p1).it.some(kd === 'line' ? y => y.s === p2 && y.n === p3 : y => y.k === p2), who = kd === 'line' ? [p2, p3] : (y => y ? [y.s, y.n] : [0, ''])(opt(d.call, p1).it.concat(opt(f.call, p1).it).find(y => y.k === p2));
        if (kd === 'line' && want && !l && !(s === 'both')) wrong('a line that was added isn’t there', k, s, a, b);
        if ((kd === 'line' ? !want : want) && l && !dear(...who) && !brought(p1, ...who) && !(kd === 'line' && opt(x.call, p1).it.some(y => y.s === p2 && y.n === p3 && y.k))) wrong('a line that was taken off is there', k, s, a, b);
      }
      if (touched && kd === 'option' && !!opt(x.call, p1) !== !!want && !(s === 'theirs' && !b)) wrong('an option isn’t there, or is', k, s, a, b);
    }
    if (!touched && f.call.touched) for (const o of f.call.os) for (const l of o.it) if (!l.k && !(opt(x.call, o.id) || { it: [] }).it.some(y => y.n === l.n && y.s === l.s)) wrong('only that side changed the options, and a line of them isn’t there', l.n);
    if (!f.call.touched && d.call.touched) for (const o of d.call.os) for (const l of o.it) if (!l.k && !(opt(x.call, o.id) || { it: [] }).it.some(y => y.n === l.n && y.s === l.s && (plain({ ...y, typed: y.p && y.typed }) === plain({ ...l, typed: l.p && l.typed }) || !l.p && f.call.os.some(q => q.it.some(z => z.n === l.n && z.s === l.s && z.p === y.p)) && plain({ ...y, p: '', typed: 0 }) === plain({ ...l, typed: 0 })))) wrong('only this side changed the options, and a line of them is different', plain(l), 'and is', plain((opt(x.call, o.id) || { it: [] }).it.find(y => y.n === l.n && y.s === l.s)), 'there', plain(f.call.os.flatMap(o => o.it).filter(y => y.n === l.n)));
    // a unit comes in as a whole, or field by field when it's the same one
    x.call.sys.forEach((s, i) => { for (const p in s.units) { const u = s.units[p], a = ((d.call.sys[i] || {}).units || {})[p], b = ((f.call.sys[i] || {}).units || {})[p], m = v => v && RC.plate.clean(v.model); for (const c of ['serial', 'rla', 'lra']) if (u[c] && !(a && a[c] === u[c] && (m(a) === m(u) || !m(a) || !m(u))) && !(b && b[c] === u[c] && (m(b) === m(u) || !m(b) || !m(u)))) wrong('a unit has something of another one', p, c, plain([u, a, b])); } });
    // nothing that was typed here is gone, unless they had seen it and changed it, or the problem it was for isn't there
    if (touched) for (const o of d.call.os) for (const l of o.it) if (!l.k && dear(l.s, l.n) && opt(x.call, o.id) && !opt(x.call, o.id).it.some(y => y.s === l.s && y.n === l.n)) wrong('a line with something typed for it here is gone', l.n);
    // the call is one the pages could have made: it stays as it is when it's looked at again, and it can go in a file
    if (plain(RC.call.settle(copy(x.call), d.M).os) !== plain(x.call.os)) wrong('the options don’t stay as they are'); const pk = RC.parcel.pack(x.call, d.M); if (plain(RC.parcel.clean(copy(pk))) !== plain(pk)) wrong('it can’t go in a file as it is');
    for (const s of x.call.sys) for (const id in s.did) if (!RC.checks.flow(s, id).some(q => RC.checks.has(s.v[q]))) wrong('a check counts as taken without a number', id);
    for (const o of x.call.os) for (const l of o.it) { if (o.it.filter(m => m.n === l.n && m.s === l.s).length > 1) wrong('a line is on an option twice', l.n); const y = x.call.os.flatMap(q => q.it).filter(m => m.n === l.n && m.s === l.s); if (touched && y.some(m => m.p !== l.p && (m.typed || l.typed))) wrong('a line has two prices', l.n, y.map(m => m.p)); }
    // every problem that recommends something has its line, or it was taken off by hand
    if (x.call.touched) for (const q of RC.call.problems(x.call, d.M)) if (q.rec) for (const o of x.call.os) if (o.t !== 'eco' && !(o.cut || []).includes(q.key) && !o.it.some(l => l.s === q.si && l.n === q.rec) && RC.call.offer(RC.call.problems(x.call, d.M), RC.call.know(x.call, d.M)).find(y => y.t === o.t).it.some(l => l.k === q.key)) wrong('a problem has no line', q.key, o.t);
    // once more, the same file: nothing is new
    const again = G.join(x.call, f, d.me, d.M); if (again.came.length || again.asks.length || plain({ ...again.call, log: 0, changed: 0 }) !== plain({ ...x.call, log: 0, changed: 0 })) wrong('the same file again changes something', again.came.map(c => c.k).join(' '), again.asks.map(q => q.k).join(' '));
    if (plain(again.call.log.at) !== plain(x.call.log.at)) wrong('the same file again counts as a change here', Object.keys(again.call.log.at).filter(k => plain(again.call.log.at[k]) !== plain(x.call.log.at[k])).map(k => [k, x.call.log.at[k], again.call.log.at[k]].join(' ')).slice(0, 3).join(' | '));
    // the history goes on from here
    const cur = { ...d.cur }, last = []; if (!d.call.touched && f.call.touched) for (const k in cur) if (ON.test(kind(k))) delete cur[k];
    for (const k in was.cur) {
      const s = story(k), b = was.cur[k], now = t2[k] || ''; if (ON.test(kind(k)) && !f.call.touched) continue;
      if (ON.test(kind(k)) && !d.call.touched) { cur[k] = b; continue; }
      // it's what it is over there now. When that change was known here before, bringing it back is a new one, made here
      if (now === b.t && (s !== 'here' && s !== 'both' || !d.cur[k] || now !== (t0[k] || ''))) { if (newOver(k) || !b.id || now === (t0[k] || '')) cur[k] = b; else last.push(k); } else if ((s === 'both' || s === 'theirs') && !qs.has(k) && !(ON.test(kind(k)) && !now && gone(x.call, k)) && !(kind(k) === 'line' && b.only)) last.push(k); // kept here without a question: this device's last word on it
    }
    const open = {}; for (const q of x.call.asks || []) for (const k of q.k) if (was.cur[k] && story(k) !== 'here') open[k] = was.cur[k].id; else if (d.open[k]) open[k] = d.open[k];
    d.call = x.call; d.cur = cur; d.open = open; for (const id of was.know) d.know.add(id); for (const k of last) word(d, k, t2[k] || ''); look(d);
  };
  const reply = d => {
    const qs = G.open(d.call); if (!qs.length) return; look(d); const q = r.pick(qs), theirs = r.chance(.5), was = texts(d.call); G.answer(d.call, q, theirs, d.me, d.M); answered++; const now = texts(d.call);
    for (const k of q.k) { const want = theirs ? (q.b[k] === null ? '' : G.text(k, q.b[k])) : was[k] || ''; if ((now[k] || '') !== want) wrong('the answer isn’t what’s there now', theirs ? 'theirs' : 'mine', k, 'left', now[k], 'and not', want); word(d, k, now[k] || ''); delete d.open[k]; }
    if (G.open(d.call).length !== qs.length - 1) { const left = G.open(d.call); if (left.length > qs.length - 1 || qs.filter(y => y !== q && !left.includes(y)).some(y => y.k.some(k => !ON.test(kind(k))))) wrong('another question went away with this one'); }
    look(d);
  };

  const files = [];
  for (step = 1; step <= 30; step++) {
    const d = r.pick([D.phone, D.iPad]), o = d === D.phone ? D.iPad : D.phone, x = r();
    if (d.call && o.call && r.chance(.2)) { H.clash(d.call, o.call, d.M, o.M); look(d); look(o); } // both change the same thing
    else if (d.call && x < .55) {
      const was = texts(d.call), t = d.call.touched; H.change(d.call, d.M, MOSTLY ? r.pick(MOSTLY) : undefined); look(d); const now = texts(d.call);
      if ([...new Set([...Object.keys(was), ...Object.keys(now)])].some(k => was[k] !== now[k] && !/^(skip|did)$/.test(kind(k)) && k !== SIDE && (!ON.test(kind(k)) || t && d.call.touched && !gone(d.call, k)))) news(d, true);
    }
    else if (d.call && x < .8 && !(ONEWAY && d === D.iPad)) { const f = send(d); files.push([o, f]); if (r.chance(.8)) take(o, copy(f)); }
    else if (files.length && x < .87) { const [to, f] = r.pick(files); take(to, copy(f)); } // late, or once more
    else if (d.call) reply(d);
  }
  if (ONEWAY) {
    // two more times, the second one with nothing new in it. What's different on the iPad then was changed on the iPad
    for (let i = 0; i < 2; i++) { const n = D.iPad.call && plain(texts(D.iPad.call)); take(D.iPad, send(D.phone)); while (G.open(D.iPad.call).length) reply(D.iPad); if (i && plain(texts(D.iPad.call)) !== n) wrong('nothing was changed on the phone, and something on the iPad did'); }
    const a = texts(D.phone.call), b = texts(D.iPad.call), mine = k => D.iPad.cur[k] && D.iPad.cur[k].by === 'iPad', line = (s, n) => D.iPad.call.os.some(o => o.it.some(l => l.s === s && l.n === n));
    for (const k in a) {
      const [x, p, q, y] = parts(k), c = D.phone.cur[k]; if (b[k] === a[k] || mine(k) || !c || !c.id) continue;
      if (ON.test(x) && !D.phone.call.touched || TYPED.test(x) && !line(p, q) || /^(line|cut)$/.test(x) && (mine(JSON.stringify(['option', p])) || !opt(D.iPad.call, p)) || x === 'line' && c.only) continue; // its line or its option isn't on the iPad
      if (x === 'unit' && y && !b[JSON.stringify(['unit', p, q, ''])] || x === 'unit' && y && b[JSON.stringify(['unit', p, q, ''])] !== a[JSON.stringify(['unit', p, q, ''])]) continue; // another unit there
      if (k === '["call","rec"]') continue; // which option is marked as ours is asked, or goes with the options
      wrong('something from the phone isn’t on the iPad', k, a[k], 'there it’s', b[k], plain(D.iPad.cur[k]));
    }
    return;
  }
  // everything goes both ways and every question gets its answer: both have the same call then
  if (!D.iPad.call) take(D.iPad, send(D.phone));
  for (let i = 0; i < 4; i++) { for (const [a, b] of [[D.phone, D.iPad], [D.iPad, D.phone]]) { take(b, send(a)); while (G.open(b.call).length) reply(b); } }
  const a = texts(D.phone.call), b = texts(D.iPad.call), app = k => [D.phone, D.iPad].some(d => d.cur[k] && d.cur[k].id === 0); // a line the app itself put on an option may be on one of them only
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k] && (!ON.test(kind(k)) || D.phone.call.touched && !app(k))) wrong('at the end they’re not the same', k, 'is', a[k], 'on the phone and', b[k], 'on the iPad');
  // and with nobody changing anything, nothing is new or asked
  const f = send(D.phone), x = G.join(D.iPad.call, f, D.iPad.me, D.iPad.M); if (x.came.length || x.asks.length) wrong('nobody changed anything, and something is new', x.came.map(c => c.k).join(' '), x.asks.map(q => q.k).join(' '));
};
// One story by itself, because chance brings it about once in 10,000 calls: the phone has typed a price for a new filter, and there it's for another
// problem now than when it was typed. Here that line goes away with this very file, and this device recommends something else for the problem it's
// for now. The price and its line have to be there the first time, and not only when the same file comes again
const oneGo = () => {
  const K = RC.call, M = K.nothing(), N = K.nothing(), sensor = rec => s => { s.marks['Flame sensor'] = 'Needs attention'; s.fixes['p:Flame sensor'] = { rec }; }, plugged = s => { s.marks.Filter = 'Needs attention'; s.fixes['p:Filter'] = { id: 'plugged' }; };
  M.rec.plugged = 'New filter'; N.rec.plugged = 'My own fix';
  const step = (c, L, dev, fn) => { fn(c.sys[0]); K.settle(c, L); G.stamp(c, dev); }, file = c => copy({ by: 'phone', dev: 'dphone', call: RC.parcel.pack(c, M), log: c.log, asked: {} }), prices = c => c.os.flatMap(o => o.it.filter(l => l.n === 'New filter').map(l => l.p)).join(' ');
  const phone = K.fresh(); step(phone, M, 'dphone', sensor('New filter')); phone.touched = true; for (const o of phone.os) for (const l of o.it) if (l.n === 'New filter') { l.p = '833'; l.typed = 1; } G.stamp(phone, 'dphone');
  let pad = G.first(file(phone), 'dipad', N); step(phone, M, 'dphone', plugged); step(pad, N, 'dipad', plugged); pad = G.join(pad, file(phone), 'dipad', N).call;
  step(phone, M, 'dphone', sensor('New flame sensor')); const f = file(phone), one = G.join(pad, f, 'dipad', N).call, again = G.join(one, f, 'dipad', N);
  if (prices(phone) !== '833 833 833' || prices(one) !== '833 833 833' || again.came.length || again.asks.length) { bad++; console.log('WRONG: a price whose line went away with this very file isn’t there the first time:', prices(phone), '|', prices(one), '|', again.came.map(c => c.k).join(' ')); }
};
if (!only) oneGo();
for (let i = only || 1; i <= (only || many); i++) { try { play(i); } catch (e) { bad++; if (bad < 12) console.log(`call ${i}:`, e.stack.split('\n').slice(0, 5).join('\n')); } }
console.log(`${only ? 1 : many} calls on two devices, ${joins} files added, ${came} things came in, ${asked} questions ${JSON.stringify(kinds)}, ${answered} answered`);
console.log(bad ? `${bad} wrong ${JSON.stringify(said, null, 1)}` : 'nothing lost, nothing doubled, nothing asked without a reason'); process.exit(bad ? 1 : 0);
