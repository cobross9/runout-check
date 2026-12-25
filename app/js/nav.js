// Moving around. Every page has its own address after the #, so the device's own Back works and the app reopens where it was left.
// The app's Back arrow goes one step back in the flow: when that page was already passed it goes back to it, and never in circles.
(RC => {
  const KEY = 'rc2-trail';
  let trail = [], at = 0, onMove = () => {}, onHold = () => false, then = '', left = 0;
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-60))); } catch (e) { /* only for a reload */ } };
  const here = () => trail[at] || '#/call';
  // Going back takes the browser a moment. Until it's there the old page is still up, and nothing on it counts any more.
  const leave = n => { left = performance.now(); history.go(n); }, moving = () => left > 0 && performance.now() - left < 500;
  const go = to => {
    if (to === here()) return onMove(here(), false);
    trail = trail.slice(0, at + 1); trail.push(to); at = trail.length - 1;
    history.pushState({ rc2: at }, '', to); keep(); onMove(to, true);
  };
  // the page isn't possible any more, or has done its work: put the other one in its place
  const swap = to => { const same = to === here(); trail[at] = to; history.replaceState({ rc2: at }, '', to); keep(); onMove(to, !same); };
  const back = to => { for (let i = at - 1; i >= 0; i--) if (trail[i] === to) return leave(i - at); swap(to); };
  // the call is over: the pages behind it are gone, and to stands right on top of the call page
  const restart = to => { if (!at) { trail = ['#/call']; return go(to); } then = to; leave(-at); };
  addEventListener('popstate', e => {
    left = 0;
    if (then) { const to = then; then = ''; trail = ['#/call']; at = 0; history.replaceState({ rc2: 0 }, '', '#/call'); return go(to); }
    // the device's Back closes an open window first
    if (onHold()) { history.pushState({ rc2: at }, '', here()); return; }
    const to = location.hash || '#/call', i = e.state && e.state.rc2;
    if (typeof i === 'number') { at = i; trail[i] = to; } else { trail = trail.slice(0, at + 1); trail.push(to); at = trail.length - 1; history.replaceState({ rc2: at }, '', to); }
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
  RC.nav = { go, swap, back, restart, start, last, here, moving, before: () => trail[at - 1] || '' };
})(window.RC = window.RC || {});
