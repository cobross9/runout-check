// What every surface looks like: one list of names, the same names the Blender scripts use.
// One program for all keeps the iPad's first picture quick: a surface is only numbers and pictures, never a program of its own (js/dots.js). The numbers of all of them go to the
// graphics chip as one list, and pictures of one size lie in one stack: every corner of a shape says which line of the list is its own, so shapes of many surfaces are drawn in one go.
import * as THREE from 'three';
import { LINES } from './dots.js';
import { nothing, soon } from './sure.js';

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

const NAMES = Object.keys(SURFACES);
/** So many lines the list has room for: one for every surface, and one for everything with a picture of its own, a label or a nail's head: where on the sheet it lies. */
export const MANY = 140;
const RIM = 32;                               // so many dots every picture on the sheet goes on past its edge: far off the chip takes many dots together, and they must not be its neighbor's

/* What is too small to be seen from there need not be worked out while something moves. NEAR: at up to so many dots of the screen to the inch that is the single grains of the dust and the single fibers of the boards;
   FLAT: and the bumps of these: a dot of the screen is wider than one of them. All others keep theirs at any distance: foil, tape, sheet metal and knots in wood are nothing without them */
const NEAR = 32, FLAT = { paint: 24, embossed: 24, label: 24 };
/** The switches of the shared program, uHas: 1 = it has a picture, 2 = bumps, 4 = a shine picture, 8 = its bumps count even when it is nearly gone, 16 = what is for a near eye only. */
export const ALL = 31;
/** Which of them a surface needs where an inch of it takes so many dots. */
export const needs = (name, dots) => 13 | (dots > (FLAT[name] || 0) ? 2 : 0) | (dots > NEAR ? 16 : 0);

