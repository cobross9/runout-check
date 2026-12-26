// The plate reader. The reading itself is the live app's own js/label.js, loaded from where it is and not changed. This file:
//   - tells it what this app knows (the same patterns, families, model numbers and serial rules as the live app: tests/plates.js)
//   - starts its engine (vendor/tesseract) from this app's own offline copies
//   - stops a reading that takes too long, and never takes a line with volts, phase or hertz for a serial
//   - reads the words of a screenshot, for the customer (js/pages/customer.js) and for the refrigerant beside the pressures
//   - works out where on the plate the lines are that it read, so the close-up can ring them
// Nothing leaves the device.
(RC => {
  const P = RC.plate, V = '../vendor/tesseract/', clean = P.clean;

  // ---- what the reader is told. The families: brand, what it is, how the model numbers start (src/equipment/01-family-table.js, v205).
  // Longer than the list in plate.js, because a misread character is caught by how much of a known beginning it fits.
  const FAMILIES = [
    ['goodman', 'ah', 'AMST AWST ACST AMVT AHVE ARUF ASPT AVPTC AMVE MBVC MBVK'],
    ['goodman', 'furnace', 'GR9S GD9S AR9S AD9S GR9T GD9T GR9T80 GR9S80 GRVM97 GDVM97 GRVT96 GDVT96 GRVS96 GRVT80 GRVS80 GMVC GMVM GMSS GMES GMS8 GCVC AMVC AMVM AMES AMEC'],
    ['goodman', 'ac', 'GLXS3B GLXS4B GLXS4M GLXS5B GLXT7C GXV6S GXV9S'], ['goodman', 'hp', 'GLZS4B GLZS4M GLZS5B GLZT7C GZV6S GZV7S'],
    ['goodman', 'coil', 'CAPTA CAUTA CHPTA CSCT CAPEA CHPEA CAPFA CAUFA CSCF CHPF CAPE CAPT CHPT'],
    ['carrier', 'ah', 'FG5 FG4 FJ5 FJ4D 45MUAAQ 40MUAAQ FT52 FT4B2 45MUHAQ FE5B FE4B FE4A FMA5X FMA5L FMU5 FMC5 FMA4X FMA4P'],
    ['carrier', 'furnace', '59SC2 59SC5 915S PG96 59TP6 59TP5 926T 59MN7 59TN6 987M 986T'],
    ['carrier', 'ac', 'GA5SAN5 GA4SAN5 GA8TAN5 GA5SAN4 GA7TAN4 26SCA4 26SCA5 24SCA5 24SCA4 26SPA62 26TPA82 24SPA6 24TPA7 24TPB7 26VNA11 24VNA9 24VNA6'],
    ['carrier', 'hp', 'GH5SAN5 GH8TAN5 GH5SAN4 GH7TAN4 27SCA5 25SCA5 37MURAQ4 38MURAQ 27SPA62 27TPA82 25SPA5 25TPA7 37MUHAQ4 27VNA31 27VNA01 27VNA13 25VNA41 25VNA81'],
    ['carrier', 'coil', 'CAAVU CAAMP CVAVA CVAMA CSAHP 45MULAQ CAPVU CAPMP CNPVP CSPHP CVPVA CVPMA'],
    ['trane', 'ah', '5TEM4 4TEM4 TEM4 5TEM6 4TEM6 TEM6 5TAM5 5TMM5 5TEMC 5TAMX TAM7 TAM9 4TEM7'], ['trane', 'furnace', 'S9X1 S8X1 S8B1 S9X2 S8X2 L8V S9V2 S9V2VS XC95M S9V2VS'],
    ['trane', 'ac', '5TTR3 5TTR4 4TTR3 4TTR4 XR13 XR14 5TTR5 5TTX5 5TTR7 5TTX7 4TTR6 XR16 XR17 XL16 XL18 5TTV8 5TTV0 4TTV8 4TTV0 XV18 XV20'],
    ['trane', 'hp', '5TWR4 4TWR4 4TWR3 5TWR5 5TWX5 5TWR7 5TWX7 5HPL5 4TWR6 4TWX7 5TWV8 5TWV0 4TWV8 4TWV0'], ['trane', 'coil', '5TXC 5MXC 5PXC 5AXA 5PXFH 4TXC 4MXC 4PXC'],
    ['lennox', 'ah', 'CBK45 CBA25 CBK47 CBA27 CBK48 CBA38'], ['lennox', 'furnace', 'ML180 ML193 ML196 ML1 ML2 EL180 EL196 EL296 EL1 EL2 SL280 SL297 SLP99 SLP98 SL1 SL2 SLP'],
    ['lennox', 'ac', 'ML13KC ML14KC ML17KC ML14XC ML17XC EL15KC EL16KC EL18KC EL19KC EL21KC EL22KC EL16XC EL18XCV EL22XCV SL22KC SL25KC SL25XCV SL28XCV'],
    ['lennox', 'hp', 'ML13KP ML14KP ML17KP ML14XP ML17XP EL15KP EL16KP EL18KP EL19KP EL21KP EL22KP EL18XPV EL22XPV SL22KP SL25KP SL25KL SL25XPV SL22KSL'],
    ['lennox', 'coil', 'CK40 CK41 CK42 CKU CKC CKH CKD CX35 CX38 CH35']
  ].flatMap(([b, kind, list]) => list.split(' ').map(p => ({ p, b, kind, n: '' })));
  const WORDS = [['american standard', 'amstd'], ...['lennox', 'carrier', 'trane', 'goodman', 'amana', 'rheem', 'ruud', 'bryant', 'payne', 'york', 'daikin', 'heil', 'tempstar'].map(b => [b, b])];
  let models = null;
  const knows = {
    vendor: V, prefixes: FAMILIES,
    modelInfo: q => { const o = P.pattern(clean(q), false); return o && { brand: o.brand, kind: o.kind, txt: '' }; },
    span: q => (P.pattern(clean(q), false) || { span: 0 }).span,
    exact: q => (models = models || new Set(RC.models.trim().split(/\s+/))).has(q),
    serialYear: (brand, serial) => { const y = P.year(brand, serial); return y ? { y } : null; },
    brandKey: t => { const s = String(t || '').toLowerCase().replace(/[^a-z& ]/g, ' ').replace(/\s+/g, ' ').trim(), w = WORDS.find(([n]) => s.includes(n)); return w ? w[1] : ''; }
  };
  if (window.RCLabel) RCLabel.setup(knows);

  // ---- the engine. A worker started from vendor/ would have its files answered by the live app's own offline worker, or by nobody.
  // So this page gets them itself, through this app's worker and its own copies, and hands them to a worker made here.
  const grab = async (name, how) => { const r = await fetch(V + name).catch(() => null); if (!r || !r.ok) throw { code: 'load' }; return r[how](); };
  const LEAD = `(() => { let ok; const files = new Promise(r => { ok = r; });
    const take = e => { if (!e.data || !e.data.rc2) return; e.stopImmediatePropagation(); self.removeEventListener('message', take); ok(e.data.rc2); };
    self.addEventListener('message', take);
    self.fetch = async u => { const f = await files, w = /\\.wasm/.test(u && u.url || u); return new Response(w ? f.wasm : f.letters, { headers: { 'content-type': w ? 'application/wasm' : 'application/octet-stream' } }); };
  })();\n`;
  let engine = null, on = false; const starts = []; // on: from the moment it has started until js/label.js lets it go
  const load = () => engine = engine || (async () => {
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = V + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no({ code: 'load' }); }; document.head.append(s); });
    const make = Tesseract.createWorker;
    Tesseract.createWorker = async (lang, mode, o) => {
      // js/label.js has picked the one of the two that this device can run
      const core = o.corePath.split('/').pop(), [runs, js, wasm, letters] = await Promise.all([grab('worker.min.js', 'text'), grab(core, 'text'), grab(core.replace(/js$/, 'wasm'), 'arrayBuffer'), grab('eng.traineddata.gz', 'arrayBuffer')]);
      const at = URL.createObjectURL(new Blob([LEAD, js, '\n', runs], { type: 'text/javascript' })), Real = window.Worker; let made;
      try { window.Worker = function (u) { const w = new Real(u); w.postMessage({ rc2: { wasm, letters } }, [wasm, letters]); return w; }; made = make(lang, mode, { ...o, workerPath: at, corePath: 'core.js' }); } finally { window.Worker = Real; }
      try { const w = await made, end = w.terminate; w.terminate = (...a) => { on = false; return end.apply(w, a); }; on = true; starts.splice(0).forEach(f => f()); return w; } finally { URL.revokeObjectURL(at); }
    };
  })().catch(e => { engine = null; throw e; });

  // ---- how long a reading may take. A dark, grainy photo can keep the engine busy for minutes, so it's stopped after 20 seconds: it
  // throws { code: 'slow' }. They're counted from when the engine is on, because starting it isn't the photo's fault. asked: the signal of
  // whoever wants the reading, who can stop it sooner
  const clock = asked => {
    const ctl = new AbortController(), halt = () => ctl.abort(); let t = 0;
    const c = { signal: ctl.signal, late: false, end: () => { clearTimeout(t); t = -1; if (asked) asked.removeEventListener('abort', halt); } }, start = () => { if (!t) t = setTimeout(() => { c.late = true; halt(); }, RC.reader.limit); };
    if (asked) { if (asked.aborted) halt(); else asked.addEventListener('abort', halt); }
    if (on) start(); else starts.push(start);
    return c;
  };

  // ---- one reading. Every whole look at the plate is kept beside it, because js/label.js says what it read and not where. They go one
  // after the other: the looks of two at once would get mixed up. One that isn't wanted any more is stopped with its signal.
  let line = Promise.resolve(), idle = 0;
  const next = (o, f) => { const p = line.then(() => { if (o && o.signal && o.signal.aborted) throw { code: 'cancelled' }; clearTimeout(idle); return f(); }); line = p.catch(() => {}); return p; };
  const read = (src, box, o) => next(o, () => one(src, box, o));
  const one = async (src, box, o) => {
    await load();
    const looks = [], c = clock(o && o.signal); let rep;
    try {
      RCLabel.hook(async (cv, how, run) => { const w = cv.width, r = await run(); if (how.startsWith(RCLabel.P.psm + '|')) looks.push({ cv, w, r }); return r; });
      try { rep = await RCLabel.read(src, box, { ...o, signal: c.signal }); } finally { RCLabel.hook(null); }
      rep.from = { src, box }; rep.tk = wordsOf(rep, looks); noVolts(rep); rep.spots = where(rep);
      return !o || o.words !== 'live' ? await closer(rep, c) : rep;
    } catch (e) { throw c.late ? { code: 'slow' } : e; } finally { c.end(); }
  };
  // the model and the serial are in by now, so running out of time over the RLA and LRA is no reason to lose them
  const closer = (rep, c) => amps(rep, c.signal).catch(e => { if (!c.late) throw e; rep.spots.amps = ampsAt(rep); return rep; });
  // The words of a screenshot, line by line, each with where it stands. js/label.js reads it once, as print on a screen. The same queue and
  // the same 20 seconds. The engine is let go a while after, like after a plate
  const lines = (file, o) => next(o, async () => {
    await load(); const c = clock(o && o.signal);
    try { return (await RCLabel.lines(file, { signal: c.signal })).lines; } catch (e) { throw c.late ? { code: 'slow' } : e; } finally { c.end(); idle = setTimeout(() => RCLabel.stop(), 90e3); }
  });
  // a few lines of print on a canvas, one under the other: their words, line by line
  const print = (cv, o) => next(o, async () => {
    await load(); const c = clock(o && o.signal);
    try { const r = await RCLabel._.ocr(cv, '6', '', c.signal), out = []; for (const w of RCLabel._.toks(r).sort((a, b) => a.cy - b.cy)) { const l = out.find(l => Math.abs(l.cy - w.cy) < 16); if (l) l.ws.push(w); else out.push({ cy: w.cy, ws: [w] }); } return out.map(l => l.ws.sort((a, b) => a.x0 - b.x0).map(w => w.t).join(' ')); }
    catch (e) { throw c.late ? { code: 'slow' } : e; } finally { c.end(); idle = setTimeout(() => RCLabel.stop(), 90e3); }
  });
  // The engine started ahead, while the camera is still being aimed. Nothing read in a minute and a half: let go, like after a reading
  const wake = () => next(null, async () => {
    await load(); if (on) return; const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 32);
    await RCLabel._.ocr(c, '7', ''); idle = setTimeout(() => RCLabel.stop(), 90e3);
  });

  // The camera reads the plate several times. What those reads agree on (got) is shown over the one it's shown from (base)
  const over = async (base, got, signal) => { const rep = { ...base, ...got }, c = clock(signal); rep.spots = where(rep); try { return await closer(rep, c); } finally { c.end(); } };
  // the pictures of a reading that's done with: the big ones, and the strip of each line unless it's still wanted
  const free = (rep, keep = []) => { if (rep) for (const c of [rep.view, ...['model', 'serial', 'rla', 'lra', 'refr'].flatMap(k => [rep[k], rep.near && rep.near[k]]).map(f => f && f.strip)]) if (c && !keep.includes(c)) c.width = c.height = 0; };

  // ---- where the lines are that it read, in the upright picture it read them from (rep.view)
  const far = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
  const around = l => { const x = Math.min(...l.map(b => b.x)), y = Math.min(...l.map(b => b.y)); return { x, y, w: Math.max(...l.map(b => b.x + b.w)) - x, h: Math.max(...l.map(b => b.y + b.h)) - y }; };
  const boxOf = w => ({ x: w.x0, y: w.y0, w: w.x1 - w.x0, h: w.y1 - w.y0 });
  // The looks taken to find which way up it is come first, one for each line "turn" in the log. The ones after them are of the kept
  // picture: its large print read again, or its print thickened, at that size or another.
  const wordsOf = (rep, looks) => {
    const n = rep.log.filter(l => l.startsWith('turn ')).length, W = rep.view.width;
    return looks.filter((k, i) => k.cv === rep.view || i >= n).map(k => RCLabel._.toks({ W: k.r.W }).map(w => { const z = k.w / W; for (const f of ['x0', 'y0', 'x1', 'y1', 'h', 'cx', 'cy']) w[f] /= z; return w; }));
  };
  // the spot in any look that comes nearest to what was read, and the words of that look. None that's near: no ring, rather than a wrong one
  const spot = (rep, r, sort) => {
    if (!r) return null;
    const want = [r.read, r.cut && r.cut.read, r.v].map(clean).filter(Boolean); let best = null;
    for (const tk of rep.tk) {
      const F = RCLabel._.fields(tk), spots = [...(sort === 'M' ? [...F.M, ...F.NM] : F.S), ...tk.filter(w => w.a.length > 5).map(w => ({ q: w.a, box: boxOf(w), h: w.h }))];
      for (const c of spots) { const d = Math.min(...want.map(t => far(c.q || '', t) / t.length)); if (d <= .4 && (!best || d < best.d)) best = { d, box: c.box, tk }; }
    }
    return best;
  };
  const where = rep => { const near = rep.near || {}, box = (r, sort) => { const b = spot(rep, r, sort); return b && b.box; }; return { model: box(rep.model || near.model, 'M'), serial: box(rep.serial || near.serial, 'S'), amps: ampsAt(rep) }; };

  // ---- a line with volts, phase or hertz is never a serial. On a plate with an empty serial that line is often right under it, and it has
  // the length and the digits of one. power: is this text such a line? Its numbers with the look-alikes an engine mixes up
  const alike = s => s.replace(/\d/g, d => ({ 0: '[0OQD]', 1: '[1IL|]', 2: '[2Z]', 5: '[5S]', 6: '[6G]', 8: '[8B]' })[d] || d), MAINS = alike('(?:100|110|115|120|127|200|208|220|230|240|265|277|346|380|400|415|440|460|480|575|600)');
  const UNIT = '(?:VOLTAGE|VOLTS?|VAC|V|AC|PHASE|PH|HERTZ|H[Z2]|CYCLES?|CY)', COUNT = alike('(?:50|60|1|3)'), PART = new RegExp(`^${UNIT}*(?:(?:${MAINS}|${COUNT})(?:${UNIT}+|$))*$`);
  // 208/230, also with its slash read as a 1 or a 7
  const PAIR = new RegExp(`(?:^|[^0-9A-Z])${MAINS}V?\\s?/\\s?${MAINS}(?![0-9])|^${alike('(?:200|208)')}[17I|]?${alike('(?:230|240)')}(?:$|${UNIT}|[^0-9A-Z])`), SAYS = new RegExp(`VOLT|PHASE|HERTZ|${alike('(?:50|60)')}\\s?H(?:Z(?!\\d\\d)|2(?![0-9A-Z]))`);
  const power = t => { const s = String(t || '').toUpperCase().trim(); return PAIR.test(s) || SAYS.test(s) || /\d/.test(s) && s.split(/[^0-9A-Z|]+/).filter(Boolean).every(p => PART.test(p)); };
  // or does it stand behind such a word on its line? A short number can also stand right before one. Behind its own label it's the serial after all
  const unitWord = w => new RegExp(`^${UNIT}$`).test(w.a) || power(w.t) && /[A-Z]/.test(w.a) || w.a.length > 4 && ['VOLTS', 'PHASE', 'HERTZ', 'VOLTAGE'].some(u => far(w.a, u) < 2);
  const behindVolts = (rep, r) => {
    const s = spot(rep, r, 'S'); if (!s) return false;
    const { x, y, w, h } = s.box, line = s.tk.filter(k => Math.abs(k.cy - y - h / 2) < .6 * Math.max(h, k.h)).sort((a, b) => a.cx - b.cx), left = line.filter(k => k.cx < x), right = line.filter(k => k.cx > x + w);
    const label = left.map(k => /^S(ERIAL|ER|N)(N[O0]|NUM(BER)?)?$/.test(k.a)).lastIndexOf(true);
    return left.slice(label + 1).some(unitWord) || /^\d{1,8}$/.test(clean(r.v)) && right.length === 1 && unitWord(right[0]) && right[0].x0 - x - w < 1.5 * h;
  };
  const noVolts = rep => { for (const b of [rep, rep.near]) if (b && b.serial) { const f = b.serial; if (power(f.v) || power(f.read) || behindVolts(rep, f)) b.serial = null; else for (const k of ['alts', 'sug']) if (f[k]) f[k] = f[k].filter(a => !power(a.v)); } };

  // ---- RLA and LRA. The ring goes from the word to its number; one ring when they're on the same line
  const same = (a, b) => Math.abs(a.cy - b.cy) < .7 * Math.max(a.h, b.h);
  const ampsAt = rep => {
    const L = [];
    for (const [name, r] of [['RLA', rep.rla], ['LRA', rep.lra]]) for (const tk of r ? rep.tk : []) {
      const w = tk.find(x => x.a.includes(name)), v = w && (w.a !== name ? w : tk.filter(x => x !== w && /\d/.test(x.a) && x.cx > w.cx && same(x, w)).sort((a, b) => a.cx - b.cx)[0]);
      if (v && v.x0 - w.x1 < 4 * w.h) { L.push(around([boxOf(w), boxOf(v)])); break; }
    }
    return L.length > 1 && Math.abs(L[0].y - L[1].y) < L[0].h ? [around(L)] : L;
  };
  // js/label.js only gives them when it's sure at the first look. When it isn't, that line alone is read closer, at up to three sizes,
  // and a number counts once two looks agree. The same limits as its own: RLA 1 to 80, LRA 5 to 400 and above the RLA
  const N = '(\\d{1,3}(?:\\.\\d{1,2})?)(?![\\d.])', to = '\\W{0,4}[A-Z]?\\W{0,2}', BOTH = new RegExp('RLA\\W{0,3}LRA\\W{0,4}' + N + '\\s*[/ ]\\s*' + N), ONE = { rla: new RegExp('R\\W?L\\W?A' + to + N), lra: new RegExp('L\\W?R\\W?A' + to + N) };
  const amps = async (rep, signal) => {
    const votes = { rla: {}, lra: {} }, view = rep.view, rows = [];
    const vote = list => {
      const t = list.sort((a, b) => a.x0 - b.x0).map(w => w.t).join(' ').replace(/,/g, '.'), both = t.match(BOTH);
      for (const [f, i, lo, hi] of [['rla', 1, 1, 80], ['lra', 2, 5, 400]]) { const v = parseFloat(both ? both[i] : (t.match(ONE[f]) || [])[1]); if (!rep[f] && v >= lo && v <= hi) { votes[f][v] = (votes[f][v] || 0) + 1; if (votes[f][v] > 1) rep[f] = { v }; } }
    };
    if (rep.rla && rep.lra) return rep;
    for (const tk of rep.tk) for (const w of tk.filter(x => /RLA|LRA/.test(x.a))) if (!rows.some(r => r.tk === tk && same(r, w))) { rows.push({ ...w, tk }); vote(tk.filter(x => same(x, w) && x.x0 >= w.x0)); }
    for (const A of rows.filter((r, i) => rows.findIndex(x => same(x, r)) === i).slice(0, 2)) {
      const line = A.tk.filter(w => same(w, A) && w.h < 1.8 * A.h && w.x0 >= A.x0 - A.h).sort((a, b) => a.x0 - b.x0), end = line.reduce((x, w) => w.x0 - x < 5 * A.h ? w.x1 : x, A.x1);
      const x = Math.max(0, A.x0 - A.h), y = Math.max(0, A.y0 - .5 * A.h), w = Math.min(view.width, Math.max(end, A.x0 + 14 * A.h) + 2 * A.h) - x, h = Math.min(view.height, A.y1 + .5 * A.h) - y;
      for (const tall of [46, 34, 60]) {
        if (rep.rla && rep.lra) break;
        const k = Math.min(3.5, tall / Math.max(8, A.h)), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
        c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); g.imageSmoothingQuality = 'high'; g.drawImage(view, x, y, w, h, 0, 0, c.width, c.height);
        vote(RCLabel._.toks(await RCLabel._.ocr(c, '7', '', signal))); c.width = c.height = 0;
      }
    }
    if (rep.rla && rep.lra && rep.lra.v <= rep.rla.v) rep.rla = rep.lra = null;
    rep.spots.amps = ampsAt(rep);
    return rep;
  };

  // ---- the close-up: that part of the photo itself, in color, turned upright and level, with a ring around each line that was read
  const close = rep => {
    const S = rep.spots, main = [S.model, S.serial].filter(Boolean); if (!main.length) return null;
    const view = rep.view, h = Math.max(...main.map(b => b.h)), rings = [...main, ...S.amps], more = (b, l, r, y) => ({ x: b.x - l * h, y: b.y - y * h, w: b.w + (l + r) * h, h: b.h + 2 * y * h });
    // what has to show: the model and the serial, with room for their labels on the left, and the RLA and LRA when that doesn't make them
    // small. The picture itself goes on past it, and fades out
    const both = more(around(main), 5.5, 1.8, 1.1), full = around([both, ...S.amps.map(b => more(b, .8, .8, .9))]), all = full.w < 1.35 * both.w && full.h < .75 * full.w ? full : both;
    // the same way js/label.js turned it: the box, turned, the slope taken out, brought to size, and lines that fanned out made level
    const { src, box } = rep.from, x0 = box[0] * src.width, y0 = box[1] * src.height, bw = (box[2] - box[0]) * src.width, bh = (box[3] - box[1]) * src.height, side = rep.turn % 180, s = view.width / (side ? bh : bw);
    // how far the photo goes past the box that was read, on the left, top, right and bottom, the way it's turned
    const past = [x0, y0, src.width - x0 - bw, src.height - y0 - bh].map(v => v * s), [l, t, r, b] = [0, 1, 2, 3].map(i => past[(i - rep.turn / 90 + 4) % 4]);
    const cut = (x0, y0, x1, y1) => { const x = Math.max(-l, x0), y = Math.max(-t, y0); return { x, y, w: Math.min(view.width + r, x1) - x, h: Math.min(view.height + b, y1) - y }; };
    const need = cut(all.x, all.y, all.x + all.w, all.y + all.h), mx = need.w * .8, my = Math.max(need.h * 2, need.w * .5), R = cut(need.x - mx, need.y - my, need.x + need.w + mx, need.y + need.h + my);
    const fan = rep.log.map(l => l.match(/^turn (\d+) ×([\d.]+): .*fan out (-?[\d.]+)° to (-?[\d.]+)°/)).find(m => m && Number(m[1]) === rep.turn && Math.abs(m[2] - s) < .011), tan = d => Math.tan(d * Math.PI / 180), at = (all.y + all.h / 2) / view.height;
    const m = fan ? tan(fan[3]) + (tan(fan[4]) - tan(fan[3])) * at : 0, k = Math.min(3, 1800 / R.w, 1400 / R.h), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.max(8, Math.round(R.w * k)); c.height = Math.max(8, Math.round(R.h * k));
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    g.setTransform(k, 0, 0, k, -R.x * k, -R.y * k); g.transform(1, -m, 0, 1, 0, m * view.width / 2);
    g.translate(view.width / 2, view.height / 2); g.rotate((rep.turn - rep.slope) * Math.PI / 180); g.scale(s, s); g.drawImage(src, -(x0 + bw / 2), -(y0 + bh / 2));
    const part = (b, p) => [(b.x - p - R.x) / R.w, (b.y - p - R.y) / R.h, (b.w + 2 * p) / R.w, (b.h + 2 * p) / R.h];
    return { canvas: c, ar: R.w / R.h, need: part(need, 0), rings: rings.map(b => part(b, h * .24)) };
  };

  RC.reader = {
    limit: 20e3, on: () => on, wake, knows, FAMILIES, load, read, lines, print, over, free, amps, close, far, clean, power,
    here: () => !!window.RCLabel, open: f => RCLabel.load(f), stop: () => { if (window.RCLabel) RCLabel.stop(); }
  };
})(window.RC = window.RC || {});
