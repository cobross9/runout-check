/* 3D look test: one Lennox EL16XC1-048 condenser, built in code from its parts sheet.
   Not part of the app. Units: 1 = one inch. Y is up.

   The PARTS SHEET below is plain data: every part, whether Lennox installs it at the factory or sells it
   as an accessory, the document and page that says so, and whether its size is printed, scaled from a
   Lennox picture, or unverified. The model is drawn from the sheet: only parts marked 'factory' that
   have a drawing are drawn. A different model later is a different sheet.

   Documents (facts and page numbers only; the documents themselves are not in this repo):
   - PSB: Lennox Product Specifications Bulletin 210833, EL16XC1, June 2023 (lennox.com).
   - ISP: Lennox Installation and Service Procedure, Corp. 1503-L7, EL16XC1, August 29 2016.
   - II:  Lennox Installation Instructions 507525-02, EL16XC1, 9/2023 (lennox.com).
   Printed sizes: PSB page 10 (cabinet A 39, B 30-1/2, C 35; base and foot layout D-K; valve heights),
   PSB page 8 (fan, coil, line sizes). II page 2 prints the same A-K for the -048.
   PSB page 10 side and end views also give the top panel's rim and crown, the louver columns and the
   corner posts (scaled). PSB page 1 (cover picture) and the ISP page 1 photo give the LENNOX ELITE badge.
   Paint: warm grey, as on the ISP page 1 photo and confirmed by the user (the PSB cover illustration is tinted green).
   "Scaled" sizes are measured off Lennox's pictures: the PSB page 2 cutaway and the ISP page 5
   parts arrangement figures, using a printed size in the same picture as the ruler.
   Lennox's repair parts list for this model was not found (it is behind a dealer sign-in). */
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/OrbitControls.js';

const T_MODULE = performance.now();   // the page and every script have been downloaded and parsed by now
const COLD = new URLSearchParams(location.search).has('cold');   // test only: every shader is new to the graphics driver, like a first-ever load

// =====================================================================================================
// PARTS SHEET: Lennox EL16XC1-048
// =====================================================================================================
const SHEET = {
  model: 'Lennox EL16XC1-048',
  // printed in Lennox's documents
  printed: {
    A: 39, B: 30.5, C: 35,                                           // PSB p10, II p2: height, width, depth
    base: { D: 13.875, E: 7.75, F: 3.25, G: 27.125, H: 3.625, J: 4.5, K: 20.625 },   // PSB p10, II p2 (II calls K "J")
    footH: 1, panTop: 2,                                             // PSB p10 end view: the 1 (25) and 2 (51) marks
    liqY: 4.25, sucY: 4.75,                                          // PSB p10, ISP p4 (II p2 prints 4-1/2" for 108 mm: 108 mm is 4.25")
    fanD: 22, fanBlades: 4, fanHp: '1/4', fanRpm: 825,               // PSB p8
    coilRows: 2, tubeOD: 5 / 16, fpi: 22,                            // PSB p8 (outer face 21.00 sq ft, inner 20.25)
    liqOD: 3 / 8, sucOD: 7 / 8                                       // PSB p8 sweat connections
  },
  // scaled from Lennox's pictures (not printed)
  scaled: {
    // top panel, PSB p10 side and end views (C and B as the rulers): a 0.9 in rim band, then a crown rising
    // about 1 in over the first 2 in to the flat top at A; the rim stands 0.6 in proud of the panels
    cap: { band: 0.9, crown: 0.95, inset: 2.0 }, bodyInset: 0.6,
    // louvered panels, PSB p10 side and end views (their vector lines): columns 3.5 in wide, slits 0.88 in apart,
    // louvers from 1.2 in under the panel top to 1.3 in above its foot (that view is drawn for the 31 in cabinet;
    // the gaps are taken as the same on the 39 in one). Plain corner posts between the panels: louvers run 2.1 to
    // 23.5 in along the long service side and 2.8 to 21.0 in across the wide end. The other two faces aren't drawn
    // by Lennox: their posts are taken as the top view's corner curves plus 0.5 in
    louver: { col: 3.5, pitch: 0.88, topGap: 1.2, botGap: 1.3, front: [2.1, 23.5], right: [2.8, 21.0], back: [2.4, 30.7], left: [7.8, 22.5] },
    // LENNOX ELITE badge: on the narrow end (PSB p1 cover, and the ISP p1 photo), about 45% along it from the back
    // corner and 8.6 in under the top; about 10 x 2.2 in
    badge: { at: 14.2, y: 30.4, w: 10, h: 2.2 },
    coilY0: 4, coilY1: 31, coilOut: 1.0, coilIn: 2.6,                // coil height (27 in matches the 21.00 sq ft face), faces in from the panels
    grilleC: [19.1, 14.9], grilleR: 11.6, grilleHub: 2.8,            // PSB p10 top view
    svcA: [24.2, 30.4], svcB: [34.3, 22.7],                          // service corner ends (PSB p10 top view)
    // PSB p10 side and end views: the access panel is the upper part of the service corner only; below it the corner
    // is open, full width between the posts, with the valves on a mounting plate. That view is drawn for the 31 in
    // cabinet, where the opening is 13.6 in high; taken as the same on the 39 in one (unverified)
    openTop: 13.6, valvePlate: { w: 5.0, y0: 2.5, h: 7.4, cut: 1.6 },
    motor: { top: 39.6, h: 7.1, r: 2.75 },                           // PSB p2 cutaway
    comp: { at: [21.5, 17.5], r: 4.55, h: 15.3 },                    // PSB p2 cutaway, ISP p5
    panel: { w: 9.5, h: 16, y0: 13.6, inset: 4.4, along: 1.0 },      // ISP p5 control panel figure, capacitor 2.3 x 4.7 in as the ruler; its foot at the access panel's bottom edge; inset and along are worked out below so it clears the corner
    drier: { len: 5.5, d: 2.6 },                                     // ISP p5 (against the compressor's diameter)
    muffler: { len: 3.4, d: 1.5 },                                   // PSB p2 cutaway
    dischargeOD: 0.5                                                 // not printed: unverified
  },
  parts: [
    // id, name, status, source, size: printed | scaled | unverified, draw: the builder below (none = listed, not drawn)
    { id: 'basePan', name: 'Base pan', status: 'factory', src: 'PSB p6 (PermaGuard zinc-coated base); PSB p10 outline', size: 'printed outline, thickness scaled', draw: 'basePan' },
    { id: 'feet', name: 'Unit support feet', status: 'factory', src: 'PSB p6 (high-density polyethylene feet); PSB p10 and II p2 (layout, elongated legs)', size: 'printed layout, leg shape scaled', draw: 'feet' },
    { id: 'louvers', name: 'Louvered coil guard panels', status: 'factory', src: 'PSB p6 (SmartHinge louvered panels); ISP p11', size: 'printed outline, louvers scaled', draw: 'louvers', glass: true },
    { id: 'access', name: 'Control box access panel', status: 'factory', src: 'ISP p1 and II p10 ("opening access panel"); II p14 (charging sticker on the unit access panel); PSB p10 side and end views (its outline)', size: 'scaled; bottom edge height unverified on the 39 in cabinet', draw: 'access', glass: true },
    { id: 'top', name: 'Top panel and fan guard', status: 'factory', src: 'PSB p3 (PVC-coated steel fan guard); PSB p10 top, side and end views (rim band and crown)', size: 'printed outline, rim and crown scaled, guard scaled', draw: 'top', glass: true },
    { id: 'cornerPosts', name: 'Corner posts', status: 'factory', src: 'II p3 figure 5; ISP p11 (hinged corner post); PSB p10 side and end views (plain strips between the louvered panels)', size: 'scaled on two corners, the other two assumed the same', draw: 'posts', glass: true },
    { id: 'badge', name: 'LENNOX ELITE badge', status: 'factory', src: 'PSB p1 cover picture', size: 'scaled from the cover picture; lettering drawn', draw: 'badge', glass: true, small: true },
    { id: 'coil', name: 'Outdoor coil', status: 'factory', src: 'PSB p3 (Quantum all-aluminum coil); PSB p8 (2 rows, 5/16 in tube, 22 fins per inch)', size: 'printed specs, height scaled', draw: 'coil', glass: true, see: 0.26, seeTap: true },
    { id: 'motor', name: 'Outdoor fan motor', status: 'factory', src: 'PSB p3 (direct drive, totally enclosed); PSB p8 (1/4 hp, 825 rpm)', size: 'scaled', draw: 'motor' },
    { id: 'motorMount', name: 'Fan motor mount', status: 'factory', src: 'PSB p2 cutaway (motor seated in the fan guard centre)', size: 'scaled; fasteners not shown by Lennox', draw: 'motorMount', small: true },
    { id: 'blade', name: 'Fan blade', status: 'factory', src: 'PSB p8 (22 in, 4 blades)', size: 'printed diameter and count, shape scaled', draw: 'blade' },
    { id: 'motorLeads', name: 'Fan motor leads', status: 'factory', src: 'ISP p26 (purple, black, orange; green ground to the ground lug)', size: 'route drawn', draw: 'motorLeads', small: true },
    { id: 'compressor', name: 'Scroll compressor', status: 'factory', src: 'PSB p4 (scroll, resilient rubber mounts); ISP p5', size: 'scaled', draw: 'compressor' },
    { id: 'harness', name: 'Compressor harness', status: 'factory', src: 'ISP p5 (compressor harness); ISP p26 (R red, C black, S yellow)', size: 'route drawn', draw: 'harness', small: true },
    { id: 'discharge', name: 'Discharge line and muffler', status: 'factory', src: 'PSB p4 (muffler in discharge line); ISP p5', size: 'route drawn, tube size unverified, muffler scaled', draw: 'discharge', small: true },
    { id: 'dischargeT', name: 'Discharge thermostat', status: 'factory', src: 'PSB p3 (on the compressor discharge line, SPST, 220 F); ISP p5; ISP p26 (blue leads)', size: 'scaled', draw: 'dischargeT', small: true },
    { id: 'liquid', name: 'Liquid line', status: 'factory', src: 'ISP p5', size: '3/8 in printed (PSB p8), route drawn', draw: 'liquid', small: true },
    { id: 'drier', name: 'Liquid line filter drier', status: 'factory', src: 'PSB p3 (factory installed in the liquid line); ISP p5', size: 'scaled', draw: 'drier', small: true },
    { id: 'hps', name: 'High pressure switch (S4)', status: 'factory', src: 'PSB p3; ISP p5 and p23 (in the liquid line, opens 590, resets 418 psig); II p14; ISP p26 (yellow leads)', size: 'scaled', draw: 'hps', small: true },
    { id: 'suction', name: 'Suction line', status: 'factory', src: 'ISP p5', size: '7/8 in printed (PSB p8), route drawn', draw: 'suction', small: true },
    { id: 'valvePlate', name: 'Valve mounting plate', status: 'factory', src: 'PSB p10 side and end views (the plate the valves sit on, in the open lower corner)', size: 'scaled', draw: 'valvePlate' },
    { id: 'valves', name: 'Service valves', status: 'factory', src: 'PSB p6 (on the cabinet corner); PSB p8 (3/8 and 7/8 sweat); PSB p10 (heights)', size: 'printed sizes and heights, bodies scaled', draw: 'valves', small: true },
    { id: 'panel', name: 'Control box', status: 'factory', src: 'PSB p6 (control box, factory wired); ISP p5 (control panel figure)', size: 'scaled', draw: 'panel' },
    { id: 'contactor', name: 'Contactor, 1 pole (K1-1)', status: 'factory', src: 'ISP p5; ISP p26', size: 'scaled', draw: 'contactor', small: true },
    { id: 'capacitor', name: 'Dual run capacitor (C12)', status: 'factory', src: 'ISP p5; ISP p26 (HERM, C and FAN terminals)', size: 'scaled', draw: 'capacitor', small: true },
    { id: 'groundLug', name: 'Ground lug', status: 'factory', src: 'ISP p5; ISP p26', size: 'scaled', draw: 'groundLug', small: true },
    { id: 'panelWires', name: 'Control box wiring', status: 'factory', src: 'ISP p26 (wires between the contactor and the capacitor)', size: 'route drawn', draw: 'panelWires', small: true },
    { id: 'safetyLeads', name: 'Switch and thermostat leads', status: 'factory', src: 'ISP p26 (yellow from the high pressure switch, blue from the discharge thermostat)', size: 'route drawn', draw: 'safetyLeads', small: true },
    { id: 'lowVolt', name: 'Low-voltage grommet and wire tie', status: 'factory', src: 'II p12 (24VAC wires through the cutout with grommet and the wire tie); ISP p5', size: 'scaled', draw: 'lowVolt', small: true },
    // factory, confirmed, but not drawn: Lennox gives no position or shape
    { id: 'patchPlate', name: 'Corner patch plate', status: 'factory', src: 'PSB p6 (allows access to compressor components)', size: 'not given' },
    { id: 'drainHoles', name: 'Base drainage holes', status: 'factory', src: 'PSB p6', size: 'not given' },
    { id: 'inlets', name: 'Electrical inlets', status: 'factory', src: 'PSB p10 and II p2 (marked on the side view)', size: 'not dimensioned' },
    // optional accessories, order separately (PSB p8, the -048 column): listed, never drawn
    { id: 'ccHeater', name: 'Compressor crankcase heater 93M06', status: 'optional', src: 'PSB p4 and p8 (factory installed on -060 only)' },
    { id: 'hardStart', name: 'Compressor hard start kit 10J42 (Copeland) or 88M91 (LG)', status: 'optional', src: 'PSB p4 and p8' },
    { id: 'lowAmbSw', name: 'Compressor low ambient cut-off switch 45F08', status: 'optional', src: 'PSB p5 and p8' },
    { id: 'timedOff', name: 'Compressor timed-off control 47J35', status: 'optional', src: 'PSB p5 and p8' },
    { id: 'freezestat', name: 'Freezestat 93G35 (3/8 in) or 50A93 (5/8 in)', status: 'optional', src: 'PSB p4 and p8' },
    { id: 'blowerDelay', name: 'Indoor blower off delay relay 58M81', status: 'optional', src: 'PSB p5 and p8' },
    { id: 'locKit', name: 'Loss of charge switch kit 84M23', status: 'optional', src: 'PSB p4 and p8' },
    { id: 'lowAmbKit', name: 'Low ambient kit (fan cycling) 34M72', status: 'optional', src: 'PSB p5 and p8' },
    { id: 'lineSets', name: 'Refrigerant line sets 86J60, 86J61, 86J62', status: 'optional', src: 'PSB p8' },
    { id: 'txv', name: 'Indoor expansion valve kit 12J20 (if needed)', status: 'optional', src: 'PSB p4 and p8' },
    { id: 'e30', name: 'E30 thermostat 20A65 and outdoor sensor X2658 (controls, order separately)', status: 'optional', src: 'PSB p5 and p8' },
    { id: 'stabilizer', name: 'Stabilizer brackets (field-provided)', status: 'optional', src: 'II p3; ISP p9' },
    // not confirmed: left out of the model
    { id: 'ccThermo', name: 'Crankcase thermostat (S40)', status: 'not confirmed', src: 'ISP p23 and p26: it goes with the crankcase heater, which is optional on the -048' },
    { id: 's173', name: 'Compressor thermal protection switch (S173)', status: 'not confirmed', src: 'ISP p23: "some units are equipped"' },
    { id: 'soundCover', name: 'Compressor sound cover (polyethylene, 2 in batt)', status: 'not confirmed', src: 'PSB p4 lists it under features; neither Lennox picture (PSB p2, ISP p5) shows one' },
    { id: 'termCover', name: 'Compressor terminal cover', status: 'not confirmed', src: 'not named in any of the three documents' },
    { id: 'compMake', name: 'Compressor make (Copeland or LG)', status: 'not confirmed', src: 'PSB p8 lists hard start kits for both makes on the -048; ISP p5 pipes each one differently' },
    { id: 'valveType', name: 'Service valve type (angle or ball)', status: 'not confirmed', src: 'ISP p6-7 and II p13 show both kinds; none says which the -048 has' }
  ]
};
const S = SHEET.printed, K = SHEET.scaled;

