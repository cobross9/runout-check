// What stands beside the equipment on the screen: the picked part's name with its three choices, the open unit's name, the dots on closed
// units, and all the names with their lines. None of it takes a touch by itself: js/main.js asks here what lies under a finger.
import * as THREE from 'three';
import { Num, SPEED, drop, ease } from './motion.js';
import { isOpen } from './open.js';

const EDGE = 14, GAP = 16;           // points kept free at the edge of the screen, and between a part and its choices
const TAG = 32, STEP = 10, OFF = 26; // names: how high one is, between two of them, between them and the equipment
const LEAVE = 32;                    // like SPEED: what goes is gone sooner than what comes is there, or it would hang in the air while the view moves on
const GUARD = 200;                   // ms the choices must have been up before a touch can mean them: nobody aims that fast, the finger was on its way to the part behind
const CHOICES = [['ok', 'Good', 'M5 10.4l3.3 3.3L15 7'], ['attn', 'Needs attention', 'M10 5.2v5.6M10 14.3v.2'], ['missing', 'Missing', 'M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6']];
const SIGN = Object.fromEntries(CHOICES.map(([v, , d]) => [v, d]));                 // the dot on a closed unit carries the sign of its choice, drawn and not written: a letter would sit a little lower in one font than in another
const SVG = 'http://www.w3.org/2000/svg';
const add = (to, kind, cls = '') => { const e = to instanceof SVGElement || kind === 'svg' ? document.createElementNS(SVG, kind) : document.createElement(kind); if (cls) e.setAttribute('class', cls); return to.appendChild(e); };
const goto = (n, to, w) => { n.to = to; n.w = to ? w : LEAVE; };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), px = v => Math.round(v * 2) / 2;
const lap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));     // how much of the screen two boxes share

export class Labels {
  constructor(root, picker, flow, stage) {
    this.root = root; this.picker = picker; this.flow = flow; this.stage = stage; this.tags = []; this.titles = []; this.dots = []; this.early = []; this.todo = []; this.turn = 0;
    this.lines = add(root, 'svg', 'lines'); this.low = add(root, 'div'); this.cards = [0, 1].map(() => new Card(root)); this.card = this.cards[0];
  }

  /** Another picture: a name for every thing that has one, a title and a dot for every unit. Made now, so that the first tap has nothing to make. */
  world(world) {
    for (const t of this.tags) [t.a, t.x, t.y, t.sx, t.gx, ...t.end].forEach(drop); for (const t of this.titles) [t.a, t.up].forEach(drop); for (const t of this.dots) drop(t.a);
    this.lines.replaceChildren(); this.low.replaceChildren(); this.from = null; this.todo = []; for (const c of this.cards) { c.a.set(0); c.key = ''; }
    const n = (w = 14, eps = .05) => new Num(0, w, eps, true), alpha = () => n(SPEED.fade, .003);
    this.dots = Object.values(world.units).map(unit => { const el = add(this.low, 'i', 'dot'), box = add(el, 'svg'); box.setAttribute('viewBox', '0 0 20 20'); return { unit, el, sign: add(box, 'path'), a: alpha() }; });
    this.deep = world.things.filter(t => t.id === 'hx' && t.kind === 'in').map(thing => { const el = add(this.low, 'i', 'dot'), box = add(el, 'svg'); box.setAttribute('viewBox', '0 0 20 20'); return { thing, el, sign: add(box, 'path'), a: alpha(), at: null }; });
    this.titles = Object.values(world.units).map(unit => { const el = add(this.low, 'div', 'title'); el.textContent = unit.name; return { unit, el, a: alpha(), up: n() }; });
    this.tags = world.things.filter(t => t.name && t.kind !== 'door').map(thing => {
      const el = add(this.low, 'div', 'tag'), g = add(this.lines, 'g'), halo = add(g, 'path', 'halo'), line = add(g, 'path'), dot = add(g, 'circle'); el.textContent = thing.name; dot.setAttribute('r', 3.5);
      return { thing, el, g, halo, line, dot, a: alpha(), x: n(), y: n(), sx: n(), gx: n(), end: [n(14, .004), n(14, .004), n(14, .004)], at: null, way: 'over', row: 0, turn: 0 };
    });
    for (const t of [...this.tags, ...this.titles]) t.w = Math.ceil(t.el.offsetWidth);
    this.full = this.card.measure(null); this.only = new Map(world.things.filter(t => t.name).map(t => [t, this.card.measure(t.name)]));
  }

