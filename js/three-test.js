/* 3D look test: one Lennox EL16XC1-048 condenser, built in code from its parts.
   Not part of the app. Units: 1 = one inch. Y is up.

   Printed sizes come from Lennox Product Specifications Bulletin 210833 (EL16XC1, June 2023):
   - Dimensions - Unit (page 10): A height 39, B width 30-1/2, C depth 35; large-base foot layout
     D 13-7/8, E 7-3/4, F 3-1/4, G 27-1/8, H 3-5/8, J 4-1/2, K 20-5/8; valve heights 4-1/4 and 4-3/4;
     the 1 and 2 inch marks at the base.
   - Specifications (page 8), EL16XC1-048: fan 22 in, 4 blades, 1/4 hp, 825 rpm; coil 2 rows,
     5/16 in tubes, 22 fins per inch, aluminum tube; liquid 3/8, suction 7/8 sweat.
   The cabinet outline is traced from the bulletin's top view and stretched to exactly C x B.
   Inside part sizes are scaled from Lennox's EL16XC1 cutaway picture (the user chose this).
   Anything not printed is marked "scaled" or "drawn"; see the unverified list in the report. */
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/OrbitControls.js';

// ---------- printed dimensions (Bulletin 210833) ----------
const A = 39, B = 30.5, C = 35;                 // height, width, depth
const BASE = { D: 13.875, E: 7.75, F: 3.25, G: 27.125, H: 3.625, J: 4.5, K: 20.625 };
const FOOT_H = 1, PAN_TOP = 2;                  // the 1 (25) and 2 (51) marks on the end view, as read
const LIQ_Y = 4.25, SUC_Y = 4.75;               // valve heights above the ground (side view)
const FAN_D = 22, FAN_BLADES = 4, FAN_RPM = 825;
const COIL_ROWS = 2, TUBE_OD = 5 / 16;
const LIQ_OD = 3 / 8, SUC_OD = 7 / 8;

// ---------- scaled from Lennox's drawings / cutaway (not printed) ----------
const CAP_T = 1.0;                              // top panel thickness incl. lip
const BODY_INSET = 0.5;                         // panels sit inside the top panel's lip
const COIL_Y0 = 4, COIL_Y1 = 31;                // coil height scaled from the cutaway (27 in); fits outer face area 21.00 sq ft
const COIL_OUT = 1.0, COIL_IN = 2.6;            // coil faces, inches in from the panels
const GRILLE_C = [19.1, 14.9];                  // grille centre on the top view (from the left / top edges)
const GRILLE_R = 11.6, GRILLE_HUB = 2.8;        // ring and centre-plate radii from the top view
const SVC_A = [24.2, 30.4], SVC_B = [34.3, 22.7]; // ends of the service corner (dashed area on the top view)

const PAINT = 0xa9a59c;                         // warm grey, matched by eye to Lennox's product photo
const t0 = performance.now();

// ---------- renderer, scene, camera ----------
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
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
  const pos = sky.geometry.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / 100;                   // -1 ground .. 1 sky
    const c = new THREE.Color().lerpColors(new THREE.Color(0x5d6266), new THREE.Color(0xf4f6f8), THREE.MathUtils.smoothstep(h, -0.25, 0.6));
    col.push(c.r, c.g, c.b);
  }
  sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(sky);
  const panel = (w, h, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(80, 40, 60, 70, 40, 3.2); panel(60, 30, -70, 50, -20, 1.6); panel(50, 50, 0, 90, -60, 1.2);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.04).texture;
  pm.dispose();
}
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

