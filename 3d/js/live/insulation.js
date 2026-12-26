// The loose blown-in insulation round the deck: a bed of torn glass wool with real depth in its picture, and loose tufts on the boards.
// Sizes come from 3d/sheets/attic-floor.json (fg..., edge..., stray...): each number in SIZE carries its name from there.
import * as THREE from 'three';
import { Thing } from '../things.js';
import { SUN, Shape, clamp, deckBox, dice, hills, mix, picture, soft, tone } from './framing.js';
import { TUFTS } from './tufts.js';

const SIZE = {
  fgSwellAcross: 20, fgSwellHigh: 1.1, fgMottleAcross: 7, fgMottleHigh: .55, edgeRise: 1.4, edgeDip: -2.2, edgeSpill: 3.5,
  edgeHighPlaces: 4, edgeHighLong: [14, 26, 44], edgeBare: [2.5, 4, 5.8], edgeSingleEvery: [2, 5], edgeFootEvery: [.3, .8],
  strayTuftsPerFootNear: 6, strayNearTo: 4, strayTuftsPerFootFar: 1.5, strayFarTo: 11, strayAcross: [.5, .8, 1.5], strayOffFurnace: 12,
};

/* The pictures are ours, worked out fiber by fiber in Blender (app-tests/3d source/wool.py), each with one light alone: red = the work lamp, green = the
   attic's own light from above, blue in the tufts' picture = a lamp from the opposite side, for a tuft that lies turned half round. The bed repeats every 10
   inches; wool-bed-h tells how high it is there: black an inch under its middle, white an inch over it. tufts.js, made with the other one, has a light
   shape for each of its tufts: 12 big ones, 18 little ones. */
const BED = 10, ATLAS = [12.5, 7.5], ROUND = [0, 1, 2, 3, 4, 5, 6, 7, 8], WISPS = [10, 11], LOOSE = [12, 13, 14, 15, 16, 17], TAU = Math.PI * 2;
/* how the wool takes the light. BRIGHT: how much of the lamp's and of the attic's; MIDDLE: the pictures' own middling light for both; KEEN: how much lighter and darker
   than that single fibers get; CLUMPS: the same for whole clumps; GLARE: over so much light it brightens more slowly, as an eye gets used to white, and how much more slowly */
const BRIGHT = [.87, .77], MIDDLE = [.427, .654], KEEN = [.85, 1.1], CLUMPS = .6, GLARE = [.5, .8];
/* and its height: RELIEF: so much of the picture's own; SMOOTH: how much softer it is read than the fibers, or they swim; LIFT: no lump stands higher over the middling top;
   LEAN: beside a crest, where the ground leans, no lump stands more than one part in this higher than on flat ground: they would be thorns there; RIM: the wood's cut edge is so uneven */
const RELIEF = .7, SMOOTH = 3, LIFT = .58, LEAN = .85, RIM = .05, n = v => v.toFixed(4);
// BUNCH: the little round ones: what is long and pointed looks like a feather or a scrap of paper
const FLAT = [18, 19, 21, 23], CRUMBS = [26, 27, 28, 29], BUNCH = [12, 13, 16, 17, 18, 20, 24, 25];
/* The bed's picture is laid shifted another way in every patch of a few inches, so that nothing in it comes back in rows. The patches wind through each other as clumps
   do: along a smooth border one would see a long crease. way() = which patch a place belongs to (the number before the point) and how far it is on its way to the
   next. PATCH = how the picture lies in each, from -8 on: turned a little too, every second one mirrored across the lamp's way, so that its light still comes from the lamp */
const way = (x, y) => {
  const { sin } = Math; return 2.4 * sin(x * .083 + 1.3 * sin(y * .051)) + 2.1 * sin(y * .097 + 1.1 * sin(x * .043) + 2) + .5 * sin(x * .31 - y * .26)
    + .24 * sin(x * .73 + 1.9 * sin(y * .51 + 1)) + .2 * sin(y * .83 + 1.7 * sin(x * .61 + 2));
};
const SHAPES = TUFTS.map(({ at, rim, top, all, few }) => {
  // how near the rim a point is: 1 = where the picture's last fibers are
  const out = (u, v) => {
    const w = (Math.atan2(v, u) / TAU + 1) % 1 * 10, j = Math.floor(w) % 10; return Math.hypot(u, v) / mix(rim[j], rim[(j + 1) % 10], w % 1);
  };
  // points: the rim a little past those fibers, then the top, flatter toward the rim
  const P = [...rim.map((r, i) => [Math.cos(i / 10 * TAU) * r * 1.2, Math.sin(i / 10 * TAU) * r * 1.2, 0]), ...top.map(([u, v, h]) => [u, v, h * (1 - .75 * out(u, v) ** 3)])];
  const list = t => { const n = [...t].map(c => parseInt(c, 36)), l = []; for (let i = 0; i < n.length; i += 3) l.push(n.slice(i, i + 3)); return l; };
  return { at, P, fine: list(all), few: list(few), r: rim.reduce((a, b) => a + b) / 10, high: Math.max(...top.map(p => p[2])) };
});

const where = name => new URL(`../../surfaces/${name}.webp`, import.meta.url).href;
const load = async (name, size, color) => {
  const t = picture(await new THREE.TextureLoader().loadAsync(where(name)), true); t.repeat.set(1 / size[0], 1 / size[1]);
  if (!color) t.colorSpace = THREE.NoColorSpace; return t;
};
// without them the page still opens: only a bare bed of wool shows, in the shared surface's own look
const [bed, bedHigh, tufts] = await Promise.all([load('wool-bed', [BED, BED], true), load('wool-bed-h', [BED, BED]), load('wool-tufts', ATLAS, true)]).catch(() => []);