  /** corner: left and top of the two round buttons, which everything keeps clear of. */
  size(w, h, edge, corner) { this.w = w; this.h = h; this.from = null; this.corner = corner; this.area = { l: EDGE + edge.l, t: EDGE + Math.max(edge.t, 40), r: w - EDGE - edge.r, b: h - EDGE - edge.b }; }

  /** Every picture. now: the camera as it is; goal: the camera of where the view is going (the same when a hand moves it). */
  draw(now, goal) { this.drawCards(goal); this.drawDots(now); this.drawDeep(now, goal); this.drawNames(now, goal, false); this.drawTitles(goal); }
  /** The view has come to rest: the names are laid out once more from nothing, so that they never depend on how the view got here. True while there is more to do. */
  rest(now) { this.drawNames(now, now, true); return this.todo.length > 0; }

  // ------------------------------------------------------------------------------------------------ the picked part's name and choices
  drawCards(goal) {
    const { flow } = this, t = flow.picked;
    if (t) {
      const [w, h] = this.sizeOf(t), at = this.seat(t, w, h, goal), key = t.id + at.side; let c = this.card;
      if (c.key !== key) {                                                                   // another part, or its other side: a second card comes up there while this one goes
        const other = this.cards.find(x => x !== c); if (c.a.x > .02 || other.key === key) { goto(c.a, 0); c = other; }
        if (c.thing !== t) c.a.to = 0;
        c.key = key; c.fill(t, w, h); this.card = c;
      }
      if (!c.a.to) this.since = performance.now();
      goto(c.a, 1, SPEED.choices); c.x = at.x; c.y = at.y; c.side = at.side; c.press(flow.choices ? flow.mark(t) : null);
    } else for (const c of this.cards) goto(c.a, 0);
    for (const c of this.cards) c.draw(c === this.card && !!t);
  }
  sizeOf(t) { return this.flow.choices ? this.full : this.only.get(t); }

  /** Beside the part, on the side where they hide less of the other parts; under or over it where there is no room beside it, or where they would hide a whole other part there. A name alone stands over its part. */
  seat(t, w, h, cam) {
    const S = this.area, inside = t.kind === 'in', R = this.picker.rect(t, cam, !inside), a = inside ? R[0] : clamp(R[0], S.l, S.r), b = inside ? R[1] : clamp(R[1], S.t, S.b), c = inside ? R[2] : clamp(R[2], S.l, S.r), d = inside ? R[3] : clamp(R[3], S.t, S.b);
    const x = clamp((a + c - w) / 2, S.l, S.r - w), y = clamp((b + d - h) / 2, S.t, S.b - h), all = { r: [c + GAP, y], l: [a - GAP - w, y], b: [x, d + GAP], t: [x, b - GAP - h] };
    const others = this.flow.all.things.filter(o => o !== t && o.name && (inside ? o.kind === 'in' && o.unit === t.unit : o.kind === 'rest' || o.kind === 'cabinet')).map(o => this.picker.rect(o, cam)); let best = null;
    for (const side of inside ? ['r', 'l', 'b', 't'] : ['t', 'b', 'r', 'l']) {
      let [u, v] = all[side]; if (u + w > this.corner[0] - 8 && v + h > this.corner[1] - 8) v = side === 'b' ? v : Math.max(S.t, this.corner[1] - 8 - h);      // up, clear of the round buttons
      const out = Math.max(0, S.l - u) + Math.max(0, u + w - S.r) + Math.max(0, S.t - v) + Math.max(0, v + h - S.b) + (lap([u, v, u + w, v + h], [a, b, c, d]) ? 60 : 0) + (u + w > this.corner[0] - 8 && v + h > this.corner[1] - 8 ? 60 : 0);
      const share = others.map(o => [lap([u, v, u + w, v + h], o), (o[2] - o[0]) * (o[3] - o[1])]), second = inside && (side === 'b' || side === 't') ? 50 : 0;
      const hides = share.reduce((s, [on, size]) => s + on / (w * h) + (inside && on > .85 * size ? 60 : 0), 0);                             // a part that is wholly hidden could not be tapped next
      const bad = out * 100 + second + hides + (side === this.card.side && this.card.thing === t && this.stage.hand ? -70 : 0); if (!best || bad < best.bad - .1) best = { side, bad, x: clamp(u, S.l, S.r - w), y: clamp(v, S.t, S.b - h) };      // turned by hand it stays on its side as long as it fits there: it must not jump from under a finger
    }
    return best;
  }

