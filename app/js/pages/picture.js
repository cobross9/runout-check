// Readings from a picture: a screenshot of the meter app, or a photo of a meter. js/shot.js knows three of its screens. What one says is
// looked over first, one picture after the other, and nothing goes into the call before Use it. One it can't read stays on the screen while
// its numbers are typed. The pictures are only in memory, and they're gone when their page is left. Two kinds stay with the call, so the
// customer can see them: a capacitor's, and the one the starting amps were typed from.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, T = RC.photos, P = RC.pages, D = RC.acts;
  // K, what was picked: n (which system), key, id, how and f (the number it was picked from; without one it was the list of checks), list,
  // i (the one that's up), put (the checks something went into), gave (that number was on one of them).
  // One of list: step (read, got or bad), r (what js/shot.js read), refr (the refrigerant, null while it's still being looked for), motor and
  // run (what was picked when the picture can't say it), keep (a capacitor's part of the screen, for the customer).
  // H, the one beside the number that's being typed: { n, ids (the checks it's for), m (the picture), kept }
  let K = null, H = null, ctl = null, count = 0;
  const drop = () => { if (ctl) ctl.abort(); ctl = null; if (K) for (const m of K.list) if (m.url) URL.revokeObjectURL(m.url); K = H = null; };
  const spot = k => ({ si: k.n - 1, n: k.n, id: k.id }), home = (key, how, f) => f ? `#/${how}/${key}/${f}` : '#/check/' + key, here = () => RC.nav.here().startsWith('#/picture/');
  const address = k => '#/picture/' + [k.i + 1, k.key, k.how, k.f].filter(Boolean).join('/'), go = to => here() ? RC.nav.swap(to) : RC.nav.go(to);

  // ---- picking them. On a phone that's the pictures that are there already, never the camera: the screenshot was just taken
  D.addPicture = (key, how, f) => {
    const id = key.slice(2);
    // only the refrigerant takes the reader's engine. It starts while the picture is being picked
    if (!C.CAPS[id] && id !== 'comp') RC.reader.wake().catch(() => {});
    A.pick({ many: true }, files => {
      drop(); const k = K = { n: Number(key[0]), key, id, how: how || '', f: f || '', i: 0, put: [], gave: false, list: files.map(file => ({ id: ++count, file, step: 'read', why: '', url: '', w: 4, h: 3, r: null, refr: '', motor: '', run: '', keep: null })) };
      RC.nav.go(address(k)); all(k);
    });
  };

  // ---- reading them, one after the other. The first one is up right away
  const NAMES = { heatSuction: 'suction', heatHead: 'head', heatReturn: 'returnAir', gasReturn: 'returnAir', gasSupply: 'supplyAir' }, asked = k => C.CAPS[k.id] ? k.f.slice(k.id.length).toLowerCase() : NAMES[k.f] || k.f;
  const all = async k => {
    const { signal } = ctl = new AbortController();
    for (const m of [...k.list]) { try { await one(k, m, signal); } catch (e) { m.step = 'bad'; m.why = e && e.code || ''; } if (K !== k) return; if (here()) up(k); }
  };
  const one = async (k, m, signal) => {
    const c = await RC.reader.open(m.file);
    try {
      if (K !== k) return; m.w = c.width; m.h = c.height; m.url = T.url(c, 2752); if (k.list[k.i] === m) A.draw();
      await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30))); if (K !== k) return;
      const r = m.r = await RC.shot.scan(c, asked(k)); if (K !== k) return;
      if (r && r.kind === 'cap') m.keep = cut(c, r.part);
      if (r && r.kind === 'cool') look(k, m, RC.shot.which(c, r.size, m.file, { signal }));
      m.step = r ? 'got' : 'bad';
    } finally { c.width = c.height = 0; }
  };
  // The refrigerant takes a moment more. The numbers are up meanwhile, and after 6 seconds they don't wait for it any longer
  const look = (k, m, found) => {
    const set = x => { if (K !== k || m.refr === x) return; m.refr = x; if (here() && k.list[k.i] === m) A.draw(); }; m.refr = null;
    const t = setTimeout(() => { if (m.refr === null) set(''); }, 6000); found.catch(() => '').then(x => { clearTimeout(t); set(x || ''); });
  };
  // the part of the screen with a capacitor's numbers, without the rings: that's what the customer sees
  const cut = (c, [x, y, w, h]) => {
    const o = document.createElement('canvas'); o.width = Math.round(w * c.width); o.height = Math.round(h * c.height); o.getContext('2d').drawImage(c, -Math.round(x * c.width), -Math.round(y * c.height));
    const pair = { big: T.copy(o, 2048, .9), small: T.copy(o, 400, .8), fit: true }; o.width = o.height = 0; return pair;
  };
  // The one that's up was read, or another one came up. One it can't read waits until the others are done
  const up = k => {
    const m = k.list[k.i]; if (m.step !== 'bad') return A.draw();
    if (k.list.some((x, j) => j > k.i && x.step !== 'bad')) { k.list.push(...k.list.splice(k.i, 1)); return up(k); }
    // picked from a number that's still missing: that's the one to type
    if (k.f && !k.gave && m.why !== 'photo') {
      const to = home(k.key, k.how, k.f); H = { n: k.n, ids: [k.id], m, kept: false };
      A.now.note = { at: to, say: 'I can’t read this one yet. Type what it says.' + (stays(k.id, k.f) ? ' Your picture stays with it.' : '') }; return RC.nav.back(to);
    }
    A.draw();
  };
  const next = k => { if (k.i + 1 >= k.list.length) return done(k); k.i++; go(address(k)); if (k.list[k.i].step === 'bad') up(k); };

  // ---- what goes in from one of them: { id (the check), title, ask (motor or run, when the picture can't say), list: { f, v, l, was }, marks
  //      (a ring for each), says, refr (goes in too), wait (still looking for the refrigerant) }
  const CAP = { rated: 'Rated', measured: 'Measured', amps: 'Amps', volts: 'Volts' }, HEAT = { suction: 'heatSuction', head: 'heatHead' }, RISE = { returnAir: 'gasReturn', supplyAir: 'gasSupply' };
  const nameOf = (s, id) => id === 'gas' ? 'Temperature rise' : RC.call.words(s, C.name(s, id)), minus = t => String(t).replace('-', '−');
  const plan = (k, m) => {
    const s = A.call.sys[k.n - 1], v = m.r.v, kind = m.r.kind, p = { s, id: '', ask: '', title: '', says: [], refr: '', wait: false }; let to = f => f;
    if (kind === 'cap') {
      // the motor whose number it was picked from. A second one in the same go is another motor's
      if (C.CAPS[k.id] && !k.put.includes(k.key)) p.id = k.id; else { p.ask = 'motor'; p.id = m.motor; }
      to = f => (p.id || 'cap') + CAP[f]; p.title = p.id ? nameOf(s, p.id) : 'Capacitor';
    } else if (kind === 'cool') {
      // a heat pump is asked about once
      const run = k.id === 'cool' || k.id === 'heat' ? k.id : C.isHP(s) ? s.run || '' : 'cool';
      if (run) p.id = run; else { p.ask = 'run'; p.id = m.run; }
      if (p.id === 'heat') to = f => HEAT[f]; p.title = nameOf(s, p.id || 'cool');
    } else {
      // Supply warmer than return: the heat is on. With a gas furnace that's the temperature rise. No indoor unit in the call counts as one,
      // like on the list of checks, but not with a heat pump outside
      const warm = Number(v.supplyAir) > Number(v.returnAir), cold = Number(v.supplyAir) < Number(v.returnAir), only = !v.supplyAir !== !v.returnAir, gas = C.fits(s, 'gas') && !(C.isHP(s) && !s.units.in), heat = C.heatOn(s, Number(v.returnAir), Number(v.supplyAir));
      if (k.id === 'heat' && v.returnAir && (warm || only)) { p.id = 'heat'; to = f => f === 'returnAir' ? 'heatReturn' : ''; }
      else if (warm && gas || only && k.id === 'gas') { p.id = 'gas'; to = f => RISE[f]; }
      else { p.id = 'split'; if (heat) to = f => RISE[f] ? f : ''; } // a heat pump's heat: the two temperatures, and no wet bulbs
      p.title = nameOf(s, p.id === 'split' && heat ? 'gas' : p.id); if (warm && p.id !== 'heat') p.says.push('The supply is warmer than the return, so the heat is on.');
      if (cold && k.id === 'gas') p.says.push('The supply is colder than the return, so the cooling is on.');
    }
    p.marks = m.r.marks.filter((r, i) => to(Object.keys(v)[i])); p.list = Object.keys(v).map(f => ({ f: to(f), v: String(Number(v[f])) })).filter(x => x.f).map(x => { const old = p.id ? now(s, p.id, x.f) : ''; return { ...x, l: C.FIELDS[x.f].label.replace(' size', ''), was: C.has(old) && Number(old) !== Number(x.v) ? String(old) : '' }; });
    if (kind === 'cool') coolant(p, s, m.refr);
    // the size it had goes out when only the amps and the volts are on this one
    if (kind === 'cap' && p.id && sized(p) && !p.list.some(x => x.f === p.id + 'Measured')) { const old = now(s, p.id, p.id + 'Measured'); if (C.has(old) && s.did[p.id]) p.says.push(`Your measured size was ${old}. These take its place.`); }
    if (k.f && !k.gave && p.id && !p.says.length && !p.list.some(x => x.f === k.f)) p.says.push(C.FIELDS[k.f].label + ' is still missing.');
    return p;
  };
  // does it say how big the capacitor measured, by itself or by its amps and volts
  const sized = p => p.list.some(x => /(Measured|Amps|Volts)$/.test(x.f));
  // what's in the call now. A capacitor's size may have come from its amps and volts
  const now = (s, id, f) => { const g = f === id + 'Measured' && s.did[id] && RC.answers.get(s, id).gauge; return g ? g.value : C.get(s, f); };
  // the refrigerant goes in when the call has none. A different one is only said
  const coolant = (p, s, got) => {
    const have = C.get(s, 'refr'), known = RC.pt.ORDER.includes(got), name = known ? RC.pt.name(got) : got; p.wait = got === null; if (!have && (got === null || known)) p.list.push({ l: 'Refrigerant', show: got === null ? '…' : name, was: '' });
    if (!have && known) p.refr = got; else if (got && got !== have) p.says.push(`Your picture says ${name}. ` + (have ? `This call has ${RC.pt.name(have)}.` : 'The app has no pressure chart for it.'));
  };

  // ---- the page: reading one, looking over what it says, or one it can't read
  const motors = s => Object.keys(C.CAPS).filter(id => C.fits(s, id));
  P.picture = (i, key, how, f) => {
    // opened again in the middle of it: the pictures are gone
    const k = K; if (!k || k.key !== key || k.f !== (f || '')) return { to: key ? home(key, how, f) : '#/call' };
    if (Number(i) !== k.i + 1) return { to: address(k) };
    const m = k.list[k.i], s = A.call.sys[k.n - 1], many = k.list.length, of = many > 1 ? `, ${k.i + 1} of ${many}` : '', last = k.i + 1 === many, sys = t => A.on(t, k.n);
    const base = { name: 'picture', title: 'Your picture', step: how === 'missing' ? 0 : how === 'fix' ? A.stepOf(spot(k)) : A.lit(), back: home(key, how, f), k: 'pic' + m.id, on: m.step };
    if (m.step === 'read') return { ...base, picture: m.url ? U.whole(m.url, m.w / m.h, 'Your picture', '<i class="sweep"></i>') : '', words: U.kicker(many > 1 ? `Picture ${k.i + 1} of ${many}` : 'One moment') + U.h('Reading your picture'), foot: U.big('Reading it', { dim: true }) };
    if (m.why === 'photo') return { ...base, picture: U.one('outdoor-unit'), words: U.kicker('Your picture' + of) + U.h('I couldn’t open it') + U.p('Try another one, or type it.'), foot: U.big(!last ? 'Next picture' : k.f && !k.gave ? 'Type it' : 'Go back', { act: 'noPicture' }) };
    if (m.step === 'bad') return {
      ...base, picture: beside(m), after: placed, words: U.kicker(sys('I can’t read this one yet' + of)) + U.h('What does it show?') + U.p('Pick it, then type what it says.', 'hint') + U.rows([{ t: 'Capacitor', act: 'itShows:cap' }, ...C.ORDER.filter(id => !C.CAPS[id] && C.fits(s, id)).map(id => ({ t: C.LIST[id].name, act: 'itShows:' + id }))], true),
      foot: U.big('Don’t use it', { act: 'noPicture', dim: true })
    };
    const p = plan(k, m), pick = p.ask && !p.id, px = r => [r[0] * m.w, r[1] * m.h, r[2] * m.w, r[3] * m.h], size = id => { const g = s.did[id] && RC.answers.get(s, id).gauge; return g ? `Now ${g.value} of ${g.of}` : ''; };
    const rows = p.ask === 'motor' ? motors(s).map(id => ({ t: RC.call.words(s, C.CAPS[id]), m: size(id), on: m.motor === id, act: 'forMotor:' + id })) : p.ask ? [['cool', 'Cooling'], ['heat', 'Heating']].map(([id, t]) => ({ t, on: m.run === id, act: 'itRuns:' + id })) : [];
    return {
      ...base, title: p.title, picture: U.cutout(m, px(m.r.part), p.marks.map(px), 0, 'Your picture'),
      words: U.kicker(sys((m.r.fits ? 'Read from your picture' : 'Check these against your picture') + of)) + `<div class="titled">${U.h(p.title)}${pick ? '' : U.link('Don’t use it', { act: 'noPicture' }, 'quiet')}</div>`
        + `<div class="cells">${p.list.map(x => `<div><b>${U.say(x.show || minus(x.v))}</b><span>${U.say(x.l)}</span>${x.was ? `<i>was ${U.esc(minus(x.was))}</i>` : ''}</div>`).join('')}</div>` + p.says.map(t => U.p(t, 'strong')).join('')
        + (p.ask ? U.p(p.ask === 'motor' ? 'Which motor is it for?' : 'Is it cooling or heating?', 'strong') + U.rows(rows, true) : ''),
      foot: pick ? U.big('Don’t use it', { act: 'noPicture', dim: true }) : p.wait ? U.big('Reading it', { dim: true }) : U.big('Use it', { act: 'usePicture' })
    };
  };
  D.forMotor = id => { K.list[K.i].motor = id; A.draw(); };
  D.itRuns = id => { K.list[K.i].run = id; A.draw(); };
  D.noPicture = () => next(K);
  D.usePicture = () => {
    const k = K, m = k && k.list[k.i]; if (!m || m.step !== 'got') return; const p = plan(k, m), { s, id } = p; if (!id || p.wait) return;
    A.change(() => {
      if (m.r.kind === 'cool' && C.isHP(s)) s.run = id; // asked once for each system. After that, the way it ran last
      if (p.refr) C.put(s, id, 'refr', p.refr);
      // a new size takes the place of the old one, and so do its amps and volts: they never get mixed
      if (m.r.kind === 'cap' && sized(p)) for (const x of ['Measured', 'Amps', 'Volts']) delete s.v[id + x];
      // the rise by itself: the gas meter isn't part of it, so that isn't asked
      if (id === 'gas' && !s.did.gas) for (const x of ['gasInput', 'gasDial', 'gasSeconds']) if (!C.has(s.v[x])) s.skip['gas.' + x] = 1;
      for (const x of p.list) if (x.f) C.put(s, id, x.f, x.v);
    }, true);
    A.now.num = null; if (k.f && p.list.some(x => x.f === k.f)) k.gave = true; used(k, id);
    if (m.keep) A.addPhotos([m.keep], { s: k.n - 1, of: id, swap: (T.find(k.n - 1, id) || {}).id });
    next(k);
  };
  const used = (k, id) => { const key = k.n + '.' + id; if (!k.put.includes(key)) k.put.push(key); };

  // ---- all of them are looked over: only what's still missing gets asked
  const done = k => {
    const { n, how, f } = k, si = n - 1, s = A.call.sys[si]; if (!k.put.length) return RC.nav.back(home(k.key, how, f));
    const one = k.put[0].slice(2), is = (k.put.length > 1 ? 'Your pictures are in' : nameOf(s, one) + (/^(cool|heat|comp)$/.test(one) ? ' are in' : ' is in')) + (A.call.sys.length > 1 ? ` for System ${n}` : '') + '.';
    const ask = to => { A.now.note = { at: to, kicker: is + ' Still missing:' }; go(to); }, gap = () => { const g = A.gaps()[0]; if (g) ask(A.gapPage(g)); else go('#/found'); };
    let id = f ? k.id : k.put.length > 1 ? '' : one;
    if (f && !k.gave) {
      // none of them had the number it was picked from: back to it. But with the heat on there's no split to go on with, and it was the rise
      if (k.id === 'split' && how === 'ask' && k.put.includes(n + '.gas')) id = 'gas';
      else { const to = home(k.key, how, f); A.now.note = { at: to, kicker: is + (C.has(C.get(s, f)) ? '' : ' Still missing:') }; return RC.nav.back(to); }
    } else if (how === 'fix') return RC.nav.back(A.numbersOf(si, id));
    if (how === 'missing' || !id) return gap();
    const q = C.open(s, id)[0]; if (q) return ask(`#/ask/${n}.${id}/${q}`);
    A.now.far = Math.max(0, A.list().findIndex(x => x.si === si && x.checks.includes(id))); go(A.open(si, id));
  };

  // ---- one it can't read: it takes the drawing's place while its numbers are typed. A tall one is as wide as a phone and scrolls
  const beside = m => `<div class="beside" data-k="b${m.id}" style="--ar:${(m.w / m.h).toFixed(4)}"><img src="${m.url}" alt="Your picture" draggable="false"></div>`;
  // a photo starts at its middle, a screenshot at its top
  const placed = () => { const el = document.querySelector('.beside'); if (el && !el.placed) { el.placed = true; if (Number(el.style.getPropertyValue('--ar')) > .6) el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; } };
  A.beside = (n, ...ids) => H && H.n === n && ids.some(id => H.ids.includes(id)) ? { id: 'b' + H.m.id, html: beside(H.m), placed } : null;
  D.itShows = id => {
    const k = K, si = k.n - 1, s = A.call.sys[si]; H = { n: k.n, ids: id === 'cap' ? motors(s) : [id], m: k.list[k.i], kept: false };
    RC.nav.swap(id === 'cap' ? `#/check/${k.n}/cap` : A.typeAll(si, id));
  };
  // where its numbers get typed: the questions, or the numbers page when they're all in already
  A.typeAll = (si, id) => { const f = C.open(A.call.sys[si], id)[0]; return f ? `#/ask/${si + 1}.${id}/${f}` : A.numbersOf(si, id); };
  // a number was typed from it. A capacitor's picture stays with the reading then, and so does the one of the starting amps
  const stays = (id, f) => C.CAPS[id] ? id : f === 'startAmps' ? 'amps' : '';
  A.typedFrom = (si, id, f) => { const of = stays(id, f); if (!of || !A.beside(si + 1, id) || H.kept) return; H.kept = true; A.addPhotos([H.m.file], { s: si, of, swap: (T.find(si, of) || {}).id }); };
  // its numbers are typed: the next picture comes up, or what's still missing from all of them. false: there was only the one
  A.more = (n, id) => { const k = K; if (!k || k.list.length < 2 || !A.beside(n, id)) return false; if (A.call.sys[n - 1].did[id]) used(k, id); if (k.f && C.has(C.get(A.call.sys[n - 1], k.f))) k.gave = true; H = null; next(k); return true; };

  // the pages that still show it. Anywhere else, the pictures are gone
  const near = at => {
    if (at.startsWith('#/picture/')) { H = null; return true; } if (at === '#/full') return true; if (!H) return false;
    const [, name, key, part] = at.split('/'); if (name === 'check') return part === 'cap' && Number(key) === H.n && H.ids.length > 1;
    const x = /^\d\./.test(key || '') ? A.part(key) : null; if (!x || x.n !== H.n) return false;
    return /^(ask|fix|missing)$/.test(name) ? H.ids.includes(x.id) : name === 'about' && part === 'numbers' && H.ids.some(id => A.numbersOf(x.si, id) === at);
  };
  A.leave.push(() => { if (K && !near(RC.nav.here())) drop(); });
})(window.RC = window.RC || {});
