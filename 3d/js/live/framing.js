// The wood of the attic floor: the ceiling joists, the raised frame on them, the plywood deck, and the short 2x4s the straps go up to.
// Places come from js/layout.js, sizes from 3d/sheets/attic-floor.json: each number in SIZE carries its name from there.
import * as THREE from 'three';
import { Thing } from '../things.js';

const SIZE = {
  deckThick: .719, deckSheetLong: 96, deckSheetWide: 48, deckGap: .125, deckEdgeRadius: .03, deckPlies: 7, deckLipAtSeam: .04, deckPastRow: 10,
  deckMemberEvery: 24, deckNailsAtEdges: 6, deckNailsBetween: 12, deckNailFromEdge: .375, deckNailHeadDia: .28,
  rimThick: 1.5, rimHigh: 5.5, rimPastDeck: .05, joistEdgeRadius: .12, standWide: 8.25,
  stampLong: 5, stampWide: 3, laneWide: 20, masticDropRadius: [.45, .22, .13], crumbs: 90, crumbAcross: [.03, .1],
  screwHexAcross: .25, screwHexHigh: .103, screwWasherDia: .335, screwWasherThick: .025, screwLong: .75, screwThreadDia: .164, screwPitch: .0556,
};

// ------------------------------------------------------------------------------------------------ small helpers, also for insulation.js
/** Dice that fall the same way every time, so that the attic never changes from one visit to the next. */
export function dice(seed) {
  let a = seed >>> 0;
  const d = () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  d.in = (lo, hi) => lo + (hi - lo) * d();
  // [least, usual, most] as in the size sheets
  d.mid = ([lo, usual, hi]) => { const t = d() + d() - 1; return t < 0 ? usual + t * (usual - lo) : usual + t * (hi - usual); };
  return d;
}
/** Smooth hills and valleys from -1 to 1, about one hill each two steps of 1. */
export function hills(seed) {
  const d = dice(seed), N = 64, T = new Float32Array(N * N).map(() => d() * 2 - 1), s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), k = (p, q) => T[((q & 63) << 6) + (p & 63)];
    return (k(i, j) * (1 - a) + k(i + 1, j) * a) * (1 - b) + (k(i, j + 1) * (1 - a) + k(i + 1, j + 1) * a) * b;
  };
}
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), mix = (a, b, t) => a + (b - a) * t;
export const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** A color as the shader's tint wants it: '#rrggbb' to light numbers. over = the surface's own color, when the wanted color is given. */
export function tone(hex, over) {
  const c = new THREE.Color(hex), o = over && new THREE.Color(over);
  return [c.r, c.g, c.b].map((v, k) => clamp(o ? v / [o.r, o.g, o.b][k] : v, 0, 1));
}
const WHITE = [1, 1, 1], turn = Math.PI * 2;

/** Points and triangles of one mesh, with the tint and the sky number of js/surfaces.js. */
export class Shape {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.k = 0; }
  /** One point: place, the way it faces, place in the picture (inches), tint, and how much of the sky it sees. Hands back its number. */
  point(x, y, z, nx, ny, nz, u = 0, v = 0, t = WHITE, sky = 1) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v);
    this.c.push(Math.sqrt(t[0]) * 255, Math.sqrt(t[1]) * 255, Math.sqrt(t[2]) * 255, Math.sqrt(sky) * 255);
    return this.k++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** Four corners, counterclockwise seen from outside. */
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** A band between two rows of points. */
  band(a, b, flip = false) {
    for (let i = 1; i < a.length; i++) { if (flip) this.quad(a[i], a[i - 1], b[i - 1], b[i]); else this.quad(a[i - 1], a[i], b[i], b[i - 1]); }
  }
  get triangles() { return this.i.length / 3; }
  mesh() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(new THREE.BufferAttribute(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    return new THREE.Mesh(g);
  }
}