// ---------- small helpers ----------
const V2 = (x, z) => new THREE.Vector2(x, z);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = ANISO;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// a normal map from a height array (w x h, 0..1), for stamped sheet-metal detail
function normalTex(hgt, w, h, strength) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
  const H = (x, y) => hgt[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const n = new THREE.Vector3(-dx, dy, 1).normalize(), i = (y * w + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.y * 0.5 + 0.5) * 255; img.data[i + 2] = (n.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, false);
}
// join geometries that share one material into one (fewer draw calls)
function merge(list) {
  const out = new THREE.BufferGeometry(), names = ['position', 'normal', 'uv'];
  const arr = { position: [], normal: [], uv: [] }, idx = [];
  let base = 0;
  for (let g of list) {
    if (!g.index) g = g.toNonIndexed(), g.setIndex([...Array(g.attributes.position.count).keys()]);
    for (const n of names) { const a = g.attributes[n]; if (a) arr[n].push(...a.array); else if (n === 'uv') arr.uv.push(...new Array(g.attributes.position.count * 2).fill(0)); }
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(arr.position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(arr.normal, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(arr.uv, 2));
  out.setIndex(idx);
  return out;
}
const placed = (g, m) => { g.applyMatrix4(m); return g; };
const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

// ---------- the cabinet outline (top view, traced, then stretched to exactly C x B) ----------
// top-view frame: x across the depth C (0..35), y down the page across the width B (0..30.5)
const TRACE = [[0.3, 6], [1.2, 3.6], [3, 2.4], [8, 1.8], [14, 1.2], [20, 0.7], [26, 0.3], [30.5, 0.15], [33, 0.9], [34.5, 3], [35, 8], [35, 15],
  [34.7, 21], [34, 25.5], [32.8, 28.8], [30.2, 30.3], [24, 30.5], [17, 30.1], [10, 29.2], [5, 28.2], [2, 26.8], [0.5, 24.5], [0, 18], [0, 11]];
const N = 220;
const outline = (() => {
  const curve = new THREE.CatmullRomCurve3(TRACE.map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal');
  const pts = curve.getSpacedPoints(N).slice(0, N).map(p => V2(p.x, p.z));
  const bb = new THREE.Box2().setFromPoints(pts), s = bb.getSize(V2());
  return pts.map(p => V2((p.x - bb.min.x) / s.x * C - C / 2, (p.y - bb.min.y) / s.y * B - B / 2)); // centred, in world X / Z
})();
const toWorld = ([x, y]) => V2(x - C / 2, y - B / 2);
// inward offset of a closed loop
function offset(pts, d) {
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
const body = offset(outline, BODY_INSET);
const svcA = nearest(body, toWorld(SVC_A)), svcB = nearest(body, toWorld(SVC_B));
// walk the loop from i to j (inclusive) in the direction that does not pass through the other end
const walk = (i, j) => { const r = []; for (let k = i; ; k = (k + 1) % N) { r.push(k); if (k === j) break; } return r; };
const svcRun = walk(svcA, svcB).length < N / 2 ? walk(svcA, svcB) : walk(svcB, svcA);
const coilRun = svcRun[0] === svcA ? walk(svcB, svcA) : walk(svcA, svcB);
const centroid = body.reduce((a, p) => a.add(p), V2()).multiplyScalar(1 / N);
const outwardAt = (pts, i) => {
  const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], t = V2(b.x - a.x, b.y - a.y).normalize();
  let n = V2(-t.y, t.x); if (n.dot(V2(pts[i].x - centroid.x, pts[i].y - centroid.y)) < 0) n.negate(); return n;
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
const runLength = (pts, run) => run.reduce((s, k, j) => (j ? s + pts[k].distanceTo(pts[run[j - 1]]) : 0), 0);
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
const shapeOf = (pts, flipZ = true) => new THREE.Shape(pts.map(p => V2(p.x, flipZ ? -p.y : p.y)));

// ---------- textures, all drawn in code ----------
// louvered panel: one column 5.2 in wide, 5 slits per tile (about 1 in apart)
const LOUVER = (() => {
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
// coil face: fin edges (drawn coarser than the real 22 per inch so they don't shimmer) and the tube rows
const FINS = (() => {
  const w = 64, h = 64, cc = canvas(w, h), c = cc.getContext('2d'), hg = new Float32Array(w * h);
  c.fillStyle = '#b9bec2'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(70,76,82,.55)'; c.fillRect(x, 0, 2, h); for (let y = 0; y < h; y++) hg[y * w + x] = 1; }
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  return { map: tex(cc, true), normal: normalTex(hg, w, h, 1.5) };
})();
// soft ground shadow from the footprint
const SHADOW = (() => {
  const S = 256, k = S / 60, cc = canvas(S, S), c = cc.getContext('2d');
  c.translate(S / 2, S / 2);
  c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 26; c.shadowOffsetX = 2000;
  c.fillStyle = '#000'; c.beginPath();
  outline.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, p.x * k * 1.02 - 2000, p.y * k * 1.02));
  c.fill();
  const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

// ---------- materials ----------
const mat = {
  paint: () => new THREE.MeshStandardMaterial({ color: PAINT, roughness: 0.5, metalness: 0.12, envMapIntensity: 0.8 }),
  louver: () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: LOUVER.map, alphaMap: LOUVER.alpha, normalMap: LOUVER.normal,
    alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.12, envMapIntensity: 0.8 }),
  zinc: () => new THREE.MeshStandardMaterial({ color: 0xa4a9ad, roughness: 0.42, metalness: 0.75 }),
  hdpe: () => new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.8, metalness: 0 }),
  fins: () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: FINS.map, normalMap: FINS.normal, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.32, metalness: 0.9 }),
  pvc: () => new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55, metalness: 0.1 }),
  copper: () => new THREE.MeshStandardMaterial({ color: 0xc27a4e, roughness: 0.3, metalness: 1 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xc9a046, roughness: 0.32, metalness: 1 }),
  steel: () => new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.35, metalness: 0.9 }),
  shell: () => new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.45, metalness: 0.35 }),
  motor: () => new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.5, metalness: 0.45 }),
  plastic: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0 }),
  rubber: () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, metalness: 0 })
};

