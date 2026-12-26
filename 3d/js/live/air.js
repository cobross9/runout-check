// Small tools of the air side (plenums.js, flex.js, seal.js): dice, soft noise, and sheets of points that become a mesh.
import * as THREE from 'three';
import { Thing } from '../things.js';

export const TAU = Math.PI * 2, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), mix = (a, b, t) => a + (b - a) * t;
/** 0 below a, 1 above b, smooth between. */
export const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k],
  between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Dice that fall the same way every time, so that a duct looks the same after every rebuild. seed: a number or a name. */
export function dice(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const d = () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  d.in = (lo, hi) => lo + (hi - lo) * d(); d.of = list => list[Math.floor(d() * list.length)]; d.sign = (up = .5) => d() < up ? 1 : -1;
  d.bell = s => s * Math.sqrt(-2 * Math.log(1 - d())) * Math.cos(TAU * d());                          // spread s: peaks reach two to three times that
  return d;
}
/** Smooth noise over (x, y), a new value each step of 1. round = it closes in y after that many steps. */
export function noise(seed, round = 256) {
  const s = t => t * t * (3 - 2 * t), wrap = (j, n) => ((j % n) + n) % n;
  /* the number that belongs to one crossing of the net: mixed from its two places and the seed, mostly small, never more than 2.6 */
  const at = (p, q) => {
    let h = Math.imul(p, 374761393) + Math.imul(q, 668265263) + Math.imul(seed | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245);
    h = Math.imul(h ^ h >>> 15, 2246822519); h ^= h >>> 16; return ((h & 65535) + (h >>> 16) - 65535) / 65535 * 2.6;
  };
  return (x, y = 0) => {
    const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), q = wrap(j, round), r = b ? wrap(j + 1, round) : 0;
    const low = at(i, q) * (1 - a) + at(i + 1, q) * a; return b ? low * (1 - b) + (at(i, r) * (1 - a) + at(i + 1, r) * a) * b : low;
  };
}
/** Numbers from a to b, about step apart. */
export const steps = (a, b, step) => {
  const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
};
/** '#rrggbb' as light numbers, by which the surface's own color is multiplied. over = the surface's color, when it is the wanted color that is
 * given. */
export function tone(hex, over) {
  const c = new THREE.Color(hex), o = over ? new THREE.Color(over) : { r: 1, g: 1, b: 1 };
  return [c.r / o.r, c.g / o.g, c.b / o.b].map(x => clamp(x, 0, 1));
}

/** Points and triangles of one mesh. The directions the light needs are worked out from the finished shape. */
export class Skin {
  constructor() { this.p = []; this.uv = []; this.t = []; this.i = []; this.same = []; this.n = 0; this.own = new Map(); }
  /** One point: place, place in the picture (inches), color (one number = gray; a fourth number = how much of the light around gets there), and the
   * number of a point it lies on (a seam), so that both face the same way. */
  point(p, u = 0, v = 0, t = 1, same = -1) {
    this.p.push(p[0], p[1], p[2]); this.uv.push(u, v); const c = typeof t === 'number' ? [t, t, t] : t;
    this.t.push(Math.sqrt(c[0]) * 255, Math.sqrt(c[1]) * 255, Math.sqrt(c[2]) * 255, Math.sqrt(c[3] ?? 1) * 255);
    this.same.push(same < 0 ? this.n : this.same[same]);
    return this.n++;
  }
  /** Point i takes the light as if it faced that way. */
  aim(i, way) { this.own.set(i, way); }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** Four corners, counterclockwise seen from outside. */
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** A sheet of n rows of m points. f(i, j) = [place, u, v, color]. Seen from outside, i runs to the right when j runs up; flip = the other way
   * round. loop = the last column lies on the first one; keep(i, j) = whether the patch from there to the next row and column is wanted. */
  sheet(n, m, f, { loop = false, flip = false, keep = null } = {}) {
    const id = Array.from({ length: n }, (_, i) => {
      const row = new Array(m);
      for (let j = 0; j < m; j++) { const q = f(i, j); row[j] = this.point(q[0], q[1], q[2], q[3] ?? 1, loop && j === m - 1 ? row[0] : -1); }
      return row;
    });
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) if (!keep || keep(i, j)) {
      const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (flip) this.quad(a, d, c, b); else this.quad(a, b, c, d);
    }
    return id;
  }
  /** Joins two rows of points with different numbers of points in them; ta, tb = how far along each point is. a lies to the left of b when both run
   * up. */
  stitch(a, b, ta, tb, flip = false) {
    let i = 0, j = 0; const T = (p, q, r) => flip ? this.tri(p, r, q) : this.tri(p, q, r);
    while (i < a.length - 1 || j < b.length - 1) {
      if (
        j === b.length - 1 || i < a.length - 1 && ta[i + 1] - tb[j] < tb[j + 1] - ta[i]
      ) { T(a[i], b[j], a[i + 1]); i++; } else { T(a[i], b[j], b[j + 1]); j++; }
    }
  }
  /** The pairs of points that lie on each other where row e of a sheet comes back to its row 0. */
  rows(all, e) { return all.map(r => [r[0], r[e]]); }
  get triangles() { return this.i.length / 3; }
  mesh() {
    const n = this.n, P = new Float32Array(this.p), N = new Float32Array(n * 3), I = this.i, S = this.same;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2],
        x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2];
      const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
      for (let q = 0; q < 3; q++) { const s = S[I[k + q]] * 3; N[s] += x; N[s + 1] += y; N[s + 2] += z; }
    }
    for (let i = 0; i < n; i++) {
      const s = S[i] * 3, l = s === i * 3 ? Math.hypot(N[s], N[s + 1], N[s + 2]) || 1 : 1; N[i * 3] = N[s] / l; N[i * 3 + 1] = N[s + 1] / l;
      N[i * 3 + 2] = N[s + 2] / l;
    }
    for (const [i, w] of this.own) N.set(w, i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.t), 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); return new THREE.Mesh(g);
  }
}

