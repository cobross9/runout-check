// The bed of loose wool as a real shape. Its height is worked out for points as close together as the screen can show them, and all its light for the same points:
// for a dot of the screen only its own fibers are left to look up. Where it lies, how high, and what its picture shows comes from insulation.js.
import * as THREE from 'three';
import { SHADOW } from '../surfaces.js';

const M = 20;                                                  // a tile has so many squares each way
const ROOT = 20, LEAF = 4, CELL = 2.5;                         // inches: the pieces it is looked through in, down to how small each gets a measure of its own, and the squares in which its slopes are known
const FINE = 1.5, FIELD = 2, PALE = 1.6, BANK = 1;              // how far apart its points lie, by the smallest thing the height picture still shows there (three dots of the screen): over the boards, where one sees its edge, and beside them; so many times that far once it has faded
const SKIM = 6;                                                // inches: a line of sight that skims the wool may go into the rough mesh over it so far before it meets it
const THIN = .16;                                              // inches: over the boards, across the wood's edge, no farther apart than that
const DROP = .3, WALL = 9;                                     // a tile's rim hangs down so far, so that no slit shows beside a neighbor with other points; and so far at the outer rim, where all is the page's color
const CELLS = 4;                                               // inches: the squares of the coarse picture of how high the rough mesh over it reaches
const HAIR = .14, WIDE = 3;                                    // so high over the wool its single fibers still show, against the boards behind them; the points of the shape on which they are looked for lie so many times as far apart
const n = v => v.toFixed(4);

/** A square of M x M squares with a rim that hangs down. Its points go in narrow bands: a chip remembers only the last few. */
function grid() {
  const P = [], I = [], at = (i, j) => j * (M + 1) + i, put = (x, z, s) => P.push(x / M * 65535, s * 65535, z / M * 65535, 0) / 4 - 1, B = 16;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) put(i, j, 0);
  for (let b = 0; b < M; b += B) for (let j = 0; j < M; j++) for (let i = b; i < Math.min(M, b + B); i++) { const q = at(i, j), r = at(i, j + 1); I.push(q, r, q + 1, q + 1, r, r + 1); }
  for (const f of [t => [t, M], t => [M, M - t], t => [M - t, 0], t => [0, t]]) for (let t = 0, was = 0; t <= M; t++) {
    const [i, j] = f(t), low = put(i, j, 1), up = at(i, j); if (t) { const [a, b] = f(t - 1), up0 = at(a, b); I.push(up0, was, up, up, was, low); } was = low;
  }
  return { P: new THREE.BufferAttribute(new Uint16Array(P), 4, true), I: new THREE.BufferAttribute(new Uint16Array(I), 1) };
}

