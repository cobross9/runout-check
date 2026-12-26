// The camera, its limits, and the fingers on it. One finger spins, two pinch and move, a wheel zooms toward the pointer. Every number of the
// view goes by motion.js, so a touch can take it over at any moment; every limit gives a little and comes back.
import * as THREE from 'three';
import { Num, SPEED } from './motion.js';
import { faded } from './pick.js';

const SPIN = [.0065, .005];          // radians a point of the screen: sideways, up and down
const TOP = 1.45;                    // the steepest look down; straight down is 1.57, and there the picture would turn over
const CLEAR = 9, TIGHT = 4.5;        // inches the eye keeps from the equipment, and the least while a finger pushes it (the camera sees nothing nearer than 4)
const FLOOR = 9;                     // inches the eye keeps above the attic floor
const WHEEL = 16;                    // how quick a wheel's zoom follows, like SPEED
const AHEAD = .9, ROUND = 2.6;       // how far ahead of a spin the eye looks for something in its way: seconds, but no more than so many radians
const START = { wide: { az: .42, el: .33 }, tall: { az: .7, el: .5 }, attic: { az: .95, el: .95 } }, LOOK = { unit: { az: .12, el: .16 }, coil: { az: .3, el: .16 } };   // from where: everything; one open unit (the coil from farther right, past the vent pipe)
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/** x, held between lo and hi: past a limit it goes on less and less, by no more than give. */
const soft = (x, lo, hi, give, more = give) => x < lo ? lo - give * (lo - x) / (give + lo - x) : x > hi ? hi + more * (x - hi) / (more + x - hi) : x;
/** The other way: what soft() was given to end up at x. */
const hard = (x, lo, hi, give, more = give) => { const g = x < lo ? give : more, p = x < lo ? lo - x : x > hi ? x - hi : 0, e = p * g / Math.max(1e-3, g - p); return x < lo ? lo - e : x > hi ? hi + e : x; };
/** The way from the point looked at to the eye. */
const way = (az, el) => V3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
/** Where a number will be t seconds from now, if it goes there as quick as that. */
const later = (n, t, to = n.to, w = n.w) => { const y = n.x - to; return to + (y + (n.v + w * y) * t) * Math.exp(-w * t); };
/** The camera's own right, up and back. */
const axes = cam => { const R = V3(), U = V3(), B = V3(); cam.matrixWorld.extractBasis(R, U, B); return [R, U, B]; };

export class Stage {
  /** grab(x, y, depth) tells which point of the picture lies there and how deep: { G, L }. */
  constructor(camera, grab) {
    this.cam = camera; this.next = camera.clone(); this.grab = grab;            // next: the camera of where the view is going
    const n = (x, eps, w = SPEED.view) => new Num(x, w, eps);
    this.V = { tx: n(0, .003), ty: n(0, .003), tz: n(0, .003), d: n(150, .006), az: n(0, 5e-5), el: n(.3, 5e-5) };   // the point looked at, how far from it, from which side
    this.push = n(0, .006);                                                     // how much farther out the eye is held, because something is in the way
    this.deep = n(100, .006, WHEEL);                                            // the wheel's zoom: how deep the held point lies
    this.w = this.h = 0; this.fixed = null; this.home = null; this.base = { at: 'start' }; this.solids = [];
    this.was = null; this.pace = [0, 0];                                        // from which side the eye looked in the last picture, and how quickly it goes round, in radians a second
    this.held = null; this.wheel = null; this.hand = false; this.flicking = false; this.row = { kind: '', last: -1e9 }; this.timer = 0;
  }