/** A picture of our own for a mesh. */
export function picture(source, repeat = false) {
  const t = source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : source; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------------------------------------ lumber
/**
 * One board. at = the middle of its start; way = 'x' or 'z', the way it runs; wide across, high up. Its long edges are rounded, its ends sawn.
 * step = inches between its rings of points: small where it is seen. ends = the Shape for the end grain, or null when nobody sees the ends.
 */
function board(S, { at, way, long, wide, high, r = SIZE.joistEdgeRadius, step = 2, seed = 1, tint = '#F9EED3', bow = .04, ends = null }) {
  const d = dice(seed), waves = hills(seed + 7), u0 = d() * 400, v0 = d() * 400, base = tone(tint), P = [], W = wide / 2, H = high / 2,
    round = r > 0 ? 3 : 0;
  /* its outline: four rounded corners, and a few points on the flat sides too, because the soft shadows sit on the points */
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b], q, corner) => {
    for (let k = 0; k <= round; k++) {
      const t = (q + (round ? k / round : .5)) * Math.PI / 2, s = Math.sin(t), c = Math.cos(t); P.push([a * (W - r) + s * r, b * (H - r) + c * r, s, c]);
    }
    const n = Math.floor((q % 2 ? wide : high) / 1.3), [e, f] = corner[(q + 1) % 4], w = W - (q % 2 ? r : 0), h = H - (q % 2 ? 0 : r),
      t = (q + 1) * Math.PI / 2;
    for (let k = 1; k < n; k++) P.push([mix(a * w, e * w, k / n), mix(b * h, f * h, k / n), Math.sin(t), Math.cos(t)]);
  });
  const m = P.length, n = Math.max(1, Math.round(long / step)), along = [0];                     // how far round the board each point is
  for (let i = 1; i <= m; i++) along.push(along[i - 1] + Math.hypot(P[i % m][0] - P[i - 1][0], P[i % m][1] - P[i - 1][1]));
  // s along the board, a to its side, b up; no board is quite straight
  const put = (T, s, a, b, na, nb, ns, u, v, t) => {
    const w = bow * waves(s * .03, 1.5), y = at[1] + b + bow * .6 * waves(s * .025, 9.5);
    return way === 'x' ? T.point(at[0] + s, y, at[2] - a - w, ns, nb, -na, u, v, t) : T.point(at[0] + a + w, y, at[2] + s, na, nb, ns, u, v, t);
  };
  const first = S.k, cut = .035, f = 1 - cut / Math.min(W, H),
    place = i => i === 0 ? 0 : i === n + 2 ? long : i === 1 ? cut : i === n + 1 ? long - cut : (i - 1) * long / n;
  // the first and last ring make the small broken edge of the saw cut
  for (let i = 0; i <= n + 2; i++) {
    const s = place(i), end = i === 0 || i === n + 2, k0 = end ? f : 1, k1 = end ? .7 : 1;
    for (let k = 0; k <= m; k++) {
      const [a, b, na, nb] = P[k % m], q = .5 + .5 * waves(s * .11, k * .31 + 20);
      put(S, s, a * k0, b * k0, na * k1, nb * k1, end ? (i ? .7 : -.7) : 0, u0 + s, v0 + along[k],
        base.map(c => c * (.93 + .07 * q)));
    }
  }
  for (let i = 0; i < n + 2; i++) for (let k = 0; k < m; k++) { const a = first + i * (m + 1) + k; S.quad(a, a + m + 1, a + m + 2, a + 1); }
  // end grain: the rings of the tree, from its own picture
  if (ends) for (const e of [0, 1]) {
    const s = e * long, ns = e ? 1 : -1, mid = put(ends, s, 0, 0, 0, 0, ns, .5, .5, base);
    const ring = P.map(([a, b]) => put(ends, s, a * f, b * f, 0, 0, ns, .5 + a / wide * .94, .5 + b / high * .94, base));
    ring.forEach((a, k) => { const b = ring[(k + 1) % m]; if (e) ends.tri(mid, b, a); else ends.tri(mid, a, b); });
  }
}

/** The end of a 2x4: curved growth rings, a split, saw marks. Drawn by us; 1.5 x 3.5 inches. */
function endGrain() {
  const W = 128, H = 288, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H),
    w = hills(31), f = hills(32);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / 84, y = j / 84, r = Math.hypot(x + 1.1, (y - 2.5) * .92) + .05 * w(x * 2, y * 2), p = r * 6.2 % 1;
    const dark = soft(.3, .9, p) * (1 - soft(.94, 1, p));                                        // each ring darkens slowly outward and ends at once
    const split = Math.abs(x - .62 - .06 * w(y * 3, 5)) < .012 && y > .4 && y < 1.7 ? .35 : 1;
    const v = (.96 - .34 * dark) * (1 + .07 * f(i * .5, j * .5)) * (1 + .05 * f(i * .04 + 9, j * .7)) * split;
    im.data.set([255 * Math.min(1, v), 243 * Math.min(1, v * (1 - .05 * dark)), 222 * Math.min(1, v * (1 - .1 * dark)), 255], (j * W + i) * 4);
  }
  g.putImageData(im, 0, 0); return picture(c);
}

// ------------------------------------------------------------------------------------------------ plywood
/** Where the deck lies: a little past the equipment that is really there: the picture may show the row cut short. rim = how far the frame stands out. */
export function deckBox(L) {
  const row = ['ret', 'unit', 'plenum'].flatMap(k => L.boxes[k].x);
  return { x: [Math.min(...row) - SIZE.deckPastRow, Math.max(...row) + SIZE.deckPastRow], z: L.floor.platform.z, rim: SIZE.rimPastDeck };
}

/**
 * The deck: four pieces of plywood. It lies on the frame, so the sheets are never higher than y = 0 where something stands on them; they sag a hair between
 * the boards below. lines = where something touches it: more points there. lane = the place in front of the furnace where people kneel and walk.
 * Hands back what lays things on it: mark() a flat patch of darker wood, dab() one without hard edges, shade() soft shade; height() = its top; joint().
 */