export class Wool {
  /**
   * own    the numbers and pictures of insulation.js: uHigh, uMean, uLaid, uPatch, uMeanAt, uBoards, and uBed, its own picture
   * how    BRIGHT, MIDDLE, KEEN, CLUMPS, GLARE, RELIEF, SMOOTH, LIFT, LEAN, RIM, BED: see there
   * at     { x, z } from where to where there is a floor; in: how far in over the deck wool can lie; far(x, z): 1 = there it has faded into the page; height(x, z): its middling top; there(x, z, w, h): is there any in that piece?
   * tint   its color on top;  cover: the rough mesh over it, which carries its soft shade
   */
  constructor({ own, how, at, tint, cover }) {
    Object.assign(this, { how, at, cover }); this.group = new THREE.Group(); this.v = 1;
    const c = cover.geometry.boundingBox || (cover.geometry.computeBoundingBox(), cover.geometry.boundingBox), x = own.uMeanAt.value.x, z = own.uMeanAt.value.y, w = 1 / own.uMeanAt.value.z, h = 1 / own.uMeanAt.value.w;
    this.low = c.min.y; this.high = c.max.y + 1;
    this.own = { ...own, uCover: { value: null }, uLies: { value: null }, uLit: { value: null }, uTops: { value: this.tops(x, z, w, h) }, uTop: { value: c.max.y }, uCoverAt: { value: new THREE.Vector4(x, z, 1 / w, 1 / h) }, uDot: { value: 1 }, uLamps: { value: null }, uLampAt: { value: new THREE.Matrix4() }, uKey: { value: new THREE.Vector3() }, uBrow: { value: new THREE.Vector3() }, uSkies: { value: 1 },
      uTip: { value: new THREE.Vector3(...tint).divideScalar(tint[1]) }, opacity: { value: 1 } };
    this.size = [Math.round(w * 4), Math.round(h * 4)]; this.grid = grid(); this.slopes(); this.roots = this.lay(); this.sets = {}; this.group.add(this.slit = this.rim());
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

  /** The bed starts a little higher than the boards. Looked out over them, a line of sight that passes under that shows no wool: a narrow dark gap. So a strip without color stands there: what lies behind it is not drawn. */
  rim() {
    const g = this.cover.geometry, p = g.attributes.position, I = g.index.array, once = new Map(), [a, b, c, d] = this.own.uBoards.value.toArray(), P = [];
    for (let i = 0; i < I.length; i++) { const u = I[i], v = I[i % 3 === 2 ? i - 2 : i + 1], back = v + '|' + u; if (once.has(back)) once.delete(back); else once.set(u + '|' + v, [u, v]); }
    for (const [u, v] of once.values()) {
      const x = (p.getX(u) + p.getX(v)) / 2, z = (p.getZ(u) + p.getZ(v)) / 2; if (x < a || x > c || z < b || z > d) continue;
      const q = (k, y) => [p.getX(k), y ?? p.getY(k), p.getZ(k)]; P.push(...q(v), ...q(u), ...q(u, -.1), ...q(v), ...q(u, -.1), ...q(v, -.1));
    }
    const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, toneMapped: false })); m.renderOrder = 5; m.userData.wool = true; return m;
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
    const { at, across, deep, hills } = this, gone = this.gone(x, z, w, h), i1 = Math.min(across - 1, Math.floor((x + w - at.x[0]) / CELL)), j1 = Math.min(deep - 1, Math.floor((z + h - at.z[0]) / CELL)); let top = -9;
    for (let j = Math.max(0, Math.floor((z - at.z[0]) / CELL)); j <= j1; j++) for (let i = Math.max(0, Math.floor((x - at.x[0]) / CELL)); i <= i1; i++) top = Math.max(top, hills[j * across + i]);
    return { x, z, w, h, over, top, pale: THREE.MathUtils.smoothstep(gone, .74, 1), whole: [[x, z], [x + w, z], [x, z + h], [x + w, z + h]].every(p => at.far(...p) < 1), kids: {} };
  }
  /** And what it falls into, cut p and q times. */
  parts(n, p, q) { return n.kids[2 * p + q] ||= Array.from({ length: p * q }, (_, k) => [n.x + n.w / p * (k % p), n.z + n.h / q * Math.floor(k / p), n.w / p, n.h / q]).filter(k => this.shows(...k)).map(k => this.part(...k)); }
  /** Has not all of this piece faded into the page? */
  shows(x, z, w, h) { return this.gone(x, z, w, h) < 1; }
  gone(x, z, w, h) { const [a, b] = this.at.mid; return this.at.far(a < x ? x : a > x + w ? x + w : a, b < z ? z : b > z + h ? z + h : b); }

  /** What all surfaces share goes in here too. */
  wear(look) {
    const all = look.surfaces.all, u = { ...all, ...this.own, uState: this.u.uState }, { BRIGHT, MIDDLE, KEEN, CLUMPS, GLARE, RELIEF, SMOOTH, LIFT, LEAN, RIM, BED } = this.how; this.look = look;
    const defs = { RELIEF: n(RELIEF), SOFT: n(400 * SMOOTH / BED), LEAN: n(LEAN), RIM: n(RIM), BED: n(BED), CELLS: n(CELLS), CLUMPS: n(CLUMPS), B0: n(BRIGHT[0]), B1: n(BRIGHT[1]), M0: n(MIDDLE[0]), M1: n(MIDDLE[1]), K0: n(KEEN[0]), K1: n(KEEN[1]), G0: n(GLARE[0]), G1: n(GLARE[1]), DROP: n(DROP), WALL: n(WALL), EDGE: n(.2) };
    const make = (kind, way) => {
      const over = kind !== 'field', m = new THREE.ShaderMaterial({ name: `wool ${kind} ${way}`, uniforms: u, defines: { ...defs, ...(over && { OVER: 1 }), ...(kind === 'hair' && { HAIR: n(HAIR), SIDE: n(M) }), CUT: way === 'solid' ? '.1' : '.5', ...(way !== 'solid' && { FADED: 1 }), ...(way === 'depth' && { DEPTH: 1 }) }, vertexShader: VERT, fragmentShader: FRAG, transparent: way !== 'solid' });
      if (way === 'depth') Object.assign(m, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 4 });
      if (over && way === 'solid') Object.assign(m, { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
      return m;
    };
    this.mats = { field: {}, over: {}, hair: {} }; for (const k in this.mats) for (const w of k === 'hair' ? ['solid', 'faded'] : ['solid', 'faded', 'depth']) this.mats[k][w] = make(k, w);
    for (const k in this.mats) this.sets[k] ||= (() => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.grid.P); g.setIndex(this.grid.I); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      const mesh = new THREE.Mesh(g, this.mats[k].solid), s = { mesh, g, n: 0 }; this.room(s, 2048); mesh.frustumCulled = false; mesh.userData.wool = true; mesh.visible = false; mesh.renderOrder = k === 'hair' ? 8 : k === 'over' ? 7 : 6;      // after everything else
      this.group.add(mesh); return s;
    })();
    this.was = null;
  }
  /** Room for so many tiles. The three parts of the bed share their grid: nothing of it is let go when one of them needs more room, or the others would lose it too. */
  room(s, many) { const old = s.t, t = s.t = new THREE.InstancedBufferAttribute(new Float32Array(4 * many), 4); t.setUsage(THREE.DynamicDrawUsage); if (old) t.array.set(old.array); s.g.setAttribute('tile', t); delete s.g._maxInstanceCount; }

  /** The rough mesh over it as pictures seen from above: the shade it got from everything round it (softly() in js/light.js), and how high it lies and which way it leans. Where there is none it counts as far below. */
  shade(r) {
    this.above ||= new THREE.WebGLRenderTarget(...this.size, { count: 2, depthBuffer: false, generateMipmaps: false }); const [soft, lies] = this.above.textures; lies.type = THREE.HalfFloatType;
    const mat = (v, f) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { at: this.own.uCoverAt }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: v, fragmentShader: 'precision highp float; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; ' + f });
    const none = mat('in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }', 'void main() { a = vec4(1.); b = vec4(-9., 0., 0., 1.); }'), m = mat('in vec3 position, normal; in vec4 aTint, aSoft; uniform vec4 at; out vec4 v; out vec3 w; void main() { v = vec4(aTint.g, aSoft.rgb); w = vec3(position.y, normal.xz / max(normal.y, .05)); gl_Position = vec4((position.xz - at.xy) * at.zw * 2. - 1., 0., 1.); }', 'in vec4 v; in vec3 w; void main() { a = v; b = vec4(w, 1.); }');
    const S = new THREE.Scene(), all = new THREE.PlaneGeometry(2, 2), auto = r.autoClear; for (const [g, x] of [[all, none], [this.cover.geometry, m]]) { const one = new THREE.Mesh(g, x); one.frustumCulled = false; one.renderOrder = S.children.length; S.add(one); }
    r.setRenderTarget(this.above); r.autoClear = false; r.render(S, new THREE.Camera()); r.autoClear = auto; r.setRenderTarget(null); none.dispose(); m.dispose(); all.dispose();
    this.own.uCover.value = soft; this.own.uLies.value = lies;
  }

  /** And how much of the lamp's light gets there: asked once whenever the lamp's shadow picture is a new one, not for every point in every picture. */
  light(look) {
    const o = this.own, r = look.renderer; o.uLamps.value = look.key.shadow.map.depthTexture; o.uLampAt.value.copy(look.key.shadow.matrix);
    this.lit ||= new THREE.WebGLRenderTarget(...this.size, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }); o.uLit.value = this.lit.texture;
    this.asks ||= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...look.surfaces.all, ...o }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp sampler2D; precision highp usampler2D;