  /** Another picture: what there is, and what the eye may not run into. shapes: the stand-in shapes of js/pick.js. */
  world(world, shapes) {
    const e = world.edge, within = k => b => e ? b.clone().intersect(new THREE.Box3(V3(e[0] - k * e[2], -1e5, e[1] - k * e[3]), V3(e[0] + k * e[2], 1e5, e[1] + k * e[3]))) : b, box = t => within(.8)(t.box);      // toward its edge the picture fades into the page
    const full = world.things.filter(t => !box(t).isEmpty()); this.units = world.units; this.boxes = full.filter(world.frame || (() => true)).map(box);      // what the first view has to show
    this.ground = Math.min(...full.filter(t => t.name).map(t => t.box.min.y));
    this.all = new THREE.Box3(); for (const t of full) this.all.union(box(t)); this.all.min.y = Math.min(this.ground, this.all.max.y); this.middle = this.all.getCenter(V3());
    const cut = L => L.flatMap(slices).filter(b => !faded(e, (b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2));
    this.solids = cut(shapes.filter(s => s.thing.name && s.thing.kind !== 'in' && s.thing.kind !== 'door'));
    const boxed = ({ min, max }) => new THREE.Box3(V3(...min), V3(...max));                   // what there is to look at: the equipment, and the floor as far as it shows clearly
    this.sights = [...this.solids.map(boxed), ...cut(shapes.filter(s => !s.thing.name && s.thing.kind === 'rest')).map(boxed).map(within(.66)).filter(b => !b.isEmpty())];
    this.loose(); this.base = { at: 'start' }; this.home = null; this.push.set(0);
    if (this.w) { this.size(this.w, this.h, this.edge); this.go(); this.arrive(); }
  }

  /** The screen's size and its safe edges. A view the page worked out is worked out again; one set by hand keeps its scale. */
  size(w, h, edge) {
    const k = this.h ? h / this.h : 1; this.w = w; this.h = h; this.edge = edge;
    for (const c of [this.cam, this.next]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    for (const b of [this.base, this.home]) if (b?.at === 'own') b.view = { ...b.view, d: b.view.d * k };
    if (!this.boxes) return;
    const s = this.view({ at: 'start' }); this.limit = 1.25 * V3(s.tx, s.ty, s.tz).addScaledVector(way(s.az, s.el), s.d).distanceTo(this.middle);   // farther out nothing is found again
  }

  // ------------------------------------------------------------------------------------------------ where the page itself sends the view
  /** The numbers of a view: the first one (everything), one unit, or one the user made. */
  view(b) {
    if (b.at === 'own') return b.view;
    const { w, h, edge: e } = this, wide = w > h;
    if (b.at === 'start') return this.fit(this.boxes, wide ? START.wide : !Object.keys(this.units).length ? START.attic : START.tall, [.035 * w, e.t + 84, .035 * w, e.b + 84]);
    return this.fit([this.units[b.at].box], LOOK[b.at] || LOOK.unit, wide ? [.15 * w, Math.max(e.t, 40) + 96, .15 * w, e.b + 84] : [.07 * w, .16 * h, .07 * w, .16 * h]);
  }

  /** The nearest view from this side with all the boxes inside the free part of the screen. free: points kept clear left, above, right, below. */
  fit(boxes, { az, el }, [l, t, r, b]) {
    const B = way(az, el), R = V3(Math.cos(az), 0, -Math.sin(az)), U = B.clone().cross(R), k = 2 * Math.tan(this.cam.fov * Math.PI / 360) / this.h, P = [], v = V3(); let front = -1e9, back = 1e9;
    for (const x of boxes) for (let i = 0; i < 8; i++) { v.set(i & 1 ? x.max.x : x.min.x, i & 2 ? x.max.y : x.min.y, i & 4 ? x.max.z : x.min.z); const p = [v.dot(R), v.dot(U), v.dot(B)]; P.push(p); front = Math.max(front, p[2]); back = Math.min(back, p[2]); }
    const X = [l - this.w / 2, this.w / 2 - r], Y = [b - this.h / 2, this.h / 2 - t];
    const span = (e, i, [lo, hi]) => { let a = -1e9, c = 1e9; for (const p of P) { const s = (e - p[2]) * k; a = Math.max(a, p[i] - hi * s); c = Math.min(c, p[i] - lo * s); } return [a, c]; };   // where the middle may be, seen from depth e
    let near = front + 5, far = front + 5000; for (let i = 0; i < 48; i++) { const e = (near + far) / 2, x = span(e, 0, X), y = span(e, 1, Y); if (x[0] <= x[1] && y[0] <= y[1]) far = e; else near = e; }
    const x = span(far, 0, X), y = span(far, 1, Y), m = (front + back) / 2, T = V3().addScaledVector(R, (x[0] + x[1]) / 2).addScaledVector(U, (y[0] + y[1]) / 2).addScaledVector(B, m);
    return { tx: T.x, ty: T.y, tz: T.z, d: far - m, az, el };
  }

  /** Sends the view there. It glides from wherever it is, however it is moving. */
  go(base = this.base) {
    this.loose(); this.base = base; this.hand = this.flicking = false; const v = this.view(base);
    for (const k in this.V) { const n = this.V[k]; n.w = SPEED.view; n.to = k === 'az' ? n.x + Math.atan2(Math.sin(v.az - n.x), Math.cos(v.az - n.x)) : v[k]; }
  }
  /** There at once: another picture, the device was turned, or a picture for a test. */
  arrive() { for (const k in this.V) this.V[k].set(this.V[k].to); this.was = null; this.pace = [0, 0]; this.push.set(0); this.place(); this.push.set(this.push.to); this.place(); }
  /** A view of js/views.js, in inches: the camera stays there. */
  fix({ at, from, fov = 30 }) { this.fixed = true; const c = this.cam; c.fov = fov; c.updateProjectionMatrix(); c.position.set(...from); c.lookAt(...at); c.updateMatrixWorld(); }

  /** Moves the goal so that point P of the picture lands dx, dy farther on the screen and things there look k times as big. */
  nudge(P, dx, dy, k) {
    const { V } = this, cam = this.aim(), [R, U, B] = axes(cam), E = cam.position, r = P.clone().sub(E), L = -r.dot(B), s = 2 * Math.tan(cam.fov * Math.PI / 360) / this.h, L2 = L / k;
    const at = P.clone().addScaledVector(B, L2).addScaledVector(R, -(r.dot(R) / L + dx * s) * L2).addScaledVector(U, -(r.dot(U) / L - dy * s) * L2);
    const d = E.distanceTo(V3(V.tx.to, V.ty.to, V.tz.to)) + L2 - L, T = at.addScaledVector(B, -d);
    V.tx.to = T.x; V.ty.to = T.y; V.tz.to = T.z; V.d.to = d;
  }

  // ------------------------------------------------------------------------------------------------ every picture
  /** Puts the camera where the numbers are now, and keeps it out of whatever stands in its way. h: seconds since the last picture. */
  place(h = 1 / 60) {
    if (this.fixed) return;
    if (this.wheel) { this.drag(this.wheel.x, this.wheel.y, this.deep.x); if (this.deep.x === this.deep.to && !this.deep.v) this.release(); }
    const { V, push } = this, T = V3(V.tx.x, V.ty.x, V.tz.x), q = way(V.az.x, V.el.x); this.avoid(T, h);
    if (!this.held) V.el.to = Math.max(V.el.to, this.low(V.ty.x, V.d.x + push.to));          // farther out, looking up, the eye would come nearer to the floor
    let D = V.d.x + push.x; const least = this.free(T, q, D, TIGHT); if (least > D) { push.x += least - D; D = least; }
    this.stand(this.cam, T, q, D);
  }
  /**
   * Keeps the eye from meeting something. Where the view will be in a moment is known: a glide goes as its numbers go, a finger goes on as it went. So of all the
   * ways out, and back in, the eye takes the calmest one that runs into nothing. It is on its way before something comes between, and does not hop.
   */
  avoid(T, h) {
    const { V, push } = this, eye = [V.az.x, V.el.x], was = this.was || eye; this.was = eye; push.w = SPEED.view;
    this.pace = this.pace.map((p, k) => { const n = p + ((eye[k] - was[k]) / h - p) * (1 - Math.exp(-26 * h)); return Math.abs(n) < .0015 ? 0 : n; });
    if (this.held) { push.to = this.free(T, way(...eye), V.d.x, TIGHT) - V.d.x; return; }
    const pace = Math.hypot(...this.pace), time = Math.min(AHEAD, ROUND / pace), side = (n, k, t) => n.x !== n.to || n.v ? later(n, t) : n.x + this.pace[k] * t; if (pace) this.moved?.();      // right only once the turning is over: until then there is a next picture
    if (this.hand && pace < 2.4 && V.d.x > 55) {      // turned slowly by a finger, or left as a finger left it: how far out depends on where the eye is, not on how fast it goes; so it stands still when the finger does, and goes back the way it came
      const w = 26, a = V.az.x + this.pace[0] * 2 / w, e = V.el.x + this.pace[1] * 2 / w; let out = 0;
      for (let i = -8; i <= 8; i++) for (const j of [-1, 0, 1]) { const k = Math.cos(Math.min(1, Math.hypot(i / 8, j * .7)) * Math.PI / 2) ** 2; if (k > .01) out = Math.max(out, k * (this.free(T, way(a + i / 8 * .4, e + j * .12), V.d.x, CLEAR) - V.d.x)); }
      push.to = this.free(T, way(a, e), V.d.x + out, CLEAR) - V.d.x; push.w = w; return;
    }
    const next = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * time; return [t, later(V.d, t), this.blocked(V3(later(V.tx, t), later(V.ty, t), later(V.tz, t)), way(side(V.az, 0, t), side(V.el, 1, t)), CLEAR)]; });
    const deep = (D, L) => { for (const [a, b] of L) if (D > a && D < b - .02) return Math.min(D - a, b - D); return 0; }, [, last, there] = next[12];
    const meets = (to, w) => next.reduce((s, [t, d, L]) => s + (L.length && deep(d + later(push, t, to, w), L)), deep(last + to, there));      // how deep in something, all steps together
    let best = { to: 0, w: SPEED.view, bad: 0 };
    if (meets(0, SPEED.view)) {
      best.bad = Infinity; const ends = new Set([0, push.to, ...next.flatMap(([, d, L]) => L.map(x => Math.ceil(2 * (x[1] - d)) / 2)).filter(x => x > 0)]);
      for (const to of ends) for (const w of [7, 9, 12, 16, 22, 30, 45]) { const bad = 1e4 * meets(to, w) + w * w * Math.abs(to - push.x) + 60 * to; if (bad < best.bad) best = { to, w, bad }; }
    }
    push.w = best.w; if (Math.abs(best.to - push.to) > 1e-9) push.to = best.to;
  }
  stand(cam, T, q, D) { cam.position.copy(T).addScaledVector(q, D); cam.position.y = soft(cam.position.y, this.ground + 4, 1e9, 2); cam.lookAt(T); cam.updateMatrixWorld(); }

