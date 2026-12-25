// The whole attic in plain blocks: every part one flat-colored shape, exactly where layout.js puts it. It proves the numbers to the eye and
// does not try to look real. The names are the app's own. A thing without one cannot be picked, but it has finger shapes too: without them the
// page takes the whole box round it, and the roof's box is the whole house.
import * as THREE from 'three';
import { Thing } from './things.js';
import { roofOver } from './layout.js';

/* One quiet color for each kind of thing, none very light or very dark, so they read on a light page and on a dark one. Air going out to the
   rooms is sand, air coming back is blue, as in the app. */
const TINT = { unit: 0x87919d, coil: 0x6f9a94, trans: 0xa4a9ad, plenum: 0xb98f45, supply: 0xcaa866, ret: 0x6f93bd, filter: 0x5d7fa8, vent: 0xa1766a, line: 0xb4713f,
  pan: 0x7f8f9a, metal: 0x6b7178, deck: 0xc09c66, wood: 0xa88a60, drywall: 0xc9c6be };

/** One mesh put together from flat patches, with points no more than `step` inches apart, because the soft shadows sit on the points. */
class Shape {
  constructor(step = 3) { this.step = step; this.p = []; this.n = []; this.i = []; }

  cuts(...lengths) { return Math.max(1, Math.ceil(Math.max(...lengths) / this.step - .01)); }

