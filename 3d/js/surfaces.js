// What every surface looks like: one list of names, the same names the Blender scripts use, and the one shader they all share.
// One shader for all keeps the iPad's first picture quick: a surface is only numbers and pictures, never a program of its own. The numbers of all of them go to the
// graphics chip as one list, and pictures of one size lie in one stack: every corner of a shape says which line of the list is its own, so shapes of many surfaces are drawn in one go.
import * as THREE from 'three';
import { SURE, nothing } from './sure.js';

const HERE = new URL('../surfaces/', import.meta.url).href;

/* c      color under the tint (sRGB); 'job' = the cabinet color of the job
   r, m   how rough (0 mirror, 1 chalk) and how metallic it is
   map    [picture, its average color, how much of its pattern shows]: the average becomes c, only the pattern comes from the picture
   n      [bump picture, how strong]
   rm     [roughness picture, its average, how much of it shows]
   tile   inches one picture covers; a picture may name its own at the end of its list, one number or [wide, high];  turn = its grain runs the other way
   dust   how much dust lies on its upward faces;  smudge = how uneven its shine is;  fins = to the inch, drawn as lines;  glow = how much light goes on through it, as in wool;  low = it mirrors its own walls and what stands over it (a drain pan)
   wave   how much a thin sheet waves, over a foot or so;  fade = from how far off, in inches, its fine bumps go: they would turn into stripes
   quilt  duct board's foil only: how many rings of thread to the inch; between its threads it stands up in little pillows, and they glitter */
const LUMBER = [185, 158, 130], PLY = [198, 170, 131], OSB = [187, 151, 113], GRAY = [160, 160, 160], ZINC = [113, 115, 115];
export const SURFACES = {
  paint: { c: 'job', r: .3, m: 0, n: ['wrinkle-n', .27], tile: 3, dust: .34, smudge: .45 },   // baked enamel over a fine wrinkle
  embossed: { c: 'job', r: .32, m: 0, n: ['wrinkle-n', .26], tile: 3.4, dust: .4, smudge: .4 },   // the coil case's paint, wrinkled deeper
  galv: { c: '#ccd1d5', r: .26, m: .76, map: ['galv-c', ZINC, .15], n: ['galv-n', .13], rm: ['galv-r', .5, .28], tile: 9, dust: .3, smudge: .5 },
  galvnew: { c: '#dfe5ea', r: .2, m: .8, map: ['galv-c', ZINC, .85], n: ['galv-n', .1], rm: ['galv-r', .5, .9], tile: 17, dust: .1, smudge: .45, low: 1, wave: .035 },   // the drain pan's, the heater feet's and the blank plate's sheet: zinc scatters light, so it stays gray in the shade too; a warmer color here turns it brown
  galvold: { c: '#a8b1ba', r: .3, m: .9, map: ['galv-c', ZINC, .25], n: ['galv-n', .4], rm: ['galv-r', .5, .3], tile: 7.5, dust: .3, smudge: .5 },
  sheet: { c: '#969a9c', r: .32, m: .82, map: ['galv-c', ZINC, 1.0], n: ['galv-n', .28], rm: ['galv-r', .5, .5], tile: 1.6, dust: .5, smudge: .5 },   // bare sheet inside a unit: dull, no crystals to speak of
  cut: { c: '#d3d7da', r: .42, m: .55, dust: .05, smudge: .1 },   // a bare sheared edge of sheet metal
  alum: { c: '#d2d6da', r: .35, m: .96, n: ['alum-n', .14], rm: ['alum-r', .47, .5], tile: 9, dust: .3, smudge: .3 },
  stainless: { c: '#cfc9c2', r: .35, m: .94, rm: ['alum-r', .47, .4], tile: 9, dust: .2, smudge: .4 },
  zinc: { c: '#d6d9dc', r: .36, m: .82, dust: .08, smudge: .35 },
  satin: { c: '#ced1d4', r: .45, m: .85, dust: .08, smudge: .35 },      // half dull gray metal: a valve's power head, silver solder
  steel: { c: '#8b8d90', r: .5, m: .85, dust: .4, smudge: .4 },
  castalum: { c: '#d2d4d5', r: .5, m: .85, n: ['peel-n', .2], tile: .5, dust: .3, smudge: .2 },
  diecast: { c: '#b4b6b8', r: .48, m: .85, n: ['peel-n', .2], tile: .25, dust: .25, smudge: .2 },   // small die castings: a gas valve's body
  black: { c: '#1d1e20', r: .46, m: 0, n: ['foam-n', .12], tile: 4, dust: .5, smudge: .35 },
  plastic: { c: '#ffffff', r: .42, m: 0, n: ['plastic-n', .4], tile: 12, dust: .35, smudge: .25 },
  foam: { c: '#34383d', r: .8, m: 0, n: ['foam-n', .5], tile: 5, dust: .4, smudge: .1 },      // the foam round a suction line
  rubber: { c: '#26272a', r: .78, m: 0, n: ['foam-n', .6], tile: 5, dust: .5, smudge: .1 },
  wire: { c: '#ffffff', r: .48, m: 0, dust: .25, smudge: .1 },
  hose: { c: '#ffffff', r: .4, m: 0, dust: .3, smudge: .1 },
  stub: { c: '#f4f2ee', r: .3, m: .75, n: ['alum-n', .5], rm: ['alum-r', .47, 1.6], tile: 2.3, turn: 1, dust: .03, smudge: 1.3 },   // drawn copper pipe with its color in the tint: fine lines along it, a long uneven glare
  tube: { c: '#eceef0', r: .35, m: .93, n: ['alum-n', .25], rm: ['alum-r', .47, .7], tile: 4, turn: 1, dust: .1, smudge: .3 },   // drawn aluminum tube
  copper: { c: '#eab597', r: .30, m: 1, n: ['alum-n', .1], tile: 6, dust: .15, smudge: .5 },
  copperold: { c: '#b98263', r: .45, m: .95, dust: .2, smudge: .6 },
  brass: { c: '#e2cb8e', r: .36, m: 1, dust: .15, smudge: .4 },
  braze: { c: '#a39c90', r: .55, m: .8, n: ['mastic-n', .5], tile: 2, dust: .1, smudge: .5 },
  fin: { c: '#c6cacd', r: .5, m: .55, dust: 0, smudge: 0, fins: 14 },
  pcb: { c: '#2c6a49', r: .42, m: 0, dust: .3, smudge: .1 },
  label: { c: '#ffffff', r: .36, m: 0, n: ['wrinkle-n', .1], tile: 3, dust: .3, smudge: .3 },
  foil: { c: '#dcdfe1', r: .34, m: .9, n: ['foil-n', .38], tile: 26, dust: .3, smudge: .3 },
  foiltape: { c: '#e2e5e7', r: .25, m: 1, n: ['foilsoft-n', .3], tile: 13, dust: .2, smudge: .3 },
  fiber: { c: '#cdbb86', r: .95, m: 0, map: ['fiberboard-c', GRAY, .9], n: ['fiberboard-n', 1.2], tile: 7, dust: .2, smudge: 0 },
  fluff: { c: '#e6e1d7', r: 1, m: 0, map: ['fiberboard-c', GRAY, .7], n: ['fiberboard-n', 1.6], tile: 6, dust: .1, smudge: 0 },
  liner: { c: '#3c3d42', r: .9, m: 0, n: ['web-n', .22, 1.6], dust: .1, smudge: 0 },
  wood: { c: '#d9bd92', r: .72, m: 0, map: ['lumber-c', LUMBER, 1], n: ['lumber-n', .6], rm: ['lumber-r', .68, .5], tile: 19.7, turn: 1, dust: .3, smudge: .1 },
  osb: { c: '#c6a779', r: .74, m: 0, map: ['osb-c', OSB, 1], n: ['osb-n', .7], rm: ['osb-r', .58, .4], tile: 66, dust: .35, smudge: .1 },
  plywood: { c: '#cfb085', r: .74, m: 0, map: ['plysheet-c', PLY, 1, [96, 48]], n: ['woodfiber-n', .165, 9], dust: .35, smudge: .1 },   // one whole 4 x 8 ft sheet: u along its 96 inches
  nail: { c: '#ffffff', r: .6, m: .3, dust: .4, smudge: .4 },      // nail heads, dull with age: the lamp must not turn one into a white button; their color is in their own picture
  tuft: { c: '#ffffff', r: 1, m: 0, dust: 0, smudge: 0 },      // loose wool on the boards: js/live/insulation.js does the rest
  drywall: { c: '#d8d5cd', r: .8, m: 0, n: ['drywall-n', .6], tile: 36, dust: .3, smudge: 0 },
  mastic: { c: '#9b9d9e', r: .62, m: 0, n: ['mastic-n', 1.2], rm: ['mastic-r', .51, .6], tile: 9, dust: .2, smudge: .2 },
  vinyl: { c: '#ffffff', r: .28, m: 0, dust: .1, smudge: .15, clear: .74 },      // the half clear sleeve of a push-on terminal, its color in the tint
  cloth: { c: '#ffffff', r: .85, m: 0, n: ['web-n', .6, .4], dust: .2, smudge: 0 },      // woven sleeve
  enamel: { c: '#ffffff', r: .24, m: 0, dust: .15, smudge: .1 },      // plain and glossy: vinyl sleeves, varnished windings
  porcelain: { c: '#ece8de', r: .35, m: 0, dust: .15, smudge: .1 },
  glow: { c: '#b9b4ab', r: .8, m: 0, dust: 0, smudge: .2 },
  gasket: { c: '#55565a', r: .95, m: 0, n: ['fiberboard-n', .5], tile: 5, dust: .2, smudge: 0 },
  lens: { c: '#d9dedf', r: .14, m: 0, dust: .1, smudge: .5, clear: .26 },      // clear plastic: one looks through it, its gleam stays whole
  glass: { c: '#9fb3b8', r: .08, m: 0, dust: .2, smudge: .3 },
  facing: { c: '#e6e8ea', r: .15, m: .97, n: ['facing-n', .26, [7.464, 8]], dust: .05, smudge: .4, wave: .19, fade: 260, quilt: 34 / 7.464 },        // duct board's foil, glass threads under it
  facetape: { c: '#e6e8ea', r: .13, m: 1, n: ['tape-n', .45, [12, 3]], dust: .2, smudge: .3, wave: .10 },       // foil tape rubbed down; v across it
  // duct board's cut edge; u along the wall
  boardwool: { c: '#f0df90', glow: .5, r: .95, m: 0, map: ['boardwool-c', [214, 199, 121], 1.5, [6, 2.5]], n: ['boardwool-n', .42, [6, 2.5]], dust: .06, smudge: 0 },
  boardmat: { c: '#4a443d', r: .95, m: 0, n: ['boardwool-n', .3, [6, 2.5]], dust: .3, smudge: 0 },           // the dark skin inside
  jacket: { c: '#d8dadb', r: .20, m: 1, n: ['jacket-n', .4, 17.279], dust: .7, smudge: .3 },             // flex duct's film; twice round 11 inches
  ductwool: { c: '#ffcdbd', glow: 1, r: 1, m: 0, map: ['ductwool-c', [169, 169, 169], .16, [10, 2.5]], n: ['ductwool-n', .11, [10, 2.5]], dust: 0, smudge: 0 },   // the pink wool in a flex duct, cut; u round the ring
  flexliner: { c: '#1a1b1d', r: .2, m: 0, n: ['jacket-n', .2, 11.519], dust: .1, smudge: .3 },                                            // its inner film
  paste: { c: '#bcbdbb', r: .66, m: 0, n: ['paste-n', .16, [30, 4]], dust: .3, smudge: .1 },            // brushed duct mastic; u along the stroke
  web: { c: '#2b2a25', r: .72, m: 0, n: ['web-n', .8, 1.75], dust: .5, smudge: .1 },                         // woven strap; u along it
  block: { c: '#ffffff', r: .7, m: 0, dust: 0, smudge: 0 },
};

