// One call: its systems, what was found on them, what gets recommended, and the options.
(RC => {
  const C = RC.checks, W = RC.words, uniq = a => a.filter((x, i) => x && a.indexOf(x) === i), TIERS = Object.keys(W.TIERS), PARTS = Object.keys(W.PARTS);
  const system = () => ({ units: {}, v: {}, skip: {}, did: {}, marks: {}, left: {}, fixes: {} });
  const blank = () => TIERS.map((t, i) => ({ id: 'o' + (i + 1), t, it: [] }));
  // v: 2 since Version 5 (js/older.js makes a call from before into one of these)
  const fresh = () => ({ v: 2, id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), made: Date.now(), changed: 0, name: '', addr: '', why: '', at: 0, sys: [system()], os: blank(), keys: [], touched: false, rec: 'o2', photos: [] });
  const nothing = () => ({ last: {}, words: {}, rec: {}, own: {}, price: {}, pics: {}, places: {} }); // what it learned. pics: their own photo of a new part, places: where a screenshot of a call has what (js/rules/job.js)
  const used = s => ['units', 'v', 'did', 'marks'].some(k => Object.keys(s[k]).length);
  const empty = call => !call.name && !call.addr && !call.why && !(call.photos || []).length && call.sys.length === 1 && !used(call.sys[0]);

  // On a heat pump the outdoor unit isn't always the condenser, so its names follow. The technician's own words never change.
  const hp = t => String(t).replace(/\b([Cc])ondenser (coil|fan)/g, (m, c, w) => (c === 'C' ? 'Outdoor ' : 'outdoor ') + w).replace(/\b([Cc])ondenser\b/g, (m, c) => c === 'C' ? 'Heat pump' : 'heat pump');
  const words = (s, t) => s && t && C.isHP(s) ? hp(t) : t;
  // Heating or cooling: what was tapped on this call (call.side), else what the call is about, else the month. November through March is heating
  const side = (call, now = new Date()) => call.side || RC.rules.job.side(call.why) || ([10, 11, 0, 1, 2].includes(now.getMonth()) ? 'heat' : 'cool');
  // How big the system is: its outdoor unit, then its coil or air handler
  const tons = s => ['out', 'coil', 'in'].map(p => s.units[p] && s.units[p].kind !== 'furnace' ? Number(RC.plate.read(s.units[p], p).tons) || 0 : 0).find(Boolean) || 0;

  // A call from the other device brings along what it shows because that device had learned it: their words, what they recommend, and prices
  // (call.from). They count on this call, ahead of what this device learned, and behind what's changed on the call itself.
  const know = (call, M) => !call.from ? M : { ...M, words: { ...M.words, ...call.from.words }, rec: { ...M.rec, ...call.from.rec }, price: { ...M.price, ...call.from.price } };

  // ---- everything that needs something, on every system: problems first found by a reading, then parts marked by hand.
  // Each one: key (the system and the check or part), si (which system), checks, part, open (a check-first with no answer yet),
  // id, f (what the app would call it, for learning), name, reads, rec, recs, others, last, and the answer behind it (a).
  const partSlug = p => p.toLowerCase().replace(/[^a-z]+/g, '-'), PART_OF = Object.fromEntries(PARTS.map(p => [partSlug(p), p]));
  const spec = (id, missing) => {
    if (W.PROBLEMS[id]) return W.PROBLEMS[id];
    const p = id.slice(5), x = W.PARTS[p], many = /s$/.test(p); // heat strips
    return { name: p + (missing ? many ? ' are missing' : ' is missing' : many ? ' need attention' : ' needs attention'), reads: x.reads, part: p, rec: x.rec, also: x.could };
  };
  const found = (call, L) => call.sys.flatMap((s, si) => {
    const list = [], M = know(call, L);
    for (const c of C.taken(s)) {
      const a = RC.answers.get(s, c);
      if (a.kind !== 'fault' && a.kind !== 'check') continue;
      if (s.left[c]) continue;
      // the condenser fan side joins the compressor side of the same capacitor
      const side = c === 'capf' && a.kind === 'fault' && !a.high && list.find(x => x.checks[0] === 'cap' && x.a.kind === 'fault' && !x.a.high);
      if (side && !Object.keys(s.fixes[c] || {}).length) {
        const both = side.a.id === 'deadcap' && a.id === 'deadcapf' ? 'deadboth' : 'weakboth';
        Object.assign(side, { f: both, checks: ['cap', 'capf'], a: { ...side.a, id: both, name: W.PROBLEMS[both].name, why: 'The compressor side is at ' + Math.round(side.a.percent) + ' % and the fan side is at ' + Math.round(a.percent) + ' %.', say: '', gauge: null, both: true, rows: [...side.a.rows, ...a.rows] } });
        continue;
      }
      // the same check-first from two readings is one thing to check
      const twin = list.find(x => x.a.kind === a.kind && x.a.id === a.id);
      if (twin) { twin.checks.push(c); twin.a = { ...twin.a, look: uniq([...twin.a.look, ...a.look]), finds: uniq([...twin.a.finds, ...a.finds]) }; continue; }
      list.push({ checks: [c], a, f: a.kind === 'check' ? 'first:' + a.id : a.id, k: c });
    }
    const real = list.map(x => entry(x, s, si, M)), taken = real.filter(x => !x.open).map(x => x.part);
    for (const p in s.marks) if (s.marks[p] !== 'Good' && !s.left['p:' + p] && !taken.includes(p) && !taken.includes(spec((s.fixes['p:' + p] || {}).id || 'part:' + p).part))
      real.push(entry({ checks: [], a: null, f: 'part:' + p, k: 'p:' + p, mark: p, missing: s.marks[p] === 'Missing' }, s, si, M));
    // two readings that turned out to be the same problem are one problem
    const out = [];
    for (const x of real) { const same = !x.open && !x.ownName && out.find(y => !y.open && !y.ownName && y.id === x.id); if (same) { same.also.push(x.k); same.checks.push(...x.checks); } else out.push(x); }
    return out.sort((x, y) => PARTS.indexOf(x.part) - PARTS.indexOf(y.part));
  });
  const entry = (x, s, si, M) => {
    const fix = s.fixes[x.k] || {}, isCheck = !!x.a && x.a.kind === 'check', open = isCheck && !fix.id && !fix.name, last = M.last[x.f] || null, T = t => words(s, t), hpOnly = id => !(W.PROBLEMS[id] || {}).hp || C.isHP(s);
    const base = { ...x, si, key: si + 1 + '.' + (x.mark ? partSlug(x.mark) : x.k), also: [], open, last };
    if (isCheck) base.first = T(x.a.name);
    if (open) return { ...base, id: '', part: RC.answers.FIRST[x.a.id].part, name: T(x.a.name), reads: '', rec: '', recs: [], others: uniq([last && last.id, ...x.a.finds]).filter(hpOnly) };
    // own words on a check-first have no cause of the app's behind them, so what to recommend is asked
    const own = isCheck && !fix.id, id = own ? '' : fix.id || x.f, P = own ? { name: '', reads: '', part: RC.answers.FIRST[x.a.id].part, rec: uniq(x.a.finds.map(f => W.PROBLEMS[f].rec[0])), also: [], ask: true } : spec(id, x.missing), mine = !own && M.words[id] || {};
    const key = own ? x.f : id, rec = fix.rec !== undefined ? fix.rec : M.rec[key] !== undefined ? M.rec[key] : P.ask ? '' : P.rec[0] || '';
    const could = isCheck ? x.a.finds : [x.f, ...spec(x.f, x.missing).also, ...(P.also || [])];
    return { ...base, id, part: P.part, ownName: fix.name || '', learnKey: key, app: { name: T(P.name), reads: T(P.reads) }, name: fix.name || mine.name || T(P.name), mine: !fix.name && !!mine.name && mine.name !== T(P.name), reads: fix.reads !== undefined ? fix.reads : mine.reads !== undefined ? mine.reads : T(P.reads),
      rec, same: fix.rec === undefined && M.rec[key] !== undefined && !!rec && rec !== (P.ask ? '' : P.rec[0]), recs: uniq([rec, ...(M.own[key] || []), ...P.rec]), others: uniq([last && last.id, ...could]).filter(o => o !== id && hpOnly(o)) };
  };
  const problems = (call, M) => found(call, M).filter(x => !x.open);

  // ---- what gets recommended becomes the three options
  const line = (M, n, x) => ({ n, p: M.price[n] || '', k: x ? x.key : '', s: x ? x.si : 0 });
  // old: the problem that leads the options of a call from Versions 1 to 4 (call.old). What goes with a furnace's part was another pair then
  const offer = (L, M, old) => {
    const want = L.filter((x, i) => x.rec && L.findIndex(y => y.rec === x.rec && y.si === x.si) === i);
    if (!want.length) return blank();
    const hard = want.find(x => x.rec === 'Hard start kit'), rest = want.filter(x => x !== hard), fix = rest.map(x => line(M, x.rec, x)), lead = rest[0] || hard;
    const plain = n => ({ ...line(M, n), s: lead.si }), make = list => list.map((it, i) => ({ id: 'o' + (i + 1), t: TIERS[i], it }));
    if (!fix.length) { const h = line(M, 'Hard start kit', hard), c = plain('New capacitor'); return make([[h], [h, c], [h, c, plain('Surge protector')]]); }
    const two = !(lead.key === old && W.LATER.includes(lead.part)) && W.PAIRS[lead.part] || W.PAIRS.any, up = hard ? line(M, 'Hard start kit', hard) : plain(two[0]), top = hard && two[1] === 'Hard start kit' ? two[0] : two[1];
    const has = (list, l) => list.some(y => y.n === l.n && y.s === l.s), all = has(fix, up) ? fix : [...fix, up], best = plain(top);
    return make([fix, all, has(all, best) ? all : [...all, best]]);
  };
  // Options changed by hand are never made over: lines of a problem that's gone leave, a changed recommendation is swapped, and a
  // new problem's line joins the same tier. A line is on an option only once. cut: the problems whose line was taken off this option by hand.
  // It stays off until it's added again. (Versions 1 to 3 didn't note them: there it's what was offered, and isn't on it.)
  const twin = l => m => m.n === l.n && m.s === l.s;
  // The same line is the same on every option. So one that's on the call already comes on another option as it is there, with its price and
  // the words that were typed for it, and not with what was learned
  const as = (call, l) => { const m = call.os.flatMap(o => o.it).find(twin(l)); return m ? { ...m, k: l.k, p: m.p || m.typed ? m.p : l.p } : l; };
  const merge = (call, L, M) => {
    const want = offer(L, M, call.old), at = k => L.find(x => x.key === k && x.rec);
    const os = call.os.map(o => {
      // one that was added by hand is the one that stays
      const due = ((want.find(y => y.t === o.t) || {}).it || []).filter(l => l.k), own = o.it.filter(l => !l.k), it = [], put = l => { if (!it.some(twin(l)) && !(l.k && own.some(twin(l)))) it.push(l); };
      const cut = o.cut || due.filter(l => call.keys.includes(l.k) && !o.it.some(m => m.k === l.k || twin(l)(m))).map(l => l.k);
      for (const l of o.it) if (!l.k) put(l); else if (at(l.k)) put(at(l.k).rec !== l.n ? as(call, line(M, at(l.k).rec, at(l.k))) : l);
      for (const l of due) if (!cut.includes(l.k)) put(as(call, l));
      return { ...o, it, cut };
    });
    // one without a price takes the other one's
    const all = os.flatMap(o => o.it); for (const l of all) if (!l.p) { const m = all.find(x => x.p && twin(l)(x)); if (m) { l.p = m.p; if (m.typed) l.typed = 1; } }
    return os;
  };
  // by hand: a line comes off one option, or goes on it
  const cutLine = (call, o, i, learned) => { const l = o.it[i]; call.touched = true; if (o.cut) o.cut = uniq([...o.cut, l.k, ...problems(call, learned).filter(x => x.rec === l.n && x.si === l.s).map(x => x.key)]); o.it.splice(i, 1); };
  const addLine = (call, o, l) => { call.touched = true; if (o.cut) o.cut = o.cut.filter(k => k !== l.k); o.it.push(as(call, l)); };
  const settle = (call, learned) => {
    const M = know(call, learned), L = problems(call, M);
    call.os = call.touched ? merge(call, L, M) : offer(L, M, call.old);
    call.keys = L.filter(x => x.rec).map(x => x.key);
    // What was typed on the other device for a line that isn't on here (js/merge.js). When what it's for gets recommended here too, the line goes
    // where it stands over there, but not on an option it was taken off. And a line that comes on gets the price and the words
    const wait = call.touched && call.typed || {}, named = k => { const [, s, n] = JSON.parse(k); return call.os.flatMap(o => o.it).filter(l => l.s === s && l.n === n); };
    for (const k in wait) if (k.startsWith('["line"') && !named(k).length) for (const [id, p] of wait[k]) {
      const o = call.os.find(o => o.id === id), x = L.find(x => x.key === p && x.rec === JSON.parse(k)[2]); if (o && x && !o.cut.includes(p)) o.it.push(line(M, x.rec, x));
    }
    for (const k in wait) {
      const [w] = JSON.parse(k), same = named(k); if (!same.length) continue;
      if (w !== 'line' && !same.some(l => w === 'price' ? l.typed : l[w] !== undefined)) for (const l of same) { l[w === 'price' ? 'p' : w] = wait[k]; if (w === 'price') l.typed = 1; }
      delete wait[k]; if (!Object.keys(wait).length) delete call.typed;
    }
    if (!call.os.some(o => o.id === call.rec)) call.rec = (call.os.find(o => o.t === 'mid') || call.os[0]).id;
    return call;
  };
  const money = p => Number(p) || 0, total = o => o.it.reduce((a, l) => a + money(l.p), 0);

  // ---- what goes along to the other device: what the call shows because it was learned here. Nothing else that was learned leaves.
  // Options that were changed by hand stay as they are, so what their lines are for goes along even when it's the app's own idea. And every
  // price that's on them, for a line that only gets on the other one's options later
  const usual = id => { const P = !id || id.startsWith('first:') ? { rec: [] } : spec(id); return P.ask ? '' : P.rec[0] || ''; };
  const shows = (call, learned) => {
    const M = know(call, learned), f = { words: {}, rec: {}, price: {} };
    for (const x of problems(call, M)) {
      const fix = call.sys[x.si].fixes[x.k] || {};
      if (x.id && M.words[x.id] && (fix.name === undefined || fix.reads === undefined)) f.words[x.id] = M.words[x.id];
      if (fix.rec === undefined && (call.touched || M.rec[x.learnKey] !== undefined)) f.rec[x.learnKey] = x.rec;
    }
    for (const o of call.os) for (const l of o.it) if (l.p) f.price[l.n] = l.p;
    return ['words', 'rec', 'price'].some(b => Object.keys(f[b]).length) ? f : null;
  };

  // ---- what it learns from a call when it's finished. Hands back how many things were new.
  const learn = (call, M) => {
    let n = 0; const said = new Set(), put = (box, k, v) => { said.add(box + '|' + k); if (JSON.stringify(M[box][k]) !== JSON.stringify(v)) { M[box][k] = v; n++; } }, unput = (box, k) => { said.add(box + '|' + k); if (M[box][k] !== undefined) { delete M[box][k]; n++; } };
    for (const x of problems(call, M)) {
      const s = call.sys[x.si], fix = s.fixes[x.k] || {}, isCheck = !!x.first;
      if (fix.id && fix.id !== x.f) put('last', x.f, { id: fix.id });
      else if (isCheck && !fix.id && fix.name) put('last', x.f, { name: fix.name, reads: fix.reads || '' });
      if (x.id && (fix.name || fix.reads !== undefined)) { if (x.name === x.app.name && x.reads === x.app.reads) unput('words', x.id); else put('words', x.id, { name: x.name, reads: x.reads }); }
      if (fix.rec !== undefined) {
        if (fix.rec === usual(x.id)) unput('rec', x.learnKey); else put('rec', x.learnKey, fix.rec);
        if (fix.rec && !W.LINES[fix.rec]) M.own[x.learnKey] = uniq([fix.rec, ...(M.own[x.learnKey] || [])]);
      }
    }
    for (const o of call.os) for (const l of o.it) if (l.typed && l.p) put('price', l.n, l.p);
    // what came along from the other device's memory only fills in what this one didn't know yet
    for (const b of ['words', 'rec', 'price']) for (const [k, v] of Object.entries((call.from || {})[b] || {})) if (M[b][k] === undefined && !said.has(b + '|' + k) && !(b === 'rec' && v === usual(k))) { put(b, k, v); if (b === 'rec' && v && !W.LINES[v]) M.own[k] = uniq([v, ...(M.own[k] || [])]); }
    return n;
  };

  RC.call = { fresh, system, nothing, empty, used, hp, words, side, tons, know, shows, found, problems, offer, settle, cutLine, addLine, total, money, learn, spec, partSlug, PART_OF, uniq, TIERS, MOST: 6 };
})(window.RC = window.RC || {});
