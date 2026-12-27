// What was found: the list, one problem, its numbers, and changing what the app says about it.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, P = RC.pages, D = RC.acts, I = RC.inputs, uniq = RC.call.uniq;
  const two = () => A.call.sys.length > 1;

  P.found = () => {
    const call = A.call, L = A.list(), first = L.filter(x => x.open).length, real = L.length - first, on = A.onward(Math.min(A.now.far, L.length));
    const title = !L.length ? 'All good so far' : real ? (real === 1 ? 'Found 1 problem' : `Found ${real} problems`) + (first ? ` and ${first} to check` : '') : first === 1 ? 'One thing to check' : first + ' things to check';
    // the checks that aren't in a picture: fine, left out, just a number, or still missing one
    const rest = call.sys.flatMap((s, si) => C.taken(s).map(id => {
      if (L.some(x => x.si === si && x.checks.includes(id))) return null;
      const a = RC.answers.get(s, id), left = s.left[id] && (a.kind === 'fault' || a.kind === 'check'), pre = two() ? `System ${si + 1}: ` : '', name = RC.call.words(s, a.name);
      const gap = a.kind === 'wait' ? C.gaps(s, id)[0] : '';
      return { t: pre + (left ? name + ', left out' : gap ? RC.call.words(s, C.LIST[id].name) + ' needs a number' : name), ok: a.kind === 'ok', ...(left ? { act: `bringBack:${si + 1}.${id}` } : { go: gap ? `#/ask/${si + 1}.${id}/${gap}` : `#/about/${si + 1}.${id}` }) };
    }).filter(Boolean));
    const marks = call.sys.flatMap((s, si) => Object.keys(s.marks).filter(p => s.marks[p] !== 'Good' && s.left['p:' + p]).map(p => ({ t: (two() ? `System ${si + 1}: ` : '') + RC.call.spec('part:' + p, s.marks[p] === 'Missing').name + ', left out', act: `bringBack:${si + 1}.${RC.call.partSlug(p)}` })));
    const all = [...rest, ...marks];
    return {
      name: 'found', title: 'Found', step: 1, back: '#/call', cls: L.length > 3 ? 'many-found' : '',
      picture: L.length ? `<div class="things${L.length > 3 ? ' in-rows' : ''}${L.length > 6 ? ' long' : ''}" style="--across:${L.length === 4 ? 2 : 3}">${L.map((x, i) => `<div class="thing found">${U.btn('thing-go', { go: '#/about/' + x.key }, `<span class="thing-pic">${U.img(RC.pics.found(x, call.sys[x.si]))}</span>${two() ? `<span class="thing-kind">System ${x.si + 1}</span>` : ''}<b class="thing-name">${U.say(x.name)}</b>`)}</div>`).join('')}</div>` : U.one('outdoor-unit'),
      words: U.h(title) + (all.length ? `<div class="fine">${all.map(r => U.btn('', r, (r.ok ? U.icon('ok') : '') + `<span>${U.say(r.t)}</span>`)).join('')}</div>` : '') + U.link('Check something else', { go: `#/check/${call.at + 1}` }),
      foot: U.big(on.t, on)
    };
  };
  D.bringBack = key => {
    const k = A.part(key), p = RC.call.PART_OF[k.id];
    A.change(() => { delete k.s.left[p ? 'p:' + p : k.id]; }, true);
    RC.nav.go('#/about/' + key);
  };

  // ---- one of them. The same address whether it's a problem, a check-first or fine.
  const look = key => {
    const k = A.part(key); if (!k) return null;
    const L = A.list(), at = L.findIndex(x => x.key === key || x.si === k.si && x.checks.includes(k.id)), x = L[at];
    if (x) return { ...k, L, at, x, a: x.a };
    return C.LIST[k.id] && k.s.did[k.id] && !k.s.left[k.id] ? { ...k, L, at: -1, x: null, a: RC.answers.get(k.s, k.id) } : null;
  };
  // where a problem stands among the others: Problem 1 of 3
  const place = (o, x) => { const real = o.L.filter(y => !y.open); return (real.length > 1 ? `Problem ${real.indexOf(x) + 1} of ${real.length}` : 'The problem') + (two() ? ', System ' + o.n : '') + (x.mine ? ', in your words' : ''); };
  // What comes before What did you find?: a question that was left blank and could change the answer, or numbers that have to be read again.
  // A test that found nothing goes back to the tests of its system, also when the call has problems
  const sooner = (o, x) => !x.open ? null : x.a.ask ? { t: 'Answer it now', go: `#/ask/${o.n}.${x.a.ask.replace('.', '/')}` } : x.a.again ? { t: 'Change the numbers', go: A.numbersAt(o.si, x.k) } : null;
  const button = o => { const x = o.x, found = x && { t: 'What did you find?', go: `#/about/${x.key}/change` }; return !x ? { t: 'Check something else', go: '#/check/' + o.n } : sooner(o, x) || (x.open ? found : { t: 'Show the customer', go: '#/show/' + x.key }); };
  const behind = o => o.at > 0 ? '#/about/' + o.L[o.at - 1].key : '#/found';
  const pic = o => o.x ? RC.pics.found(o.x, o.s) : C.LIST[o.id].pic;
  // measured over rated, with a mark where it stops being good: 94 %, or 106 % for one that reads high
  const gauge = g => { const all = g.high ? 1.3 : 1, w = x => (Math.min(1, x / all) * 100).toFixed(1) + '%'; return `<div class="gauge"><span style="width:${w(g.share)}"></span><i style="left:${w(g.high ? 1.06 : .94)}"></i></div>`; };

  const main = (key, o) => {
    const x = o.x, a = o.a, on = button(o), at = x && a && a.both ? `#/about/${key}/both` : A.numbersAt(o.si, !x ? o.id : a ? x.k : 'comp'), base = { name: 'about', title: x ? x.name : a.name, step: A.stepOf(o), back: behind(o), picture: U.one(pic(o)), foot: U.big(on.t, on) };
    if (x) A.now.far = o.at;
    // numbers with nothing said about them, like heating pressures: they are the answer
    if (!x && a.numbersOnly) return { ...numbers(key), back: '#/found', foot: base.foot };
    if (!x) return { ...base, back: '#/found', words: (two() ? U.kicker('System ' + o.n) : '') + U.h(RC.call.words(o.s, a.name)) + [a.why, ...a.leans].map(t => U.p(t)).join('') + U.p(a.more, 'strong') + U.link('See the numbers', { go: at }) };
    if (x.open) {
      const few = A.now.all === key || a.look.length <= 4 ? a.look : a.look.slice(0, 3), more = a.look.length - few.length;
      return { ...base, words: U.kicker('Check first' + (two() ? ', System ' + o.n : '')) + U.h(x.name) + U.p(RC.call.words(o.s, a.why)) + U.lines(few.map(t => RC.call.words(o.s, t))) + U.links([more ? U.link(more + ' more to look at', { act: 'allLines:' + key }) : '', sooner(o, x) ? U.link('What did you find?', { go: `#/about/${x.key}/change` }) : U.link('See the numbers', { go: at })]) };
    }
    const m = marked(o), says = m ? started(o.s) : !a || a.gauge ? '' : a.say || a.why;
    return { ...base, picture: base.picture + A.photoButton(x, o.s), words:
      U.titled(U.kicker(place(o, x)), U.link('Change', { go: `#/about/${x.key}/change` }), true) + U.h(x.name) + (x.reads ? U.p(x.reads, 'for-customer') : '')
      + (a && a.gauge ? U.btn('reading', { go: at }, `<span class="reading-big"><span><b>${U.esc(a.gauge.value)}</b> of ${U.esc(a.gauge.of)} µF</span><em>See the numbers</em></span>${gauge(a.gauge)}`) : says ? U.btn('reading', { go: at }, `<span class="reading-says">${U.say(RC.call.words(o.s, says))}</span><em>See the numbers</em>`) : '')
      + (a && a.lead ? U.p(a.lead, 'strong') : '')
      + recommend(o, x) };
  };
  const recommend = (o, x) => { const n = x.rec, p = n ? RC.pics.line(n, o.s, x.part) : ''; return U.btn('recommend' + (p ? '' : ' no-pic'), { go: `#/about/${x.key}/recommend` }, (p ? U.img(p, '', true) : '') + `<span>${n ? `<small>${x.same ? 'You recommend, like last time' : 'You recommend'}</small>${U.say(RC.call.words(o.s, n))}` : 'Pick what to recommend'}</span>${U.icon('next')}`); };
  // a compressor marked by hand goes with its amps, once what it pulled to start was read
  const marked = o => o.x && !o.a && o.x.mark === 'Compressor' && o.s.did.comp && C.val(o.s, 'startAmps') ? RC.answers.get(o.s, 'comp') : null;
  const started = s => { const l = C.val(s, 'lra'); return `It pulled ${C.val(s, 'startAmps')} amps to start.` + (l ? ` Its nameplate LRA is ${l}.` : ''); };
  D.allLines = key => { A.now.all = key; A.hold(); };

  // ---- the numbers of a test: what was typed, each a tap to change it, what they work out to, and what the answer leaned on. Every test that
  // was taken has this page, whatever it found. A capacitor that's weak on both sides has one with the two of them (both)
  const SIDES = { cap: 'compressor side', capf: 'fan side' };
  // one column, and two only when they'd run off the page
  const values = (s, n, ids, rows) => {
    const typed = ids.flatMap(id => RC.answers.typed(s, id).map(r => ({ ...r, id, n: ids.length > 1 ? SIDES[id] : r.n }))), row = r => `<span>${U.say(r.l)}${r.n ? `<small>${U.say(r.n)}</small>` : ''}</span><b>${U.say(r.v)}</b>`;
    const left = typed.map(r => U.btn('value' + (r.v === '—' ? ' empty' : ''), { go: `#/fix/${n}.${r.id}/${r.field}` }, row(r) + U.icon('next'))), right = rows.map(r => `<div class="value ${r.tone}">${row(r)}</div>`);
    return `<div class="numbers" style="--columns:${right.length && typed.length + right.length > 13 ? 2 : 1}"><div>${left.join('')}</div>${right.length ? `<div>${right.join('')}</div>` : ''}</div>`;
  };
  // Done goes back to where it was opened from. A page that only comes by once, like a picture that was read, isn't one to go back to
  const cameFrom = key => { const b = RC.nav.before(); return !b || /^#\/(picture|open|screenshot|read|scan|full|next|differ)\b/.test(b) ? '#/about/' + key : b; };
  const numbers = (key, both) => {
    const k = A.part(key); if (!k) return null; const { s, si, n, id } = k, ids = both ? ['cap', 'capf'] : [id], L = A.list(), at = L.findIndex(x => x.si === si && x.checks.includes(id)), x = L[at];
    if (!C.LIST[id] || both && !(x && x.a.both) || !ids.every(i => s.did[i])) return { to: both && s.did[id] ? A.numbersAt(si, id) : id === 'compressor' && s.did.comp ? A.numbersAt(si, 'comp') : '#/about/' + key };
    // a compressor that was marked by hand has only its starting amps here, and they don't ask for more
    const a = both ? x.a : RC.answers.get(s, id), hand = id === 'comp' && a.kind === 'wait' && L.find(y => y.si === si && y.mark === 'Compressor'), left = s.left[id] && (a.kind === 'fault' || a.kind === 'check');
    // a picture it couldn't read, of a test that has all its numbers: which one is it?
    const shot = A.beside(n, ...ids), end = a.numbersOnly ? [a.why] : [], fault = x && !x.open && a.why;
    return { name: 'numbers', title: 'See the numbers', step: A.stepOf(k), back: cameFrom(key), cls: 'no-pic-phone', picture: shot ? shot.html : U.one(x ? RC.pics.found(x, s) : C.LIST[id].pic), after: shot && shot.placed,
      words: (two() ? U.kicker('System ' + n) : '') + U.h(x ? x.name : hand ? hand.name : RC.call.words(s, a.name) + (left ? ', left out' : '')) + (shot ? U.p('Tap the number your picture shows.', 'strong') : U.p('Tap a number to change it.')) + values(s, n, ids, a.rows)
        + ([...end, ...a.notes].length ? `<div class="notes">${[...end, ...a.notes].map(t => U.p(t)).join('')}</div>` : '')
        + (fault ? U.p(RC.call.words(s, fault)) + (a.look.length ? U.p('What to look at', 'strong') + U.lines(a.look.map(t => RC.call.words(s, t))) : '') : '')
        + U.link('Take this reading out', { act: 'readingOut' }, 'quiet'),
      foot: U.big('Done', { act: 'back' }) };
  };
  // Its numbers, its answer and its picture go off the call. It goes back to a page that isn't about them, and there it can be put back
  D.readingOut = () => {
    const [, , key, part] = RC.nav.here().split('/'), { s, si, n, id } = A.part(key), ids = part === 'both' ? ['cap', 'capf'] : [id];
    A.takeOff(c => { for (const i of ids) { C.takeOut(s, i); const of = C.CAPS[i] ? i : i === 'comp' ? 'amps' : ''; if (of) c.photos = c.photos.filter(p => p.s !== si || p.of !== of); } },
      RC.nav.last('#/check/' + n, `#/check/${n}/cap`, `#/check/${n}/more`, '#/readings/' + n, '#/found', '#/call') || '#/call');
  };

  // ---- change it: what's wrong, or for a check-first, what was found
  const nameOf = (id, s, x) => (RC.call.know(A.call, A.learned).words[id] || {}).name || RC.call.words(s, RC.call.spec(id, x && x.missing).name);
  const change = (key, o) => {
    const x = o.x; if (!x) return { to: '#/about/' + key };
    const last = x.last, says = x.mark ? 'What you marked' : 'What the readings say', mine = last && last.name ? [{ t: last.name, m: 'What you picked last time', act: 'lastWords' }] : [];
    const list = x.open ? [...mine, ...x.others.slice(0, 5).map(id => ({ t: nameOf(id, o.s, x), m: last && last.id === id ? 'What you picked last time' : '', act: 'cause:' + id })), { t: 'Say it my way', pen: true, go: `#/about/${key}/words` }]
      : [{ t: x.name, m: x.id === x.f && !x.ownName && !x.mine ? says : '', on: true, act: 'keep' }, ...mine.filter(r => r.t !== x.name), ...x.others.slice(0, 3).map(id => ({ t: nameOf(id, o.s, x), m: id === x.f ? says : last && last.id === id ? 'What you picked last time' : '', act: 'cause:' + id })), { t: 'Say it my way', pen: true, go: `#/about/${key}/words` }];
    return { name: 'change', title: x.open ? 'What did you find?' : 'What’s wrong?', step: A.stepOf(o), back: '#/about/' + key, picture: U.one(pic(o)),
      words: U.titled(U.h(x.open ? 'What did you find?' : 'What’s wrong?'), U.link(x.open ? 'Nothing wrong' : 'Leave it out', { act: 'leaveOut' }, 'quiet')) + U.rows(list), foot: x.open ? U.big('Not sure yet', { act: 'back', dim: true }) : U.big('Keep it', { act: 'keep' }) };
  };
  const now = () => { const [, , key, part] = RC.nav.here().split('/'); return { key, part, o: look(key) }; };
  const fix = (o, with_) => A.change(() => { o.s.fixes[o.x.k] = { ...(o.s.fixes[o.x.k] || {}), ...with_ }; for (const n in o.s.fixes[o.x.k]) if (o.s.fixes[o.x.k][n] === undefined) delete o.s.fixes[o.x.k][n]; }, true);
  // back to the problem, which may have moved among the others
  const home = (key, si, k) => { const x = A.list().find(y => y.si === si && (y.k === k || y.also.includes(k))); RC.nav.back('#/about/' + (x ? x.key : key)); };
  D.keep = () => { const { key } = now(); RC.nav.back('#/about/' + key); };
  D.cause = (...rest) => { const id = rest.join(':'), { key, o } = now(); fix(o, { id, name: undefined, reads: undefined, rec: undefined }); home(key, o.si, o.x.k); };
  D.lastWords = () => { const { key, o } = now(), l = o.x.last; fix(o, { id: undefined, name: l.name, reads: l.reads, rec: undefined }); home(key, o.si, o.x.k); };
  D.leaveOut = () => {
    const { o } = now(), x = o.x;
    A.change(() => { for (const c of uniq([x.k, ...x.checks, ...x.also])) o.s.left[c] = 1; }, true);
    const L = A.list(), next = L[o.at];
    A.now.far = Math.min(o.at, L.length);
    RC.nav.go(next ? '#/about/' + next.key : L.length ? '#/options' : '#/found');
  };

  // ---- the technician's own words
  const draft = o => { const x = o.x, id = x.key + (x.open ? '?' : ''); if (!A.now.words || A.now.words.id !== id) A.now.words = { id, name: x.open ? '' : x.name, reads: x.open ? '' : x.reads }; return A.now.words; };
  const words = (key, o) => {
    const x = o.x; if (!x) return { to: '#/about/' + key };
    const d = draft(o), changed = !x.open && x.id && (x.name !== x.app.name || x.reads !== x.app.reads);
    return { name: 'words', title: 'Say it your way', step: A.stepOf(o), back: `#/about/${key}/change`, picture: U.one(pic(o)),
      words: U.titled(U.h('Say it your way'), changed ? U.link('Use the app’s words', { act: 'appWords' }, 'quiet') : '') + U.field('What it’s called', 'words:name', d.name, { focus: !d.name, set: 'autocapitalize="sentences"' }) + U.area('What the customer reads', 'words:reads', d.reads) + U.p('Type it, or tap the microphone on your keyboard and talk.', 'hint'), foot: U.big('Use it', { act: 'useWords', dim: !d.name.trim() }) };
  };
  I.words = (v, k) => { A.now.words[k] = v; A.hold(); };
  D.useWords = () => {
    const { key, o } = now(), d = A.now.words, name = d.name.trim(), reads = d.reads.trim(); if (!name) return;
    if (o.x.open || name !== o.x.name || reads !== o.x.reads) fix(o, { name, reads });
    A.now.words = null; home(key, o.si, o.x.k);
  };
  D.appWords = () => { const { key, o } = now(), x = o.x; fix(o, { name: x.app.name, reads: x.app.reads }); A.now.words = null; home(key, o.si, x.k); };

  // ---- what to recommend
  const pickRec = (key, o) => {
    const x = o.x; if (!x || x.open) return { to: '#/about/' + key };
    return { name: 'recommend', title: 'What do you recommend?', step: A.stepOf(o), back: '#/about/' + key, picture: U.one(pic(o)), words: U.h('What do you recommend?') + U.rows([...x.recs.slice(0, 5).map((r, i) => ({ t: RC.call.words(o.s, r), m: r === x.rec && x.same ? 'What you picked last time' : '', on: r === x.rec, act: 'rec:' + i })), { t: 'Something else', pen: true, go: `#/about/${key}/own` }]), foot: x.rec ? U.big('Keep it', { act: 'keep' }) : U.big('Skip this one', { act: 'keep', dim: true }) };
  };
  D.rec = i => { const { key, o } = now(), r = o.x.recs[Number(i)]; if (r !== o.x.rec) fix(o, { rec: r }); home(key, o.si, o.x.k); };
  const own = (key, o) => {
    const x = o.x; if (!x || x.open) return { to: '#/about/' + key };
    const t = A.now.own && A.now.own.k === x.key ? A.now.own.t : '';
    return { name: 'own', title: 'What do you recommend?', step: A.stepOf(o), back: `#/about/${key}/recommend`, picture: U.one(pic(o)), words: U.h('What do you recommend?') + `<input type="text" class="field" data-in="own" aria-label="What you recommend" value="${U.esc(t)}" placeholder="What you recommend" autocomplete="off" enterkeyhint="done" data-focus>` + U.p('Type it, or tap the microphone on your keyboard and talk. It stays on this list for next time.'), foot: U.big('Use it', { act: 'useOwn', dim: !t.trim() }) };
  };
  I.own = v => { A.now.own = { k: now().o.x.key, t: v }; A.hold(); };
  D.useOwn = () => { const { key, o } = now(), t = ((A.now.own || {}).t || '').trim(); if (!t) return; fix(o, { rec: t[0].toUpperCase() + t.slice(1) }); A.now.own = null; home(key, o.si, o.x.k); };

  const PART = { change, words, recommend: pickRec, own };
  P.about = (key, part) => { if (part === 'numbers' || part === 'both') return numbers(key, part === 'both'); const o = look(key); if (!o) return { to: '#/found' }; if (o.x && o.x.key !== key) return { to: '#/about/' + o.x.key + (part ? '/' + part : '') }; return part ? (PART[part] ? PART[part](key, o) : null) : main(key, o); };
})(window.RC = window.RC || {});
