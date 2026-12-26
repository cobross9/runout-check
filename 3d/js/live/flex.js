// Insulated flex duct along any path: a slack bag of silver film over soft wool. Every fold is stamped on the unrolled jacket, seeded by the duct's
// own name, so no two ducts are alike and none has even rings (that would be a dryer hose). Sizes: 3d/sheets/flex.json, under the names used below.
import * as THREE from 'three';
import {
  Skin, TAU, add, bar, between, circle, clamp, cross, dice, dot, mix, noise, pick, rounded, soft, steps, thing, tone, unit, wisp
} from './air.js';

const SIZE = {
  jk_r: 5.5, straight: 6.5, bend_r: 12.1, bend_from_r: 24, bend_oval: .03, swell_len: 4.6, swell_round: 7, swell_h0: .06, swell_h1: .12,
  rp_many: 2.6, rp_vary: [.74, 1.34], rp_bow: .5, rp_skew: .17, rp_flat: .85, rp_mean: 1, rp_uneven: .45, rp_k: [.5, 1.7],
  ra_pitch: 2, ra_along: 1.9, ra_round: 4.4, ra_lean: .13, ra_h0: .22, ra_h1: .28, rb_pitch: 1.05, rb_along: 1, rb_round: 2, rb_lean: .2, rb_h: .035,
    belly: .25, belly_from: [-.15, .52], belly_tint: [.8, .91, 1], valley: .5, ft_gap: 1.05, ft_round: 2.3, ft_share: .6,
    bend_calm_r: [30, 13], bend_in: .5, bend_out: .3, fold_sum_max: .95,
  bf_step: 2.92, bf_jitter: .3, bf_h: [.38, .75], bf_w: [.3, .5], bf_half_deg: [58, 105], bf_lean: .1, bf_bow: .7, bf_off: 1.4, bf_shift: .25,
  br_n: [1, 2, 3], br_half: [2, 4.6], br_lean: [.15, .5], br_h: [.14, .34], br_w: [.18, .34], br_from: .35, br_own: .7, br_bow: .4, br_shift: .5,
  cr_n: 5, cr_spread: 4.6, cr_half: [.6, 2.2], cr_lean: .3, cr_h: [.05, .15], cr_w: [.12, .24], cr_bow: .3, cr_valleys: .55,
    slack_strapped: .15, slack_lying: .6,
  tie_out: 2.25, waist_r: 4.565, tie_bite: .2, waist_len: 4.6, pleat_gap: [.7, 2.7], pleat_len: [2.4, 5.2], pleat_h: [.16, .26, .4, .55],
    pleat_lean: .22, pleat_fan: .35, pleat_w: [.2, .42], pleat_rise: .9, pleat_under_tie: .5, skirt_k_tie: .7, skirt_k_board: 1.65,
  thin_gap: [.2, .5], thin_h: [.05, .17], thin_w: [.035, .06], thin_lean: .22, thin_out: [.7, 1.5], thin_from: 1.15,
  calm_near_tie: .12, gather_gap: [.75, 1.35], gather_len: [2, 6.6], gather_h: [.16, .4], gather_rise: .3, gather_near: .9, gather_puff: .3,
    gather_lean: .16, skirt_sharp: .45, skirt_valley: .1, skirt_dust: 1.1,
    near_len: 5.5, near_step: .24, calm_len: 3, calm_small: .25, ms_fill: .8, ms_sink: .07, ms_fill_round: 1.4, lie_soft: .9,
      lie_bulge: .035, lie_uneven: .12,
  web_w: 1.75, web_t: .024, web_gap: 44, web_dent: .42, web_dent_fade: 1.6, web_dent_pow: 1.3, web_dent_full_deg: 124, web_dent_gone_deg: 72,
    web_calm: .15, web_calm_len: .35, web_lift: .016, web_top: 9, web_beam: [1.5, 3.5, 13], web_twist_len: 3, web_tail: 1.5,
  wf_n: 7, wf_spread_deg: 85, wf_lean: [.5, 1.1], wf_half: [1.5, 3.8], wf_h: [.18, .38], wf_w: [.3, .5], wf_out: [.4, 2.6],
  cut_at: 46, cut_strap: 10, liner_d: 7.375, liner_from: .78, wire_pitch: 1.8, wire_proud: .05, wire_wide: .055, wire_glint: .022, film_sag: .08,
    wool_over: .07,
    wool_folds: 7, wool_round: 112, wool_wander: .34, wool_least: .3, wool_bulge: .12, wool_roll: .045, wool_gap: .035, wool_past: .07,
    wool_tufts: 26, wool_tuft_n: 9, wool_tuft_len: [.05, .2], wool_loose: 160, wool_loose_len: [.08, .3], wool_loose_w: .0045,
    liner_dent_n: 9, liner_dent_gap: [.45, 1.75], liner_dent_h: .4, liner_bow: [.2, .5], liner_bow_at: [.32, .68], liner_lies: 2,
    liner_wave: [.035, 1.1], liner_soft: .7, liner_round: [1.2, 3], liner_round_reach: [.4, 1.1],
    wool_up: .35, mesh_round: 104, mesh_along: .203, mesh_far: 27500, tile_side: 17.279,
    liner_tile: 11.519, dw_tile_long: 10,
};
// one turn of the liner's wire: the film lies over it, then sags
const RAD = Math.PI / 180, WIRE = [0, .011, .024, .045, .25, .55, .8, .955, .976, .989];

/** The middle of the tube, a place every quarter inch or closer: its direction T, up N and side X there, and how it bends (K: toward where, how
 * sharply). */
function middle(points, step = .125) {
  const V = points.map(p => new THREE.Vector3(...p)), C = new THREE.CatmullRomCurve3(V, false, 'centripetal'); C.arcLengthDivisions = 1600;
  const n = Math.round(C.getLength() / step); let P = C.getSpacedPoints(n).map(v => v.toArray());
  /* film and wool cannot follow a corner: every bend is eased until it is no tighter than the book allows, the ends stay where they are */
  for (let pass = 0; pass < 90; pass++) {
    const Q = P.slice(), k = 8; let tight = false;
    for (let i = k; i < n - k; i++) {
      const a = P[i - k], b = P[i], c = P[i + k], s = [a[0] + c[0] - 2 * b[0], a[1] + c[1] - 2 * b[1], a[2] + c[2] - 2 * b[2]],
        bend = Math.hypot(...s) / (k * step) ** 2;
      if (pass < 4 || bend > 1 / 8.5) { Q[i] = add(b, s, .22); tight ||= bend > 1 / 8.5; }
    }
    P = Q; if (!tight && pass > 4) break;
  }
  /* that looks one inch ahead and back, so it leaves small waves of an inch: even them out from point to point */
  for (let pass = 0; pass < 40; pass++) P = P.map((b, i) => i && i < n ? between(between(P[i - 1], P[i + 1], .5), b, .5) : b);
  const len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const T = P.map((_, i) => unit(add(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)], -1))), N = []; let was = [0, 1, 0];
  /* its top side: carried along without a twist and drawn back to straight up slowly, for where the duct stands on end nothing tells what is up */
  for (const t of T) {
    let keep = add(was, t, -dot(was, t)); if (Math.hypot(...keep) < .05) keep = add([0, 0, 1], t, -t[2]);
    const up = add([0, 1, 0], t, -t[1]), l = Math.hypot(...up);
    N.push(was = unit(l > .3 ? between(unit(keep), unit(up), .1 * soft(.3, .9, l)) : keep));
  }
  const K = P.map((_, i) => { const a = Math.max(0, i - 10), b = Math.min(n, i + 10); return add(T[b], T[a], -1).map(x => x / (len[b] - len[a])); });
  const at = u => {
    let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] <= u) a = m; else b = m; }
    const f = clamp((u - len[a]) / (len[b] - len[a]), 0, 1), g = L => between(L[a], L[b], f), t = unit(g(T)), up = unit(add(g(N), t, -dot(g(N), t)));
    return { p: g(P), t, n: up, x: cross(up, t), k: g(K) };
  };
  return { long: len[n], at };
}