const NAMES = Object.keys(SURFACES), LINES = 7;      // so many lots of four numbers a surface has in the list
/* the numbers all surfaces share go over in one block, and those of a thing in another: which lot of four, and where in it. The shader goes on calling them by their names */
const BLOCK = { uPool: [0], uEdge: [1], uLamp: [2], uPan: [3], uOver: [4], uWay: [5, 'xyz'], uSkyDim: [5, 'w'], uWhite: [6, 'xyz'], uDusty: [6, 'w'], uDust: [7, 'xyz'], uTurn: [7, 'w'], uBack: [8, 'xyz'], uFew: [8, 'w'], uTouchColor: [9, 'xyz'], uBeam: [10, 'xy'], uSideLeft: [10, 'zw'], uSides: [11], uLampAxes: [12, 3] };
const THING = { uState: [0], uTouch: [0, 'w'], uMark: [1], uLit: [2, 'x'], uFade: [2, 'y'] };
const names_ = (block, of) => Object.entries(of).map(([k, [i, at]]) => `#define ${k} ${at === 3 ? `mat3(${block}[${i}].xyz, ${block}[${i + 1}].xyz, ${block}[${i + 2}].xyz)` : `${block}[${i}]${at ? '.' + at : ''}`}`).join('\n');
/** Writes numbers into their block; true when one of them is another than before. */
function pack(to, of, from) {
  let news = false; const put = (i, v) => { if (to[i] !== v) { to[i] = Math.fround(v); if (to[i] !== was[i]) news = true; } }, was = pack.was; was.set(to);
  for (const k in of) { const [i, at] = of[k], v = from[k].value, j = 4 * i; if (typeof v === 'number') put(j + 'xyzw'.indexOf(at), v); else if (at === 3) for (let c = 0; c < 9; c++) put(j + 4 * Math.floor(c / 3) + c % 3, v.elements[c]); else { const o = at === 'zw' ? 2 : 0; if (v.isColor) { put(j, v.r); put(j + 1, v.g); put(j + 2, v.b); } else { put(j + o, v.x); put(j + o + 1, v.y); if (v.z !== undefined) put(j + 2, v.z); if (v.w !== undefined && k !== 'uState') put(j + 3, v.w); } } }
  return news;
}
pack.was = new Float32Array(64);

