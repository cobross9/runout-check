// What closes and holds the air side: foil tape over the board's edges, brushed mastic over the joints and the collar, the collar with its damper,
// and the tie. Sizes: 3d/sheets/plenum-board.json and flex.json, under the names used below.
import { Skin, TAU, add, bar, between, circle, clamp, dice, dot, mix, noise, panel, rounded, soft, steps, tone, unit } from './air.js';
import { boards, outline } from './plenums.js';
import { jacket } from './flex.js';

const SIZE = {
  tape_face: 1.5, tape_lift: .008, tape_ridge_h: .008, tape_ridge_w: .12, tape_wander: .05, tape_start: 1, tape_end_lap: 1.5, corner_closed_r: .12,
    staple_pitch: 2, staple_crown: .4, staple_in: .7, staple_bump: [.007, .014], staple_shift: .3, staple_turn_deg: 7,
  mp_t: .046, mp_over_edge: .06, mp_uneven: .55, mp_thin: [.16, 1], mp_ramp_pow: 1.1, mp_edge_step: .16, mp_edge_step_far: .2, mp_every: 4,
    mp_stroke: [1.7, 4], mp_stroke_out: .07, mp_stroke_most: .12, mp_stroke_run: [.8, 1.5], mp_stroke_slant: [.02, .07], mp_tooth: [.016, .19, .04, .6],
    mp_dry: .55, mp_dry_len: [.4, 1.9], mp_dry_w: [.012, .034], mp_dry_gap: [.02, .05], ms_lip: .03, ms_level: .6, ms_finger: [1.1, .15],
      mj_edge: 1.85, mj_over: .6, mj_cross: .05, step_ramp: 1.1, step_ramp_board: .35,
      blank_t: .03,
      mr_edge_r: 6.9, mr_wave: [.2, 9], ms_edge: 1.56, ms_t: .05, ms_wave: [.12, 6], ring_tiles: 3, mp_tile_long: 12, door_clear: .5,
  col_r: 3.5, tab_z: -2.02, tab_n: 20, tab_w: .8, tab_bent: .75, tab_uneven_deg: 8, col_out: 3.5, damper_out: 1.05, damper_d: 6.8,
    damper_t: .0187, rod_d: .25, handle_r: 5.35, handle_w: .35, handle_len: 1.9, handle_t: .05, handle_step: .18, wing_w: .72, rod_end: .45,
  tie_out: 2.25, tie_w: .345, tie_t: .06, tie_head: [.55, .45, .3], tie_tail: .3, tie_at: [4.1, -2.4],
};
const THIN = tone('#7d7a74', '#cfccc5'), DIRT = [.42, .34, .25];

