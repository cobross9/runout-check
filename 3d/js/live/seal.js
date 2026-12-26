// What closes and holds the air side: foil tape over the board's edges, brushed mastic over the joints and the collar, the collar with its damper,
// and the tie. Sizes: 3d/sheets/plenum-board.json and flex.json, under the names used below.
import * as THREE from 'three';
import {
  Skin, TAU, add, bar, between, circle, clamp, cross, dice, dot, forget, mix, noise, panel, pick, places, rounded, soft, steps, tone, unit
} from './air.js';
import { boards, outline } from './plenums.js';
import { jacket } from './flex.js';

const SIZE = {
  tape_face: 1.5, tape_lift: .014, tape_ridge_h: .008, tape_ridge_w: .12, tape_wander: .05, tape_start: 1, tape_end_lap: 1.5, corner_closed_r: .12,
    staple_pitch: 2, staple_crown: .4, staple_in: .7, staple_bump: [.007, .014], staple_shift: .3, staple_turn_deg: 7,
  mp_t: .046, mp_over_edge: .06, mp_over_corner: .06, mp_over_seam: .03, mp_uneven: .55, mp_thin: [.55, 1.15], mp_ramp_pow: 1, mp_rim: .3,
    mp_edge_step: .38, mp_edge_step_far: .6, mp_every: 2, mp_lump_len: 1.9, mp_thin_len: 3.1, mp_pull: 1.1, mp_pull_len: 5, mp_dry: .42, mp_film: .5,
    mp_dry_tile: [15, 3], mp_dry_bend: .1, mp_end: .55, mp_end_edge: .3, mp_pass: 1.05, mp_stroke: [1.4, 5.2], mp_stroke_out: .06,
    mp_stroke_most: .11, mp_stroke_run: [.5, 1.6], mp_stroke_slant: [.01, .05], mp_tile_long: 30, ring_tiles: 1,
  mr_edge_r: 6.9, mr_wave: [.17, 5], ms_edge: 1.5, ms_t: .05, ms_wave: [.1, 6], ms_lip: .03, ms_level: .6, ms_lick: [.05, .45],
  mj_edge: 1.95, mj_neck: .6, mj_ahead: .75, mj_over: .6, mj_corner: .16, step_ramp: 1.1, step_ramp_board: .35, door_clear: .5,
  blank_t: .03, blank_z1: 25.45, blank_in: .35, blank_lip: .95, blank_r: .08, pb_in: .06, pb_rail: .6, pb_face: .36, pb_wave: [.07, 3],
  mt_t: .055, mt_lap: 1.45, mt_free: .95, mt_end: 1.15, mt_neck: .5, mt_ahead: .8, mt_down: .55, mt_post: .4, mt_under: 1, mt_step: .4, mt_lap_t: .035,
    mt_wave: [.13, 4.5], mt_from: .3, mt_fill: .15, screw_clear: .1, screw_bay: .36, door_gap: .04, vent_clear: .25, slot_clear: .12,
  mt_hill: [[.72, 0], [.56, .035], [.43, .15], [.325, .39], [.235, .74], [.15, .96]], mt_hill_wide: [.78, 1.08], mt_hill_odd: .07,
    mt_hill_over: [.02, .065], mt_hill_tail: [.15, .7], mt_hill_in: .3, mt_hill_core: .24, mt_hill_soft: .06, mt_bare: 7, mt_bare_out: .05,
  col_r: 3.5, tab_z: -2.02, tab_n: 20, tab_w: .8, tab_bent: .75, tab_uneven_deg: 8, col_out: 3.5, damper_out: 1.05, damper_d: 6.8,
    damper_t: .0187, rod_d: .25, handle_r: 5.35, handle_w: .35, handle_len: 1.9, handle_t: .05, handle_step: .18, wing_w: .72,
    rod_end: .45, rod_thread: .07,
    foot: [[.44, 0], [.34, .05], [.26, .17], [.2, .38], [.16, .66], [.12, 1]], foot_h: .16,
  tie_out: 2.25, tie_w: .345, tie_t: .06, tie_head: [.55, .45, .3], tie_tail: .3, tie_at: [4.1, -2.4],
};
const DIRT = [.6, .56, .5];

// ------------------------------------------------------------------------------------------------ foil tape
/** One strip over the k-th long edge, from x = a to b. up = how much higher it lies, because it laps over another one. dirt(x) = how much of what
 * it picked up shows along its lower edge there. */
function strip(S, b, k, x0, x1, seed, { up = 0, step = .5, dirt = null } = {}) {
  const v = b.O.corner(k), n1 = noise(seed), n2 = noise(seed + 1), d = dice(seed + 2), F = SIZE.tape_face, X = steps(x0, x1, step);
  const o = k === 1 ? [
    -F, -F + .035, -F + .08, -1, -.5, -.2, -.12, -.06, 0, .06, .12, .2, .5, 1, F - .035, F
  ] : [-F, -F + .035, -F + .08, -1.2, -.95, -.7, -.46, -.24, -.1, 0, .1, .24, .46, .7, .95, 1.2, F - .08, F - .035, F],
    skew = [d.bell(.05), d.bell(.05)], shift = d() * 12;
  S.sheet(X.length, o.length, (i, j) => {
    const w = (o[j] < 0 ? n1 : n2)(X[i] / 2.6) * SIZE.tape_wander * Math.abs(o[j]) / F, edge = j === 0 || j === o.length - 1,
      end = i === 0 || i === X.length - 1, x = X[i] + (end ? skew[i ? 1 : 0] * o[j] * (i && Math.abs(x1 - b.cut) < .01 ? 0 : 1) : 0);
    const h = up + (edge || end ? .01 : SIZE.tape_lift) + SIZE.tape_ridge_h * Math.exp(-((o[j] / SIZE.tape_ridge_w) ** 2));
    return [
      b.face(x, v + o[j] + w, h), X[i] + shift, o[j] + F, dirt && j < 2 ? between([1, 1, 1], DIRT, soft(-.5, 1.1, n1(X[i] / 2.3, 7)) * dirt(X[i])) : 1
    ];
  }, { flip: b.way < 0 });
  return shift;
}
/** Staples under the tape on the closed edge: soft bumps, nothing more. */
function staples(S, b, x0, x1, seed, shift) {
  const d = dice(seed), v = b.O.corner(1) - SIZE.staple_in, lo = Math.min(x0, x1) + 1, hi = Math.max(x0, x1) - .7;
  for (let x = lo; x < hi; x += SIZE.staple_pitch) {
    const c = x + d.in(-1, 1) * SIZE.staple_shift, turn = Math.tan(d.in(-1, 1) * SIZE.staple_turn_deg * Math.PI / 180),
      h = d.in(...SIZE.staple_bump), o = v + d.bell(.05), X = [-.46, -.32, -.2, -.1, 0, .1, .2, .32, .46], W = [-.2, -.11, -.05, 0, .05, .11, .2];
    S.sheet(X.length, W.length, (i, j) => {
      const e = i % 8 === 0 || j % 6 === 0,
        q = h * Math.exp(-(Math.max(0, Math.abs(X[i]) - SIZE.staple_crown / 2 + .03) ** 2) / .006 - (W[j] - turn * X[i]) ** 2 / .005);
      return [b.face(c + X[i], o + W[j], SIZE.tape_lift + (e ? .0012 : .0022 + q)), c + X[i] + shift, o + W[j] - v + SIZE.tape_face - SIZE.staple_in];
    });
  }
}
/** The strip over the edge between the return's top and its closing piece. */
function endStrip(S, b, seed) {
  const n = noise(seed), F = SIZE.tape_face, r = SIZE.corner_closed_r, D = b.O.D - .03, top = b.cy + b.O.H,
    o = [-F, -F + .035, -F + .08, -1, -.5, -.2, -.12, -.06, 0, .06, .12, .2, .5, 1, F - .035, F], Z = steps(b.cz + D, b.cz - D, .6),
    v = z => b.O.P[4].v + (b.cz + b.O.D - .12 - z);
  S.sheet(Z.length, o.length, (i, j) => {
    const w = n(Z[i] / 2.6, j < 8 ? 3 : 8) * SIZE.tape_wander * Math.abs(o[j]) / F, q = o[j] + w, a = clamp(q / .24 + .5, 0, 1) * Math.PI / 2,
      h = (j === 0 || j === o.length - 1 ? .002 : SIZE.tape_lift) + .004 + b.bow(b.joint, v(Z[i])), over = Math.max(0, Math.abs(q) - .12);
    const x = b.joint + b.way * (r - (r + h) * Math.sin(a)) + (q < 0 ? b.way * over : 0), y = top - r + (r + h) * Math.cos(a) - (q > 0 ? over : 0);
    return [[x, y, Z[i]], Z[i], o[j] + F];
  }, { flip: b.way > 0 });
}

// ------------------------------------------------------------------------------------------------ mastic
/* What a stiff brush leaves, as one small picture. Red: how early the paste gives out there, in torn little tongues and a few longer streaks; green:
 * its single bristles; blue: the soft ridges between one pass of the brush and the next; alpha: how ragged the rim is there. u along the stroke, a
 * little crooked, as no hand draws a straight line. */
