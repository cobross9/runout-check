// Where everything stands, in numbers only (no three.js): the app's own drawing rules, with the equipment's real sizes. It also works out
// every duct's path and length, which the app's sums need before they can say anything about airflow.

/* THE RULE BOOK IS THE APP'S OWN DRAWING: src/drawing-build/28-whole-drawing.js (lying down: lines 12 to 224), 16 (a run to its box), 15 (a
   duct's path), 04 (straps), 03 (heater feet). Inside this file everything is in the app's axes, x to the right, y TOWARD the viewer, z up,
   with the app's own letters (zU, zF, Dd, ph ...), so a line here can be laid beside the line it came from. Only what is handed back is
   turned to the page's axes: page (X, Y, Z) = app (x, z, y). 1 = one inch. */

/* THE SIZES, by maker's paper: l = along the air, w = the cabinet's width (its height, lying down), d = front to back. Every number is
   printed there. One row a cabinet width; a width without a row stops the page, because nothing here may be guessed. */
export const SIZES = {
  furnace80: {
    17.5: { l: 33.375, w: 17.5, d: 28, vent: 4, flue: [.75, 10.25, 10.625] },   // Goodman SS-GMES80/GCES80, 6/19: page 5 (cabinet), page 3 (vent): GMES80 0803B
    // flue = the vent's opening in its outlet end: so far beside and in front of the middle, and how far out the elbow's upright leg stands; scaled, 3d/sheets/furnace-80.json and vent-4.json
  },
  coilA: {
    17.5: { l: 26, w: 17.5, d: 21.125, suction: .75, liquid: .375 },   // Goodman SS-ACoil, 2/21, page 8: CHPF3636B6
  },
  ventWall: .5,      // DuraVent DV_BVGV 05-26, page 39: a double-wall vent is this much bigger outside than its size
  foamWall: .375,    // Mueller Streamline submittal 61280500, 2025, page 1: insulation on the suction line
};

/** The real sizes of this job's equipment. Sections touch; the app's drawing leaves 2 inches of air between them. */
export function realSizes(app) {
  const w = app.cabW(), unit = SIZES.furnace80[w], coil = SIZES.coilA[w];
  if (!unit || !coil) throw new Error(`not built yet: a furnace and coil ${w} inches wide`);
  return { gap: 0, unit, coil };
}
/** The sizes the app draws with. Only for the private numbers test: with these, every length must come out as the app's own. */
export function drawnSizes(app) {
  const w = app.cabW();
  return { gap: 2, unit: { l: 33, w, d: 22, vent: 4 }, coil: { l: 24, w, d: 16, suction: .75, liquid: .375 } };
}

/** What this job has that layout.js has no numbers for yet, in plain words. Stage 1: gas furnaces lying down, with a cased A-coil. */
export function notBuiltYet(app) {
  const S = app.S, no = [];
  if (S.bOrient !== 'horiz') no.push('equipment standing up');
  if (S.bHeat !== 'gas') no.push('an air handler');
  else { if (String(S.bEff) === '90') no.push('a 90 % furnace'); if (S.bCoil === 'N') no.push('an N-coil'); if (S.bCoil === 'slab') no.push('a slab coil'); }
  if (app.chaseOn()) no.push('a return chase');
  if (app.takeoffs().some((t) => (S.bWye || {})[t.id])) no.push('a wye');
  return no;
}

const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const page = ([x, y, z]) => [x, z, y];
const boxOf = (x0, l, y0, d, z0, h) => ({ x: [x0, x0 + l], y: [z0, z0 + h], z: [y0, y0 + d] });

/* The path of a duct that hangs right, from t0 (leaving along ax0) to t1 (arriving against ax1): the app's own search (hungPath in 15). Flex
   does not bend tighter than about one duct diameter, so it tries a few lengths of straight pull at each end and keeps the gentlest curve;
   under a roof it also tries less arch. Not one step may be "improved" here: the airflow hangs on these lengths. */