  /** How far the view has to give way so that the picked part and its choices fit the screen; null when they do. */
  room(cam) {
    const t = this.flow.picked; if (!t || !this.flow.choices) return null;
    const [a, b, c, d] = this.picker.rect(t, cam), [w, h] = this.full, S = this.area, W = S.r - S.l, H = S.b - S.t, P = t.box.getCenter(new THREE.Vector3()), by = (lo, hi, l, r) => lo < l ? l - lo : hi > r ? r - hi : 0;
    const side = c - a + GAP + w <= W && d - b <= H, tall = c - a <= W && d - b + GAP + h <= H;
    if (!side && !tall) return { P, dx: 0, dy: 0, k: .97 * Math.max(Math.min((W - GAP - w) / (c - a), H / (d - b)), Math.min(W / (c - a), (H - GAP - h) / (d - b))) };
    const ways = [...side ? [[by(a, c + GAP + w, S.l, S.r), by(b, d, S.t, S.b)], [by(a - GAP - w, c, S.l, S.r), by(b, d, S.t, S.b)]] : [], ...tall ? [[by(a, c, S.l, S.r), by(b, d + GAP + h, S.t, S.b)], [by(a, c, S.l, S.r), by(b - GAP - h, d, S.t, S.b)]] : []];
    const [dx, dy] = ways.reduce((m, x) => Math.hypot(...x) < Math.hypot(...m) - .5 ? x : m); return dx || dy ? { P, dx, dy, k: 1 } : null;
  }

  /** What of the choices lies there: 'ok', 'attn', 'missing', 'card' (between them), or nothing. too: a touch so early that it means what is behind them. */
  choiceAt(x, y, time) {
    const c = this.card, t = this.flow.picked; if (!t || c.thing !== t || !c.a.to || x < c.x || y < c.y || x > c.x + c.w || y > c.y + c.h) return null;
    const v = this.flow.choices ? c.rowAt(x, y) || 'card' : 'card';
    if (time - this.since < GUARD) { this.early.push([v, t.id, Math.round(time - this.since)]); return null; }
    return v;
  }

