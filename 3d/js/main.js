// Starts the page and keeps it going: the loop that draws, where every touch goes, the menu, messages, newer builds, turning, leaving and
// coming back. It keeps nothing on the device: on the live site its storage is the app's own, so it is neither read nor written here.
import { step, settle, moving, noMotion, drop, every } from './motion.js';
import { World } from './things.js';
import { Picker } from './pick.js';
import { Stage, Fingers } from './stage.js';
import { Flow } from './open.js';
import { Labels } from './labels.js';
import { Look } from './light.js';
import { build } from './model.js';

const BUILD = 2;                     // one higher with every build that is published, together with a new small file builds/<number>.txt
const $ = id => document.getElementById(id), page = document.documentElement, ask = new URLSearchParams(location.search);
page.dataset.on = '1';               // from here on this file says what goes wrong; before that, a few lines in index.html do
const canvas = $('view'), night = matchMedia('(prefers-color-scheme: dark)'), MEASURE = ask.get('measure') === '1';

let look, picker, stage, flow, labels, fingers, world = null, house = '', loading = 0;

// ---------------------------------------------------------------------------------------------------- the loop
const CALM = 300;                    // ms: the picture is sharpened once it has stood still for so long and no finger was on the screen. Who taps and turns a lot would only pay for sharp pictures nobody sees
let raf = 0, last = 0, stale = 0, sharp = 0, resting = false, held = false, lost = false, drawn = 0, calm = 0, soon = 0;      // stale: 1 the letters have to be placed anew, 2 the picture has to be drawn anew

/** Something changed: a new picture at the next screen refresh. Whatever was being sharpened is dropped. */
function wake() { stale = 2; resting = false; next(); }
function next() { clearTimeout(soon); if (!raf && !held && !lost && world) raf = requestAnimationFrame(frame); }

/** One screen refresh: every number moves on, then one picture. While only names glide to their places the picture under them stays. When all has been still for a moment the picture is sharpened step by step, and then the page rests: nothing asks for another one until something changes. */
function frame(now) {
  raf = 0; const begun = performance.now(), h = last ? Math.min(.05, Math.max(.001, (now - last) / 1000)) : 1 / 60, what = Math.max(step(h), stale);
  if (what) {
    stale = 0; if (what > 1) { sharp = 0; calm = now + CALM; keepUp(last ? now - last : 0, now); picture(h); finished(); } else letters();
    if (MEASURE) note(now, begun); if (last && what > 1) pace(now - last);
  } else if (!sharp && labels.rest(look.camera) || moving()) stale = 1;
  else if (!sharp && Math.max(calm - now, fingers.busy(now)) > 0) {      // not yet. While a finger rests on the screen nothing is asked for: when it moves or goes, it wakes the page
    last = 0; const busy = fingers.busy(now); if (busy < 1e6) soon = setTimeout(next, Math.max(calm - now, busy)); return;
  }
  else { look.grain(1); if (!look.still(sharp++)) { last = 0; resting = true; if (loading === 0) page.dataset.ready = '1'; pace(0); return; } }
  last = now; raf ||= requestAnimationFrame(frame);                     // one is enough: while a spin runs out, js/stage.js has asked for the next picture already
}

/**
 * A device that cannot keep up draws one small step coarser while something moves; at rest the picture is always as sharp as the screen. A few seconds later the next movement is tried
 * at full sharpness again. When that comes too early it waits twice as long before the next try, so that the sharpness does not go up and down. And where the step is no help, something
 * else holds the device back (a battery saver allows 30 pictures a second): then it stays sharp.
 */
const COARSE = .85, SLOW = 20, WAIT = 4000, LONG = 60000; let grain = 1, spans = [], slow = 0, since = -LONG, wait = WAIT, never = 0;
function keepUp(ms, now) {
  if (!ms && grain < 1 && now - since > wait) { grain = 1; since = now; spans = []; }
  if (ms > 0 && ms < 250) spans.push(ms);
  if (spans.length === 24) {
    const mean = spans.reduce((s, x) => s + x) / 24; spans = [];
    if (grain < 1) { if (mean > .92 * slow) { grain = 1; never = now + LONG; } }
    else if (mean > SLOW && now > never) { grain = COARSE; slow = mean; wait = now - since < 3000 ? Math.min(LONG, 2 * wait) : WAIT; since = now; }
  }
  look.grain(grain);
}

