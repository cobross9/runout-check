// What is under the finger, and where a thing stands on the screen. The names need hundreds of looks for one picture: they go by the light
// stand-in shapes, one look a few hundredths of a millisecond. A touch means what is really drawn there: one look at the heavy shapes themselves.
import * as THREE from 'three';
import { isOpen } from './open.js';

const TIP = 44;                      // points of the screen a fingertip needs; a part that looks smaller may be missed by a little
const RINGS = [6, 12, 18];           // how far round the finger such a part is looked for
const PACK = 384;                    // corners in one pack of 128 triangles

/** Toward its edge the piece of floor fades into the page, and so does all that stands there (js/surfaces.js). From about half way on it is not there for a finger, a name or the view. */
export const faded = (e, x, z) => !!e && ((x - e[0]) / e[2]) ** 4 + ((z - e[1]) / e[3]) ** 4 > .6;

export class Picker {
  constructor(camera) { this.cam = camera; this.w = this.h = 1; this.shapes = []; this.real = []; this.of = new Map(); this.at = null; this.O = [0, 0, 0]; this.D = [0, 0, 0]; }

  size(w, h) { this.w = w; this.h = h; }

  /** Another picture. A thing without a stand-in shape gets the box round it. */
  world(world) {
    this.all = world; this.edge = world.edge; this.shapes = []; this.of.clear();
    for (const t of world.things) {
      const L = (t.picks.length ? t.picks : [boxOf(t)]).filter(Boolean).map(m => bake(t, m, world.edge));
      this.of.set(t, L); this.shapes.push(...L);
    }
    this.real = world.things.flatMap(t => t.meshes.map(m => shape(t, m)));
  }