  // ------------------------------------------------------------------------------------------------ the open unit's name, and the dots
  /** Small, above the open unit, until a part is picked. With a row of names over the unit it stands above that row, or a name's line could run through it. */
  drawTitles(goal) {
    const { st } = this.flow, S = this.area;
    for (const t of this.titles) {
      goto(t.a, isOpen(st, t.unit.id) && !st.part ? 1 : 0, SPEED.fade); if (!t.a.x && !t.a.to) { show(t.el, 0); continue; }
      if (t.a.to) {
        const R = this.picker.rect(t.unit.cabinet, goal), up = st.names && st.open === t.unit.id && this.roof < R[1] ? R[1] - this.roof : 0; if (t.a.x) t.up.to = up; else t.up.set(up);
        t.px = clamp((R[0] + R[2] - t.w) / 2, S.l, S.r - t.w); t.py = R[1] - 46;
      }
      show(t.el, t.a.x * ease(t.unit.open.x / .5), px(t.px), px(clamp(t.py - t.up.x, S.t, S.b)));
    }
  }
  /** On the upper edge of a closed unit with something marked inside, on the side one looks from. */
  drawDots(now) {
    for (const d of this.dots) {
      const v = this.flow.alarm(d.unit.id); d.a.to = v ? 1 : 0; if (v && d.v !== v) { d.v = v; d.el.dataset.v = v; d.sign.setAttribute('d', SIGN[v]); } if (!d.a.x && !d.a.to) { show(d.el, 0); continue; }
      const b = d.unit.box, c = b.getCenter(new THREE.Vector3()), half = (b.max.z - b.min.z) / 2, mid = o => (o.box.min.x + o.box.max.x) / 2, hit = this.flow.all.things.find(t => t.kind === 'in' && t.unit === d.unit.id && this.flow.mark(t) === d.v), doors = d.unit.doors;
      if (hit && doors.length) c.x = mid(doors.reduce((a, o) => Math.abs(mid(o) - mid(hit)) < Math.abs(mid(a) - mid(hit)) ? o : a));      // over the door to take off for it
      const [x, y] = this.picker.screen({ x: c.x, y: b.max.y, z: c.z + half * clamp((now.position.z - c.z) / half / 2, -1, 1) }, now); show(d.el, d.a.x, x, y);
    }
  }
  /** The same dot on a part that its own unit hides even with the doors off: the heat exchanger behind its plate. It stands where the line of that part's name ends. */
  drawDeep(now, goal) {
    const { st } = this.flow;
    for (const d of this.deep) {
      const t = d.thing, m = isOpen(st, t.unit) && !st.part ? this.flow.mark(t) : 'ok', v = m === 'ok' ? null : m; d.a.to = v ? 1 : 0; if (v && d.v !== v) { d.v = v; d.el.dataset.v = v; d.sign.setAttribute('d', SIGN[v]); }
      if (v && !d.at) { const net = this.picker.net(t, st, goal); if (net) { const by = this.picker.spot(net); d.at = this.picker.exact(net) || by; } }
      if (!d.at || !d.a.x && !d.a.to) { if (!d.a.x) d.at = null; show(d.el, 0); continue; }
      const [x, y] = this.picker.screen(d.at, now); show(d.el, d.a.x * ease((this.flow.all.units[t.unit].open.x - .3) / .5), x + 12, y);      // a little aside: the gas pipe's elbow ends there
    }
  }

  // ------------------------------------------------------------------------------------------------ all the names
  /** Names of what can be seen now: the whole equipment, or the inside of the open unit; with see-through also what is behind the cabinets. */
  wanted(t) { const { st } = this.flow; return st.names && (st.open ? t.kind === 'in' && isOpen(st, t.unit) : t.kind !== 'in' || st.see); }

  drawNames(now, goal, atRest) {
    const { st, picked } = this.flow, state = [st.names, st.open, st.see].join(), from = goal.matrixWorld.elements; if (!st.names) { this.todo = []; if (!this.tags.some(t => t.a.x || t.a.to || t.shown)) return; }
    const same = this.from?.every((v, i) => Math.abs(v - from[i]) < .002), hand = this.stage.hand && !atRest && !same, fresh = state !== this.state || !hand && !same;      // same: laid out for this very view already
    if (st.names && (fresh || hand || this.todo.length)) {
      const all = this.tags.filter(t => this.wanted(t.thing));
      if (fresh) for (const t of all) { t.net = this.picker.net(t.thing, st, goal); t.at = t.net && this.picker.spot(t.net); }
      /* a name's line ends where the part can really be seen. By hand it keeps its place on the part while that shows. Few are looked for again in one picture, more would hold it up: two whose place went out of sight, or by turns one of those that have none */
      else if (hand) for (const t of all.filter(t => !t.at || !this.picker.shows(t.thing, t.at, st, goal)).sort((a, b) => !a.at - !b.at || a.turn - b.turn).filter((t, i) => i < (t.at ? 2 : 1))) {
        t.turn = ++this.turn; const net = this.picker.net(t.thing, st, goal, true); this.end(t, net && this.picker.spot(net, t.way));
      }
      const L = all.filter(t => t.at); this.lay(L, goal, hand, fresh); this.live = new Set(L);
    }
    if (fresh) this.from = [...from]; else if (hand) this.from = null; this.state = state;
    const c = this.card, over = picked && c.a.to ? [c.x - 6, c.y - 6, c.x + c.w + 6, c.y + c.h + 6] : null;
    for (const t of this.tags) {
      const on = this.wanted(t.thing) && this.live?.has(t); t.on = on;
      goto(t.a, !on || t.thing === picked || over && lap(over, [t.x.to, t.y.to, t.x.to + t.w, t.y.to + TAG]) ? 0 : picked ? .3 : 1, SPEED.fade);
      this.drawTag(t, now);
    }
  }
  end(t, p) { const was = t.at && t.a.x; t.at = p; if (p) t.end.forEach((n, k) => { const v = p.getComponent(k); if (was) n.to = v; else n.set(v); }); }