function deck({ top, edge, metal, dark }, D, lines, lane) {
  const { deckThick: T, deckGap: gap, deckEdgeRadius: r, deckSheetLong: long, deckSheetWide: wide } = SIZE, [x0, x1] = D.x, [z0, z1] = D.z,
    seam = z0 + wide;
  const wander = hills(51), sag = hills(52), broad = hills(53), d = dice(907);
  /* each piece turned or shifted on the one picture there is of a sheet, so that no knot comes back beside itself */
  const sheets = [
    { x: [x0, x0 + long], z: [z0, seam], u: x => x - x0, v: z => z - z0 },
    { x: [x0 + long, x1], z: [z0, seam], u: x => x1 - x + 9, v: z => seam - z },
    { x: [x0, x0 + long / 2], z: [seam, z1], u: x => long - 1 - (x - x0), v: z => z - seam + 25.5 },
    { x: [x0 + long / 2, x1], z: [seam, z1], u: x => x - x0 - long / 2 + 13, v: z => wide - 1 - (z - seam) - 14 },
  ];
  /* the back sheets lie a hair lower along part of the long seam: a small step that catches the light */
  const lip = (x, z) => SIZE.deckLipAtSeam * soft(34, 60, x) * (1 - soft(96, 108, x)) * soft(seam - 9, seam, z);
  const lift = (s, x, z) => -.012 - .012 * sag(x * .12, z * .12) - (s.z[0] === seam ? 0 : lip(x, z));
  const color = (x, z) => {
    const worn = soft(-6, 5, x - lane.x[0]) * (1 - soft(-5, 6, x - lane.x[1])) * soft(-5, 4, z - lane.z[0]) * (1 - soft(-4, 5, z - lane.z[1])),
      w = broad(x * .04 + 40, z * .05);
    const k = (.95 + .05 * broad(x * .055, z * .07)) * (1 - .13 * worn * (.75 + .25 * broad(x * .2, z * .2)));
    return [k, k * (.99 + .01 * w), k * (.965 + .025 * w + .02 * worn)];
  };
  /* a sheet's own outline wanders a little, so the gap does too */
  const outline = (s, x, z) => {
    const half = e => e ? 0 : gap / 2, a = .03 * wander(z * .13, x === s.x[0] ? 3 : 7), b = .035 * wander(x * .11, z === s.z[0] ? 13 : 17);
    return [x === s.x[0] ? x + half(x === x0) + a : x === s.x[1] ? x - half(x === x1) + a : x,
      z === s.z[0] ? z + half(z === z0) + b : z === s.z[1] ? z - half(z === z1) + b : z];
  };
  const cuts = ([a, b], every, near) => {                                                        // where its rows of points lie
    const out = [a, b, a + .4, a + 1.1, b - 1.1, b - .4]; for (let v = a + every; v < b - every * .6; v += every) out.push(v);
    for (const c of near) for (const o of [-1.1, -.5, -.14, .14, .5, 1.1]) if (c + o > a + .7 && c + o < b - .7) out.push(c + o);
    return out.sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > .11 || v === b);
  };
  const empty = (s, from, dir, out, at, long, y, high) => {                                      // an empty place in a dark layer of the cut side
    const ids = [[0, 0], [.2, -1], [.8, -.9], [1, 0], [.75, 1], [.25, .85]].map(([a, b]) => {
      const [x, z] = outline(s, from[0] + dir[0] * (at + a * long), from[1] + dir[1] * (at + a * long));
      return dark.point(x + out[0] * .004, y + b * high, z + out[1] * .004, out[0], 0, out[1], 0, 0, tone('#3a2c1e'), .3);
    });
    const flip = dir[0] * out[1] - dir[1] * out[0] < 0 ? 1 : 0; for (let k = 1; k < 5; k++) dark.tri(ids[0], ids[k + flip], ids[k + 1 - flip]);
  };
  /* a cut side. Layers whose grain runs along the cut are light, the ones cut across are dark and stand back a hair */
  const side = (s, from, to, across, out, free) => {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.ceil(l / 1.9), t = (T - r) / SIZE.deckPlies,
      dir = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], u0 = d() * 90;
    const flip = dir[0] * out[1] - dir[1] * out[0] < 0, back = q => (q % 2 === 0) === across ? .022 : 0;
    for (let q = 0; q < (free ? SIZE.deckPlies : 3); q++) {
      const cut = (q % 2 === 0) === across, base = tone(cut ? '#8F7049' : '#C2A57B', '#cfb085');
      const steps = [[-r - q * t, back(q)], [-r - (q + 1) * t, back(q)], [-r - (q + 1) * t, back(q + 1)]];
      const rows = steps.map(([y, b], m) => Array.from({ length: n + 1 }, (_, i) => {
        const at = i / n * l, px = from[0] + dir[0] * at, pz = from[1] + dir[1] * at, [x, z] = outline(s, px, pz),
          rough = b + (cut ? .012 * wander(at * .9, q + 30) : 0), k = free ? .84 + .16 * wander(at * .23, q * 3 + 1) : q ? .1 : [.6, .17, .1][m];
        return edge.point(x - out[0] * rough, lift(s, px, pz) + y, z - out[1] * rough, out[0], m === 2 ? (back(q + 1) < back(q) ? .6 : -.6) : 0,
          out[1], u0 + at, q * 3.1 + m * t, base.map(c => c * k), free ? 1 : .35);
      }));
      edge.band(rows[1], rows[0], flip); edge.band(rows[2], rows[1], flip);
    }
    if (!free) return;
    /* its underside, 3 inches in and on across the gaps. The lamp's shadow picture is drawn from what looks away from the lamp: without this it would shine
       through the deck onto the frame */
    const below = [0, 3].map(o => Array.from({ length: n + 1 }, (_, i) => {
      const at = i === 0 ? -.1 : i === n ? l + .1 : i / n * l, px = from[0] + dir[0] * at, pz = from[1] + dir[1] * at, [x, z] = outline(s, px, pz);
      return edge.point(x - out[0] * o, lift(s, px, pz) - T, z - out[1] * o, 0, -1, 0, u0 + at, 30 + o, WHITE, .3);
    }));
    edge.band(below[1], below[0], flip);
    for (let at = d.in(6, 30); at < l - 3; at += d.in(22, 38)) {
      const long = d.in(.25, .8), layer = across ? 2 + 2 * Math.floor(d() * 2) : 1 + 2 * Math.floor(d() * 3);
      empty(s, from, dir, out, at, long, -r - (layer + .5) * t, .4 * t);
    }
    for (let at = d.in(2, 9); at < l - 2; at += d.in(5, 16)) {                                   // splinters the saw left
      const [x, z] = outline(s, from[0] + dir[0] * at, from[1] + dir[1] * at), y = -r - d.in(.2, .95) * (T - r), h = d.in(.012, .03),
        w = d.in(-.25, .25), o = d.in(.08, .3), t = tone('#E2C79C', '#cfb085'), up = d.in(-.06, .1);
      const a = edge.point(x + out[0] * .003, y + h, z + out[1] * .003, 0, .8, 0, at, 1, t),
        b = edge.point(x + out[0] * .003, y - h, z + out[1] * .003, 0, .2, 0, at + .05, 1.05, t),
        c = edge.point(x + out[0] * o + dir[0] * w, y + up, z + out[1] * o + dir[1] * w, out[0], .5, out[1], at + .3, 1, t);
      edge.tri(a, b, c); edge.tri(a, c, b);
    }
  };
  for (const s of sheets) {
    const X = cuts(s.x, 3, lines.x), Z = cuts(s.z, 2.6, lines.z), nx = X.length - 1, nz = Z.length - 1;
    const rows = (y, tilt) => Z.map(z => X.map(x => {
      const [a, b] = outline(s, x, z), ex = x === s.x[0] ? -1 : x === s.x[1] ? 1 : 0, ez = z === s.z[0] ? -1 : z === s.z[1] ? 1 : 0,
        in_ = tilt ? 0 : r, px = a - ex * in_, pz = b - ez * in_, l = Math.hypot(ex * tilt, ez * tilt, 1);
      return top.point(px, lift(s, x, z) + y, pz, ex * tilt / l, 1 / l, ez * tilt / l, s.u(px), s.v(pz), color(x, z));
    }));
    const g = rows(0, 0), o = rows(-r, 1); for (let j = 1; j <= nz; j++) top.band(g[j], g[j - 1]);
    top.band(o[nz], g[nz]); top.band(g[0], o[0]);                                                // the broken edge all round
    for (let j = 1; j <= nz; j++) {
      top.quad(o[j][0], g[j][0], g[j - 1][0], o[j - 1][0]); top.quad(g[j][nx], o[j][nx], o[j - 1][nx], g[j - 1][nx]);
    }
    const [a, b] = s.x, [c, e] = s.z;
    side(s, [a, e], [b, e], false, [0, 1], e === z1); side(s, [b, c], [a, c], false, [0, -1], c === z0);
    side(s, [b, e], [b, c], true, [1, 0], b === x1); side(s, [a, c], [a, e], true, [-1, 0], a === x0);
  }
  /* what lies in the gaps: dust and lint, half way up; and packed dirt that closes them where they come out at the deck's side */
  for (const [a, b] of [[[x0, seam], [x1, seam]], [[x0 + long, z0], [x0 + long, seam]], [[x0 + long / 2, seam], [x0 + long / 2, z1]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.5), q = [(b[1] - a[1]) / l * .16, -(b[0] - a[0]) / l * .16];
    const rows = [-1, 1].map(k => Array.from({ length: n + 1 }, (_, i) => {
      const t = tone('#8d8274').map(v => v * (.5 + .2 * wander(i * .6, 70)));
      const f = (.15 + i / n * (l - .3)) / l;
      return dark.point(mix(a[0], b[0], f) + k * q[0], -.2 - .09 * wander(i * .8, 60), mix(a[1], b[1], f) + k * q[1], 0, 1, 0, 0, 0, t, .4);
    }));
    dark.band(rows[0], rows[1]); dark.band(rows[0], rows[1], true);
    for (const [e, inward] of [[a, 1], [b, -1]]) if (e[0] === x0 || e[0] === x1 || e[1] === z0 || e[1] === z1) {
      const w = [(b[0] - a[0]) / l * inward, (b[1] - a[1]) / l * inward], t = tone('#6a5c4a'), at = [e[0] + w[0] * .14, e[1] + w[1] * .14];
      const ids = [[-1, -.2], [1, -.2], [1, -T], [-1, -T]].map(([k, y]) => dark.point(at[0] + k * q[0], y, at[1] + k * q[1], -w[0], 0, -w[1], 0, 0, t, .3));
      dark.quad(...ids); dark.quad(...[...ids].reverse());
    }
  }

  const on = (x, z) => sheets.find(s => x > s.x[0] && x < s.x[1] && z > s.z[0] && z < s.z[1]) || sheets[0], height = (x, z) => lift(on(x, z), x, z);
  /* nails: a row over every board of the frame, close together where a sheet ends. A dull head, sunk, in a dark ring */
  const nail = (x, z) => {
    x += d.in(-.12, .12); z += d.in(-.5, .5); const R = SIZE.deckNailHeadDia / 2, k = 10, s = on(x, z), y = lift(s, x, z) + .004,
      t = tone('#b9b2a8').map(v => v * d.in(.75, 1)), rim = Array.from({ length: k }, (_, i) => [Math.cos(i / k * turn), Math.sin(i / k * turn)]);
    const ring = (T, R, y, slope, t, sky, wood) => rim.map(([c, q]) => T.point(x + c * R, y, z + q * R, c * slope, 1, q * slope,
      wood ? s.u(x + c * R) : 0, wood ? s.v(z + q * R) : 0, t, sky));
    const head = ring(metal, R * .84, y, .3, t, .8), m = metal.point(x, y - .002, z, 0, 1, 0, 0, 0, t, .85),
      A = ring(top, R * .8, y - .001, 0, [.16, .14, .12], .35, true), B = ring(top, R * 1.12, y - .001, 0, [.3, .27, .24], .5, true),
      C = ring(top, R * 1.75, y - .002, 0, [.93, .93, .93], 1, true);
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k; metal.tri(m, head[j], head[i]); top.quad(A[i], A[j], B[j], B[i]); top.quad(B[i], B[j], C[j], C[i]);
    }
  };
  for (let i = 0; x0 + i * SIZE.deckMemberEvery < x1 + 1; i++) for (const s of sheets) {
    const x = Math.min(x1 - .4, x0 + i * SIZE.deckMemberEvery + (i ? 0 : .4)), first = Math.abs(x - s.x[0]) < 1, last = Math.abs(x - s.x[1]) < 1;
    if (x < s.x[0] - 1 || x > s.x[1] + 1) continue;
    const step = first || last ? SIZE.deckNailsAtEdges : SIZE.deckNailsBetween, in_ = SIZE.deckNailFromEdge, from = s.z[0] + in_ + .3,
      to = s.z[1] - in_ - .3, n = Math.round((to - from) / step);
    for (let k = 0; k <= n; k++) {
      const missed = d() < .06 ? d.in(.5, .9) : 0;                                                  // now and then one goes beside the board
      nail(first && i ? s.x[0] + in_ + .1 : last && i && x < x1 - 1 ? s.x[1] - in_ - .1 : x + missed, mix(from, to, k / n));
    }
  }

  /* a flat patch on the wood: the same grain, only darker. corners go round against the clock seen from above */
  const mark = (corners, tint, up = .003) => {
    const s = on(...corners[0]), t = Array.isArray(tint) ? tint : [tint, tint, tint],
      ids = corners.map(([x, z]) => top.point(x, lift(s, x, z) + up, z, 0, 1, 0, s.u(x), s.v(z), color(x, z).map((c, k) => c * t[k])));
    for (let k = 2; k < ids.length; k++) top.tri(ids[0], ids[k - 1], ids[k]);
  };
  /* the soft shade under something small that lies on the wood: the sky number, deepest in the middle. The deck's own points are too far apart for it */
  const shade = (x, z, long, wide, a, deep = .25, { on: T = top, n = 14, up = .0025 } = {}) => {
    const s = on(x, z), c = Math.cos(a), q = Math.sin(a), put = (u, v, sky) => {
      const X = x + u * c - v * q, Z = z - u * q - v * c; return T.point(X, lift(s, X, Z) + up, Z, 0, 1, 0, s.u(X), s.v(Z), color(X, Z), sky);
    };
    const ring = (k, sky) => Array.from({ length: n }, (_, i) => put(Math.cos(i / n * turn) * long / 2 * k, Math.sin(i / n * turn) * wide / 2 * k, sky));
    const mid = put(0, 0, deep), A = ring(.55, mix(deep, 1, .35)), B = ring(1, 1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.tri(mid, A[i], A[j]); T.quad(A[i], B[i], B[j], A[j]); }
  };
  /* a dab of dirt: uneven in the middle, nothing left of it at its rim, so it has no hard edge */
  const dab = (x, z, a, long, wide, strong, noise) => {
    const s = on(x, z), c = Math.cos(a), q = Math.sin(a), at = [-.5, -.27, .27, .5], rows = at.map((v, j) => at.map((u, i) => {
      const X = x + u * long * c - v * wide * q, Z = z - u * long * q - v * wide * c, rim = i % 3 === 0 || j % 3 === 0,
        k = rim ? 0 : strong * clamp(.62 + .5 * noise(X * .5, Z * 2.6), 0, 1.1);
      return top.point(X, lift(s, X, Z) + .0025, Z, 0, 1, 0, s.u(X), s.v(Z), color(X, Z).map((h, n) => h * (1 - k * [1, 1, .9][n])));
    }));
    for (let j = 1; j < 4; j++) top.band(rows[j - 1], rows[j]);
  };
  return { mark, height, shade, dab, joint: (a, b) => on(...a) !== on(...b) };                  // joint: is there one between these two places
}

