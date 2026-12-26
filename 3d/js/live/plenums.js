// The two duct board plenums: 2 inch glass fiber board with foil outside and a dark skin inside, folded at three corners, closed at the fourth, and
// cut off straight like a display model, so that the yellow wool shows. Sizes: 3d/sheets/plenum-board.json, under the names used below.
import { Skin, bar, circle, clamp, dice, mix, noise, pick, soft, steps, thing, tone, unit, wisp } from './air.js';

const SIZE = {
  board_t: 2, facing_t: .012, mat_t: .035, corner_r: .3, corner_closed_r: .12, board_wave_spread: .022, board_wave_len: 9, board_wave2_spread: .017,
    board_wave2_len: 4, crease_h: .015,
  wool_edge_wave: .02, wool_fuzz: .04, wool_fuzz_step: [.08, .2], wool_loose_len: .25, wool_loose_per_in: .5, seam_up: 1.0625, seam_gap: .03, ret_cap_t: 2,
    ret_cap_open_top_y: 6.25, hole_d: 7,
  uc_leg: 1, uc_t: .0248, uc_r: .05, uc_lap: .3, uc_wave: [.014, 5], uc_from: .15,
  blank_t: .03, blank_z1: 25.45, blank_in: .35, blank_lip: .95, blank_r: .08, blank_shut: .07, blank_screw_z: [22.4, 24.7], blank_screw_in: .25,
};
const WOOL = { dark: tone('#8d7a36', '#e4d47c'), pale: [1, 1, .95] };

/** A rectangle with round corners as one line, from the middle of the bottom toward the viewer, up the front, back over the top and down behind. r =
 * its corners in that order. */
export function outline(H, D, r) {
  const at = (y, z, ny, nz) => ({ y, z, ny, nz }), side = (p, q, ny, nz) => ({ p, q, ny, nz }), big = (d, k) => Math.max(d, r[k]);
  const P = [side(d => [-H + d, 0], d => [-H + d, D - big(d, 0)], -1, 0), { k: 0, y: -1, z: 1, a: Math.PI },
    side(d => [-H + big(d, 0), D - d], d => [H - big(d, 1), D - d], 0, 1), { k: 1, y: 1, z: 1, a: Math.PI / 2 },
    side(d => [H - d, D - big(d, 1)], d => [H - d, -D + big(d, 2)], 1, 0), { k: 2, y: 1, z: -1, a: 0 },
    side(d => [H - big(d, 2), -D + d], d => [-H + big(d, 3), -D + d], 0, -1), { k: 3, y: -1, z: -1, a: -Math.PI / 2 },
    side(d => [-H + d, -D + big(d, 3)], d => [-H + d, 0], -1, 0)];
  let v = 0;
  for (const s of P) {
    s.v = v; if (s.p) { const [a, b] = s.p(0), [c, e] = s.q(0); s.long = Math.hypot(c - a, e - b); } else s.long = r[s.k] * Math.PI / 2; v += s.long;
  }
  const spot = (i, f, d = 0) => {                       // place i of the nine, f of its way along, d inches deep in the board
    const s = P[i]; if (s.p) { const a = s.p(d), b = s.q(d); return at(mix(a[0], b[0], f), mix(a[1], b[1], f), s.ny, s.nz); }
    const t = s.a - f * Math.PI / 2, c = Math.cos(t), n = Math.sin(t), q = r[s.k];
    return d < q ? at(s.y * (H - q) + (q - d) * c, s.z * (D - q) + (q - d) * n, c, n) : at(s.y * (H - d), s.z * (D - d), c, n);
  };
  const find = w => { w = ((w % v) + v) % v; let i = 0; while (i < 8 && w >= P[i + 1].v) i++; return [i, clamp((w - P[i].v) / P[i].long, 0, 1)]; };
  /** Places along it: fine on the front and the top, coarse where nobody looks. */
  const places = (fine, coarse) => {
    const out = [];
    P.forEach((s, i) => {
      const n = s.p ? Math.max(1, Math.round(s.long / (i === 2 || i === 4 ? fine : coarse))) : r[s.k] > .2 ? 5 : 4;
      for (let k = 0; k < n; k++) out.push([i, k / n]);
    });
    out.push([8, 1]); return out;
  };
  return { H, D, r, P, girth: v, spot, find, places, v: ([i, f]) => P[i].v + P[i].long * f, corner: k => P[k * 2 + 1].v + P[k * 2 + 1].long / 2 };
}

