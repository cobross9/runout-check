// A call that Versions 1 to 4 saved or sent, made into one of today's. The temperature rise was a part of Gas input then, and a heat pump's
// split with its heat on was shown as one. It's a test of its own now, so its numbers and what was said about them go there. What the call's
// log says about them goes along under the same stamps (js/merge.js), so none of it looks new to send, and two devices get the same.
(RC => {
  const C = RC.checks, has = C.has, key = (...k) => JSON.stringify(k), RISE = ['gasReturn', 'gasSupply', 'riseFrom', 'riseTo'], METER = ['gasInput', 'gasDial', 'gasSeconds'], AIR = { returnAir: 'gasReturn', supplyAir: 'gasSupply' };

  const num = (s, f) => has(s.v[f]) ? Number(s.v[f]) : undefined, some = (s, list) => list.some(f => has(s.v[f]));
  // which of the two led the answer of Gas input then, and how each one stood: { gas, rise, first }
  const both = s => {
    const back = num(s, 'gasReturn'), up = num(s, 'gasSupply'), gas = RC.rules.gas({ nameplate: C.val(s, 'gasInput'), dial: num(s, 'gasDial') || 1, seconds: num(s, 'gasSeconds') }).level, rise = RC.rules.rise({ rise: back === undefined || up === undefined ? null : Math.round((up - back) * 10) / 10, from: num(s, 'riseFrom'), to: num(s, 'riseTo') }).level;
    return { gas, rise, first: gas === 'fault' ? 'gas' : rise === 'fault' ? 'rise' : gas === 'check' ? 'gas' : rise === 'check' || !some(s, METER) ? 'rise' : 'gas' };
  };
  // log and asked (which questions were open over there) come beside the call when it's from a file (js/parcel.js)
  const older = (call, log = call.log, asked = {}) => {
    if (call.v >= 2) return call;
    const at = log ? log.at : {}, now = {}, tests = {}; // now: what a thing is called today, tests: the numbers that belong to the rise today
    const same = (from, to) => { if (at[from]) at[to] = at[from].slice(); now[from] = to; }, out = k => { delete at[k]; };
    // What was taken back or taken out here before (its stamp says that it's empty) has to be known under its new name too. Without that the
    // other device's would look new, and come back in
    const empty = Object.fromEntries(Object.entries(at).filter(([, x]) => x[0] === '')), off = (from, to, there) => { if (empty[from] && !there && !at[to]) at[to] = empty[from].slice(); };
    const leave = (s, i, id, was) => { if (s.left[id]) return; s.left[id] = 1; const d = at[key('did', i, was)]; if (d) at[key('left', i, id)] = d.slice(); };
    call.sys.forEach((s, i) => {
      const skipped = (f, from, to) => { if (s.skip[from + '.' + f]) { if (to) { s.skip[to + '.' + f] = 1; same(key('skip', i, from + '.' + f), key('skip', i, to + '.' + f)); } delete s.skip[from + '.' + f]; } out(key('skip', i, from + '.' + f)); };
      if (s.did.gas) {
        const rise = some(s, RISE), meter = some(s, METER);
        if (rise) {
          // what was changed about the answer belongs to the one that led it then
          const { gas: g, rise: r, first: led } = both(s), was = i + 1 + '.gas', is = i + 1 + '.rise';
          s.did.rise = 1; same(key('did', i, 'gas'), key('did', i, 'rise')); tests[i] = RISE;
          if (s.left.gas && led === 'rise') { s.left.rise = 1; same(key('left', i, 'gas'), key('left', i, 'rise')); }
          // The other one was only a line to look at behind it, and no problem of its own. So it's left out here, and a tap on Found brings it back
          if (led === 'gas' && (r === 'fault' || r === 'check')) leave(s, i, 'rise', 'gas'); else if (led === 'rise' && g === 'check') leave(s, i, 'gas', 'gas');
          if (led === 'rise') {
            if (s.fixes.gas) { s.fixes.rise = s.fixes.gas; delete s.fixes.gas; }
            for (const part of ['', 'words', 'rec']) { same(key('fix', i, 'gas', part), key('fix', i, 'rise', part)); out(key('fix', i, 'gas', part)); }
            call.keys = call.keys.map(k => k === was ? is : k);
            for (const o of call.os) { for (const l of o.it) if (l.k === was) l.k = is; if (o.cut) o.cut = o.cut.map(k => k === was ? is : k); same(key('cut', o.id, was), key('cut', o.id, is)); out(key('cut', o.id, was)); }
          }
        }
        for (const f of RISE) skipped(f, 'gas', rise ? 'rise' : '');
        if (!meter) { delete s.did.gas; out(key('did', i, 'gas')); if (s.left.gas) delete s.left.gas; out(key('left', i, 'gas')); for (const f of METER) skipped(f, 'gas', ''); }
      }
      const back = num(s, 'returnAir'), up = num(s, 'supplyAir'), hot = C.isHP(s) && s.did.split && back !== undefined && up !== undefined && (RC.rules.split({ returnAir: back, supplyAir: up }).level === 'reversed' || s.run === 'heat' && up > back);
      // the rise in Gas input has numbers of its own: this one stays a split, and what that would say about the cooling is left out
      if (hot && some(s, ['gasReturn', 'gasSupply'])) leave(s, i, 'split', 'split');
      else if (hot) {
        const had = Object.keys(s.skip).filter(k => k.startsWith('split.')), old = { returnAir: s.v.returnAir, supplyAir: s.v.supplyAir };
        C.takeOut(s, 'split'); s.did.rise = 1; same(key('did', i, 'split'), key('did', i, 'rise')); tests[i] = [...(tests[i] || []), 'gasReturn', 'gasSupply'];
        for (const f in AIR) { s.v[AIR[f]] = old[f]; const k = key('v', i, f); if (at[k]) at[key('v', i, AIR[f])] = at[k].slice(); if (!has(s.v[f])) now[k] = key('v', i, AIR[f]); }
        for (const f of ['returnAir', 'supplyAir', 'wetBulb', 'supplyWet']) if (!has(s.v[f])) out(key('v', i, f));
        for (const k of had) out(key('skip', i, k)); for (const k of [key('did', i, 'split'), key('left', i, 'split'), ...['', 'words', 'rec'].map(p => key('fix', i, 'split', p))]) out(k);
      }
      for (const box of ['did', 'left']) off(key(box, i, 'gas'), key(box, i, 'rise'), s[box].rise);
      for (const part of ['', 'words', 'rec']) off(key('fix', i, 'gas', part), key('fix', i, 'rise', part), s.fixes.rise);
      for (const f of RISE) off(key('skip', i, 'gas.' + f), key('skip', i, 'rise.' + f), s.skip['rise.' + f]);
      delete s.run; out(key('run', i)); // which way a heat pump ran is on the page now, not in the system
      // Since Version 5 fewer answers are sure, and some of them say something else. What was a problem on this call stays the one it was, as
      // long as its numbers do (before, in js/answers.js): one the readings said, or a check-first that was answered. So does a rise that's only
      // numbers today, because there's an air handler on the call by now
      for (const id of ['cool', 'air', 'gas', 'rise']) if (s.did[id]) {
        const then = RC.answers.before(s, id), today = RC.answers.get(s, id), fix = s.fixes[id] || {};
        if ((then.kind === 'fault' || then.kind === 'check' && (fix.id || fix.name || today.kind === 'note')) && (then.kind !== today.kind || then.id !== today.id)) (s.old = s.old || {})[id] = [RC.answers.print(s, id)];
      }
    });
    // The same for options that nobody changed by hand: the first one's first line is for the problem that leads them
    const lead = !call.touched && call.os[0] && call.os[0].it.find(l => l.k), led = lead && RC.call.problems(call, RC.call.nothing()).find(x => x.key === lead.k);
    if (led && RC.words.LATER.includes(led.part)) call.old = led.key;
    // the questions that are still open, here or over there
    const named = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [now[k] || k, v]));
    for (const q of call.asks || []) {
      q.k = q.k.map(k => now[k] || k); for (const box of ['a', 'b', 'd']) q[box] = named(q[box]);
      if (q.did) q.did = RC.call.uniq(q.did.map(id => /^(gas|split)$/.test(id) && q.k.some(k => { const [kind, i, f] = JSON.parse(k); return kind === 'v' && (tests[i] || []).includes(f); }) ? 'rise' : id));
    }
    for (const k of Object.keys(asked)) if (now[k] && now[k] !== k) { asked[now[k]] = asked[k]; delete asked[k]; }
    call.v = 2; return call;
  };
  // One that's saved on this device. When something in it is broken it stays just as it was: the app says so, and puts it aside (js/start.js)
  older.saved = call => { if (!call || call.v >= 2) return call; try { return older(JSON.parse(JSON.stringify(call))); } catch (e) { return call; } };
  // where the app was left, when that was at something that's part of the rise now
  older.at = (at, call) => String(at || '').replace(/^(#\/(?:ask|fix|missing)\/\d\.)gas(?=\/(?:gasReturn|gasSupply|riseFrom|riseTo)$)/, '$1rise')
    .replace(/^(#\/(?:about|show)\/)(\d)\.(gas|split)(?=[/?]|$)/, (m, a, n, id) => { const s = call.sys[n - 1], did = (s || {}).did || {}; return a + n + '.' + (did.rise && (!did[id] || id === 'gas' && both(s).first === 'rise') ? 'rise' : id); });
  RC.older = older;
})(window.RC = window.RC || {});
