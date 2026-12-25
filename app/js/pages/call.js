// The call: its units, who it's for, what was read and marked. Then the pages that fill it: the customer, a unit, a plate typed in.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, P = RC.pages, D = RC.acts, I = RC.inputs;
  const PLACES = ['out', 'in', 'coil'], ASKS = { out: 'What’s outside?', in: 'What’s inside?', coil: 'Which coil is on it?' }, KINDS = { out: ['ac', 'hp'], in: ['furnace', 'ah'], coil: ['coil'] };
  const kindOf = (s, place) => place === 'out' ? (C.isHP(s) ? 'Heat pump' : 'Condenser') : place === 'in' ? (RC.pics.handler(s) ? 'Air handler' : 'Gas furnace') : 'Evaporator coil';
  const picOf = (s, place) => place === 'out' ? 'outdoor-unit' : place === 'coil' ? 'evaporator-coil' : RC.pics.group('fur', s);
  // an air handler has its own coil inside
  const places = s => PLACES.filter(p => p !== 'coil' || s.units.coil || !RC.pics.handler(s));
  const nothingRead = call => !call.sys.some(s => C.taken(s).length) && !A.list().length;
  const bare = call => !call.sys.some(s => PLACES.some(p => s.units[p])) && nothingRead(call);

  // the small switch, only when there's a second system. It stays on the kind of page it's on.
  A.which = to => A.call.sys.length < 2 ? '' : `<div class="which${A.call.sys.length > 4 ? ' tight' : ''}">${A.call.sys.map((s, i) => U.btn('', { act: 'system:' + i + ':' + to }, `<span>System </span>${i + 1}`, ` aria-pressed="${i === A.call.at}"`)).join('')}</div>`;
  D.system = (i, to) => { A.change(c => { c.at = Number(i); }, true); RC.nav.swap(to === 'check' ? '#/check/' + (Number(i) + 1) : '#/call'); };

  P.call = () => {
    const call = A.call, si = call.at, s = call.sys[si], n = si + 1, L = A.list(), list = places(s), none = list.filter(p => !s.units[p]).length, empty = bare(call), read = C.taken(s).length, gaps = C.missing(s).length;
    const thing = p => {
      const u = s.units[p];
      return `<div class="thing${u ? '' : ' none'}${A.now.lit === n + '.' + p ? ' new' : ''}">${U.btn('thing-go', { go: `#/unit/${n}.${p}` }, `<span class="thing-pic">${U.img(picOf(s, p))}</span><span class="thing-kind">${kindOf(s, p)}</span><b class="thing-name">${U.say(u ? RC.plate.line(u) : 'None yet')}</b>`)}`
        + U.btn('pill' + (u ? ' small' : ''), { go: `#/plate/${n}.${p}` }, U.icon('pen') + (u ? '' : '<span>Type the plate</span>'), ` aria-label="${u ? 'Change the plate' : 'Type the plate'}"`) + '</div>';
    };
    const parts = RC.call.uniq(L.filter(x => x.si === si && !x.open).map(x => A.short(x.part, s))), marked = parts.join(', ');
    const fact = (l, v, go, m) => U.btn('fact', { go }, `<span>${l}</span><b>${U.say(v)}</b>${m ? `<em>${U.say(m)}</em>` : ''}`);
    const who = `<div class="who${call.why.length > 16 ? ' long' : ''}">${U.btn('who-name' + (call.name || call.addr ? '' : ' new'), { go: '#/customer' }, call.name || call.addr ? U.esc(call.name || 'No name yet') : 'New call<span class="link">Add the customer</span>')}${U.p(call.addr)}${call.why ? U.btn('who-why', { go: '#/customer' }, U.say(call.why)) : ''}</div>`;
    const blank = RC.call.empty(call), back = blank && A.done.length ? U.links([U.link(A.done.length === 1 ? `Put ${A.done[0].call.addr || A.done[0].call.name || 'the last call'} back` : 'Put a call back', { go: '#/back' }, 'quiet')]) : '';
    const first = A.gaps()[0];
    return {
      name: 'call', title: call.name || 'New call', step: 0,
      picture: `<div class="things${list.length > 2 ? ' many' : ''}${none > 1 ? ' few' : ''}">${list.map(thing).join('')}</div>`,
      words: who + A.which('call') + `<div class="facts">${fact('Readings', read ? read + (read === 1 ? ' reading' : ' readings') : 'None yet', read ? `#/readings/${n}` : `#/check/${n}`, gaps ? gaps + ' missing' : '')}${fact('Marked', marked ? marked[0].toUpperCase() + marked.slice(1) : 'Nothing yet', `#/marked/${n}`)}</div>` + back
        + (blank ? `<p class="version">Version ${A.version}${A.ready ? '. Ready with no signal' : ''}</p>` : ''),
      foot: empty ? U.big('Type the plate', { go: `#/plate/${n}.out` }) : nothingRead(call) ? U.big('Take the readings', { go: `#/check/${n}` }) : U.big('Looks right', { go: first ? A.gapPage(first) : '#/found' })
    };
  };

  // ---- the customer
  const draft = () => A.now.who = A.now.who || { name: A.call.name, addr: A.call.addr, why: A.call.why, own: !!A.call.why && !W.REASONS.includes(A.call.why) };
  P.customer = () => {
    const w = draft(), any = !!(w.name.trim() || w.addr.trim() || w.why.trim());
    return {
      name: 'customer', title: 'The customer', step: 0, back: '#/call', cls: 'no-pic-phone', picture: U.one('outdoor-unit'),
      words: U.h('The customer') + U.field('Name', 'who:name', w.name) + U.field('Address', 'who:addr', w.addr, { last: !w.own }) + '<p class="label">What’s the call?</p>'
        + U.chips([...W.REASONS.map(t => ({ t, on: !w.own && w.why === t, act: 'why:' + t })), { t: 'Something else', on: w.own, act: 'whyOwn' }])
        + (w.own ? `<input type="text" class="field" data-in="who:why" aria-label="What’s the call?" value="${U.esc(w.why)}" placeholder="Say it in a few words" autocomplete="off" enterkeyhint="done" data-focus>` : ''),
      foot: U.big(any ? 'Use it' : 'Skip this one', { act: 'useWho', dim: !any })
    };
  };
  I.who = (v, k) => { draft()[k] = v; A.hold(); };
  D.why = t => { const w = draft(); w.why = !w.own && w.why === t ? '' : t; w.own = false; A.hold(); };
  D.whyOwn = () => { const w = draft(); w.own = !w.own; w.why = ''; A.hold(); };
  D.useWho = () => { const w = draft(); A.change(c => { c.name = w.name.trim(); c.addr = w.addr.trim(); c.why = w.why.trim(); }, true); A.now.who = null; RC.nav.back('#/call'); };

  // ---- one unit's own page. Fault codes, manuals and specs will go here one day.
  P.unit = key => {
    const k = A.part(key); if (!k || !PLACES.includes(k.id)) return null;
    const { s, n, id: place } = k, u = s.units[place], recent = u ? [] : A.recent.filter(r => RC.plate.PLACE[r.kind] === place).slice(0, 4);
    const row = (l, v, wide) => v ? `<div${wide ? ' class="wide"' : ''}><span>${l}</span><b>${U.esc(v)}</b></div>` : '';
    const last = A.call.sys[A.call.sys.length - 1], more = u && place === 'out' && A.call.sys.length < RC.call.MOST && Object.keys(last.units).length;
    return {
      name: 'unit', title: kindOf(s, place), step: 0, back: '#/call', picture: U.one(picOf(s, place)),
      words: U.kicker(A.on(kindOf(s, place), n)) + U.h(u ? RC.plate.name(u) : ASKS[place])
        + (u ? `<div class="plate">${row('Model', u.model, !u.serial)}${row('Serial', u.serial, !u.model)}${row('RLA', u.rla && u.rla + ' A')}${row('LRA', u.lra && u.lra + ' A')}</div>` : '')
        + U.btn('type-it', { go: `#/plate/${key}` }, U.icon('pen') + `<span>${u ? 'Change the plate' : 'Type the plate'}</span>`)
        + (recent.length ? U.p('Or pick one') + U.rows(recent.map(r => ({ t: `${RC.plate.name(r)}, ${RC.plate.says(r, place).split(/[,.] /)[0].replace(/\.$/, '').toLowerCase()}`, act: `pickUnit:${key}:${A.recent.indexOf(r)}` }))) : '')
        + (more ? U.link('This house has another system', { act: 'addSystem' }) : ''),
      foot: u ? U.big('Keep it', { act: 'toCall' }) : U.big('Skip this one', { act: 'toCall', dim: true })
    };
  };
  D.toCall = () => RC.nav.back('#/call');
  D.addSystem = () => { A.change(c => { c.sys.push(RC.call.system()); c.at = c.sys.length - 1; }, true); RC.nav.go('#/call'); };
  const putUnit = (n, u) => {
    const s = A.call.sys[n - 1], place = RC.plate.PLACE[u.kind], old = s.units[place];
    A.change(() => {
      s.units[place] = u;
      if (place === 'in' && u.kind === 'ah') delete s.units.coil;
      const p = RC.plate.read(u, place);
      // the plate in hand leads over what was picked before it was typed
      if (place === 'out') { for (const f of ['rla', 'lra']) if (u[f]) delete s.v[f]; if (!old || old.model !== u.model) for (const [f, v] of [['refr', p.refr], ['stages', p.stages]]) if (v) delete s.v[f]; }
      if (place === 'coil' && p.meter) delete s.v.meter;
    }, true);
    A.now.plate = null; A.now.lit = n + '.' + place;
    if (u.model) A.seen(u);
    RC.nav.back('#/call');
  };
  D.pickUnit = (key, i) => { const r = A.recent[Number(i)]; if (r) putUnit(Number(key.split('.')[0]), { kind: r.kind, model: r.model, serial: '', rla: '', lra: '' }); };

  // ---- a plate, typed in
  const plate = (key, s, place) => { if (!A.now.plate || A.now.plate.key !== key) { const u = s.units[place]; A.now.plate = { key, kind: '', model: '', serial: '', rla: '', lra: '', ...u, was: !!u }; } return A.now.plate; };
  const told = (d, place) => d.model ? RC.plate.read({ model: d.model, serial: d.serial }, place) : {};
  P.plate = key => {
    const k = A.part(key); if (!k || !PLACES.includes(k.id)) return null;
    const { s, n, id: place } = k, d = plate(key, s, place), t = told(d, place), sure = !!(t.sure && t.kind), kind = sure ? t.kind : d.kind || KINDS[place][0], at = RC.plate.PLACE[kind] || place, any = !!(d.model || d.serial), u = { ...d, kind };
    const says = any ? RC.plate.says(u, at) : '', size = t.sizeOnly && t.tons && !sure ? `The size digits say ${t.tons} ton. Check it.` : '', out = at === 'out', caps = 'autocapitalize="characters" autocorrect="off" spellcheck="false" data-caps', num = 'inputmode="decimal"';
    const off = d.was && !any;
    return {
      name: 'plate', title: 'Type the plate', step: 0, back: RC.nav.before() === `#/unit/${key}` ? `#/unit/${key}` : '#/call', cls: 'no-pic-phone', picture: U.one(at === 'in' ? (kind === 'ah' ? 'air-handler' : 'gas-furnace') : picOf(s, at)),
      words: U.kicker(A.on(RC.plate.KINDS[kind], n)) + U.h(RC.plate.clean(d.model).length > 4 ? RC.plate.name(u) : 'What’s on the plate?') + U.p([says, size].filter(Boolean).join(' '))
        + `<div class="pair">${U.field('Model', 'plate:model', d.model, { wide: true, set: caps, focus: !d.model })}${U.field('Serial', 'plate:serial', d.serial, { wide: true, set: caps, last: !out })}${out ? U.field('RLA', 'plate:rla', d.rla, { set: num }) + U.field('LRA', 'plate:lra', d.lra, { set: num, last: true }) : ''}</div>`
        + (sure || place === 'coil' ? '' : U.chips(KINDS[place].map(x => ({ t: RC.plate.KINDS[x], on: kind === x, act: 'kind:' + x })))),
      foot: off ? U.big('Take it off', { act: 'takeOff' }) : U.big('Use it', { act: 'usePlate', dim: !any })
    };
  };
  I.plate = (v, f) => { A.now.plate[f] = f === 'model' || f === 'serial' ? v.toUpperCase() : v; A.hold(); };
  D.kind = k => { A.now.plate.kind = k; A.hold(); };
  D.usePlate = () => {
    const d = A.now.plate, k = A.part(d.key), t = told(d, k.id), kind = t.sure && t.kind || d.kind || KINDS[k.id][0], amps = (v, lo, hi) => { const x = (String(v).match(/\d+(?:\.\d+)?/) || [''])[0]; return x && Number(x) >= lo && Number(x) <= hi ? x : ''; };
    if (!(d.model.trim() || d.serial.trim())) return;
    const out = RC.plate.PLACE[kind] === 'out';
    A.now.plate = null;
    putUnit(k.n, { kind, model: d.model.trim(), serial: d.serial.trim(), rla: out ? amps(d.rla, 1, 80) : '', lra: out ? amps(d.lra, 5, 400) : '' });
  };
  D.takeOff = () => { const k = A.part(A.now.plate.key); A.change(() => { delete k.s.units[k.id]; }, true); A.now.plate = null; RC.nav.back('#/call'); };

  // ---- what was read, and what needs something
  P.readings = n => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    const list = C.taken(s); if (!list.length) return { to: '#/check/' + n };
    return { name: 'readings', title: 'Readings', step: 0, back: '#/call', picture: U.one('outdoor-unit'), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h('Readings') + U.rows(list.map(id => ({ t: RC.call.words(s, C.LIST[id].name), go: C.gaps(s, id).length ? A.gapPage({ n, check: id, field: C.gaps(s, id)[0] }) : A.open(n - 1, id) }))), foot: U.big('Looks right', { act: 'toCall' }) };
  };
  P.marked = n => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    const list = A.list().filter(x => x.si === n - 1 && !x.open);
    return { name: 'marked', title: 'Marked', step: 0, back: '#/call', picture: U.one('outdoor-unit'), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h('Marked') + (list.length ? U.rows(list.map(x => ({ t: x.name, go: '#/about/' + x.key }))) : U.p('Nothing is marked yet.')), foot: U.big('Looks right', { act: 'toCall' }) };
  };
})(window.RC = window.RC || {});