// =====================================================================================================
// renderer, scene, camera
// =====================================================================================================
const host = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(host.clientWidth, host.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;   // the soft variant was removed in three 0.187; shadow.radius softens this one
renderer.shadowMap.autoUpdate = false;          // the scene is still: the shadow map is drawn only when something fades
host.appendChild(renderer.domElement);
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe4e6e8);
scene.fog = new THREE.Fog(0xe4e6e8, 260, 520);

const camera = new THREE.PerspectiveCamera(35, host.clientWidth / host.clientHeight, 1, 1200);
const HOME = new THREE.Vector3(78, 62, 104);
const homePos = () => HOME.clone().multiplyScalar(Math.max(1, 0.95 / camera.aspect));   // back off on narrow (phone) screens
camera.position.copy(homePos());

// soft image-based light, built from a tiny studio scene (no files)
{
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
  const pos = sky.geometry.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / 100;                   // -1 ground .. 1 sky
    const c = new THREE.Color().lerpColors(new THREE.Color(0x5d6266), new THREE.Color(0xf4f6f8), THREE.MathUtils.smoothstep(h, -0.25, 0.6));
    col.push(c.r, c.g, c.b);
  }
  sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(sky);
  // the bright panels use the same material type as the sky (one shader instead of two)
  const panel = (w, h, x, y, z, k) => {
    const g = new THREE.PlaneGeometry(w, h), n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(k), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
    m.position.set(x, y, z); m.lookAt(x * 2, y * 2, z * 2); env.add(m);   // back face toward the centre
  };
  panel(80, 40, 60, 70, 40, 3.2); panel(60, 30, -70, 50, -20, 1.6); panel(50, 50, 0, 90, -60, 1.2);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.04).texture;
  pm.dispose();
}
const T_ENV = performance.now();
scene.add(new THREE.HemisphereLight(0xffffff, 0x80858a, 0.55));
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(55, 110, 70);
sun.target.position.set(0, 15, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 40, far: 220 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
sun.shadow.radius = 4;
scene.add(sun, sun.target);

// =====================================================================================================
// small helpers
// =====================================================================================================
const V2 = (x, z) => new THREE.Vector2(x, z);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = ANISO;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// a normal map from a height array (w x h, 0..1), for stamped sheet-metal detail
function normalTex(hgt, w, h, strength) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const H = (x, y) => hgt[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, false);
}
// join geometries that share one material into one (fewer draw calls); typed arrays, no spreading
function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { const n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    P.set(g.attributes.position.array, v * 3); Nn.set(g.attributes.normal.array, v * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) I[i + k] = a[k] + v; i += a.length; }
    else { for (let k = 0; k < n; k++) I[i + k] = v + k; i += n; }
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const placed = (g, m) => g.applyMatrix4(m);
// a bent tube through points (copper lines, wires)
const tube = (pts, r, segs = 24, radial = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5), segs, r, radial);
// a straight cylinder from a to b
function rod(a, b, r, radial = 10, r2 = r) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), radial);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

// =====================================================================================================
// layout: where things are, worked out once from the sheet's sizes (no drawing here)
// =====================================================================================================
const A = S.A, B = S.B, C = S.C;
// the cabinet outline: the PSB p10 top view's own vector path (read from the PDF, not traced by eye), stretched to exactly C x B
// top-view frame: x across the depth C (0..35), y down the page across the width B (0..30.5)
const TRACE = [[0.0,15.18],[0.0,14.12],[0.03,13.09],[0.08,12.1],[0.15,11.13],[0.25,10.17],[0.38,9.21],[0.54,8.25],[0.74,7.27],[0.81,7.0],[0.9,6.75],[1.01,6.51],[1.14,6.28],[1.29,6.07],[1.47,5.88],[1.67,5.71],[1.9,5.54],[4.67,4.16],[7.44,2.98],[10.21,1.99],[12.96,1.2],[15.71,0.6],[18.45,0.21],[21.19,0.0],[23.91,0.0],[24.82,0.01],[25.74,0.03],[26.67,0.06],[27.6,0.11],[28.53,0.17],[29.45,0.26],[30.36,0.38],[31.26,0.52],[31.57,0.65],[31.84,0.78],[32.09,0.94],[32.31,1.11],[32.51,1.3],[32.67,1.5],[32.82,1.71],[32.93,1.94],[33.36,3.28],[33.75,4.68],[34.1,6.16],[34.39,7.72],[34.64,9.38],[34.83,11.17],[34.95,13.09],[35.0,15.17],[34.93,17.32],[34.81,19.29],[34.63,21.1],[34.39,22.76],[34.11,24.3],[33.77,25.73],[33.4,27.09],[32.99,28.38],[32.86,28.63],[32.71,28.89],[32.53,29.14],[32.32,29.38],[32.07,29.6],[31.79,29.79],[31.48,29.94],[31.13,30.04],[30.24,30.18],[29.35,30.28],[28.46,30.36],[27.55,30.41],[26.64,30.45],[25.73,30.47],[24.82,30.49],[23.9,30.5],[21.14,30.48],[18.39,30.25],[15.63,29.81],[12.88,29.18],[10.12,28.35],[7.37,27.33],[4.61,26.13],[1.86,24.75],[1.65,24.58],[1.45,24.4],[1.28,24.21],[1.12,24.0],[0.99,23.77],[0.88,23.52],[0.79,23.26],[0.72,22.97],[0.53,21.99],[0.38,21.03],[0.26,20.08],[0.17,19.12],[0.1,18.16],[0.06,17.19],[0.02,16.2]];
const N = 220;
const outline = (() => {
  const curve = new THREE.CatmullRomCurve3(TRACE.map(([x, y]) => V3(x, 0, y)), true, 'centripetal', 0);
  const pts = curve.getSpacedPoints(N).slice(0, N).map(p => V2(p.x, p.z));
  const bb = new THREE.Box2().setFromPoints(pts), s = bb.getSize(V2());
  return pts.map(p => V2((p.x - bb.min.x) / s.x * C - C / 2, (p.y - bb.min.y) / s.y * B - B / 2)); // centred, in world X / Z
})();
const toWorld = ([x, y]) => V2(x - C / 2, y - B / 2);
function offset(pts, d) {   // inward offset of a closed loop
  const n = pts.length, c = pts.reduce((a, p) => a.add(p), V2()).multiplyScalar(1 / n);
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const t = V2(b.x - a.x, b.y - a.y).normalize();
    let nn = V2(-t.y, t.x);
    if (nn.dot(V2(c.x - p.x, c.y - p.y)) < 0) nn.negate();
    return V2(p.x + nn.x * d, p.y + nn.y * d);
  });
}
const nearest = (pts, q) => pts.reduce((bi, p, i) => (p.distanceTo(q) < pts[bi].distanceTo(q) ? i : bi), 0);
const body = offset(outline, K.bodyInset);
const svcA = nearest(body, toWorld(K.svcA)), svcB = nearest(body, toWorld(K.svcB));
const walk = (i, j) => { const r = []; for (let k = i; ; k = (k + 1) % N) { r.push(k); if (k === j) break; } return r; };
const svcRun = walk(svcA, svcB).length < N / 2 ? walk(svcA, svcB) : walk(svcB, svcA);
const coilRun = svcRun[0] === svcA ? walk(svcB, svcA) : walk(svcA, svcB);
const centroid = body.reduce((a, p) => a.add(p), V2()).multiplyScalar(1 / N);
const outwardAt = (pts, i) => {
  const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], t = V2(b.x - a.x, b.y - a.y).normalize();
  let n = V2(-t.y, t.x); if (n.dot(V2(pts[i].x - centroid.x, pts[i].y - centroid.y)) < 0) n.negate(); return n;
};
const runLength = (pts, run) => run.reduce((s, k, j) => (j ? s + pts[k].distanceTo(pts[run[j - 1]]) : 0), 0);
const shapeOf = (pts) => new THREE.Shape(pts.map(p => V2(p.x, -p.y)));