/** One plenum as numbers. joint = the end that meets the machine, cut = the end that is cut off, way = from joint to cut. */
function board(B, joint, seed, calm) {
  const cy = (B.y[0] + B.y[1]) / 2, cz = (B.z[0] + B.z[1]) / 2, S = SIZE,
    O = outline((B.y[1] - B.y[0]) / 2, (B.z[1] - B.z[0]) / 2, [S.corner_r, S.corner_closed_r, S.corner_r, S.corner_r]);
  const way = joint === B.x[0] ? 1 : -1, cut = way > 0 ? B.x[1] : B.x[0], G = O.girth, na = Math.round(G / S.board_wave_len * 2),
    nb = Math.round(G / S.board_wave2_len * 2), a = noise(seed, na), b = noise(seed + 1, nb), d = dice(seed + 2);
  /* soft creases a hand left: one or two on a face */
  const dents = [2, 2, 4, 4, 6].map(i => (
    {
      x: mix(joint, cut, d.in(.2, .9)), v: O.P[i].v + O.P[i].long * d.in(.12, .88), t: d.in(-.9, .9), half: d.in(1, 2),
        h: -SIZE.crease_h * d.in(.6, 1.3)
    }
  ));
  const bow = (x, v) => {
    let h = S.board_wave_spread * a(x / S.board_wave_len * 2, v / G * na) + S.board_wave2_spread * b(x / S.board_wave2_len * 2, v / G * nb);
    for (const q of dents) {
      const dx = x - q.x, dv = v - q.v, l = dx * Math.sin(q.t) + dv * Math.cos(q.t), w = Math.abs(dx * Math.cos(q.t) - dv * Math.sin(q.t));
      if (Math.abs(l) < q.half) h += q.h * (1 - (l / q.half) ** 2) * Math.exp(-w / .32);
    }
    for (const c of calm) h *= 1 - .9 * Math.exp(-(((x - c) / 1.4) ** 2));                              // the strap holds it flat
    return h;
  };
  /** Where the outer face is at x, v inches round; lift = that much above it. Also the way it faces there. */
  const face = (x, v, lift = 0) => { const q = O.spot(...O.find(v)), h = bow(x, v) + lift; return [x, cy + q.y + q.ny * h, cz + q.z + q.nz * h]; };
  return {
    B, O, joint, cut, way, cy, cz, bow, face, out: v => { const q = O.spot(...O.find(v)); return [0, q.ny, q.nz]; },
    on: (y, front = true) => {
      const s = O.P[front ? 2 : 6], y0 = s.p(0)[0], y1 = s.q(0)[0]; return s.v + clamp((y - cy - y0) / (y1 - y0), 0, 1) * s.long;
    },
    // the same for its underside
    top: z => O.P[4].v + clamp(O.D - O.r[1] - (z - cz), 0, O.P[4].long),                                      // the place on its top
    under: z => z - cz >= 0 ? clamp(z - cz, 0, O.P[0].long) : O.P[8].v + clamp(z - cz + O.D - O.r[3], 0, O.P[8].long)
  };
}
const kept = new WeakMap();
/** Both plenums of a layout, worked out once. seal.js puts its tape and mastic on the same faces. */
export function boards(L) {
  if (!kept.has(L)) {
    const right = L.air === 'right', end = (b, k) => (right === k ? b.x[1] : b.x[0]), calm = id => L.straps.filter(s => s.on === id).map(s => s.x);
    kept.set(
      L,
      {
        ret: board(L.boxes.ret, end(L.boxes.ret, true), 11, calm('ret')), plenum: board(
          L.boxes.plenum, end(L.boxes.plenum, false), 23, calm('plenum')
        )
      }
    );
  }
  return kept.get(L);
}

/** The outside: foil facing, drawn over the edge of the cut as thin as it is. from = where it starts (behind the rounded edge of a closing piece).
 * hole = where the collar goes through its front: with the duct taken away the opening is there to be seen. */