/** Everything where it is now, h seconds after the last picture. The doors are placed after pose(), which has places of its own for them. */
function picture(h) { stage.place(h); look.pose(); flow.place(); look.draw(); letters(); drawn++; }
function letters() { labels.draw(look.camera, stage.aim()); }

/** Everything there at once, without any motion. */
function arrive() { settle(); stage.arrive(); settle(); wake(); }

// ---------------------------------------------------------------------------------------------------- what a tap does
function tap(t) { const was = flow.st.open; flow.tap(t); follow(was); opened = flow.st.open && flow.st.open !== was ? [performance.now(), ...(fingers.from || [-99, -99])] : null; }
let opened = null;      // when and where a tap opened a unit
function back() { const was = flow.st.open; if (flow.back()) follow(was); }

/** The view goes along with what is open now: to the unit that opened, or back to exactly where it was before. */
function follow(was) {
  const { open } = flow.st;
  if (open && open !== was) { if (!was) stage.home = stage.base; if (world.units[open]) stage.base = { at: open }; }
  else if (was && !open) { stage.base = stage.home || { at: 'start' }; stage.home = null; }
  send(); wake();
}
/** It gives way only when the picked part or its choices would not fit the screen. */
function send() { stage.go(); for (let i = 0; i < 4; i++) { const m = labels.room(stage.aim()); if (!m) break; stage.nudge(m.P, m.dx, m.dy, m.k); } }

function setNames(on) { flow.st.names = on; $('names').setAttribute('aria-pressed', on); wake(); }
function setSee(on) { flow.see(on); $('menu').querySelector('[data-switch=see]').setAttribute('aria-checked', on); wake(); }

// ---------------------------------------------------------------------------------------------------- where a touch goes
/* The finger's own place decides, not the element the browser names: near a button that would be the button. */
const within = (e, x, y, more = 0) => { const r = e.getBoundingClientRect(); return x >= r.left - more && x <= r.right + more && y >= r.top - more && y <= r.bottom + more; };
const pressed = new Map(), press = (id, el) => { pressed.set(id, el); el.classList.add('down'); };
const PAIR = 200;                    // ms between the two fingers of a pinch, at most
let menuOpen = false, saidAt = 0, saidDo = null, before = null, chose = null;

function touch(e) {
  if (!world) return;
  const b = before; before = e;                                               // a tap on the iPad's trackpad can arrive twice, as a mouse and as a finger: the second one is no tap
  if (b && b.pointerId !== e.pointerId && b.pointerType !== e.pointerType && e.timeStamp - b.timeStamp < 120 && Math.hypot(e.clientX - b.clientX, e.clientY - b.clientY) < 8) return;
  if (fingers.pairs(e)) { fingers.down(e); return; }                          // the second finger of a pinch, whatever it lands on
  if (chose && !e.isPrimary && e.timeStamp - chose.at < PAIR) {               // so was the first one, though it landed on the choices beside the part: what it chose is taken back
    const { t, v, last } = chose; chose = null; if (t === flow.picked && flow.choices && flow.mark(t) !== v) flow.choose(v, true); fingers.down(last, true); fingers.down(e); wake(); return;
  }
  chose = null; const x = e.clientX, y = e.clientY, id = e.pointerId, other = e.button > 0; let quiet = false;
  if (!other) {
    if (!$('note').hidden && within($('note'), x, y) && e.timeStamp - saidAt > 400) { press(id, $('note')); saidDo(); return; }
    for (const b of [$('names'), $('menuButton')]) if (within(b, x, y, 5)) { press(id, b); act(b); return; }
  }
  if (menuOpen) {
    if (within($('menu'), x, y)) { const b = [...$('menu').querySelectorAll('button')].find(b => within(b, x, y)); if (b && !other) { press(id, b); act(b); } return; }
    showMenu(false); quiet = true;                                            // a touch beside the menu closes it, and may go on as a spin or a pinch
  }
  if (opened && e.timeStamp - opened[0] < 350 && Math.hypot(x - opened[1], y - opened[2]) < 24) quiet = true;      // the second tap of a double tap on a unit: it is open already
  const v = !other && !quiet && labels.choiceAt(x, y, e.timeStamp);
  if (v) { chose = { at: e.timeStamp, last: e, t: flow.picked, v: flow.mark(flow.picked) }; if (v !== 'card') { flow.choose(v); wake(); } return; }
  fingers.down(e, quiet);
}