// ------------------------------------------------------------------------------------------------ signs of use on the deck
/* letters as strokes on a grid 2 wide and 4 high: every pair of numbers is a point, '|' lifts the pen. ROUND: those with bows, their corners are cut */
const ROUND = '0236CDGOPRSU', LETTERS = {
  0: '00 04 24 20 00', 1: '03 14 10', 2: '04 24 22 02 00 20', 3: '04 24 20 00|02 22', 4: '04 02 22|24 20', '/': '00 24',
  A: '00 03 14 23 20|02 22', C: '24 04 00 20', D: '00 04 14 23 21 10 00', E: '24 04 00 20|02 22', F: '00 04 24|02 12', G: '24 04 00 20 22 12',
  I: '10 14', N: '00 04 20 24', O: '00 04 24 20 00', P: '00 04 24 22 02', R: '00 04 24 22 02 20', S: '24 04 02 22 20 00',
  U: '04 00 20 24', X: '00 24|04 20', Z: '04 24 00 20',
};
/** The ink stamp of a plywood sheet, worn until it can hardly be read. at = its middle, a = how it is turned. The wording is only what such stamps say. */
function stamp(mark, [x, z], a, seed) {
  // u along the writing, v up the letters
  const c = Math.cos(a), s = Math.sin(a), worn = hills(seed), to = (u, v) => [x + u * c - v * s, z - u * s - v * c];
  const stroke = ([u, v], [p, q], w) => {
    const l = Math.hypot(p - u, q - v), n = Math.ceil(l / .16), ex = (p - u) / l, ey = (q - v) / l;
    for (let i = 0; i < n; i++) {
      const a = i / n * l - (i ? 0 : w / 2), b = (i + 1) / n * l + (i === n - 1 ? w / 2 : 0),
        k = worn((u + ex * a) * 1.3, (v + ey * a) * 1.7) + .35 * worn((u + ex * a) * 7, (v + ey * a) * 7); if (k < -.42) continue;
      const P = (t, o) => to(u + ex * t - ey * o, v + ey * t + ex * o), ink = mix(.78, .5, clamp(k + .4, 0, 1));
      mark([P(a, -w / 2), P(b, -w / 2), P(b, w / 2), P(a, w / 2)], [ink, ink, ink * 1.06]);
    }
  };
  const W = SIZE.stampLong / 2, H = SIZE.stampWide / 2, frame = [[-W, -H], [W, -H], [W, H], [-W, H], [-W, -H]];
  for (let i = 0; i < 4; i++) stroke(frame[i], frame[i + 1], .05);
  const cut = (a, b) => { const t = Math.min(.5, .55 / Math.hypot(b[0] - a[0], b[1] - a[1])); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  const letter = (ch, x, v, high) => {
    for (const pen of (LETTERS[ch] || '').split('|')) {
      let p = pen.split(' ').filter(Boolean).map(q => [+q[0], +q[1]]); const n = p.length - 1, closed = n > 1 && p[0].join() === p[n].join();
      if (ROUND.includes(ch)) {
        const sharp = q => 'DPR'.includes(ch) && q[0] === 0;                                      // their back is a straight stroke
        const inner = p.slice(1, -1).flatMap((q, k) => sharp(q) ? [q] : [cut(q, p[k]), cut(q, p[k + 2])]);
        const first = closed && !sharp(p[0]) ? [cut(p[0], p[n - 1]), cut(p[0], p[1])] : [p[0]]; p = [...first, ...inner, closed ? first[0] : p[n]];
      }
      p = p.map(q => [x + q[0] * .26 * high, v + q[1] / 4 * high]); for (let k = 1; k < p.length; k++) stroke(p[k - 1], p[k], high * .13);
    }
  };
  const lines = [['23/32', -2.2, .45, .58], ['24 OC', .3, .45, .58], ['SIZED FOR SPACING', -2.2, -.22, .3], ['EXPOSURE 1', -2.2, -1.05, .45]];
  for (const [text, u, v, high] of lines) [...text].forEach((ch, i) => letter(ch, u + i * .754 * high, v, high));
}

/** What years of service calls leave behind: scuffs, a faint boot print, three drops of duct sealant, one lost screw, crumbs. Nothing that needs work. */
function used({ dark, paste, zinc }, { mark, height, shade, dab, joint }, D, L, lane) {
  const d = dice(77), front = L.boxes.unit.z[1], [x0, x1] = D.x, [, z1] = D.z;
  for (let i = 0; i < 13; i++) {                                                                 // scuffs and scratches, most of them where feet go
    const x = i < 9 ? d.in(lane.x[0], lane.x[1]) : d.in(x0 + 6, x1 - 6), z = d.in(front + 6, z1 - 3), a = d.in(-.6, .6) + (d() < .3 ? 1.3 : 0),
      l = d.in(.8, 3.6), w = d.in(.012, .045), bend = d.in(-.12, .12), t = d.in(.42, .7);
    const at = (s, o) => {
      const u = s * l, v = bend * l * (s - .5) ** 2 * 4 + o; return [x + u * Math.cos(a) - v * Math.sin(a), z - u * Math.sin(a) - v * Math.cos(a)];
    };
    if (joint(at(0, 0), at(1, 0))) continue;
    for (const [p, q, m, n] of [[0, .3, .1, 1], [.3, .7, 1, .8], [.7, 1, .8, .1]]) mark([at(p, -w * m), at(q, -w * n), at(q, w * n), at(p, w * m)], t);
  }
  /* one dusty boot print, only just there: heel and ball of the foot, the outer side of it pressed harder than the inner one */
  {
    const x = lane.x[1] - 8, z = front + 15, a = 1.12, dirt = hills(78),
      half = s => s < 4.4 ? 1.42 - .3 * soft(2.6, 4.4, s) - .5 * (1 - soft(0, 1, s)) : 1.95 - .55 * (1 - soft(5, 7, s)) - .95 * soft(9.2, 11.6, s);
    const lug = (s, w, turned, long, wide, strong) => {
      const X = x + s * Math.cos(a) - w * Math.sin(a), Z = z - s * Math.sin(a) - w * Math.cos(a);
      if (!joint([X - .6, Z - .6], [X + .6, Z + .6])) dab(X, Z, a + turned, long, wide, strong, dirt);
    };
    for (let s = .35; s < 11.6; s += .86) if (s < 3.5 || s > 5.6) for (const w of [-1, 1]) {
      const lean = Math.atan(half(s + .3) - half(s - .3)) * w * 1.4;
      lug(s + d.in(-.03, .03), w * (half(s) - .42), lean, .74, .92, d.in(.26, .38) * (w > 0 ? 1 : .6));
    }
    for (let s = 6.6; s < 10; s += .95) for (const w of [-1, 1]) lug(s, w * .5, w * .6, .5, .8, d.in(.15, .26));
  }
  const drop = (x, z, r, high) => {                                                              // a drop that ran out flat and dried
    const y = height(x, z), n = 28, w = hills(Math.round(x * 100)), form = [[1, .001, .8], [.95, .55, 1.6], [.86, .9, 6], [.6, 1, 40], [.3, .88, 60]];
    const rows = form.map(([k, h, up], m) => Array.from({ length: n + 1 }, (_, i) => {
      const a = i / n * turn, c = Math.cos(a), q = Math.sin(a), R = r * k * (1 + .2 * w(c * 1.1 + 9, q * 1.1 + 9) + .05 * w(c * 3 + 5, q * 3 + 5)),
        l = Math.hypot(1, up);
      return paste.point(x + c * R, y + h * high, z + q * R, c / l, up / l, q / l, x + c * R, z + q * R, WHITE, m ? 1 : .6);
    }));
    shade(x, z, r * 2.5, r * 2.5, 0, .5);
    const m = paste.point(x, y + high * .85, z, 0, 1, 0, x, z);
    for (let i = 1; i < rows.length; i++) paste.band(rows[i], rows[i - 1]);
    for (let i = 0; i < n; i++) paste.tri(m, rows[4][i + 1], rows[4][i]);
  };
  const seam = L.boxes.plenum.x[0], under = L.boxes.coil.z[1];                                   // in front of the joint they dripped from
  [[1.4, 10.6], [2.3, 11.4], [.7, 11.8]].forEach(([dx, dz], i) => drop(seam + dx, under + dz, SIZE.masticDropRadius[i], .034 - .006 * i));
  /* a screw that rolled away: a hex head with its washer, a pointed threaded shank. It lies on the washer's rim and its own tip */
  const lost = (x, z, a) => {
    const R = SIZE.screwWasherDia / 2, l = SIZE.screwLong, tilt = Math.asin((R - .01) / l),
      dir = [Math.cos(a) * Math.cos(tilt), -Math.sin(tilt), Math.sin(a) * Math.cos(tilt)], e = [-Math.sin(a), 0, Math.cos(a)],
      up = [dir[1] * e[2] - dir[2] * e[1], dir[2] * e[0] - dir[0] * e[2], dir[0] * e[1] - dir[1] * e[0]],
      y = height(x, z) + R * Math.cos(tilt) + .004;
    shade(x + dir[0] * l * .42, z + dir[2] * l * .42, l * 1.35, .3, -a);
    const n = 12, ring = (s, r, out, along, hex) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n * turn, q = hex ? r / Math.cos((t + .5236) % 1.0472 - .5236) : r, c = Math.cos(t), k = Math.sin(t),
        N = [0, 1, 2].map(j => (e[j] * c + up[j] * k) * out + dir[j] * along);
      return zinc.point(x + dir[0] * s + (e[0] * c + up[0] * k) * q, y + dir[1] * s + (e[1] * c + up[1] * k) * q,
        z + dir[2] * s + (e[2] * c + up[2] * k) * q, ...N, i * .1, s);
    });
    const h = SIZE.screwHexHigh, w = SIZE.screwWasherThick, hex = SIZE.screwHexAcross / 2, thread = SIZE.screwThreadDia / 2,
      rows = [ring(-h, .001, 0, -1), ring(-h, hex * .9, .2, -1, true), ring(-h + .012, hex, 1, -.4, true), ring(-w, hex, 1, 0, true),
      ring(-w, hex, 0, -1, true), ring(-w, R - .008, .2, -1), ring(-w * .5, R, 1, 0), ring(0, R - .006, .2, 1), ring(0, thread, 0, 1)];
    for (let s = .02; s < l - .02; s += SIZE.screwPitch / 2) {
      const crest = Math.round(s / SIZE.screwPitch * 2) % 2, r = thread * (crest ? 1 : .68) * (1 - soft(l * .68, l, s) * .85);
      rows.push(ring(s, r, 1, crest ? .1 : -.1));
    }
    rows.push(ring(l, .002, .2, 1)); for (let i = 1; i < rows.length; i++) zinc.band(rows[i - 1], rows[i]);
  };
  lost(L.boxes.coil.x[0] + 3.5, front + 9.5, 2.2);
  // black crumbs and wood dust, more of them along the seam and the cut edges
  for (let i = 0; i < SIZE.crumbs; i++) {
    const near = d(), x = d.in(x0 + 1, x1 - 1),
      z = near < .3 ? D.z[0] + SIZE.deckSheetWide + d.in(-1.4, 1.4) : near < .5 ? z1 - d() ** 2 * 6 - .4 : d.in(front - 6, z1 - 1),
      r = d.in(...SIZE.crumbAcross) / 2, a = d() * 6.3, wood = d() < .55, y = height(x, z) + .002;
    const t = tone(wood ? '#cdb48c' : '#4a4038'); dark.quad(...[0, 1, 2, 3].map(k => {
      const R = r * (k % 2 ? .6 : 1), b = a - k * 1.57; return dark.point(x + Math.cos(b) * R, y + (k % 2 ? .012 : 0), z + Math.sin(b) * R, 0, 1, 0, 0, 0, t);
    }));
  }
}

