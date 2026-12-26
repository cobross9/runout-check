// Everything of one surface in one go. A page that hands its shapes to the graphics chip one by one spends more time on handing over than the chip on drawing. So all
// shapes of the world lie in one long row, those of the same surface beside each other, and what looks the same just now goes over as one run. The meshes of the
// things themselves are never drawn: a finger, a name and a box go by them. js/light.js says what is drawn and how, js/paint.js draws it.
import * as THREE from 'three';
import { ALL, bare, needs } from './surfaces.js';

const CODE = fetch(new URL('./coarse.js', import.meta.url)).then(r => r.ok ? r.text() : '').catch(() => '');      // what the worker of thin() does: fetched with the page's other files, and never again

const BRIDGE = 9000;                         // corners: what lies out of view between two pieces of a run is drawn along when it is no more than that: cheaper than a run of its own
const BELOW = -.5;                            // what lies wholly under that is under the boards of the deck: the wool hides nearly all of it, so it comes after the wool
const OFF = .006, SLIP = .36;                  // the simpler shapes (js/coarse.js) are nowhere off by more than so many inches, and they are taken as long as that is no more than so much of a dot of the screen
const PARTS = { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 };

/** A shape's numbers whatever way they are packed: A = always the same kind of list (over many kinds a loop takes a browser three times as long); those of corner i begin at i * step; all of them times k. */
function numbers(a, n) {
  const d = a.data || a, step = d.stride || a.itemSize, off = a.offset || 0; return { A: new Float32Array(d.array.subarray(off, off + step * n)), step, k: a.normalized ? 1 / PARTS[d.array.constructor.name] : 1 };
}

export class Runs {
  constructor() { this.group = new THREE.Group(); this.sets = []; this.pieces = []; this.pool = []; this.turn = 0; }

  /**
   * Lays the shapes of a world in their row. Every mesh says in its userData what it can go together with (kind), which surface it has (line) and what it mirrors (room): the
   * last two are written to each of its corners. Every piece knows its thing and mesh, where it lies in the row, and the box round it. A shape with more numbers to a corner
   * than the others goes in a second row, with those like it.
   */
  make(world) {
    this.empty(); const units = Object.keys(world.units), rows = new Map();
    world.things.forEach((t, i) => {
      const at = t.unit ? 1 + 3 * units.indexOf(t.unit) + ['door', 'cabinet', 'in'].indexOf(t.kind) : 0; t.pieces = [];
      for (const m of t.meshes) if (!m.userData.cover) {
        const more = Object.keys(m.geometry.attributes).filter(k => !['position', 'normal', 'uv', 'aTint', 'aSoft'].includes(k)).sort().join(), p = { t, m, d: m.userData, pair: m.userData.pair, kind: m.userData.kind, at, i, low: false, n: m.geometry.attributes.position.count, count: m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count };
        if (!t.unit && new THREE.Box3().setFromObject(m).max.y < BELOW) { p.low = true; p.kind += '|low'; }
        p.order = p.low ? 4 : p.d.cutout ? 3 : t.id === 'floor' ? 2 : p.d.within ? 1 : 0;      // what hides others comes first, or their dots are worked out for nothing: doors before their cabinet, the inside of a unit after what stands before it, then the deck under it all, then what its own picture cuts out, and after the bed of wool what lies under the deck
        t.pieces.push(p); if (!rows.has(more)) rows.set(more, []); rows.get(more).push(p);
      }
    });
    for (const [more, L] of rows) this.row(L, more ? more.split(',') : []);
    this.group.updateMatrixWorld(true); return this;
  }

