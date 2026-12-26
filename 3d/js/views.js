// Fixed views, so that pictures of the same thing can be compared from one round to the next. Only the address option ?view= uses them.
import * as THREE from 'three';

/* From across the room: which way the eye stands (degrees round and up) and what it looks at. The distance is worked out so that it all fits. */
const ROOM = {
  corner: [30, 14, 'all'], corner2: [-32, 14, 'all'], front: [0, 7, 'all'], back: [180, 16, 'all'], top: [0, 72, 'all'],
  unit: [24, 12, 'unit'], unit2: [-28, 12, 'unit'], unitfront: [0, 6, 'unit'], coil: [24, 12, 'coil'], coil2: [-28, 12, 'coil'], coilfront: [0, 6, 'coil'],
};
export const VIEWS = Object.keys(ROOM);

/** Where the eye goes for a view: { at, from, fov } in the page's inches. aspect = the picture's width by its height. Also 'x,y,z,x,y,z' = from, at. */
export function viewFor(name, world, aspect = innerWidth / innerHeight, fov = 30) {
  const n = name.split(',').map(Number); if (n.length === 6 && n.every(isFinite)) return { from: n.slice(0, 3), at: n.slice(3), fov };
  const r = ROOM[name]; if (!r) throw new Error('no view called ' + name);
  const box = new THREE.Box3(); if (r[2] === 'all') { for (const t of world.things) if (t.id !== 'floor') box.union(t.box); } else box.copy(world.units[r[2]].box);
  const at = box.getCenter(new THREE.Vector3()), a = r[0] * Math.PI / 180, e = r[1] * Math.PI / 180, way = new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
  const right = new THREE.Vector3(0, 1, 0).cross(way).normalize(), up = way.clone().cross(right), p = new THREE.Vector3(), k = Math.tan(fov * Math.PI / 360) * .92; let d = 0;
  for (let i = 0; i < 8; i++) { p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(at); d = Math.max(d, p.dot(way) + Math.max(Math.abs(p.dot(right)) / (k * aspect), Math.abs(p.dot(up)) / k)); }
  return { at: at.toArray(), from: at.clone().addScaledVector(way, d).toArray(), fov };
}