/** Where a hung duct gets its straps: as many as the app draws, evenly spaced, each moved to where the duct hangs level. */
function straps(line, from, to) {
  const span = to - from, a = from + 1.2 * SIZE.jk_r, b = to - 1.2 * SIZE.jk_r, out = []; if (b - a < 24) return out;
  for (let k = 1, n = Math.max(1, Math.ceil(span / SIZE.web_gap) - 1); k <= n; k++) for (let s = 0; s <= 16; s += 1.5) {
    const q = [s, -s].map(x => from + span * k / (n + 1) + x).find(x => x > a && x < b && Math.abs(line.at(x).t[1]) < .5);
    if (q !== undefined) { if (!out.some(x => Math.abs(x - q) < 14)) out.push(q); break; }
  }
  return out;
}

const kept = new WeakMap();
/** The jacket of one duct as numbers, worked out once. seal.js lays its mastic and its tie on the same shape. */
export function jacket(L, id) {
  const D = L.ducts[id]; if (kept.has(D)) return kept.get(D);
  // Z: folds grow with the duct
  const S = SIZE, R = D.od / 2, Z = R / S.jk_r, line = middle(D.drawn), d = dice('flex ' + id), nf = 4 * Math.round(S.mesh_round * Z / 2),
    V = TAU * R,
    dv = V / nf;
  /* a display model is cut off straight, so that its layers show: D.cut inches along. Else it goes down into the loose insulation over its ceiling
     box: what is well below the top of the wool is not drawn */
  const cut = D.cut ?? (L.cut ? S.cut_at : 0); let long = cut ? Math.min(cut, line.long) : line.long;
  if (!cut && line.at(long).t[1] < -.7) { let u = long; while (u > 0 && line.at(u).p[1] < L.floor.insul - 3.2) u -= .25; long = u; }
  const web = D.hung === false ? [] : cut ? [long - S.cut_strap].filter(u => u > S.straight + 8) : straps(line, S.straight, line.long - 8),
    tie = S.tie_out,
    must = [
      ...[0, .1, .17, .24, .36, .55, .8, 1.07].flatMap(x => x ? [tie - x, tie + x] : [tie]),
        ...web.flatMap(w => [.875, .96, 1.12].flatMap(x => [w - x, w + x]))
    ],
    U = [], far = Math.max(S.mesh_along, (long - S.near_len) * nf / S.mesh_far);
  for (let u = 0; u < long - far * .4;) { U.push(u); u += u < S.near_len - .1 ? S.near_step : far; } U.push(long);
  for (const m of must) {
    let b = 0; U.forEach((u, i) => { if (Math.abs(u - m) < Math.abs(U[b] - m)) b = i; });
    if (b && Math.abs(U[b] - m) < .11 && !must.includes(U[b])) U[b] = m; else if (U[b] !== m) U.push(m); U.sort((x, y) => x - y);
  }
  const n = U.length, H = new Float32Array(n * nf), M = U.map(u => line.at(u)),
    row = u => { let a = 0, b = n; while (b > a) { const m = (a + b) >> 1; if (U[m] < u) a = m + 1; else b = m; } return a; };
  // inner = the side it bends toward, as an angle from the top; side = 1 there, -1 on the outside of the bend
  const bend = M.map(m => Math.hypot(...m.k)), inner = M.map(m => Math.atan2(dot(m.k, m.x), dot(m.k, m.n))), near = u => Math.min(n - 1, row(u)),
    side = (i, v) => Math.cos(v / R - Math.PI - inner[i]), bendy = bend.map(k => soft(1 / S.bend_calm_r[0], 1 / S.bend_calm_r[1], k));
  const loose = U.map(u => {
    let s = 0, w = 0;
    for (let q = -8; q <= 8; q += 2) { const g = Math.exp(-q * q / 30); s += g * soft(1 / 40, 1 / 16, bend[near(clamp(u + q, 0, long))]); w += g; }
    return mix(S.slack_strapped + .2, S.slack_lying, s / w);
  });
  /** The way x from a valley's line, rounded as much as the net of points needs: a sharp line that runs aslant would come out as saw teeth. */
  const near0 = (x, e) => Math.sqrt(x * x + e * e) - e;
  /** The film is longer than the wool under it, so it lies in soft ridges with sharp valleys between them, which run round the duct, end, fork and
   * run together: waves that hold only for a hand's width; where two meet that do not fit, a ripple ends. No line ever crosses another, as scratches
   * would. -.5 = in a valley, .5 = on a ridge. pitch = from valley to valley, along and round = how far one wave holds, lean = how far they stand
   * aslant */
  const ripples = (pitch, along, round, lean, seed) => {
    pitch *= Z; along *= Z; round *= Z;
    const A = new Float32Array(n * nf), B = new Float32Array(n * nf), r = Math.ceil(2.1 * round / dv), re = [], im = [], g0 = .32 * far / pitch;
    for (let q = Math.round((long + 2 * along) * V / (Math.PI * along * round) * S.rp_many); q > 0; q--) {
      const u0 = d.in(-along, long + along), v0 = d.in(0, V), k = near(clamp(u0, 0, long)), l = d.bell(lean),
        bow = d.bell(S.rp_bow) / (round * round), p = d.in(0, TAU),
        f = TAU / pitch * d.in(...S.rp_vary) * (1 - .8 * R * bend[k] * side(k, v0)), i0 = row(u0 - 2.1 * along), i1 = row(u0 + 2.1 * along),
          j0 = Math.round(v0 / dv);
      for (let i = i0; i < i1; i++) {
        const x = U[i] - u0, g = Math.exp(-((x / along) ** 2)); re[i - i0] = g * Math.cos(f * x); im[i - i0] = g * Math.sin(f * x);
      }
      for (let j = j0 - r; j <= j0 + r; j++) {
        const y = j * dv - v0, g = Math.exp(-((y / round) ** 2)), a = p - f * (l * y + bow * y * y), c = g * Math.cos(a), s = g * Math.sin(a),
          m = ((j % nf) + nf) % nf;
        for (let i = i0; i < i1; i++) { const t = i * nf + m, x = re[i - i0], z = im[i - i0]; A[t] += x * c - z * s; B[t] += x * s + z * c; }
      }
    }
    let sum = 0; for (let t = 0; t < A.length; t++) sum += A[t] * A[t] + B[t] * B[t]; const mean = Math.sqrt(sum / A.length), turn = noise(seed, 8);
    for (let i = 0, t = 0; i < n; i++) for (let j = 0; j < nf; j++, t++) {
      const w = Math.atan2(B[t], A[t]) / TAU + .5, s = .5 + S.rp_skew * clamp(turn(U[i] / (2 * along), j / nf * 8), -1.6, 1.6),
        x = (near0(w < s ? w / s : (1 - w) / (1 - s), g0)) / near0(1, g0);
      A[t] = (mix(Math.sin(x * Math.PI / 2), x, S.rp_flat) - .5) * soft(.1, .75, Math.hypot(A[t], B[t]) / mean);
    }
    return A;
  };
  /** One fold where something gathers the film: its middle (u0, v0), half its length round the duct, how far it leans, how deep (less than 0 = a
   * valley), how wide, how much it bows. The bottom is a sharp line with a soft rise on both sides; a round profile would look like rubber. */
  const stamp = (u0, v0, half, lean, deep, w, bow = 0, only = null, reach = 4) => {
    const more = reach * w + Math.abs(lean) * half + Math.abs(bow), i0 = row(u0 - more), i1 = row(u0 + more), c = 1 / Math.hypot(1, lean);
    if (i1 <= i0) return;
    // narrower than the points can show: wider and flatter
    const fine = .72 * ((U[Math.min(n - 1, i1)] - U[i0]) / Math.max(1, i1 - i0)); if (w < fine) { deep *= w / fine; w = fine; }
    for (let j = Math.ceil((v0 - half) / dv), e = Math.floor((v0 + half) / dv); j <= e; j++) {
      const y = j * dv - v0, t = y / half, a = 1 - t * t; if (a <= 0) continue;
      const top = deep * a ** .75, wide = w * (.55 + .45 * a), m = u0 + lean * y + bow * t * t, q = ((j % nf) + nf) % nf;
      for (let i = i0; i < i1; i++) if (!only || only(U[i])) H[i * nf + q] += top * Math.exp(-near0(U[i] - m, .1) * c / wide);
    }
  };
  /* swells, then the ripples in two sizes: deeper on the inside of a bend, calmer but not gone on its outside, where the film is stretched */
  const wide = Math.round(V / (S.swell_round * Z)), swell = noise(d() * 1e6, wide), high = noise(d() * 1e6, 7), high2 = noise(d() * 1e6, 11),
    big = ripples(S.ra_pitch, S.ra_along, S.ra_round, S.ra_lean, d() * 1e6), small = ripples(S.rb_pitch, S.rb_along, S.rb_round, S.rb_lean,
      d() * 1e6);
  for (let i = 0, t = 0; i < n; i++) for (let j = 0; j < nf; j++, t++) {
    const q = side(i, j * dv) * bendy[i], k = 1 + (q > 0 ? S.bend_in : S.bend_out) * q, r = j / nf,
      much = (o, a) => clamp(S.rp_mean + S.rp_uneven * o(U[i] / a, r * (o === high ? 7 : 11)), ...S.rp_k);
    H[t] = (S.swell_h0 + S.swell_h1 * loose[i]) * swell(U[i] / (S.swell_len * Z), r * wide)
      + Z * k * ((S.ra_h0 + S.ra_h1 * loose[i]) * much(high, 3.1) * big[t] + S.rb_h * mix(S.calm_small, 1,
        clamp((Math.abs(U[i] - tie) - 1) / S.calm_len, 0, 1)) * much(high2, 2.3) * small[t]);
  }
  // the folds on the inside of a bend, with their branches and crumples
  for (let u = 1; u < long;) {
    const i = near(u), k = bend[i]; if (k < 1 / S.bend_from_r) { u += .5; continue; }
    const mid = (inner[i] + Math.PI) * R, deep = clamp(k * S.bend_r, .55, 1.1), half = R * RAD * d.in(...S.bf_half_deg),
      at = mid + d.bell(S.bf_off), step = S.bf_step * Z;
    stamp(u + d.bell(S.bf_shift), at, half, d.bell(S.bf_lean), -d.in(...S.bf_h) * deep * Z, d.in(...S.bf_w) * Z, d.bell(S.bf_bow));
    for (let q = d.of(S.br_n); q > 0; q--) {
      const s = d.sign(), h = d.in(...S.br_half) * Z;
      stamp(
        u + d.bell(S.br_shift), at + s * (half * S.br_from + h * S.br_own), h, d.sign() * d.in(...S.br_lean), -d.in(...S.br_h) * deep * Z,
        d.in(...S.br_w) * Z, d.bell(S.br_bow)
      );
    }
    for (let q = 0; q < S.cr_n; q++) stamp(
      u + step * d.in(-.5, .5), mid + d.bell(S.cr_spread), d.in(...S.cr_half) * Z, d.bell(S.cr_lean), -d.sign(S.cr_valleys) * d.in(...S.cr_h) * Z,
      d.in(...S.cr_w) * Z, d.bell(S.cr_bow)
    );
    u += step * d.in(1 - S.bf_jitter, 1 + S.bf_jitter);
  }
  /* film does not bend like rubber: between its folds it lies in flat pieces that hang together. So the shape so far is taken at scattered places, and
     most of it is drawn flat from one to the next */
  {
    const a = Math.ceil(long / S.ft_gap / Z) + 3, b = 2 * Math.round(V / S.ft_round / Z / 2), G = new Float32Array(n * nf).fill(NaN),
      at = (u, v) => {
        const i = clamp(row(u), 1, n - 1), t = clamp((u - U[i - 1]) / (U[i] - U[i - 1]), 0, 1), j = ((Math.round(v / dv) % nf) + nf) % nf;
        return mix(H[(i - 1) * nf + j], H[i * nf + j], t);
      },
      Q = Array.from({ length: a * b }, (_, k) => {
        const j = k % b, i = (k - j) / b, u = (i - 1 + .5 * (j % 2) + d.in(-.36, .36)) * S.ft_gap * Z, v = (j + d.in(-.36, .36)) * V / b;
        return [u, v, at(u, v)];
      }),
      put = (i, j) => { const [u, v, h] = Q[i * b + j % b]; return [u, j < b ? v : v + V, h]; };
    const flat = (p, q, r) => {
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (Math.abs(area) < 1e-6) return;
      const v0 = Math.min(p[1], q[1], r[1]), v1 = Math.max(p[1], q[1], r[1]);
      for (let i = row(Math.min(p[0], q[0], r[0])), e = row(Math.max(p[0], q[0], r[0]) + 1e-6); i < e; i++)
        for (let j = Math.ceil(v0 / dv); j * dv <= v1; j++) {
        const x = U[i] - p[0], y = j * dv - p[1], f = (x * (r[1] - p[1]) - (r[0] - p[0]) * y) / area, g = ((q[0] - p[0]) * y - x * (q[1] - p[1])) / area;
        if (f > -1e-6 && g > -1e-6 && f + g < 1.00001) G[i * nf + ((j % nf) + nf) % nf] = p[2] + f * (q[2] - p[2]) + g * (r[2] - p[2]);
      }
    };
    for (let i = 0; i < a - 1; i++) for (let j = 0; j < b; j++) {
      const p = put(i, j), q = put(i + 1, j), r = put(i, j + 1), s = put(i + 1, j + 1);
      if (j % 2) { flat(p, s, r); flat(p, q, s); } else { flat(p, q, r); flat(q, s, r); }
    }
    for (let t = 0; t < H.length; t++) if (G[t] === G[t]) H[t] = mix(H[t], G[t], S.ft_share);
  }
  // how far from the top, as an angle
  const top = j => Math.abs(j * dv / R - Math.PI);
  // under a strap: calm first, then its dent, then the folds that fan out beside it
  for (const w of web) {
    for (let i = row(w - 9), e = row(w + 9); i < e; i++) {
      const off = Math.max(0, Math.abs(U[i] - w) - S.web_w / 2), calm = 1 - (1 - S.web_calm) * Math.exp(-((off / S.web_calm_len) ** 2)),
        dent = S.web_dent * Math.exp(-((off / S.web_dent_fade) ** S.web_dent_pow));
      for (let j = 0; j < nf; j++) H[i * nf + j] = H[i * nf + j] * calm - dent * soft(S.web_dent_gone_deg * RAD, S.web_dent_full_deg * RAD, top(j));
    }
    for (const s of [-1, 1]) for (let q = 0; q < S.wf_n; q++) {
      const v = d.in(-1, 1) * S.wf_spread_deg * RAD * R;
      stamp(
        w + s * (S.web_w / 2 + d.in(...S.wf_out)), v, d.in(...S.wf_half), -s * Math.sign(v) * d.in(...S.wf_lean), -d.in(...S.wf_h), d.in(...S.wf_w),
        d.bell(.25), u => (u - w) * s > S.web_w / 2 - .05
      );
    }
  }
  /* the tie: a waist with a groove for the tie, and pleats that run along the duct from it, deeper toward the board */
  const base = U.map(u => {
    const o = Math.abs(u - tie), w = clamp(o / (u < tie ? tie : S.waist_len), 0, 1);
    return R - (R - S.waist_r * Z) * (u < tie ? 1 - .62 * w ** .8 : 1 - w * w * (3 - 2 * w)) - S.tie_bite * Z * Math.exp(-((o / .3) ** 2));
  });
  for (let i = 0; i < n; i++) {
    const o = Math.abs(U[i] - tie), k = (S.calm_near_tie + (1 - S.calm_near_tie) * clamp((o - .3) / S.calm_len, 0, 1)) * clamp((o - .18) / .5, 0, 1);
    for (let j = 0; j < nf; j++) H[i * nf + j] = Math.max(-S.fold_sum_max * Z, H[i * nf + j] * k);
  }
  // the pleats go on under the tie, pressed flatter
  const grip = (o, rise) => mix(S.pleat_under_tie, 1, clamp((o - .12) / rise, 0, 1));
  for (const s of [-1, 1]) for (let a = 0; a < V - 1; a += d.in(...S.pleat_gap)) {
    const v0 = a + d.in(-.2, .2), l = s > 0 ? d.in(...S.pleat_len) : 2.6, deep = d.of(S.pleat_h) * d.in(.8, 1.2), lean = d.bell(S.pleat_lean),
      w = d.in(...S.pleat_w) * (s > 0 ? 1 : S.skirt_sharp);
    for (let i = s > 0 ? row(tie) : 0, e = s > 0 ? row(tie + l) : row(tie - .01); i < e; i++) {
      const o = Math.abs(U[i] - tie), f = clamp(o / l, 0, 1),
        k = (s > 0 ? (1 - f) ** 1.1 : S.skirt_k_tie + (S.skirt_k_board - S.skirt_k_tie) * f) * grip(o, S.pleat_rise),
        m = v0 + (U[i] - tie) * lean, wide = w * (1 + S.pleat_fan * f), r = Math.ceil(2.4 / dv);
      for (
        let q = Math.round(m / dv) - r, z = q + 2 * r; q <= z; q++
      ) H[i * nf + ((q % nf) + nf) % nf] -= deep * k * Math.exp(-near0(q * dv - m, .9 * dv) / wide);
    }
  }
  /*
   * Round the tie the film has a sixth too much girth for its waist. It goes into some thirty small gathers: flat strips that meet in sharp lines,
   * deep at the tie and dying out at different lengths, and it puffs out a little on both sides of the tie.
   */
  for (const s of [-1, 1]) for (let a = 0, gap = 1; a < V - .5; a += gap) {
    gap = d.in(...S.gather_gap);
    const l = s > 0 ? d.in(...S.gather_len) : 1.9, deep = d.in(...S.gather_h) * Z, lean = d.bell(S.gather_lean), bow = d.bell(.02), half = gap * .56;
    for (let i = s > 0 ? row(tie) : row(tie - l), e = s > 0 ? row(tie + l) : row(tie - .01); i < e; i++) {
      const y = U[i] - tie, o = Math.abs(y), f = clamp(o / l, 0, 1),
        k = deep * (1 - f) ** .8 * (1 + S.gather_near * (1 - soft(.4, 1.3, o))) * grip(o, S.gather_rise);
      const m = a + y * lean + bow * y * y, wide = half * (1 + .5 * f), r = Math.ceil(wide / dv), c = Math.round(m / dv);
      for (let q = c - r; q <= c + r; q++) {
        const y = near0(q * dv - m, .9 * dv), x = y / wide;
        // on the skirt they are flat petals with sharp narrow valleys between them
        if (x < 1) H[i * nf + ((q % nf) + nf) % nf] -= k * (s > 0 ? .7 * (1 - x) + .3 * Math.exp(-x * 5)
          : .3 * (1 - x) + .9 * Math.exp(-y / S.skirt_valley));
      }
    }
  }
  /* besides the pleats the film between the tie and the board lies in many thin sharp folds, too narrow for the points above. How much deeper it lies
   * there, on twice as many points round it: those narrow the pleats' round backs by half */
  const thin = new Float32Array(n * nf * 2), c = dice('thin ' + id);
  for (let a = 0; a < V - .1; a += c.in(...S.thin_gap)) {
    const h = c.in(...S.thin_h), lean = c.bell(S.thin_lean), wide = c.in(...S.thin_w), out = c.in(...S.thin_out), lap = c.sign();
    for (let i = row(tie - out), e = row(tie - .1); i < e; i++) {
      const o = tie - U[i], k = h * soft(.1, .28, o) * (1 - soft(out - .5, out, o)), m = a + lean * o, r = Math.ceil(9 * wide / dv);
      for (let q = Math.round(m / dv * 2) - r, z = q + 2 * r; q <= z; q++) {
        // steep on one side, a long flat slope on the other
        const x = q * dv / 2 - m, t = i * nf * 2 + ((q % (nf * 2)) + nf * 2) % (nf * 2), w = x * lap > 0 ? wide * 3.4 : wide;
        thin[t] = Math.max(thin[t], k * Math.exp(-near0(x, .3 * dv) / w));
      }
    }
  }
  // tieR = the inner side of the tie; nothing comes through it
  const full = noise(d() * 1e6, 23), tieR = (S.waist_r - S.tie_bite + .02) * Z;
  for (let i = 0, e = row(tie + 6); i < e; i++) {
    const o = Math.abs(U[i] - tie), up = S.gather_puff * Z * soft(.15, .34, o) * (1 - soft(1.2, 6, o)), s = U[i] < tie ? 3 : 9;
    for (let j = 0; j < nf; j++) {
      const h = Math.max(H[i * nf + j], -.72 * Z) + up * mix(clamp(1 + .55 * full(s, j / nf * 23), .35, 1.7), 1, soft(.8, 2.5, o));
      H[i * nf + j] = o < .18 ? Math.min(h, tieR - base[i]) : h;
    }
  }
  /* near the board brushed mastic fills most of the pleats, and under it the film lies a little deeper, so that no fold comes through; the paste
   * itself is seal.js' */
  const sink = u => S.ms_sink * (1 - soft(1, 1.5, u));
  for (let i = 0; i < n && U[i] < 2; i++) {
    const k = S.ms_fill * (1 - soft(1.35, 1.9, U[i])), r = Math.round(S.ms_fill_round / dv),
      h = Array.from({ length: nf }, (_, j) => {
        let s = 0; for (let q = -r; q <= r; q++) s += H[i * nf + ((j + q) % nf + nf) % nf]; return s / (2 * r + 1);
      });
    for (let j = 0; j < nf; j++) H[i * nf + j] = mix(H[i * nf + j], h[j], k) - sink(U[i]);
  }
  /* the straps: each one is pulled tight round the duct and up to its two nails, and the film is pressed flat against it */
  const woodY = Math.max(...M.map(m => m.p[1])) + R + S.web_top, holds = web.map(w => {
    const h = strapLine(line.at(w), woodY, f => {
      const j = Math.round((f + Math.PI) / TAU * nf); let s = 0, c = 0;
      for (let i = row(w - S.web_w / 2 - .01), e = row(w + S.web_w / 2 + .01); i < e; i++) { s += base[i] + H[i * nf + ((j % nf) + nf) % nf]; c++;
        } return s / c;
    });
    for (let i = row(w - S.web_w / 2 - .1), e = row(w + S.web_w / 2 + .1); i < e; i++) for (let j = 0; j < nf; j++) {
      const f = ((j * dv / R - Math.PI) + TAU) % TAU; if (f > h.from && f < h.to) H[i * nf + j] = h.r(f) - S.web_t / 2 - .003 - base[i];
    }
    return { ...h, u: w };
  });
  const lie = noise(d() * 1e6), rest = L.floor.insul - 1.3, P = new Float32Array(n * nf * 3);
  for (let i = 0; i < n; i++) {
    const m = M[i], o = 1 + S.bend_oval * clamp(bend[i] * S.bend_r, 0, 1), level = 1 - soft(.12, .35, Math.abs(m.t[1])), a = inner[i];
    for (let j = 0; j < nf; j++) {
      const f = j * dv / R - Math.PI, r = base[i] + H[i * nf + j], q = Math.cos(f - a),
        oval = mix(1, q * q / o + (1 - q * q) * o, clamp(bend[i] * S.bend_r, 0, 1) * (bendy[i] > .02 ? 1 : 0));
      let p = add(add(m.p, m.n, r * Math.cos(f) * oval), m.x, r * Math.sin(f) * oval);
      // where it lies on the wool its belly is flat and wide, with a soft edge
      if (level > 0) {
        const y = rest + S.lie_uneven * lie(U[i] / 5, f * R / 6), e = p[1] - y, s = S.lie_soft, up = e > s ? 0 : e < -s ? -e : (s - e) ** 2 / (4 * s);
        if (up > 0 || m.p[1] - R < y + 1) {
          const wide = 1 + S.lie_bulge * clamp(1 - (p[1] - y) / (1.6 * R), 0, 1) * soft(y + 1, y - .5, m.p[1] - R) * level;
          p = add(m.p, add(p, m.p, -1).map((x, k) => k === 1 ? x : x * wide)); p[1] += up * level;
        }
      }
      P.set(p, (i * nf + j) * 3);
    }
  }
  /** How far out the finished jacket is, u inches along and f round (0 = the top, a quarter turn = toward its side). */
  const reach = (u, f) => {
    const i = clamp(row(u), 1, n - 1), t = clamp((u - U[i - 1]) / (U[i] - U[i - 1]), 0, 1), w = ((f + Math.PI) * R / dv % nf + nf) % nf,
      j = Math.floor(w), g = w - j, h = (a, b) => base[a] + H[a * nf + b % nf];
    return mix(mix(h(i - 1, j), h(i - 1, j + 1), g), mix(h(i, j), h(i, j + 1), g), t);
  };
  /** How much of the light around a point of the film can send on. What it mirrors from below is the floor in the duct's own shadow, and the bottom of
   * a fold mirrors the fold's other side. Down there it is a cooler gray too, because the picture it mirrors has nothing but sunny wood below. */
  const lit = (i, j) => {
    const f = j * dv / R - Math.PI, m = M[i], down = -(m.n[1] * Math.cos(f) + m.x[1] * Math.sin(f)), h = q => H[clamp(i + q, 0, n - 1) * nf + j],
      deep = (h(-3) + h(3) + h(-2) + h(2)) / 4 - h(0);
    const low = soft(...S.belly_from, down); return [...S.belly_tint.map(q => mix(1, q, low)), mix(1, S.belly, low) * (1 - S.valley * soft(.03, .3, deep))];
  };
  const J = { id, D, R, line, U, nf, V, dv, P, M, web, holds, woodY, reach, lit, sink, long, row, cut: !!cut, tieR, thin }; kept.set(D, J); return J;
}

