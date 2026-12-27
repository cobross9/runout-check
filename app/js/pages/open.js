// A call from the other device: what's in its file, what's new when this device has the call already, and then what doesn't match, one page
// for each. Nothing goes in before Use it, and until then the file is only in memory.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, K = RC.call, G = RC.merge, F = RC.parcel, S = RC.store, T = RC.photos, W = RC.words, P = RC.pages, D = RC.acts;
  const first = t => t.replace(/^./, c => c.toUpperCase()), many = (n, one) => n === 1 ? '1 ' + one : `${n} ${one}s`;
  // A few things in one line go on in small letters. What the technician named (own) stays as it was typed, because it can start with a brand
  const HP = { units: { out: { kind: 'hp' } } }, NAMES = new Set([...Object.keys(W.LINES), ...W.ADDS, ...Object.values(W.PROBLEMS).map(p => p.name)].flatMap(t => [t, K.words(HP, t)])), small = (t, own) => own && !NAMES.has(t.replace(/ left out$/, '')) ? t : t.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  const line = (list, own) => list.map((t, i) => i ? small(t, own) : first(t)).join(', '), few = (list, one, most = 3, own) => { const l = K.uniq(list); return l.length > most ? many(l.length, one) : line(l, own); };
  // the two devices, in words. by: which kind of device a file is from
  const here = () => 'this ' + S.device(), there = by => (by === S.device() || by === 'device' ? 'your other ' : 'your ') + by;
  const label = c => c.name || c.addr;

  // ---- what's in a call, or new in it, in a few words
  const parts = c => c.sys.length > 1, onSys = (c, t, i) => parts(c) ? `${t}, System ${i + 1}` : t;
  const holds = c => {
    const units = c.sys.flatMap((s, i) => A.PLACES.filter(p => s.units[p] && s.units[p].model).map(p => A.kindAt(s, p))), read = c.sys.reduce((n, s) => n + C.taken(s).length, 0), L = K.found(c, A.learned).filter(x => !x.open);
    return [['Plates', parts(c) && units.length > 1 ? many(units.length, 'plate') : few(units, 'plate')], ['Readings', read && many(read, 'reading')], ['Marked', few(L.map(x => A.short(x.part, c.sys[x.si])), 'part', 4)], ['Photos', c.photos.length && many(c.photos.length, 'photo')]].filter(r => r[1]);
  };
  // the checks that a few numbers belong to, the one that takes most of them first: { id, i (which system), n (how many numbers) }
  const checksOf = (c, list) => {
    const out = [], left = list.map(([i, f]) => ({ i, fs: G.SETS[f] ? G.SETS[f].filter(x => C.has(c.sys[i].v[x])) : [f] }));
    const takes = (id, i, x) => x.i === i && x.fs.some(f => C.flow(c.sys[i], id).includes(f) || C.CAPS[id] && f.startsWith(id) && !/^cap[fbi]/.test(f.slice(id.length - 3)));
    while (left.length) {
      let best = null;
      c.sys.forEach((s, i) => { for (const id of C.ORDER) { const got = left.filter(x => takes(id, i, x)), n = got.reduce((a, x) => a + Math.max(1, x.fs.length), 0), on = s.did[id] ? 1 : 0; if (n && (!best || on > best.on || on === best.on && n > best.n)) best = { id, i, n, on, got }; } });
      if (!best) break;
      out.push(best); best.got.forEach(x => left.splice(left.indexOf(x), 1));
    }
    return out;
  };
  const problem = (c, i, k) => { const x = K.found(c, A.learned).find(y => y.si === i && (y.k === k || y.also.includes(k))); return x ? x.name : K.words(c.sys[i], k.startsWith('p:') ? k.slice(2) : C.name(c.sys[i], k)); };
  // list: the things that are new on call c (js/merge.js), each { k, now }. mine: the new parts with a photo of the technician's own.
  // Everything has its row but what was skipped, which checks were taken and how a heat pump ran: those only come along with the rest
  const news = A.news = (c, list, mine) => {
    const L = list.map(x => ({ ...x, at: JSON.parse(x.k) })), on = kind => L.filter(x => x.at[0] === kind && x.now !== undefined), off = L.filter(x => x.now === undefined), out = [];
    const put = (l, v) => { if (v) out.push([l, v]); }, sys = x => c.sys[x.at[1]] || c.sys[0], WHO = { name: 'Name', addr: 'Address', why: 'What the call is' };
    put('Customer', few(on('call').filter(x => WHO[x.at[1]]).map(x => WHO[x.at[1]]), 'change'));
    const part = [...on('unit'), ...off.filter(x => x.at[0] === 'unit' && x.at[3] && sys(x).units[x.at[2]])]; // also a serial that was taken off
    const at = [...new Set(part.map(x => x.at[1]))]; put('Plates', at.length > 1 ? many(new Set(part.map(x => x.at[1] + x.at[2])).size, 'plate') : part.length && onSys(c, few(part.map(x => A.kindAt(sys(x), x.at[2])), 'plate'), at[0]));
    const read = checksOf(c, on('v').map(x => [x.at[1], x.at[2]])), name = r => K.words(c.sys[r.i], C.name(c.sys[r.i], r.id));
    put('Readings', read.length === 1 ? `${onSys(c, name(read[0]), read[0].i)}, ${many(read[0].n, 'number')}` : few(read.map(name), 'reading'));
    put('Marked', few(on('marks').map(x => A.short(x.at[2], sys(x))), 'part'));
    put('Found', few([...[...on('fix'), ...off.filter(x => /^(fix|left)$/.test(x.at[0]))].map(x => problem(c, x.at[1], x.at[2])), ...on('left').map(x => problem(c, x.at[1], x.at[2]) + ' left out')], 'problem', 2, true));
    put('Photos', on('photo').length && many(on('photo').length, 'photo'));
    const prices = on('price').length, lines = K.uniq([...on('line').map(x => x.at.slice(2)), ...on('is').map(x => x.at.slice(1)), ...on('does').map(x => x.at.slice(1))].map(([i, n]) => K.words(c.sys[i], n)));
    const options = [prices && many(prices, 'price'), ...(lines.length > 2 ? [many(lines.length, 'line')] : lines), on('call').some(x => x.at[1] === 'rec') && 'which one is our pick'].filter(Boolean);
    put('Options', options.length ? line(options, true) : on('option').length || on('cut').length || off.some(x => ['option', 'cut', 'line', 'price', 'is', 'does'].includes(x.at[0])) ? 'Changed by hand' : '');
    const gone = { call: x => WHO[x.at[1]], unit: x => x.at[3] ? '' : onSys(c, A.PLACES.includes(x.at[2]) ? { out: 'Outdoor unit', in: 'Indoor unit', coil: 'Evaporator coil' }[x.at[2]] : '', x.at[1]), v: x => nameV(x.at[2]), marks: x => A.short(x.at[2], sys(x)) };
    const took = off.filter(x => gone[x.at[0]]).map(x => gone[x.at[0]](x)).filter(Boolean), shots = off.filter(x => x.at[0] === 'photo').length;
    put('Taken out', few([...took, shots && many(shots, 'photo')].filter(Boolean), 'thing'));
    put('Your photos', few(mine, 'new part'));
    return out;
  };
  // what a number is called: Head pressure, Compressor capacitor reading
  const READ = { cap: 'Compressor capacitor reading', capf: 'Fan capacitor reading', capb: 'Blower capacitor reading', capi: 'Inducer capacitor reading', clock: 'Gas meter reading' }, SHORT = { refr: 'Refrigerant', meter: 'Metering device', stages: 'Compressor speed', gasDial: 'Dial', zoneExtra: 'Place for the extra air' };
  const nameV = f => READ[f] || SHORT[f] || C.FIELDS[f].label;

  // the units of a call, standing side by side. Of one system the missing ones are there too, faded, but not a coil. A phone has no room for
  // the units of two systems: there each system is one of its units, and with more than three it's just a picture
  const stand = c => {
    if (S.phone() && parts(c)) return c.sys.length > 3 ? U.one('outdoor-unit') : `<div class="things">${c.sys.map((s, i) => `<div class="thing"><div class="thing-go"><span class="thing-pic">${U.img(A.picAt(s, A.PLACES.find(p => s.units[p]) || 'out'))}</span><span class="thing-kind">${U.say('System ' + (i + 1))}</span></div></div>`).join('')}</div>`;
    const L = c.sys.flatMap((s, i) => A.PLACES.filter(p => s.units[p] || !parts(c) && p !== 'coil').map((p, j) => ({ s, i, p, j, u: s.units[p] }))), n = L.length; if (!n) return U.one('outdoor-unit');
    const across = n > 3 ? Math.max(2, ...c.sys.map((s, i) => L.filter(x => x.i === i).length)) : 0, high = across ? K.uniq(L.map(x => x.i + 1)).length : 1;
    return `<div class="things${across ? ' in-rows' : n > 2 ? ' many' : ''}${high > 2 ? ' long' : ''}" style="--across:${across || n}">${L.map(x => `<div class="thing${x.u ? '' : ' none'}"${across && !x.j ? ' style="grid-column-start:1"' : ''}><div class="thing-go"><span class="thing-pic">${U.img(A.picAt(x.s, x.p))}</span><span class="thing-kind">${U.say(onSys(c, A.kindAt(x.s, x.p), x.i))}</span><b class="thing-name">${U.say(x.u ? RC.plate.line(x.u) : 'None yet')}</b></div></div>`).join('')}</div>`;
  };

  // ---- the file in hand: { step, f (what js/parcel.js read), was (the same call on this device), done (it's one of the finished ones),
  //   plan (the two in one), own (their own photos of new parts that this device doesn't have), why (it can't be used), doing (what it's busy with) }
  //   step: read (opening it), got (what's in it), new (what's new), same (nothing is), bad (it can't be used), full (its photos don't fit)
  let J = null;
  A.leave.push(() => { if (RC.nav.here() !== '#/open') J = null; });
  D.openCall = () => A.pickFile(files => read(files[0]));
  const show = j => { if (J !== j) return; if (RC.nav.here() === '#/open') return A.draw(); A.now.sheet = null; RC.nav.go('#/open'); };
  const read = async file => {
    // a small one is open in no time, so the page that says it's opening only comes for a big one
    const j = J = { step: 'read' }, slow = setTimeout(() => show(j), 350);
    try { const f = await F.open(file); await A.photosIn(); if (J === j) look(j, f); } catch (e) { if (!e.code) console.error(e); Object.assign(j, { step: 'bad', why: e.code || 'broken' }); }
    clearTimeout(slow); show(j);
  };
  const look = (j, f) => {
    const id = f.call.id, open = A.call.id === id && !K.empty(A.call) ? A.call : null, done = open ? null : A.done.find(x => x.id === id) || null, was = open || done && done.call;
    Object.assign(j, { f, was, done, plan: was ? G.join(was, f, A.me, A.learned) : null, own: Object.keys(f.own).filter(n => !A.learned.pics[n]) });
    j.rows = was ? news(j.plan.call, j.plan.came, j.own) : [];
    j.step = !was ? 'got' : j.rows.length || j.plan.asks.length ? 'new' : 'same';
  };
  // a customer that was typed here before the call came, when the file doesn't say something else
  const typed = f => { const c = A.call, tidy = t => t.toLowerCase().replace(/[\s,.]+/g, ' ').trim(); return K.empty({ ...c, name: '', addr: '', why: '' }) && ['name', 'addr', 'why'].every(k => !c[k] || !f.call[k] || tidy(c[k]) === tidy(f.call[k])); };
  // the call that's open now, when it has to make room
  const other = j => A.call === j.was || typed(j.f) ? null : A.call;
  const away = j => {
    const c = other(j); if (!c) return ''; const t = c.addr || c.name, twin = t && [j.f.call.addr, j.f.call.name].includes(t);
    return U.p(`${twin ? 'Another call for ' + t : t || 'Another call'} is open now. It’s put away, and you can put it back ${S.phone() && !A.allSent(c) ? 'until you delete it' : 'for 7 days'}.`, 'strong');
  };

  const WHY = {
    old: 'It was made by the live Runout Check, not this one.', newer: 'It’s from a newer Runout Check. Open this app once with signal, then pick the file again.', none: 'There’s no call in it.',
    cut: 'Only a part of it is here. Send it again.', broken: 'It’s damaged. Send it again.', read: 'It couldn’t be read. A file that’s in Drive needs signal.'
  };
  P.open = () => {
    const j = J; if (!j) return { to: '#/call' };
    const f = j.f, base = { name: 'open', on: j.step, title: 'Open a call', step: 0, back: '#/call', noSend: true, picture: U.one('outdoor-unit') }, from = f && 'From ' + (f.dev === A.me ? here() : there(f.by)), kicker = U.kicker(S.phone() ? 'Open a call' : 'The call from my phone');
    if (j.step === 'read') return { ...base, words: kicker + U.h('Opening it'), foot: U.big('Go back', { act: 'back', dim: true }) };
    if (j.step === 'bad') return { ...base, words: kicker + U.h('This file won’t open') + U.p(WHY[j.why] + ' Nothing here changed.') + U.link('Go back', { act: 'back' }, 'quiet'), foot: U.big('Pick another file', { act: 'openCall' }) };
    if (j.step === 'full') return { ...base, words: U.kicker('Not opened') + U.h(first(here()) + (j.why === 'full' ? ' is out of room' : ' isn’t saving')) + U.p(`${j.n === 1 ? 'The photo' : `The ${j.n} photos`} of this call ${j.why === 'full' ? j.n === 1 ? 'doesn’t fit' : 'don’t fit' : 'didn’t save'}. Nothing here changed.`) + U.link(j.n === 1 ? 'Use it without the photo' : 'Use it without the photos', { act: 'useFile:bare' }), foot: U.big('Try again', { act: 'useFile' }) };
    const c = j.plan ? j.plan.call : f.call, who = label(c) || 'this call', asks = j.plan ? j.plan.asks : [], big = (t, act) => U.big(j.doing || t, { act, dim: !!j.doing });
    if (j.step === 'got') return { ...base, picture: stand(c), words: U.kicker(from) + (label(c) ? U.h('', label(c)) : U.h('No name yet')) + (c.name ? U.p(c.addr) : '') + U.holds(holds(c)) + away(j), foot: big('Use it', 'useFile') };
    const sent = U.kicker(`${from}, sent ${F.when(f.at)}`);
    if (j.step === 'same') return { ...base, picture: stand(c), words: sent + U.h('Nothing new for', who) + U.p(j.done ? 'You finished this call here, and everything in this file is on it already.' : `Everything in this file is on ${here()} already.`) + (j.done ? away(j) : ''), foot: j.done ? big('Put it back', 'useFile') : U.big('Go back', { act: 'back', dim: true }) };
    const numbers = asks.every(q => JSON.parse(q.k[0])[0] === 'v'), n = asks.length;
    return { ...base, picture: stand(c), words: sent + U.h('What’s new for', who) + (j.rows.length ? U.holds(j.rows) : '') + (n ? U.p(n === 1 ? `One ${numbers ? 'number' : 'thing'} doesn’t match. It asks you about that next.` : `${n} ${numbers ? 'numbers' : 'things'} don’t match. It asks you about those next.`) : '') + away(j), foot: big('Add what’s new', 'useFile') };
  };

  // ---- Use it, Add what's new, or Put it back. The pictures are on the device before anything names them, and another call that's open is
  // put away before this one takes its place. Back while the pictures go in means no. bare: without the photos that aren't here yet
  D.useFile = async bare => {
    const j = J, step = j && j.step; if (!j || !j.f) return;
    const f = j.f, ids = new Set((await S.photos.names().catch(() => [])).map(String)), has = id => ids.has(id) && ids.has(id + '.s');
    if (bare) { const no = new Set(f.call.photos.map(p => p.id).filter(id => !has(id))); f.call.photos = f.call.photos.filter(p => !no.has(p.id)); for (const id of no) delete f.log.at[JSON.stringify(['photo', id])]; f.own = {}; }
    // what's here could have changed meanwhile, by another window of the app
    look(j, f); if (step !== 'full' && j.step !== step) return A.draw();
    const pics = (j.plan ? j.plan.call : f.call).photos.map(p => p.id), need = K.uniq([...pics.filter(id => f.call.photos.some(p => p.id === id)), ...j.own.map(n => f.own[n])]).filter(id => !has(id)), put = [];
    try {
      if (need.length) await S.hold();
      const rec = p => ({ bytes: p.bytes, type: 'image/jpeg', w: p.w, h: p.h, put: Date.now() });
      for (const id of need) { if (J !== j) break; j.doing = need.length > 3 ? `Adding photo ${put.length + 1} of ${need.length}` : 'Adding the photos'; A.draw(); const big = await f.photo(id), small = await f.photo(id + '.s'); put.push(id); await S.photos.put([[id, rec(big)], [id + '.s', rec(small)]]); }
    } catch (e) {
      j.doing = ''; await T.drop(put); if (J !== j) return;
      Object.assign(j, e.code === 'read' ? { step: 'bad', why: 'read' } : { step: 'full', why: e.name === 'QuotaExceededError' ? 'full' : 'other', n: need.length }); return A.draw();
    }
    if (J !== j) return T.drop(put);
    const old = other(j), blanks = typed(f) ? A.call : null, call = j.plan ? j.plan.call : G.first(f, A.me, A.learned, blanks), asks = G.open(call).length;
    try { if (old) await A.putAway(old); } catch (e) { j.doing = ''; await T.drop(put); return A.stuck(e); }
    if (j.own.length) { for (const n of j.own) A.learned.pics[n] = f.own[n]; A.keepLearned(); }
    if (!(call.sent || {}).own) call.sent = { at: 0, n: 0, ...call.sent, own: A.ownPhotos(call) }; // what's here already isn't new to send
    A.call = call; A.now = A.blank(); A.keep();
    // once it's saved as the call on the screen, a finished one leaves the list, and so do the pictures that were taken out over there
    if (j.was && await S.waiting()) {
      if (j.done) { try { await S.done.take(call.id); A.done = await S.done.all(); } catch (e) { /* it stays on the list too, which loses nothing */ } }
      if (!A.done.some(x => x.id === call.id)) await T.drop(j.was.photos.map(p => p.id).filter(id => !call.photos.some(p => p.id === id)));
    }
    J = null; RC.nav.restart(asks ? '#/differ/1' : '#/call');
  };

  // ---- one thing that doesn't match. What a call says about it is read off the call itself: as it is, and as it would be with theirs
  const tier = (c, id) => { const o = c.os.find(x => x.id === id), same = o ? c.os.filter(x => x.t === o.t) : []; return o ? W.TIERS[o.t] + (same.length > 1 ? ' ' + (same.indexOf(o) + 1) : '') : 'None'; };
  const UNIT = { serial: 'serial', rla: 'RLA', lra: 'LRA' };
  // what it's about: { t (the question), pic, at (which system), says: c => what call c says }
  const about = q => {
    const [kind, i, x, f] = JSON.parse(q.k[0]), s = A.call.sys[i] || A.call.sys[0], lower = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t, on = c => c.sys[i] || s;
    if (kind === 'call') return i === 'rec' ? { t: 'Which one is our pick?', pic: 'outdoor-unit', says: c => tier(c, c.rec) } : { t: { name: 'Which name?', addr: 'Which address?', why: 'What’s the call?' }[i], pic: 'outdoor-unit', says: c => c[i] || 'Nothing' };
    if (kind === 'unit') {
      const u = c => on(c).units[x], k = lower(A.kindAt(s, x));
      return f ? { t: `Which ${k} ${UNIT[f]}?`, pic: A.picAt(s, x), at: i, says: c => { const v = u(c) && u(c)[f]; return v ? f === 'serial' ? v : v + ' amps' : 'None'; } } : { t: `Which ${{ out: 'outdoor unit', in: 'indoor unit', coil: 'evaporator coil' }[x]}?`, pic: A.picAt(s, x), at: i, says: c => u(c) ? RC.plate.line(u(c)) + (u(c).model ? '' : ', no model') : 'None' };
    }
    if (kind === 'v') {
      const one = (c, y) => RC.answers.shownValue(on(c), y), id = C.CAPS[x] ? x : C.taken(s).find(y => C.flow(s, y).some(z => (G.SETS[x] || [x]).includes(z))) || (q.did || [])[0] || C.ORDER.find(y => C.flow(s, y).includes(x)) || 'cool', none = c => (G.SETS[x] || [x]).every(y => !C.has(on(c).v[y]));
      const has = (c, y) => C.has(on(c).v[y]), cap = c => [has(c, x + 'Measured') && one(c, x + 'Measured'), has(c, x + 'Amps') && one(c, x + 'Amps'), has(c, x + 'Volts') && one(c, x + 'Volts')].filter(Boolean).join(', '), clock = c => [has(c, 'gasDial') && one(c, 'gasDial'), has(c, 'gasSeconds') && one(c, 'gasSeconds')].filter(Boolean).join(' in ');
      return { t: `Which ${lower(nameV(x))}?`, pic: C.pic(id, G.SETS[x] ? '' : x), at: i, says: c => none(c) ? 'Nothing' : C.CAPS[x] ? cap(c) : x === 'clock' ? clock(c) : one(c, x) };
    }
    if (kind === 'marks') return { t: `How is the ${A.short(x, s)}?`, pic: RC.pics.part(x, s), at: i, says: c => on(c).marks[x] || 'Not marked' };
    if (kind === 'photo') return { t: 'What is it of?', pic: '@' + i, at: (A.call.photos.find(y => y.id === i) || {}).s, says: c => { const p = c.photos.find(y => y.id === i); return p && p.of ? A.photoOf(p.of, c.sys[p.s]) : 'Nothing yet'; } };
    if (kind === 'fix') {
      const p = c => K.found(c, A.learned).find(y => y.si === i && (y.k === x || y.also.includes(x))), y = p(A.call), pic = y ? RC.pics.found(y, s) : x.startsWith('p:') ? RC.pics.part(x.slice(2), s) : C.pic(x, '');
      if (q.k.every(k => k.endsWith('"rec"]'))) return { t: 'What do you recommend?', pic, at: i, says: c => { const z = p(c); return z && z.rec ? K.words(s, z.rec) : 'Nothing'; } };
      const same = c => { const z = p(c); return z ? [z.open ? 'Not said yet' : z.name, z.open ? '' : z.reads] : ['Nothing', '']; };
      return { t: 'What did you find?', pic, at: i, says: c => same(c)[0], more: c => same(c)[1] };
    }
    const l = c => c.os.flatMap(o => o.it).find(y => y.s === i && y.n === x) || {}, was = K.words(s, x);
    return kind === 'price' ? { t: `Which price for “${was}”?`, pic: RC.pics.line(x, s) || 'outdoor-unit', at: i, says: c => K.money(l(c).p) ? A.money(K.money(l(c).p)) : 'No price' } : { t: `Which words for “${was}”?`, pic: RC.pics.line(x, s) || 'outdoor-unit', at: i, says: c => l(c)[kind] || (l(c)[kind] === '' ? 'No words' : 'The app’s own words') };
  };
  P.differ = () => {
    const all = G.open(A.call), q = all[0]; if (!q) return { to: '#/call' };
    const o = about(q), theirs = G.answer(JSON.parse(JSON.stringify(A.call)), JSON.parse(JSON.stringify(q)), true, A.me, A.learned), a = o.says(A.call), b = o.says(theirs), more = o.more && a === b ? [o.more(A.call), o.more(theirs)] : null;
    const pic = q.pic && A.call.photos.some(p => p.id === q.pic) ? '@' + q.pic : o.pic, from = there(q.by), n = o.at === undefined ? 0 : o.at + 1;
    return {
      name: 'differ', on: q.k[0], title: o.t, step: 0, back: '#/call', noSend: true, picture: U.one(pic),
      words: U.kicker(`It doesn’t match ${from}` + (n && parts(A.call) ? ', System ' + n : '')) + U.h(o.t) + U.rows([{ t: more ? more[0] || 'No words' : a, m: `On ${here()}`, act: 'differs:mine' }, { t: more ? more[1] || 'No words' : b, m: `From ${from}`, act: 'differs:theirs' }]),
      foot: U.big('Skip this one', { act: 'differs:mine', dim: true })
    };
  };
  // the next one comes up where this one was. A second tap of a quick double tap mustn't answer that one
  D.differs = async which => {
    const q = G.open(A.call)[0]; if (!q) return RC.nav.back('#/call');
    A.change(c => { G.answer(c, q, which === 'theirs', A.me, A.learned); }, true);
    if (!G.open(A.call).length) return RC.nav.back('#/call');
    RC.nav.swap('#/differ/' + (Number(RC.nav.here().split('/')[2] || 1) + 1)); await new Promise(ok => setTimeout(ok, A.guard));
  };
})(window.RC = window.RC || {});