#define AT_POINTS
uniform sampler2D uLies, uMean, uLamps; uniform vec4 uCoverAt, uMeanAt, uLamp, uSides; uniform vec2 uSideLeft; uniform mat4 uLampAt; uniform mat3 uLampAxes; out vec4 lit;
${SHADOW}
void main() {
  vec2 at = gl_FragCoord.xy / vec2(textureSize(uLies, 0)); vec4 c = textureLod(uLies, at, 0.); vec3 C = vec3(uCoverAt.xy + at / uCoverAt.zw, c.r).xzy;
  if (c.r < -4.) { c = textureLod(uMean, (C.xz - uMeanAt.xy) * uMeanAt.zw, 0.); C.y = c.r; c = vec4(c.r, -c.b, -c.a, 1.); }
  vec3 F = normalize(vec3(c.g, 1., c.b)), u = uLampAxes * F; u.z = max(abs(u.z), .22); lit = vec4(lampShadow(uLamps, (uLampAt * vec4(C + F * .05, 1.)).xyz, clamp(u.xy / u.z, -4., 4.)));
}` });
    look.pass(this.asks, this.lit);
  }

  /** Solid, or so far faded; on which layer. */
  pose(v, layer) {
    this.v = v; this.own.opacity.value = v; this.group.visible = v >= .004; this.way = v > .998 ? 'solid' : 'faded';
    for (const k in this.sets) { const { mesh } = this.sets[k]; mesh.material = this.mats[k][this.way]; mesh.layers.set(layer); } this.slit.layers.set(layer); this.slit.visible = this.way === 'solid';
  }
  /** Faded, its depth is laid first, so that only what is nearest shows. */
  first(on) { for (const k in this.sets) { const { mesh, n } = this.sets[k]; mesh.material = this.mats[k][on ? 'depth' : this.way] || mesh.material; mesh.visible = n > 0 && !(on && k === 'hair'); } this.slit.visible = on || this.way === 'solid'; }

  /** Before every picture: which tiles the eye sees, and how many it takes. lines = how many dots the picture is high. */
  aim(cam, lines) {
    if (!this.group.visible) return; const E = cam.position, dot = 2 * Math.tan(cam.fov * Math.PI / 360) / lines, look = this.look, o = this.own; o.uDot.value = dot;
    o.uSkies.value = look.scene.environmentIntensity;
    for (const [k, l] of [['uKey', look.key], ['uBrow', look.brow]]) o[k].value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity);
    const e = (this.P ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, now = [...cam.matrixWorld.elements, dot, cam.aspect, this.v > .3 ? 1 : 0]; if (this.was && now.every((v, i) => v === this.was[i])) return; this.was = now;
    const F = []; for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) F.push([e[3] + s * e[i], e[7] + s * e[4 + i], e[11] + s * e[8 + i], e[15] + s * e[12 + i] + .02 * e[15]]);
    const { low, high, steep, across, deep, at, sets, hills } = this, { max, min, floor } = Math, pale = this.v > .3 ? 1 : PALE, X = at.x[0], Z = at.z[0];
    const seen = (x, z, w, h) => { let all = 2; for (const [a, b, c, d] of F) { const m = a * x + b * low + c * z + d, u = a * w, v = b * (high - low), t = c * h; if (m + max(u, 0) + max(v, 0) + max(t, 0) < 0) return 0; if (m + min(u, 0) + min(v, 0) + min(t, 0) < 0) all = 1; } return all; };      // 0 = the eye does not see it, 2 = it sees all of it
    for (const k in sets) sets[k].n = 0;
    const put = (s, x, z, w, h) => { if (4 * s.n >= s.t.array.length) this.room(s, 2 * s.n); const t = s.t.array, i = 4 * s.n++; t[i] = x; t[i + 1] = z; t[i + 2] = w; t[i + 3] = h; };
    const cut = (s, { x, z, w, h, whole }, all, gx, gz) => {
      const p = max(1, Math.ceil(w / (M * gx) - .2)), q = max(1, Math.ceil(h / (M * gz) - .2)); if (p * q === 1) return put(s, x, z, w, h); w /= p; h /= q;
      for (let j = 0; j < q; j++) for (let i = 0; i < p; i++) if ((all || seen(x + i * w, z + j * h, w, h)) && (whole || this.shows(x + i * w, z + j * h, w, h))) put(s, x + i * w, z + j * h, w, h);
    };
    /* how far apart its points lie: as far as three dots of the screen reach there, on the ground that is seen most squarely; farther where it fades into the page. room: when it is bigger than that it is cut up in any case, and nothing more is asked */
    const gap = (n, room, fine) => {
      const { x, z, w, h } = n; let a = E.x - x - w / 2, b = E.y - 1, c = E.z - z - h / 2; const D = Math.sqrt(a * a + b * b + c * c); a /= D; b = max(0, b / D); c /= D; let m = 0;
      const most = fine * max(3 * D * dot, .025) / (1 - .7 * n.pale); if (room > most / .2) return most / .2;
      const l = min(SKIM, .6 / max(.05, b)), u = a * l, v = c * l, i0 = max(0, floor((x + min(0, u) - X) / CELL)), i1 = min(across - 1, floor((x + w + max(0, u) - X) / CELL)), j1 = min(deep - 1, floor((z + h + max(0, v) - Z) / CELL)), p = a > 0 ? 0 : 1, q = c > 0 ? 2 : 3, a_ = Math.abs(a), c_ = Math.abs(c);
      for (let j = max(0, floor((z + min(0, v) - Z) / CELL)); j <= j1; j++) for (let k = 4 * (j * across + i0), end = 4 * (j * across + i1); k <= end; k += 4) { const t = steep[k + p] * a_ + steep[k + q] * c_; if (t > m) m = t; }
      return fine * max(3 * D * dot / Math.sqrt(min(1, max(.04, b + BANK * m))), .025) / (1 - .7 * n.pale);
    };
    const walk = (n, s, all) => {
      const { x, z, w, h } = n; if (!all) { const k = seen(x, z, w, h); if (!k) return; all = k > 1; } if (s === sets.hair && !lands(n)) return;
      const u = x > E.x ? x - E.x : E.x > x + w ? E.x - x - w : 0, v = z > E.z ? z - E.z : E.z > z + h ? E.z - z - h : 0, near = max(LEAF, .1 * Math.sqrt(u * u + v * v + (E.y - 1) * (E.y - 1))), wide = s === sets.hair ? WIDE : 1, room = v => v > near ? v / (M * 1.2 * wide) : 0;
      const a = room(w), b = room(h), g = gap(n, a && b ? min(a, b) : 0, (s === sets.field ? FIELD : FINE) * pale), p = a > g ? 2 : 1, q = b > g ? 2 : 1;
      if (p * q > 1) { for (const k of this.parts(n, p, q)) walk(k, s, all); return; }
      const [gx, gz] = s === sets.over ? thin(x, z, w, h, g) : [g * wide, g * wide]; cut(s, n, all, gx, gz);
    };
    /* over the boards the wool gets thin within an inch: there they lie closer, across the wood's edge */
    const thin = (x, z, w, h, g) => { const o = this.own.uBoards.value, side = min(x + w / 2 - o.x, o.z - x - w / 2) < min(z + h / 2 - o.y, o.w - z - h / 2), f = min(g, THIN); return side ? [f, g] : [g, f]; };
    /* single fibers show where a line of sight passes close over the wool and comes down on the boards: from the highest lump in this piece, seen from here, where would that be? */
    const [a, b, c, d] = o.uBoards.value.toArray(), lands = ({ x, z, w, h, top }) => {
      if ((top += HAIR) <= 0) return false; const t = top / max(1, E.y - top), u0 = x + (x - E.x) * t, u1 = x + w + (x + w - E.x) * t, v0 = z + (z - E.z) * t, v1 = z + h + (z + h - E.z) * t;
      return max(x + w, u0, u1) > a && min(x, u0, u1) < c && max(z + h, v0, v1) > b && min(z, v0, v1) < d;
    };
    for (const n of this.roots) { walk(n, n.over ? sets.over : sets.field, false); if (this.v > .3) walk(n, sets.hair, false); }
    for (const k in sets) { const s = sets[k]; s.mesh.visible = s.n > 0; s.g.instanceCount = s.n; if (s.n) { s.t.clearUpdateRanges(); s.t.addUpdateRange(0, 4 * s.n); s.t.needsUpdate = true; } }
  }
  /** How much there is to draw, and how much it takes to keep. */
  weigh() { let n = 0, bytes = this.grid.P.array.byteLength + this.grid.I.array.byteLength; for (const k in this.sets) { n += this.sets[k].n; bytes += this.sets[k].t.array.byteLength; } return { triangles: n * this.grid.I.count / 3, bytes }; }
  dispose() { this.above?.dispose(); this.lit?.dispose(); this.asks?.dispose(); this.own.uTops.value.dispose(); this.slit.geometry.dispose(); this.slit.material.dispose(); for (const k in this.sets) this.sets[k].g.dispose(); for (const k in this.mats) for (const w in this.mats[k]) this.mats[k][w].dispose(); }
}

const VERT = `
invariant gl_Position;
attribute vec4 tile;      // its corner, and how wide and deep it is; position = where in it, and its rim that hangs down
uniform sampler2D uHigh, uMean, uLaid, uCover, uLies, uTops, uLit, uDirt; uniform float uTop; uniform samplerCube uSky; uniform vec4 uMeanAt, uCoverAt, uPatch[32], uEdge, uPool, uState; uniform vec3 uKey, uBrow, uWay; uniform vec2 uBeam; uniform float uDot, uSkies, uSkyDim; uniform vec4 uBoards;
varying vec3 vLies, vGloss; varying vec4 vDot, vLight;
#ifdef OVER
varying vec4 vOver; varying vec3 vWood;
#endif
#ifdef HAIR
varying vec3 vHair, vNear;
float over(vec3 p, float soft) {      // how far p lies over the wool
  vec2 at = (p.xz - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.); vec2 uv = vec2(p.x + w.g, -p.z - w.b) / BED; int k = 2 * (int(floor(w.r)) + 8);
  vec2 h = (vec2(textureLod(uHigh, mat2(uPatch[k].xy, uPatch[k].zw) * uv + uPatch[k + 1].xy, soft).r, textureLod(uHigh, mat2(uPatch[k + 2].xy, uPatch[k + 2].zw) * uv + uPatch[k + 3].xy, soft).r) * 2. - 1.) * RELIEF * g.g;
  return (p.y - g.r) * max(inversesqrt(1. + dot(g.ba, g.ba)), LEAN) - mix(h.x, h.y, smoothstep(-.34, .34, (fract(w.r) - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2)));
}
#endif
float far(vec2 p) { vec2 e = abs(p - uEdge.xy) / uEdge.zw; e *= e; return smoothstep(.74, 1., sqrt(sqrt(dot(e, e)))); }      // how far it has faded into the page there
float bounce(float x) { return .96 * (1. - exp2((-5.55473 * x - 6.98316) * x)); }      // what the top of a fiber mirrors does not go into it
void main() {
  // how high the wool lies there: its middling top, and on it the lumps of the bed's picture, laid another way in every patch
  vec2 q = tile.xy + position.xz * tile.zw, at = (q - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.);
  vec3 way = vec3(-g.b, 1., -g.a), N = normalize(way), P = vec3(q.x, g.r, q.y), R = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), U = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y), B = vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
  // the rough mesh over it carries its shade and the lamp's shadows, and tells how much one dot of the screen covers: C = where the line of sight first goes into that, F = how it lies there
  vec3 V = normalize(cameraPosition - P), C = P; float side = max(length(V.xz), .05), t = min(distance(cameraPosition, P), (uTop - P.y) / max(V.y, .01)), was = t; bool in_ = false; ivec2 most = textureSize(uTops, 0) - 1;      // was: still over it
  for (int i = 0; i < 40; i++) {
    C = P + V * t; float e = C.y - texelFetch(uTops, clamp(ivec2((C.xz - uCoverAt.xy) / CELLS), ivec2(0), most), 0).r, go = CELLS / side;
    if (e < 0. || t <= 0.) { vec4 c = textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.); e = C.y - c.r; if (e <= 0.) { in_ = true; break; } go = clamp(.8 * e, .12, 1.); }
    if (t <= 0.) break; was = t; t = max(0., t - go);
  }
  if (in_ && t < was) for (int i = 0; i < 5; i++) { float m = .5 * (was + t); C = P + V * m; if (C.y > textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r) was = m; else t = m; }
  if (in_) { C = P + V * t; vec4 c = textureLod(uLies, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.); way = vec3(c.g, 1., c.b); } else C = P;
  vec3 F = normalize(way);
  vec3 ray = C - cameraPosition; float deep = max(1., -dot(ray, B)); ray /= deep; float into = min(dot(ray, F), -.03);      // what is smaller than three dots is left out of its height
  vec2 ux = (R - ray * (dot(F, R) / into)).xz, uy = (U - ray * (dot(F, U) / into)).xz; float soft = max(0., .25 * log2(max(1e-12, dot(ux, ux) * dot(uy, uy))) + log2(deep * uDot * SOFT)); vDot = vec4(ux.x, -ux.y, uy.x, -uy.y) * (deep * uDot / BED);
  vec2 uv = vec2(q.x + w.g, -q.y - w.b) / BED; int k = 2 * (int(floor(w.r)) + 8);
  vec2 ua = mat2(uPatch[k].xy, uPatch[k].zw) * uv + uPatch[k + 1].xy, ub = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw) * uv + uPatch[k + 3].xy;
  vec2 h = (vec2(textureLod(uHigh, ua, soft).r, textureLod(uHigh, ub, soft).r) * 2. - 1.) * RELIEF * g.g; float share = smoothstep(-.34, .34, (fract(w.r) - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2));
  float lump = mix(h.x, h.y, share), big = 1. + CLUMPS * (mix(textureLod(uHigh, ua, 3.6).r, textureLod(uHigh, ub, 3.6).r, share) * 2. - 1.);
  P.y += lump / max(N.y, LEAN); vLies = vec3(uv, floor(w.r) + share);