  drawTag(t, now) {
    const unit = t.thing.unit && this.flow.all.units[t.thing.unit], veil = t.thing.kind === 'in' && !this.flow.st.see ? ease((unit.open.x - .3) / .5) : 1, a = t.a.x * veil, x = px(t.x.x), y = px(t.y.x);
    t.shown = a > .004; show(t.el, a, x, y); t.g.style.opacity = a.toFixed(3); t.g.style.visibility = a > .004 ? 'visible' : 'hidden'; if (a <= .004) return;
    const [ex, ey] = this.picker.screen({ x: t.end[0].x, y: t.end[1].x, z: t.end[2].x }, now), P = [];
    if (t.way === 'left' || t.way === 'right') P.push([t.way === 'left' ? x + t.w : x, y + TAG / 2]);
    else { const s = t.way === 'over' ? 1 : -1, edge = y + (s > 0 ? TAG : 0); P.push([t.sx.x, edge]); if (t.row) P.push([t.gx.x, edge + s * 3], [t.gx.x, edge + s * (STEP + TAG + 4)]); }
    P.push([ex, ey]); const d = 'M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'); t.halo.setAttribute('d', d); t.line.setAttribute('d', d); t.dot.setAttribute('cx', ex.toFixed(1)); t.dot.setAttribute('cy', ey.toFixed(1));
  }

  /** Next to the equipment, never on it: over and under it. No line crosses another, or another name. */
  lay(L, cam, hand, fresh) {
    const { st, all } = this.flow, unit = all.units[st.open], E = [1e9, 1e9, -1e9, -1e9], end = (t, p) => { this.end(t, p); [t.px, t.py] = this.picker.screen(p, cam); };
    for (const t of unit ? [unit.cabinet] : this.tags.map(t => t.thing).filter(t => t.kind !== 'in')) { const R = this.picker.rect(t, cam, !unit); E[0] = Math.min(E[0], R[0]); E[1] = Math.min(E[1], R[1]); E[2] = Math.max(E[2], R[2]); E[3] = Math.max(E[3], R[3]); }
    for (const t of L) [t.px, t.py] = this.picker.screen(t.at, cam);
    this.roof = E[1];                                                                        // the upper edge of it all, names included
    const ways = ['over', 'under']; if (fresh || hand) this.sides(L, E, ways, cam, hand);
    if (fresh) for (const t of L) end(t, this.picker.spot(t.net, t.side)); if (fresh || hand) this.todo = hand ? [] : [...L];      // now that its side is known: nearer to that edge, for a short line
    const until = performance.now() + 4; while (this.todo.length && !fresh && performance.now() < until) { const t = this.todo.shift(), p = this.picker.exact(t.net, L.filter(o => o !== t && !this.todo.includes(o)).map(o => [o.px, o.py])); if (p) end(t, p); else { t.at = null; L.splice(L.indexOf(t), 1); } }      // then, a few in each picture, by the real shapes: one that something hides after all goes
    const place = () => { for (const way of ways) this.rows(L.filter(t => t.side === way), way, E, !!unit); }; place();
    if (!hand) for (const over = new Set(); ;) {                                             // a line up and a line down that cross: the one that minds less goes to the other side
      let pair = null; for (const a of L) for (const b of L) if (!pair && a.side === ways[0] && b.side === ways[1] && cross(a, b)) pair = [a, b].filter(t => !over.has(t)); if (!pair?.length) break;
      const t = pair.length > 1 && Math.abs(pair[1].key) < Math.abs(pair[0].key) ? pair[1] : pair[0]; over.add(t); t.side = ways[t.side === ways[0] ? 1 : 0]; place();
    }
    for (const t of L) { t.way = t.side; for (const [n, v] of [[t.x, t.X], [t.y, t.Y], [t.sx, clamp(t.leg, t.X + 12, t.X + t.w - 12)], [t.gx, t.leg]]) if (t.a.x || t.a.to) n.to = v; else n.set(v); }
  }
  /** The names over it or under it, in one row, or in two when they do not fit. An open unit's own name stands above them. */
  rows(side, way, E, unit) {
    const S = this.area, top = S.t + (unit ? 44 : 0), up = way === 'over', lo = S.l, start = n => up ? Math.max(E[1] - OFF - TAG, top + (n - 1) * (TAG + STEP)) : Math.min(E[3] + OFF, S.b - TAG - (n - 1) * (TAG + STEP)), end = y => y + TAG > this.corner[1] - 8 ? this.corner[0] - EDGE : S.r;
    const rows = side.reduce((s, t) => s + t.w + STEP, -STEP) > end(start(1)) - lo ? 2 : 1, first = start(rows), Y = r => first + (up ? -1 : 1) * r * (TAG + STEP), hi = r => end(Y(r)), from = first + (up ? TAG : 0);
    untangle(side.sort((a, b) => a.px - b.px), o => {
      o.forEach((t, i) => { t.row = rows > 1 ? i % 2 : 0; });                                // every second one goes to the outer row; its line passes the inner row through a gap of its own
      for (const i of spread(o.map(t => ({ t, size: t.row ? 12 : t.w, want: t.px })), 8, lo, hi(0))) { if (i.t.row) i.t.leg = i.at + 6; else { i.t.X = i.at; i.t.leg = clamp(i.t.px, i.at + 12, i.at + i.t.w - 12); } i.t.q = [i.t.leg, from]; }
      for (const i of spread(o.filter(t => t.row).map(t => ({ t, size: t.w, want: t.leg })), STEP, lo, hi(1))) i.t.X = i.at;
    });
    for (const t of side) t.Y = Y(t.row); if (up) this.roof = side.length ? Y(rows - 1) : E[1];
  }
  /** Each name goes to the side where its line hides less of the picture. In rows there is no second one while the other side has room. By hand none hops to and fro. */
  sides(L, E, [one, two], cam, hand) {
    const k = one === 'left' ? 0 : 1, from = E[k], to = E[k + 2], mid = (from + to) / 2, near = t => (k ? t.py : t.px) - mid;
    if (hand) for (const t of L) t.side = t.on && (t.way === one || t.way === two) && (!this.flow.st.open || Math.abs(near(t)) < .1 * (to - from)) ? t.way : near(t) < 0 ? one : two;
    else {
      const wide = side => side.reduce((s, t) => s + t.w + STEP, -STEP), room = this.area.r - this.area.l; for (const t of L) t.key = this.cost(t, k, from, cam) - this.cost(t, k, to, cam);
      const by = [...L].sort((a, b) => a.key - b.key); let n = by.filter(t => t.key <= 0).length;
      if (k && wide(by) > 2 * room) n = Math.ceil(by.length / 2); else if (k) { while (wide(by.slice(0, n)) > room) n--; while (wide(by.slice(n)) > room) n++; }
      by.forEach((t, i) => { t.side = i < n ? one : two; });
    }
  }
  /** What a straight line from the part to there would hide: its length, and three times that where it runs over other parts with a name. k: 0 sideways, 1 up or down. */
  cost(t, k, end, cam) {
    const p = [t.px, t.py], from = p[k], inside = t.thing.kind === 'in', n = 14; let on = 0;
    for (let i = 1; i < n; i++) { p[k] = from + (end - from) * i / n; const o = this.picker.seen(...p, this.flow.st, cam); if (o?.name && o !== t.thing && (!inside || o.kind === 'in')) on++; }
    return Math.abs(end - from) * (1 + 2 * on / (n - 1));
  }

  /** The thing whose name lies there. */
  nameAt(x, y) { for (const t of this.tags) if (t.on && t.a.x > .5 && x > t.x.x && y > t.y.x && x < t.x.x + t.w && y < t.y.x + TAG) return t.thing; return null; }
  list() { return this.tags.filter(t => t.on && t.a.to).map(t => [t.thing.id, t.x.x, t.y.x, t.w, TAG]); }

  /** Shows everything once, almost invisible: the browser makes the letters and the boxes now and not at the first tap. */
  warm(on) { this.root.classList.toggle('warm', on); }
}