/* the app's own colors for each kind (INSUL): the lightest of its three on top, the darkest down in the gaps */
const COLORS = { fg: ['#f6e8e7', '#ead3d3', '#cfa7aa'], cell: ['#d9d5cd', '#c4beb3', '#a39b8f'], batt: ['#f3dca5', '#e2c685', '#c6a45e'] };
const LAMP = SUN.map(v => v / Math.hypot(...SUN));                                             // the lamp's way over the floor
const PATCH = Array.from({ length: 16 }, (_, n) => {
  const i = n + 1, a = .5 * Math.sin(i * 2.4 + 1), c = Math.cos(a), s = Math.sin(a), [x, y] = [LAMP[0], -LAMP[1]], u = 2 * x * x - 1, v = 2 * x * y, w = 2 * y * y - 1,
    turned = i % 2 ? [c * u - s * v, s * u + c * v, c * v - s * w, s * v + c * w] : [c, s, -s, c];
  return [new THREE.Vector4(...turned), new THREE.Vector4((.371 * i + .13 * i * i) % 1, (.637 * i + .29 * i * i) % 1, 0, 0)];
}).flat();

/**
 * Dresses a mesh as wool. Some things of it the shared surfaces do not know, so they are added to this mesh's own two materials when it is first drawn:
 * - its picture is light, not color: what the lamp and what the attic throw on every fiber was worked out with real fibers, so no bump picture is needed;
 *   how much the ground there leans toward the lamp comes on top of that.
 * - deep (the bed): one looks down between the lumps. For every point of the screen the shader goes along the line of sight until it meets the wool.
 * - what is clear in a tuft's picture is not drawn. Partly covered points of the screen make that soft: a hard outline looks like torn paper.
 */