// ---------- parts ----------
const root = new THREE.Group(); root.name = 'Lennox EL16XC1-048';
scene.add(root);
const parts = [];
function part(name, { glass = false } = {}) {
  const g = new THREE.Group(); g.name = name; g.userData = { part: true, glass, mats: [], op: 1 };
  parts.push(g); root.add(g);
  return g;
}
function add(p, geom, m, name) {
  const mesh = new THREE.Mesh(geom, m); mesh.name = name || p.name;
  mesh.castShadow = true; mesh.receiveShadow = true;
  if (!p.userData.mats.includes(m)) p.userData.mats.push(m);
  p.add(mesh); return mesh;
}

// Base pan: zinc-coated tray on four HDPE support feet (large base layout from the table)
{
  const p = part('Base pan');
  const pan = new THREE.ExtrudeGeometry(shapeOf(offset(outline, BODY_INSET + 0.1)), { depth: PAN_TOP - FOOT_H - 0.15, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 1, curveSegments: 1 });
  pan.rotateX(-Math.PI / 2); pan.translate(0, FOOT_H, 0);
  add(p, pan, mat.zinc(), 'Base pan');
  // foot centres measured from the base's left / bottom reference lines (top view frame), then into world
  const left = BODY_INSET, bottom = B - BODY_INSET;
  const fx0 = left + BASE.F, fx1 = fx0 + BASE.G;
  const feet = [[fx0, bottom - BASE.E, 0], [fx0, bottom - BASE.E - BASE.D, 0], [fx1, bottom - BASE.J, 1], [fx1, bottom - BASE.J - BASE.K, 1]];
  const footGeoms = [];
  for (const [x, y] of feet) {
    const c = toWorld([x, y]), dir = V2(centroid.x - c.x, centroid.y - c.y).normalize();   // the bone runs in toward the middle
    const far = V2(c.x + dir.x * 6.2, c.y + dir.y * 6.2), ang = Math.atan2(dir.y, dir.x);
    footGeoms.push(placed(new THREE.CylinderGeometry(1.05, 1.05, FOOT_H, 20), at(c.x, FOOT_H / 2, c.y)));
    footGeoms.push(placed(new THREE.CylinderGeometry(1.45, 1.45, FOOT_H, 24), at(far.x, FOOT_H / 2, far.y)));
    const web = new THREE.BoxGeometry(6.2, FOOT_H * 0.9, 1.3);
    web.rotateY(-ang); web.translate((c.x + far.x) / 2, FOOT_H * 0.45, (c.y + far.y) / 2);
    footGeoms.push(web);
  }
  add(p, merge(footGeoms), mat.hdpe(), 'Support feet');
}

// Cabinet panels with the louvered coil guard; the service corner is a plain panel with the valve opening
{
  const p = part('Cabinet panels with louvered coil guard', { glass: true });
  const lo = PAN_TOP + 1.2, hi = A - CAP_T - 1.0;
  const len = runLength(body, coilRun), cols = Math.round(len / 5.2);
  // columns run around the coil side; the bands above and below the louvers are plain
  add(p, strip(body, coilRun, lo, hi, { uPer: cols / len, vPer: 1 / 5.2, vOff: lo }), mat.louver(), 'Louvered coil guard');
  const plain = mat.paint(); plain.side = THREE.DoubleSide;
  add(p, merge([strip(body, coilRun, PAN_TOP - 0.3, lo), strip(body, coilRun, hi, A - CAP_T + 0.05)]), plain, 'Panel bands');
  // service corner: full height above the opening, sides beside it
  const n = svcRun.length, w0 = Math.round(n * 0.22), w1 = Math.round(n * 0.78), OPEN_TOP = 10.5;
  add(p, merge([
    strip(body, svcRun, OPEN_TOP, A - CAP_T + 0.05),
    strip(body, svcRun.slice(0, w0 + 1), PAN_TOP - 0.3, OPEN_TOP),
    strip(body, svcRun.slice(w1), PAN_TOP - 0.3, OPEN_TOP)
  ]), plain, 'Service corner panel');
  p.userData.window = { w0, w1, OPEN_TOP };
}

