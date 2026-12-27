// Who the call is for: typed, from a screenshot, or pasted. What a picture says is looked over first, and nothing goes into the call before
// Use it. The picture and the rest of its words are only in memory, and they're gone when that page is left. The rules for what stands where
// are in js/rules/job.js.
(RC => {
  const A = RC.app, U = RC.ui, W = RC.words, R = RC.rules.job, P = RC.pages, D = RC.acts, I = RC.inputs;
  const draft = () => A.now.who = A.now.who || { name: A.call.name, addr: A.call.addr, why: A.call.why, own: !!A.call.why && !W.REASONS.includes(A.call.why) };
  // the boxes on the page: the ones read off a screenshot while they're looked over, else the ones being typed
  const boxes = () => A.now.shot || draft(), filled = w => R.FIELDS.some(f => w[f].trim());
  const reasons = w => U.chips([...W.REASONS.map(t => ({ t, on: !w.own && w.why === t, act: 'why:' + t })), { t: 'Something else', on: w.own, act: 'whyOwn' }]);

  P.customer = () => {
    const w = draft(), any = filled(w);
    return {
      name: 'customer', title: 'The customer', step: 0, back: '#/call', cls: 'no-pic-phone', picture: U.one('outdoor-unit'),
      words: U.h('The customer') + U.links([U.btn('link', { act: 'fromScreen' }, U.icon('camera') + 'From a screenshot'), U.btn('link', { act: 'pasteIt' }, U.icon('paste') + 'Paste it')]) + U.p(told)
        + U.field('Name', 'who:name', w.name) + U.field('Address', 'who:addr', w.addr, { last: !w.own }) + '<p class="label">What’s the call?</p>' + reasons(w)
        + (w.own ? U.grow('What’s the call?', 'who:why', w.why, 'placeholder="Say it in a few words" data-focus') : ''),
      foot: U.big(any ? 'Use it' : 'Skip this one', { act: 'useWho', dim: !any })
    };
  };
  I.who = (v, k) => { draft()[k] = v; A.hold(); };
  // picked by hand, so it's not from a line of the screenshot any more
  D.why = t => { const w = boxes(); w.why = !w.own && w.why === t ? '' : t; w.own = false; if (J) { J.src.why = null; if (J.sel === 'why') J.sel = ''; } A.hold(); };
  // Something else: from a screenshot it's in the screen's own words
  D.whyOwn = () => { const w = boxes(); w.own = !w.own; w.why = w.own && J ? J.says : ''; if (J) { J.src.why = w.own ? J.from : null; if (w.own && !w.why) pick('why'); else if (J.sel === 'why') J.sel = ''; } A.hold(); };
  const put = w => { A.change(c => { for (const f of R.FIELDS) c[f] = R.clean(w[f], f); }, true); A.now.who = null; RC.nav.back('#/call'); };
  D.useWho = () => put(draft());

  // ---- a screenshot in hand, or words that were pasted.
  //   step   read (reading it), got (its lines are in), bad (why says what went wrong)
  //   L      its lines, bits: what there is to pick from, src: the lines in each box, says and from: what it says the call is about, and where
  //   was    what the boxes held before, sel: the box that was tapped, fresh: the next line takes the place of what's in it,
  //   typing with the keyboard, all: every line, not only the likely ones
  let J = null, ctl = null, count = 0, told = '';
  const drop = () => { if (ctl) ctl.abort(); ctl = null; if (J && J.url) URL.revokeObjectURL(J.url); J = null; A.now.shot = null; };
  const fresh = o => { drop(); told = ''; J = { id: ++count, step: 'read', first: !RC.reader.warm, file: null, url: '', w: 4, h: 3, L: [], src: {}, was: {}, says: '', from: null, sel: '', fresh: true, typing: false, all: false, bits: [], ...o }; if (RC.nav.here() === '#/screenshot') A.draw(); else RC.nav.go('#/screenshot'); return J; };
  const take = async file => {
    const m = fresh({ file });
    try {
      const c = await RC.reader.open(file); if (J !== m) { c.width = c.height = 0; return; }
      m.w = c.width; m.h = c.height; m.url = RC.photos.url(c, 2048); c.width = c.height = 0; A.draw();
      ctl = new AbortController(); await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30))); if (J !== m) return;
      const raw = await RC.reader.lines(file, { signal: ctl.signal }); if (J !== m) return;
      RC.reader.warm = true; read(m, raw);
    } catch (e) { if (J === m && !(e && e.code === 'cancelled')) { m.step = 'bad'; m.why = e && e.code || ''; A.draw(); } }
  };
  // words that were pasted are taken as they are, a line for each line
  const takeWords = t => read(fresh({ text: true }), t.split(/\r?\n/).slice(0, 400).map((s, i) => ({ t: s, x0: 0, x1: Math.max(10, s.length * 8), y0: i * 24, y1: i * 24 + 16 })));
  // the words of a line for this box. In a name off a picture, a small l at the start was a capital I. Words that were pasted are right as they are
  const words = (m, f, t) => f === 'name' && !m.text ? R.person(t) : t;
  // What it says goes in the boxes, and what was in one stays when the screenshot doesn't say. The reason is a quick choice when it clearly is one
  const read = (m, raw) => {
    const L = m.L = R.lines(raw), w = draft(), v = { ...w }; if (!L.length) { m.step = 'bad'; m.why = 'none'; return A.draw(); }
    m.bits = R.pieces(L); const G = R.known(L) ? R.guess(L, A.learned.places) : {}; m.was = { ...w };
    for (const f of ['name', 'addr']) if (G[f]) { m.src[f] = G[f].src; v[f] = f === 'name' ? R.value(f, G[f].src.map(i => words(m, f, R.said(L[i])))) : G[f].v; }
    if (G.why) { m.says = G.why.v; m.src.why = m.from = G.why.src; v.why = R.choice(m.says) || m.says; v.own = v.why === m.says && !W.REASONS.includes(v.why); }
    m.step = 'got'; m.sel = v.name ? v.addr ? '' : 'addr' : 'name'; A.now.shot = v; A.hold();
  };
  D.fromScreen = () => A.pick({}, ([f]) => take(f));
  D.shotAgain = () => take(J.file);

  // ---- Paste it. The iPad shows its own Paste button at the finger, Android asks once if it may. Nothing waits on the answer
  const NOTHING = 'There’s nothing to paste yet. Take the screenshot, tap Copy, then come back and tap Paste it.', tell = t => { told = t; A.draw(); };
  const paste = async () => {
    const C = navigator.clipboard, at = RC.nav.here(), still = () => RC.nav.here() === at; told = '';
    try {
      const items = C && C.read ? await C.read() : [], has = (it, re) => (it.types || []).find(t => re.test(t)); if (!still()) return;
      for (const it of items) { const t = has(it, /^image\//); if (t) { const f = await it.getType(t); return still() && take(f); } }
      for (const it of items) if (has(it, /^text\/plain$/)) { const t = await (await it.getType('text/plain')).text(); if (t.trim()) return still() && takeWords(t); }
      tell(C && C.read ? NOTHING : 'This browser can’t paste a picture. Use From a screenshot.');
    } catch (e) {
      const no = e && e.name === 'NotAllowedError', off = no && navigator.permissions && (await navigator.permissions.query({ name: 'clipboard-read' }).catch(() => ({}))).state === 'denied'; if (!still()) return;
      tell(off ? 'Pasting is turned off for this app. Allow the clipboard in your settings, or use From a screenshot.' : no ? 'Nothing was pasted. Tap Paste it, then the Paste that shows up.' : NOTHING);
    }
  };
  D.pasteIt = () => { paste(); };
  // a keyboard's own paste, or a long press: a picture anywhere on the page, words only outside a box
  document.addEventListener('paste', e => {
    if (!/^#\/(customer|screenshot)$/.test(RC.nav.here()) || A.now.sheet || !e.clipboardData) return;
    const f = [...e.clipboardData.files].find(x => /^image\//.test(x.type)), t = f || e.target.closest && e.target.closest('.field') ? '' : e.clipboardData.getData('text/plain');
    if (f || t.trim()) { e.preventDefault(); if (f) take(f); else takeWords(t); }
  });

  // ---- looking it over: a tap on a box brings the lines for it, and a tap on the right line puts it in. Or it's typed
  const pick = f => { Object.assign(J, { sel: f, fresh: true, typing: false, all: false }); };
  // how likely a line is the one, by its looks alone
  const LIKELY = {
    name: t => (/^[A-Za-z][A-Za-z.,'’&\- ]*$/.test(t) ? 2 : 0) + (/^\S+(?:\s+\S+){1,3}$/.test(t) ? 1 : 0) + (/^(?:[A-Z][A-Za-z.,'’-]*|&)(?: (?:[A-Z][A-Za-z.,'’-]*|&))+$/.test(t) ? 1 : 0),
    addr: t => (/^\d{1,6}[A-Z]? +[A-Za-z0-9]/.test(t) && !/\d:\d|\d\/\d/.test(t) ? 3 : 0) + (/\b[A-Za-z]{2}\.? +\d{5}(?:-\d{4})?$/.test(t) ? 3 : 0) + (/\b(?:st|street|rd|road|ave|avenue|dr|drive|ln|lane|blvd|ct|court|cv|cove|way|pl|cir|circle|hwy|pkwy|loop|trl|trail|apt|unit|box)\b/i.test(t) ? 1 : 0),
    why: t => (R.choice(t) ? 3 : 0) + (/[a-z]{3}/i.test(t) && /\s/.test(t) ? 1 : 0)
  };
  const ASK = { name: 'Tap the right line for the name', addr: 'Tap the right line for the address', why: 'Tap the right line for the call' };
  const has = (m, f, b) => b.src.some(i => (m.src[f] || []).includes(i));
  const choices = (m, f) => {
    const was = m.was[f], all = m.bits.map((b, i) => ({ i, t: words(m, f, b.t), on: has(m, f, b), n: (has(m, f, b) ? 9 : 0) + LIKELY[f](b.t) + (f === 'why' && /^(sum|iss)$/.test(b.id) ? 3 : 0) }));
    // the likely ones, in the order they stand on the screen. The rest is one tap away
    const room = innerWidth < 700 ? 4 : 7, best = [...all].sort((a, b) => b.n - a.n), some = m.all || all.length <= room + 1 ? all : best.slice(0, Math.min(room, best.filter(q => q.n > 0).length || 3)).sort((a, b) => a.i - b.i);
    return U.titled(`<p class="label">${ASK[f]}</p>`, U.link('Type it', { act: 'shotType' }))
      + `<div class="chips picks">${was && A.now.shot[f] !== was ? U.chipsIn([{ t: was, act: 'shotWas' }]) : ''}${U.chipsIn(some.map(q => ({ t: q.t, on: q.on, act: 'shotLine:' + q.i })))}</div>` + (some.length < all.length ? U.link('More lines', { act: 'shotMore' }, 'quiet') : '');
  };
  const old = (m, f) => { const t = m.was[f]; return t && R.plain(t) !== R.plain(A.now.shot[f]) ? `<i>was ${U.esc(t.length > 52 ? t.slice(0, 50).replace(/\s+\S*$/, '') + '…' : t)}</i>` : ''; };
  const box = (m, f, name) => {
    const v = A.now.shot[f], on = m.sel === f;
    return `<div class="boxed">${name ? `<p class="label">${name}${old(m, f)}</p>` : ''}` + (on && m.typing ? U.grow(name || 'What’s the call?', 'shot:' + f, v, `${name ? 'autocapitalize="words" ' : ''}data-stay data-focus`)
      : U.btn('filled' + (on ? ' on' : ''), { act: 'shotBox:' + f }, U.esc(v), ` aria-label="${name || 'What’s the call?'}: ${U.esc(v) || 'nothing yet'}"`)) + '</div>' + (on && !m.typing ? choices(m, f) : '');
  };
  // the part of the screenshot with the lines that are used, close enough to read: the ones in the box that was tapped, else all of them.
  // When there are none in it, it's the whole screenshot, to find the right one
  const card = m => {
    const f = m.sel, lines = f && !m.text ? m.src[f] || [] : R.FIELDS.flatMap(x => m.src[x] || []), L = lines.filter((x, i, all) => all.indexOf(x) === i).map(i => m.L[i]);
    if (m.text) return `<div class="shot"><div class="pasted">${m.L.slice(0, 14).map(q => `<p${L.includes(q) ? ' class="used"' : ''}>${U.esc(q.t)}</p>`).join('')}</div></div>`;
    const whole = [0, 0, m.w, m.h]; if (!L.length) return U.cutout(m, whole, [], 0, 'Your screenshot');
    const h = L.map(q => q.h).sort((a, b) => a - b)[L.length >> 1], min = k => Math.min(...L.map(q => q[k])), max = k => Math.max(...L.map(q => q[k])), pad = 1.6 * h;
    const wide = Math.max(0, .45 * m.w - max('x1') + min('x0') - 2 * pad) / 2, low = Math.max(0, .18 * m.w - max('y1') + min('y0') - 2 * pad) / 2, b = [min('x0') - pad - wide, min('y0') - pad - low, max('x1') + pad + wide, max('y1') + pad + low];
    // no line cut in half at its edges
    for (const q of m.L) if (q.y1 > b[1] && q.y0 < b[3] && q.x1 > b[0] && q.x0 < b[2]) { b[0] = Math.min(b[0], q.x0 - .7 * h); b[2] = Math.max(b[2], q.x1 + .7 * h); if (q.y0 < b[1]) b[1] = q.y0 - .5 * h; if (q.y1 > b[3]) b[3] = q.y1 + .5 * h; }
    const x = Math.max(0, b[0]), y = Math.max(0, b[1]), w = Math.min(m.w, b[2]) - x, tall = Math.min(m.h, b[3]) - y;
    return U.cutout(m, [x, y, w, tall], L.map(q => [q.x0 - .3 * h, q.y0 - .3 * h, q.x1 - q.x0 + .6 * h, q.h + .6 * h]), w * 34 / h, 'Your screenshot');
  };
  const BAD = { photo: ['I couldn’t open that picture', 'Try another one, or type it.'], load: ['The reader didn’t load', 'It needs the internet the first time. Try again, or type it.'], '': ['I can’t read this one yet', 'Use another screenshot, or type it.'] };
  P.screenshot = () => {
    // opened again in the middle of it: the picture is gone, and what was in the boxes is still there to finish by hand
    const m = J; if (!m) { if (A.now.shot) { A.now.who = A.now.shot; A.now.shot = null; } return { to: '#/customer' }; }
    const base = { name: 'screenshot', title: 'The customer', step: 0, back: '#/customer', k: 'shot' + m.id, on: m.step }, v = A.now.shot, pic = m.url ? U.whole(m.url, m.w / m.h, 'Your screenshot', m.step === 'read' ? '<i class="sweep"></i>' : '') : '';
    if (m.step === 'read') return { ...base, picture: pic, words: U.kicker(m.first ? 'The first one takes a little longer' : 'One moment') + U.h('Reading your picture'), foot: U.big('Reading it', { dim: true }) };
    if (m.step === 'bad') {
      const [a, b] = BAD[m.why] || BAD[''];
      return { ...base, picture: pic || U.one('outdoor-unit'), words: U.kicker(a) + U.h('The customer') + U.p(b) + U.links([m.why === 'load' ? U.link('Try again', { act: 'shotAgain' }) : '', U.link('Another screenshot', { act: 'fromScreen' })]), foot: U.big('Type it', { act: 'up' }) };
    }
    return {
      ...base, cls: 'no-pic-phone', picture: card(m),
      words: U.kicker(m.text ? 'Read from what you pasted. Check it.' : 'Read from your picture. Check it.') + U.h('The customer') + box(m, 'name', 'Name') + box(m, 'addr', 'Address') + `<p class="label">What’s the call?${old(m, 'why')}</p>` + reasons(v) + (v.own ? box(m, 'why', '') : ''),
      foot: U.big('Use it', { act: 'useShot', dim: !filled(v) })
    };
  };
  // the box that's picked already: the second tap on it brings the keyboard
  D.shotBox = f => { if (J.sel === f) return D.shotType(); pick(f); A.draw(); };
  D.shotType = () => { J.typing = true; A.draw(); A.settle(); };
  D.shotMore = () => { J.all = true; A.draw(); };
  // the first line takes the place of what was in the box, and more taps add a line. A tap on one that's in takes it out
  D.shotLine = i => {
    const m = J, f = m.sel, b = m.bits[i]; if (!f || !b) return; if (m.fresh && !has(m, f, b)) m.src[f] = null; const src = m.src[f] || [];
    m.fresh = false; m.src[f] = has(m, f, b) ? src.filter(x => !b.src.includes(x)) : [...src, ...b.src].sort((p, q) => p - q);
    A.now.shot[f] = R.value(f, m.bits.filter(x => has(m, f, x)).map(x => words(m, f, x.t))); if (f === 'why') { m.from = m.src.why; m.says = A.now.shot.why; } A.hold();
  };
  D.shotWas = () => { const m = J, f = m.sel; m.src[f] = null; m.fresh = true; A.now.shot[f] = m.was[f]; if (f === 'why') A.now.shot.own = !W.REASONS.includes(m.was.why); A.hold(); };
  I.shot = (v, f) => { J.src[f] = null; A.now.shot[f] = v; A.hold(); };
  // the keyboard went away: the box is a box again. After the tap that closed it is done, or that tap would land on something that moved
  document.addEventListener('focusout', e => { const f = e.target, m = J; if (m && f.dataset && /^shot:/.test(f.dataset.in || '')) setTimeout(() => { if (J === m && m.typing && document.activeElement !== f) { m.typing = false; m.fresh = true; A.draw(); } }, 0); });
  D.useShot = () => {
    const m = J, v = A.now.shot; if (!m || !v || !filled(v)) return;
    const places = R.learn(A.learned.places, m.L, m.src); put(v); if (places) { A.learned.places = places; A.keepLearned(); }
  };
  A.leave.push(() => { const at = RC.nav.here(); if (at !== '#/screenshot') drop(); if (at !== '#/customer') told = ''; });
})(window.RC = window.RC || {});
