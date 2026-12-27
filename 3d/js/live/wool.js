// The bed of loose wool as a real shape. Its height is worked out for points as close together as the screen can show them, and all its light for the same points:
// for a dot of the screen only its own fibers are left to look up. Where it lies, how high, and what its picture shows comes from insulation.js.
import * as THREE from 'three';
import { HEAD, SHADOW, film } from '../dots.js';
import { soon } from '../sure.js';

const M = 24, LESS = 17, SLACK = 1.15;                         // a tile has so many squares each way, or only so many where they are enough: its points may lie so many times as far apart as asked for (a full one's a little more)
const SIZES = [[M, M], [M, LESS], [LESS, LESS]];               // the squares across and deep of the three grids there are; the middle one is also laid turned, a quarter round
const ROOT = 20, LEAF = 4, CELL = 2.5;                         // inches: the pieces it is looked through in, down to how small each gets a measure of its own, and the squares in which its slopes are known
const FINE = 1.35, FIELD = 1.8, PALE = 1.6, BANK = 1;              // how far apart its points lie, by the smallest thing the height picture still shows there (three dots of the screen): over the boards, where one sees its edge, and beside them; so many times that far once it has faded
const SKIM = 6;                                                // inches: a line of sight that skims the wool may go into the rough mesh over it so far before it meets it
const THIN = .16;                                              // inches: over the boards, across the wood's edge, no farther apart than that
const DROP = .3, WALL = 22;                                    // a tile's rim hangs down so far, so that no slit shows beside a neighbor with other points; and so far at the outer rim, where all is the page's color: past the ceiling board under it, or that would show as a pale strip when one looks at it from outside
const CELLS = 4;                                               // inches: the squares of the coarse picture of how high the rough mesh over it reaches
const HAIR = .14, WIDE = 3;                                    // so high over the wool its single fibers still show, against the boards behind them; the points of the shape on which they are looked for lie so many times as far apart
const n = v => v.toFixed(4), NOTHING = new Float32Array(16);
const KINDS = ['field', 'fieldNear', 'over', 'overNear', 'hair'], WAYS = ['full', 'depth'];      // its parts, in the order in which they are drawn: beside the boards, over them, and the single fibers along its edge. Near: with the search of build 1, for what is faded: see twice() in FRAG. And their programs: as they look, solid (uFaint = 2) or so far faded, or only where they are
const OWNS = Object.entries({ uHigh: 6, uMean: 7, uLaid: 8, uCover: 9, uLies: 10, uTops: 11, uGets: 12, uBed: 13, uFolds: 14, uTone: 15 }), PLACES = { uDirt: 0, uSky: 5, ...Object.fromEntries(OWNS) }, RESTS = { ...PLACES, uLamps: 2, uSure: 3, uSureFar: 4 };      // which picture lies in which of the chip's places
/* its own numbers: what stays goes over once, and with every step how many inches a dot of the screen covers an inch away, and how strong it is */
const OWN = `
uniform vec4 uOwn[36]; uniform samplerCube uSky; uniform sampler2D uDirt, uHigh, uMean, uLaid, uCover, uLies, uTops, uGets, uBed, uFolds, uTone;
#define uPatch uOwn
#define uMeanAt uOwn[32]
#define uCoverAt uOwn[33]
#define uBoards uOwn[34]
#define uTop uOwn[35].x
#define uDot uThing[3].x
`;

/** A x B squares with a rim that hangs down. Its points go in narrow bands: a chip remembers only the last few. Each also says what part of the tile a square is at most. */
function grid(A, B) {
  const P = [], I = [], at = (i, j) => j * (A + 1) + i, put = (x, z, s) => P.push(x / A * 65535, s * 65535, z / B * 65535, 65535 / Math.min(A, B)) / 4 - 1, band = 16;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) put(i, j, 0);
  for (let b = 0; b < A; b += band) for (let j = 0; j < B; j++) for (let i = b; i < Math.min(A, b + band); i++) { const q = at(i, j), r = at(i, j + 1); I.push(q, r, q + 1, q + 1, r, r + 1); }
  for (const [n, f] of [[A, t => [t, B]], [B, t => [A, B - t]], [A, t => [A - t, 0]], [B, t => [0, t]]]) for (let t = 0, was = 0; t <= n; t++) {
    const [i, j] = f(t), low = put(i, j, 1), up = at(i, j); if (t) { const [a, b] = f(t - 1), up0 = at(a, b); I.push(up0, was, up, up, was, low); } was = low;
  }
  return { P: new Uint16Array(P), I: new Uint16Array(I) };
}

export class Wool {
  /**
   * own    the numbers and pictures of insulation.js: uHigh, uMean, uLaid, uPatch, uMeanAt, uBoards, and uBed, its own picture
   * how    BRIGHT, MIDDLE, KEEN, CLUMPS, GLARE, RELIEF, SMOOTH, LIFT, LEAN, RIM, BED: see there
   * at     { x, z } from where to where there is a floor; in: how far in over the deck wool can lie; far(x, z): 1 = there it has faded into the page; height(x, z): its middling top; there(x, z, w, h): is there any in that piece?
   * cover  the rough mesh over it, which carries its color and its soft shade
   */
  constructor({ own, how, at, cover }) {
    Object.assign(this, { how, at, cover }); this.v = 1; this.way = 'solid';
    const c = cover.geometry.boundingBox || (cover.geometry.computeBoundingBox(), cover.geometry.boundingBox), x = own.uMeanAt.value.x, z = own.uMeanAt.value.y, w = 1 / own.uMeanAt.value.z, h = 1 / own.uMeanAt.value.w;
    this.low = c.min.y; this.high = c.max.y + 1;
    this.own = { ...own, uCover: { value: null }, uTone: { value: null }, uLies: { value: null }, uGets: { value: null }, uFolds: { value: null }, uTops: { value: this.tops(x, z, w, h) }, uCoverAt: { value: new THREE.Vector4(x, z, 1 / w, 1 / h) } };
    const a = this.fixed = new Float32Array(4 * 36), o = this.own; o.uPatch.value.forEach((p, i) => p.toArray(a, 4 * i)); [o.uMeanAt, o.uCoverAt, o.uBoards].forEach((u, i) => u.value.toArray(a, 4 * (32 + i))); a[4 * 35] = c.max.y;      // see OWN
    this.size = [Math.round(w * 4), Math.round(h * 4)]; this.grids = SIZES.map(s => grid(...s)); this.slopes(); this.roots = this.lay(); this.sets = Object.fromEntries(KINDS.map(k => [k, SIZES.map(() => ({ t: [], n: 0, from: 0 }))])); this.tiles = { t: new Float32Array(4 * 1024), news: true }; this.slit = this.rim();
  }

