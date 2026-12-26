// What one dot of any surface looks like, and where a corner of its shape lies: the text of the programs the graphics chip runs for everything but the bed of wool.
// The light is worked out as three.js does it for its standard surfaces (a rough metal or paint after Cook, Torrance and Smith, the light that bounces about in its pores, film's
// own curve), so that a surface looks as real as there. But everything stands in the directions of the world, what two steps need is worked out once, and what a surface
// does not have is not in its text. A dot costs the iPad most of a picture's time, so every line here counts four million times.
import { SURE } from './sure.js';

export const LINES = 7;                      // so many lots of four numbers a surface has in the list, a to g: see lay in js/surfaces.js
export const list = many => `struct Line { vec4 a, b, c, d, e, f, g; }; layout(std140) uniform List { Line uList[${many}]; vec4 uEnd; };`;
/* The numbers all surfaces share go over in one block, those of a thing with every run: which lot of four, and where in it. The programs call them by their names */
export const PAGE = {
  uPool: [0], uEdge: [1], uLamp: [2], uPan: [3], uOver: [4], uWay: [5, 'xyz'], uSkyDim: [5, 'w'], uWhite: [6, 'xyz'], uDusty: [6, 'w'], uDust: [7, 'xyz'], uTurn: [7, 'w'], uBack: [8, 'xyz'], uFew: [8, 'w'], uTouchColor: [9, 'xyz'], uSkies: [9, 'w'],
  uBeam: [10, 'xy'], uSideLeft: [10, 'zw'], uSides: [11], uLampAxes: [12, 3], uEye: [15, 'xyz'], uBright: [15, 'w'], uAxis: [16, 'xyz'], uAbove: [17, 'xyz'], uKey: [18, 'xyz'], uBrow: [19, 'xyz'], uPaint: [20, 'xyz'], uToLamp: [21, 4], uCast: [24], uDust1: [25, 'xyz'], uDust2: [26, 'xyz'], uCell: [27, 'xy'], uRim: [27, 'zw'],
};
export const THING = { uState: [0, 'xyz'], uTouch: [0, 'w'], uMark: [1], uLit: [2, 'x'], uFade: [2, 'y'], uHas: [2, 'z'], uAway: [3, 'xyz'], uFaint: [3, 'w'] };
const LOTS = 28;
const names = (block, of) => Object.entries(of).map(([k, [i, at]]) => `#define ${k} ${at === 3 ? `mat3(${block}[${i}].xyz, ${block}[${i + 1}].xyz, ${block}[${i + 2}].xyz)` : at === 4 ? `mat3x4(${block}[${i}], ${block}[${i + 1}], ${block}[${i + 2}])` : `${block}[${i}]${at ? '.' + at : ''}`}`).join('\n');

