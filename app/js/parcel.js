// One call in one file, on its way between the phone and the iPad. The file is a PDF with a page that says what to do with it (js/pdf.js), and
// the whole call is the one file inside it:
//   Runout Check call 1      what it's found by, and how it's laid out (FORM)
//   1234 9f86d081...         how long the head is, and its SHA-256
//   the head                 JSON: who made it and when, and every piece that follows, each with its size and its SHA-256
//   the pieces               the call as JSON, then its photos, the bytes just as they are on the device, the bigger copy and the small one
// All of it is checked byte for byte before anything is shown, and what the call is made of is checked again field by field, as if somebody
// else had written it. A call has to come out exactly as it went in, so FORM goes up by one whenever a call gets something new in it. An app
// that's older than the file then says to open it once with signal. FORM 1 is from Version 4 (js/older.js), 2 since Version 5.
(RC => {
  const C = RC.checks, W = RC.words, K = RC.call, FORM = 2, MARK = 'Runout Check call', TOP = 'Runout Check, one call', BIG = 4 * 1048576;
  const fail = code => { throw Object.assign(new Error(code), { code }); }, copy = v => JSON.parse(JSON.stringify(v));
  const enc = new TextEncoder(), ascii = b => new TextDecoder('latin1').decode(b);
  const sum = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');

  // ---- when it was, in words: 2:14 PM, and in front of it yesterday, Monday or December 20 when it wasn't today
  const DAY = 864e5, day0 = t => new Date(t).setHours(0, 0, 0, 0), us = (t, o) => new Date(t).toLocaleString('en-US', o).replace(/[\u202f\u00a0]/g, ' ');
  const clock = t => us(t, { hour: 'numeric', minute: '2-digit' });
  const when = (t, now = Date.now()) => { const ago = Math.round((day0(now) - day0(t)) / DAY); return (ago === 0 ? '' : ago === 1 ? 'yesterday ' : ago > 1 && ago < 7 ? us(t, { weekday: 'long' }) + ' ' : us(t, { month: 'long', day: 'numeric' }) + ' ') + 'at ' + clock(t); };

  // ---- the call as it goes along. What only this device needs stays here: when it was sent, what still gets asked, and what waits for a line
  // that isn't on here (call.typed). Its log goes beside it (js/merge.js). What the call shows because this device learned it (their words, what they recommend, a price) is written in, as call.from
  const pack = (call, M) => {
    const { sent, log, asks, typed, from, ...c } = copy(call), f = K.shows(call, M);
    return { ...c, photos: c.photos || [], ...(f ? { from: f } : {}) };
  };

  // ---- the page to read. pic draws a line with letters the PDF's fonts don't have
  const INK = '#0d1217', SOFT = '#46505c', SIDE = 72, WIDE = 960, HIGH = 600;
  const page = (call, by, at, pic) => {
    const lines = [], room = WIDE - 2 * SIDE; let y = 0;
    const put = (t, size, bold, c, gap, x = SIDE, rows = 1) => {
      if (!t) return;
      if (!RC.pdf.plain(t)) { const p = pic(t, bold, c), s = Math.min(size, room * p.px / p.w); lines.push({ t, x, y: y += gap, size: s, bold, c, pic: p }); return; }
      // as many words on a line as fit, and smaller letters when that takes too many lines
      for (let s = size; ; s *= .92) {
        const out = ['']; for (const w of t.split(' ')) { const now = out[out.length - 1], next = now ? now + ' ' + w : w; if (now && RC.pdf.wide(next, s) > room) out.push(w); else out[out.length - 1] = next; }
        if (out.length > rows && s > size * .5 || out.some(l => RC.pdf.wide(l, s) > room) && s > size * .2) continue;
        out.slice(0, rows).forEach((l, i) => lines.push({ t: l, x, y: y += i ? s * 1.16 : gap, size: s, bold, c })); return;
      }
    };
    put(`Call from your ${by}`, 22, false, SOFT, 0);
    put(call.name || call.addr || 'No name yet', 46, true, INK, 56, SIDE, 2);
    if (call.name) put(call.addr, 26, false, INK, 42, SIDE, 2);
    put(`Sent ${us(at, { weekday: 'long', month: 'long', day: 'numeric' })} at ${clock(at)}`, 22, false, SOFT, 38);
    const rule = y += 34;
    ['Close this.', 'Open Runout Check.', by === 'phone' ? 'Tap Open the call from my phone.' : 'On a new call, tap Open a call.', by === 'phone' ? 'Pick this file. It’s in Downloads.' : 'Pick this file. It’s in Downloads, or in your Drive.'].forEach((t, i) => { put(i + 1 + '.', 28, true, INK, i ? 46 : 54); put(t, 28, false, INK, 0, SIDE + 42); });
    // in the middle of the page, from the top of the first line to the bottom of the last
    const down = (HIGH - y - 18) / 2 + 12; for (const l of lines) l.y += down;
    return { lines, boxes: [{ x: SIDE, y: rule + down, w: room, h: 1.5, c: '#d2d9e0' }] };
  };
  const nameOf = (call, at) => { const who = (call.name || call.addr).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').slice(0, 40).replace(/^[ .]+|[ .]+$/g, ''); return `Call${who ? ' for ' + who : ''}, ${us(at, { month: 'short', day: 'numeric' })}, ${clock(at).replace(':', '-')}.pdf`; };

  // ---- making the file. o: { call (its log up to date), learned, dev (this device's name), by, at, app, photo: id => { bytes, w, h } or nothing,
  //   pic, had: the photos that were read for the last one, so making it again takes no time }
  // Hands back { file, call (what's in it), lost (photos that weren't on the device any more) }
  const make = async o => {
    const call = pack(o.call, o.learned), log = copy(o.call.log), asked = Object.assign({}, ...RC.merge.open(o.call).map(q => q.d)), pieces = [], data = [], own = {}, had = o.had || new Map(), at = o.at; let lost = 0;
    const one = async id => {
      if (!had.has(id)) { const two = [await o.photo(id), await o.photo(id + '.s')]; if (!two.every(r => r && r.bytes)) return false; had.set(id, await Promise.all(two.map(async (r, i) => ({ k: id + (i ? '.s' : ''), size: r.bytes.byteLength, sum: await sum(r.bytes), w: r.w, h: r.h, data: new Blob([r.bytes]) })))); }
      for (const { data: d, ...p } of had.get(id)) { pieces.push(p); data.push(d); }
      return true;
    };
    // a photo that isn't on this device any more says nothing about it. It wasn't taken off the call, so it stays on the other one
    const all = []; for (const p of call.photos) if (await one(p.id)) all.push(p); else { lost++; delete log.at[JSON.stringify(['photo', p.id])]; }
    call.photos = all;
    // their own photo of a new part goes along when the part is on the call
    for (const n of K.uniq(call.os.flatMap(x => x.it.map(l => l.n)))) { const id = (o.learned.pics || {})[n]; if (id && await one(id)) own[n] = id; }
    const body = enc.encode(JSON.stringify({ call, log, asked, own }));
    const head = enc.encode(JSON.stringify({ app: o.app, dev: o.dev, by: o.by, at, pieces: [{ k: 'call', size: body.length, sum: await sum(body) }, ...pieces] }));
    const start = enc.encode(`${MARK} ${FORM}\n${head.length} ${await sum(head)}\n`), inside = [start, head, body, ...data], who = call.name || call.addr;
    const parts = RC.pdf.make({ w: WIDE, h: HIGH, at, mark: TOP, title: who ? 'Call for ' + who : 'Call', ...page(call, o.by, at, o.pic), name: 'Runout Check call.bin', about: 'The whole call. Runout Check opens it.', inside, long: inside.reduce((a, b) => a + (b.size === undefined ? b.length : b.size), 0) });
    return { file: new File(parts, nameOf(call, at), { type: 'application/pdf', lastModified: at }), call, lost };
  };

  // ---- a call as it should be: what isn't known is left out, and a call that can't be one is refused. What this app made comes through as it is
  const is = x => !!x && typeof x === 'object' && !Array.isArray(x), list = (x, most) => Array.isArray(x) && x.length <= most ? x : fail('broken');
  const str = (v, most = 20000) => typeof v === 'string' ? v.slice(0, most) : '', int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : lo, time = v => Number.isFinite(v) && v > 0 ? v : 0;
  const box = (o, ok, to = v => v) => Object.fromEntries(Object.entries(is(o) ? o : {}).filter(([k, v]) => ok(k, v)).map(([k, v]) => [k, to(v, k)]));
  const some = (o, ...keys) => Object.fromEntries(keys.filter(k => typeof o[k] === 'string').map(k => [k, str(o[k])]));
  const number = v => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.length < 16 && /\d/.test(v) && !Number.isNaN(Number(v)), one = () => 1;
  const checkOf = k => Object.hasOwn(C.LIST, k), spot = k => checkOf(k) || k.startsWith('p:') && Object.hasOwn(W.PARTS, k.slice(2)), PLACES = ['out', 'in', 'coil'], STATES = ['Good', 'Needs attention', 'Missing'];
  const reading = (f, v) => Object.hasOwn(C.FIELDS, f) && (C.FIELDS[f].choices ? C.FIELDS[f].choices.some(c => c[0] === String(v)) : number(v) || !!C.FIELDS[f].ol && v === 'OL');
  const system = (s, old) => {
    if (!is(s)) fail('broken');
    const asked = k => { const i = k.indexOf('.'); return checkOf(k.slice(0, i)) && Object.hasOwn(C.FIELDS, k.slice(i + 1)); };
    return {
      units: box(s.units, (p, u) => PLACES.includes(p) && is(u) && RC.plate.PLACE[u.kind] === p, u => some(u, 'kind', 'model', 'serial', 'rla', 'lra', 'brand', 'refr')),
      v: box(s.v, reading), skip: box(s.skip, asked, one), did: box(s.did, checkOf, one), marks: box(s.marks, (p, v) => Object.hasOwn(W.PARTS, p) && STATES.includes(v)), left: box(s.left, spot, one),
      fixes: box(s.fixes, (k, x) => spot(k) && is(x) && (x.id === undefined || Object.hasOwn(W.PROBLEMS, x.id) || typeof x.id === 'string' && x.id.startsWith('part:') && Object.hasOwn(W.PARTS, x.id.slice(5))), x => some(x, 'id', 'name', 'reads', 'rec')),
      ...(old && (s.run === 'cool' || s.run === 'heat') ? { run: s.run } : {}),
      ...(is(s.old) ? { old: box(s.old, (k, v) => checkOf(k) && Array.isArray(v), v => list(v, 50).filter(x => typeof x === 'string' && x.length < 2000)) } : {}) // what was a problem before Version 5 (js/older.js)
    };
  };
  const clean = c => {
    if (!is(c) || !/^c[a-z0-9]{6,24}$/.test(c.id)) fail('broken');
    const T = v => typeof v === 'string', v = c.v === 2 ? 2 : 1, sys = list(c.sys, K.MOST).map(s => system(s, v < 2)); if (!sys.length) fail('broken');
    const line = l => is(l) && typeof l.n === 'string' && l.n ? { n: str(l.n), p: l.p === '' || number(l.p) ? l.p : '', k: str(l.k, 80), s: int(l.s, 0, sys.length - 1), ...some(l, 'is', 'does'), ...(l.typed ? { typed: 1 } : {}) } : fail('broken');
    const os = list(c.os, 40).map(o => is(o) && /^o[a-z0-9]{1,24}$/.test(o.id) && K.TIERS.includes(o.t) ? { id: o.id, t: o.t, it: list(o.it, 200).map(line), ...(o.cut ? { cut: list(o.cut, 400).filter(T) } : {}) } : fail('broken'));
    if (!os.length || new Set(os.map(o => o.id)).size < os.length) fail('broken');
    const photos = list(c.photos || [], 2000).map(p => is(p) && /^p[a-z0-9]{8,40}$/.test(p.id) ? { id: p.id, s: int(p.s, 0, K.MOST - 1), of: str(p.of, 200), t: int(p.t, 0, 1e9), ...(p.fit ? { fit: 1 } : {}) } : fail('broken'));
    if (new Set(photos.map(p => p.id)).size < photos.length) fail('broken');
    const F = is(c.from) ? c.from : null;
    return {
      v, id: c.id, made: time(c.made), changed: time(c.changed), name: str(c.name), addr: str(c.addr), why: str(c.why), ...(c.side === 'heat' || c.side === 'cool' ? { side: c.side } : {}), at: int(c.at, 0, sys.length - 1), sys, os, keys: list(c.keys || [], 400).filter(T), touched: !!c.touched, rec: os.some(o => o.id === c.rec) ? c.rec : os[0].id, photos, ...(c.old && T(c.old) ? { old: str(c.old, 80) } : {}),
      ...(F ? { from: { words: box(F.words, (k, w) => is(w) && T(w.name), w => some(w, 'name', 'reads')), rec: box(F.rec, (k, v) => T(v), v => str(v)), price: box(F.price, (k, v) => number(v)) } } : {})
    };
  };

  const DEV = /^d[a-z0-9]{8,30}$/, count = n => Number.isInteger(n) && n > 0, thing = k => { try { return k.length < 25000 && Array.isArray(JSON.parse(k)); } catch (e) { return false; } };
  const cleanLog = l => ({ seen: box((l || {}).seen, (d, n) => DEV.test(d) && count(n)), at: box((l || {}).at, (k, d) => thing(k) && Array.isArray(d) && typeof d[0] === 'string' && (DEV.test(d[1]) && count(d[2]) || d[1] === '' && d[2] === 0), d => d[3] === 1 ? d.slice(0, 4) : d.slice(0, 3)) });

  // ---- opening one. Hands back { app, dev, by, at, call, log, asked, own, photo: id => { bytes, w, h } }, or throws a code:
  //   none (there's no call in it), old (the live app made it), newer, cut (only a part of it is there), broken, read (the device can't open it)
  const open = async file => {
    const bytes = async (a, b) => { try { return new Uint8Array(await file.slice(a, b).arrayBuffer()); } catch (e) { return fail('read'); } };
    const json = b => { try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b)); } catch (e) { return fail('broken'); } };
    let top = '', at = -1, form = 0;
    for (let a = 0; a < file.size && at < 0; a += BIG) {
      const t = ascii(await bytes(a, Math.min(file.size, a + BIG + 64))), m = t.match(/Runout Check call (\d{1,6})\n/); if (!a) top = t.slice(0, 4096);
      if (m) { at = a + m.index + m[0].length; form = Number(m[1]); }
    }
    if (at < 0) fail(/^\s*\{[^]{0,600}?"kind"\s*:\s*.runout-job/.test(top) ? 'old' : !file.size || top.includes(TOP) ? 'cut' : 'none');
    if (form > FORM) fail('newer');
    const m = ascii(await bytes(at, Math.min(file.size, at + 90))).match(/^(\d{1,8}) ([0-9a-f]{64})\n/); if (!m) fail(file.size < at + 90 ? 'cut' : 'broken');
    const h0 = at + m[0].length, h1 = h0 + Number(m[1]); if (h1 > file.size) fail('cut');
    const raw = await bytes(h0, h1); if (await sum(raw) !== m[2]) fail('broken');
    const head = json(raw), P = is(head) ? list(head.pieces, 6000) : fail('broken');
    if (!P.length || !P.every(p => is(p) && typeof p.k === 'string' && Number.isInteger(p.size) && p.size >= 0) || P[0].k !== 'call') fail('broken');
    const where = new Map(); let end = h1; for (const p of P) { where.set(p.k, { ...p, a: end, b: end += p.size }); }
    if (end > file.size) fail('cut');
    let body = null; for (const p of where.values()) { const b = await bytes(p.a, p.b); if (await sum(b) !== p.sum) fail('broken'); if (p.k === 'call') body = json(b); }
    if (!is(body) || !DEV.test(head.dev)) fail('broken');
    const call = clean(body.call), whole = id => where.has(id) && where.has(id + '.s'); if (!call.photos.every(p => whole(p.id))) fail('broken');
    const log = cleanLog(body.log), asked = box(body.asked, (k, d) => thing(k) && Array.isArray(d) && DEV.test(d[0]) && count(d[1]), d => d.slice(0, 2));
    return {
      app: int(head.app, 0, 1e6), dev: head.dev, by: ['phone', 'iPad'].includes(head.by) ? head.by : 'device', at: time(head.at), call: RC.older(call, log, asked),
      log, asked, own: box(body.own, (k, id) => whole(id)),
      photo: async id => { const p = where.get(id); return { bytes: (await bytes(p.a, p.b)).buffer, w: int(p.w, 1, 1e5), h: int(p.h, 1, 1e5) }; }
    };
  };

  RC.parcel = { FORM, make, open, pack, clean, clock, when, nameOf };
})(window.RC = window.RC || {});