#ifdef HAIR
  P.y += HAIR;
#endif
  V = normalize(cameraPosition - P);
#ifndef DEPTH
  vec4 shade = textureLod(uCover, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.);
  // the lamp: how near, how much in its beam, how flat it falls on it
  vec3 L = uPool.xyz - P; float d = length(L); L /= d; float pool = uPool.w * uPool.w / (d * d) * mix(uBeam.x, 1., smoothstep(.74, .99, dot(L, uWay)));
  float a = max(0., (.62 * dot(N, L) + .19) / .81) * B0 * pool * .3183; vec3 all_; all_.x = a * dot(uKey, vec3(.2126, .7152, .0722)); a *= bounce(max(0., dot(V, normalize(L + V))));
  // the small one on the viewer's forehead
  vec3 eye = -(viewMatrix * vec4(C, 1.)).xyz, to = normalize(eye + vec3(-3., 7., 0.)); eye = normalize(eye);
  float b = max(0., (.62 * dot((viewMatrix * vec4(N, 0.)).xyz, to) + .19) / .81) * B1 * .3183 * mix(.3, 1., smoothstep(.90, .995, eye.z)); all_.y = b * dot(uBrow, vec3(.2126, .7152, .0722)); b *= bounce(max(0., dot(eye, normalize(to + eye))));
  // the attic's own light, as much as gets there, and a little of it mirrored
  float o = mix(.035, 1., .4 + .6 * dot(shade.gba, uState.xyz) / max(1e-4, uState.x + uState.y + uState.z)), nv = clamp(dot(F, V), 0., 1.), fx = 1. / (1.11 + 1.79 * nv), fy = .045 * exp(-4.6 * nv), one = .04 * fx + fy, rest = 1. - fx - fy, more = one * .0857 / (1. - rest * .0857) * rest;
  vec3 sky = textureLod(uSky, normalize(N + vec3(0., 3., 0.)), 20.).rgb * uSkyDim * uSkies; vec2 off = P.xz - uPool.xz + uPool.w * uWay.xz;
  float cloud = textureLod(uDirt, C.xz * .031, max(0., log2(deep * uDot * 48.))).r, low = mix(1.4, .5, smoothstep(2., 30., P.y)) * mix(uBeam.y, 1.12, exp(-dot(off, off) / 3600.)) * (.94 + .12 * cloud);
  float dim = max((1. - one - more) * sky.g, .4032 * (.78 + .44 * smoothstep(-1., 1., F.y)) * low) * o * B1; all_.z = dim - G0;
  vGloss = (textureLod(uSky, F, 20.).rgb * uSkies * one + more * sky) * o;
  // is the lamp's light there? And close to it an eye gets used to the white
  float lit = textureLod(uLit, (C.xz - uCoverAt.xy) * uCoverAt.zw, 0.).r;
  float tint = shade.r * shade.r / (1. + G1 * max(0., all_.x * lit + all_.y + all_.z)); vec2 clump = pow(vec2(big / M0, big / M1), vec2(K0, K1)); vLight.xyz = tint * vec3(a * lit, b, dim) * clump.xyy;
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
    vNear = vec3(least, max(off.x, off.y), .1 + .5 * max(tile.z, tile.w) / SIDE); }
  { float back = .05 + 1.3 * HAIR / max(dot(V, N), .1); if (vNear.y < 1. + 4. * vNear.z) back = min(back, .9 * max(0., P.y) / max(V.y, .01)); P -= V * back; }
