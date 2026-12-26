// The wood of the attic floor: the ceiling joists, the raised frame on them, the plywood deck, and the short 2x4s the straps go up to.
// Places come from js/layout.js, sizes from 3d/sheets/attic-floor.json: each number in SIZE carries its name from there.
import * as THREE from 'three';
import { Thing } from '../things.js';
import { thing } from './air.js';

const SIZE = {
  deckThick: .719, deckSheetLong: 96, deckSheetWide: 48, deckGap: .125, deckEdgeRadius: .03, deckPlies: 7, deckLipAtSeam: .04, deckPastRow: 10,
  deckMemberEvery: 24, deckNailsAtEdges: 6, deckNailsBetween: 12, deckNailFromEdge: .375, deckNailHeadDia: .28,
  rimThick: 1.5, rimHigh: 5.5, rimPastDeck: .05, joistEdgeRadius: .12, standWide: 8.25,
  stampLong: 5, stampWide: 3, laneWide: 20, masticDropRadius: [.45, .22, .13], masticDropHigh: .06, scuffs: 34, crumbs: 130, crumbAcross: [.03, .1],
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
/** Where the work lamp hangs (LAMP in js/light.js): for each inch up, its light has come so far from the left and so far from the front. */
export const SUN = [-.68, 1.06];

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
 * step = inches between its rings of points: small where it is seen. ends = the Shape for the end grain, or null when nobody sees the ends;
 * cell = which of the six pictures of endGrain() its first end shows (the other end shows the next one).
 */
function board(S, { at, way, long, wide, high, r = SIZE.joistEdgeRadius, step = 2, seed = 1, tint = '#F9EED3', bow = .04, ends = null, cell = 0 }) {
  const d = dice(seed), waves = hills(seed + 7), u0 = d() * 400, v0 = d() * 400, base = tone(tint), P = [], W = wide / 2, H = high / 2,
    round = r > 0 ? 3 : 0;
  /* its outline: four rounded corners, and a few points on the flat sides too, because the soft shadows sit on the points */
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b], q, corner) => {
    for (let k = 0; k <= round; k++) {
      const t = (q + (round ? k / round : .5)) * Math.PI / 2, s = Math.sin(t), c = Math.cos(t); P.push([a * (W - r) + s * r, b * (H - r) + c * r, s, c]);
    }
    const n = Math.floor((q % 2 ? wide : high) / 1.8), [e, f] = corner[(q + 1) % 4], w = W - (q % 2 ? r : 0), h = H - (q % 2 ? 0 : r),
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
  const first = S.k, cut = .02, f = 1 - cut / Math.min(W, H),
    place = i => i === 0 ? 0 : i === n + 2 ? long : i === 1 ? cut : i === n + 1 ? long - cut : (i - 1) * long / n;
  // the first and last ring make the small broken edge of the saw cut
  for (let i = 0; i <= n + 2; i++) {
    const s = place(i), end = i === 0 || i === n + 2, k0 = end ? f : 1, k1 = end ? .7 : 1;
    for (let k = 0; k <= m; k++) {
      const [a, b, na, nb] = P[k % m], q = .5 + .5 * waves(s * .11, k * .31 + 20);
      put(S, s, a * k0, b * k0, na * k1, nb * k1, end ? (i ? .7 : -.7) : 0, u0 + s, v0 + along[k],
        base.map(c => c * (end ? .72 : .93 + .07 * q)));
    }
  }
  for (let i = 0; i < n + 2; i++) for (let k = 0; k < m; k++) { const a = first + i * (m + 1) + k; S.quad(a, a + m + 1, a + m + 2, a + 1); }
  // end grain: the rings of the tree, from its own picture
  if (ends) for (const e of [0, 1]) {
    const s = e * long, ns = e ? 1 : -1, one = cell + e,
      at = (a, b) => [(one % 3 + .5 + a / wide * .94) / 3, (Math.floor(one / 3) + .5 + b / high * .94) / 2];      // its own sixth of endGrain()
    const mid = put(ends, s, 0, 0, 0, 0, ns, ...at(0, 0), base);
    const ring = P.map(([a, b]) => put(ends, s, a * f, b * f, 0, 0, ns, ...at(a, b), base));
    ring.forEach((a, k) => { const b = ring[(k + 1) % m]; if (e) ends.tri(mid, b, a); else ends.tri(mid, a, b); });
  }
}

/**
 * Six ends of 2x4s in one picture, 3 across and 2 high, so that no two of them look alike: growth rings round a heart that lies somewhere else in each, saw
 * marks, one split. Drawn by us; each 1.5 x 3.5 inches.
 */
function endGrain() {
  const W = 128, H = 288, im = new ImageData(W * 3, H * 2), w = hills(31), f = hills(32), d = dice(33);
  // where the tree's heart was, seen from the board's middle (inches), and rings to the inch
  const hearts = [[-1.8, 1.2, 6.2], [.7, 4.6, 8.5], [2.6, -.6, 5.2], [-.3, -3.4, 9.5], [-2.9, -2.2, 7], [1.2, 2.4, 4.6]];
  hearts.forEach(([hx, hy, many], k) => {
    const X = k % 3 * W, Y = (1 - Math.floor(k / 3)) * H, n = 40 * k, shift = d();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = i / 84 - .76, y = 1.71 - j / 84, r = Math.hypot(x - hx, (y - hy) * .92) + .07 * w(x * 2 + n, y * 2);
      const q = r * many + .9 * w(r * 1.7 + n, 3), p = (q + shift) % 1;
      const dark = soft(.35, .9, p) * (1 - soft(.93, 1, p)) * (.55 + .45 * w(Math.floor(q) * .7 + n, 8));      // darker outward, and ends at once
      const split = k === 2 && Math.abs(x + .1 - .06 * w(y * 3, 5)) < .012 * soft(1.5, .6, Math.abs(y - .3)) ? .4 : 1;
      const saw = (1 + .06 * f(i * .5 + n, j * .5)) * (1 + .06 * f(i * .04 + 9, j * .7 + n)) * (.94 + .06 * w(x * .8 + n, y * .8 + 4));
      const v = (.93 - .17 * dark) * saw * split;
      im.data.set([1, .945 * (1 - .06 * dark), .85 * (1 - .12 * dark), 1].map((k, n) => 255 * (n === 3 ? 1 : Math.min(1, v * k))), ((Y + j) * W * 3 + X + i) * 4);
    }
  });
  const t = new THREE.DataTexture(im.data, W * 3, H * 2); t.flipY = true; return picture(t);      // from its numbers: Safari would lose a 2D canvas together with the graphics
}