/** The way a tight strap takes round a duct and up to its two nails, as a rubber band would: r(f) = how far out it lies, f = the angle from the top;
 * it lies on the duct between the angles from and to. reach(f) = the duct's own outline there. */
function strapLine(m, woodY, reach) {
  const S = SIZE, N = 120, at = f => { const r = reach(f) + S.web_lift; return [Math.sin(f) * r, Math.cos(f) * r]; },
    nail = Math.max(.2, Math.abs(m.x[0]) * (S.web_beam[0] / 2 + S.web_t)), up = woodY - m.p[1], Q = [[nail, up, 1], [-nail, up, 1]];
  for (let k = 8; k <= N - 8; k++) Q.push(at(k / N * TAU));
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = list => {
    const h = []; for (const p of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop();
    return h;
  };
  const angle = p => (Math.atan2(p[0], p[1]) + TAU) % TAU,
    hull = [...half(Q), ...half(Q.slice().reverse())].map(p => ({ p, f: angle(p), nail: p[2] })).sort((a, b) => a.f - b.f),
    on = hull.filter(q => !q.nail);
  const r = f => {
    let k = hull.findIndex(q => q.f > f); if (k < 0) k = 0; const a = hull[(k + hull.length - 1) % hull.length].p, b = hull[k].p, x = b[0] - a[0],
      y = b[1] - a[1];
    return (a[0] * y - a[1] * x) / (Math.sin(f) * y - Math.cos(f) * x);
  };
  return { r, from: on[0].f, to: on[on.length - 1].f, m };
}

/** One black woven strap: a saddle under the duct, both ends straight up to a short 2x4, where each lies flat on its side, stapled, with a loose
 * tail. */
function hanger(J, hold, web, wood, metal, seed) {
  const S = SIZE, { m, from, to } = hold, woodY = J.woodY, d = dice(seed), [bw, bh, bl] = S.web_beam, half = S.web_w / 2;
  const at = steps(from, to, .1).map(f => { const o = add(m.n.map(x => x * Math.cos(f)), m.x, Math.sin(f));
    return { p: add(m.p, o, hold.r(f)), w: m.t }; });
  // from the duct up; near the wood it turns until it lies flat on the 2x4, which runs front to back like the others
  const side = m.x[0] >= 0 ? 1 : -1, leg = (s, from) => {
    const nail = [m.p[0] + s * (bw / 2 + S.web_t), woodY, m.p[2]], way = add(nail, from.p, -1), l = Math.hypot(...way),
      turn = m.t[2] < 0 ? [0, 0, -1] : [0, 0, 1], out = [], t0 = 1 - S.web_twist_len / l;
    for (const t of [.2, .45, .68, ...steps(t0, 1, .022)]) out.push({ p: add(add(from.p, way, t), [0, 0, 1], d.bell(.008)),
      w: unit(between(from.w, turn, soft(t0, 1, t))) });
    for (const y of [.35, .8, 1.3, 1.8, 2.2]) out.push({ p: [nail[0], woodY + y, nail[2] + y * .05 * s], w: turn });
    // the tail is folded over sharply and hangs down flat on the strap, a little aslant, its end curled
    const tail = new THREE.CatmullRomCurve3([[0, 2.42, 0], [.015, 2.56, .01], [.07, 2.63, .02],
      [.135, 2.57, .03], [.15, 2.42, .05], [.142, 2, .14], [.15, 1.6, .22],
      [.19, 1.32, .27], [.29, 2.6 - S.web_tail, .3]].map(q => new THREE.Vector3(...q)), false, 'centripetal');
    for (const q of tail.getSpacedPoints(24)) out.push({ p: [nail[0] + s * q.x, woodY + q.y, nail[2] + (.11 + q.z) * s], w: turn });
    return out;
  };
  const line = [...leg(-side, at[at.length - 1]).reverse(), ...at.slice().reverse(), ...leg(side, at[0])];
  /* one band: its flat direction w, and what is out: across w and the way it runs */
  const ring = line.map((q, k) => {
    const a = line[Math.max(0, k - 1)].p, b = line[Math.min(line.length - 1, k + 1)].p, t = unit(add(b, a, -1)), w = unit(add(q.w, t, -dot(q.w, t)));
    return { p: q.p, a: w, b: cross(t, w) };
  });
  let run = 0;
  const O = [[-half, .5], [-half * .9, 1], [half * .9, 1], [half, .5], [half, -.5], [half * .9, -1], [-half * .9, -1], [-half, -.5]],
    V = [0, .09, 1.66, 1.75, 1.78, 1.87, 3.44, 3.5, 3.53];
  web.sheet(
    ring.length, 9,
    (i, j) => {
      const q = ring[i], [x, y] = O[j % 8]; if (i && !j) run += Math.hypot(...add(q.p, ring[i - 1].p, -1));
      return [add(add(q.p, q.a, x), q.b, y * S.web_t / 2), run, V[j]];
    },
    { loop: true }
  );
  const X = [m.p[0], woodY + bh / 2, m.p[2]];
  bar(
    wood, steps(-bl / 2, bl / 2, 2).map(z => ({ p: add(X, [0, 0, z]), a: [1, 0, 0], b: [0, 1, 0] })), rounded(bw, bh, .12, 3).map(([x, y]) => [x, y]),
    { ends: 'none', u: d() * 200 }
  );
  for (const s of [-1, 1]) for (const y of [.75, 1.55]) {
    const c = [X[0] + s * (bw / 2 + .035), woodY + y, X[2] + s * .03 + d.bell(.03)];
    bar(
      metal, [0, .045, .06].map((x, k) => ({ p: add(c, [s * x, 0, 0]), a: [0, 1, 0], b: [0, 0, s] })), circle(.14, 10),
      { ends: 'both', scale: k => [1, .9, .5][k] }
    );
  }
  return { X, half: [bw / 2, bh / 2, bl / 2] };
}

/** The sawn ends of the 2x4: a picture of its rings, drawn here. */
function endGrain() {
  const w = 96, h = 224, im = new ImageData(w, h), a = noise(77), b = noise(78);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {                                  // each ring darkens slowly outward and ends at once
    const r = Math.hypot(x / 64 + .9, (y / 64 - 1.2) * .92) + .035 * a(x / 40, y / 40), p = r * 6.4 % 1,
      dark = soft(.3, .9, p) * (1 - soft(.94, 1, p)), k = (.96 - .3 * dark) * (1 + .06 * b(x / 2.2, y / 2.2)), i = (y * w + x) * 4;
    im.data[i] = 255 * Math.min(1, k); im.data[i + 1] = 243 * Math.min(1, k * (1 - .05 * dark));
    im.data[i + 2] = 222 * Math.min(1, k * (1 - .1 * dark)); im.data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(im.data, w, h); t.flipY = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;      // from its numbers: Safari would lose a 2D canvas together with the graphics
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** The liner's opening where it is cut: some nine pieces of film between the places where it holds, no two as long or pushed in as far, a few of them
 * still round, with soft corners. How far out it is, f = the angle from the top. The wool and the film both end on this line. */
function opening(seed) {
  const S = SIZE, n = S.liner_dent_n, N = 720, d = dice(seed), own = dice(seed + 4), r = S.liner_d / 2, [short, longest] = S.liner_dent_gap,
    gap = Array.from({ length: n }, () => d.in(short, longest)), all = gap.reduce((a, b) => a + b, 0), deep = gap.map(() => d.in(.4, 1.7)),
    R = new Float32Array(N), from = d.in(0, N) | 0, every = Math.round(n / S.liner_lies), at = []; let a = 0;
  gap.forEach((g, q) => {
    const h = g / all * Math.PI, i0 = Math.round(a / TAU * N), i1 = Math.round((a + 2 * h) / TAU * N); a += 2 * h; at.push((i0 + from) % N);
    // the wool pushes nearly every piece in, a long one more than a short one, and never quite in its middle
    const push = (q + 2) % every ? 1 : 0, bow = push * mix(...S.liner_bow, (g - short) / (longest - short)),
      lean = Math.log(.5) / Math.log(own.in(...S.liner_bow_at));
    for (let i = i0; i < i1; i++) {
      const t = (i + .5 - i0) / (i1 - i0), dent = push * r * (1 - Math.cos(h) / Math.cos((2 * t - 1) * h)) * deep[q];
      R[(i + from) % N] = r - Math.min(S.liner_dent_h, dent) - bow * Math.sin(Math.PI * t ** lean);
    }
  });
  const inch = N / TAU / r, soften = wide => {
    const w = Math.round(wide * inch / 2); let o = R;
    for (let pass = 0; pass < 2; pass++) o = o.map((_, i) => {
      let s = 0; for (let k = -w; k <= w; k++) s += o[(i + k + N) % N]; return s / (2 * w + 1);
    });
    return o;
  };
  const [wide, some] = S.liner_round, crisp = soften(S.liner_soft), blunt = soften(wide), first = own() * n | 0,
    round = Array.from({ length: some }, (_, k) => at[(first + Math.round(k * n / some)) % n]);
  R.forEach((_, i) => {
    const near = Math.min(...round.map(c => { const q = Math.abs(i - c); return Math.min(q, N - q); })) / inch;
    R[i] = mix(blunt[i], crisp[i], soft(...S.liner_round_reach, near));
  });
  const [high, long] = S.liner_wave, turns = Math.round(TAU * r / long), wave = noise(seed + 9, turns);
  R.forEach((x, i) => { R[i] = x + high * wave(i / N * turns, 0); });
  return f => { const x = (((f / TAU) % 1) + 1) % 1 * N, i = Math.floor(x); return mix(R[i % N], R[(i + 1) % N], x - i); };
}
/** The cut end: the wool lies round the liner in many thin loose layers. Most of them are only in its picture; between a few the wool really parts, and
 * there it swells out in soft low rolls. These gaps wave, come and go, and the rows of points follow them, so that they stay sharp. The wool comes a
 * little past the film at the rim, and at the liner it hides the liner's edge. */
const GAP = [.97, .87, .84], GLINT = tone('#a9abae', '#ffd8cc');
function cutEnd(J, wool, open, seed) {
  const S = SIZE, u = J.long, m = J.line.at(u), n = S.wool_round, K = S.wool_folds, d = dice(seed), up = J.D.od / 11 * S.wool_up,
    T = [0, .12, .34, .68, .9], tiles = Math.max(1, Math.round(TAU * J.R * .84 / S.dw_tile_long)),
    N = (k, c) => { const f = noise(seed + k, c); return (x, g) => f(x, g * c); };
  const slow = N(1, 9), wave = N(2, 23), quick = N(3, 47), lump = N(4, 13), roll = N(5, 19), pale = N(6, 11), fine = N(7, 74), hold = N(8, 14);
  const put = (f, q, o, a) => add(add(add(m.p, m.n, Math.cos(f) * q + up * a), m.x, Math.sin(f) * q), m.t, o);
  // where the gaps run (0 = at the film, 1 = at the liner) and how far each one is open there
  const gaps = Array.from({ length: n }, (_, j) => {
    const g = j / n, Y = [0], least = S.wool_least / K;
    for (let k = 1; k < K; k++) {
      Y.push(clamp((k + S.wool_wander * (slow(k * .4, g) + .7 * wave(k * .8, g) + .5 * quick(k * 1.3, g))) / K, 0, 1));
    }
    Y.push(1); for (let k = 1; k < K; k++) Y[k] = Math.max(Y[k], Y[k - 1] + least);
    for (let k = K - 1; k; k--) Y[k] = Math.min(Y[k], Y[k + 1] - least);
    return { Y, on: Y.map((_, k) => !k || k === K ? .6 : soft(-.1, 1.1, hold(k * 1.7, g) + .3)) };
  });
  const surface = (g, k, t, { Y, on }) => {
    const e = Math.min(K, k + 1), f = g * TAU - Math.PI, a = mix(Y[k], Y[e], t), big = clamp((Y[e] - Y[k]) * K, .3, 1.5), out = J.reach(u, f) - .02;
    const near = Math.max(on[k] * (1 - soft(0, .3, t)), on[e] * soft(.75, 1, t)), round = mix(1, Math.sin(Math.PI * t) ** .7, near),
      swell = S.wool_roll * big * clamp(1 + .6 * roll(k * 3.1, g), .2, 2.2);
    const o = S.wool_bulge * soft(0, .13, a) * soft(1.03, .8, a) * clamp(1 + .75 * lump(a * 2.6, g), .2, 2.4) + swell * round
      - (t ? 0 : S.wool_gap * big * on[k]) + .022 * fine(a * 9, g);
    const past = S.wool_past * soft(.16, .02, a) * Math.sin(Math.PI * t) * clamp(.35 + quick(9.5, g), 0, 1.6);
    return { f, a, o, q: mix(out, open(f) - S.wool_over, a) + past };
  };
  wool.sheet(K * T.length + 3, n + 1, (i, j) => {
    const g = (j % n) / n, lap = i - K * T.length, k = lap < 0 ? Math.floor(i / T.length) : K, t = lap < 0 ? T[i % T.length] : 0, G = gaps[j % n];
    const { f, a, q, o } = surface(g, k, t, G), x = clamp(pale(k * 1.7, g) + .3, 0, 1.4), crest = [1 - .02 * x, 1 - .09 * x, 1 - .11 * x];
    const deep = lap >= 0 ? .75 : t ? t < .2 ? .34 * G.on[k] : t > .88 ? .3 * G.on[k + 1] : 0 : k ? G.on[k] : .55;
    return [put(f, q + (lap > 1 ? .04 : 0), lap >= 0 ? [.03, -.05, -.16][lap] : i ? o : -.05, a), j / n * tiles * S.dw_tile_long,
      (k + t) * .3 + .2 + Math.max(0, lap) * .06, [...between(crest, GAP, deep), mix(1, .8, deep)]];
  }, { loop: true });
  // loose fibers, most of them at the film, some in tufts where the knife pulled them out
  const away = f => add(m.n.map(x => x * Math.cos(f)), m.x, Math.sin(f)), round = f => add(m.x.map(x => x * Math.cos(f)), m.n, -Math.sin(f));
  const spot = rim => {
    const j = Math.floor(d() * n), k = rim ? 0 : Math.floor(d.in(0, K)), s = surface(j / n, k, rim ? d.in(.1, .7) : d.in(.3, .7), gaps[j]);
    return { ...s, p: put(s.f, s.q, s.o, s.a) };
  };
  const fiber = (p, f, rim, long) => {
    const a = away(f), way = unit(add(add(m.t.map(x => x * d.in(.15, .7)), a, rim ? d.in(-.1, .9) : d.bell(.4)), round(f), d.bell(.9)));
    wisp(wool, p, way, long, d, unit(add(m.t, a, rim ? .5 : 0)), [1, .97, .95], S.wool_loose_w);
  };
  for (let k = 0; k < S.wool_tufts; k++) {
    const rim = d() < .6, { f, p } = spot(rim);
    for (let i = 0; i < S.wool_tuft_n; i++) fiber(add(add(p, away(f), d.bell(.05)), round(f), d.bell(.08)), f, rim, d.in(...S.wool_tuft_len));
  }
  for (let k = 0; k < S.wool_loose; k++) { const rim = d() < .65, { f, p } = spot(rim); fiber(p, f, rim, d.in(...S.wool_loose_len)); }
}
/** The inside of the liner between two places: film over a wire that winds through it like a spring. Between its turns the film sags a little and
 * lies in flat pieces; the wire shows as a thin raised line. */
function tube(J, S, from, to, cols, at, open, wider = 0) {
  const Z = SIZE, W = Z.wire_pitch, r = Z.liner_d / 2 + wider, id = [], turns = Math.ceil((to - from) / W) + 1, own = noise(77, 512);
  for (let i = 0; i <= turns * at.length; i++) {
    const w = at[i % at.length], t = Math.floor(i / at.length), line = [];
    for (let j = 0; j <= cols; j++) {
      const f = j / cols * TAU - Math.PI, u = clamp(from + (t + w - f / TAU) * W - W / 2, from, to), m = J.line.at(u), k = Math.sin(Math.PI * w),
        end = soft(12, 0, J.long - u),
        flat = open ? (r - open(f + .35 * own(t + w - f / TAU, 3) * soft(1.2, 3, J.long - u))) * mix(.16 + .5 * k ** .8, 1,
          soft(1.4, .1, J.long - u)) * mix(.55, 1, end) : 0,
        q = r + (Z.film_sag * .5 * k - Z.wire_proud * soft(Z.wire_wide, .008, Math.min(w, 1 - w) * W)) * soft(0, .15, to - u) - flat,
          up = open ? Z.wool_up * J.D.od / 11 * end : 0;
      line.push(S.point(add(add(m.p, m.n, Math.cos(f) * q + up), m.x, Math.sin(f) * q), u, f / TAU * 2 * Z.liner_tile, 1,
        j === cols && i >= at.length ? id[i - at.length][0] : -1));
    }
    id.push(line);
  }
  const at0 = (a, b) => S.uv[id[a][b] * 2];
  for (let i = 1; i < id.length; i++) for (let j = 0; j < cols; j++) {
    if (at0(i - 1, j + 1) >= to || at0(i, j) <= from) continue;                                          // all of it beyond an end
    S.quad(id[i - 1][j], id[i - 1][j + 1], id[i][j + 1], id[i][j]);
  }
}

/** The film lies tight over the wire and catches the light there: a thin gray line at every turn, now and then broken off. It goes into the wool's
 * mesh, because that surface sends light back whatever stands in front of it. */
function glints(J, S, from, to, open, wider) {
  const Z = SIZE, W = Z.wire_pitch, n = 48, own = noise(77, 512), on = noise(78, 30), r = Z.liner_d / 2 + wider;
  for (let t = 0; from + t * W < to; t++) S.sheet(n + 1, 2, (i, j) => {
    const f = i / n * TAU - Math.PI, u = clamp(from + (t - f / TAU) * W - W / 2, from, to), m = J.line.at(u), end = soft(12, 0, J.long - u),
      flat = (r - open(f + .35 * own(t - f / TAU, 3) * soft(1.2, 3, J.long - u))) * mix(.16, 1, soft(1.4, .1, J.long - u)) * mix(.55, 1, end),
      q = r - Z.wire_proud * soft(0, .15, to - u) - flat - .006, up = Z.wool_up * J.D.od / 11 * end,
      c = clamp(.5 + .6 * on(t * 3.7, i / n * 30), 0, 1), p = add(add(m.p, m.n, Math.cos(f) * q + up), m.x, Math.sin(f) * q);
    return [add(p, m.t, (j - .5) * Z.wire_glint * (.4 + .6 * c)), u, j * .02, [...GLINT.map(x => x * c), .2 + .5 * c]];
  });
}
/** The last bit of the liner at the cut, with as many points as the wool's own rim: it goes under the wool's edge, so that no gap shows between
 * them. */
function rim(J, S, open) {
  S.sheet(3, 145, (i, j) => {
    const f = (j % 144) / 144 * TAU - Math.PI, o = [-.03, -.2, -.62][i], m = J.line.at(J.long + o), q = open(f) - [0, .004, .015][i],
      up = SIZE.wool_up * J.D.od / 11 * soft(12, 0, -o);
    return [add(add(m.p, m.n, Math.cos(f) * q + up), m.x, Math.sin(f) * q), J.long + o, j / 144 * 2 * SIZE.liner_tile];
  }, { loop: true });
}

export function flex(world, L, app, id) {
  const J = jacket(L, id), { nf, U, P } = J, t = thing(world, id, app.selName('run:' + id)), S = new Skin(), liner = new Skin(),
    web = new Skin(), wood = new Skin(), ends = new Skin(), metal = new Skin(), off = J.cut || J.D.off || L.open?.[id];
  /* twice as many points round it near the tie, where the gathers are. The film's picture goes a whole number of times round, whatever the duct's
   * size */
  const a = J.row(SIZE.near_len), girth = Math.max(1, Math.round(J.V / SIZE.tile_side)) * SIZE.tile_side, m = J.line.at(J.long), lips = off ? 3 : 0,
    put = (i, j) => { const k = (i * nf + j % nf) * 3; return [[P[k], P[k + 1], P[k + 2]], U[i], j / nf * girth, J.lit(i, j % nf)]; };
  /* at a cut the film shows its thin edge and curls in */
  const edge = (i, j) => {
    const [p, u, v, c4] = put(U.length - 1, j), c = add(m.p, m.n, 0), q = add(p, c, -1), l = Math.hypot(...q), k = [.012, .035, .16][i];
    return [add(add(p, q, -k / l), m.t, [.03, .035, -.06][i]), u + k, v, c4];
  };
  /* the skirt between the paste and the tie has twice as many points round it, for its thin folds */
  const b = J.row(SIZE.thin_from), c = J.row(SIZE.tie_out), pleat = (i, j) => {
    const [p, u, , c4] = put(i, j >> 1), [o] = put(i, j + 1 >> 1), q = between(p, o, .5), way = add(q, J.line.at(u).p, -1),
      deep = J.thin[i * nf * 2 + j % (nf * 2)];
    return [add(q, way, -deep / Math.hypot(...way)), u, j / nf / 2 * girth, [...c4.slice(0, 3), c4[3] * (1 - SIZE.valley * soft(.03, .16, deep))]];
  };
  const all = (_, k) => k, two = (_, k) => k * 2, under = S.sheet(b + 1, nf + 1, put, { loop: true })[b],
    skirt = S.sheet(c - b, nf * 2 + 1, (i, j) => pleat(b + 1 + i, j), { loop: true }),
    near = S.sheet(a - c, nf + 1, (i, j) => put(c + 1 + i, j), { loop: true }),
    far = S.sheet(U.length - a - 1 + lips, nf / 2 + 1, (i, j) => i < U.length - a - 1 ? put(a + 1 + i, j * 2) : edge(i - (U.length - a - 1), j * 2),
      { loop: true })[0];
  S.stitch(under, skirt[0], under.map(two), skirt[0].map(all)); S.stitch(skirt[c - b - 1], near[0], skirt[0].map(all), near[0].map(two));
  S.stitch(near[a - c - 1], far, near[0].map(all), far.map(two));
  /* the skirt flares toward the board: its flat petals look up less than the duct's back does, yet they carry the same dust */
  const film = S.mesh(), N = film.geometry.attributes.normal, w = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) if (S.uv[i * 2] < SIZE.tie_out - .1) {
    w.fromBufferAttribute(N, i); w.y += SIZE.skirt_dust * soft(.1, .8, w.y); w.normalize(); N.setXYZ(i, w.x, w.y, w.z);
  }
  t.add(film, 'jacket'); t.around = J.line.at(J.long * .45).p;                // from here the light may take what the film mirrors
  if (off) {                                             // finer where one looks into its open end
    const open = opening(5), wool = new Skin(), mid = Math.max(SIZE.liner_from + 2, J.long - 17), near = Math.max(mid + 1, J.long - 7.2);
    cutEnd(J, wool, open, 9);
    // fine where one looks in, plain between
    tube(J, liner, SIZE.liner_from, 13, 24, [0, .06, .5, .94], null, .02); tube(J, liner, 12.5, mid + 1, 24, [0], null, .04);
    tube(J, liner, mid, near + .5, 38, [0, .06, .5, .94], open, .055); tube(J, liner, near, J.long - .4, 48, WIRE, open, .03);
    glints(J, wool, near, J.long - .4, open, .03); rim(J, liner, open);
    t.add(wool.mesh(), 'ductwool');
  } else {                                               // seen through the collar from inside the plenum, as far as the bend
    tube(J, liner, SIZE.liner_from, 22, 36, [0, .06, .5, .94], null);
    const m = J.line.at(22), q = SIZE.liner_d / 2 + .1, c = liner.point(m.p, 0, 0, .3),
      id = circle(q, 24).map(([x, y]) => liner.point(add(add(m.p, m.x, x), m.n, y), x, y, .3));
    id.forEach((a, k) => liner.tri(c, id[(k + 1) % 24], a));
  }
  t.add(liner.mesh(), 'flexliner');
  J.holds.forEach((hold, k) => {
    const { X, half: [a, b, c] } = hanger(J, hold, web, wood, metal, 300 + k);
    for (const s of [-1, 1]) {
      const q = [[-a, -b, 0, 0], [a, -b, 1, 0], [a, b, 1, 1], [-a, b, 0, 1]].map(([x, y, e, f]) =>
        ends.point([X[0] + s * x, X[1] + y, X[2] + s * (c + .002)], e, f));
      ends.quad(...q);
    }
  });
  if (J.holds.length) {
    t.add(web.mesh(), 'web'); t.add(wood.mesh(), 'wood'); t.add(metal.mesh(), 'zinc'); t.add(ends.mesh(), 'wood').userData.picture = endGrain();
  }
  /* for the finger: a pipe with eight sides, nowhere thinner than the duct */
  const at = steps(0, J.long, 8).map(u => { const m = J.line.at(u); return { p: m.p, a: m.x, b: m.n }; }), p = new Skin();
  bar(p, at, circle(J.R / Math.cos(Math.PI / 8), 8), { ends: 'both' }); pick(world, t, p);
}
