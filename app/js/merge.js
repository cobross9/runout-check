// The same call on two devices: what's new on the other one comes in, what was done here stays, and what changed on both gets asked.
//
// A call is looked at as a list of things: a name, a number, a marked part, a photo, a price. call.log keeps two notes about them:
//   at     for each thing what it was, which device changed it last, and that device's count then (its clock, and it never goes back)
//   seen   up to which count of each device everything is in here
// The other device's file brings its own log, so for each thing there's one of three stories:
//   its last change over there was seen here already         nothing is new
//   it wasn't, and over there they had seen the one of here   theirs is newer, and it comes in
//   it wasn't, and they hadn't seen the one of here either    both changed it, so it's asked
// So it doesn't matter in which order files come, if one comes twice or late, or if both devices send at the same time.
(RC => {
  const C = RC.checks, K = RC.call, copy = v => JSON.parse(JSON.stringify(v)), key = (...k) => JSON.stringify(k), OPTIONS = /^\["(option|line|cut|price|is|does)"/, TYPED = ['price', 'is', 'does'];
  // numbers that belong together, and never get mixed: what a capacitor measured, and the turn of the gas meter's dial
  const SHOWN = ['rated', 'onPlate']; // never asked, only on See the numbers
  const SETS = { clock: ['gasDial', 'gasSeconds'], ...Object.fromEntries(Object.keys(C.CAPS).map(id => [id, ['Measured', 'Amps', 'Volts'].map(x => id + x)])) }, SET_OF = Object.fromEntries(Object.entries(SETS).flatMap(([set, fs]) => fs.map(f => [f, set])));

  // ---- the things of a call: name of the thing => what it is
  const things = call => {
    const T = new Map(), put = (v, ...k) => { if (v !== undefined && v !== '') T.set(key(...k), v); };
    for (const f of ['name', 'addr', 'why', 'rec', 'side']) put(call[f], 'call', f);
    call.sys.forEach((s, i) => {
      for (const p in s.units) { const { serial, rla, lra, ...u } = s.units[p]; put(u, 'unit', i, p, ''); put(serial, 'unit', i, p, 'serial'); put(rla, 'unit', i, p, 'rla'); put(lra, 'unit', i, p, 'lra'); }
      const sets = {}; for (const f in s.v) if (C.has(s.v[f])) { const set = SET_OF[f]; if (set) (sets[set] = sets[set] || {})[f] = s.v[f]; else put(s.v[f], 'v', i, f); }
      for (const set in sets) put(sets[set], 'v', i, set);
      for (const box of ['skip', 'did', 'left', 'marks']) for (const k in s[box]) put(s[box][k], box, i, k);
      for (const k in s.fixes) { const x = s.fixes[k]; put(x.id, 'fix', i, k, ''); if (x.name !== undefined || x.reads !== undefined) put({ name: x.name, reads: x.reads }, 'fix', i, k, 'words'); if (x.rec !== undefined) T.set(key('fix', i, k, 'rec'), x.rec); }
    });
    for (const p of call.photos || []) put({ s: p.s, of: p.of, t: p.t, ...(p.fit ? { fit: 1 } : {}) }, 'photo', p.id);
    // On the options: a line that was added, and a problem's line that was taken off. The problem's line itself is there because the problem
    // is. A price or words count when they were typed for this call
    for (const o of call.os) {
      put(o.t, 'option', o.id); for (const k of o.cut || []) put(1, 'cut', o.id, k);
      for (const l of o.it) { if (!l.k) put(1, 'line', o.id, l.s, l.n); if (l.typed && l.p) put(l.p, 'price', l.s, l.n); for (const w of ['is', 'does']) if (l[w] !== undefined) T.set(key(w, l.s, l.n), l[w]); }
    }
    return T;
  };
  // what it's compared by: 118 and 118.0 are the same number, and a photo's turn isn't part of what it is
  const num = v => Number.isFinite(Number(v)) ? String(Number(v)) : String(v);
  const text = (k, v) => {
    if (v === undefined) return '';
    const [kind, , , f] = JSON.parse(k);
    if (kind === 'v') return typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map(x => [x, num(v[x])])) : num(v);
    if (kind === 'unit') return f === '' ? JSON.stringify([v.kind, v.model, v.brand || '', v.refr || '']) : f === 'serial' ? JSON.stringify(v) : num(v);
    if (kind === 'photo') return JSON.stringify([v.s, v.of, v.fit || 0]);
    if (kind === 'fix' && f === 'words') return JSON.stringify([v.name || '', v.reads === undefined ? 0 : v.reads]);
    return kind === 'price' ? num(v) : JSON.stringify(v);
  };
  const OURS = key('call', 'rec'), SIDE = key('call', 'side'), named = (s, n) => l => l.s === s && l.n === n, lines = call => call.os.flatMap(o => o.it), option = (call, id) => call.os.find(o => o.id === id);

  // ---- putting one in, or taking it out (v undefined). it: the whole option or line, for one that's new
  const put = (call, k, v, it) => {
    const [kind, i, x, f] = JSON.parse(k), off = v === undefined, set = (o, q, y) => { if (y === undefined) delete o[q]; else o[q] = y; };
    if (kind === 'call') { if (off && k === SIDE) delete call.side; else call[i] = off ? '' : v; return; }
    if (kind === 'photo') { const at = call.photos.findIndex(p => p.id === i); if (off) { if (at >= 0) call.photos.splice(at, 1); } else if (at >= 0) call.photos[at] = { id: i, ...v }; else call.photos.push({ id: i, ...v }); return; }
    // a new option goes after the last one of its tier
    if (kind === 'option') { if (off) call.os = call.os.filter(o => o.id !== i); else if (!option(call, i)) { const last = call.os.map(o => o.t).lastIndexOf(v), t = K.TIERS.indexOf(v); call.os.splice(last >= 0 ? last + 1 : call.os.filter(o => K.TIERS.indexOf(o.t) < t).length, 0, copy(it)); } return; }
    if (kind === 'line') { const o = option(call, i), l = o.it.find(named(x, f)); if (off) o.it = o.it.filter(y => y !== l || l.k); else if (l) l.k = ''; else o.it.push(copy(it)); return; }
    if (kind === 'cut') { const o = option(call, i); o.cut = (o.cut || []).filter(y => y !== x); if (!off) { o.cut.push(x); o.it = o.it.filter(l => l.k !== x); } return; }
    if (TYPED.includes(kind)) { for (const l of lines(call).filter(named(i, x))) if (kind !== 'price') set(l, kind, v); else { l.p = off ? '' : v; set(l, 'typed', off ? undefined : 1); } return; }
    const s = call.sys[i];
    if (kind === 'unit') { if (f) { if (s.units[x]) s.units[x][f] = off ? '' : v; } else if (off) delete s.units[x]; else { const { serial = '', rla = '', lra = '' } = s.units[x] || {}; s.units[x] = { kind: v.kind, model: v.model, serial, rla, lra, ...v }; } }
    else if (kind === 'fix') { const o = s.fixes[x] = s.fixes[x] || {}; if (f === 'words') { set(o, 'name', off ? v : v.name); set(o, 'reads', off ? v : v.reads); } else set(o, f || 'id', v); if (!Object.keys(o).length) delete s.fixes[x]; }
    else if (kind === 'v') for (const q of SETS[x] || [x]) set(s.v, q, off ? undefined : SETS[x] ? v[q] : v);
    else set(s[kind], x, v);
  };

  // ---- the log. Every thing that isn't what it was at the last look was changed on this device since. Not counted as anyone's change:
  // options nobody has touched yet (the app makes them, so they're noted with count 0), and what only went away with the line or the option
  // it belongs to. When something is typed for one of those lines, the line counts too, so it comes along with it. A 1 at the end says that's
  // the only reason: nobody put the line there by hand
  const gone = (call, k) => { const [kind, i, x] = JSON.parse(k); return TYPED.includes(kind) ? !lines(call).some(named(i, x)) : /line|cut/.test(kind) && !option(call, i); };
  const next = (log, dev, now = Date.now()) => log.seen[dev] = Math.max(now, (log.seen[dev] || 0) + 1);
  const stamp = (call, dev, now) => {
    const T = things(call), log = call.log = call.log || { seen: {}, at: {} }; let n = 0;
    const typed = k => { const [kind, , s, l] = JSON.parse(k); return kind === 'line' && TYPED.some(w => T.has(key(w, s, l))); };
    for (const k of new Set([...T.keys(), ...Object.keys(log.at)])) {
      const t = text(k, T.get(k)), as = t === (log.at[k] ? log.at[k][0] : ''); if (as && !(t && !log.at[k][2] && call.touched && typed(k))) continue;
      if (!t && gone(call, k)) delete log.at[k];
      else if (call.touched || !OPTIONS.test(k)) log.at[k] = [t, dev, n = n || next(log, dev, now), ...(as ? [1] : [])];
      else if (t) log.at[k] = [t, '', 0];
      else delete log.at[k];
    }
    if (call.asks) { call.asks = open(call); if (!call.asks.length) delete call.asks; }
    return call;
  };
  // the questions that are still open. One that was changed by hand since has its answer, and so has one about a line, an option or a unit
  // that's gone
  const open = call => {
    if (!call.asks || !call.asks.length) return []; const T = things(call), off = (q, k) => { const [kind, i, x, f] = JSON.parse(k), whole = key(kind, i, x, ''); return TYPED.includes(kind) ? gone(call, k) : k === OURS ? !option(call, q.b[k]) : kind === 'unit' && !!f && !T.has(whole) && !(whole in q.a); };
    return call.asks.filter(q => Object.keys(q.a).every(k => text(k, T.get(k)) === q.a[k] && !off(q, k)));
  };
  // what was changed on this device since the call was sent. What was skipped isn't worth sending it again, and neither is the side it's on
  const unsent = (call, me) => { const n = (call.sent || {}).n || 0; return Object.entries((call.log || { at: {} }).at).filter(([k, [, dev, m]]) => dev === me && m > n && !/^\["(skip|did)"/.test(k) && k !== SIDE).map(([k]) => k); };

  // ---- the two in one. here: the call on this device, file: the other device's (js/parcel.js), me: this device's name, M: what it learned.
  // Nothing that's handed in is changed. Hands back { call, came: [{ k, was, now }], asks: the new questions }
  //   one of call.asks: { by (which device), k (its things, more than one when they only go together), a (what they were here, as text),
  //   b (what they are over there, null when it's taken out), d (over there, who changed it and their count), did (the checks it's from),
  //   pic (the picture that goes with it) }
  const theirsOf = file => stamp({ ...copy(file.call), log: copy(file.log) }, file.dev, 0); // its log fits its call. If it ever didn't, what's off counts as changed there
  const join = (here, file, me, M) => {
    const call = stamp(copy(here), me), theirs = theirsOf(file), shown = K.shows(here, M), late = (theirs.log.seen[file.dev] || 0) < (call.log.seen[file.dev] || 0), waited = call.typed; delete call.typed;
    while (call.sys.length < theirs.sys.length) call.sys.push(K.system());
    // what was a problem before Version 5 stays one here too, whichever of the two's numbers stay in the end (js/older.js)
    theirs.sys.forEach((s, i) => { for (const id in s.old) { const o = call.sys[i].old = call.sys[i].old || {}; o[id] = K.uniq([...(o[id] || []), ...s.old[id]]); } }); if (theirs.old && !call.old) call.old = theirs.old;
    const A = things(call), B = things(theirs), a = call.log, b = theirs.log, ta = k => text(k, A.get(k)), tb = k => text(k, B.get(k)), same = k => ta(k) === tb(k);
    const old = call.asks || [], asked = Object.assign({}, ...old.map(q => q.d)), saw = (log, open, k, [, dev, n]) => (log.seen[dev] || 0) >= n && !(open[k] && open[k][0] === dev && open[k][1] === n);
    // Each of the two has seen the other's change, and they're still not the same: a price went away with its line here, and a late file
    // brought back the one from before. Neither is the newer one then, so it counts as changed on both
    const crossed = k => !!a.at[k] && !!b.at[k] && a.at[k][2] > 0 && b.at[k][2] > 0 && !same(k) && saw(a, {}, k, b.at[k]) && saw(b, file.asked, k, a.at[k]);
    const fresh = k => !!b.at[k] && b.at[k][2] > 0 && (!saw(a, asked, k, b.at[k]) || crossed(k)), news = k => fresh(k) || !!b.at[k] && b.at[k][2] > 0 && !a.at[k], known = k => !a.at[k] || saw(b, file.asked, k, a.at[k]) && !crossed(k);
    const came = [], asks = [], over = new Set();
    // What's over there had been here before, and it was gone since: putting it back is a change of its own, made here. With the old count on
    // it the other device would take it for something it has seen, and the two would stay different for good
    const mark = k => { a.at[k] = same(k) || fresh(k) ? b.at[k] : [tb(k), me, next(a, me)]; };
    const take = (k, it) => { over.add(k); if (!same(k)) { came.push({ k, was: A.get(k), now: B.get(k) }); put(call, k, B.get(k), it); } if (b.at[k]) mark(k); };
    const stay = k => { over.add(k); a.at[k] = [ta(k), me, next(a, me)]; }; // what's here is the last word on it
    const ask = ks => { ks.forEach(k => over.add(k)); asks.push({ by: file.by, k: ks, a: Object.fromEntries(ks.map(k => [k, ta(k)])), b: Object.fromEntries(ks.map(k => [k, B.has(k) ? B.get(k) : null])), d: Object.fromEntries(ks.filter(news).map(k => [k, b.at[k].slice(1)])) }); };
    const all = [...new Set([...A.keys(), ...B.keys(), ...Object.keys(a.at), ...Object.keys(b.at)])];
    // Not asked: what was skipped or left out, heating or cooling, and a photo that's gone on one side. What's here stays
    const one = k => { if (!news(k)) return; if (same(k) || known(k)) take(k); else if (/^\["(skip|did|left)"/.test(k) || k === SIDE || k.startsWith('["photo"') && !(A.has(k) && B.has(k))) stay(k); else ask([k]); };

    // a unit and a problem's change are taken apart only when both sides mean the same one. Another model or another cause goes as a whole
    const wholes = new Map(); for (const k of all) { const [kind, i, x] = JSON.parse(k); if (kind === 'unit' || kind === 'fix') { const w = key(kind, i, x, ''); wholes.set(w, [...(wholes.get(w) || [w]), ...(k === w ? [] : [k])]); } }
    for (const [w, ks] of wholes) {
      const x = A.get(w), y = B.get(w), unit = w.startsWith('["unit"'), model = u => RC.plate.clean(u.model), alike = unit ? !!x && !!y && x.kind === y.kind && (!model(x) || !model(y) || model(x) === model(y)) : (x || '') === (y || '');
      if (alike) {
        // the same unit, and only one side has its model or its brand
        if (unit && news(w) && !same(w) && !known(w)) { const u = { kind: x.kind, model: model(x) ? x.model : y.model }; for (const f of ['brand', 'refr']) if (x[f] || y[f]) u[f] = x[f] || y[f]; put(call, w, u); if (text(w, u) !== ta(w)) came.push({ k: w, was: x, now: u }); a.at[w] = [text(w, u), me, next(a, me)]; over.add(w); } else one(w);
        ks.slice(1).forEach(one);
      } else if (!ks.some(k => news(k) && !same(k))) ks.filter(news).forEach(k => take(k));
      else if (!ks.some(k => !known(k) && !same(k))) ks.forEach(k => take(k));
      else ask(ks);
    }
    const single = all.filter(k => !/^\["(unit|fix)"/.test(k)); single.filter(k => !OPTIONS.test(k) && k !== OURS).forEach(one);

    // a number brings its check along, and a check without any number left isn't one that was taken
    const checks = (k, v) => { const [kind, i, f] = JSON.parse(k); if (kind !== 'v' || v === undefined || v === null || !theirs.sys[i]) return []; const s = theirs.sys[i], fs = SETS[f] || [f]; return C.taken(s).filter(id => C.flow(s, id).some(x => fs.includes(x)) || fs.some(x => SHOWN.includes(x) && C.HAS[id].includes(x))); };
    for (const { k, now } of came) for (const id of checks(k, now)) call.sys[JSON.parse(k)[1]].did[id] = 1;
    for (const q of asks) { const ids = K.uniq(q.k.flatMap(k => checks(k, q.b[k]))); if (ids.length) q.did = ids; }
    tidy(call);

    // Photos: the one that was picked last goes first. Of two that were picked without knowing of each other, that's the one from here, but
    // not when the number it goes with came from over there
    const find = (c, s, of) => c.photos.filter(p => p.s === s && p.of === of).sort((x, y) => y.t - x.t)[0], number = of => of === 'amps' ? 'startAmps' : SETS[of] ? of : '';
    for (const p of call.photos) { const q = theirs.photos.find(x => x.id === p.id); if (q) p.t = Math.max(p.t, q.t); }
    for (const p of [...call.photos]) {
      const was = p.of && find(here, p.s, p.of), n = p.of && number(p.of); if (!was || was.id === p.id || find(call, p.s, p.of) !== p || known(key('photo', was.id)) || n && came.some(x => x.k === key('v', p.s, n))) continue;
      const q = call.photos.find(x => x.id === was.id && x.of === p.of); if (q) q.t = 1 + Math.max(...call.photos.map(x => x.t));
    }
    for (const q of asks) { const [kind, i, f] = JSON.parse(q.k[0]), p = kind === 'photo' ? { id: i } : kind === 'v' && theirs.sys[i] && find(theirs, i, f === 'startAmps' ? 'amps' : f); if (p) q.pic = p.id; }

    // What the other device's memory shows on the call counts here too, behind what's shown here already. Options that were only changed over
    // there keep what their lines are for
    const theirsFirst = theirs.touched && !call.touched, mix = (...list) => { const f = { words: {}, rec: {}, price: {} }; for (const x of list) for (const b in f) Object.assign(f[b], (x || {})[b]); return Object.values(f).some(b => Object.keys(b).length) ? f : null; };
    const from = x => { if (x) call.from = x; };
    from(mix(here.from, file.call.from, shown, theirsFirst && { rec: (file.call.from || {}).rec }));

    // The options. When only one side changed them by hand, that side's are the ones: the other side's were made by the app
    const before = lines(here), at = (...kinds) => single.filter(k => kinds.some(x => k.startsWith(`["${x}"`)));
    if (theirsFirst) {
      const by = at('option', 'line', 'cut', ...TYPED); for (const k of by) if (news(k) && !same(k)) came.push({ k, was: A.get(k), now: B.get(k) });
      call.os = copy(theirs.os); call.keys = theirs.keys.slice(); call.touched = true; for (const k of by) if (b.at[k]) a.at[k] = b.at[k]; else delete a.at[k];
      K.settle(call, M);
    } else if (theirs.touched) {
      // what was typed for a line here, and not seen over there, keeps the line here
      const dear = l => TYPED.some(w => { const k = key(w, l.s, l.n); return A.has(k) && !known(k) && !same(k); }), parts = id => at('line', 'cut').filter(k => JSON.parse(k)[1] === id);
      // a line that only counts because of what was typed for it: that's what dear is about, and with the same typed over there it can go
      const knew = k => known(k) || a.at[k][3] === 1;
      for (const k of at('option').filter(news)) {
        const [, id] = JSON.parse(k), x = option(call, id), y = option(theirs, id), last = x && !call.os.some(o => o !== x && o.t === x.t);
        if (!same(k) && (!known(k) || !y && (last || x.it.some(dear) || parts(id).some(q => !knew(q))))) stay(k);
        else { take(k, y); if (!x && y) for (const q of parts(id)) if (b.at[q]) a.at[q] = b.at[q]; }
      }
      const two = id => A.has(key('option', id)) && B.has(key('option', id)) && option(call, id);
      for (const k of at('line', 'cut').filter(news)) {
        const [kind, id, s, n] = JSON.parse(k), x = two(id); if (!x) continue;
        const l = x.it.find(kind === 'line' ? named(s, n) : y => y.k === s), off = kind === 'line' ? !B.has(k) : B.has(k);
        // over there it only counts because of what was typed for it, so keeping it off here is no new word on it
        if (same(k) || knew(k) && !(off && l && dear(l))) take(k, kind === 'line' && option(theirs, id).it.find(named(s, n))); else if (b.at[k][3] !== 1) stay(k);
      }
      K.settle(call, M);
      // A price or words that were typed over there bring their line along when it isn't on any option here. When they had been here before,
      // and went away with their line, only for a problem that the two recommend something else for: a line that was taken off here stays off.
      // One that never had a place here (waited, see below) still comes on, once it's recommended here too. And one whose line only went away
      // with this very file counts like one that wasn't here, so it's right the first time and not when the same file comes again
      const typed = at(...TYPED).map(k => [k, ...JSON.parse(k)]), on = (s, n) => lines(call).some(named(s, n)); let there = null;
      for (const [k, , s, n] of typed) if (!on(s, n) && B.has(k) && (fresh(k) || !a.at[k] || before.some(named(s, n)))) {
        const never = !late && (waited || {})[key('line', s, n)];
        for (const y of theirs.os) {
          const x = two(y.id), l = x && y.it.find(named(s, n)), off = a.at[key('line', y.id, s, n)]; if (!l) continue;
          const p = l.k && K.problems(call, M).find(p => p.key === l.k), byHand = p && (call.sys[p.si].fixes[p.k] || {}).rec !== undefined;
          if (!fresh(k) && (!l.k || p && p.rec === n && (!never || x.cut.includes(l.k)) || off && !off[0])) continue;
          // over there it's for another cause. Its price is remembered (call.from), for when that cause is picked
          if (p && p.rec !== n && p.id !== (there = there || K.problems(theirs, M)).find(q => q.key === l.k).id) continue;
          if (!l.k) x.it.push(copy(l));
          else if (p && p.rec === n) { x.cut = x.cut.filter(c => c !== l.k); x.it.push(copy(l)); }
          // what the two recommend for it only differs by what each one learned: the one with something typed for it counts, or both do
          else if (p && !byHand && TYPED.some(w => A.has(key(w, p.si, p.rec)))) x.it.push({ ...copy(l), k: '' });
          else if (p && !byHand) call.from = mix(call.from, { rec: { [p.learnKey]: n } });
        }
        K.settle(call, M);
      }
      for (const [k, , s, n] of typed) if (on(s, n)) one(k);
      // a line has one price and the same words on every option
      const now = k => { const c = came.find(x => x.k === k); return c ? c.now : A.get(k); };
      for (const l of lines(call)) {
        const p = now(key('price', l.s, l.n)), was = before.find(named(l.s, l.n));
        if (p !== undefined) { l.p = p; l.typed = 1; } else { if (was) l.p = was.typed ? '' : was.p; else if (l.typed) l.p = ''; delete l.typed; }
        for (const w of ['is', 'does']) { const t = now(key(w, l.s, l.n)); if (t === undefined) delete l[w]; else l[w] = t; }
      }
    }
    // which one is marked as ours: only between options that are both still there
    if (!option(call, here.rec) && option(call, theirs.rec)) take(OURS); else if (news(OURS)) { if (option(call, theirs.rec)) one(OURS); else stay(OURS); }

    const later = new Set(Object.keys(b.at).filter(k => !b.at[k][2] || fresh(k)));
    call.asks = [...old.filter(q => !q.k.some(k => over.has(k))), ...asks].sort((x, y) => turn(x.k[0]) < turn(y.k[0]) ? -1 : 1);
    for (const dev in b.seen) a.seen[dev] = Math.max(a.seen[dev] || 0, b.seen[dev]);
    if (b.seen[me]) call.sent = { at: 0, ...call.sent, n: Math.max((call.sent || {}).n || 0, b.seen[me]) };
    finish(call, M, l => !before.some(named(l.s, l.n)));
    // A price or words that were typed over there for a line that isn't on here, because the problem has another cause here, isn't marked, or
    // what's recommended for it is still asked: they wait (call.typed), and go in when that line comes (K.settle). For a line that never was
    // here it also says where it stands over there, as [option, problem], so it can go on there by itself
    let wait = waited || {};
    if (!late) {
      wait = {}; for (const k of at(...TYPED)) if (B.has(k)) {
        const [, s, n] = JSON.parse(k), l = key('line', s, n), spots = theirs.os.flatMap(o => o.it.filter(x => x.k && named(s, n)(x)).map(x => [o.id, x.k]));
        wait[k] = B.get(k); if (spots.length && (later.has(k) || (waited || {})[l])) wait[l] = spots;
      }
    }
    wait = Object.entries(wait).filter(([k]) => { const [, s, n] = JSON.parse(k); return !lines(call).some(named(s, n)); }); if (wait.length) call.typed = Object.fromEntries(wait);
    // what the call doesn't show any more is as the other one has it, so the same file again changes nothing
    from(mix(call.from, file.call.from, K.shows(call, M)));
    // what's the same on both now, because the app made it so on both, wasn't changed here. Unless it's back to what it was over there before
    const T = things(call); for (const k of later) { const t = text(k, T.get(k)); if (t === b.at[k][0] && t !== (a.at[k] ? a.at[k][0] : '')) a.at[k] = b.at[k]; }
    stamp(call, me); // this also lets go of a question about a line that's gone now
    const added = (call.asks || []).filter(q => asks.includes(q) && !old.some(o => JSON.stringify(o) === JSON.stringify(q))), real = came.filter(c => text(c.k, T.get(c.k)) !== ta(c.k)).map(c => ({ ...c, now: T.get(c.k) }));
    if (real.length || added.length) call.changed = Date.now();
    return { call, came: real, asks: added };
  };
  // the order they're asked in: the customer, the units, the numbers the way the checks ask them, what's marked, the problems, the photos and
  // the options
  const TURN = ['call', 'unit', 'v', 'marks', 'fix', 'photo', 'price', 'is', 'does'], FIELD = Object.keys(C.FIELDS);
  const turn = k => {
    const [kind, i, x, f] = JSON.parse(k), at = kind === 'call' ? [['name', 'addr', 'why'].indexOf(i)] : kind === 'unit' ? [i, ['out', 'in', 'coil'].indexOf(x), ['', 'serial', 'rla', 'lra'].indexOf(f)] : kind === 'v' ? [i, FIELD.indexOf(SETS[x] ? SETS[x][0] : x)] : [];
    return [k === OURS ? TURN.length : TURN.indexOf(kind), ...at].map(n => String(n).padStart(3, '0')).join('') + k;
  };
  const tidy = call => { for (const s of call.sys) for (const id of C.ORDER) if (s.did[id] && !C.flow(s, id).some(f => C.has(s.v[f]))) { delete s.did[id]; for (const k of Object.keys(s.skip)) if (k.startsWith(id + '.')) delete s.skip[k]; } };
  // a line that came without a price gets the one this device knows
  const finish = (call, M, isNew) => { const price = K.know(call, M).price; for (const l of lines(call)) if (!l.p) { if (price[l.n] && isNew(l)) l.p = price[l.n]; delete l.typed; } return K.settle(call, M); };

  // ---- a call that isn't on this device yet comes in whole. blanks: a customer that was typed here before it came, for what it doesn't say
  const first = (file, me, M, blanks) => {
    const call = theirsOf(file); if (blanks) for (const f of ['name', 'addr', 'why']) if (!call[f]) call[f] = blanks[f];
    return stamp(finish(call, M, () => true), me);
  };

  // ---- one of the questions is answered. theirs: the other device's goes in, else what's here stays. Either way it's settled, for both
  const answer = (call, q, theirs, me, M) => {
    call.asks = call.asks.filter(x => x !== q);
    if (theirs) {
      const had = [...things(call)].filter(([k]) => TYPED.includes(JSON.parse(k)[0])); for (const k of q.k) put(call, k, q.b[k] === null ? undefined : q.b[k]);
      const [, i] = JSON.parse(q.k[0]), p = q.pic && call.photos.find(x => x.id === q.pic); for (const id of q.did || []) call.sys[i].did[id] = 1; tidy(call);
      if (p) p.t = 1 + Math.max(...call.photos.map(x => x.t));
      K.settle(call, M);
      // what was typed for a line that goes with this waits too: the next answer can bring that line back
      const went = had.filter(([k]) => gone(call, k)); if (went.length) call.typed = { ...Object.fromEntries(went), ...call.typed };
    }
    stamp(call, me); const T = things(call), n = next(call.log, me); for (const k of q.k) call.log.at[k] = [text(k, T.get(k)), me, n];
    return call;
  };
  RC.merge = { things, text, stamp, open, unsent, join, first, answer, SETS };
})(window.RC = window.RC || {});