let brush = null;
function bristles() {
  if (brush) return brush;
  const N = 256, px = new Uint8Array(N * N * 4), [long, wide] = SIZE.mp_dry_tile, [a, b, c, e, f, g] = [31, 32, 33, 34, 35, 36].map(s => noise(s)),
    byte = x => 255 * clamp(x, 0, 1);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * long, y0 = y / N * wide, v = y0 + SIZE.mp_dry_bend * a(u / 2.6), t = y0 / SIZE.mp_pass + .3 * g(u / 3.7, 3), n = Math.round(t);
    px.set([
      byte(.5 + .2 * b(u / .62, v / .24) + .13 * c(u / .26, v / .11) + .16 * f(u / 3.3, v / .13)), byte(.5 + .3 * e(u / .9, v / .034)),
      byte(Math.exp(-(((t - n) * SIZE.mp_pass / .075) ** 2)) * clamp(.55 + .5 * g(u / 2.2, n + 9.5), 0, 1)), byte(.5 + .3 * f(u / 1.6, v / .5 + 7))
    ], (y * N + x) * 4);
  }
  const t = brush = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/* The paste's own touch on the shared shader. vRim = inches in from the paste's rim, and inches to where its strokes end, if they do. At the rim the
 * brush ran dry: it is torn, and behind it lies a thin gray film that lets what is below show through, then full paste. For some inches the rim is
 * nearly whole, for some it is ragged: how deep a bite may go is one line of the picture, so that no hole opens far from the rim. Where the strokes
 * end, every hair of the brush gives out at its own place, and what is left there hardly stands out. On the hills over the screws the bristles show a
 * little more. */
const DRY = [
  ['vertexShader', '#include <common>', '#include <common>\nattribute vec2 aRim; varying vec2 vRim;'],
  ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvRim = aRim;'],
  ['fragmentShader', '#include <common>', '#include <common>\nvarying vec2 vRim; float high_ = 0.;'],
  ['fragmentShader', 'void main() {', 'uniform sampler2D uBrush; uniform vec4 uDry;\nvoid main() {'],
  ['fragmentShader', '#include <alphamap_fragment>', `{
  vec2 q = vMapUv, p = q / uDry.xy; vec3 pass = texture2D(uBrush, p).rgb, two = texture2D(uBrush, vec2(p.x + .37, p.y * 1.7 + p.x + .2)).rgb;
  float torn = smoothstep(.3, .85, texture2D(uBrush, vec2(p.x, q.y < 0. ? .13 : .61)).a);
  float bite = mix(texture2D(uBrush, vec2(p.x, p.y * .45)).r, two.r, .35), hill = smoothstep(9.5, 24., vRim.x);
  float dry = min(1.25 * bite * bite * bite, .05 + uDry.z * torn) + .22 * pass.r * pass.r * (1. - smoothstep(.03, .22, vRim.x));
  float left = vRim.x - dry - (pass.g - .5) * .05, hair = texture2D(uBrush, vec2(p.x * .2 + .13, p.y)).r + pass.g - .5;
  if (vRim.y < 4.) left = min(left, vRim.y - ${SIZE.mp_end} * smoothstep(.2, .85, hair));
  float w = .5 * fwidth(left) + .015, there = smoothstep(-w, w, left);
  float body = smoothstep(0., uDry.w, left + (two.g - .5) * .12 + (pass.r - .5) * .3), solid = there * mix(.52, 1., body);
  #ifdef ALPHA_TO_COVERAGE
  if (there < .02) discard;
  #else
  if (left < 0.) discard;
  solid = 1.;
  #endif
  diffuseColor.rgb *= mix(vec3(.86, .864, .868), vec3(.98 + .04 * two.r), body);
  float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))) + uTurn) - .5;
  if (solid < .995) diffuseColor.a *= clamp(solid + grain * .22, 0., 1.);
  high_ = mix(.0035, .012, smoothstep(.4, 1.6, vRim.y)) * smoothstep(0., .1, left)
    + (mix(.0012, .0026, hill) * (pass.g + two.g - 1.) + .011 * pass.b) * there;
}`],
  // its streaks and their rims stand out by a hair
  ['fragmentShader', '#include <clearcoat_normal_fragment_begin>', `{
  vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), A = cross(Y, normal), B = cross(normal, X); float d = dot(X, A);
  normal = normalize(abs(d) * normal - sign(d) * (dFdx(high_) * A + dFdy(high_) * B));
}
#include <clearcoat_normal_fragment_begin>`],
];
/** The finished mesh of what was brushed on S, in its own dress. */
function paste(S) {
  const mesh = S.mesh(), rim = Float32Array.from({ length: S.n * 2 }, (_, i) => (i % 2 ? S.tip : S.rim)?.[i >> 1] ?? 9);
  mesh.geometry.setAttribute('aRim', new THREE.BufferAttribute(rim, 2)); mesh.userData.cutout = true; mesh.userData.dress = 'dry';
  mesh.onBeforeRender = () => {
    const pair = mesh.userData.pair; if (!pair || pair.dry) return; pair.dry = true;
    for (const m of [pair.solid, pair.faded]) {
      const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key() + 'dry';
      if (!m.transparent) Object.assign(m, { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });      // the canvas stays solid, or the page behind it would shine through at every rim while something moves
      m.onBeforeCompile = (s, r) => {
        was(s, r); s.uniforms.uBrush = { value: bristles() };
        s.uniforms.uDry = { value: new THREE.Vector4(...SIZE.mp_dry_tile, SIZE.mp_dry, SIZE.mp_film) };
        for (const [part, from, to] of DRY) {
          if (!s[part].includes(from)) throw new Error('paste: no ' + from); s[part] = s[part].replace(from, () => to);
        }
      };
      m.needsUpdate = true;
    }
  };
  return mesh;
}

/** Mastic brushed along a joint. at = the places along it: { v: inches along the stroke, a(t), b(t): [place, direction] of the surface t inches from
 * the joint to either side, ea, eb: how far the paste reaches there, cuta, cutb: how far it can go (a board's end), most: how far its rim may come
 * on side a, crest: how much thicker it lies over the joint, step: where a sheet's cut edge lies under it on side a, c0, ca, cb: how wide the cove in
 * the corner is, fill: how round, ua(t), ub(t): the place in the brush's picture, where the strokes do not follow the joint, tight: how much less it
 * is torn there, snug: the same on side a only, keep: never skipped, tip(t): inches to the end of the strokes on side a, where they run out over an
 * edge, side(t): how far in from its rim it is there }. It is thick over the joint itself and runs out to nothing at its rims, which swing softly;
 * where the brush ran dry there is the shader's work (DRY). every = how many places the smooth inner part skips. round = the length of a ring, whose
 * ends must meet. open = whether it runs out at its first and its last place too. lip = how thick side b is soon after its rim, where it lies on
 * folded film: enough that no fold comes through. over = where side b has rows, inches from the joint, because it goes round an edge there. skin =
 * runs with the same one are equally thick where they meet. u0 = how much farther along its picture it starts. */