  /** Where the view is going: what stands beside a part is put there at once and holds still while the view glides. A view moved by hand is met where it is, and so is one that stands: something in its way can hold it farther out than it was sent. */
  aim() {
    if (this.fixed || this.hand || ![...Object.values(this.V), this.push].some(n => n.x !== n.to || n.v)) return this.cam;
    const g = this.goal(), T = V3(g.tx, g.ty, g.tz), q = way(g.az, g.el); this.stand(this.next, T, q, this.free(T, q, g.d, CLEAR)); return this.next;
  }
  goal() { return Object.fromEntries(Object.entries(this.V).map(([k, n]) => [k, n.to])); }

  /** Where along the line p + q something stands in the way, m inches round it: from, to; in order, none overlapping. */
  blocked(p, q, m) {
    const L = [], out = [], P = p.toArray(), Q = q.toArray();
    for (const { min, max } of this.solids) {
      let a = 0, c = Infinity; for (let k = 0; k < 3; k++) { const i = 1 / (Q[k] || 1e-12), u = (min[k] - m - P[k]) * i, v = (max[k] + m - P[k]) * i; a = Math.max(a, Math.min(u, v)); c = Math.min(c, Math.max(u, v)); }
      if (a < c) L.push([a, c]);
    }
    for (const x of L.sort((x, y) => x[0] - y[0])) { const z = out[out.length - 1]; if (z && x[0] <= z[1]) z[1] = Math.max(z[1], x[1]); else out.push(x); }
    return out;
  }
  /** The first free place on that line, s out or farther. */
  free(p, q, s, m) { for (const [a, b] of this.blocked(p, q, m)) if (s > a && s < b) return b; return s; }
  /** The lowest the view may tilt: the eye stays above the floor. */
  low(y, d) { return Math.asin(clamp((this.ground + FLOOR - y) / d, -1, .9)); }