export class Surfaces {
  constructor(renderer) {
    this.renderer = renderer;
    this.kept = {};                                   // pictures by name
    this.stacks = {};                                 // and by size, on the graphics chip: see lay
    this.none = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); this.none.needsUpdate = true;
    this.list = { value: new Float32Array(4 * LINES * NAMES.length), version: 0, sent: new WeakMap() }; this.block = { value: new Float32Array(60), version: 0, sent: new WeakMap() }; this.texts = {};
    this.job = new THREE.Color('#a9adae');            // the cabinet color of the job
    this.peek = '';                                   // building only: a line of shader that shows one number instead of the picture
    /* numbers every surface shares */
    this.all = {
      uDirt: { value: null },                   // r large uneven shine, g fine dust, b scratches and specks
      uSky: { value: null }, uFoil: { value: null }, uSkyDim: { value: .72 }, uPool: { value: new THREE.Vector4(0, 0, 0, 1) }, uBeam: { value: new THREE.Vector2(1, 1) }, uWay: { value: new THREE.Vector3(0, 1, 0) },   // where the lamp hangs and how far off; its beam: see BEAM in js/light.js; the way to it
      uWhite: { value: new THREE.Vector3(.98, 1, 1.035) },          // evens out the warm attic, as a camera does, so that light gray stays gray
        // the surroundings, for the soft light, also where a probe does the reflections
      uDust: { value: new THREE.Color('#a79c8c') }, uDusty: { value: 1 },
      uBack: { value: new THREE.Color() },            // the page behind, as shown on the screen
      uEdge: { value: new THREE.Vector4(0, 0, 1e6, 1e6) },   // where the piece of floor fades out: middle x, z and half width, half depth
      uTouchColor: { value: new THREE.Color('#9fd0ff') },
      uLamp: { value: new THREE.Vector4(1, 1, 1, .1) }, uLampAxes: { value: new THREE.Matrix3() }, uTurn: { value: 0 },   // the lamp's shadow picture: see lampShadow
      ...nothing(),                                   // where its light is certain without looking: see js/sure.js
      uPan: { value: new THREE.Vector4(0, 0, 0, 0) }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) },      // the drain pan's walls (x, x, z, z), and the box over it (x, x, its underside, its front)
      uFew: { value: 0 },                             // 1 while something moves: fewer looks into the shadow picture, so that motion stays smooth
    };
  }

  /** Before every picture: the shared numbers as they are now. */
  now() { if (pack(this.block.value, BLOCK, this.all)) this.block.version++; }

  /** Loads every picture the list names, and the dirt picture. */
  async load() {
    const L = new THREE.TextureLoader(), want = new Map();
    for (const s of Object.values(SURFACES)) for (const k of ['map', 'n', 'rm']) if (s[k]) want.set(s[k][0], k === 'map');
    want.set('dirt', false);
    await Promise.all([...want].map(async ([name, srgb]) => {
      const t = await L.loadAsync(HERE + name + '.webp');
      t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      if (name === 'dirt') t.anisotropy = 8; else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }      // the others only wait here for their stack
      this.kept[name] = t;
    }));
    this.all.uDirt.value = this.kept.dirt;
  }

  /** Which surfaces can go together: their pictures are of one size. What has no picture goes with the small ones. */
  sort(name) {
    const s = SURFACES[name], size = k => { const i = this.kept[k[0]].image; return i.width + 'x' + i.height; }, main = s.n || s.rm || s.map, base = main ? size(main) : '512x512';
    return { base, map: s.map ? size(s.map) : base };
  }
  /** What a mesh can be drawn together with. within: it stands inside a unit, and mirrors that. */
  kind(name, picture, within) {
    const s = SURFACES[name]; if (!s) throw new Error('no surface called ' + name); const q = this.sort(name);
    return `${picture ? picture.uuid + name : q.map}|${s.n || !picture ? q.base : ''}|${letters(s)}${name === 'label' ? 'l' : ''}${s.clear ? 'c' + s.clear : ''}${within ? '|in' : ''}`;
  }
  /** Its line in the list, and what else asks for a surface's own numbers. */
  get names() { return NAMES; }
  line(name) { return NAMES.indexOf(name); }
  look(name) { const s = SURFACES[name]; return { name, color: s.c === 'job' ? this.job : new THREE.Color(s.c), metalness: s.m }; }

  /** Lays the pictures of the surfaces a world has in their stacks, and writes the list. */
  lay(names) {
    const want = {}, layer = {}; this.used = new Set(names);
    for (const name of NAMES) if (this.used.has(name)) { const s = SURFACES[name], q = this.sort(name); for (const k of ['map', 'n', 'rm']) if (s[k]) { const L = want[(k === 'map' ? q.map : q.base) + '|' + k] ||= []; if (!L.includes(s[k][0])) L.push(s[k][0]); layer[name + k] = L.indexOf(s[k][0]); } }
    for (const k of Object.keys(this.stacks)) if (!want[k] || this.stacks[k].names.join() !== want[k].join()) { this.stacks[k].target.dispose(); delete this.stacks[k]; }
    for (const k in want) this.stacks[k] ||= this.pile(want[k], k.endsWith('|map'));
    const lin = c => { const q = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); return [q.r, q.g, q.b]; }, c = new THREE.Color();
    NAMES.forEach((name, i) => {
      const s = SURFACES[name], per = k => { if (!s[k]) return [1, 1]; const own = s[k][k === 'n' ? 2 : 3] ?? s.tile ?? 1, [w, h] = Array.isArray(own) ? own : [own, own]; return [1 / w, 1 / h]; }; c.set(s.c === 'job' ? this.job : s.c);
      this.list.value.set([c.r, c.g, c.b, s.r,  s.dust ?? .3, s.smudge ?? .2, s.fins || s.quilt || 0, s.low ? -1 : s.glow || 0,  ...(s.map ? [...lin(s.map[1]), s.map[2]] : [1, 1, 1, 0]),  ...(s.rm ? [s.rm[1], s.rm[2]] : [1, 0]), s.wave || 0, s.fade || 1e6,
        s.m, s.n ? s.n[1] : 0, s.turn && (s.n || s.rm) ? 1 : 0, s.turn && s.map ? 1 : 0,  ...per('map'), ...per('n'),  ...per('rm'), (layer[name + 'map'] || 0) + 32 * (layer[name + 'n'] || 0), layer[name + 'rm'] || 0], 4 * LINES * i);
    });
    this.list.version++;
  }
  /** One stack: every picture is copied over dot for dot. */
  pile(names, srgb) {
    const r = this.renderer, i = this.kept[names[0]].image, target = new THREE.WebGLArrayRenderTarget(i.width, i.height, names.length, { depthBuffer: false, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    const copy = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copy), S = new THREE.Scene(), cam = new THREE.Camera(), was = r.getRenderTarget(), auto = r.autoClear; quad.frustumCulled = false; S.add(quad); r.autoClear = false;
    names.forEach((n, k) => { target.texture.mipmapsAutoUpdate = k === names.length - 1; copy.uniforms.t.value = this.kept[n]; r.setRenderTarget(target, k); r.render(S, cam); this.kept[n].dispose(); });      // the smaller ones once, when all are in
    r.setRenderTarget(was); r.autoClear = auto; copy.dispose(); quad.geometry.dispose(); return { names, target };
  }
  /** After a graphics reset the stacks are empty. */
  again() { if (!this.used) return; for (const k in this.stacks) this.stacks[k].target.dispose(); this.stacks = {}; this.lay(this.used); }

  /** The two materials of one surface on one thing, and of all that go with it: solid and faded. picture: a label's own picture. rooms: what it mirrors inside a unit. alone: nothing else goes with it. */
  pair(name, thing, { picture = null, rooms = null, alone = false } = {}) {
    const s = SURFACES[name], q = this.sort(name), me = this.kind(name, picture, !!rooms), L = (alone ? [name] : [...this.used].filter(x => this.kind(x, picture, !!rooms) === me)).map(x => SURFACES[x]), has = new THREE.Vector3(...['map', 'n', 'rm'].map(k => +L.some(x => x[k]))), of = this;
    const stack = k => ({ get value() { return of.stacks[k]?.target.texture || of.none; } });
    const make = faded => {
      const m = new THREE.MeshStandardMaterial({ map: picture, transparent: faded, name: name + (faded ? ' faded' : '') }), fades = faded && name === 'label', key = (faded ? 'f' : 's') + (rooms ? 'i' : '') + (fades ? 'l' : '') + (s.clear ? 'c' : '') + letters(s);
      m.customProgramCacheKey = () => key;
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, this.all, thing.u, rooms, { uList: this.once(m, this.list), uAll: this.once(m, this.block), uHas: { value: has }, uColors: stack(q.map + '|map'), uBumps: stack(q.base + '|n'), uShines: stack(q.base + '|rm') }); if (fades) sh.uniforms.uPaint = { value: this.job };
        const text = this.texts[key + !!picture + this.peek] ||= (() => {      // written once for all that share it
          patch(sh, { faded, fins: !!s.fins, clear: !!s.clear, kind: kinds(s), picture: !!picture, inside: !!rooms }); let f = sh.fragmentShader; if (fades) f = f.replace('void main() {', 'uniform vec3 uPaint;\nvoid main() {').replace('#include <color_fragment>', FADES);
          return [sh.vertexShader, this.peek ? f.replace(/}\s*$/, this.peek + '}') : f];
        })();
        [sh.vertexShader, sh.fragmentShader] = text;
      };
      return m;
    };
    return { solid: make(false), faded: make(true), clear: s.clear || 1 };
  }
  /** The list hardly ever changes, the shared numbers at most once a picture, and a program keeps them: they go over once to each, not with every material that is taken up. */
  once(material, box) {
    const mine = () => this.renderer.properties.get(material).currentProgram; return { get value() { box.sent.set(mine(), box.version); return box.value; }, get needsUpdate() { return box.sent.get(mine()) !== box.version; } };
  }
}