/** What a button does, for a finger and for the keyboard. */
function act(b) {
  const { house: to, switch: sw, v } = b.dataset;
  if (b.id === 'names') setNames(!flow.st.names);
  else if (b.id === 'menuButton') showMenu(!menuOpen);
  else if (to) { showMenu(false); if (to !== house) load(to); }
  else if (sw === 'see') setSee(!flow.st.see);
  else if (sw === 'speed') setSpeed($('speed').hidden);
  else if (v) { flow.choose(v); wake(); }
}
function showMenu(on) { menuOpen = on; $('menu').classList.toggle('on', on); $('menu').inert = !on; $('menuButton').setAttribute('aria-expanded', on); $('menuButton').setAttribute('aria-label', on ? 'Close the menu' : 'Menu'); }

function listen() {
  const on = (kind, f) => addEventListener(kind, f, { passive: false });
  on('pointerdown', e => { const t = performance.now(), n = drawn, was = { moving: !resting && !sharp, sharpening: !resting && !!sharp }; if (e.pointerType === 'mouse') try { canvas.setPointerCapture(e.pointerId); } catch { /* it is gone already */ } touch(e); if (MEASURE) touches.push({ t: e.timeStamp, n, ...was, handler: performance.now() - t }); });
  on('pointermove', e => { if (chose?.last.pointerId === e.pointerId) chose.last = e; fingers.move(e); });
  for (const k of ['pointerup', 'pointercancel']) on(k, e => { pressed.get(e.pointerId)?.classList.remove('down'); pressed.delete(e.pointerId); if (chose?.last.pointerId === e.pointerId) chose = null; fingers.up(e); });
  on('wheel', e => { e.preventDefault(); if (menuOpen && within($('menu'), e.clientX, e.clientY)) return; if (fingers.on.size) return; stage.roll(e); wake(); });
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) on(k, e => e.preventDefault());
  for (const k of ['touchstart', 'touchmove', 'contextmenu', 'dblclick', 'selectstart', 'dragstart']) on(k, e => { if (e.cancelable) e.preventDefault(); });   // the browser's own scrolling, zooming, text picking and long-press menu
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && e.detail === 0) b.id === 'note' ? saidDo() : act(b); });              // the keyboard: a finger never comes in here
  on('keydown', e => { if (e.key !== 'Escape') return; if (menuOpen) { showMenu(false); $('menuButton').focus(); } else back(); });
  night.addEventListener('change', () => dusk(HOLDS));
  const eye = new ResizeObserver(turned); eye.observe(canvas); eye.observe($('edge'), { box: 'border-box' });                // the safe edges can come later than the size
  document.addEventListener('visibilitychange', () => { if (document.hidden) fingers.drop(); else { if (lost) missed(); wake(); dusk(50); newer(); } });
  addEventListener('pageshow', e => { if (e.persisted) { wake(); dusk(50); newer(); } });
}

/* Light or dark goes by the device. But when the page goes out of sight, an iPad turns it light and dark once to take its pictures for the app switcher, and what goes along with that can stay
   behind: the bar with the time and the battery was light over the dark page. So a change counts only once it has held for a moment, and only while the page is in sight. */