// ------------------------------------------------------------------------------------------------ plywood
/** Where the deck lies: a little past the equipment that is really there: the picture may show the row cut short. rim = how far the frame stands out. */
export function deckBox(L) {
  const row = ['ret', 'unit', 'plenum'].flatMap(k => L.boxes[k].x);
  return { x: [Math.min(...row) - SIZE.deckPastRow, Math.max(...row) + SIZE.deckPastRow], z: L.floor.platform.z, rim: SIZE.rimPastDeck };
}

/** A picture worked out in numbers, not drawn. */
function table(a, w, h, repeat) {
  const t = new THREE.DataTexture(a, w, h); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return Object.assign(t, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true });
}

/**
 * How the deck was used: one picture over all of it, 10 points to the inch. Red: dust on it. Green: dirt rubbed in. Blue: the soft shade of what lies on it.
 * Alpha: how gray the old wood is. usedWood() below lays it over the plywood.
 */
class Used {
  constructor({ x, z }) {
    Object.assign(this, { x: x[0], z: z[0], wide: x[1] - x[0], long: z[1] - z[0], w: Math.round((x[1] - x[0]) * 10), h: Math.round((z[1] - z[0]) * 10) });
    this.a = new Uint8Array(this.w * this.h * 4); this.map = table(this.a, this.w, this.h);
  }
  /** All of it: f(x, z) gives the four numbers, 0 to 1. Asked at every second point only, the others lie between: it is the slowest thing here. */
  fill(f) {
    const { a, w, h } = this, between = (k, p, q) => { for (let c = 0; c < 4; c++) a[k + c] = (a[p + c] + a[q + c]) / 2; };
    for (let j = 0; j < h; j += 2) {
      for (let i = 0; i < w; i += 2) f(this.x + (i + .5) / 10, this.z + (j + .5) / 10).forEach((v, c) => { a[(j * w + i) * 4 + c] = clamp(v, 0, 1) * 255; });
      for (let i = 1; i < w; i += 2) { const k = (j * w + i) * 4; between(k, k - 4, i + 1 < w ? k + 4 : k - 4); }
    }
    for (let j = 1; j < h; j += 2) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, up = w * 4; between(k, k - up, j + 1 < h ? k + up : k - up); }
    this.map.needsUpdate = true;
  }
  /** Draws in a rectangle turned by a. f(u, v, x, z), with u and v from -1 to 1 along it and across, says how much of strong (four numbers) is added there. */
  draw(x, z, long, wide, a, strong, f) {
    const C = Math.cos(a), S = Math.sin(a), rx = (Math.abs(long * C) + Math.abs(wide * S)) / 2, rz = (Math.abs(long * S) + Math.abs(wide * C)) / 2;
    const [i0, j0] = [x - rx - this.x, z - rz - this.z].map(v => Math.max(0, Math.floor(v * 10)));
    const i1 = Math.min(this.w - 1, Math.ceil((x + rx - this.x) * 10)), j1 = Math.min(this.h - 1, Math.ceil((z + rz - this.z) * 10));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const X = this.x + (i + .5) / 10, Z = this.z + (j + .5) / 10, k = (j * this.w + i) * 4;
      const u = ((X - x) * C - (Z - z) * S) * 2 / long, v = ((X - x) * S + (Z - z) * C) * -2 / wide; if (Math.abs(u) > 1 || Math.abs(v) > 1) continue;
      const q = f(u, v, X, Z); if (q > 0) strong.forEach((s, c) => { if (s) this.a[k + c] = clamp(this.a[k + c] + 255 * s * q, 0, 255); });
    }
    this.map.needsUpdate = true;
  }
}

/**
 * Old plywood from close by, 8 x 4 inches, along x. Red: short broken fibers and open pores that lie in groups, crumbs of dirt. Green: soft clouds that run no
 * way at all. Long even lines would look like brushed metal.
 */
function fibers() {
  const W = 1024, H = 512, d = dice(88), a = new Uint8Array(W * H * 4).fill(255), group = hills(89);
  const layer = (channel, draw) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
    // drawn again on the far side when it runs over the picture's edge: it repeats without a seam
    draw(g, (x, y, r, f) => { for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) if (x + ox > -r && x + ox < W + r && y + oy > -r && y + oy < H + r) f(x + ox, y + oy); });
    g.getImageData(0, 0, W, H).data.forEach((v, i) => { if (i % 4 === 0) a[i + channel] = v; });
  };
  const line = (g, all, x, y, long, wide, ink, strong) => all(x, y, long, (x, y) => {
    g.strokeStyle = `rgba(${ink},${ink},${ink},${strong})`; g.lineWidth = wide; const b = d.in(-.07, .07) * long;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + long / 2, y + b, x + long, y + d.in(-.06, .06) * long); g.stroke();
  });
  layer(0, (g, all) => {
    for (let i = 0; i < 5200; i++) {
      const x = d() * W, y = d() * H, n = group(Math.cos(x / W * turn) * 2.2 + 9, Math.sin(x / W * turn) * 2.2 + Math.cos(y / H * turn) * 3.1); if (n < d.in(-.5, .7)) continue;
      line(g, all, x, y, d.in(5, 34), d.in(.8, 1.9), d() < .68 ? 0 : 255, d.in(.05, .3));
    }
    for (let i = 0; i < 260; i++) {                                                               // an open pore: two or three dashes one behind the other
      let x = d() * W; const y = d() * H, w = d.in(1.1, 2.1), k = d.in(.3, .7); for (let n = d.in(1, 3.4); n > 0; n--) { const l = d.in(4, 15); line(g, all, x, y + d.in(-.8, .8), l, w, 20, k); x += l + d.in(2, 6); }
    }
    for (let i = 0; i < 420; i++) line(g, all, d() * W, d() * H, d.in(.2, 1.6), d.in(1, 3.4), d() < .8 ? 15 : 235, d.in(.25, .7));
  });
  layer(1, (g, all) => {
    for (let i = 0; i < 1100; i++) {
      const r = 6 + 42 * d() ** 2, ink = d() < .5 ? 0 : 255, k = d.in(.05, .17);
      all(d() * W, d() * H, r, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${ink},${ink},${ink},${k})`); q.addColorStop(1, `rgba(${ink},${ink},${ink},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); });
    }
  });
  return table(a, W, H, true);
}

