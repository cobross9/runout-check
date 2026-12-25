// The Blender pieces: loads them and puts them in the world. Every mesh in a piece says itself which part it is (part, name, kind, unit), what it
// is made of (surface) and how a door slides aside (away).
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/libs/meshopt_decoder.module.js';
import { Thing } from './things.js';

const HOME = new URL('../models/', import.meta.url).href, kept = {}; let list;
/* the files' pictures as plain images: the kind the loader would take (ImageBitmap) comes back black in Safari when the iPad has taken the graphics away for a while */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(p => { p.textureLoader = new THREE.TextureLoader(); return { name: 'pictures' }; });

/** Loads one piece, once. */
export function piece(name) {
  return kept[name] ||= (async () => {
    list ||= fetch(HOME + 'list.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('models/list.json: ' + r.status); return r.json(); });
    const file = (await list)[name]; if (!file) throw new Error('no piece called ' + name);
    const g = (await loader.loadAsync(HOME + file)).scene; g.updateMatrixWorld(true); const out = [];
    g.traverse(o => { if (o.isMesh) { ready(o); out.push(o); } });
    return out;
  })();
}

/** Puts the file's numbers back the way the page wants them: the tint and light by their own name, the surface's place in inches. */
function ready(o) {
  const g = o.geometry, d = o.userData;
  if (g.attributes.color) { g.setAttribute('aTint', g.attributes.color); g.deleteAttribute('color'); }
  if (g.attributes.uv && d.uv) { const a = g.attributes.uv, [u, v, du, dv] = d.uv, f = new Float32Array(a.count * 2), label = !!o.material.map; for (let i = 0; i < a.count; i++) { f[i * 2] = u + a.getX(i) * du; const y = v + a.getY(i) * dv; f[i * 2 + 1] = label ? 1 - y : y; } g.setAttribute('uv', new THREE.BufferAttribute(f, 2)); }
  if (o.material.map) { d.picture = o.material.map; d.picture.anisotropy = 8; }
}

/**
 * Puts a piece in the world. at: where its own zero goes. turn: degrees about Z (-90 = lying with its air to the right). pose: which of the hanging
 * things to show ('right', 'left' or 'stand'). core: these are the insides, solid when the cabinet is seen through. name(part, name): another name for a part, if wanted.
 */
export function place(world, objects, { at = [0, 0, 0], turn = 0, pose = turn === 0 ? 'stand' : turn < 0 ? 'right' : 'left', rename = null, skip = null, core = false } = {}) {
  const M = new THREE.Matrix4().makeRotationZ(turn * Math.PI / 180).setPosition(...at), fresh = {};
  for (const o of objects) {
    const d = o.userData; if (d.pose && d.pose !== pose || skip && skip(d)) continue;
    let t = world.by[d.part] || fresh[d.part];
    if (!t) { const like = d.pick ? objects.find(q => !q.userData.pick && q.userData.part === d.part)?.userData || d : d; t = fresh[d.part] = new Thing({ id: d.part, name: (rename && rename(d.part)) ?? like.name ?? '', kind: like.kind || 'rest', unit: like.unit || null, mark: like.mark || d.part }); }
    const m = new THREE.Mesh(d.used && !d.pick ? again(o.geometry) : o.geometry, o.material); d.used = true; Object.assign(m.userData, d); if (core) m.userData.core = true; m.applyMatrix4(M.clone().multiply(o.matrixWorld)); m.updateMatrixWorld();
    if (d.pick) { m.material = stand; t.pick(m); if (world.by[d.part]) world.picks.add(m); } else t.add(m);
    if (d.away) t.group.userData.away = new THREE.Vector3(...d.away).applyMatrix4(new THREE.Matrix4().makeRotationZ(turn * Math.PI / 180)).toArray();
  }
  for (const t of Object.values(fresh)) world.add(t);
  return world;
}
/** The same shape once more, in another place: it shares everything but the light that falls on it. */
function again(g) { const h = new THREE.BufferGeometry(); h.setIndex(g.index); for (const [k, a] of Object.entries(g.attributes)) if (k !== 'aSoft') h.setAttribute(k, a); return h; }
const stand = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