function wear(mesh, color, deep, boards, at) {
  const lamp = THREE.ShaderChunk.lights_physical_pars_fragment
    .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `bool lamp_ = dot( directLight.direction, normalize( ( viewMatrix * vec4( uPool.xyz - vAt, 0. ) ).xyz ) ) > .9999;      // the other light goes where the eye goes
  float dotNL = ( .62 * dot( nrm_, directLight.direction ) + .19 ) / .81; dotNL = max( 0., dotNL ) * ( lamp_ ? ${n(BRIGHT[0])} : ${n(BRIGHT[1])} ); all_ += dotNL * dot( directLight.color, vec3( .3183 * .2126, .3183 * .7152, .3183 * .0722 ) );
  dotNL *= lamp_ ? pow( light_ / ${n(MIDDLE[0])}, ${n(KEEN[0])} ) : pow( attic_ / ${n(MIDDLE[1])}, ${n(KEEN[1])} );`)
    .replace('reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;', '');
  const up = 'viewMatrix[ 1 ].xyz';
  const sky = THREE.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )', `getIBLIrradiance( normalize( nrm_ + 3. * ${up} ) )`);
  const look = `
uniform sampler2D uHigh, uMean, uLaid; uniform float uAway; uniform vec4 uBoards, uMeanAt, uPatch[32]; uniform mat4 projectionMatrix; vec2 ux_, uy_; vec4 ends_; float lod_, much_, f_, d_; vec3 n_; bool one_;
float in_(vec3 p) { vec4 k = vec4(p.xz - ends_.xy, ends_.zw - p.xz); return min(min(k.x, k.y), min(k.z, k.w)); }      // how far in over the boards
bool wood_(vec3 p) { return p.y < 0. && in_(p) > 0.; }
mat2 ta_, tb_; vec2 oa_, ob_;
vec2 two_(vec2 p) { return (vec2(textureLod(uHigh, ta_ * p + oa_, lod_).r, textureLod(uHigh, tb_ * p + ob_, lod_).r) * 2. - 1.) * ${n(RELIEF)} * much_; }      // both heights there, inches over the middle
float share_(vec2 h) { return smoothstep(-.34, .34, (f_ - .5) * 2.2 + clamp((h.y - h.x) * .6, -.2, .2)); }
float lump_(vec2 p) { float r; if (one_) r = (textureLod(uHigh, ta_ * p + oa_, lod_).r * 2. - 1.) * ${n(RELIEF)} * much_; else { vec2 h = two_(p); r = mix(h.x, h.y, share_(h)); } return r; }
// n_ = which way the wool's middling top looks at p, d_ = how far p lies over that, uv_ = the place in the bed's picture. That one is laid along steep sides and another way in every
// patch: see farther() and PATCH. Between two patches the higher wool wins, over a strip wide enough that no cliff stands there
void mean_(vec3 p) {
  vec2 at = (p.xz - uMeanAt.xy) * uMeanAt.zw; vec4 g = textureLod(uMean, at, 0.), w = textureLod(uLaid, at, 0.); n_ = normalize(vec3(-g.b, 1., -g.a));
  d_ = (p.y - g.r) * max(n_.y, ${LEAN}); much_ = g.g;
  uv_ = vec2(p.x + w.g, -p.z - w.b) / ${BED.toFixed(1)}; f_ = fract(w.r); one_ = abs(f_ - .5) > .245; int k = 2 * (int(floor(w.r)) + 8) + (f_ > .745 ? 2 : 0);
  ta_ = mat2(uPatch[k].xy, uPatch[k].zw); oa_ = uPatch[k + 1].xy; if (!one_) { tb_ = mat2(uPatch[k + 2].xy, uPatch[k + 2].zw); ob_ = uPatch[k + 3].xy; }
}
float over_(vec3 p) { mean_(p); return d_ - lump_(uv_); }      // how far p lies over the wool
void main() {`;
  const into = `
  ux_ = dFdx(vMapUv); uy_ = dFdy(vMapUv); lod_ = max(0., .25 * log2(max(1e-12, dot(ux_, ux_) * dot(uy_, uy_))) + log2(400. * ${n(SMOOTH)}));
  {
    vec3 V = normalize(cameraPosition - vAt), at_ = vAt, last, close; mean_(at_);
    ends_ = uBoards + .2 * vec4(step(0., V.xz), -step(0., -V.xz));      // looked at from over the boards the wool goes on under their cut edge, or a line of what lies behind it would show there
    float down = max(dot(V, n_), .26);
    float e, h, least = 9., gap = 9., wide = ${BED.toFixed(1)} * sqrt(max(dot(ux_, ux_), dot(uy_, uy_)));      // so many inches one point of the screen covers here
    bool done = false, past = false; at_ += V * clamp((${n(LIFT)} - d_) / down, 0., 3.); last = close = at_;      // from where the highest lumps begin
    for (int i = 0; i < 64; i++) {
      past = wood_(at_); if (past) break;      // down on the boards
      e = over_(at_); if (e <= 0.) { done = true; break; }
      if (e < gap) { gap = e; close = at_; }
      least = min(least, d_); last = at_;
      at_ -= V * max(max(.03 + .01 * float(i), .6 * wide), (.5 + .015 * float(i)) * e);      // bolder and bolder: a line that only skims the wool must get past it too
    }
    if (past) for (int i = 0; i < 5; i++) {      // between the last step and the wood there may still be wool: missed now and then, its outline there would be a saw
      vec3 m = .5 * (last + at_); if (wood_(m)) { at_ = m; continue; }
      e = over_(m); if (e <= 0.) { at_ = m; done = true; past = false; break; }
      last = m; if (e < gap) { gap = e; close = m; }
    }
    if (!done) {      // it went over a crest and away, or never came near any. But a thin crest may lie between two steps: so once more in short ones round where it came nearest
      past = past || d_ > least + .25 || gap > .1; h = max(.05, wide); at_ = close + V * .7;
      if (gap < .3) for (int i = 0; i < 28; i++) {
        if (wood_(at_)) break; e = over_(at_); if (e <= 0.) { done = true; past = false; break; }
        if (e < gap) { gap = e; close = at_; } last = at_; at_ -= V * h;
      }
    }
    if (done) for (int i = 0; i < 5; i++) { vec3 m = .5 * (last + at_); if (over_(m) <= 0.) at_ = m; else last = m; if (distance(last, at_) < .3 * wide) break; }
    else {
      if (past) for (int i = 0; i < 4; i++) {
        vec3 on = close - V * h; float p = over_(close + V * h), m = wood_(on) ? 9. : over_(on);
        if (p < gap && p < m) { gap = max(0., p); close += V * h; } else if (m < gap) { gap = max(0., m); close -= V * h; } h *= .5;
      }
      at_ = close;
    }
    mean_(at_); nrm_ = normalize((viewMatrix * vec4(n_, 0.)).xyz); hit_ = at_;
    vec4 clip = projectionMatrix * viewMatrix * vec4(at_ - V * uAway, 1.); gl_FragDepth = clamp(clip.z / clip.w * .5 + .5, 0., 1.);
    vec2 ua = ta_ * uv_ + oa_; vec3 c = textureGrad(map, ua, ta_ * ux_, ta_ * uy_).rgb; float high = textureLod(uHigh, ua, 3.6).r;
    if (!one_) { vec2 ub = tb_ * uv_ + ob_; float w = share_(two_(uv_)); c = mix(c, textureGrad(map, ub, tb_ * ux_, tb_ * uy_).rgb, w); high = mix(high, textureLod(uHigh, ub, 3.6).r, w); } light_ = c.r; attic_ = c.g;
    // the tops of whole clumps stand in more light than what lies between them
    float big = 1. + ${n(CLUMPS)} * (high * 2. - 1.); light_ *= big; attic_ *= big;
    // over the boards the wool ends along its own fibers where it gets thin, and against their side where it is lower than the wood
    float thin = clamp(1.3 - attic_ / ${n(MIDDLE[1])}, 0., 1.);
    e = in_(at_) - ${n(RIM)};      // and no single tops of lumps show where the wool as a whole lies hardly higher than the wood
    if (e > 0.) {
      float low = 1. - smoothstep(-.02, .22, textureLod(uMean, (at_.xz - uMeanAt.xy) * uMeanAt.zw, 0.).r);
      cut_ *= smoothstep(0., .05, at_.y - .015 - .15 * thin - .12 * low * smoothstep(0., .3, e));
    }
    // over a crest its fibers stand out, too fine to be seen one by one: the picture goes on there and gets thinner. off = how far beside the outline, in inches of the screen
    float off = gap * clamp(wide / max(1e-5, length(vec2(dFdx(gap), dFdy(gap)))), 1., 5.);
    if (past) {
      vec2 on = ua + ta_ * vec2(-V.x, V.z) * off / (max(.15, length(V.xz)) * ${BED.toFixed(1)});
      float hair = mix(.02, .11, smoothstep(-.03, .16, light_ - textureLod(map, ua, 4.).r)), one = textureGrad(map, on, ta_ * ux_, ta_ * uy_).r - textureLod(map, on, 4.).r;
      cut_ *= pow(clamp(1. - off / hair, 0., 1.), 1.6) * clamp(.75 + 5. * one, 0., 1.);
    }
  }`;
  const changes = [
    ['#include <lights_physical_pars_fragment>', lamp], ['#include <lights_fragment_maps>', sky],
    ['void main() {', deep ? look : 'void main() {'],
    ['{ map_ = texture2D(map, vMapUv).rgb / uTone.rgb; diffuseColor.rgb *= max(vec3(0.), 1. + uTone.w * (map_ - 1.)); }', deep ? into : `
  { vec4 c = texture2D(map, vMapUv, vMapUv.y > 1. ? 1.2 : 0.); nrm_ = normalize(vNormal); light_ = vMapUv.x > 1. ? c.b : c.r; attic_ = c.g; cut_ = c.a; }`],
    ['#include <alphatest_fragment>', 'cut_ = smoothstep(.05, .95, cut_);\n#ifdef ALPHA_TO_COVERAGE\nif (cut_ < .1) discard; diffuseColor.a *= cut_;\n#else\nif (cut_ < .5) discard;\n#endif\n'],      // apart from how far it is faded
    ['uDusty * uSurface.x', '0.'],                                                              // dust sinks into it
    // a tuft beside the bed is not shaded by it: that is only the mesh the bed is drawn on
    ['skyHere = min(baked, soft);', `skyHere = mix(1., min(baked, ${deep ? 'soft' : 'max(soft, .6)'}), .6);`],
    // and white wool evens out the lamp's warm color. sky_ = how much of the attic's light the shared surface gives, one number instead of three:
    // it has a lower limit for each color, and where only one of them is reached, flat patches with sharp outlines would show
    ['vec3 totalDiffuse =', `float sky_ = reflectedLight.indirectDiffuse.g / max(1e-4, diffuseColor.g);
  reflectedLight.indirectDiffuse = diffuseColor.rgb * sky_ * vec3(1.02, 1.05, .93) * ${n(BRIGHT[1])} * pow(attic_ / ${n(MIDDLE[1])}, ${n(KEEN[1])});
  reflectedLight.directDiffuse *= vec3(1., 1.068, 1.095);
  { float k = 1. / (1. + ${n(GLARE[1])} * max(0., all_ + sky_ * ${n(BRIGHT[1])} - ${n(GLARE[0])})); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }      // close to the lamp it does not burn out: an eye gets used to white
  normal = normalize(vViewPosition);      // the shared surface gives what is faded a light rim: on wool that would be bright spots on every crest
  vec3 totalDiffuse =`],
    ['#include <common>', '#include <common>\nfloat light_ = 1., attic_ = 1., all_ = 0., cut_ = 1.; vec3 nrm_; vec2 uv_;'],
  ];
  mesh.userData.picture = color; mesh.userData.cutout = true;
  Object.defineProperty(mesh, 'castShadow', { get: () => false, set() {} });                    // it throws no hard shadows
  const own = deep ? { uAway: { value: 0 }, uHigh: { value: bedHigh }, uMean: { value: deep.mean }, uLaid: { value: deep.laid }, uPatch: { value: PATCH }, uMeanAt: { value: new THREE.Vector4(...at) }, uBoards: { value: new THREE.Vector4(...boards) } } : {};
  mesh.onBeforeRender = (r, scene, cam, shape, now) => {
    if (deep) own.uAway.value = now.colorWrite ? 0 : .1;      // faded, its depth is laid first, and that a little deeper: worked out twice it is not quite the same twice, and a point that comes out deeper would be a hole
    const pair = mesh.userData.pair; if (!pair || pair.wool) return; pair.wool = true;
    for (const m of [pair.solid, pair.faded]) {
      const was = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.normalMap = null; m.color.setScalar(1); m.customProgramCacheKey = () => key() + 'wool' + !!deep;
      if (!m.transparent) Object.assign(m, { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });      // the canvas stays solid, or the page behind it would shine through at every rim while something moves
      m.onBeforeCompile = (s, r) => {
        was(s, r); Object.assign(s.uniforms, own);
        for (const [from, to] of changes) {
          if (!s.fragmentShader.includes(from)) throw new Error('wool: no ' + from); s.fragmentShader = s.fragmentShader.replaceAll(from, () => to);
        }
        // the shared surface asks vAt for the place: how much light falls there, how far the picture has faded. Here that is where the wool was met, not where the mesh is.
        // Only its patterns of dust (vAt * so much) stay with the mesh: wool shows none, and looked up in jumps they would cost time
        if (deep) s.fragmentShader = s.fragmentShader.replace(/\bvAt\b(?!(\.xz)? \* )/g, 'hit_').replace('varying vec3 hit_;', 'varying vec3 vAt; vec3 hit_;').replace('void main() {', 'void main() {\n  hit_ = vAt;');
      };
      m.needsUpdate = true;
    }
  };
  return mesh;
}

