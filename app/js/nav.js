// Moving around. Every page has its own address after the #, so the device's own Back works and the app reopens where it was left.
// The app's Back arrow goes one step back in the flow: when that page was already passed it goes back to it, and never in circles.
(RC => {
  const KEY = 'rc2-trail';
  let trail = [], at = 0, onMove = () => {}, onHold = () => false, then = '', left = 0, own = false;
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(trail)); } catch (e) { /* only for a reload */ } };
  const here = () => trail[at] || '#/call';
  // The device's Back closes an open window (below), but on the first page there's nothing behind it to go back to, and it would leave the
  // app. So the same page is put under the window
  const under = () => { if (at > first()) return; const to = here(); trail = trail.slice(0, at + 1); trail.push(to); at++; history.pushState({ rc2: at }, '', to); keep(); };
  // Going back takes the browser a moment. Until it's there the old page is still up, and nothing on it counts any more: a second
  // Back would go twice as far, and out of the app. (3 seconds is only so a browser that never answers can't lock the page.)
  // The app's own Back stops at the page it was for. Only the device's goes on past one that's there twice (on).
  const leave = (n, on) => { left = performance.now(); own = !on; history.go(n); }, moving = () => left > 0 && performance.now() - left < 3000;
  // The first page that's still there. A browser only remembers so many (50 in Chrome), and forgets the first ones.
  const first = () => Math.max(0, trail.length - history.length);
  const go = to => {
    if (to === here()) return onMove(here(), false);
    trail = trail.slice(0, at + 1); trail.push(to); at = trail.length - 1;
    history.pushState({ rc2: at }, '', to); keep(); onMove(to, true);
  };
  // the page isn't possible any more, or has done its work: put the other one in its place
  const swap = to => { const same = to === here(); trail[at] = to; history.replaceState({ rc2: at }, '', to); keep(); onMove(to, !same); };
  const back = to => { if (moving()) return; for (let i = at - 1; i >= first(); i--) if (trail[i] === to) return leave(i - at); swap(to); };
  // the call is over: the pages behind it are gone, and to stands right on top of the call page
  const restart = to => { const n = at - first(); if (n < 1) { trail = ['#/call']; at = 0; history.replaceState({ rc2: 0 }, '', '#/call'); return go(to); } then = to; leave(-n); };
  addEventListener('popstate', e => {
    const mine = own; left = 0; own = false;
    if (then) { const to = then; then = ''; trail = ['#/call']; at = 0; history.replaceState({ rc2: 0 }, '', '#/call'); return go(to); }
    const was = here(), stay = onHold() ? was : '', to = location.hash || '#/call', i = e.state && e.state.rc2, same = !mine && i === at - 1 && to === was;
    if (typeof i === 'number') at = i; else { trail = trail.slice(0, at + 1); at = trail.length; history.replaceState({ rc2: at }, '', to); }
    trail[at] = to;
    // the page that was put under a window. With the window still open that's all there is to it, and without one it's not a page to stop at
    if (same) { keep(); if (!stay) { if (at > first()) leave(-1, true); else history.back(); } return; }
    // the device's Back closes an open window first: the page it was open on goes right back on top
    if (stay) { trail = trail.slice(0, at + 1); trail.push(stay); at++; history.pushState({ rc2: at }, '', stay); return keep(); }
    keep(); onMove(to, true);
  });
  // opened fresh: the call page is always underneath, so the device's Back leads there and not out of the app
  const start = (left, move, hold) => {
    onMove = (to, isNew) => move(isNew); onHold = hold;
    const i = history.state && history.state.rc2;
    if (typeof i === 'number' && location.hash) { try { trail = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { trail = []; } at = i; trail[at] = location.hash; for (let j = 0; j < at; j++) trail[j] = trail[j] || '#/call'; }
    else {
      const to = location.hash || left || '#/call';
      trail = ['#/call']; at = 0; history.replaceState({ rc2: 0 }, '', '#/call');
      if (to !== '#/call') { trail.push(to); at = 1; history.pushState({ rc2: 1 }, '', to); }
    }
    keep(); onMove(here(), true);
  };
  // the nearest page behind this one out of the ones asked for
  const last = (...pages) => { for (let i = at - 1; i >= 0; i--) if (pages.includes(trail[i])) return trail[i]; return ''; };
  RC.nav = { go, swap, back, restart, start, last, here, moving, under, before: () => trail[at - 1] || '' };
})(window.RC = window.RC || {});