  /** How high the rough mesh reaches at most in every square and in those round it: so a line of sight can go over it in big steps. */
  tops(x0, z0, w, h) {
    const g = this.cover.geometry, p = g.attributes.position, I = g.index.array, A = Math.ceil(w / CELLS), B = Math.ceil(h / CELLS), H = new Float32Array(A * B).fill(-9), at = (v, o, n) => Math.min(n - 1, Math.max(0, Math.floor((v - o) / CELLS)));
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]], y = Math.max(p.getY(a), p.getY(b), p.getY(c)), X = [a, b, c].map(k => p.getX(k)), Z = [a, b, c].map(k => p.getZ(k));
      for (let v = at(Math.min(...Z), z0, B) - 1; v <= at(Math.max(...Z), z0, B) + 1; v++) for (let u = at(Math.min(...X), x0, A) - 1; u <= at(Math.max(...X), x0, A) + 1; u++) if (u >= 0 && v >= 0 && u < A && v < B) H[v * A + u] = Math.max(H[v * A + u], y);
    }
    const t = new THREE.DataTexture(Uint16Array.from(H, v => THREE.DataUtils.toHalfFloat(v + .01)), A, B, THREE.RedFormat, THREE.HalfFloatType); t.needsUpdate = true; return t;
  }

  /** The bed starts a little higher than the boards. Looked out over them, a line of sight that passes under that shows no wool: a narrow dark gap. So a strip without color stands there: the wool behind it is not drawn. A row of corners, as in js/runs.js; those of its lower rim say how high the upper one is: -1 - that. See SLIT. */
  rim() {
    const g = this.cover.geometry, p = g.attributes.position, I = g.index.array, once = new Map(), [a, b, c, d] = this.own.uBoards.value.toArray(), P = [];
    for (let i = 0; i < I.length; i++) { const u = I[i], v = I[i % 3 === 2 ? i - 2 : i + 1], back = v + '|' + u; if (once.has(back)) once.delete(back); else once.set(u + '|' + v, [u, v]); }
    for (const [u, v] of once.values()) {
      const x = (p.getX(u) + p.getX(v)) / 2, z = (p.getZ(u) + p.getZ(v)) / 2; if (x < a || x > c || z < b || z > d) continue;
      const q = (k, y) => [p.getX(k), y ?? p.getY(k), p.getZ(k)]; const low = k => q(k, -1 - p.getY(k)); P.push(...q(v), ...q(u), ...low(u), ...q(v), ...low(u), ...low(v));
    }
    return { P: new Float32Array(P), I: Uint16Array.from({ length: P.length / 3 }, (_, i) => i) };
  }

  /** How steep it stands: for every square how much it leans at most to the right, to the left, to the front and to the back. And how high its lumps reach there. */
  slopes() {
    const { x, z, height } = this.at, A = this.across = Math.ceil((x[1] - x[0]) / CELL), B = this.deep = Math.ceil((z[1] - z[0]) / CELL), L = this.steep = new Float32Array(4 * A * B), T = this.hills = new Float32Array(A * B).fill(-9), h = .5;
    for (let j = 0, k = 0; j < B; j++) for (let i = 0; i < A; i++, k += 4) for (let b = .25; b < CELL; b += .5) for (let a = .25; a < CELL; a += .5) {
      const p = x[0] + i * CELL + a, q = z[0] + j * CELL + b, u = height(p - h, q) - height(p + h, q), v = height(p, q - h) - height(p, q + h);
      T[k / 4] = Math.max(T[k / 4], height(p, q) + this.how.RELIEF); L[k] = Math.max(L[k], u); L[k + 1] = Math.max(L[k + 1], -u); L[k + 2] = Math.max(L[k + 2], v); L[k + 3] = Math.max(L[k + 3], -v);
    }
  }

  /** The pieces of the floor: outside the deck, and the strips over its boards. Between them runs the wood's edge: over it the wool ends along its own fibers. */
  lay() {
    const { x, z, in: deep, there } = this.at, [a, b, c, d] = this.own.uBoards.value.toArray(), L = [];
    const piece = (x0, x1, z0, z1, over) => {
      const w = x1 - x0, h = z1 - z0, p = Math.ceil(w / ROOT), q = Math.ceil(h / ROOT);
      for (let j = 0; j < q; j++) for (let i = 0; i < p; i++) L.push([x0 + w * i / p, z0 + h * j / q, w / p, h / q, over]);
    };
    piece(x[0], x[1], z[0], b, false); piece(x[0], a, b, d, false); piece(c, x[1], b, d, false); piece(x[0], x[1], d, z[1], false);
    piece(a, c, b, b + deep, true); piece(a, a + deep, b + deep, d - deep, true); piece(c - deep, c, b + deep, d - deep, true); piece(a, c, d - deep, d, true);
    return L.filter(([x, z, w, h, over]) => this.shows(x, z, w, h) && (!over || there(x, z, w, h))).map(([x, z, w, h, over]) => this.part(x, z, w, h, over));
  }
  /** One piece, with what can be known of it whatever the eye does: how far it has faded into the page (whole: nowhere all the way), and how high its lumps reach. */
  part(x, z, w, h, over = false) {
    const { at } = this, gone = this.gone(x, z, w, h);
    return { x, z, w, h, over, top: this.top(x, z, w, h), pale: THREE.MathUtils.smoothstep(gone, .74, 1), whole: [[x, z], [x + w, z], [x, z + h], [x + w, z + h]].every(p => at.far(...p) < 1), kids: {} };
  }
  top(x, z, w, h) {
    const { at, across, deep, hills } = this, i1 = Math.min(across - 1, Math.floor((x + w - at.x[0]) / CELL)), j1 = Math.min(deep - 1, Math.floor((z + h - at.z[0]) / CELL)); let top = -9;
    for (let j = Math.max(0, Math.floor((z - at.z[0]) / CELL)); j <= j1; j++) for (let i = Math.max(0, Math.floor((x - at.x[0]) / CELL)); i <= i1; i++) top = Math.max(top, hills[j * across + i]);
    return top;
  }
  /** And what it falls into, cut p and q times. */
  parts(n, p, q) { return n.kids[2 * p + q] ||= Array.from({ length: p * q }, (_, k) => [n.x + n.w / p * (k % p), n.z + n.h / q * Math.floor(k / p), n.w / p, n.h / q]).filter(k => this.shows(...k)).map(k => this.part(...k)); }
  /** Has not all of this piece faded into the page? */
  shows(x, z, w, h) { return this.gone(x, z, w, h) < 1; }
  gone(x, z, w, h) { const [a, b] = this.at.mid; return this.at.far(a < x ? x : a > x + w ? x + w : a, b < z ? z : b > z + h ? z + h : b); }

  /** Asks for its programs: all there will ever be. Last those that are not needed at once. */
  make(P) {
    this.asks ||= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...P.S.all, ...this.own }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp sampler2D; precision highp usampler2D;
