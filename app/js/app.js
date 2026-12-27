// What every page shares: the call on the screen, what the app learned, and drawing the page the address names.
(RC => {
  const C = RC.checks, W = RC.words, S = RC.store, U = RC.ui;
  // pages by the first part of their address, what a tap does, what typing in a field does, and the small windows
  const P = RC.pages = {}, D = RC.acts = {}; RC.inputs = {}; RC.windows = {};
  // Only on the screen, not in the call: what's typed but not used yet, the window that's open, and where in Found it was left.
  const blank = () => ({ who: null, shot: null, plate: null, words: null, own: null, num: null, sheet: null, note: null, talk: false, said: '', lit: '', far: 0, foc: '', all: '', learnt: 0, film: -1, pct: undefined, face: '', pic: '', walk: null });
  const DRAFTS = ['who', 'shot', 'plate', 'words', 'own', 'num', 'sheet', 'far', 'foc', 'learnt', 'walk'];
  let list = null, page = null, shown = '', moved = 0;

  const A = RC.app = {
    me: '', // this device's name, for telling who changed what on a call that's on two of them (js/merge.js)
    version: document.querySelector('meta[name="version"]').content, ready: false, newer: false, off: false, busy: false, trouble: '', guard: 300,
    call: RC.call.fresh(), learned: RC.call.nothing(), recent: [], done: [], now: blank(), blank, leave: [], event: null,
    undo: null, // the call as it was before something was taken off it, for Put it back

    // ---- changing and saving. Every change is noted, and saved right away, together with the page it was made on.
    change(fn, quiet) { A.undo = null; if (!A.call.log) RC.merge.stamp(A.call, A.me); fn(A.call); RC.call.settle(A.call, A.learned); RC.merge.stamp(A.call, A.me); A.call.changed = Date.now(); A.keep(); if (!quiet) A.draw(); },
    // A reading or a unit comes off the call. Until something else is tapped, the page it goes back to offers to put it back: then the
    // whole call is what it was before
    takeOff(fn, to) { const call = JSON.parse(JSON.stringify(A.call)); A.change(fn, true); A.undo = { call, stay: true }; if (to === RC.nav.here()) A.draw(); else RC.nav.back(to); },
    hold() { A.keep(); A.draw(); },
    keep() { list = null; if (A.off) return; S.save('call', { by: S.me, call: A.call, place: RC.nav.here(), now: Object.fromEntries(DRAFTS.map(k => [k, A.now[k]])) }); },
    keepLearned() { list = null; if (!A.off) S.save('learned', A.learned); },
    // the last models used, newest first, a few for each place
    seen(u) {
      const same = RC.plate.clean(u.model), all = [{ kind: u.kind, model: u.model }, ...A.recent.filter(r => RC.plate.clean(r.model) !== same)], place = r => RC.plate.PLACE[r.kind];
      A.recent = all.filter((r, i) => all.slice(0, i).filter(x => place(x) === place(r)).length < 5);
      if (!A.off) S.save('recent', A.recent);
    },

    // ---- what the pages ask
    list: () => list = list || RC.call.found(A.call, A.learned),
    part(key) { const m = String(key).match(/^(\d)\.(.+)$/), s = m && A.call.sys[m[1] - 1]; return s ? { s, si: m[1] - 1, n: Number(m[1]), id: m[2] } : null; },
    on: (t, n) => A.call.sys.length > 1 ? t + ', System ' + n : t,
    short: (p, s) => p === 'Run capacitor' ? 'capacitor' : RC.call.words(s, p).toLowerCase(),
    group: (g, s) => g === 'out' && C.isHP(s) ? 'Heat pump' : g === 'fur' && RC.pics.handler(s) ? 'Air handler' : W.GROUPS[g],
    // the page a check's answer is on, and the first question it still has
    keyOf(si, id) { const x = A.list().find(y => y.si === si && y.checks.includes(id)); return x ? x.key : si + 1 + '.' + id; },
    open: (si, id) => '#/about/' + A.keyOf(si, id),
    start(si, id) { const f = C.open(A.call.sys[si], id)[0]; return f ? `#/ask/${si + 1}.${id}/${f}` : A.open(si, id); },
    gaps: () => A.call.sys.flatMap((s, si) => C.missing(s).map(g => ({ ...g, si, n: si + 1 }))),
    gapPage: g => `#/missing/${g.n}.${g.check}/${g.field}`,
    lastAsked(key) { const b = RC.nav.before(); return b.startsWith(`#/ask/${key}/`) ? b : ''; },
    // where the page stands: Call, Found, each problem, Options
    lit() { const n = A.list().length; return n ? 2 + Math.min(A.now.far, n - 1) : 1; },
    stepOf(k) { const i = A.list().findIndex(x => x.si === k.si && (x.checks.includes(k.id) || x.key === k.n + '.' + k.id)); return i < 0 ? A.lit() : 2 + i; },
    lastProblem() { const L = A.list(); return L.length ? '#/about/' + L[L.length - 1].key : '#/found'; },
    // the big button: the next thing after the first i of what was found
    onward(i) {
      const L = A.list(), x = L[i];
      if (x) return { t: x.open ? x.name : i ? 'Next problem' : 'Start with the ' + A.short(x.part, A.call.sys[x.si]), go: '#/about/' + x.key };
      return A.call.os.some(o => o.it.length) ? { t: 'See the options', go: '#/options' } : { t: 'Finish this call', act: 'finish' };
    },

    // ---- drawing
    draw() {
      const here = RC.nav.here(), [name, ...rest] = here.slice(2).split('/').map(decodeURIComponent), p = Object.hasOwn(P, name) ? P[name](...rest) : null;
      // This page isn't possible any more, and the browser is on its way to another one. That one gets drawn when it's there
      if ((!p || p.to) && RC.nav.moving()) return;
      if ((!p || p.to) && A.undo) A.undo.stay = true; // on its way to the page that offers it
      if (!p) return RC.nav.swap(name === 'call' ? '#/found' : '#/call');
      if (p.to) return RC.nav.swap(p.to);
      page = p;
      // a page that goes from one thing to the next (reading a plate, then what it read) says so with 'on'
      const at = here + (p.on ? '|' + p.on : '');
      const steps = ['#/call', '#/found', ...A.list().map(x => '#/about/' + x.key), '#/options'], names = i => i === 0 ? 'Call' : i === 1 ? 'Found' : i === steps.length - 1 ? 'Options' : A.list()[i - 2].name, lit = Math.min(p.step, steps.length - 1);
      const last = steps.length - 1, step = (go, i) => U.btn('step' + (i <= lit ? ' done' : ''), { go }, '<span></span>', ` aria-label="${U.esc(names(i))}"${i === lit ? ' aria-current="step"' : ''}`);
      // more steps than fit at 44 wide: the problems share one tap, and it opens the list of them
      const send = p.bare || p.noSend ? '' : A.sendButton(), room = innerWidth - 80 - (send ? 52 : 0), bar = room >= steps.length * 44 ? steps.map(step) : [step(steps[0], 0), step(steps[1], 1), U.btn('step', { go: '#/found' }, steps.slice(2, last).map((x, i) => `<span${i + 2 <= lit ? ' class="done"' : ''}></span>`).join(''), ` aria-label="Problems" style="flex-grow:${(room / 44 - 3).toFixed(1)}"`), step(steps[last], last)];
      const top = p.bare ? '' : `<header class="top">${p.back ? U.btn('back', { act: 'up' }, U.icon('back'), ' aria-label="Back"') : ''}<nav class="steps">${bar.join('')}</nav>${send}</header>`;
      const body = p.body || `<div class="picture">${p.picture || ''}</div><div class="words"><div class="stack ${p.stack || ''}" data-k="${U.esc(at)}">${p.words}</div></div>`;
      const s = A.now.sheet, w = s && RC.windows[s.kind] && RC.windows[s.kind](s);
      const sheet = w ? `<div class="sheet${w.high ? ' high' : ''}" data-k="${s.kind}"><section class="card" role="dialog" aria-modal="true" aria-label="${U.esc(w.title)}" style="max-width:${w.wide}px"><div class="card-in"><h2 class="h" tabindex="-1">${U.say(w.title)}</h2>${w.words}</div></section></div>` : '';
      U.fill(document.getElementById('app'), `<main class="page p-${p.name} ${p.cls || ''}" data-k="${U.esc(p.k || at)}"${w ? ' inert' : ''}>${top}${body}<div class="foot">${A.undo ? U.link('Put it back', { act: 'undo' }, 'undo') : ''}${p.foot}</div></main>${sheet}`);
      document.title = p.title && p.name !== 'call' ? p.title + ' - Runout Check' : 'Runout Check';
      A.edges();
      const key = at + '|' + (w ? s.kind : ''); if (key !== shown) { shown = key; if (w) moved = performance.now(); A.settle(); }
      if (p.after) p.after(); // drawn: the camera can start in it. It runs every time the page is drawn
    },
    // a soft edge at the bottom of a page or window that goes on below
    edges() { for (const el of document.querySelectorAll('.words, .card-in, .compare')) el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 6); },
    // a page or a window that just came up starts at its top, with its field ready or its heading read out
    settle() {
      const root = document.getElementById('app'), on = root.querySelector('.card') || root.querySelector('.page'), f = on.querySelector('[data-focus]') || on.querySelector('.h');
      for (const el of on.querySelectorAll('.words, .compare')) el.scrollTop = 0;
      A.edges();
      if (f) f.focus({ preventScroll: true });
    },
    // the address changed
    moved(isNew) {
      if (isNew) {
        moved = performance.now();
        A.leave.forEach(f => f()); if (A.undo && !A.undo.stay) A.undo = null;
        const at = RC.nav.here();
        if (A.now.num && A.now.num.at !== at) A.now.num = null;
        if (A.now.note && A.now.note.at !== at) A.now.note = null;
        A.now.talk = false; A.now.said = '';
        if (at !== '#/call') A.now.lit = '';
        // What are you checking? is about the system in its address, however it was opened, and the call page stays on that one
        const sys = Number((at.match(/^#\/check\/(\d)/) || [])[1]) - 1; if (A.call.sys[sys]) A.call.at = sys;
      }
      if (A.undo) A.undo.stay = false;
      A.keep(); A.draw();
    },
    page: () => page
  };

  D.up = () => RC.nav.back(page.back);
  D.back = () => RC.nav.back(page.back);
  D.shut = () => { A.now.sheet = null; A.hold(); };
  D.undo = u => { u = A.undo; A.undo = null; if (u) A.call = { ...u.call, at: A.call.at }; A.hold(); };
  // The next page's or window's big button can sit where the last tap was. The second tap of a quick double tap doesn't count.
  A.tooSoon = () => performance.now() - moved < A.guard;
})(window.RC = window.RC || {});