/** The numbers of one thing the shader needs. */
export const thingNumbers = () => ({
  uState: { value: new THREE.Vector4(1, 0, 0, 0) },   // how much of: doors on, doors off, see-through
  uMark: { value: new THREE.Vector4(0, 0, 0, 0) },    // color and strength of its mark
  uTouch: { value: 0 }, uLit: { value: 0 }, uFade: { value: 0 }, uThing: { value: new Float32Array(12) },      // all of them once more, as they go over: see packThing
});
export const packThing = u => pack(u.uThing.value, THING, u);

/* Some surfaces need more than the others: WAVES a thin sheet that does not lie flat; FOIL duct board's facing and the tape on it; QUILT the facing alone; LOW what mirrors its own
   walls. The shader of the others is made without that: a chip that has less to keep in mind does more points at once. MAP, BUMPS, GRAIN: which pictures there are. */
const kinds = s => ({ WAVES: !!s.wave, FOIL: s.wave > .05, QUILT: !!s.quilt, LOW: !!s.low });
const letters = s => { const k = kinds(s); return (s.fins ? 'n' : '') + (k.QUILT ? 'q' : k.FOIL ? 'o' : k.WAVES ? 'w' : '') + (k.LOW ? 'd' : ''); };

/* What a corner hands on to the dots costs an iPad twice: it is kept for all corners before the first dot is drawn. So only this goes over: where it is, which way it looks, its tint, where it lies
   on its picture, its soft light, and one number that says which line of the list and which surroundings are its own. All the rest every dot works out from these: see start_. */
const VERT = `
invariant gl_Position;      // see depthOnly in light.js
attribute vec4 aTint;   // color laid over the surface and, in w, how much of the sky reaches this point (from Blender); both as square roots
attribute vec4 aSoft;   // the same from the page, for everything together: doors on, doors off, see-through; w = which surroundings, for a part inside
attribute float aWhat;  // which surface
uniform vec4 uThing[3];
${names_('uThing', THING)}
varying vec4 vTint, vPlace; varying vec3 vAt;`;
const PLACE = `vTint = aTint;
  vPlace = vec4(uv, mix(dot(aSoft.rgb, uState.xyz) / max(1e-4, uState.x + uState.y + uState.z), 1., .7 * uLit), aWhat * 8. + floor(aSoft.a * 255. + .5));      // what is picked stands alone: no shade is left of what faded away`;