  /** The line of sight through a point of the screen. One step along it is one inch of depth. */
  sight(x, y, cam) {
    const e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360), u = (x / this.w * 2 - 1) * t * cam.aspect, v = (1 - y / this.h * 2) * t;
    for (let k = 0; k < 3; k++) { this.O[k] = e[12 + k]; this.D[k] = e[k] * u + e[4 + k] * v - e[8 + k] || 1e-12; }
  }

  /** What is seen first there, by the stand-in shapes or by the real ones. A door or a cabinet stands for its unit; with see-through on they let the finger through. */
  seen(x, y, st, cam = this.cam, shapes = this.shapes) {
    this.sight(x, y, cam); const met = new Map();
    for (const s of shapes) { const d = strike(s, this.O, this.D, met.get(s.thing) ?? Infinity, this.edge); if (d < Infinity) met.set(s.thing, d); }
    let behind = null; this.at = null;                                  // the cabinet the line has gone through; the depth of the first surface
    for (const [t, depth] of [...met].sort((a, b) => a[1] - b[1])) {
      const open = t.unit && isOpen(st, t.unit);
      if (t.kind === 'door' && open || t.faint) continue;  // it is off, or only hinted at
      if (t.kind === 'in' && !open && !st.see) continue;                // nobody can see it
      this.at ??= depth;
      if (t.kind === 'door' || t.kind === 'cabinet') { const c = this.all.units[t.unit].cabinet; if (!st.see) return c; behind ||= c; continue; }
      return t.kind === 'in' ? t : behind || t;                         // what stands behind a see-through cabinet is not meant: the cabinet is
    }
    return behind;
  }

  /** What a touch there means: what is drawn there; where that is a wire, a bare wall or nothing, the part whose stand-in shape is there; or a small part right beside it in the same unit. */
  under(x, y, st) {
    let t = this.seen(x, y, st, this.cam, this.real), at = this.at; const bare = t?.kind === 'cabinet' && isOpen(st, t.unit);
    if (!t?.name || bare) { const near = this.seen(x, y, st); if (near && !(bare && near.unit !== t.unit)) t = near; at ??= this.at; }
    if (t?.unit && !(t.kind === 'in' && this.slack(t))) {
      for (const r of RINGS) for (let i = 0; i < 8; i++) {
        const n = this.seen(x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4), st);
        if (n && n !== t && n.kind === 'in' && n.unit === t.unit && this.slack(n) >= r) { this.at = at; return n; }
      }
    }
    this.at = at; return t;
  }
  /** How far beside a small part a finger may land. */
  slack(t) { const [a, b, c, d] = this.rect(t); return Math.max(0, Math.min(RINGS[2], (TIP - Math.min(c - a, d - b)) / 2)); }

  /** The point grabbed there and how deep it lies: the first surface, or beside everything the depth given. */
  grab(x, y, st, depth) {
    this.seen(x, y, st, this.cam, this.real); const L = this.at ?? depth; this.sight(x, y, this.cam);
    return { G: new THREE.Vector3(...this.O).addScaledVector(new THREE.Vector3(...this.D), L), L };
  }

  /** Where a point in inches stands on the screen. */
  screen(p, cam = this.cam) { const v = new THREE.Vector3().copy(p).project(cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }

  /** The piece of screen a thing takes up, as far as it shows: left, top, right, bottom. What only hangs on it (loose), or what it hangs from (over), counts only for the whole. */
  rect(t, cam = this.cam, whole = false) {
    const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    const L = this.of.get(t), own = whole ? L : L.filter(s => !s.loose); for (const { pts, gone } of own.length ? own : L) for (let i = 0; i < pts.length; i += 3) {
      const x = pts[i], y = pts[i + 1], z = pts[i + 2]; if (!gone && faded(this.edge, x, z)) continue; const w = Math.max(1, m[3] * x + m[7] * y + m[11] * z + m[15]);       // never through the eye
      const u = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * this.w, v = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * this.h;
      if (u < a) a = u; if (u > c) c = u; if (v < b) b = v; if (v > d) d = v;
    }
    return [a, b, c, d];
  }

  /** What of the thing can really be seen from there: a net of points of the screen, each with its depth and how far inside it lies; null when nothing of it can. quick: a coarse one only, which may miss a small or nearly hidden part. */
  net(t, st, cam = this.cam, quick = false) {
    const R = this.rect(t, cam), a = Math.max(2, R[0]), b = Math.max(2, R[1]), c = Math.min(this.w - 2, R[2]), d = Math.min(this.h - 2, R[3]); if (a >= c || b >= d) return null;
    for (const n of quick ? [9] : [9, 21]) {
      const hits = [], px = i => a + (c - a) * (i + .5) / n, py = j => b + (d - b) * (j + .5) / n, shown = new Set();
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const own = t.kind === 'cabinet' ? 1 : this.depthOf(t, px(i), py(j), cam); if (!own || this.seen(px(i), py(j), st, cam) !== t) continue;
        hits.push([i, j, t.kind === 'cabinet' ? this.at : own]); shown.add(j * n + i);
      }
      if (!hits.length) continue;
      const sx = (c - a) / n, sy = (d - b) / n;
      return { t, st, cam, L: hits.map(([i, j, depth]) => {
        let room = 30; for (let v = -1; v <= n; v++) for (let u = -1; u <= n; u++) if (u < 0 || v < 0 || u >= n || v >= n || !shown.has(v * n + u)) room = Math.min(room, Math.hypot((u - i) * sx, (v - j) * sy));
        return { x: px(i), y: py(j), depth, room };
      }) };
    }
    return null;
  }
  /** The best place on it for the end of a name's line, by the stand-in shapes: in the middle of what shows of it, or half way from there to that side ('over', 'under', 'left', 'right'). */
  spot({ cam, L }, side) {
    const at = { x: 0, y: 0 }; for (const k of ['x', 'y']) { const all = L.map(p => p[k]), mid = all.reduce((s, v) => s + v, 0) / all.length, to = side === (k === 'x' ? 'left' : 'over') ? Math.min(...all) : side === (k === 'x' ? 'right' : 'under') ? Math.max(...all) : mid; at[k] = (mid + to) / 2; }
    for (const p of L) p.score = p.room - .12 * Math.hypot(p.x - at.x, p.y - at.y); L.sort((a, b) => b.score - a.score); return this.point(L[0], cam);
  }
  /** The same by the real shapes, some milliseconds each: best where the part fills the place, less on a thin tube, or on a bare plate of its unit right in front of it; null when none of them shows it. Call it after spot(). taken: the places on the screen where other names' lines end already. */
  exact({ t, st, cam, L }, taken = []) {
    let end = null, most = -1e9;
    for (const p of L.slice(0, 40)) {
      if (p.score + 25 <= most) break; let depth = this.bare(t, p.x, p.y, st, cam), good = 25;
      if (depth) good = [[7, 0], [-7, 0], [0, 7], [0, -7]].reduce((s, [u, v]) => s + (this.bare(t, p.x + u, p.y + v, st, cam) ? 5 : 0), 5);
      else { const o = !st.see && this.seen(p.x, p.y, st, cam, this.real); if (o?.kind !== 'cabinet' || o.unit !== t.unit || p.depth - this.at > 1.5) continue; depth = this.at; good = 12; }
      if (taken.some(([u, v]) => Math.hypot(p.x - u, p.y - v) < 26)) good -= 40;
      if (p.score + good > most) { most = p.score + good; end = { x: p.x, y: p.y, depth }; }
    }
    return end && this.point(end, cam);
  }
  point({ x, y, depth }, cam) { this.sight(x, y, cam); return new THREE.Vector3(...this.O).addScaledVector(new THREE.Vector3(...this.D), depth); }
  /** How deep the thing itself, as it is drawn, lies there; 0 when it does not, or when something else is drawn before it. */
  bare(t, x, y, st, cam) {
    const own = s => s.thing === t || t.kind === 'cabinet' && s.thing.kind === 'door' && s.thing.unit === t.unit, off = ({ thing: o }) => o.kind === 'door' && isOpen(st, o.unit) || t.kind === 'in' && st.see && (o.kind === 'door' || o.kind === 'cabinet');
    this.sight(x, y, cam); let d = Infinity; for (const s of this.real) if (own(s)) d = Math.min(d, strike(s, this.O, this.D, d, this.edge)); if (d === Infinity) return 0;
    for (const s of this.real) if (!own(s) && !off(s) && strike(s, this.O, this.D, d, this.edge) < d) return 0; return d;
  }
  depthOf(t, x, y, cam) { this.sight(x, y, cam); let d = Infinity; for (const s of this.of.get(t)) d = Math.min(d, strike(s, this.O, this.D, d, this.edge)); return d < Infinity ? d : 0; }

  /** Can this point of the thing still be seen? */
  shows(t, p, st, cam = this.cam) { const [x, y] = this.screen(p, cam); return x > 0 && y > 0 && x < this.w && y < this.h && this.seen(x, y, st, cam) === t; }
}