export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp samplerCube; precision highp usampler2D;
layout(std140) uniform Page { mat4 uView, uProj; vec4 uAll[${LOTS}]; };      // the eye, and the numbers all surfaces share
uniform vec4 uThing[4];                                                      // those of the thing
${names('uAll', PAGE)}
${names('uThing', THING)}`;

/** Film's curve and the screen's own, for a color named v. short: without the straight piece at the dark end. */
export const film = (v, short = false) => `${v} = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * (${v} * uBright);
  { vec3 under_ = ${v} * (.983729 * ${v} + .4329510) + .238081; ${v} = (${v} * (${v} + .0245786) - .000090537) * (under_.yzx * under_.zxy) * (1. / (under_.x * under_.y * under_.z)); }      // one division for all three
  ${v} = clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * ${v}, 0., 1.);
  ${short ? `${v} = max(vec3(0.), pow(${v}, vec3(.41666)) * 1.055 - .055);` : `${v} = max(pow(${v}, vec3(.41666)) * 1.055 - .055, min(${v} * 12.92, .04045));`}`;

/* What a corner hands on to the dots costs an iPad twice: it is kept for all corners before the first dot is drawn. So only this goes over: where it is, which way it looks, its tint, where it lies
   on its picture, its soft light, and one number that says which line of the list and which surroundings are its own. All the rest every dot works out from these. */
export const corners = (H = {}) => `${HEAD}
in vec3 position; in vec4 normal; in vec2 uv;      // normal.w = which surface
in vec4 aTint;   // color laid over the surface and, in w, how much of the sky reaches this point (from Blender); both as square roots
in vec4 aSoft;   // the same from the page, for everything together: doors on, doors off, see-through; w = which surroundings, for a part inside
out vec3 vNormal, vAt; out vec4 vTint, vPlace;
${H.corner?.more || ''}
invariant gl_Position;      // two programs put the same corner a hair apart on Apple's chips, unless both promise this
void main() {
  vAt = position + uAway; vNormal = normalize(normal.xyz); vTint = aTint;
  vPlace = vec4(uv, mix(dot(aSoft.rgb, uState) / max(1e-4, uState.x + uState.y + uState.z), 1., .7 * uLit), floor(normal.w * 32767. + .5) * 8. + floor(aSoft.a * 255. + .5));      // what is picked stands alone: no shade is left of what faded away
  ${H.corner?.main || ''}
  gl_Position = uProj * (uView * vec4(vAt, 1.));
}`;

/* The lamp is not a point: its shadows are sharp where things touch and go soft with distance. First look how far off the things in the way are,
   then blend over a width that fits. The surface's own slope is taken along, so that nothing shades itself. AT_POINTS: worked out for the points of a shape (js/live/wool.js),
   not for every dot of the screen: more looks, always the same ones. PALE: for what is faded almost to nothing (js/faint.js), a few less. */
export const ROUNDS = 4, GOLD = .61803399;      // the rounds of looks in one sharp picture; and from one round to the next this part of a turn
const TURN = 2.3999632, OTHER = 1.7, spin = a => `mat2(${Math.cos(a)}, ${Math.sin(a)}, ${-Math.sin(a)}, ${Math.cos(a)})`;      // every look goes a fixed part of a turn farther round; the second ones begin at another place than the first
/* While something moves it is always the same number of looks. Then it is known beforehand where each falls, as part of the width: across, up and straight. So a look is one line, and the chip has a third of the work */
const places = (n, from) => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + .5) / n), a = from + i * TURN; return [r * Math.cos(a), r * Math.sin(a), r].map(v => v.toFixed(7)); });
const look = ([x, y]) => `at + dot(rise, vec2(${x}, ${y})) - textureLod(map, p.xy + go.xy * (${x}) + go.zw * (${y}), 0.).r * uLamp.z`;
const away = n => places(n, 0).map(k => `      gap = ${look(k)}; if (gap > 4.55 * ${k[2]}) { way += gap; hit += 1.; }`).join('\n'), round = n => places(n, OTHER).map(k => `    s += step(${look(k)}, 0.);`).join('\n') + `\n    return s / ${n}.;`;      // 4.55: as below, .35 * .5 * 26
export const SHADOW = `${SURE}
#ifdef AT_POINTS
const int AWAY_ = 24, ROUND_ = 64, ROUNDS_ = 1; float turn_() { return 0.; }
#else
/* So many looks for the still picture, and so many rounds of them: each of its eight pictures looks where four of build 1's 32 did. So its soft shadows are the same, dot for dot. With as many looks
   spread in another way there was more grain in them, or fine lines */