const FRAG = `
#define USE_NORMALMAP_TANGENTSPACE
#define vUv vNormalMapUv
#define FACES (dot(geometryNormal, directLight.direction) > 0.)      // what looks away from the lamp gets no light from it, whatever stands between
varying vec4 vTint, vPlace; varying vec3 vAt;
uniform vec4 uList[${LINES * NAMES.length}], uAll[15], uThing[3]; uniform vec3 uHas; uniform sampler2D uDirt; uniform samplerCube uSky;      // the list of all surfaces, the numbers they share, those of the thing, and which pictures there are
${names_('uAll', BLOCK)}
${names_('uThing', THING)}
vec4 uSurface, uTone, uRough; vec3 layer_; vec2 vMapUv, vNormalMapUv, vRoughnessMapUv, normalScale; int room_ = 0; float gain_ = 1.;      // what its line says; inside a unit metal has a little more to mirror
#ifdef USE_MAP
uniform mat3 mapTransform;
#endif
#ifdef INSIDE
const float inside_ = 1.;
#else
const float inside_ = 0.;
#endif
vec3 mirror_(vec3 d, float l);
float skyHere = 1., skyBaked = 1., cloud = .5, lampHere = 0.;
vec3 dirt(vec3 q, vec3 a, vec3 b, vec3 k) {      // the dirt picture laid on from above, from the left and from the front, each as much as the surface looks that way
  vec3 c = vec3(0.); if (k.y > 0.) c += k.y * textureGrad(uDirt, q.xz, a.xz, b.xz).rgb; if (k.x > 0.) c += k.x * textureGrad(uDirt, q.zy, a.zy, b.zy).rgb; if (k.z > 0.) c += k.z * textureGrad(uDirt, q.xy, a.xy, b.xy).rgb; return c;
}
vec3 map_ = vec3(1.); vec2 bump_ = vec2(0.);      // what the two pictures say here: each is looked at once
float quilted = 0., afar = 0.; vec2 glint = vec2(1.); vec3 pillow = vec3(0.);      // its pillows: how far they show, how far off they are (0 = close up), how wide and how strong this one glints, which way it looks`;

/* The lamp is not a point: its shadows are sharp where things touch and go soft with distance. First look how far off the things in the way are,
   then blend over a width that fits. The surface's own slope is taken along, so that nothing shades itself. AT_POINTS: worked out for the points of a shape (js/live/wool.js),
   not for every dot of the screen: more looks, always the same ones. */
export const SHADOW = `${SURE}
#ifdef AT_POINTS
const int AWAY_ = 24, ROUND_ = 64; float turn_() { return 0.; } float few_(float a, float b) { return b; }
#else
const int AWAY_ = 12, ROUND_ = 20; float turn_() { return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) + uTurn; } float few_(float a, float b) { return uFew > .5 ? a : b; }
#endif
float lampShadow(sampler2D map, vec3 p, vec2 slope) {      // p = the place in the lamp's picture
  if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.; float bias = .012 + .008 * length(slope);          // inches
  float sure = surely(p, slope, bias); if (sure >= 0.) return sure;
  float turn = turn_() * 6.2831853, wide = 26. * uLamp.w, way = 0., hit = 0., A = few_(7., float(AWAY_)), B = few_(9., float(ROUND_));
  if (sure > -1.5) for (int j = 0; j < AWAY_; j++) { float i = float(j); if (i >= A) break;      // whole numbers and a fixed end: Safari guards every other loop with a write to memory
    float r = sqrt((i + .5) / A) * wide, a = i * 2.3999632 + turn; vec2 o = vec2(cos(a), sin(a)) * r;
    float gap = (p.z - textureLod(map, p.xy + o * uLamp.xy, 0.).r) * uLamp.z + dot(slope, o) - bias;
    if (gap > r * .35 / uLamp.w * .5) { way += gap; hit += 1.; }
  }
  float least = max(.045, 1.7 / (uLamp.x * float(textureSize(map, 0).x))), g = 0.;      // never sharper than about two dots of the shadow picture, or they show as steps
  if (hit < .5) {
    for (int j = 0; j < 5; j++) { float i = float(j); vec2 o = i < .5 ? vec2(0.) : vec2(cos(i * 1.5707963 + turn), sin(i * 1.5707963 + turn)) * least; g = max(g, (p.z - textureLod(map, p.xy + o * uLamp.xy, 0.).r) * uLamp.z + dot(slope, o) - bias); }
    if (g <= 0.) return 1.; way = g; hit = 1.;
  }
  float w = clamp(way / hit * uLamp.w, least, wide), s = 0.;
  for (int j = 0; j < ROUND_; j++) { float i = float(j); if (i >= B) break;
    float r = sqrt((i + .5) / B) * w, a = i * 2.3999632 + turn + 1.7; vec2 o = vec2(cos(a), sin(a)) * r;
    s += step((p.z - textureLod(map, p.xy + o * uLamp.xy, 0.).r) * uLamp.z + dot(slope, o) - bias, 0.);
  }
  return s / B;
}`;