  // ------------------------------------------------------------------------------------------------ one finger
  /** A touch stops a flick, as a hand stops a wheel. A view that is on its way somewhere goes on. */
  catch() {
    if (!this.flicking) return;
    const { az, el, ty, d } = this.V; this.flicking = false; az.set(az.x); if (el.x >= this.low(ty.x, d.x) && el.x <= TOP) el.set(el.x); this.own();
  }
  spinStart() { const L = this.tilt(); this.loose(); this.raw = hard(this.V.el.x, ...L); this.hand = true; }
  /** The finger's push is counted a little farther than the view goes, no more: when it turns round the view follows soon. */
  spin(dx, dy) {
    const { az, el } = this.V, [lo, hi, give, more] = this.tilt();
    this.raw = clamp(this.raw + dy * SPIN[1], lo - 1.6 * give, hi + 1.6 * more); az.set(az.x - dx * SPIN[0]); el.set(soft(this.raw, lo, hi, give, more));
  }
  /** For soft(): between which tilts the view follows the finger fully, and how much it gives past them. Toward the floor it slows down early, because from far off it can only go a little too low. */
  tilt() { const { ty, d } = this.V, D = d.x + Math.max(this.push.x, this.push.to); return [this.low(ty.x, D) + .09, TOP, .09 + Math.min(.09, 5 / D), .09]; }
  /** The finger is off, and was moving at vx, vy points a second: a flick glides out, and what is past a limit comes back. */
  spinEnd(vx = 0, vy = 0) {
    const { az, el, ty, d } = this.V, w = SPEED.flick, lo = this.low(ty.to, d.to + this.push.to), past = el.x < lo || el.x > TOP; if (calm.matches) vx = vy = 0;
    const a = clamp(-vx * SPIN[0], -10, 10); let e = vy * SPIN[1]; const room = Math.max(0, e < 0 ? el.x - lo : TOP - el.x); e = Math.sign(e) * Math.min(Math.abs(e), w * (room ? room + Math.min(.12, 12 / d.x) : 0));   // it may run a little past the limit, no more
    az.w = w; az.v = a; az.to = az.x + a / w; el.w = past ? SPEED.view : w; el.v = e; el.to = clamp(el.x + e / w, lo, TOP); this.flicking = !!(a || e); this.inside();
    d.to = Math.min(d.to, Math.max(12, this.rim(V3(this.V.tx.to, ty.to, this.V.tz.to), way(az.to, el.to)))); this.own();      // the eye went round the point looked at: from the other side it may be too far out
  }

