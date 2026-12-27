// Calls from before Version 5, where the temperature rise was a part of Gas input, and more answers were sure. Version 4's own code (out of
// its commit) makes them, at random, and this version opens them: everything that was typed, found, said and priced has to be there, also
// where the answer isn't sure any more, and the options are still the same ones after something else on the call changes. Nothing may look new
// to send, and a file that Version 4 sent opens as the same call. A file from here is turned away over there, with the message for a newer one.
//   node app/tests/older.js [how many calls] [seed]
const T = require('./load'), { FILES } = require('./house'), OLD = T.was('5fa17a8');
const many = Number(process.argv[2]) || 400, seed = Number(process.argv[3]) || 1, r = T.random(seed), ME = 'dtestphone1', PAD = 'dtestpad001';
const RC = T.app(...FILES, 'js/merge.js', 'js/older.js', 'js/pdf.js', 'js/parcel.js'), V4 = OLD.app(...OLD.house.FILES, 'js/merge.js', 'js/pdf.js', 'js/parcel.js'), H = OLD.house.house(V4, r), C = RC.checks, copy = v => JSON.parse(JSON.stringify(v));
let bad = 0; const wrong = (...t) => { bad++; if (bad < 14) console.log('WRONG', ...t); };
const plain = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');
const send = (app, call, M, dev, by) => app.parcel.make({ call, learned: M, dev, by, at: Date.now(), app: 4, photo: async () => ({ bytes: new Uint8Array(40).buffer, w: 4, h: 3 }), pic: t => ({ bytes: new Uint8Array(JPEG), w: 1, h: 1, px: 64, up: 1 }) });
const codeOf = async (app, f) => { try { await app.parcel.open(f); return 'opened'; } catch (e) { return e.code || String(e.stack); } };
// a problem as the technician sees it. What the customer reads for a low charge has new words since
const LOW = [V4.words.PROBLEMS.low.reads, RC.words.PROBLEMS.low.reads], said = x => [x.si, x.id, x.name, x.reads === LOW[0] ? LOW[1] : x.reads, x.rec].join(' | ');
const ops = c => c.os.map(o => [o.id, o.t, o.it.map(l => ({ ...l, k: '' }))]);
const rise = ['gasReturn', 'gasSupply', 'riseFrom', 'riseTo'];