/** Puts things in a line without overlap, each as near as it can be to where it wants its middle, in the order given. */
function spread(L, gap, lo, hi) {
  const G = [], start = g => clamp(g.sum / g.L.length, lo, Math.max(lo, hi - g.size));
  for (const o of L) {
    G.push({ L: [o], size: o.size, sum: o.want - o.size / 2 });
    while (G.length > 1) {                                                                   // two groups that would touch become one, which stands where both together want to be
      const b = G[G.length - 1], a = G[G.length - 2]; if (start(a) + a.size + gap <= start(b) + .01) break;
      a.sum += b.sum - b.L.length * (a.size + gap); a.L.push(...b.L); a.size += gap + b.size; G.pop();
    }
  }
  for (const g of G) { let x = start(g); for (const o of g.L) { o.at = x; x += o.size + gap; } }
  return L;
}
/** Do the lines of two names cross? Each goes from q to px, py. */
function cross(a, b) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), p = [a.px, a.py], q = [b.px, b.py];
  return turn(a.q, p, b.q) * turn(a.q, p, q) < 0 && turn(b.q, q, a.q) * turn(b.q, q, p) < 0;
}
/** Changes the order of two whose lines cross, until none do; if that cannot be, the best order met stays. place(order) says where each line starts. */
function untangle(L, place) {
  let least = Infinity, best = L;
  for (let n = 0; n < 60; n++) {
    place(L); const bad = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (cross(L[i], L[j])) bad.push([i, j]);
    if (bad.length < least) { least = bad.length; best = [...L]; } if (!bad.length) return;
    const next = bad.filter(([i, j]) => j === i + 1), done = new Set(); for (const [i, j] of next.length ? next : [bad[n % bad.length]]) if (!done.has(i)) { [L[i], L[j]] = [L[j], L[i]]; done.add(j); }
  }
  L.splice(0, L.length, ...best); place(L);
}
function show(el, a, x = 0, y = 0) { el.style.opacity = a.toFixed(3); el.style.visibility = a > .004 ? 'visible' : 'hidden'; if (a > .004) el.style.transform = `translate(${x}px,${y}px)`; }

