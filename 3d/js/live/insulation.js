// The loose blown-in insulation round the deck: a bed of torn glass wool whose shape and picture belong together, with loose tufts on it and on the boards.
// Sizes come from 3d/sheets/attic-floor.json (fg..., edge..., stray...): each number in SIZE carries its name from there.
import * as THREE from 'three';
import { Thing } from '../things.js';
import { Shape, clamp, deckBox, dice, hills, mix, picture, soft, tone } from './framing.js';
import { TUFTS } from './tufts.js';

const SIZE = {
  fgSwellAcross: 20, fgSwellHigh: 1.1, fgMottleAcross: 7, fgMottleHigh: .55, fgTuftAcross: [1, 1.6, 2.3], edgeRise: 1.4, edgeDip: -2.2,
  edgeSpill: [.5, 1.5, 3.5], edgePileLong: [6, 9, 13], edgePileGap: [2, 4, 6.5], edgeSingleEvery: [2, 5], edgeFootEvery: [.6, 1.3],
  strayTuftsPerFootNear: 6, strayNearTo: 4, strayTuftsPerFootFar: 1.5, strayFarTo: 11, strayAcross: [.5, .8, 1.5], strayOffFurnace: 12,
};

/* The pictures are ours, worked out fiber by fiber in Blender: white wool under soft light from above. The bed repeats every 10 inches; wool-bed-h tells how
   high it is there. The other one holds 12 torn tufts and 6 little loose ones, clear round them; tufts.js, made with it, has a light shape for each. */
const BED = 10, ATLAS = [10, 7.5], ROUND = [0, 1, 2, 3, 4, 5, 6, 7, 8], WISPS = [9, 10, 11], LOOSE = [12, 13, 14, 15, 16, 17], TAU = Math.PI * 2;
const SHAPES = TUFTS.map(({ at, rim, top, all, few }) => {
  // how near the rim a point is: 1 = where the picture's last fibers are
  const out = (u, v) => {
    const w = (Math.atan2(v, u) / TAU + 1) % 1 * 10, j = Math.floor(w) % 10; return Math.hypot(u, v) / mix(rim[j], rim[(j + 1) % 10], w % 1);
  };
  // points: the rim a little past those fibers, then the top, flatter toward the rim
  const P = [...rim.map((r, i) => [Math.cos(i / 10 * TAU) * r * 1.2, Math.sin(i / 10 * TAU) * r * 1.2, 0]),
    ...top.map(([u, v, h]) => [u, v, h * (1 - .75 * out(u, v) ** 3)])], N = P.map(() => [0, 0, 0]);
  const list = t => { const n = [...t].map(c => parseInt(c, 36)), l = []; for (let i = 0; i < n.length; i += 3) l.push(n.slice(i, i + 3)); return l; };
  const fine = list(all);
  for (const [a, b, c] of fine) {
    const [p, q, r] = [P[a], P[b], P[c]], u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const i of [a, b, c]) n.forEach((v, k) => { N[i][k] += v; });
  }
  /* which way each point faces: half as its triangles do, half like a round dome, or so few triangles would show as facets. The rim lies flat on what is
     below it: no cut line shows there */
  const facing = N.map((n, i) => {
    const [u, v] = P[i], q = out(u, v), l = Math.hypot(...n), k = Math.hypot(u, v) + 1e-6;
    const w = Math.max(0, q < .8 ? (q / .8) ** 1.5 : 1 - ((q - .8) / .4) ** 2) * .9, m = [u / k * w, v / k * w, 1], e = Math.hypot(...m);
    const o = n.map((v, a) => (i < 10 ? 0 : v / l) + m[a] / e), h = Math.hypot(...o); return o.map(v => v / h);
  });
  return { at, P, N: facing, fine, few: list(few), r: rim.reduce((a, b) => a + b) / 10 };
});