function facing(b, from, hole) {
  const S = new Skin(), { O, cut, way } = b, J = O.places(.75, 1.8), X = [...steps(from, cut - way * .05, .75), cut - way * .006], n = X.length;
  // the last row and column of points on each side of it
  const r = SIZE.hole_d / 2, Q = J.map(q => O.spot(...q)), rise = Q.map(q => (q.nz > .99 ? q.y : 1e9)), run = X.map(x => (x - hole) * way),
    near = (list, s) => list.reduce((best, x, k) => (x * s > r + .1 && (best < 0 || x * s < list[best] * s) ? k : best), -1),
    [i0, i1] = [near(run, -1), near(run, 1)], [j0, j1] = [near(rise, -1), near(rise, 1)].sort((p, q) => p - q);
  const id = S.sheet(n + 2, J.length, (i, j) => {
    const v = O.v(J[j]), x = i < n ? X[i] : cut; if (i < n) return [b.face(x, v), Math.abs(x - b.joint), v];
    const q = O.spot(...J[j], i === n ? .005 : SIZE.facing_t), h = b.bow(cut, v);
    return [[x, b.cy + q.y + q.ny * h, b.cz + q.z + q.nz * h], Math.abs(x - b.joint) + .01 * (i - n + 1), v];
  }, { loop: true, flip: way < 0, keep: hole && ((i, j) => i < i0 || i >= i1 || j < j0 || j >= j1) });
  if (hole) {                                       // from the square that was left out in to the round edge
    const rim = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (i === i0 || i === i1 || j === j0 || j === j1) {
      rim.push([id[i][j], Math.atan2(Q[j].y, X[i] - hole)]);
    }
    rim.sort((p, q) => p[1] - q[1]); const a = rim[0][1], A = Array.from({ length: 49 }, (_, k) => a + k / 48 * Math.PI * 2);
    const edge = A.slice(0, 48).map(t => {
      const v = b.on(b.cy + r * Math.sin(t)), x = hole + r * Math.cos(t); return S.point(b.face(x, v), Math.abs(x - b.joint), v);
    });
    S.stitch([...edge, edge[0]], [...rim.map(q => q[0]), rim[0][0]], A, [...rim.map(q => q[1]), a + Math.PI * 2]);
  }
  return S;
}
/** The cut edge of the round opening for the collar, as thick as the board. */
function bore(b, wool, hole) {
  const r = SIZE.hole_d / 2, D = [0, .5, SIZE.board_t];
  wool.sheet(3, 49, (i, j) => {
    const a = j / 48 * Math.PI * 2, [x, y, z] = b.face(hole + r * Math.cos(a), b.on(b.cy + r * Math.sin(a)));
    return [[x, y, z - D[i]], a * r, D[i], [...WOOL.dark.map(c => mix(c, 1, .5)), [1, .8, .5][i]]];
  }, { loop: true, flip: true });
}

/** The cut end: pressed wool between the foil and the dark skin. Each wall is its own piece of board, with its fibers along it; at the corners the
 * pieces lap over each other in a ledge, so that their seams run round like a pinwheel. A few loose fibers at the rim. */