  // ------------------------------------------------------------------------------------------------ two fingers, a wheel, a trackpad: a held point stays under them
  /** Takes hold of the point at x, y. Whatever was moving stops as it stands. */
  hold(x, y) {
    this.loose(); this.take(); this.hand = true; const { V } = this;
    this.held = { ...this.grab(x, y, V.d.x), T: [V.tx.x, V.ty.x, V.tz.x], eye: this.cam.position.y, x, y };
  }
  /** The numbers become what is on the screen now, without anything still to come. */
  take() {
    const { V, push, cam } = this, T = V3(V.tx.x, V.ty.x, V.tz.x); this.stand(cam, T, way(V.az.x, V.el.x), V.d.x + push.x);
    const r = cam.position.clone().sub(T), d = r.length(); this.flicking = false;
    for (const k in V) V[k].set(V[k].x); V.el.set(Math.asin(clamp(r.y / d, -1, 1))); V.d.set(d); push.set(0); V.az.w = V.el.w = SPEED.view;
  }
  /** The held point now stands under x, y, L deep. Nothing turns. True when that went well past a limit. */
  drag(x, y, L) {
    const H = this.held; if (!H) return false;
    const { V, cam, all } = this, [R, U, B] = axes(cam), t = Math.tan(cam.fov * Math.PI / 360), q = B.clone().addScaledVector(R, (1 - x / this.w * 2) * t * cam.aspect).addScaledVector(U, (y / this.h * 2 - 1) * t);
    let [near, far] = this.span(H.G, q); near = Math.min(near, H.L); far = Math.max(far, H.L);                  // what was so already does not jump
    const E = H.G.clone().addScaledVector(q, soft(L, near, far, 4, .12 * far));
    const d = Math.max(12, E.dot(B) - V3(V.tx.x, V.ty.x, V.tz.x).dot(B)), T = E.addScaledVector(B, -d), m = this.beside(d); let over = 0;
    ['x', 'y', 'z'].forEach((k, i) => { const lo = Math.min(all.min[k] - m, H.T[i]), hi = Math.max(all.max[k] + m, H.T[i]); over = Math.max(over, lo - T[k], T[k] - hi); V['t' + k].set(soft(T[k], lo, hi, 10)); });
    V.ty.set(soft(V.ty.x + d * B.y, Math.min(this.ground + FLOOR, H.eye), 1e9, 6) - d * B.y); V.d.set(d); return over > 30;
  }
  /** How near and how far the held point may be brought: outside the equipment, above the floor, never lost far away. */
  span(G, q) {
    const first = this.blocked(G, q, CLEAR)[0]; let near = Math.max(10, first && first[0] < .01 ? first[1] : 0); if (q.y > .05) near = Math.max(near, (this.ground + FLOOR - G.y) / q.y);
    return [near, Math.max(near, this.rim(G, q))];
  }
  /** How far out along q from G the eye may go: farther out nothing would be found again. */
  rim(G, q) { const c = G.clone().sub(this.middle), a = q.dot(q), b = c.dot(q); return (Math.sqrt(Math.max(0, b * b - a * (c.dot(c) - this.limit ** 2))) - b) / a; }
  /** The fingers are off. What was past a limit comes back; the next spin turns round what stands in the middle of the screen. */
  release() {
    if (!this.held) return;
    this.loose(); this.take(); const { V, all, cam } = this, B = axes(cam)[2], E = cam.position, L = this.grab(this.w / 2, this.h / 2, 0).L, at = E.clone().addScaledVector(B, -L);
    if (L > 5 && all.containsPoint(at)) { V.tx.set(at.x); V.ty.set(at.y); V.tz.set(at.z); V.d.set(L); }
    this.inside(); const T = V3(V.tx.to, V.ty.to, V.tz.to); V.d.to = Math.min(this.free(T, B, V.d.x, CLEAR), Math.max(12, this.rim(T, B))); V.el.to = clamp(V.el.x, this.low(T.y, V.d.to), TOP); this.own();
  }
  /** The point looked at goes back to where there is something near it: nobody is left looking at empty air. */
  inside() {
    const { V, sights } = this, T = V3(V.tx.to, V.ty.to, V.tz.to), m = this.beside(V.d.to), p = V3(0, 0, 0); let near = Infinity, best = T;
    for (const b of sights) { const d = b.clampPoint(T, p).distanceTo(T); if (d < near) { near = d; best = p.clone(); } }
    if (near > m) { T.lerp(best, 1 - m / near); V.tx.to = T.x; V.ty.to = T.y; V.tz.to = T.z; }
  }
  /** How far beside the equipment that point may lie: half way to the edge of the screen, so that some of the equipment always shows. */
  beside(d) { return .5 * d * Math.tan(this.cam.fov * Math.PI / 360) * Math.min(1, this.cam.aspect); }
  loose() { clearTimeout(this.timer); this.held = this.wheel = null; this.deep.set(this.deep.x); }
  own() { this.base = { at: 'own', view: this.goal() }; }