// Coil wrap: two-row aluminum coil around the louvered sides, with tube sheets and hairpin ends
{
  const p = part('Coil wrap', { glass: true });
  const outer = offset(body, COIL_OUT), inner = offset(body, COIL_IN), len = runLength(outer, coilRun);
  const fm = mat.fins();
  add(p, strip(outer, coilRun, COIL_Y0, COIL_Y1, { uPer: 1, vPer: 1 }), fm, 'Coil fins');
  add(p, strip(inner, coilRun, COIL_Y0, COIL_Y1, { uPer: 1, vPer: 1, inward: true }), fm, 'Coil fins (inside face)');
  add(p, merge([band(outer, inner, coilRun, COIL_Y1, true), band(outer, inner, coilRun, COIL_Y0, false)]), mat.alu(), 'Coil edges');
  // tube sheets and hairpin bends at both ends
  const sheets = [], ends = [coilRun[0], coilRun[coilRun.length - 1]];
  const bend = new THREE.TorusGeometry(0.5, TUBE_OD / 2, 6, 10, Math.PI);
  const tubes = Math.floor((COIL_Y1 - COIL_Y0 - 1) / 1.0);
  const pins = new THREE.InstancedMesh(bend, mat.alu(), ends.length * COIL_ROWS * Math.ceil(tubes / 2));
  pins.name = 'Hairpin bends'; pins.castShadow = true;
  let n = 0;
  ends.forEach((k, e) => {
    const nb = e === 0 ? coilRun[1] : coilRun[coilRun.length - 2];
    const t3 = new THREE.Vector3(outer[k].x - outer[nb].x, 0, outer[k].y - outer[nb].y).normalize();  // pointing out of the coil end
    const mid = V2((outer[k].x + inner[k].x) / 2, (outer[k].y + inner[k].y) / 2);
    const across = V2(inner[k].x - outer[k].x, inner[k].y - outer[k].y);
    const th = across.length();
    const sh = new THREE.BoxGeometry(0.12, COIL_Y1 - COIL_Y0 + 0.6, th + 0.5);
    sh.rotateY(-Math.atan2(across.y, across.x) + Math.PI / 2);
    sh.translate(mid.x + t3.x * 0.1, (COIL_Y0 + COIL_Y1) / 2, mid.y + t3.z * 0.1);
    sheets.push(sh);
    for (let r = 0; r < COIL_ROWS; r++) {
      const f = (r + 0.5) / COIL_ROWS, rx = outer[k].x + across.x * f, rz = outer[k].y + across.y * f;
      for (let i = e; i + 1 < tubes; i += 2) {
        const y = COIL_Y0 + 1 + i + 0.5;
        const up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(up, t3);
        const m = new THREE.Matrix4().makeBasis(up, t3, z).setPosition(rx + t3.x * 0.2, y, rz + t3.z * 0.2);
        pins.setMatrixAt(n++, m);
      }
    }
  });
  pins.count = n;
  p.add(pins); p.userData.mats.push(pins.material);
  add(p, merge(sheets), mat.zinc(), 'Tube sheets');
  p.userData.ends = ends.map(k => ({ out: outer[k], inn: inner[k] }));
}

