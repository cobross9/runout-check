// The live camera on Scan plate. The same looks, limits and agreement as the live app's own scan (src/label/09-live-scan.js, v205): every
// 150 ms the part inside the box is looked at, small. When it was steady for three looks and is sharp, that frame is read, and a value
// counts once two reads agree on it. After about 20 seconds without a model it stops, and hands over a photo to draw a box on. Nothing
// leaves the device. The camera goes off with its page, and while the app is out of sight.
(RC => {
  const EVERY = 150, STEADY = 3, MOTION = .04, SHARP = .3, RANGE = 40, SMALL = 640, FAILS = 3;
  // with the model settled, how many more reads the serial gets before it goes on without one
  const MORE = 5;
  const KEYS = ['model', 'serial', 'rla', 'lra', 'refr'], clean = RC.plate.clean;
  // what the page shows: whether there's a picture, what to do, why there's no camera, a photo being taken, and the light
  const at = { on: false, says: '', why: '', taking: false, light: false, canLight: false };
  let run = null;
  const show = o => { if (Object.keys(o).some(k => at[k] !== o[k])) { Object.assign(at, o); RC.app.draw(); } };

  // ---- on and off. video and box are the page's own; o: { brands, done(rep), lost(why), tired({ src, box }) }
  const start = async (video, box, o) => {
    if (document.hidden || run && run.video === video) return;
    stop();
    const r = run = { video, box, o, steady: 0, past: null, peaks: [], fails: 0, after: 0, busy: false, over: false, seen: 0, spent: 0, T: tally() };
    show({ on: false, says: 'Starting the camera', why: '', taking: false, light: false, canLight: false });
    let s;
    try {
      if (!isSecureContext || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw { name: 'none' };
      s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 4096 }, height: { ideal: 2160 } } });
    } catch (e) {
      const n = e && e.name; if (run !== r) return;
      stop(); return show({ says: '', why: /^(NotAllowed|Security|PermissionDenied)Error$/.test(n) ? 'denied' : /^(NotFound|DevicesNotFound|Overconstrained)Error$/.test(n) ? 'nocam' : n === 'none' ? 'none' : 'busy' });
    }
    if (run !== r) return s.getTracks().forEach(t => t.stop());
    r.stream = s; r.track = s.getVideoTracks()[0];
    // kept sharp on what's in front of it, and the light, where the device has one a page can switch
    let can = {}; try { can = r.track.getCapabilities ? r.track.getCapabilities() : {}; if ((can.focusMode || []).includes('continuous')) r.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch (e) { /* it focuses by itself */ }
    video.muted = true; video.srcObject = s; try { await video.play(); } catch (e) { /* it plays once it can */ }
    if (run !== r) return;
    r.timer = setInterval(() => look(r), EVERY);
    show({ on: true, says: 'Hold still', canLight: !!can.torch });
    // the engine starts while the plate is still being aimed at. Without it there's no use going on
    RC.reader.wake().catch(e => { if (run === r && !r.over && e && e.code === 'load') gone(r, 'load'); });
  };
  const stop = () => {
    const r = run; run = null; if (!r) return;
    clearInterval(r.timer); if (r.ctl) r.ctl.abort();
    if (r.stream) r.stream.getTracks().forEach(t => t.stop());
    r.video.srcObject = null; r.T.reads.forEach(R => drop(R));
    Object.assign(at, { on: false, says: '', why: '', taking: false, light: false, canLight: false });
  };
  const gone = (r, why) => { const lost = r.o.lost; stop(); lost(why); };
  const drop = (R, keep) => { RC.reader.free(R.rep, keep); if (R.src) R.src.width = R.src.height = 0; };

  // ---- one small look: its contrast (range), how crisp its sharpest edges are against that (sharp), and how much it changed since the
  // last one (motion)
  const small = document.createElement('canvas');
  const glance = (r, g) => {
    const w = Math.max(32, Math.round(Math.min(SMALL, g.w))), h = Math.max(12, Math.round(g.h * w / g.w)), n = w * h;
    if (small.width !== w || small.height !== h) { small.width = w; small.height = h; }
    const x = small.getContext('2d', { willReadFrequently: true }); x.drawImage(r.video, g.x, g.y, g.w, g.h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, gray = new Uint8Array(n), shades = new Uint32Array(256), edges = new Uint32Array(511);
    for (let i = 0, j = 0; i < n; i++, j += 4) shades[gray[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8]++;
    const past = (H, from, step, many) => { let sum = 0; for (let v = from; v >= 0 && v < H.length; v += step) if ((sum += H[v]) >= many) return v; return step < 0 ? 0 : H.length - 1; };
    const range = Math.max(1, past(shades, 255, -1, n * .02) - past(shades, 0, 1, n * .02));
    for (let y = 0; y < h - 1; y++) for (let i = y * w, end = i + w - 1; i < end; i++) edges[Math.abs(gray[i + 1] - gray[i]) + Math.abs(gray[i + w] - gray[i])]++;
    const sharp = past(edges, 510, -1, (h - 1) * (w - 1) * .005) / range;
    const B = Math.max(4, Math.round(w / 40)), across = Math.max(1, Math.floor(w / B)), down = Math.max(1, Math.floor(h / B)), now = new Float32Array(across * down);
    for (let q = 0; q < down; q++) for (let p = 0; p < across; p++) { let sum = 0; for (let y = q * B; y < (q + 1) * B; y++) for (let i = y * w + p * B, end = i + B; i < end; i++) sum += gray[i]; now[q * across + p] = sum / (B * B); }
    let motion = 1; if (r.past && r.past.length === now.length) { let sum = 0; for (let i = 0; i < now.length; i++) sum += Math.abs(now[i] - r.past[i]); motion = sum / now.length / range; }
    r.past = now;
    return { range, sharp, motion };
  };
  // the box in the camera's own pixels. The picture fills its place and is cut at the edges, so the box goes through that
  const region = r => {
    const v = r.video, V = v.getBoundingClientRect(), B = r.box.getBoundingClientRect(), w = v.videoWidth, h = v.videoHeight, k = Math.max(V.width / w, V.height / h), ox = V.left + (V.width - w * k) / 2, oy = V.top + (V.height - h * k) / 2;
    const x = Math.max(0, (B.left - ox) / k), y = Math.max(0, (B.top - oy) / k), x1 = Math.min(w, (B.right - ox) / k), y1 = Math.min(h, (B.bottom - oy) / k);
    return x1 - x >= 40 && y1 - y >= 16 ? { x, y, w: x1 - x, h: y1 - y } : null;
  };
  const look = r => {
    if (run !== r || r.over || document.hidden || !r.video.videoWidth) return;
    const g = region(r); if (!g) return;
    let L; try { L = glance(r, g); } catch (e) { return; }
    r.steady = L.motion < MOTION ? r.steady + 1 : 0;
    // sharp: past the floor, and near the sharpest of the last two seconds, so a camera that's still finding its focus waits for it
    const now = performance.now(), took = now - (r.seen || now); r.seen = now; r.peaks = r.peaks.filter(p => now - p[0] < 2000); r.peaks.push([now, L.sharp]);
    // how long it has been at it: held still on something, or reading. Walking up to the plate doesn't count, nor does starting the engine
    if (RC.reader.on() && (r.busy || r.steady)) r.spent += took;
    if (r.spent > RC.reader.limit) return enough(r);
    const sharp = L.sharp >= Math.max(SHARP, .8 * Math.max(...r.peaks.map(p => p[1])));
    if (r.busy) return;
    if (r.steady >= STEADY && sharp && L.range >= RANGE) return frame(r, g);
    tell(r, r.steady < STEADY ? 'Hold still' : L.range < RANGE ? '' : 'Not sharp yet. Move back a little');
  };
  // once it has the model, that's what it says until it has the serial too
  const tell = (r, t) => show({ says: settled(r.T, 'model') ? 'Got the model. Now the serial' : t });

  // ---- one frame, read. The box is kept with what's around it, about as tall as it's wide, so the close-up fills the picture
  const cut = (v, g) => {
    const mx = g.w * .2, x = Math.max(0, g.x - mx), w = Math.min(v.videoWidth, g.x + g.w + mx) - x, my = Math.max(g.h * .2, (w * 1.15 - g.h) / 2), y = Math.max(0, g.y - my), h = Math.min(v.videoHeight, g.y + g.h + my) - y, c = document.createElement('canvas');
    c.width = Math.round(w); c.height = Math.round(h); c.getContext('2d').drawImage(v, x, y, w, h, 0, 0, c.width, c.height);
    return { src: c, box: [(g.x - x) / w, (g.y - y) / h, (g.x + g.w - x) / w, (g.y + g.h - y) / h] };
  };
  const frame = async (r, g) => {
    r.busy = true; tell(r, 'Reading it');
    const ctl = r.ctl = new AbortController(), R = cut(r.video, g);
    try { R.rep = await RC.reader.read(R.src, R.box, { signal: ctl.signal, brands: r.o.brands, words: 'live' }); }
    catch (e) {
      drop(R); if (run !== r || r.over) return;
      // no signal the first time, or an engine that won't start: no use going on
      if (e && e.code === 'load' || ++r.fails >= FAILS) return gone(r, e && e.code === 'load' ? 'load' : '');
      r.busy = false; return;
    }
    if (run !== r || r.over) return drop(R);
    r.busy = false; r.fails = 0; add(r.T, R);
    if (settled(r.T, 'model') && (settled(r.T, 'serial') || ++r.after > MORE)) finish(r);
  };

  // ---- what the reads agree on: a value that was read twice. A near miss is kept the same way, and only used when there's no better one.
  // found and near hold { R, f }: the read it was settled by, and what that read says about it. reads: the ones still needed for that,
  // and the last one. They're big pictures, so every other one is let go right away
  const tally = () => ({ found: {}, near: {}, seen: {}, models: new Set(), frames: {}, most: {}, brand: '', n: 0, reads: [] });
  const settled = (T, k) => T.found[k] || T.near[k];
  const add = (T, R) => {
    const rep = R.rep, near = rep.near || {}, twice = (what, q) => (T.seen[what + q] = (T.seen[what + q] || 0) + 1) > 1;
    T.n++;
    // a word on the plate counts when two frames saw it, or two looks at one frame
    for (const [w, n] of Object.entries((rep.words || {}).hits || {})) { T.frames[w] = (T.frames[w] || 0) + 1; T.most[w] = Math.max(T.most[w] || 0, n); }
    // a serial is never the same text as a model it read. One that was taken for the serial goes again
    for (const f of [rep.model, near.model]) if (f) T.models.add(clean(f.v));
    for (const box of [T.found, T.near]) if (box.serial && T.models.has(clean(box.serial.f.v))) delete box.serial;
    const ok = (k, q) => q && !(k === 'serial' && T.models.has(q));
    for (const k of KEYS) { const q = rep[k] ? clean(rep[k].v) : ''; if (ok(k, q) && !T.found[k] && twice(k + ':', q)) { T.found[k] = { R, f: rep[k] }; delete T.near[k]; } }
    for (const k of ['model', 'serial']) { const q = near[k] ? clean(near[k].v) : ''; if (ok(k, q) && !settled(T, k) && twice('near ' + k + ':', q)) T.near[k] = { R, f: near[k] }; }
    if (rep.brand && !T.brand && twice('brand:', rep.brand)) T.brand = rep.brand;
    const wanted = x => x === R || ['model', 'serial'].some(k => settled(T, k) && settled(T, k).R === x);
    T.reads.push(R); T.reads = T.reads.filter(x => wanted(x) || (drop(x), false));
  };
  // All of it over one of the reads, the one that shows the most of it
  const result = async (T, signal) => {
    const val = k => settled(T, k), says = (R, k) => val(k) && [R.rep[k], (R.rep.near || {})[k]].some(f => f && clean(f.v) === clean(val(k).f.v)), much = R => ['model', 'serial'].filter(k => says(R, k)).length;
    const all = [...T.reads].reverse(), base = all.reduce((a, b) => much(b) > much(a) ? b : a), f = k => T.found[k] ? T.found[k].f : null;
    const got = { model: f('model'), serial: f('serial'), rla: f('rla'), lra: f('lra'), refr: f('refr'), brand: T.brand || base.rep.brand, near: { model: T.near.model ? T.near.model.f : null, serial: T.near.serial ? T.near.serial.f : null }, words: { hits: Object.fromEntries(Object.keys(T.frames).map(w => [w, Math.max(T.frames[w], T.most[w])])), n: T.n } };
    // the strips of what's used stay, for a lesson. The other reads' pictures go
    const strips = ['model', 'serial'].map(k => val(k) && val(k).f.strip).filter(Boolean);
    for (const R of all) if (R !== base) drop(R, strips);
    T.reads = [];
    return RC.reader.over(base.rep, got, signal);
  };
  // time's up. With the model settled it goes on with that, else with a photo of what's in front of it now
  const enough = async r => { if (settled(r.T, 'model')) return finish(r); const tired = r.o.tired, x = await photo(); if (x) tired(x); };
  const finish = async r => {
    r.over = true; clearInterval(r.timer); r.video.pause(); show({ says: 'Got it' });
    const ctl = r.ctl = new AbortController(); let rep;
    try { rep = await result(r.T, ctl.signal); } catch (e) { return run === r && gone(r, ''); }
    if (run !== r) return RC.reader.free(rep);
    const done = r.o.done; stop(); done(rep);
  };

  // ---- a photo with the same camera: its still at full size where the browser has one, or the picture that's on the screen. What the
  // scan had settled by then comes along
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  const still = async t => {
    if (typeof ImageCapture !== 'function') return null;
    const cam = new ImageCapture(t), can = await cam.getPhotoCapabilities().catch(() => null), size = can && can.imageWidth && can.imageWidth.max > 0 && can.imageHeight && can.imageHeight.max > 0 ? { imageWidth: can.imageWidth.max, imageHeight: can.imageHeight.max } : undefined;
    return cam.takePhoto(size);
  };
  const photo = async () => {
    const r = run; if (!r || !at.on || r.over) return null;
    r.over = true; clearInterval(r.timer); if (r.ctl) r.ctl.abort(); show({ says: 'Hold still', taking: true });
    let src = null; const g = region(r), w = r.video.videoWidth, h = r.video.videoHeight;
    try { const b = await Promise.race([still(r.track), wait(4000)]); if (b && b.size) src = await RC.reader.open(b); } catch (e) { /* the picture on the screen, then */ }
    if (run !== r) return null;
    if (!src) { const v = r.video; src = document.createElement('canvas'); src.width = v.videoWidth; src.height = v.videoHeight; src.getContext('2d').drawImage(v, 0, 0); }
    let had = null; if (settled(r.T, 'model')) try { had = await result(r.T); } catch (e) { /* the photo alone, then */ }
    if (run !== r) return null;
    // where the box on the screen is in that photo. A still can show more than the video did: more above and below, or on the sides
    const k = Math.min(src.width / w, src.height / h), ox = (src.width - w * k) / 2, oy = (src.height - h * k) / 2, part = (v, of) => Math.max(0, Math.min(1, v / of));
    stop(); return { src, had, box: g && [part(ox + g.x * k, src.width), part(oy + g.y * k, src.height), part(ox + (g.x + g.w) * k, src.width), part(oy + (g.y + g.h) * k, src.height)] };
  };
  const light = async () => { const r = run, on = !at.light; if (!r || !at.canLight) return; try { await r.track.applyConstraints({ advanced: [{ torch: on }] }); if (run === r) show({ light: on }); } catch (e) { /* it stays the way it is */ } };

  // out of sight the camera is off. Back in sight the page is drawn again, and that starts it
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (RC.nav.here().startsWith('#/scan/')) RC.app.draw(); });

  RC.camera = { at, start, stop, photo, light, again: () => { at.why = ''; RC.app.draw(); }, tally, add, settled };
})(window.RC = window.RC || {});