function hungPath(t0, ax0, t1, ax1, rise, R, att) {
  const lift = rise * .75, hb = Math.max(2.6 * R, .3 * far(t0, t1)); let best = -1e9, B = null;
  const build = (h0, h1, kL) => {
    const c1 = add(t0, ax0, h0 + (ax0[2] > .5 ? lift * .5 * kL : 0)), c2 = add(t1, ax1, h1 + (ax1[2] > .5 ? lift * kL : 0)), Q = [];
    for (let i = 0; i <= 48; i++) { const t = i / 48, m = 1 - t; Q.push([0, 1, 2].map((k) => m * m * m * t0[k] + 3 * m * m * t * c1[k] + 3 * m * t * t * c2[k] + t * t * t * t1[k])); }
    let mn = 1e9;                        // its tightest bend
    for (let i = 1; i < 48; i++) {
      const a = Q[i - 1], b = Q[i], c = Q[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
      const lu = Math.hypot(...u), lv = Math.hypot(...v), cs = Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv || 1)));
      const ang = Math.acos(cs), r = ang > 1e-6 ? .5 * (lu + lv) / ang : 1e9; if (r < mn) mn = r;
    }
    return [Q, mn];
  };
  const roof = att.low || att.lift ? att.roof : null, tries = [1, .7, 1.4, .5, 2];
  const over = (Q) => { let e = 0; if (roof) for (const p of Q) e = Math.max(e, p[2] - (roof(p[0]) - R - 1.2)); return e; };
  for (const kL of roof ? [1, .6, .3, 0] : [1]) for (const f0 of tries) for (const f1 of tries) {
    const [Q, mn] = build(hb * f0, hb * f1, kL);
    const score = Math.min(mn, 2.2 * R) - .15 * R * (Math.abs(Math.log(f0)) + Math.abs(Math.log(f1))) - .25 * R * (1 - kL) - 2 * over(Q);
    if (score > best + 1e-9) { best = score; B = Q; }
  }
  return B;
}

/* The same path as the app DRAWS it (15, lines 36 to 53 and 79 to 102). The one the length is measured on is held a full radius off the floor
   even where the duct stands straight up out of a buried box, which would make a crease there; for the eye it is lifted only where the wrap
   itself would touch, and smoothly. Then it is eased over or under every duct that is there already, whichever move is smaller. Only for the
   eye: the length stays as it was measured. A duct that sags, lies on the floor or is pressed flat gets its own path with the damage looks. */