function brushed(S, at, {
  seed, skin = seed, u0 = 0, every = SIZE.mp_every, round = 0, flip = false, thick = SIZE.mp_t, cove = 5, over = null, lip = 0, open = [false, false]
}) {
  const Z = SIZE, m = at.length, d = dice(seed), end = round || at[m - 1].v + 1e-6, start = at[0].v, coarse = [0], rim = S.rim ??= [],
    tip = S.tip ??= [],
    // round a corner it skips none, or its straight pieces would cut the corner off
    bent = (j, k) => ['a', 'b'].some(s => dot(at[j][s](.3)[1], at[k][s](.3)[1]) < .93);
  for (let k = 1; k < m - 1; k++) { const c = coarse[coarse.length - 1]; if (k - c >= every || at[k].keep || bent(c, k + 1)) coarse.push(k); }
  if (coarse.length > 1 && m - 1 - coarse[coarse.length - 1] < every / 2 && !bent(coarse[coarse.length - 2], m - 1)) coarse.pop(); coarse.push(m - 1);
  /* soft noise along the stroke that closes on a ring: a new value about every len inches; x = a second way, across */
  const along = (k, len, who = seed) => { const c = round ? Math.max(3, Math.round(round / len)) : 4096, f = noise(who * 31 + k, c);
    return (v, x = 0) => f(x + k * .37, round ? v / round * c : v / len); };
  // a hand does nothing at even distances: pull draws the thick and the thin places apart here and together there
  const far = along(6, Z.mp_pull_len, skin), pull = v => v + Z.mp_pull * far(v), bump = along(1, Z.mp_lump_len, skin),
    lump = (v, x) => clamp(bump(pull(v), x), -1, 1.7), thin = along(2, Z.mp_thin_len, skin);
  /* the rim of one side: strokes one after the other. Each starts a little farther out or in than the last one ended, but no brush makes a step: it
   * is drawn out over an inch or so */
  const edge = () => {
    const list = [], first = d.bell(.05); let v = start, e = first;
    while (v < end - .01) {
      let l = d.in(...Z.mp_stroke); if (end - v - l < Z.mp_stroke[0]) l = end - v;
      const step = list.length ? clamp(d.bell(Z.mp_stroke_out), -Z.mp_stroke_most, Z.mp_stroke_most) : 0, from = e + step, last = end - v - l < .01,
        way = d.in(...Z.mp_stroke_slant) * (Math.abs(from) > .06 ? -Math.sign(from) : d.sign()),
        to = last && round ? first : clamp(from + way * l, -.16, .16);
      list.push({ v, l, from, to, step, run: Math.min(l * .85, d.in(...Z.mp_stroke_run)) }); v += l; e = to;
    }
    return v => {
      let i = list.findIndex(q => v < q.v + q.l); if (i < 0) i = list.length - 1; const q = list[i], x = v - q.v;
      return mix(q.from, q.to, clamp(x / q.l, 0, 1)) - q.step * (1 - soft(0, q.run, x));
    };
  };
  // where two runs meet, both rims come to the same place
  const EDGE = [edge(), edge()], calm = v => round ? 1 : soft(0, .7, v - start) * soft(0, .7, end - v),
    E = [0, 1].map(s => at.map(q => Math.min(!s && q.most || 9, Math.max(.02, (s ? q.eb : q.ea) + EDGE[s](q.v) * (q.k ?? 1) * calm(q.v))))),
      wide = v => mix(...Z.mp_thin, soft(-.1, 1.3, thin(pull(v)))), free = v => Math.min(open[0] ? v - start : 9, open[1] ? end - v : 9),
        cut = (s, k) => Math.min(E[s][k], (s ? at[k].cutb : at[k].cuta) ?? 1e9),
          half = (s, k) => Math.min((s ? at[k].cb : at[k].ca) ?? at[k].c0, cut(s, k) * .7);
  /* the paste t inches off the joint on side s: place, direction, how far in from its rim, how thick */
  const spot = (s, k, t) => {
    const q = at[k], e = E[s][k], [p, o] = (s ? q.b : q.a)(t), i = Math.min(e - t, free(q.v)),
      w = clamp(i / Math.min(wide(q.v), e * .9), 0, 1) ** Z.mp_ramp_pow;
    let h = thick * w * (1 + Z.mp_uneven * lump(q.v, t / 1.1 + s * 9)) + .003; if (lip && s) h = Math.max(h, lip * soft(0, .2, i));
    // on a narrow side it runs dry over less of its width
    return { p: add(p, o, h), o, w, v: (s ? q.ub : q.ua)?.(t) ?? [q.v + u0, s ? t : -t], tip: q.tip ? s ? q.tip(0) + t : q.tip(t) : 9,
      rim: (!s && q.side ? q.side(t) : i / clamp(e / 1.1, .3, 1)) * (!s && q.snug || q.tight || 1) };
  }, put = q => { const i = S.point(q.p, ...q.v); rim[i] = q.rim; tip[i] = q.tip; return i; };
  const V = at.map(q => q.v), CV = coarse.map(k => V[k]), room = (s, k) => cut(s, k) - half(s, k),
    // how far in from the rim its first row lies: on a cut edge, and never so far that it would jump over a bend the paste goes round
    first = (s, k) => {
      const usual = Math.min(Z.mp_rim, room(s, k) * .4), off = cut(s, k) - ((s ? over?.[0] : at[k].step) ?? 9);
      return off > .03 && (!s || off < usual) ? off : usual;
    }, side = s => {
    const turn = flip !== !!s, rows = [0, 1].map(r => at.map((_, k) => put(spot(s, k, Math.max(0, cut(s, k) - (r ? first(s, k) : 0))))));
    for (let k = 1; k < m; k++) {
      const [a, b, c, e] = [rows[0][k - 1], rows[1][k - 1], rows[1][k], rows[0][k]]; if (turn) S.quad(a, e, c, b); else S.quad(a, b, c, e);
    }
    const inner = s && over ? over.map((t, i) => coarse.map(k => put(spot(s, k, Math.max(0, Math.min(t, cut(s, k) - first(s, k) - .01 - i * .01))))))
      : [coarse.map(k => put(spot(s, k, Math.max(0, cut(s, k) - mix(first(s, k), room(s, k), .5)))))];
    S.stitch(rows[1], inner[0], V, CV, turn); return [inner, turn];
  };
  const [A, ta] = side(0), [B] = side(1);
  /* between the two: a cove in the corner, straight across where both are flush, a long ramp where one stands higher */
  const mid = steps(0, 1, 1 / cove).map(q => coarse.map(k => {
    const f = at[k], ca = half(0, k), cb = half(1, k), e = f.high ?? 0, up = clamp(e / .3, 0, 1),
      near = f.fill ?? .06,
      P = [f.a(ca), f.a(mix(Math.min(near, ca * .6), ca * .55, up)), f.b(mix(Math.min(near, cb * .6), -ca * .3, up), e * .5), f.b(cb)],
      w = [(1 - q) ** 3, 3 * q * (1 - q) ** 2, 3 * q * q * (1 - q), q ** 3];
    let p = [0, 0, 0], o = [0, 0, 0]; P.forEach(([x, y], i) => { p = add(p, x, w[i]); o = add(o, y, w[i]); });
    const t = mix(-ca, cb, q), ends = [spot(0, k, ca), spot(1, k, cb)];
    // over the seam itself a little thicker, over a step still more, so that no sharp edge comes through
    const arch = Math.sin(Math.PI * q), more = (Z.mp_over_seam + Z.mp_over_edge * soft(0, .08, e) + (f.crest ?? 0)) * arch,
      stop = clamp(free(f.v) / .5, 0, 1), full = mix(mix(ends[0].w, ends[1].w, q), 1, arch) * stop,
      [u, x] = (q < .5 ? f.ua : f.ub)?.(Math.abs(t)) ?? [f.v + u0, t];
    return put({
      p: add(p, unit(o), thick * full * (1 + Z.mp_uneven * lump(f.v, Math.abs(t) / 1.1 + (t > 0 ? 9 : 0))) + .003 + more * stop), v: [u, x],
      tip: mix(ends[0].tip, ends[1].tip, q), rim: Math.min(free(f.v), mix(mix(ends[0].rim, ends[1].rim, q), 1.2, Math.min(1, 3 * arch)))
    });
  }));
  const all = [...A, ...mid, ...B.slice().reverse()];
  for (let r = 1; r < all.length; r++) for (let k = 1; k < coarse.length; k++) {
    const [a, b, c, e] = [all[r - 1][k - 1], all[r][k - 1], all[r][k], all[r - 1][k]]; if (ta) S.quad(a, e, c, b); else S.quad(a, b, c, e);
  }
  /* a ring: its last row lies on its first one, so both face the same way */
  if (round) for (const row of S.rows(all, coarse.length - 1)) S.same[row[1]] = row[0];
}
/** Which way each point of what was brushed on S since its triangle first faces, as the finished mesh will have it. */
function ways(S, first) {
  const N = new Float32Array(S.n * 3), at = i => [S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2]];
  for (let k = first; k < S.i.length; k += 3) {
    const [a, b, c] = [S.i[k], S.i[k + 1], S.i[k + 2]], p = at(a), w = cross(add(at(b), p, -1), add(at(c), p, -1));
    for (const i of [a, b, c]) for (let q = 0; q < 3; q++) N[S.same[i] * 3 + q] += w[q];
  }
  return i => { const s = S.same[i] * 3; return unit([N[s], N[s + 1], N[s + 2]]); };
}
/** The paste round a place p, looked at straight on: o = the way out, a, b = the two ways across. Gives a function of a step x along a and y along b:
 * how high the paste is over p there, which way it faces, its place in the brush's picture, how far in from its rim and from the end of its strokes.
 * Null where there is none. */
function seen(S, first, last, face, { p, o, a, b }, reach) {
  const T = [];
  for (let k = first; k < last; k += 3) {
    if ([0, 1, 2].some(q => Math.abs(S.p[S.i[k] * 3 + q] - p[q]) > reach + 1)) continue;
    const [A, B, C] = [0, 1, 2].map(q => {
      const i = S.i[k + q], r = [0, 1, 2].map(c => S.p[i * 3 + c] - p[c]); return { i, x: dot(r, a), y: dot(r, b), h: dot(r, o) };
    }), det = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y);
    if (det > 1e-7) T.push({ A, B, C, det });
  }
  return (x, y) => {
    let best = null;
    for (const { A, B, C, det } of T) {
      const e = ((x - A.x) * (C.y - A.y) - (C.x - A.x) * (y - A.y)) / det, g = ((B.x - A.x) * (y - A.y) - (x - A.x) * (B.y - A.y)) / det;
      if (e < -1e-4 || g < -1e-4 || e + g > 1.0001) continue;
      const h = A.h + e * (B.h - A.h) + g * (C.h - A.h); if (!best || h > best.h) best = { h, e, g, i: [A.i, B.i, C.i] };
    }
    if (!best) return null; const { h, e, g, i } = best, w = [1 - e - g, e, g], sum = f => i.reduce((s, q, k) => s + f(q) * w[k], 0), F = i.map(face);
    return {
      h, o: unit([0, 1, 2].map(q => F.reduce((s, f, k) => s + f[q] * w[k], 0))), u: sum(q => S.uv[q * 2]), v: sum(q => S.uv[q * 2 + 1]),
      rim: sum(q => S.rim[q]), tip: sum(q => S.tip[q])
    };
  };
}
/** The higher one of two heights, with a soft hollow of about k where they meet. */
const over = (a, b, k) => { const t = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(a, b, t) + k * t * (1 - t); };
/** Paste heaped up on the paste round a place: its foot is the paste itself, with the same light and the same strokes, so that no outline shows, and
 * it runs softly into whatever climbs beside it. at = { p, o, a, b } as above, see = that function, n = points round it. shape = how high it is, 0 to
 * 1, so far out: [[inches, height] ...] from the foot in; way(c, f) = how much wider it is in the direction c, along and across, f high up; tint =
 * one for each ring. top = how high it gets, core = how much of the middle keeps its width where there is little room. */