  /** A flat four-cornered patch, its corners counterclockwise seen from outside. nu, nv = into how many it is cut, when a neighbor has a say in it. */
  patch(a, b, c, d, nu = 0, nv = 0) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c), D = new THREE.Vector3(...d), at = new THREE.Vector3(), e = new THREE.Vector3();
    const n = C.clone().sub(A).cross(D.clone().sub(B)).normalize(), first = this.p.length / 3;
    nu ||= this.cuts(A.distanceTo(B), D.distanceTo(C)); nv ||= this.cuts(A.distanceTo(D), B.distanceTo(C));
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) {
      at.lerpVectors(A, B, u / nu).lerp(e.lerpVectors(D, C, u / nu), v / nv); this.p.push(at.x, at.y, at.z); this.n.push(n.x, n.y, n.z);
      if (u && v) { const k = first + v * (nu + 1) + u; this.i.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1); }
    }
  }
  /** A straight bar from z0 (back) to z1 (front). poly = its four corners seen from the front, counterclockwise: edge 0 is the bottom, 2 the top.
   *  skip = edges to leave open; inside = its walls seen from within. */
  bar(poly, z0, z1, skip = [], inside = false) {
    const at = (k, z) => [...poly[k % 4], z], long = (k) => Math.hypot(poly[(k + 1) % 4][0] - poly[k][0], poly[(k + 1) % 4][1] - poly[k][1]);
    const n = [this.cuts(long(0), long(2)), this.cuts(long(1), long(3))], deep = this.cuts(z1 - z0);                  // the same cuts on both sides of an edge: no hairline gaps
    const put = (a, b, c, d, u, v) => inside ? this.patch(b, a, d, c, u, v) : this.patch(a, b, c, d, u, v);
    put(at(0, z1), at(1, z1), at(2, z1), at(3, z1), n[0], n[1]); put(at(1, z0), at(0, z0), at(3, z0), at(2, z0), n[0], n[1]);
    for (let k = 0; k < 4; k++) if (!skip.includes(k)) put(at(k, z0), at(k + 1, z0), at(k + 1, z1), at(k, z1), n[k % 2], deep);
    return this;
  }
  box({ x, y, z }) { return this.bar([[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]], ...z); }

  /** A box without a lid (open 'up': the pan) or without a floor (open 'down': a ceiling box), with walls of some thickness. */
  tray({ x, y, z }, wall, open) {
    const up = open === 'up', X = [x[0] + wall, x[1] - wall], Z = [z[0] + wall, z[1] - wall], Y = up ? [y[0] + wall, y[1]] : [y[0], y[1] - wall], e = up ? y[1] : y[0], gone = [up ? 2 : 0];
    const sq = (a, b) => [[a[0], b[0]], [a[1], b[0]], [a[1], b[1]], [a[0], b[1]]], ring = (a, b) => [[a[0], e, b[1]], [a[1], e, b[1]], [a[1], e, b[0]], [a[0], e, b[0]]];
    this.bar(sq(x, y), ...z, gone); this.bar(sq(X, Y), ...Z, gone, true);
    const O = ring(x, z), I = ring(X, Z);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; if (up) this.patch(O[k], O[j], I[j], I[k]); else this.patch(O[j], O[k], I[k], I[j]); }
    return this;
  }
  /** A flat sheet with square holes, seen from both sides. */
  sheet(x, y, z, holes) {
    const cuts = (a, key) => [...new Set([...a, ...holes.flatMap((h) => h[key])])].filter((v) => v >= a[0] && v <= a[1]).sort((p, q) => p - q), xs = cuts(x, 'x'), zs = cuts(z, 'z');
    const full = (i, j) => { if (i < 0 || j < 0 || i > xs.length - 2 || j > zs.length - 2) return false; const a = (xs[i] + xs[i + 1]) / 2, b = (zs[j] + zs[j + 1]) / 2;
      return !holes.some((h) => a > h.x[0] && a < h.x[1] && b > h.z[0] && b < h.z[1]); };
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) if (full(i, j)) {
      const c = [[xs[i], zs[j + 1]], [xs[i + 1], zs[j + 1]], [xs[i + 1], zs[j]], [xs[i], zs[j]]], at = (k, h) => [c[k % 4][0], y[h], c[k % 4][1]];
      this.patch(at(0, 1), at(1, 1), at(2, 1), at(3, 1)); this.patch(at(3, 0), at(2, 0), at(1, 0), at(0, 0));
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([di, dj], k) => { if (!full(i + di, j + dj)) this.patch(at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1)); });
    }
    return this;
  }
  /** A round pipe along a line of points, both ends closed. */
  pipe(line, r, sides = 20) {
    const P = []; for (const q of line) { const v = new THREE.Vector3(...q), l = P[P.length - 1]; if (!l) { P.push(v); continue; }
      const d = l.distanceTo(v), k = Math.ceil(d / this.step - .2); if (d < 1e-4) continue; for (let i = 1; i < k; i++) P.push(l.clone().lerp(v, i / k)); P.push(v); }
    const way = P.map((_, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()), first = this.p.length / 3;
    const u = new THREE.Vector3(...(Math.abs(way[0].y) > .9 ? [1, 0, 0] : [0, 1, 0])), us = [], w = new THREE.Vector3(), e = new THREE.Vector3();
    const ring = (at, dir, n) => { w.crossVectors(dir, u);      // n = the way the points face, when it is not straight out
      for (let s = 0; s <= sides; s++) { const a = s / sides * 2 * Math.PI; e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        this.p.push(at.x + e.x * r, at.y + e.y * r, at.z + e.z * r); this.n.push(...(n || e).toArray()); } };
    P.forEach((at, i) => { us.push(u.addScaledVector(way[i], -u.dot(way[i])).normalize().clone()); ring(at, way[i]);      // u is carried along the line, so the pipe never twists
      if (i) for (let s = 0; s < sides; s++) { const a = first + (i - 1) * (sides + 1) + s, b = a + sides + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); } });
    for (const end of [0, P.length - 1]) { const n = way[end].clone().multiplyScalar(end ? 1 : -1); u.copy(us[end]);
      const c = this.p.length / 3; this.p.push(...P[end].toArray()); this.n.push(...n.toArray()); ring(P[end], way[end], n);
      for (let s = 1; s <= sides; s++) this.i.push(...(end ? [c, c + s, c + s + 1] : [c, c + s + 1, c + s])); }
    return this;
  }
  mesh(tint) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setIndex(this.i); const m = new THREE.Mesh(g); m.userData.tint = tint; return m;
  }
}

/* A line of points with its corners rounded: r = the bend's radius. */
function rounded(line, r) {
  const V = line.map((p) => new THREE.Vector3(...p)), out = [V[0]];
  for (let i = 1; i < V.length - 1; i++) {
    const a = V[i - 1].clone().sub(V[i]).normalize(), b = V[i + 1].clone().sub(V[i]).normalize(), c = V[i].clone().addScaledVector(a, r).addScaledVector(b, r);
    for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI / 2; out.push(c.clone().addScaledVector(b, -r * Math.cos(t)).addScaledVector(a, -r * Math.sin(t))); }
  }
  return [...out, V[V.length - 1]].map((v) => v.toArray());
}