function cutEnd(b, seed) {
  const { O, cut, way, cy, cz } = b, { H, D, r, P } = O, wool = new Skin(), mat = new Skin(), d = dice(seed), J = O.places(.7, 1),
    rough = noise(seed + 1, 64), T = SIZE.board_t, M = T - SIZE.mat_t, L = SIZE.seam_up, F = SIZE.facing_t;
  /* the place y up and z toward the viewer from the box's middle: kept inside the foil, its corners round, and as wavy as the face it belongs to */
  const at = (y, z, x) => {
    y = clamp(y, F - H, H - F); z = clamp(z, F - D, D - F); const k = y < 0 ? (z > 0 ? 0 : 3) : z > 0 ? 1 : 2, q = r[k], dy = Math.abs(y) - H + q,
      dz = Math.abs(z) - D + q, l = Math.hypot(dy, dz), sy = Math.sign(y), sz = Math.sign(z);
    if (dy > 0 && dz > 0 && l > q - F) { y = sy * (H - q + dy * (q - F) / l); z = sz * (D - q + dz * (q - F) / l); }
    const v = y > 0 ? P[4].v + clamp(D - r[1] - z, 0, P[4].long) : z >= 0 ? clamp(z, 0, P[0].long) : P[8].v + clamp(z + D - r[3], 0, P[8].long),
      hy = b.bow(cut, v) * clamp(1 - (H - Math.abs(y)) / T, 0, 1), hz = b.bow(cut, b.on(cy + y, z > 0)) * clamp(1 - (D - Math.abs(z)) / T, 0, 1);
    return [x, cy + y + sy * hy, cz + z + sz * hz];
  };
  /* one piece: on which wall, from where to where along it (a) and how deep (e) */
  const WALLS = { top: [(a, e) => [H - e, a], -1], bottom: [(a, e) => [e - H, a], 1], front: [(a, e) => [a, D - e], 1],
    back: [(a, e) => [a, e - D], -1] };
  const part = (name, a0, a1, deep) => {
    const [to, s] = WALLS[name], E = [0, .07, .3, .7, 1.1, 1.5, 1.85, T].filter(e => e < deep - .1), A = steps(a0, a1, .7), shift = d.in(0, 6);
    E.push(deep); if (Math.abs(a0) > Math.abs(a1) - .01) A.splice(1, 0, a0 + .12); if (Math.abs(a1) > Math.abs(a0) - .01) A.splice(-1, 0, a1 - .12);
    wool.sheet(E.length, A.length, (i, j) => {
      const [y, z] = to(A[j], E[i]), e = Math.min(H - Math.abs(y), D - Math.abs(z));
      return [at(y, z, cut - way * (.012 + SIZE.wool_edge_wave * .5 * (1 + rough(y / 1.7, z / 1.7 + 32)) * soft(0, .3, e))), A[j] + shift, E[i]];
    }, { flip: s * way < 0 });
  };
  part('top', L - D, D - T, T); part('top', D - T, D, L); part('front', T - H, H - L, T); part('front', -H, T - H, L);
  part('bottom', T - D, D - L, T); part('bottom', -D, T - D, L); part('back', L - H, H - T, T); part('back', H - T, H, L);
  const deep = (j, e) => { const q = O.spot(...J[j], e); return [cy + q.y, cz + q.z]; }, corner = j => !O.P[J[j][0]].p;
  mat.sheet(3, J.length, (i, j) => [[cut + way * [.003, .003, -.12][i], ...deep(j, [M, T, T][i])], O.v(J[j]), i * .04],
    { flip: way < 0, keep: (i, j) => !corner(j) });
  // one seam: a hairline that wavers a little
  const line = pts => {
    const p = [];
    for (let i = 1; i < pts.length; i++) for (const t of steps(0, 1, .16).slice(i > 1 ? 1 : 0)) p.push([mix(pts[i - 1][0], pts[i][0], t) +
      d.bell(.01), mix(pts[i - 1][1], pts[i][1], t) + d.bell(.01)]);
    wool.sheet(p.length, 2, (i, j) => {
      const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
        w = (j ? 1 : -1) * SIZE.seam_gap * (i % (p.length - 1) ? d.in(.35, .7) : .15);
      return [[cut + way * .002, cy + p[i][0] + (c[1] - a[1]) / l * w, cz + p[i][1] - (c[0] - a[0]) / l * w], p[i][0], p[i][1], WOOL.dark];
    }, { flip: way > 0 });
  };
  const k = .04; line([[H - L, D - k], [H - L, D - T], [H - T, D - T]]); line([[H - k, L - D], [H - T, L - D], [H - T, T - D]]);
  line([[L - H, k - D], [L - H, T - D], [T - H, T - D]]); line([[k - H, D - L], [T - H, D - L], [T - H, D - T]]);
  // along the foil the knife left a little fuzz: the wool's edge wanders out over the foil's thin bright line and back
  const E = [[]];
  for (let v = 0; v < O.girth;) { const i = O.find(v)[0]; E[0].push(v); v += d.in(...SIZE.wool_fuzz_step) * (i > 1 && i < 6 ? 1 : 2.5); }
  E[0].push(O.girth);
  const out = E[0].map(() => .03 - SIZE.wool_fuzz * d() ** 1.6); out[out.length - 1] = out[0];
  wool.sheet(E[0].length, 2, (i, j) => {
    const v = E[0][i], e = j ? Math.max(-.006, out[i]) : .06, q = O.spot(...O.find(Math.min(v, O.girth - 1e-4)), e), h = b.bow(cut, v);
    return [[cut + way * (j ? .004 : -.006), cy + q.y + q.ny * h, cz + q.z + q.nz * h], v, e];
  }, { flip: way < 0 });
  // loose fibers, most of them where the knife went through the foil
  for (let n = O.girth * SIZE.wool_loose_per_in; n > 0; n--) {
    const j = O.find(d.in(0, O.girth)), e = d() < .7 ? d.in(.02, .12) : d.in(.1, 1.9), q = O.spot(...j, e); if (e > .3 && !O.P[j[0]].p) continue;
    wisp(wool, [cut - way * .01, cy + q.y, cz + q.z], unit([way * d.in(.2, .8), d.bell(.7) + q.ny * .3, d.bell(.7) + q.nz * .3]),
      SIZE.wool_loose_len * d.in(.35, 1), d, unit([way, .5, 0]), WOOL.pale, .004);
  }
  return { wool, mat };
}

