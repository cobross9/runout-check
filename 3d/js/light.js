// The look: the renderer, the attic's light, soft and hard shadows, and how a part fades, glows, is marked or goes missing.
// What a picture is made of, and in which order: solid things, then only the nearest faded surface, then the marks' edges. js/paint.js hands it to the graphics chip.
import * as THREE from 'three';
import { HDRLoader } from '../../vendor/three/loaders/HDRLoader.js';
import { Surfaces, packThing, thingNumbers } from './surfaces.js';
import { Sure, soon } from './sure.js';
import { Runs } from './runs.js';
import { Painter } from './paint.js';
import { GOLD, ROUNDS } from './dots.js';
import { ease } from './motion.js';

const PAGE = { dark: '#15171a', light: '#f7f5f1' };
const MARKS = { dark: { attn: '#f2775f', missing: '#ef4d45', lit: '#9fd0ff' }, light: { attn: '#b4830c', film: '#ffa400', missing: '#c23a2b', lit: '#2b7fd0' } };   // the app's own warning colors; film: the light page's amber as a tint, or a marked part would look like brass
const THIN = ['wire', 'hose', 'label'];      // surfaces left out of the mirror pictures of the parts inside: see probes
export const LAMP = new THREE.Vector3(-.42, .62, .66).normalize();     // where the work lamp hangs, seen from the equipment
const SOFT = 160;                                              // how many directions the soft shadows are worked out from
const LAMP_SIZE = .085, LAMP_DOTS = 4096;                       // its half width by its distance: how fast its shadows go soft; so many points across is its shadow picture
const LAMP_D = 66, BEAM = [.3, .4];                             // how far off it hangs, in inches; how much of its light is left beside its beam, and of the light that comes back from the floor far from its spot
const SKY = 2.8;                                               // how strong the attic's light is
/* The sharp picture at rest is the middle of these. Each lies a little beside a dot's own middle (the first two numbers, in dots): with the four samples the chip takes of every dot they are 32.
   Build 1 added up 32 pictures; these eight places come closest to that, for straight rims, for print and for lines thinner than a dot, and in this order the picture hardly moves while it gets sharp. More would only cost warmth.
   The last number: how far each turns the grain in the paste's thin rims (js/live/seal.js), so that every one falls in the largest gap the others leave */
const SHIFTS = [[-.043, -.1836, 0], [.0391, .3789, .5], [-.2344, -.3594, .25], [.2148, .1719, .75], [.293, -.4375, .125], [-.4336, .3047, .625], [.3867, 0, .375], [-.3555, -.0508, .875]], PICTURES = SHIFTS.length;
const TIMES = 4;                                               // so often each of them is added, so much weaker: the sum is kept in rough numbers, and rounds at every step. So it rounds as one of thirty-two pictures: with eight steps the pale page came out a shade cooler
const ROOMS = 7;                                               // so many parts inside a unit mirror surroundings of their own: a program can hold sixteen pictures, and it has nine others
const halton = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };

export class Look {
  constructor(canvas, { dark = true } = {}) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.info.autoReset = false; r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping;
    const gl = r.getContext(), name = gl.getExtension('WEBGL_debug_renderer_info'); this.tiled = /Apple/.test(name ? gl.getParameter(name.UNMASKED_RENDERER_WEBGL) : '');      // a chip that works on the picture in small tiles, beside its memory
    this.none = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 4, 1500);
    this.surfaces = new Surfaces(r); this.painter = new Painter(r, this.surfaces);
    this.key = { color: new THREE.Color('#ffefd9'), intensity: 4.3, camera: new THREE.OrthographicCamera(), matrix: this.surfaces.all.uToLamp.value, shadow: new THREE.DepthTexture(LAMP_DOTS, LAMP_DOTS, THREE.UnsignedShortType) };      // the work lamp; in its shadow picture stands how far off the nearest thing is in every direction from it, in steps of .003 inch: with finer ones it is twice the bytes to fetch, for the same shadows
    this.key.shadow.needsUpdate = true; this.surfaces.all.uLamps.value = this.key.shadow;
    this.brow = { color: new THREE.Color('#fbf8f4'), intensity: .3 };      // the small lamp on the viewer's forehead: it goes where the eye goes, so it needs no shadows
    this.world = null; this.shadowKey = ''; this.lampNew = true; this.runs = new Runs();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.flatCam = new THREE.Camera();
    this.sure = new Sure();
    this.theme(dark);
    this.ready = this.load();
  }

  async load() {
    const [sky] = await Promise.all([new HDRLoader().loadAsync(new URL('../surfaces/attic.hdr', import.meta.url).href), this.surfaces.load()]);
    sky.mapping = THREE.EquirectangularReflectionMapping; this.sky = sky; this.surroundings(); soon(this.renderer, this.sure.first, this.sure.second);
  }

  /** The attic, ready for mirroring at every roughness. The work lamp is not in it: its light, its gleam and its shadows come from the lamp itself. */
  surroundings() {
    const room = this.room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(500, 64, 32), new THREE.MeshBasicMaterial({ map: this.sky, side: THREE.BackSide, toneMapped: false }));
    const roof = { value: 0 };      // how strongly the work lamp lights the roof, in stripes between the rafters, and the wool at the right front. Only duct board and the zinc of pan and feet mirror that: what faces up, and what is seen flat, would be black without it
    ball.material.onBeforeCompile = s => { s.uniforms.roof = roof; s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 d=normalize(vDir);diffuseColor.rgb=texture2D(map,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5)).rgb;diffuseColor.rgb=min(diffuseColor.rgb,vec3(2.));float g=max(0.,-d.y);vec2 q=d.xz/max(g,.02)*30.;float lit=min(1.,roof*2.5);diffuseColor.rgb+=mix(mix(vec3(.60,.46,.31),vec3(.50,.47,.43),lit*.45),vec3(.76,.73,.69),smoothstep(38.,60.,abs(q.y)))*(1.-lit*.45*(.5+.5*sin(dot(q,vec2(.16,.23))+1.4*sin(dot(q,vec2(-.06,.09))))))*(.045+.2*exp(-dot(q-vec2(-32.,30.),q-vec2(-32.,30.))/2200.))*smoothstep(0.,.08,g);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),diffuseColor.rgb,.5);float u=max(0.,d.y);vec2 p=d.xz/max(u,.05)*80.;float bay=abs(fract(dot(p,vec2(.5,.87))/95.+.1*sin(dot(p,vec2(-.012,.019))))-.5)*2.;diffuseColor.rgb+=roof*vec3(.94,.96,1.)*mix(.22,1.,min(1.,smoothstep(-.3,.2,d.x)+smoothstep(-.1,.3,d.z)))*smoothstep(.2,.6,bay)*exp(-length(p)/180.)*smoothstep(.1,.3,u);diffuseColor.rgb+=roof*.55*vec3(.76,.74,.71)*(.6+.4*sin(dot(q,vec2(.07,.05))))*smoothstep(0.,.08,g)*smoothstep(.1,.6,d.x)*smoothstep(-.1,.3,d.z);').replace('#include <common>', '#include <common>\nvarying vec3 vDir;\nuniform float roof;');
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDir=position;'); };
    const sheet = (w, h, dir, far, color, k) => {      // a pale one is lighter and darker in broad slanting bands, and darker toward its foot, as a roof with its rafters is: no metal mirrors one even white
      const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 3)), 8), at = g.attributes.position, c = new Float32Array(at.count * 3);
      if (k < .1) c.fill(1); else for (let i = 0; i < at.count; i++) { const up = at.getY(i) / h + .5, t = Math.abs((at.getX(i) + 9 * up + 1200) % 80 - 40) / 40; c.fill((.26 + .91 * Math.min(1, Math.max(0, (t - .25) / .6))) * (.62 + .55 * up), i * 3, i * 3 + 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false })); m.position.set(...dir).normalize().multiplyScalar(far); m.lookAt(0, 0, 0); room.add(m); };
    room.add(ball);
    sheet(230, 120, [-.75, .42, .8], 210, '#eef1fb', .62); sheet(150, 90, [.55, .30, 1], 230, '#fff0dd', .42);      // two pale sheets behind the viewer, as a photographer hangs them, so that metal has something to mirror
    sheet(150, 110, [-.42, -.04, 1], 235, '#f2f1ee', .3);      // at eye height, for upright doors
    sheet(210, 80, [-.1, .55, -1], 230, '#ecebe8', .45); sheet(26, 200, [.12, .55, -1], 215, '#fff', .012); sheet(150, 150, [1, .12, -.5], 230, '#ecebe8', .24); sheet(70, 170, [-.5, -.12, -1], 230, '#f2ede6', .22); sheet(60, 170, [.42, -.15, -1], 230, '#eef1fb', .2); for (const x of [-.95, -.18, .16, .8]) sheet(34, 500, [x, -.1, -1], 205, '#fff', .012);      // one behind the units with a dark upright before it, for the tops; one at the far right, for the plates that face that way
    for (const [w, d] of [[30, [.17, -.02, 1]], [26, [-.30, 0, 1]], [40, [-.95, 0, .8]], [40, [.8, 0, .7]]]) sheet(w, 700, d, 205, '#fff', .012);                  // and dark uprights between them: bare metal runs from nearly black to nearly white
    const pm = new THREE.PMREMGenerator(this.renderer), mirror = (old, lit) => { old?.dispose(); roof.value = lit; return pm.fromScene(room, .012, 1, 1000, { size: 256 }); };      // a touch soft, so that the grain of the roof boards does not streak the foil
    this.foilMap = mirror(this.foilMap, .4); this.envMap = mirror(this.envMap, 0); pm.dispose();
    this.surfaces.all.uSky.value = this.envMap.texture; this.surfaces.all.uFoil.value = this.foilMap.texture;
  }

  /** Light or dark page. The attic stays; a light page needs a brighter picture. */
  theme(dark) {
    this.dark = dark; const c = this.back = new THREE.Color(dark ? PAGE.dark : PAGE.light);
    this.renderer.toneMappingExposure = dark ? 1 : 1.25; const A = this.surfaces.all; A.uBright.value = this.renderer.toneMappingExposure / .6; A.uSkies.value = SKY;
    this.colors = Object.fromEntries(Object.entries(MARKS[dark ? 'dark' : 'light']).map(([k, v]) => [k, new THREE.Color(v)]));
    A.uBack.value.copy(c).convertLinearToSRGB(); A.uTouchColor.value.set(MARKS[dark ? 'dark' : 'light'].lit);
  }

  size(w, h, dpr) {
    this.dpr = Math.min(dpr || devicePixelRatio, 2); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.drop();
  }
  /** How sharp the next pictures are: 1 = every point of the screen. Less only while something moves on a device that cannot keep up (keepUp in js/main.js). */
  grain(k) { const q = this.dpr * k; if (Math.abs(this.renderer.getPixelRatio() - q) > 1e-4) { this.renderer.setPixelRatio(q); this.drop(); } }
  drop() { for (const t of [this.copy, this.sum, ...Object.values(this.masks || {})]) t?.dispose(); this.copy = this.sum = null; this.masks = {}; }

  // ------------------------------------------------------------------------------------------------ getting a picture ready
  /** Says of every mesh which program draws it, lays all shapes in their row and works out the soft shadows. Call again when the world has changed. */
  use(world) {
    for (const t of this.world?.things || []) t.wool?.leave(this.painter);
    this.world = world; world.group.updateMatrixWorld(true); if (world.job) this.surfaces.job.set(world.job);
    const S = this.surfaces; S.lay(world.things.flatMap(t => t.meshes.map(m => m.userData.surface))); this.rooms();
    this.painter.leave(this.runs.sets); const pairs = this.pairs = new Map();
    for (const t of world.things) {
      t.u ||= thingNumbers(); t.coreU ||= { ...t.u, uFade: { value: 0 }, uThing: { value: new Float32Array(12) } }; t.shade ||= { value: 1 }; if (t.wool) t.wool.u = t.u;
      t.torn = !!t.wool || t.meshes.some(m => m.userData.cutout);
      for (const { userData: d } of t.meshes) {
        const core = coreOf(t, d), within = core || insideOf(t, d); d.within = insideOf(t, d); d.line = S.line(d.surface); d.kind = S.kind(d.surface, d.picture, within) + (within ? t.unit : '') + (d.dress ? '|' + d.dress.name : '');
        if (!pairs.has(d.kind)) pairs.set(d.kind, S.pair(d.surface, { picture: d.picture, rooms: within ? world.units[t.unit]?.rooms || {} : null, dress: d.dress })); d.pair = pairs.get(d.kind); d.pair.cut ||= !!d.cutout; if (d.pair.clear < 1) t.torn = world.clear = true;
      }
    }
    this.make(); S.fill();      // all programs are asked for at once, so that they are made side by side, and beside all that follows here
    this.runs.make(world); for (const p of this.runs.pieces) { const { t, d, pair } = p; p.u = coreOf(t, d) ? t.coreU : t.u; p.casts = !d.flat && pair.clear === 1 && !d.shadeless; }
    { const e = world.edge || [0, 0, 1e6, 1e6], A = this.surfaces.all; A.uEdge.value.set(...e); A.uRim.value.set(1 / e[2], 1 / e[3]); }
    ['uPan', 'uOver'].forEach((k, i) => this.surfaces.all[k].value.set(...(world.low ? world.low[i] : [0, 0, 0, 0])));
    this.softly(); this.probes(); this.frameShadow(); this.shadowKey = ''; this.above();
  }

  /** Which surroundings what stands inside a unit mirrors: every part there has its own, seven to a unit at most. 0 = the open attic. */
  rooms() {
    const W = this.world, mid = o => o.getCenter(new THREE.Vector3()), next = (c, L) => L.reduce((x, y) => mid(x.box).distanceTo(c) <= mid(y.box).distanceTo(c) ? x : y), bare = d => this.surfaces.look(d.surface).metalness >= .4;
    for (const u of Object.values(W.units)) {
      u.rooms ||= Object.fromEntries(Array.from({ length: ROOMS }, (_, i) => ['uRoom' + (i + 1), { value: null }])); const L = W.things.filter(t => t.kind === 'in' && t.meshes.length && t.unit === u.id);
      u.parts = L.slice(0, ROOMS); L.forEach((t, i) => t.room = 1 + (i < ROOMS ? i : u.parts.indexOf(next(mid(t.box), u.parts))));
    }
    for (const t of W.things) {
      const near = W.units[t.unit]?.parts || [], first = {}, key = d => d.surface + (coreOf(t, d) ? '|core' : '') + (d.picture?.uuid || '');
      for (const m of t.meshes) {      // bare sheet of the cabinet itself that stands inside, like the wall behind the burners: what the part next to it mirrors
        const d = m.userData; d.room = t.kind === 'in' && !d.outside ? t.room : 0;
        if (t.kind === 'cabinet' && !d.outside && (d.inside || d.core) && near.length && bare(d)) first[key(d)] ||= next(mid(new THREE.Box3().setFromObject(m)), near).room;
      }
      if (t.kind === 'cabinet') for (const { userData: d } of t.meshes) if (coreOf(t, d) || insideOf(t, d)) d.room = first[key(d)] || 0;
    }
  }

  /**
   * What metal inside a cabinet mirrors is not the open attic but the cabinet round it, with the light coming in at the door side. So every inside
   * part gets surroundings of its own: a picture all round, taken from its middle with the doors off and without the part itself. Everything in
   * that picture is drawn plainly, by one small program. What is thin and close is left out: one red wire near the middle would fill half of it.
   */
  probes() {
    const W = this.world, parts = Object.values(W.units).flatMap(u => u.parts); for (const p of this.probed || []) p.dispose(); this.probed = []; if (!parts.length) return;
    const pm = new THREE.PMREMGenerator(this.renderer), at = new THREE.Vector3(), c = this.key.color, k = this.key.intensity / Math.PI / SKY;
    const gray = q => q.clone().lerp(new THREE.Color().setScalar(.2126 * q.r + .7152 * q.g + .0722 * q.b), .9);      // the wood's own color would turn bare sheet into cardboard
    const looks = this.surfaces.names.map(n => this.surfaces.look(n === 'tuft' ? 'fluff' : n)), plain = (floor, line = 0) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, toneMapped: false, defines: { MANY: looks.length },
      uniforms: { sky: { value: this.envMap.texture }, colors: { value: looks.map(s => (floor ? gray(s.color) : s.color.clone()).multiplyScalar(1 - .35 * s.metalness)) }, line: { value: line }, sun: { value: new THREE.Vector3(c.r * k, c.g * k, c.b * k) }, way: { value: LAMP } }, vertexShader: PLAIN_V, fragmentShader: PLAIN_F });
    const wood = plain(true), others = plain(false), dress = p => p.t.id === 'floor' ? wood : others, used = [wood, others];
    const covers = new THREE.Group(); for (const t of W.things) for (const m of t.meshes) if (m.userData.cover) { used.push(plain(t.id === 'floor', m.userData.line)); covers.add(new THREE.Mesh(m.geometry, used.at(-1))); }
    this.room.add(this.runs.group, covers); this.runs.look(null);      // these three.js draws, from a copy of the rows that it keeps for so long
    for (const t of parts) {
      this.runs.lay(p => p.t !== t && p.t.kind !== 'door' && !THIN.includes(p.d.surface) && p.pair.clear === 1, dress);
      t.box.getCenter(at); const p = pm.fromScene(this.room, .03, .3, 1000, { size: 256, position: at }); this.probed.push(p); W.units[t.unit].rooms['uRoom' + t.room].value = p.texture;
    }
    this.room.remove(covers, this.runs.group); this.runs.release(); for (const m of used) m.dispose(); pm.dispose();
  }

  /** The bed of wool gets the soft shadows that were worked out for the rough mesh over it. */
  above() { for (const t of this.world.things) t.wool?.shade(this.renderer); }

  /** The lamp's shadow picture covers exactly what is there. */
  frameShadow() {
    const b = new THREE.Box3(); for (const t of this.world.things) if (t.id !== 'floor') b.union(t.box); if (b.isEmpty()) b.set(new THREE.Vector3(-50, 0, -50), new THREE.Vector3(50, 50, 50));
    b.expandByScalar(22); b.min.y = Math.min(b.min.y, -8);
    const c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2, s = this.key.camera;
    s.up.set(.45, 1, 0).normalize();      // turned a little: rows of points that run along the furnace's edges would make a shadow's edge a saw blade
    s.position.copy(c).addScaledVector(LAMP, R + 40); s.lookAt(c); s.updateMatrixWorld(); const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(s.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, -v.z); z1 = Math.max(z1, -v.z); }
    Object.assign(s, { left: x0, right: x1, bottom: y0, top: y1, near: Math.max(1, z0 - 5), far: z1 + 5 }); s.updateProjectionMatrix();      // tight round it, as the lamp sees it
    this.key.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(s.projectionMatrix).multiply(s.matrixWorldInverse);
    const A = this.surfaces.all; A.uLamp.value.set(1 / (x1 - x0), 1 / (y1 - y0), s.far - s.near, LAMP_SIZE); A.uLampAxes.value.setFromMatrix4(s.matrixWorldInverse);
    this.spots = Object.values(this.world.units).filter(u => u.cabinet).map(u => { const q = u.cabinet.box; return { u, at: new THREE.Vector3((q.min.x + q.max.x) / 2, (q.min.y + q.max.y) / 2 + 2, q.max.z) }; });
    A.uWay.value.copy(LAMP); A.uBeam.value.set(...(this.spots.length ? BEAM : [1, 1])); if (!this.spots.length) this.hang(c, R * 1.4); else this.aim();
    this.lampNew = true;
  }

  /** Where the lamp shines, and from how far. */
  hang(p, D) { this.surfaces.all.uPool.value.set(p.x + LAMP.x * D, p.y + LAMP.y * D, p.z + LAMP.z * D, D); }
  /** The technician takes the lamp along: it shines on the first unit, and goes to the one that is open as fast as its doors come off. */
  aim() {
    const [a, b] = this.spots; if (!a) return; const k = b ? ease(b.u.open.x) * (1 - .5 * a.u.open.x) : 0;
    this.hang(b ? a.at.clone().lerp(b.at, k) : a.at, LAMP_D);
  }

  /**
   * Soft shadows: how much of the attic's light reaches every point, worked out once by the graphics chip. From each of SOFT directions, chosen by
   * how bright the attic is there, a depth picture tells which points it reaches. Three answers a point: doors on, doors off, cabinets away.
   */
  softly() {
    const r = this.renderer, order = t => t.kind === 'door' ? 2 : t.kind === 'cabinet' ? 1 : 0, covers = this.world.things.flatMap(t => t.meshes.filter(m => m.userData.cover)).map(m => m.geometry);
    const lit = this.runs.pieces.filter(p => !p.d.flat && p.pair.clear === 1); let n = 0, tri = 0; for (const s of this.runs.sets) { s.at = n; n += s.n; } for (const p of lit) if (p.casts) tri += p.count; const rough = covers.map(g => { const at = n; n += g.attributes.position.count; return [g, at]; });
    if (!n) return;
    const W = 2048, H = Math.ceil(n / W), P = new Float32Array(W * H * 4), Q = new Float32Array(W * H * 4), I = new Uint32Array(tri), ends = [0, 0, 0]; let e = 0;
    const put = (at, count, p, q, step, k) => { for (let i = 0, a = 4 * at; i < count; i++, a += 4) for (let j = 0; j < 3; j++) { P[a + j] = p[3 * i + j]; Q[a + j] = q[step * i + j] * k; } };
    for (const s of this.runs.sets) put(s.at, s.n, s.P, s.N, 4, 1 / 32767); for (const [g, at] of rough) put(at, g.attributes.position.count, g.attributes.position.array, g.attributes.normal.array, 3, 1);
    for (const p of lit) for (let i = 4 * (p.set.at + p.from), end = i + 4 * p.n; i < end; i += 4) P[i + 3] = 1; for (const [g, at] of rough) for (let i = 0; i < g.attributes.position.count; i++) P[4 * (at + i) + 3] = 1;      // 1: this point is asked for
    for (let k = 0; k < 3; k++) { for (const p of lit) if (p.casts && order(p.t) === k) for (let i = p.start; i < p.start + p.count; i++) I[e++] = p.set.at + p.set.I[i]; ends[k] = e; }      // cabinets after the rest, doors last. Loose wool throws none: its shape is only a rough cover, its shade on the boards is drawn
    const tex = a => { const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, tp = tex(P), tn = tex(Q);
    const dirs = this.directions(), box = new THREE.Box3(); for (const t of this.world.things) box.union(t.box); box.expandByScalar(2);
    const ball = box.getBoundingSphere(new THREE.Sphere()), R = ball.radius, MAP = 2048;
    const depth = new THREE.WebGLRenderTarget(MAP, MAP, { depthTexture: new THREE.DepthTexture(MAP, MAP, THREE.UnsignedIntType) });
    const out = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    /* everything as one shape, so that a direction takes three draws: the rest, then the cabinets, then the doors into the same depth picture */
    const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0, 2 * R), dm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), one = new THREE.BufferGeometry(), all = new THREE.Scene(), body = new THREE.Mesh(one, dm);
    one.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(P, 4), 3, 0)); one.setIndex(new THREE.BufferAttribute(I, 1)); body.frustumCulled = false; all.add(body);
    const add = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { tp: { value: tp }, tn: { value: tn }, td: { value: depth.depthTexture }, vp: { value: new THREE.Matrix4() }, d: { value: new THREE.Vector3() }, far: { value: 2 * R }, which: { value: new THREE.Vector4() } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // a blocked direction is not black: the thing in the way is lit too, the more the farther off it is
      fragmentShader: `precision highp float;uniform highp sampler2D tp,tn,td;uniform mat4 vp;uniform vec3 d;uniform float far;uniform vec4 which;out vec4 o;
void main(){ivec2 t=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(tp,t,0);if(p.w<.5)discard;vec3 n=texelFetch(tn,t,0).xyz;float k=max(0.,dot(n,d));vec4 s=vp*vec4(p.xyz+n*.10+d*.06,1.);vec3 u=s.xyz*.5+.5;
float z=texture(td,u.xy).r,gap=(u.z-z)*far,v=gap<.05+far*.0009*sqrt(max(0.,1.-k*k))/max(k,.12)?1.:.46*(1.-exp(-gap*.07));o=vec4(which.xyz*k*v,which.w*k);}`,
    });
    const auto = r.autoClear, was = r.getClearAlpha(); r.autoClear = false; r.setRenderTarget(out); r.setClearColor(0, 0); r.clear();
    const states = [[0, ends[0], new THREE.Vector4(0, 0, 1, 0)], [ends[0], ends[1], new THREE.Vector4(0, 1, 0, 0)], [ends[1], ends[2], new THREE.Vector4(1, 0, 0, 1)]];
    for (const x of dirs) {
      cam.position.copy(ball.center).addScaledVector(x, R); cam.up.set(0, 1, 0); if (Math.abs(x.y) > .98) cam.up.set(1, 0, 0); cam.lookAt(ball.center); cam.updateMatrixWorld();
      add.uniforms.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); add.uniforms.d.value.copy(x);
      r.setRenderTarget(depth); r.clear();
      for (const [from, to, which] of states) {
        if (to > from) { one.setDrawRange(from, to - from); r.setRenderTarget(depth); r.render(all, cam); } add.uniforms.which.value.copy(which); this.pass(add, out);
      }
    }
    r.setRenderTarget(null); r.setClearColor(0, was); r.autoClear = auto;
    const a = new Uint16Array(W * H * 4), f = THREE.DataUtils.fromHalfFloat; r.readRenderTargetPixels(out, 0, 0, W, H, a);
    const read = (at, c, s) => {      // the fourth number stays: it says what the point mirrors
      for (let i = 0, k = at * 4; i < c; i++, k += 4) { const full = f(a[k + 3]); for (let j = 0; j < 3; j++) { let x = full > 1e-3 ? f(a[k + j]) / full : .5; if (j === 2) x = (x + f(a[k]) / Math.max(full, 1e-3)) / 2; s[i * 4 + j] = Math.max(0, Math.min(255, 255 * x + .5)); } } return s;
    };
    for (const p of lit) read(p.set.at + p.from, p.n, p.set.S.subarray(4 * p.from, 4 * (p.from + p.n))); for (const s of this.runs.sets) s.g.attributes.aSoft.needsUpdate = true;
    for (const [g, at] of rough) g.setAttribute('aSoft', new THREE.BufferAttribute(read(at, g.attributes.position.count, new Uint8Array(4 * g.attributes.position.count)), 4, true));
    for (const x of [tp, tn, depth.depthTexture, depth, out, dm, add, one]) x.dispose(); this.blind = r.getContext().isContextLost();      // worked out while the graphics were taken away: all black, so it is done again when they come back
  }

  /** Directions picked by how bright the attic is there, spread evenly, a little of them everywhere. */
  directions() {
    if (this.dirs) return this.dirs;
    const im = this.sky.image, A = 32, B = 64, cells = [], v = (x, y) => { const i = (y * im.width + x) * 4, d = im.data, h = d instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : z => z; return .2126 * h(d[i]) + .7152 * h(d[i + 1]) + .0722 * h(d[i + 2]); };
    let sum = 0, all = 0;
    for (let i = 0; i < A; i++) for (let j0 = 0; j0 < B; j0++) {
      const j = i % 2 ? B - 1 - j0 : j0, th = (i + .5) / A * Math.PI, ph = (j + .5) / B * 2 * Math.PI; let l = 0;
      const row = Math.floor((this.sky.flipY ? 1 - (i + .5) / A : (i + .5) / A) * im.height), col = Math.floor((j + .5) / B * im.width); for (const [a, b] of [[0, 0], [5, 3], [-5, 3], [5, -3], [-5, -3]]) l += v((col + a + im.width) % im.width, Math.max(0, Math.min(im.height - 1, row + b))) / 5;
      const w = Math.sin(th); all += w; sum += l * w; cells.push({ d: new THREE.Vector3(Math.sin(th) * Math.cos(ph - Math.PI), Math.cos(th), Math.sin(th) * Math.sin(ph - Math.PI)), l, s: w });
    }
    const mean = sum / all; let tot = 0; for (const c of cells) tot += c.w = (Math.min(c.l, mean * 12) + mean * .5) * c.s;
    const out = []; let acc = 0, k = 0; for (const c of cells) { acc += c.w; while (k < SOFT && (k + .5) / SOFT * tot <= acc) { out.push(c.d.clone().add(new THREE.Vector3(halton(k + 1, 2) - .5, halton(k + 1, 3) - .5, halton(k + 1, 5) - .5).multiplyScalar(.1)).normalize()); k++; } }
    return this.dirs = out;
  }

  // ------------------------------------------------------------------------------------------------ every picture
  /** Reads the numbers of every thing and sets what is solid, faded, marked, lit and moved. Call after the camera and the numbers moved. */
  pose() {
    const W = this.world; if (!W) return; let key = ''; this.aim();
    for (const u of Object.values(W.units)) for (const d of u.doors) {
      const p = u.open.x, a = d.group.userData.away || [40, 0, 0], s = ease((p - .3) / .7);
      d.group.position.set(a[0] * s, a[1] * s + 1.5 * ease(p / .4), a[2] * s + 7 * ease(p / .45)); d.group.updateMatrixWorld(true);
    }
    for (const t of W.things) {
      const u = t.unit && W.units[t.unit], open = u ? u.open.x : 0;
      let o = 1 - .9 * t.fade.x; if (t.kind === 'door') o *= 1 - ease((open - (t.near ? .15 : .45)) / .5); o *= 1 - .74 * t.ghost.x * (1 - t.fade.x * .6); o = Math.max(o, .3 * t.touch.x);
      t.solid = o > .998; t.hidden = o < .004;
      t.u.uTouch.value = t.touch.x; t.u.uLit.value = t.lit.x; t.u.uFade.value = t.fade.x; t.coreU.uFade.value = t.core.x;
      const A = t.warn.x * (t.kind === 'in' ? Math.max(open, W.see.x) : 1), M = t.ghost.x, m = t.u.uMark.value, k = Math.max(A, M); if (k > 0) { const a = this.colors.film || this.colors.attn, b = this.colors.missing, f = M / (A + M); m.set(a.r + (b.r - a.r) * f, a.g + (b.g - a.g) * f, a.b + (b.b - a.b) * f, k * (1 - .7 * t.fade.x) * (1 + 1.2 * M)); } else m.set(0, 0, 0, 0);      // what is missing is a red film, what needs attention a tint
      const w = W.see.x; t.u.uState.value.set((1 - open) * (1 - w), open * (1 - w), w, 0); packThing(t.u); packThing(t.coreU);
      t.shade.value = t.faint ? 0 : (1 - .55 * w * (t.kind === 'cabinet' || t.kind === 'door' ? 1 : 0)) * (1 - ease(M * 1.4)) * (t.kind === 'door' ? 1 - ease((open - (t.near ? .15 : .45)) / .5) : 1) * (1 - ease(t.core.x));      // what has faded away behind a picked part throws no shadow on it
      if (t.kind === 'door' || t.shade.value < 1) key += t.id + open.toFixed(4) + t.shade.value.toFixed(3);
      const q = 1 - .9 * t.core.x; t.wool?.pose(o);
      for (const p of t.pieces) {
        const { d } = p, v = p.v = (d.core && t.kind === 'cabinet' ? q : o) * p.pair.clear; p.solid = v > .998; p.on = v >= .004;
        p.layer = p.solid ? 0 : d.cutout ? t.ghost.x ? 8 : 2 : t.kind === 'in' || d.core ? t.ghost.x ? 4 : 1 : t.ghost.x ? 6 : w && (t.kind === 'cabinet' || t.kind === 'door') ? 7 : 5;
      }
    }
    if (key !== this.shadowKey) { this.shadowKey = key; this.lampNew = true; }
  }

  /** The lamp's shadow picture, when something in its light has moved, and from it the small one that tells where its light is certain. */
  lampSees() {
    if (!this.lampNew) return; this.lampNew = false; this.aside(); const { camera, shadow } = this.key, shade = p => p.t.shade.value;
    const casts = p => p.casts && shade(p) > 0; this.painter.cast(this.runs.list(casts, (a, b) => shade(a) === shade(b), { whole: true, all: true }), camera, shadow, shade); this.reach(casts);
    this.sure.make(shadow, this.surfaces.all, (m, to) => this.pass(m, to)); for (const t of this.world.things) t.wool?.light(this);
  }

  /** The part of the shadow picture in which anything throws a shadow: beside it no dot has to look. With a part picked that is nearly everywhere, because what is faded throws none. */
  reach(casts) {
    const box = this.seenBox(this.runs.pieces.filter(casts), this.key.matrix), L = this.surfaces.all.uLamp.value, w = 27 * L.w, C = this.surfaces.all.uCast.value;      // 27: a hair more than lampShadow looks round itself (WIDE in js/sure.js)
    if (box) C.set(Math.max(0, box.min.x - w * L.x), Math.max(0, box.min.y - w * L.y), Math.min(1, box.max.x + w * L.x), Math.min(1, box.max.y + w * L.y)); else C.set(2, 2, -2, -2);
  }
  /** The rectangle some pieces fill in a picture taken with that matrix; null when there are none. Behind the eye there is no such thing: then it is the whole picture. */
  seenBox(pieces, matrix) {
    if (!pieces.length) return null; const out = new THREE.Box2(), v = new THREE.Vector4(), e = matrix.elements; for (const p of pieces) {
      const g = p.t.group.position, { min, max } = p.box; for (let i = 0; i < 8; i++) { v.set((i & 1 ? max.x : min.x) + g.x, (i & 2 ? max.y : min.y) + g.y, (i & 4 ? max.z : min.z) + g.z, 1); const w = e[3] * v.x + e[7] * v.y + e[11] * v.z + e[15]; if (w < 1e-3) return out.set({ x: -1, y: -1 }, { x: 1, y: 1 }); v.applyMatrix4(matrix); out.expandByPoint({ x: v.x / w, y: v.y / w }); }
    } return out;
  }

  /** From where one looks, and the two lamps. The one on the viewer's forehead hangs a hand above the eye, and is stronger where the work lamp does not help. */
  eye() {
    const c = this.camera, e = (c.updateMatrixWorld(), c.matrixWorld.elements), A = this.surfaces.all, light = (to, l) => to.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity);
    this.brow.intensity = .6 + .9 * THREE.MathUtils.smoothstep(-(e[8] * LAMP.x + e[9] * LAMP.y + e[10] * LAMP.z), -.2, .45); light(A.uKey.value, this.key); light(A.uBrow.value, this.brow);
    A.uEye.value.set(e[12], e[13], e[14]); A.uAxis.value.set(e[8], e[9], e[10]); A.uAbove.value.set(7 * e[4] - 3 * e[0], 7 * e[5] - 3 * e[1], 7 * e[6] - 3 * e[2]);
  }
  /** The page's color, and nothing in front of it. */
  clear(color = this.back, alpha = 1) { const r = this.renderer; r.state.buffers.color.setMask(true); r.setClearColor(color, alpha); r.clear(); r.setClearColor(0, 1); }
  /** What nobody will read any more of the picture that is being drawn on. What is not named here an iPad's chip carries from its tiles to the memory, and back for the next step: 91 MB for the depth of the canvas alone. */
  spare(...what) { const gl = this.renderer.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, what.map(k => gl[k])); }
  /** Before the first picture beside the canvas: a browser owes the canvas a clean start once it has been shown, and Safari gives it that in the middle of the other picture, for nothing. Unless it is clean already. */
  aside() { if (this.clean) return; this.clean = true; this.renderer.setRenderTarget(null); this.clear(); if (this.tiled) this.spare('COLOR', 'DEPTH'); }      // other chips would rather have it cleared and left alone
  /** One step of a picture: runs, and between what stands before it and what lies under it the bed of wool. wool: as it is ('solid', 'faded'), or only its 'depth'. */
  step(runs, way, strong, wool) {
    const P = this.painter, n = runs.filter(q => q.order < 4).length; P.draw(runs.slice(0, n), way, strong); if (wool) this.bed(wool); P.draw(runs.slice(n), way, strong);
  }

  bed(way) { for (const t of this.world.things) t.wool?.draw(this.painter, way === 'depth' ? way : t.wool.way); }

  /** One picture on the canvas. fine: the i-th of those that make the still one, with more looks into the shadows, each time in other directions (see lampShadow in js/dots.js). */
  draw(fine = false, i = 0) {
    const all = this.surfaces.all; all.uFew.value = fine ? -1 - i * ROUNDS * GOLD % 1 : 1; all.uTurn.value = fine ? SHIFTS[i][2] : 0; const r = this.renderer, c = this.camera, W = this.world, P = this.painter, R = this.runs; if (!W) { r.setRenderTarget(null); this.clear(); return; }
    this.clean = false; this.lampSees(); this.eye(); for (const t of W.things) t.wool?.aim(c, this.canvas.height, !!fine);
    P.look(c); R.look(c, fine ? 0 : this.canvas.height / 2 * c.projectionMatrix.elements[5]); r.info.reset(); for (const t of W.things) if (!t.hidden) t.wool?.folds(P, this.canvas.width + 1 >> 1, this.canvas.height + 1 >> 1, () => this.aside()); const marked = this.marks();      // before the canvas is touched: Apple's chips would have to put it aside and fetch it again
    const alike = (a, b) => a.v === b.v && same(a.u, b.u), any = () => true, left = p => p.v;      // what can go in one run: what is equally strong, marked and lit
    const bed = W.things.some(t => t.wool && !t.solid && !t.hidden), shine = t => t.lit.x * (1 - t.ghost.x); let used = bed ? 36 : 0; for (const p of R.pieces) if (p.on && !p.solid) used |= 1 << p.layer;
    const twice = p => used && p.pair.clear === 1 && !p.t.torn && shine(p.t) > .998;      // what is picked is drawn once more over all of this at the end: here only where it is. Not what is torn at its rims, or half clear somewhere: there its own color shows from under that
    r.setRenderTarget(null); this.clear(); P.draw(R.list(p => p.on && p.solid && twice(p), (a, b) => a.pair === b.pair || !a.d.cutout && !b.d.cutout, { whole: true }), 'place'); this.step(R.list(p => p.on && p.solid && !twice(p), alike), 'solid', null, W.things.some(t => t.wool && t.solid) && 'solid');
    if (used) {
      if (used & 4) used |= 32; if (used & 256) used |= 64;
      /* one step after the other, each with a depth of its own: the inside of the open unit, what is Missing in it, what stands beside it, the clear walls of See-through, what is Missing there.
         With one depth for all, a part behind another see-through one would come or go at once. What is Missing inside stands before some walls and behind others:
         while they fade it is drawn partly under and partly over them, the more under them the clearer they are, and all together as strong as ever.
         late: behind clear walls what stands outside begins to fade by itself; it is still nearly solid, so what is Missing comes after it. */
      let share = 0; for (const t of W.things) if (t.kind === 'in' && t.ghost.x && !t.hidden) share = Math.max(share, Math.min(.85, W.units[t.unit].cabinet.fade.x)); if (!(used >> 4 & 1)) share = 0;
      let under = share > 0; const k = under ? Object.values(W.units)[0].cabinet.core.x : 0, late = W.see.x > 0 && k > 0 && k < .5;
      const lost = p => { const g = p.t.kind === 'in' && p.t.ghost.x ? Math.min(.85, W.units[p.t.unit].cabinet.fade.x) : 0; return g > 0 ? 1 - (1 - p.v) ** (under ? g : 1 - g) : p.v; };
      for (const n of late ? [1, 5, 4, 7, 4, 6] : under ? [1, 4, 5, 7, 4, 6] : [1, 4, 5, 7, 6]) if (used >> n & 1) {
        P.draw(R.list(p => p.on && p.layer === n, any, { whole: true }), 'depth');      // its depth first, so that only its nearest surface shows, not everything behind it. Also where nothing else stands behind it: what lies a hair apart, like the bright patches on the coil's fins, shows as it does here
        const rim = n === 5 ? 2 : n === 6 ? 8 : -1, wool = n === 5 && bed, cut = R.list(p => p.on && p.layer === rim, alike);      // tufts, cut out by their own picture: a plain program would lay the depth of the whole card
        if (wool || cut.length) this.step(cut, 'behind', left, wool && 'depth');
        this.step(R.list(p => p.on && (p.layer === n || p.layer === rim), n === 4 ? (a, b) => alike(a, b) && (a.t.kind === 'in') === (b.t.kind === 'in') : alike), 'faded', n === 4 ? lost : left, wool && 'faded');
        if (under && n === 4) { under = false; r.clearDepth(); this.behind(late, bed); }
      }
      /* the picked part once more, over everything of the others that still shows in front of it; the one picked before goes the same way, so that neither comes or goes at once */
      const far = t => t.box.getCenter(new THREE.Vector3()).distanceToSquared(c.position);
      for (const top of W.things.filter(t => !t.hidden && shine(t) > .01).sort((a, b) => far(b) - far(a))) {
        r.clearDepth(); P.draw(R.list(p => p.on && p.t === top, any, { whole: true }), 'depth'); P.draw(R.list(p => p.on && p.t === top, (a, b) => a.pair === b.pair && a.u === b.u), 'faded', p => shine(top) * p.pair.clear);
      }
    }
    if (marked) this.edges(); this.spare('DEPTH');
  }
  /** The depth once more as it was before what is Missing inside a unit was drawn. */
  behind(late, bed) {
    const r = this.renderer, q = r.state.buffers.color, W = this.world, R = this.runs; q.setMask(false); q.setLocked(true);
    this.step(R.list(p => p.on && p.solid, (a, b) => a.pair === b.pair || !a.d.cutout && !b.d.cutout, { whole: true }), 'place', null, (W.things.some(t => t.wool && t.solid) || late && bed) && 'solid');
    if (late) this.painter.draw(R.list(p => p.on && p.layer === 2, (a, b) => a.v === b.v && same(a.u, b.u)), 'behind', p => p.v);
    this.painter.draw(R.list(p => p.on && (p.layer === 1 || late && p.layer === 5), () => true, { whole: true }), 'depth'); q.setLocked(false);
  }

  /** Thin lines round what is picked or marked, so that a mark also reads without its color. They stay behind closed doors: a dot tells of those. */
  marks() {
    const W = this.world, on = W.things.filter(t => !t.hidden && (t.lit.x > .01 || t.warn.x > .01 || t.ghost.x > .01) && t.fade.x < .99); if (!on.length) return false;
    const r = this.renderer, P = this.painter, R = this.runs, w = Math.max(1, Math.round(this.canvas.width / 2)), h = Math.max(1, Math.round(this.canvas.height / 2));
    const box = this.marked = this.seenBox(R.pieces.filter(p => p.on && !p.out && on.includes(p.t)), (this.M ||= new THREE.Matrix4()).multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)); if (!box) return false;      // none of them in view: there is nothing to draw a line round
    /* as big a piece of that picture as they need: all of it, half or a quarter each way. Its dots lie where they always do */
    const from = (v, n) => Math.max(0, Math.floor((v + 1) / 2 * n) - 8), to = (v, n) => Math.min(n, Math.ceil((v + 1) / 2 * n) + 8), x0 = from(box.min.x, w), y0 = from(box.min.y, h), wide = to(box.max.x, w) - x0, high = to(box.max.y, h) - y0; if (wide <= 0 || high <= 0) return false;
    const m = this.mask = this.masked([4, 2, 1].find(k => k === 1 || wide <= w / k && high <= h / k)), x1 = Math.min(x0, w - m.width), y1 = Math.min(y0, h - m.height); this.maskAt = [w / m.width, h / m.height, -x1 / m.width, -y1 / m.height]; m.viewport.set(-x1, -y1, w, h); this.aside(); r.setRenderTarget(m); this.clear(0, 0);
    let any = false; const ink = new THREE.Color(), show = (f, color) => { const L = R.list(p => p.on && f(p.t, p), () => true, { whole: true }); P.draw(L, color ? 'ink' : 'depth', null, color); any ||= !!color && L.length > 0; }, solid = W.things.filter(q => q.solid && q.id !== 'floor' && !on.some(t => t === q || t.kind === 'cabinet' && t.unit === q.unit));
    const bare = t => t.kind === 'in' ? Math.max(W.see.x, ease((W.units[t.unit].open.x - .5) / .35)) : 1;      // the lines go while the doors come, and none is left in a gap beside the flue or in the doors' slots
    const wire = p => p.d.core && [...THIN, 'vinyl', 'copper'].includes(p.d.surface);      // they belong to the cabinet, but they are no wall: a line round each of them would color them. Of a part inside only what stands on such a surface gets lines
    const paint = L => { for (const t of L) for (const [k, ch] of ['lit', 'warn', 'ghost'].entries()) if (t[ch].x > .01 && (t.id !== 'hx' || !k)) { const x = t[ch].x * (1 - t.fade.x) * bare(t); show((q, p) => q === t && (t.kind !== 'in' || !wire(p)), ink.setRGB(k === 0 ? x : 0, k === 1 ? x : 0, k === 2 ? x : 0)); } };
    // an open unit's parts show their lines through each other, but not through a wall; what stands outside is hidden by both
    show((t, p) => t.kind !== 'in' && solid.includes(t) && !wire(p)); paint(on.filter(t => t.kind === 'in')); const out = on.filter(t => t.kind !== 'in'); if (out.length) { show(t => t.kind === 'in' && solid.includes(t)); paint(out); }
    if (any) { this.spare('DEPTH_ATTACHMENT'); r.render(this.none, this.camera); } return any;      // three.js smooths its rims at the end of a picture of its own, so it draws an empty one
  }
  /** The picture the marked things are drawn in, half as fine as the screen: the k-th part of it each way. */
  masked(k) { const n = v => Math.max(1, Math.ceil(Math.max(1, Math.round(v / 2)) / k)); return this.masks[k] ||= new THREE.WebGLRenderTarget(n(this.canvas.width), n(this.canvas.height), { samples: 4, type: THREE.UnsignedByteType, resolveDepthBuffer: false }); }
  edges() {
    const r = this.renderer, w = this.mask.width, h = this.mask.height;
    this.edgeMat ||= flat(`uniform sampler2D t;uniform vec2 px;uniform vec4 at;uniform vec3 A,M,L;uniform float wide;in vec2 u;out vec4 o;
void main(){vec2 v=u*at.xy+at.zw;vec3 c=min(texture(t,v).rgb,1.),hi=c,lo=c;for(int i=0;i<12;i++){float a=float(i)*.5236;vec3 s=min(texture(t,v+vec2(cos(a),sin(a))*px*wide).rgb,1.);hi=max(hi,s);lo=min(lo,s);}
vec3 e=(hi-c);float k=max(e.r*.55,max(e.g,e.b));if(k<.004)discard;vec3 col=(L*e.r*.55+A*e.g+M*e.b)/max(.001,e.r*.55+e.g+e.b);o=vec4(col*k,k)*.95;}`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, at: { value: new THREE.Vector4() }, A: { value: new THREE.Color() }, M: { value: new THREE.Color() }, L: { value: new THREE.Color() }, wide: { value: 1 } }, true);
    const U = this.edgeMat.uniforms; U.t.value = this.mask.texture; U.px.value.set(1 / w, 1 / h); U.at.value.set(...this.maskAt); U.wide.value = 1.1 * r.getPixelRatio() / 2; for (const [k, n] of [['A', 'attn'], ['M', 'missing'], ['L', 'lit']]) U[k].value.copy(this.colors[n]).convertLinearToSRGB();
    /* only where the marked things are, and a little round them: this step looks thirteen times for every dot */
    const { min, max } = this.marked, W = this.canvas.width, H = this.canvas.height, q = r.getPixelRatio(), x = Math.max(0, (min.x + 1) / 2 * W - 8), y = Math.max(0, (min.y + 1) / 2 * H - 8);
    r.setScissor(x / q, y / q, (Math.min(W, (max.x + 1) / 2 * W + 8) - x) / q, (Math.min(H, (max.y + 1) / 2 * H + 8) - y) / q); r.setScissorTest(true); this.pass(this.edgeMat, null); r.setScissorTest(false);
  }

  pass(m, to) { const r = this.renderer; this.quad.material = m; r.setRenderTarget(to); r.render(this.flat, this.flatCam); }

  /** Sharpen when still: one shifted picture a screen refresh, all averaged. i = 0, 1, 2 ...; true while there is more to do. */
  still(i) {
    if (i >= PICTURES) return false;
    const r = this.renderer, c = this.camera, w = this.canvas.width, h = this.canvas.height;
    if (!this.copy) { this.copy = new THREE.FramebufferTexture(w, h); this.copy.colorSpace = THREE.NoColorSpace; this.copy.minFilter = this.copy.magFilter = THREE.NearestFilter; this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); }
    const F = 'uniform sampler2D t;uniform float k;in vec2 u;out vec4 o;void main(){o=vec4(texture(t,u).rgb*k,1.);}';
    this.addMat ||= flat(F, { t: { value: null }, k: { value: 1 } }, true); this.showMat ||= flat(F, { t: { value: null }, k: { value: 1 } });
    if (i === 0) { r.setRenderTarget(this.sum); this.clear(0, 0); }
    const [x, y] = SHIFTS[i]; c.setViewOffset(w, h, x, y, w, h); this.draw(true, i); c.clearViewOffset();
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.copy);
    this.addMat.uniforms.t.value = this.copy; this.addMat.uniforms.k.value = 1 / (TIMES * PICTURES); for (let n = 0; n < TIMES; n++) this.pass(this.addMat, this.sum);
    this.showMat.uniforms.t.value = this.sum.texture; this.showMat.uniforms.k.value = PICTURES / (i + 1); r.setRenderTarget(null); this.clear(); this.pass(this.showMat, null); this.spare('DEPTH');      // cleared, though all of it is painted over: else the old one would be fetched first
    return i + 1 < PICTURES;
  }

  make() { this.painter.make(this.pairs.values()); for (const t of this.world.things) t.wool?.make(this.painter); }
  /** Draws every state once, so that nothing has to be made at the first touch: every program in every way it is ever used. */
  warm() {
    const W = this.world, keep = []; for (const t of W.things) for (const n of t.numbers()) keep.push([n, n.x, n.to, n.v]); for (const u of Object.values(W.units)) keep.push([u.open, u.open.x, u.open.to, u.open.v]);
    this.painter.pictures(this.pairs.values());
    for (const v of [.5, 0]) { for (const [n] of keep) n.x = v; this.pose(); this.draw(); if (v) { this.behind(true, true); this.draw(true); } }      // behind: Apple's chips build a program once more for a step without color
    { const all = x => { for (const t of W.things) t.fade.x = x; this.pose(); }; all(1); this.draw(); this.behind(true, true); all(0); }      // as faded as behind a picked part: for that the short programs are there (js/faint.js), and the insulation's for close by
    { const t = W.things.find(t => t.kind === 'rest' && t.name); if (t) { t.warn.x = 1; this.pose(); this.draw(); t.warn.x = 0; } }      // a mark while everything stands solid: the only time the mask gets a depth step
    this.behind(false, false);
    for (const k of [1, 2, 4]) this.renderer.initRenderTarget(this.masked(k));
    this.still(0); this.still(1); this.behind(false, false);
    for (const [n, x, to, s] of keep) { n.x = x; n.to = to; n.v = s; } this.pose(); this.draw();
    const gl = this.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  /** What can be got ready beside the page once it is there: the simpler shapes for pictures that move. They go by the soft light too, so not before that is right. */
  thin() { if (!this.blind) this.runs.thin(); }

  /** After a graphics reset everything that was made on the chip has to be made again. */
  again() { this.drop(); this.painter.again(); if (!this.sky) return; this.surfaces.again(); this.surroundings(); if (this.world) { this.make(); this.painter.pictures(this.pairs.values()); if (this.blind) { this.softly(); this.thin(); } this.probes(); this.above(); this.shadowKey = ''; this.lampNew = true; this.pose(); this.warm(); } }

  info() {
    const i = this.renderer.info; let { triangles: tris, bytes } = this.runs.weigh(); for (const t of this.world?.things || []) if (t.wool) { const w = t.wool.weigh(); tris += w.triangles; bytes += w.bytes; }
    return { triangles: Math.round(tris), draws: i.render.calls, drawn: i.render.triangles, programs: i.programs.length + this.painter.programs.size, textures: i.memory.textures, megabytes: Math.round(bytes / 1e5) / 10 };
  }
}