function drawnPath(raw, hung, R, fz, topA, topB, there, att) {
  const n = raw.length, Q = raw.map((p) => p.slice());
  for (let pass = 0; pass < 5; pass++) {
    const def = new Float64Array(n), up = new Float64Array(n); let any = false;
    for (let i = 1; i < n - 1; i++) {
      const tz = (Q[i + 1][2] - Q[i - 1][2]) / (far(Q[i - 1], Q[i + 1]) || 1), need = fz + R * Math.sqrt(Math.max(0, 1 - tz * tz)) + .2;
      if (Q[i][2] < need - 1e-6) { def[i] = need - Q[i][2]; any = true; }
    }
    if (!any) break;
    for (let i = 1; i < n - 1; i++) {
      let sum = 0, w = 0; for (let k = -4; k <= 4; k++) { const q = i + k; if (q < 1 || q > n - 2) continue; sum += def[q] * (5 - Math.abs(k)); w += 5 - Math.abs(k); }
      up[i] = Math.max(def[i], sum / w);
    }
    for (let i = 1; i < n - 1; i++) Q[i][2] += up[i];
  }
  const moved = (i) => Math.abs(Q[i][2] - hung[i][2]) > .05; let upA = topA, upB = topB;
  for (let i = 0; i < n * .35; i++) { if (moved(i)) upA = true; if (moved(n - 1 - i)) upB = true; }

  // over or under what is there. The bends right at a collar that points up are left alone: pushed aside there, a duct would fold
  const cum = [0]; for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + far(Q[i - 1], Q[i]);
  const g0 = upA ? R * 4.3 : R + 2, g1 = upB ? R * 4.3 : R + 2, zLo = fz + R + .5, seed = [];
  for (let i = 1; i < n - 1; i++) {
    if (cum[i] < g0 || cum[i] > cum[n - 1] - g1) continue; const p = Q[i], zHi = att.low ? att.roof(p[0]) - R - .4 : 1e9; let best = 0;
    for (const o of there) for (let k = 1; k < o.pts.length; k++) {
      const a = o.pts[k - 1], ab = [0, 1, 2].map((j) => o.pts[k][j] - a[j]), l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1;
      const q = add(a, ab, Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2)));
      const dh = Math.hypot(p[0] - q[0], p[1] - q[1]), dz = p[2] - q[2], need = R + o.R + (att.low ? 1.8 : 0); if (dh >= need) continue;
      const vz = Math.sqrt(need * need - dh * dh); if (Math.abs(dz) >= vz) continue;
      const over = vz - dz, under = -vz - dz, okO = p[2] + over <= zHi + .01, okU = p[2] + under >= zLo - .01;
      const want = okO && okU ? (Math.abs(over) <= Math.abs(under) + R ? over : under) : okO ? over : okU ? under : zHi - p[2] > p[2] - zLo ? zHi - p[2] : zLo - p[2];
      if (Math.abs(want) > Math.abs(best)) best = want;
    }
    if (best) seed.push([i, best]);
  }
  if (!seed.length) return Q;
  let sg = R + 4; for (const [, want] of seed) sg = Math.max(sg, Math.sqrt(2.6 * R * Math.abs(want)));     // so wide that the bump bends no tighter than flex does
  const lift = new Float64Array(n);
  for (let k = 1; k < n - 1; k++) {
    let pos = 0, neg = 0; for (const [i, want] of seed) { const v = want * Math.exp(-(((cum[k] - cum[i]) / sg) ** 2)); pos = Math.max(pos, v); neg = Math.min(neg, v); }
    lift[k] = pos + neg; if (!lift[k]) continue;
    let z = Q[k][2] + lift[k] * Math.min(1, Math.max(0, (cum[k] - g0 + sg) / sg), Math.max(0, (cum[n - 1] - g1 + sg - cum[k]) / sg));
    if (att.low) z = Math.min(z, Math.max(Q[k][2], att.roof(Q[k][0]) - R - .4));
    Q[k][2] = Math.max(z, zLo);
  }
  for (let pass = 0; pass < 4; pass++) {      // round off any corner that put in
    let prev = Q[1][2]; for (let k = 2; k <= n - 3; k++) { const z = (prev + 2 * Q[k][2] + Q[k + 1][2]) / 4; prev = Q[k][2]; if (lift[k] || lift[k - 1] || lift[k + 1]) Q[k][2] = z; }
  }
  return Q;
}

/* One duct from end 0 to end 1, as the app's flexRun measures it. An end: s = the middle of the fitting's face, ax = the way its collar points,
   L = the collar's length, o = where on the collar the liner starts. The length is the straight bit at each end (from the liner's start to 2
   inches past the collar) plus the hung path; it stays that when the duct sags or lies on the floor. half: pulled off its box, a duct is
   measured to its loose end, which lies on the floor beside the box, half = half the box. */