function heap(S, { p, o, a, b }, see, n, shape, way, top, core, { close = true, tint = null } = {}) {
  const k = SIZE.mt_hill_soft, C = Array.from({ length: n }, (_, j) => j / n * TAU),
    put = (c, [r, f]) => { const [u, w] = way(c, f); return [Math.cos(c) * r * u, Math.sin(c) * r * w]; },
    foot = C.map(c => put(c, shape[0])), size = foot.map(q => Math.hypot(...q)),
    high = r => {
      let i = 1; while (i < shape.length - 1 && shape[i][0] > r) i++; const [[u, f], [w, g]] = [shape[i - 1], shape[i]];
      return mix(g, f, clamp((r - w) / (u - w), 0, 1));
    };
  // it draws in where the paste ends, and where that climbs higher than the heap
  let far = foot.map(([x, y], j) => {
    let t = .05;
    for (let r = t; r <= size[j]; r += .02) {
      const q = see(x * r / size[j], y * r / size[j]); if (!q || Math.min(q.rim, q.tip) < .14 || q.h > top + k) break; t = r;
    }
    return t;
  });
  for (let pass = 0; pass < 3; pass++) far = far.map((t, j) => Math.min(t, (far[(j + n - 1) % n] + 2 * t + far[(j + 1) % n]) / 4));
  // how much it leans on something there: on the flat it is a hill, against a wall it only fills the corner
  const wall = foot.map(([x, y], j) => soft(.45, .9, (see(x * far[j] / size[j], y * far[j] / size[j])?.h ?? 0) / top));
  const ring = shape.map((s, i) => C.map((c, j) => {
    let [x, y] = put(c, s); const l = Math.hypot(x, y), room = far[j], even = l * room / size[j],
      w = mix(room < core ? even : l < core ? l : core + (l - core) * (room - core) / (size[j] - core), even, wall[j]);
    x *= w / l; y *= w / l;
    const g = i ? mix(s[1], high(w), wall[j]) : 0, q = see(x, y) || see(x * .9, y * .9) || see(0, 0),
      hill = mix(q.h, Math.max(q.h, top), g), lean = i ? over(q.h, (top + k) * g - k, k) : q.h,
      id = S.point(add(add(add(p, a, x), b, y), o, mix(hill, lean, wall[j])), q.u, q.v, tint?.[i] ?? 1);
    S.rim[id] = q.rim + 34 * g; S.tip[id] = q.tip + 34 * g; if (!i) S.aim(id, q.o); return id;
  }));
  ring.forEach((A, i) => { const B = ring[i + 1]; if (B) for (let j = 0; j < n; j++) { const e = (j + 1) % n; S.quad(A[j], A[e], B[e], B[j]); } });
  if (!close) return;
  const q = see(0, 0), id = S.point(add(p, o, over(q.h, top, k)), q.u, q.v), A = ring[ring.length - 1]; S.rim[id] = S.tip[id] = 40;
  for (let j = 0; j < n; j++) S.tri(A[j], A[(j + 1) % n], id);
}
/** The screws under the paste: soft low hills in it, no two alike, drawn out to the side the stroke ran to, with the lines of the brush going on over
 * them. On a few the brush left the head standing out, with paste round it as high as its washer and a little more. list = the heads: { on: the
 * sheet under the middle, o: the way out, a: the way the strokes run, h: how far it stands out }. first = where the paste under them begins. */
function hills(S, first, list, seed) {
  const d = dice(seed), Z = SIZE, face = ways(S, first), last = S.i.length;
  list.forEach(({ on, o, a, h }, i) => {
    const at = { p: on, o, a, b: cross(o, a) }, see = seen(S, first, last, face, at, 1.6), mid = see(0, 0);
    if (!mid || Math.min(mid.rim, mid.tip) < Z.mt_hill_in) return;
    const bare = i % Z.mt_bare === 2, way = d.sign(), wide = d.in(...Z.mt_hill_wide), tail = d.in(...Z.mt_hill_tail), k2 = d.in(0, TAU),
      k3 = d.in(0, TAU), k6 = d.in(0, TAU), top = bare ? Math.max(mid.h + .012, h - Z.mt_bare_out) : h + d.in(...Z.mt_hill_over);
    heap(S, at, see, 24, Z.mt_hill, (c, f) => {
      // up on the head its six corners can still be told
      const w = wide * (1 + Z.mt_hill_odd * (Math.cos(2 * c + k2) + .7 * Math.cos(3 * c + k3)) * (1 - .6 * f) + .05 * f * Math.cos(6 * c + k6));
      return [w * (Math.cos(c) * way > 0 ? 1 + tail * (1 - f) : 1), w];
    }, top, Z.mt_hill_core);
  });
}
/** Where two runs meet, their last points lie on each other: from now on both face the same way, and no seam shows. */
function weld(S, from) {
  const seen = new Map();
  for (let i = from; i < S.n; i++) {
    const k = [0, 1, 2].map(q => Math.round(S.p[i * 3 + q] * 400)).join(), was = seen.get(k);
    if (was === undefined) seen.set(k, i); else if (S.same[i] === i) S.same[i] = S.same[was];
  }
}
/** Where the strokes run on over the end of what they close, ahead inches: there they end one by one, and the rim beside them stays wide inches off.
 * way = the direction there, side = how much of it goes aside, v1 = how far along the stroke the edge is, first = beside a place with a plain rim. */
const ending = (ahead, wide, way, side, v1, first) => {
  // along the edge itself there is nothing to stop the brush: there they reach a little farther
  ahead += SIZE.mp_end_edge * (1 - soft(0, .35, side)); const ea = Math.min(ahead / Math.max(.02, way[2]), wide / Math.max(.02, side));
  return {
    k: 0, ea, tip: t => first ? 2 : ahead - t * way[2], side: t => first ? ea - t : wide - t * side, ua: t => [v1 - t * way[2], -t * side]
  };
};
const swing = (seed, [a, len], round = 0) => { const c = round ? Math.round(round / len) : 4096, n = noise(seed, c);
  return v => a * n(1.5, round ? v / round * c : v / len); };
/** Which things make up a machine's outside: its cabinet and its doors. */
const outside = id => t => (t.unit === id || t.id === id) && t.kind !== 'in';

/** Where the screws of a piece from Blender sit: the middle of each head, and how far it reaches. */
function heads(t) {
  const out = [];
  for (const m of t.meshes) if (m.userData.surface === 'zinc') {
    const Q = places(m);
    for (let i = 0; i < Q.length; i += 3) {
      const p = [Q[i], Q[i + 1], Q[i + 2]], was = out.find(q => Math.hypot(...add(p, q.p, -1)) < .45);
      if (was) p.forEach((x, k) => { was.lo[k] = Math.min(was.lo[k], x); was.hi[k] = Math.max(was.hi[k], x); });
      else out.push({ p, lo: p.slice(), hi: p.slice() });
    }
  }
  return out.map(({ lo, hi }) => ({ p: between(lo, hi, .5), lo, hi }));
}
/** How far the paste may come onto a machine's front beside the joint at x: what has to come off again stays free. It ends a little before the edge
 * of a door and goes in a bay round the screws that hold it. Gives a function of the height and of how far the brush would like to reach. */
function spare(world, id, x, zf) {
  const Z = SIZE, screws = [], edges = [];
  for (const t of world.things.filter(outside(id))) {
    for (const { p, lo, hi } of heads(t)) if (Math.abs(p[0] - x) < 1 && hi[2] > zf && lo[2] > zf - .3) {
      screws.push([p[1], Math.max(.03, Math.abs(p[0] - x) - (hi[1] - lo[1]) / 2 - Z.screw_clear)]);
    }
    if (t.kind === 'door') for (const m of t.meshes) if (m.userData.surface !== 'zinc') {
      const Q = places(m), I = m.geometry.index, n = I ? I.count : Q.length / 3, at = i => (I ? I.array[i] : i) * 3;
      for (let i = 0; i < n; i++) {
        const a = at(i), b = at(i % 3 === 2 ? i - 2 : i + 1), da = Math.abs(Q[a] - x), db = Math.abs(Q[b] - x);
        if (Q[a + 2] > zf - .06 && Q[b + 2] > zf - .06 && Math.min(da, db) < 1 && Q[a + 1] !== Q[b + 1]) edges.push([Q[a + 1], da, Q[b + 1], db]);
      }
    }
  }
  return (y, reach) => {
    let far = reach; for (const [a, da, b, db] of edges) if ((a - y) * (b - y) <= 0) far = Math.min(far, mix(da, db, (y - a) / (b - a)) - Z.door_gap);
    for (const [at, free] of screws) far = mix(far, Math.min(far, free), Math.exp(-(((y - at) / Z.screw_bay) ** 4)));
    return Math.max(.03, far);
  };
}