  /** One row: its pieces sorted by what goes together, and in there the way the things stand in the world, each unit with its doors. */
  row(L, more) {
    const first = new Map(); for (const p of L) if (!first.has(p.kind)) first.set(p.kind, first.size);
    L.sort((a, b) => first.get(a.kind) - first.get(b.kind) || a.at - b.at || a.i - b.i); let n = 0, c = 0; for (const p of L) { p.from = n; p.start = c; n += p.n; c += p.count; }
    const P = new Float32Array(3 * n), N = new Int16Array(4 * n), U = new Float32Array(2 * n), T = new Uint8Array(4 * n), S = new Uint8Array(4 * n).fill(255), I = n > 65535 ? new Uint32Array(c) : new Uint16Array(c), nm = new THREE.Matrix3(), set = { P, N, U, T, S, I, n, pieces: L };
    for (const p of L) {
      p.at = p.full = { k: 0, start: p.start, count: p.count }; const { m, from } = p, g = m.geometry, a = g.attributes, M = m.matrix, e = (m.updateMatrix(), M.elements), { A, step, k: ka } = numbers(a.position, p.n), { A: B, step: sb } = numbers(a.normal, p.n), q = nm.getNormalMatrix(M).elements, turned = M.determinant() < 0; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let i = 0, o = 0, h = 0, j = 3 * from, k = 4 * from; i < p.n; i++, o += step, h += sb, j += 3, k += 4) {
        const x = A[o] * ka, y = A[o + 1] * ka, z = A[o + 2] * ka; P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const X = P[j], Y = P[j + 1], Z = P[j + 2]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
        const a = B[h], b = B[h + 1], c = B[h + 2], u = q[0] * a + q[3] * b + q[6] * c, w = q[1] * a + q[4] * b + q[7] * c, s = q[2] * a + q[5] * b + q[8] * c, l = 32767 / (Math.sqrt(u * u + w * w + s * s) || 1); N[k] = Math.round(u * l); N[k + 1] = Math.round(w * l); N[k + 2] = Math.round(s * l);
      }
      p.box = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
      if (a.uv) { const { A, step, k } = numbers(a.uv, p.n); for (let i = 0, o = 0, j = 2 * from; i < p.n; i++, o += step, j += 2) { U[j] = A[o] * k; U[j + 1] = A[o + 1] * k; } }
      if (a.aTint) { const { A, step, k } = numbers(a.aTint, p.n), f = 255 * k; for (let i = 0, o = 0, j = 4 * from; i < p.n; i++, o += step, j += 4) { T[j] = Math.round(A[o] * f); T[j + 1] = Math.round(A[o + 1] * f); T[j + 2] = Math.round(A[o + 2] * f); T[j + 3] = Math.round(A[o + 3] * f); } }
      else { const c = new THREE.Color(m.userData.tint || '#ffffff'), s = [c.r, c.g, c.b].map(x => Math.round(Math.sqrt(x) * 255)); for (let i = 0, j = 4 * from; i < p.n; i++, j += 4) { T.set(s, j); T[j + 3] = 255; } }      // its own color, or white
      for (let i = 4 * from + 3, end = i + 4 * p.n; i < end; i += 4) { N[i] = p.d.line; S[i] = p.d.room; }
      const ix = g.index?.array; for (let i = 0; i < p.count; i++) { const j = turned && i % 3 ? i + 3 - 2 * (i % 3) : i; I[p.start + i] = from + (ix ? ix[j] : j); }
      p.set = set;
    }
    const g = set.g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(set.B = new THREE.InterleavedBuffer(N, 4), 3, 0, true)); g.setAttribute('aWhat', new THREE.InterleavedBufferAttribute(set.B, 1, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aTint', new THREE.BufferAttribute(T, 4, true)); g.setAttribute('aSoft', new THREE.BufferAttribute(S, 4, true));
    for (const k of more) { const size = L[0].m.geometry.attributes[k].itemSize, A = new Float32Array(size * n); for (const p of L) { const { A: F, step, k: f } = numbers(p.m.geometry.attributes[k], p.n); for (let i = 0, o = 0, j = size * p.from; i < p.n; i++, o += step) for (let u = 0; u < size; u++) A[j++] = F[o + u] * f; } g.setAttribute(k, new THREE.BufferAttribute(A, size)); set[k] = A; }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.sets.push(set); this.pieces.push(...L);
  }

  /**
   * The same shapes with fewer triangles, for pictures that move: where triangles are hardly bigger than a dot of the screen, half of all coloring is for nothing. A worker makes them beside
   * the page (js/coarse.js), one piece after the other; when all are there they go in a second list of the row. Until then, and should it fail, the full shapes are drawn.
   * Not of foil and the tape on it: every crease mirrors something else, and the tape lies so close on it that both would show while they fade. Of other bare metal only what mirrors the same
   * to a hair: its gleams would jump to another place when the picture comes to rest.
   */
  async thin() {
    this.stop(); const todo = this.pieces.filter(p => !p.pair.rooms && !p.d.cutout && !p.pair.text.foil), got = new Map(), mine = this.turn, code = await CODE; let w; if (!todo.length || !code || mine !== this.turn) return;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); try { w = this.worker = new Worker(url, { type: 'module' }); } catch { return; } finally { setTimeout(() => URL.revokeObjectURL(url), 1e4); }
    const next = () => {
      const p = todo[got.size]; if (!p) { this.stop(); this.second(got); return; }
      const { set, from, n } = p, part = (A, size) => A && A.slice(size * from, size * (from + n)), I = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) I[i] = set.I[p.start + i] - from;
      const row = { P: part(set.P, 3), N: part(set.N, 4), U: part(set.U, 2), T: part(set.T, 4), S: part(set.S, 4), R: part(set.aRim, 2) }; w.postMessage({ row, n, I, off: OFF, strict: bare(p.d.surface) }, [I, ...Object.values(row)].filter(Boolean).map(a => a.buffer));
    };
    w.onmessage = ({ data }) => { if (w !== this.worker) return; got.set(todo[got.size], data); next(); }; w.onerror = e => { e.preventDefault?.(); if (w === this.worker) this.stop(); }; next();
  }
  /** The second list of every row: in the order of the first one, so that what goes together there does here too. */
  second(got) {
    for (const set of this.sets) {
      const L = set.pieces.filter(p => got.has(p)); let n = 0; for (const p of L) n += got.get(p).length; const J = set.J = new set.I.constructor(n); n = 0;
      for (const p of L) { const I = got.get(p); p.few = { k: 1, start: n, count: I.length }; for (let i = 0; i < I.length; i++) J[n++] = I[i] + p.from; }
    }
  }
  stop() { this.turn++; this.worker?.terminate(); this.worker = null; }

  /** Which pieces the eye can see at all from there. null: all of them. dots: how many of the screen an inch takes one inch before the eye; for the still picture none: then all is drawn in full, else what is far off in its simpler shape and without what is too small to be seen from there. */
  look(cam, dots = 0) {
    for (const p of this.pieces) { p.at = p.full; p.needs = ALL; } if (!cam) { for (const p of this.pieces) p.out = false; return; }
    const F = (this.F ||= new THREE.Frustum()).setFromProjectionMatrix((this.M ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), b = this.b ||= new THREE.Box3();
    for (const p of this.pieces) { const at = p.t.group.position; const box = at.x || at.y || at.z ? b.copy(p.box).translate(at) : p.box; p.out = !F.intersectsBox(box); if (!dots || p.out) continue; const near = dots / box.distanceToPoint(cam.position); p.needs = p.d.cutout ? ALL : needs(p.d.surface, near); if (p.few && near * OFF < SLIP) p.at = p.few; }
  }

  /**
   * What the next step draws, in as few runs as it takes. want(piece): is it drawn?  like(a, b): can b go on in the run of a? By itself a run ends where the kind of surface changes;
   * with whole = true it does not (for a depth or a shadow all are the same).  all: also what the eye does not see, and every shape in full (for the lamp).  Every run says its first piece (p), its row (set),
   * which of the row's two lists (k), where in it it starts and ends, and what its surfaces need (see needs in js/surfaces.js); they come in the order in which they have to be drawn.
   */
  list(want, like, { whole = false, all = false } = {}) {
    const out = [[], [], [], [], []];
    for (const set of this.sets) {
      let run = null;
      for (const p of set.pieces) {
        const moved = p.t.group, at = all ? p.full : p.at; if (p.out && !all) { if (!still(moved)) run = null; continue; }      // nobody sees it: it neither ends a run nor begins one; but a door that is off would be drawn where it belongs
        if (!want(p)) { run = null; continue; }
        if (run && run.k === at.k && (whole || p.kind === run.p.kind) && at.start - run.end <= BRIDGE && (moved === run.p.t.group || still(moved) && still(run.p.t.group)) && like(run.p, p)) { run.end = at.start + at.count; run.needs |= p.needs; continue; }
        out[p.order].push(run = { p, set, k: at.k, start: at.start, end: at.start + at.count, needs: all ? ALL : p.needs, order: p.order });
      }
    }
    return out.flat();
  }
  /** The same for three.js, which draws the surroundings the parts inside mirror: as meshes in this.group. dress(piece): with which material. */
  lay(want, dress) {
    const L = this.list(want, (a, b) => dress(a) === dress(b), { whole: true }); while (this.pool.length < L.length) { const m = new THREE.Mesh(); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = m.frustumCulled = false; this.group.add(m); this.pool.push(m); }
    this.pool.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (!q) return; m.geometry = q.set.g; m.material = dress(q.p); m.matrixWorld = q.p.t.group.matrixWorld; m.renderOrder = q.order; m.onBeforeRender = (r, s, c, g) => g.setDrawRange(q.start, q.end - q.start); });
  }
  /** Three.js lets go of its own copy of the rows: it draws nothing of them any more. */
  release() { for (const { g } of this.sets) g.dispose(); }

  weigh() { let triangles = 0, bytes = 0; for (const { g, I, J } of this.sets) { triangles += I.length / 3; bytes += I.byteLength + (J?.byteLength || 0); for (const a of new Set(Object.values(g.attributes).map(a => a.array))) bytes += a.byteLength; } return { triangles, bytes }; }
  empty() { this.stop(); this.release(); this.sets = []; this.pieces = []; for (const m of this.pool) m.visible = false; }
}
const still = g => !g.position.x && !g.position.y && !g.position.z;