  /** A step of a wheel, or of two fingers on a trackpad. Both send the same kind of event: the first step of a row tells which it is, until the row pauses. */
  roll(e) {
    if (this.fixed) return;
    const { row, deep } = this, x = e.clientX, y = e.clientY, k = [1, 16, this.h][e.deltaMode], dx = e.deltaX * k, dy = e.deltaY * k, pause = e.timeStamp - row.last > 260; row.last = e.timeStamp;
    const wheel = pause || !row.kind ? e.deltaMode || Math.abs(dy) >= 50 && !dx : row.kind === 'wheel', kind = wheel ? 'wheel' : e.ctrlKey ? 'pinch' : 'pad';   // a pinch comes with ctrlKey
    if (kind === 'wheel') {
      const was = this.wheel, same = was && Math.hypot(x - was.x, y - was.y) < 3, more = was ? deep.to / deep.x : 1, v = was ? deep.v / deep.x : 0;      // a zoom still under way goes on
      if (!same) { this.hold(x, y); deep.set(this.held.L); deep.to = deep.x * more; deep.v = v * deep.x; this.wheel = { x, y }; }
      const [R, U, B] = axes(this.cam), t = Math.tan(this.cam.fov * Math.PI / 360), q = B.addScaledVector(R, (1 - x / this.w * 2) * t * this.cam.aspect).addScaledVector(U, (y / this.h * 2 - 1) * t), [near, far] = this.span(this.held.G, q);
      deep.to = clamp(deep.to * Math.exp(clamp(dy, -240, 240) * .0022), Math.min(near, deep.x), Math.max(far, deep.x));
    } else {
      if (pause || kind !== row.kind || !this.held || this.wheel) { this.hold(x, y); this.held.deep = this.held.L; }
      const H = this.held, was = [H.x, H.y, H.deep]; if (kind === 'pinch') H.deep *= Math.exp(clamp(dy, -60, 60) * .01); else { H.x -= dx; H.y -= dy; }
      if (this.drag(H.x, H.y, H.deep) && kind === 'pad') { [H.x, H.y, H.deep] = was; this.drag(...was); }                       // far past the edge there is no farther
      clearTimeout(this.timer); this.timer = setTimeout(() => { this.release(); this.moved?.(); }, 260);
    }
    row.kind = kind;
  }
}