/** Round the supply plenum's joint with the coil. Both boxes have the same depth; the plenum stands a little higher, and paste covers that step. */
function supplyBand(S, b, coil, world, seed) {
  const C = outline((coil.y[1] - coil.y[0]) / 2, (coil.z[1] - coil.z[0]) / 2, [.1, .1, .1, .1]), cy = (coil.y[0] + coil.y[1]) / 2,
    cz = (coil.z[0] + coil.z[1]) / 2, G = b.O.girth, wa = swing(seed + 3, SIZE.mr_wave), wb = swing(seed + 4, SIZE.mr_wave), P = b.O.P,
      X = [b.joint - 3, b.joint + 3], far = [-3, 3], grow = ([p, q]) => [p - .5, q + .5], free = spare(world, 'coil', b.joint, coil.z[1]);
  const faces = [[1, 1], [1, -1], [2, 1], [2, -1]].map(([k, s]) => { const flat = (k === 1 ? coil.y : coil.z)[s > 0 ? 1 : 0],
    box = [X, grow(coil.y), grow(coil.z)]; box[k] = far.map(x => flat + x / 6); return { k, s, r: panel(world, outside('coil'), k, s, box, flat) };
    });
  const on = (p, o) => { for (const f of faces) if (o[f.k] * f.s > .72) p[f.k] = f.r(p); return p; };
  const cy0 = b.cy, step = (v, lower) => {
    const [i, f] = b.O.find(v), p = b.O.spot(i, f), q = C.spot(i, f),
      high = lower && i > 2 && i < 6 ? Math.max(0, (cy0 + p.y - cy - q.y) * p.ny + (p.z - q.z) * p.nz) : 0, k = clamp(high / .3, 0, 1);
    return k ? { high, ca: mix(.3, SIZE.step_ramp, k), cb: mix(.3, SIZE.step_ramp_board, k) } : {};
  };
  /* places along it, every fine inches, but four in each of the box's rounded edges */
  const places = (from, to, fine) => {
    const cut = [from, ...[0, G].flatMap(t => P.map(q => q.v + t)).filter(v => v > from + .02 && v < to - .02), to];
    return cut.flatMap((a, i) => i ? steps(cut[i - 1], a, P[b.O.find((cut[i - 1] + a) / 2)[0]].p ? fine : .1).slice(i > 1 ? 1 : 0) : []);
  };
  const part = (from, to, fine, cove) => {
    const V = places(from, to, fine), at = V.map(v => {
      // on the front the coil's panels must stay free to come off
      const [i, f] = b.O.find(v), q = C.spot(i, f), o = [0, q.ny, q.nz], out = b.out(v);
      const near = v < P[3].v ? soft(P[1].v - 1.2, P[1].v, v) : 1 - soft(P[4].v + .1, P[4].v + 3.2, v), up = step(v, C.H * 2 < b.O.H * 2 - .1),
        reach = mix(SIZE.mj_edge + wa(v), SIZE.door_clear + wa(v) * .4, near), ea = near > .5 ? free(cy + q.y, reach) : reach;
      if (up.ca) up.ca = Math.min(up.ca, ea * .6);
      return {
        v, a: t => [on([b.joint - b.way * t, cy + q.y, cz + q.z], o), o],
          b: (t, lift = 0) => [b.face(b.joint + b.way * t, v, lift + .012 * soft(1, 1.4, t)), out],
        ea, k: mix(1, .3, near), crest: up.high && !P[i].p ? SIZE.mp_over_corner : 0, eb: SIZE.mj_edge + wb(v), c0: mix(.3, .2, near), ...up
      };
    }); brushed(S, at, { seed, cove, flip: b.way < 0 });
  };
  part(P[1].v, P[5].v + P[5].long, SIZE.mp_edge_step, 5); part(P[5].v + P[5].long, G + P[1].v, SIZE.mp_edge_step_far, 2);
}

/** Round the return's joint with the furnace, whose top is lower and whose front stands out farther: two inside corners, two flush sides, and the
 * turns between them. */
function returnBand(S, b, unitBox, world, seed) {
  const J = -b.way, x = b.joint, { cy } = b, yt = unitBox.y[1], yb = b.B.y[0], zf = b.B.z[1], zb = b.B.z[0], X = [J, 0, 0], NX = [-J, 0, 0],
    Y = [0, 1, 0], DN = [0, -1, 0], Z = [0, 0, 1], BK = [0, 0, -1], at = [], wa = swing(seed + 3, SIZE.mr_wave), wb = swing(seed + 4, SIZE.mr_wave);
  let v = 0; const span = [Math.min(x, x + J * 3), Math.max(x, x + J * 3)],
    feel = (k, s, flat) => { const box = [span, [yb - .5, yt + .5], [zb - .5, zf + .5]]; box[k] = [flat - .5, flat + .5];
    const f = panel(world, outside('unit'), k, s, box, flat); return p => { p[k] = f(p); return p; }; };
  const top = feel(1, 1, yt), bottom = feel(1, -1, yb), back = feel(2, -1, zb);
  // the plate over the rest of the furnace's opening
  const xf = y => x + b.way * (unitBox.z[1] - zf > 3 ? SIZE.blank_t + .015 : 0) * soft(yt, yt - .5, y);
  const flat = (c, d, o, lie = p => p) => t => [lie(add(c, d, t)), o], turn = (a, b, t) => unit(between(a, b, t).map((q, k) => q + 1e-6 * k)),
    put = (a, bb, dv, k = 1, c0 = .3) => {
      v += dv; at.push({ v, k, a, b: bb, ea: SIZE.mj_edge + wa(v), eb: SIZE.mj_edge + wb(v), c0 }); return at[at.length - 1];
    };
  const board = (w, o) => t => [b.face(x - J * t, w, .006 * soft(1, 1.4, t)), o], fine = SIZE.mp_edge_step, slow = SIZE.mp_edge_step_far;
  // front: up the corner between the furnace's end and the return's face. Toward the top the brush draws in: it ends short of the furnace's screw
  for (const y of steps(yb + .3, yt - .03, fine)) {
    const q = put(flat([xf(y), y, zf], Z, NX), board(b.on(y), Z), fine, y < yt - 1.4 ? 1 : mix(.25, .99, (yt - y) / 1.4));
    // and no thin film lies over the small dark gap at the plate's end
    q.ea = mix(q.ea, SIZE.mj_neck, soft(yt - 2, yt - .1, y)); q.snug = mix(1, 2.5, soft(yt - .9, yt - .4, y));
  }
  /* top: along the strip of board above the furnace. Where that is narrow the paste goes all the way up and over the edge, as no one leaves such a
   * strip bare */
  const high = b.B.y[1] - yt, r = SIZE.corner_closed_r, e0 = high - r, e1 = e0 + r * Math.PI / 2, narrow = high > 1 && high < SIZE.mj_edge + 1.2,
    skin = seed, from = S.n, rows = narrow ? { over: [e1 + .03, mix(e0, e1, .5), e0, e0 / 2] } : {};
  const climb = z => t => {
    if (!narrow || t < e0) return [[x + J * .012 * soft(.9, 1.1, t), yt + t, z], X];
    if (t > e1) return [b.face(x - J * (r + t - e1), b.top(z), .014), Y];
    const a = (t - e0) / r, n = [J * Math.cos(a), Math.sin(a), 0];
    return [add([x - J * r, yt + e0 + b.bow(x, b.top(z)) * Math.sin(a), z], n, r + .013), n];
  };
  const next = more => {
    brushed(S, at, { seed: seed += 5, skin, flip: b.way < 0, ...rows, ...more });
    const q = at.pop(); at.length = 0; at.push({ ...q, ua: null, ub: null });
  };
  const last = eb => { if (narrow) at[at.length - 1].eb = eb; };
  /* at the box's corners the paste turns from one face to the next: on the front and behind it fans out round the furnace's corner up to the box's
   * own, where all three rims come together. g = how far it has turned up, 0 = along the joint's side, 1 = straight up, round = how far it has gone
   * round the box's edge. The strokes do not turn with it: on the furnace they run on along the top's joint, on the board on along the front's */
  const fan = (front, g, o, lead = 0, round = 0) => t => {
    const [px, py] = add([x - J * r * lead * (1 - Math.sin(round)), yt, 0], turn(NX, Y, g), t),
      p = b.face(px, b.on(py, front), .006 * soft(1, 1.4, t));
    p[2] -= r * (1 - Math.cos(round)); return [round ? add(p, o, .01) : p, o];                      // a hair thicker, so that the edge stays covered
  }, tall = g => narrow ? mix(SIZE.mj_edge + wb(v), high - .07, soft(.25, 1, g)) : SIZE.mj_edge + wb(v), c1 = [x, yt, zf], c2 = [x, yt, zb],
    v0 = v;
  next(); at[0].ua = t => [v0 - t, 0];                                                             // the stroke up the corner ends at that edge
  for (const q of steps(1 / 16, 1, 1 / 16)) {
    const a = soft(0, .3, q), f = soft(.25, 1, q), g = soft(0, .8, q), way = turn(Z, X, f), rise = turn(NX, Y, g), side = Math.abs(way[0]),
      round = soft(.7, 1, q) * Math.PI / 2;
    Object.assign(put(
      flat([x, yt, zf - r * (1 - Math.cos(round))], way, turn(NX, Y, a), q > .6 ? top : undefined),
      q > .99 ? climb(zf - r) : fan(true, g, [J * Math.sin(round), 0, Math.cos(round)], a, round), .1125, 0
    ), ending(SIZE.mj_ahead, SIZE.mj_edge + wa(v), way, side, v0, q < .1), {
      ub: t => [v0 + t * rise[1], t * Math.abs(rise[0])]
    });
    last(q > .99 ? e1 + SIZE.mj_corner : tall(g));
  }
  next(); rows.u0 = v0 - v;                                                                        // its picture goes on where the corner's ended
  for (const z of steps(zf - r, zb + .03, fine).slice(1)) {
    const q = put(flat([x, yt, z], X, Y, top), climb(z), fine, z < zf - 1.4 ? 1 : mix(.25, .99, (zf - z) / 1.4));
    if (zf - z < 3) q.tip = () => SIZE.mj_ahead + zf - z;
    last(e1 + mix(SIZE.mj_corner, SIZE.mj_over + wb(v), soft(0, 1.8, Math.min(zf - z, z - zb))));
  }
  next();
  for (const q of steps(1 / 12, 1, 1 / 12)) {
    const g = 1 - soft(.2, 1, q);
    put(flat(c2, X, turn(Y, BK, soft(0, .5, q)), q < .3 ? top : q > .7 ? back : undefined), fan(false, g, turn(X, BK, soft(0, .3, q))), .15, .25);
    last(tall(g));
  }
  const behind = (y, z, o) => t => [b.face(x - J * t, o === BK ? b.on(y, false) : b.under(z), .006 * soft(1, 1.4, t)), o];
  for (const y of steps(yt - .1, yb + .1, slow)) put(flat([x, y, zb], X, BK, back), behind(y, 0, BK), slow, clamp((yt - y) / 1.2, .25, 1));
  const c3 = [x, yb, zb]; for (const q of steps(0, 1, 1 / 4)) put(flat(c3, X, turn(BK, DN, q)), flat(c3, NX, turn(BK, DN, q)), .1);
  for (const z of steps(zb + .1, zf - .1, slow)) put(flat([x, yb, z], X, DN, bottom), behind(0, z, DN), slow);
  next({ cove: 2 }); weld(S, from);
}
/** Along the free front edge of the plate beside the return: from the furnace's inner rail over the plate's bent lip and a little way onto its face,
 * from the furnace's floor to its top, so that the two small openings at the lip's ends are shut too. */