const LAMP = `
void start_() {
  int code = int(vPlace.w + .5), i = (code >> 3) * ${LINES}; room_ = code & 7; vec4 a = uList[i], b = uList[i + 4], c = uList[i + 5], d = uList[i + 6];
  diffuse = a.rgb; roughness = a.a; uSurface = uList[i + 1]; uTone = uList[i + 2]; uRough = uList[i + 3]; metalness = b.x; if (room_ > 0 && metalness > .4) gain_ = 2.3; normalScale = b.yy; layer_ = vec3(mod(d.z, 32.), floor(d.z / 32.), d.w);
  vec2 p = vPlace.xy, q = vec2(p.y, -p.x); vMapUv = (b.w > .5 ? q : p) * c.xy; if (b.z > .5) p = q; vNormalMapUv = p * c.zw; vRoughnessMapUv = p * d.xy;
#ifdef USE_MAP
  vMapUv = (mapTransform * vec3(vPlace.xy, 1.)).xy;
#endif
  vViewPosition = mat3(viewMatrix) * (cameraPosition - vAt);
  vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(vAt + (vec4(vNormal, 0.) * viewMatrix).xyz * directionalLightShadows[0].shadowNormalBias, 1.);
}
float within(float a, float b, float x, float w) { return smoothstep(-w, w, x - a) * smoothstep(-w, w, b - x); }
vec3 lowMirror(vec3 P, vec3 R, vec3 c, float r) {      // the floor of a drain pan mirrors the lit front of the box over it, that box's shaded underside, and its own walls: the lamp comes from the left front
  float k = .06 + r * .5;
  if (R.z < -.01 && P.z > uOver.w) { float t = (uOver.w - P.z) / R.z, w = .1 + t * k; vec3 H = P + R * t; c = mix(c, vec3(.52, .51, .49), within(uOver.x, uOver.y, H.x, w) * smoothstep(-w, w, H.y - uOver.z) * smoothstep(-w, w, uOver.z + 17.5 - H.y)); }
  if (R.y > .01) { float t = (uOver.z - P.y) / R.y, w = .1 + t * k; vec3 H = P + R * t; c = mix(c, vec3(.075, .073, .071), within(uOver.x, uOver.y, H.x, w) * within(0., uOver.w, H.z, w)); }
  float tx = max(0., (R.x < 0. ? uPan.x - P.x : uPan.y - P.x) / (R.x < 0. ? min(R.x, -.001) : max(R.x, .001))), tz = max(0., (R.z < 0. ? uPan.z - P.z : uPan.w - P.z) / (R.z < 0. ? min(R.z, -.001) : max(R.z, .001)));
  vec3 X = mix(vec3(.42, .43, .44), vec3(.10, .103, .108), step(R.x, 0.)), Z = mix(vec3(.10, .103, .108), vec3(.24, .245, .25), step(R.z, 0.));
  float t = min(tx, tz), w = .06 + t * k * .8; return mix(c, mix(X, Z, smoothstep(-w, w, tx - tz)), smoothstep(-w, w, 2. - P.y - R.y * t));
}
float lowLight(float y) {      // in the shade most light comes back from the lit floor: more of it low down, and near the lamp's spot
  vec2 off = vAt.xz - uPool.xz + uPool.w * uWay.xz; return mix(1.4, .5, smoothstep(2., 30., y)) * mix(uBeam.y, 1.12, exp(-dot(off, off) / 3600.)) * (.94 + .12 * cloud);
}
vec3 onFoil(vec3 c) {      // foil that mirrors something pale would look like white paint: the brighter, the more it is held back, from far off more so, and what lies on top a little more
  c *= mix(1., .66, afar); c /= 1. + mix(1.5, .6, afar) * max(0., dot(c, vec3(.2126, .7152, .0722)) - .25); c *= 1. - .3 * smoothstep(.75, .95, transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix).y);
  return QUILT ? c * mix(.8, 1., quilted) : c;
}
float glitter(vec3 eye) {      // every pillow shows each of the two lamps as one small dot, where it happens to lean the right way
  vec3 lamp = normalize((viewMatrix * vec4(uPool.xyz - vAt, 0.)).xyz), brow = normalize(vViewPosition + vec3(-3., 7., 0.));
  vec2 miss = 1. - vec2(dot(pillow, normalize(lamp + eye)), dot(pillow, normalize(brow + eye)));
  return quilted * glint.y * .002 / glint.x * dot(exp(-miss / glint.x), vec2(lampHere, .7));
}
float lampPool() { vec3 d = vAt - uPool.xyz; return uPool.w * uPool.w / dot(d, d) * mix(uBeam.x, 1., smoothstep(.74, .99, -dot(normalize(d), uWay))); }      // it hangs near: what is closer to it is brighter, and it shines in a beam
${SHADOW}
float lampShadow(sampler2D map, vec4 c) { vec3 n = uLampAxes * transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix); n.z = max(abs(n.z), .22); return lampShadow(map, c.xyz / c.w, clamp(n.xy / n.z, -4., 4.)); }`;

/* The pictures not all programs have come after those that all have: so these lie in the same place for every program, and stay there from one to the next */
const OWN = `
uniform sampler2DArray uBumps, uShines, uColors;      // the stacks
#ifdef USE_MAP
uniform sampler2D map;
#endif
#ifdef INSIDE
uniform samplerCube uRoom1, uRoom2, uRoom3, uRoom4, uRoom5, uRoom6, uRoom7;
#else
uniform samplerCube uFoil;
#endif
/* What it mirrors: the attic, or inside a unit the surroundings of that part. Duct board's foil and new zinc have an attic of their own */
vec3 mirror_(vec3 d, float l) {
#ifdef INSIDE
  vec3 c; if (room_ < 4) { if (room_ < 2) { if (room_ < 1) c = textureLod(uSky, d, l).rgb; else c = textureLod(uRoom1, d, l).rgb; } else if (room_ < 3) c = textureLod(uRoom2, d, l).rgb; else c = textureLod(uRoom3, d, l).rgb; }
  else if (room_ < 6) { if (room_ < 5) c = textureLod(uRoom4, d, l).rgb; else c = textureLod(uRoom5, d, l).rgb; } else if (room_ < 7) c = textureLod(uRoom6, d, l).rgb; else c = textureLod(uRoom7, d, l).rgb;
  return c;
#else
  if (WAVES) return textureLod(uFoil, d, l).rgb; return textureLod(uSky, d, l).rgb;
#endif
}`;

/** The statement that lays on its picture: where another file puts something of its own in its place, it asks for this one. */
export const PICTURE = '{ map_ = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= map_; }';

function patch(sh, { faded, fins, clear, kind, picture, inside }) {
  const put = (part, at, text, after = true) => {
    const k = `#include <${at}>`; if (!sh[part].includes(k)) throw new Error('shader has no ' + at);
    sh[part] = sh[part].replace(k, after ? k + '\n' + text : text + '\n' + k);
  };
  const swap = (part, from, to) => { if (!sh[part].includes(from)) throw new Error('shader has no ' + from); sh[part] = sh[part].replace(from, () => to); };
  for (const [part, L] of [['vertexShader', ['varying vec3 vViewPosition;', 'vViewPosition = - mvPosition.xyz;', '#include <uv_pars_vertex>', '#include <uv_vertex>', '#include <shadowmap_pars_vertex>', '#include <shadowmap_vertex>', '#include <worldpos_vertex>']], ['fragmentShader', ['#include <uv_pars_fragment>']]]) for (const x of L) swap(part, x, '');
  for (const x of ['varying vec3 vViewPosition;', 'uniform vec3 diffuse;', 'uniform float roughness;', 'uniform float metalness;']) swap('fragmentShader', x, x.replace(/uniform |varying /, ''));      // worked out in start_
  swap('fragmentShader', '#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace('varying vec4 vDirectionalShadowCoord', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];\n\t\tvec4 vDirectionalShadowCoord') + '\n' + LAMP + OWN);
  swap('fragmentShader', 'void main() {', 'void main() {\n\tstart_();');
  put('vertexShader', 'common', VERT);
  put('vertexShader', 'begin_vertex', PLACE);
  put('vertexShader', 'project_vertex', `vec4 at_ = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  at_ = instanceMatrix * at_;
#endif
  vAt = (modelMatrix * at_).xyz;`);
  swap('fragmentShader', '#include <map_pars_fragment>', '');      // see OWN
  put('fragmentShader', 'common', Object.entries(kind).map(([k, on]) => `#define ${k} ${on}`).join('\n') + (inside ? '\n#define INSIDE' : '') + '\n' + FRAG);
  // the lamp's gleam: as wide as the lamp is, not a dot
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', 'float rough_ = material.roughness; material.roughness = min(1., sqrt(rough_ * rough_ + .05));\n'
    + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
#if UNROLLED_LOOP_INDEX == 0
  directLight.direction = normalize((viewMatrix * vec4(uPool.xyz - vAt, 0.)).xyz);      // the lamp's light comes from where it hangs
#endif
#if UNROLLED_LOOP_INDEX == 1
  directLight.direction = normalize(vViewPosition + vec3(-3., 7., 0.));      // the lamp on the viewer's forehead: a hand above the eye, so it draws a hot spot and falls off to the sides
  directLight.color *= mix(.3, 1., smoothstep(.90, .995, normalize(vViewPosition).z));
