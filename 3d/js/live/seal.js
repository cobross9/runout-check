// What closes and holds the air side: foil tape over the board's edges, brushed mastic over the joints and the collar, the collar with its damper,
// and the tie. Sizes: 3d/sheets/plenum-board.json and flex.json, under the names used below.
import * as THREE from 'three';
import { Skin, TAU, add, bar, between, circle, clamp, dice, dot, forget, mix, noise, panel, pick, places, rounded, soft, steps, tone, unit } from './air.js';
import { boards, outline } from './plenums.js';
import { jacket } from './flex.js';

const SIZE = {
  tape_face: 1.5, tape_lift: .008, tape_ridge_h: .008, tape_ridge_w: .12, tape_wander: .05, tape_start: 1, tape_end_lap: 1.5, corner_closed_r: .12,
    staple_pitch: 2, staple_crown: .4, staple_in: .7, staple_bump: [.007, .014], staple_shift: .3, staple_turn_deg: 7,
  mp_t: .046, mp_over_edge: .06, mp_over_seam: .024, mp_uneven: .55, mp_thin: [.13, .7], mp_ramp_pow: 1.1, mp_edge_step: .19, mp_edge_step_far: .34, mp_every: 4,
    mp_lump_len: 1.9, mp_thin_len: 3.1, mp_pull: 1.1, mp_pull_len: 5,
    mp_stroke: [1, 5.2], mp_stroke_out: .06, mp_stroke_most: .11, mp_stroke_run: [.5, 1.6], mp_stroke_slant: [.01, .05],
    mp_tooth: [.012, .21, .03, .8], ms_lip: .03, ms_level: .6,
      ms_finger: [1.1, .15], mj_edge: 1.85, mj_over: .6, mj_corner: .16, step_ramp: 1.1, step_ramp_board: .35,
  mt_t: .055, mt_lap: 1.4, mt_free: .9, mt_end: 1.15, mt_post: .38, mt_screw: .2, mt_step: .23, mt_lap_t: .035,
    mt_wave: [.12, 7], mt_from: .3, mt_head: [.4, .27, .2, .15, .08], mt_head_over: .02,
      blank_t: .03,
      mr_edge_r: 6.9, mr_wave: [.2, 9], ms_edge: 1.56, ms_t: .05, ms_wave: [.12, 6], ring_tiles: 3, mp_tile_long: 12, door_clear: .5,
  col_r: 3.5, tab_z: -2.02, tab_n: 20, tab_w: .8, tab_bent: .75, tab_uneven_deg: 8, col_out: 3.5, damper_out: 1.05, damper_d: 6.8,
    damper_t: .0187, rod_d: .25, handle_r: 5.35, handle_w: .35, handle_len: 1.9, handle_t: .05, handle_step: .18, wing_w: .72,
    rod_end: .45, rod_thread: .07,
    foot_r: [.4, .3, .22, .16, .12], foot_h: [0, .05, .08, .125, .18],
  tie_out: 2.25, tie_w: .345, tie_t: .06, tie_head: [.55, .45, .3], tie_tail: .3, tie_at: [4.1, -2.4],
};
const THIN = tone('#aeaaa2', '#cfccc5'), DIRT = [.6, .56, .5];

// ------------------------------------------------------------------------------------------------ foil tape
/** One strip over the k-th long edge, from x = a to b. up = how much higher it lies, because it laps over another one. dirt(x) = how much of what
 * it picked up shows along its lower edge there. */
