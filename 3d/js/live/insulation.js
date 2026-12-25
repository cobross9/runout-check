// The loose blown-in insulation round the deck: torn tufts of glass wool lying on each other in heaps, not a bumpy carpet.
// Sizes come from 3d/sheets/attic-floor.json (fg..., edge..., stray...): each number below carries its name from there.
import * as THREE from 'three';
import { Thing } from '../things.js';
import { Shape, clamp, deckBox, dice, hills, mix, picture, soft, tone } from './framing.js';

const SIZE = {
  fgSwellAcross: 20, fgSwellHigh: 1.3, fgMottleAcross: 7, fgMottleHigh: .5, fgClumpAcross: [1.8, 2.5, 3.2], fgHeapHigh: [.28, .44, .72],
  edgeRise: 1.4, edgeDip: -2.2, edgeSpill: [.5, 1.5, 3.5],
  strayTuftsPerFootNear: 6, strayNearTo: 4, strayTuftsPerFootFar: 1.5, strayFarTo: 11, strayAcross: [.5, .8, 1.5], strayOffFurnace: 12,
};

/* The pictures are ours, worked out fiber by fiber in Blender: white wool under soft light from above. The bed repeats every 6 inches. The other one holds
   12 torn tufts and 6 little loose ones, clear round them; OUTLINE tells where each one's middle lies in it and how far it reaches, ten ways round, in
   inches: the script that makes the pictures prints it. */
const BED = 6, ATLAS = [10, 7.5], OUTLINE = [
  [1.20, 6.24, 1.01, 1.00, .75, .82, 1.08, 1.08, 1.09, .89, .89, .89], [3.82, 6.27, .88, .72, .58, .66, .86, .89, .80, .38, .80, .82],
  [6.26, 6.34, .95, .92, .98, .88, .69, .92, 1.02, 1.02, .80, .74], [8.72, 6.18, .61, .70, .67, .68, .78, .70, .62, .61, .83, .77],
  [1.13, 3.96, .71, .71, .74, .72, .72, .76, .69, .69, .74, .77], [3.59, 3.60, .86, .73, .41, .64, .80, .81, .69, .49, .72, .68],
  [6.27, 3.60, .77, .76, .73, .69, .61, .70, .85, .74, .59, .67], [8.70, 3.63, .63, .53, .58, .64, .61, .50, .61, .59, .54, .55],
  [1.07, 1.31, .60, .51, .41, .44, .66, .52, .43, .51, .54, .50], [3.90, 1.29, .73, .50, .52, .57, .65, .74, .52, .51, .55, .72],
  [6.42, 1.10, .45, .47, .43, .68, .75, .49, .47, .41, .70, .73], [8.61, 1.27, .41, .41, .42, .45, .41, .39, .39, .42, .44, .41],
  [2.39, 4.97, .51, .62, .53, .44, .37, .61, .64, .61, .39, .39], [4.91, 4.79, .29, .58, .67, .63, .58, .41, .46, .56, .67, .67],
  [7.72, 5.03, .46, .62, .61, .48, .43, .65, .57, .52, .49, .46], [2.66, 2.44, .47, .46, .49, .41, .47, .48, .46, .47, .47, .46],
  [4.96, 2.37, .55, .52, .52, .55, .47, .47, .66, .68, .46, .56], [7.41, 2.35, .59, .43, .41, .48, .59, .63, .54, .36, .42, .59],
];
// torn ones on top; 3 came out square and is not used
const BIG = [0, 0, 1, 2, 2, 5], MIDDLE = [4, 5, 6, 7, 8, 9], WISPS = [9, 10, 11], LOOSE = [12, 13, 14, 15, 16, 17];
const load = async (name, size, color) => {
  const t = picture(await new THREE.TextureLoader().loadAsync(new URL(`../../surfaces/${name}.webp`, import.meta.url).href), true);
  t.repeat.set(1 / size[0], 1 / size[1]); if (!color) t.colorSpace = THREE.NoColorSpace; return t;
};
// without them the page still opens: only the bare bed of wool shows, in the shared surface's own look
const [bed, bedBumps, tufts, tuftBumps] = await Promise.all([
  load('wool-bed', [BED, BED], true), load('wool-bed-n', [BED, BED]), load('wool-tufts', ATLAS, true), load('wool-tufts-n', ATLAS),
]).catch(() => []);