const int AWAY_ = 12, ROUND_ = 20, ROUNDS_ = ${ROUNDS};
float turn_() { return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) - min(0., uFew); }
#endif
float lampShadow(sampler2D map, vec3 p, vec2 slope) {      // p = the place in the lamp's picture
  if (p.x < uCast.x || p.y < uCast.y || p.x > uCast.z || p.y > uCast.w || p.z > 1.) return 1.; float lean = length(slope), bias = .012 + .008 * lean;          // inches
  float sure = surely(p, slope, lean, bias); if (sure >= 0.) return sure;
  float turn = turn_() * 6.2831853, wide = 26. * uLamp.w, way = 0., hit = 0., gap, g = 0., s = 0., least = max(.045, 1.7 / (uLamp.x * float(textureSize(map, 0).x))); vec2 first = vec2(cos(turn), sin(turn));      // least: never sharper than about two dots of the shadow picture, or they show as steps
#ifndef AT_POINTS
#ifndef PALE
  if (uFew > .5)
#endif
  {      // while something moves. go: the width across and up in the lamp's picture; rise: how much the surface rises along them; at: how deep it lies
    vec2 a = first * wide, b = vec2(-a.y, a.x), rise = vec2(dot(slope, a), dot(slope, b)); vec4 go = vec4(a * uLamp.xy, b * uLamp.xy); float at = p.z * uLamp.z - bias;
    if (sure > -1.5) {
#ifdef PALE
${away(4)}
#else
${away(7)}
#endif
    }
    if (hit < .5) {      // nothing: and close by, does anything touch it?
      vec2 r = rise * (least / wide); vec4 o = go * (least / wide); g = at - textureLod(map, p.xy, 0.).r * uLamp.z;
      g = max(max(g, at + r.x - textureLod(map, p.xy + o.xy, 0.).r * uLamp.z), at - r.x - textureLod(map, p.xy - o.xy, 0.).r * uLamp.z);
      g = max(max(g, at + r.y - textureLod(map, p.xy + o.zw, 0.).r * uLamp.z), at - r.y - textureLod(map, p.xy - o.zw, 0.).r * uLamp.z);
      if (g <= 0.) return 1.; way = g; hit = 1.;
    }
    float w = clamp(way / hit * uLamp.w, least, wide) / wide; rise *= w; go *= w;
#ifdef PALE
${round(5)}
#else
${round(9)}
#endif
  }
#endif
#ifndef PALE
  float A = float(AWAY_), B = float(ROUND_), sum = 0.; const mat2 on = ${spin(TURN)};
  for (int k = 0; k < ROUNDS_; k++) {      // whole numbers and a fixed end: Safari guards every other loop with a write to memory
    vec2 d = first; way = hit = g = s = 0.;
    if (sure > -1.5) for (int j = 0; j < AWAY_; j++) {
      float r = sqrt((float(j) + .5) / A) * wide; vec2 o = d * r; d = on * d;
      gap = (p.z - textureLod(map, p.xy + o * uLamp.xy, 0.).r) * uLamp.z + dot(slope, o) - bias;
      if (gap > r * .35 / uLamp.w * .5) { way += gap; hit += 1.; }
    }
    if (hit < .5) {
      d = vec2(0.); for (int j = 0; j < 5; j++) { g = max(g, (p.z - textureLod(map, p.xy + d * uLamp.xy, 0.).r) * uLamp.z + dot(slope, d) - bias); d = j < 1 ? vec2(-first.y, first.x) * least : vec2(-d.y, d.x); }
      way = g; hit = 1.;
    }
    if (way > 0.) {
      float w = clamp(way / hit * uLamp.w, least, wide); d = ${spin(OTHER)} * first;
      for (int j = 0; j < ROUND_; j++) {
        float r = sqrt((float(j) + .5) / B) * w; vec2 o = d * r; d = on * d;
        s += step((p.z - textureLod(map, p.xy + o * uLamp.xy, 0.).r) * uLamp.z + dot(slope, o) - bias, 0.);
      }
    } else s = B;
    sum += s; first = ${spin(GOLD * 2 * Math.PI)} * first;
  }
  return sum / (B * float(ROUNDS_));
#endif
}`;

/* What it mirrors: the attic, or inside a unit the surroundings of that part. Duct board's foil and new zinc have an attic of their own */
export const MIRROR = { inside: `uniform samplerCube uRoom1, uRoom2, uRoom3, uRoom4, uRoom5, uRoom6, uRoom7;
vec3 mirror(vec3 d, float l, int room) {
  if (room < 4) { if (room < 2) return room < 1 ? textureLod(uSky, d, l).rgb : textureLod(uRoom1, d, l).rgb; return room < 3 ? textureLod(uRoom2, d, l).rgb : textureLod(uRoom3, d, l).rgb; }
  if (room < 6) return room < 5 ? textureLod(uRoom4, d, l).rgb : textureLod(uRoom5, d, l).rgb; return room < 7 ? textureLod(uRoom6, d, l).rgb : textureLod(uRoom7, d, l).rgb;
}`, waves: 'uniform samplerCube uFoil;\nvec3 mirror(vec3 d, float l, int room) { return textureLod(uFoil, d, l).rgb; }', open: 'vec3 mirror(vec3 d, float l, int room) { return textureLod(uSky, d, l).rgb; }' };

export const LOW = `
float within(float a, float b, float x, float w) { return smoothstep(-w, w, x - a) * smoothstep(-w, w, b - x); }
vec3 lowMirror(vec3 P, vec3 R, vec3 c, float r) {      // the floor of a drain pan mirrors the lit front of the box over it, that box's shaded underside, and its own walls: the lamp comes from the left front
  float k = .06 + r * .5;
  if (R.z < -.01 && P.z > uOver.w) { float t = (uOver.w - P.z) / R.z, w = .1 + t * k; vec3 H = P + R * t; c = mix(c, vec3(.52, .51, .49), within(uOver.x, uOver.y, H.x, w) * smoothstep(-w, w, H.y - uOver.z) * smoothstep(-w, w, uOver.z + 17.5 - H.y)); }
  if (R.y > .01) { float t = (uOver.z - P.y) / R.y, w = .1 + t * k; vec3 H = P + R * t; c = mix(c, vec3(.075, .073, .071), within(uOver.x, uOver.y, H.x, w) * within(0., uOver.w, H.z, w)); }
  float tx = max(0., (R.x < 0. ? uPan.x - P.x : uPan.y - P.x) / (R.x < 0. ? min(R.x, -.001) : max(R.x, .001))), tz = max(0., (R.z < 0. ? uPan.z - P.z : uPan.w - P.z) / (R.z < 0. ? min(R.z, -.001) : max(R.z, .001)));
  vec3 X = mix(vec3(.42, .43, .44), vec3(.10, .103, .108), step(R.x, 0.)), Z = mix(vec3(.10, .103, .108), vec3(.24, .245, .25), step(R.z, 0.));
  float t = min(tx, tz), w = .06 + t * k * .8; return mix(c, mix(X, Z, smoothstep(-w, w, tx - tz)), smoothstep(-w, w, 2. - P.y - R.y * t));
}`;

/* Coil fins, 14 to the inch and more, drawn as lines instead of shapes. Up close one looks between them: the far side of each gap shows, dark
   deeper down. From far away the lines blend into their own average, so nothing shimmers. u runs across the fins. */
const FINS = `
  {
    float u = p.x * uList[i].g.y, w = fwidth(u); vec2 a = dFdx(p), b = dFdy(p);
    vec3 across = normalize(ax * b.y - ay * a.y) * sign(a.x * b.y - a.y * b.x); float vx = dot(V, across), vz = max(.05, dot(V, N));
    float slope = vz / max(.02, abs(vx));                         // how deep one sees for each step across
    float s = fract(u), gap = vx > 0. ? 1. - s : s;               // way to the fin that is hit, in fins
    float seen = exp(-gap * slope * .55), all = (1. - exp(-slope * .55)) / (slope * .55);
    float line = .035, each = .7 + .6 * fract(sin(floor(u + .5) * 12.9898) * 43758.5453);                                 // half a fin's edge with its burr, in fins; no two stand alike
    float edge = 3.2 * clamp((line + .5 * w - min(s, 1. - s)) / max(w, 1e-3), 0., min(1., 2. * line / max(w, 1e-3)));      // a thin bright line, as much of it as falls into this point of the screen
    float shade = min(1.7, mix(seen * .8 + edge * each, all * .72 + 4.6 * line, smoothstep(.3, .9, w)));
    col *= .05 + .95 * shade; metal *= .4 + .6 * min(1., shade);
  }`;

const QUILT = `
  {
    // which pillow this is, by the three sets of threads round it (as in the picture facing-n: rings, and two that lean, 1/2 inch apart), and where on it
    vec2 inch = uvN * vec2(7.464, 8.); vec3 cell = vec3(inch.x * uList[i].g.y, (inch.y + inch.x * .268) * 2., (inch.y - inch.x * .268) * 2.), no = floor(cell), on = cell - no - .5;
    vec4 own4 = fract(sin(vec4(dot(no, vec3(12.99, 78.23, 37.72)), dot(no, vec3(39.35, 11.14, 83.16)), dot(no, vec3(73.16, 52.24, 9.15)), dot(no, vec3(26.65, 61.53, 47.91)))) * 43758.55);
    vec2 bulge = vec2(on.x + .5 * (own4.y - .5), on.y + on.z + .5 * (own4.z - .5)) * .35 * (.6 + .8 * own4.x), tip = (own4.xy + own4.zw - 1.) * .21; mat2x3 along = mat2x3(T, B);
    float dot1 = max(fwidth(cell.x), .5 * fwidth(cell.y));      // one point of the screen, in pillows. From far off each leans less and the foil is duller, or its light and dark patches would break up into hard flecks; and they go before they would flicker
    quilted = 1. - smoothstep(.35, .8, dot1); afar = smoothstep(.06, .25, dot1); pillow = normalize(N + along * (bulge + tip));
    col *= 1. - .3 * afar * smoothstep(.04, .3, length(bump));      // from far off the threads show as darker lines, close up as fine bright ridges
    glint = vec2(mix(.0002, .0005, afar) + .012 * dot1 * dot1, mix(.3, 2.4, afar) * pow(own4.w, 8.));      // few glint, and those strongly; close up as fine points
    float flat1 = 1. - abs(dot(N, V)); flat1 *= flat1;      // seen flat, one sees mostly the slopes that face the eye
    N = normalize(N + mix(.08, .3, afar) * flat1 * V + quilted * (1. + mix(-.75, 2. - 1.2 * onTop, afar) * flat1) * (along * (mix(.07, .18, afar) * bulge + mix(.03, .06, afar) * tip)));
    rough += .09 * afar + .05 * (1. - quilted);
  }`;

/* What js/live lays over a surface of its own (its dress): statements for the places named here, in place of these */
const BARE = { more: '', picture: 'col *= texture(uPicture, p).rgb;', tinted: '', bumped: '', sky: '', total: '', fall: () => 'float nl = clamp(n0, 0., 1.);', faces: 'dot(N, L) > 0.', skyward: 'N', gleams: true };

/**
 * The dot part, for what stands solid (uFaint = 2) and for what is faded so far. clear: a surface one sees through; behind: only where it is, once its own picture has cut it out; inside: it stands in a unit; picture: it has one of its own; fades: a label; fins, waves, foil, quilt, low: see kinds in js/surfaces.js; many = lines in the list.
 * H = the dress. All names in it are the ones used here: col, rough, metal; p = where on its picture, in inches or as it lies; N0, N = which way it looks, without and with its bumps; V = to the eye; sky = how much of the sky gets there.
 */
export function dots({ clear, behind, inside, picture, fades, fins, waves, foil, quilt, low, dull, many }, dress) {
  const H = { ...BARE, ...dress }, on = (is, text) => is ? text : '', way = { faded: behind ? 'true' : 'faded_', inside }, of = k => typeof H[k] === 'function' ? H[k](way) : H[k];
  /* after Cook, Torrance and Smith. The second lamp hangs right beside the eye: what a surface seen flat mirrors more (fr) is always nothing there, and the way halfway between the two is all but the eye's own */
  const lamp = first => `{
    ${first ? 'vec3 light = uKey * lampHere; float n0 = dot(N, L), lv = dot(L, V), k = inversesqrt(max(1e-8, 2. + 2. * lv)), vh = clamp((1. + lv) * k, 0., 1.), fr = exp2((-5.55473 * vh - 6.98316) * vh);'
    : 'vec3 light = uBrow * mix(.3, 1., smoothstep(.90, .995, dot(V, uAxis))); float n0 = dot(N, L2), aside = 1. - dot(L2, V), k = .5 + aside * (.125 + aside * (.046875 + .0195 * aside));'} ${H.fall(first)}
    light *= nl; direct += light * ${first ? '(.96 - .96 * fr)' : '.96'};${on(H.gleams, ` float nh = clamp((n0 + nv0) * k, 0., 1.), d = nh * nh * (a2 - 1.) + 1.; gleam += light * (${first ? '(f0 * (1. - fr) + fr)' : 'f0'} * (a2 / (6.2831853 * d * d * max(nl * gv + nv * sqrt(a2 + (1. - a2) * nl * nl), 1e-6))));`)}
  }`;
  const start = `${HEAD}
