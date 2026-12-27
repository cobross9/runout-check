// Where the lamp's light is certain. Most points of a picture lie in full light or in full shade, and a dozen looks into the lamp's shadow picture only say so
// again. So whenever that picture is new, two small ones are made from it, a square for every 8 x 8 of its points: what they call certain comes out exactly as with
// all the looks (lampShadow in js/dots.js); only near a shadow's edge they are still taken.
import * as THREE from 'three';

const ACROSS = 512, EACH = 8;                                  // their squares, and how many points of the shadow picture lie along one
const CONE = .5 * .35, WIDE = 26, FIRST = .204;                // as in lampShadow: what counts as in the way, how far it looks (both by the lamp's size), and how far off its first look is at least, of that
const NEAR = .7;                                               // the numbers for a surface that looks up, to the front or to the left are good for all that lean at most so much another way
const READ = '/ 60000. - 1.02', n = v => v.toFixed(4);                                // the numbers are parts of the way from the lamp to the farthest point, in whole steps, always rounded to the careful side

const small = () => { const t = new THREE.DataTexture(new Uint16Array([65535, 65535, 65535, 65535]), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedShortType); t.internalFormat = 'RGBA16UI'; t.needsUpdate = true; return t; };
/** What the shared shader needs of it, before there is a shadow picture: nothing is certain. */
export const nothing = () => ({ uSure: { value: small() }, uSureFar: { value: small() }, uSides: { value: new THREE.Vector4() }, uSideLeft: { value: new THREE.Vector2() } });

/* For the shared shader, which also gives it uSides, uSideLeft and uCell (how many inches one square is wide and high). uSure: x = what sticks out most toward the lamp round that square; y and z = the same over one that looks straight up or straight to the front;
   w = how far off the farthest is.    uSureFar: only what lies farther off than the first of the many looks, and each thing the less the farther off it is: over a surface that faces the lamp, one that
   looks up, one to the front, one to the left. 1 = the lamp shines there, 0 = it does not, -2 = only what touches it can still be in the way, -1 = look closer. */
export const SURE = `
uniform highp usampler2D uSure, uSureFar;
float surely(vec3 p, vec2 slope, float lean, float bias) {      // lean = how long slope is
  vec2 at = p.xy * ${ACROSS}., mid = (floor(at) + .5 - at) * uCell, a = slope - uSides.xy, b = slope - uSides.zw, d = slope - uSideLeft; ivec2 c = ivec2(at);
  vec4 q = vec4(texelFetch(uSure, c, 0)) * (uLamp.z / 60000.) - 1.02 * uLamp.z, off = vec4(lean * lean, dot(a, a), dot(b, b), dot(d, d)); float z = p.z * uLamp.z - bias, wide = ${WIDE}. * uLamp.w;      // off: how far from each of the four, squared
  if (z - q.w - uLamp.z > lean * wide) return 0.;
  if (z + q.x + lean * .09 + max(0., lean - 2.) * wide < 0. || off.y < .000144 && z + q.y + dot(uSides.xy, mid) < 0. || off.z < .000144 && z + q.z + dot(uSides.zw, mid) < 0.) return 1.;
  vec4 far_ = vec4(texelFetch(uSureFar, c, 0)) * (uLamp.z / 60000.) - 1.02 * uLamp.z; float over = 9.;
  if (off.x < ${n(NEAR * NEAR)}) over = far_.x; else if (off.y < ${n(NEAR * NEAR)}) over = far_.y + dot(uSides.xy, mid); else if (off.z < ${n(NEAR * NEAR)}) over = far_.z + dot(uSides.zw, mid); else if (off.w < ${n(NEAR * NEAR)}) over = far_.w + dot(uSideLeft, mid);
  return z + over < 0. ? -2. : -1.;
}`;