const HOLDS = 500, THEME = ['light', 'dark'].find(t => t === ask.get('theme')); let later = 0;
function dusk(ms) { clearTimeout(later); later = setTimeout(() => { if (document.hidden) return; const t = THEME || (night.matches ? 'dark' : 'light'); if (t !== page.dataset.theme) { page.dataset.theme = t; look.theme(t === 'dark'); wake(); } bar(); }, ms); }
/** The bar with the time and the battery in the page's color. Older iPads take it from the theme-color line; newer ones from what is fixed along the page's upper edge, and they look there again only when something like that comes or goes. */
function bar() {
  const strip = document.body.appendChild(document.createElement('i')); strip.className = 'bar'; document.querySelector('meta[name=theme-color]').content = getComputedStyle(page).getPropertyValue('--page').trim();
  frames(2).then(() => strip.remove());
}

let broke = false;                   // something was being built when the graphics were taken away, and that broke off
const GONE = 'The picture was lost.', missed = () => setTimeout(() => { if (lost && !document.hidden) fail(GONE); }, 4000);
/** The device may take the graphics away at any time and give them back, also while the page still loads. The renderer puts itself right first: it listened first. */
function guard() {
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); clearTimeout(soon); raf = 0; missed(); });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; if (broke && (loading || look.world !== world)) { if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') location.reload(); return; }      // from the start again, but not round and round
    broke = false; if (page.dataset.error === GONE) { delete page.dataset.error; $('note').hidden = true; } look.again(); wake();
  });
}

let insets = '';
/** The screen's size, also after the device was turned. What is open and picked stays; the view is worked out again for the new shape. */
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight, s = getComputedStyle($('edge')), edge = { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }, c = $('corner').getBoundingClientRect();
  look.size(w, h, Math.min(devicePixelRatio || 1, 2)); picker.size(w, h); stage.size(w, h, edge); labels.size(w, h, edge, [c.left, c.top]); insets = s.padding;
}
function turned() { if (!world || !canvas.clientWidth || canvas.clientWidth === picker.w && canvas.clientHeight === picker.h && getComputedStyle($('edge')).padding === insets) return; size(); send(); stage.arrive(); if (!lost && !held) picture(1 / 60); wake(); }   // drawn at once: a canvas of a new size is empty

// ---------------------------------------------------------------------------------------------------- what to look at
const frames = n => new Promise(done => { const f = () => n-- > 0 ? requestAnimationFrame(f) : done(); f(); });

/** Another picture starts clean: nothing open, nothing marked. The old one stays until the new one is ready. */
async function load(id) {
  const mine = ++turn; loading++; $('wait').classList.remove('off');
  try {
    if (world) await frames(2);      // first the menu is seen to close: the work after it holds everything up for a moment
    const next = new World(), job = await build(next, id); if (mine !== turn) { next.empty(); drop(next.see); return; }
    const old = world; look.use(next); picker.world(next); flow.world(next, job.S); labels.world(next); world = next; house = id; size(); stage.world(next, picker.shapes);
    if (old) { old.empty(); drop(old.see); }
    for (const b of $('menu').querySelectorAll('[data-house]')) b.setAttribute('aria-checked', b.dataset.house === id);
    $('menu').querySelector('[data-switch=see]').hidden = !Object.keys(next.units).length;      // plain blocks have no cabinet to look into
    grain = 1; spans = []; stage.place(); look.warm(); labels.warm(true); $('menu').classList.add('warm'); await frames(3); labels.warm(false); $('menu').classList.remove('warm');   // every state is drawn once now, so that nothing has to be made at the first touch
  } finally { loading--; if (mine === turn) $('wait').classList.add('off'); }
  if (mine === turn) { arrive(); look.thin(); }
}
let turn = 0;

/** What the page's address asks for, for pictures and tests: there at once. */
async function asked() {
  if (ask.get('marks')) Object.assign(flow.S.bStat, JSON.parse(ask.get('marks')));
  if (ask.get('names') === '1') setNames(true);
  if (ask.get('see') === '1') setSee(true);
  const open = ask.get('open'), part = ask.get('part'), view = ask.get('view');
  if (open === 'both') { flow.st.open = 'both'; flow.apply(); } else if (world.units[open]) tap(world.units[open].cabinet);
  if (world.by[part]) tap(world.by[part]);
  if (view) { const V = await import('./views.js'); stage.fix(V.VIEWS[view]?.at ? V.VIEWS[view] : V.viewFor(view, world)); }
  flow.apply(); arrive();
}