/* very pale pink, as the app draws blown fiberglass; deeper down it only gets darker. For plain white wool make TIP '#f7f6f2' and DEEP '#c6c3bc' */
const TIP = tone('#fdf5f4'), DEEP = tone('#c9bdb8'), shade = (t, k = 1) => TIP.map((v, i) => mix(DEEP[i], v, t) * k);
const UP = 2;                                // light wanders on inside wool, so its sides are lit nearly like its top: the bigger this, the more so

/**
 * Dresses a mesh as wool. Some things of it the shared surfaces do not know yet, so they are added to this mesh's own two materials when it is first drawn:
 * its own bump picture; what is clear in its picture is not drawn; the lamp reaches round to its far side and leaves no gleam; and the attic's
 * own light comes in mostly from above, whichever way a bump looks: in loose wool it mixes, or its shaded parts would look like gravel.
 * From across the room the dark places between the fibers melt together, or they would look like pepper.
 */
function wear(mesh, color, bumps, cut = .4) {
  const facing = 'dot( geometryNormal, directLight.direction )', gleam = 'reflectedLight.directSpecular += irradiance * specularBRDF * ';
  const lamp = THREE.ShaderChunk.lights_physical_pars_fragment.replace(`dotNL = saturate( ${facing} );`, `dotNL = saturate( ( ${facing} + .5 ) / 1.5 );`)
    .replace(gleam + 'material.multiScatteringCompensation;', '');
  const sky = THREE.ShaderChunk.lights_fragment_maps
    .replace('getIBLIrradiance( geometryNormal )', 'getIBLIrradiance( normalize( geometryNormal + 1.6 * viewMatrix[ 1 ].xyz ) )');
  const changes = [
    ['#include <alphamap_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;'],
    ['#include <lights_physical_pars_fragment>', lamp],
    ['#include <lights_fragment_maps>', sky],
    ['void main() {', 'void main() {\nfloat afar = smoothstep(40., 190., length(vViewPosition));'],
    ['1. + uTone.w *', '1. + uTone.w * mix(1., .8, afar) *'],
    ['skyHere = min(baked, soft);', 'skyHere = mix(1., min(baked, soft), mix(.45, .4, afar));'],
  ];
  mesh.userData.picture = color;
  Object.defineProperty(mesh, 'castShadow', { get: () => false, set() {} });                    // light goes on through wool: it throws no hard shadows
  mesh.onBeforeRender = () => {
    const pair = mesh.userData.pair; if (!pair || pair.wool) return; pair.wool = true;
    for (const m of [pair.solid, pair.faded]) {
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.normalMap = bumps; m.normalScale.set(.8, .8); m.color.setRGB(1.18, 1.18, 1.18); m.alphaTest = cut; m.alphaToCoverage = !m.transparent;
      m.customProgramCacheKey = () => key() + 'wool';
      m.onBeforeCompile = (s, r) => {
        was(s, r); for (const [from, to] of changes) s.fragmentShader = s.fragmentShader.replace(from, () => to);
      };
      m.needsUpdate = true;
    }
  };
  return mesh;
}