const pass = (fragment, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
layout(location = 0) out uvec4 one_; layout(location = 1) out uvec4 two_; uniform vec4 lamp, sides; uniform vec2 left; uvec4 put(vec4 m) { return uvec4(ceil(clamp((m / lamp.z + 1.02) * 60000., 0., 65535.))); }
` + fragment });
const target = () => new THREE.WebGLRenderTarget(ACROSS, ACROSS, { count: 2, format: THREE.RGBAIntegerFormat, type: THREE.UnsignedShortType, internalFormat: 'RGBA16UI', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

/** Asks for the programs of full screen steps before they are needed: the chip's driver makes them on the side. Later they would wait in line behind all the big ones. */
export function soon(r, ...materials) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), cam = new THREE.Camera(), was = r.getRenderTarget(), to = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  scene.add(quad); r.setRenderTarget(to); for (const m of materials) { quad.material = m; r.compile(scene, cam); } r.setRenderTarget(was); to.dispose(); quad.geometry.dispose();
}

export class Sure {
  constructor() {
    this.each = target(); this.round = target(); const own = this.own = { t: { value: null }, u: { value: null }, lamp: { value: new THREE.Vector4() }, sides: { value: new THREE.Vector4() }, left: { value: new THREE.Vector2() } };
    /* each square by itself: what sticks out most in it, and its farthest point. Half a point is added, because a look lands anywhere on one */
    this.first = pass(`uniform sampler2D t;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * ${EACH}; vec2 one = 1. / (lamp.xy * ${ACROSS * EACH}.); vec4 m = vec4(-9999.); float far_ = 0.;
  for (int j = 0; j < ${EACH}; j++) for (int i = 0; i < ${EACH}; i++) {
    float z = texelFetch(t, c + ivec2(i, j), 0).r * lamp.z; vec2 q = (vec2(i, j) - ${(EACH - 1) / 2}) * one; m = max(m, vec4(0., dot(sides.xy, q), dot(sides.zw, q), dot(left, q)) - z); far_ = max(far_, z);
  }
  one_ = put(m + .5 * vec4(0., dot(abs(sides.xy), one), dot(abs(sides.zw), one), dot(abs(left), one))); two_ = put(vec4(far_ - lamp.z));
}`, own);
    /* then all that lie as near as lampShadow looks. What is that far off counts only when it stands high enough: that much is taken off it */
    this.second = pass(`uniform usampler2D t, u;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); vec2 cell = 1. / (lamp.xy * ${ACROSS}.); float wide = ${WIDE}. * lamp.w, cone = ${CONE} / lamp.w, least = max(.045, 1.7 / (lamp.x * ${ACROSS * EACH}.)); vec4 near_ = vec4(-9999.), far_ = near_;
  int R = int(ceil(wide / min(cell.x, cell.y))) + 1;
  for (int j = -9; j <= 9; j++) for (int i = -9; i <= 9; i++) {
    if (abs(i) > R || abs(j) > R) continue; float r = length(vec2(max(0, abs(i) - 1), max(0, abs(j) - 1)) * cell); if (r > wide) continue;
    ivec2 at = clamp(c + ivec2(i, j), ivec2(0), ivec2(${ACROSS - 1})); vec2 d = vec2(i, j) * cell; float k = r > least ? r : 0.;
    vec4 v = (vec4(texelFetch(t, at, 0)) ${READ}) * lamp.z + vec4(0., dot(sides.xy, d), dot(sides.zw, d), dot(left, d)); float z = (float(texelFetch(u, at, 0).x) ${READ}) * lamp.z;
    near_ = max(near_, vec4(v.x - k * (cone - 2.), v.yz - k * (cone - .012), z)); far_ = max(far_, v - max(r, ${FIRST} * wide) * (cone - ${NEAR}));
  }
  one_ = put(near_); two_ = put(far_);
}`, own);
  }
  /** After every new shadow picture. draw(material, target) = one full screen step. */
  make(shadow, all, draw) {
    const U = this.own, side = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix3(all.uLampAxes.value), d = Math.max(Math.abs(v.z), .22); return [v.x / d, v.y / d]; };
    U.lamp.value.copy(all.uLamp.value); U.sides.value.set(...side(0, 1, 0), ...side(0, 0, 1)); U.left.value.set(...side(-1, 0, 0)); all.uSides.value.copy(U.sides.value); all.uSideLeft.value.copy(U.left.value); all.uCell.value.set(1 / (ACROSS * all.uLamp.value.x), 1 / (ACROSS * all.uLamp.value.y));
    U.t.value = shadow; draw(this.first, this.each); [U.t.value, U.u.value] = this.each.textures; draw(this.second, this.round); [all.uSure.value, all.uSureFar.value] = this.round.textures;
  }
}