const PLAIN_V = `in vec4 aTint; in vec4 aSoft; in float aWhat; uniform vec3 colors[MANY]; uniform float line; out vec4 tint; out float soft; out vec3 n, color;
void main() { tint = aTint; soft = aSoft.g; color = colors[int(aWhat + line + .5)]; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const PLAIN_F = `precision highp float; uniform highp samplerCube sky; uniform vec3 sun, way; in vec4 tint; in float soft; in vec3 n, color; out vec4 o;
void main() { vec3 d = normalize(gl_FrontFacing ? n : -n); float s = min(tint.a * tint.a, soft);
  o = vec4(color * tint.rgb * tint.rgb * (textureLod(sky, d, 20.).rgb * max(.035, s) + sun * max(0., dot(d, way)) * smoothstep(.25, .8, s)), 1.); }`;

/** A full screen step of our own. */
function flat(fragment, uniforms, over = false) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, toneMapped: false, transparent: over, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;' + fragment,
    ...(over ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: fragment.includes('discard') ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor } : { blending: THREE.NoBlending }) });
}

/** Does a mesh stand inside its unit? And does it belong to what a cabinet has inside: wires, the panel of the board? */
const insideOf = (t, d) => !d.outside && (t.kind === 'in' || !!d.inside), coreOf = (t, d) => !!d.core && t.kind === 'cabinet';

/** Do two things look the same just now: open as far, as much marked, touched, lit and faded? */
const same = (a, b) => { if (a === b) return true; const p = a.uThing.value, q = b.uThing.value; for (let i = 0; i < 10; i++) if (p[i] !== q[i]) return false; return true; };