${list(many)}      // the list of all surfaces. uEnd: a block that holds one long list and nothing else becomes a picture on a Windows laptop, the seventeenth there, and that ends Chrome's graphics
uniform sampler2D uDirt, uShine, uLamps; uniform samplerCube uSky; ${picture ? 'uniform sampler2D uPicture;' : 'uniform sampler2DArray uColors;'} uniform sampler2DArray uBumps, uShines;      // uDirt: r large uneven shine, g fine dust, b scratches and specks; uShine: three's table of how much a rough surface gives back; the stacks
in vec3 vNormal, vAt; in vec4 vTint, vPlace; out vec4 dot_;
${SHADOW}
${inside ? MIRROR.inside : waves ? MIRROR.waves : MIRROR.open}
${on(low, LOW)}
${H.more}
void main() {
  // which surface it is: its line in the list; which surroundings are its own
  int code = int(vPlace.w + .5), i = code >> 3, room = code & 7, has = int(uHas); vec4 a = uList[i].a, b = uList[i].b; vec2 p = vPlace.xy;
  float rough = a.a, metal = ${dull ? '0.' : 'b.z'}, gain = ${dull ? '1.' : 'room > 0 && metal > .4 ? 2.3 : 1.'}, glow = 0., alpha = min(1., uFaint), flat_ = 1.; bool faded_ = uFaint < 1.5;      // inside a unit metal has a little more to mirror. flat_: how much of its bumps is left
  vec3 col = a.rgb, N0 = normalize(vNormal), N = N0, toEye = uEye - vAt; float far = dot(toEye, toEye), near1 = inversesqrt(far); vec3 V = toEye * near1; far *= near1;
  vec3 ax = dFdx(vAt), ay = dFdy(vAt), nx = dFdx(N0), ny = dFdy(N0);
  // the pattern round its own color, and its tint
  ${picture ? of('picture') : `vec3 tone = vec3(1.); vec2 uvM = p; if ((has & 1) > 0) { vec4 d = uList[i].d, e = uList[i].e; uvM = e.x < 0. ? vec2(-e.x * p.y, -e.y * p.x) : p * e.xy; tone = d.a + texture(uColors, vec3(uvM, e.z)).rgb * d.rgb; glow = e.w; col *= max(vec3(0.), tone); }`}
  ${on(fades, 'col = mix(col, uPaint, smoothstep(0., .8, uFade));      // a label that fades takes the paint\'s color first: strong print would stay as a dark plate on a door that is nearly gone')}
  col *= vTint.rgb * vTint.rgb;
  ${of('tinted')}`;
  return behind ? start + '\n  dot_ = vec4(1.);\n}' : start + `
  if ((has & 4) > 0) { vec4 f = uList[i].f; f.z *= .25; rough *= max(.2, 4. * fract(f.z) - 1. + f.w * texture(uShines, vec3(f.x < 0. ? vec2(-f.x * p.y, -f.y * p.x) : p * f.xy, f.z)).g); }
  // its bumps. On a tight bend the paint's grain would fray the edge
  ${on(quilt, 'vec2 uvN, bump; vec3 T, B;')}
  if ((has & 2) > 0) {
    vec4 c = uList[i].c; ${quilt ? '' : 'vec2 '}uvN = c.x < 0. ? vec2(-c.x * p.y, -c.y * p.x) : p * c.xy; vec3 m = texture(uBumps, vec3(uvN, c.z)).xyz * 2. - 1.; vec2 sx = dFdx(uvN), sy = dFdy(uvN); ${on(quilt, 'bump = m.xy;')}
    vec3 u = cross(ay, N0), v = cross(N0, ax)${quilt ? '; T' : ', T'} = u * sx.x + v * sy.x${quilt ? '; B' : ', B'} = u * sx.y + v * sy.y; float s = inversesqrt(max(1e-30, max(dot(T, T), dot(B, B)))), much = b.w * flat_;
    if (far * c.w > .75) much *= 1. - .75 * smoothstep(.75, 1.5, far * c.w);
    if (metal <= .5) { vec3 fn = abs(nx) + abs(ny), fa = abs(ax) + abs(ay); float bend = dot(fn, fn), of_ = max(1e-8, dot(fa, fa)); if (bend > 9. * of_) much *= 1. - .65 * smoothstep(3., 10., sqrt(bend / of_)); }
    ${quilt ? 'T *= s; B *= s;' : 'much *= s;'} N = normalize(T * (m.x * much) + B * (m.y * much) + N0 * m.z);
  }
  ${of('bumped')}${on(fins, FINS)}
  // how much of the sky gets here. Inside a cabinet: Blender's number is for doors off; with the doors on almost nothing gets in; seen through, it is lighter all over
  float baked = vTint.a * vTint.a, sky = baked, ${inside ? 'open = min(1., uState.y + uState.z)' : 'soft = vPlace.z'}; if (uState.z > 0.) sky = mix(sky, pow(max(sky, 1e-3), .55), uState.z);
  sky = ${inside ? 'sky * mix(.16, 1., open)' : 'min(sky, soft)'};
  ${of('sky')}
  // dust on what looks up, and uneven shine: the dirt picture laid on from above, from the left and from the front, each as much as the surface looks that way. A flat face takes it from one side alone, a round one from two. l: in which of its smaller steps
  vec3 q = N * N, k3 = q * q * abs(N); k3 = max(k3 - .01 * (k3.x + k3.y + k3.z), 0.); k3 *= 1. / (k3.x + k3.y + k3.z); vec3 big = vec3(0.); float near = 0., up = smoothstep(.45, .97, N.y), fine = .5; ${on(foil, 'float onTop = smoothstep(.75, .95, N.y);')}
  if (k3.y > 0.) { float l = .5 * log2(max(dot(ax.xz, ax.xz), dot(ay.xz, ay.xz))) + 3.99; big += k3.y * textureLod(uDirt, vAt.xz * .031, l).rgb; near += k3.y * textureLod(uDirt, vAt.xz * .071 + .13, l + 1.2).r; if ((has & 16) > 0 && up * b.x > 0.) fine = textureGrad(uDirt, vAt.xz * .19 + .37, ax.xz * .19, ay.xz * .19).g; }
  if (k3.x > 0.) { float l = .5 * log2(max(dot(ax.zy, ax.zy), dot(ay.zy, ay.zy))) + 3.99; big += k3.x * textureLod(uDirt, vAt.zy * .031, l).rgb; near += k3.x * textureLod(uDirt, vAt.zy * .071 + .13, l + 1.2).r; }
  if (k3.z > 0.) { float l = .5 * log2(max(dot(ax.xy, ax.xy), dot(ay.xy, ay.xy))) + 3.99; big += k3.z * textureLod(uDirt, vAt.xy * .031, l).rgb; near += k3.z * textureLod(uDirt, vAt.xy * .071 + .13, l + 1.2).r; }
  ${on(waves, `{      // thin foil never lies flat: slow waves, so that one face runs from bright to dark
    vec3 a = vAt * .11, slow = sin(vec3(a.x * 2.1 + a.y * 2.7 + a.z, a.z * 2.3 - a.y * 2.2 + a.x * 1.3, a.x * 2.9 - a.z * 1.7 + a.y) + 1.6 * sin(a.yzx * 1.3 + 1.1)), wave = slow * .5 + .22 * sin(slow.zxy * 2.6 + a.zxy * 3.7);
    ${on(foil, `wave += ${quilt ? '.05' : '.09'} * sin(vAt.yzx * .83 + 2.3 * slow.zxy + 1.7 * sin(vAt.zxy * .47));`)}
    N = normalize(N + uList[i].g.x * (wave - N * dot(wave, N)));
  }`)}
  ${on(foil, `float quilted = ${quilt ? '0.' : '1.'}, afar = 0.;`)} ${on(quilt, 'vec2 glint = vec2(1.); vec3 pillow = vec3(0.);' + QUILT)}
  float d = uDusty * b.x * (up * (.62 + .16 * big.r + .26 * near) * mix(.45 + .95 * fine, .92, .7 * step(.95, metal)) + .16 * big.r * (1. - baked));      // on bright metal a haze more than grains; and a little of it in the corners
  float pale = smoothstep(.015, .22, dot(col, vec3(.2126, .7152, .0722))); d = clamp(d * mix(.42, 1., pale), 0., .85);
  rough = clamp(rough * (1. + b.y * (.45 * (big.r + near - 1.) + .12 * (big.b - .5))), .04, 1.);
  col = mix(col, uDust1 + uDust2 * pale, d);      // on what is dark it is grayer
  rough = mix(rough, .96, min(1., d * mix(1.35, .45, metal))); metal *= 1. - d;      // between the grains a dusty metal still mirrors

  // the lamps' light. Their gleam is as wide as the lamp is, not a dot; and a bend that runs through a dot of the screen makes it wider
  rough = max(rough, .045); if (dot(nx, nx) + dot(ny, ny) > 1e-9) { vec3 x = max(abs(mat3(uView) * nx), abs(mat3(uView) * ny)); rough = min(1., rough + max(x.x, max(x.y, x.z))); }
  vec3 dull = col * (1. - metal), direct = vec3(0.), gleam = vec3(0.); ${dull ? 'float f0 = .04' : 'vec3 f0 = mix(vec3(.04), col, metal)'}; vec3 toLamp = uPool.xyz - vAt; float wide = min(1., sqrt(rough * rough + .05)), a2 = wide * wide, nv0 = dot(N, V), nv = clamp(nv0, 0., 1.), lampHere = 0.; a2 *= a2;
  vec2 back = texture(uShine, vec2(wide, nv)).rg; float ess = back.x + back.y, gv = sqrt(a2 + (1. - a2) * nv * nv), by = inversesqrt(dot(toLamp, toLamp)); vec3 L = toLamp * by, L2 = normalize(toEye + uAbove);      // the lamp's light comes from where it hangs; the one on the viewer's forehead a hand above the eye, so it draws a hot spot and falls off to the sides
  if (${quilt ? 'true' : H.faces}) {      // what looks away from the lamp gets no light from it, whatever stands between. It hangs near: what is closer to it is brighter, and it shines in a beam
    vec3 n = uLampAxes * N0; n.z = max(abs(n.z), .22); by *= uPool.w;
    lampHere = by * by * mix(uBeam.x, 1., smoothstep(.74, .99, dot(L, uWay))) * lampShadow(uLamps, vec4(vAt + vNormal * .05, 1.) * uToLamp, clamp(n.xy * (1. / n.z), -4., 4.));
  }
  if (lampHere > 0.) ${lamp(true)}
  ${lamp(false)}
  direct *= dull * .31830989; gleam *= 1. + f0 * (1. / ess - 1.); gleam *= 1. / (1. + .5 * max(gleam.r, max(gleam.g, gleam.b)));      // as film does: the brightest gleam still keeps its drawing
  ${on(low, 'gleam *= .5 * max(.2, tone.g);      // new zinc glows softly, and its crystals stay visible in it')}
  ${on(foil, `float topmost = smoothstep(.75, .95, N0.y); gleam *= mix(.8, ${quilt ? 'mix(.4, .35, afar)' : '.35'}, topmost);`)}
  ${on(quilt, 'if (quilted > 0.) gleam += quilted * glint.y * .002 / glint.x * dot(exp((vec2(dot(pillow, normalize(L + V)), dot(pillow, normalize(L2 + V))) - 1.) / glint.x), vec2(lampHere, .7));      // every pillow shows each of the two lamps as one small dot, where it happens to lean the right way')}

  // the soft light of the surroundings comes from the sky picture, reflections from what is round it; both held back where the sky cannot get
  vec3 soft_ = textureLod(uSky, ${inside ? 'mix(N, vec3(0., .18, 1.), .75 * (1. - baked))' : H.skyward}, 5.).rgb * (uSkyDim * gain * uSkies);      // inside, light comes in through the door opening
  float r2 = rough * rough; vec3 shine = mirror(mix(2. * nv0 * N - V, N, r2 * r2), 5. * rough * (2. - rough), room) * (gain * uSkies);
  ${on(foil, `shine *= mix(1., .66, afar); shine /= 1. + mix(1.5, .6, afar) * max(0., dot(shine, vec3(.2126, .7152, .0722)) - .25); shine *= 1. - .3 * topmost;${on(quilt, ' shine *= mix(.8, 1., quilted);')}      // foil that mirrors something pale would look like white paint: the brighter, the more it is held back, from far off more so, and what lies on top a little more`)}
  ${on(low, 'if (vAt.y < 1. && vAt.x > uPan.x - .2 && vAt.x < uPan.y + .2 && vAt.z > uPan.z - .2 && vAt.z < uPan.w + .2 && N.y > .8) shine = mix(shine, lowMirror(vAt, reflect(-V, normalize(mix(N0, N, .3))), shine, rough), min(1., uPan.y));')}
  float one = .04 * back.x + back.y, lost = 1. - ess, more = one * .0857142 / (1. - lost * .0857142) * lost;
  float o = mix(${inside ? 'mix(.035, .16, open)' : '.035'}, 1., sky); vec2 off = vAt.xz - uPool.xz + uPool.w * uWay.xz;
  float under = mix(1.4, .5, smoothstep(2., 30., vAt.y)) * mix(uBeam.y, 1.12, exp2(dot(off, off) * -.000400748)) * (.94 + .12 * big.r);      // in the shade most light comes back from the lit floor: more of it low down, and near the lamp's spot
  vec3 ambient = dull * max((1. - one - more) * soft_, vec3(1., .96, .9) * (mix(.25, .42, smoothstep(.55, .95, rough)) * (.78 + .44 * smoothstep(-1., 1., N.y)) * under)) * (o * (1. + glow));      // a white thing in the shade is gray, not brown
  float so = o; if (rough < .6) so = clamp(pow(nv + o, exp2(-16. * rough - 1.)) - 1. + o, 0., 1.);${on(inside, ' so = mix(so, 1., .35 * open);')}
  vec3 back_ = shine * one + soft_ * more;
  ${on(!dull, `if (metal > 0.) { vec3 oneM = col * back.x + back.y, avg = col * .952381 + .047619, under_ = 1. - lost * avg; back_ = mix(back_, shine * oneM + soft_ * (oneM * avg * (under_.yzx * under_.zxy) * (lost / (under_.x * under_.y * under_.z))), metal); }      // a metal in its own color`)}
  shine = back_ * so;
  ${H.total}
  vec3 out_ = (direct + ambient + gleam + shine) * uWhite * (1. + .28 * uLit);
  // marks and touch, before the picture is toned
  float rim = 0.; if (faded_ || uMark.w > 0. || uTouch > 0.) rim = pow(1. - min(1., abs(nv0)), 2.2);
  if (uMark.w > 0. || uTouch > 0.) {
    out_ = mix(out_, uMark.rgb * (.37 + .9 * dot(out_, vec3(.2126, .7152, .0722))), min(1., uMark.w * (.7 + .2 * rim)));      // a flat film, not a shine: amber on a shiny part would pass for brass
    out_ += uTouchColor * uTouch * (.05 + .3 * rim);
  }
  if (faded_) alpha = clamp(alpha * (1. + ${clear ? '.8' : '2.6'} * rim), 0., 1.);
  ${on(clear, 'vec3 bright = gleam + shine; float most = min(1., max(bright.r, max(bright.g, bright.b)) * uWhite.g); out_ = (out_ * alpha + bright * uWhite * (1. - alpha)) / max(1e-3, max(alpha, most)); alpha = max(alpha, most);')}
  // film's curve, the screen's own, and the piece of floor fades into the page
  ${film('out_')}
  vec2 e = (vAt.xz - uEdge.xy) * uRim; e *= e; float s = dot(e, e); if (s > .2998) out_ = mix(out_, uBack, smoothstep(.74, 1., sqrt(sqrt(s))));
  dot_ = vec4(out_, alpha);
}`;
}

/* Only where things are: their depth, the lamp's shadow picture (what fades out throws a thinner one: fewer and fewer grains of it, which the soft edge blends), and one plain color for the marks. */
export const PLACE = `${HEAD}
in vec3 position; invariant gl_Position;
void main() { gl_Position = uProj * (uView * vec4(position + uAway, 1.)); }`;
export const DEPTH = `#version 300 es
precision mediump float; out vec4 dot_; void main() { dot_ = vec4(1.); }`;
export const INK = `#version 300 es
precision highp float; uniform vec4 uThing[4]; out vec4 dot_; void main() { dot_ = vec4(uThing[1].rgb, 1.); }`;
export const SEEN = `#version 300 es
precision highp float; layout(std140) uniform Lamp { mat4 uView, uProj; }; uniform vec4 uThing[4]; in vec3 position; void main() { gl_Position = uProj * (uView * vec4(position + uThing[3].xyz, 1.)); }`;
export const GRAINS = `#version 300 es
precision highp float; uniform vec4 uThing[4]; out vec4 dot_; void main() { if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= uThing[3].w) discard; dot_ = vec4(1.); }`;
export { LOTS };
