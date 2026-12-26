// Starts the app: opens what was saved, listens for taps and typing, and keeps the app on the device for when there's no signal.
(RC => {
  const A = RC.app, S = RC.store, root = document.getElementById('app');

  // ---- taps. While the last one is still being done (a call put away or put back, the browser going back), another one doesn't count.
  const wait = () => A.busy || RC.nav.moving();
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-go], [data-act]'); if (!b || wait() || b.classList.contains('big') && A.tooSoon()) return;
    A.event = e; if (A.undo && b.dataset.act !== 'undo') { A.undo = null; A.draw(); } // Put it back is there until something else is tapped
    if (b.dataset.go) return RC.nav.go(b.dataset.go);
    const [name, ...rest] = b.dataset.act.split(':'), work = RC.acts[name](...rest);
    if (work instanceof Promise) { A.busy = true; work.finally(() => { A.busy = false; }); }
  });
  // ---- typing. data-in is the field's group and its name: plate:model
  root.addEventListener('input', e => { const at = e.target.dataset.in; if (!at || wait()) return; const [group, name] = at.split(':'); RC.inputs[group](e.target.value, name); });
  // the keyboard's Next goes to the next field, and its Done does what the big button does
  root.addEventListener('keydown', e => {
    const t = e.target;
    if (e.key === 'Escape' && A.now.sheet) return RC.acts.shut();
    if (t.getAttribute('role') === 'slider' && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); return slide(t.closest('[data-slide]'), (A.now.pct === undefined ? 50 : A.now.pct) + (e.key === 'ArrowLeft' ? -5 : 5)); }
    if (e.key !== 'Enter' || t.nodeName !== 'INPUT' && !(t.dataset && 'one' in t.dataset) || e.isComposing) return;
    e.preventDefault();
    if ('stay' in t.dataset) return t.blur(); // Done only closes the keyboard here: there's more on the page to look over first
    const all = [...(root.querySelector('.card') || root).querySelectorAll('.field')], next = all[all.indexOf(t) + 1], big = root.querySelector('.foot > .big');
    if (next) return next.focus();
    t.blur(); if (big && !big.classList.contains('dim')) big.click();
  });

  root.addEventListener('scroll', () => A.edges(), { capture: true, passive: true });
  addEventListener('resize', () => A.edges());

  // ---- the line between the old one and a new one follows the finger
  const slide = (el, to) => { const v = Math.max(3, Math.min(97, to)); A.now.pct = v; el.style.setProperty('--at', v + '%'); el.querySelector('[role=slider]').setAttribute('aria-valuenow', Math.round(v)); };
  let held = null;
  const drag = e => { const r = held.getBoundingClientRect(); slide(held, (e.clientX - r.left) / r.width * 100); };
  root.addEventListener('pointerdown', e => { const el = e.target.closest('[data-slide]'); if (!el) return; held = el; try { el.setPointerCapture(e.pointerId); } catch (x) { /* it's gone already */ } drag(e); });
  root.addEventListener('pointermove', e => { if (held) drag(e); });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, () => { held = null; });

  // ---- a photo from the device. One hidden field for all of them, outside the page, so drawing never takes it away while it's open.
  // o: { camera (straight to the camera), either (the camera or a photo that's there already), many }. An iPad asks which one. Android's own
  // picker only has the photos that are there already, so there it's the camera; Photos has a button for each
  const file = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true }); document.body.append(file);
  let picked = null;
  A.pick = (o, then) => { picked = then; file.multiple = !!o.many; if (o.camera || o.either && /Android/i.test(navigator.userAgent)) file.setAttribute('capture', 'environment'); else file.removeAttribute('capture'); file.value = ''; file.click(); };
  file.addEventListener('change', () => { const list = [...file.files], then = picked; picked = null; if (list.length && then) then(list); });
  // A call from the other device is a PDF. The live app's files are let in too, so the app can say what they are
  const doc = Object.assign(document.createElement('input'), { type: 'file', accept: '.pdf,.txt,.json,application/pdf,text/plain,application/json', hidden: true, className: 'call-file' }); document.body.append(doc);
  A.pickFile = then => { doc.onchange = () => { const list = [...doc.files]; if (list.length) then(list); }; doc.value = ''; doc.click(); };

  // ---- the box around a plate, drawn or pulled with a finger
  root.addEventListener('pointerdown', e => { const el = e.target.closest('[data-box]'); if (!el || !A.box.down(el, e)) return; try { el.setPointerCapture(e.pointerId); } catch (x) { /* it's gone already */ } });
  root.addEventListener('pointermove', e => A.box.move(e));
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, e => A.box.up(e));

  // ---- the iPad's keyboard covers the page. Fit the page above it, so the big button and the field stay in view.
  const view = window.visualViewport, fit = () => {
    const up = view.scale === 1 && innerHeight - view.height > 100;
    root.style.height = up ? view.height + 'px' : ''; root.style.top = up ? view.offsetTop + 'px' : '';
    const f = document.activeElement; if (up && f && f.classList.contains('field')) f.scrollIntoView({ block: 'nearest' }); else if (!up) scrollTo(0, 0);
  };
  if (view) { view.addEventListener('resize', fit); view.addEventListener('scroll', fit); }

  // ---- open
  const keepUp = () => {
    if (!('serviceWorker' in navigator)) return;
    let reg = null, last = Date.now(), going = false, timer = 0, pause = 15e3;
    const ok = () => { clearTimeout(timer); if (!A.ready) { A.ready = true; A.draw(); } };
    // a download that broke off goes on when there's signal again, when the app comes back to the front, or after a while
    const later = () => { last = 0; clearTimeout(timer); if (!A.ready) { timer = setTimeout(go, pause); pause = Math.min(pause * 2, 3e5); } };
    const watch = (w, had) => {
      if (!w) return;
      const look = () => {
        // a newer version waits until this page is done loading, then takes over for the next time it's opened
        if (w.state === 'installed' && reg.active) w.postMessage('take over');
        if (w.state === 'activated') { ok(); if (had) A.newer = true; }
        if (w.state === 'redundant') later();
      };
      look(); w.addEventListener('statechange', look);
    };
    const go = async () => {
      if (going || A.ready) return; going = true;
      try {
        const was = reg; reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const had = !!reg.active;
        if (had) ok();
        watch(reg.waiting, had); watch(reg.installing, had);
        if (reg !== was) reg.addEventListener('updatefound', () => watch(reg.installing, had || A.ready));
      } catch (e) { later(); /* no signal, or the browser won't: the version line keeps saying just the version */ }
      going = false;
    };
    const back = () => { if (document.hidden) return; if (!A.ready) go(); else if (Date.now() - last > 36e5) { last = Date.now(); reg.update().catch(() => {}); } };
    addEventListener('online', back); document.addEventListener('visibilitychange', back);
    go();
  };
  const take = x => {
    A.undo = null; if (!x || !x.call) return ''; const old = !(x.call.v >= 2), now = { ...A.blank(), ...(x.now || {}) }, at = to => RC.older.at(to, A.call), key = k => at('#/about/' + k).slice(8); A.call = RC.older.saved(x.call); A.now = now; if (!old) return x.place || '';
    // saved by an older version: what was being typed goes on where it is now
    if (now.num) now.num.at = at(now.num.at); if (now.words) now.words.id = key(now.words.id); if (now.own) now.own.k = key(now.own.k);
    return at(x.place);
  };
  const open = async () => {
    A.me = 'd' + [...crypto.getRandomValues(new Uint8Array(16))].map(b => (b % 36).toString(36)).join('');
    for (let i = 0; ; i++) {
      try {
        const [call, learned, recent, done, me] = [await S.load('call'), await S.load('learned'), await S.load('recent'), await S.done.all(), await S.load('me')];
        if (learned) A.learned = { ...A.learned, ...learned }; if (recent) A.recent = recent; A.done = done;
        if (me) A.me = me; else S.save('me', A.me);
        return call;
      }
      // what's saved can't be read: nothing gets written over it
      catch (e) { if (i > 2) { A.off = true; A.trouble = 'other'; return null; } await new Promise(ok => setTimeout(ok, 250)); }
    }
  };
  (async () => {
    const kept = await open();
    // while a photo is being put in, the photo is what goes back out (js/photos.js)
    S.on((full, e) => { if (!full) A.trouble = ''; else if (!A.adding) A.stuck(e); });
    try { RC.nav.start(A.off ? '#/full' : take(kept), isNew => A.moved(isNew), () => { if (!A.now.sheet) return false; RC.acts.shut(); return true; }); if (A.now.sheet) RC.nav.under(); }
    catch (e) {
      console.error(e);
      // the page it was left on can't be shown: the same call, from its first page
      try { A.now = A.blank(); RC.nav.swap('#/call'); }
      // the call itself can't be shown: it's put aside whole, and a new one starts
      catch (e2) { if (kept) await S.save('aside', kept); A.call = RC.call.fresh(); A.now = A.blank(); RC.nav.swap('#/call'); }
    }
    S.keep(); RC.photos.tidy(); RC.lessons.count().then(() => A.draw());
    // The same app open twice on this device: the one that comes back to the front takes over what the other one saved.
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden || A.off || S.failed()) return;
      try {
        await S.waiting();
        const x = await S.load('call'), theirs = x && x.by && x.by !== S.me;
        if (theirs) { A.learned = { ...A.learned, ...(await S.load('learned') || {}) }; A.recent = await S.load('recent') || A.recent; }
        A.done = await S.done.all(); RC.photos.tidy();
        if (theirs) RC.nav.swap(take(x) || '#/call'); else A.draw();
      } catch (e) { /* the next change says so if it can't save */ }
    });
    if (document.readyState === 'complete') keepUp(); else addEventListener('load', keepUp);
  })();
})(window.RC = window.RC || {});