/**
 * Lays that picture and the fibers over the plywood when it is first drawn; the shared surface does the rest. Only what looks up gets them, not the cut edges.
 * Old plywood's late wood stands in bold red-brown bands: the shared picture has them pale, so they are made deeper here.
 */
function usedWood(mesh, used, fiber) {
  const changes = [
    ['void main() {', `uniform sampler2D uUsed, uFiber; uniform vec4 uDeck;
void main() {
  float up_ = transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix).y, top_ = step(.6, up_) * step(-.3, vAt.y), flat_ = mix(1., smoothstep(.9, .995, up_), top_);
  float near_ = top_ * (1. - smoothstep(24., 120., length(vViewPosition)));
  vec4 used_ = texture2D(uUsed, (vAt.xz - uDeck.xy) * uDeck.zw) * top_;
  vec4 fiber_ = vec4(.5); { vec2 a_ = dFdx(vMapUv), b_ = dFdy(vMapUv); if (top_ > 0.) fiber_ = .62 * textureGrad(uFiber, vMapUv * 12., a_ * 12., b_ * 12.) + .38 * textureGrad(uFiber, vMapUv * 8.7 + .37, a_ * 8.7, b_ * 8.7); }`],
    ['diffuseColor.rgb *= vTint.rgb * vTint.rgb;', `diffuseColor.rgb *= vTint.rgb * vTint.rgb;
  {
    // deeper and redder bands, single fibers near the eye
    float band_ = clamp(dot(map_, vec3(.25, .5, .25)), .4, 1.25);
    diffuseColor.rgb *= mix(vec3(1.), pow(vec3(band_), vec3(.75, 1.35, 1.9)), top_) * (1. + .8 * near_ * (fiber_.r - .5)) * (1. + .55 * (.35 * top_ + .65 * near_) * (fiber_.g - .5));
    // gray with age, dark where feet and knees rubbed dirt in, and dust over all of it
    float lum_ = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
    diffuseColor.rgb = mix(diffuseColor.rgb, lum_ * vec3(1.14, .985, .78), .8 * (1. - top_));      // the cut sides: dull tan and brown, whatever band of the picture lies there
    float grit_ = texture2D(uDirt, vAt.xz * .13 + .21).g;
    diffuseColor.rgb = mix(diffuseColor.rgb, lum_ * vec3(1.03, 1., .93), .24 + .40 * used_.a) * (1. - .42 * used_.a) * (1. - vec3(.25, .28, .28) * top_);
    diffuseColor.rgb *= 1. - used_.g * vec3(.68, .70, .70);
    diffuseColor.rgb = mix(diffuseColor.rgb, uDust * vec3(.75, .765, .83), clamp(1.3 * used_.r * (.40 + 1.2 * grit_) * (1.15 - .3 * band_), 0., .82));
  }`],
    // what stands or lies on it takes the sky and some of the lamp away; the white wool beside its cut sides throws light on them,
    // and gives some back to the boards where the equipment shades them
    ['skyHere = min(baked, soft);', `skyHere = min(baked, soft);
  skyHere = max(mix(skyHere, 1., .55 * smoothstep(.2, .7, skyHere)) * (1. - .36 * used_.b - .38 * used_.b * used_.b * used_.b), .7 * (1. - top_));`],
    ['normalScale * mix(1., .25,', 'normalScale * flat_ * mix(1., .25,'],                       // no bumps on the broken edge: there they would look like the teeth of a zipper
    ['vec3 totalDiffuse =', 'reflectedLight.directDiffuse *= 1. - .72 * used_.b;\n  vec3 totalDiffuse ='],
  ];
  mesh.onBeforeRender = () => {
    const pair = mesh.userData.pair; if (!pair || pair.used) return; pair.used = true;
    const own = { uUsed: { value: used.map }, uFiber: { value: fiber }, uDeck: { value: new THREE.Vector4(used.x, used.z, 1 / used.wide, 1 / used.long) } };
    for (const m of [pair.solid, pair.faded]) {
      const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key() + 'used';
      m.onBeforeCompile = (s, r) => {
        was(s, r); Object.assign(s.uniforms, own);
        for (const [from, to] of changes) {
          if (!s.fragmentShader.includes(from)) throw new Error('deck: no ' + from); s.fragmentShader = s.fragmentShader.replaceAll(from, () => to);
        }
      };
      m.normalScale.multiplyScalar(.3); m.needsUpdate = true;                                   // full strength on top of the fibers looks like corduroy
    }
  };
  return mesh;
}

/**
 * The deck: four pieces of plywood. It lies on the frame, so the sheets are never higher than y = 0 where something stands on them; they sag a hair between
 * the boards below. lines = where something touches it: more points there. lane = the place in front of the furnace where people kneel and walk; roofs = what
 * hangs low over it: dust lies thick there. Hands back what lays things on it: mark() a thin line of darker wood, shade() soft shade; height() = its top;
 * joint(); seams = where its joints run; used = the picture of its use.
 */
