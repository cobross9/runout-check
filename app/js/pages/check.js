// Taking a reading: which check, one question at a time, and marking a part by hand.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, P = RC.pages, D = RC.acts, I = RC.inputs;
  const anything = () => A.call.sys.some(s => C.taken(s).length) || A.list().length > 0;

  // ---- what are you checking?
  P.check = (n, motors) => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    if (motors === 'cap') {
      const list = Object.keys(C.CAPS).filter(id => C.fits(s, id));
      return { name: 'check', title: 'Which motor?', step: A.lit(), back: '#/check/' + n, picture: U.one('capacitor-new'), words: U.kicker(A.on('Capacitor', n)) + U.h('Which motor?') + U.p('Each motor has its own capacitor.') + U.rows(list.map(id => ({ t: RC.call.words(s, C.CAPS[id]), go: s.did[id] ? A.open(n - 1, id) : A.start(n - 1, id) }))), foot: U.big('Go back', { act: 'back', dim: true }) };
    }
    const list = [{ t: 'Capacitor', go: `#/check/${n}/cap` }, ...C.ORDER.filter(id => !C.CAPS[id] && !s.did[id] && C.fits(s, id)).map(id => ({ t: C.LIST[id].name, go: A.start(n - 1, id) })), { t: 'PT chart', act: 'pt:' + n }];
    const some = anything(), on = A.onward(Math.max(0, A.now.far));
    return {
      name: 'check', title: 'What are you checking?', step: A.lit(), back: some ? '#/found' : '#/call', cls: 'no-pic-phone', picture: U.one('outdoor-unit'),
      words: A.which('check') + U.h('What are you checking?') + U.rows(list, true) + '<h2 class="h2">Or mark a part</h2>' + U.rows(Object.keys(W.GROUPS).map(g => ({ t: A.group(g, s), go: `#/parts/${n}.${g}` })), true),
      foot: some ? U.big(on.t, on) : U.big('Go back', { act: 'toCall', dim: true })
    };
  };

  // ---- one question: a number with its keys, or a short list to pick from. how says where it was asked from:
  //      ask (taking the reading), missing (from the call), fix (from See the numbers)
  const question = (how, key, f) => {
    const k = A.part(key); if (!k || !C.LIST[k.id] || !C.FIELDS[f]) return null;
    const { s, n, id } = k, F = C.FIELDS[f], v = s.v[f] === undefined ? '' : String(s.v[f]), miss = how === 'missing' ? A.gaps() : null, cap = C.CAPS[id];
    const name = cap ? RC.call.words(s, C.LIST[id].name) : C.LIST[id].name;
    const kicker = miss ? (miss.length > 1 ? miss.length + ' numbers are missing' : 'One number is missing') + (A.call.sys.length > 1 ? ', System ' + n : '') : A.on(name, n);
    const base = { name: 'ask', k: 'ask', title: F.label, step: how === 'missing' ? 0 : how === 'fix' ? A.stepOf(k) : A.lit(), picture: U.one(C.pic(id, f)), back: how === 'missing' ? '#/call' : how === 'fix' ? `#/about/${A.keyOf(k.si, id)}/numbers` : A.lastAsked(key) || (anything() ? '#/found' : cap ? `#/check/${n}/cap` : '#/check/' + n) };
    if (F.choices) {
      const now = C.get(s, f);
      return { ...base, words: U.kicker(kicker) + U.h(F.label) + U.p(C.hint(id, f)) + U.rows(F.choices.map(c => ({ t: c[1], on: String(now) === c[0], act: `pick:${c[0]}` }))), foot: U.big(has(now) ? 'Next' : 'Skip this one', { act: 'answered', dim: !has(now) }) };
    }
    const talk = A.now.talk, typed = C.has(v), many = how === 'ask' && RC.hear.can(id);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', f === 'heatOutdoor' ? '−' : '.', '0', '⌫'];
    return {
      ...base,
      words: U.kicker(kicker) + U.h(F.label) + U.p(C.hint(id, f), 'hint') + `<p class="number" aria-live="polite">${U.esc(v || '—')}${v ? `<i>${F.unit}</i>` : ''}</p>`
        + (talk ? `<div class="talk"><input type="text" class="field" data-in="said" aria-label="${U.esc(F.label)}" value="${U.esc(A.now.said || '')}" placeholder="Say the number" autocomplete="off" enterkeyhint="next" data-focus>${U.p('Tap the microphone on your keyboard and talk.')}${U.link('Type it instead', { act: 'talk' })}</div>`
          : `<div class="keys">${keys.map(x => U.btn('key', { act: 'key:' + (x === '⌫' ? 'del' : x === '−' ? 'minus' : x) }, x, ` aria-label="${x === '⌫' ? 'Delete' : x === '.' ? 'Point' : x === '−' ? 'Minus' : x}"`)).join('')}</div>` + U.btn('way', { act: many ? 'sayAll' : 'talk' }, U.icon('mic') + `<span>${many ? 'Say them' : 'Say it'}</span>`)),
      foot: U.big(typed ? 'Next' : 'Skip this one', { act: 'answered', dim: !typed })
    };
  };
  const has = C.has;
  P.ask = (key, f) => question('ask', key, f);
  P.fix = (key, f) => question('fix', key, f);
  P.missing = (key, f) => question('missing', key, f);
  const here = () => { const [, how, key, f] = RC.nav.here().split('/'); return { how, key, f, ...A.part(key) }; };

  // the first key on a number that's already there starts it over
  const edit = (x, k, fresh, most) => {
    if (k === 'del') return x.slice(0, -1);
    if (k === 'minus') return x.startsWith('-') ? x.slice(1) : '-' + (fresh ? '' : x);
    x = fresh ? '' : x;
    return k === '.' && x.includes('.') ? x : (x + k).slice(0, most);
  };
  A.typed = edit;
  D.key = k => {
    if (A.now.sheet) return D.priceKey(k);
    const { s, f } = here(), x = edit(String(s.v[f] === undefined ? '' : s.v[f]), k, A.now.fresh, 6);
    A.now.fresh = false;
    A.change(() => { if (x === '') delete s.v[f]; else s.v[f] = x; });
  };
  I.said = t => { const { s, f } = here(), x = RC.hear.one(t, f); A.now.said = t; A.now.fresh = true; A.change(() => { if (x) s.v[f] = x; else delete s.v[f]; }); };
  D.talk = () => { A.now.talk = !A.now.talk; A.now.said = ''; A.hold(); };
  D.pick = v => { const { s, f } = here(); A.change(() => { s.v[f] = v; }, true); D.answered(); };
  // Next, or Skip this one: the answer goes in and the next question comes up, or the answer they add up to
  D.answered = () => {
    const { how, key, f, s, si, id } = here(), was = C.flow(s, id).indexOf(f), gaps = how === 'missing' ? A.gaps() : [];
    if (C.FIELDS[f].choices && !has(s.v[f]) && has(C.get(s, f))) { /* the plate already answers it */ } else A.change(() => C.put(s, id, f, s.v[f]), true);
    A.now.fresh = true; A.now.talk = false;
    if (how === 'fix') return RC.nav.back(`#/about/${A.keyOf(si, id)}/numbers`);
    const flow = C.flow(s, id), spot = flow.includes(f) ? flow.indexOf(f) : was, later = C.open(s, id).find(x => flow.indexOf(x) > spot);
    if (how === 'missing') {
      // the rest of this check first, then what was missing after it
      const at = gaps.findIndex(g => g.si === si && g.check === id && g.field === f), rest = A.gaps().filter(g => g.si === si && g.check === id ? flow.indexOf(g.field) > spot : gaps.slice(at + 1).some(o => o.si === g.si && o.check === g.check && o.field === g.field));
      return RC.nav.go(rest.length ? A.gapPage(rest[0]) : '#/found');
    }
    if (later) return RC.nav.go(`#/ask/${key}/${later}`);
    A.now.far = Math.max(0, A.list().findIndex(x => x.si === si && x.checks.includes(id)));
    RC.nav.go(s.did[id] ? A.open(si, id) : anything() ? '#/found' : `#/check/${si + 1}`);
  };

  // ---- say them: several readings in one go, checked before they go in
  D.sayAll = () => { A.now.sheet = { kind: 'say', key: here().key, text: '' }; A.hold(); };
  I.sayAll = t => { A.now.sheet.text = t; A.hold(); };
  D.useSaid = () => {
    const { key, text } = A.now.sheet, k = A.part(key), got = RC.hear.all(k.id, text, k.s);
    A.change(() => { for (const f in got) if (f === 'refr') k.s.v.refr = got.refr; else C.put(k.s, k.id, f, got[f]); }, true);
    A.now.sheet = null; A.now.fresh = true;
    const next = C.open(k.s, k.id)[0];
    if (next) RC.nav.go(`#/ask/${key}/${next}`); else RC.nav.go(A.open(k.si, k.id));
  };

  // ---- marking a part
  const parts = (s, g) => Object.keys(W.PARTS).filter(p => W.PARTS[p].in === g && !(g === 'fur' && RC.pics.handler(s) && /^(Igniter|Flame sensor|Gas valve|Inducer capacitor)$/.test(p)));
  const state = (s, si, p) => s.marks[p] || (A.list().some(x => x.si === si && !x.open && x.part === p) ? 'Needs attention' : '');
  P.parts = key => {
    const k = A.part(key); if (!k || !W.GROUPS[k.id]) return null;
    const { s, si, n, id } = k, on = A.onward(Math.max(0, A.now.far)), some = anything();
    return { name: 'parts', title: A.group(id, s), step: A.lit(), back: '#/check/' + n, picture: U.one(RC.pics.group(id, s)), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h(A.group(id, s)) + U.p('Which part?') + U.rows(parts(s, id).map(p => ({ t: RC.call.words(s, p), m: state(s, si, p), on: !!state(s, si, p), go: `#/part/${key}/${RC.call.partSlug(p)}` }))), foot: some ? U.big(on.t, on) : U.big('Go back', { act: 'back', dim: true }) };
  };
  P.part = (key, slug) => {
    const k = A.part(key), p = RC.call.PART_OF[slug]; if (!k || !p) return null;
    const { s, si, n } = k, now = state(s, si, p), on = A.onward(Math.max(0, A.now.far)), some = anything();
    return { name: 'part', title: p, step: A.lit(), back: '#/parts/' + key, picture: U.one(RC.pics.part(p, s)), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h(RC.call.words(s, p)) + U.p('How is it?') + U.rows(['Good', 'Needs attention', 'Missing'].map(x => ({ t: x, on: now === x, act: 'mark:' + x }))), foot: some ? U.big(on.t, on) : U.big('Go back', { act: 'back', dim: true }) };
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