function ductRun({ id, dia, R, e0, e1, rise, fz, att, boxEnd, offBox, there }) {
  const zc = fz + R;                     // the middle of a duct that lies on the floor
  if (offBox) {
    let hs = 7; for (const ch of id + dia) hs = (hs * 31 + ch.charCodeAt(0)) % 997;      // the app's own dice, so the end lies where the app lays it
    const dice = ((((hs * 7919 + 12345) % 2147483646 + 1) * 16807) % 2147483647 - 1) / 2147483646, side = (dice - .5) * 8;
    const O = boxEnd ? e0.s : e1.s; let ux = O[0] - offBox.at[0], uy = O[1] - offBox.at[1]; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
    const k = offBox.half + R + 3, loose = { s: [offBox.at[0] + ux * k - uy * side, offBox.at[1] + uy * k + ux * side, zc], ax: [ux, uy, 0], L: 0, o: 0 };
    if (boxEnd) e1 = loose; else e0 = loose;
  }
  const a0 = add(e0.s, e0.ax, e0.o), t0 = add(e0.s, e0.ax, e0.L + 2), t1 = add(e1.s, e1.ax, e1.L + 2), a1 = add(e1.s, e1.ax, e1.o);
  const raw = hungPath(t0, e0.ax, t1, e1.ax, rise, R, att), Q = raw.map((p) => p[2] < zc ? [p[0], p[1], zc] : p);      // never through the floor
  let length = far(a0, t0) + far(t1, a1); for (let i = 1; i < Q.length; i++) length += far(Q[i - 1], Q[i]);
  const pts = drawnPath(raw, Q, R, fz, boxEnd && e0.ax[2] > .7, !boxEnd && e1.ax[2] > .7, there, att); there.push({ R, pts });
  return { path: [a0, ...Q, a1], drawn: [a0, ...pts, a1], length };
}