function deck({ top, edge, nails, dark, lint }, D, lines, lane, roofs) {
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
  const on = (x, z) => sheets.find(s => x > s.x[0] && x < s.x[1] && z > s.z[0] && z < s.z[1]) || sheets[0];
  /* the back sheets lie a hair lower along part of the long seam: a small step that catches the light */
  const lip = (x, z) => SIZE.deckLipAtSeam * soft(34, 60, x) * (1 - soft(96, 108, x)) * soft(seam - 9, seam, z);
  const lift = (s, x, z) => -.012 - .012 * sag(x * .12, z * .12) - (s.z[0] === seam ? 0 : lip(x, z)), height = (x, z) => lift(on(x, z), x, z);
  /* no two sheets came from one tree */
  const TREES = [[1, .99, .97], [.9, .97, .92], [.94, 1, .99], [.98, .98, .95]];
  const color = (x, z) => {
    const [light, green, blue] = TREES[sheets.indexOf(on(x, z))], v = light * (.96 + .04 * broad(x * .055, z * .07));
    return [v, v * green, v * (blue + .025 * broad(x * .04 + 40, z * .05))];
  };
  /* a sheet's own outline wanders a little, so the gap does too */
  const outline = (s, x, z) => {
    const half = e => e ? 0 : gap / 2, k = x === s.x[0] ? 3 : 7, q = z === s.z[0] ? 13 : 17,
      a = .032 * wander(z * .13, k) + .03 * wander(z * .52, k + 20) + .009 * wander(z * 1.9, k + 40), b = .035 * wander(x * .11, q) + .014 * wander(x * .9, q + 20);
    return [x === s.x[0] ? x + half(x === x0) + a : x === s.x[1] ? x - half(x === x1) + a : x,
      z === s.z[0] ? z + half(z === z0) + b : z === s.z[1] ? z - half(z === z1) + b : z];
  };
  const cuts = ([a, b], every, near) => {                                                        // where its rows of points lie
    const out = [a, b, a + .4, a + 1.1, b - 1.1, b - .4]; for (let v = a + every; v < b - every * .6; v += every) out.push(v);
    for (const c of near) for (const o of [-1.1, -.2, .2, 1.1]) if (c + o > a + .7 && c + o < b - .7) out.push(c + o);
    return out.sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > .11 || v === b);
  };
  const empty = (s, from, dir, out, at, long, y, high) => {                                      // an empty place in a dark layer of the cut side: long, thin, ragged, black under its roof
    const n = 7, flip = dir[0] * out[1] - dir[1] * out[0] < 0, f = d() * 40, rows = [1, -1].map(k => Array.from({ length: n + 1 }, (_, i) => {
      const a = i / n, open = Math.sqrt(Math.sin(Math.PI * clamp(a, .02, .98))) * (.65 + .5 * wander(i * .9 + f, 80 + k)), [x, z] = outline(s, from[0] + dir[0] * (at + a * long), from[1] + dir[1] * (at + a * long));
      return dark.point(x + out[0] * .004, y + high * (.3 * wander(i * .5 + f, 90) + k * open), z + out[1] * .004, out[0], 0, out[1], 0, 0, tone(k > 0 ? '#33261b' : '#6b523b'), k > 0 ? .2 : .5);
    }));
    dark.band(rows[1], rows[0], flip);
  };
  /* a cut side. Layers whose grain runs along the cut are light, the ones cut across are dark and stand back a hair */
  const side = (s, from, to, across, out, free, steps) => {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = steps.length - 1, t = (T - r) / SIZE.deckPlies,
      dir = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], u0 = d() * 90;
    const flip = dir[0] * out[1] - dir[1] * out[0] < 0, back = q => (q % 2 === 0) === across ? .022 : 0;
    for (let q = 0; q < (free ? SIZE.deckPlies : 2); q++) {
      const cut = (q % 2 === 0) === across, base = tone(cut ? '#846E55' : '#B9A588', '#cfb085');
      const layer = [[-r - q * t, back(q)], [-r - (q + 1) * t, back(q)], [-r - (q + 1) * t, back(q + 1)]];
      const rows = layer.map(([y, b], m) => steps.map(at => {
        const px = from[0] + dir[0] * at, pz = from[1] + dir[1] * at, [x, z] = outline(s, px, pz),
          rough = b + (cut ? .012 * wander(at * .9, q + 30) : 0) + (free ? 0 : .025), k = free ? .84 + .16 * wander(at * .23, q * 3 + 1) : q ? .1 : [.6, .17, .1][m];
        return edge.point(x - out[0] * rough, lift(s, px, pz) + y, z - out[1] * rough, out[0], m === 2 ? (back(q + 1) < back(q) ? .6 : -.6) : 0,
          out[1], u0 + at, q * 3.1 + m * t, base.map(c => c * k), free ? 1 : .35);
      }));
      edge.band(rows[1], rows[0], flip); edge.band(rows[2], rows[1], flip);
    }
    if (!free) return;
    /* its underside, 3 inches in and on across the gaps. The lamp's shadow picture is drawn from what looks away from the lamp: without this it would shine
       through the deck onto the frame */
    const below = [0, 3].map(o => steps.map((a, i) => {
      const at = i === 0 ? -.1 : i === n ? l + .1 : a, px = from[0] + dir[0] * at, pz = from[1] + dir[1] * at, [x, z] = outline(s, px, pz);
      return edge.point(x - out[0] * o, lift(s, px, pz) - T, z - out[1] * o, 0, -1, 0, u0 + at, 30 + o, WHITE, .3);
    }));
    edge.band(below[1], below[0], flip);
    for (let at = d.in(6, 30); at < l - 3; at += d.in(22, 38)) {
      const long = d.in(.7, 2.4), layer = across ? 2 + 2 * Math.floor(d() * 2) : 1 + 2 * Math.floor(d() * 3);
      empty(s, from, dir, out, at, long, -r - (layer + .5) * t, d.in(.18, .32) * t);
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
    const X = cuts(s.x, 1.9, lines.x), Z = cuts(s.z, s.z[0] === seam ? 1.2 : 2.4, lines.z), nx = X.length - 1, nz = Z.length - 1;
    const rows = (y, tilt) => Z.map(z => X.map(x => {
      const [a, b] = outline(s, x, z), ex = x === s.x[0] ? -1 : x === s.x[1] ? 1 : 0, ez = z === s.z[0] ? -1 : z === s.z[1] ? 1 : 0,
        in_ = tilt ? 0 : r * (.9 + .8 * wander(x * .7 + z * .9, 45)), px = a - ex * in_, pz = b - ez * in_, l = Math.hypot(ex * tilt, ez * tilt, 1);
      const worn = ex || ez ? (tilt ? .62 : .9) + (tilt ? .3 : .1) * wander(x * .6 + z * .7, 47) : 1;      // trodden and dirty, in some places more than in others
      return top.point(px, lift(s, x, z) + y, pz, ex * tilt / l, 1 / l, ez * tilt / l, s.u(px), s.v(pz), color(x, z).map(v => v * worn));
    }));
    const g = rows(0, 0), o = rows(-r, 1); for (let j = 1; j <= nz; j++) top.band(g[j], g[j - 1]);
    top.band(o[nz], g[nz]); top.band(g[0], o[0]);                                                // the broken edge all round
    for (let j = 1; j <= nz; j++) { top.quad(g[j][nx], o[j][nx], o[j - 1][nx], g[j - 1][nx]); top.quad(o[j][0], g[j][0], g[j - 1][0], o[j - 1][0]); }
    const [a, b] = s.x, [c, e] = s.z;
    const on = X.map(x => x - a), up = Z.map(z => z - c), back = (list, l) => list.map(v => l - v).reverse();
    side(s, [a, e], [b, e], false, [0, 1], e === z1, on); side(s, [b, c], [a, c], false, [0, -1], c === z0, back(on, b - a));
    side(s, [b, e], [b, c], true, [1, 0], b === x1, back(up, e - c)); side(s, [a, c], [a, e], true, [-1, 0], a === x0, up);
  }
  /* What lies in the gaps: gray and tan dust, higher and lower, fallen through every few inches; and packed dirt that closes them where they come out at the deck's side.
     The gap is far too narrow for the page's shadows, so its shade is worked out here: the lamp comes over the board on its own side, the attic's light through the slot */
  const TAN = tone('#a08c70'), GRAY = tone('#8d8984'), seamsAt = [[[x0, seam], [x1, seam]], [[x0 + long, z0], [x0 + long, seam]], [[x0 + long / 2, seam], [x0 + long / 2, z1]]];
  for (const [a, b] of seamsAt) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .15), q = [(b[1] - a[1]) / l * .16, -(b[0] - a[0]) / l * .16], f0 = a[0] * .37 + a[1];
    const over = (q[0] * SUN[0] + q[1] * SUN[1]) / .16;                                         // so far to the side the lamp's light comes for each inch down
    const rows = [-1, -.55, -.27, 0, .27, .55, 1].map(k => Array.from({ length: n + 1 }, (_, i) => {
      const v = .15 + i / n * (l - .3), w = v + f0 + .12 * k, lost = soft(-.1, .5, wander(w * .62, 60) + .6 * wander(w * .19, 64) - .1);
      const lump = wander(w * 2.1, 70 + k * 3) + .6 * wander(w * 5.3, 90 + k * 5), gray = .5 + .5 * wander(w * .8, 81), f = v / l;
      const deep = Math.max(.03, .1 - .06 * wander(w * .37, 62) - .03 * lump - .03 * k * wander(w * .4, 66) - .04 * k * k + .1 * lost);
      const lit = soft(-.03, .05, gap / 2 - k * .16 * Math.sign(over) - deep * Math.abs(over)), light = (.82 + .22 * lump) * mix(.5, 1, lit) * (1 - .88 * lost);
      return lint.point(mix(a[0], b[0], f) + k * q[0], -deep, mix(a[1], b[1], f) + k * q[1], .5 * lump, 1, .4 * lump, v, k * .16,
        TAN.map((v, c) => mix(v, GRAY[c], gray) * light), gap / 2 / Math.hypot(gap / 2, deep));
    }));
    for (let k = 1; k < rows.length; k++) lint.band(rows[k - 1], rows[k]);
    for (const [e, inward] of [[a, 1], [b, -1]]) if (e[0] === x0 || e[0] === x1 || e[1] === z0 || e[1] === z1) {
      const w = [(b[0] - a[0]) / l * inward, (b[1] - a[1]) / l * inward], t = tone('#6a5c4a'), at = [e[0] + w[0] * .14, e[1] + w[1] * .14];
      const ids = [[-1, -.2], [1, -.2], [1, -T], [-1, -T]].map(([k, y]) => dark.point(at[0] + k * q[0], y, at[1] + k * q[1], -w[0], 0, -w[1], 0, 0, t, .3));
      dark.quad(...ids); dark.quad(...[...ids].reverse());
    }
  }

  /* a sheet's rim is not a drawn line. Every inch or three there is a splinter: sawn across the grain a short one, that stands out over the joint or has come out of the
     face and left a dark place; along the grain it is long and narrow */
  const torn = (s, end, k) => {
    const across = end === 'x', [from, to] = across ? s.z : s.x, into = k ? -1 : 1;
    for (let v = from + d.in(.4, 2); v < to - .3; v += across ? d.in(1, 3) : d.in(2, 9)) {
      const [x, z] = across ? outline(s, s.x[k], v) : outline(s, v, s.z[k]), l = across ? d.in(.03, .1) : d.in(.3, 1.3), w = across ? d.in(.008, .02) : d.in(.012, .03);
      const over = across && d() < .55, e = into * r * (over ? 1 : across ? .1 : .5), tip = e + into * l * (over ? -.7 : 1), lean = d.in(-.3, .3) * l, t = over ? d.in(.85, 1.05) : d.in(.5, .75);
      const c = across ? [[x + e, z - w], [x + tip, z + lean], [x + e, z + w]] : [[x, z + e], [x + l * .4, z + e + into * w], [x + l, z + e]];
      const turned = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]) > 0;
      top.tri(...(turned ? [c[0], c[2], c[1]] : c).map(([X, Z]) => top.point(X, lift(s, X, Z) + .003, Z, 0, 1, 0, s.u(X), s.v(Z), color(X, Z).map(v => Math.min(1, v * t)), .8)));
    }
  };
  const inside = (v, [a, b]) => v > a + 1 && v < b - 1;
  const chips = () => { for (const s of sheets) for (const k of [0, 1]) { if (inside(s.x[k], D.x)) torn(s, 'x', k); if (inside(s.z[k], D.z)) torn(s, 'z', k); } };

  /* nails: a row over every board of the frame, close together where a sheet ends. A flat gray head driven flush, dented by the hammer, and one thin dark line round it */
  const nail = (x, z) => {
    x += d.in(-.12, .12); z += d.in(-.5, .5);
    const R = SIZE.deckNailHeadDia / 2, k = 22, s = on(x, z), y = lift(s, x, z) + .004, a = d() * 6, dull = d.in(.74, 1), t = [dull, dull, dull * d.in(.93, 1)];
    const rim = Array.from({ length: k }, (_, i) => [Math.cos(i / k * turn + a), Math.sin(i / k * turn + a)]), f = d() * 60, own = Math.floor(d() * 4), lean = [d.in(-.06, .06), d.in(-.06, .06)];
    // the line round it is darker and lighter by turns; the head is not quite flat and shows its own quarter of nailHeads()
    const line = (R, y, t, sky) => rim.map(([c, q]) => {
      const k = t * (1 + .5 * wander(c * 1.3 + f, q * 1.3 + 30)); return top.point(x + c * R, y, z + q * R, 0, 1, 0, s.u(x + c * R), s.v(z + q * R), [k, k * .87, k * .76], sky);
    });
    const head = (c, q, part, up, slope, sky) => {
      const u = c * part * R, v = q * part * R, [m, n] = lean.map((l, i) => l + .13 * wander(u * 14 + f, v * 14 + 9 * i));
      return nails.point(x + u, y + up, z + v, c * slope + m, 1, q * slope + n, (c * part * .47 + .5 + own % 2) / 2, (q * part * .47 + .5 + (own >> 1)) / 2, t, sky);
    };
    const H = [[1, 0, .2, .8], [.86, .003, .1, .9], [.45, .004, 0, .95]].map(o => rim.map(([c, q]) => head(c, q, ...o))), m = head(0, 0, 0, .004, 0, .95),
      A = line(R * .97, y - .001, .07, .35), B = line(R * 1.13, y - .0015, .3, .6);
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k; top.quad(A[i], A[j], B[j], B[i]); nails.tri(m, H[2][j], H[2][i]); for (const n of [0, 1]) nails.quad(H[n][i], H[n + 1][i], H[n + 1][j], H[n][j]);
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

  /* a thin line on the wood: the same grain, only darker. corners go round against the clock seen from above */
  const mark = (corners, tint, up = .003) => {
    const s = on(...corners[0]), t = Array.isArray(tint) ? tint : [tint, tint, tint],
      ids = corners.map(([x, z]) => top.point(x, lift(s, x, z) + up, z, 0, 1, 0, s.u(x), s.v(z), color(x, z).map((c, k) => c * t[k])));
    for (let k = 2; k < ids.length; k++) top.tri(ids[0], ids[k - 1], ids[k]);
  };
  /* a scratch: a row of [one side, middle, other side, how dark the middle is]: soft on both sides */
  const scratch = row => {
    const s = on(...row[0][1]), ids = row.map(([a, m, b, t]) => [[a, 1], [m, t], [b, 1]].map(([[x, z], k]) =>
      top.point(x, lift(s, x, z) + .003, z, 0, 1, 0, s.u(x), s.v(z), color(x, z).map((c, i) => c * mix(1, k, [.92, 1, 1.05][i])))));
    for (let i = 1; i < ids.length; i++) for (const k of [0, 1]) top.quad(ids[i - 1][k + 1], ids[i][k + 1], ids[i][k], ids[i - 1][k]);
  };
  chips();
  /* how it was used, place by place: dust lies thick toward the wool and under the equipment, and is rubbed away and trodden in where he works */
  const used = new Used(D), old = hills(54), fine = hills(55), grit = hills(56);
  const within = (v, [a, b], out, in_) => soft(-out, in_, v - a) * soft(-out, in_, b - v);
  const seams = (x, z) => Math.min(Math.abs(z - seam), Math.abs(x - x0 - (z < seam ? long : long / 2)));
  const knees = [[lane.x[0] + 13, lane.z[0] + 8], [lane.x[0] + 30, lane.z[0] + 7]];              // where he kneels, once at each door
  used.fill((x, z) => {
    const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z), n = broad(x * .055 + 7, z * .11), f = fine(x * .28, z * .62), g = grit(x * 1.4, z * 2.6);
    const kneel = knees.reduce((m, [a, b]) => Math.max(m, Math.exp(-(((x - a) / 7.5) ** 2) - ((z - b) / 5) ** 2)), 0);
    const walk = within(z, [38, 48], 5, 3) * (.6 + .4 * n);                                       // on past the coil and back along the front
    const rub = clamp(.72 * within(x, lane.x, 7, 6) * within(z, lane.z, 5, 4) + .75 * kneel + .4 * walk, 0, 1) * (.84 + .16 * f);
    const roof = roofs.reduce((m, r) => Math.max(m, soft(-5, 4, Math.min(x - r.x[0], r.x[1] - x, z - r.z[0], r.z[1] - z))), 0);
    const dust = (.36 + .12 * n + .5 * (1 - soft(0, 15 + 7 * n, edge)) + .34 * roof) * (1 - .92 * rub) + .05 * f + .05 * g;
    const dirt = rub * (.32 + .16 * f + .1 * g) + .4 * (1 - soft(.05, .8 + .3 * f, seams(x, z))) + .1 * soft(.1, .8, fine(x * .11 + 30, z * .2));
    return [dust, dirt, 0, soft(-.05, .75, .85 * old(x * .075, z * .17) + .3 * f + .1 * g) * (1 - .35 * rub)];
  });
  /* the soft shade of something small that lies on the wood, deepest in the middle: the deck's own points are too far apart for it */
  const shade = (x, z, long, wide, a, deep = .25) => used.draw(x, z, long, wide, a, [0, 0, 1 - deep, 0], (u, v) => 1 - soft(.25, 1, Math.hypot(u, v)));
  return { mark, scratch, height, shade, used, seams: seamsAt, joint: (a, b) => on(...a) !== on(...b) };  // joint: is there one between these two places
}