function plateBand(S, b, U, world, seed) {
  const Z = SIZE, w = b.way, x0 = b.joint + w * Z.blank_t, x1 = x0 - w * Z.blank_lip, z1 = U.z[0] + Z.blank_z1, r = Z.blank_r, l = Z.blank_lip - r,
    arc = r * Math.PI / 2, [ya, yb] = [U.y[0] + Z.pb_in, U.y[1] - Z.pb_in], [y0, y1] = [U.y[0] + Z.blank_in, U.y[1] - Z.blank_in],
    wa = swing(seed + 3, Z.pb_wave), wb = swing(seed + 4, Z.pb_wave),
    rail = panel(world, outside('unit'), 0, w, [[x1 - .4, x1 + .4], [ya - .5, yb + .5], [z1, z1 + 1.6]], x1 - w * .046);
  // the plate ends a little above the furnace's floor and below its top; there its lip goes on alone, and the paste goes down over that step
  const at = [ya, y0 - .02, ...steps(y0 + .36, y1 - .36, Z.mp_edge_step), y1 + .02, yb].map(y => {
    const v = y - ya, end = Math.min(v, yb - y), past = Math.min(y - y0, y1 - y), sunk = w * Z.blank_t * (1 - soft(-.25, -.05, past));
    return {
      v, c0: .2, k: .5, keep: Math.abs(past) < .05, tight: mix(8, 1, soft(.3, 1.1, end)), ea: Z.pb_rail + wa(v),
      eb: l + arc + .1 + (Z.pb_face - .1 + wb(v)) * soft(0, .5, end),
      a: t => { const p = [x1, y, z1 + t]; p[0] = rail(p); return [p, [w, 0, 0]]; },
      b: t => {
        if (t < l) return [[x1 + w * t, y, z1], [0, 0, 1]]; const a = Math.min(1, (t - l) / arc) * Math.PI / 2, n = [w * Math.sin(a), 0, Math.cos(a)];
        return [add(add([x0 - w * r - sunk * (a > 1 ? 1 : 0), y, z1 - r], n, r), [0, 0, -1], Math.max(0, t - l - arc)), n];
      }
    };
  });
  brushed(S, at, { seed, flip: w < 0, cove: 3, over: [l + arc + .05, l + arc, l + arc * 2 / 3, l + arc / 3, l, l * .5] });
}

/** One of the two joints of the sheet metal transition, with the furnace (unit) or with the coil's case: brushed shut from a little way under it up
 * the front, over the top and down behind. The paste lies on whatever is there, the laps, their cut edges and the screws, whose heads stand in it as
 * low hills. Where the machine is deeper than the transition the front joint is an inside corner. The paste stays clear of the vent and leaves the
 * coil's door free. */
