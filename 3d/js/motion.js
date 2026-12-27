// Every number that moves goes by one rule: a touch only changes where it is going (to); its place (x) and its
// speed (v) carry on. So anything can be broken off or turned round at any moment, and nothing jumps or waits.
// The rule is a spring that does not overshoot, worked out exactly, so it is the same at any frame rate.

const all = [];
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let still = false; // the picture script and the tests set this: no motion at all

/** How quick each kind of motion is, per second. Bigger is quicker; about 5 divided by it is how long it takes. */
export const SPEED = { view: 11, flick: 5, door: 10, fade: 16, choices: 18, touch: 24 };

export class Num {
  /** x: where it starts. w: how quick (SPEED). eps: closer than this counts as there. letters: it only moves something that stands on the picture, such as a name. */
  constructor(x, w, eps, letters = false) { this.x = this.to = x; this.v = 0; this.w = w; this.eps = eps; this.letters = letters; all.push(this); }

  /** Moves on by h seconds. Tells whether it moved. */
  step(h) {
    const y = this.x - this.to;
    if (!y && !this.v) return false;
    if (still || (calm && calm.matches)) { this.x = this.to; this.v = 0; return true; }
    const w = this.w, b = this.v + w * y, e = Math.exp(-w * h);
    this.x = this.to + (y + b * h) * e;
    this.v = (this.v - w * b * h) * e;
    if (Math.abs(this.x - this.to) < this.eps && Math.abs(this.v) < this.eps * w) { this.x = this.to; this.v = 0; }
    return true;
  }

  /** There at once, and at rest. */
  set(x) { this.x = this.to = x; this.v = 0; }
}

/** Moves every number on by h seconds. 0: nothing moved; 1: only letters did, the picture under them stays as it is; 2: the picture changes. */
export function step(h) { let m = 0; for (const n of all) if (n.step(h) && m < 2) m = n.letters ? 1 : 2; return m; }

/** Puts every number where it is going, at once. */
export function settle() { for (const n of all) { n.x = n.to; n.v = 0; } }

/** True while anything still has to move. */
export const moving = () => all.some(n => n.x !== n.to || n.v);

/** No motion at all from now on (for pictures and tests). */
export function noMotion(on = true) { still = on; }

/** Takes a number out, when the thing it belongs to is gone. */
export function drop(n) { const i = all.indexOf(n); if (i >= 0) all.splice(i, 1); }

/** 0 to 1 with a soft start and end. */
export const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export const every = all;