const SAYS = { ret: 'Return plenum', coil: 'Evaporator coil' };         // the same words as in the finished picture; the app's own are 'Return' and 'Evaporator'
/** Puts the whole house into the world as plain blocks. L = layout(app). */
export function blockHouse(world, L, app) {
  const F = L.floor, B = L.boxes, name = (id, sub) => SAYS[id] || app.selName(id, sub);
  const thing = (id, says, shapes, picks = [], mark = id) => {
    const t = new Thing({ id, name: says, mark }); for (const [s, tint] of shapes) t.add(s.mesh(tint), 'block');
    for (const s of picks) t.pick(s.mesh(0)); return world.add(t);
  };
  // for the finger only: a box of 12 triangles, and a pipe with few sides that is nowhere thinner than the drawn one
  const solid = (box) => new Shape().box(box), rough = (box) => new Shape(1e4).box(box), roughPipe = (line, r, sides, s = new Shape(1e4)) => s.pipe(line, r / Math.cos(Math.PI / sides), sides);
  const block = (id, says, box, tint) => thing(id, says, [[solid(box), tint]], [rough(box)]);

  // ---- the equipment, in the order of the air
  block('ret', name('ret'), B.ret, TINT.ret); if (B.filter) block('filter', name('filter'), B.filter, TINT.filter);
  block('unit', name('unit'), B.unit, TINT.unit); if (B.trans) block('trans', name('trans'), B.trans, TINT.trans);
  block('coil', name('coil'), B.coil, TINT.coil); block('plenum', name('plenum'), B.plenum, TINT.plenum);

  // ---- a duct with its ceiling box is one thing, as in the app: it starts on its plenum, its wrap over the collar, and ends on the box
  for (const [id, d] of Object.entries(L.ducts)) {
    const back = id[0] === 'g', tint = back ? TINT.ret : TINT.supply, c = d.ceil, box = { x: c.x, y: [F.ceiling, c.y[1]], z: c.z };
    thing(id, back ? 'Return duct' : name('run:' + id), [[new Shape().pipe(d.drawn, d.od / 2), tint], [new Shape().tray(box, .5, 'down'), tint]],
      [roughPipe(d.drawn.filter((_, i, a) => i % 4 === 0 || i === a.length - 1), d.od / 2, 8), rough(box)]);
  }

  // ---- vent, refrigerant lines, pan, and what holds it all up
  const vent = rounded(L.vent.path, 4), up = vent[vent.length - 1]; up[1] = Math.max(up[1], roofOver(L, up[0]) + 14);      // out through the open roof
  thing('vent', name('asm:vent', 'flue'), [[new Shape().pipe(vent, L.vent.od / 2), TINT.vent]], [roughPipe(vent, L.vent.od / 2, 8)], 'flue');
  const lines = new Shape(), linesPick = new Shape(1e4); for (const l of L.lines) { lines.pipe(rounded(l.path, 2), l.od / 2, 12); roughPipe(l.path, l.od / 2, 6, linesPick); }
  thing('lineset', name('asm:lineset', 'lineset'), [[lines, TINT.line]], [linesPick]);
  thing('pan', name('asm:pan', 'auxpan'), [[new Shape().tray(B.pan, .25, 'up'), TINT.pan]], [rough(B.pan)], 'auxpan');
  if (L.stand.length) {
    const s = new Shape(), pick = [];
    for (const { x, y: [a, b], z, foot, flange, ridge } of L.stand) {
      const tent = (w) => [[x - w, a], [x + w, a], [x + ridge, b], [x - ridge, b]]; s.bar(tent(foot), ...z); pick.push(new Shape(1e4).bar(tent(foot + flange), ...z));
      for (const k of [-1, 1]) s.box({ x: [x + k * foot, x + k * (foot + flange)].sort((p, q) => p - q), y: [a, a + .12], z });
    }
    thing('stand', 'Heater feet', [[s, TINT.metal]], pick);
  }
  if (L.straps.length) {
    const s = new Shape(), w = new Shape(), at = F.joists.at, pick = [];
    for (const { x, y, z, wide, wood } of L.straps) {
      const X = [x - wide / 2, x + wide / 2], [b, f] = z; s.box({ x: X, y, z: [b - .06, b] }); s.box({ x: X, y, z: [f, f + .06] });
      s.box({ x: X, y: [y[0] - .06, y[0]], z: [b - .06, f + .06] });
      // the short 2x4 goes on to the rafter on either side, so it really has something to hang on
      const back = at.filter((q) => q <= wood.z[0]).pop(), front = at.find((q) => q >= wood.z[1]);
      const long = { ...wood, z: [back === undefined ? wood.z[0] : back - .75, front === undefined ? wood.z[1] : front + .75] }; w.box(long); pick.push(rough(long));
    }
    thing('straps', '', [[s, TINT.metal], [w, TINT.wood]], pick);     // the finger finds only the wood: through a thin strap it reaches the cabinet
  }

  // ---- the attic floor: drywall with an opening for each box, joists on it, the platform on boards on edge
  const holes = Object.values(L.ducts).map((d) => ({ x: d.ceil.x, z: d.ceil.z })), dry = new Shape(8).sheet(F.x, [F.ceiling, F.drywall], F.z, holes);
  const wood = new Shape(6), half = F.joists.wide / 2, top = F.joist, Y = [F.drywall, top], [e0, e1] = L.roof.eaves, run = (x) => roofOver(L, x);
  const endL = e0 + (top - F.drywall) * (L.roof.peak[0] - e0) / (L.roof.peak[1] - F.drywall), endR = e1 - (top - F.drywall) * (e1 - L.roof.peak[0]) / (L.roof.peak[1] - F.drywall);
  const inWay = (z) => holes.filter((h) => h.z[0] < z + half && h.z[1] > z - half);
  for (const z of F.joists.at) {        // where a box is in its way a joist is cut and hung on a header at either side of the opening, as a framer does it
    let from = e0; const stop = [...inWay(z).map((h) => [h.x[0] - 1.5, h.x[1] + 1.5]).sort((p, q) => p[0] - q[0]), [e1, e1]];
    for (const [a, b] of stop) {
      if (a > from) wood.bar([[from, Y[0]], [a, Y[0]], [a === e1 ? endR : a, top], [from === e0 ? endL : from, top]], z - half, z + half);
      from = Math.max(from, b);
    }
  }
  for (const h of holes) {
    const cut = F.joists.at.filter((z) => h.z[0] < z + half && h.z[1] > z - half); if (!cut.length) continue;
    const a = F.joists.at.filter((z) => z < cut[0]).pop(), b = F.joists.at.find((z) => z > cut[cut.length - 1]);
    const Z = [a === undefined ? h.z[0] : a + half, b === undefined ? h.z[1] : b - half];
    for (const x of [[h.x[0] - 1.5, h.x[0]], [h.x[1], h.x[1] + 1.5]]) wood.box({ x, y: Y, z: Z });
    for (const z of [[h.z[0] - 1.5, h.z[0]], [h.z[1], h.z[1] + 1.5]]) if (z[0] >= Z[0] && z[1] <= Z[1]) wood.box({ x: h.x, y: Y, z });
  }
  const P = F.platform, deck = new Shape(4).box({ x: P.x, y: [F.deckUnder, F.deck], z: P.z }), n = Math.ceil((P.x[1] - P.x[0] - 1.5) / 24);
  for (let i = 0; i <= n; i++) { const x = P.x[0] + (P.x[1] - P.x[0] - 1.5) * i / n; wood.box({ x: [x, x + 1.5], y: [top, F.deckUnder], z: P.z }); }
  thing('floor', '', [[dry, TINT.drywall], [wood, TINT.wood], [deck, TINT.deck]],      // no name: a tap beside the equipment lets go
    [rough({ x: F.x, y: [F.ceiling, F.drywall], z: F.z }), rough({ x: P.x, y: [top, F.deck], z: P.z })]);

  // ---- the roof's frame, left open so one can look in: a pair of rafters over every joist
  const [p, h] = L.roof.peak, tall = (x) => L.roof.thick * Math.hypot(1, (h - run(x)) / (p - x));
  const rafters = (s) => { for (const z of F.joists.at) {
    s.bar([[e0, run(e0)], [p, h], [p, h + tall(e0)], [e0, run(e0) + tall(e0)]], z - half, z + half);
    s.bar([[p, h], [e1, run(e1)], [e1, run(e1) + tall(e1)], [p, h + tall(e1)]], z - half, z + half);
  } return s; };
  thing('roof', '', [[rafters(new Shape(6)), TINT.wood]], [rafters(new Shape(1e4))]); world.by.roof.faint = .8;      // only hinted at, so that the equipment shows
  return world;
}