function strip(S, b, k, x0, x1, seed, { up = 0, step = .5, dirt = null } = {}) {
  const v = b.O.corner(k), n1 = noise(seed), n2 = noise(seed + 1), d = dice(seed + 2), F = SIZE.tape_face, X = steps(x0, x1, step);
  const o = k === 1 ? [
    -F, -F + .035, -F + .08, -1, -.5, -.2, -.12, -.06, 0, .06, .12, .2, .5, 1, F - .035, F
  ] : [-F, -F + .035, -F + .08, -.7, -.24, -.1, 0, .1, .24, .7, F - .035, F],
    skew = [d.bell(.05), d.bell(.05)], shift = d() * 12;
  S.sheet(X.length, o.length, (i, j) => {
    const w = (o[j] < 0 ? n1 : n2)(X[i] / 2.6) * SIZE.tape_wander * Math.abs(o[j]) / F, edge = j === 0 || j === o.length - 1,
      end = i === 0 || i === X.length - 1, x = X[i] + (end ? skew[i ? 1 : 0] * o[j] * (i && Math.abs(x1 - b.cut) < .01 ? 0 : 1) : 0);
    const h = up + (edge || end ? .002 : SIZE.tape_lift) + SIZE.tape_ridge_h * Math.exp(-((o[j] / SIZE.tape_ridge_w) ** 2));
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
/** Mastic brushed along a joint. at = the places along it, close together: { v: inches along the stroke, a(t), b(t): [place, direction] of the
 * surface t inches from the joint to either side, ea, eb: how far the paste reaches there, cuta, cutb: how far it can go (a board's end), c0, ca,
 * cb: how wide the cove in the corner is }. The paste is lumpy and lies in strokes a few inches long that stand a little aslant, so its edge swings
 * softly with small teeth on it; most of it thins out to a gray film, a third of it ends thick. The lines of the brush are in the surface's own
 * picture. every = how many places the smooth inner part skips. round = the length of a ring, whose ends must meet. lip = how thick side b ends
 * where it lies on folded film: enough that no fold comes through. skin = runs with the same one are equally thick where they meet. */
function brushed(S, at, {
  seed, skin = seed, every = SIZE.mp_every, round = 0, flip = false, thick = SIZE.mp_t, cove = 5, over = null, lip = 0
}) {
  const Z = SIZE, m = at.length, d = dice(seed), end = round || at[m - 1].v + 1e-6, start = at[0].v, coarse = [0],
    // round a corner it skips none, or its straight pieces would cut the corner off
    bent = (j, k) => ['a', 'b'].some(s => dot(at[j][s](.3)[1], at[k][s](.3)[1]) < .93);
  for (let k = 1; k < m - 1; k++) { const c = coarse[coarse.length - 1]; if (k - c >= every || bent(c, k + 1)) coarse.push(k); }
  if (coarse.length > 1 && m - 1 - coarse[coarse.length - 1] < every / 2 && !bent(coarse[coarse.length - 2], m - 1)) coarse.pop(); coarse.push(m - 1);
  /* soft noise along the stroke that closes on a ring: a new value about every len inches; x = a second way, across */
  const along = (k, len, who = seed) => { const c = round ? Math.max(3, Math.round(round / len)) : 4096, f = noise(who * 31 + k, c);
    return (v, x = 0) => f(x + k * .37, round ? v / round * c : v / len); };
  // a hand does nothing at even distances: pull draws the thick and the thin places apart here and together there
  const far = along(6, Z.mp_pull_len, skin), pull = v => v + Z.mp_pull * far(v), bump = along(1, Z.mp_lump_len, skin),
    lump = (v, x) => clamp(bump(pull(v), x), -1, 1.7), thin = along(2, Z.mp_thin_len, skin), pale = along(3, .34, skin),
    [h1, l1, h2, l2] = Z.mp_tooth;
  /* the edge of one side: strokes one after the other. Each starts a little farther out or in than the last one ended, but no brush makes a step: it
   * is drawn out over an inch or so. Small uneven teeth on it, where the bristles ended */
  const edge = k => {
    const n1 = along(k, l1), n2 = along(k + 1, l2), list = [], first = d.bell(.05); let v = start, e = first;
    while (v < end - .01) {
      let l = d.in(...Z.mp_stroke); if (end - v - l < Z.mp_stroke[0]) l = end - v;
      const step = list.length ? clamp(d.bell(Z.mp_stroke_out), -Z.mp_stroke_most, Z.mp_stroke_most) : 0, from = e + step, last = end - v - l < .01,
        way = d.in(...Z.mp_stroke_slant) * (Math.abs(from) > .06 ? -Math.sign(from) : d.sign()),
        to = last && round ? first : clamp(from + way * l, -.16, .16);
      list.push({ v, l, from, to, step, run: Math.min(l * .85, d.in(...Z.mp_stroke_run)) }); v += l; e = to;
    }
    return v => {
      let i = list.findIndex(q => v < q.v + q.l); if (i < 0) i = list.length - 1; const q = list[i], x = v - q.v;
      return mix(q.from, q.to, clamp(x / q.l, 0, 1)) - q.step * (1 - soft(0, q.run, x)) + h1 * n1(v) + h2 * n2(v);
    };
  };
  // where two runs meet, both edges come to the same place
  const EDGE = [edge(10), edge(20)], calm = v => round ? 1 : soft(0, .7, v - start) * soft(0, .7, end - v),
    E = [0, 1].map(s => at.map(q => (s ? q.eb : q.ea) + EDGE[s](q.v) * (q.k ?? 1) * calm(q.v))),
      wide = v => mix(...Z.mp_thin, soft(-.1, 1.3, thin(pull(v))));
  /* the paste u inches in from its edge on side s: how thick, and how gray */
  const lay = (s, k, u) => {
    const q = at[k], e = E[s][k], stop = (s ? q.cutb : q.cuta) ?? 1e9, t = Math.max(0, Math.min(e, stop) - u), [p, o] = (s ? q.b : q.a)(t),
      w = Math.min(1, (e - t) / wide(q.v));
    let h = u ? thick * w ** Z.mp_ramp_pow * (1 + Z.mp_uneven * lump(q.v, t / 1.1 + s * 9)) + .003 : -.004; if (lip && s) h = u ? Math.max(h, lip) : -lip;
    return S.point(add(p, o, h), q.v, s ? t : -t, between(THIN, [1, 1, 1], clamp(.12 + 1.15 * w + .3 * pale(q.v, t * 5) * (1 - w), 0, 1)));
  };
  const V = at.map(q => q.v), CV = coarse.map(k => V[k]), side = s => {
    const turn = flip !== !!s, U = [0, .09, .28], rows = U.map(u => at.map((_, k) => lay(s, k, u)));
    for (let r = 1; r < rows.length; r++) for (let k = 1; k < m; k++) {
      const [a, b, c, e] = [rows[r - 1][k - 1], rows[r][k - 1], rows[r][k], rows[r - 1][k]]; if (turn) S.quad(a, e, c, b); else S.quad(a, b, c, e);
    }
    // over = where side b has rows, inches from the joint, because it goes round an edge there
    const inner = s && over ? over.map((t, i) => coarse.map(k => lay(s, k, Math.max(.29 + i * .02, E[s][k] - t)))) : [1, 2].map(i => coarse.map(k => {
      const q = at[k], room = Math.min(E[s][k], (s ? q.cutb : q.cuta) ?? 1e9) - ((s ? q.cb : q.ca) ?? q.c0) - .03;
      return lay(s, k, Math.max(.29 + i * .02, mix(.28, room, i / 2))); }));
    S.stitch(rows[2], inner[0], V, CV, turn); return [inner, turn];
  };
  const [A, ta] = side(0), [B] = side(1);
  /* between the two: a cove in the corner, straight across where both are flush, a long ramp where one stands higher */
  const mid = steps(0, 1, 1 / cove).map(q => coarse.map(k => {
    const f = at[k], c = f.c0, ca = f.ca ?? c, cb = f.cb ?? c, e = f.high ?? 0, up = clamp(e / .3, 0, 1),
      P = [f.a(ca), f.a(mix(.06, ca * .55, up)), f.b(mix(.06, -ca * .3, up), e * .5), f.b(cb)],
      w = [(1 - q) ** 3, 3 * q * (1 - q) ** 2, 3 * q * q * (1 - q), q ** 3];
    let p = [0, 0, 0], o = [0, 0, 0]; P.forEach(([x, y], i) => { p = add(p, x, w[i]); o = add(o, y, w[i]); }); const t = mix(-ca, cb, q);
    // over the seam itself a little thicker, over a step still more, so that no sharp edge comes through
    const more = (Z.mp_over_seam + Z.mp_over_edge * soft(0, .08, e)) * Math.sin(Math.PI * q);
    return S.point(add(p, unit(o), thick * (1 + Z.mp_uneven * lump(f.v, Math.abs(t) / 1.1 + (t > 0 ? 9 : 0))) + .003 + more), f.v, t, 1);
  }));
  const all = [...A, ...mid, ...B.slice().reverse()];
  for (let r = 1; r < all.length; r++) for (let k = 1; k < coarse.length; k++) {
    const [a, b, c, e] = [all[r - 1][k - 1], all[r][k - 1], all[r][k], all[r - 1][k]]; if (ta) S.quad(a, e, c, b); else S.quad(a, b, c, e);
  }
  /* a ring: its last row lies on its first one, so both face the same way */
  if (round) for (const row of S.rows(all, coarse.length - 1)) S.same[row[1]] = row[0];
}
/** Where two runs meet, their last points lie on each other: from now on both face the same way, and no seam shows. */
function weld(S, from) {
  const seen = new Map();
  for (let i = from; i < S.n; i++) {
    const k = [0, 1, 2].map(q => Math.round(S.p[i * 3 + q] * 400)).join(), was = seen.get(k);
    if (was === undefined) seen.set(k, i); else if (S.same[i] === i) S.same[i] = S.same[was];
  }
}
const swing = (seed, [a, len], round = 0) => { const c = round ? Math.round(round / len) : 4096, n = noise(seed, c);
  return v => a * n(1.5, round ? v / round * c : v / len); };
/** Which things make up a machine's outside: its cabinet and its doors. */
const outside = id => t => (t.unit === id || t.id === id) && t.kind !== 'in';

/** Round the supply plenum's joint with the coil. Both boxes have the same depth; the plenum stands a little higher, and paste covers that step. */
function supplyBand(S, b, coil, world, seed) {
  const C = outline((coil.y[1] - coil.y[0]) / 2, (coil.z[1] - coil.z[0]) / 2, [.1, .1, .1, .1]), cy = (coil.y[0] + coil.y[1]) / 2,
    cz = (coil.z[0] + coil.z[1]) / 2, G = b.O.girth, wa = swing(seed + 3, SIZE.mr_wave), wb = swing(seed + 4, SIZE.mr_wave), P = b.O.P,
      X = [b.joint - 3, b.joint + 3], far = [-3, 3], grow = ([p, q]) => [p - .5, q + .5];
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
      const near = v < P[3].v ? soft(P[1].v - 1.2, P[1].v, v) : 1 - soft(P[4].v + .1, P[4].v + 3.2, v),
        ea = mix(SIZE.mj_edge + wa(v), SIZE.door_clear + wa(v) * .1, near), up = step(v, C.H * 2 < b.O.H * 2 - .1);
      if (up.ca) up.ca = Math.min(up.ca, ea * .6);
      return {
        v, a: t => [on([b.joint - b.way * t, cy + q.y, cz + q.z], o), o],
          b: (t, lift = 0) => [b.face(b.joint + b.way * t, v, lift + .012 * soft(1, 1.4, t)), out],
        ea, k: mix(1, .35, near), eb: SIZE.mj_edge + wb(v), c0: mix(.3, .2, near), ...up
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
    put = (a, bb, dv, k = 1, c0 = .3) => { v += dv; at.push({ v, k, a, b: bb, ea: SIZE.mj_edge + wa(v), eb: SIZE.mj_edge + wb(v), c0 }); };
  const board = (w, o) => t => [b.face(x - J * t, w, .006 * soft(1, 1.4, t)), o], fine = SIZE.mp_edge_step, slow = SIZE.mp_edge_step_far;
  // front: up the corner between the furnace's end and the return's face
  for (const y of steps(yb + .3, yt - .03, fine)) put(
    flat([xf(y), y, zf], Z, NX), board(b.on(y), Z), fine, y < yt - 1.4 ? 1 : mix(.25, .99, (yt - y) / 1.4)
  );
  /* top: along the strip of board above the furnace. Where that is narrow the paste goes all the way up and over the edge, as no one leaves such a
   * strip bare */
  const high = b.B.y[1] - yt, r = SIZE.corner_closed_r, e0 = high - r, e1 = e0 + r * Math.PI / 2, narrow = high > 1 && high < SIZE.mj_edge + 1.2,
    skin = seed, from = S.n, rows = narrow ? { over: [e1 + .03, mix(e0, e1, .66), mix(e0, e1, .33), e0, e0 - .5, e0 / 2, .33] } : {};
  const climb = z => t => {
    if (!narrow || t < e0) return [[x + J * .012 * soft(.9, 1.1, t), yt + t, z], X];
    if (t > e1) return [b.face(x - J * (r + t - e1), b.top(z), .014), Y];
    const a = (t - e0) / r, n = [J * Math.cos(a), Math.sin(a), 0];
    return [add([x - J * r, yt + e0 + b.bow(x, b.top(z)) * Math.sin(a), z], n, r + .013), n];
  };
  const next = more => { brushed(S, at, { seed: seed += 5, skin, flip: b.way < 0, ...rows, ...more }); at.splice(0, at.length - 1); };
  const last = eb => { if (narrow) at[at.length - 1].eb = eb; };
  /* at the box's corners the paste turns from one face to the next: on the front and behind it fans out round the furnace's corner up to the box's
   * own, where all three rims come together. g = how far it has turned up, 0 = along the joint's side, 1 = straight up */
  const fan = (front, g, o) => t => {
    const [px, py] = add([x, yt, 0], turn(NX, Y, g), t); return [b.face(px, b.on(py, front), .006 * soft(1, 1.4, t)), o];
  }, tall = g => narrow ? mix(SIZE.mj_edge + wb(v), high - .07, soft(.25, 1, g)) : SIZE.mj_edge + wb(v), c1 = [x, yt, zf], c2 = [x, yt, zb];
  for (const q of steps(1 / 24, 1, 1 / 24)) {
    const a = soft(0, .3, q), f = soft(.25, 1, q), g = soft(0, .8, q);
    put(
      flat(c1, turn(Z, X, f), turn(NX, Y, a), q > .6 ? top : undefined),
      q > .99 ? climb(zf - .03) : fan(true, g, turn(Z, X, soft(.7, 1, q))), .075, .25
    );
    last(q > .99 ? e1 + SIZE.mj_corner : tall(g));
  }
  next();
  for (const z of steps(zf - .03, zb + .03, fine).slice(1)) {
    put(flat([x, yt, z], X, Y, top), climb(z), fine, z < zf - 1.4 ? 1 : mix(.25, .99, (zf - z) / 1.4));
    last(e1 + mix(SIZE.mj_corner, SIZE.mj_over + wb(v), soft(0, 1.8, Math.min(zf - z, z - zb))));
  }
  next();
  for (const q of steps(1 / 20, 1, 1 / 20)) {
    const g = 1 - soft(.2, 1, q);
    put(flat(c2, X, turn(Y, BK, soft(0, .5, q)), q < .3 ? top : q > .7 ? back : undefined), fan(false, g, turn(X, BK, soft(0, .3, q))), .09, .25);
    last(tall(g));
  }
  const behind = (y, z, o) => t => [b.face(x - J * t, o === BK ? b.on(y, false) : b.under(z), .006 * soft(1, 1.4, t)), o];
  for (const y of steps(yt - .1, yb + .1, slow)) put(flat([x, y, zb], X, BK, back), behind(y, 0, BK), slow, clamp((yt - y) / 1.2, .25, 1));
  const c3 = [x, yb, zb]; for (const q of steps(0, 1, 1 / 4)) put(flat(c3, X, turn(BK, DN, q)), flat(c3, NX, turn(BK, DN, q)), .1);
  for (const z of steps(zb + .1, zf - .1, slow)) put(flat([x, yb, z], X, DN, bottom), behind(0, z, DN), slow);
  next({ cove: 2 }); weld(S, from);
}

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
/** One of the two joints of the sheet metal transition, with the furnace (unit) or with the coil's case: brushed shut up the front, over the top and
 * down behind. The paste lies on whatever is there, the laps, their cut edges and the screws, whose heads stand in it as small bumps. Where the
 * machine is deeper than the transition the front joint is an inside corner. The paste stays clear of the vent and leaves the coil's door free. */
function jointBand(S, world, L, id, seed) {
  const T = world.by.trans, Z = SIZE, box = new THREE.Box3(), M = L.boxes[id];
  for (const m of T.picks.length ? T.picks : T.meshes) { m.updateMatrixWorld(true); box.expandByObject(m, true); }
  const { min: { x: x0, y: yb, z: zb }, max: { x: x1, y: yt, z: zf } } = box, s = (M.x[0] + M.x[1]) / 2 < x0 ? 1 : -1, x = s > 0 ? x0 : x1,
    deep = M.z[1] > zf + 1, X = [s, 0, 0], AX = [-s, 0, 0], Y = [0, 1, 0], F = [0, 0, 1], BK = [0, 0, -1], at = [], from = S.n;
  // the sheets and panels there, without their screws
  const mine = world.things.filter(t => t === T || outside(id)(t)),
    bare = { things: mine.map(t => ({ meshes: t.meshes.filter(m => m.userData.surface !== 'zinc') })) }, span = [x - 1.9, x + 1.9],
    feel = (k, way, flat, Q) => {
      const h = panel(bare, () => true, k, way, Q, flat, .2); return p => { p = p.slice(); p[k] = h(p); return p; };
    };
  const top = feel(1, 1, yt, [span, [yt - .4, yt + .4], [zb, zf + (deep ? 1.9 : 0)]]), back = feel(2, -1, zb, [span, [yb, yt], [zb - .4, zb + .4]]),
    front = feel(2, 1, zf, [span, [yb, yt], [zf - .4, zf + .4]]), end = deep && feel(0, s, x, [[x - .4, x + .4], [yb, yt], [zf, zf + 1.9]]);
  /* how far the vent's collar leaves room on the furnace's end */
  let low = 1e9, up = -1e9, room = 1e9;
  if (deep && world.by.vent) for (const m of world.by.vent.meshes) {
    const Q = places(m);
    for (let i = 0; i < Q.length; i += 3) if (Math.abs(Q[i] - x) < 1 && Q[i + 2] < zf + 1.9) {
      low = Math.min(low, Q[i + 1]); up = Math.max(up, Q[i + 1]); room = Math.min(room, Q[i + 2] - zf);
    }
  }
  const wa = swing(seed + 3, Z.mt_wave), wb = swing(seed + 4, Z.mt_wave), turn = (a, b, t) => unit(between(a, b, t).map((q, k) => q + 1e-6 * k));
  let v = 0;
  const put = (dv, a, b, ea, more = {}) => {
    v += dv; at.push({ v, a, b, ea: ea + wa(v) * (more.k ?? 1), eb: Z.mt_free + wb(v), c0: .3, ...more });
  }, lay = (c, d, o, lie = p => p) => t => [lie(add(c, d, t)), o], fine = Z.mt_step, corner = [x, yt, zf];
  // over the cut edge of a lap the paste is a little thicker, or the edge would come through
  const lap = (c, o, lie) => t => [add(lie(add(c, AX, t)), o, Z.mt_lap_t * soft(Z.mt_lap - .02, Z.mt_lap - .2, t) * soft(.3, .7, t)), o];
  for (const y of steps(yb + Z.mt_from, yt - .06, fine)) {
    const c = [x, y, zf], tight = deep ? soft(low - .7, low - .1, y) * (1 - soft(up + .1, up + .7, y)) : 1;
    if (deep) put(
      fine, lay(c, F, X, end), lay(c, X, F, front), mix(Z.mt_end, Math.min(Z.mt_end, room - .09), tight),
      { k: mix(1, .15, tight), c0: .22, cuta: tight ? mix(Z.mt_end + .3, room - .05, tight) : 1e9 }
    );
    else put(
      fine, lay(c, AX, F, front), lay(c, X, F, front), mix(Z.mt_post, Z.mt_screw, soft(yt - 1.6, yt - .9, y)), { k: .1, cuta: Z.mt_post + .05 }
    );
  }
  if (deep) for (const q of steps(0, 1, 1 / 14)) put(
    .09, lay(corner, turn(F, AX, soft(.2, 1, q)), turn(X, Y, soft(0, .3, q)), q > .4 ? top : undefined),
    lay(corner, X, turn(F, Y, soft(.1, .9, q))), mix(Z.mt_end, Z.mt_lap, q), { k: .3 }
  );
  else for (const q of steps(0, 1, 1 / 5)) put(.04, lay(corner, AX, turn(F, Y, q)), lay(corner, X, turn(F, Y, q)), Z.mt_screw, { k: .1 });
  for (const z of steps(zf - .06, zb + .06, fine)) put(
    fine, lap([x, yt, z], Y, top), lay([x, yt, z], X, Y, top), mix(deep ? Z.mt_lap : Z.mt_screw, Z.mt_lap, soft(.3, 1.9, zf - z))
  );
  for (const q of steps(0, 1, 1 / 5)) put(.04, lay([x, yt, zb], AX, turn(Y, BK, q)), lay([x, yt, zb], X, turn(Y, BK, q)), Z.mt_lap, { k: .3 });
  const slow = Z.mp_edge_step_far;
  for (const y of steps(yt - .06, yb + Z.mt_from, slow)) put(slow, lap([x, y, zb], BK, back), lay([x, y, zb], X, BK, back), Z.mt_lap);
  brushed(S, at, { seed, flip: s < 0, thick: Z.mt_t, cove: deep ? 3 : 2 });
  /* the screws in it */
  const d = dice(seed + 9), n = 12;
  for (const { p, lo, hi } of heads(T)) {
    if (Math.abs(p[0] - x) > 1.1 || p[1] < yb + Z.mt_from) continue;
    const [o, a, b, lie, h] = p[1] > yt ? [Y, [0, 0, 1], [1, 0, 0], top, hi[1] - yt] : p[2] < zb ? [BK, [0, 1, 0], [1, 0, 0], back, zb - lo[2]]
      : deep && p[2] > zf ? [X, s > 0 ? [0, 1, 0] : [0, 0, 1], s > 0 ? [0, 0, 1] : [0, 1, 0], end, Math.abs((s > 0 ? hi : lo)[0] - x)] : [];
    if (!o) continue;
    const foot = lie(p), H = [-.006, .06, h * .7, h + Z.mt_head_over * .6, h + Z.mt_head_over], g = i => d.in(.96, 1.06) * (i ? 1 : d.in(.9, 1.3)),
      id = Z.mt_head.map((r, i) => Array.from({ length: n }, (_, j) => {
        const c = j / n * TAU, q = add(add(foot, a, Math.cos(c) * r * g(i)), b, Math.sin(c) * r * g(i));
        return S.point(add(i > 1 ? q : lie(q), o, H[i]), q[0] + q[1], q[2] + i * .2, between(THIN, [1, 1, 1], [.9, 1, .75, .3, .7][i]));
      })), m = S.point(add(foot, o, H[4] + .004), foot[0] + foot[1], foot[2], 1);
    for (let i = 1; i < id.length; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; S.quad(id[i - 1][j], id[i - 1][e], id[i][e], id[i][j]); }
    for (let j = 0; j < n; j++) S.tri(m, id[4][j], id[4][(j + 1) % n]);
  }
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
 * that it is smoother than the film; toward its edge it goes down to the film again. */
function collarRing(S, b, J, seed) {
  const [cx, cy, cz] = J.D.from, N = 324, long = SIZE.ring_tiles * SIZE.mp_tile_long, ring = swing(seed + 3, SIZE.mr_wave, long),
    up = swing(seed + 4, SIZE.ms_wave, long), at = [];
  for (let k = 0; k <= N; k++) {
    // the ring closes on itself, in its picture too; and it stops where the board is cut off
    const a = (k % N) / N * TAU, c = Math.cos(a), s = Math.sin(a), f = Math.PI / 2 - a, r0 = J.reach(.02, f) + J.sink(0), v = k / N * long,
      w = v % long, fold = J.reach(1.6, f) - (J.reach(1.6, f - .13) + J.reach(1.6, f + .13)) / 2,
      room = c * b.way > 0 ? Math.abs((b.cut - cx) / c) - .015 - r0 : 1e9;
    at.push({
      // the paste reaches farther on a fold than between two
      v, c0: .24, cuta: room, ea: SIZE.mr_edge_r - r0 + ring(w),
      eb: SIZE.ms_edge - .06 + up(w) + clamp(fold * SIZE.ms_finger[0], -SIZE.ms_finger[1], SIZE.ms_finger[1]),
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
  brushed(S, at, { seed, round: long, flip: true, thick: SIZE.ms_t, lip: SIZE.ms_lip });
  /* round the damper's axle the brush left a little more: it climbs up its foot and lies dark against it */
  const d = dice(seed + 9), n = 14, z = SIZE.damper_out, id = SIZE.foot_r.map((r, i) => Array.from({ length: n }, (_, j) => {
    const c = j / n * TAU, q = r * (i > 3 ? 1 : d.in(.86, 1.16)), k = Math.round((.25 - Math.cos(c) * q / (SIZE.handle_r - .4) / TAU) * N),
      [p] = at[k].b(z + Math.sin(c) * q), y = p[1] + SIZE.ms_t * .7 + SIZE.foot_h[i] * (i > 3 ? 1 : d.in(.8, 1.25));
    return S.point([cx + Math.cos(c) * q, i ? y : p[1] - .01, cz + z + Math.sin(c) * q], c * r + 3, i * .1, [1, 1, .97, .8, .42][i]);
  }));
  for (let i = 1; i < id.length; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; S.quad(id[i - 1][e], id[i - 1][j], id[i][j], id[i][e]); }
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
  const B = boards(L), tape = {}, paste = {};
  for (const id of ['ret', 'plenum']) {
    const b = B[id], T = tape[id] = new Skin(), M = paste[id] = new Skin(), a = b.joint + b.way * SIZE.tape_start, full = Math.abs(b.cut - a),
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
    } else supplyBand(M, b, L.boxes.coil, world, 751);
    world.by[id].add(T.mesh(), 'facetape'); world.by[id].add(M.mesh(), 'paste');
  }
  if (world.by.trans) {
    const M = new Skin(), list = ['unit', 'coil'].map((id, k) => jointBand(M, world, L, id, 861 + k * 20)); world.by.trans.add(M.mesh(), 'paste');
    jointPicks(world, list);
  }
  for (const [id, D] of Object.entries(L.ducts)) if (D.face === 'near') {
    const t = world.by[id], J = jacket(L, id), ring = new Skin(), metal = new Skin(), zinc = new Skin(), black = new Skin();
    collarRing(ring, B.plenum, J, 801); collar(metal, zinc, D.from, 821); tie(black, D, J); t.add(ring.mesh(), 'paste');
    t.add(metal.mesh(), 'galvold');
    t.add(zinc.mesh(), 'zinc'); t.add(black.mesh(), 'black');
  }
  forget();
}
