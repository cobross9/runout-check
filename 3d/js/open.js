// The tap flow: what is open, picked, see-through and marked, and where every number goes because of it. A touch only changes goals
// (js/motion.js), so any step can be broken off by the next. Marks live in the job's own S.bStat, in memory only: nothing is ever saved.
import { ease } from './motion.js';

const OUT = 9, UP = 1.2;             // inches a door comes toward the viewer, and rises, before it slides aside
const LATE = .09;                    // how much later the next door of the same unit starts

/** Are this unit's doors off? 'both' comes from the page's address only, for pictures. */
export const isOpen = (st, unit) => st.open === unit || st.open === 'both';

export class Flow {
  constructor() { this.st = { open: null, part: null, see: false, names: false }; this.hits = []; }

  /** Another house starts clean: nothing open, nothing picked, its own marks. */
  world(world, S) {
    this.all = world; this.S = S; S.bStat ||= {}; this.st.open = this.st.part = null;
    this.doors = Object.values(world.units).map(unit => {
      const L = unit.doors.map(door => { const away = door.group.userData.away || [40, 0, 0], c = door.box.isEmpty() ? [0, 0, 0] : door.box.min.toArray(); return { door, away, home: door.group.position.clone(), lead: away.reduce((s, a, k) => s + a * c[k], 0) / (Math.hypot(...away) || 1) }; });
      return { unit, L: L.sort((a, b) => b.lead - a.lead) };                 // the one farthest along goes first, so that no door runs into the next
    });
    this.apply();
  }

  /** A tap on a thing; null = beside everything. */
  tap(t) {
    const { st } = this; this.hits.push(t ? [t.unit || null, t.id, t.kind, !!t.name] : null);
    if (t?.unit && !isOpen(st, t.unit)) { st.open = t.unit; st.part = t.kind === 'in' ? t.id : null; }   // its unit opens; a part seen through the cabinet is picked in the same go
    else if (t?.kind === 'in') st.part = t.id;
    else if (t?.unit) st.part = null;                                        // a bare spot inside the open unit: only the part lets go
    else if (st.open) st.open = st.part = null;                              // beside the unit: everything goes back
    else st.part = t?.name ? t.id : null;                                    // nothing open: anything else shows its name
    this.apply();
  }
  /** Everything back at once. False when there was nothing to put back. */
  back() { const { st } = this; if (!st.open && !st.part) return false; st.open = st.part = null; this.apply(); return true; }
  see(on) { this.st.see = on; this.apply(); }

  get picked() { return this.st.part ? this.all.by[this.st.part] : null; }
  /** The three choices are for what sits inside a unit; anything else only has a name. */
  get choices() { return this.picked?.kind === 'in'; }

  /** Good, Needs attention or Missing for the picked part. Good takes the mark out again. */
  choose(v) {
    const t = this.picked; if (!this.choices) return;
    if (v === 'ok') delete this.S.bStat[t.mark]; else this.S.bStat[t.mark] = v;
    t.touch.set(.6); t.touch.to = 0; this.apply();
  }
  /** Read back from S.bStat every time. A cabinet can share its name there with a part inside (the coil), so it never shows a mark itself. */
  mark(t) { const v = t.kind === 'in' || t.kind === 'rest' ? this.S.bStat[t.mark] : ''; return v === 'attn' || v === 'missing' ? v : 'ok'; }
  /** What a closed unit has to tell about its inside. */
  alarm(unit) {
    if (isOpen(this.st, unit)) return null;
    const L = this.all.things.filter(t => t.kind === 'in' && t.unit === unit).map(t => this.mark(t)); return L.includes('missing') ? 'missing' : L.includes('attn') ? 'attn' : null;
  }

  /** Sends every number where it has to go now. */
  apply() {
    const { st, all, picked } = this; all.see.to = st.see ? 1 : 0;
    for (const id in all.units) all.units[id].open.to = isOpen(st, id) ? 1 : 0;
    for (const t of all.things) {
      const shell = t.kind === 'cabinet' || t.kind === 'door', beside = st.open && (!t.unit || !isOpen(st, t.unit)), m = this.mark(t);
      const k = picked ? (t === picked ? 0 : 1) : beside && t.id === 'vent' && st.open === 'coil' ? .72 : t.before && isOpen(st, t.unit) ? 1 : 0; t.fade.to = Math.max(t.faint || 0, st.see && (shell || t.before) ? .86 : 0, k); t.core.to = k;
      t.lit.to = t === picked ? 1 : 0; t.warn.to = m === 'attn' ? 1 : 0; t.ghost.to = m === 'missing' ? 1 : 0;
    }
  }

  /** A finger is down: what it is on lights up in the next picture. Beside everything, gently, the surroundings do. */
  touch(t) {
    const { st, all } = this, light = (L, v) => { for (const x of L) x.touch.set(v); };
    if (t?.kind === 'in' || t?.unit && isOpen(st, t.unit)) light([t], 1);
    else if (t?.unit) light(all.things.filter(x => x.unit === t.unit && x.kind !== 'in'), 1);
    else if (t?.name && !st.open) light([t], 1);
    else light(all.things.filter(x => x.kind === 'rest'), st.part ? 1 : .4);      // faded away they hardly show: then it takes more
  }
  off() { for (const t of this.all.things) t.touch.to = 0; }

  /** Puts the doors where they are now: off toward the viewer first, then aside; the way back is the same. Call it after look.pose(). */
  place() {
    for (const { unit, L } of this.doors) L.forEach(({ door, away, home }, i) => {
      const p = Math.max(0, Math.min(1, unit.open.x * (1 + LATE * (L.length - 1)) - LATE * i)), s = ease((p - .3) / .7), g = door.group;
      g.position.set(home.x + away[0] * s, home.y + away[1] * s + UP * ease((p - .1) / .4), home.z + away[2] * s + OUT * ease(p / .45)); g.updateMatrixWorld(true);
    });
  }
}
