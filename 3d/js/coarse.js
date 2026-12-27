// The same shapes with fewer triangles, for when they are seen from farther off. A graphics chip colors the points of the screen in little squares of two by two, and every triangle that
// touches one has it colored for itself: where triangles are hardly bigger than that, half of all the work is for nothing. The corners stay the ones they are; only some of them are
// left out, and the triangles round them drawn together, where nothing that a corner carries is off by more than can be seen: its place, its picture, its color, its light, the way it looks.
// This file is also the worker that does it, beside the page, while one can already use it.

/* by how much what a corner carries may be off: which way it looks (as a part of one), its color and its soft light (of 255, as square roots). A thing of a few points of the screen may look another way: SMALL = how many times
   the allowed inches an edge has to be long before that counts in full. strict = what mirrors: there it always counts, and STRICT times as much */
const WAY = .025, TINT = 2.2, SOFT = 2.2, SMALL = 30, STRICT = 8;

/** Makes coarser lists of one piece's triangles. from, n: its corners in the row; I: the row's triangles, its own from start on; limits: inches it may be off, from small to big. Hands back a list for each, whose numbers count from the piece's first corner. */
export function coarser({ P, N, U, T, S, R }, from, n, I, start, count, limits, strict) {
  const V = new Int32Array(count), at = new Int32Array(n), out = []; let nt = count / 3; for (let i = 0; i < count; i++) V[i] = I[start + i] - from;
  { // corners at the same place: a sharp edge, or the seam of a picture, has two of them
    const bits = new Uint32Array(P.buffer, P.byteOffset + 12 * from, 3 * n); let size = 16; while (size < 2 * n) size *= 2; const H = new Int32Array(size).fill(-1);
    for (let v = 0; v < n; v++) { const x = bits[3 * v], y = bits[3 * v + 1], z = bits[3 * v + 2]; let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ h >>> 15) & size - 1; for (; ;) { const u = H[h]; if (u < 0) { H[h] = v; at[v] = v; break; } if (bits[3 * u] === x && bits[3 * u + 1] === y && bits[3 * u + 2] === z) { at[v] = u; break; } h = h + 1 & size - 1; } }
  }
  const p3 = 3 * from, n4 = 4 * from, u2 = 2 * from, { sqrt, abs, max, min } = Math;
  let area = 0, wide = 0; for (let t = 0; t < 3 * nt; t += 3) {      // how much of its picture lies on an inch
    const a = V[t], b = V[t + 1], c = V[t + 2], x = P[p3 + 3 * a], y = P[p3 + 3 * a + 1], z = P[p3 + 3 * a + 2], e = P[p3 + 3 * b] - x, f = P[p3 + 3 * b + 1] - y, g = P[p3 + 3 * b + 2] - z, h = P[p3 + 3 * c] - x, i = P[p3 + 3 * c + 1] - y, j = P[p3 + 3 * c + 2] - z;
    area += sqrt((f * j - g * i) ** 2 + (g * h - e * j) ** 2 + (e * i - f * h) ** 2); if (U) { const u = U[u2 + 2 * a], v = U[u2 + 2 * a + 1]; wide += abs((U[u2 + 2 * b] - u) * (U[u2 + 2 * c + 1] - v) - (U[u2 + 2 * b + 1] - v) * (U[u2 + 2 * c] - u)); }
  }
  const inch = wide > 1e-9 * area ? sqrt(area / wide) : 0, off = new Float32Array(n), odd = new Float32Array(n), first = new Int32Array(n + 1), touched = new Int32Array(n), look = new Uint8Array(n), stamp = new Int32Array(n), stamp2 = new Int32Array(n); let corners = new Int32Array(3 * nt), round = 0, mark = 0;
  const MOST = 40, W = new Int32Array(MOST), A = new Int32Array(MOST), B = new Int32Array(MOST), C = new Int32Array(MOST), ox = new Float64Array(MOST), oy = new Float64Array(MOST), oz = new Float64Array(MOST), L = new Int32Array(MOST), far = new Float64Array(MOST), wedge = new Int32Array(8), goal = new Int32Array(8), best = new Int32Array(8);
  /* the nearest point of triangle (a, b, c) to p: its three shares */
  let s0 = 0, s1 = 0, s2 = 0;
  const near = (px, py, pz, a, b, c) => {
    const ax = P[p3 + 3 * a], ay = P[p3 + 3 * a + 1], az = P[p3 + 3 * a + 2], bx = P[p3 + 3 * b] - ax, by = P[p3 + 3 * b + 1] - ay, bz = P[p3 + 3 * b + 2] - az, cx = P[p3 + 3 * c] - ax, cy = P[p3 + 3 * c + 1] - ay, cz = P[p3 + 3 * c + 2] - az, x = px - ax, y = py - ay, z = pz - az;
    const d1 = bx * x + by * y + bz * z, d2 = cx * x + cy * y + cz * z, bb = bx * bx + by * by + bz * bz, bc = bx * cx + by * cy + bz * cz, cc = cx * cx + cy * cy + cz * cz, D = bb * cc - bc * bc; let v = D > 0 ? (cc * d1 - bc * d2) / D : -1, w = D > 0 ? (bb * d2 - bc * d1) / D : -1;
    if (v < 0 || w < 0 || v + w > 1) {      // beside it: the nearest of its three edges
      const t1 = bb > 0 ? min(1, max(0, d1 / bb)) : 0, t2 = cc > 0 ? min(1, max(0, d2 / cc)) : 0, ex = cx - bx, ey = cy - by, ez = cz - bz, ee = ex * ex + ey * ey + ez * ez, t3 = ee > 0 ? min(1, max(0, ((x - bx) * ex + (y - by) * ey + (z - bz) * ez) / ee)) : 0;
      const q1 = (x - t1 * bx) ** 2 + (y - t1 * by) ** 2 + (z - t1 * bz) ** 2, q2 = (x - t2 * cx) ** 2 + (y - t2 * cy) ** 2 + (z - t2 * cz) ** 2, q3 = (x - bx - t3 * ex) ** 2 + (y - by - t3 * ey) ** 2 + (z - bz - t3 * ez) ** 2;
      if (q1 <= q2 && q1 <= q3) { v = t1; w = 0; } else if (q2 <= q3) { v = 0; w = t2; } else { v = 1 - t3; w = t3; }
    }
    s0 = 1 - v - w; s1 = v; s2 = w; return sqrt((x - v * bx - w * cx) ** 2 + (y - v * by - w * cy) ** 2 + (z - v * bz - w * cz) ** 2);
  };
  /* how far point p is from the straight line between two others */
  const beside = (p, a, b) => { const x = P[p3 + 3 * a], y = P[p3 + 3 * a + 1], z = P[p3 + 3 * a + 2], u = P[p3 + 3 * b] - x, v = P[p3 + 3 * b + 1] - y, w = P[p3 + 3 * b + 2] - z, X = P[p3 + 3 * p] - x, Y = P[p3 + 3 * p + 1] - y, Z = P[p3 + 3 * p + 2] - z, l = u * u + v * v + w * w, t = l > 0 ? min(1, max(0, (X * u + Y * v + Z * w) / l)) : 0; return sqrt((X - t * u) ** 2 + (Y - t * v) ** 2 + (Z - t * w) ** 2); };
  /* how far off is what corner w carries from what lies there now, against what is allowed */
  const differs = (w, a, b, c, limit, way) => {
    let m = 0, d; const i = n4 + 4 * w, j = n4 + 4 * a, k = n4 + 4 * b, l = n4 + 4 * c;
    for (let q = 0; q < 4; q++) { d = abs(s0 * T[j + q] + s1 * T[k + q] + s2 * T[l + q] - T[i + q]) / TINT; if (d > m) m = d; } for (let q = 0; q < 3; q++) { d = abs(s0 * S[j + q] + s1 * S[k + q] + s2 * S[l + q] - S[i + q]) / SOFT; if (d > m) m = d; }
    let x = s0 * N[j] + s1 * N[k] + s2 * N[l], y = s0 * N[j + 1] + s1 * N[k + 1] + s2 * N[l + 1], z = s0 * N[j + 2] + s1 * N[k + 2] + s2 * N[l + 2]; d = 1 / max(1, sqrt(x * x + y * y + z * z)); const X = N[i], Y = N[i + 1], Z = N[i + 2], D = 1 / max(1, sqrt(X * X + Y * Y + Z * Z)); x = x * d - X * D; y = y * d - Y * D; z = z * d - Z * D; d = sqrt(x * x + y * y + z * z) / way; if (d > m) m = d;
    if (inch) { const e = u2 + 2 * w, f = u2 + 2 * a, g = u2 + 2 * b, h = u2 + 2 * c; x = s0 * U[f] + s1 * U[g] + s2 * U[h] - U[e]; y = s0 * U[f + 1] + s1 * U[g + 1] + s2 * U[h + 1] - U[e + 1]; d = sqrt(x * x + y * y) * inch / limit; if (d > m) m = d; }
    if (R) { const e = u2 + 2 * w, f = u2 + 2 * a, g = u2 + 2 * b, h = u2 + 2 * c; for (let q = 0; q < 2; q++) { d = abs(s0 * R[f + q] + s1 * R[g + q] + s2 * R[h + q] - R[e + q]) / limit; if (d > m) m = d; } }
    return m;
  };
  /* what a point carries that lies between three corners, and how far apart two such points are */
  const X1 = new Float64Array(14), X2 = new Float64Array(14);
  const carry = (X, r0, a, r1, b, r2, c) => {
    const j = n4 + 4 * a, k = n4 + 4 * b, l = n4 + 4 * c, f = u2 + 2 * a, g = u2 + 2 * b, h = u2 + 2 * c; for (let q = 0; q < 4; q++) X[q] = r0 * T[j + q] + r1 * T[k + q] + r2 * T[l + q]; for (let q = 0; q < 3; q++) X[4 + q] = r0 * S[j + q] + r1 * S[k + q] + r2 * S[l + q];
    const x = r0 * N[j] + r1 * N[k] + r2 * N[l], y = r0 * N[j + 1] + r1 * N[k + 1] + r2 * N[l + 1], z = r0 * N[j + 2] + r1 * N[k + 2] + r2 * N[l + 2], d = 1 / max(1, sqrt(x * x + y * y + z * z)); X[7] = x * d; X[8] = y * d; X[9] = z * d;
    if (inch) { X[10] = r0 * U[f] + r1 * U[g] + r2 * U[h]; X[11] = r0 * U[f + 1] + r1 * U[g + 1] + r2 * U[h + 1]; } if (R) { X[12] = r0 * R[f] + r1 * R[g] + r2 * R[h]; X[13] = r0 * R[f + 1] + r1 * R[g + 1] + r2 * R[h + 1]; }
  };
  const apart = (limit, way) => {
    let m = 0; for (let q = 0; q < 4; q++) m = max(m, abs(X1[q] - X2[q]) / TINT); for (let q = 4; q < 7; q++) m = max(m, abs(X1[q] - X2[q]) / SOFT); m = max(m, sqrt((X1[7] - X2[7]) ** 2 + (X1[8] - X2[8]) ** 2 + (X1[9] - X2[9]) ** 2) / way);
    if (inch) m = max(m, sqrt((X1[10] - X2[10]) ** 2 + (X1[11] - X2[11]) ** 2) * inch / limit); return R ? max(m, abs(X1[12] - X2[12]) / limit, abs(X1[13] - X2[13]) / limit) : m;
  };
  /* the other way round: a new triangle, somewhere on it, against what lies there now. Without this the small shade beside a label would be drawn out over a long triangle */
  const smears = (k, i, g, r0, r1, r2, limit, way) => {
    const a = A[i], b = B[i], G = p3 + 3 * g, a3 = p3 + 3 * a, b3 = p3 + 3 * b, x = r0 * P[G] + r1 * P[a3] + r2 * P[b3], y = r0 * P[G + 1] + r1 * P[a3 + 1] + r2 * P[b3 + 1], z = r0 * P[G + 2] + r1 * P[a3 + 2] + r2 * P[b3 + 2]; let d = 1e9, o = 0, t0 = 0, t1 = 0, t2 = 0;
    for (let h = 0; h < k; h++) if (W[h] === W[i]) { const e = near(x, y, z, W[h], A[h], B[h]); if (e < d) { d = e; o = h; t0 = s0; t1 = s1; t2 = s2; } } if (d > limit) return true; carry(X1, r0, g, r1, a, r2, b); carry(X2, t0, W[o], t1, A[o], t2, B[o]); return apart(limit, way) > 1;
  };
  for (const limit of limits) {
    look.fill(1);
    for (let turns = 0; turns < 40; turns++) {
      round++; first.fill(0); for (let i = 0; i < 3 * nt; i++) first[at[V[i]] + 1]++; for (let i = 0; i < n; i++) first[i + 1] += first[i]; { const next = first.slice(0, n); for (let i = 0; i < 3 * nt; i++) corners[next[at[V[i]]]++] = i; }
      let gone = 0;
      for (let p = 0; p < n; p++) {
        const f0 = first[p], k = first[p + 1] - f0; if (!k || !look[p] || touched[p] === round) continue; if (k > MOST) { look[p] = 0; continue; }
        // what stands round it. Every triangle: this corner, then a, then b
        let free = true, wedges = 0, ends = 0, bad = false; mark++;
        for (let j = 0; j < k; j++) { const c = corners[f0 + j], t = c - c % 3, i = c % 3; C[j] = c; W[j] = V[c]; A[j] = V[t + (i + 1) % 3]; B[j] = V[t + (i + 2) % 3]; if (touched[at[A[j]]] === round || touched[at[B[j]]] === round) { free = false; break; } }
        if (!free) continue; look[p] = 0;
        for (let j = 0; j < k && !bad; j++) { let q = 0; while (q < wedges && wedge[q] !== W[j]) q++; if (q === wedges) { if (wedges === 8) bad = true; else wedge[wedges++] = W[j]; } }
        let m = 0, lines = 0; for (let j = 0; j < k && !bad; j++) {      // its neighbors: inside a surface each stands once as a and once as b; at its rim one does not
          const a = at[A[j]], b = at[B[j]]; if (a === p || b === p || a === b) { bad = true; break; } stamp[a] = stamp[b] = mark; let as = 0, bs = 0, ab = -1, ba = 0; for (let i = 0; i < k; i++) { if (at[A[i]] === a) as++; if (at[B[i]] === a) ab = i; if (at[B[i]] === b) bs++; if (at[A[i]] === b) ba++; }
          const line = ab < 0 || W[ab] !== W[j] || B[ab] !== A[j];      // the surface ends there, or it has an edge: the two triangles beside it have corners of their own
          if (as > 1 || bs > 1) bad = true; if (ab < 0) ends++; if (!ba) ends++; if (line) lines++; L[m++] = line ? ~a : a; if (!ba) { lines++; L[m++] = ~b; }      // ~ = along such a line
        }
        if (bad || ends && ends !== 2 || lines && lines !== 2) continue;      // where a line ends, or where more than one meet, the corner stays
        let one = -1, two = -1; for (let j = 0; j < m; j++) if (L[j] < 0) { if (one < 0) one = ~L[j]; else two = ~L[j]; }
        const px = P[p3 + 3 * p], py = P[p3 + 3 * p + 1], pz = P[p3 + 3 * p + 2];
        for (let j = 0; j < k; j++) { const a = p3 + 3 * A[j], b = p3 + 3 * B[j], x = P[a] - px, y = P[a + 1] - py, z = P[a + 2] - pz, u = P[b] - px, v = P[b + 1] - py, w = P[b + 2] - pz; ox[j] = y * w - z * v; oy[j] = z * u - x * w; oz[j] = x * v - y * u; }
        for (let j = 0; j < m; j++) { const q = L[j] < 0 ? ~L[j] : L[j]; far[j] = (P[p3 + 3 * q] - px) ** 2 + (P[p3 + 3 * q + 1] - py) ** 2 + (P[p3 + 3 * q + 2] - pz) ** 2; }
        for (let j = 1; j < m; j++) { const l = L[j], d = far[j]; let i = j - 1; for (; i >= 0 && far[i] > d; i--) { far[i + 1] = far[i]; L[i + 1] = L[i]; } far[i + 1] = d; L[i + 1] = l; }      // the nearest first
        let least = 1, to = -1, bestOff = 0; const aside = lines ? beside(p, one, two) * (ends ? 20 : 1) : 0; if (aside >= limit) continue;      // a slot stays round, a straight edge straight. And the rim of a sheet hardly moves at all: another one may join there
        for (let j = 0; j < m; j++) {
          if (lines && L[j] >= 0) continue; const q = L[j] < 0 ? ~L[j] : L[j]; let ok = true; goal.fill(-1);      // from a line only along it
          for (let i = 0; i < k && ok; i++) { const g = at[A[i]] === q ? A[i] : at[B[i]] === q ? B[i] : -1; if (g < 0) continue; let w = 0; while (wedge[w] !== W[i]) w++; if (goal[w] >= 0 && goal[w] !== g) ok = false; goal[w] = g; }
          for (let w = 0; w < wedges; w++) if (goal[w] < 0) ok = false; if (!ok) continue;      // along a sharp edge only along it, and never round a corner
          let both = 0; mark++; const m0 = mark - 1; for (let i = first[q]; i < first[q + 1]; i++) { const c = corners[i], t = c - c % 3, h = c % 3, a = at[V[t + (h + 1) % 3]], b = at[V[t + (h + 2) % 3]]; if (stamp[a] === m0 && stamp2[a] !== mark) { stamp2[a] = mark; both++; } if (stamp[b] === m0 && stamp2[b] !== mark) { stamp2[b] = mark; both++; } }
          for (let i = 0; i < k; i++) { stamp[at[A[i]]] = mark; stamp[at[B[i]]] = mark; } if (both !== (ends ? 1 : 2)) continue;      // or a fold would close on itself
          const qx = P[p3 + 3 * q], qy = P[p3 + 3 * q + 1], qz = P[p3 + 3 * q + 2]; let worst = 0, away = aside, long = far[j];
          for (let i = 0; i < k && ok; i++) { if (at[A[i]] === q || at[B[i]] === q) continue; const a = p3 + 3 * A[i], b = p3 + 3 * B[i], x = P[a] - qx, y = P[a + 1] - qy, z = P[a + 2] - qz, u = P[b] - qx, v = P[b + 1] - qy, w = P[b + 2] - qz, X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u, d = X * ox[i] + Y * oy[i] + Z * oz[i]; long = max(long, x * x + y * y + z * z, u * u + v * v + w * w); const l = (X * X + Y * Y + Z * Z) * (ox[i] * ox[i] + oy[i] * oy[i] + oz[i] * oz[i]); if (d <= 0 || d * d < .5 * l) ok = false; }      // none may turn over, or lean much another way
          const way = strict ? WAY / STRICT : WAY * max(1, SMALL * limit / sqrt(long));
          for (let w = 0; w < wedges && ok; w++) {
            let d = 1e9, a = 0, b = 0, r0 = 0, r1 = 0, r2 = 0, edge = false; const g = goal[w];
            for (let i = 0; i < k; i++) { if (W[i] !== wedge[w] || at[A[i]] === q || at[B[i]] === q) continue; const e = near(px, py, pz, g, A[i], B[i]); if (e < d) { d = e; a = A[i]; b = B[i]; r0 = s0; r1 = s1; r2 = s2; } }
            if (d > 1e8) for (let i = 0; i < k; i++) { if (W[i] !== wedge[w]) continue; const x = at[A[i]] === q ? B[i] : A[i], e = near(px, py, pz, g, x, x); if (e < d) { d = e; a = b = x; r0 = s0; r1 = s1; r2 = s2; edge = true; } }      // all its triangles go: what is left is an edge
            s0 = r0; s1 = r1; s2 = r2; if (ends) d *= 20;
            const o = sqrt(d * d + off[p] * off[p]), e = sqrt(differs(wedge[w], g, a, b, limit, way) ** 2 + odd[wedge[w]] ** 2); if (o > away) away = o; worst = max(worst, o / limit, e); if (worst >= least || edge && ends) ok = false;
          }
          for (let i = 0; i < k && ok; i++) { if (at[A[i]] === q || at[B[i]] === q) continue; let w = 0; while (wedge[w] !== W[i]) w++; const g = goal[w]; if (smears(k, i, g, .5, .5, 0, limit, way) || smears(k, i, g, .5, 0, .5, limit, way) || smears(k, i, g, 1 / 3, 1 / 3, 1 / 3, limit, way)) ok = false; }
          if (!ok) continue; least = worst; to = q; bestOff = away; for (let w = 0; w < wedges; w++) best[w] = goal[w]; if (worst < .15) break;
        }
        if (to < 0) continue; gone++;
        for (let i = 0; i < k; i++) { const c = C[i], t = c - c % 3; if (at[A[i]] === to || at[B[i]] === to) V[t] = -1; else { let w = 0; while (wedge[w] !== W[i]) w++; V[c] = best[w]; } const a = at[A[i]], b = at[B[i]]; touched[a] = touched[b] = round; look[a] = look[b] = 1; }
        touched[p] = round; off[to] = max(off[to], bestOff); for (let w = 0; w < wedges; w++) odd[best[w]] = max(odd[best[w]], least);
      }
      let k = 0; for (let t = 0; t < 3 * nt; t += 3) if (V[t] >= 0) { V[k] = V[t]; V[k + 1] = V[t + 1]; V[k + 2] = V[t + 2]; k += 3; } nt = k / 3; if (gone < 4 || gone < .002 * nt) break;
    }
    out.push(V.slice(0, 3 * nt));
  }
  return out;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data: { row, n, I, off, strict } }) => { const [J] = coarser(row, 0, n, I, 0, I.length, [off], strict); self.postMessage(J, [J.buffer]); };