export function insulation(world, L, app) {
  const F = L.floor, P = L.piece || { x: F.x, z: F.z }, D = deckBox(L), floor = world.by.floor || world.add(new Thing({ id: 'floor' }));
  const kind = app?.atticView?.().ins ?? 'fg'; if (kind === 'none') return;
  const [top, , low] = app?.INSUL?.[kind]?.c || COLORS[kind] || COLORS.fg, TIP = tone(top), dark = tone(low);
  const gray = .2126 * dark[0] + .7152 * dark[1] + .0722 * dark[2];
  const shade = (t, k = 1) => TIP.map((v, i) => clamp(mix(mix(dark[i], gray, .85), v, .55 + .45 * t) * k, 0, 1));      // half as strong a color as on the app's flat drawing
  const swell = hills(101), mottle = hills(102), edge = hills(103), wob = hills(104);
  const d = dice(2024), pick = list => list[Math.floor(d() * list.length)];
  const mid = [(P.x[0] + P.x[1]) / 2, (P.z[0] + P.z[1]) / 2], half = [(P.x[1] - P.x[0]) / 2, (P.z[1] - P.z[0]) / 2];
  /* 1 = here the picture has faded into the page */
  const far = (x, z) => ((Math.abs(x - mid[0]) / half[0]) ** 4 + (Math.abs(z - mid[1]) / half[1]) ** 4) ** .25;

  // ---------------------------------------------------------------------------------------------- the deck's edge
  /* its outline as one line: t = inches along it, from the near left corner along the front and on round. out = how far outside it, below 0 = in over it */
  const [x0, x1] = D.x, [z0, z1] = D.z, wide = x1 - x0, long = z1 - z0, ALL = 2 * (wide + long);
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
  /* The bank along it is one line that wanders by itself: rise = how high the wool stands there against the wood or over it, reach = how far it lies in over
     the boards, run = how wide its slope outside is. Only a few places round the whole deck are really high, and nowhere is the wood bare for long */
  const N4 = Math.ceil(ALL * 4), [rise, reach, run, end] = [0, 1, 2, 3].map(() => new Float32Array(N4));
  const round = (t, f) => { const w = soft(ALL - 12, ALL, t); return w ? mix(f(t), f(t - ALL), w) : f(t); };      // it closes without a step
  const places = Array.from({ length: SIZE.edgeHighPlaces }, (_, i) => {
    const l = d.mid(SIZE.edgeHighLong), a = d.in(.25, .75); return { at: ((i + .32) / SIZE.edgeHighPlaces + d.in(-.05, .05)) * ALL, from: l * a, to: l * (1 - a), high: d.in(.55, 1) };
  });
  for (let i = 0; i < N4; i++) {
    const t = i / 4, n = round(t, t => .7 * edge(t * .05, 3) + .5 * edge(t * .14, 20) + .1 * edge(t * .4, 31)); let y = .08 + n;
    for (const p of places) for (const s of [t, t - ALL, t + ALL]) {
      const u = (s - p.at) / (s < p.at ? p.from : p.to); if (Math.abs(u) < 1) y = Math.max(y, mix(y, p.high * (.9 + .45 * n) * SIZE.edgeRise * .68, (1 - u * u) ** 1.5));
    }
    rise[i] = clamp(y, SIZE.edgeDip + .5, .95);
  }
  for (let i = 0, bare = 0, most = d.mid(SIZE.edgeBare) * 4; i < N4 * 1.05; i++) {               // bare too long: a clump leans on the wood here
    bare = rise[i % N4] < .02 ? bare + 1 : 0; if (bare < most) continue;
    const l = Math.round(d.in(9, 24)), h = d.in(.2, .55), at = i + Math.round(l * .5);
    for (let j = -l; j <= l; j++) { const k = (at + j + N4) % N4, w = (1 - (j / l) ** 2) ** 1.4; rise[k] = Math.max(rise[k], mix(rise[k], h, w)); }
    bare = 0; most = d.mid(SIZE.edgeBare) * 4; i = at + l;
  }
  rise.set(rise.map((_, i) => { let s = 0; for (let j = -4; j <= 4; j++) s += (5 - Math.abs(j)) * rise[(i + j + N4) % N4]; return s / 25; }));      // nor any peaks
  const lies = reach.map((_, i) => {                                                             // how far in it lies, from how high it stands: long soft ends, no fingers
    const y = rise[i], a = round(i / 4, t => .5 + .75 * edge(t * .13, 47) + .35 * edge(t * .41, 53)); return y > -.08 ? 3.9 * soft(-.14, .95, y) * mix(.5, 1.25, clamp(a, 0, 1)) : 0;
  });
  for (let i = 0; i < N4; i++) {
    let w = 0; for (let j = -6; j <= 6; j++) { const k = 7 - Math.abs(j); reach[i] += k * lies[(i + j + N4) % N4]; w += k; }
    reach[i] = reach[i] / w > .12 ? clamp(reach[i] / w + .2, .3, SIZE.edgeSpill) : 0;
    const t = i / 4; run[i] = clamp(7 + 8 * round(t, t => edge(t * .09, 61)), 4.2, 13); end[i] = clamp(3.4 + 3 * round(t, t => edge(t * .2, 67)), 1.6, 6);
  }
  // either it stays below the wood's top or it lies over it as thick as a tuft: a thin film of wool there is none
  for (let i = 0; i < N4; i++) rise[i] = Math.min(1, rise[i] + .32 * soft(-.12, .16, rise[i]));
  const slot = t => ((Math.floor(t * 4) % N4) + N4) % N4;

  // ---------------------------------------------------------------------------------------------- how high it lies
  const LOW = 1.2;                                                                               // so far under the boards' top it counts as not there
  const calmer = (x, z) => 1 - .9 * soft(.76, .97, far(x, z));        // toward the faded rim it goes smooth: no dark shapes stand there
  /* the middling top of the wool, without the lumps of the bed's picture */
  const level = (x, z) => {
    const [t, out] = by(x, z), k = slot(t), y = rise[k];
    if (out <= 0) {
      const q = -out / (reach[k] || 1); if (!reach[k] || q > 1.3) return out > -.4 ? Math.min(y, -.05) : -LOW;      // close inside the wood it goes on, or it would fall off just before it
      return (y + .13 * (1 + wob(x * .42, z * .42)) * soft(0, .6, -out) * soft(.02, .16, y)) * (1 - q ** end[k]) - 3 * Math.max(0, q - 1);
    }
    const q = 1.6 / SIZE.fgSwellAcross, m = 1.6 / SIZE.fgMottleAcross, c = calmer(x, z);
    const field = F.insul + c * (.5 * SIZE.fgSwellHigh * swell(x * q, z * q) + .5 * SIZE.fgMottleHigh * (mottle(x * m, z * m) + .5 * wob(x * m * 2.1, z * m * 2.1)));
    return mix(y, field, soft(.2, run[k], out));
  };
  /* worked out once, every .3 inches: it is asked for many thousand times */
  const g = .3, W = Math.ceil((P.x[1] - P.x[0] + 12) / g), N = Math.ceil((P.z[1] - P.z[0] + 12) / g), mean = new Float32Array(W * N), HIDE = 4.6;      // farther in over the deck than HIDE there is no wool
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x = P.x[0] - 6 + i * g, z = P.z[0] - 6 + j * g; mean[j * W + i] = Math.min(x - x0, x1 - x, z - z0, z1 - z) > HIDE + 1 ? -LOW : level(x, z);
  }
  const height = (x, z) => {
    const u = clamp((x - P.x[0] + 6) / g, 0, W - 1.01), v = clamp((z - P.z[0] + 6) / g, 0, N - 1.01);
    const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * W + i;
    return (mean[k] * (1 - p) + mean[k + 1] * p) * (1 - q) + (mean[k + W] * (1 - p) + mean[k + W + 1] * p) * q;
  };
  const highest = (x, z, e) => { let m = height(x, z); for (let i = 0; i < 8; i++) m = Math.max(m, height(x + e * Math.cos(i * .7854), z + e * Math.sin(i * .7854))); return m; };
  /* which way it leans there. Under the boards it does not fall off, or it would seem to stand steep all along the wood */
  const leans = (x, z) => { const [t, out] = by(x, z); return height(...(out < -.2 && !reach[slot(t)] ? spot(t, .2) : [x, z])); };
  const slope = (x, z, e) => { const f = by(x, z)[1] > e ? height : leans; return [(f(x + e, z) - f(x - e, z)) / (2 * e), (f(x, z + e) - f(x, z - e)) / (2 * e)]; };
  /* How the picture is laid on it: along steep sides, not looked down on, or it would be drawn out into pleats there. So from the wood's edge on, out or in, every place takes from the
     picture what lies as much farther as the way over the wool is longer than the straight one; out in the field that is slowly forgotten */
  const OUT = 20, M = Math.ceil((HIDE + OUT) / g), more = new Float32Array(N4 * (M + 1)), edgeAt = Math.round(HIDE / g);
  for (let k = 0; k < N4; k++) {
    const line = Array.from({ length: M + 1 }, (_, i) => leans(...spot(k / 4, (edgeAt - i) * g))), longer = i => Math.hypot(g, line[i] - line[i - 1]) - g, o = k * (M + 1);
    for (let i = edgeAt + 1; i <= M; i++) more[o + i] = more[o + i - 1] + longer(i);
    for (let i = edgeAt; i > 0; i--) more[o + i - 1] = more[o + i] - longer(i);
  }
  const farther = (x, z) => {
    const [t, out] = by(x, z), u = out / g + edgeAt; if (u < 0 || u >= M || !out) return [0, 0];
    const i = u | 0, k = slot(t) * (M + 1) + i, s = mix(more[k], more[k + 1], u - i) * (1 - soft(6, OUT - 1, out)) / out, [a, b] = spot(t, 0); return [(x - a) * s, (z - b) * s];
  };
  /* soft patches of light: a mound throws light off, a hollow keeps it */
  const patches = (x, z) => {
    let s = 0; for (let i = 0; i < 8; i++) s += height(x + 4.2 * Math.cos(i * .7854), z + 4.2 * Math.sin(i * .7854)); return clamp(.94 + .5 * clamp(height(x, z) - s / 8, -.5, .5), .74, 1);
  };

  // ---------------------------------------------------------------------------------------------- the bed: rows of points, close where eyes come close
  const S = new Shape(), face = D.rim + .02;
  const apart = (x, z) => {
    const e = far(x, z), out = by(x, z)[1]; if (e > .95) return 3; if (e > .86) return 2; return out < 2.5 ? .55 : out < 8 ? .85 : e > .76 ? 1.4 : 1.15;
  };
  const step = z => { const e = Math.abs(z - mid[1]) / half[1]; return e > .9 ? 3 : e > .84 ? 1.8 : z > z1 - 4.7 && z < z1 + 3 || z > z0 - 3 && z < z0 + 4.7 ? .55 : z > z0 && z < z1 ? .75 : z < z1 + 9 ? .9 : 1.15; };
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
      const out = by(x, Zz)[1], s = height(x, Zz), [gx, gz] = slope(x, Zz, out < 0 ? .5 : .8), l = Math.hypot(gx, 1, gz);
      // the mesh is laid as high as the highest lump round here, or flat on the boards: the shader looks for the wool under it
      const most = out < 3 ? highest(x, Zz, .6) : s, y = out > 0 ? most + LIFT : Math.max(most + LIFT, .02);
      return { x, z: Zz, y, s: most, out, id: S.point(x, y, Zz, -gx / l, 1 / l, -gz / l, x, -Zz, shade(1, patches(x, Zz)), 1) };
    });
  });
  const under = p => p.out < -.05 && p.s < .01 - LOW;                                          // inside the wood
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
  const wall = (a, b) => { const [p, q] = [a, b].map(v => S.point(v.x, F.drywall - 1, v.z, 0, 1, 0, v.x, -v.z)); S.quad(a.id, b.id, q, p); S.quad(b.id, a.id, p, q); };
  const last = rows[rows.length - 1], tail = r => r[r.length - 1];
  for (let j = 1; j < rows.length; j++) { wall(rows[j - 1][0], rows[j][0]); wall(tail(rows[j]), tail(rows[j - 1])); }
  for (let i = 1; i < rows[0].length; i++) wall(rows[0][i], rows[0][i - 1]); for (let i = 1; i < last.length; i++) wall(last[i - 1], last[i]);

  /* its shade on the boards, worked out every .3 inches and then softened: it must not break off in a line where the wool dips under the wood's top */
  const used = floor.wood?.used, UP = [.12, .3, .55, .9, 1.35], [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const softened = (A, s) => A.map((_, t) => { if (t < 4 * s || t >= A.length - 4 * s) return 0; let v = 0; for (let k = -4; k <= 4; k++) v += (5 - Math.abs(k)) * A[t + k * s]; return v / 25; });
  const dim = softened(softened(mean.map((_, t) => {
    const x = P.x[0] - 6 + t % W * g, z = P.z[0] - 6 + Math.floor(t / W) * g, d = Math.min(x - x0, x1 - x, z - z0, z1 - z); if (d < -1.6 || d > HIDE + 1) return 0;
    return UP.reduce((m, h) => Math.max(m, soft(-.12, .3, height(x + SUN[0] * h, z + SUN[1] * h) - h) * (1 - .3 * h)), 0);
  }), 1), W);
  { // under the wool itself nearly black, and farther out a wide faint one, as under any thick soft thing
    const wider = [2, 2 * W, 2, 2 * W].reduce(softened, dim); for (let k = 0; k < dim.length; k++) dim[k] = .5 * Math.min(1, 1.3 * dim[k]) + .5 * Math.min(1, 2.4 * wider[k]);
  }
  const shaded = (u, v, X, Z) => {
    const a = clamp((X - P.x[0] + 6) / g, 0, W - 1.01), b = clamp((Z - P.z[0] + 6) / g, 0, N - 1.01), i = a | 0, j = b | 0, k = j * W + i;
    return mix(mix(dim[k], dim[k + 1], a - i), mix(dim[k + W], dim[k + W + 1], a - i), b - j);
  };
  if (used) for (const [x, z, l, w] of [[mx, z1 - 2.5, wide, 5], [mx, z0 + 2.5, wide, 5], [x0 + 2.5, mz, 5, long - 10], [x1 - 2.5, mz, 5, long - 10]]) {
    used.draw(x, z, l, w, 0, [0, 0, 1, 0], shaded);
  }

  // ---------------------------------------------------------------------------------------------- tufts on it
  const T = new Shape();
  /**
   * One tuft of the picture on a light shape of its own, lying on the boards; what is behind it in the wool is hidden there. k = which tuft, r = half as wide,
   * high = how much of its own height, tilt = [along x, along z], fine = all its points, not just four. small = a crumb: its picture is taken softer, made so
   * small it would look like a chip of china. It lies as in the picture or turned half round, a little to one side, or mirrored across the lamp's way (mirrored:
   * how often): so the light in the picture stays right.
   */
  const puff = (x, z, { k, r, high = .85, tilt: [gx, gz] = [0, 0], fine = true, bright = 1, small = false, mirrored = .5 }) => {
    const K = SHAPES[k], size = r / K.r, a = d.in(-.55, .55), c = Math.cos(a), s = Math.sin(a), turned = d() < .5, h = turned ? -size : size, flip = d() < mirrored, own = bright * d.in(.93, 1);
    // the big ones lie half as high, or they would stand there as domes; the little ones are rounded off on top, or they would be tents
    const tall = e => k < 9 ? .5 * e : e * (1 - .4 * e / K.high);
    const up = Math.hypot(gx, gz) * r * .6 - .05, l = Math.hypot(gx, 1, gz), ids = [];
    const put = i => {
      const [u, v, e] = K.P[i]; let px = (u * c + v * s) * h, pz = (u * s - v * c) * h;
      if (flip) { const w = 2 * (px * LAMP[0] + pz * LAMP[1]); px = w * LAMP[0] - px; pz = w * LAMP[1] - pz; }
      const X = x + px, Z = z + pz, below = clamp(height(X, Z), 0, .12), lean = px * gx + pz * gz;      // it neither climbs the wool behind it nor hangs down over the wood's edge
      return T.point(X, i < 10 ? below + .03 + Math.max(0, lean) : Math.max(below + .06, up + lean + tall(e) * size * high), Z, -gx / l, 1 / l, -gz / l,
        K.at[0] + u + (turned ? ATLAS[0] : 0), K.at[1] + v + (small ? ATLAS[1] : 0), shade(clamp(.5 + e, 0, 1), own), 1);
    };
    for (const [p, q, w] of fine ? K.fine : K.few) { const [e, f, g] = [p, q, w].map(i => ids[i] ??= put(i)); if (flip) T.tri(e, g, f); else T.tri(e, f, g); }
  };
  /* a tuft of the picture that fits: neither blown up nor shrunk much, so that fibers are as thick everywhere */
  const fits = (r, list, least = .68) => {
    const ok = list.filter(k => r / SHAPES[k].r < 1.3 && r / SHAPES[k].r > least);
    return ok.length ? pick(ok) : list.reduce((a, b) => Math.abs(SHAPES[a].r - r) < Math.abs(SHAPES[b].r - r) ? a : b);
  };
  // ---------------------------------------------------------------------------------------------- what lies on the deck
  const b = L.boxes, things = [b.pan, ...L.stand.map(f => ({ x: [f.x - 4.2, f.x + 4.2], z: f.z }))].filter(Boolean);
  const free = (x, z, r) => things.every(t => x < t.x[0] - r || x > t.x[1] + r || z < t.z[0] - r || z > t.z[1] + r)
    // nobody leaves wool where the burners draw air
    && !(x > b.unit.x[0] && x < b.unit.x[1] && z > b.unit.z[1] && z < b.unit.z[1] + SIZE.strayOffFurnace);
  /* a tuft on the boards, with its shade: close round it, and on the side away from the lamp */
  const drop = (x, z, r, { dim = 1, ...o }) => {
    floor.wood?.shade(x - SUN[0] * r * .55, z - SUN[1] * r * .55, r * 3.1, r * 3, 0, 1 - .7 * dim); floor.wood?.shade(x, z, r * 3, r * 3, 0, 1 - .45 * dim);
    puff(x, z, { r, ...o });
  };
  /* where the wool ends on the boards there */
  const foot = t => { for (let q = SIZE.edgeSpill + .5; q > 0; q -= .1) if (height(...spot(t, q)) > .02) return q; return 0; };
  /* here and there little tufts lie along the wool's outline on the boards, on the flanks of its high places too */
  const rim = []; for (let j = 0; j < N - 1; j++) for (let i = 0; i < W - 1; i++) {
    const x = P.x[0] - 6 + (i + .5) * g, z = P.z[0] - 6 + (j + .5) * g, [, out] = by(x, z); if (out > -.1 || out < -HIDE) continue;
    const k = j * W + i, in_ = [k, k + 1, k + W, k + W + 1].filter(k => mean[k] > .2).length; if (in_ && in_ < 4) rim.push([x + d.in(-.15, .15), z + d.in(-.15, .15), d()]);
  }
  const laid = []; for (const [x, z] of rim.sort((a, b) => a[2] - b[2])) {
    // only in a few bunches: all along the edge they would look like a trim of feathers
    const room = d.in(...SIZE.edgeFootEvery); if (edge(by(x, z)[0] * .33, 71) < .2 || laid.some(p => Math.hypot(p[0] - x, p[1] - z) < room) || !free(x, z, .5)) continue;
    // a tuft is turned only a little, for its light: along the two sides nearly all are mirrored, or they would all stand across the edge there
    const r = d.in(.12, .34) + .42 * d() ** 3, side = Math.min(x - x0, x1 - x) < Math.min(z - z0, z1 - z), k = fits(r, r < .5 ? BUNCH : ROUND);
    laid.push([x, z]); drop(x, z, r, { dim: .4, mirrored: side ? .88 : .12, k, high: d.in(.8, 1.3), fine: r > .16, tilt: [d.in(-.2, .2), d.in(-.2, .2)] });
  }
  /* single tufts over the edge: they lie on the boards and stick out over the wood's edge */
  for (let t = 1; t < ALL; t += d.in(...SIZE.edgeSingleEvery)) {
    const r = d.in(.22, .4) + .45 * d() ** 2, f = foot(t); if (f > .6) continue;
    const [x, z] = spot(t, r * d.in(-.2, .7)), kind = r > .48 ? [...ROUND, ...WISPS] : BUNCH;
    if (free(x, z, 1)) drop(x, z, r, { k: fits(r, kind), high: d.in(.7, 1.1), fine: true, tilt: [d.in(-.2, .2), d.in(-.2, .2)] });
  }
  /* strays farther in lie as they fell off a hose or a sleeve: one tuft or two and crumbs round them, then nothing for a while */
  const strew = (x, z, n, wide, most) => {
    const a = d() * TAU, lean = d.in(.3, .8);
    for (let i = 0; i < n; i++) {
      const q = i ? d() ** .7 * wide : 0, b = d() * TAU, u = Math.cos(b) * q, v = Math.sin(b) * q * lean, X = x + u * Math.cos(a) - v * Math.sin(a), Z = z + u * Math.sin(a) + v * Math.cos(a), out = by(X, Z)[1];
      const across = i ? Math.min(most * .8, SIZE.strayAcross[0] * d.in(.28, 1.5) * (1 - .35 * q / wide)) : most, r = across / 2; if (out > -r * .6 || height(X, Z) > .05 || !free(X, Z, r)) continue;
      const k = fits(r, d() > .85 ? [...FLAT, ...LOOSE] : r < .16 ? [...CRUMBS, 24, 25] : BUNCH, .3);
      drop(X, Z, r, { k, small: r < .32, dim: .7, bright: d.in(.8, .94), high: d.in(.7, 1.2), tilt: [d.in(-.3, .3), d.in(-.3, .3)] });
    }
  };
  for (let n = ALL / 12 * SIZE.strayTuftsPerFootNear; n > 0;) {                                 // most of them fell there beside the wool
    const t = d() * ALL, k = Math.round(d.in(2, 9)), f = foot(t); strew(...spot(t, f + .4 + d() ** 1.8 * SIZE.strayNearTo), k, d.in(.8, 2.6), d.mid(SIZE.strayAcross) * d.in(.45, 1)); n -= k;
  }
  for (let n = ALL / 12 * SIZE.strayTuftsPerFootFar; n > 0;) {
    const k = Math.round(d.in(1, 4)); strew(...spot(d() * ALL, d.in(SIZE.strayNearTo, SIZE.strayFarTo)), k, d.in(.6, 2), d.mid(SIZE.strayAcross) * d.in(.35, .75)); n -= k;
  }
  /* and bits of it hang in the joints, pressed in by shoes */
  for (const [a, b] of floor.wood?.seams || []) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = d.in(3, 9); t < l - 3; t += d() < .15 ? d.in(.2, 1) : d.in(2.5, 9)) {
      const x = mix(a[0], b[0], t / l) + d.in(-.07, .07), z = mix(a[1], b[1], t / l) + d.in(-.07, .07), r = d.in(.05, .1) + .1 * d() ** 3; if (!free(x, z, .4)) continue;
      drop(x, z, r, { dim: .5, k: pick([...CRUMBS, 24, 25]), high: .4, fine: false, bright: d.in(.6, .84), small: true, tilt: [d.in(-.5, .5), d.in(-.5, .5)] });
    }
  }

  if (!tufts) { floor.add(S.mesh(), 'fluff'); return; }
  const boards = [x0 - D.rim, z0 - D.rim, x1 + D.rim, z1 + D.rim], at = [P.x[0] - 6 - g / 2, P.z[0] - 6 - g / 2, 1 / (W * g), 1 / (N * g)];
  /* the middling top as a picture for the shader: how high, how strong its lumps are there (none under the boards), and how it slopes */
  const half4 = new Uint16Array(W * N * 4), as = THREE.DataUtils.toHalfFloat, none = as(-LOW);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < W; i++, k += 4) {
    const x = P.x[0] - 6 + i * g, z = P.z[0] - 6 + j * g, y = mean[k / 4]; half4[k] = none; if (Math.min(x - x0, x1 - x, z - z0, z1 - z) > HIDE + 1) continue;
    const out = by(x, z)[1], [gx, gz] = slope(x, z, out < 0 ? .5 : .8);
    half4[k] = as(y); half4[k + 1] = as((out > 0 ? 1 : soft(-.05, .5, y)) * mix(.55, 1, soft(-.4, 1.6, out)) * mix(.4, 1, calmer(x, z))); half4[k + 2] = as(gx); half4[k + 3] = as(gz);
  }
  /* and a coarser one, how the bed's picture is laid there: which patch, and how much farther out */
  const A = Math.ceil(W / 2), B = Math.ceil(N / 2), lies4 = new Uint16Array(A * B * 4);
  for (let j = 0, k = 0; j < B; j++) for (let i = 0; i < A; i++, k += 4) {
    const x = at[0] + (i + .5) / A / at[2], z = at[1] + (j + .5) / B / at[3]; [way(x, z), ...farther(x, z)].forEach((v, c) => { lies4[k + c] = as(v); });
  }
  const table = (a, w, h) => {
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  };
  floor.add(wear(S.mesh(), bed, { mean: table(half4, W, N), laid: table(lies4, A, B) }, boards, at), 'fluff'); if (T.k) floor.add(wear(T.mesh(), tufts, null, boards, at), 'fluff');
}