export class Surfaces {
  constructor(renderer) {
    this.renderer = renderer;
    this.kept = {};                                   // pictures by name
    this.stacks = {};                                 // and by size, on the graphics chip: see lay
    this.cells = []; this.sheet = null;               // the pictures that belong to one thing alone, and the sheet they all lie on: see spread
    this.waiting = [];                                // what is still to be copied to its place there: see fill
    this.none = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); this.none.needsUpdate = true;
    this.list = { value: new Float32Array(4 * LINES * MANY), version: 0 };
    this.job = new THREE.Color('#a9adae');            // the cabinet color of the job
    /* numbers and pictures every surface shares: see PAGE in js/dots.js */
    this.all = {
      uDirt: { value: null },                   // r large uneven shine, g fine dust, b scratches and specks
      uSky: { value: null }, uFoil: { value: null }, uSkyDim: { value: .72 }, uPool: { value: new THREE.Vector4(0, 0, 0, 1) }, uBeam: { value: new THREE.Vector2(1, 1) }, uWay: { value: new THREE.Vector3(0, 1, 0) },   // the attic, for the soft light and for what mirrors it; where the lamp hangs and how far off; its beam: see BEAM in js/light.js; the way to it
      uWhite: { value: new THREE.Vector3(.98, 1, 1.035) },          // evens out the warm attic, as a camera does, so that light gray stays gray
      uDust: { value: new THREE.Color('#a79c8c') }, uDusty: { value: 1 }, uDust1: { value: new THREE.Color() }, uDust2: { value: new THREE.Color() },      // its color, and the same on what is dark, and what comes to that on what is pale
      uBack: { value: new THREE.Color() },            // the page behind, as shown on the screen
      uEdge: { value: new THREE.Vector4(0, 0, 1e6, 1e6) },   // where the piece of floor fades out: middle x, z and half width, half depth
      uTouchColor: { value: new THREE.Color('#9fd0ff') },
      uLamp: { value: new THREE.Vector4(1, 1, 1, .1) }, uLampAxes: { value: new THREE.Matrix3() }, uToLamp: { value: new THREE.Matrix4() }, uLamps: { value: null }, uTurn: { value: 0 }, uCast: { value: new THREE.Vector4(0, 0, 1, 1) },   // the lamp's shadow picture: see lampShadow; and the part of it where anything throws a shadow
      uCell: { value: new THREE.Vector2(1, 1) }, uRim: { value: new THREE.Vector2(0, 0) },      // how many inches one square of js/sure.js is wide and high; and 1 by the half sizes in uEdge
      ...nothing(),                                   // where its light is certain without looking: see js/sure.js
      uPan: { value: new THREE.Vector4(0, 0, 0, 0) }, uOver: { value: new THREE.Vector4(0, 0, 0, 0) },      // the drain pan's walls (x, x, z, z), and the box over it (x, x, its underside, its front)
      uFew: { value: 1 },                             // 1 while something moves: fewer looks into the shadow picture, so that motion stays smooth. In a still picture: less than 0, see SHIFTS in js/light.js
      uEye: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3() }, uAbove: { value: new THREE.Vector3() },      // the eye, what lies straight behind it, and from it to the lamp on the viewer's forehead
      uKey: { value: new THREE.Vector3() }, uBrow: { value: new THREE.Vector3() }, uSkies: { value: 1 }, uBright: { value: 1 }, uPaint: { value: this.job },      // both lamps, how strong the attic's light is, how long the picture is lit
    };
    this.dusty();
  }

  /** Dust is grayer on what is dark. */
  dusty() { const { uDust: { value: c }, uDust1: { value: a }, uDust2: { value: b } } = this.all, gray = .2126 * c.r + .7152 * c.g + .0722 * c.b; for (const k of 'rgb') { a[k] = gray + .35 * (c[k] - gray); b[k] = .65 * (c[k] - gray); } }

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
    this.all.uDirt.value = this.kept.dirt; this.copier();
  }

  /** Which surfaces can go together: their pictures are of one size. What has no picture goes with the small ones. */
  sort(name) {
    const s = SURFACES[name], size = k => { const i = this.kept[k[0]].image; return i.width + 'x' + i.height; }, main = s.n || s.rm || s.map, base = main ? size(main) : '512x512';
    return { base, map: s.map ? size(s.map) : base };
  }
  /** What a mesh can be drawn together with. within: it stands inside a unit, and mirrors that. */
  kind(name, picture, within) {
    const s = SURFACES[name]; if (!s) throw new Error('no surface called ' + name); const q = this.sort(name);
    return `${!picture ? q.map : this.lies(picture) ? 'sheet' : picture.uuid + name}|${q.base}|${letters(s)}${name === 'label' ? 'l' : ''}${s.clear ? 'c' + s.clear : ''}${within ? '|in' : ''}`;
  }
  /** Its line in the list, and what else asks for a surface's own numbers. */
  get names() { return [...NAMES, ...this.cells.map(c => c.name)]; }
  line(name, picture) { const i = picture ? this.cells.findIndex(c => c.name === name && c.picture === picture) : -1; return i < 0 ? NAMES.indexOf(name) : NAMES.length + i; }
  /** Does this picture lie on the sheet? */
  lies(picture) { return this.cells.some(c => c.picture === picture); }
  look(name) { const s = SURFACES[name]; return { name, color: s.c === 'job' ? this.job : new THREE.Color(s.c), metalness: s.m }; }

  /** Says where the pictures of the surfaces a world has lie in their stacks, and those of single things on their sheet, and writes the list. own: the meshes that have one. fill() then puts them there. */
  lay(names, own = this.own || []) {
    const want = {}, layer = {}, of = (name, k) => { const q = this.sort(name); return (k === 'map' ? q.map : q.base) + '|' + k; }; this.used = new Set(names); this.own = own; this.spread(); const here = NAMES.filter(name => this.used.has(name));
    for (const name of here) for (const k of ['map', 'n', 'rm']) if (SURFACES[name][k]) (want[of(name, k)] ||= new Set()).add(SURFACES[name][k][0]);
    for (const k in want) { const had = this.stacks[k]?.names || [], more = [...want[k]].filter(n => !had.includes(n)); if (more.length) { this.stacks[k]?.target.dispose(); this.stacks[k] = this.pile([...had, ...more], k.endsWith('|map')); } }      // what is there stays, for the next world that has it
    for (const name of here) for (const k of ['map', 'n', 'rm']) if (SURFACES[name][k]) layer[name + k] = this.stacks[of(name, k)].names.indexOf(SURFACES[name][k][0]);
    const lin = c => { const q = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); return [q.r, q.g, q.b]; }, c = new THREE.Color();
    this.names.forEach((name, i) => {
      const s = SURFACES[name], cell = this.cells[i - NAMES.length], at = k => layer[name + k] || 0, per = k => { if (!s[k]) return [1, 1]; const own = s[k][k === 'n' ? 2 : 3] ?? s.tile ?? 1, [w, h] = Array.isArray(own) ? own : [own, own]; return [(s.turn ? -1 : 1) / w, 1 / h]; }; c.set(s.c === 'job' ? this.job : s.c);
      const own = s.map ? lin(s.map[1]) : [1, 1, 1], much = s.map ? s.map[2] : 0, [mid, some] = s.rm ? s.rm.slice(1) : [1, 0];
      this.list.value.set([c.r, c.g, c.b, s.r,  s.dust ?? .3, s.smudge ?? .2, s.m, s.n ? s.n[1] : 0,  ...per('n'), at('n'), 1 / (s.fade || 1e6),  ...cell ? cell.at : [...own.map(x => much / x), 1 - much],  ...per('map'), at('map'), s.glow || 0,
        ...per('rm'), 4 * at('rm') + 2 - some, some / mid,  s.wave || 0, s.fins || s.quilt || 0, 0, 0], 4 * LINES * i);      // a pattern goes on with so much times its picture, and so much whatever that says; below 0: its grain runs the other way. For a picture on the sheet: where it lies there, and how wide and high
    });
    this.list.version++;
  }
  /**
   * The sheet: every picture that belongs to one thing alone, a label, a nail's head, the end of a board, side by side on one big one, dot for dot. So whatever carries them is drawn in
   * one go, not each for itself. Past its edge a picture goes on as it ends there, as far as the shape that carries it asks for, and RIM dots more.
   */
  spread() {
    const L = []; for (const m of this.own) {
      const { surface: name, picture } = m.userData, uv = m.geometry.attributes.uv; let c = L.find(c => c.name === name && c.picture === picture); if (!c) L.push(c = { name, picture, box: [0, 0, 1, 1] });
      for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i), b = c.box; if (u < b[0]) b[0] = u; if (v < b[1]) b[1] = v; if (u > b[2]) b[2] = u; if (v > b[3]) b[3] = v; }
    }
    if (NAMES.length + L.length > MANY) throw new Error(`${L.length} pictures of single things: the list of surfaces has no room for so many`);
    const same = this.sheet && L.length === this.cells.length && L.every((c, i) => c.name === this.cells[i].name && c.picture === this.cells[i].picture && c.box.join() === this.cells[i].box.join()); if (same) return;
    this.sheet?.dispose(); this.sheet = null; this.cells = L; if (!L.length) return;
    for (const c of L) { const { width: w, height: h } = c.picture.image, [a, b, d, e] = c.box; c.left = RIM * Math.ceil((RIM - a * w - .01) / RIM); c.under = RIM * Math.ceil((RIM - b * h - .01) / RIM); c.w = Math.ceil((c.left + d * w + RIM - .01) / RIM); c.h = Math.ceil((c.under + e * h + RIM - .01) / RIM); }
    const { wide, high, at } = close(L), W = RIM * wide, H = RIM * high, r = this.renderer, target = this.sheet = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
    L.forEach((c, i) => {
      const [x, y] = at.get(c).map(k => k * RIM), { width: w, height: h } = c.picture.image; c.at = [(x + c.left) / W, (y + c.under) / H, w / W, h / H]; c.picture.generateMipmaps = false; c.picture.minFilter = THREE.LinearFilter;
      this.waiting.push(u => { const last = i === L.length - 1; target.texture.mipmapsAutoUpdate = last; target.viewport.set(x, y, c.w * RIM, c.h * RIM); u.at.value = [x + c.left, y + c.under]; r.setRenderTarget(target); if (last) target.viewport.set(0, 0, W, H); return c.picture; });
    });
  }
  /** Copies the pictures over that wait for it, dot for dot; the chip lets go of each afterwards. Apart from lay(), because it takes a while: the programs that will look at them are asked for before it, and are made meanwhile. */
  fill() {
    const L = this.waiting.splice(0); if (!L.length) return;
    const r = this.renderer, { copy, scene, cam } = this.copier(), was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false;
    for (const ready of L) { copy.uniforms.at.value = [0, 0]; const t = ready(copy.uniforms); copy.uniforms.t.value = t; r.render(scene, cam); t.dispose(); }
    r.setRenderTarget(was); r.autoClear = auto;
  }
  /** What copies them. Its program is asked for while the page still loads. */
  copier() {
    if (this.copies) return this.copies;
    const r = this.renderer, copy = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: null }, at: { value: [0, 0] } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;uniform sampler2D t;uniform ivec2 at;out vec4 o;void main(){o=texelFetch(t,clamp(ivec2(gl_FragCoord.xy)-at,ivec2(0),textureSize(t,0)-1),0);}' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copy), scene = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad); soon(r, copy); return this.copies = { copy, scene, cam };
  }
  /** One stack: a place for every picture. */
  pile(names, srgb) {
    const r = this.renderer, i = this.kept[names[0]].image, target = new THREE.WebGLArrayRenderTarget(i.width, i.height, names.length, { depthBuffer: false, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    names.forEach((n, k) => this.waiting.push(() => { target.texture.mipmapsAutoUpdate = k === names.length - 1; r.setRenderTarget(target, k); return this.kept[n]; }));      // the smaller ones once, when all are in
    return { names, target };
  }
  /** After a graphics reset the stacks are empty, and so is the sheet. */
  again() { if (!this.used) return; for (const k in this.stacks) this.stacks[k].target.dispose(); this.stacks = {}; this.sheet?.dispose(); this.sheet = null; this.waiting = []; this.lay(this.used); this.fill(); }

  /** What js/paint.js has to know of one surface, and of all that go with it. picture: its own, if it has one: the sheet, if it lies there (after a graphics reset that is a new one). rooms: what it mirrors inside a unit. dress: what js/live lays over it (then nothing else goes with it). */
  pair(name, { picture = null, rooms = null, dress = null } = {}) {
    const s = SURFACES[name], q = this.sort(name), me = this.kind(name, picture, !!rooms), label = name === 'label', sheet = !!picture && this.lies(picture), L = (dress ? [name] : (sheet ? this.cells.map(c => c.name) : [...this.used]).filter(x => this.kind(x, picture, !!rooms) === me)).map(x => SURFACES[x]), text = { inside: !!rooms, picture: !!picture, fades: label, fins: !!s.fins, clear: !!s.clear, ...kinds(s), dull: L.every(x => !x.m) && (!!dress || label || !!s.clear || !rooms && !picture) };      // dull: no metal among them, as far as that is worth a program of its own
    const S = this; return { name, text, dress, get picture() { return sheet ? S.sheet.texture : picture; }, rooms, clear: s.clear || 1, stacks: { map: q.map + '|map', n: q.base + '|n', rm: q.base + '|rm' }, has: ['map', 'n', 'rm'].reduce((n, k, i) => n + (L.some(x => x[k]) ? 1 << i : 0), dress?.faint || L.some(x => x.m * (x.n?.[1] || 0) > .25) ? 24 : 16), key: ['dots', ...Object.keys(text).filter(k => text[k])].join(' ') + (dress ? ' + ' + dress.name : '') };
  }
}

/** Lays boxes close together on a sheet: each as low as it goes, the tallest first, or the widest, or the biggest, on wide sheets and narrow ones, and the smallest of all these is taken. Sizes in squares of RIM dots, of which the chip takes 128 at most each way. */
function close(boxes) {
  let best = null;
  for (let wide = 16; wide <= 128; wide += 8) for (const by of [b => b.h * 1e4 + b.w, b => b.w * 1e4 + b.h, b => b.w * b.h, b => Math.max(b.w, b.h)]) {
    const top = new Array(wide).fill(0), at = new Map(); if (boxes.some(b => b.w > wide)) continue;
    for (const b of [...boxes].sort((a, b) => by(b) - by(a))) { let x0 = 0, y0 = 1e9; for (let x = 0; x + b.w <= wide; x++) { const y = Math.max(...top.slice(x, x + b.w)); if (y < y0) { y0 = y; x0 = x; } } at.set(b, [x0, y0]); top.fill(y0 + b.h, x0, x0 + b.w); }
    const high = Math.max(...top); if (high <= 128 && (!best || wide * high < best.wide * best.high)) best = { wide, high, at };
  }
  if (!best) throw new Error('the pictures of the single things do not fit on one sheet'); return best;
}

/** The numbers of one thing the shader needs. */
export const thingNumbers = () => ({
  uState: { value: new THREE.Vector4(1, 0, 0, 0) },   // how much of: doors on, doors off, see-through
  uMark: { value: new THREE.Vector4(0, 0, 0, 0) },    // color and strength of its mark
  uTouch: { value: 0 }, uLit: { value: 0 }, uFade: { value: 0 }, uThing: { value: new Float32Array(12) },      // all of them once more, as they go over: see THING in js/dots.js
});
export const packThing = u => { const t = u.uThing.value, s = u.uState.value, m = u.uMark.value; t[0] = s.x; t[1] = s.y; t[2] = s.z; t[3] = u.uTouch.value; t[4] = m.x; t[5] = m.y; t[6] = m.z; t[7] = m.w; t[8] = u.uLit.value; t[9] = u.uFade.value; };

/* Some surfaces need more than the others: waves a thin sheet that does not lie flat; foil duct board's facing and the tape on it; quilt the facing alone; low what mirrors its own
   walls. The program of the others is made without that: a chip that has less to keep in mind does more points at once. */
const kinds = s => ({ waves: !!s.wave, foil: s.wave > .05, quilt: !!s.quilt, low: !!s.low });
const letters = s => { const k = kinds(s); return (s.fins ? 'n' : '') + (k.quilt ? 'q' : k.foil ? 'o' : k.waves ? 'w' : '') + (k.low ? 'd' : ''); };