// Top grille: painted top panel with the round opening, PVC-coated wire guard (rings + 6 spokes) and centre plate
const gc = toWorld(GRILLE_C);
{
  const p = part('Top grille', { glass: true });
  const sh = shapeOf(outline);
  const hole = new THREE.Path(); hole.absarc(gc.x, -gc.y, GRILLE_R + 0.3, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const cap = new THREE.ExtrudeGeometry(sh, { depth: CAP_T - 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2, curveSegments: 48 });
  cap.rotateX(-Math.PI / 2); cap.translate(0, A - CAP_T + 0.25, 0);
  add(p, cap, mat.paint(), 'Top panel');
  const yg = A - 0.35, wires = [];
  for (let r = GRILLE_HUB + 0.5; r <= GRILLE_R + 0.01; r += (GRILLE_R - GRILLE_HUB - 0.5) / 13) {
    const t = new THREE.TorusGeometry(r, 0.085, 5, Math.max(24, Math.round(r * 7))); t.rotateX(Math.PI / 2); t.translate(gc.x, yg, gc.y); wires.push(t);
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3, s = new THREE.CylinderGeometry(0.11, 0.11, GRILLE_R + 0.4 - GRILLE_HUB, 6);
    s.rotateZ(Math.PI / 2); s.translate((GRILLE_HUB + GRILLE_R + 0.4) / 2, 0, 0); s.rotateY(-a); s.translate(gc.x, yg - 0.16, gc.y); wires.push(s);
  }
  wires.push(placed(new THREE.CylinderGeometry(GRILLE_HUB, GRILLE_HUB, 0.12, 40), at(gc.x, yg - 0.1, gc.y)));
  add(p, merge(wires), mat.pvc(), 'Wire fan guard');
}

// Fan motor: hangs from the guard's centre plate, shaft down (size from the top view's centre plate and the cutaway)
const MOTOR_TOP = A + 0.6, MOTOR_H = 7.1, MOTOR_R = 2.75;
{
  const p = part('Fan motor');
  const yb = MOTOR_TOP - MOTOR_H;
  const shell = new THREE.CylinderGeometry(MOTOR_R, MOTOR_R, MOTOR_H - 1.6, 32); shell.translate(gc.x, yb + 0.8 + (MOTOR_H - 1.6) / 2, gc.y);
  const bellTop = new THREE.CylinderGeometry(MOTOR_R - 0.5, MOTOR_R, 0.8, 32); bellTop.translate(gc.x, MOTOR_TOP - 0.4, gc.y);
  const bellBot = new THREE.CylinderGeometry(MOTOR_R, MOTOR_R - 0.6, 0.8, 32); bellBot.translate(gc.x, yb + 0.4, gc.y);
  add(p, merge([shell, bellTop, bellBot]), mat.motor(), 'Motor body');
  const ribs = [];
  for (let i = 0; i < 4; i++) { const r = new THREE.TorusGeometry(MOTOR_R + 0.03, 0.06, 4, 32); r.rotateX(Math.PI / 2); r.translate(gc.x, yb + 1.8 + i * 1.2, gc.y); ribs.push(r); }
  ribs.push(placed(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 12), at(gc.x, yb - 1.0, gc.y)));
  add(p, merge(ribs), mat.steel(), 'Shaft and bands');
}

// Fan blade: 22 in, 4 swept, pitched aluminum blades on a steel hub
const FAN_Y = MOTOR_TOP - MOTOR_H - 1.6;
let fan;
{
  const p = part('Fan blade');
  fan = new THREE.Group(); fan.position.set(gc.x, FAN_Y, gc.y); p.add(fan);
  const R = FAN_D / 2, r0 = 2.0, NI = 14, NJ = 6, P = [], U = [], I = [];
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
  for (let b = 0; b < FAN_BLADES; b++) blades.push(one.clone().rotateY(b * Math.PI * 2 / FAN_BLADES));
  const bm = mat.alu(); bm.side = THREE.DoubleSide; bm.roughness = 0.38;
  const m = new THREE.Mesh(merge(blades), bm); m.name = 'Blades'; m.castShadow = true; m.receiveShadow = true;
  fan.add(m); p.userData.mats.push(bm);
  const hub = new THREE.Mesh(merge([new THREE.CylinderGeometry(2.1, 2.1, 0.7, 32), placed(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 16), at(0, 0.8, 0))]), mat.steel());
  hub.name = 'Hub'; hub.castShadow = true; fan.add(hub); p.userData.mats.push(hub.material);
}