const where = name => new URL(`../../surfaces/${name}.webp`, import.meta.url).href;
const load = async (name, size, color) => {
  const t = picture(await new THREE.TextureLoader().loadAsync(where(name)), true); t.repeat.set(1 / size[0], 1 / size[1]);
  if (!color) t.colorSpace = THREE.NoColorSpace; return t;
};
const heights = async name => {                                                                  // gray = inches: black 1 under the middle, white 1 over it
  const i = await new THREE.ImageLoader().loadAsync(where(name)), c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, i.width, i.height).data;
  return { n: i.width, h: Float32Array.from({ length: i.width * i.height }, (_, k) => a[k * 4] / 127.5 - 1) };
};
// without them the page still opens: only a bare bed of wool shows, in the shared surface's own look
const [bed, bedBumps, tufts, tuftBumps, bedHigh] = await Promise.all([
  load('wool-bed', [BED, BED], true), load('wool-bed-n', [BED, BED]), load('wool-tufts', ATLAS, true), load('wool-tufts-n', ATLAS), heights('wool-bed-h'),
]).catch(() => []);

/* the app's own colors for each kind (INSUL): the lightest of its three on top, the darkest down in the gaps */
const COLORS = { fg: ['#f6e8e7', '#ead3d3', '#cfa7aa'], cell: ['#d9d5cd', '#c4beb3', '#a39b8f'], batt: ['#f3dca5', '#e2c685', '#c6a45e'] };

/**
 * Dresses a mesh as wool. Some things of it the shared surfaces do not know, so they are added to this mesh's own two materials when it is first drawn:
 * - its own bump picture; what is clear in its picture is not drawn, and toward its outline a tuft (fray) goes thin: there one looks along its loose fibers.
 *   Partly covered points of the screen make that soft: a hard outline looks like torn paper.
 * - the lamp reaches round to its far side and leaves no gleam: light goes on through wool.
 * - the attic's own light comes in mostly from above, whichever way a bump looks: in loose wool it mixes, or its shaded parts would look like gravel.
 * - the less of the lamp gets there, the softer its picture: only the lamp draws single fibers.
 */