/** Boxes round a stand-in shape, a foot long at most, so that a bent duct does not count as one big block. */
function slices({ pts, I, n: corners, min, max }) {
  const size = max.map((m, k) => m - min[k]), k = size.indexOf(Math.max(...size)), n = Math.max(1, Math.ceil(size[k] / 12)), step = size[k] / n || 1, L = Array.from({ length: n }, () => ({ min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }));
  for (let i = 0; i < corners; i += 3) {
    const lo = [], hi = []; for (let j = 0; j < 3; j++) { const [a, b, c] = [i, i + 1, i + 2].map(q => pts[3 * (I ? I[q] : q) + j]); lo[j] = Math.min(a, b, c); hi[j] = Math.max(a, b, c); }
    for (let s = clamp(Math.floor((lo[k] - min[k]) / step), 0, n - 1), one = true; s < n && (one || min[k] + s * step < hi[k]); s++, one = false) for (let j = 0; j < 3; j++) {
      const a = min[k] + s * step; L[s].min[j] = Math.min(L[s].min[j], j === k ? Math.max(lo[j], a) : lo[j]); L[s].max[j] = Math.max(L[s].max[j], j === k ? Math.min(hi[j], a + step) : hi[j]);
    }
  }
  return L.filter(b => b.max[0] >= b.min[0]);
}

const THUMB = 400;                   // ms a finger has rested at the very edge before it is taken for the thumb of the hand that holds the iPad

/**
 * The fingers, the mouse and the trackpad on the model. What they do to the view is done here; what is there and what a tap means is asked for:
 * ask.touch(x, y) lights up what is there and gives it back, ask.off() puts that out, ask.tap(what), ask.moved() wants a new picture.
 */
export class Fingers {
  constructor(stage, ask) { this.stage = stage; this.ask = ask; this.on = new Map(); this.trail = []; stage.moved = () => ask.moved(); }

  /** Does this touch belong to the one finger there, for a pinch? To one that has just come, or that moves; not to one that only rests there, like the thumb of the hand that holds the iPad. */
  pairs(e) { return !e.isPrimary && this.on.size > 0 && (this.on.size > 1 || this.spinning || e.timeStamp - this.since < 300); }