// ------------------------------------------------------------------------------------------------ foil tape
/** One strip over the k-th long edge, from x = a to b. low = a second piece laps over it, so it lies that much higher. */
function strip(S, b, k, x0, x1, seed, { up = 0, step = .5, dirt = false } = {}) {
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
      b.face(x, v + o[j] + w, h), X[i] + shift, o[j] + F, dirt && j < 2 ? between([1, 1, 1], DIRT, clamp(.5 + .45 * n1(X[i] / 1.7, 7), 0, 1)) : 1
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
 * where it lies on folded film: enough that no fold comes through. dry = thin gray lines beside the edge, where the brush was almost empty. */
function brushed(S, at, { seed, every = SIZE.mp_every, round = 0, flip = false, thick = SIZE.mp_t, cove = 5, over = null, lip = 0, dry = SIZE.mp_dry }) {
  const Z = SIZE, m = at.length, d = dice(seed), end = round || at[m - 1].v + 1e-6, start = at[0].v, coarse = [0],
    // round a corner it skips none, or its straight pieces would cut the corner off
    bent = (j, k) => ['a', 'b'].some(s => dot(at[j][s](.3)[1], at[k][s](.3)[1]) < .93);
  for (let k = 1; k < m - 1; k++) { const c = coarse[coarse.length - 1]; if (k - c >= every || bent(c, k + 1)) coarse.push(k); }
  if (coarse.length > 1 && m - 1 - coarse[coarse.length - 1] < every / 2 && !bent(coarse[coarse.length - 2], m - 1)) coarse.pop(); coarse.push(m - 1);
  /* soft noise along the stroke that closes on a ring: a new value about every len inches; x = a second way, across */
  const along = (k, len) => { const c = round ? Math.max(3, Math.round(round / len)) : 4096, f = noise(seed * 31 + k, c);
    return (v, x = 0) => f(x + k * .37, round ? v / round * c : v / len); };
  const bump = along(1, 1.7), lump = (v, x) => clamp(bump(v, x), -1, 1.7), thin = along(2, 1.7), pale = along(3, .34), [h1, l1, h2, l2] = Z.mp_tooth;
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
      wide = v => mix(...Z.mp_thin, soft(-.55, .55, thin(v)));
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
  /* the dry lines beside it, a few next to each other as one pass of the brush leaves them: they run along with the edge or leave it at a small angle,
   * and come to a point at both ends */
  for (const s of [0, 1]) if (!(lip && s)) for (let q = Math.round((end - start) * dry), left = 0, g; q > 0; q--) {
    if (!left--) { left = d.in(2, 6) | 0; g = { k: d.in(1, m - 8), l: d.in(...Z.mp_dry_len), out: d.in(-.07, .03), way: d.bell(.04), pale: d.in(.1, .7) }; }
    const k0 = Math.floor(clamp(g.k + d.in(0, 5), 1, m - 6)), l = g.l * d.in(.5, 1), way = g.way, wide = d.in(...Z.mp_dry_w), pale = g.pale,
      out = g.out += d.in(...Z.mp_dry_gap), K = [k0];
    while (K[K.length - 1] < m - 2 && at[K[K.length - 1]].v - at[k0].v < l && !bent(k0, K[K.length - 1] + 1)) K.push(K[K.length - 1] + 1);
    if (K.length < 4) continue; const stop = k => (s ? at[k].cutb : at[k].cuta) ?? 1e9, v0 = at[k0].v, long = at[K[K.length - 1]].v - v0;
    S.sheet(K.length, 2, (i, j) => {
      const k = K[i], x = (at[k].v - v0) / long, t = Math.min(stop(k), Math.max(.3, E[s][k] + out + way * x * long))
          + (j - .5) * wide * Math.sin(Math.PI * clamp(x, .02, .98)) ** .6,
        [p, o] = (s ? at[k].b : at[k].a)(t);
      return [add(p, o, .0075), at[k].v, s ? t : -t, between(THIN, [1, 1, 1], pale)];
    }, { flip: (flip !== !!s) === true });
  }
  /* between the two: a cove in the corner, straight across where both are flush, a long ramp where one stands higher */
  const mid = steps(0, 1, 1 / cove).map(q => coarse.map(k => {
    const f = at[k], c = f.c0, ca = f.ca ?? c, cb = f.cb ?? c, e = f.high ?? 0, up = clamp(e / .3, 0, 1),
      P = [f.a(ca), f.a(mix(.06, ca * .55, up)), f.b(mix(.06, -ca * .3, up), e * .5), f.b(cb)],
      w = [(1 - q) ** 3, 3 * q * (1 - q) ** 2, 3 * q * q * (1 - q), q ** 3];
    let p = [0, 0, 0], o = [0, 0, 0]; P.forEach(([x, y], i) => { p = add(p, x, w[i]); o = add(o, y, w[i]); }); const t = mix(-ca, cb, q);
    // over a step a little thicker, so that the board's sharp edge stays covered
    const more = Z.mp_over_edge * soft(0, .08, e) * Math.sin(Math.PI * q);
    return S.point(add(p, unit(o), thick * (1 + Z.mp_uneven * lump(f.v, Math.abs(t) / 1.1 + (t > 0 ? 9 : 0))) + .003 + more), f.v, t, 1);
  }));
  const all = [...A, ...mid, ...B.slice().reverse()];
  for (let r = 1; r < all.length; r++) for (let k = 1; k < coarse.length; k++) {
    const [a, b, c, e] = [all[r - 1][k - 1], all[r][k - 1], all[r][k], all[r - 1][k]]; if (ta) S.quad(a, e, c, b); else S.quad(a, b, c, e);
  }
  /* a ring: its last row lies on its first one, so both face the same way */
  if (round) for (const row of S.rows(all, coarse.length - 1)) S.same[row[1]] = row[0];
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
  const part = (from, to, fine, cove) => {
    const V = steps(from, to, fine), at = V.map(v => {
      // on the front the coil's panels must stay free to come off
      const [i, f] = b.O.find(v), q = C.spot(i, f), o = [0, q.ny, q.nz], out = b.out(v);
      const near = v > P[1].v - 1.2 && v < P[4].v + 2 ? clamp(v < P[3].v ? soft(P[1].v - 1.2, P[1].v, v) : 1 - soft(P[3].v + .2, P[3].v + 2, v), 0,
        1) : 0;
      return {
        v, a: t => [on([b.joint - b.way * t, cy + q.y, cz + q.z], o), o],
          b: (t, lift = 0) => [b.face(b.joint + b.way * t, v, lift + .012 * soft(1, 1.4, t)), out],
        ea: mix(SIZE.mj_edge + wa(v), SIZE.door_clear + wa(v) * .1, near), k: mix(1, .35, near), eb: SIZE.mj_edge + wb(v), c0: mix(.3, .2, near),
          ...step(v, C.H * 2 < b.O.H * 2 - .1)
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
  const c1 = [x, yt, zf];
  for (const q of steps(0, 1, 1 / 24)) {
    const a = soft(0, .3, q), f = soft(.25, 1, q), g = soft(0, .72, q), e = soft(.7, 1, q);
    put(
      flat(c1, turn(Z, X, f), turn(NX, Y, a), q > .6 ? top : undefined),
      t => { const [px, py] = add(c1, turn(NX, Y, g), t); return [b.face(px, b.on(py), .006 * soft(1, 1.4, t)), turn(Z, X, e)]; }, .075, .25
    );
  }
  const next = (seed, more) => { brushed(S, at, { seed, flip: b.way < 0, ...more }); at.splice(0, at.length - 1); };
  next(seed);
  /* top: along the strip of board above the furnace. Where that is narrow the paste goes all the way up and over the edge, as no one leaves such a
   * strip bare */
  const high = b.B.y[1] - yt, r = SIZE.corner_closed_r, e0 = high - r, e1 = e0 + r * Math.PI / 2, narrow = high > 1 && high < SIZE.mj_edge + 1.2;
  const climb = z => {
    // near its ends its rim runs aslant over that edge: thicker there
    const cross = SIZE.mj_cross * (1 - soft(0, 1.8, zf - z) * soft(0, 1.8, z - zb));
    return t => {
      const more = narrow ? cross * soft(e0 - .3, e0, t) * (1 - soft(e1, e1 + .3, t)) : 0;
      if (!narrow || t < e0) return [[x + J * (.012 * soft(.9, 1.1, t) + more), yt + t, z], X];
      if (t > e1) return [b.face(x - J * (r + t - e1), b.top(z), .014 + more), Y];
      const a = (t - e0) / r, n = [J * Math.cos(a), Math.sin(a), 0];
      return [add([x - J * r, yt + e0 + b.bow(x, b.top(z)) * Math.sin(a), z], n, r + .013 + more), n];
    };
  };
  for (const z of steps(zf - .03, zb + .03, fine)) {
    put(flat([x, yt, z], X, Y, top), climb(z), fine, z < zf - 1.4 ? 1 : mix(.25, .99, (zf - z) / 1.4)); const q = at[at.length - 1];
    if (narrow) q.eb = mix(q.eb, e1 + SIZE.mj_over + wb(v), soft(0, 1.5, zf - z) * soft(0, 1.5, z - zb));
  }
  next(seed + 5, narrow ? { over: [e1 + .03, mix(e0, e1, .66), mix(e0, e1, .33), e0, e0 - .5, e0 / 2, .33] } : {});
  const c2 = [x, yt, zb];
  for (const q of steps(0, 1, 1 / 10)) put(
    flat(c2, X, turn(Y, BK, soft(0, .5, q)), q < .3 ? top : q > .7 ? back : undefined),
      flat(c2, turn(Y, NX, soft(.4, 1, q)), turn(X, BK, soft(0, .4, q))), .15, .25
  );
  const behind = (y, z, o) => t => [b.face(x - J * t, o === BK ? b.on(y, false) : b.under(z), .006 * soft(1, 1.4, t)), o];
  for (const y of steps(yt - .1, yb + .1, slow)) put(flat([x, y, zb], X, BK, back), behind(y, 0, BK), slow, clamp((yt - y) / 1.2, .25, 1));
  const c3 = [x, yb, zb]; for (const q of steps(0, 1, 1 / 4)) put(flat(c3, X, turn(BK, DN, q)), flat(c3, NX, turn(BK, DN, q)), .1);
  for (const z of steps(zb + .1, zf - .1, slow)) put(flat([x, yb, z], X, DN, bottom), behind(0, z, DN), slow);
  brushed(S, at, { seed: seed + 7, cove: 2, flip: b.way < 0 });
}

/** Round the collar: a wide ring on the board, a cove, and a sleeve up the jacket. The paste fills the valleys between the film's folds in part, so that
 * it is smoother than the film; toward its edge it goes down to the film again. */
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
  rod(-r - S.rod_end, S.handle_r + .3, S.rod_d / 2);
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
  const [cx, cy, cz] = D.from, R = J.tieR + SIZE.tie_t / 2, z = cz + SIZE.tie_out, O = rounded(SIZE.tie_t, SIZE.tie_w, .02, 1), N = 112,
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
      const s = strip(T, b, 1, a, lap, 501, { dirt: true }); strip(T, b, 1, lap - b.way * SIZE.tape_end_lap, b.cut, 505, { up: .004, dirt: true });
      staples(T, b, a, lap - b.way * SIZE.tape_end_lap, 511, s);
    }
    else staples(T, b, a, b.cut, 611, strip(T, b, 1, a, b.cut, 601, { dirt: true }));
    strip(T, b, 0, a, b.cut, 521 + full, { step: .8 }); strip(T, b, 2, a, b.cut, 541 + full, { step: .8 });
    strip(T, b, 3, a, b.cut, 561 + full, { step: 1.6 });
    if (id === 'ret') {
      if (b.B.y[1] - L.boxes.unit.y[1] > 1) endStrip(T, b, 641); returnBand(M, b, L.boxes.unit, world, 701);
    } else supplyBand(M, b, L.boxes.coil, world, 751);
    world.by[id].add(T.mesh(), 'facetape'); world.by[id].add(M.mesh(), 'paste');
  }
  for (const [id, D] of Object.entries(L.ducts)) if (D.face === 'near') {
    const t = world.by[id], J = jacket(L, id), ring = new Skin(), metal = new Skin(), zinc = new Skin(), black = new Skin();
    collarRing(ring, B.plenum, J, 801); collar(metal, zinc, D.from, 821); tie(black, D, J); t.add(ring.mesh(), 'paste');
    t.add(metal.mesh(), 'galvold');
    t.add(zinc.mesh(), 'zinc'); t.add(black.mesh(), 'black');
  }
}