/** Four worn nail heads in one picture, 2 x 2: gray steel under a dirty film that is rubbed off here and there, dents of the hammer, fine scratches. */
function nailHeads() {
  const W = 64, a = new Uint8Array(W * W * 16), d = dice(61), film = hills(62), fine = hills(63);
  for (let q = 0; q < 4; q++) {
    const dents = Array.from({ length: 5 }, () => [d.in(-.7, .7), d.in(-.7, .7), d.in(.1, .3)]), lines = Array.from({ length: 7 }, () => [d() * 3.14, d.in(-.8, .8), d.in(.04, .1)]);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = (i + .5) / W * 2 - 1, y = (j + .5) / W * 2 - 1, n = q * 30, r = Math.hypot(x, y);
      let v = .6 + .1 * film(x * 1.3 + n, y * 1.3) + .05 * film(x * 4 + n, y * 4 + 7) + .05 * fine(x * 26 + n, y * 26) - .14 * soft(.72, 1, r);
      // one side of a dent is lit, the other is not
      for (const [u, w, k] of dents) { const p = Math.hypot(x - u, y - w) / k; if (p < 1) v += .16 * (1 - p * p) * p * ((x - u) * .6 - (y - w) * .8) / k; }
      for (const [t, o, k] of lines) v += k * (1 - soft(.012, .03, Math.abs(x * Math.sin(t) - y * Math.cos(t) - o))) * soft(-.1, .5, film(x * 2 + o * 9, y * 2 + n));
      const k = 4 * (((q >> 1) * W + j) * W * 2 + (q % 2) * W + i), old = .95 - .05 * film(x * 2 + n + 9, y * 2); a.set([v, v * .97, v * old, 1].map(c => 255 * clamp(c, 0, 1)), k);
    }
  }
  return picture(new THREE.DataTexture(a, W * 2, W * 2));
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