// ---------------------------------------------------------------------------------------------------- messages
/** One line at the top with one thing to do about it. more: the browser's own words for a fault, small, to pass on. */
function say(text, button, f, more = '') { const n = $('note'); n.classList.toggle('bad', !!more); n.querySelector('span').textContent = text; n.querySelector('small').textContent = more; n.querySelector('b').textContent = button; saidDo = f; if (n.hidden) saidAt = performance.now(); n.hidden = false; }
function fail(what) { if (what !== GONE && look?.renderer.getContext().isContextLost()) { broke = true; what = GONE; } page.dataset.error = String(what?.message || what); $('wait').classList.add('off'); say('Something went wrong', 'Load again', () => location.reload(), page.dataset.error); $('note').style.pointerEvents = 'auto'; $('note').onclick = () => location.reload(); }   // the last two: before the first picture nobody listens for a touch yet

/** Asks the real site for the next build numbers. The app's offline helper lets this kind of request through; everything else it answers from its own, older copies. */
let asking = false;
async function newer() {
  if (asking) return; asking = true; let n = BUILD;
  try { while (n < BUILD + 50 && (await fetch(new URL(`../builds/${n + 1}.txt`, import.meta.url), { method: 'HEAD', cache: 'no-store' })).ok) n++; } catch { /* no signal: no answer */ }
  asking = false; if (n > BUILD && !page.dataset.error) say('A newer build is ready', 'Load it', renew);
}
/** Throws away the kept copies of this page's own files, never the app's, and loads again. */
async function renew() {
  try { for (const k of await caches.keys()) { const c = await caches.open(k); for (const q of await c.keys()) if (new URL(q.url).pathname.includes('/3d/')) await c.delete(q); } } catch { /* none kept */ }
  location.reload();
}

/** The speed reading: how many pictures a second while something moves, the longest wait between two, and how much there is to draw. */
let gaps = [], readAt = 0;
function setSpeed(on) { $('speed').hidden = !on; $('menu').querySelector('[data-switch=speed]').setAttribute('aria-checked', on); gaps = []; if (on) read(); }
function pace(ms) { if ($('speed').hidden) return; if (ms) { gaps.push(ms); if (gaps.length > 120) gaps.shift(); } const now = performance.now(); if (!ms || now - readAt > 500) { readAt = now; read(); } }
function read() {
  const i = look.info(), n = gaps.length, whole = x => Math.round(x).toLocaleString('en-US'), all = gaps.reduce((s, g) => s + g, 0);
  $('speed').textContent = [n > 5 ? `${whole(1000 * n / all)} pictures a second` : 'Move the view to measure', ...n > 5 ? [`longest wait ${whole(Math.max(...gaps))} ms`] : [], ...grain < 1 ? [`${whole(100 * grain)} % sharp while moving`] : [], `${whole(i.triangles)} triangles`, `${whole(i.draws)} draws`, `${whole(i.megabytes)} MB of shapes`].join('  \u00b7  ');
}

// ---------------------------------------------------------------------------------------------------- the start
async function start() {
  if (getComputedStyle(canvas).position !== 'fixed') { $('note').style.cssText = 'position:fixed;top:48px;left:24px'; throw new Error('page.css did not load'); }      // without it the canvas would grow and grow
  if (ask.get('still') === '1') noMotion();
  look = new Look(canvas, { dark: page.dataset.theme === 'dark' }); guard(); picker = new Picker(look.camera); flow = new Flow();
  stage = new Stage(look.camera, (x, y, depth) => picker.grab(x, y, flow.st, depth)); labels = new Labels($('over'), picker, flow, stage);
  fingers = new Fingers(stage, { touch(x, y) { const t = labels.nameAt(x, y) || picker.under(x, y, flow.st); flow.touch(t); wake(); return t; }, off() { flow.off(); wake(); }, tap, moved: wake });
  $('build').textContent = 'Build ' + BUILD; loading++;
  await look.ready; await load(ask.get('house') || 'unit'); listen(); await asked(); loading--; wake(); door();
  newer();
}
addEventListener('error', e => { if (!/ResizeObserver/.test(e.message)) fail(e.error || e.message); });
addEventListener('unhandledrejection', e => fail(e.reason));