/** One card: the part's name, and under it the three choices. There are two, so that one can go while the next comes. */
class Card {
  constructor(root) {
    this.el = add(root, 'div', 'card'); this.el.setAttribute('role', 'group'); this.name = add(this.el, 'b'); this.a = new Num(0, SPEED.choices, .003, true); this.key = ''; this.thing = null; this.x = this.y = this.w = this.h = 0;
    this.rows = CHOICES.map(([v, word, d]) => { const b = add(this.el, 'button'); b.type = 'button'; b.dataset.v = v; b.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg><span>${word}</span>`; return b; });
  }
  /** How big the card is with the choices, or with a name alone. */
  measure(only) { const was = this.name.textContent, c = this.el.classList.contains('only'); this.el.classList.toggle('only', !!only); this.name.textContent = only || 'Name'; const s = [this.el.offsetWidth, this.el.offsetHeight]; this.el.classList.toggle('only', c); this.name.textContent = was; return s; }
  fill(t, w, h) { this.thing = t; this.w = w; this.h = h; this.el.classList.toggle('only', t.kind !== 'in'); this.name.textContent = t.name; this.el.setAttribute('aria-label', t.name); }
  press(v) { if (v !== this.v) { this.v = v; for (const b of this.rows) b.setAttribute('aria-pressed', String(b.dataset.v === v)); } }
  rowAt(x, y) { for (const b of this.rows) { const t = b.offsetTop, l = b.offsetLeft; if (y >= this.y + t - 3 && y <= this.y + t + b.offsetHeight + 3 && x >= this.x + l - 6 && x <= this.x + l + b.offsetWidth + 6) return b.dataset.v; } return null; }
  draw(live) { const a = this.a.x; if (this.el.inert === live) this.el.inert = !live; show(this.el, a, px(this.x), px(this.y)); }
}