  /** quiet: this touch has done something already (it closed the menu); it may still spin or pinch, but it is no tap. */
  down(e, quiet = false) {
    const { stage, on } = this, x = e.clientX, y = e.clientY; if (on.size && (e.isPrimary || this.thumb(e.timeStamp))) this.drop();      // a first finger while others still count: their end never arrived
    if (on.size >= 2) return;                     // a third finger changes nothing
    on.set(e.pointerId, [x, y]);
    if (on.size === 2) { this.moved = true; this.ask.off(); if (!stage.fixed) { const m = this.middle(); stage.hold(m[0], m[1]); this.spread = m[2]; } return; }
    stage.catch(); this.moved = quiet; this.quiet = quiet; this.pan = false; this.spinning = false; this.slip = 9; this.from = [x, y]; this.since = e.timeStamp; this.trail = []; this.what = null;
    if (e.button > 0) { this.moved = this.pan = true; if (!stage.fixed) stage.hold(x, y); }        // the right button moves the view
    else if (!quiet) this.what = this.ask.touch(x, y);
  }

  move(e) {
    const { stage, on } = this, p = on.get(e.pointerId), x = e.clientX, y = e.clientY; if (!p) return;
    const [ox, oy] = p; p[0] = x; p[1] = y; if (stage.fixed) { if (Math.hypot(x - this.from[0], y - this.from[1]) > this.slip) this.moved = true; return; }
    if (on.size === 2) { const m = this.middle(); if (stage.held) stage.drag(m[0], m[1], stage.held.L * this.spread / m[2]); this.ask.moved(); return; }
    if (this.pan) { if (stage.held) stage.drag(x, y, stage.held.L); this.ask.moved(); return; }
    if (!this.spinning) {
      if (Math.hypot(x - this.from[0], y - this.from[1]) < this.slip) return;                      // a finger is never quite still: until here it is a tap
      this.spinning = this.moved = true; this.ask.off(); stage.spinStart(); this.trail = [[this.since, ...this.from], [e.timeStamp, x, y]]; return;
    }
    stage.spin(x - ox, y - oy); this.trail.push([e.timeStamp, x, y]); while (this.trail.length > 2 && e.timeStamp - this.trail[0][0] > 90) this.trail.shift(); this.ask.moved();
  }

  up(e) {
    const { stage, on } = this; if (!on.delete(e.pointerId)) return;
    if (on.size) { if (!stage.fixed) stage.release(); this.pan = this.spinning = false; this.slip = 12; this.from = [...on.values()][0].slice(); this.since = e.timeStamp; this.ask.moved(); return; }   // the finger that stays spins only once it really moves
    if (this.pan) { if (!stage.fixed) stage.release(); }
    else if (this.spinning) {
      const T = this.trail, a = T[0], z = T[T.length - 1], rest = Math.max(0, e.timeStamp - z[0] - 16), s = (z[0] - a[0] + rest) / 1000;      // a finger that rests before it lifts flicks less, and soon not at all
      const v = e.type === 'pointerup' && s > .004 && rest < 90 ? [(z[1] - a[1]) / s, (z[2] - a[2]) / s] : [0, 0]; stage.spinEnd(...(Math.hypot(...v) > 60 ? v : [0, 0]));
    }
    this.ask.off(); if (!this.moved && e.type === 'pointerup' && !this.thumb(e.timeStamp)) this.ask.tap(this.what);
    this.ask.moved();
  }

  /** Is the one finger there the thumb of the hand that holds the iPad? It has rested at the very edge for a while: no half of a pinch, and no tap when it lifts. */
  thumb(time) { const [x, y] = this.from, { w, h } = this.stage; return !this.moved && time - this.since > THUMB && Math.min(x, y, w - x, h - y) < 28; }
  /** How many ms until no finger is at work any more: 0 with none there, or with that thumb alone; endless as long as one is there. */
  busy(time) { return !this.on.size ? 0 : this.on.size > 1 || !this.thumb(Infinity) ? Infinity : Math.max(0, THUMB + 1 - (time - this.since)); }

  /** The page went out of sight: no finger counts any more. */
  drop() { for (const id of [...this.on.keys()]) this.up({ pointerId: id, type: 'pointercancel', timeStamp: 0 }); }

  middle() { const [a, b] = [...this.on.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))]; }
}
