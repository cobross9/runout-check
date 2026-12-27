// What is in the picture. A Thing is what can be tapped, faded, named and marked: one part, or one cabinet, or one door.
// A World is all of them together. Shapes, light, touch and names all meet here and nowhere else.
import * as THREE from 'three';
import { Num, SPEED, drop } from './motion.js';

export class Thing {
  /**
   * id     the app's own key ('unit', 'coil', 'r0', 'meter' ...) or, for a part the app has no key for, one of ours
   * name   the plain words shown when it is tapped; '' = it has no name and cannot be picked (screws, floor)
   * kind   'cabinet' | 'door' | 'in' (inside a cabinet) | 'rest' (everything else)
   * unit   'unit' or 'coil': what a cabinet, a door or an inside part belongs to; null for the rest
   * mark   the name its mark has in S.bStat, when that is not its id
   * faint  how far it is always faded: the finger goes through it (set after making it)
   */
  constructor({ id, name = '', kind = 'rest', unit = null, mark = id }) {
    Object.assign(this, { id, name, kind, unit, mark });
    this.group = new THREE.Group();       // everything of it that is drawn; doors move this
    this.meshes = [];                     // the drawn meshes, filled by add()
    this.picks = [];                      // light stand-in shapes for the finger, never drawn
    this.box = new THREE.Box3();          // round it, in the picture's own inches
    this.fade = new Num(0, SPEED.fade, .002);   // 0 solid, 1 almost gone: something else is picked, or see-through
    this.core = new Num(0, SPEED.fade, .002);   // the same for what a cabinet has inside (wires, the panel of the board): see-through leaves that solid
    this.touch = new Num(0, SPEED.touch, .004); // a finger is on it
    this.lit = new Num(0, SPEED.fade, .002);    // it is the picked one
    this.warn = new Num(0, SPEED.fade, .002);   // marked "needs attention"
    this.ghost = new Num(0, SPEED.fade, .002);  // marked "missing"
    this.solid = true;                    // set by the look: drawn solid, or faded
    this.hidden = false;                  // set by the look: too faint to draw
  }
  /** One drawn mesh. surface = a name from surfaces.js. */
  add(mesh, surface) { if (surface) mesh.userData.surface = surface; mesh.userData.thing = this; this.group.add(mesh); this.meshes.push(mesh); return mesh; }
  /** One stand-in shape for the finger (300 triangles at most). It must sit where the drawn part sits. */
  pick(mesh) { mesh.userData.thing = this; this.picks.push(mesh); return mesh; }
  numbers() { return [this.fade, this.core, this.touch, this.lit, this.warn, this.ghost]; }
}

export class World {
  constructor() {
    this.things = []; this.by = {};
    this.units = {};                      // 'unit', 'coil': { id, name, open: Num (0 doors on, 1 off), box, doors: [], cabinet }
    this.group = new THREE.Group();       // all that is drawn
    this.picks = new THREE.Group();       // all stand-in shapes; never drawn
    this.job = null;                      // the job's cabinet color, '#rrggbb'
    this.frame = null;                    // which things the first view has to show: a function, null = all of them
    this.edge = null;                     // where the piece of floor fades into the page: middle x, middle z, half width, half depth
    this.see = new Num(0, SPEED.fade, .002);   // see-through: 0 off, 1 on. js/open.js sets where it goes; the light reads it
  }
  /** A unit that opens. */
  unit(id, name) { return this.units[id] || (this.units[id] = { id, name, open: new Num(0, SPEED.door, .0005), box: new THREE.Box3(), doors: [], cabinet: null }); }
  add(t) {
    if (this.by[t.id]) throw new Error('two things called ' + t.id);
    this.things.push(t); this.by[t.id] = t; this.group.add(t.group);
    for (const p of t.picks) this.picks.add(p);
    if (t.unit) { const u = this.unit(t.unit, ''); if (t.kind === 'door') u.doors.push(t); if (t.kind === 'cabinet') { u.cabinet = t; u.name = t.name; } }
    return t;
  }
  /** Call once everything is in and in its place: works out the boxes. */
  finish() {
    this.group.updateMatrixWorld(true); this.picks.updateMatrixWorld(true);
    for (const t of this.things) { t.box.makeEmpty(); for (const m of t.picks.length ? t.picks : t.meshes) if (!m.userData.loose) t.box.expandByObject(m, true);   // loose: a strap's free stretch, not part of the box it holds
    }
    for (const u of Object.values(this.units)) if (u.cabinet) u.box.copy(u.cabinet.box);
    return this;
  }
  /** Lets go of everything, for another house. */
  empty() {
    for (const t of this.things) { t.numbers().forEach(drop); t.wool?.dispose(); for (const m of [...t.meshes, ...t.picks]) m.geometry.dispose(); for (const { userData: d } of t.meshes) { for (const p of Object.values(d.dress?.pictures || {})) p.dispose(); if (!d.dress) d.picture?.dispose(); } }
    for (const u of Object.values(this.units)) drop(u.open);
    this.group.clear(); this.picks.clear(); this.things.length = 0; this.by = {}; this.units = {};
  }
}
