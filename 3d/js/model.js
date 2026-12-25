// What is in the picture: the made-up job's numbers first, then the Blender pieces and what the page builds itself, each in its place.
import { loadApp } from './record.js';
import { house } from './houses.js';
import { layout } from './layout.js';
import { piece, place } from './kit.js';
import { Thing } from './things.js';
import { blockHouse } from './blocks.js';
import { framing } from './live/framing.js';
import { insulation } from './live/insulation.js';
import { plenums } from './live/plenums.js';
import { flex } from './live/flex.js';
import { seal } from './live/seal.js';

const PIECES = ['furnace-80', 'furnace-80-fire', 'furnace-80-air', 'coil-cased-a', 'coil-txv', 'transition', 'vent-4', 'pan-aux', 'feet', 'straps'];
const NAMES = { unit: 'Furnace', coil: 'Evaporator coil' };
const PAINT = '#bfc1c0';             // the app's light gray as real enamel: the #e4e5e3 of its flat drawings is the color of a brightly lit face
let app = null;

/** Fills the world. id: 'unit' = the furnace with its coil on a piece of the Houston attic's floor; else a made-up house, in plain blocks for now. */
export async function build(world, id) {
  const waiting = id === 'unit' ? PIECES.map(piece) : [];          // the shapes load while the numbers are worked out
  waiting.forEach(p => p.catch(() => {}));                         // a failure is told below, once
  app ||= await loadApp(new URL('../../', import.meta.url).href);
  const S = app.set(house(app, id === 'unit' ? 'attic' : id)), L = layout(app); app.setLengths(L.len);
  if (id === 'unit') { S.bStat = {}; unitPicture(world, displayPiece(L), await Promise.all(waiting)); } else blockHouse(world, L, app);
  world.finish();
  return { id, app, S, L };
}

/** The furnace and coil as a display model: the two plenums are cut off straight, and only the near duct is there. */
function displayPiece(L) {
  const k = L.air === 'right' ? 1 : -1, b = L.boxes, cut = (box, end, keep) => { const [x0, x1] = box.x; return { ...box, x: end * k > 0 ? [x0, x0 + keep] : [x1 - keep, x1] }; };
  const ret = cut(b.ret, -1, 12), plenum = cut(b.plenum, 1, 24), free = box => box === ret ? (k > 0 ? ret.x[0] : ret.x[1]) : (k > 0 ? plenum.x[1] : plenum.x[0]);
  /* the return's strap 2.5 inches in from its cut, the supply's 5 inches from the coil, clear of the duct's collar; the coil's an inch nearer the furnace than the app has it, clear of the door screws and the lettering; the wood they go up to is close above, so that the picture stays low */
  const straps = L.straps.map(s => {
    const box = { ret, plenum }[s.on], x = box === ret ? free(ret) + k * 2.5 : box ? (k > 0 ? plenum.x[0] : plenum.x[1]) + k * 5 : s.x - k, up = Math.min(s.y[1], (box || b.coil).y[1] + 14);
    return { ...s, x, y: [s.y[0], up], wood: { x: [x - .75, x + .75], y: [up, up + 3.5], z: [s.z[0] - 6.5, s.z[1] + 6.5] } };
  });
  const x = [Math.min(ret.x[0], plenum.x[0]), Math.max(ret.x[1], plenum.x[1])];
  return { ...L, cut: true, boxes: { ...b, ret, plenum }, straps, ducts: { r4: L.ducts.r4 }, piece: { x: [x[0] - 40, x[1] + 40], z: [-44, 100] } };        // big enough for a real field of insulation round the deck
}

function unitPicture(world, L, got) {
  const P = Object.fromEntries(PIECES.map((n, i) => [n, got[i]])), rename = part => NAMES[part], { x, z } = L.piece;
  world.job = PAINT; world.edge = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2, (x[1] - x[0]) / 2, (z[1] - z[0]) / 2]; world.frame = t => t.id !== 'floor';      // the first view goes by the equipment, not by the floor
  for (const n of ['furnace-80', 'furnace-80-fire', 'furnace-80-air']) place(world, P[n], { ...L.unitAt, rename, core: n !== 'furnace-80' });
  for (const n of ['coil-cased-a', 'coil-txv']) place(world, P[n], { ...L.coilAt, rename, core: n !== 'coil-cased-a' });
  if (L.transAt) place(world, P.transition, L.transAt);
  place(world, P['vent-4'], { at: L.vent.path[0], pose: 'right' });
  const pan = L.boxes.pan; place(world, P['pan-aux'], { at: [(pan.x[0] + pan.x[1]) / 2, pan.y[0], (pan.z[0] + pan.z[1]) / 2], pose: 'right' });
  { const m = (pan.x[0] + pan.x[1]) / 2, z = (pan.z[0] + pan.z[1]) / 2, c = L.boxes.coil; world.low = [[m - 15.9, m + 15.9, z - 15.9, z + 15.9], [...c.x, c.y[0], c.z[1]]]; }      // what the pan's floor mirrors
  for (const f of L.stand) place(world, P.feet, { at: [f.x, 0, (f.z[0] + f.z[1]) / 2], pose: 'right' });
  framing(world, L, app); insulation(world, L, app); plenums(world, L, app); flex(world, L, app, 'r4'); seal(world, L, app);
  for (const s of L.straps) {      // each strap belongs to the box it holds, so the boxes come first
    const c = s.on === 'coil' && world.by.coil, m = c ? c.meshes.length : 0, p = c ? c.picks.length : 0;
    place(world, P.straps, { at: [s.x, s.y[0], (s.z[0] + s.z[1]) / 2], pose: s.on });
    if (c) { const t = new Thing({ id: 'coilstrap', kind: 'rest', unit: 'coil' }); t.before = true; for (const x of c.meshes.splice(m)) t.add(x); for (const x of c.picks.splice(p)) t.pick(x); world.add(t); }      // the coil's own hangs across its doors: it goes when they do
  }
}
