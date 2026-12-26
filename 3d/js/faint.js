// What a surface looks like that is faded almost to nothing, while something moves. At so little of its strength nobody can tell how finely its light was worked out, so most of that
// is done for its corners only, and every dot has less than half the work of js/dots.js. The still picture takes the full program again.
import { HEAD, LOW, MIRROR, SHADOW, film, list } from './dots.js';

export const FAINT = .24;                    // what is stronger than that takes the full program

/** Not for all: quilted foil, fins, half clear plastic, pasted duct mastic and loose tufts are worth nothing without their own drawing, and they are small. */
export const canBeFaint = ({ quilt, fins, clear }, dress) => !quilt && !fins && !clear && (!dress || !!dress.faint);

/* For every corner: how much of the sky gets there, the dust on it, the soft light that reaches it, and how strong the work lamp is there if nothing stands in its way */
export const faintCorners = ({ inside, waves, foil, many }) => `${HEAD}
${list(many)} uniform samplerCube uSky;
in vec3 position; in vec4 normal; in vec2 uv; in vec4 aTint; in vec4 aSoft;
out vec3 vNormal, vAt, vDust; out vec4 vTint, vPlace, vLight;
invariant gl_Position;
void main() {
  vAt = position + uAway; vec3 N = normalize(normal.xyz); int line = int(normal.w * 32767. + .5); float room = floor(aSoft.a * 255. + .5), rough = uList[line].a.a; vec4 b = uList[line].b;
  float baked = aTint.a * aTint.a, sky = baked, open = min(1., uState.y + uState.z), up = smoothstep(.45, .97, N.y), under;
  if (uState.z > 0.) sky = mix(sky, pow(max(sky, 1e-3), .55), uState.z); sky = ${inside ? 'sky * mix(.16, 1., open)' : 'min(sky, mix(dot(aSoft.rgb, uState) / max(1e-4, uState.x + uState.y + uState.z), 1., .7 * uLit))'};
  vec3 grays = vec3(.2126, .7152, .0722); float pale = smoothstep(.015, .22, dot(uList[line].a.rgb * aTint.rgb * aTint.rgb, grays)), d = min(.85, uDusty * b.x * (.77 * up + .08 * (1. - baked)) * mix(.42, 1., pale)); vDust = mix(vec3(dot(uDust, grays)), uDust, mix(.35, 1., pale)) * d;
  ${waves ? `{ vec3 a = vAt * .11, slow = sin(vec3(a.x * 2.1 + a.y * 2.7 + a.z, a.z * 2.3 - a.y * 2.2 + a.x * 1.3, a.x * 2.9 - a.z * 1.7 + a.y) + 1.6 * sin(a.yzx * 1.3 + 1.1)), wave = slow * .5 + .22 * sin(slow.zxy * 2.6 + a.zxy * 3.7);
    ${foil ? 'wave += .09 * sin(vAt.yzx * .83 + 2.3 * slow.zxy + 1.7 * sin(vAt.zxy * .47));' : ''} vNormal = normalize(N + uList[line].g.x * (wave - N * dot(wave, N))); }` : 'vNormal = N;'}
  vec3 toLamp = uPool.xyz - vAt; float by = inversesqrt(dot(toLamp, toLamp)), near = by * uPool.w; vec2 off = vAt.xz - uPool.xz + uPool.w * uWay.xz;
  under = mix(1.4, .5, smoothstep(2., 30., vAt.y)) * mix(uBeam.y, 1.12, exp(-dot(off, off) / 3600.));
  vec3 soft = textureLod(uSky, ${inside ? 'mix(N, vec3(0., .18, 1.), .75 * (1. - baked))' : 'N'}, 5.).rgb * (uSkyDim * uSkies * (room > 0. && b.z > .4 ? 2.3 : 1.));
  vLight = vec4(max(.94 * soft, vec3(1., .96, .9) * (mix(.25, .42, smoothstep(.55, .95, rough)) * (.78 + .44 * smoothstep(-1., 1., N.y)) * under)) * (1. + uList[line].e.w), near * near * mix(uBeam.x, 1., smoothstep(.74, .99, dot(toLamp * by, uWay))));
  vTint = vec4(aTint.rgb, sky); vPlace = vec4(uv, d, float(line) * 8. + room);
  gl_Position = uProj * (uView * vec4(vAt, 1.));
}`;