(async () => {
  let rises = 0, pumps = 0, led = 0, files = 0, both = 0, kept = 0, softer = 0, pairs = 0;
  for (let i = 0; i < many; i++) {
    const M = H.learned(), c = H.call(M, r.between(4, 60)), s0 = r.pick(c.sys);
    // half of them get a temperature rise in Gas input for sure, or a heat pump with its heat on
    if (r.chance(.6)) {
      // (one in six of those rises has an air handler on the call by now)
      if (r.chance(.7)) { if (r.chance(1 / 6)) s0.units.in = { kind: 'ah', model: '', serial: '', rla: '', lra: '' }; else if ((s0.units.in || {}).kind === 'ah') delete s0.units.in; const put = (f, v) => V4.checks.put(s0, 'gas', f, String(v)); if (r.chance(.5)) { put('gasInput', r.pick([80000, 90000, 100000])); put('gasSeconds', r.between(28, 60)); } put('gasReturn', r.between(65, 72)); put('gasSupply', r.between(90, 150)); if (r.chance(.8)) { put('riseFrom', 35); put('riseTo', 65); } }
      else { s0.units.out = { kind: 'hp', model: 'ML14XP1-036', serial: '', rla: '', lra: '' }; if (r.chance(.4)) s0.run = 'heat'; V4.checks.put(s0, 'split', 'returnAir', String(r.between(66, 72))); if (r.chance(.3)) V4.checks.put(s0, 'split', 'wetBulb', '58'); V4.checks.put(s0, 'split', 'supplyAir', String(r.between(68, 110))); }
      V4.call.settle(c, M); for (let n = r.between(0, 6); n > 0; n--) H.change(c, M, r.pick(['fix', 'fix', 'leave', 'price', 'cutLine', 'addLine', 'lineWords']));
    }
    V4.merge.stamp(c, ME); const news = r.chance(.5); if (news) { c.sent = { at: 5, n: Math.max(0, ...Object.values(c.log.at).map(x => x[2])) }; }
    const old = copy(c), was = V4.call.found(c, M), unsent = V4.merge.unsent(c, ME).length, call = RC.older(copy(c)), now = RC.call.found(call, M);

    // ---- everything typed is there, under one name or another
    old.sys.forEach((s, j) => {
      const n = call.sys[j], hot = V4.checks.taken(s).includes('split') && V4.checks.heatOn(s) && !V4.checks.has(s.v.gasReturn) && !V4.checks.has(s.v.gasSupply), gas = !!s.did.gas && rise.some(f => V4.checks.has(s.v[f]));
      if (gas) rises++; if (hot) pumps++;
      for (const f in s.v) { const to = hot && f === 'returnAir' ? 'gasReturn' : hot && f === 'supplyAir' ? 'gasSupply' : f; if (hot && /^(wetBulb|supplyWet)$/.test(f)) continue; if (n.v[to] !== s.v[f]) wrong(i, `${f} was ${s.v[f]} and ${to} is ${n.v[to]}`); }
      for (const id of V4.checks.taken(s)) { const want = id === 'split' && hot ? ['rise'] : id === 'gas' ? [...(['gasInput', 'gasDial', 'gasSeconds'].some(f => V4.checks.has(s.v[f])) ? ['gas'] : []), ...(gas ? ['rise'] : [])] : [id]; for (const w of want) if (!n.did[w]) wrong(i, `${id} was taken, and ${w} isn't now`); }
      if (Object.keys(n.did).some(id => !s.did[id] && !(id === 'rise' && (gas || hot)))) wrong(i, 'a test that wasn’t taken', Object.keys(n.did), Object.keys(s.did));
      if (n.run !== undefined) wrong(i, 'it still says how it ran');
      // what it says: the same answers, but for the two that are apart now. One that's still the same can say why in other words, a check-first
      // that nobody answered can say which question it hangs on, and an air handler's coil isn't a part of its static any more
      for (const id of V4.checks.taken(s)) {
        // with a rise of its own in Gas input too, a heat pump's split stays one, and it says the heat was on
        if (id === 'gas' || id === 'split' && V4.checks.heatOn(s)) continue;
        const a = V4.answers.get(s, id), b = RC.answers.get(n, id), one = x => [x.kind, x.id, x.name, ...(/^(cool|air)$/.test(id) && !(n.old || {})[id] ? [] : [x.why, x.look])]; if (plain(one(a)) === plain(one(b))) continue;
        if (a.kind === 'check' && id === 'air' && !C.gasIn(n) && !(s.fixes.air || {}).id && !(s.fixes.air || {}).name) { softer++; continue; }
        wrong(i, `${id} said`, plain(one(a)).slice(0, 200), 'and says', plain(one(b)).slice(0, 200));
      }
      kept += Object.keys(n.old || {}).length;
      if (gas) {
        const a = V4.answers.get(s, 'gas'), two = ['gas', 'rise'].filter(id => n.did[id]).map(id => RC.answers.get(n, id)), x = two.find(b => b.kind === a.kind && b.id === a.id && b.name === a.name);
        // (a rise that was fine is only its numbers now, with an air handler on the call. A problem or a check first stays what it was)
        if (!x && a.kind !== 'wait' && !(a.kind === 'ok' && !C.gasIn(n) && two.some(b => b.numbersOnly))) wrong(i, 'the old answer isn’t one of the two', a.kind, a.name, two.map(b => b.kind + ' ' + b.name)); if (x && a.kind !== 'wait' && x.why !== a.why && !(x.kind === 'check' && x.ask && x.why.startsWith(a.why))) wrong(i, 'its words changed', a.why, x.why);
        if (x && x === two[1]) led++; if (two.length > 1 && two.every(b => b.kind === 'fault')) both++;
      }
    });
    // ---- every problem is still there, in the same words, with the same line behind it, and there's no new one
    const left = now.filter(x => !x.open).map(said); for (const x of was.filter(x => !x.open)) { const at = left.indexOf(said(x)); if (at >= 0) left.splice(at, 1); else wrong(i, 'gone:', said(x), 'now:', now.map(said)); }
    for (const x of left) wrong(i, 'new:', x);
    const firsts = was.filter(x => x.open).flatMap(x => x.checks.map(c => x.si + c)); for (const x of now.filter(x => x.open)) if (!x.checks.some(c => firsts.includes(x.si + c) || c === 'rise')) wrong(i, 'a new check first:', x.key, x.name);
    // ---- the options are what they were, before anything is made over and after it
    if (plain(ops(old)) !== plain(ops(call))) wrong(i, 'the options changed');
    if (call.old) pairs++; const next = copy(call); next.name = 'Somebody'; RC.call.settle(next, M); const then = copy(old); then.name = 'Somebody'; V4.call.settle(then, M); if (plain(ops(then)) !== plain(ops(next))) wrong(i, 'the options change with the next thing that changes', call.old, plain(ops(then)).slice(0, 300), plain(ops(next)).slice(0, 300));
    for (const o of call.os) for (const l of o.it) if (l.k && !now.some(x => x.key === l.k) && was.some(x => x.key === l.k)) wrong(i, 'a line lost its problem', l.k);
    // ---- the log fits it: nothing looks new, and what was new still does
    const after = RC.merge.stamp(copy(call), ME); if (plain(after.log.at) !== plain(call.log.at)) { const a = after.log.at, b = call.log.at; wrong(i, 'the log didn’t fit', [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => plain(a[k]) !== plain(b[k])).map(k => [k, b[k], a[k]])); }
    if (!unsent !== !RC.merge.unsent(after, ME).length) wrong(i, 'it was', unsent, 'things to send, and now it’s', RC.merge.unsent(after, ME));
    if (plain(RC.older(copy(call))) !== plain(call)) wrong(i, 'a second time changes it again');

    // ---- its file from Version 4 opens here as the same call, and opening it on a device that has the call already changes nothing
    if (i % 4 === 0) {
      files++; const { file } = await send(V4, copy(c), M, ME, 'phone'), o = await RC.parcel.open(file), want = RC.older(V4.parcel.pack(c, M), copy(c.log));
      if (plain(o.call) !== plain(want)) wrong(i, 'the file opens as another call'); if (plain(o.log) !== plain(call.log)) wrong(i, 'the file’s log isn’t the same');
      const here = RC.merge.first(o, PAD, RC.call.nothing()), again = RC.merge.join(here, await RC.parcel.open(file), PAD, RC.call.nothing()); if (again.came.length || again.asks.length) wrong(i, 'the same file twice', again.came.map(x => x.k), again.asks.map(q => q.k));
      const back = RC.merge.join(after, await RC.parcel.open(file), ME, M); if (back.came.length || back.asks.length) wrong(i, 'its own file, back where it’s from', back.came.map(x => x.k), back.asks.map(q => q.k));
      const says = await codeOf(V4, (await send(RC, copy(after), M, ME, 'phone')).file); if (says !== 'newer') wrong(i, 'Version 4 says', says);
    }
  }
  // ---- two devices with Version 4, each with changes of its own, and questions that were still open when this version came
  let asked = 0, late = 0; for (let i = 0; i < many / 4; i++) {
    const M = H.learned(), N = H.learned(), a = H.call(M, r.between(4, 30)); V4.merge.stamp(a, ME); const b = V4.merge.first(await V4.parcel.open((await send(V4, a, M, ME, 'phone')).file), PAD, N);
    for (const s of a.sys) if (r.chance(.6) && (s.units.in || {}).kind !== 'ah') for (const c of [a, b]) { const t = c.sys[a.sys.indexOf(s)]; if (!t) continue; for (const f of ['gasReturn', 'gasSupply', 'riseFrom', 'riseTo']) if (r.chance(.7)) V4.checks.put(t, 'gas', f, String(r.between(...{ gasReturn: [65, 72], gasSupply: [90, 150], riseFrom: [30, 40], riseTo: [60, 70] }[f]))); }
    for (let n = r.between(1, 6); n > 0; n--) H.clash(a, b, M, N); for (const [c, m, d] of [[a, M, ME], [b, N, PAD]]) { V4.call.settle(c, m); V4.merge.stamp(c, d); }
    const { call: old } = V4.merge.join(b, await V4.parcel.open((await send(V4, a, M, ME, 'phone')).file), PAD, N), open = V4.merge.open(old), here = RC.older(copy(old)), now = RC.merge.open(here); asked += open.length;
    if (open.length !== now.length) wrong(i, 'open questions:', open.length, open.map(q => q.k), 'and now', now.length, now.map(q => q.k), here.asks && here.asks.map(q => q.k));
    // the phone, with this version too, sends its own once more: nothing is asked twice, and nothing is new that wasn't. (With a number still
    // open between them, one of the two can say the rise was led by something else, so what was skipped, left out, picked or taken off an option for it may stand under the other one. And a
    // price or changed words that Version 4 lost on the way, because their line wasn't on the other device, come in now)
    const file = await RC.parcel.open((await send(RC, RC.older(copy(a)), M, ME, 'phone')).file), again = RC.merge.join(here, file, PAD, N), had = V4.merge.things(a), got = V4.merge.things(old), lost = x => /^\["(price|is|does)"/.test(x.k) && had.has(x.k) && !got.has(x.k) && plain(had.get(x.k)) === plain(x.now), came = again.came.filter(x => !(open.length && /^\["(skip|left|fix)",\d,"(rise|gas|split)|^\["cut",.*\.(rise|gas)"\]$/.test(x.k)) && !(lost(x) && ++late)); if (came.length || again.asks.length) wrong(i, 'after both have this version, the same call again', came.map(x => [x.k, x.was, x.now]), again.asks.map(q => q.k));
  }
  // ---- what the iPad took back with Version 4 stays taken back, also when the phone's same call comes once more: a skip that was answered, a
  // test that was left out and brought back, and a cause that was changed and changed back. And the phone hears of it from the iPad's file
  const M = V4.call.nothing(), both2 = RC.call.nothing(), a = V4.call.fresh(), s = a.sys[0], put = (c, f, v) => V4.checks.put(c.sys[0], 'gas', f, v); a.name = 'Test Customer'; s.units.in = { kind: 'furnace', model: '', serial: '', rla: '', lra: '' };
  for (const [f, v] of [['gasReturn', '68'], ['gasSupply', '150'], ['riseFrom', '35'], ['riseTo', '65'], ['riseFrom', '']]) put(a, f, v); s.left.gas = 1; s.fixes.gas = { name: 'It runs hot' }; V4.call.settle(a, M); V4.merge.stamp(a, ME);
  const b = V4.merge.first(await V4.parcel.open((await send(V4, a, M, ME, 'phone')).file), PAD, M), S = b.sys[0]; put(b, 'riseFrom', '35'); delete S.left.gas; delete S.fixes.gas; V4.call.settle(b, M); V4.merge.stamp(b, PAD);
  const mine = c => { const s = c.sys[0]; return plain([Object.keys(s.did), s.v, s.left, s.fixes, s.skip]); }, phone = RC.older(copy(a)), pad = RC.older(copy(b)), again = RC.merge.join(pad, await RC.parcel.open((await send(RC, copy(phone), M, ME, 'phone')).file), PAD, both2);
  if (again.came.length || again.asks.length || mine(again.call) !== mine(pad)) wrong('taken back', 'the phone’s same call once more', again.came.map(x => x.k), mine(again.call));
  const heard = RC.merge.join(phone, await RC.parcel.open((await send(RC, copy(pad), M, PAD, 'iPad')).file), ME, both2); if (heard.asks.length || mine(heard.call) !== mine(pad)) wrong('taken back', 'the iPad’s call, on the phone', heard.came.map(x => x.k), mine(heard.call), mine(pad));
  // the same for a rise in Gas input whose numbers were taken out on the iPad, with a meter reading beside it and without one
  for (const meter of [[], [['gasInput', '80000'], ['gasSeconds', '45']]]) {
    const c = V4.call.fresh(), air = [['gasReturn', '68'], ['gasSupply', '150']]; c.sys[0].units.in = { kind: 'furnace', model: '', serial: '', rla: '', lra: '' }; for (const [f, v] of [...meter, ...air]) put(c, f, v); V4.call.settle(c, M); V4.merge.stamp(c, ME);
    const d = V4.merge.first(await V4.parcel.open((await send(V4, c, M, ME, 'phone')).file), PAD, M); for (const [f] of air) put(d, f, ''); V4.call.settle(d, M); V4.merge.stamp(d, PAD); const phone = RC.older(copy(c)), pad = RC.older(copy(d));
    const again = RC.merge.join(pad, await RC.parcel.open((await send(RC, copy(phone), M, ME, 'phone')).file), PAD, both2); if (again.came.length || again.asks.length || again.call.sys[0].did.rise) wrong('taken out', 'the phone’s same call once more', again.came.map(x => x.k), mine(again.call));
    const heard = RC.merge.join(phone, await RC.parcel.open((await send(RC, copy(pad), M, PAD, 'iPad')).file), ME, both2); if (heard.asks.length || mine(heard.call) !== mine(pad)) wrong('taken out', 'the iPad’s call, on the phone', mine(heard.call), mine(pad));
  }
  console.log(`${asked} questions that were still open on two devices are still the same ones. ${late} prices or words that Version 4 lost on the way came in.`);
  console.log(`${many} calls from Version 4: ${rises} with a rise in Gas input (${led} led by it, ${both} with both too far off), ${pumps} heat pumps with their heat on, ${files} files both ways.`);
  console.log(`${kept} answers that aren’t the same today are still the ones they were, and ${pairs} calls keep what went with a furnace’s part. ${softer} times an air handler’s coil isn’t counted any more.`);
  console.log(bad ? `${bad} WRONG` : 'All as it should be.'); process.exit(bad ? 1 : 0);
})();