const L = {};
// coil loops and its two ends (next to the service corner)
L.coilOuter = offset(body, K.coilOut); L.coilInner = offset(body, K.coilIn);
L.coilEnds = [coilRun[0], coilRun[coilRun.length - 1]].map(k => ({ k, out: L.coilOuter[k], inn: L.coilInner[k] }));
L.coilEnd = (e, y) => V3((e.out.x + e.inn.x) / 2, y, (e.out.y + e.inn.y) / 2);
// service corner frame: along (tangent), in (inward), up
L.svcMid = svcRun[Math.round(svcRun.length / 2)];
L.svcN = outwardAt(body, L.svcMid); L.svcT = V2(-L.svcN.y, L.svcN.x);
L.svcP = (along, inn, y) => V3(body[L.svcMid].x + L.svcT.x * along - L.svcN.x * inn, y, body[L.svcMid].y + L.svcT.y * along - L.svcN.y * inn);
L.svcRot = -Math.atan2(L.svcN.y, L.svcN.x) + Math.PI / 2;   // turns a box so its +Z faces out of the corner
L.svcM = (along, inn, y) => new THREE.Matrix4().makeRotationY(L.svcRot).setPosition(L.svcP(along, inn, y));
// control panel: x along the corner, y up from its bottom, z out from its face toward the access panel
const PN = K.panel;
// (x runs to the right as seen from outside, which is the minus-along direction)
L.inPanel = (x, y, z) => L.svcM(PN.along - x, PN.inset - z, PN.y0 + y);
L.pnl = (x, y, z) => L.svcP(PN.along - x, PN.inset - z, PN.y0 + y);
// set the control panel in from the corner far enough that its edges and flanges clear the cabinet by 0.5 in
// (the corner's curve comes from the outline, so this is worked out, not measured)
{
  const inside = (x, z) => { let c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = body[i], d = body[j]; if ((a.y > z) !== (d.y > z) && x < (d.x - a.x) * (z - a.y) / (d.y - a.y) + a.x) c = !c; } return c; };
  const clear = () => Math.min(...[-1, 1].flatMap(sx => [0, 1.2].map(z => { const q = L.pnl(sx * PN.w / 2, 0, z); return inside(q.x, q.z) ? Math.min(...body.map(p => Math.hypot(p.x - q.x, p.y - q.z))) : -1; })));
  let best = null;
  // the shallowest fit nearest the middle of the corner
  for (let inset = 3.5; inset <= 9; inset += 0.25) for (let along = -3; along <= 3; along += 0.25) {
    PN.inset = inset; PN.along = along;
    const cost = Math.abs(along) + 0.6 * (inset - 3.5);
    if (clear() >= 0.5 && (!best || cost < best[2])) best = [inset, along, cost];
  }
  [PN.inset, PN.along] = best || [4.4, 1.0];
}
L.grommetLow = [1.2, 1.5];      // where the compressor and switch wires come through (ISP p5, bottom right of centre)
L.grommetTop = [3.2, PN.h - 1.1]; // where the fan motor leads come in (ISP p5, top right)
L.contactor = [-1.9, 5.2];
L.capacitor = [1.9, 10.6];
L.groundLug = [-3.9, 4.4];
// compressor
L.comp = { c: toWorld(K.comp.at), r: K.comp.r, y0: S.panTop + 0.9, h: K.comp.h };
L.compTop = V3(L.comp.c.x, L.comp.y0 + L.comp.h + 0.5, L.comp.c.y);
{
  const toPanel = V2(L.pnl(0, 0, 0).x - L.comp.c.x, L.pnl(0, 0, 0).z - L.comp.c.y).normalize();
  L.compToPanel = toPanel;
  const side = V2(toPanel.y, -toPanel.x);   // a quarter turn around the shell from the panel side
  L.harnessAt = V3(L.comp.c.x + toPanel.x * L.comp.r, L.comp.y0 + L.comp.h * 0.6, L.comp.c.y + toPanel.y * L.comp.r);
  const sucDir = toPanel.clone().add(side).normalize();
  L.sucPort = V3(L.comp.c.x + sucDir.x * L.comp.r, L.comp.y0 + 6.5, L.comp.c.y + sucDir.y * L.comp.r);
  L.sucDir = sucDir;
}
// service valves (suction toward one end of the corner, liquid toward the other)
L.valves = [
  { key: 'suction', y: S.sucY, along: 1.6, od: S.sucOD, body: [1.7, 1.9, 1.7] },
  { key: 'liquid', y: S.liqY, along: -1.6, od: S.liqOD, body: [1.2, 1.5, 1.2] }
].map(v => ({ ...v, m: L.svcM(v.along, 1.8, v.y), back: V3(0, 0, -v.body[2] / 2).applyMatrix4(L.svcM(v.along, 1.8, v.y)) }));
L.valve = k => L.valves.find(v => v.key === k);
// which coil end the liquid line leaves from: the one nearer the liquid valve; the discharge goes into the other
{
  const eL = L.valve('liquid').back;
  const d = e => L.coilEnd(e, 0).setY(0).distanceTo(eL.clone().setY(0));
  L.coilLiq = d(L.coilEnds[0]) < d(L.coilEnds[1]) ? L.coilEnds[0] : L.coilEnds[1];
  L.coilDis = L.coilEnds.find(e => e !== L.coilLiq);
}
// louvered panels and corner posts: split the coil run where each face's louvers start and stop
const LV = K.louver, PANEL_TOP = A - K.cap.crown - K.cap.band;
{
  const isLouver = k => {
    const n = outwardAt(body, k), x = body[k].x + C / 2, y = body[k].y + B / 2;   // top-view frame
    const inR = (v, [a, b]) => v >= a && v <= b;
    if (Math.abs(n.y) >= Math.abs(n.x)) return inR(x, n.y > 0 ? LV.front : LV.back);
    return inR(y, n.x > 0 ? LV.right : LV.left);
  };
  L.louverRuns = []; L.postRuns = [];
  let cur = null, kind = null;
  for (const k of coilRun) {
    const lv = isLouver(k);
    if (lv !== kind) { if (cur) { cur.push(k); (kind ? L.louverRuns : L.postRuns).push(cur); } cur = [k]; kind = lv; }   // runs share their end point
    else cur.push(k);
  }
  (kind ? L.louverRuns : L.postRuns).push(cur);
  L.louverRuns = L.louverRuns.filter(r => r.length > 1); L.postRuns = L.postRuns.filter(r => r.length > 1);
}
// fan
L.gc = toWorld(K.grilleC);
L.fanY = K.motor.top - K.motor.h - 1.6;

