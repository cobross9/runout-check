// Taking a reading: which check, one question at a time, and marking a part by hand.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, P = RC.pages, D = RC.acts, I = RC.inputs;
  const anything = () => A.call.sys.some(s => C.taken(s).length) || A.list().length > 0;

  // ---- what are you checking? Heating or cooling is on the switch, and once it's tapped it stays that way for the call
  D.side = x => A.change(c => { c.side = x; });
  // the parts that can be marked, and in which order
  const PARTS = { heat: s => ['fur', 'duct', 'ret', ...(C.isHP(s) ? ['out'] : [])], cool: () => ['out', 'coil', 'fur', 'duct', 'ret'] };
  // A test: its first question, or its numbers once it was taken, with how it stands beside it
  const row = (s, n, id) => id === 'pt' ? { t: 'PT chart', act: 'pt:' + n } : id === 'cap' ? { t: 'Capacitor', mark: C.mark(s, id), go: `#/check/${n}/cap` }
    : { t: C.name(id), mark: C.mark(s, id), go: s.did[id] ? A.numbersAt(n - 1, id) : A.start(n - 1, id) };
  P.check = (n, part) => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    const side = RC.call.side(A.call), { list, more } = C.tests(s, side), back = U.big('Go back', { act: 'back', dim: true }), picture = U.one(side === 'heat' ? RC.pics.group('fur', s) : 'outdoor-unit');
    if (part === 'cap') {
      // a picture it couldn't read stays here too, until its numbers are typed
      const shot = A.beside(Number(n), 'cap');
      return { name: 'motors', title: 'Which motor?', step: A.lit(), back: '#/check/' + n, picture: shot ? shot.html : U.one('capacitor-new'), after: shot && shot.placed, words: U.kicker(A.on('Capacitor', n)) + U.h('Which motor?') + U.p('Each motor has its own capacitor.') + U.rows(C.motors(s, side).map(id => ({ t: RC.call.words(s, C.CAPS[id]), mark: C.stands(s, id), go: shot ? A.typeAll(n - 1, id) : s.did[id] ? A.numbersAt(n - 1, id) : A.start(n - 1, id) }))), foot: back };
    }
    // what's left over when more than seven fit
    if (part === 'more') return !more.length ? { to: '#/check/' + n } : { name: 'more', title: 'More tests', step: A.lit(), back: '#/check/' + n, picture, words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h('More tests') + U.rows(more.map(id => row(s, n, id))), foot: back };
    if (part) return null;
    const rows = list.map(id => row(s, n, id)); if (more.length) rows.push({ t: 'More tests', quiet: true, mark: ['found', 'fine', 'read'].find(m => more.some(id => C.mark(s, id) === m)), go: `#/check/${n}/more` });
    return {
      name: 'check', title: 'What are you checking?', step: A.lit(), back: anything() ? '#/found' : '#/call', cls: 'no-pic-phone', picture,
      words: A.which('check', n - 1) + U.h('What are you checking?') + U.which([['side:heat', 'Heating'], ['side:cool', 'Cooling']], 'side:' + side) + U.btn('row add', { act: 'addPicture:' + n }, U.icon('camera') + '<span>Add a screenshot or photo</span>') + U.rows(rows, true) + '<h2 class="h2">Or mark a part</h2>' + U.rows(PARTS[side](s).map(g => ({ t: A.group(g, s), go: `#/parts/${n}.${g}` })), true),
      foot: back
    };
  };

  // ---- one question: a number with its keys, or a short list to pick from. how says where it was asked from:
  //      ask (taking the reading), missing (from the call), fix (from See the numbers)
  const spot = () => { const at = RC.nav.here(), [, how, key, f] = at.split('/'), k = A.part(key); return { at, how, key, f, ...k }; };
  // A test's numbers. And the way back to them from one that's being changed: a capacitor may have come from the page with both of its sides,
  // and a test that only shows numbers from its own page, which has them too
  A.numbersAt = (si, id) => `#/about/${si + 1}.${id}/numbers`;
  const numbersOf = A.numbersOf = (si, id) => { const own = A.numbersAt(si, id); return RC.nav.last(own, `#/about/${si + 1}.${id}`, ...(/^capf?$/.test(id) ? [`#/about/${si + 1}.cap/both`] : [])) || own; };
  // Answer it now, on a check-first, opens the one question it hangs on, and after that it goes right back there
  const answering = () => { const b = RC.nav.before(); return b.startsWith('#/about/') ? b : ''; };
  // what's typed stays beside the call until Next puts it in
  const typed = (at, s, f) => A.now.num && A.now.num.at === at ? A.now.num.v : s.v[f] === undefined ? '' : String(s.v[f]);
  const question = (how, key, f) => {
    // one that was taken before the unit was changed can still be changed too
    const k = A.part(key); if (!k || !C.LIST[k.id] || !C.HAS[k.id].includes(f) || !C.fits(k.s, k.id) && !k.s.did[k.id]) return null;
    const { s, n, id } = k, F = C.FIELDS[f], miss = how === 'missing' ? A.gaps() : null, cap = C.CAPS[id];
    if (miss && !miss.length) return { to: '#/found' };
    // right after a picture: what's in, or that it couldn't be read. That picture, or the one that stayed with the reading, takes the drawing's place
    const note = A.now.note && A.now.note.at === `#/${how}/${key}/${f}` ? A.now.note : {}, shot = A.beside(n, id), kept = cap ? RC.photos.find(k.si, id) : f === 'startAmps' ? RC.photos.find(k.si, 'amps') : null, pic = kept ? '@' + kept.id : C.pic(id, f);
    const kicker = note.kicker || (miss ? (miss.length > 1 ? miss.length + ' numbers are missing' : 'One number is missing') + (A.call.sys.length > 1 ? ', System ' + n : '') : A.on(RC.call.words(s, C.name(id)), n));
    const base = { name: 'ask', k: 'ask' + (shot ? shot.id : pic), title: F.label, step: how === 'missing' ? 0 : how === 'fix' ? A.stepOf(k) : A.lit(), picture: shot ? shot.html : U.one(pic), after: shot && shot.placed, back: how === 'missing' ? '#/call' : how === 'fix' ? numbersOf(k.si, id) : A.lastAsked(key) || answering() || RC.nav.last(...(id === 'zone' ? ['ask', 'fix'].map(x => `#/${x}/${n}.air/supply`) : cap ? [`#/check/${n}/cap`] : ['#/check/' + n, `#/check/${n}/more`])) || (cap ? `#/check/${n}/cap` : '#/check/' + n) };
    if (F.choices) {
      const now = String(C.get(s, f)), on = F.choices.some(c => c[0] === now);
      return { ...base, words: U.kicker(kicker) + U.h(F.label) + U.p(C.hint(s, id, f)) + U.rows(F.choices.map(c => ({ t: c[1], on: now === c[0], act: 'pick:' + c[0] }))), foot: U.big(on ? 'Next' : 'Skip this one', { act: 'answered', dim: !on }) };
    }
    const v = typed(`#/${how}/${key}/${f}`, s, f), on = C.has(v), many = how === 'ask' && RC.hear.can(id);
    // zones are part of the airflow, behind its first question
    const zones = id === 'air' && f === 'supply' && how !== 'missing' && !note.kicker ? U.btn('link quiet', { go: s.did.zone ? A.numbersAt(k.si, 'zone') : A.start(k.si, 'zone') }, 'This house has zones' + U.mark(C.stands(s, 'zone'))) : '';
    return {
      ...base,
      words: U.titled(U.kicker(kicker), zones, true) + U.h(F.label) + (note.say ? U.p(note.say, 'strong') : U.p(C.hint(s, id, f), 'hint tip')) + `<p class="number" aria-live="polite">${U.esc(v.replace('-', '−') || '—')}${v && v !== 'OL' ? `<i>${F.unit}</i>` : ''}</p>`
        + (A.now.talk ? `<div class="talk"><input type="text" class="field" data-in="said" aria-label="${U.esc(F.label)}" value="${U.esc(A.now.said)}" placeholder="Say the number" autocomplete="off" enterkeyhint="next" data-focus>${U.p('Tap the microphone on your keyboard and talk.')}${U.link('Type it instead', { act: 'talk' })}</div>`
          : `<div class="pad">${U.keys(F.minus)}<div class="way-in">${F.ol ? U.btn('way', { act: 'readsOL' }, '<span>It reads OL</span>') : C.shown(f) ? U.btn('way', { act: `addPicture:${key}:${how}:${f}` }, U.icon('camera') + '<span>Photo or screenshot</span>') : ''}${U.btn('way', { act: many ? 'sayAll' : 'talk' }, U.icon('mic') + `<span>${many ? 'Say them' : 'Say it'}</span>`)}</div></div>`),
      foot: U.big(on ? 'Next' : 'Skip this one', { act: 'answered', dim: !on })
    };
  };
  for (const how of ['ask', 'fix', 'missing']) P[how] = (key, f) => question(how, key, f);

  // one more key on what's there. The first key on a number that's already in starts it over.
  A.typed = (x, k, fresh, most) => {
    if (k === 'del') return x === 'OL' ? '' : x.slice(0, -1);
    if (x === 'OL') x = '';
    if (k === 'minus') return x.startsWith('-') && !fresh ? x.slice(1) : '-' + (fresh ? '' : x);
    x = fresh ? '' : x;
    return k === '.' && x.includes('.') ? x : (x + k).slice(0, most);
  };
  D.key = k => {
    if (A.now.sheet) return D.priceKey(k);
    const { at, s, f } = spot(), n = A.now.num, on = n && n.at === at;
    A.now.num = { at, v: A.typed(typed(at, s, f), k, !on || n.over, 6) };
    A.hold();
  };
  // the meter shows OL instead of a number, and that's the answer
  D.readsOL = () => { A.now.num = { at: spot().at, v: 'OL', over: true }; A.hold(); };
  I.said = t => { const { at, f } = spot(); A.now.said = t; A.now.num = { at, v: RC.hear.one(t, f), over: true }; A.hold(); };
  D.talk = () => { A.now.talk = !A.now.talk; A.now.said = ''; A.draw(); if (A.now.talk) A.settle(); };
  D.pick = v => { const { at } = spot(); A.now.num = { at, v }; D.answered(); };
  // The supply air came in warmer than the return, so what was a split is the temperature rise now, and it goes on from there
  const risen = (si, n) => {
    const next = C.open(A.call.sys[si], 'rise')[0]; if (!next) return A.more(n, 'rise') || RC.nav.go(A.open(si, 'rise'));
    const at = `#/ask/${n}.rise/${next}`; A.now.note = { at, say: 'The supply air is warmer, so the heat is on.' }; RC.nav.go(at);
  };
  // Next, or Skip this one: it goes in and the next question comes up, or the answer they add up to
  D.answered = () => {
    const { at, how, key, f, s, si, n, id } = spot(), before = C.flow(s, id), all = how === 'missing' ? A.gaps() : [], v = A.now.num && A.now.num.at === at ? A.now.num.v : undefined; let warm = false;
    // the plate already says it and nothing else was picked: there's nothing to put in. A test only counts as taken with its first number, so
    // what was skipped before that one is noted together with it
    const first = how === 'ask' && !s.did[id];
    if (v !== undefined || C.has(s.v[f]) || !C.has(C.get(s, f))) A.change(() => { C.put(s, id, f, v); if (first && s.did[id]) C.skipped(s, id, f); warm = id === 'split' && C.toRise(s); }, true);
    A.now.num = null; if (C.has(v)) A.typedFrom(si, id, f);
    if (warm) return risen(si, n);
    if (how === 'fix') return A.more(n, id) || RC.nav.back(numbersOf(si, id));
    // Answer it now was for this one question. The answer it goes back to says when there's another one
    const asked = how === 'ask' && answering(); if (asked) return RC.nav.back(asked);
    const flow = C.flow(s, id), from = flow.includes(f) ? flow.indexOf(f) : before.indexOf(f);
    if (how === 'missing') {
      // what's left of this check first, then what was missing after it
      const i = all.findIndex(g => g.si === si && g.check === id && g.field === f), later = all.slice(i + 1), rest = A.gaps().filter(g => g.si === si && g.check === id ? flow.indexOf(g.field) > from : later.some(o => o.si === g.si && o.check === g.check));
      if (!(rest.length && rest[0].si === si && rest[0].check === id) && A.more(n, id)) return;
      return RC.nav.go(rest.length ? A.gapPage(rest[0]) : '#/found');
    }
    const next = C.open(s, id).find(x => flow.indexOf(x) > from);
    if (next) return RC.nav.go(`#/ask/${key}/${next}`);
    if (A.more(n, id)) return;
    if (!s.did[id]) return RC.nav.go(anything() ? '#/found' : '#/check/' + n);
    A.now.far = Math.max(0, A.list().findIndex(x => x.si === si && x.checks.includes(id)));
    RC.nav.go(A.open(si, id));
  };

  // ---- say them: several readings in one go, checked before they go in
  D.sayAll = () => { A.now.sheet = { kind: 'say', key: spot().key, text: '' }; A.hold(); };
  I.sayAll = t => { A.now.sheet.text = t; A.hold(); };
  D.useSaid = () => {
    const { key, text } = A.now.sheet, k = A.part(key), got = RC.hear.all(k.id, text, k.s); let warm = false;
    A.change(() => { for (const f in got) if (f === 'refr') k.s.v.refr = got.refr; else C.put(k.s, k.id, f, got[f]); warm = k.id === 'split' && C.toRise(k.s); }, true);
    A.now.sheet = null; A.now.num = null; if (got.startAmps) A.typedFrom(k.si, k.id, 'startAmps');
    if (warm) return risen(k.si, k.n);
    const next = C.open(k.s, k.id)[0];
    if (next) RC.nav.go(`#/ask/${key}/${next}`); else if (!A.more(k.n, k.id)) RC.nav.go(A.open(k.si, k.id));
  };

  // ---- marking a part
  const parts = (s, g) => Object.keys(W.PARTS).filter(p => W.PARTS[p].in === g && !(g === 'fur' && RC.pics.handler(s) && /^(Igniter|Flame sensor|Gas valve|Inducer capacitor)$/.test(p)) && (p !== 'Heat strips' || C.fits(s, 'strips')));
  const state = (s, si, p) => s.marks[p] || (A.list().some(x => x.si === si && !x.open && x.part === p) ? 'Needs attention' : '');
  // the big button of both: what was found, else the tests again. Finish this call is only on Found and Options
  const ahead = n => { const on = A.onward(Math.max(0, A.now.far)); return !anything() ? U.big('Go back', { act: 'back', dim: true }) : on.act === 'finish' ? U.big('Check something else', { go: '#/check/' + n }) : U.big(on.t, on); };
  P.parts = key => {
    const k = A.part(key); if (!k || !W.GROUPS[k.id]) return null;
    const { s, si, n, id } = k;
    return { name: 'parts', title: A.group(id, s), step: A.lit(), back: '#/check/' + n, picture: U.one(RC.pics.group(id, s)), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h(A.group(id, s)) + U.p('Which part?') + U.rows(parts(s, id).map(p => ({ t: RC.call.words(s, p), m: state(s, si, p), on: !!state(s, si, p), go: `#/part/${key}/${RC.call.partSlug(p)}` }))), foot: ahead(n) };
  };
  P.part = (key, slug) => {
    const k = A.part(key), p = RC.call.PART_OF[slug]; if (!k || !p) return null;
    const { s, si, n } = k, now = state(s, si, p);
    return { name: 'part', title: p, step: A.lit(), back: '#/parts/' + key, picture: U.one(RC.pics.part(p, s)), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h(RC.call.words(s, p)) + U.p('How is it?') + U.rows(['Good', 'Needs attention', 'Missing'].map(x => ({ t: x, on: now === x, act: 'mark:' + x }))), foot: ahead(n) };
  };
  // Good leaves out what was found on it. The other two bring it back.
  D.mark = how => {
    const [, , key, slug] = RC.nav.here().split('/'), { s, si } = A.part(key), p = RC.call.PART_OF[slug];
    const about = RC.call.found({ ...A.call, sys: A.call.sys.map((x, i) => i === si ? { ...x, left: {} } : x) }, A.learned).filter(x => x.si === si && x.part === p && !x.open);
    A.change(() => {
      for (const x of about) for (const c of [x.k, ...x.checks, ...x.also]) if (how === 'Good') s.left[c] = 1; else delete s.left[c];
      if (how !== 'Good') delete s.left['p:' + p];
      if (s.marks[p] === how) delete s.marks[p]; else s.marks[p] = how;
    });
    A.now.far = 0;
  };
})(window.RC = window.RC || {});