/** The inside: the dark skin on all four walls, right to the joint; only the top one stops at a closing piece (cap). hole = where a collar goes
 * through the near one. */
function inside(b, S, cap, hole) {
  const { O: { H, D }, cy, cz, cut, way, joint } = b, h = H - SIZE.board_t, w = D - SIZE.board_t, half = SIZE.hole_d / 2 + 1.4, end = cut - way * .1,
    along = from => (hole ? [[from, hole - way * half], [hole - way * half, hole + way * half], [hole + way * half, end]] :
      [[from, end]]).flatMap(([p, q], i) => steps(p, q, 1.6).slice(i ? 1 : 0));
  const wall = (X, T, f, turn, keep) => S.sheet(
    X.length, T.length, (i, j) => [f(X[i], T[j]), X[i], T[j]],
    { flip: turn === way > 0, keep: keep && ((i, j) => keep((X[i] + X[i + 1]) / 2, (T[j] + T[j + 1]) / 2)) }
  );
  const Y = hole ? [...steps(-h, -half, 1.6), ...steps(-half, half, 1.6).slice(1), ...steps(half, h, 1.6).slice(1)] : steps(-h, h, 1.6),
    Z = steps(-w, w, 1.6), X = along(joint);
  wall(X, Y, (x, y) => [x, cy + y, cz + w], true, hole && ((x, y) => Math.abs(x - hole) > half || Math.abs(y) > half));
  wall(X, Y, (x, y) => [x, cy + y, cz - w], false); wall(along(joint + way * cap), Z, (x, z) => [x, cy + h, cz + z], false);
  wall(X, Z, (x, z) => [x, cy - h, cz + z], true);
  S.sheet(Y.length, Z.length, (i, j) => [[end, cy + Y[i], cz + Z[j]], Z[j], Y[i]], { flip: way > 0 });      // the duct goes on: from inside the furnace or the coil nobody looks out of its cut end
  // round the hole, out to the square it sits in
  if (hole) S.sheet(4, 49, (i, j) => {
    const a = j / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = half / Math.max(Math.abs(c), Math.abs(s)),
      r = mix(SIZE.hole_d / 2 + .02, q, [0, .12, .5, 1][i]), z = cz + w + (i ? 0 : .05);
    return [[hole + r * c, cy + r * s, z], hole + r * c, r * s];
  }, { loop: true, flip: true });
}

/** The piece of board across the end of the return: the return stands higher than the furnace, and this closes the strip above the furnace's top. */
function closing(b, foil, wool, mat) {
  const { O, joint, way, cy, cz } = b, J = O.places(.8, 2.4), r = SIZE.corner_closed_r, H = O.H - SIZE.board_t, D = O.D - SIZE.board_t,
    open = SIZE.ret_cap_open_top_y, back = joint + way * SIZE.ret_cap_t, y0 = open;
  const rows = [
    ...[0, 1, 2, 3, 4].map(k => [r * (1 - Math.sin(k * Math.PI / 8)), r * (1 - Math.cos(k * Math.PI / 8))]), [0, .5], [0, 1.1], [0, 1.8], [0, 2.4],
    [0, 3], [0, O.H - open]
  ],
    put = (i, j) => {
      const q = O.spot(...J[j], rows[i][1]), h = i < 5 ? b.bow(joint, O.v(J[j])) : 0;
      return [joint + way * rows[i][0], Math.max(cy + y0, cy + q.y + q.ny * h), cz + q.z + q.nz * h];
    };
  foil.sheet(
    rows.length, J.length, (i, j) => { const p = put(i, j); return [p, p[1], p[2]]; },
    {
      flip: way > 0, keep: (i, j) => Math.max(
        put(i, j)[1], put(i, j + 1)[1], put(i + 1, j)[1], put(i + 1, j + 1)[1]
      ) > cy + y0 && !(rows[i][1] > r && !O.P[J[j][0]].p)
    }
  );
  const Z = steps(-D, D, 1.6); mat.sheet(3, Z.length, (i, j) => [[back, cy + mix(open, H, i / 2), cz + Z[j]], Z[j], i], { flip: way < 0 });
  wool.sheet(4, Z.length, (i, j) => [[mix(back, joint, i / 3), cy + open, cz + Z[j]], Z[j], i * .6], { flip: way > 0 });
}