#define AT_POINTS
uniform sampler2D uLies, uMean, uLamps; uniform vec4 uCoverAt, uMeanAt, uLamp, uSides, uCast; uniform vec2 uSideLeft, uCell; uniform mat4 uToLamp; uniform mat3 uLampAxes; out vec4 lit;
${SHADOW}
void main() {
  vec2 at = gl_FragCoord.xy / vec2(textureSize(uLies, 0)); vec4 c = textureLod(uLies, at, 0.); vec3 C = vec3(uCoverAt.xy + at / uCoverAt.zw, c.r).xzy;
  if (c.r < -4.) { c = textureLod(uMean, (C.xz - uMeanAt.xy) * uMeanAt.zw, 0.); C.y = c.r; c = vec4(c.r, -c.b, -c.a, 1.); }
  vec3 F = normalize(vec3(c.g, 1., c.b)), u = uLampAxes * F; u.z = max(abs(u.z), .22); lit = vec4(lampShadow(uLamps, (uToLamp * vec4(C + F * .05, 1.)).xyz, clamp(u.xy / u.z, -4., 4.)));
}` });
    soon(P.r, this.asks); this.program(P, 'slit', 'depth'); for (const k of [...KINDS].sort((a, b) => /Near/.test(a) - /Near/.test(b))) for (const way of WAYS) if (way !== 'depth' || k === 'field' || k === 'over') this.program(P, k, way); for (const way of WAYS) this.program(P, 'rest', way);
  }
  program(P, k, way) { return P.program(`wool ${k} ${way}`, () => this.text(k, way) + (k === 'slit' ? SLIT : k === 'rest' ? REST_V : VERT), () => this.text(k, way) + (k === 'rest' ? REST_F : FRAG), null, k === 'rest' ? RESTS : PLACES); }
  text(kind, way) {
    const { BRIGHT, MIDDLE, KEEN, CLUMPS, GLARE, RELIEF, SMOOTH, LIFT, LEAN, RIM, BED } = this.how;
    const defs = { RELIEF: n(RELIEF), SOFT: n(400 * SMOOTH / BED), LEAN: n(LEAN), RIM: n(RIM), BED: n(BED), CELLS: n(CELLS), CLUMPS: n(CLUMPS), B0: n(BRIGHT[0]), B1: n(BRIGHT[1]), M0: n(MIDDLE[0]), M1: n(MIDDLE[1]), K0: n(KEEN[0]), K1: n(KEEN[1]), G0: n(GLARE[0]), G1: n(GLARE[1]), DROP: n(DROP), WALL: n(WALL), TWO: '.45', EDGE: n(.2),
      ...(/over|hair/.test(kind) && { OVER: 1 }), ...(kind === 'hair' && { HAIR: n(HAIR) }), ...(/Near/.test(kind) && { NEAR: 1 }), LIFT: n(LIFT), AWAY: way === 'depth' ? '.1' : '0.', CUT: way === 'depth' ? '.5' : '(uFaint > 1.5 ? .1 : .5)', ...(way === 'depth' && { DEPTH: 1 }) };
    return HEAD + '\n' + Object.entries(defs).map(([k, v]) => `#define ${k} ${v}`).join('\n') + OWN;
  }

  /** The rough mesh over it as pictures seen from above: the shade it got from everything round it (softly() in js/light.js), how high it lies and which way it leans, and its color, in finer steps than a byte has: they would show as faint pink and green patches. Where there is none it counts as far below. */
  shade(r) {
    this.above ||= new THREE.WebGLRenderTarget(...this.size, { count: 3, depthBuffer: false, generateMipmaps: false }); const [soft, lies, tone] = this.above.textures; lies.type = tone.type = THREE.HalfFloatType;
    const mat = (v, f) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { at: this.own.uCoverAt }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: v, fragmentShader: 'precision highp float; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; layout(location = 2) out vec4 c; ' + f });
    const none = mat('in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }', 'void main() { a = vec4(1.); b = vec4(-9., 0., 0., 1.); c = vec4(1.); }'), m = mat('in vec3 position, normal; in vec4 aTint, aSoft; uniform vec4 at; out vec4 v; out vec3 w, x; void main() { v = vec4(1., aSoft.rgb); x = aTint.rgb; w = vec3(position.y, normal.xz / max(normal.y, .05)); gl_Position = vec4((position.xz - at.xy) * at.zw * 2. - 1., 0., 1.); }', 'in vec4 v; in vec3 w, x; void main() { a = v; b = vec4(w, 1.); c = vec4(x, 1.); }');
    const S = new THREE.Scene(), all = new THREE.PlaneGeometry(2, 2), auto = r.autoClear; for (const [g, x] of [[all, none], [this.cover.geometry, m]]) { const one = new THREE.Mesh(g, x); one.frustumCulled = false; one.renderOrder = S.children.length; S.add(one); }
    r.setRenderTarget(this.above); r.autoClear = false; r.render(S, new THREE.Camera()); r.autoClear = auto; r.setRenderTarget(null); none.dispose(); m.dispose(); all.dispose();
    this.own.uCover.value = soft; this.own.uLies.value = lies; this.own.uTone.value = tone;
    const { position: p, normal: q, aTint, aSoft } = this.cover.geometry.attributes, N = new Int16Array(4 * p.count); for (let i = 0; i < p.count; i++) N.set([q.getX(i), q.getY(i), q.getZ(i)].map(v => Math.round(v * 32767)), 4 * i); this.back = { P: p.array, N, T: aTint.array, S: aSoft.array, I: this.cover.geometry.index.array };
  }

  /** And how much of the lamp's light gets there: asked once whenever the lamp's shadow picture is a new one, not for every point in every picture. */
  light(look) {
    const o = this.own;
    this.lit ||= new THREE.WebGLRenderTarget(...this.size, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }); o.uGets.value = this.lit.texture;
    look.pass(this.asks, this.lit);
  }

  /** Faded, build 1 painted it once for every fold of the rough mesh over it that the line of sight goes into: pale, grainy lines behind its crests. Where one fold turns its back to the eye another lies behind it: a small picture of how deep the nearest such place lies. See twice() in FRAG. */
  folds(P, w, h, first) {
    if (this.v < .004 || this.way === 'solid' || this.rest) return; const o = this.own.uFolds, q = P.plain('depth');
    if (o.value?.image.width !== w || o.value.image.height !== h) { if (o.value) P.forget(o.value); const t = o.value = new THREE.DepthTexture(w, h, THREE.UnsignedShortType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; }
    first(); const was = P.start(); P.into(o.value); if (P.use(q, 'casts')) { P.thing(q, NOTHING); P.plainly(this.back); } P.end(was);
  }

  /** Solid, or so far faded. */
  pose(v) { this.v = v; this.way = v > .998 ? 'solid' : 'faded'; }

  /** Draws it. way: 'solid' or 'faded', as it is; 'depth' = only where it is: faded, that is laid first, so that only what is nearest shows. (For the fibers with their one program: the search is the same.) */
  draw(P, way = this.way) {
    if (this.v < .004) return; const { gl } = P, was = P.start(), now = this.now ||= new Float32Array(16); now.set(this.u.uThing.value); now[12] = this.dot; now[15] = way === 'solid' ? 2 : this.v; let first = true; const { all } = P.S;
    const ready = q => { if (q.numbers !== this) { q.numbers = this; gl.uniform4fv(gl.getUniformLocation(q.made, 'uOwn'), this.fixed); } P.thing(q, now); }, hang = () => { first = false; P.hang([[0, gl.TEXTURE_2D, all.uDirt.value], [5, gl.TEXTURE_CUBE_MAP, all.uSky.value], ...this.rest ? ['uLamps', 'uSure', 'uSureFar'].map((n, i) => [2 + i, gl.TEXTURE_2D, all[n].value]) : [], ...OWNS.map(([n, i]) => [i, gl.TEXTURE_2D, this.own[n].value || all.uDirt.value])]); };
    if (this.rest) { const q = this.program(P, 'rest', way === 'depth' ? way : 'full'); if (P.use(q, way === 'solid' ? 'solidCut' : way)) { hang(); ready(q); P.plainly(this.back); } P.end(was); return; }
    if (way !== 'faded') { const q = this.program(P, 'slit', 'depth'); if (P.use(q, 'place')) { ready(q); P.plainly(this.slit); } }
    for (const k of KINDS) {
      const s = this.sets[k]; if (!s.some(l => l.n)) continue; const q = way === 'depth' && k !== 'hair' ? this.program(P, k.replace('Near', ''), way) : this.program(P, k, 'full'); if (!P.use(q, way === 'solid' && /over|hair/.test(k) ? k === 'hair' ? 'solidHair' : 'solidCut' : way)) break;
      if (first) hang();
      ready(q); s.forEach((l, i) => { if (l.n) P.tiles(this.grids[i], this.tiles, l.from, l.n); });
    }
    P.end(was);
  }

  /** Before every picture: which tiles the eye sees, and how many it takes. lines = how many dots the picture is high; still: it is one of those at rest, and they need none. */
  aim(cam, lines, still) {
    this.rest = still; if (this.v < .004) return; const E = cam.position, dot = this.dot = 2 * Math.tan(cam.fov * Math.PI / 360) / lines, solid = this.v > .3, first = this.way === 'solid'; if (still) return;
    const e = (this.P ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, now = [...cam.matrixWorld.elements, dot, cam.aspect, first ? 2 : solid ? 1 : 0]; if (this.was && now.every((v, i) => v === this.was[i])) return; this.was = now;
    const { low, high, steep, across, deep, at, sets } = this, { max, min, floor, ceil, sqrt, abs } = Math, pale = solid ? 1 : PALE, X = at.x[0], Z = at.z[0], Ex = E.x, Ey = E.y - 1, Ez = E.z, o = this.own.uBoards.value;
    /* what the eye sees has four sides: for each how much x and z count, and the rest for the wool's highest place there and for its lowest */
    const F = this.F ||= new Float64Array(16);
    for (let k = 0; k < 4; k++) { const i = k >> 1, s = k & 1 ? -1 : 1, b = e[7] + s * e[4 + i], d = 1.02 * e[15] + s * e[12 + i] + b * low, up = b * (high - low); F[4 * k] = e[3] + s * e[i]; F[4 * k + 1] = e[11] + s * e[8 + i]; F[4 * k + 2] = d + max(up, 0); F[4 * k + 3] = d + min(up, 0); }
    const seen = (x, z, w, h) => { let all = 2; for (let k = 0; k < 16; k += 4) { const m = F[k] * x + F[k + 1] * z, u = F[k] * w, t = F[k + 1] * h; if (m + F[k + 2] + (u > 0 ? u : 0) + (t > 0 ? t : 0) < 0) return 0; if (m + F[k + 3] + (u < 0 ? u : 0) + (t < 0 ? t : 0) < 0) all = 1; } return all; };      // 0 = the eye does not see it, 2 = it sees all of it
    for (const k of KINDS) for (const l of sets[k]) l.n = 0;
    const near = this.near ||= [...this.roots];      // solid: the nearest first, so that what a lump hides is not worked out. Faded it can be seen which comes first, where two coats lie over each other
    /* which of the three grids: with few squares where those are enough */
    const put = (s, x, z, w, h, gx, gz) => { if (!first && s !== sets.hair) s = s === sets.over ? sets.overNear : sets.fieldNear; const a = w <= LESS * SLACK * gx, b = h <= LESS * SLACK * gz, { t, n } = s[a && b ? 2 : a || b ? 1 : 0], i = 4 * n; s[a && b ? 2 : a || b ? 1 : 0].n++; t[i] = x; t[i + 1] = z; t[i + 2] = a && !b ? -w : w; t[i + 3] = h; };
    const cut = (s, n, all, gx, gz) => {
      const p = max(1, ceil(n.w / (M * gx) - .2)), q = max(1, ceil(n.h / (M * gz) - .2)), w = n.w / p, h = n.h / q; if (p * q === 1) return put(s, n.x, n.z, w, h, gx, gz);
      for (let j = 0; j < q; j++) for (let i = 0; i < p; i++) { const x = n.x + i * w, z = n.z + j * h; if ((all || seen(x, z, w, h)) && (n.whole || this.shows(x, z, w, h)) && (s !== sets.hair || lands(x, z, w, h, this.top(x, z, w, h)))) put(s, x, z, w, h, gx, gz); }
    };
    /* how far apart its points lie: as far as three dots of the screen reach there, on the ground that is seen most squarely; farther where it fades into the page. room: when it is bigger than that it is cut up in any case, and nothing more is asked */
    const gap = (n, room, fine) => {
      const { x, z, w, h } = n; let a = Ex - x - w / 2, b = Ey, c = Ez - z - h / 2; const D = sqrt(a * a + b * b + c * c); a /= D; b = max(0, b / D); c /= D; let m = 0;
      const most = fine * max(3 * D * dot, .025) / (1 - .7 * n.pale); if (room > most / .2) return most / .2;
      const l = min(SKIM, .6 / max(.05, b)), u = a * l, v = c * l, i0 = max(0, floor((x + min(0, u) - X) / CELL)), i1 = min(across - 1, floor((x + w + max(0, u) - X) / CELL)), j1 = min(deep - 1, floor((z + h + max(0, v) - Z) / CELL)), p = a > 0 ? 0 : 1, q = c > 0 ? 2 : 3, a_ = abs(a), c_ = abs(c);
      for (let j = max(0, floor((z + min(0, v) - Z) / CELL)); j <= j1; j++) for (let k = 4 * (j * across + i0), end = 4 * (j * across + i1); k <= end; k += 4) { const t = steep[k + p] * a_ + steep[k + q] * c_; if (t > m) m = t; }
      return fine * max(3 * D * dot / sqrt(min(1, max(.04, b + BANK * m))), .025) / (1 - .7 * n.pale);
    };
    const walk = (n, s, all) => {
      const { x, z, w, h } = n, hair = s === sets.hair; if (!all) { const k = seen(x, z, w, h); if (!k) return; all = k > 1; } if (hair && !lands(x, z, w, h, n.top)) return;
      const u = x > Ex ? x - Ex : Ex > x + w ? Ex - x - w : 0, v = z > Ez ? z - Ez : Ez > z + h ? Ez - z - h : 0, near = max(LEAF, .1 * sqrt(u * u + v * v + Ey * Ey)), wide = hair ? WIDE : 1, a = w > near ? w / (M * 1.2 * wide) : 0, b = h > near ? h / (M * 1.2 * wide) : 0;
      const g = gap(n, a && b ? min(a, b) : 0, (s === sets.field ? FIELD : FINE) * pale), p = a > g ? 2 : 1, q = b > g ? 2 : 1;
      if (p * q > 1) { const L = this.parts(n, p, q), c = L.length, f = first && c === p * q, i = f && p > 1 && Ex > x + w / 2 ? 1 : 0, j = f && q > 1 && Ez > z + h / 2 ? p : 0; for (let k = 0; k < c; k++) walk(L[k ^ i ^ j], s, all); return; } if (s !== sets.over) return cut(s, n, all, g * wide, g * wide);
      const f = min(g, THIN); if (min(x + w / 2 - o.x, o.z - x - w / 2) < min(z + h / 2 - o.y, o.w - z - h / 2)) cut(s, n, all, f, g); else cut(s, n, all, g, f);      // over the boards the wool gets thin within an inch: there they lie closer, across the wood's edge
    };
    /* single fibers show where a line of sight passes close over the wool and comes down on the boards: from the highest lump in this piece, seen from here, where would that be? */
    const lands = (x, z, w, h, top) => {
      if ((top += HAIR) <= 0) return false; const t = top / max(1, E.y - top), u0 = x + (x - Ex) * t, u1 = x + w + (x + w - Ex) * t, v0 = z + (z - Ez) * t, v1 = z + h + (z + h - Ez) * t;
      return max(x + w, u0, u1) > o.x + .01 && min(x, u0, u1) < o.z - .01 && max(z + h, v0, v1) > o.y + .01 && min(z, v0, v1) < o.w - .01;
    };
    if (first) { for (const n of near) { const u = max(n.x - Ex, 0, Ex - n.x - n.w), v = max(n.z - Ez, 0, Ez - n.z - n.h); n.away = u * u + v * v; } near.sort((a, b) => a.away - b.away); }
    for (const n of first ? near : this.roots) { walk(n, n.over ? sets.over : sets.field, false); walk(n, sets.hair, false); }
    let n = 0; for (const k of KINDS) for (const l of sets[k]) { l.from = n; n += l.n; } const T = this.tiles; if (4 * n > T.t.length) T.t = new Float32Array(6 * n); T.n = n; T.news = true;
    for (const k of KINDS) for (const { t, from, n } of sets[k]) for (let i = 0, j = 4 * from; i < 4 * n; i++, j++) T.t[j] = t[i];
  }
  /** How much there is to draw, and how much it takes to keep. */
  weigh() { let triangles = this.rest ? this.back.I.length / 3 : 0, bytes = this.tiles.t.byteLength; this.grids.forEach(({ P, I }, i) => { bytes += P.byteLength + I.byteLength; if (!this.rest) for (const k in this.sets) triangles += this.sets[k][i].n * I.length / 3; }); return { triangles, bytes }; }
  dispose() { for (const x of [this.above, this.lit, this.asks, this.own.uTops.value, this.own.uMean.value, this.own.uLaid.value, this.own.uFolds.value]) x?.dispose(); }
  /** The painter lets go of what of it lies on the chip. */
  leave(P) { P.leave([...this.grids, this.slit, this.tiles, this.back]); const o = this.own.uFolds; if (o.value) { P.forget(o.value); o.value = null; } }
}

/* What its fibers take of the light at P, where it looks N: from the lamp, from the small one on the viewer's forehead, and from the attic. C = where the line of sight goes into the rough mesh over it, F = how that lies there: from it come the shade
   and lit, how much of the lamp's light gets there. deep = how far off it is, gloss = what they mirror */
const LIGHT = `float bounce(float x) { return .96 * (1. - exp2((-5.55473 * x - 6.98316) * x)); }      // what the top of a fiber mirrors does not go into it
vec3 lights(vec3 P, vec3 N, vec3 C, vec3 F, vec3 V, vec4 shade, float lit, float deep, out vec3 gloss) {
  // the lamp: how near, how much in its beam, how flat it falls on it
  vec3 L = uPool.xyz - P; float d = length(L); L /= d; float pool = uPool.w * uPool.w / (d * d) * mix(uBeam.x, 1., smoothstep(.74, .99, dot(L, uWay)));
  float a = max(0., (.62 * dot(N, L) + .19) / .81) * B0 * pool * .3183; vec3 all_; all_.x = a * dot(uKey, vec3(.2126, .7152, .0722)); a *= bounce(max(0., dot(V, normalize(L + V))));
  // the small one
  vec3 eye = -(uView * vec4(C, 1.)).xyz, to = normalize(eye + vec3(-3., 7., 0.)); eye = normalize(eye);
  float b = max(0., (.62 * dot((uView * vec4(N, 0.)).xyz, to) + .19) / .81) * B1 * .3183 * mix(.3, 1., smoothstep(.90, .995, eye.z)); all_.y = b * dot(uBrow, vec3(.2126, .7152, .0722)); b *= bounce(max(0., dot(eye, normalize(to + eye))));
  // the attic's own light, as much as gets there, and a little of it mirrored
  float o = mix(.035, 1., .4 + .6 * dot(shade.gba, uState.xyz) / max(1e-4, uState.x + uState.y + uState.z)), nv = clamp(dot(F, V), 0., 1.), fx = 1. / (1.11 + 1.79 * nv), fy = .045 * exp(-4.6 * nv), one = .04 * fx + fy, rest = 1. - fx - fy, more = one * .0857 / (1. - rest * .0857) * rest;
  vec3 sky = textureLod(uSky, normalize(N + vec3(0., 3., 0.)), 20.).rgb * uSkyDim * uSkies; vec2 off = P.xz - uPool.xz + uPool.w * uWay.xz;
  float cloud = textureLod(uDirt, C.xz * .031, max(0., log2(deep * uDot * 48.))).r, low = mix(1.4, .5, smoothstep(2., 30., P.y)) * mix(uBeam.y, 1.12, exp(-dot(off, off) / 3600.)) * (.94 + .12 * cloud);
  float dim = max((1. - one - more) * sky.g, .4032 * (.78 + .44 * smoothstep(-1., 1., F.y)) * low) * o * B1; all_.z = dim - G0;
  gloss = (textureLod(uSky, F, 20.).rgb * uSkies * one + more * sky) * o;
  return shade.r * shade.r / (1. + G1 * max(0., all_.x * lit + all_.y + all_.z)) * vec3(a * lit, b, dim);      // close to the lamp an eye gets used to the white
}`;

/* Any place p over the bed: how far does it lie over the wool there? */
const SEARCH = `vec4 ends_; float lod_, much_, f_ = 0., d_, pick_ = 0., low_ = 0.; vec3 n_; vec2 uv_ = vec2(0.), oa_, ob_, on_ = vec2(0.), go_ = vec2(0.); float thick_ = .1, wide_ = 1.; mat2 ta_, tb_; bool one_;
bool wood(vec3 p) { vec4 k = vec4(p.xz - ends_.xy, ends_.zw - p.xz); return p.y < 0. && min(min(k.x, k.y), min(k.z, k.w)) > 0.; }
float share(vec2 h) { return smoothstep(-.34, .34, (f_ - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2)); }
float over(vec3 p) {      // how far p lies over the wool. n_ = which way its middling top looks there, d_ = how far p lies over that
  vec2 at = (p.xz - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.); n_ = normalize(vec3(-g.b, 1., -g.a)); d_ = (p.y - g.r) * max(n_.y, LEAN); much_ = g.g; low_ = 1. - smoothstep(-.02, .22, g.r);
  uv_ = vec2(p.x + w.g, -p.z - w.b) / BED; f_ = fract(w.r); one_ = abs(f_ - .5) > .245; pick_ = floor(w.r) + (f_ > .745 ? 1. : 0.); int k = 2 * (int(pick_) + 8);
  ta_ = mat2(uPatch[k].xy, uPatch[k].zw); oa_ = uPatch[k + 1].xy; vec2 h = vec2(textureLod(uHigh, ta_ * uv_ + oa_, lod_).r);
  if (!one_) { tb_ = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw); ob_ = uPatch[k + 3].xy; h.y = textureLod(uHigh, tb_ * uv_ + ob_, lod_).r; } h = (h * 2. - 1.) * RELIEF * much_; f_ = one_ ? 0. : share(h); return d_ - mix(h.x, h.y, f_);
}`;

const VERT = `
invariant gl_Position;
in vec4 position; in vec4 tile;      // its corner, and how wide and deep it is, below 0: turned a quarter round; position = where in it, its rim that hangs down, and what part of it one square is
out vec4 vLies, vGloss, vDot, vLight, vOff;      // vLies.w, vGloss.w: how much more red and blue it has than green
#ifdef OVER
out vec4 vOver; out vec3 vWood;
#endif
#ifdef HAIR
out vec3 vHair, vNear;
#endif
#ifdef NEAR
out vec3 vFrom;
#endif
#ifdef HAIR
float over(vec3 p, float soft) {      // how far p lies over the wool
  vec2 at = (p.xz - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.); vec2 uv = vec2(p.x + w.g, -p.z - w.b) / BED; int k = 2 * (int(floor(w.r)) + 8);
  vec2 h = (vec2(textureLod(uHigh, mat2(uPatch[k].xy, uPatch[k].zw) * uv + uPatch[k + 1].xy, soft).r, textureLod(uHigh, mat2(uPatch[k + 2].xy, uPatch[k + 2].zw) * uv + uPatch[k + 3].xy, soft).r) * 2. - 1.) * RELIEF * g.g;
  return (p.y - g.r) * max(inversesqrt(1. + dot(g.ba, g.ba)), LEAN) - mix(h.x, h.y, smoothstep(-.34, .34, (fract(w.r) - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2)));
}
#endif
float far(vec2 p) { vec2 e = abs(p - uEdge.xy) / uEdge.zw; e *= e; return smoothstep(.74, 1., sqrt(sqrt(dot(e, e)))); }      // how far it has faded into the page there
#ifndef DEPTH
${LIGHT}
#endif
void main() {
  // how high the wool lies there: its middling top, and on it the lumps of the bed's picture, laid another way in every patch
  vec2 q = tile.xy + (tile.z < 0. ? vec2(1. - position.z, position.x) : position.xz) * abs(tile.zw), at = (q - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.);
  vec3 way = vec3(-g.b, 1., -g.a), N = normalize(way), P = vec3(q.x, g.r, q.y), R = vec3(uView[0].x, uView[1].x, uView[2].x), U = vec3(uView[0].y, uView[1].y, uView[2].y), B = vec3(uView[0].z, uView[1].z, uView[2].z);
  // the lump there, for a first: how fine it is looked at is known only once it is clear where the line of sight comes in
  vec2 uv = vec2(q.x + w.g, -q.y - w.b) / BED; int k = 2 * (int(floor(w.r)) + 8); vec3 to = P - uEye;
  vec2 ua = mat2(uPatch[k].xy, uPatch[k].zw) * uv + uPatch[k + 1].xy, ub = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw) * uv + uPatch[k + 3].xy;
  { float d = length(to), soft = max(0., log2(d * uDot * SOFT) - .5 * log2(max(.05, -dot(N, to) / d))); vec2 h = (vec2(textureLod(uHigh, ua, soft).r, textureLod(uHigh, ub, soft).r) * 2. - 1.) * RELIEF * g.g; P.y += mix(h.x, h.y, smoothstep(-.34, .34, (fract(w.r) - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2))) / max(N.y, LEAN); }
  // the rough mesh over it carries its shade and the lamp's shadows, and tells how much one dot of the screen covers: C = where the line of sight first goes into that, F = how it lies there
  vec3 V = normalize(uEye - P), C = P; float side = max(length(V.xz), .05), t = min(distance(uEye, P), (uTop - P.y) / max(V.y, .01)), was = t; bool in_ = false; ivec2 most = textureSize(uTops, 0) - 1;      // was: still over it
  for (int i = 0; i < 40; i++) {
    C = P + V * t; float e = C.y - texelFetch(uTops, clamp(ivec2((C.xz - uCoverAt.xy) / CELLS), ivec2(0), most), 0).r, go = CELLS / side;
    if (e < 0. || t <= 0.) { vec4 c = textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.); e = C.y - c.r; if (e <= 0.) { in_ = true; break; } go = clamp(.8 * e, .12, 1.); }
    if (t <= 0.) break; was = t; t = max(0., t - go);
  }
  if (in_ && t < was) for (int i = 0; i < 5; i++) { float m = .5 * (was + t); C = P + V * m; if (C.y > textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r) was = m; else t = m; }
  if (in_) { C = P + V * t; vec4 c = textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.); way = vec3(c.g, 1., c.b); } else C = P;
  vec3 F = normalize(way);
  vec3 ray = C - uEye; float deep = max(1., -dot(ray, B)); ray /= deep; float into = min(dot(ray, F), -.03);      // what is smaller than three dots is left out of its height
  vec2 ux = (R - ray * (dot(F, R) / into)).xz, uy = (U - ray * (dot(F, U) / into)).xz; float soft = max(0., .25 * log2(max(1e-12, dot(ux, ux) * dot(uy, uy))) + log2(deep * uDot * SOFT)); vDot = vec4(ux.x, -ux.y, uy.x, -uy.y) * (deep * uDot / BED);
  vec2 h = (vec2(textureLod(uHigh, ua, soft).r, textureLod(uHigh, ub, soft).r) * 2. - 1.) * RELIEF * g.g; float share = smoothstep(-.34, .34, (fract(w.r) - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2));
  float lump = mix(h.x, h.y, share), big = 1. + CLUMPS * (mix(textureLod(uHigh, ua, 3.6).r, textureLod(uHigh, ub, 3.6).r, share) * 2. - 1.);
  P.y = g.r + lump / max(N.y, LEAN); vLies = vec4(uv, floor(w.r) + share, 1.);
#ifdef HAIR
  P.y += HAIR;
#endif
  V = normalize(uEye - P);
#if !defined(DEPTH) || defined(OVER)
  { // its points lie some dots apart. For every dot in between that lies higher than they say its picture moves along the line of sight: how far for so much, and how high they say it lies. d: as far as to the next point, toward the eye; steep: how it rises that way
    float d = max(abs(tile.z), tile.w) * position.w, flat_ = RELIEF * g.g / max(N.y, LEAN); vec2 go = V.xz / max(length(V.xz), .05) * d, on = uv + vec2(go.x, -go.y) / BED;
    float here = mix(textureLod(uHigh, ua, soft).r, textureLod(uHigh, ub, soft).r, share), next = mix(textureLod(uHigh, mat2(uPatch[k].xy, uPatch[k].zw) * on + uPatch[k + 1].xy, soft).r, textureLod(uHigh, mat2(uPatch[k + 2].xy, uPatch[k + 2].zw) * on + uPatch[k + 3].xy, soft).r, share);
    float steep = dot(g.ba, V.xz) + 2. * (next - here) * flat_ / d * length(V.xz); vOff = vec4(vec2(V.x, -V.z) * flat_ / (BED * clamp(V.y - steep, .5, 3.)), here * 2. - 1., soft); }
#endif
#ifndef DEPTH
#ifdef NEAR
  vFrom = P;
#endif
  // did the line of sight come out of the rough mesh once more on its way, past a nearer crest? Then it went in for the last time at D. Both folds were painted there, and which of them gave a dot its shade was as good as chance: so the middle of the two
  vec3 D = C; float two = 0.; if (in_ && t > 2.) { float s = 0.; for (int i = 0; i < 12; i++) { vec3 b = P + V * s; vec4 c = textureLod(uLies, (b.xz - uCoverAt.xy) * uCoverAt.zw, 0.); float e = c.r - b.y; if (e < .01) { if (s < t - 1.) { D = b; two = TWO; F = normalize(mix(F, normalize(vec3(c.g, 1., c.b)), two)); } break; } s += clamp(e / max(.1, V.y + dot(c.gb, V.xz)), .1, 1.5); if (s > t) break; } }
  vec4 shade = mix(textureLod(uCover, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.), textureLod(uCover, (D.xz - uCoverAt.xy) * uCoverAt.zw, 0.), two);
  vec3 tone = mix(textureLod(uTone, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.).rgb, textureLod(uTone, (D.xz - uCoverAt.xy) * uCoverAt.zw, 0.).rgb, two), gloss; shade.r = tone.g; tone *= tone / (tone.g * tone.g);
  // is the lamp's light there?
  float lit = mix(textureLod(uGets, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r, textureLod(uGets, (D.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r, two);
  vLight.xyz = lights(P, N, C, F, V, shade, lit, deep, gloss) * pow(vec2(big / M0, big / M1), vec2(K0, K1)).xyy; vGloss = vec4(gloss, tone.b); vLies.w = tone.r;
#endif
#ifndef HAIR
  { vec4 k = vec4(P.xz - uBoards.xy, uBoards.zw - P.xz); P.y -= position.y * DROP * (abs(min(min(k.x, k.y), min(k.z, k.w))) < .05 ? smoothstep(.1, .4, P.y) : 1.); }      // not where thin wool lets one look over the wood's edge: a wall would show there
#endif
  vec2 e = abs(P.xz - uEdge.xy) / uEdge.zw; e *= e; float out_ = sqrt(sqrt(dot(e, e))); 
#ifndef DEPTH
  vLight.w = smoothstep(.74, 1., out_);
#endif
#ifdef OVER
  { // where the wood ends for the wool: a little farther in where it is looked out over, or a line of what lies behind would show under its cut edge. And how high the line of sight passes over that edge (EDGE: so far in the sheets themselves end)
    vec4 k = vec4(P.xz - uBoards.xy, uBoards.zw - P.xz), l = k - .2 * vec4(step(0., V.xz), step(0., -V.xz)); float in_ = min(min(l.x, l.y), min(l.z, l.w)); vec2 far_ = (mix(k.zw, k.xy, step(0., V.xz)) - EDGE) / max(abs(V.xz), 1e-4);
    float edge = min(far_.x, far_.y), out_ = -9.; for (int i = 0; i < 40; i++) {      // and by how much does the line of sight come out over the rough mesh once more behind it, before all has faded into the page? If so, the wool shows that it meets there
      vec3 b = P - V * (edge + .1 + .4 * float(i) + .03 * float(i * i)); float c = textureLod(uLies, (b.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r; if (c > -4.) out_ = max(out_, b.y - c - 9. * smoothstep(.9, 1., far(b.xz)));
    }
    vWood = vec3(in_, P.y - V.y * edge, out_); vOver = vec4(P.y, big / M1, in_ - RIM, .015 + .12 * (1. - smoothstep(-.02, .22, textureLod(uMean, at, 0.).r)) * smoothstep(0., .3, in_ - RIM)); }
#endif
#ifdef HAIR
  // laid deeper than it is, but not under the boards, so that the wool right under it hides it: only what stands out past its outline is left
  vHair = P; { vec4 k = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz)); float t = max(0., P.y) / max(V.y, .01), go = 0., least = 9.; vec2 on = P.xz - V.xz * t, off = max(k.xy - on, on - k.zw);
    for (int i = 0; i < 32; i++) { float e = over(P - V * go, soft); least = min(least, e); if (e < -.5 || go >= t) break; go = min(t, go + max(.05 + .01 * float(i), .55 * e)); }      // the line of sight on its way down to the boards: how near does it come to the wool, and how far beside the boards does it come down? Only close to an outline is there anything to look for
    vNear = vec3(least, max(off.x, off.y), .1 + .5 * max(abs(tile.z), tile.w) * position.w); }
  { float back = .05 + 1.3 * HAIR / max(dot(V, N), .1); if (vNear.y < 1. + 4. * vNear.z) back = min(back, .9 * max(0., P.y) / max(V.y, .01)); P -= V * back; }
#else
  if (out_ > .985) P.y -= position.y * WALL;
#endif
  // faded, its depth is laid first, on the boards a little deeper than it is: of what lies on them that much shows under it as well. And never the rims that hang down behind a neighbor's top
#ifdef DEPTH
  { vec4 k = vec4(P.xz - uBoards.xy, uBoards.zw - P.xz); P -= V * (.1 * smoothstep(-2., -1.5, min(min(k.x, k.y), min(k.z, k.w))) + 5. * position.y); }
#elif !defined(HAIR)
  if (uFaint < 1.5) P -= V * 5. * position.y;
#endif
  gl_Position = uProj * uView * vec4(P, 1.);
}`;

/* the strip over the boards. When all is solid it reaches down under them: they are drawn already. Faded they come after it, so it ends where a line of sight passes over the wood's edge: under that they lie, and must not be hidden */
const SLIT = `
in vec3 position;
void main() {
  vec3 P = position; if (P.y < 0. && uFaint > 1.5) P.y = -.1; else if (P.y < 0.) {
    vec4 k = vec4(P.xz - uBoards.xy, uBoards.zw - P.xz); vec2 to = uEye.xz - P.xz, far_ = (mix(k.zw, k.xy, step(0., to)) - .2) / max(abs(to), 1e-4); float t = min(far_.x, far_.y);      // so many times as far behind it as the eye is before it the wood ends
    P.y = min(-1. - P.y, uEye.y * t / (1. + t));
  }
  gl_Position = uProj * uView * vec4(P, 1.);
}`;

const FRAG = `
out vec4 dot_;
in vec4 vLies, vGloss, vDot, vLight, vOff;
#ifdef OVER
in vec4 vOver; in vec3 vWood;
#endif
#ifdef HAIR
in vec3 vHair, vNear;
#endif
#ifdef NEAR
in vec3 vFrom;
#endif
#if defined(HAIR) || defined(NEAR)
${SEARCH}
#endif
#ifdef NEAR
vec3 rough(vec3 p) { return textureLod(uLies, (p.xz - uCoverAt.xy) * uCoverAt.zw, 0.).rgb; }      // the rough mesh over it: how high there, and how it leans
/* The search the approved picture was made with: along the line of sight in steps that get bolder on their way, from where it goes into the rough mesh. t = how far before the wool's shape that is, about; hands back how far behind the shape it meets wool, 99 = none.
   Now and then a step goes through a thin crest. */
float search(float t) {
  vec3 V = normalize(uEye - vFrom), at, last; float e; bool met = false; ends_ = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz));
  for (int i = 0; i < 3; i++) { at = vFrom + V * t; vec3 c = rough(at); t = max(0., t - clamp((at.y - c.r) / max(.1, V.y + dot(c.gb, V.xz)), -1., 1.)); }
  at = vFrom + V * t; { // so much of its picture one dot of the screen covers there: that says how fine it is looked through
    vec2 lean = rough(at).gb; vec3 F = vec3(lean.x, 1., lean.y), R = vec3(uView[0].x, uView[1].x, uView[2].x), U = vec3(uView[0].y, uView[1].y, uView[2].y), ray = at - uEye; float deep = max(1., -dot(ray, vec3(uView[0].z, uView[1].z, uView[2].z))); ray /= deep; float into = min(dot(ray, F), -.03 * length(F));
    vec2 ux = (R - ray * (dot(F, R) / into)).xz * deep * uDot, uy = (U - ray * (dot(F, U) / into)).xz * deep * uDot; lod_ = max(0., .25 * log2(max(1e-12, dot(ux, ux) * dot(uy, uy))) + log2(SOFT)); wide_ = sqrt(max(dot(ux, ux), dot(uy, uy))); }
  over(at); at += V * clamp((LIFT - d_) / max(dot(V, n_), .26), 0., 3.); last = at;
  for (int i = 0; i < 64; i++) { if (wood(at)) return 99.; e = over(at); if (e <= 0.) { met = true; break; } last = at; at -= V * max(max(.03 + .01 * float(i), .6 * wide_), (.5 + .015 * float(i)) * e); }
  if (!met) return 99.; for (int i = 0; i < 5; i++) { vec3 m = .5 * (last + at); if (over(m) <= 0.) at = m; else last = m; if (distance(last, at) < .3 * wide_) break; }
  over(at); return dot(vFrom - at, V);
}
/* Faded, build 1 painted every fold of the rough mesh that the line of sight goes into for itself, with a search of its own. Where it goes through a near one, those two end at the same place but for a hair, and the second coat took only where its hair was the shorter one. That gave the pale, grainy lines behind the crests. Is this dot one of them? */
bool twice() {
  float z = texelFetch(uFolds, ivec2(gl_FragCoord.xy) >> 1, 0).r; if (z >= gl_FragCoord.z) return false; vec3 V = normalize(uEye - vFrom); vec2 e = vec2(0.);
  for (int j = 0; j < 2; j++) {      // where did it go into that fold? From the back of the near one, or from the wool itself, toward the eye until it is out in the open
    vec3 at = j == 0 ? uEye + (vFrom - uEye) * (gl_FragCoord.z * 2. - 1. + uProj[2].z) / (z * 2. - 1. + uProj[2].z) : vFrom; for (int i = 0; i < 24; i++) { float e = rough(at).r - at.y; if (e < 0. && i > 0) break; at += V * max(.2, .7 * e); }
    e[j] = search(dot(at - vFrom, V));
  }
  return e.x <= e.y && e.y < e.x + .1;
}
#endif
#ifdef HAIR
/* Single fibers stand out past the wool's outline where the boards are behind it. The line of sight is followed until it comes down on them, and where it came nearest to the wool the picture goes on, thinner and thinner.
   When it goes through a thin crest on its way, that was too fine for the points of the shape. at = where that is, gap = how near it came there. Hands back: 0 it does not come down on them, 1 it does, 2 it meets wool */
float hair(vec2 ux, vec2 uy, out vec3 at, out float gap) {
  lod_ = max(0., .25 * log2(max(1e-12, dot(ux, ux) * dot(uy, uy))) + log2(SOFT * BED)); vec3 V = normalize(uEye - vHair), last = vHair, close = last, from, to; ends_ = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz)); at = last; gap = 9.;
  float e, h, wide = BED * sqrt(max(dot(ux, ux), dot(uy, uy))); bool past = false, hit = false;      // wide: so many inches one dot covers here
  // where would it come down on the boards? Nowhere near them, or there the wool stands well over it: then nothing of it shows, and the long way there is spared
  { vec2 s = V.xz + 1e-5 * (2. * step(0., V.xz) - 1.), a = (vHair.xz - ends_.xy + .15) / s, b = (vHair.xz - ends_.zw - .15) / s, in_ = min(a, b), out_ = max(a, b); float t = max(max(in_.x, in_.y), max(0., vHair.y) / max(V.y, 1e-4)); if (t > min(out_.x, out_.y) || over(vHair - V * t) < -.35) return 0.; }
  for (int i = 0; i < 56; i++) {
    past = wood(at); if (past) break; e = over(at); if (e <= 0. && !hit) { hit = true; from = last; to = at; } if (e < -.15) break;
    if (e < gap && !hit) { gap = e; close = at; } last = at; at -= V * max(max(.03 + .01 * float(i), .6 * wide), (.5 + .015 * float(i)) * e);
  }
  if (past && !hit) for (int i = 0; i < 5; i++) { vec3 m = .5 * (last + at); if (wood(m)) { at = m; continue; } e = over(m); if (e <= 0.) { hit = true; from = last; to = m; break; } last = m; if (e < gap) { gap = e; close = m; } }
  if (hit) { for (int i = 0; i < 5; i++) { vec3 m = .5 * (from + to); if (over(m) <= 0.) to = m; else from = m; } close = to; }
  h = max(.05, wide); if (past && !hit) for (int i = 0; i < 4; i++) {
    vec3 on = close - V * h; float p = over(close + V * h), m = wood(on) ? 9. : over(on);
    if (p < gap && p < m) { gap = max(0., p); close += V * h; } else if (m < gap) { gap = max(0., m); close -= V * h; } h *= .5;
  }
  at = close; over(at); vec2 ua = ta_ * uv_ + oa_; float light = textureGrad(uBed, ua, ta_ * ux, ta_ * uy).r, high = textureLod(uHigh, ua, 3.6).r; if (f_ > 0.) { vec2 ub = tb_ * uv_ + ob_; light = mix(light, textureGrad(uBed, ub, tb_ * ux, tb_ * uy).r, f_); high = mix(high, textureLod(uHigh, ub, 3.6).r, f_); }
  light *= 1. + CLUMPS * (high * 2. - 1.); thick_ = mix(.02, .11, smoothstep(-.03, .16, light - textureLod(uBed, ua, 4.).r)); on_ = ua; go_ = ta_ * vec2(-V.x, V.z) / (max(.15, length(V.xz)) * BED); wide_ = wide; return !past ? 0. : hit ? 2. : 1.;
}
#endif
#if defined(DEPTH) && !defined(OVER)
void main() { dot_ = vec4(1.); }
#else
void main() {
  // its fibers here: how much of the lamp's light they take, and of the attic's
  vec2 x = vDot.xy, y = vDot.zw; vec3 lies = vLies.xyz; float dark = 0.;
#ifdef HAIR
  vec3 at = vHair; float cut = 0., gap = 9.; if (vNear.x < .11 + vNear.z && vNear.x > -.15 - vNear.z && vNear.y < 1. + 4. * vNear.z) cut = hair(x, y, at, gap);
  { float off = gap * clamp(wide_ / max(1e-5, length(vec2(dFdx(gap), dFdy(gap)))), 1., 5.); if (cut == 1.) { vec2 on = on_ + go_ * off; cut = pow(clamp(1. - off / thick_, 0., 1.), 1.6) * clamp(.75 + 5. * (textureGrad(uBed, on, ta_ * x, ta_ * y).r - textureLod(uBed, on, 4.).r), 0., 1.); } }      // off: how far beside the outline, in inches of the screen. (Asked for outside that search: a chip that has to know it for all dots would search for all)
  if (cut < .06) discard; lies = vec3(uv_, pick_ + f_);
#endif
  float s = fract(lies.z); int k = 2 * (int(floor(lies.z)) + 8); if (s > .996) { k += 2; s = 0.; } mat2 m = mat2(uPatch[k].xy, uPatch[k].zw), m2 = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw);
#ifndef HAIR
  { float high = textureLod(uHigh, m * lies.xy + uPatch[k + 1].xy, vOff.w).r; if (s > .004) high = mix(high, textureLod(uHigh, m2 * lies.xy + uPatch[k + 3].xy, vOff.w).r, s); vec2 go = vOff.xy * (high * 2. - 1. - vOff.z); lies.xy += go * min(1., sqrt(max(dot(x, x), dot(y, y)) / max(dot(go, go), 1e-12))); }      // its own height: see vOff. But by one dot at most: at the foot of a steep lump it would leap on to the next one
#endif
  vec2 c = textureGrad(uBed, m * lies.xy + uPatch[k + 1].xy, m * x, m * y).rg; if (s > .004) c = mix(c, textureGrad(uBed, m2 * lies.xy + uPatch[k + 3].xy, m2 * x, m2 * y).rg, s);
#ifdef OVER
  // over the boards the wool ends along its own fibers where it gets thin
#ifdef HAIR
  vec4 l = vec4(at.xz - ends_.xy, ends_.zw - at.xz); float in_ = min(min(l.x, l.y), min(l.z, l.w)) - RIM;
  if (in_ > 0.) cut *= smoothstep(0., .05, at.y - .015 - .12 * low_ * smoothstep(0., .3, in_) - .15 * clamp(1.3 - c.g * vOver.y, 0., 1.)); cut = smoothstep(.05, .95, cut); if (cut < CUT) discard;
#else
  if (vOver.x < 0. && vWood.x > 0.) discard; float cut = 1.; if (vOver.z > 0.) cut = smoothstep(.05, .95, smoothstep(0., .05, vOver.x - vOver.w - .15 * clamp(1.3 - c.g * vOver.y, 0., 1.)));
  bool gap = cut < 1. && vWood.y > 0. && vWood.z < 0.;      // looked out past thin wool and over the boards' edge, hardly any wool shows either: there lies a narrow dark gap
#ifdef DEPTH
  if (cut < CUT && !gap) discard;
#else
  if (gap && uFaint > 1.5) { dark = .7 * (1. - cut); cut = 1.; } else if (cut < CUT) discard;
#endif
#endif
#endif
#ifdef DEPTH
  dot_ = vec4(1.);
#else
  vec2 f = pow(c, vec2(K0, K1));
  vec3 color = vec3(vLies.w, 1., vGloss.w) * (vec3(1., 1.068, 1.095) * (uKey * (vLight.x * f.x) + uBrow * (vLight.y * f.y)) + vec3(1.02, 1.05, .93) * (vLight.z * f.y));
  color = (color + vGloss.rgb) * uWhite + uTouchColor * uTouch * .05; ${film('color')}
  dot_ = vec4(mix(color, uBack, max(vLight.w, dark)), min(1., uFaint));
#ifdef NEAR
  if (twice()) dot_.a = 1. - (1. - uFaint) * (1. - uFaint);
#endif
#ifdef OVER
  if (uFaint > 1.5) dot_.a *= cut;
#endif
#endif
}
#endif`;

/* The picture at rest is drawn the way build 1 drew every one: the rough mesh over the bed, and for every dot of it the line of sight is followed until it meets wool. That sees the finest teeth of a crest and every pit. While something moves it would cost the iPad more than all the rest,
   for the few pictures at rest it does not matter. It goes in steps, bolder and bolder: a line that only skims the wool must get past it too. */
const REST_V = `
in vec3 position; in vec4 normal, aTint, aSoft;
out vec3 vAt, vNormal, vTone; out vec4 vShade;
void main() { vAt = position; vNormal = normal.xyz; vTone = aTint.rgb; vShade = vec4(1., aSoft.rgb); gl_Position = uProj * (uView * vec4(position, 1.)); }`;
const REST_F = `
in vec3 vAt, vNormal, vTone; in vec4 vShade; out vec4 dot_;
${SEARCH}
#ifndef DEPTH
uniform sampler2D uLamps;
${SHADOW}
${LIGHT}
#endif
void main() {
  vec2 on = vec2(vAt.x, -vAt.z) / BED, x = dFdx(on), y = dFdy(on); lod_ = max(0., .25 * log2(max(1e-12, dot(x, x) * dot(y, y))) + log2(SOFT * BED));
  vec3 V = normalize(uEye - vAt), at = vAt, last, close; over(at); ends_ = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz));      // looked at from over the boards the wool goes on under their cut edge, or a line of what lies behind it would show there
  float e, h, least = 9., gap = 9., wide = BED * sqrt(max(dot(x, x), dot(y, y)));      // so many inches one dot of the screen covers here
  bool met = false, past = false; at += V * clamp((LIFT - d_) / max(dot(V, n_), .26), 0., 3.); last = close = at;      // from where the highest lumps begin
  for (int i = 0; i < 64; i++) {
    past = wood(at); if (past) break; e = over(at); if (e <= 0.) { met = true; break; } if (e < gap) { gap = e; close = at; }
    least = min(least, d_); last = at; at -= V * max(max(.03 + .01 * float(i), .6 * wide), (.5 + .015 * float(i)) * e);
  }
  if (past) for (int i = 0; i < 5; i++) {      // between the last step and the wood there may still be wool: missed now and then, its outline there would be a saw
    vec3 m = .5 * (last + at); if (wood(m)) { at = m; continue; } e = over(m); if (e <= 0.) { at = m; met = true; past = false; break; } last = m; if (e < gap) { gap = e; close = m; }
  }
  if (!met) {      // it went over a crest and away, or never came near any. But a thin crest may lie between two steps: so once more in short ones round where it came nearest
    past = past || d_ > least + .25 || gap > .1; h = max(.05, wide); at = close + V * .7;
    if (gap < .3) for (int i = 0; i < 28; i++) { if (wood(at)) break; e = over(at); if (e <= 0.) { met = true; past = false; break; } if (e < gap) { gap = e; close = at; } last = at; at -= V * h; }
  }
  if (met) for (int i = 0; i < 5; i++) { vec3 m = .5 * (last + at); if (over(m) <= 0.) at = m; else last = m; if (distance(last, at) < .3 * wide) break; }
  else {
    if (past) for (int i = 0; i < 4; i++) { vec3 far_ = close - V * h; float p = over(close + V * h), m = wood(far_) ? 9. : over(far_); if (p < gap && p < m) { gap = max(0., p); close += V * h; } else if (m < gap) { gap = max(0., m); close -= V * h; } h *= .5; }
    at = close;
  }
  over(at); { vec4 c = uProj * (uView * vec4(at - V * AWAY, 1.)); gl_FragDepth = clamp(c.z / c.w * .5 + .5, 0., 1.); }
  // its fibers there: how much of the lamp's light they take, and of the attic's. The tops of whole clumps stand in more light than what lies between them
  vec2 ua = ta_ * uv_ + oa_, c = textureGrad(uBed, ua, ta_ * x, ta_ * y).rg; float high = textureLod(uHigh, ua, 3.6).r, cut = 1.;
  if (f_ > 0.) { vec2 ub = tb_ * uv_ + ob_; c = mix(c, textureGrad(uBed, ub, tb_ * x, tb_ * y).rg, f_); high = mix(high, textureLod(uHigh, ub, 3.6).r, f_); } c *= 1. + CLUMPS * (high * 2. - 1.);
  // over the boards it ends along its own fibers where it gets thin, and against their side where it is lower than the wood. No single tops of lumps show where the wool as a whole lies hardly higher
  vec4 l = vec4(at.xz - ends_.xy, ends_.zw - at.xz); float in_ = min(min(l.x, l.y), min(l.z, l.w)) - RIM; if (in_ > 0.) cut = smoothstep(0., .05, at.y - .015 - .15 * clamp(1.3 - c.g / M1, 0., 1.) - .12 * low_ * smoothstep(0., .3, in_));
  // over a crest its fibers stand out, too fine to be seen one by one: the picture goes on there and gets thinner. off = how far beside the outline, in inches of the screen
  float off = gap * clamp(wide / max(1e-5, length(vec2(dFdx(gap), dFdy(gap)))), 1., 5.);
  if (past) {
    vec2 to = ua + ta_ * vec2(-V.x, V.z) * off / (max(.15, length(V.xz)) * BED); float hair = mix(.02, .11, smoothstep(-.03, .16, c.r - textureLod(uBed, ua, 4.).r));
    cut *= pow(clamp(1. - off / hair, 0., 1.), 1.6) * clamp(.75 + 5. * (textureGrad(uBed, to, ta_ * x, ta_ * y).r - textureLod(uBed, to, 4.).r), 0., 1.);
  }
  cut = smoothstep(.05, .95, cut); if (cut < CUT) discard;
#ifdef DEPTH
  dot_ = vec4(1.);
#else
  vec3 F = normalize(vNormal), u = uLampAxes * F, gloss; u.z = max(abs(u.z), .22); float lit = lampShadow(uLamps, vec4(vAt + vNormal * .05, 1.) * uToLamp, clamp(u.xy / u.z, -4., 4.));
  vec3 light = lights(at, n_, vAt, F, V, vShade, lit, max(1., -(uView * vec4(vAt, 1.)).z), gloss) * pow(c / vec2(M0, M1), vec2(K0, K1)).xyy;
  vec3 color = vTone * vTone * (vec3(1., 1.068, 1.095) * (uKey * light.x + uBrow * light.y) + vec3(1.02, 1.05, .93) * light.z); color = (color + gloss) * uWhite + uTouchColor * uTouch * .05; ${film('color')}
  vec2 g = abs(at.xz - uEdge.xy) / uEdge.zw; g *= g; dot_ = vec4(mix(color, uBack, smoothstep(.74, 1., sqrt(sqrt(dot(g, g))))), uFaint > 1.5 ? cut : uFaint);
#endif
}`;