// Compressor: scroll, black shell with domed ends on rubber-grommeted mounting feet (size scaled from the cutaway)
const COMP = { c: toWorld([21.5, 17.5]), r: 4.55, y0: PAN_TOP + 0.9, h: 15.3 };
{
  const p = part('Compressor');
  const { r, y0, h } = COMP, dome = 2.4, prof = [];
  prof.push(V2(0, 0));
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; prof.push(V2(Math.sin(a) * r * 0.98, dome * 0.55 * (1 - Math.cos(a)))); }
  prof.push(V2(r, dome * 0.55 + 0.2), V2(r, h - dome - 0.3), V2(r + 0.08, h - dome - 0.2), V2(r + 0.08, h - dome), V2(r, h - dome + 0.05));
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push(V2(Math.cos(a) * r, h - dome + Math.sin(a) * dome)); }
  const shell = new THREE.LatheGeometry(prof, 40); shell.translate(COMP.c.x, y0, COMP.c.y);
  add(p, shell, mat.shell(), 'Compressor shell');
  // mounting plate with three feet and grommets
  const feetG = [], grom = [];
  feetG.push(placed(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.25, 3), at(COMP.c.x, y0 - 0.1, COMP.c.y)));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6, x = COMP.c.x + Math.cos(a) * r * 1.02, z = COMP.c.y + Math.sin(a) * r * 1.02;
    grom.push(placed(new THREE.CylinderGeometry(0.6, 0.7, 0.8, 14), at(x, PAN_TOP + 0.4, z)));
  }
  add(p, merge(feetG), mat.steel(), 'Mounting plate');
  add(p, merge(grom), mat.rubber(), 'Rubber grommets');
  // terminal cover on the side, discharge stub on top, suction stub on the side
  const toSvc = V2(centroid.x - COMP.c.x, centroid.y - COMP.c.y).normalize().negate();
  const tb = new THREE.BoxGeometry(2.6, 2.2, 1.4); tb.rotateY(-Math.atan2(toSvc.y, toSvc.x) + Math.PI / 2);
  tb.translate(COMP.c.x + toSvc.x * (r + 0.4), y0 + h * 0.62, COMP.c.y + toSvc.y * (r + 0.4));
  add(p, tb, mat.plastic(0x2f3134), 'Terminal cover');
  p.userData.toSvc = toSvc;
}

// Control box (cover off so the parts inside show), contactor and run capacitor, in the service corner
const svcMid = svcRun[Math.round(svcRun.length / 2)];
const svcN = outwardAt(body, svcMid), svcT = V2(-svcN.y, svcN.x);
const svcP = (along, inn, y) => new THREE.Vector3(body[svcMid].x + svcT.x * along - svcN.x * inn, y, body[svcMid].y + svcT.y * along - svcN.y * inn);
const svcRot = -Math.atan2(svcN.y, svcN.x) + Math.PI / 2;   // turns a box so its +Z faces out of the corner
const BOX = { w: 7, h: 18, d: 3.5, y0: 12.5, inset: 2.6 };
{
  const p = part('Control box');
  const g = [], c = svcP(0, BOX.inset + BOX.d / 2, BOX.y0 + BOX.h / 2), t = 0.06;
  const sides = [[BOX.w, BOX.h, t, 0, 0, -BOX.d / 2], [t, BOX.h, BOX.d, -BOX.w / 2, 0, 0], [t, BOX.h, BOX.d, BOX.w / 2, 0, 0], [BOX.w, t, BOX.d, 0, BOX.h / 2, 0], [BOX.w, t, BOX.d, 0, -BOX.h / 2, 0]];
  for (const [w, h, d, x, y, z] of sides) g.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const m = new THREE.Matrix4().makeRotationY(svcRot).setPosition(c);
  add(p, merge(g).applyMatrix4(m), mat.zinc(), 'Control box');
}
const inBox = (x, y, z) => new THREE.Matrix4().makeRotationY(svcRot).setPosition(svcP(x, BOX.inset + BOX.d - z, BOX.y0 + y));
{
  // Contactor: single-pole style, light grey body, black coil housing, brass lug screws (scaled from the cutaway)
  const p = part('Contactor');
  const m = inBox(-1.2, 13.5, 0);
  add(p, new THREE.BoxGeometry(2.6, 2.1, 1.2).translate(0, 0, 0.6).applyMatrix4(m), mat.plastic(0xd9d7d0), 'Contactor body');
  add(p, new THREE.BoxGeometry(1.5, 1.2, 0.9).translate(0, 0, 1.55).applyMatrix4(m), mat.plastic(0x222222), 'Coil housing');
  const lugs = [];
  for (const x of [-0.85, 0.85]) for (const y of [-0.8, 0.8]) lugs.push(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12).rotateX(Math.PI / 2).translate(x, y, 1.3));
  add(p, merge(lugs).applyMatrix4(m), mat.brass(), 'Lug screws');
}
{
  // Run capacitor: round aluminum can, three terminals on top (scaled from the cutaway)
  const p = part('Run capacitor');
  const m = inBox(1.6, 6.5, 0);
  add(p, new THREE.CylinderGeometry(1.25, 1.25, 3.3, 32).translate(0, 0, 0).translate(0, 0, 1.45).applyMatrix4(m), mat.alu(), 'Capacitor can');
  add(p, new THREE.CylinderGeometry(1.1, 1.1, 0.25, 32).translate(0, 1.78, 1.45).applyMatrix4(m), mat.plastic(0x2a2a2a), 'Terminal top');
  const tm = [];
  for (let i = 0; i < 3; i++) tm.push(new THREE.BoxGeometry(0.3, 0.45, 0.06).translate((i - 1) * 0.6, 2.1, 1.45));
  add(p, merge(tm).applyMatrix4(m), mat.steel(), 'Terminals');
  add(p, new THREE.BoxGeometry(2.8, 0.5, 0.08).translate(0, -0.6, 0.06).applyMatrix4(m), mat.steel(), 'Mounting strap');
}