// ------------------------------------------------------------------------------------------------ all of it
/** The wood. Adds the joists, the frame and the deck to the thing "floor", and the short 2x4s to the thing "stand". */
export function framing(world, L) {
  const F = L.floor, B = L.boxes, D = deckBox(L), P = L.piece || { x: F.x, z: F.z }, floor = world.by.floor || world.add(new Thing({ id: 'floor' }));
  const S = Object.fromEntries(['top', 'edge', 'metal', 'dark', 'paste', 'zinc', 'wood', 'dry', 'over', 'ends'].map(k => [k, new Shape()]));

  const touch = { x: [...L.stand.flatMap(f => [f.x - SIZE.standWide / 2, f.x + SIZE.standWide / 2]), ...(B.pan ? B.pan.x : [])],
    z: [...(L.stand[0]?.z || []), ...(B.pan ? B.pan.z : [])] };
  const lane = { x: [B.unit.x[0] - 2, B.unit.x[1] + 8], z: [B.unit.z[1] + 3, B.unit.z[1] + 3 + SIZE.laneWide] }, wood = deck(S, D, touch, lane);
  stamp(wood.mark, [D.x[1] - 13, D.z[1] - 8], .05, 301); stamp(wood.mark, [D.x[0] + 9, D.z[1] - 13], Math.PI / 2 + .04, 302);
  used(S, wood, D, L, lane); floor.wood = wood;                                                  // insulation.js lays its own shade on it

  /* the frame: boards on edge under the deck, 2x6 on 2x6 on the joists. Only the four outer ones show, where the insulation dips */
  const { rimThick: t, rimHigh: h, rimPastDeck: g } = SIZE, y = -SIZE.deckThick - h / 2 - .02, x0 = D.x[0] - g, x1 = D.x[1] + g, z0 = D.z[0] - g,
    z1 = D.z[1] + g;
  const rim = { wide: t, high: h, step: 3 }, across = { way: 'z', long: z1 - z0 - 2 * t };
  board(S.wood, { ...rim, at: [x0, y, z1 - t / 2], way: 'x', long: x1 - x0, seed: 61, tint: '#EFE3CC' });
  board(S.wood, { ...rim, at: [x0, y, z0 + t / 2], way: 'x', long: x1 - x0, step: 6, seed: 62, tint: '#E6D3B6' });
  board(S.wood, { ...rim, ...across, at: [x0 + t / 2, y, z0 + t], seed: 63, tint: '#EADBC2' });
  board(S.wood, { ...rim, ...across, at: [x1 - t / 2, y, z0 + t], seed: 64, tint: '#EADBC2' });
  const hidden = { r: 0, step: 40, bow: 0, wide: t, tint: '#DAB593' }, low = (y - h / 2 + F.joist) / 2;
  for (let x = D.x[0] + SIZE.deckMemberEvery; x < x1 - 3; x += SIZE.deckMemberEvery) {
    board(S.wood, { ...hidden, ...across, at: [x, y, z0 + t], high: h });
  }
  for (const z of [z0 + t / 2, ...F.joists.at.filter(z => z > z0 + 6 && z < z1 - 6), z1 - t / 2]) {
    board(S.wood, { ...hidden, at: [x0, low, z], way: 'x', long: x1 - x0, high: y - h / 2 - F.joist });
  }
  const joist = { ...hidden, way: 'x', long: P.x[1] - P.x[0], wide: F.joists.wide, high: F.joists.high };
  for (const z of F.joists.at) if (z > P.z[0] && z < P.z[1]) board(S.wood, { ...joist, at: [P.x[0], F.joist - F.joists.high / 2, z] });
  const ceiling = tone('#F1EEE8');
  S.dry.quad(...[[0, 1], [1, 1], [1, 0], [0, 0]].map(([i, j]) => S.dry.point(P.x[i], F.drywall, P.z[j], 0, 1, 0, P.x[i], P.z[j], ceiling)));

  const surfaces = { top: 'plywood', edge: 'plywood', metal: 'steel', dark: 'gasket', paste: 'mastic', zinc: 'zinc', wood: 'wood', dry: 'drywall' };
  for (const k in surfaces) floor.add(S[k].mesh(), surfaces[k]);

  /* over the straps: a short piece of the attic's own 2x4, on edge, sawn off at both ends */
  if (!L.straps.length) return;
  const old = world.by.stand, stand = old || new Thing({ id: 'stand', name: 'Heater feet and straps' }), fresh = [];
  const hand = ({ x, y, z }) => {
    const box = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
    fresh.push(stand.pick(new THREE.Mesh(box)));
  };
  /* if what is there has no stand-ins for the finger, each of its meshes gets one: a single box round it all would hide the equipment */
  if (!stand.picks.length) for (const { min, max } of stand.meshes.map(m => new THREE.Box3().setFromObject(m))) {
    hand({ x: [min.x, max.x], y: [min.y, max.y], z: [min.z, max.z] });
  }
  L.straps.forEach(({ wood: w }, i) => {
    const at = [(w.x[0] + w.x[1]) / 2, (w.y[0] + w.y[1]) / 2, w.z[0]], form = { long: w.z[1] - w.z[0], wide: w.x[1] - w.x[0], high: w.y[1] - w.y[0] };
    board(S.over, { at, way: 'z', ...form, step: 1.4, seed: 71 + i * 3, ends: S.ends, bow: .03 }); hand(w);
  });
  stand.add(S.over.mesh(), 'wood'); stand.add(S.ends.mesh(), 'wood').userData.picture = endGrain();
  if (old) for (const m of fresh) world.picks.add(m); else world.add(stand);
}