/** The board's end at the joint: a thin sheet metal channel is pushed over it, as wide as the board is thick, a leg on each face, so that no raw wool
 * lies in the air. One length for each wall, mitred at the corners; the upright ones lie on top there. cap = the return's closing piece ends in one
 * too, facing down. The outer legs lie under foil and mastic, so only what the air sees is drawn: the web, its bend and the leg inside. */
function channel(b, S, cap, seed) {
  const Z = SIZE, { O: { H, D }, joint, way, cy, cz } = b, T = Z.board_t, r = Z.uc_r, n = noise(seed), cut = cap ? Z.ret_cap_open_top_y : H - T,
    bend = [0, .33, .67, 1].map(q => q * Math.PI / 2), uneven = (a, k) => Z.uc_wave[0] * clamp(.6 + n(a / Z.uc_wave[1], k), 0, 1.6);
  // one length seen from its end: e = how deep in the board, x = how far into the plenum. It begins behind the paste, or its edge would cut through
  const row = [[Z.uc_from, 0], [.5, 0], [1.2, 0], ...bend.map(a => [T + Z.uc_t - r + r * Math.sin(a), r * (1 - Math.cos(a))]), [T + Z.uc_t, .3],
    [T + Z.uc_t, Z.uc_leg], [T, Z.uc_leg]], A = steps(0, 1, 1 / 9);
  // at(a, e, x) = the place, a = along it; from, to = where it ends, e deep; lift = how much it lies over its neighbor
  const length = (at, from, to, lift, flip, k) => S.sheet(row.length, A.length, (i, j) => {
    const [e, x] = row[i], q = Math.min(e, T), a = mix(from(q), to(q), A[j]), w = uneven(a + k * 9 * Z.uc_wave[1], i > 5 ? 3 : 0);
    return [at(a, e + (i > 5 ? w + lift : 0), x + (i < 5 ? .012 + w * .5 - lift : 0)), a, e + x];
  }, { flip: flip !== way > 0 });
  const lap = e => e < T ? Z.uc_lap * e / T : 0,
    side = s => length((a, e, x) => [joint + way * x, cy + a, cz + s * (D - e)], e => e - H, e => cap ? cut : H - e, .02, s < 0, s + 2),
    flat = (s, k) => length((a, e, x) => [joint + way * x, cy + s * (H - e), cz + a], e => e - D - lap(e), e => D - e + lap(e), 0, s > 0, k);
  flat(-1, 5); if (!cap) flat(1, 6); side(1); side(-1); if (!cap) return;
  // across the closing piece's lower edge, a leg up either face of it
  const X = [[0, 1], [0, .3], ...bend.map(a => [r - r * Math.cos(a), r - r * Math.sin(a)]), [T * .5, 0],
    ...bend.map(a => [T - r + r * Math.sin(a), r - r * Math.cos(a)]), [T, .3], [T, Z.uc_leg], [T - Z.uc_t, Z.uc_leg]], B = steps(T - D, D - T, 2);
  S.sheet(X.length, B.length, (i, j) => {
    const [x, y] = X[i], w = uneven(B[j] + 70 * Z.uc_wave[1], x > 1 ? 3 : 0);
    return [[joint + way * (.012 + x + (x > 1 ? .02 : 0)), cy + cut - Z.uc_t + y + w * .5, cz + B[j]], B[j], i * .3];
  }, { flip: way < 0 });
}
/** The furnace is deeper than the return: a sheet metal plate closes the rest of its opening. It is screwed to the opening's rim, its front edge is
 * bent in. */