// Service valves: brass liquid (3/8) and suction (7/8) valves in the corner opening, with the copper lines inside
{
  const p = part('Service valves');
  const sizes = [{ y: SUC_Y, along: 1.6, od: SUC_OD, body: [1.7, 1.9, 1.7], key: 'suction' }, { y: LIQ_Y, along: -1.6, od: LIQ_OD, body: [1.2, 1.5, 1.2], key: 'liquid' }];
  const brass = [], caps = [], stubs = [];
  const ends = {};
  for (const v of sizes) {
    const c = svcP(v.along, 1.8, v.y), m = new THREE.Matrix4().makeRotationY(svcRot).setPosition(c);
    brass.push(new THREE.BoxGeometry(...v.body).applyMatrix4(m));
    brass.push(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 6).translate(0, v.body[1] / 2 + 0.35, 0).applyMatrix4(m));   // stem cap (hex)
    caps.push(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12).rotateZ(Math.PI / 2).translate(v.body[0] / 2 + 0.25, 0.2, 0).applyMatrix4(m)); // service port cap
    // sweat stub pointing out of the corner
    stubs.push(new THREE.CylinderGeometry(v.od / 2, v.od / 2, 2.2, 16).rotateX(Math.PI / 2).translate(0, 0, v.body[2] / 2 + 1.1).applyMatrix4(m));
    ends[v.key] = new THREE.Vector3(0, 0, -v.body[2] / 2).applyMatrix4(m);
  }
  brass.push(new THREE.BoxGeometry(5.6, 0.12, 2.2).applyMatrix4(new THREE.Matrix4().makeRotationY(svcRot).setPosition(svcP(0, 1.8, 3.2))));
  add(p, merge(brass), mat.brass(), 'Valve bodies');
  add(p, merge(caps), mat.plastic(0x2a2a2a), 'Port caps');
  // copper: suction valve to compressor, liquid valve to the coil, compressor discharge to the coil
  const coil = parts.find(q => q.name === 'Coil wrap').userData.ends;
  const cE = (e, y) => new THREE.Vector3((e.out.x + e.inn.x) / 2, y, (e.out.y + e.inn.y) / 2);
  const ts = parts.find(q => q.name === 'Compressor').userData.toSvc;
  const sucPort = new THREE.Vector3(COMP.c.x + ts.x * COMP.r * 0.7 + ts.y * COMP.r * 0.7, COMP.y0 + 6.5, COMP.c.y + ts.y * COMP.r * 0.7 - ts.x * COMP.r * 0.7);
  const top = new THREE.Vector3(COMP.c.x, COMP.y0 + COMP.h + 0.6, COMP.c.y);
  const tube = (pts, od) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 48, od / 2, 10);
  const nearEnd = (q) => coil.reduce((b, e) => (cE(e, 0).distanceTo(q) < cE(b, 0).distanceTo(q) ? e : b), coil[0]);
  const eS = ends.suction, eL = ends.liquid;
  const coilA = nearEnd(eL), coilB = coil.find(e => e !== coilA);
  stubs.push(tube([eS, eS.clone().lerp(sucPort, 0.35).setY(SUC_Y + 0.4), sucPort.clone().lerp(eS, 0.25).setY(sucPort.y - 1), sucPort], SUC_OD));
  const liqIn = cE(coilA, COIL_Y0 + 1.5);
  stubs.push(tube([eL, eL.clone().lerp(liqIn, 0.4).setY(LIQ_Y), liqIn.clone().setY(LIQ_Y + 0.8), liqIn], LIQ_OD));
  const disIn = cE(coilB, COIL_Y1 - 6);   // kept below the fan blade
  stubs.push(tube([top, top.clone().setY(top.y + 2), top.clone().lerp(disIn, 0.5).setY(disIn.y + 0.5), disIn], 0.5));
  add(p, merge(stubs), mat.copper(), 'Copper lines');
}