export function insulation(world, L) {
  const F = L.floor, P = L.piece || { x: F.x, z: F.z }, D = deckBox(L), floor = world.by.floor || world.add(new Thing({ id: 'floor' }));
  const swell = hills(101), mottle = hills(102), edge = hills(103), d = dice(2024), pick = list => list[Math.floor(d() * list.length)];
  const mid = [(P.x[0] + P.x[1]) / 2, (P.z[0] + P.z[1]) / 2], half = [(P.x[1] - P.x[0]) / 2, (P.z[1] - P.z[0]) / 2];
  /* 1 = here the picture has faded into the page */
  const far = (x, z) => ((Math.abs(x - mid[0]) / half[0]) ** 4 + (Math.abs(z - mid[1]) / half[1]) ** 4) ** .25;
  /* how far from the deck, 0 = on it; and how far in on the deck, less than 0 = beside it */
  const off = (x, z) => Math.hypot(Math.max(D.x[0] - x, 0, x - D.x[1]), Math.max(D.z[0] - z, 0, z - D.z[1]));
  const inside = (x, z) => Math.min(x - D.x[0], D.x[1] - x, z - D.z[0], D.z[1] - z);
  /* the nearest place just beside the deck: there a tuft ends that is too low to lie over the edge */
  const beside = (x, z) => {
    const s = [x - D.x[0], D.x[1] - x, z - D.z[0], D.z[1] - z], k = s.indexOf(Math.min(...s)), gap = D.rim + .02;
    return k < 2 ? [k ? D.x[1] + gap : D.x[0] - gap, z] : [x, k < 3 ? D.z[0] - gap : D.z[1] + gap];
  };
  const under = (x, z, by = 1.2) => inside(x, z) > by;                                           // out of sight below the deck

  // ---------------------------------------------------------------------------------------------- how high it lies
  /* along the deck its top wavers: here a dip that shows the wood, there a little pile that lies over the edge. -1 lowest ... 1 highest */
  const waver = (x, z) => { const s = x + z * 1.3; return clamp(edge(s * .16, 3) * .95 + edge(s * .41, 9) * .5, -1, 1); };
  const level = (x, z) => {
    const q = 1.6 / SIZE.fgSwellAcross, m = 1.6 / SIZE.fgMottleAcross, e = waver(x, z), low = -.75;
    const field = F.insul + .5 * SIZE.fgSwellHigh * swell(x * q, z * q) + .5 * SIZE.fgMottleHigh * mottle(x * m, z * m);
    return mix(e > 0 ? low + e * SIZE.edgeRise : mix(low, SIZE.edgeDip, -e), field, soft(.5, 6, off(x, z)));
  };
  /* heaps: round lumps sunk into each other. The thin dark lines that wind through the wool are what is left between them */
  const cell = 2.45, known = new Map(), heap = (i, j) => {
    const k = i * 7919 + j * 104729, old = known.get(k); if (old) return old;
    const q = dice(k), a = q() * 3.14, x = (i + q.in(.05, .95)) * cell, z = (j + q.in(.05, .95)) * cell;
    const s = { x, z, r: q.mid(SIZE.fgClumpAcross) * .68, h: q.mid(SIZE.fgHeapHigh), long: q.in(.72, 1.35), c: Math.cos(a), n: Math.sin(a) };
    known.set(k, s); return s;
  };
  const clump = (x, z) => {
    let best = 0; const i = Math.floor(x / cell), j = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const s = heap(i + a, j + b), dx = x - s.x, dz = z - s.z, u = (dx * s.c + dz * s.n) / s.long, v = (dz * s.c - dx * s.n) * s.long;
      best = Math.max(best, s.h * (1 - (u * u + v * v) / (s.r * s.r)));
    }
    return best;
  };
  /* both worked out once, every .3 inches: the tufts ask for them a few hundred thousand times */
  const g = .3, W = Math.ceil((P.x[1] - P.x[0] + 6) / g), N = Math.ceil((P.z[1] - P.z[0] + 6) / g);
  const high = new Float32Array(W * N), deep = new Float32Array(W * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x = P.x[0] - 3 + i * g, z = P.z[0] - 3 + j * g; if (under(x, z, 5)) continue;
    // right beside the wood no tufts lie on the bed: there it comes up itself
    const wall = 1 - soft(0, 1.4, off(x, z)), c = Math.max(clump(x, z), .3 * wall);
    // a pile over the edge runs out on the deck
    deep[j * W + i] = c; high[j * W + i] = level(x, z) - .4 + .22 * wall + c - Math.max(0, inside(x, z)) * .95;
  }
  const at = (A, x, z) => {
    const u = clamp((x - P.x[0] + 3) / g, 0, W - 1.01), v = clamp((z - P.z[0] + 3) / g, 0, N - 1.01);
    const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * W + i;
    return (A[k] * (1 - p) + A[k + 1] * p) * (1 - q) + (A[k + W] * (1 - p) + A[k + W + 1] * p) * q;
  };
  const height = (x, z) => at(high, x, z), light = c => clamp(.1 + 2.1 * c, 0, 1);                 // c = how high in the heaps: the creases are dark
  const slope = (x, z, e = .45) => [(height(x - e, z) - height(x + e, z)) / (2 * e), (height(x, z - e) - height(x, z + e)) / (2 * e)];

  // ---------------------------------------------------------------------------------------------- the bed under the tufts
  const S = new Shape(), rows = (a, b, f) => { const out = []; for (let v = a; v < b; v += f(v)) out.push(v); out.push(b); return out; };
  const X = rows(P.x[0] - 1, P.x[1] + 1, () => 1.2), Z = rows(P.z[0] - 1, P.z[1] + 1, z => z > D.z[1] - 2 ? 1.05 : z < D.z[0] ? 1.8 : 1.4);
  const id = X.map(() => new Int32Array(Z.length).fill(-1)), point = (i, j) => {
    if (id[i][j] < 0) {
      const x = X[i], z = Z[j], [nx, nz] = slope(x, z), l = Math.hypot(nx, UP, nz), t = light(at(deep, x, z));
      id[i][j] = S.point(x, height(x, z), z, nx / l, UP / l, nz / l, x, -z, shade(t * .9), .4 + .6 * t);
    }
    return id[i][j];
  };
  for (let i = 1; i < X.length; i++) for (let j = 1; j < Z.length; j++) {
    const x = (X[i] + X[i - 1]) / 2, z = (Z[j] + Z[j - 1]) / 2;
    if (far(x, z) < 1.02 && !under(x, z)) S.quad(point(i - 1, j), point(i, j), point(i, j - 1), point(i - 1, j - 1));
  }
  /* a wall all round the cut, already the page's own color there: without it one looks in under the wool, at the bare ceiling */
  let was; for (let i = 0; i <= 240; i++) {
    const a = i / 240 * 6.28319, e = q => Math.sign(q) * Math.abs(q) ** .5;
    const x = mid[0] + half[0] * .985 * e(Math.cos(a)), z = mid[1] + half[1] * .985 * e(Math.sin(a));
    const now = [S.point(x, height(x, z) - .02, z, 0, 1, 0), S.point(x, F.drywall - 1, z, 0, 1, 0)];
    if (was) S.quad(was[0], now[0], now[1], was[1]); was = now;
  }

  // ---------------------------------------------------------------------------------------------- tufts
  const way = i => i / 10 * 6.28319;
  /**
   * One torn tuft: a soft rag over what lies below it, thicker in the middle, wearing its picture. k = which one, thick = how thick, lift = how far above the
   * wool, fine = more points, deck = it lies on the deck, that high above it. Its light comes half from its own shape, half as if it were level.
   */
  const tuft = (T, x, z, { k, size, thick = .2, lift = 0, fine = false, deck = null, bright = 1 }) => {
    const O = OUTLINE[k], a = d() * 6.28319, c = Math.cos(a) * size, s = Math.sin(a) * size, flip = d() < .5 ? -1 : 1;
    const tx = d.in(-.3, .3), tz = d.in(-.3, .3), own = d.in(.95, 1) * bright, reach = deck === null ? 1.04 : 1.25;
    const cut = new Set(), put = (u, v, h) => {
      const px = u * flip * c - v * s, pz = u * flip * s + v * c, l = Math.hypot(px, pz) + 1e-6, r = .5 * Math.min(1, l / (.8 * size));
      let X = x + px, Z = z + pz;
      if (deck !== null) return T.point(X, deck + h - Math.max(0, -inside(X, Z)) * .9, Z, px / l * r, 1, pz / l * r, O[0] + u, O[1] + v,
        shade(1, own), clamp(.5 + h * 2, 0, 1));
      /* where the wool beside the deck is as high as the deck, the tuft lies over the edge and on the boards; where it is lower, the tuft ends at the wood */
      const on = inside(X, Z) > 0, [bx, bz] = on ? beside(X, Z) : [X, Z], held = on && height(bx, bz) < -.1; if (held) { X = bx; Z = bz; }
      const [gx, gz] = slope(X, Z), nx = gx - tx + px / l * r, nz = gz - tz + pz / l * r, n = Math.hypot(nx, UP, nz);
      const t = light(at(deep, X, Z) + h * .5);
      // against the wood it lies down flat
      const o = off(X, Z), calm = held ? .1 : !on && o < 1 && height(...beside(X, Z)) < -.1 ? .1 + .9 * o : 1;
      let y = height(X, Z) + h * (.5 + .5 * calm) + (lift + px * tx + pz * tz) * calm;
      if (on && !held) y = Math.max(y, .02 + h * .7);
      else if (o < .4 && calm === 1) y = Math.max(y, Math.min(y + .3, .02 + h * .7 - 1.8 * o));    // and here it bends down round the edge
      const p = T.point(X, y, Z, nx / n, UP / n, nz / n, O[0] + u, O[1] + v, shade(t, own), .45 + .55 * t); if (held) cut.add(p); return p;
    };
    const low = deck === null ? [-.1, .08] : [.007, .022], top = put(0, 0, thick);
    const rim = O.slice(2).map((r, i) => put(Math.cos(way(i)) * r * reach, Math.sin(way(i)) * r * reach, d.in(...low)));
    // no part of it stands flat in the wood's face
    const tri = (a, b, c) => { if (cut.has(a) && cut.has(b) && cut.has(c)) return; if (flip > 0) T.tri(a, c, b); else T.tri(a, b, c); };
    if (!fine) { for (let i = 0; i < 10; i++) tri(top, rim[i], rim[(i + 1) % 10]); return; }
    const ring = [0, 1, 2, 3, 4].map(i => {
      const g = way(i * 2 + .5), r = (O[2 + i * 2] + O[3 + i * 2]) / 2 * .56; return put(Math.cos(g) * r, Math.sin(g) * r, thick * d.in(.6, 1));
    });
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5, a = rim[i * 2], b = rim[i * 2 + 1], c = rim[(i * 2 + 2) % 10];
      tri(top, ring[i], ring[j]); tri(ring[i], a, b); tri(ring[i], b, ring[j]); tri(ring[j], b, c);
    }
  };
  /* a wisp that sticks up, seen from both sides: it frays the outline when one looks along the wool. It is lit like the wool it stands in, or it would
     show as a card */
  const wisp = (T, x, z, size) => {
    const O = OUTLINE[pick(WISPS)], r = Math.max(...O.slice(2)), a = d() * 6.28319, c = Math.cos(a), s = Math.sin(a), lean = d.in(-.9, .9);
    const y = height(x, z), q = light(at(deep, x, z));
    const ids = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => {
      const up = (v + r * .3) * size, l = u * size;
      return T.point(x + l * c - up * lean * s, y + up, z + l * s + up * lean * c, .2 * c, 1, .2 * s, O[0] + u, O[1] + v, shade(q), .4 + .6 * q);
    });
    T.quad(...ids); T.quad(ids[1], ids[0], ids[3], ids[2]);
  };

  /* every heap wears a big tuft on top and smaller ones round its sides, each a little over the crease. Fewer where nobody comes near */
  const T = new Shape(), I = v => Math.floor(v / cell), front = z => z > D.z[1] - 14;
  /* a tuft beside the deck that lies too low to reach over it is moved out: about a quarter of it may be cut off at the wood, no more */
  const lay = (x, z, o) => {
    if (inside(x, z) > -.1 && height(...beside(x, z)) < -.1) return;                             // it would stick in the wood
    const by = Math.max(...OUTLINE[o.k].slice(2)) * o.size * .55 - off(x, z);
    if (by > 0 && height(x, z) < -.12) {
      x += x < D.x[0] ? -by : x > D.x[1] ? by : 0; z += z < D.z[0] ? -by : z > D.z[1] ? by : 0;
    }
    tuft(T, x, z, o);
  };
  for (let i = I(P.x[0]); i <= I(P.x[1]); i++) for (let j = I(P.z[0]); j <= I(P.z[1]); j++) {
    const h = heap(i, j), e = far(h.x, h.z), o = off(h.x, h.z); if (e > .97 || o < .2) continue;
    const near = front(h.z) && e < .9, fine = near && o < 13, sides = fine ? 4 : near ? 3 : e < .9 ? 1 : 0, a0 = d() * 6.28;
    for (let q = 0; q < sides; q++) {
      const a = a0 + (q + d.in(-.3, .3)) / sides * 6.28319, r = h.r * d.in(.5, .85), size = d.in(.8, 1.2) * (sides < 3 ? 1.35 : 1);
      lay(h.x + Math.cos(a) * r * h.long, h.z + Math.sin(a) * r / h.long,
        { k: pick(MIDDLE), size, thick: d.in(.1, .28), lift: d.in(-.06, .1), fine });
    }
    lay(h.x + d.in(-.25, .25), h.z + d.in(-.25, .25),
      { k: pick(BIG), size: h.r / 1.55 * d.in(.85, 1.15) * (near ? 1 : 1.15), thick: d.in(.14, .34), lift: d.in(0, .12), fine });
    if (near && o > 3 && d() < .55) wisp(T, h.x + d.in(-1, 1), h.z + d.in(-1, 1), d.in(.5, .95));
  }

  // ---------------------------------------------------------------------------------------------- what lies on the deck
  const V = new Shape(), ground = new Shape(), [x0, x1] = D.x, [z0, z1] = D.z;
  // its four sides: where each starts, the way it runs, the way in, how long
  const sides = [[x0, z1, 1, 0, 0, -1, x1 - x0], [x1, z0, 0, 1, -1, 0, z1 - z0], [x0, z0, 0, 1, 1, 0, z1 - z0], [x0, z0, 1, 0, 0, 1, x1 - x0]];
  const b = L.boxes, things = [b.pan, ...L.stand.map(f => ({ x: [f.x - 4.2, f.x + 4.2], z: f.z }))].filter(Boolean);
  const free = (x, z, r) => things.every(t => x < t.x[0] - r || x > t.x[1] + r || z < t.z[0] - r || z > t.z[1] + r)
    // nobody leaves wool where the burners draw air
    && !(x > b.unit.x[0] && x < b.unit.x[1] && z > b.unit.z[1] && z < b.unit.z[1] + SIZE.strayOffFurnace);
  /* the soft shade a tuft gives the wood right round it: without it, it would look like a bit of paper */
  let laid = 0; const settle = (x, z, across) => {
    if (inside(x, z) > across) floor.wood?.shade(x, z, across * 2, across * 1.9, 0, .1, { on: ground, n: 9, up: .003 + laid++ % 6 * .0004 });
  };
  /* a stray: one little tuft lying on the wood, a bigger one with a second or third that hang on to it */
  const drop = (x, z, across) => {
    if (!free(x, z, across * .6)) return; settle(x, z, across);
    for (let q = 0, n = across > .95 ? 3 : across > .5 ? 2 : 1; q < n; q++) {
      const k = pick(LOOSE), r = OUTLINE[k].slice(2).reduce((a, b) => a + b) / 10, w = across * (q ? d.in(.5, .75) : 1);
      const a = d() * 6.28319, o = q ? across * .34 : 0, look = { thick: w * d.in(.22, .34), bright: d.in(.93, 1), fine: true, deck: q * .004 };
      tuft(V, x + Math.cos(a) * o, z + Math.sin(a) * o, { k, size: w / 2 / r, ...look });
    }
  };
  for (const [sx, sz, ax, az, ix, iz, long] of sides) {
    const spot = (s, into) => [sx + ax * s + ix * into, sz + az * s + iz * into], feet = long / 12;
    // where the wool stands higher than the deck, single tufts lie farther in
    for (let s = 1; s < long - 1; s += d.in(.6, 1.2)) {
      const [x, z] = spot(s, 0), e = waver(x, z); if (e < .5) continue;
      const into = d.mid(SIZE.edgeSpill) * (e - .3) * 1.4 * (.3 + .7 * d()), [px, pz] = spot(s, into), size = d.in(.5, .95);
      if (!free(px, pz, 1)) continue; settle(px, pz, size * 1.5);
      tuft(V, px, pz, { k: pick(MIDDLE), size, thick: size * d.in(.25, .45), fine: true, deck: d.in(0, .03) });
    }
    for (let k = 0; k < feet * SIZE.strayTuftsPerFootNear; k++) {                                  // most of them fell there beside a pile
      const s = d.in(1, long - 1), [x, z] = spot(s, .25 + d() ** 1.7 * SIZE.strayNearTo);
      if (d() < .16 + .32 * waver(x, z)) drop(x, z, d.mid(SIZE.strayAcross) * d.in(.6, 1.15));
    }
    for (let k = 0; k < feet * SIZE.strayTuftsPerFootFar; k++) {
      const [x, z] = spot(d.in(2, long - 2), d.in(SIZE.strayNearTo, SIZE.strayFarTo)); if (d() < .6) drop(x, z, d.mid(SIZE.strayAcross) * d.in(.45, .8));
    }
  }

  /* where the wool ends at bare wood, small tufts lean against it all along: bed and tufts end there in straight cuts, but real wool ends in fibers.
     The lower part of each lies on the wool, the upper part stands against the wood */
  const lean = (s, [sx, sz, ax, az, ix, iz, long]) => {
    const O = OUTLINE[pick(LOOSE)], size = d.in(.95, 1.45), a = d() * 6.28319, c = Math.cos(a), n = Math.sin(a);
    const sunk = d.in(.05, .3), own = d.in(.93, 1), turned = az * ix - ax * iz < 0, put = (u, v, h) => {
      const l = clamp(s + (u * c - v * n) * size, .1, long - .1), up = (u * n + v * c) * size - sunk;
      const out = D.rim + .03 + h * .6 + (up > 0 ? up * .12 : -up), x = sx + ax * l - ix * out, z = sz + az * l - iz * out;
      const t = light(at(deep, x, z) + h * .5);
      return V.point(x, height(x, z) + .02 + h + Math.max(0, up), z, -ix * .4, 1, -iz * .4, O[0] + u, O[1] + v, shade(t, own), .4 + .5 * t);
    };
    const top = put(0, 0, d.in(.08, .18)), rim = O.slice(2).map((r, i) => put(Math.cos(way(i)) * r * 1.2, Math.sin(way(i)) * r * 1.2, 0));
    for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; V.tri(top, rim[turned ? j : i], rim[turned ? i : j]); }
  };
  for (const side of sides) for (let s = .7; s < side[6] - .7; s += side[5] > 0 ? d.in(1.3, 2.1) : d.in(.5, .95)) {        // fewer at the back
    if (height(...beside(side[0] + side[2] * s, side[1] + side[3] * s)) < -.12) lean(s, side);
  }

  if (!tuftBumps) { floor.add(S.mesh(), 'fluff'); return; }
  if (ground.k) floor.add(ground.mesh(), 'plywood');
  floor.add(wear(S.mesh(), bed, bedBumps), 'fluff'); floor.add(wear(T.mesh(), tufts, tuftBumps), 'fluff');
  floor.add(wear(V.mesh(), tufts, tuftBumps, .22), 'fluff');
}