#else
  if (out_ > .985) P.y -= position.y * WALL;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}`;

const FRAG = `
uniform sampler2D uBed; uniform vec4 uPatch[32]; uniform vec3 uKey, uBrow, uTip, uWhite, uBack; uniform float opacity;
varying vec3 vLies, vGloss; varying vec4 vDot, vLight;
#ifdef OVER
varying vec4 vOver; varying vec3 vWood;
#endif
#ifdef HAIR
varying vec3 vHair, vNear; uniform sampler2D uHigh, uMean, uLaid; uniform vec4 uBoards, uMeanAt; vec4 ends_; float lod_, much_, f_ = 0., d_, pick_ = 0., low_ = 0.; vec3 n_; vec2 uv_ = vec2(0.), oa_, ob_, on_ = vec2(0.), go_ = vec2(0.); float thick_ = .1, wide_ = 1.; mat2 ta_, tb_; bool one_;
bool wood(vec3 p) { vec4 k = vec4(p.xz - ends_.xy, ends_.zw - p.xz); return p.y < 0. && min(min(k.x, k.y), min(k.z, k.w)) > 0.; }
float share(vec2 h) { return smoothstep(-.34, .34, (f_ - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2)); }
float over(vec3 p) {      // how far p lies over the wool. n_ = which way its middling top looks there, d_ = how far p lies over that
  vec2 at = (p.xz - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.); n_ = normalize(vec3(-g.b, 1., -g.a)); d_ = (p.y - g.r) * max(n_.y, LEAN); much_ = g.g; low_ = 1. - smoothstep(-.02, .22, g.r);
  uv_ = vec2(p.x + w.g, -p.z - w.b) / BED; f_ = fract(w.r); one_ = abs(f_ - .5) > .245; pick_ = floor(w.r) + (f_ > .745 ? 1. : 0.); int k = 2 * (int(pick_) + 8);
  ta_ = mat2(uPatch[k].xy, uPatch[k].zw); oa_ = uPatch[k + 1].xy; vec2 h = vec2(textureLod(uHigh, ta_ * uv_ + oa_, lod_).r);
  if (!one_) { tb_ = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw); ob_ = uPatch[k + 3].xy; h.y = textureLod(uHigh, tb_ * uv_ + ob_, lod_).r; } h = (h * 2. - 1.) * RELIEF * much_; f_ = one_ ? 0. : share(h); return d_ - mix(h.x, h.y, f_);
}
/* Single fibers stand out past the wool's outline where the boards are behind it. The line of sight is followed until it comes down on them, and where it came nearest to the wool the picture goes on, thinner and thinner.
   When it goes through a thin crest on its way, that was too fine for the points of the shape. at = where that is, gap = how near it came there. Hands back: 0 it does not come down on them, 1 it does, 2 it meets wool */