function wear(mesh, color, bumps, fray) {
  const facing = 'dot( geometryNormal, directLight.direction )', up = 'viewMatrix[ 1 ].xyz', MIDDLE = '.68';   // the usual brightness of both pictures
  const lamp = THREE.ShaderChunk.lights_physical_pars_fragment
    .replace(`dotNL = saturate( ${facing} );`, `dotNL = saturate( ( dot( normalize( geometryNormal + .35 * ${up} ), directLight.direction ) + .6 ) / 1.6 );`)
    .replace('reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;', '');
  const sky = THREE.ShaderChunk.lights_fragment_maps
    .replace('getIBLIrradiance( geometryNormal )', `getIBLIrradiance( normalize( normalize( vNormal ) + .25 * geometryNormal + 4. * ${up} ) )`);
  const thin = `diffuseColor.a *= texture2D(map, vMapUv).a;
  {
    vec3 eye = normalize(vViewPosition), flat_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    float along = min(abs(dot(normalize(vNormal), eye)), abs(dot(flat_, eye)) + .1), fiber = .5 + 4. * (texture2D(map, vMapUv).g - texture2D(map, vMapUv, 2.).g);
    float wide = .4 * min(1., 1.6 * abs(dot(eye, ${up})));                       // for an eye low over the floor a tuft's top is no outline yet
    diffuseColor.a *= smoothstep(-.3, .3, along - wide * (1. - clamp(fiber, 0., 1.)));
  }`;
  const changes = [
    ...fray ? [['#include <alphamap_fragment>', thin],
      ['#include <alphatest_fragment>', 'diffuseColor.a = smoothstep(.05, .95, diffuseColor.a); if (diffuseColor.a < .1) discard;']] : [],
    ['#include <lights_physical_pars_fragment>', lamp],
    ['#include <lights_fragment_maps>', sky],
    // own = how bright its picture is here by its middle, even = the same with half of its fine fibers left out, more = how much more contrast it gets
    ['void main() {', 'void main() {\n  float afar = smoothstep(40., 190., length(vViewPosition)), own = 1., even = 1., more = 0., open = 1.;'],
    ['1. + uTone.w *', '1. + uTone.w * mix(1., .8, afar) *'],
    ['#include <color_fragment>', `{
    own = max(.06, dot(texture2D(map, vMapUv).rgb, vec3(.3333))) / ${MIDDLE}; more = .35 * (1. - .5 * afar);
    even = pow(own, .6) * pow(max(.06, dot(texture2D(map, vMapUv, 2.5).rgb, vec3(.3333))) / ${MIDDLE}, .4); diffuseColor.rgb *= pow(own, more);
  }
#include <color_fragment>`],
    ['uDusty * uSurface.x', '0.'],                                                              // dust sinks into it
    ['skyHere = min(baked, soft);', 'open = min(baked, soft); skyHere = mix(1., open, .3);'],
    // and white wool evens out the lamp's warm color. sky_ = how much of the attic's light the shared surface gives, one number instead of three:
    // it has a lower limit for each color, and where only one of them is reached, flat patches with sharp outlines would show
    ['vec3 totalDiffuse =', `float lamp_ = dot(reflectedLight.directDiffuse, vec3(.333)) / max(1e-4, dot(diffuseColor.rgb, vec3(.333)));
  float lit_ = smoothstep(.08, .6, lamp_), calm = -.7 * (1. + more), sky_ = reflectedLight.indirectDiffuse.g / max(1e-4, diffuseColor.g);
  sky_ *= mix(.8, 1.04, smoothstep(.55, .98, dot(normalize(normal), ${up})));                // it comes from above: a lump's sides get less of it
  // with all of it added to the lamp's light the hollows go pale, and wool looks like plaster
  reflectedLight.indirectDiffuse = diffuseColor.rgb * sky_ * vec3(1.04, 1.02, .94) * pow(even, calm) * mix(1., .55, lit_);
  reflectedLight.directDiffuse *= vec3(1., 1.045, 1.11) * mix(1., open, .15) * pow(even, calm * (1. - lit_));
  vec3 totalDiffuse =`],
  ];
  mesh.userData.picture = color; mesh.userData.cutout = fray;
  Object.defineProperty(mesh, 'castShadow', { get: () => false, set() {} });                    // it throws no hard shadows either
  mesh.onBeforeRender = () => {
    const pair = mesh.userData.pair; if (!pair || pair.wool) return; pair.wool = true;
    for (const m of [pair.solid, pair.faded]) {
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.normalMap = bumps; m.normalScale.setScalar(.55); m.color.setScalar(1); m.alphaToCoverage = fray && !m.transparent;
      m.customProgramCacheKey = () => key() + 'wool' + fray;
      m.onBeforeCompile = (s, r) => {
        was(s, r); for (const [from, to] of changes) {
          if (!s.fragmentShader.includes(from)) throw new Error('wool: no ' + from); s.fragmentShader = s.fragmentShader.replaceAll(from, () => to);
        }
      };
      m.needsUpdate = true;
    }
  };
  return mesh;
}

