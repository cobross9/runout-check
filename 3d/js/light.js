// The look: the renderer, the attic's light, soft and hard shadows, and how a part fades, glows, is marked or goes missing.
// Everything on the canvas is drawn here. Order: solid things, then only the nearest faded surface, then the marks' edges.
import * as THREE from 'three';
import { HDRLoader } from '../../vendor/three/loaders/HDRLoader.js';
import { Surfaces, packThing, thingNumbers } from './surfaces.js';
import { Sure } from './sure.js';
import { Runs, HERE } from './runs.js';
import { ease } from './motion.js';

const PAGE = { dark: '#15171a', light: '#f7f5f1' };
const MARKS = { dark: { attn: '#f2775f', missing: '#ef4d45', lit: '#9fd0ff' }, light: { attn: '#b4830c', film: '#ffa400', missing: '#c23a2b', lit: '#2b7fd0' } };   // the app's own warning colors; film: the light page's amber as a tint, or a marked part would look like brass
const THIN = ['wire', 'hose', 'label'];      // surfaces left out of the mirror pictures of the parts inside: see probes
export const LAMP = new THREE.Vector3(-.42, .62, .66).normalize();     // where the work lamp hangs, seen from the equipment
const SOFT = 160;                                              // how many directions the soft shadows are worked out from
const LAMP_SIZE = .085;                                        // its half width by its distance: how fast its shadows go soft
const LAMP_D = 66, BEAM = [.3, .4];                             // how far off it hangs, in inches; how much of its light is left beside its beam, and of the light that comes back from the floor far from its spot
const SKY = 2.8;                                               // how strong the attic's light is
const PICTURES = 32;                                           // how many shifted pictures make the sharp one
const ROOMS = 7;                                               // so many parts inside a unit mirror surroundings of their own: a shader can hold sixteen pictures, and it has nine others
const halton = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };

export class Look {
  constructor(canvas, { dark = true } = {}) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.info.autoReset = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 4, 1500);
    this.surfaces = new Surfaces(r);
    this.key = new THREE.DirectionalLight('#ffefd9', 4.3); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.normalBias = .05; this.key.shadow.camera.layers.enableAll();      // its picture sees every layer
    this.key.layers.enableAll(); this.scene.add(this.key, this.key.target);
    this.brow = new THREE.DirectionalLight('#fbf8f4', 0.3); this.brow.layers.enableAll(); this.scene.add(this.brow, this.brow.target);      // the small lamp on the viewer's forehead: it goes where the eye goes, so it needs no shadows
    this.world = null; this.shadowKey = ''; this.runs = new Runs(); this.scene.add(this.runs.group);
    /* depth of a faded thing first, so that only its nearest surface shows, not everything behind it */
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 4 });      // straight back only: with a slope in it a label, or a staple, would show together with the sheet under it
    this.depthOnly.onBeforeCompile = s => { s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; };      // on Apple's chips two programs put the same corner a hair apart, unless both promise this
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.flatCam = new THREE.Camera();
    this.sure = new Sure(); this.speck = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.theme(dark);
    this.ready = this.load();
  }

  async load() {
    const [sky] = await Promise.all([new HDRLoader().loadAsync(new URL('../surfaces/attic.hdr', import.meta.url).href), this.surfaces.load()]);
    sky.mapping = THREE.EquirectangularReflectionMapping; this.sky = sky; this.surroundings();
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
    this.scene.environment = this.surfaces.all.uSky.value = this.envMap.texture; this.surfaces.all.uFoil.value = this.foilMap.texture;
  }

  /** Light or dark page. The attic stays; a light page needs a brighter picture. */
  theme(dark) {
    this.dark = dark; const c = this.back = new THREE.Color(dark ? PAGE.dark : PAGE.light);
    this.scene.background = c; this.renderer.toneMappingExposure = dark ? 1 : 1.25;
    this.colors = Object.fromEntries(Object.entries(MARKS[dark ? 'dark' : 'light']).map(([k, v]) => [k, new THREE.Color(v)]));
    this.surfaces.all.uBack.value.copy(c).convertLinearToSRGB(); this.surfaces.all.uTouchColor.value.set(MARKS[dark ? 'dark' : 'light'].lit);
    this.scene.environmentIntensity = SKY;
  }

  size(w, h, dpr) {
    this.dpr = Math.min(dpr || devicePixelRatio, 2); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.drop();
  }
  /** How sharp the next pictures are: 1 = every point of the screen. Less only while something moves on a device that cannot keep up (keepUp in js/main.js). */
  grain(k) { const q = this.dpr * k; if (Math.abs(this.renderer.getPixelRatio() - q) > 1e-4) { this.renderer.setPixelRatio(q); this.drop(); } }
  drop() { for (const k of ['copy', 'sum', 'mask']) { this[k]?.dispose(); this[k] = null; } }

  // ------------------------------------------------------------------------------------------------ getting a picture ready
  /** Gives every mesh its materials, lays all shapes in their row and works out the soft shadows. Call again when the world has changed. */
  use(world) {
    for (const t of this.world?.things || []) if (t.wool) this.scene.remove(t.wool.group);
    this.world = world; world.group.updateMatrixWorld(true); if (world.job) this.surfaces.job.set(world.job);
    const S = this.surfaces; S.lay(world.things.flatMap(t => t.meshes.map(m => m.userData.surface))); this.rooms();
    for (const t of world.things) {
      t.u ||= thingNumbers(); t.coreU ||= { ...t.u, uFade: { value: 0 }, uThing: { value: new Float32Array(12) } }; t.shade ||= { value: 1 }; t.mats ||= {};
      t.casts ||= shadowMaterial(t.shade); if (t.wool) { t.wool.u = t.u; t.wool.wear(this); this.scene.add(t.wool.group); }
      for (const m of t.meshes) {
        const d = m.userData, core = coreOf(t, d), within = core || insideOf(t, d), own = m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender;
        d.line = S.line(d.surface); d.kind = S.kind(d.surface, d.picture, within) + (within ? t.unit : '') + (own ? '|' + (d.dress || t.id + d.surface) : '');
        d.pair = t.mats[d.kind + (core ? '|core' : '')] ||= S.pair(d.surface, { u: core ? t.coreU : t.u }, { picture: d.picture, rooms: within ? world.units[t.unit]?.rooms || {} : null, alone: own }); if (d.pair.clear < 1) world.clear = true;
        if (own) m.onBeforeRender();      // some surfaces of js/live change their materials to their own taste
      }
    }
    this.runs.make(world); for (const p of this.runs.pieces) { const { t, d, pair } = p; p.u = coreOf(t, d) ? t.coreU : t.u; p.inside = insideOf(t, d); p.casts = !d.flat && pair.clear === 1 && !d.shadeless; }
    this.surfaces.all.uEdge.value.set(...(world.edge || [0, 0, 1e6, 1e6]));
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
    this.room.add(this.runs.group, covers); this.runs.look(null);
    for (const t of parts) {
      this.runs.lay(p => p.t !== t && p.t.kind !== 'door' && !THIN.includes(p.d.surface) && p.pair.clear === 1, dress, (a, b) => dress(a) === dress(b), { whole: true, layer: 0 });
      t.box.getCenter(at); const p = pm.fromScene(this.room, .03, .3, 1000, { size: 256, position: at }); this.probed.push(p); W.units[t.unit].rooms['uRoom' + t.room].value = p.texture;
    }
    this.room.remove(covers); this.scene.add(this.runs.group); for (const m of used) m.dispose(); pm.dispose();
  }

  /** The bed of wool gets the soft shadows that were worked out for the rough mesh over it. */
  above() { for (const t of this.world.things) t.wool?.shade(this.renderer); }

  /** The lamp's shadow picture covers exactly what is there. */
  frameShadow() {
    const b = new THREE.Box3(); for (const t of this.world.things) if (t.id !== 'floor') b.union(t.box); if (b.isEmpty()) b.set(new THREE.Vector3(-50, 0, -50), new THREE.Vector3(50, 50, 50));
    b.expandByScalar(22); b.min.y = Math.min(b.min.y, -8);
    const c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2, k = this.key, s = k.shadow.camera;
    k.position.copy(c).addScaledVector(LAMP, R + 40); k.target.position.copy(c); k.target.updateMatrixWorld(); k.updateMatrixWorld();
    const seen = new THREE.Object3D(); seen.position.copy(k.position); seen.lookAt(c); seen.updateMatrixWorld();   // tight round it, as the lamp sees it
    s.up.set(.45, 1, 0).normalize();      // turned a little: rows of points that run along the furnace's edges would make a shadow's edge a saw blade
    s.position.copy(k.position); s.lookAt(c); s.updateMatrixWorld(); const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(s.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, -v.z); z1 = Math.max(z1, -v.z); }
    Object.assign(s, { left: x0, right: x1, bottom: y0, top: y1, near: Math.max(1, z0 - 5), far: z1 + 5 }); s.updateProjectionMatrix();
    const A = this.surfaces.all; A.uLamp.value.set(1 / (x1 - x0), 1 / (y1 - y0), s.far - s.near, LAMP_SIZE); A.uLampAxes.value.setFromMatrix4(s.matrixWorldInverse);
    this.spots = Object.values(this.world.units).filter(u => u.cabinet).map(u => { const q = u.cabinet.box; return { u, at: new THREE.Vector3((q.min.x + q.max.x) / 2, (q.min.y + q.max.y) / 2 + 2, q.max.z) }; });
    A.uWay.value.copy(LAMP); A.uBeam.value.set(...(this.spots.length ? BEAM : [1, 1])); if (!this.spots.length) this.hang(c, R * 1.4); else this.aim();
    this.renderer.shadowMap.needsUpdate = true;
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
      const q = 1 - .9 * t.core.x; t.wool?.pose(o, t.solid ? 0 : 2);
      for (const p of t.pieces) {
        const { d } = p, v = p.v = (d.core && t.kind === 'cabinet' ? q : o) * p.pair.clear; p.solid = v > .998; p.on = v >= .004;
        p.layer = p.solid ? 0 : d.cutout ? t.ghost.x ? 8 : 2 : t.kind === 'in' || d.core ? t.ghost.x ? 4 : 1 : t.ghost.x ? 6 : w && (t.kind === 'cabinet' || t.kind === 'door') ? 7 : 5;
      }
    }
    if (key !== this.shadowKey) { this.shadowKey = key; this.renderer.shadowMap.needsUpdate = true; }
  }

  /** The lamp's shadow picture, when something in its light has moved, and from it the small one that tells where its light is certain. */
  lampSees() {
    const r = this.renderer, c = this.camera, S = this.scene, bg = S.background; if (!r.shadowMap.needsUpdate) return;
    this.runs.lay(p => p.casts && p.t.shade.value > 0, () => this.depthOnly, (a, b) => a.t.shade.value === b.t.shade.value, { whole: true, casts: p => p.t.casts });
    S.background = null; r.autoClear = false; r.setRenderTarget(this.speck); c.layers.set(31); r.render(S, c); r.autoClear = true; S.background = bg;      // on layer 31 there is nothing: only the shadow picture is drawn
    this.sure.make(this.key.shadow.map.depthTexture, this.surfaces.all, (m, to) => this.pass(m, to)); for (const t of this.world.things) t.wool?.light(this);
  }

  /** One picture on the canvas. fine: for the still picture, with every look into the shadows. */
  draw(fine = false) {
    this.surfaces.all.uFew.value = fine ? 0 : 1;
    const r = this.renderer, c = this.camera, S = this.scene, W = this.world; if (!W) { r.setRenderTarget(null); r.render(S, c); return; }
    this.lampSees(); for (const t of W.things) t.wool?.aim(c, this.canvas.height);
    { const e = c.matrixWorld.elements, d = this.brow.position; c.updateMatrixWorld(); for (let k = 0; k < 3; k++) d.setComponent(k, e[8 + k] + .16 * e[4 + k] - .1 * e[k]); const w = THREE.MathUtils.smoothstep(-(e[8] * LAMP.x + e[9] * LAMP.y + e[10] * LAMP.z), -.2, .45); this.brow.intensity = .6 + .9 * w; }      // from just above the eye
    this.surfaces.now(); r.info.reset(); const R = this.runs; R.look(c); const marked = this.marks();      // before the canvas is touched: Apple's chips would have to put it aside and fetch it again
    const solid = p => p.pair.solid, faded = p => { p.pair.faded.opacity = p.v; return p.pair.faded; }, depth = () => this.depthOnly, alike = (a, b) => a.v === b.v && same(a.u, b.u), any = () => true;      // what can go in one run: what is equally strong, marked and lit
    r.setRenderTarget(null); r.autoClear = true; S.background = this.back; R.lay(p => p.on && p.solid, solid, alike); c.layers.set(0); c.layers.enable(HERE); r.render(S, c);
    const bed = W.things.some(t => t.wool && !t.solid && !t.hidden); let used = bed ? 36 : 0; for (const p of R.pieces) if (p.on && !p.solid) used |= 1 << p.layer;
    if (used) {
      r.autoClear = false; S.background = null; if (used & 4) used |= 32; if (used & 256) used |= 64;
      /* one step after the other, each with a depth of its own: the inside of the open unit, what is Missing in it, what stands beside it, the clear walls of See-through, what is Missing there.
         With one depth for all, a part behind another see-through one would come or go at once. What is Missing inside stands before some walls and behind others:
         while they fade it is drawn partly under and partly over them, the more under them the clearer they are, and all together as strong as ever.
         late: behind clear walls what stands outside begins to fade by itself; it is still nearly solid, so what is Missing comes after it. */
      let share = 0; for (const t of W.things) if (t.kind === 'in' && t.ghost.x && !t.hidden) share = Math.max(share, Math.min(.85, W.units[t.unit].cabinet.fade.x)); if (!(used >> 4 & 1)) share = 0;
      let under = share > 0; const k = under ? Object.values(W.units)[0].cabinet.core.x : 0, late = W.see.x > 0 && k > 0 && k < .5;
      const lost = p => { const g = p.t.kind === 'in' && p.t.ghost.x ? Math.min(.85, W.units[p.t.unit].cabinet.fade.x) : 0; p.pair.faded.opacity = g > 0 ? 1 - (1 - p.v) ** (under ? g : 1 - g) : p.v; return p.pair.faded; };
      for (const n of late ? [1, 5, 4, 7, 4, 6] : under ? [1, 4, 5, 7, 4, 6] : [1, 4, 5, 7, 6]) if (used >> n & 1) {
        c.layers.set(HERE); if (R.lay(p => p.on && p.layer === n, depth, any, { whole: true })) r.render(S, c);
        const rim = n === 5 ? 2 : n === 6 ? 8 : -1, cut = p => p.on && p.layer === rim, wool = n === 5 && bed;      // tufts, cut out by their own picture: a plain material would lay the depth of the whole card
        if (wool || R.pieces.some(cut)) { const lay = on => { for (const p of R.pieces) if (cut(p)) p.pair.faded.colorWrite = !on; for (const t of W.things) t.wool?.first(on); }; lay(true); R.lay(cut, faded, alike); if (wool) c.layers.enable(2); r.render(S, c); lay(false); }
        R.lay(p => p.on && (p.layer === n || p.layer === rim), n === 4 ? lost : faded, n === 4 ? (a, b) => alike(a, b) && (a.t.kind === 'in') === (b.t.kind === 'in') : alike); r.render(S, c);
        if (under && n === 4) { under = false; const q = r.state.buffers.color; r.clearDepth(); q.setMask(false); q.setLocked(true); R.lay(p => p.on && (p.solid || late && p.layer === 2), p => p.solid ? solid(p) : faded(p), alike); c.layers.enable(0); if (late) c.layers.enable(2); r.render(S, c); c.layers.set(HERE); R.lay(p => p.on && (p.layer === 1 || late && p.layer === 5), depth, any, { whole: true }); r.render(S, c); q.setLocked(false); }      // the depth as it was before it
      }
      /* the picked part once more, over everything of the others that still shows in front of it; the one picked before goes the same way, so that neither comes or goes at once */
      const far = t => t.box.getCenter(new THREE.Vector3()).distanceToSquared(c.position), shine = t => t.lit.x * (1 - t.ghost.x); c.layers.set(HERE);
      for (const top of W.things.filter(t => !t.hidden && shine(t) > .01).sort((a, b) => far(b) - far(a))) {
        r.clearDepth(); R.lay(p => p.on && p.t === top, depth, any, { whole: true }); r.render(S, c);
        R.lay(p => p.on && p.t === top, p => { p.pair.faded.opacity = shine(top) * p.pair.clear; return p.pair.faded; }, (a, b) => a.pair === b.pair); r.render(S, c);
      }
      S.background = this.back; r.autoClear = true;
    }
    if (marked) this.edges();
  }

  /** Thin lines round what is picked or marked, so that a mark also reads without its color. They stay behind closed doors: a dot tells of those. */
  marks() {
    const W = this.world, on = W.things.filter(t => !t.hidden && (t.lit.x > .01 || t.warn.x > .01 || t.ghost.x > .01) && t.fade.x < .99); if (!on.length) return false;
    const r = this.renderer, w = Math.max(1, Math.round(this.canvas.width / 2)), h = Math.max(1, Math.round(this.canvas.height / 2));
    if (!this.mask) this.mask = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType });
    this.maskMat ||= new THREE.MeshBasicMaterial({ toneMapped: false }); this.maskScene ||= new THREE.Scene();
    const col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setRenderTarget(this.mask); r.setClearColor(0, 0); r.autoClear = false; r.clear();
    const later = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;      // the lamp's picture waits for the whole scene
    const S = this.scene, bg = S.background, R = this.runs; S.background = null; this.camera.layers.set(HERE);
    let any = false; const M = this.maskMat, show = (f, m) => { if (R.lay(p => p.on && f(p.t, p), () => m, () => true, { whole: true })) { r.render(S, this.camera); any ||= m === M; } }, solid = W.things.filter(q => q.solid && q.id !== 'floor' && !on.some(t => t === q || t.kind === 'cabinet' && t.unit === q.unit));
    M.blending = THREE.AdditiveBlending; M.transparent = true; M.depthWrite = false;
    const bare = t => t.kind === 'in' ? Math.max(W.see.x, ease((W.units[t.unit].open.x - .5) / .35)) : 1;      // the lines go while the doors come, and none is left in a gap beside the flue or in the doors' slots
    const wire = p => p.d.core && [...THIN, 'vinyl', 'copper'].includes(p.d.surface);      // they belong to the cabinet, but they are no wall: a line round each of them would color them. Of a part inside only what stands on such a surface gets lines
    const paint = L => { for (const t of L) for (const [k, ch] of ['lit', 'warn', 'ghost'].entries()) if (t[ch].x > .01 && (t.id !== 'hx' || !k)) { const x = t[ch].x * (1 - t.fade.x) * bare(t); M.color.setRGB(k === 0 ? x : 0, k === 1 ? x : 0, k === 2 ? x : 0); show((q, p) => q === t && (t.kind !== 'in' || !wire(p)), M); } };
    // an open unit's parts show their lines through each other, but not through a wall; what stands outside is hidden by both
    show((t, p) => t.kind !== 'in' && solid.includes(t) && !wire(p), this.depthOnly); paint(on.filter(t => t.kind === 'in')); const out = on.filter(t => t.kind !== 'in'); if (out.length) { show(t => t.kind === 'in' && solid.includes(t), this.depthOnly); paint(out); }
    S.background = bg; r.setClearColor(col, al); r.autoClear = true; r.shadowMap.needsUpdate = later; return any;      // none of them in view: there is nothing to draw a line round
  }
  edges() {
    const r = this.renderer, w = this.mask.width, h = this.mask.height;
    this.edgeMat ||= flat(`uniform sampler2D t;uniform vec2 px;uniform vec3 A,M,L;uniform float wide;in vec2 u;out vec4 o;
void main(){vec3 c=min(texture(t,u).rgb,1.),hi=c,lo=c;for(int i=0;i<12;i++){float a=float(i)*.5236;vec3 s=min(texture(t,u+vec2(cos(a),sin(a))*px*wide).rgb,1.);hi=max(hi,s);lo=min(lo,s);}
vec3 e=(hi-c);float k=max(e.r*.55,max(e.g,e.b));if(k<.004)discard;vec3 col=(L*e.r*.55+A*e.g+M*e.b)/max(.001,e.r*.55+e.g+e.b);o=vec4(col*k,k)*.95;}`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, A: { value: new THREE.Color() }, M: { value: new THREE.Color() }, L: { value: new THREE.Color() }, wide: { value: 1 } }, true);
    const U = this.edgeMat.uniforms; U.t.value = this.mask.texture; U.px.value.set(1 / w, 1 / h); U.wide.value = 1.1 * r.getPixelRatio() / 2; for (const [k, n] of [['A', 'attn'], ['M', 'missing'], ['L', 'lit']]) U[k].value.copy(this.colors[n]).convertLinearToSRGB();
    this.pass(this.edgeMat, null); r.autoClear = true;
  }

  pass(m, to) { const r = this.renderer; this.quad.material = m; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(to); r.render(this.flat, this.flatCam); r.autoClear = a; }

  /** Sharpen when still: one shifted picture a screen refresh, all averaged. i = 0, 1, 2 ...; true while there is more to do. */
  still(i) {
    if (i >= PICTURES) return false;
    const r = this.renderer, c = this.camera, w = this.canvas.width, h = this.canvas.height;
    if (!this.copy) { this.copy = new THREE.FramebufferTexture(w, h); this.copy.colorSpace = THREE.NoColorSpace; this.copy.minFilter = this.copy.magFilter = THREE.NearestFilter; this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); }
    const F = 'uniform sampler2D t;uniform float k;in vec2 u;out vec4 o;void main(){o=vec4(texture(t,u).rgb*k,1.);}';
    this.addMat ||= flat(F, { t: { value: null }, k: { value: 1 } }, true); this.showMat ||= flat(F, { t: { value: null }, k: { value: 1 } });
    if (i === 0) { const col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setRenderTarget(this.sum); r.setClearColor(0, 0); r.clear(); r.setClearColor(col, al); }
    this.surfaces.all.uTurn.value = i * .61803399 % 1; c.setViewOffset(w, h, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5, w, h); this.draw(true); c.clearViewOffset(); this.surfaces.all.uTurn.value = 0;
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.copy);
    this.addMat.uniforms.t.value = this.copy; this.addMat.uniforms.k.value = 1 / PICTURES; this.pass(this.addMat, this.sum);
    this.showMat.uniforms.t.value = this.sum.texture; this.showMat.uniforms.k.value = PICTURES / (i + 1); this.pass(this.showMat, null);
    return i + 1 < PICTURES;
  }

  /** Draws every state once, so that nothing has to be made at the first touch. */
  warm() {
    const W = this.world, keep = []; for (const t of W.things) for (const n of t.numbers()) keep.push([n, n.x, n.to, n.v]); for (const u of Object.values(W.units)) keep.push([u.open, u.open.x, u.open.to, u.open.v]);
    this.runs.look(null); for (const v of [.5, 0]) { for (const [n] of keep) n.x = v; this.pose(); for (const way of ['faded', 'solid']) { this.runs.lay(() => true, p => p.pair[way], (a, b) => a.pair === b.pair); this.renderer.compile(this.scene, this.camera); } }      // all programs are asked for at once, so that they are made side by side
    for (const v of [.5, 0]) { for (const [n] of keep) n.x = v; this.pose(); this.draw(); }
    { const t = W.things.find(t => t.kind === 'rest' && t.name); if (t) { t.warn.x = 1; this.pose(); this.draw(); t.warn.x = 0; } }      // a mark while everything stands solid: the only time the mask gets a depth step
    { const r = this.renderer, q = r.state.buffers.color; r.setRenderTarget(null); q.setMask(false); q.setLocked(true); this.runs.lay(p => p.on && p.solid, p => p.pair.solid, () => true); this.camera.layers.set(0); this.camera.layers.enable(HERE); r.render(this.scene, this.camera); q.setLocked(false); q.setMask(true); }      // everything solid once with its color off, as draw() lays the depth behind what is Missing: Apple's chips build every shader once more for that
    this.still(0); this.still(1);
    for (const [n, x, to, s] of keep) { n.x = x; n.to = to; n.v = s; } this.pose(); this.draw();
    const gl = this.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  /** After a graphics reset everything that was made on the chip has to be made again. */
  again() { this.drop(); if (!this.sky) return; this.surfaces.again(); this.surroundings(); if (this.world) { if (this.blind) this.softly(); this.probes(); this.above(); this.shadowKey = ''; this.renderer.shadowMap.needsUpdate = true; this.pose(); } }

  info() {
    const i = this.renderer.info; let { triangles: tris, bytes } = this.runs.weigh(); for (const t of this.world?.things || []) if (t.wool) { const w = t.wool.weigh(); tris += w.triangles; bytes += w.bytes; }
    return { triangles: Math.round(tris), draws: i.render.calls, drawn: i.render.triangles, programs: i.programs.length, textures: i.memory.textures, megabytes: Math.round(bytes / 1e5) / 10 };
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

/** What a thing throws a shadow with. A thing that fades out thins its shadow too: fewer and fewer grains of it, which the soft edge blends. */
function shadowMaterial(shade) {
  const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = s => { s.uniforms.uShade = shade; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uShade;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=uShade)discard;'); };
  m.customProgramCacheKey = () => 'shade'; return m;
}

/** Does a mesh stand inside its unit? And does it belong to what a cabinet has inside: wires, the panel of the board? */
const insideOf = (t, d) => !d.outside && (t.kind === 'in' || !!d.inside), coreOf = (t, d) => !!d.core && t.kind === 'cabinet';

/** Do two things look the same just now: open as far, as much marked, touched, lit and faded? */
const same = (a, b) => { if (a === b) return true; const p = a.uThing.value, q = b.uThing.value; for (let i = 0; i < 12; i++) if (p[i] !== q[i]) return false; return true; };