export function faintDots({ inside, picture, fades, waves, foil, low, dull, many }, dress) {
  const H = { more: '', tinted: '', sky: '', total: '', ...dress }, on = (is, text) => is ? text : '', of = k => typeof H[k] === 'function' ? H[k]({ faded: 'true', inside }) : H[k];
  return `${HEAD}
${list(many)}
uniform sampler2D uDirt, uShine, uLamps; uniform samplerCube uSky; uniform sampler2DArray uBumps; ${picture ? 'uniform sampler2D uPicture;' : 'uniform sampler2DArray uColors;'}
in vec3 vNormal, vAt, vDust; in vec4 vTint, vPlace, vLight; out vec4 dot_;
#define PALE
${SHADOW}
${inside ? MIRROR.inside : waves ? MIRROR.waves : MIRROR.open}
${on(low, LOW)}
${H.more}
void main() {
  int code = int(vPlace.w + .5), i = code >> 3, room = code & 7; vec4 a = uList[i].a, b = uList[i].b; vec2 p = vPlace.xy;
  float rough = a.a, metal = ${dull ? '0.' : 'b.z'}, d = vPlace.z, sky = vTint.a, flat_ = 1.; vec3 col = a.rgb, N0 = normalize(vNormal), N = N0, toEye = uEye - vAt; float far = dot(toEye, toEye), near1 = inversesqrt(far); vec3 V = toEye * near1; far *= near1;
  ${picture ? 'col *= texture(uPicture, uList[i].d.xy + p * uList[i].d.zw).rgb;' : 'vec3 tone = vec3(1.); vec2 uvM = p; if ((int(uHas) & 1) > 0) { vec4 d = uList[i].d, e = uList[i].e; uvM = e.x < 0. ? vec2(-e.x * p.y, -e.y * p.x) : p * e.xy; tone = d.a + texture(uColors, vec3(uvM, e.z)).rgb * d.rgb; col *= max(vec3(0.), tone); }'}
  ${on(fades, 'col = mix(col, uPaint, smoothstep(0., .8, uFade));')}
  col *= vTint.rgb * vTint.rgb;
  ${of('tinted')}
  ${of('sky')}
  col = col * (1. - d) + vDust; rough = mix(rough, .96, min(1., d * mix(1.35, .45, metal))); metal *= 1. - d; vec3 nx = dFdx(N0), ny = dFdy(N0);
  if ((int(uHas) & 8) > 0) {      // crumpled foil would mirror as a plate does without its bumps, and plywood would lose its fine grain
    vec4 c = uList[i].c; vec3 ax = dFdx(vAt), ay = dFdy(vAt); vec2 uvN = c.x < 0. ? vec2(-c.x * p.y, -c.y * p.x) : p * c.xy; vec3 m = texture(uBumps, vec3(uvN, c.z)).xyz * 2. - 1.; vec2 sx = dFdx(uvN), sy = dFdy(uvN);
    vec3 u = cross(ay, N0), v = cross(N0, ax), T = u * sx.x + v * sy.x, B = u * sx.y + v * sy.y; m.xy *= b.w * flat_; N = normalize((T * m.x + B * m.y) * inversesqrt(max(1e-30, max(dot(T, T), dot(B, B)))) + N0 * m.z);
  }
  { vec3 x = max(abs(nx), abs(ny)); rough = min(1., rough + max(x.x, max(x.y, x.z))); }      // a bend that runs through a dot of the screen makes the gleam wider
  // both lamps
  ${dull ? 'float f0 = .04' : 'vec3 f0 = mix(vec3(.04), col, metal)'}; vec3 dull = col * (1. - metal), direct = vec3(0.), gleam = vec3(0.), L = normalize(uPool.xyz - vAt), L2 = normalize(toEye + uAbove); float r2 = rough * rough, wide = min(1., sqrt(r2 + .05)), a1 = wide * wide, a2 = a1 * a1, nv0 = dot(N, V), nv = clamp(nv0, 0., 1.), lit = 0., n1 = dot(N, L);
  if (n1 > 0.) { vec3 n = uLampAxes * N0; n.z = max(abs(n.z), .22); lit = vLight.a * lampShadow(uLamps, vec4(vAt + vNormal * .05, 1.) * uToLamp, clamp(n.xy * (1. / n.z), -4., 4.)); }
  if (lit > 0.) { vec3 light = uKey * (lit * n1); float lv = dot(L, V), k = inversesqrt(max(1e-8, 2. + 2. * lv)), vh = clamp((1. + lv) * k, 0., 1.), fr = exp2((-5.55473 * vh - 6.98316) * vh), nh = clamp((n1 + nv0) * k, 0., 1.), q = nh * nh * (a2 - 1.) + 1.;
    direct = light * (.96 - .96 * fr); gleam = light * ((f0 * (1. - fr) + fr) * (a2 / (6.2831853 * q * q * max(mix(2. * n1 * nv, n1 + nv, a1), 1e-6)))); }
  { float n0 = dot(N, L2), nl = clamp(n0, 0., 1.), lv = dot(L2, V), k = inversesqrt(max(1e-8, 2. + 2. * lv)), nh = clamp((n0 + nv0) * k, 0., 1.), q = nh * nh * (a2 - 1.) + 1.; vec3 light = uBrow * (nl * mix(.3, 1., smoothstep(.90, .995, dot(V, uAxis))));      // it hangs beside the eye: no rim of light from it
    direct += light * .96; gleam += light * f0 * (a2 / (6.2831853 * q * q * max(mix(2. * nl * nv, nl + nv, a1), 1e-6))); }
  vec2 back = texture(uShine, vec2(wide, nv)).rg; float ess = back.x + back.y, open = min(1., uState.y + uState.z);
  direct *= dull * .31830989; gleam *= 1. + f0 * (1. / ess - 1.); gleam *= 1. / (1. + .5 * max(gleam.r, max(gleam.g, gleam.b)));
  ${on(low, 'gleam *= .5 * max(.2, tone.g);')}
  ${on(foil, 'float topmost = smoothstep(.75, .95, N0.y); gleam *= mix(.8, .35, topmost);')}
  vec3 shine = mirror((2. * nv0 + r2 * r2) * N - V, 5. * rough * (2. - rough), room) * ${dull ? 'uSkies' : '(uSkies * (room > 0 && b.z > .4 ? 2.3 : 1.))'};
  ${on(foil, 'shine /= 1. + 1.5 * max(0., dot(shine, vec3(.2126, .7152, .0722)) - .25); shine *= 1. - .3 * topmost;')}
  ${on(low, 'if (vAt.y < 1. && vAt.x > uPan.x - .2 && vAt.x < uPan.y + .2 && vAt.z > uPan.z - .2 && vAt.z < uPan.w + .2 && N.y > .8) shine = mix(shine, lowMirror(vAt, reflect(-V, normalize(mix(N0, N, .3))), shine, rough), min(1., uPan.y));')}
  float o = mix(${inside ? 'mix(.035, .16, open)' : '.035'}, 1., sky), so = ${inside ? 'mix(o, 1., .35 * open)' : 'o'};
  vec3 ambient = dull * vLight.rgb * o; shine *= f0 * (back.x * so) + back.y * so;
  ${of('total')}
  vec3 out_ = (direct + ambient + gleam + shine) * uWhite;
  float rim = 1. - min(1., abs(nv0)); rim *= rim * (.8 + .2 * rim);
  if (uMark.w > 0. || uTouch > 0.) { out_ = mix(out_, uMark.rgb * (.37 + .9 * dot(out_, vec3(.2126, .7152, .0722))), min(1., uMark.w * (.7 + .2 * rim))); out_ += uTouchColor * uTouch * (.05 + .3 * rim); }
  ${film('out_', true)}
  vec2 e = (vAt.xz - uEdge.xy) * uRim; e *= e; float s = dot(e, e); if (s > .2998) out_ = mix(out_, uBack, smoothstep(.74, 1., sqrt(sqrt(s))));
  float alpha = clamp(abs(uFaint) * (1. + 2.6 * rim), 0., 1.); dot_ = uFaint < 0. ? vec4(mix(uBack, out_, alpha), 1.) : vec4(out_, alpha);      // below 0: only the page lies behind it
}`;
}