export function insulation(world, L, app) {
  const F = L.floor, P = L.piece || { x: F.x, z: F.z }, D = deckBox(L), floor = world.by.floor || world.add(new Thing({ id: 'floor' }));
  const kind = app?.atticView?.().ins ?? 'fg'; if (kind === 'none') return;
  const [top, , low] = app?.INSUL?.[kind]?.c || COLORS[kind] || COLORS.fg, TIP = tone(top), deep = tone(low);
  const gray = .2126 * deep[0] + .7152 * deep[1] + .0722 * deep[2];
  const shade = (t, k = 1) => TIP.map((v, i) => mix(mix(deep[i], gray, .5), v, .55 + .45 * t) * k);      // half as strong a color as on the app's flat drawing
  const swell = hills(101), mottle = hills(102), edge = hills(103), bendX = hills(104), bendZ = hills(105);
  const d = dice(2024), pick = list => list[Math.floor(d() * list.length)];
  const mid = [(P.x[0] + P.x[1]) / 2, (P.z[0] + P.z[1]) / 2], half = [(P.x[1] - P.x[0]) / 2, (P.z[1] - P.z[0]) / 2];
  /* 1 = here the picture has faded into the page */
  const far = (x, z) => ((Math.abs(x - mid[0]) / half[0]) ** 4 + (Math.abs(z - mid[1]) / half[1]) ** 4) ** .25;

  // ---------------------------------------------------------------------------------------------- the deck's edge
  /* its outline as one line: t = inches along it, from the near left corner along the front and on round. out = how far outside it, below 0 = in over it */
  const [x0, x1] = D.x, [z0, z1] = D.z, wide = x1 - x0, long = z1 - z0, ALL = 2 * (wide + long), CORNERS = [0, wide, wide + long, 2 * wide + long, ALL];
  const by = (x, z) => {
    const cx = clamp(x, x0, x1), cz = clamp(z, z0, z1), s = [z1 - z, x1 - x, z - z0, x - x0], inside = cx === x && cz === z;
    const k = inside ? s.indexOf(Math.min(...s)) : z > z1 ? 0 : z < z0 ? 2 : x > x1 ? 1 : 3;
    return [k === 0 ? cx - x0 : k === 1 ? wide + z1 - cz : k === 2 ? wide + long + x1 - cx : 2 * wide + long + cz - z0,
      inside ? -s[k] : Math.hypot(x - cx, z - cz)];
  };
  const spot = (t, into) => {                                                                    // the place t along it and so far in over the deck
    t = (t + ALL) % ALL; const a = t - wide, b = a - long, c = b - wide;
    return a < 0 ? [x0 + t, z1 - into] : b < 0 ? [x1 - into, z1 - a] : c < 0 ? [x1 - b, z0 + into] : [x0 + into, z0 + c];
  };
  /* here a pile of wool lies over the edge, there it dips and shows the wood: rise = how high it stands there, reach = how far it lies in over the boards */
  const N4 = Math.ceil(ALL * 4), rise = new Float32Array(N4), reach = new Float32Array(N4), piles = [];
  for (let t = d.in(1, 5); t < ALL - 5;) {
    const l = Math.min(d.mid(SIZE.edgePileLong), ALL - t);
    piles.push({ at: t + l / 2, half: l / 2, high: d.in(.18, .64) * SIZE.edgeRise, into: d.mid(SIZE.edgeSpill), skew: d.in(-.3, .3) });
    t += l + d.mid(SIZE.edgePileGap);
  }
  for (let i = 0; i < N4; i++) {
    const t = i / 4, w = .5 + .5 * edge(t * .21, 3), dark = t > wide && t < 2 * wide + long;       // away from the lamp it dips less: the wood is in the dark there
    let y = mix(-.45, SIZE.edgeDip * (dark ? .4 : .77), w * w), r = 0;
    for (const p of piles) {
      const u = (t - p.at) / p.half, q = 1 - Math.abs(u); if (q <= 0) continue; const k = soft(0, .62, q * (1 + p.skew * u));
      y = mix(y, p.high * (1 + .25 * edge(t * .5, 20)), k); r = p.into * Math.sqrt(q) * (1 + .3 * edge(t * .9, 31));
    }
    y = Math.max(y, -.35 - 3 * soft(2, 5, Math.min(...CORNERS.map(c => Math.abs(t - c)))));      // the corners of the frame below stay under it
    rise[i] = y; reach[i] = y > .04 ? Math.max(.1, r) : 0;
  }
  const slot = t => Math.min(N4 - 1, Math.floor(t * 4));

  // ---------------------------------------------------------------------------------------------- how high it lies
  const calmer = (x, z) => 1 - .9 * soft(.76, .97, far(x, z));        // toward the faded rim it goes smooth: no dark shapes stand there
  /* the middling top of the wool */
  const level = (x, z) => {
    const [t, out] = by(x, z), k = slot(t), y = rise[k];
    if (out <= 0) return Math.max(reach[k] ? y * (1 - (-out / reach[k]) ** 1.6) - .02 : -9, Math.min(y, -.1) + .3 * out);
    const q = 1.6 / SIZE.fgSwellAcross, m = 1.6 / SIZE.fgMottleAcross, c = calmer(x, z);
    return mix(y, F.insul + c * (.5 * SIZE.fgSwellHigh * swell(x * q, z * q) + .5 * SIZE.fgMottleHigh * mottle(x * m, z * m)), soft(.3, 6, out));
  };
  /* worked out once, every .3 inches: they are asked for many thousand times. mean = that top, U and V = where in the bed's picture one is: that is laid a
     little crooked, so that nothing in it comes back in rows */
  const g = .3, W = Math.ceil((P.x[1] - P.x[0] + 12) / g), N = Math.ceil((P.z[1] - P.z[0] + 12) / g), [mean, U, V] = [0, 1, 2].map(() => new Float32Array(W * N));
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x = P.x[0] - 6 + i * g, z = P.z[0] - 6 + j * g, k = j * W + i; if (Math.min(x - x0, x1 - x, z - z0, z1 - z) > 6) continue;
    mean[k] = level(x, z); U[k] = x + 2.6 * bendX(x * .05, z * .05) + .9 * bendX(x * .13 + 9, z * .13);
    V[k] = -z + 2.6 * bendZ(x * .05, z * .05) + .9 * bendZ(x * .13, z * .13 + 9);
  }
  const at = (A, x, z) => {
    const u = clamp((x - P.x[0] + 6) / g, 0, W - 1.01), v = clamp((z - P.z[0] + 6) / g, 0, N - 1.01);
    const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * W + i;
    return (A[k] * (1 - p) + A[k + 1] * p) * (1 - q) + (A[k + W] * (1 - p) + A[k + W + 1] * p) * q;
  };
  /* the bed picture's own height there */
  const H = bedHigh || { n: 1, h: [0] }, wrap = v => (v % 1 + 1) % 1, cell = (i, j) => H.h[(j % H.n) * H.n + i % H.n];
  const lumps = (u, v) => {
    const a = wrap(u / BED) * H.n - .5 + H.n, b = (1 - wrap(v / BED)) * H.n - .5 + H.n, i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j;
    return (cell(i, j) * (1 - p) + cell(i + 1, j) * p) * (1 - q) + (cell(i, j + 1) * (1 - p) + cell(i + 1, j + 1) * p) * q;
  };
  const height = (x, z) => {
    const l = lumps(at(U, x, z), at(V, x, z)); return at(mean, x, z) + (l < 0 ? .71 : .95) * l * calmer(x, z);     // not so deep as high: light gets into a pit
  };
  const slope = (f, x, z, e) => [(f(x + e, z) - f(x - e, z)) / (2 * e), (f(x, z + e) - f(x, z - e)) / (2 * e)], flat = (x, z) => at(mean, x, z);
  /* how much of the light gets there: all of it on top, little of it an inch down between the lumps */
  const light = (x, y, z) => soft(-.95, .1, y - at(mean, x, z));

  // ---------------------------------------------------------------------------------------------- the bed: rows of points, close where eyes come close
  const S = new Shape(), face = D.rim + .02, HIDE = 4.2;                                         // farther in over the deck than HIDE there is no wool
  const apart = (x, z) => {
    const e = far(x, z), out = by(x, z)[1]; if (e > .95) return 3; if (e > .86) return 2;
    const near = z > z1 - 5 && z < z1 + 15 && x > x0 - 9 && x < x1 + 9 ? .38 : z > z0 - 2 && out < 8 ? .6 : 9;
    return Math.min(near, out < 3 ? .6 : 9, e > .76 ? 1.25 : .95);
  };
  const step = z => { const e = Math.abs(z - mid[1]) / half[1]; return e > .9 ? 3 : e > .84 ? 1.8 : z > z1 - 5 && z < z1 + 15 ? .4 : z > z0 - 3 ? .62 : 1; };
  // always a row close outside the wood's faces and one inside: there the wool runs into the wood, and no slit is left between them
  const mark = (list, lines, room) => [...list.filter(v => lines.every(l => Math.abs(v - l) > room)), ...lines].sort((p, q) => p - q);
  const reaches = z => { const e = Math.min(1.03, Math.abs(z - mid[1]) / half[1]); return half[0] * Math.max(0, 1.03 ** 4 - e ** 4) ** .25; };
  const Z = []; for (let z = mid[1] - half[1] * 1.028; z < mid[1] + half[1] * 1.028; z += step(z)) Z.push(z); Z.push(mid[1] + half[1] * 1.028);
  const rows = mark(Z, [z0 - face, z0 + .3, z1 - .3, z1 + face], .24).map(z => {
    const R = reaches(z), a = mid[0] - R, b = mid[0] + R, over = z > z0 && z < z1, X = [];
    for (let x = a; x < b; x += apart(x, z) * d.in(.85, 1.15)) X.push(x); if (b - X[X.length - 1] < .3) X.pop(); X.push(b);
    const list = mark(X, [x0 - face, x0 + .3, x1 - .3, x1 + face].filter(l => over && l > a && l < b), .2);
    return list.filter(x => Math.min(x - x0, x1 - x, z - z0, z1 - z) < HIDE).map(x => {
      const fixed = Math.abs(z - z0 + face) < .01 || Math.abs(z - z1 - face) < .01 || x === a || x === b, Zz = fixed ? z : z + apart(x, z) * d.in(-.22, .22);
      const y = height(x, Zz), [gx, gz] = slope(height, x, Zz, .22), l = Math.hypot(gx, 1, gz), t = light(x, y, Zz);
      return { x, z: Zz, y, id: S.point(x, y, Zz, -gx / l, 1 / l, -gz / l, at(U, x, Zz), at(V, x, Zz), shade(t), .4 + .6 * t) };
    });
  });
  const under = p => p.y < -.04 && Math.min(p.x - x0, x1 - p.x, p.z - z0, z1 - p.z) > .05;       // inside the wood
  const tri = (a, b, c) => {
    if (under(a) && under(b) && under(c)) return; if (Math.max(a.x, b.x, c.x) - Math.min(a.x, b.x, c.x) > 70) return;      // not across the deck
    S.tri(a.id, b.id, c.id);
  };
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j]; let i = 0, k = 0;
    while (i < a.length - 1 || k < b.length - 1) {
      if (k >= b.length - 1 || i < a.length - 1 && a[i + 1].x < b[k + 1].x) { tri(a[i], b[k], a[i + 1]); i++; } else { tri(a[i], b[k], b[k + 1]); k++; }
    }
  }
  /* under its outer rim a wall down to the ceiling, already the page's own color there: without it one would look in under the wool */
  const wall = (a, b) => { const [p, q] = [a, b].map(v => S.point(v.x, F.drywall - 1, v.z, 0, 1, 0)); S.quad(a.id, b.id, q, p); S.quad(b.id, a.id, p, q); };
  const last = rows[rows.length - 1], end = r => r[r.length - 1];
  for (let j = 1; j < rows.length; j++) { wall(rows[j - 1][0], rows[j][0]); wall(end(rows[j]), end(rows[j - 1])); }
  for (let i = 1; i < rows[0].length; i++) wall(rows[0][i], rows[0][i - 1]); for (let i = 1; i < last.length; i++) wall(last[i - 1], last[i]);

  /* its shade on the boards. The lamp (js/light.js) hangs to the left and in front: for each inch up, its light has come .68 inches from the left and 1.06
     from the front */
  const used = floor.wood?.used, SUN = [-.68, 1.06], UP = [.12, .3, .55, .9, 1.35], [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const shaded = (u, v, X, Z) => at(mean, X + SUN[0] * .6, Z + SUN[1] * .6) < -2 ? 0        // no wool near
    : UP.reduce((m, h) => Math.max(m, soft(-.12, .3, height(X + SUN[0] * h, Z + SUN[1] * h) - h) * (1 - .3 * h)), 0);
  if (used) for (const [x, z, l, w] of [[mx, z1 - 2.5, wide, 5], [mx, z0 + 2.5, wide, 5], [x0 + 2.5, mz, 5, long - 10], [x1 - 2.5, mz, 5, long - 10]]) {
    used.draw(x, z, l, w, 0, [0, 0, .9, 0], shaded);
  }

  // ---------------------------------------------------------------------------------------------- tufts on it
  const T = new Shape(), G = 2.8, near = new Map(), cellOf = (x, z) => Math.floor(x / G) * 4096 + Math.floor(z / G);
  const crowded = (x, z, r, room) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of near.get(cellOf(x + a * G, z + b * G)) || []) {
      if (Math.hypot(p.x - x, p.z - z) < room * (p.r + r)) return true;
    }
    return false;
  };
  const keep = p => { const k = cellOf(p.x, p.z); if (!near.has(k)) near.set(k, []); near.get(k).push(p); };
  const ground = (x, z) => { const y = height(x, z); return by(x, z)[1] < D.rim ? Math.max(y, 0) : y; };      // the boards count too
  /**
   * One tuft of the picture on a light shape of its own, its rim lying on what is below. k = which tuft, r = half as wide, high = how much of its own height,
   * tilt = [along x, along z], fine = all its points, not just four. deck = it lies on the boards.
   */
  const puff = (x, z, { k, r, high = .85, tilt = [0, 0], fine = true, deck = false }) => {
    const K = SHAPES[k], size = r / K.r, a = d() * TAU, c = Math.cos(a), s = Math.sin(a), flip = d() < .5 ? -1 : 1, own = d.in(.94, 1);
    const [sx, sz] = deck ? [0, 0] : slope(flat, x, z, r), gx = sx + tilt[0], gz = sz + tilt[1], ids = [], foot = deck ? 0 : ground(x, z);
    const put = i => {
      const [u, v, h] = K.P[i], [nu, nv, nh] = K.N[i], px = (u * flip * c - v * s) * size, pz = (u * flip * s + v * c) * size, X = x + px, Z = z + pz;
      const below = ground(X, Z), rim = deck && by(X, Z)[1] > D.rim ? Math.max(below, -.12 * r) : below;      // out over the wood's edge it does not hang down
      const Y = i < 10 ? rim + .035 : Math.max(below + .05, foot + px * gx + pz * gz + h * size * high - .06);
      const up = nh / high, nx = nu * flip * c - nv * s - gx * up, nz = nu * flip * s + nv * c - gz * up, n = Math.hypot(nx, up, nz);
      const q = deck ? clamp(.35 + h, 0, 1) : light(X, Y, Z);
      return T.point(X, Y, Z, nx / n, up / n, nz / n, K.at[0] + u, K.at[1] + v, shade(q, own), .4 + .6 * q);
    };
    for (const [p, q, w] of fine ? K.fine : K.few) { const [e, f, g] = [p, q, w].map(i => ids[i] ??= put(i)); if (flip > 0) T.tri(e, g, f); else T.tri(e, f, g); }
  };
  /* a tuft of the picture that fits: neither blown up nor shrunk much, so that fibers are as thick everywhere */
  const fits = (r, list = r < .45 ? [...LOOSE, 7, 8] : ROUND) => {
    const ok = list.filter(k => r / SHAPES[k].r < 1.3 && r / SHAPES[k].r > .68);
    return ok.length ? pick(ok) : list.reduce((a, b) => Math.abs(SHAPES[a].r - r) < Math.abs(SHAPES[b].r - r) ? a : b);
  };
  /* how near an eye comes: 2 along the deck's front and its front corners, 1 beside and behind the deck, 0 farther off */
  const seen = (z, out) => z > z1 - 8 ? out < 15 ? 2 : 1 : z > z0 - 4 ? out < 9 ? 2 : 1 : out < 9 ? 1 : 0;
  const lay = (tries, sizes, room) => {
    for (let i = 0; i < tries; i++) {
      const x = d.in(P.x[0], P.x[1]), z = d.in(P.z[0], P.z[1]), e = far(x, z); if (e > .86) continue;
      const [t, out] = by(x, z); if (out < 0 && -out > reach[slot(t)] * .85) continue;
      const q = seen(z, out), size = sizes[q]; if (!size) continue;
      const less = 1 - .45 * soft(.7, .86, e), r = d.mid(size) * less; if (crowded(x, z, r, room)) continue;
      if (out > 0 && out < r * 1.2 && rise[slot(t)] < -.12) continue;                            // it would stick in the wood
      puff(x, z, { k: fits(r), r, high: d.in(.75, 1.15) * less, tilt: [d.in(-.2, .2), d.in(-.2, .2)], fine: q === 2 ? r > .45 : q && r > 1 }); keep({ x, z, r });
    }
  };
  const [, usual, most] = SIZE.fgTuftAcross.map(v => v / 2);          // half as wide; a tuft half hidden in the bed is bigger than it looks
  lay(9000, [[usual, 1.3 * usual, 1.22 * most], [.8 * usual, 1.12 * usual, 1.09 * most], [.62 * usual, usual, most]], .95);
  lay(6000, [null, [.5 * usual, .69 * usual, .94 * usual], [.38 * usual, .56 * usual, .78 * usual]], .81);

  // ---------------------------------------------------------------------------------------------- what lies on the deck
  const b = L.boxes, things = [b.pan, ...L.stand.map(f => ({ x: [f.x - 4.2, f.x + 4.2], z: f.z }))].filter(Boolean);
  const free = (x, z, r) => things.every(t => x < t.x[0] - r || x > t.x[1] + r || z < t.z[0] - r || z > t.z[1] + r)
    // nobody leaves wool where the burners draw air
    && !(x > b.unit.x[0] && x < b.unit.x[1] && z > b.unit.z[1] && z < b.unit.z[1] + SIZE.strayOffFurnace);
  /* a tuft on the boards, with its shade: close round it, and on the side away from the lamp */
  const drop = (x, z, r, o) => {
    floor.wood?.shade(x - SUN[0] * r * .55, z - SUN[1] * r * .55, r * 3.1, r * 3, 0, .2); floor.wood?.shade(x, z, r * 3, r * 3, 0, .45);
    puff(x, z, { r, deck: true, ...o });
  };
  /* single tufts over the edge between the piles: they lie on the boards and stick out over the wood's edge */
  for (let t = 1; t < ALL; t += d.in(...SIZE.edgeSingleEvery)) {
    const k = slot(t), r = d.in(.32, .85); if (reach[k] > 1.2 && d() < .6) continue;
    const [x, z] = spot(t, reach[k] * .8 + r * d.in(-.1, .55)), kind = d() < .7 ? ROUND : WISPS;
    if (free(x, z, 1)) drop(x, z, r, { k: fits(r, kind), high: d.in(.7, 1.1), fine: r > .5 });
  }
  /* a pile does not end in a line: little tufts lie all along its foot */
  for (let t = 0; t < ALL; t += d.in(...SIZE.edgeFootEvery)) {
    const k = slot(t), r = d.in(.2, .58); if (reach[k] < .4) continue;
    const [x, z] = spot(t + d.in(-.2, .2), reach[k] * .93 + d.in(-.3, .1) * r);
    if (free(x, z, .5)) drop(x, z, r, { k: fits(r), high: d.in(.8, 1.15), fine: r > .3 });
  }
  /* strays farther in: one little tuft, a bigger one with a second or third that hang on to it */
  const stray = (x, z, across, fine) => {
    if (!free(x, z, across * .6)) return;
    for (let q = 0, n = across > .95 ? 3 : across > .55 ? 2 : 1; q < n; q++) {
      const r = across / 2 * (q ? d.in(.5, .75) : 1), a = d() * TAU, o = q ? across * .34 : 0;
      drop(x + Math.cos(a) * o, z + Math.sin(a) * o, r, { k: fits(r, LOOSE), high: d.in(.8, 1.1), fine: fine && r > .3 });
    }
  };
  for (let k = 0; k < ALL / 12 * SIZE.strayTuftsPerFootNear; k++) {                              // most of them fell there beside a pile
    const t = d() * ALL, q = slot(t), [x, z] = spot(t, reach[q] + .3 + d() ** 1.8 * SIZE.strayNearTo);
    if (d() < (reach[q] ? .62 : .3)) stray(x, z, d.mid(SIZE.strayAcross) * d.in(.35, 1.05), d() < .5);
  }
  for (let k = 0; k < ALL / 12 * SIZE.strayTuftsPerFootFar; k++) {
    const [x, z] = spot(d() * ALL, d.in(SIZE.strayNearTo, SIZE.strayFarTo)); if (d() < .6) stray(x, z, d.mid(SIZE.strayAcross) * d.in(.4, .8), true);
  }

  if (!tuftBumps) { floor.add(S.mesh(), 'fluff'); return; }
  floor.add(wear(S.mesh(), bed, bedBumps, false), 'fluff'); floor.add(wear(T.mesh(), tufts, tuftBumps, true), 'fluff');
}