#endif`)
    .replace(/getShadow\( directionalShadowMap\[ i \],[^;]*?vDirectionalShadowCoord\[ i \] \)/, '( lampHere = FACES || QUILT ? lampPool() * lampShadow( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ) : 0. )') + '\nmaterial.roughness = rough_;\n{ float hot_ = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)); reflectedLight.directSpecular *= 1. / (1. + hot_ / 2.);      // as film does: the brightest gleam still keeps its drawing\n  if (LOW) reflectedLight.directSpecular *= .5 * max(.2, 1. + uTone.w * (map_.g - 1.));      // new zinc glows softly, and its crystals stay visible in it\n  if (FOIL) reflectedLight.directSpecular *= mix(.8, QUILT ? mix(.4, .35, afar) : .35, smoothstep(.75, .95, transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix).y));\n  if (QUILT && quilted > 0.) reflectedLight.directSpecular += glitter(geometryViewDir); }');
  // the picture's pattern round the surface's own color and roughness
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', picture ? PICTURE : 'if (uHas.x > 0.) { map_ = texture(uColors, vec3(vMapUv, layer_.x)).rgb / uTone.rgb; diffuseColor.rgb *= max(vec3(0.), 1. + uTone.w * (map_ - 1.)); }')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; if (uHas.z > 0.) roughnessFactor *= max(.2, 1. + uRough.y * (texture(uShines, vec3(vRoughnessMapUv, layer_.z)).g / uRough.x - 1.));');
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'if ( uHas.y > 0. ) { vec3 mapN = texture( uBumps, vec3( vNormalMapUv, layer_.y ) ).xyz * 2.0 - 1.0; bump_ = mapN.xy;').replace('normal = normalize( tbn * mapN );', 'normal = normalize( tbn * mapN ); }').replace(/normalScale/g, '( normalScale * mix(1., .25, smoothstep(.75, 1.5, length(vViewPosition) / uRough.w)) * (1. - .65 * step(metalness, .5) * smoothstep(3., 10., length(fwidth(vNormal)) / max(1e-4, length(fwidth(vAt))))) )'));      // on a tight bend the paint's grain would fray the edge
  put('fragmentShader', 'lights_fragment_maps', 'if (FOIL) radiance = onFoil(radiance);\nif (LOW && vAt.y < 1. && vAt.x > uPan.x - .2 && vAt.x < uPan.y + .2 && vAt.z > uPan.z - .2 && vAt.z < uPan.w + .2) { vec3 up_ = transformNormalByInverseViewMatrix(normal, viewMatrix); if (up_.y > .8) radiance = mix(radiance, lowMirror(vAt, reflect(normalize(vAt - cameraPosition), normalize(mix(transformNormalByInverseViewMatrix(normalize(vNormal), viewMatrix), up_, .3))), radiance, material.roughness), min(1., uPan.y)); }');
  // color: the tint
  put('fragmentShader', 'color_fragment', 'diffuseColor.rgb *= vTint.rgb * vTint.rgb;');
  // dust on what looks up, and uneven shine; and how much of the sky gets here
  put('fragmentShader', 'emissivemap_fragment', `
{
  skyBaked = vTint.a * vTint.a;
  float soft = vPlace.z;
  // inside a cabinet: Blender's number is for doors off; with the doors on almost nothing gets in; seen through, it is lighter all over
  float baked = mix(skyBaked, pow(max(skyBaked, 1e-3), .55), uState.z);
  if (inside_ > .5) { baked *= mix(.16, 1., min(1., uState.y + uState.z)); soft = 1.; }
  skyHere = min(baked, soft);
  vec3 wn = transformNormalByInverseViewMatrix(normal, viewMatrix);
  vec3 k3 = pow(abs(wn), vec3(5.)); k3 = max(k3 / (k3.x + k3.y + k3.z) - .01, 0.); k3 /= k3.x + k3.y + k3.z;      // a flat face takes it from one side alone, a round one from two
  vec3 ax = dFdx(vAt), ay = dFdy(vAt), big = dirt(vAt * .031, ax * .031, ay * .031, k3), fine = vec3(.5);
  float up = smoothstep(.45, .97, wn.y); cloud = big.r; if (up * uSurface.x > 0.) fine = textureGrad(uDirt, vAt.xz * .19 + .37, ax.xz * .19, ay.xz * .19).rgb;
  if (WAVES) {      // thin foil never lies flat: slow waves, so that one face runs from bright to dark
    vec3 a = vAt * .11, slow = sin(vec3(a.x * 2.1 + a.y * 2.7 + a.z, a.z * 2.3 - a.y * 2.2 + a.x * 1.3, a.x * 2.9 - a.z * 1.7 + a.y) + 1.6 * sin(a.yzx * 1.3 + 1.1)), wave = slow * .5 + .22 * sin(slow.zxy * 2.6 + a.zxy * 3.7);
    if (FOIL) wave += (QUILT ? .05 : .09) * sin(vAt.yzx * .83 + 2.3 * slow.zxy + 1.7 * sin(vAt.zxy * .47));
    normal = normalize(normal + uRough.z * (viewMatrix * vec4(wave - wn * dot(wave, wn), 0.)).xyz);
  }
  if (QUILT) {
    // which pillow this is, by the three sets of threads round it (as in the picture facing-n: rings, and two that lean, 1/2 inch apart), and where on it
    vec2 inch = vNormalMapUv * vec2(7.464, 8.); vec3 cell = vec3(inch.x * uSurface.z, (inch.y + inch.x * .268) * 2., (inch.y - inch.x * .268) * 2.), no = floor(cell), on = cell - no - .5;
    vec4 own4 = fract(sin(vec4(dot(no, vec3(12.99, 78.23, 37.72)), dot(no, vec3(39.35, 11.14, 83.16)), dot(no, vec3(73.16, 52.24, 9.15)), dot(no, vec3(26.65, 61.53, 47.91)))) * 43758.55);
    vec2 bulge = vec2(on.x + .5 * (own4.y - .5), on.y + on.z + .5 * (own4.z - .5)) * .35 * (.6 + .8 * own4.x), tip = (own4.xy + own4.zw - 1.) * .21; mat2x3 along = mat2x3(tbn[0], tbn[1]);
    float dot1 = max(fwidth(cell.x), .5 * fwidth(cell.y));      // one point of the screen, in pillows. From far off each leans less and the foil is duller, or its light and dark patches would break up into hard flecks; and they go before they would flicker
    quilted = 1. - smoothstep(.35, .8, dot1); afar = smoothstep(.06, .25, dot1); pillow = normalize(normal + along * (bulge + tip));
    diffuseColor.rgb *= 1. - .3 * afar * smoothstep(.04, .3, length(bump_));      // from far off the threads show as darker lines, close up as fine bright ridges
    glint = vec2(mix(.0002, .0005, afar) + .012 * dot1 * dot1, mix(.3, 2.4, afar) * pow(own4.w, 8.));      // few glint, and those strongly; close up as fine points
    vec3 toEye = normalize(vViewPosition); float flat1 = 1. - abs(dot(normal, toEye)); flat1 *= flat1;      // seen flat, one sees mostly the slopes that face the eye
    normal = normalize(normal + mix(.08, .3, afar) * flat1 * toEye + quilted * (1. + mix(-.75, 2. - 1.2 * smoothstep(.75, .95, wn.y), afar) * flat1) * (along * (mix(.07, .18, afar) * bulge + mix(.03, .06, afar) * tip)));
    roughnessFactor += .09 * afar + .05 * (1. - quilted);
  }
  vec3 near = dirt(vAt * .071 + .13, ax * .071, ay * .071, k3);
  float d = uDusty * uSurface.x * up * (.62 + .16 * big.r + .26 * near.r) * mix(.45 + .95 * fine.g, .92, .7 * step(.95, metalnessFactor));      // on bright metal a haze more than grains
  d += uDusty * uSurface.x * .16 * big.r * (1. - skyBaked);          // a little of it in the corners
  float own = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), pale = smoothstep(.015, .22, own); d = clamp(d * mix(.42, 1., pale), 0., .85);
  roughnessFactor = clamp(roughnessFactor * (1. + uSurface.y * (mix(big.r, near.r, .5) - .5) * .9 + uSurface.y * (big.b - .5) * .12), .04, 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(uDust, vec3(.2126, .7152, .0722))), uDust, mix(.35, 1., pale)), d);
  roughnessFactor = mix(roughnessFactor, .96, min(1., d * mix(1.35, .45, metalnessFactor))); metalnessFactor *= 1. - min(1., d);      // between the grains a dusty metal still mirrors
}`);
  if (fins) put('fragmentShader', 'emissivemap_fragment', FINS);
  // the soft light of the surroundings comes from the sky picture, reflections from the probe nearest by; both held back where the sky cannot get
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
    'vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );',
    `vec3 bent = normalize(mix(worldNormal, vec3(0., .18, 1.), inside_ * .75 * (1. - skyBaked)));   // inside, light comes in through the door opening
    vec4 envMapColor = textureLod( uSky, envMapRotation * bent, ENVMAP_MAX_LOD ) * uSkyDim * gain_;`).replace('textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )', 'vec4( gain_ * mirror_( envMapRotation * reflectVec, roughnessToMip( roughness ) ), 1. )'));
  sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `
{
  float o = mix(mix(.035, .16, inside_ * min(1., uState.y + uState.z)), 1., skyHere), nv = saturate(dot(geometryNormal, geometryViewDir));
  reflectedLight.indirectDiffuse *= o;
  reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, diffuseColor.rgb * (1. - metalnessFactor) * vec3(1., .96, .9) * mix(.25, .42, smoothstep(.55, .95, material.roughness))
    * (.78 + .44 * smoothstep(-1., 1., transformNormalByInverseViewMatrix(normal, viewMatrix).y)) * lowLight(vAt.y) * o);      // a white thing in the shade is gray, not brown
  reflectedLight.indirectDiffuse *= 1. + max(0., uSurface.w);
  float so = saturate(pow(nv + o, exp2(-16. * material.roughness - 1.)) - 1. + o);
  reflectedLight.indirectSpecular *= mix(so, 1., inside_ * .35 * min(1., uState.y + uState.z));
}`);
  // marks, touch and the picked part's own light, before the picture is toned
  put('fragmentShader', 'opaque_fragment', `
{
  float rim = pow(1. - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.2);
  outgoingLight *= uWhite * (1. + .28 * uLit);
  float lum = dot(outgoingLight, vec3(.2126, .7152, .0722));
  outgoingLight = mix(outgoingLight, uMark.rgb * (.37 + .9 * lum), min(1., uMark.w * (.7 + .2 * rim)));      // a flat film, not a shine: amber on a shiny part would pass for brass
  outgoingLight += uTouchColor * uTouch * (.05 + .3 * rim);
  ${faded ? `diffuseColor.a = clamp(diffuseColor.a * (1. + ${clear ? '.8' : '2.6'} * rim), 0., 1.);` : ''}
  ${clear ? 'vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float most = min(1., max(shine.r, max(shine.g, shine.b)) * uWhite.g); outgoingLight = (outgoingLight * diffuseColor.a + shine * uWhite * (1. - diffuseColor.a)) / max(1e-3, max(diffuseColor.a, most)); diffuseColor.a = max(diffuseColor.a, most);' : ''}
}`, false);
  // the piece of floor fades into the page
  put('fragmentShader', 'dithering_fragment', `
{
  vec2 e = abs(vAt.xz - uEdge.xy) / uEdge.zw; float f = smoothstep(.74, 1., pow(pow(e.x, 4.) + pow(e.y, 4.), .25));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uBack, f);
}`);
}