float hair(vec2 ux, vec2 uy, out vec3 at, out float gap) {
  lod_ = max(0., .25 * log2(max(1e-12, dot(ux, ux) * dot(uy, uy))) + log2(SOFT * BED)); vec3 V = normalize(cameraPosition - vHair), last = vHair, close = last, from, to; ends_ = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz)); at = last; gap = 9.;
  float e, h, wide = BED * sqrt(max(dot(ux, ux), dot(uy, uy))); bool past = false, hit = false;      // wide: so many inches one dot covers here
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
void main() { gl_FragColor = vec4(1.); }
#else
void main() {
  // its fibers here: how much of the lamp's light they take, and of the attic's
  vec2 x = vDot.xy, y = vDot.zw; vec3 lies = vLies; float dark = 0.;
#ifdef HAIR
  vec3 at = vHair; float cut = 0., gap = 9.; if (vNear.x < .11 + vNear.z && vNear.x > -.15 - vNear.z && vNear.y < 1. + 4. * vNear.z) cut = hair(x, y, at, gap);
  { float off = gap * clamp(wide_ / max(1e-5, length(vec2(dFdx(gap), dFdy(gap)))), 1., 5.); if (cut == 1.) { vec2 on = on_ + go_ * off; cut = pow(clamp(1. - off / thick_, 0., 1.), 1.6) * clamp(.75 + 5. * (textureGrad(uBed, on, ta_ * x, ta_ * y).r - textureLod(uBed, on, 4.).r), 0., 1.); } }      // off: how far beside the outline, in inches of the screen. (Asked for outside that search: a chip that has to know it for all dots would search for all)
  if (cut < .06) discard; lies = vec3(uv_, pick_ + f_);
#endif
  float s = fract(lies.z); int k = 2 * (int(floor(lies.z)) + 8); if (s > .996) { k += 2; s = 0.; }
  mat2 m = mat2(uPatch[k].xy, uPatch[k].zw); vec2 c = textureGrad(uBed, m * lies.xy + uPatch[k + 1].xy, m * x, m * y).rg;
  if (s > .004) { m = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw); c = mix(c, textureGrad(uBed, m * lies.xy + uPatch[k + 3].xy, m * x, m * y).rg, s); }