// ground and its soft shadow
{
  const g = new THREE.Mesh(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9ccce, roughness: 1, metalness: 0 }));
  g.name = 'Ground'; g.receiveShadow = false; scene.add(g);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, opacity: 0.85, depthWrite: false }));
  s.position.y = 0.02; s.name = 'Ground shadow'; scene.add(s);
}
// each part keeps its own materials, so it can fade on its own
for (const p of parts) p.userData.mats.forEach(m => { m.userData.base = { side: m.side }; });

// ---------- controls: one finger spins, two fingers pinch to zoom ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, A * 0.45, 0);
controls.enableDamping = true; controls.dampingFactor = 0.12;
controls.enablePan = false;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.minDistance = 35; controls.maxDistance = 240;
controls.maxPolarAngle = Math.PI * 0.495;
controls.update();
controls.saveState();

// ---------- fading: see-through and tap-a-part ----------
let seeThrough = false, picked = null;
const nameEl = document.getElementById('name'), DEFAULT_NAME = 'Lennox EL16XC1-048';
const targetOp = p => (picked ? (p === picked ? 1 : 0.1) : seeThrough && p.userData.glass ? 0.16 : 1);
let fading = false;
function applyOp(p, o) {
  p.userData.op = o;
  for (const m of p.userData.mats) {
    const tr = o < 0.999;
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }   // solid and see-through draw with different shaders
    m.opacity = o; m.depthWrite = !tr;
  }
  p.traverse(o2 => { if (o2.isMesh) o2.castShadow = p.userData.op > 0.5; });
}
function stepFades(dt) {
  let moving = false;
  for (const p of parts) {
    const t = targetOp(p), o = p.userData.op;
    if (Math.abs(t - o) < 0.002) { if (o !== t) applyOp(p, t); continue; }
    applyOp(p, o + (t - o) * Math.min(1, dt / 70));
    moving = true;
  }
  if (fading && !moving) renderer.shadowMap.needsUpdate = true;   // shadows follow what is solid now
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

// a tap (not a drag) picks the part under the finger
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null, touches = 0;
renderer.domElement.addEventListener('pointerdown', e => { touches++; down = touches === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
renderer.domElement.addEventListener('pointercancel', () => { touches = Math.max(0, touches - 1); down = null; });
renderer.domElement.addEventListener('pointerup', e => {
  touches = Math.max(0, touches - 1);
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 500) { down = null; return; }
  down = null;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(parts, true);
  const partOf = o => { while (o && !o.userData.part) o = o.parent; return o; };
  let hit = null;
  for (const h of hits) {
    const p = partOf(h.object);
    if (!p) continue;
    if (!picked && seeThrough && p.userData.glass) continue;     // see through the glass to what is inside
    if (picked && p !== picked && p.userData.op < 0.5 && hits.some(h2 => partOf(h2.object) === picked)) continue;
    hit = p; break;
  }
  if (!hit && seeThrough && !picked && hits.length) hit = partOf(hits[0].object);
  setPicked(hit && hit !== picked ? hit : null);
});

// ---------- drawing only when something moves ----------
const hud = document.getElementById('hud');
let loadMs = 0, scheduled = false, last = 0, frames = [], idleTimer = 0;
function request() { if (!scheduled) { scheduled = true; requestAnimationFrame(frame); } }
controls.addEventListener('change', request);
function frame(now) {
  scheduled = false;
  const dt = last ? Math.min(100, now - last) : 16;
  last = now;
  controls.update();
  const fadingNow = stepFades(dt);
  renderer.render(scene, camera);
  if (!loadMs) { loadMs = performance.now(); document.getElementById('msg').remove(); }
  frames.push(now); while (frames.length && now - frames[0] > 1000) frames.shift();
  hud.textContent = `Load ${(loadMs / 1000).toFixed(2)} s · ${frames.length > 2 ? frames.length + ' fps' : '…'}`;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { frames = []; last = 0; hud.textContent = `Load ${(loadMs / 1000).toFixed(2)} s · idle, not drawing`; }, 400);
  if (fadingNow) request();
}
new ResizeObserver(() => {
  renderer.setSize(host.clientWidth, host.clientHeight);
  camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix();
  request();
}).observe(host);
renderer.shadowMap.needsUpdate = true;
request();

// for the test report: how heavy the model is
let tris = 0;
scene.traverse(o => { if (o.isMesh && o.geometry.index) tris += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1); });
window.__model = { parts: parts.map(p => p.name), objects: parts, triangles: Math.round(tris), builtMs: Math.round(performance.now() - t0), rpm: FAN_RPM };