function plate(b, unit, metal, zinc) {
  const S = SIZE, { joint: x, way: w } = b, z0 = b.B.z[1] - .1, z1 = unit.z[0] + S.blank_z1, y0 = unit.y[0] + S.blank_in,
    y1 = unit.y[1] - S.blank_in, r = S.blank_r, wave = noise(91), Y = [y0, y0 + .04, ...steps(y0 + .5, y1 - .5, 1.3), y1 - .04, y1];
  for (const inner of [0, 1]) {
    const t = inner ? 0 : S.blank_t, q = inner ? r - S.blank_t : r,
      R = [
        [z0, 0], ...steps(z0 + .5, z1 - r - .3, 1).map(z => [z, 0]),
        ...[0, .25, .5, .75, 1].map(k => [z1 - r + q * Math.sin(k * Math.PI / 2), q * (1 - Math.cos(k * Math.PI / 2))]),
        [z1 - (inner ? S.blank_t : 0), S.blank_lip * .5], [z1 - (inner ? S.blank_t : 0), S.blank_lip]
      ];
    metal.sheet(
      R.length, Y.length,
      (i, j) => {
        const [z, d] = R[i], flat = d ? 0 : .02 * wave(z / 2.5, Y[j] / 4) * soft(0, 1.5, Math.min(Y[j] - y0, y1 - Y[j])) * soft(0, 1, z1 - z);
        return [[x + w * (t - d + flat), Y[j], z], z + d, Y[j]];
      },
      { flip: (w > 0) !== !!inner }
    );
  }
  for (const [y, s] of [[y0, -1], [y1, 1]]) metal.sheet(
    2, 5, (i, j) => { const z = mix(z0, z1 - r, j / 4); return [[x + w * S.blank_t * i, y, z], z, i * .03]; }, { flip: (w > 0) !== (s > 0) }
  );
  /* its bent rim is as tall as the opening, so that no gap stays above and below it */
  const [lo, hi] = [unit.y[0] + S.blank_shut, unit.y[1] - S.blank_shut];
  for (const [p, q] of [[lo, y0], [y1, hi]]) metal.sheet(
    2, 2, (i, j) => [[x + w * (S.blank_t - .02 - i * (S.blank_lip - .02)), mix(p, q, j), z1 - .004], i, j], { flip: w > 0 }
  );
  for (const y of [y0 + S.blank_screw_in, y1 - S.blank_screw_in]) for (const z of S.blank_screw_z) {           // hex heads with their washer
    const at = d => ({ p: [x + w * (S.blank_t + d), y, unit.z[0] + z], a: [0, w, 0], b: [0, 0, 1] });
    bar(zinc, [0, .02, .035].map(at), circle(.2, 20), { ends: 'both', scale: i => [1, 1, .9][i] });
    bar(zinc, [.035, .15, .175].map(at), circle(.144, 6), { ends: 'both', scale: i => [1, 1, .85][i], tint: .95 });
  }
}

export function plenums(world, L) {
  const two = boards(L), hole = Object.values(L.ducts).filter(d => d.face === 'near').map(d => d.from[0]);
  for (const [id, name, seed] of [['ret', 'Return plenum', 41], ['plenum', 'Supply plenum', 57]]) {
    const b = two[id], t = thing(world, id, name), cap = id === 'ret' && b.B.y[1] - L.boxes.unit.y[1] > 1,
      at = id === 'plenum' ? hole.find(x => (x - b.joint) * (x - b.cut) < 0) : 0,
      foil = facing(b, b.joint + (cap ? b.way * SIZE.corner_closed_r : 0), at), { wool, mat } = cutEnd(b, seed);
    if (cap) closing(b, foil, wool, mat); const trim = new Skin(); channel(b, trim, cap, seed + 3); t.add(trim.mesh(), 'galv');
    if (id === 'ret' && L.boxes.unit.z[1] - b.B.z[1] > 3) {
      const metal = new Skin(), zinc = new Skin(); plate(b, L.boxes.unit, metal, zinc); t.add(metal.mesh(), 'galvnew'); t.add(zinc.mesh(), 'zinc');
    }
    inside(b, mat, cap ? SIZE.ret_cap_t : 0, at); if (at) bore(b, wool, at);
    t.add(foil.mesh(), 'facing'); t.add(wool.mesh(), 'boardwool'); t.add(mat.mesh(), 'boardmat');
    const box = new Skin(), { x, y, z } = b.B, c = [...Array(8).keys()].map(k => box.point([x[k & 1], y[k >> 1 & 1], z[k >> 2 & 1]]));
    for (const q of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) box.quad(...q.map(k => c[k]));
    pick(world, t, box);
  }
}