function boxOf(t) {
  if (t.box.isEmpty()) return null;
  const s = t.box.getSize(new THREE.Vector3()), m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z)); t.box.getCenter(m.position); m.updateMatrixWorld(); return m;
}

/** A stand-in shape, with all its corners in the picture's own inches as well: the piece of screen a thing takes up is worked out from them. */
function bake(thing, mesh, e) {
  const p = mesh.geometry.attributes.position, v = new THREE.Vector3(), pts = new Float32Array(p.count * 3); let shows = !e;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).toArray(pts, i * 3); shows ||= !faded(e, v.x, v.z); }
  return { ...shape(thing, mesh), pts, loose: !!(mesh.userData.loose || mesh.userData.over), gone: !shows };          // gone: nothing of it shows any more
}

/**
 * A mesh the way a look wants it. Nothing is copied: its numbers as they lie in memory, and the way from the picture back to them. Its triangles lie
 * there one after the other as a pen would go over it, so a pack of them fills a small box, and a line of sight meets only a few of those.
 */
function shape(thing, mesh) {
  const p = mesh.geometry.attributes.position, data = p.data || p, P = data.array, step = data.stride || p.itemSize, off = p.offset || 0, ix = mesh.geometry.index, I = ix && ix.array, n = ix ? ix.count : p.count;
  const packs = new Float32Array(6 * Math.ceil(n / PACK)), all = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0, k = 0; i < n; k += 6) {
    let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity;
    for (const end = Math.min(n, i + PACK); i < end; i++) { const w = (I ? I[i] : i) * step + off, x = P[w], y = P[w + 1], z = P[w + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
    packs[k] = a; packs[k + 1] = b; packs[k + 2] = c; packs[k + 3] = d; packs[k + 4] = e; packs[k + 5] = f; all.expandByPoint(v.set(a, b, c)); all.expandByPoint(v.set(d, e, f));
  }
  const M = mesh.matrixWorld.clone(), most = p.normalized && { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 }[P.constructor.name]; if (most) M.scale(v.set(1 / most, 1 / most, 1 / most));      // packed small: whole numbers stand for parts of 1
  all.applyMatrix4(M); return { thing, P, I, step, off, n, packs, back: M.invert().elements, min: all.min.toArray(), max: all.max.toArray() };
}

/** How deep the line O + D meets the shape where it still shows, if that is nearer than best; else Infinity. First the box round it, then the packs, then every triangle of those that are met, from both sides. */
function strike({ P, I, step, off, n, packs, back: m, min, max }, O, D, best, edge) {
  let near = 0, far = best;
  for (let k = 0; k < 3; k++) { const a = (min[k] - O[k]) / D[k], b = (max[k] - O[k]) / D[k]; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
  if (near > far + 1e-4) return Infinity;
  const [X, Y, Z] = O, [U, V, W] = D, ox = m[0] * X + m[4] * Y + m[8] * Z + m[12], oy = m[1] * X + m[5] * Y + m[9] * Z + m[13], oz = m[2] * X + m[6] * Y + m[10] * Z + m[14];
  const dx = m[0] * U + m[4] * V + m[8] * W || 1e-12, dy = m[1] * U + m[5] * V + m[9] * W || 1e-12, dz = m[2] * U + m[6] * V + m[10] * W || 1e-12; let t = best;
  for (let i = 0, k = 0; i < n; i += PACK, k += 6) {
    const a = (packs[k] - ox) / dx, b = (packs[k + 3] - ox) / dx, c = (packs[k + 1] - oy) / dy, d = (packs[k + 4] - oy) / dy, e = (packs[k + 2] - oz) / dz, f = (packs[k + 5] - oz) / dz;
    if (Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, f), 0) > Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, f), t) + 1e-4) continue;
    for (let j = i, end = Math.min(n, i + PACK); j < end; j += 3) {
      const A = (I ? I[j] : j) * step + off, B = (I ? I[j + 1] : j + 1) * step + off, C = (I ? I[j + 2] : j + 2) * step + off, x = P[A], y = P[A + 1], z = P[A + 2];
      const ax = P[B] - x, ay = P[B + 1] - y, az = P[B + 2] - z, bx = P[C] - x, by = P[C + 1] - y, bz = P[C + 2] - z, px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz;
      if (Math.abs(det) < 1e-10) continue;
      const sx = ox - x, sy = oy - y, sz = oz - z, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const depth = (bx * qx + by * qy + bz * qz) / det; if (depth > .5 && depth < t && !faded(edge, X + U * depth, Z + W * depth)) t = depth;
    }
  }
  return t < best ? t : Infinity;
}
