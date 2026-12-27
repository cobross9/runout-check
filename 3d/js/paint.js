// The painter: hands the rows of js/runs.js to the graphics chip in as few words as it takes. three.js asks some thirty things about every shape before it draws it, each time anew.
// Here the numbers all shapes share go over once a picture, those of the surfaces once for good, and a run takes sixteen numbers and the word "draw".
// three.js still draws the full screen steps and the surroundings; both go on side by side, because the painter turns every switch through three's own list of them.
import * as THREE from 'three';
import { DEPTH, GRAINS, INK, LINES, LOTS, PAGE, PLACE, SEEN, corners, dots } from './dots.js';
import { FAINT, canBeFaint, faintCorners, faintDots } from './faint.js';
import { MANY } from './surfaces.js';
import { shine } from './shine.js';

const NUMBERS = ['position', 'normal', 'uv', 'aTint', 'aSoft', 'aRim', 'tile'], BLOCKS = ['Page', 'List', 'Lamp'];      // what a corner can have, and the blocks of numbers: each always in the same place
/* which picture lies in which of the chip's sixteen places: what all have first, so that it stays there from one surface to the next. A dress's own come from OWN on */
const PLACES = { uDirt: 0, uShine: 1, uLamps: 2, uSure: 3, uSureFar: 4, uSky: 5, uBumps: 6, uShines: 7, uColors: 8, uPicture: 8, uFoil: 9, ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['uRoom' + (i + 1), 9 + i])) }, OWN = 10;
const ROOM = Object.keys(PLACES).filter(n => n.startsWith('uRoom'));
/* how a step draws. cut: what its own picture cuts out. Partly covered points of the screen make that soft, and the canvas stays solid, or the page behind it would shine through at every rim while something moves */
const how = o => Object.assign(new THREE.Material(), o), CUT = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const HOW = {
  solid: how({}), solidCut: how(CUT), solidHair: how({ ...CUT, depthWrite: false }), place: how({ colorWrite: false }), placeCut: how({ ...CUT, colorWrite: false }), faded: how({ transparent: true }), behind: how({ transparent: true, colorWrite: false }),
  depth: how({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 4 }),      // straight back only: with a slope in it a label, or a staple, would show together with the sheet under it
  ink: how({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), casts: how({ side: THREE.BackSide }),
};

export class Painter {
  constructor(renderer, surfaces) {
    this.r = renderer; this.S = surfaces; this.shine = shine(); this.page = new Float32Array(32 + 4 * LOTS); this.now = new Float32Array(16); this.box = new THREE.Vector4(); this.again();
  }
  /** At the start, and after a graphics reset: nothing of it is on the chip. */
  again() { this.gl = this.r.getContext(); this.programs = new Map(); this.rows = new Map(); this.deeps = new Map(); this.blocks = null; this.listed = -1; }

  // ------------------------------------------------------------------------------------------------ programs
  /** A program is asked for here, and the chip's driver makes it on the side: all are asked for before the first one is needed. */
  program(name, vertex, fragment, dress = null, places = null) {
    let q = this.programs.get(name); if (q) return q; const { gl } = this, made = gl.createProgram(), part = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(made, s); return s; };
    q = { name, made, dress, places: places || { ...PLACES, ...Object.fromEntries(Object.keys(dress?.pictures || {}).map((n, i) => [n, OWN + i])) }, parts: [part(gl.VERTEX_SHADER, vertex()), part(gl.FRAGMENT_SHADER, fragment())], thing: null, ready: false, numbers: null, sent: new Float32Array(16).fill(NaN) };
    NUMBERS.forEach((n, i) => gl.bindAttribLocation(made, i, n)); gl.linkProgram(made); this.programs.set(name, q); return q;
  }
  /** Before its first use: did it come out well? And its blocks and pictures get their places. */
  open(q) {
    const { gl } = this; if (gl.isContextLost()) return;
    if (!gl.getProgramParameter(q.made, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(`the program ${q.name} did not come out: ${q.parts.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(q.made)}`); }      // asked twice: Safari may notice only at this question that the graphics are gone
    for (const s of q.parts) gl.deleteShader(s); q.parts = []; BLOCKS.forEach((b, i) => { const at = gl.getUniformBlockIndex(q.made, b); if (at !== gl.INVALID_INDEX) gl.uniformBlockBinding(q.made, at, i); });
    this.r.state.useProgram(q.made); q.thing = gl.getUniformLocation(q.made, 'uThing'); for (const [n, k] of Object.entries(q.places)) { const at = gl.getUniformLocation(q.made, n); if (at) gl.uniform1i(at, k); } q.ready = true;
  }
  /** The program of a surface. k: 'full', for what stands solid and for what is faded, 'faint' = the short one for what is faded almost to nothing (js/faint.js), or 'behind' = where it is, for what its own picture cuts out. */
  of(pair, k) {
    const q = pair[k]; if (q && this.programs.get(q.name) === q) return q;
    const { dress } = pair, text = { ...pair.text, behind: k === 'behind', many: MANY }, short = k === 'faint'; return pair[k] = this.program(`${pair.key} ${k}`, () => short ? faintCorners(text) : corners(dress || {}), () => short ? faintDots(text, dress) : dots(text, dress), dress);
  }
  plain(k) { return this.program(k, ...{ depth: [() => PLACE, () => DEPTH], ink: [() => PLACE, () => INK], casts: [() => SEEN, () => DEPTH], grains: [() => SEEN, () => GRAINS] }[k]); }
  /** Asks for all there will ever be. */
  make(pairs) { for (const k of ['depth', 'ink', 'casts', 'grains']) this.plain(k); for (const p of pairs) { this.of(p, 'full'); if (canBeFaint(p.text, p.dress)) this.of(p, 'faint'); if (p.cut) this.of(p, 'behind'); } }
  /** And hands over the pictures they look at that are not in a stack. */
  pictures(pairs) { for (const p of pairs) { if (p.picture) this.handle(p.picture); for (const t of Object.values(p.dress?.pictures || {})) this.handle(t); } }

  // ------------------------------------------------------------------------------------------------ shapes and numbers
  /** A row's shapes on the chip. k: by which of its lists of triangles, 0 all of them, 1 the simpler shapes. The corners are the same ones. */
  row(set, k = 0) {
    let v = this.rows.get(set); if (v?.lists[k]) return v.lists[k]; const { gl } = this, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING), I = k ? set.J : set.I, vao = gl.createVertexArray(), kinds = { position: ['P', 3, gl.FLOAT], normal: ['N', 4, gl.SHORT, true], uv: ['U', 2, gl.FLOAT], aTint: ['T', 4, gl.UNSIGNED_BYTE, true], aSoft: ['S', 4, gl.UNSIGNED_BYTE, true], aRim: ['aRim', 2, gl.FLOAT] };
    if (!v) this.rows.set(set, v = { lists: [], corners: {}, buffers: [] }); const put = (to, a) => { const b = gl.createBuffer(); gl.bindBuffer(to, b); gl.bufferData(to, a, gl.STATIC_DRAW); v.buffers.push(b); return b; }; gl.bindVertexArray(vao);
    NUMBERS.forEach((n, i) => { const [q, size, type, whole = false] = kinds[n] || []; if (!set[q]) return; if (v.corners[n]) gl.bindBuffer(gl.ARRAY_BUFFER, v.corners[n]); else v.corners[n] = put(gl.ARRAY_BUFFER, set[q]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, whole, 0, 0); });
    put(gl.ELEMENT_ARRAY_BUFFER, I); gl.bindVertexArray(was); return v.lists[k] = { vao, type: I instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, each: I.BYTES_PER_ELEMENT };
  }
  /** Rows that are not needed any more. */
  leave(sets) { for (const s of sets) { const v = this.rows.get(s); if (!v) continue; for (const { vao } of [v, ...v.lists || []]) if (vao) this.gl.deleteVertexArray(vao); for (const b of v.buffers) this.gl.deleteBuffer(b); this.rows.delete(s); } }

  /** Once a picture: from where one looks, and what all surfaces share. */
  look(cam) {
    const { gl, page, S } = this; if (!this.blocks) { this.blocks = [4 * page.length, 16 * LINES * MANY + 16, 128].map((n, i) => { const b = gl.createBuffer(); gl.bindBufferBase(gl.UNIFORM_BUFFER, i, b); gl.bufferData(gl.UNIFORM_BUFFER, n, i === 1 ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); return b; }); this.listed = -1; }
    page.set(cam.matrixWorldInverse.elements, 0); page.set(cam.projectionMatrix.elements, 16); pack(page, 32, PAGE, S.all); gl.bindBuffer(gl.UNIFORM_BUFFER, this.blocks[0]); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, page);
    if (this.listed !== S.list.version) { this.listed = S.list.version; gl.bindBuffer(gl.UNIFORM_BUFFER, this.blocks[1]); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, S.list.value); }
  }

  /** A picture's own name on the chip; what is not there yet goes over first. */
  handle(t) { const q = this.r.properties.get(t); if (q.__webglTexture === undefined || !t.isRenderTargetTexture && t.version > 0 && q.__version !== t.version) { this.r.initTexture(t); this.loose = true; } return q.__webglTexture; }
  lay(k, kind, t) { const h = this.handle(t); this.r.state.bindTexture(kind, h, this.gl.TEXTURE0 + k); }
  /** Hangs pictures in their places. three.js uses the first place to send a new one over, and leaves it empty: then once more. */
  hang(L) { do { this.loose = false; for (const x of L) this.lay(...x); } while (this.loose); }
  /** What every surface looks at. */
  shared() {
    const { gl } = this, A = this.S.all; this.hang([[1, gl.TEXTURE_2D, this.shine], [2, gl.TEXTURE_2D, A.uLamps.value], [3, gl.TEXTURE_2D, A.uSure.value], [4, gl.TEXTURE_2D, A.uSureFar.value], [5, gl.TEXTURE_CUBE_MAP, A.uSky.value], [0, gl.TEXTURE_2D, A.uDirt.value]]);
  }
  /** And what this one has of its own. */
  own(pair) {
    const { gl, S } = this, N = S.none, stack = k => S.stacks[k]?.target.texture || N; this.lay(6, gl.TEXTURE_2D_ARRAY, stack(pair.stacks.n)); this.lay(7, gl.TEXTURE_2D_ARRAY, stack(pair.stacks.rm));
    if (pair.picture) this.lay(8, gl.TEXTURE_2D, pair.picture); else this.lay(8, gl.TEXTURE_2D_ARRAY, stack(pair.stacks.map));
    if (pair.rooms) for (let i = 0; i < 7; i++) this.lay(9 + i, gl.TEXTURE_CUBE_MAP, pair.rooms[ROOM[i]]?.value || S.all.uSky.value); else if (pair.text.waves) this.lay(9, gl.TEXTURE_CUBE_MAP, S.all.uFoil.value);
    let k = OWN; if (pair.dress) for (const t of Object.values(pair.dress.pictures || {})) this.lay(k++, gl.TEXTURE_2D, t);
  }

  // ------------------------------------------------------------------------------------------------ drawing
  /** One step after another, for what draws itself (js/live/wool.js). Between start and end three.js does not know what is there: it believes its own is. */
  start() { return this.gl.getParameter(this.gl.VERTEX_ARRAY_BINDING); }
  end(was) { this.gl.bindVertexArray(was); }
  use(q, way) { if (!q.ready) this.open(q); if (q.ready) { this.r.state.useProgram(q.made); this.r.state.setMaterial(HOW[way], false); } return q.ready; }
  thing(q, now) { if (q.thing) { q.sent.set(now); this.gl.uniform4fv(q.thing, now); } }
  /** A whole row of corners, with the program that is in use. */
  plainly(row) { const { gl } = this, v = this.row(row); gl.bindVertexArray(v.vao); gl.drawElements(gl.TRIANGLES, row.I.length, v.type, 0); this.r.info.update(row.I.length, gl.TRIANGLES, 1); }
  /** A grid laid many times over, each tile where the list says: s = { t: four numbers a tile, n: how many, news: they are new }. Here so many of them, from that one on. */
  tiles(grid, s, from, many) {
    const { gl } = this, { P, I } = grid; let g = this.rows.get(grid), b = this.rows.get(s); if (!b) this.rows.set(s, b = { buffers: [gl.createBuffer()], room: 0 });
    if (!g) { g = { vao: gl.createVertexArray(), buffers: [gl.createBuffer(), gl.createBuffer()] }; this.rows.set(grid, g); gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.buffers[0]); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.buffers[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.enableVertexAttribArray(6); gl.vertexAttribDivisor(6, 1); }
    else gl.bindVertexArray(g.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buffers[0]); if (s.news || b.room < s.t.length) { s.news = false; if (b.room < s.t.length) { b.room = s.t.length; gl.bufferData(gl.ARRAY_BUFFER, s.t, gl.DYNAMIC_DRAW); } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.t, 0, 4 * s.n); }
    gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 16 * from); gl.drawElementsInstanced(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0, many); this.r.info.update(I.length, gl.TRIANGLES, many);
  }

  /**
   * Draws runs of js/runs.js, in their order. way: 'solid' and 'faded'; 'behind' = as faded, but only the depth of what its own picture cuts out; 'place' = only the depth of what is solid; 'depth' = only where it is, a hair
   * farther back; 'ink' = one color, added to what is there; 'casts' = as the lamp sees it. strong(piece): how much of it is left; color: the ink's.
   */
  draw(runs, way, strong = null, color = null) {
    if (!runs.length) return; const { gl, r, now } = this, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING), dressed = way === 'solid' || way === 'faded' || way === 'behind'; let row = null, pair = null, mode = null, first = true; const quick = this.S.all.uFew.value > 0;
    for (const { p, set, k: list, start, end, needs } of runs) {
      const full = dressed || way === 'place' && p.d.cutout, cut = p.d.cutout && (way === 'solid' || way === 'place'), k = strong ? strong(p) : 1, q = full ? this.of(p.pair, way === 'faded' ? quick && k <= FAINT && canBeFaint(p.pair.text, p.pair.dress) ? 'faint' : 'full' : way === 'behind' ? 'behind' : 'full') : this.plain(way === 'place' ? 'depth' : way === 'casts' && k < 1 ? 'grains' : way);
      if (!q.ready) { this.open(q); if (!q.ready) return; } r.state.useProgram(q.made); const m = HOW[cut ? way + 'Cut' : way]; if (m !== mode) { r.state.setMaterial(m, false); mode = m; }
      if (full) { if (first) { this.shared(); first = false; } if (p.pair !== pair) { this.own(p.pair); if (this.loose) { this.shared(); this.own(p.pair); } pair = p.pair; } if (p.d.dress?.numbers && q.numbers !== p.d.dress) { q.numbers = p.d.dress; for (const [n, v] of Object.entries(q.numbers.numbers)) gl.uniform4fv((q.at ||= {})[n] ??= gl.getUniformLocation(q.made, n), v); } }
      const v = this.row(set, list); if (v !== row) { gl.bindVertexArray(v.vao); row = v; }
      now.set(p.u.uThing.value); now[10] = full ? p.pair.has & needs : 0; const at = p.t.group.position; now[12] = at.x; now[13] = at.y; now[14] = at.z; now[15] = way === 'solid' || way === 'place' ? 2 : k; if (color) { now[4] = color.r; now[5] = color.g; now[6] = color.b; }
      let news = false; const { sent } = q; for (let i = 0; i < 16; i++) if (sent[i] !== now[i]) { sent[i] = now[i]; news = true; } if (news && q.thing) gl.uniform4fv(q.thing, now);
      gl.drawElements(gl.TRIANGLES, end - start, v.type, start * v.each); r.info.update(end - start, gl.TRIANGLES, 1);
    }
    gl.bindVertexArray(was);      // three.js believes its own is still there
  }

  /** From here on everything goes into a picture of nothing but depth, empty at first. */
  into(to) {
    const { gl, r } = this, s = r.state, h = this.handle(to); let v = this.deeps.get(to);
    if (v?.of !== h) { if (v) gl.deleteFramebuffer(v.at); this.deeps.set(to, v = { of: h, at: gl.createFramebuffer() }); s.bindFramebuffer(gl.FRAMEBUFFER, v.at); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, h, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    s.bindFramebuffer(gl.FRAMEBUFFER, v.at); s.viewport(this.box.set(0, 0, to.image.width, to.image.height)); s.setScissorTest(false); s.buffers.depth.setMask(true); s.buffers.depth.setClear(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  }
  /** Such a picture is not needed any more. */
  forget(to) { const v = this.deeps.get(to); if (v) { this.gl.deleteFramebuffer(v.at); this.deeps.delete(to); } to.dispose(); }

  /** The lamp's shadow picture. to = the depth picture; cam = the lamp's own look. */
  cast(runs, cam, to, strong) {
    const { gl } = this; if (!this.blocks) this.look(cam); this.into(to);
    const a = this.lampLook ||= new Float32Array(32); a.set(cam.matrixWorldInverse.elements, 0); a.set(cam.projectionMatrix.elements, 16); gl.bindBuffer(gl.UNIFORM_BUFFER, this.blocks[2]); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, a);
    this.draw(runs, 'casts', strong);
  }
}

/** Writes numbers into their lots, from there on: see PAGE in js/dots.js. */
function pack(to, from, of, values) {
  for (const k in of) {
    const [i, at = 'xyzw'] = of[k], v = values[k].value, j = from + 4 * i;
    if (typeof v === 'number') to[j + 'xyzw'.indexOf(at)] = v;
    else if (at === 3) for (let c = 0; c < 9; c++) to[j + 4 * Math.floor(c / 3) + c % 3] = v.elements[c];
    else if (at === 4) for (let c = 0; c < 12; c++) to[j + c] = v.elements[4 * (c % 4) + Math.floor(c / 4)];      // its first three rows
    else if (v.isColor) { to[j] = v.r; to[j + 1] = v.g; to[j + 2] = v.b; }
    else { const first = 'xyzw'.indexOf(at[0]); [v.x, v.y, v.z, v.w].forEach((n, c) => { if (c < at.length) to[j + first + c] = n; }); }
  }
}