/** Where everything is for the job in app.S, in page inches. See page-contract.md, Numbers, for what comes back. */
export function layout(app, size) {
  const no = notBuiltYet(app); if (no.length) throw new Error('not built yet: ' + no.join(', '));
  size = size || realSizes(app);
  const { S, flexOD } = app, right = S.bFlow === 'right';       // the app's word is the other way round: 'right' = the air leaves on the LEFT
  const W = app.cabW(), Dd = app.DEPTH, U = size.unit, C = size.coil, cab = S.bFilter === 'cab';
  const zU = Math.max(0, Number(S.bStand) || 0);                // the heater feet: everything in the row rides this high above the platform

  // ---- the row: return plenum, filter, furnace, transition, coil, supply plenum. Backs in one line at y = 0
  const pos = {}; let x = 0;
  for (const [k, l] of [['ret', S.bRetL], ['filter', cab ? S.bFiltD + 2 : 3], ['unit', U.l], ['trans', S.bTrans ? 6 : 0], ['coil', C.l], ['plenum', S.bPlenL]])
    { pos[k] = [x, l]; x += l + (l ? size.gap : 0); }
  const total = x, X = (k) => right ? [total - pos[k][0] - pos[k][1], pos[k][1]] : pos[k];

  // ---- the attic: heights from the ceiling's drywall up, and the line the roof makes over it all
  const AT = app.atticView(), J = app.joistOf(AT), aH = (app.HEADRM[AT.head] || app.HEADRM.avg).h;
  const insTop = AT.ins === 'none' ? 0 : AT.inch, fzIns = Math.max(insTop - 2, J.h);   // a duct on the floor sinks 2 inches in, but not past the joists
  const zF = -1.2 - Math.max(insTop, J.h), zS = zF + insTop, buried = (h) => zS > zF + h + 1;
  const xRg = -90 + (total + 180) / 2, xE0 = xRg - 200, xE1 = xRg + 200, aHF = aH - zF, sA = aHF / (xRg - xE0), sB = aHF / (xE1 - xRg);
  const roof = (px) => zF + (px <= xRg ? Math.max(0, (px - xE0) * sA) : Math.max(0, (xE1 - px) * sB));
  const att = { low: app.lowHead(AT.head), lift: zU > 0, roof };

  // ---- the supply plenum, as deep as the coil it sits on, and where each run's ceiling box stands unless it was dragged
  const [px, pl] = X('plenum'), ph = app.plenZ(), pD = C.d, dir = right ? -1 : 1, T = app.takeoffs();
  const groups = { near: [], far: [], end: [] };
  T.forEach((t, i) => groups[t.face === 'top' ? (i % 2 ? 'near' : 'far') : t.face].push(t));      // the top ones go to the back and the front in turn
  const slot = (k, n, x0, x1) => n <= 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * k / (n - 1), mx = (v) => right ? 2 * px + pl - v : v, B = {};
  groups.far.forEach((t, k, a) => { B[t.id] = [mx(slot(k, a.length, px - 30, px + pl + 50)), -62 - (k % 2) * 18]; });
  groups.near.forEach((t, k, a) => { B[t.id] = [mx(slot(k, a.length, px + pl * .45, px + pl + 70)), Dd + 50 + (k % 2) * 22]; });
  groups.end.forEach((t, k) => { B[t.id] = [(right ? px : px + pl) + dir * (50 + k * 10), Dd / 2 + (k % 2 ? 34 : -34)]; });

  const ducts = {}, len = {}, there = [];       // there: the ducts already in place, returns first, as the app draws them
  const keep = (id, d, c, ax, r, back, at, tall, wide) => {
    const off = app.ductCond(id[0] === 'g' ? 'ret' : id).c === 'off', sunk = buried(tall), top = [at[0], at[1], zF + tall];
    const path = back ? r.path.slice().reverse() : r.path, drawn = back ? r.drawn.slice().reverse() : r.drawn;   // handed back from the plenum to the box
    if (sunk && !off) path.push(top);                            // the bit that goes straight down through the insulation onto the box
    len[id] = r.length + (sunk ? zS - zF - tall : 0);            // the app adds that bit too, also for a duct that has come off
    ducts[id] = { ...d, from: page(c), dir: page(ax), path: path.map(page), drawn: [c, ...drawn, ...(off ? [] : [top])].map(page), length: len[id], off,
      box: page([at[0], at[1], zF]), ceil: { ...boxOf(at[0] - wide / 2, wide, at[1] - wide / 2, wide, zF, tall), collar: sunk ? 0 : 2.5 } };
  };

  // ---- the returns: where each one lands on the return plenum is the app's own choice (28, lines 66 to 88), kept step by step
  const [rx, rl] = X('ret'), dia = app.retSize();
  const inX = right ? rx : rx + rl, outX = right ? rx + rl : rx, odir = right ? 1 : -1, od = flexOD(dia), mg = Math.min(rl / 2, od / 2 + 1.5);
  const czS = Math.max(S.bRetH / 2, od / 2 - 1), used = {}, held = {}, alongOf = (p) => p === 'unit' ? inX + odir * mg : p === 'far' ? outX - odir * mg : rx + rl / 2;
  const roomAt = (gx, gy, c, sz) => att.low ? Math.min(roof((gx + c[0]) / 2), roof(c[0])) - od / 2 - 3 - Math.max(c[2], sz) : 99;
  for (let i = 0; i < S.bRet; i++) {
    const id = 'g' + i, ov = S.bPos[id], gx = ov ? ov[0] : rx + rl / 2 + (right ? 1 : -1) * (46 + i * 8), gy = ov ? ov[1] : -52 - i * 40;
    const want = (S.bRetAt || {})[id] || {}, sunk = buried(8), sz = sunk ? zS : zF + 8; let f = want.f || 'auto', a = want.p ? alongOf(want.p) : null;
    const clampA = (v) => Math.max(rx + mg, Math.min(rx + rl - mg, v)), capF = (q) => Math.max(1, Math.floor(((q === 'end' ? Dd : rl) - 2) / (od + 2)));
    if (f === 'auto') {
      const past = right ? gx - outX : outX - gx, unitSide = right ? gx < inX - 2 : gx > inX + 2;
      let pref = past >= od && Math.abs(gy - Dd / 2) < past * 1.2 ? ['end', 'top', 'back'] : gy < 0 && (unitSide || -gy >= od) ? ['back', 'top', 'end'] : ['top', 'back', 'end'];
      if (roomAt(gx, gy, [clampA(gx), Dd / 2, S.bRetH + zU], sz) < 4) pref = [...pref.filter((q) => q !== 'top'), 'top'];
      f = pref.find((q) => (held[q] || 0) < capF(q)) || pref[0]; if (f === 'back') a = clampA(gx);
    }
    held[f] = (held[f] || 0) + 1;
    if (a == null) a = f === 'top' && S.bRet > 1 && rl / (S.bRet + 1) > dia * .6 ? rx + rl * (i + 1) / (S.bRet + 1) : clampA(gx);
    { const u = used[f] || (used[f] = []), step = od + 2, lo = rx + mg, hi = rx + rl - mg; let k = 0;
      while (k < 4 && u.some((v) => Math.abs(v - a) < step - .5)) { a = a + (a + step <= hi ? step : -step); a = Math.max(lo, Math.min(hi, a)); k++; } u.push(a); }
    let c, ax;
    if (f === 'top') { c = [a, Dd / 2, S.bRetH + zU]; ax = [0, 0, 1]; } else if (f === 'back') { c = [a, 0, czS + zU]; ax = [0, -1, 0]; }
    else if (f === 'front') { c = [a, Dd, czS + zU]; ax = [0, 1, 0]; }
    else { const n = used.end.length, yo = n > 1 ? (n % 2 ? 1 : -1) * Math.min(Dd / 2 - od / 2, (od + 2) / 2) : 0; c = [outX, Dd / 2 + yo, czS + zU]; ax = [odir, 0, 0]; }
    const off = app.ductCond('ret').c === 'off', up = sunk && !off, wide = Math.max(24, dia + 6);
    const rise = ax[2] > 0 ? Math.max(4, Math.min(18, roomAt(gx, gy, c, sz))) : Math.max(4, Math.min(10, c[2] - sz + 6));
    const r = ductRun({ id, dia, R: od / 2, rise, e0: { s: [gx, gy, sz], ax: [0, 0, 1], L: up ? 0 : 2.5, o: up ? .3 : .4 }, e1: { s: c, ax, L: 4.5, o: 1.8 },
      fz: zF + fzIns, att, there, boxEnd: false, offBox: off && { at: [gx, gy], half: wide / 2 } });
    keep(id, { size: dia, od, face: f }, c, ax, r, true, [gx, gy], 8, wide);
  }

  // ---- the supply runs: a collar 4.5 inches long on the plenum, flex to a box 6 inches tall on the drywall
  for (const t of T) {
    const along = px + pl * t.pos, ov = S.bPos[t.id], at = ov ? [ov[0], ov[1]] : B[t.id], R = flexOD(t.size) / 2, sunk = buried(6);
    const [c, ax] = { far: [[along, 0, zU + ph / 2], [0, -1, 0]], top: [[along, pD / 2, zU + ph], [0, 0, 1]], near: [[along, pD, zU + ph / 2], [0, 1, 0]],
      end: [[right ? px : px + pl, pD / 2, zU + ph / 2], [dir, 0, 0]] }[t.face];
    const wide = Math.max(12, t.size + 4), r = ductRun({ id: t.id, dia: t.size, R, rise: { far: 22, top: 26, near: 20, end: 18 }[t.face],
      e0: { s: c, ax, L: 4.5, o: 1.8 }, e1: { s: [at[0], at[1], sunk ? zS : zF + 6], ax: [0, 0, 1], L: sunk ? 0 : 2.5, o: sunk ? .3 : .4 },
      fz: zF + fzIns, att, there, boxEnd: true, offBox: app.ductCond(t.id).c === 'off' && { at, half: wide / 2 } });
    keep(t.id, { size: t.size, od: 2 * R, face: t.face }, c, ax, r, false, at, 6, wide);
  }

  // ---- the boxes. With no filter cabinet its 3 inches are just the return plenum carrying on to the furnace: no gap
  const [ux, ul] = X('unit'), [cx, cl] = X('coil'), [tx, tl] = X('trans'), [fx, fl] = X('filter'), k = right ? -1 : 1, xe = right ? ux : ux + ul;
  const retTo = cab ? inX : right ? ux + ul : ux;
  const boxes = { ret: boxOf(Math.min(outX, retTo), Math.abs(retTo - outX), 0, Dd, zU, S.bRetH), unit: boxOf(ux, ul, 0, U.d, zU, W),
    coil: boxOf(cx, cl, 0, C.d, zU, W), plenum: boxOf(px, pl, 0, pD, zU, ph) };
  if (cab) boxes.filter = boxOf(fx, fl, (Dd - S.bFiltH) / 2, S.bFiltH, zU, S.bFiltW);     // centered front to back, as the app does
  if (tl) boxes.trans = boxOf(tx, tl, 0, C.d, zU, W);                                     // from the furnace's air opening to the coil

  /* Built standing, air going up, laid down here: air to the right = a quarter turn clockwise, to the left = the other way; the doors stay in
     front. at = where the piece's own zero goes: the middle of the end the air comes in at. */
  const lay = ([x0, l], d) => ({ at: [right ? x0 + l : x0, zU + W / 2, d / 2], turn: right ? 90 : -90 });

  // ---- what holds it up. The furnace on two sheet metal feet, 4 inches in from its ends; the coil and both plenums on straps to the attic's wood
  const stand = zU > 0 ? [ux + 4, ux + ul - 4].map((q) => ({ x: q, z: [U.d / 2 - 15, U.d / 2 + 15], y: [0, zU], foot: 2.6, flange: 1.5, ridge: .7 })) : [];
  if (zU > 0) boxes.stand = boxOf(ux + 4 - 4.1, ul - 8 + 8.2, U.d / 2 - 15, 30, 0, zU);
  /* A strap hangs where the app's drawing has it (its place there = want: 2.5 inches in from a plenum's far end, near the middle of the coil),
     unless a duct is in its way: then at the nearest spot with room. In the app's drawing those ducts run right through the straps, where nobody
     can see it; a model that turns shows it. A duct's wrap is soft, so a strap may press half an inch into it. The app also stops a strap after
     28 inches, in mid-air under a high roof; here it goes on up to the rafters, or its 2x4 would hang on nothing. */
  const strapAt = (on, want, x, d, top) => {
    const zA = Math.max(top + 1, Math.min(roof(x - .75), roof(x + .75)) - 3.5);
    return { on, x, want, wide: 1.5, y: [zU, zA], z: [0, d], wood: boxOf(x - .75, 1.5, -2.5, d + 5, zA, 3.5) };
  };
  const pressed = (s) => {               // how far the worst duct would have to give way; under 0 = that much room
    let most = -99; const xs = [s.x - .75, s.x + .75], [b, f] = s.z;
    for (const { from, dir, drawn, od } of Object.values(ducts)) for (const part of [{ x: xs, y: s.y, z: [b - .06, b] }, { x: xs, y: s.y, z: [f, f + .06] }, s.wood])
      for (let i = 1; i < drawn.length; i++) for (const t of [0, .5]) {
        const p = add(drawn[i - 1], [0, 1, 2].map((j) => drawn[i][j] - drawn[i - 1][j]), t);
        const q = ['x', 'y', 'z'].map((a, j) => Math.max(part[a][0], Math.min(part[a][1], p[j])));      // the strap's nearest point
        if ((q[0] - from[0]) * dir[0] + (q[1] - from[1]) * dir[1] + (q[2] - from[2]) * dir[2] < -.1) continue;      // behind the wall the duct starts on
        most = Math.max(most, od / 2 - far(p, q));
      }
    return most;
  };
  const strap = (on, want, [x0, l], d, top) => {
    let best = null;
    for (let i = 0; i <= l * 8; i++) {   // the app's place first, then a quarter inch further each time, to the one side and the other
      const x = want + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 4; if (x < x0 + .75 || x > x0 + l - .75) continue;
      const s = strapAt(on, want, x, d, top), press = pressed(s); if (!best || press < best.press - .01) best = { s, press }; if (press <= .5) return s;
    }
    return best.s;                       // no room anywhere: where it is in the way least
  };
  const straps = zU > 0 ? [strap('ret', outX - odir * 2.5, [rx, rl], Dd, zU + S.bRetH), strap('coil', cx + cl * .45, [cx, cl], C.d, zU + W),
    strap('plenum', right ? px + 2.5 : px + pl - 2.5, [px, pl], pD, zU + ph)] : [];

  /* The emergency pan: 6 inches past the coil each way, a 2.5 inch lip, on the platform; it stays clear of the furnace's foot. With the
     equipment flat on the platform it can only lie between its neighbors, sunk in, as the app draws it. */
  { const [c0, cL] = pos.coil, lo = zU > 0 ? Math.max(c0 - 6, pos.unit[0] + U.l + .6) : c0 + .5, hi = zU > 0 ? c0 + cL + 6 : c0 + cL - 1.5;
    boxes.pan = boxOf(right ? total - hi : lo, hi - lo, -5, 34, zU > 0 ? 0 : -2, 2.5); }

  /* The vent: out of the furnace's outlet end in the strip that stands out in front of the coil, an elbow, and up; or up out of its side. The
     app's drawing has it 3.4 inches down from the top of the lying cabinet; the real furnace's own opening is lower. */
  const [fs, ff, fo] = U.flue || [], vz = U.flue ? zU + W / 2 + (right ? -fs : fs) : zU + W - 3.4, vy = U.flue ? U.d / 2 + ff : (C.d + U.d) / 2, out = U.flue ? fo : 5, side = S.bVent === 'side', sx = xe - k * 6, sy = U.d - 6.4;
  const up = side ? [[sx, sy, zU + W], [sx, sy, zU + W + 40]] : [[xe, vy, vz], [xe + k * out, vy, vz], [xe + k * out, vy, zU + W + 40]];
  const vent = { size: U.vent, od: U.vent + SIZES.ventWall, path: up.map(page) };

  // ---- the two refrigerant lines out of the coil's front, and up. Their places are the app's drawing's too
  const lz = zU + W - 3.6, ly = C.d + 3.4, lTop = Math.max(lz + 6, Math.min(zU + W + 20, roof(cx + cl / 2) - 2));
  const line = (name, u, thick) => ({ name, od: thick, path: [[cx + u, C.d, lz], [cx + u, ly, lz], [cx + u, ly, lTop]].map(page) });
  const lines = [line('suction', right ? 3.4 : cl - 3.4, C.suction + 2 * SIZES.foamWall), line('liquid', right ? 1.3 : cl - 1.3, C.liquid)];

  // ---- the attic floor: joists run along the equipment, one every so many inches from the back; the platform lies above the insulation
  const joists = []; for (let y = -112 + J.sp; y < 108 - .75; y += J.sp) joists.push(y);
  const floor = { deck: 0, deckUnder: -.75, insul: zS, rest: zF + fzIns, joist: zF + J.h, drywall: zF, ceiling: zF - .5, x: [xE0, xE1], z: [-112, 108],
    joists: { at: joists, wide: 1.5, high: J.h, every: J.sp }, platform: { x: [-10, total + 10], z: [-14, 56] } };

  return { lying: true, air: right ? 'left' : 'right', W, total, boxes, unitAt: lay([ux, ul], U.d), coilAt: lay([cx, cl], C.d), transAt: tl ? lay([tx, tl], C.d) : null,
    stand, straps, vent, lines, floor, roof: { peak: [xRg, aH], eaves: [xE0, xE1], low: zF, thick: 5.5 }, ducts, len };
}

/** How high the underside of the rafters is over a point X along the equipment. */
export function roofOver(L, X) {
  const { peak: [p, h], eaves: [a, b], low } = L.roof;
  return X <= p ? low + Math.max(0, (X - a) * (h - low) / (p - a)) : low + Math.max(0, (b - X) * (h - low) / (b - p));
}