function jointBand(S, world, L, id, seed) {
  const T = world.by.trans, Z = SIZE, box = new THREE.Box3(), M = L.boxes[id];
  for (const m of T.picks.length ? T.picks : T.meshes) { m.updateMatrixWorld(true); box.expandByObject(m, true); }
  const { min: { x: x0, y: yb, z: zb }, max: { x: x1, y: yt, z: zf } } = box, s = (M.x[0] + M.x[1]) / 2 < x0 ? 1 : -1, x = s > 0 ? x0 : x1,
    deep = M.z[1] > zf + 1, X = [s, 0, 0], AX = [-s, 0, 0], Y = [0, 1, 0], DN = [0, -1, 0], F = [0, 0, 1], BK = [0, 0, -1], at = [];
  // the sheets and panels there, without their screws
  const mine = world.things.filter(t => t === T || outside(id)(t)),
    bare = { things: mine.map(t => ({ meshes: t.meshes.filter(m => m.userData.surface !== 'zinc') })) }, span = [x - 1.9, x + 1.9],
    feel = (k, way, flat, Q) => {
      const h = panel(bare, () => true, k, way, Q, flat, .2); return p => { p = p.slice(); p[k] = h(p); return p; };
    };
  const top = feel(1, 1, yt, [span, [yt - .4, yt + .4], [zb, zf + (deep ? 1.9 : 0)]]), back = feel(2, -1, zb, [span, [yb, yt], [zb - .4, zb + .4]]),
    front = feel(2, 1, zf, [span, [yb, yt], [zf - .4, zf + .4]]), end = deep && feel(0, s, x, [[x - .4, x + .4], [yb, yt], [zf, zf + 1.9]]),
      under = feel(1, -1, yb, [span, [yb - .4, yb + .4], [zf - 1.9, zf]]), free = deep ? null : spare(world, id, x, zf);
  /* how far the vent's plate leaves room on the furnace's end */
  let low = 1e9, up = -1e9, room = 1e9;
  if (deep && world.by.vent) for (const m of world.by.vent.meshes) {
    const Q = places(m);
    for (let i = 0; i < Q.length; i += 3) if (Math.abs(Q[i] - x) < 1 && Q[i + 2] < zf + 1.9) {
      low = Math.min(low, Q[i + 1]); up = Math.max(up, Q[i + 1]); room = Math.min(room, Q[i + 2] - zf);
    }
  }
  /* on that end: how far off its first slot is, y up, and where the flange of the sheet metal ends. The paste fills the step down from there */
  const high = (y, t) => s * (end([x, y, zf + t])[0] - x),
    find = (from, to, is) => { for (let t = from; t < to; t += .05) if (is(t)) return t; return 9; },
    slot = y => find(.5, 1.6, t => high(y, t) < -.012) - Z.slot_clear, lip = y => find(.4, 1.3, t => high(y, t) > high(y, t + .1) + .015) + .05,
    fill = p => {
      const t = p[2] - zf, q = end(p); q[0] = x + s * Math.max(s * (q[0] - x), ...[.05, .1, .15].map(d => high(p[1], t - d) - d * .3)); return q;
    };
  const wa = swing(seed + 3, Z.mt_wave), wb = swing(seed + 4, Z.mt_wave), turn = (a, b, t) => unit(between(a, b, t).map((q, k) => q + 1e-6 * k));
  let v = 0;
  const put = (dv, a, b, ea, more = {}) => {
    v += dv; at.push({ v, a, b, ea: ea + wa(v) * (more.k ?? 1), eb: Z.mt_free + wb(v), c0: .3, ...more });
  }, lay = (c, d, o, lie = p => p) => t => [lie(add(c, d, t)), o], fine = Z.mt_step, corner = [x, yt, zf];
  // over the cut edge of a lap the paste is a little thicker, or the edge would come through
  const onlap = t => Z.mt_lap_t * soft(Z.mt_lap - .02, Z.mt_lap - .2, t) * soft(.3, .7, t),
    lap = (c, o, lie) => t => [add(lie(add(c, AX, t)), o, onlap(t)), o];
  // the flush joint begins under the box and comes round its lower edge; the one in the corner begins at the bottom
  if (!deep) {
    for (const z of steps(zf - Z.mt_under, zf - .06, fine)) put(
      fine, lay([x, yb, z], AX, DN, under), lay([x, yb, z], X, DN, under), Z.mt_post, { k: .3, c0: .2 }
    );
    const c = [x, yb, zf], ea = free(yb + .06, Z.mt_post);
    for (const q of steps(0, 1, 1 / 4)) put(.04, lay(c, AX, turn(DN, F, q)), lay(c, X, turn(DN, F, q)), 0, { ea, c0: .2 });
  }
  for (const y of steps(yb + (deep ? .04 : .06), yt - .06, fine)) {
    const c = [x, y, zf], tight = deep ? soft(low - 1, low - .3, y) * (1 - soft(up + .3, up + 1, y)) : 1;
    // toward the top the brush draws in: past the corner it runs out soon
    if (deep) put(
      fine, lay(c, F, X, fill), lay(c, X, F, front), mix(Z.mt_end, Z.mt_neck, soft(yt - 1.8, yt - .1, y)),
      { c0: .3, fill: Z.mt_fill, k: mix(1, .15, Math.max(tight, soft(yt - 1.8, yt, y))), step: lip(y),
        most: Math.min(mix(9, room - Z.vent_clear, tight), slot(y - .4), slot(y), slot(y + .4)) }
    );
    else put(fine, lay(c, AX, F, front), lay(c, X, F, front), 0, { ea: free(y, Z.mt_post + wa(v + fine) * .5), k: .25, c0: .2 });
  }
  if (deep) {
    const n = 8, v1 = v + (n + 1) * .12;
    // the sheet's own end lies under it there: the paste comes down from that step little by little
    const down = p => {
      const q = top(p), t = soft(0, Z.mt_down, p[2] - zf);
      q[1] = mix(Math.max(q[1], top([p[0], p[1], zf - .3])[1]) + onlap(Math.abs(p[0] - x)), q[1], t); return q;
    };
    for (const q of steps(0, 1, 1 / n)) {       // round the furnace's corner; the strokes run straight on, along the top's joint
      const way = turn(F, AX, soft(.2, 1, q)), side = Math.abs(way[0]);
      put(.12, lay(corner, way, turn(X, Y, soft(0, .3, q)), q > .4 ? down : undefined), lay(corner, X, turn(F, Y, soft(.1, .9, q))), 0,
        ending(Z.mt_ahead, Z.mt_lap, way, side, v1, !q));
    }
  }
  const close = deep ? Z.mt_lap : free(yt - .06, Z.mt_post);
  if (!deep) for (const q of steps(0, 1, 1 / 4)) {
    put(.04, lay(corner, AX, turn(F, Y, q)), lay(corner, X, turn(F, Y, q)), 0, { ea: close, k: .1, c0: .2 });
  }
  for (const z of steps(zf - .06, zb + .06, fine)) put(
    fine, lap([x, yt, z], Y, top), lay([x, yt, z], X, Y, top), mix(close, Z.mt_lap, soft(.3, 1.9, zf - z)),
    { k: deep ? 1 : soft(0, 1.5, zf - z), tip: deep && zf - z < 3 && (() => Z.mt_ahead + zf - z) }
  );
  for (const q of steps(0, 1, 1 / 4)) put(.04, lay([x, yt, zb], AX, turn(Y, BK, q)), lay([x, yt, zb], X, turn(Y, BK, q)), Z.mt_lap, { k: .3 });
  const slow = Z.mp_edge_step_far;
  for (const y of steps(yt - .06, yb + Z.mt_from, slow)) put(slow, lap([x, y, zb], BK, back), lay([x, y, zb], X, BK, back), Z.mt_lap);
  const first = S.i.length, list = []; brushed(S, at, { seed, flip: s < 0, thick: Z.mt_t, cove: deep ? 4 : 2, open: [true, true] });
  /* the screws in it: its own, and the furnace's where it lies over them */
  for (const t of mine) for (const { p, lo, hi } of heads(t)) if (p[1] > yb + .1 && (t === T || deep)) {
    const [on, k, out, o] = p[1] > yt ? [top(p), 1, hi, Y] : p[2] < zb ? [back(p), 2, lo, BK]
      : deep && p[2] > zf ? [end(p), 0, s > 0 ? hi : lo, X] : [];
    // one that is farther off sits deep inside the furnace
    const h = on && Math.abs(out[k] - on[k]); if (h > .03 && h < .3) list.push({ on, o, a: o === Y ? F : Y, h });
  }
  hills(S, first, list, seed + 9);
  return { x, s, deep, yb, yt, zb, zf };
}
/** For the finger: thin plates over the paste beyond the transition's own box, so that a tap on it is a tap on the transition. */
function jointPicks(world, list) {
  const S = new Skin(), Z = SIZE, plate = (x0, x1, y0, y1, z0, z1) => {
    const id = [0, 1, 2, 3, 4, 5, 6, 7].map(k => S.point([k & 1 ? x1 : x0, k & 2 ? y1 : y0, k & 4 ? z1 : z0]));
    for (const q of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3]]) S.quad(...q.map(k => id[k]));
  };
  for (const { x, s, deep, yb, yt, zb, zf } of list) {
    const reach = w => [Math.min(x, x - s * w), Math.max(x, x - s * w)], y = yb + Z.mt_from;
    plate(...reach(Z.mt_lap), yt - .02, yt + .1, zb, zf + .06); plate(...reach(Z.mt_lap), y, yt, zb - .1, zb + .02);
    if (deep) plate(x - .05, x + .1, y, yt, zf, zf + Z.mt_end); else plate(...reach(Z.mt_post), y, yt, zf - .02, zf + .1);
  }
  pick(world, world.by.trans, S);
}

/** Round the collar: a wide ring on the board, a cove, and a sleeve up the jacket. The paste fills the valleys between the film's folds in part, so
 * that it is smoother than the film; toward its rim it goes down to the film again and runs out in soft waves. */
function collarRing(S, b, J, seed) {
  const [cx, cy, cz] = J.D.from, N = 324, long = SIZE.ring_tiles * SIZE.mp_tile_long, ring = swing(seed + 3, SIZE.mr_wave, long),
    up = swing(seed + 4, SIZE.ms_wave, long), lick = swing(seed + 5, SIZE.ms_lick, long), at = [];
  for (let k = 0; k <= N; k++) {
    // the ring closes on itself, in its picture too; and it stops where the board is cut off
    const a = (k % N) / N * TAU, c = Math.cos(a), s = Math.sin(a), f = Math.PI / 2 - a, r0 = J.reach(.02, f) + J.sink(0), v = k / N * long,
      w = v % long, room = c * b.way > 0 ? Math.abs((b.cut - cx) / c) - .015 - r0 : 1e9;
    at.push({
      v, c0: .24, cuta: room, ea: SIZE.mr_edge_r - r0 + ring(w), eb: SIZE.ms_edge + up(w) + lick(w),
      a: t => { const x = cx + (r0 + t) * c, y = cy + (r0 + t) * s, p = b.face(x, b.on(y)); return [p, [0, 0, 1]]; },
      b: t => {
        const fill = SIZE.ms_level * soft(.02, .55, at[k].eb - t),
          mid = u => (J.reach(u, f - .13) + J.reach(u, f + .13) + J.reach(u, f - .26) + J.reach(u, f + .26)) / 4,
          far = u => { const h = J.reach(u, f); return h + fill * Math.max(0, mid(u) - h) + J.sink(u); },
          r = far(t), q = (far(t + .15) - far(Math.max(0, t - .15))) / .3;
        return [[cx + r * c, cy + r * s, cz + t], unit([c, s, -q])];
      }
    });
  }
  const first = S.i.length; brushed(S, at, { seed, round: long, flip: true, thick: SIZE.ms_t, lip: SIZE.ms_lip, every: 4 });
  /* round the damper's axle the brush left a little more: it climbs up its foot and lies dark against it */
  const d = dice(seed + 9), z = SIZE.damper_out, h = J.reach(z, 0) + J.sink(z),
    foot = { p: [cx, cy + h, cz + z], o: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1] }, see = seen(S, first, S.i.length, ways(S, first), foot, 1),
    mid = see(0, 0), k2 = d.in(0, TAU), k3 = d.in(0, TAU);
  if (mid) heap(S, foot, see, 28, SIZE.foot, (c, f) => {
    const w = 1 + (1 - f) * (.1 * Math.cos(2 * c + k2) + .08 * Math.cos(3 * c + k3)); return [w * (1.2 - .2 * f), w];
  }, mid.h + SIZE.foot_h, .2, { close: false, tint: [1, 1, 1, .97, .8, .42] });
}