// =====================================================================================================
// textures, all drawn in code
// =====================================================================================================
const PAINT = 0x7a7672;   // warm grey: the user's own EL16XC1, and the unit in the ISP p1 photo (sampled #84807d in shade); no paint code is printed
const LOUVER = (() => {   // louvered panel: one column 5.2 in wide, 5 slits per tile (about 1 in apart)
  const w = 128, h = 128, hg = new Float32Array(w * h);
  const ca = canvas(w, h), a = ca.getContext('2d');
  a.fillStyle = '#fff'; a.fillRect(0, 0, w, h);
  const cc = canvas(w, h), c = cc.getContext('2d');
  c.fillStyle = '#' + PAINT.toString(16).padStart(6, '0'); c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const yc = (i + 0.5) * h / 5, x0 = 12, x1 = w - 12, sh = 7;
    a.fillStyle = '#000'; a.beginPath(); a.roundRect(x0, yc - sh / 2, x1 - x0, sh, sh / 2); a.fill();
    c.fillStyle = 'rgba(40,38,34,.55)'; c.fillRect(x0 - 2, yc - sh / 2 - 3, x1 - x0 + 4, 3); // shade under the lip
    for (let x = x0 - 4; x < x1 + 4; x++) for (let y = Math.floor(yc - sh / 2 - 6); y < yc - sh / 2; y++) {
      const e = Math.min(1, Math.min(x - x0 + 4, x1 + 4 - x) / 4);
      hg[y * w + x] = Math.max(hg[y * w + x], e * (1 - (yc - sh / 2 - y) / 6));
    }
  }
  for (let y = 0; y < h; y++) for (const x of [0, 1, w - 2, w - 1]) hg[y * w + x] = 0.6;    // rib between columns
  return { map: tex(cc, true), alpha: tex(ca, false), normal: normalTex(hg, w, h, 2.2) };
})();
const FINS = (() => {     // coil face: fin edges (coarser than the real 22 per inch so they don't shimmer) and the tube rows
  const w = 64, h = 64, cc = canvas(w, h), c = cc.getContext('2d'), hg = new Float32Array(w * h);
  c.fillStyle = '#b9bec2'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(70,76,82,.55)'; c.fillRect(x, 0, 2, h); for (let y = 0; y < h; y++) hg[y * w + x] = 1; }
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const wa = canvas(4, 4), x = wa.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4);
  return { map: tex(cc, true), normal: normalTex(hg, w, h, 1.5), alpha: tex(wa, false) };   // a white alpha map: same shader as the louvers
})();
// LENNOX ELITE badge, lettered in code after the PSB p1 cover: white plate, red italic LENNOX in a red swoosh
const BADGE = (() => {
  const w = 512, h = Math.round(512 * K.badge.h / K.badge.w), cc = canvas(w, h), c = cc.getContext('2d');
  c.fillStyle = '#f4f5f4'; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, h * 0.45); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.stroke();
  c.save(); c.translate(w * 0.5, h * 0.46); c.rotate(-0.06);
  c.strokeStyle = '#c8102e'; c.lineWidth = h * 0.07;
  c.beginPath(); c.ellipse(0, 0, w * 0.4, h * 0.34, 0, Math.PI * 0.12, Math.PI * 1.86); c.stroke();
  c.fillStyle = '#c8102e'; c.font = `italic 900 ${Math.round(h * 0.5)}px Arial, Helvetica, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LENNOX', -w * 0.02, h * 0.02);
  c.restore();
  c.fillStyle = '#2b2b2b'; c.font = `700 ${Math.round(h * 0.13)}px Arial, Helvetica, sans-serif`; c.textAlign = 'left';
  c.fillText('ELITE', w * 0.14, h * 0.86);
  const t = tex(cc, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
})();
// capacitor label: white, a dark band across its top with DUAL RUN CAPACITOR, a red rule, blank print lines
// (the app's own drawing of a modern capacitor); the text sits at u = 0.5, which the label turns to face out
const CAP_LABEL = (() => {
  const w = 1024, h = 488, cc = canvas(w, h), c = cc.getContext('2d'), band = h * 0.5 / 3.48;
  c.fillStyle = '#f8f9f7'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#20252b'; c.fillRect(0, 0, w, band); c.fillStyle = '#c8352b'; c.fillRect(0, band, w, band * 0.14);
  // sized to fit across the front of the can (about 1.6 times its radius, as the app fits it)
  let fs = Math.round(band * 0.5); c.font = `800 ${fs}px Arial, Helvetica, sans-serif`;
  const fitW = 1.6 * 1.15 / (2 * Math.PI * 1.16) * w; fs = Math.floor(fs * Math.min(1, fitW / c.measureText('DUAL RUN CAPACITOR').width));
  c.fillStyle = '#eef1f3'; c.font = `800 ${fs}px Arial, Helvetica, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('DUAL RUN CAPACITOR', w / 2, band / 2);
  c.strokeStyle = '#aab1b8'; c.lineCap = 'round'; c.lineWidth = h * 0.03;
  for (const [dv, lw] of [[1.25, 1.6], [1.75, 1.1], [2.1, 1.35], [2.43, 0.8]]) { const yy = dv / 3.48 * h, hw = lw / 7.3 * w / 2; c.beginPath(); c.moveTo(w / 2 - hw, yy); c.lineTo(w / 2 + hw, yy); c.stroke(); }
  const t = tex(cc, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
})();
// capacitor cover: black moulded top, the terminals' names in front of them
const CAP_TOP = (() => {
  const n = 256, cc = canvas(n, n), c = cc.getContext('2d');
  const g = c.createRadialGradient(n * 0.38, n * 0.3, 0, n / 2, n / 2, n * 0.6);
  g.addColorStop(0, '#424950'); g.addColorStop(0.6, '#1d2125'); g.addColorStop(1, '#0d0f11'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  c.fillStyle = '#f1f3f5'; c.font = `800 ${Math.round(n * 0.085)}px Arial, Helvetica, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const r = n / 2 / (1.15 - 0.1);   // canvas pixels per inch on the cover
  for (const [t, xi] of [['HERM', -0.6], ['C', 0], ['FAN', 0.6]]) c.fillText(t, n / 2 + xi * r, n / 2 + 0.42 * r);
  const t = tex(cc, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
})();
const FLAT_NORMAL = (() => { const c = canvas(4, 4), x = c.getContext('2d'); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, 4, 4); return tex(c, false); })();
// ground shadows: a wide soft one for the closed cabinet, and a tight contact one under the base pan
function shadowTex(loop, blur, scale, alpha) {
  const Sz = 256, k = Sz / 60, cc = canvas(Sz, Sz), c = cc.getContext('2d');
  c.translate(Sz / 2, Sz / 2);
  c.shadowColor = `rgba(0,0,0,${alpha})`; c.shadowBlur = blur; c.shadowOffsetX = 2000;
  c.fillStyle = '#000'; c.beginPath();
  loop.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, p.x * k * scale - 2000, p.y * k * scale));
  c.fill();
  const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =====================================================================================================
// materials. Every plain material is double-sided, so they all share one shader; the louvers and the
// coil fins share a second one. Fewer shaders is the biggest saving on the iPad's first draw.
// =====================================================================================================
const std = (color, roughness, metalness, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, ...more });
const mat = {
  paint: () => std(PAINT, 0.5, 0.12, { envMapIntensity: 0.8 }),
  louver: () => std(0xffffff, 0.5, 0.12, { map: LOUVER.map, alphaMap: LOUVER.alpha, normalMap: LOUVER.normal, alphaTest: 0.5, envMapIntensity: 0.8 }),
  fins: () => std(0xffffff, 0.45, 0.6, { map: FINS.map, alphaMap: FINS.alpha, normalMap: FINS.normal, alphaTest: 0.5 }),
  zinc: () => std(0xa4a9ad, 0.42, 0.75),
  hdpe: () => std(0x1d1e20, 0.8, 0),
  alu: () => std(0xc9ced2, 0.32, 0.9),
  pvc: () => std(0x18191b, 0.55, 0.1),
  copper: () => std(0xc27a4e, 0.3, 1),
  brass: () => std(0xc9a046, 0.32, 1),
  steel: () => std(0x8d9296, 0.35, 0.9),
  shell: () => std(0x26282b, 0.45, 0.35),
  motor: () => std(0x3b3f44, 0.5, 0.45),
  plastic: (c) => std(c, 0.6, 0),
  rubber: () => std(0x111111, 0.9, 0),
  wire: (c) => std(c, 0.55, 0)
};
const WIRE = { red: 0xb3261e, black: 0x1b1b1b, yellow: 0xd9b21c, purple: 0x6a3d9a, orange: 0xd8701c, blue: 0x2456b8, green: 0x2f7d32 };
const WIRE_R = 0.07;   // about 14 gauge with insulation (unverified)

// =====================================================================================================
// parts, built from the sheet
// =====================================================================================================
const root = new THREE.Group(); root.name = SHEET.model;
scene.add(root);
const parts = [];
function add(p, geom, m, name) {
  const mesh = new THREE.Mesh(geom, m); mesh.name = name || p.name;
  mesh.castShadow = true; mesh.receiveShadow = true;
  if (!p.userData.mats.includes(m)) p.userData.mats.push(m);
  p.add(mesh); return mesh;
}
// wires: one mesh per colour in a part
// a wire that ends on a quick-connect tab gets an insulated female terminal: end 'red' or 'blue' (the
// sleeve colours of the common wire ranges; which ones Lennox uses is not given, unverified)
const BOOT = { red: 0xc8352b, blue: 0x2d5fb8 };
function wires(p, list) {
  const by = {}, boots = {};
  for (const w of list) {
    (by[w.c] = by[w.c] || []).push(tube(w.pts, w.r || WIRE_R, w.segs || 20, 5));
    if (w.end) {
      const a = w.pts[w.pts.length - 1], b = w.pts[w.pts.length - 2], dir = a.clone().sub(b).normalize();
      const g = new THREE.CylinderGeometry(0.11, 0.13, 0.5, 8).translate(0, -0.25, 0)
        .applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir)).setPosition(a));
      (boots[w.end] = boots[w.end] || []).push(g);
    }
  }
  for (const c in by) add(p, merge(by[c]), mat.wire(WIRE[c]), `${p.name}: ${c}`);
  for (const c in boots) add(p, merge(boots[c]), mat.plastic(BOOT[c]), `${p.name}: ${c} terminals`);
}

const BUILD = {
  // Base pan: zinc-coated tray (PSB p6), outline from PSB p10
  basePan(p) {
    const pan = new THREE.ExtrudeGeometry(shapeOf(offset(outline, K.bodyInset + 0.1)), { depth: S.panTop - S.footH - 0.15, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 1, curveSegments: 1 });
    pan.rotateX(-Math.PI / 2); pan.translate(0, S.footH, 0);
    add(p, pan, mat.zinc(), 'Base pan');
  },
  // Unit support feet: four HDPE feet with elongated legs, centres from the PSB p10 base table
  feet(p) {
    const left = K.bodyInset, bottom = B - K.bodyInset, b = S.base;
    const fx0 = left + b.F, fx1 = fx0 + b.G;
    const feet = [[fx0, bottom - b.E], [fx0, bottom - b.E - b.D], [fx1, bottom - b.J], [fx1, bottom - b.J - b.K]];
    const g = [];
    for (const [x, y] of feet) {
      const c = toWorld([x, y]), dir = V2(centroid.x - c.x, centroid.y - c.y).normalize();   // the leg runs in toward the middle
      const far = V2(c.x + dir.x * 6.2, c.y + dir.y * 6.2), ang = Math.atan2(dir.y, dir.x);
      g.push(placed(new THREE.CylinderGeometry(1.05, 1.05, S.footH, 16), at(c.x, S.footH / 2, c.y)));
      g.push(placed(new THREE.CylinderGeometry(1.45, 1.45, S.footH, 18), at(far.x, S.footH / 2, far.y)));
      g.push(new THREE.BoxGeometry(6.2, S.footH * 0.9, 1.3).rotateY(-ang).translate((c.x + far.x) / 2, S.footH * 0.45, (c.y + far.y) / 2));
    }
    add(p, merge(g), mat.hdpe(), 'Support feet');
  },
  // Louvered coil guard panels around the coil sides, plain bands above and below the louvers
  louvers(p) {
    const lo = S.panTop + LV.botGap, hi = PANEL_TOP - LV.topGap, g = [];
    for (const run of L.louverRuns) {
      const len = runLength(body, run), cols = Math.max(1, Math.round(len / LV.col));
      g.push(strip(body, run, lo, hi, { uPer: cols / len, vPer: 1 / (5 * LV.pitch), vOff: lo }));
    }
    add(p, merge(g), mat.louver(), 'Louvered coil guard');
    add(p, merge(L.louverRuns.flatMap(run => [strip(body, run, S.panTop - 0.3, lo), strip(body, run, hi, PANEL_TOP + 0.05)])), mat.paint(), 'Panel bands');
  },
  // Corner posts: the plain strips between the louvered panels (and either side of the service corner)
  posts(p) {
    add(p, merge(L.postRuns.map(run => strip(body, run, S.panTop - 0.3, PANEL_TOP + 0.05))), mat.paint(), 'Corner posts');
  },
  // LENNOX ELITE badge: a white plate on the louvers, red lettering (drawn here, not a copied image)
  badge(p) {
    const { at: t, y, w, h } = K.badge, lift = offset(body, -0.18);
    const c0 = nearest(body, toWorld([0, t]));
    const run = [c0];   // body points within half the badge width either side, walking along the face
    for (const dir of [-1, 1]) { let d = 0, k = c0; while (d < w / 2) { const n = (k + dir + N) % N; d += body[n].distanceTo(body[k]); k = n; dir < 0 ? run.unshift(k) : run.push(k); } }
    const len = runLength(lift, run);
    // the outline runs right to left as seen from outside, so the lettering is laid on from u = 1 down to 0
    const g = strip(lift, run, y - h / 2, y + h / 2, { u0: 1, uPer: -1 / len, vPer: 1 / h, vOff: y - h / 2 });
    // white alpha map and a flat normal map: the same shader as the louvers, so no extra one to compile
    add(p, g, std(0xffffff, 0.35, 0, { map: BADGE, alphaMap: FINS.alpha, normalMap: FLAT_NORMAL, alphaTest: 0.5 }), 'Badge');
  },
  // Control box access panel: the plain upper part of the service corner, from the top of the valve opening up
  // under the top panel, with its bottom edge turned in (PSB p10 side and end views). Below it the corner is open
  // between the posts, down to the base pan.
  access(p) {
    add(p, merge([
      strip(body, svcRun, K.openTop, PANEL_TOP + 0.05),
      band(body, offset(body, 0.7), svcRun, K.openTop, false)    // turned-in bottom edge
    ]), mat.paint(), 'Access panel');
  },
  // Valve mounting plate: the plate in the open lower corner that carries both service valves, top corner cut off
  // (PSB p10 side and end views)
  valvePlate(p) {
    const { w, y0, h, cut } = K.valvePlate;
    const sh = new THREE.Shape([V2(-w / 2, 0), V2(w / 2, 0), V2(w / 2, h), V2(-w / 2 + cut, h), V2(-w / 2, h - cut)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04);
    add(p, g.applyMatrix4(L.svcM(0, 2.75, y0)), mat.zinc(), 'Valve mounting plate');
  },
  // Outdoor coil: two-row aluminum coil around the louvered sides, with tube sheets and hairpin ends
  coil(p) {
    const outer = L.coilOuter, inner = L.coilInner, fm = mat.fins();
    add(p, strip(outer, coilRun, K.coilY0, K.coilY1, { uPer: 1, vPer: 1 }), fm, 'Coil fins');
    add(p, strip(inner, coilRun, K.coilY0, K.coilY1, { uPer: 1, vPer: 1, inward: true }), fm, 'Coil fins (inside face)');
    add(p, merge([band(outer, inner, coilRun, K.coilY1, true), band(outer, inner, coilRun, K.coilY0, false)]), mat.alu(), 'Coil edges');
    const sheets = [], pins = [];
    const tubes = Math.floor((K.coilY1 - K.coilY0 - 1) / 1.0);
    L.coilEnds.forEach((e, ei) => {
      const k = e.k, nb = ei === 0 ? coilRun[1] : coilRun[coilRun.length - 2];
      const t3 = V3(outer[k].x - outer[nb].x, 0, outer[k].y - outer[nb].y).normalize();   // pointing out of the coil end
      const mid = V2((outer[k].x + inner[k].x) / 2, (outer[k].y + inner[k].y) / 2);
      const across = V2(inner[k].x - outer[k].x, inner[k].y - outer[k].y), th = across.length();
      sheets.push(new THREE.BoxGeometry(0.12, K.coilY1 - K.coilY0 + 0.6, th + 0.5).rotateY(-Math.atan2(across.y, across.x) + Math.PI / 2)
        .translate(mid.x + t3.x * 0.1, (K.coilY0 + K.coilY1) / 2, mid.y + t3.z * 0.1));
      for (let r = 0; r < S.coilRows; r++) {
        const f = (r + 0.5) / S.coilRows, rx = outer[k].x + across.x * f, rz = outer[k].y + across.y * f;
        for (let i = ei; i + 1 < tubes; i += 2) {
          const y = K.coilY0 + 1 + i + 0.5, up = V3(0, 1, 0), z = V3(0, 0, 0).crossVectors(up, t3);
          pins.push(new THREE.TorusGeometry(0.5, S.tubeOD / 2, 5, 8, Math.PI).applyMatrix4(new THREE.Matrix4().makeBasis(up, t3, z).setPosition(rx + t3.x * 0.2, y, rz + t3.z * 0.2)));
        }
      }
    });
    add(p, merge(pins), mat.alu(), 'Hairpin bends');   // merged, not instanced: one shader fewer
    add(p, merge(sheets), mat.zinc(), 'Tube sheets');
  },
  // Top panel with the round opening, PVC-coated steel wire fan guard (rings and 6 spokes) and centre plate
  top(p) {
    const gc = L.gc, cp = K.cap, yb = A - cp.crown - cp.band, yr = A - cp.crown, all = [...Array(N).keys(), 0];
    const g = [strip(outline, all, yb, yr), band(outline, body, all, yb, false)];   // rim band, and its underside back to the panels
    // crown: rings from the rim edge in to the flat top, rising on a quarter curve (steep at the rim, flat on top)
    const RINGS = 6; let prev = outline, py = yr;
    for (let i = 1; i <= RINGS; i++) {
      const t = i / RINGS, ring = offset(outline, cp.inset * (1 - Math.cos(t * Math.PI / 2))), y = yr + cp.crown * Math.sin(t * Math.PI / 2);
      g.push(loft(prev, py, ring, y, all)); prev = ring; py = y;
    }
    // flat top, with the round fan opening and a rolled lip round it
    const sh = shapeOf(prev), hole = new THREE.Path(); hole.absarc(gc.x, -gc.y, K.grilleR + 0.3, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    g.push(new THREE.ShapeGeometry(sh, 48).rotateX(-Math.PI / 2).translate(0, A, 0));
    g.push(new THREE.TorusGeometry(K.grilleR + 0.3, 0.2, 6, 72).rotateX(Math.PI / 2).translate(gc.x, A - 0.05, gc.y));
    add(p, merge(g), mat.paint(), 'Top panel');
    const yg = A - 0.35, w = [];
    for (let r = K.grilleHub + 0.5; r <= K.grilleR + 0.01; r += (K.grilleR - K.grilleHub - 0.5) / 13)
      w.push(new THREE.TorusGeometry(r, 0.085, 4, Math.max(24, Math.round(r * 6))).rotateX(Math.PI / 2).translate(gc.x, yg, gc.y));
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3;
      w.push(new THREE.CylinderGeometry(0.11, 0.11, K.grilleR + 0.4 - K.grilleHub, 6).rotateZ(Math.PI / 2).translate((K.grilleHub + K.grilleR + 0.4) / 2, 0, 0).rotateY(-a).translate(gc.x, yg - 0.16, gc.y));
    }
    w.push(placed(new THREE.CylinderGeometry(K.grilleHub, K.grilleHub, 0.12, 36), at(gc.x, yg - 0.1, gc.y)));
    add(p, merge(w), mat.pvc(), 'Wire fan guard');
  },
  // Fan motor: hangs from the guard's centre, shaft down (PSB p2 cutaway)
  motor(p) {
    const { top, h, r } = K.motor, gc = L.gc, yb = top - h;
    add(p, merge([
      placed(new THREE.CylinderGeometry(r, r, h - 1.6, 28), at(gc.x, yb + 0.8 + (h - 1.6) / 2, gc.y)),
      placed(new THREE.CylinderGeometry(r - 0.5, r, 0.8, 28), at(gc.x, top - 0.4, gc.y)),
      placed(new THREE.CylinderGeometry(r, r - 0.6, 0.8, 28), at(gc.x, yb + 0.4, gc.y))
    ]), mat.motor(), 'Motor body');
    const ribs = [];
    for (let i = 0; i < 4; i++) ribs.push(new THREE.TorusGeometry(r + 0.03, 0.06, 4, 28).rotateX(Math.PI / 2).translate(gc.x, yb + 1.8 + i * 1.2, gc.y));
    ribs.push(placed(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 10), at(gc.x, yb - 1.0, gc.y)));
    add(p, merge(ribs), mat.steel(), 'Shaft and bands');
  },
  // Fan motor mount: where the motor seats in the guard's centre plate (PSB p2). Lennox shows no fasteners.
  motorMount(p) {
    const gc = L.gc, yg = A - 0.35, r = K.motor.r;
    add(p, merge([
      placed(new THREE.CylinderGeometry(r + 0.45, r + 0.45, 0.35, 32, 1, true), at(gc.x, yg - 0.45, gc.y)),
      new THREE.RingGeometry(r, r + 0.45, 32).rotateX(Math.PI / 2).translate(gc.x, yg - 0.27, gc.y)
    ]), mat.steel(), 'Mounting collar');
  },
  // Fan blade: 22 in, 4 swept, pitched aluminum blades on a steel hub
  blade(p) {
    const fan = new THREE.Group(); fan.position.set(L.gc.x, L.fanY, L.gc.y); p.add(fan);
    const R = S.fanD / 2, r0 = 2.0, NI = 14, NJ = 6, P = [], U = [], I = [];
    for (let i = 0; i <= NI; i++) {
      const s = i / NI, r = r0 + (R - r0) * s;
      const lead = 0.42 + 0.22 * s * s, trail = -0.38 + 0.12 * s;        // swept forward toward the tip
      const tipRound = s > 0.86 ? Math.sqrt(1 - ((s - 0.86) / 0.14) ** 2) : 1;
      const mid = (lead + trail) / 2, half = (lead - trail) / 2 * tipRound;
      const pitch = THREE.MathUtils.degToRad(30 - 12 * s);
      for (let j = 0; j <= NJ; j++) {
        const a = mid - half + (2 * half) * j / NJ, tang = (a - mid) * r;
        P.push(Math.cos(a) * r, -tang * Math.tan(pitch) * 0.6 + 0.4 * s * s, Math.sin(a) * r);   // pitch, plus a little cup toward the tip
        U.push(s, j / NJ);
        if (i && j) { const q = i * (NJ + 1) + j; I.push(q - NJ - 2, q - 1, q - NJ - 1, q - NJ - 1, q - 1, q); }
      }
    }
    const one = new THREE.BufferGeometry();
    one.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    one.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    one.setIndex(I); one.computeVertexNormals();
    const blades = [];
    for (let b = 0; b < S.fanBlades; b++) blades.push(one.clone().rotateY(b * Math.PI * 2 / S.fanBlades));
    const bm = mat.alu(); bm.roughness = 0.38;
    const m = new THREE.Mesh(merge(blades), bm); m.name = 'Blades'; m.castShadow = m.receiveShadow = true;
    const hub = new THREE.Mesh(merge([new THREE.CylinderGeometry(2.1, 2.1, 0.7, 28), placed(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 14), at(0, 0.8, 0))]), mat.steel());
    hub.name = 'Hub'; hub.castShadow = true;
    fan.add(m, hub); p.userData.mats.push(bm, hub.material);
  },
  // Fan motor leads: out of the motor, along a guard spoke to the corner, down to the control box's top grommet
  motorLeads(p) {
    const gc = L.gc, r = K.motor.r, end = L.pnl(L.grommetTop[0], L.grommetTop[1], -0.6);
    const out = V2(end.x - gc.x, end.z - gc.y).normalize();
    const y1 = K.motor.top - 2.2, y2 = A - 2.2;
    const route = (dx, c) => {
      const s = V2(-out.y, out.x).multiplyScalar(dx);
      const a = V3(gc.x + out.x * r + s.x, y1, gc.y + out.y * r + s.y);
      const b = V3(gc.x + out.x * (K.grilleR + 1.5) + s.x, y2, gc.y + out.y * (K.grilleR + 1.5) + s.y);
      const d = V3(end.x + s.x, end.y + 3, end.z + s.y);
      return { c, pts: [a, a.clone().add(V3(out.x * 0.8, 0.4, out.y * 0.8)), b, d, V3(end.x + s.x, end.y, end.z + s.y), L.pnl(L.grommetTop[0] + dx * 1.2, L.grommetTop[1] - 0.4, 0.3)], segs: 32 };
    };
    wires(p, [route(-0.16, 'purple'), route(0, 'black'), route(0.16, 'orange'), route(0.32, 'green')]);
  },
  // Scroll compressor: black shell with domed ends, lifting tab on top (ISP p5), on rubber mounts (PSB p4)
  compressor(p) {
    const { r, y0, h, c } = L.comp, dome = 2.4, prof = [V2(0, 0)];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; prof.push(V2(Math.sin(a) * r * 0.98, dome * 0.55 * (1 - Math.cos(a)))); }
    prof.push(V2(r, dome * 0.55 + 0.2), V2(r, h - dome - 0.3), V2(r + 0.08, h - dome - 0.2), V2(r + 0.08, h - dome), V2(r, h - dome + 0.05));
    for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push(V2(Math.cos(a) * r, h - dome + Math.sin(a) * dome)); }
    add(p, new THREE.LatheGeometry(prof, 36).translate(c.x, y0, c.y), mat.shell(), 'Compressor shell');
    const plate = [placed(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.25, 3), at(c.x, y0 - 0.1, c.y))], grom = [];
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + Math.PI / 6;
      grom.push(placed(new THREE.CylinderGeometry(0.6, 0.7, 0.8, 12), at(c.x + Math.cos(a) * r * 1.02, S.panTop + 0.4, c.y + Math.sin(a) * r * 1.02)));
    }
    // lifting tab on the top dome, turned across the panel direction (ISP p5 shows it on both makes)
    const tab = new THREE.BoxGeometry(1.6, 1.3, 0.14).translate(0, 0.45, 0).rotateY(-Math.atan2(L.compToPanel.y, L.compToPanel.x)).translate(c.x, y0 + h - 0.1, c.y);
    plate.push(tab);
    add(p, merge(plate), mat.steel(), 'Mounting plate and lifting tab');
    add(p, merge(grom), mat.rubber(), 'Rubber mounts');
    // the stubs where the lines are brazed on
    add(p, merge([rod(L.compTop.clone().setY(L.compTop.y - 0.8), L.compTop, 0.34, 12),
      rod(L.sucPort, L.sucPort.clone().add(V3(L.sucDir.x * 0.9, 0, L.sucDir.y * 0.9)), S.sucOD / 2 + 0.05, 14)]), mat.copper(), 'Compressor stubs');
  },
  // Compressor harness: R red, C black, S yellow, from the shell to the control box's bottom grommet
  harness(p) {
    const a = L.harnessAt, g = L.pnl(L.grommetLow[0], L.grommetLow[1], -0.6);
    const out = L.compToPanel;
    const route = (dy, c) => {
      const s = V3(-out.y * dy, 0, out.x * dy);
      const p0 = a.clone().add(s), p1 = p0.clone().add(V3(out.x * 1.2, -0.6, out.y * 1.2));
      const p2 = V3((p1.x + g.x) / 2, Math.min(p1.y, g.y) - 1.5, (p1.z + g.z) / 2).add(s);
      return { c, pts: [p0, p1, p2, g.clone().add(s).add(V3(0, -0.4, 0)), L.pnl(L.grommetLow[0] + dy * 1.3, L.grommetLow[1], 0.3)], segs: 28 };
    };
    wires(p, [route(-0.18, 'red'), route(0, 'black'), route(0.18, 'yellow')]);
  },
  // Discharge line: up off the compressor top, over toward the coil, up through the muffler, into the coil's top header
  discharge(p) {
    const t = L.compTop, e = L.coilDis, od = K.dischargeOD;
    const inlet = L.coilEnd(e, K.coilY1 - 5);
    const near = L.coilEnd(e, 0).lerp(V3(L.comp.c.x, 0, L.comp.c.y), 0.32);   // a little in from the coil end
    const m0 = V3(near.x, t.y + 2.4, near.z), m1 = m0.clone().setY(m0.y + K.muffler.len);
    L.dischargeClip = t.clone().add(V3(0, 1.4, 0));
    add(p, merge([
      tube([t, t.clone().add(V3(0, 1.8, 0)), t.clone().lerp(m0, 0.5).setY(t.y + 2.6), m0.clone().setY(m0.y - 0.9), m0], od / 2, 36, 10),
      tube([m1, m1.clone().setY(m1.y + 1.0), inlet.clone().lerp(m1, 0.4).setY(inlet.y), inlet], od / 2, 24, 10)
    ]), mat.copper(), 'Discharge line');
    const md = K.muffler.d / 2, prof = [V2(od / 2, 0), V2(md, 0.6), V2(md, K.muffler.len - 0.6), V2(od / 2, K.muffler.len)];
    add(p, new THREE.LatheGeometry(prof, 18).translate(m0.x, m0.y, m0.z), mat.copper(), 'Muffler');
  },
  // Discharge thermostat: SPST disc clipped on the discharge line near the compressor (PSB p3, ISP p5)
  dischargeT(p) {
    const c = L.dischargeClip, out = L.compToPanel, r = K.dischargeOD / 2;
    const m = new THREE.Matrix4().makeRotationY(-Math.atan2(out.y, out.x) + Math.PI / 2).setPosition(c.x + out.x * (r + 0.32), c.y, c.z + out.y * (r + 0.32));
    add(p, new THREE.CylinderGeometry(0.42, 0.42, 0.45, 18).rotateX(Math.PI / 2).applyMatrix4(m), mat.plastic(0x2b2d30), 'Thermostat disc');
    add(p, merge([new THREE.BoxGeometry(1.2, 0.5, 0.06).translate(0, 0, -0.26).applyMatrix4(m),
      new THREE.TorusGeometry(r + 0.05, 0.05, 4, 14).rotateX(Math.PI / 2).translate(c.x, c.y, c.z)]), mat.steel(), 'Clip');
    L.dischargeTerm = V3(0, 0.0, 0.3).applyMatrix4(m);
  },
  // Liquid line: from the coil's bottom header in toward the middle, up to the high pressure switch tee, then out
  // through the drier and down to the liquid valve (the order of ISP p5; the route itself is drawn)
  liquid(p) {
    const F = L.svcP, v = L.valve('liquid').back, od = S.liqOD, y = S.liqY + 3;
    const out = L.coilEnd(L.coilLiq, K.coilY0 + 1.5);
    const tee = F(-3.7, 9.6, y), aim = F(-2.0, 3.2, y);
    const run = aim.clone().sub(tee).normalize(), room = tee.distanceTo(aim) - 1.1;
    const d0 = tee.clone().add(run.clone().multiplyScalar(0.9)), d1 = d0.clone().add(run.clone().multiplyScalar(Math.min(K.drier.len, room)));
    Object.assign(L, { liqTee: tee, drier0: d0, drier1: d1, liqRun: run });
    add(p, merge([
      tube([out, out.clone().lerp(tee, 0.3).setY(out.y + 0.3), tee.clone().sub(run.clone().multiplyScalar(0.9)).setY(y - 0.2), tee], od / 2, 20, 8),
      rod(tee, d0, od / 2, 8),
      tube([d1, d1.clone().add(run.clone().multiplyScalar(0.7)).setY(y - 0.4), v.clone().add(V3(0, 1.4, 0)), v], od / 2, 20, 8)
    ]), mat.copper(), 'Liquid line');
  },
  // Liquid line filter drier: a copper-ended steel can in the liquid line (PSB p3, ISP p5)
  drier(p) {
    const a = L.drier0, b = L.drier1, len = a.distanceTo(b), r = K.drier.d / 2, s = S.liqOD / 2;
    const prof = [V2(s, 0), V2(s, 0.35), V2(r * 0.55, 0.55), V2(r, 0.95), V2(r, len - 0.95), V2(r * 0.55, len - 0.55), V2(s, len - 0.35), V2(s, len)];
    const g = new THREE.LatheGeometry(prof, 20);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), L.liqRun)).translate(a.x, a.y, a.z);
    add(p, g, mat.plastic(0x2c4f8f), 'Drier shell');   // blue, as in Lennox's cutaway (PSB p2)
  },
  // High pressure switch (S4): screwed onto a tee in the liquid line, standing up (ISP p5)
  hps(p) {
    const t = L.liqTee, r = S.liqOD / 2;
    add(p, merge([rod(t, t.clone().setY(t.y + 0.9), 0.14, 8), new THREE.SphereGeometry(r + 0.06, 10, 6).translate(t.x, t.y, t.z)]), mat.copper(), 'Tee');
    add(p, merge([rod(t.clone().setY(t.y + 0.9), t.clone().setY(t.y + 1.35), 0.34, 6)]), mat.brass(), 'Hex');
    add(p, rod(t.clone().setY(t.y + 1.35), t.clone().setY(t.y + 2.6), 0.4, 14, 0.34), mat.plastic(0x1f2022), 'Switch body');
    L.hpsTop = t.clone().setY(t.y + 2.6);
  },
  // Suction line: from the suction valve up to the compressor's suction stub
  suction(p) {
    const v = L.valve('suction').back, s = L.sucPort.clone().add(V3(L.sucDir.x * 0.9, 0, L.sucDir.y * 0.9));
    const mid = v.clone().lerp(s, 0.5);
    add(p, tube([v, v.clone().lerp(s, 0.2).setY(v.y + 0.4), mid.setY(v.y + 2.8), s.clone().add(V3(L.sucDir.x * 1.6, -0.8, L.sucDir.y * 1.6)), s], S.sucOD / 2, 32, 12), mat.copper(), 'Suction line');
  },
  // Service valves: brass liquid (3/8) and suction (7/8) valves in the corner opening, on a mounting plate
  valves(p) {
    const brass = [], caps = [], stubs = [];
    for (const v of L.valves) {
      brass.push(new THREE.BoxGeometry(...v.body).applyMatrix4(v.m));
      brass.push(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 6).translate(0, v.body[1] / 2 + 0.35, 0).applyMatrix4(v.m));   // stem cap (hex)
      caps.push(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12).rotateZ(Math.PI / 2).translate(v.body[0] / 2 + 0.25, 0.2, 0).applyMatrix4(v.m)); // service port cap
      stubs.push(new THREE.CylinderGeometry(v.od / 2, v.od / 2, 2.2, 14).rotateX(Math.PI / 2).translate(0, 0, v.body[2] / 2 + 1.1).applyMatrix4(v.m)); // sweat stub
    }
    add(p, merge(brass), mat.brass(), 'Valve bodies');
    add(p, merge(caps), mat.plastic(0x2a2a2a), 'Port caps');
    add(p, merge(stubs), mat.copper(), 'Sweat stubs');
  },
  // Control box: the control panel of ISP p5. A sheet with folded side flanges, a top lip and a sloped
  // bottom shelf, the two wire grommets and the round power inlet hole in the shelf.
  panel(p) {
    const { w, h } = PN, t = 0.06, g = [];
    const m = L.inPanel(0, 0, 0);
    g.push(new THREE.BoxGeometry(w, h, t).translate(0, h / 2, -t / 2));                                  // back sheet
    for (const s of [-1, 1]) g.push(new THREE.BoxGeometry(t, h, 1.2).translate(s * w / 2, h / 2, 0.6));  // side flanges, folded out
    g.push(new THREE.BoxGeometry(w, t, 0.8).translate(0, h, 0.4));                                       // top lip
    const shelf = new THREE.Shape([V2(-w / 2, 0), V2(w / 2, 0), V2(w / 2, 2.0), V2(-w / 2, 2.0)]);
    const hole = new THREE.Path(); hole.absarc(-1.8, 1.1, 0.55, 0, Math.PI * 2, true); shelf.holes.push(hole);   // power inlet
    g.push(new THREE.ShapeGeometry(shelf, 16).rotateX(Math.PI / 2 - 0.35).translate(0, 0, 0));          // bottom shelf, sloped down and out
    add(p, merge(g).applyMatrix4(m), mat.zinc(), 'Control panel');
    const gr = [];
    for (const [x, y] of [L.grommetLow, L.grommetTop]) gr.push(new THREE.TorusGeometry(0.42, 0.14, 6, 18).translate(x, y, 0.02).applyMatrix4(m));
    add(p, merge(gr), mat.rubber(), 'Wire grommets');
  },
  // Contactor, 1 pole (ISP p5), drawn the way the app's own outdoor control-box drawing draws one: a black body on a
  // zinc mounting plate held by two hex-head screws; the switched pole under a cream cover with two screws, the
  // shunt down the other column in its channel; each terminal a tinned strap with two quick-connect tabs out past
  // the end, under a saddle clamp and a combination screw; the coil's two terminals, one out each side.
  // Which column is the shunt follows ISP p5. Body 2.1 x 2.5 in scaled off the figure; colours unverified
  contactor(p) {
    const [x, y] = L.contactor, m = L.inPanel(x, y, 0), W = 2.1, H = 2.5, D = 1.6;
    const rr = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2;
      s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
      s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
    const ext = (w, h, r, d, z, bv = 0.04) => new THREE.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, z);
    const cols = [-0.45, 0.45], TY = 0.98;   // shunt column, switched pole; terminals near each end
    // the zinc mounting plate, its two ears and their hex-head screws
    add(p, ext(W + 0.3, H + 1.1, 0.14, 0.06, 0, 0.02).applyMatrix4(m), mat.zinc(), 'Mounting plate');
    add(p, merge([-1, 1].map(sy => new THREE.CylinderGeometry(0.17, 0.17, 0.12, 6).rotateX(Math.PI / 2).translate(0, sy * (H / 2 + 0.33), 0.14))).applyMatrix4(m), mat.steel(), 'Hex-head screws');
    // the black body, its ends low (the decks the terminals sit on), its middle raised
    const deck = 0.95;
    add(p, merge([ext(W, H, 0.16, deck, 0.08), ext(W - 0.1, H - 1.0, 0.1, D - deck - 0.05, deck + 0.08),
      new THREE.BoxGeometry(0.08, H - 0.3, 0.25).translate(0, 0, deck + 0.18)]).applyMatrix4(m), mat.plastic(0x1f2226), 'Contactor body');
    // the cream cover over the switched pole, its two screws; the shunt's channel beside it
    add(p, ext(0.78, H - 1.15, 0.08, 0.08, D + 0.04, 0.02).translate(cols[1], 0, 0).applyMatrix4(m), mat.plastic(0xebe3cb), 'Pole cover');
    const tin = [], clamps = [], heads = [], marks = [];
    for (const sy of [-1, 1]) heads.push(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10).rotateX(Math.PI / 2).translate(cols[1], sy * 0.45, D + 0.15));
    tin.push(new THREE.BoxGeometry(0.3, 2 * TY, 0.04).translate(cols[0], 0, D + 0.06));            // the shunt, L to T straight through
    // terminals: tinned strap with two tabs out past the end, the saddle clamp and the combination screw
    for (const cx of cols) for (const sy of [-1, 1]) {
      const ty = sy * TY, zt = deck + 0.12;
      tin.push(new THREE.BoxGeometry(0.62, 0.55, 0.04).translate(cx, ty, zt));
      for (const dx of [-0.15, 0.15]) tin.push(new THREE.BoxGeometry(0.2, 0.42, 0.025).translate(cx + dx, ty + sy * 0.42, zt));
      clamps.push(new THREE.BoxGeometry(0.5, 0.42, 0.05).translate(cx, ty, zt + 0.06));
      for (const dx of [-0.24, 0.24]) clamps.push(new THREE.BoxGeometry(0.04, 0.42, 0.16).translate(cx + dx, ty, zt + 0.0));
      heads.push(new THREE.CylinderGeometry(0.17, 0.18, 0.12, 16).rotateX(Math.PI / 2).translate(cx, ty, zt + 0.15));
      marks.push(new THREE.BoxGeometry(0.24, 0.045, 0.02).translate(cx, ty, zt + 0.22), new THREE.BoxGeometry(0.045, 0.24, 0.02).translate(cx, ty, zt + 0.22));
    }
    // the coil's two terminals, one out each side
    for (const sx of [-1, 1]) tin.push(new THREE.BoxGeometry(0.42, 0.22, 0.03).translate(sx * (W / 2 + 0.18), sx * 0.25, 0.6));
    add(p, merge(tin).applyMatrix4(m), mat.alu(), 'Terminal straps, shunt and tabs');
    add(p, merge(clamps).applyMatrix4(m), mat.zinc(), 'Saddle clamps');
    add(p, merge(heads).applyMatrix4(m), mat.steel(), 'Terminal screws');
    add(p, merge(marks).applyMatrix4(m), mat.rubber(), 'Screw recesses');
    const zT = deck + 0.2, X = W / 2 + 0.36;
    L.k = { line: [x + cols[0], y + TY, zT], load: [x + cols[0], y - TY, zT], line2: [x + cols[1], y + TY, zT], load2: [x + cols[1], y - TY, zT],
      tabUp: [x + cols[1] + 0.15, y + TY + 0.6, deck + 0.12], tabUp0: [x + cols[0] + 0.15, y + TY + 0.6, deck + 0.12],
      coil: [x + X, y + 0.25], coilL: [x - X, y - 0.25] };
  },
  // Dual run capacitor (ISP p5), drawn the way the app draws a modern one: a bright aluminium can with its rolled
  // seam and the groove under it; a white label round it with a dark band across its top (DUAL RUN CAPACITOR) and a
  // red rule, blank print under that (its size isn't given for this unit); a black moulded cover with the HERM, C and
  // FAN terminals on their bosses, tabs bright tin (3, 4 and 3, as the app draws them; unverified on this unit);
  // held by a strap with two screwed ears (ISP p5). Can 2.3 x 4.7 in scaled
  capacitor(p) {
    const [x, y] = L.capacitor, m = L.inPanel(x, y, 1.25), R = 1.15, H = 4.7;
    const can = new THREE.LatheGeometry([V2(0, -H / 2), V2(R - 0.12, -H / 2), V2(R, -H / 2 + 0.1), V2(R, H / 2 - 0.62), V2(R - 0.05, H / 2 - 0.55),
      V2(R, H / 2 - 0.48), V2(R, H / 2 - 0.26), V2(R - 0.04, H / 2 - 0.2), V2(R + 0.04, H / 2 - 0.1), V2(R - 0.02, H / 2), V2(R - 0.12, H / 2)], 36);
    add(p, can.applyMatrix4(m), std(0xdfe4e8, 0.22, 0.95), 'Capacitor can');
    const lb0 = -H / 2 + 0.5, lb1 = H / 2 - 0.72;
    const label = new THREE.CylinderGeometry(R + 0.012, R + 0.012, lb1 - lb0, 36, 1, true, Math.PI).translate(0, (lb0 + lb1) / 2, 0);
    add(p, label.applyMatrix4(m), std(0xffffff, 0.55, 0, { map: CAP_LABEL, alphaMap: FINS.alpha, normalMap: FLAT_NORMAL, alphaTest: 0.5 }), 'Capacitor label');
    const cover = new THREE.CircleGeometry(R - 0.1, 36).rotateX(-Math.PI / 2).translate(0, H / 2 + 0.2, 0);
    add(p, merge([cover, new THREE.CylinderGeometry(R - 0.1, R - 0.08, 0.2, 36, 1, true).translate(0, H / 2 + 0.1, 0)]).applyMatrix4(m),
      std(0xffffff, 0.5, 0, { map: CAP_TOP, alphaMap: FINS.alpha, normalMap: FLAT_NORMAL, alphaTest: 0.5 }), 'Moulded cover');
    const posts = [], tabs = [], T = { herm: [-0.6, 3], c: [0, 4], fan: [0.6, 3] };
    for (const [tx, n] of Object.values(T)) {
      posts.push(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 14).translate(tx, H / 2 + 0.3, -0.1));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / 4;
        tabs.push(new THREE.BoxGeometry(0.25, 0.36, 0.03).translate(0, 0.18, 0.19).rotateY(a).translate(tx, H / 2 + 0.36, -0.1));
      }
    }
    add(p, merge(posts).applyMatrix4(m), mat.plastic(0x3a4046), 'Terminal bosses');
    add(p, merge(tabs).applyMatrix4(m), mat.alu(), 'Terminals (HERM, C, FAN)');
    const strap = [new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.4, 36, 1, true)];
    for (const sx of [-1, 1]) {
      strap.push(new THREE.BoxGeometry(0.05, 0.4, 1.25).translate(sx * (R + 0.02), 0, -0.62));
      strap.push(new THREE.BoxGeometry(0.7, 0.4, 0.05).translate(sx * (R + 0.35), 0, -1.22));
    }
    add(p, merge(strap).applyMatrix4(m), mat.zinc(), 'Mounting strap');
    add(p, merge([-1, 1].map(sx => new THREE.CylinderGeometry(0.14, 0.14, 0.1, 6).rotateX(Math.PI / 2).translate(sx * (R + 0.42), 0, -1.15))).applyMatrix4(m), mat.steel(), 'Strap screws');
    const tip = ([tx]) => L.pnl(x + tx, y + H / 2 + 0.62, 1.25 - 0.1 + 0.3);
    L.cap = { herm: tip(T.herm), c: tip(T.c), fan: tip(T.fan) };
  },
  groundLug(p) {
    const [x, y] = L.groundLug, m = L.inPanel(x, y, 0);
    add(p, merge([new THREE.BoxGeometry(0.6, 0.9, 0.5).translate(0, 0, 0.25), new THREE.CylinderGeometry(0.16, 0.16, 0.3, 8).rotateX(Math.PI / 2).translate(0, 0.15, 0.6)]).applyMatrix4(m), mat.brass(), 'Ground lug');
  },
  // Control box wiring (ISP p26): harness and fan leads to the contactor and capacitor, the red jumper
  panelWires(p) {
    const P = (xy, z = 0.35) => L.pnl(xy[0], xy[1], z), up = (v, d) => v.clone().add(V3(0, d, 0));
    const gl = [L.grommetLow[0], L.grommetLow[1] + 0.3], gt = [L.grommetTop[0], L.grommetTop[1] - 0.6];
    const k = L.k, cap = L.cap;
    const toLug = (xy) => [P(gl), P([gl[0] - 0.8, gl[1] + 1]), P([xy[0], xy[1] - 0.9], 0.6), P(xy, xy[2] || 1.45)];
    wires(p, [
      { c: 'black', pts: toLug(k.load) },                                                     // compressor C to the contactor
      { c: 'red', pts: toLug(k.load2) },                                                      // compressor R to the contactor
      { c: 'yellow', pts: [P(gl), P([gl[0] + 0.8, gl[1] + 3]), P([L.capacitor[0] - 0.6, L.capacitor[1] - 3], 1.6), up(cap.herm, 0.9), cap.herm], end: 'red' },   // compressor S to HERM
      { c: 'red', pts: [P(k.line2, k.line2[2]), P([k.line2[0], k.line2[1] + 1.2], 0.7), P([L.capacitor[0] - 1.6, L.capacitor[1] + 3.2], 0.8), up(cap.c, 1.0), cap.c], end: 'red' },   // jumper to C
      { c: 'purple', pts: [P(gt), P([gt[0] - 0.4, gt[1] - 0.8], 0.6), up(cap.fan, 1.2), cap.fan], end: 'red' },                  // fan to FAN
      { c: 'black', pts: [P(gt), P([gt[0] - 1.8, gt[1] - 0.6], 0.5), P([k.tabUp0[0], k.tabUp0[1] + 1.8], 0.6), P(k.tabUp0, k.tabUp0[2])], end: 'red' },   // fan to the contactor, on a tab
      { c: 'orange', pts: [P(gt), P([gt[0] - 2.0, gt[1] - 0.9], 0.5), P([k.tabUp[0], k.tabUp[1] + 2.0], 0.6), P(k.tabUp, k.tabUp[2])], end: 'red' },
      { c: 'green', pts: [P(gt), P([gt[0] - 5, gt[1] - 2], 0.4), P([L.groundLug[0], L.groundLug[1] + 1.5], 0.5), P(L.groundLug, 0.6)] }
    ]);
  },
  // Switch and thermostat leads (ISP p26): yellow pair from the high pressure switch, blue pair from the discharge thermostat
  safetyLeads(p) {
    const g = L.pnl(L.grommetLow[0], L.grommetLow[1], -0.6), coil = L.pnl(L.k.coil[0], L.k.coil[1], 0.6);
    const pair = (from, c, lift) => [-0.09, 0.09].map(d => {
      const s = V3(-L.svcN.y * d, 0, L.svcN.x * d);
      const a = from.clone().add(s), m = a.clone().lerp(g, 0.5).setY(Math.max(a.y, g.y) + lift);
      return { c, pts: [a, a.clone().add(V3(0, 0.8, 0)), m, g.clone().add(s).add(V3(0, -0.3, 0)), L.pnl(L.grommetLow[0] + 0.4, L.grommetLow[1] + 0.6, 0.35).add(s), coil.clone().add(V3(0.5, 0, 0).applyAxisAngle(V3(0, 1, 0), L.svcRot)).add(s), coil.clone().add(s)], segs: 30, end: 'blue' };
    });
    wires(p, [...pair(L.hpsTop, 'yellow', 1.5), ...pair(L.dischargeTerm, 'blue', 0.8)]);
  },
  // Low-voltage grommet and wire tie: where the field's 24VAC wires enter and are tied (II p12)
  lowVolt(p) {
    const m = L.inPanel(3.3, 0.6, 0.6);
    add(p, new THREE.TorusGeometry(0.32, 0.12, 6, 16).applyMatrix4(L.inPanel(3.3, 1.0, 0.02)), mat.rubber(), 'Low-voltage grommet');
    add(p, new THREE.TorusGeometry(0.28, 0.05, 4, 14).rotateY(Math.PI / 2).applyMatrix4(m), mat.plastic(0xeeeeee), 'Wire tie');
  }
};

// a vertical strip along part of the loop: y0..y1, u by arc length
function strip(pts, run, y0, y1, { uPer = 1, vPer = 1, vOff = 0, u0 = 0, inward = false } = {}) {
  const P = [], Nn = [], U = [], I = [];
  let s = 0;
  run.forEach((k, j) => {
    if (j) s += pts[k].distanceTo(pts[run[j - 1]]);
    let n = outwardAt(pts, k); if (inward) n = n.clone().negate();
    for (const y of [y0, y1]) { P.push(pts[k].x, y, pts[k].y); Nn.push(n.x, 0, n.y); U.push(u0 + s * uPer, (y - vOff) * vPer); }
    if (j) { const a = (j - 1) * 2; inward ? I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
// surface between two loops at two heights (the top panel's crown)
function loft(a, ya, b, yb, run) {
  const P = [], I = [];
  run.forEach((k, j) => {
    P.push(a[k].x, ya, a[k].y, b[k].x, yb, b[k].y);
    if (j) { const q = (j - 1) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}
// flat ring between two loops at height y (for coil top / bottom)
function band(outer, inner, run, y, up) {
  const P = [], I = [];
  run.forEach((k, j) => {
    P.push(outer[k].x, y, outer[k].y, inner[k].x, y, inner[k].y);
    if (j) { const a = (j - 1) * 2; up ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

// build every factory part that has a drawing, in sheet order
for (const e of SHEET.parts) {
  if (e.status !== 'factory' || !e.draw) continue;
  const g = new THREE.Group(); g.name = e.name;
  g.userData = { part: true, sheet: e, glass: !!e.glass, see: e.see ?? 0.12, seeTap: !!e.seeTap, small: !!e.small, mats: [], op: 1 };
  BUILD[e.draw](g, e);
  parts.push(g); root.add(g);
}
const partById = id => parts.find(p => p.userData.sheet.id === id);

// ground, and its two soft shadows (basic materials: cheap shaders, no lighting needed)
const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9dbdd }));
ground.name = 'Ground'; scene.add(ground);
const shadowPlane = (t, y) => {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 1, depthWrite: false }));
  s.position.y = y; s.renderOrder = -1; scene.add(s); return s;
};
const wideShadow = shadowPlane(shadowTex(outline, 26, 1.02, 0.75), 0.02);                       // under the closed cabinet
const contactShadow = shadowPlane(shadowTex(offset(outline, K.bodyInset + 0.4), 7, 1.0, 0.6), 0.03);   // just under the base pan
// each part keeps its own materials, so it can fade on its own
if (COLD) {   // test only: a comment unique to this load in every shader, so the driver can't reuse a compiled one
  const nonce = Math.random().toString(36).slice(2);
  scene.traverse(o => { if (o.material) { o.material.onBeforeCompile = s => { s.vertexShader = '// ' + nonce + '\n' + s.vertexShader; }; o.material.customProgramCacheKey = () => nonce; } });
}
const T_BUILT = performance.now();

// =====================================================================================================
// controls: one finger spins, two fingers pinch to zoom
// =====================================================================================================
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, A * 0.45, 0);
controls.enableDamping = true; controls.dampingFactor = 0.12;
controls.enablePan = false;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.minDistance = 35; controls.maxDistance = 240;
controls.maxPolarAngle = Math.PI * 0.495;
controls.update();
controls.saveState();

// =====================================================================================================
// fading: see-through and tap-a-part
// =====================================================================================================
let seeThrough = false, picked = null;
const nameEl = document.getElementById('name'), DEFAULT_NAME = SHEET.model;
const targetOp = p => (picked ? (p === picked ? 1 : 0.1) : seeThrough && p.userData.glass ? p.userData.see : 1);
let fading = false;
function applyOp(p, o) {
  p.userData.op = o;
  for (const m of p.userData.mats) {
    const tr = o < 0.999;
    // a cut-out (alpha-tested) material scales its cut-off with the fade, or a fade below one half would cut it away entirely
    if (m.userData.cut0 === undefined) m.userData.cut0 = m.alphaTest;
    if (m.userData.cut0 > 0) m.alphaTest = Math.max(0.01, m.userData.cut0 * o);
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }   // the see-through shader was compiled ahead (warmUp)
    m.opacity = o; m.depthWrite = !tr;
  }
  p.traverse(o2 => { if (o2.isMesh) o2.castShadow = o > 0.5; });
}
// the ground shadows follow what is solid: the wide one with the closed cabinet, the contact one with the base pan
function stepShadows() {
  const cab = partById('louvers').userData.op, pan = partById('basePan').userData.op;
  wideShadow.material.opacity = 0.85 * THREE.MathUtils.clamp((cab - 0.2) / 0.8, 0, 1);
  contactShadow.material.opacity = 0.55 * THREE.MathUtils.clamp((pan - 0.1) / 0.9, 0, 1);
}
function stepFades(dt) {
  let moving = false;
  for (const p of parts) {
    const t = targetOp(p), o = p.userData.op;
    if (Math.abs(t - o) < 0.002) { if (o !== t) applyOp(p, t); continue; }
    applyOp(p, o + (t - o) * Math.min(1, dt / 70));
    moving = true;
  }
  stepShadows();
  if (fading && !moving) renderer.shadowMap.needsUpdate = true;   // the shadow map follows what is solid now
  fading = moving;
  return moving;
}
function setPicked(p) {
  picked = p;
  nameEl.textContent = p ? p.name : DEFAULT_NAME;
  fading = true; request();
}
const seeBtn = document.getElementById('see');
seeBtn.addEventListener('click', () => { seeThrough = !seeThrough; seeBtn.setAttribute('aria-pressed', seeThrough); setPicked(null); });
document.getElementById('reset').addEventListener('click', () => { controls.reset(); camera.position.copy(homePos()); controls.update(); request(); });

// finger-sized tap areas for small parts: a few points on each, checked on screen
for (const p of parts) if (p.userData.small) {
  p.updateMatrixWorld(true);
  const pts = [];
  p.traverse(o => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 48));
    for (let i = 0; i < a.count; i += step) pts.push(V3(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(o.matrixWorld));
  });
  p.userData.tapPts = pts;
}
const TAP_R = 24;   // CSS pixels: about a fingertip's half-width
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), tmp = new THREE.Vector3();
const partOf = o => { while (o && !o.userData.part) o = o.parent; return o; };
function pickAt(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(parts, true);
  let hit = null, hitD = Infinity, coilHit = null;
  for (const h of hits) {
    const p = partOf(h.object);
    if (!p) continue;
    if (!picked && seeThrough && p.userData.glass) {
      if (p.userData.seeTap && !coilHit) coilHit = { p, d: h.distance };   // the faded coil: taken if nothing solid is behind it
      continue;
    }
    if (picked && p !== picked && p.userData.op < 0.5 && hits.some(h2 => partOf(h2.object) === picked)) continue;
    hit = p; hitD = h.distance; break;
  }
  if (!hit && coilHit) ({ p: hit, d: hitD } = coilHit);
  if (!hit && seeThrough && !picked && hits.length) { hit = partOf(hits[0].object); hitD = hits[0].distance; }
  // a small part within a fingertip of the tap wins, unless something solid is clearly in front of it;
  // the nearest one on screen that is not hidden that way
  const near = [];
  for (const p of parts) {
    if (!p.userData.small || p === hit) continue;
    let bd = TAP_R, bz = 0;
    for (const w of p.userData.tapPts) {
      tmp.copy(w).project(camera);
      if (tmp.z > 1 || tmp.z < -1) continue;
      const d = Math.hypot((tmp.x + 1) / 2 * r.width + r.left - cx, (1 - tmp.y) / 2 * r.height + r.top - cy);
      if (d < bd) { bd = d; bz = w.distanceTo(camera.position); }
    }
    if (bd < TAP_R) near.push({ p, d: bd, z: bz });
  }
  const solidInFront = z => hit && !hit.userData.small && hit.userData.op >= 0.5 && !(seeThrough && hit.userData.glass) && hitD < z - 2;
  const best = near.sort((a, b) => a.d - b.d).find(c => !solidInFront(c.z));
  if (best && (!hit || !hit.userData.small)) hit = best.p;   // a direct hit on a small part stands
  return hit;
}
// a tap (not a drag) picks the part under the finger
let down = null, touches = 0;
renderer.domElement.addEventListener('pointerdown', e => { touches++; down = touches === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
renderer.domElement.addEventListener('pointercancel', () => { touches = Math.max(0, touches - 1); down = null; });
renderer.domElement.addEventListener('pointerup', e => {
  touches = Math.max(0, touches - 1);
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 500) { down = null; return; }
  down = null;
  const hit = pickAt(e.clientX, e.clientY);
  setPicked(hit && hit !== picked ? hit : null);
});

// =====================================================================================================
// drawing only when something moves; the corner readout shows where the load time went
// =====================================================================================================
const hud = document.getElementById('hud');
const sec = ms => (ms / 1000).toFixed(2);
let spinUntil = 0, scheduled = false, last = 0, frames = [], idleTimer = 0, firstShown = 0, compileMs = 0;
let tris = 0;
scene.traverse(o => { if (o.isMesh && o.geometry.index) tris += o.geometry.index.count / 3; });
const loadText = () => `Load ${sec(firstShown)} s\ndownload ${sec(T_MODULE)} · build ${sec(T_BUILT - T_MODULE)} · first draw ${sec(firstShown - T_BUILT)}`;
function request() { if (!scheduled) { scheduled = true; requestAnimationFrame(frame); } }
controls.addEventListener('change', request);
function frame(now) {
  scheduled = false;
  const dt = last ? Math.min(100, now - last) : 16;
  last = now;
  controls.update();
  const fadingNow = stepFades(dt);
  renderer.render(scene, camera);
  frames.push(now); while (frames.length && now - frames[0] > 1000) frames.shift();
  if (firstShown) hud.textContent = `${loadText()}\n${frames.length > 2 ? frames.length + ' fps' : '…'} · ${Math.round(tris / 100) / 10}k triangles`;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { frames = []; last = 0; if (firstShown) hud.textContent = `${loadText()}\nidle, not drawing · ${Math.round(tris / 100) / 10}k triangles`; }, 400);
  if (fadingNow || spinUntil > now) { if (spinUntil > now) { spinAz(dt); } request(); }
}
new ResizeObserver(() => {
  renderer.setSize(host.clientWidth, host.clientHeight);
  camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix();
  request();
}).observe(host);

// first draw: compile every shader first (in parallel where the browser can), draw, and stop the clock
// when that frame is on screen
renderer.shadowMap.needsUpdate = true;
stepShadows();
const tc = performance.now();
await renderer.compileAsync(scene, camera);
compileMs = performance.now() - tc;
renderer.render(scene, camera);
requestAnimationFrame(() => {
  firstShown = performance.now();
  document.getElementById('msg')?.remove();
  hud.textContent = `${loadText()}\nidle, not drawing · ${Math.round(tris / 100) / 10}k triangles`;
  setTimeout(warmUp, 300);
});

// after the first draw, quietly compile the see-through versions of the shaders, so the first fade doesn't stutter
async function warmUp() {
  const all = [...new Set(parts.flatMap(p => p.userData.mats))];
  const was = all.map(m => m.transparent);
  all.forEach(m => { m.transparent = true; m.needsUpdate = true; });
  const t = performance.now();
  await renderer.compileAsync(scene, camera);
  all.forEach((m, i) => { if (m.transparent !== was[i]) { m.transparent = was[i]; m.needsUpdate = true; } });
  window.__model.warmUpMs = Math.round(performance.now() - t);
}

// test hook: spin the camera for a while, to read the frame rate
const spinAz = dt => { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(V3(0, 1, 0), dt * 0.0012); camera.position.copy(controls.target).add(off); };

// for the test report
const res = performance.getEntriesByType('resource').filter(r => r.name.endsWith('.js'));
window.__model = {
  sheet: SHEET, parts: parts.map(p => p.name), objects: parts, triangles: Math.round(tris),
  timing: {
    downloadMs: Math.round(T_MODULE), lastScriptMs: Math.round(Math.max(...res.map(r => r.responseEnd))),
    envMs: Math.round(T_ENV - T_MODULE), buildMs: Math.round(T_BUILT - T_MODULE), compileMs: Math.round(compileMs),
    get firstDrawMs() { return Math.round(firstShown - T_BUILT); }, get totalMs() { return Math.round(firstShown); }
  },
  get programs() { return renderer.info.programs.length; }, renderer, pickAt, layout: L, body, camera, controls,
  spin(ms) { return new Promise(done => { frames = []; spinUntil = performance.now() + ms; request(); setTimeout(() => done(frames.length), ms); }); }
};
