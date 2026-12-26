// Photos: the call's own, one of them up close, the photo of a problem, and your photos on an option line.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, T = RC.photos, P = RC.pages, D = RC.acts, uniq = RC.call.uniq;
  const first = t => t.replace(/^./, c => c.toUpperCase());

  // ---- taking them in, one after the other. One that couldn't be saved waits here, in memory, for Try again
  let left = 0, turn = Promise.resolve(), held = [], says = '';
  const now = []; // what's being put in right now, so its button can say so
  const adding = w => now.some(x => w.own ? x.own === w.own : x.s === w.s && x.of === w.of && !x.own);
  const take = A.addPhotos = (files, what) => {
    const call = A.call, ids = []; left += files.length; now.push(what); A.draw();
    return turn = turn.then(async () => {
      let bad = 0, worse = null;
      for (const f of files) {
        try {
          const pair = f.big ? f : await T.two(f); // a part of a screenshot comes as its two copies already
          // the call it was for isn't on the screen any more
          if (A.call !== call && !what.own) { left--; continue; }
          if (held.length) held.push({ pair, what }); else try { ids.push(await T.put(pair, what)); } catch (e) { if (e.worse) worse = e; else held.push({ pair, what, e }); }
        } catch (e) { bad++; }
        left--; A.draw();
      }
      now.splice(now.indexOf(what), 1);
      if (worse || held.length || bad) A.now.sheet = null;
      if (worse) A.stuck(worse);
      else if (held.length) stop('photo-' + (held[0].e.name === 'QuotaExceededError' ? 'full' : 'other'));
      else if (bad) { says = files.length === 1 ? 'I couldn’t open that picture' : bad === files.length ? 'I couldn’t open those pictures' : `I couldn’t open ${bad} of the ${files.length} pictures`; stop('picture'); }
      else A.draw();
      return bad || held.length || worse ? [] : ids;
    });
  };
  // a call isn't put away, and another one isn't put in its place, before its photos are in. adds: what to say meanwhile
  A.photosIn = () => turn; A.adds = () => !left ? '' : left === 1 ? 'Adding your photo' : `Adding ${left} photos`;
  const stop = why => { A.trouble = why; if (RC.nav.here() === '#/full') A.draw(); else RC.nav.go('#/full'); };
  A.unsaved = {
    count: () => held.length, says: () => says,
    // hands back whether all of them are in now
    again: async () => { while (held.length) { try { await T.put(held[0].pair, held[0].what); held.shift(); } catch (e) { return false; } } return true; }
  };
  // leaving the page that says so goes on without them
  A.leave.push(() => { if (RC.nav.here() === '#/full') return; held = []; if (/^(photo|picture)/.test(A.trouble)) A.trouble = ''; });

  // ---- what needs a photo: the starting amps first, when a compressor has some, then every problem
  const READS = { cap: 'Capacitor reading', capf: 'Fan capacitor reading', capb: 'Blower capacitor reading', capi: 'Inducer capacitor reading' };
  const amps = s => C.val(s, 'amps') && !C.val(s, 'startAmps') ? 'amps' : 'starting amps';
  const nameOf = A.photoOf = (of, s) => of === 'amps' ? first(amps(s)) : READS[of] || (of.startsWith('unit:') ? A.kindAt(s, of.slice(5)) : first(A.short(of, s)));
  const needs = () => {
    const out = [];
    for (const x of A.list()) { const s = A.call.sys[x.si], of = T.key(x, s); if (x.open && of !== 'amps' || out.some(r => r.s === x.si && r.of === of)) continue; out.push({ s: x.si, of, t: of === 'amps' ? amps(s) : A.short(of, s), photo: T.find(x.si, of) }); }
    return out.sort((a, b) => (b.of === 'amps') - (a.of === 'amps'));
  };

  // ---- all of them. The one that was looked at last is the big one
  P.photos = () => {
    const L = T.list(A.call), rows = needs(), rest = L.filter(p => !rows.some(r => r.photo === p)), big = L.find(p => p.id === A.now.pic) || L[L.length - 1];
    const thumb = p => U.btn('shot-small', { go: '#/photo/' + p.id }, U.img('@' + p.id, p.of ? nameOf(p.of, A.call.sys[p.s]) : 'A photo', true), p === big ? ' aria-current="true"' : '');
    const row = (r, i) => `<div class="need">${r.photo ? thumb(r.photo) : ''}${U.btn('', { act: 'needPhoto:' + i }, U.icon('camera') + `<span>${U.say(adding(r) ? 'Adding it' : (r.photo ? 'Change the photo of the ' : 'Add a photo of the ') + A.on(r.t, r.s + 1))}</span>`)}</div>`;
    const way = (t, icon, act) => U.btn('', { act }, U.icon(icon) + `<span>${t}</span>`);
    return {
      name: 'photos', title: 'Photos', step: 0, back: '#/call', picture: U.one(big ? '@' + big.id : 'outdoor-unit'),
      words: (left ? U.kicker(A.adds()) : '') + U.h('Photos') + (rows.length ? `<div class="needs">${rows.map(row).join('')}</div>` : '')
        + `<div class="ways">${way('Take photos', 'camera', 'takePhotos')}${way('From my photos', 'picture', 'fromPhotos')}</div>` + (rest.length ? `<div class="shots">${rest.map(thumb).join('')}</div>` : ''),
      foot: U.big('Looks right', { act: 'toCall' })
    };
  };
  D.needPhoto = i => { const r = needs()[Number(i)]; if (r) A.pick({ either: true }, files => take(files, { s: r.s, of: r.of, swap: r.photo && r.photo.id })); };
  // new ones are asked what they're of, one after the other
  const walk = async files => { const ids = await take(files, { s: A.call.at, of: '' }); if (ids.length && RC.nav.here() === '#/photos') { A.now.walk = ids; RC.nav.go('#/photo/' + ids[0]); } };
  D.takePhotos = () => A.pick({ camera: true }, walk);
  D.fromPhotos = () => A.pick({ many: true }, walk);

  // ---- one of them. The parts that are a problem come first, then what's in every house
  P.photo = id => {
    const L = T.list(A.call), i = L.findIndex(p => p.id === id), p = L[i]; if (!p) return { to: '#/photos' };
    const s = A.call.sys[p.s] || A.call.sys[0], coil = RC.pics.handler(s) && !s.units.coil ? '' : 'Evaporator coil';
    const all = uniq([...needs().filter(r => r.s === p.s).map(r => r.of), 'unit:out', 'unit:in', coil, 'Filter', 'Ducts', 'Attic']);
    return {
      name: 'photo', title: 'What is it of?', step: 0, back: '#/photos', picture: U.one('@' + id),
      words: U.kicker(A.on(`Photo ${i + 1} of ${L.length}`, p.s + 1)) + U.h('What is it of?') + U.chips([...(p.of && p.of !== 'Something else' && !all.includes(p.of) ? [p.of] : []), ...all, 'Something else'].map(k => ({ t: nameOf(k, s), on: p.of === k, act: `isOf:${id}:${k}` }))) + U.link('Take it out', { act: 'takeOut:' + id }, 'quiet'),
      foot: U.big('Keep it', { act: 'keepPhoto:' + id })
    };
  };
  D.isOf = (id, ...of) => { const k = of.join(':'); A.change(c => { const p = T.list(c).find(x => x.id === id); p.of = p.of === k ? '' : k; p.t = T.turn(c); }); };
  D.keepPhoto = id => { const w = A.now.walk || [], next = w[w.indexOf(id) + 1]; A.now.pic = id; if (w.includes(id) && next) return RC.nav.swap('#/photo/' + next); A.now.walk = null; RC.nav.back('#/photos'); };
  D.takeOut = async id => { A.change(c => { c.photos = T.list(c).filter(p => p.id !== id); }, true); A.now.walk = (A.now.walk || []).filter(x => x !== id); RC.nav.back('#/photos'); if (await RC.store.waiting()) await T.drop([id]); };
  A.leave.push(() => { const [, name, id] = RC.nav.here().split('/'); if (name === 'photo') A.now.pic = id; else if (name !== 'photos') A.now.pic = ''; });

  // ---- the photo of a problem, right on its picture
  A.photoButton = (x, s) => { const of = T.key(x, s), had = T.find(x.si, of), t = had ? 'Change the photo' : 'Use my photo'; return U.btn('my-photo', { act: 'usePhoto:' + x.key }, U.icon('camera') + `<span>${adding({ s: x.si, of }) ? 'Adding it' : t}</span>`, ` aria-label="${t}"`); };
  D.usePhoto = key => { const x = A.list().find(y => y.key === key); if (!x) return; const of = T.key(x, A.call.sys[x.si]), had = T.find(x.si, of); A.pick({ either: true }, files => take(files, { s: x.si, of, swap: had && had.id })); };

  // ---- your photos on an option line: your reading, theirs, and the new one
  const slots = sheet => {
    const o = A.call.os.find(y => y.id === sheet.o), l = o && o.it[sheet.i]; if (!l) return null;
    const x = A.list().find(y => y.key === l.k), s = A.call.sys[l.s] || A.call.sys[0], c = T.proof(l, x, s), mine = T.own(l.n), line = RC.pics.line(l.n, s, x && x.part);
    const slot = (k, t, d, what, id) => ({ k, t, d, what: { ...what, swap: id }, id, pic: id ? '@' + id : '' }), of = (si, k) => (T.find(si, k) || {}).id || '';
    return [
      c ? slot('read', 'Your reading', c === 'amps' && amps(s) !== 'amps' ? 'Your meter as it starts. Only on this call.' : 'Your meter or a screenshot. Only on this call.', { s: l.s, of: c }, of(l.s, c)) : null,
      x ? slot('theirs', 'Theirs', 'The part you found. Only on this call.', { s: x.si, of: x.part }, of(x.si, x.part)) : null,
      { ...slot('own', 'The new one', 'Your own picture. Used every time you offer it.', { own: l.n }, mine), pic: line }
    ].filter(Boolean);
  };
  RC.windows.photos = sheet => {
    const L = slots(sheet); if (!L) return null;
    return {
      title: 'Your photos', wide: [460, 860, 1040][L.length - 1],
      words: `<div class="slots">${L.map(z => `<div class="slot"><div class="slot-pic${z.pic ? ' full' : ''}">${z.pic ? U.img(z.pic, z.t) : U.p('No photo yet')}</div><b>${z.t}</b>${U.p(z.d)}${U.btn('slot-pick', { act: 'slotPhoto:' + z.k }, adding(z.what) ? 'Adding it' : z.id ? 'Change it' : 'Choose a photo')}${z.id ? U.link('Take it off', { act: 'slotOff:' + z.k }, 'quiet') : ''}</div>`).join('')}</div>` + U.link('Done', { act: 'shut' }, 'quiet')
    };
  };
  D.yourPhotos = (o, i) => { A.now.sheet = { kind: 'photos', o, i: Number(i) }; A.hold(); };
  const slotOf = k => (slots(A.now.sheet) || []).find(z => z.k === k);
  D.slotPhoto = k => { const z = slotOf(k); if (z) A.pick({}, files => take(files, z.what)); };
  // off this line. A photo of theirs or of a meter is still on the call's Photos page
  D.slotOff = async k => {
    const z = slotOf(k); if (!z || !z.id) return;
    if (k !== 'own') return A.change(c => { T.list(c).find(p => p.id === z.id).of = ''; });
    delete A.learned.pics[z.what.own]; A.keepLearned(); A.draw(); if (await RC.store.waiting()) await T.drop([z.id]);
  };
})(window.RC = window.RC || {});