// ------------------------------------------------------------------------------------------------ collar, damper, tie
/** The galvanized collar in the board: its flange, its tongues bent over inside the plenum, the damper with its handle outside. Places are from the
 * middle of the flange, z out of the plenum. */
function collar(metal, zinc, [cx, cy, cz], seed) {
  const S = SIZE, r = S.col_r, d = dice(seed), at = (x, y, z) => [cx + x, cy + y, cz + z],
    ring = (rows, flip) => metal.sheet(
      rows.length, 73,
      (i, j) => { const a = j / 72 * TAU; return [at(rows[i][0] * Math.cos(a), rows[i][0] * Math.sin(a), rows[i][1]), a * r, rows[i][1]]; },
      { loop: true, flip }
    );
  // its flange lies under the mastic, out of sight
  // seen from inside the plenum only
  ring([[r - .008, -2.03], [r - .024, -1], [r - .024, .2], [r - .024, 1.6], [r + .045, 1.72], [r - .024, 1.84], [r - .07, S.col_out]], false);
  for (let k = 0; k < S.tab_n; k++) {                                                              // tongues, each bent a little differently
    const a0 = (k + .5) / S.tab_n * TAU, w = S.tab_w / 2 / r, tilt = d.in(-.3, 1) * S.tab_uneven_deg * Math.PI / 180,
      l = S.tab_bent * d.in(.94, 1.04), rows = [[0, .05], [.05, .012], [.12, 0], [l * .6, l * .6 * tilt], [l - .06, l * tilt], [l, l * tilt]];
    metal.sheet(
      rows.length, 5,
      (i, j) => {
        const [o, z] = rows[i], e = (j - 2) / 2, q = a0 + e * w * (i === rows.length - 1 ? .8 : 1) * r / (r + o * .5);
        return [at((r + o) * Math.cos(q), (r + o) * Math.sin(q), S.tab_z - z - .008), o, e];
      },
      { flip: true }
    );
  }
  const D = S.damper_d / 2, z0 = S.damper_out;
  for (const s of [-1, 1]) {
    const id = Array.from({ length: 48 }, (_, k) => {
      const a = k / 48 * TAU; return metal.point(at(s * S.damper_t / 2, D * Math.cos(a), z0 + D * Math.sin(a)), Math.cos(a) * 3, Math.sin(a) * 3);
    }),
      m = metal.point(at(s * S.damper_t / 2, 0, z0), 0, 0);
    for (let k = 0; k < 48; k++) if (s > 0) metal.tri(m, id[k], id[(k + 1) % 48]); else metal.tri(m, id[(k + 1) % 48], id[k]);
  }
  // open: the disc stands in line with the air
  metal.sheet(
    2, 49, (i, j) => { const a = j / 48 * TAU; return [at((i - .5) * S.damper_t, D * Math.cos(a), z0 + D * Math.sin(a)), a, i]; },
    { loop: true, flip: true }
  );
  const rod = (y0, y1, q) => bar(zinc, steps(y0, y1, 3).map(y => ({ p: at(0, y, z0), a: [0, 0, 1], b: [1, 0, 0] })), circle(q, 14));
  rod(-r - S.rod_end, S.handle_r - .6, S.rod_d / 2);
  // its end is threaded, as the nut has to go on
  bar(
    zinc, steps(S.handle_r - .65, S.handle_r + .44, S.rod_thread / 2).map(y => ({ p: at(0, y, z0), a: [0, 0, 1], b: [1, 0, 0] })),
    circle(S.rod_d / 2, 12), { scale: k => k % 2 ? .87 : 1.01 }
  );
  /* the handle: a flat strip in line with the disc, stepped up near the axle, held by a washer and a wing nut */
  const h = S.handle_r, L = S.handle_len,
    strip = [[-.3, -S.handle_step], [.2, -S.handle_step], [.34, -S.handle_step * .8], [.46, -.02], [.6, 0], [L * .6, 0], [L - .3, 0]];
  bar(
    zinc, strip.map(([z, y]) => ({ p: at(0, h + y + .1, z0 + z), a: [1, 0, 0], b: [0, 1, 0] })), rounded(S.handle_w, S.handle_t, .018, 2),
    { tint: .92 }
  );
  bar(zinc, [0, .035].map(y => ({ p: at(0, h - S.handle_step + .125 + y, z0), a: [0, 0, 1], b: [1, 0, 0] })), circle(.26, 24));
  bar(
    zinc, [0, .1, .17].map(y => ({ p: at(0, h - S.handle_step + .16 + y, z0), a: [0, 0, 1], b: [1, 0, 0] })), circle(.17, 16),
    { scale: k => [1, .95, .7][k] }
  );
  for (const s of [-1, 1]) bar(
    zinc,
    [0, .1, .2, .28].map(t => (
      {
        p: at(
          s * (.1 + t / .28 * (S.wing_w / 2 - .15)), h - S.handle_step + .24 + t * .85, z0 + s * t * .3
        ), a: unit([-s * .75, .65, 0]), b: [0, 0, 1]
      }
    )),
    rounded(.2, .09, .04, 3).map(([x, y]) => [x, y * -s]).reverse(), { scale: k => [.75, 1.05, 1, .6][k] }
  );
}
/** The black nylon tie in its groove, with its lock and the cut tail. */
function tie(S, D, J) {
  const [cx, cy, cz] = D.from, R = J.tieR + SIZE.tie_t / 2, z = cz + SIZE.tie_out, O = rounded(SIZE.tie_t, SIZE.tie_w, .02, 1), N = 88,
    a0 = Math.atan2(SIZE.tie_at[1], SIZE.tie_at[0]);
  const at = a => ({
    p: [cx + R * Math.cos(a), cy + R * Math.sin(a), z + .02 * Math.sin(a * 2 + 1)], a: [Math.cos(a), Math.sin(a), 0], b: [0, 0, 1]
  });
  S.sheet(
    N + 1, O.length + 1,
    (i, j) => { const q = at(i / N * TAU), [x, y] = O[j % O.length]; return [add(add(q.p, q.a, x), q.b, y), i / N * TAU * R, j]; }, { loop: true }
  );
  const q = at(a0), t = [-Math.sin(a0), Math.cos(a0), 0], [l, w, h] = SIZE.tie_head,
    box = (from, to, W, HH, lift, k = 3) => bar(
      S, [0, .06, .5, .94, 1].map(f => ({ p: add(add(q.p, t, mix(from, to, f)), q.a, lift), a: q.b, b: q.a })), rounded(W, HH, .05, k),
      { scale: i => i % 4 ? 1 : .86 }
    );
  box(-l / 2, l / 2, w, h, h / 2 - .04); box(l / 2 - .05, l / 2 + SIZE.tie_tail, SIZE.tie_w * .96, SIZE.tie_t, .11, 1);
}

export function seal(world, L) {
  const B = boards(L);
  for (const id of ['ret', 'plenum']) {
    const b = B[id], T = new Skin(), M = new Skin(), a = b.joint + b.way * SIZE.tape_start, full = Math.abs(b.cut - a),
      lap = a + b.way * full * .56;
    if (id === 'plenum') {
      const over = lap - b.way * SIZE.tape_end_lap, s = strip(T, b, 1, a, lap, 501, { dirt: x => ((over - x) * b.way > 0 ? 1 : 0) });
      strip(T, b, 1, over, b.cut, 505, { up: .004, dirt: () => 1 });
      staples(T, b, a, lap - b.way * SIZE.tape_end_lap, 511, s);
    }
    else staples(T, b, a, b.cut, 611, strip(T, b, 1, a, b.cut, 601, { dirt: () => 1 }));
    strip(T, b, 0, a, b.cut, 521 + full, { step: .8 }); strip(T, b, 2, a, b.cut, 541 + full, { step: .8 });
    strip(T, b, 3, a, b.cut, 561 + full, { step: 1.6 });
    if (id === 'ret') {
      if (b.B.y[1] - L.boxes.unit.y[1] > 1) endStrip(T, b, 641); returnBand(M, b, L.boxes.unit, world, 701);
      if (L.boxes.unit.z[1] - b.B.z[1] > 3) plateBand(M, b, L.boxes.unit, world, 731);
    } else supplyBand(M, b, L.boxes.coil, world, 751);
    world.by[id].add(T.mesh(), 'facetape'); world.by[id].add(paste(M), 'paste');
  }
  if (world.by.trans) {
    const M = new Skin(), list = ['unit', 'coil'].map((id, k) => jointBand(M, world, L, id, 861 + k * 20)); world.by.trans.add(paste(M), 'paste');
    jointPicks(world, list);
  }
  for (const [id, D] of Object.entries(L.ducts)) if (D.face === 'near') {
    const t = world.by[id], J = jacket(L, id), ring = new Skin(), metal = new Skin(), zinc = new Skin(), black = new Skin();
    collarRing(ring, B.plenum, J, 801); collar(metal, zinc, D.from, 821); tie(black, D, J); t.add(paste(ring), 'paste');
    t.add(metal.mesh(), 'galvold');
    t.add(zinc.mesh(), 'zinc'); t.add(black.mesh(), 'black');
  }
  forget();
}
