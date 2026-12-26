// Photos. Each one is drawn again, smaller, on a canvas: the copies hold the picture and nothing about where or when it was taken.
// A call names its photos (call.photos) and the pictures are in rc2-photos. A photo of theirs or of a meter belongs to its call and goes
// away with it. The technician's own photo of a new part is named by what the app learned (learned.pics), and it's used every time.
//   one of call.photos: { id, s (which system), of (what it's of), t (its turn: the one picked last has the highest), fit (all of it has to
//   show: a screenshot, or the part of one with a capacitor's numbers) }
//   of: a part by its name, a reading by its check (amps, cap, capf, capb, capi), unit:out or unit:in, or a plain word
(RC => {
  // the bigger copy fills the iPad's picture without being stretched (the live app's size and quality), the small one is for rows
  const S = RC.store, C = RC.checks, BIG = 2048, SMALL = 400, HOUR = 36e5;

  // ---- copies
  // a canvas's picture as a JPEG no larger than max on its long side: { bytes, w, h }. toDataURL and not toBlob, because Chrome lets a
  // toBlob wait for a quiet moment, and a reading that starts right after it leaves none
  const copy = (src, max, quality) => {
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w0, h0)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    const s = atob(c.toDataURL('image/jpeg', quality).split(',')[1] || ''), bytes = new Uint8Array(s.length), o = { bytes, w: c.width, h: c.height }; for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    c.width = c.height = 0; return o;
  };
  const link = bytes => URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), url = (src, max) => link(copy(src, max, .85).bytes);
  // both copies of a photo from the device, the right way up: an <img> turns it the way it was held
  const two = async file => {
    const u = URL.createObjectURL(file), im = new Image();
    try { im.src = u; await im.decode(); const big = copy(im, BIG, .82); if (big.bytes.length < 100) throw 0; return { big, small: copy(im, SMALL, .72) }; }
    catch (e) { throw { code: 'photo' }; } finally { im.removeAttribute('src'); URL.revokeObjectURL(u); }
  };

  // ---- showing one: its address if it's here already, else '' and the page is drawn again once it is
  const here = new Map(), coming = new Set(), gone = new Set();
  const forget = k => { const u = here.get(k); if (u) URL.revokeObjectURL(u); here.delete(k); };
  const show = (k, bytes) => { forget(k); here.set(k, link(bytes)); const bigs = [...here.keys()].filter(x => !x.endsWith('.s')); if (bigs.length > 16) forget(bigs[0]); };
  const src = (id, small) => {
    const k = small ? id + '.s' : id; if (here.has(k)) return here.get(k);
    if (!coming.has(k)) { coming.add(k); S.photos.get(k).then(r => { coming.delete(k); if (r) show(k, r.bytes); else gone.add(id); RC.app.draw(); }, () => { coming.delete(k); }); }
    return here.get(id + '.s') || '';
  };

  // ---- which photo goes with what
  const list = call => call.photos || (call.photos = []), turn = call => 1 + Math.max(0, ...list(call).map(p => p.t));
  // the one that was said to be of this last
  const find = (si, of) => list(RC.app.call).filter(p => p.s === si && p.of === of && !gone.has(p.id)).sort((a, b) => b.t - a.t)[0] || null;
  // a compressor with its starting amps typed goes with a photo of the meter, everything else with a photo of the part
  const metered = (x, s) => x.checks.includes('comp') || x.mark === 'Compressor' && !!C.val(s, 'startAmps');
  const key = (x, s) => metered(x, s) ? 'amps' : x.part;
  const of = (x, s) => find(x.si, key(x, s)) || find(x.si, x.part);
  const fits = id => list(RC.app.call).some(p => p.id === id && p.fit);
  const own = name => { const id = RC.app.learned.pics[name]; return id && !gone.has(id) ? id : ''; };
  // which reading goes with a line on an option: the one behind its problem, else by what the line is. One with a photo leads
  const PROOF = { 'Hard start kit': ['amps'], 'New capacitor': ['cap', 'capf'], 'New blower capacitor': ['capb'], 'New inducer capacitor': ['capi'] };
  const proof = (l, x, s) => {
    if (x && metered(x, s)) return 'amps';
    const caps = x ? x.checks.filter(c => C.CAPS[c]) : []; if (caps.length) return caps.find(c => find(l.s, c)) || caps[0];
    const all = PROOF[l.n] || [], off = c => !!C.CAPS[c] && !!s.did[c] && RC.answers.get(s, c).kind === 'fault';
    return all.find(c => find(l.s, c) && off(c)) || all.find(c => find(l.s, c)) || all.find(off) || all[0] || '';
  };
  // what the customer reads beside a photo of the meter
  const says = (c, s) => {
    if (c === 'amps') { const start = C.val(s, 'startAmps'), run = C.val(s, 'amps'); return start ? `It pulled ${start} amps to start.` : run ? `It’s pulling ${run} amps.` : 'What your compressor pulled to start.'; }
    const g = s.did[c] ? RC.answers.get(s, c).gauge : null; return g ? `It measured ${g.value} µF. It’s rated for ${g.of} µF.` : 'What your capacitor measured.';
  };

  // ---- putting one in. what: { own (the line it's the new one of) } or { s, of }, and swap (the photo it takes the place of).
  // The picture is on the disk before anything names it. If the call can't be saved after that, the photo goes back out, which gives back
  // the room it took, and the call is saved without it.
  const full = () => Object.assign(new Error('no room'), { name: 'QuotaExceededError' });
  const drop = async ids => { for (const id of ids) { forget(id); forget(id + '.s'); } if (ids.length) await S.photos.drop(ids.flatMap(id => [id, id + '.s'])).catch(() => {}); };
  const put = async (pair, what) => {
    const A = RC.app, call = A.call, id = 'p' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(36).padStart(2, '0')).join(''), rec = c => ({ bytes: c.bytes.buffer, type: 'image/jpeg', w: c.w, h: c.h, put: Date.now() });
    await S.hold();
    await S.photos.put([[id, rec(pair.big)], [id + '.s', rec(pair.small)]]);
    show(id, pair.big.bytes); show(id + '.s', pair.small.bytes);
    const was = what.own ? A.learned.pics[what.own] : what.swap, before = list(call).slice();
    const name = () => { if (what.own) A.learned.pics[what.own] = id; else A.change(() => { call.photos = [...before.filter(p => p.id !== was), { id, s: what.s, of: what.of || '', t: turn(call), ...(pair.fit || pair.big.w < .52 * pair.big.h ? { fit: 1 } : {}) }]; }, true); };
    const back = () => { if (what.own) { if (was) A.learned.pics[what.own] = was; else delete A.learned.pics[what.own]; } else A.change(() => { call.photos = before; }, true); };
    A.adding = true;
    try {
      name(); if (what.own) A.keepLearned();
      if (!await S.waiting()) { back(); if (what.own) A.keepLearned(); await drop([id]); A.keep(); throw Object.assign(full(), { worse: !await S.waiting() }); }
    } finally { A.adding = false; }
    if (was) await drop([was]);
    return id;
  };

  // ---- the ones nobody names any more: a call that was deleted or that ran out, one that was swapped while the battery died. One that was
  // put here in the last hour is left alone, because another window may be putting it in a call right now
  const tidy = async () => {
    const A = RC.app; if (A.off) return;
    try {
      const all = await S.photos.names(); if (!all.length) return;
      const calls = [A.call, (A.undo || {}).call, ...A.done.map(x => x.call), ((await S.load('call')) || {}).call, ((await S.load('aside')) || {}).call], pics = [A.learned.pics, ((await S.load('learned')) || {}).pics];
      const named = new Set([...calls.flatMap(c => c && c.photos || []).map(p => p.id), ...pics.flatMap(p => Object.values(p || {}))]);
      for (const id of new Set(all.map(k => String(k).replace(/\.s$/, '')))) if (!named.has(id)) { const r = await S.photos.get(id + '.s'); if (!r || !(Date.now() - r.put < HOUR)) await drop([id]); }
    } catch (e) { /* the next start does it */ }
  };

  RC.photos = { copy, url, two, put, drop, tidy, src, list, turn, find, fits, key, of, own, proof, says };
})(window.RC = window.RC || {});