/** A bar along a line. at = [{ p: middle, a: across, b: up }], outline = [[x, y] ...] counterclockwise seen from the end it runs to. ends: 'both',
 * 'none'. */
export function bar(S, at, outline, { ends = 'both', tint = 1, scale = () => 1, u = 0 } = {}) {
  const m = outline.length, len = [0];
  for (let j = 1; j <= m; j++) { const a = outline[j - 1], b = outline[j % m]; len.push(len[j - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let s = u; const put = (k, j) => { const { p, a, b } = at[k], [x, y] = outline[j % m], q = scale(k); return add(add(p, a, x * q), b, y * q); };
  const run = at.map((q, k) => k ? s += Math.hypot(q.p[0] - at[k - 1].p[0], q.p[1] - at[k - 1].p[1], q.p[2] - at[k - 1].p[2]) : s);
  S.sheet(at.length, m + 1, (i, j) => [put(i, j), run[i], len[j], tint], { loop: true, flip: true });
  if (ends !== 'none') for (const e of [0, 1]) {
    const k = e ? at.length - 1 : 0, id = outline.map((o, j) => S.point(put(k, j), o[0], o[1], tint)), c = S.point(at[k].p, 0, 0, tint);
    for (let j = 0; j < m; j++) if (e) S.tri(c, id[j], id[(j + 1) % m]); else S.tri(c, id[(j + 1) % m], id[j]);
  }
}
/** Outline of a rectangle with round corners, counterclockwise. */
export function rounded(w, h, r, n = 3) {
  const out = [];
  for (const [x, y, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= n; k++) {
    const a = (a0 + k / n) * Math.PI / 2; out.push([x * (w / 2 - r) + r * Math.cos(a), y * (h / 2 - r) + r * Math.sin(a)]);
  }
  return out;
}
export const circle = (r, n) => Array.from({ length: n }, (_, k) => [r * Math.cos(k / n * TAU), r * Math.sin(k / n * TAU)]);

/** The thing with that id: the one that is there already (its strap comes from Blender), or a new one. */
export function thing(world, id, name) { const t = world.by[id] || world.add(new Thing({ id, name })); t.name = name; return t; }
const unseen = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
/** A light stand-in shape for the finger: without one the finger takes the whole box round a thing. */
export function pick(world, t, skin) { const m = skin.mesh(); m.material = unseen; t.pick(m); world.picks.add(m); }
/** One loose fiber or a few that hold together: a thin curved blade that takes the light as the wool behind it does (out = the way that faces). */
export function wisp(S, p, t, l, d, out, tint, w = .005) {
  const g = add(add(p, t, l * .5), [d.bell(.03), d.bell(.03), d.bell(.03)]),
    e = add(add(g, t, l * .5), [d.bell(.09), d.bell(.09) - .03, d.bell(.09)]), a = unit(cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
  for (const s of [1, -1]) {
    const id = [add(p, a, w * s), add(p, a, -w * s), add(g, a, w * .8 * s), add(g, a, -w * .8 * s), e].map((o, i) => S.point(o, i * .06, .5, tint));
    for (const i of id) S.aim(i, out); S.tri(id[0], id[1], id[2]); S.tri(id[1], id[3], id[2]); S.tri(id[2], id[3], id[4]);
  }
}
let kept = new WeakMap(); const one = new THREE.Vector3();
/** Where the points of a mesh lie in the house, as one row of numbers. Kept while the air side is built, forget() lets go of them. */
export function places(m) {
  if (!kept.has(m)) {
    const P = m.geometry.attributes.position, Q = new Float32Array(P.count * 3); m.updateMatrixWorld(true);
    for (let i = 0; i < P.count; i++) one.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray(Q, i * 3);
    kept.set(m, Q);
  }
  return kept.get(m);
}
export const forget = () => { kept = new WeakMap(); };
/** How far the finished panels of a Blender piece really stand out: they bow a little, and what is brushed over them has to lie on them, not on the
 * flat box of the plan. of(thing) = which things count; k, s = which way the face looks (0 x, 1 y, 2 z; 1 or -1); box = [[x0, x1], [y0, y1], [z0,
 * z1]], the stretch that matters. Gives a function of a place: how far out the panel is there, along k; more than most beyond flat = a screw or a
 * rim, not counted. */
export function panel(world, of, k, s, box, flat, most = .09) {
  const [a, b] = [0, 1, 2].filter(x => x !== k), step = .25, na = Math.ceil((box[a][1] - box[a][0]) / step) + 1,
    nb = Math.ceil((box[b][1] - box[b][0]) / step) + 1, G = new Float32Array(na * nb).fill(-1e9);
  for (const t of world.things) if (of(t)) for (const m of t.meshes) {
    const P = m.geometry.attributes.position, I = m.geometry.index; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    m.updateMatrixWorld(true); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld), lo = bb.min.toArray(), hi = bb.max.toArray();
    if ([0, 1, 2].some(x => hi[x] < box[x][0] || lo[x] > box[x][1])) continue;
    const Q = places(m);
    for (let i = 0, n = I ? I.count : P.count; i < n; i += 3) {
      const p = (I ? I.array[i] : i) * 3; if (Q[p + k] < box[k][0] || Q[p + k] > box[k][1]) continue;
      const q = (I ? I.array[i + 1] : i + 1) * 3, r = (I ? I.array[i + 2] : i + 2) * 3, pa = Q[p + a], pb = Q[p + b], qa = Q[q + a] - pa,
        qb = Q[q + b] - pb, ra = Q[r + a] - pa, rb = Q[r + b] - pb, det = qa * rb - qb * ra; if (Math.abs(det) < 1e-7) continue;
      const i0 = Math.max(0, Math.ceil((pa + Math.min(0, qa, ra) - box[a][0]) / step)),
        i1 = Math.min(na - 1, Math.floor((pa + Math.max(0, qa, ra) - box[a][0]) / step)),
        j0 = Math.max(0, Math.ceil((pb + Math.min(0, qb, rb) - box[b][0]) / step)),
          j1 = Math.min(nb - 1, Math.floor((pb + Math.max(0, qb, rb) - box[b][0]) / step));
      for (let x = i0; x <= i1; x++) for (let y = j0; y <= j1; y++) {
        const da = box[a][0] + x * step - pa, db = box[b][0] + y * step - pb, e = (da * rb - db * ra) / det, g = (qa * db - qb * da) / det;
        if (e < -1e-4 || g < -1e-4 || e + g > 1.0001) continue;
        const h = s * (Q[p + k] + e * (Q[q + k] - Q[p + k]) + g * (Q[r + k] - Q[p + k]));
        if (h > G[x * nb + y] && h < s * flat + most) G[x * nb + y] = h;
      }
    }
  }
  return p => {
    const x = clamp((p[a] - box[a][0]) / step, 0, na - 1.001), y = clamp((p[b] - box[b][0]) / step, 0, nb - 1.001), i = Math.floor(x),
      j = Math.floor(y), q = [G[i * nb + j], G[(i + 1) * nb + j], G[i * nb + j + 1], G[(i + 1) * nb + j + 1]].map(h => Math.max(h, s * flat - .02));
    return s * mix(mix(q[0], q[1], x - i), mix(q[2], q[3], x - i), y - j);
  };
}