/** What years of service calls leave behind: scuffs, boot prints, three drops of duct sealant, one lost screw, crumbs. Nothing that needs work. */
function signs({ lint, paste, zinc }, { scratch, height, shade, used, joint }, D, L, lane) {
  const d = dice(77), wear = hills(76), pick = list => list[Math.floor(d() * list.length)], front = L.boxes.unit.z[1], [x0, x1] = D.x, [, z1] = D.z;
  for (let i = 0; i < SIZE.scuffs; i++) {                                                        // scuffs and scratches, most of them where feet go
    const x = i % 4 ? d.in(lane.x[0], lane.x[1]) : d.in(x0 + 6, x1 - 6), z = d.in(front + 6, z1 - 3), a = d.in(-.6, .6) + (d() < .3 ? 1.3 : 0),
      l = d.in(.8, 3.6), w = d.in(.014, .04), bend = d.in(-.12, .12), t = d.in(.45, .72), n = 10, f = i * 7;
    const at = (s, o) => {
      const u = s * l, v = bend * l * (s - .5) ** 2 * 4 + .02 * l * wear(s * 2.2 + f, 5) + o; return [x + u * Math.cos(a) - v * Math.sin(a), z - u * Math.sin(a) - v * Math.cos(a)];
    };
    if (joint(at(0, 0), at(1, 0))) continue;
    // its strength and width come and go, and both ends run out
    scratch(Array.from({ length: n + 1 }, (_, k) => {
      const s = k / n, end = Math.sqrt(Math.sin(Math.PI * clamp(s, .015, .985))), on = clamp(.55 + .8 * wear(s * (2.5 + 1.4 * l) + f, 9), .06, 1) * end, half = w * (.35 + .65 * on);
      return [at(s, -half), at(s, 0), at(s, half), 1 - (1 - t) * on];
    }));
  }
  /* and broad ones, where something was dragged through the dust or a shoe turned */
  for (let i = 0; i < SIZE.scuffs; i++) {
    const x = i % 4 ? d.in(lane.x[0] - 4, lane.x[1] + 14) : d.in(x0 + 8, x1 - 8), z = d.in(front + 5, z1 - 3), l = d.in(3, 12), w = d.in(.5, 1.8);
    const f = hills(400 + i), dirty = d.in(-.1, .3), a = d.in(-.7, .7) + (d() < .3 ? 1.4 : 0);
    used.draw(x, z, l, w, a, [-.55, dirty, 0, 0], (u, v) => (1 - soft(.2, 1, Math.abs(u) + .3 * f(v * 3, 9))) * (1 - v * v) * soft(-.15, .5, f(u * .7 + 5, v * w * 5)));
  }
  /* boot prints in the dust: the heel and the ball of the foot with their lugs, the outer side pressed harder than the inner one */
  const print = (x, z, a, strong, seed) => {
    const worn = hills(seed);
    const half = s => s < 4.4 ? 1.42 - .3 * soft(2.6, 4.4, s) - .5 * (1 - soft(0, 1, s)) : 1.95 - .55 * (1 - soft(5, 7, s)) - .95 * soft(9.2, 11.6, s);
    used.draw(x + 6 * Math.cos(a), z - 6 * Math.sin(a), 12.4, 4.4, a, [-.85 * strong, .55 * strong, 0, 0], (u, v) => {
      const s = u * 6.2 + 6, w = v * 2.2, inner = half(s) - Math.abs(w), arch = Math.max(1 - soft(3.3, 3.5, s), soft(5.5, 5.8, s));      // s from the heel on
      const sole = soft(0, .14, inner) * soft(0, .12, s) * soft(12, 11.8, s) * arch; if (sole <= 0) return 0;
      const rim = inner < .62, wave = rim ? (s + .2 * Math.sign(w)) / .74 : (s + Math.abs(w) * .7) / .95, p = Math.abs((wave % 1 + 1) % 1 - .5) * 2;
      const groove = rim ? .66 : .5, lug = (1 - soft(groove, groove + .16, p)) * (rim ? 1 - soft(.52, .6, inner) : 1);
      return sole * (.18 + .82 * lug) * clamp(.72 + .55 * worn(s * .5, w * .6) + .3 * worn(s * 2.4 + 9, w * 2.4) - (w > 0 ? .22 : 0), 0, 1);
    });
  };
  print(lane.x[1] - 8, front + 16, 1.12, 1, 78); print(lane.x[1] + 20, front + 16, .55, .6, 79); print(lane.x[0] + 9, front + 21, 1.9, .5, 80);
  const drop = (x, z, r, high, smear = 0) => {                                                   // a drop that ran out flat and dried; smear: a finger or a shoe drew it out
    const y = height(x, z), n = 46, old = tone('#d6cfc6'), w = hills(Math.round(x * 100)), out = (c, q) => 1 + .32 * w(c * 1.1 + 9, q * 1.1 + 9) + .16 * w(c * 2.3 + 5, q * 2.3 + 5) + .03 * w(c * 4.5, q * 4.5 + 7) + smear * soft(.55, 1, c * .8 + q * .6),
      form = [[1, .001, .4], [.97, .34, .6], [.88, .66, 1.6], [.72, .84, 4], [.5, .95, 9], [.26, .93, 30]];
    const rows = form.map(([k, h, up], m) => Array.from({ length: n + 1 }, (_, i) => {
      const a = i / n * turn, c = Math.cos(a), q = Math.sin(a), R = r * k * out(c, q), l = Math.hypot(1, up), thin = smear * soft(.55, 1, c * .8 + q * .6) ? .5 : 1;
      return paste.point(x + c * R, y + h * high * thin * (1 + .3 * w(c * 2 * k + 20, q * 2 * k)), z + q * R, c / l, up / l, q / l, x + c * R, z + q * R, old, m ? 1 : .6);
    }));
    shade(x, z, r * 2.7, r * 2.7, 0, .1); shade(x + .5 * high, z - .8 * high, r * 2.7, r * 2.7, 0, .3);
    const m = paste.point(x, y + high * .9, z, 0, 1, 0, x, z, old);
    for (let i = 1; i < rows.length; i++) paste.band(rows[i], rows[i - 1]);
    for (let i = 0; i < n; i++) paste.tri(m, rows[5][i + 1], rows[5][i]);
  };
  const seam = L.boxes.plenum.x[0], under = L.boxes.coil.z[1];                                   // in front of the joint they dripped from
  [[1.4, 10.6, 1], [2.3, 11.4, .75], [.7, 11.8, .6]].forEach(([dx, dz, k], i) => {
    drop(seam + dx, under + dz, SIZE.masticDropRadius[i], SIZE.masticDropHigh * k * .7, i === 1 ? 1.5 : 0);
  });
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
      r = d.in(...SIZE.crumbAcross) / 2, a = d() * 6.3, wood = d() < .55, y = height(x, z) + .002; if (joint([x - .12, z - .12], [x + .12, z + .12])) continue;
    // five or six uneven corners; one in five is a splinter
    const t = tone(wood ? '#cdb48c' : pick(['#5b4a3a', '#6a5846', '#84705a'])), thin = d() < .2 ? d.in(.12, .25) : d.in(.6, 1), long = thin < .5 ? d.in(1.8, 3.4) : 1;
    const n = 5 + Math.round(d()), c = Math.cos(a), s = Math.sin(a), up = r * d.in(.25, .6);
    const at = (u, v, h, k) => lint.point(x + u * c - v * s, y + h, z + u * s + v * c, u / r * .5, 1, v / r * .5, 0, 0, t.map(v => v * k), .8), m = at(r * d.in(-.2, .2), 0, up, 1);
    const rim = Array.from({ length: n }, (_, i) => { const b = (i + d.in(-.3, .3)) / n * turn, R = r * d.in(.6, 1.1); return at(Math.cos(b) * R * long, Math.sin(b) * R * thin, 0, .8); });
    for (let i = 0; i < n; i++) lint.tri(m, rim[(i + 1) % n], rim[i]);
  }
}