/* A label that fades takes the paint's color first: strong print would stay as a dark plate on a door that is nearly gone. */
const FADES = 'diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, smoothstep(0., .8, uFade));\n#include <color_fragment>';

/* Coil fins, 14 to the inch and more, drawn as lines instead of shapes. Up close one looks between them: the far side of each gap shows, dark
   deeper down. From far away the lines blend into their own average, so nothing shimmers. u runs across the fins. */
const FINS = `
{
  float u = vMapUv.x * uSurface.z, w = fwidth(u);
  vec3 V = normalize(vViewPosition), dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 a = dFdx(vMapUv), b = dFdy(vMapUv);
  vec3 across = normalize(dx * b.y - dy * a.y) * sign(a.x * b.y - a.y * b.x); float vx = dot(V, across), vz = max(.05, dot(V, normal));
  float slope = vz / max(.02, abs(vx));                         // how deep one sees for each step across
  float s = fract(u), gap = vx > 0. ? 1. - s : s;               // way to the fin that is hit, in fins
  float seen = exp(-gap * slope * .55), all = (1. - exp(-slope * .55)) / (slope * .55);
  float line = .035, each = .7 + .6 * fract(sin(floor(u + .5) * 12.9898) * 43758.5453);                                 // half a fin's edge with its burr, in fins; no two stand alike
  float edge = 3.2 * clamp((line + .5 * w - min(s, 1. - s)) / max(w, 1e-3), 0., min(1., 2. * line / max(w, 1e-3)));      // a thin bright line, as much of it as falls into this point of the screen
  float shade = min(1.7, mix(seen * .8 + edge * each, all * .72 + 4.6 * line, smoothstep(.3, .9, w))), dim = min(1., shade);
  diffuseColor.rgb *= .05 + .95 * shade; skyHere *= .2 + .8 * dim;
  metalnessFactor *= .4 + .6 * dim;
}`;