// ---------------------------------------------------------------------------------------------------- the tests' own way in (app-tests/3d feel.py)
const touches = [], log = [], dab = new Uint8Array(4);
/** With measure=1 the graphics chip is waited for, so that times are real, and every number of every picture is kept. */
function finished() { if (!MEASURE) return; const gl = look.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dab); }
function note(now, begun) {
  const t = performance.now(), V = stage.V; for (const u of touches) if (u.seen === undefined) { u.seen = t - u.t; u.frames = drawn - u.n; }
  log.push([+now.toFixed(2), +(t - begun).toFixed(2), V.tx.x, V.ty.x, V.tz.x, V.d.x, V.az.x, V.el.x, stage.push.x, ...labels.cards.map(c => c.a.x), ...Object.values(world.units).map(u => u.open.x), ...world.things.map(t => t.fade.x)]);
}
function door() {
  const T = id => world.by[id], free = (x, y) => !within($('names'), x, y, 6) && !within($('menuButton'), x, y, 6) && !(menuOpen && within($('menu'), x, y)) && !(flow.picked && within(labels.card.el, x, y)) && !labels.nameAt(x, y);
  const grid = (R, n, f) => { let best = null, count = 0; for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { const x = R[0] + (R[2] - R[0]) * i / n, y = R[1] + (R[3] - R[1]) * j / n; if (x < 4 || y < 4 || x > picker.w - 4 || y > picker.h - 4 || !free(x, y) || !f(x, y)) continue; count++; const e = Math.hypot(i - n / 2, j - n / 2); if (!best || e < best[2]) best = [x, y, e]; } return best && [best[0], best[1], count]; };
  window.__t = {
    st: flow.st, V: stage.V, get OPEN() { return Object.fromEntries(Object.entries(world.units).map(([k, u]) => [k, u.open])); }, NUMS: every, hits: flow.hits, touches, log, stage, look, picker, labels: () => labels.list(), early: labels.early,
    marks: () => flow.S.bStat, ids: () => world.things.map(t => [t.id, t.kind, t.unit, t.name, t.mark]), world: () => world, house: () => house, still: () => resting && !raf, age: () => performance.now() - labels.since, info: () => look.info(),
    under: (x, y) => picker.under(x, y, flow.st)?.id || null, seen: (x, y) => picker.seen(x, y, flow.st)?.id || null, rect: id => picker.rect(T(id)), screenOf: p => picker.screen({ x: p[0], y: p[1], z: p[2] }), grabAt: (x, y) => { stage.place(); return picker.grab(x, y, flow.st, stage.V.d.x).G.toArray(); },
    spot: id => grid(picker.rect(T(id)), 14, (x, y) => picker.under(x, y, flow.st) === T(id)), spotIn: id => grid(picker.rect(T(id)), 20, (x, y) => picker.under(x, y, flow.st) === T(id)),
    away: () => grid([0, 0, picker.w, picker.h], 20, (x, y) => { const t = picker.under(x, y, flow.st); return !t || !t.unit && (flow.st.open || !t.name); }),
    choice: v => { const c = labels.card, b = c.rows.find(b => b.dataset.v === v); return [c.x + b.offsetLeft + b.offsetWidth / 2, c.y + b.offsetTop + b.offsetHeight / 2]; }, card: () => flow.picked ? [labels.card.x, labels.card.y, labels.card.w, labels.card.h, labels.card.side] : null,
    tapId: id => tap(id === 'away' ? null : T(id)), see: setSee, names: setNames, menu: showMenu, load, hold(on) { held = on; if (on) { cancelAnimationFrame(raf); clearTimeout(soon); raf = 0; } else wake(); },
    go(ms) { for (let left = ms; left > 0; left -= 16) { const h = Math.min(16, left) / 1000; step(h); if (left > 16) stage.place(h); else picture(h); } }, wake,
  };
}

start().catch(fail);