// ------------------------------------------------------------------------------------------------ all of it
/** The wood. Adds the joists, the frame and the deck to the thing "floor", and the short 2x4s to the thing "stand". */
export function framing(world, L) {
  const F = L.floor, B = L.boxes, D = deckBox(L), P = L.piece || { x: F.x, z: F.z }, floor = world.by.floor || world.add(new Thing({ id: 'floor' }));
  const S = Object.fromEntries(['top', 'edge', 'dark', 'lint', 'paste', 'zinc', 'nails', 'wood', 'dry'].map(k => [k, new Shape()]));

  const touch = { x: [...L.stand.flatMap(f => [f.x - SIZE.standWide / 2, f.x + SIZE.standWide / 2]), ...(B.pan ? B.pan.x : [])],
    z: [...(L.stand[0]?.z || []), ...(B.pan ? B.pan.z : [])] };
  const lane = { x: [B.unit.x[0] - 2, B.unit.x[1] + 8], z: [B.unit.z[1] + 3, B.unit.z[1] + 3 + SIZE.laneWide] };
  const wood = deck(S, D, touch, lane, ['ret', 'unit', 'coil', 'plenum'].map(k => B[k]).filter(Boolean));
  stamp(wood.mark, [D.x[1] - 13, D.z[1] - 8], .05, 301); stamp(wood.mark, [D.x[0] + 9, D.z[1] - 13], Math.PI / 2 + .04, 302);
  signs(S, wood, D, L, lane); floor.wood = wood;                                                 // insulation.js lays its own shade on it

  /* the frame: boards on edge under the deck, 2x6 on 2x6 on the joists. Only the four outer ones show, where the insulation dips; gone gray, so their tint
     takes some of the shared wood's yellow away */
  const { rimThick: t, rimHigh: h, rimPastDeck: g } = SIZE, y = -SIZE.deckThick - h / 2 - .02, x0 = D.x[0] - g, x1 = D.x[1] + g, z0 = D.z[0] - g,
    z1 = D.z[1] + g;
  const rim = { wide: t, high: h, step: 4 }, across = { way: 'z', long: z1 - z0 - 2 * t };
  board(S.wood, { ...rim, at: [x0, y, z1 - t / 2], way: 'x', long: x1 - x0, seed: 61, tint: '#C6CCDC' });
  board(S.wood, { ...rim, at: [x0, y, z0 + t / 2], way: 'x', long: x1 - x0, step: 8, seed: 62, tint: '#C2C6D2' });
  board(S.wood, { ...rim, ...across, at: [x0 + t / 2, y, z0 + t], seed: 63, tint: '#C4C9D8' });
  board(S.wood, { ...rim, ...across, at: [x1 - t / 2, y, z0 + t], seed: 64, tint: '#C4C9D8' });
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

  const surfaces = { top: 'plywood', edge: 'plywood', dark: 'gasket', lint: 'fluff', paste: 'paste', zinc: 'cut', nails: 'steel', wood: 'wood', dry: 'drywall' };
  const fiber = fibers();
  for (const k in surfaces) {
    const m = S[k].mesh();
    if (k === 'nails') {                                                                         // dull with age: the lamp must not turn a head into a white button
      m.userData.picture = nailHeads();
      m.onBeforeRender = () => { const q = m.userData.pair; if (q) for (const x of [q.solid, q.faded]) { x.roughness = .6; x.metalness = .3; x.color.set('#ffffff'); } };
    }
    floor.add(surfaces[k] === 'plywood' ? usedWood(m, wood.used, fiber) : m, surfaces[k]);
  }

  const hand = (t, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2)); world.picks.add(t.pick(m)); return m;
  };
  /* the furnace's feet are there already. If they have no stand-ins for the finger, each mesh gets one: a single box round it all would hide the equipment */
  const feet = world.by.stand;
  if (feet) {
    feet.name = 'Heater feet';
    if (!feet.picks.length) for (const { min, max } of feet.meshes.map(m => new THREE.Box3().setFromObject(m))) hand(feet, [min.x, max.x], [min.y, max.y], [min.z, max.z]);
  }
  /* over the straps: a short piece of the attic's own 2x4, on edge, sawn off at both ends. It goes with the box that hangs from it */
  L.straps.forEach(({ wood: w, on: held }, i) => {
    const t = thing(world, held, world.by[held]?.name || ''), over = new Shape(), ends = new Shape(),
      at = [(w.x[0] + w.x[1]) / 2, (w.y[0] + w.y[1]) / 2, w.z[0]], form = { long: w.z[1] - w.z[0], wide: w.x[1] - w.x[0], high: w.y[1] - w.y[0] };
    board(over, { at, way: 'z', ...form, step: 1.4, seed: 71 + i * 6, ends, cell: i * 2 % 6, bow: .03 }); hand(t, w.x, w.y, w.z).userData.over = true;      // over: a name's line ends on the box, not up here
    t.add(over.mesh(), 'wood'); t.add(ends.mesh(), 'wood').userData.picture = endGrain();
  });
}