#ifdef OVER
  // over the boards the wool ends along its own fibers where it gets thin
#ifdef HAIR
  vec4 l = vec4(at.xz - ends_.xy, ends_.zw - at.xz); float in_ = min(min(l.x, l.y), min(l.z, l.w)) - RIM;
  if (in_ > 0.) cut *= smoothstep(0., .05, at.y - .015 - .12 * low_ * smoothstep(0., .3, in_) - .15 * clamp(1.3 - c.g * vOver.y, 0., 1.)); cut = smoothstep(.05, .95, cut); if (cut < CUT) discard;
#else
  if (vOver.x < 0. && vWood.x > 0.) discard; float cut = 1.; if (vOver.z > 0.) cut = smoothstep(.05, .95, smoothstep(0., .05, vOver.x - vOver.w - .15 * clamp(1.3 - c.g * vOver.y, 0., 1.)));
  bool gap = cut < 1. && vWood.y > 0. && vWood.z < 0.;      // looked out past thin wool and over the boards' edge, no wool shows either: there lies a narrow dark gap
#ifdef FADED
  if (cut < CUT
#ifdef DEPTH
    && !gap
#endif
    ) discard;
#else
  if (gap) { dark = 1. - cut; cut = 1.; } else if (cut < CUT) discard;
#endif
#endif
#endif
#ifdef DEPTH
  gl_FragColor = vec4(1.);
#else
  vec2 f = pow(c, vec2(K0, K1)); vec3 color = uTip * (vec3(1., 1.068, 1.095) * (uKey * (vLight.x * f.x) + uBrow * (vLight.y * f.y)) + vec3(1.02, 1.05, .93) * (vLight.z * f.y));
  gl_FragColor = vec4((color + vGloss) * uWhite, opacity);
#include <tonemapping_fragment>
#include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uBack, max(vLight.w, dark));
#if defined(OVER) && !defined(FADED)
  gl_FragColor.a *= cut;
#endif
#endif
}
#endif`;
