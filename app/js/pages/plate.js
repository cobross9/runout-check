// A unit and its plate: the unit's own page, scanning the plate with the camera or from a photo, looking over what it read, fixing it, and
// typing it. Nothing goes into the call before Use it.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, P = RC.pages, D = RC.acts, I = RC.inputs, clean = RC.plate.clean, PLACE = RC.plate.PLACE;
  const ASKS = { out: 'What’s outside?', in: 'What’s inside?', coil: 'Which coil is on it?' }, KINDS = { out: ['ac', 'hp'], in: ['furnace', 'ah'], coil: ['coil'] }, ALL = ['ac', 'hp', 'furnace', 'ah', 'coil'];
  A.PLACES = Object.keys(KINDS);
  // what stands at a place on this system, by name and by picture. 'any' is a plate scanned before a unit was tapped
  A.kindAt = (s, place) => place === 'out' ? (C.isHP(s) ? 'Heat pump' : 'Condenser') : place === 'in' ? (RC.pics.handler(s) ? 'Air handler' : 'Gas furnace') : 'Evaporator coil';
  A.picAt = (s, place) => place === 'coil' ? 'evaporator-coil' : place === 'in' ? RC.pics.group('fur', s) : 'outdoor-unit';
  const PIC = { ac: 'outdoor-unit', hp: 'outdoor-unit', furnace: 'gas-furnace', ah: 'air-handler', coil: 'evaporator-coil' };
  const spot = (key, any) => { const k = A.part(key); return k && (KINDS[k.id] || any && k.id === 'any') ? k : null; };
  // a plate's pages go back to the page it was started from: the unit's own, or the call
  const home = key => RC.nav.last('#/unit/' + key, '#/call') || '#/call';

  // ---- one unit's own page. Fault codes, manuals and specs will go here one day.
  P.unit = key => {
    const k = spot(key); if (!k) return null;
    const { s, n, id: place } = k, u = s.units[place], recent = u ? [] : A.recent.filter(r => PLACE[r.kind] === place).slice(0, 4);
    const row = (l, v, wide) => v ? `<div${wide ? ' class="wide"' : ''}><span>${l}</span><b>${U.esc(v)}</b></div>` : '';
    const last = A.call.sys[A.call.sys.length - 1], more = u && place === 'out' && A.call.sys.length < RC.call.MOST && Object.keys(last.units).length;
    const way = (t, icon, o) => U.btn('', o, U.icon(icon) + `<span>${t}</span>`);
    return {
      name: 'unit', title: A.kindAt(s, place), step: 0, back: '#/call', picture: U.one(A.picAt(s, place)),
      words: U.kicker(A.on(A.kindAt(s, place), n)) + U.h(u ? RC.plate.name(u) : ASKS[place])
        + (u ? `<div class="plate">${row('Model', u.model, !u.serial)}${row('Serial', u.serial, !u.model)}${row('RLA', u.rla && u.rla + ' A')}${row('LRA', u.lra && u.lra + ' A')}</div>` : '')
        + `<div class="ways">${way('Scan plate', 'scan', { go: '#/scan/' + key })}${way('From a photo', 'picture', { act: 'fromPhoto:' + key })}${way('Type it', 'pen', { go: '#/plate/' + key })}</div>`
        + (recent.length ? U.p('Or pick one') + U.rows(recent.map(r => ({ t: `${RC.plate.name(r)}, ${RC.plate.says(r, place).split(/[,.] /)[0].replace(/\.$/, '').toLowerCase()}`, act: `pickUnit:${key}:${A.recent.indexOf(r)}` }))) : '')
        + (more ? U.link('This house has another system', { act: 'addSystem' }) : ''),
      foot: u ? U.big('Keep it', { act: 'toCall' }) : U.big('Skip this one', { act: 'toCall', dim: true })
    };
  };
  D.toCall = () => RC.nav.back('#/call');
  D.addSystem = () => { A.change(c => { c.sys.push(RC.call.system()); c.at = c.sys.length - 1; }, true); RC.nav.go('#/call'); };
  const putUnit = (n, u) => {
    const s = A.call.sys[n - 1], place = PLACE[u.kind], old = s.units[place];
    A.change(() => {
      // an air handler has its own coil inside, and a coil by itself only goes with a gas furnace
      if (u.kind === 'ah') delete s.units.coil;
      if (place === 'coil' && RC.pics.handler(s)) delete s.units.in;
      s.units[place] = u;
      const p = RC.plate.read(u, place);
      // the plate in hand leads over what was picked before it was there
      if (place === 'out') { for (const f of ['rla', 'lra']) if (u[f]) delete s.v[f]; if (!old || old.model !== u.model || u.refr && u.refr !== old.refr) for (const [f, v] of [['refr', p.refr], ['stages', p.stages]]) if (v) delete s.v[f]; }
      if (place === 'coil' && p.meter) delete s.v.meter;
    }, true);
    A.now.plate = null; A.now.lit = n + '.' + place;
    if (u.model) A.seen(u);
    RC.nav.back('#/call');
  };
  D.pickUnit = (key, i) => { const r = A.recent[Number(i)]; if (r) putUnit(Number(key.split('.')[0]), { kind: r.kind, model: r.model, serial: '', rla: '', lra: '' }); };

  // ---- a plate in hand, typed or read: A.now.plate, saved with the page it's on.
  //   key, kind (picked), model, serial, rla, lra, brand and refr (printed on it), was (there was a unit already)
  //   got  only when it was read: { model, serial (as it read them), ask (near misses nobody has looked at yet), mean (what it could be
  //        instead), doubt (model or serial, when it's worth a look), also (every way it was read), kinds (what the plate's words leave) }
  const draft = (key, s, place) => { if (!A.now.plate || A.now.plate.key !== key) { const u = s.units[place]; A.now.plate = { key, kind: '', model: '', serial: '', rla: '', lra: '', ...u, was: !!u }; } return A.now.plate; };
  // What it comes down to: which kind, whether that has to be asked, where it goes, and what it takes the place of
  const sum = d => {
    const { s, id: place } = A.part(d.key), had = s.units[place], base = KINDS[place], got = d.got, printed = got || had && clean(had.model) === clean(d.model) ? { brand: d.brand, refr: d.refr } : {};
    const u = { model: d.model, serial: d.serial, ...printed }, t = d.model ? RC.plate.read(u, base && place) : {}, torn = !!got && RC.plate.torn(d.model), sure = !!(t.sure && t.kind) && !torn, says = got ? got.kinds : [];
    // the model decides. When it can't say, it's asked once, with the first one that fits picked already
    const choices = !base || torn || says.some(k => !base.includes(k)) ? ALL : base, fits = choices.filter(k => !says.length || says.includes(k));
    const kind = sure ? t.kind : d.kind || (torn ? '' : fits.length === 1 || base ? fits.find(k => !base || base.includes(k)) || fits[0] : '');
    const at = PLACE[kind] || '', old = s.units[at], other = old && old.model && d.model && clean(old.model) !== clean(d.model), asks = !!got && !!other && clean(got.model) !== clean(d.model);
    const gone = other && !asks && !(d.was && at === place) ? old : kind === 'coil' && RC.pics.handler(s) ? s.units.in : null;
    const takes = gone ? `It takes the place of ${gone.model ? RC.plate.name(gone) : 'the air handler'}.` : kind === 'ah' && s.units.coil ? 'An air handler has its own coil, so the evaporator coil comes out.' : '';
    const unit = { kind, ...u }, size = t.sizeOnly && t.tons && !sure ? `The size digits say ${t.tons} ton. Check it.` : '';
    return { place, kind, sure, choices: choices.length > 1 ? choices : [], at, old, asks, takes, unit, name: clean(d.model).length > 4 ? RC.plate.name(unit) : '', says: [d.model || d.serial ? RC.plate.says(unit, at || place) : '', size].filter(Boolean).join(' ') };
  };
  const amps = (v, lo, hi) => { const x = (String(v).match(/\d+(?:\.\d+)?/) || [''])[0]; return x && Number(x) >= lo && Number(x) <= hi ? x : ''; };
  // The unit it makes. keep: the same unit as the one that's in, so what this plate didn't give stays
  const made = (d, x, keep) => {
    const out = x.at === 'out', u = { kind: x.kind, model: d.model.trim(), serial: d.serial.trim(), rla: out ? amps(d.rla, 1, 80) : '', lra: out ? amps(d.lra, 5, 400) : '' };
    if (x.unit.brand) u.brand = x.unit.brand;
    if (out && x.unit.refr) u.refr = x.unit.refr;
    return keep ? { ...keep, ...Object.fromEntries(Object.entries(u).filter(([, v]) => v)) } : u;
  };
  const chips = x => x.sure || !x.choices.length ? '' : U.chips(x.choices.map(k => ({ t: RC.plate.KINDS[k], on: x.kind === k, act: 'kind:' + k })));

  // ---- typing it, or fixing what was read
  P.plate = key => {
    const k = spot(key, !!(A.now.plate && A.now.plate.key === key && A.now.plate.got)); if (!k) return null;
    const { s, n } = k, d = draft(key, s, k.id), got = d.got, x = sum(d), any = !!(d.model || d.serial), at = x.at || k.id, out = at === 'out', off = d.was && !any;
    // it didn't read it the same way every time: the other ways are one tap away, right under the field
    const ways = f => got && got.also[f].length > 1 ? `<div class="chips wide tight" role="group" aria-label="How it was read">${U.chipsIn(got.also[f].map((v, i) => ({ t: v, on: clean(v) === clean(d[f]), act: `also:${f}:${i}` })))}</div>` : '';
    const caps = 'autocapitalize="characters" autocorrect="off" spellcheck="false" data-caps', num = 'inputmode="decimal"', field = (l, f, o) => U.field(l, 'plate:' + f, d[f], { ...o, focus: got ? A.now.fix === f : f === 'model' && !d.model });
    return {
      name: 'plate', title: got ? 'Fix it' : 'Type the plate', step: 0, back: got ? '#/read/' + key : home(key), cls: 'no-pic-phone', picture: got && closeUp(key) || U.one(PIC[x.kind] || A.picAt(s, at)),
      words: U.kicker(got ? 'Fix it' : A.on(RC.plate.KINDS[x.kind], n)) + U.h(x.name || 'What’s on the plate?') + U.p([x.says, x.takes].filter(Boolean).join(' '))
        + `<div class="pair">${field('Model', 'model', { wide: true, set: caps })}${ways('model')}${field('Serial', 'serial', { wide: true, set: caps, last: !out })}${ways('serial')}${out ? field('RLA', 'rla', { set: num }) + field('LRA', 'lra', { set: num, last: true }) : ''}</div>`
        + chips(x),
      foot: off ? U.big('Take it off', { act: 'takeOff' }) : U.big('Use it', { act: got ? 'useRead' : 'usePlate', dim: !any || !x.kind })
    };
  };
  I.plate = (v, f) => { const d = A.now.plate; d[f] = f === 'model' || f === 'serial' ? v.toUpperCase() : v; if (d.got) looked(f); A.hold(); };
  D.also = (f, i) => { const d = A.now.plate; d[f] = d.got.also[f][Number(i)]; looked(f); A.hold(); };
  D.kind = k => { A.now.plate.kind = k; A.hold(); };
  D.usePlate = () => { const d = A.now.plate, x = sum(d); if (d.model.trim() || d.serial.trim()) putUnit(A.part(d.key).n, made(d, x)); };
  D.takeOff = () => { const k = A.part(A.now.plate.key); A.change(() => { delete k.s.units[k.id]; }, true); A.now.plate = null; RC.nav.back('#/call'); };
  D.typeIt = key => { const to = key.replace('.any', '.out'); A.now.plate = null; RC.nav.swap('#/plate/' + to); };

  // ---- the photo in hand, the reading of it and its close-up. The pictures are only in memory; what was read is saved with the page.
  //   step  read (reading it), none (nothing found: the box), bad (it couldn't be opened or read), got
  let M = null, ctl = null, count = 0;
  const drop = () => {
    if (ctl) ctl.abort(); ctl = null; if (!M) return;
    for (const u of [M.url, M.close && M.close.url]) if (u) URL.revokeObjectURL(u);
    RC.reader.free(M.rep); if (M.src) M.src.width = M.src.height = 0;
    M = null;
  };
  const fresh = key => { drop(); A.now.plate = null; return M = { key, id: ++count, step: 'read', first: !RC.reader.warm, box: [.1, .25, .9, .75], tried: false, src: null, url: '', ar: 4 / 3, why: '' }; };
  const toRead = key => { const to = '#/read/' + key, now = RC.nav.here(); if (now === to) A.draw(); else if (now.startsWith('#/scan/')) RC.nav.swap(to); else RC.nav.go(to); };
  // the brands on the call, the one of the unit that was tapped first: a lead for reading a serial's date, never proof
  const brands = key => { const { s, id } = A.part(key); return RC.call.uniq([id, 'in', 'out', 'coil'].map(p => s.units[p] && RC.plate.read(s.units[p], p).brand)); };
  const painted = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
  // open: hands over the photo as a canvas. had: what the camera had read by itself before this photo was taken
  const take = async (key, open, had) => {
    const m = fresh(key); toRead(key);
    try {
      m.src = await open(); if (M !== m) return;
      shown(m); A.draw();
      await reading(m, [0, 0, 1, 1], had);
    } catch (e) { trouble(m, e); }
  };
  const shown = m => { m.ar = m.src.width / m.src.height; m.url = RC.photos.url(m.src, 2048); };
  // the camera gave up on it: straight to the box, which starts where the plate was held
  const askBox = (key, x) => { const m = fresh(key); m.src = x.src; shown(m); m.step = 'none'; if (x.box && x.box[2] - x.box[0] > .1 && x.box[3] - x.box[1] > .05) m.box = x.box; toRead(key); };
  const trouble = (m, e) => { if (M !== m || e && e.code === 'cancelled') return; m.step = 'bad'; m.why = e && e.code || ''; A.draw(); };
  const reading = async (m, box, had) => {
    if (m.step !== 'read') { m.step = 'read'; A.draw(); }
    ctl = new AbortController(); await painted(); if (M !== m) return;
    // it stops by itself after about 20 seconds: that's a plate it couldn't find, and the box helps
    const rep = await RC.reader.read(m.src, box, { signal: ctl.signal, brands: brands(m.key) }).catch(e => { if (e && e.code === 'slow') return null; throw e; }); if (M !== m) return RC.reader.free(rep);
    const near = r => r.near || {}, model = r => !!r && !!(r.model || near(r).model), found = r => model(r) || !!r && !!(r.serial || near(r).serial);
    // the camera had the model already and this photo doesn't: what the camera read is the better one
    if (had && !model(rep)) { RC.reader.free(rep); settle(m, had); return A.hold(); }
    if (!found(rep)) { RC.reader.free(rep); m.step = 'none'; m.tried = m.asked; return A.draw(); }
    settle(m, rep); A.hold();
  };
  const text = (f, max) => f ? String(f.v).toUpperCase().replace(/[^A-Z0-9\-/ ]/g, '').trim().slice(0, max) : '';
  const WORDS = { 0: ['a zero', 'zeros'], 1: ['a one', 'ones'], 2: ['a 2', '2s'], 5: ['a 5', '5s'], 7: ['a 7', '7s'], 8: ['an 8', '8s'] }, say = (c, many) => WORDS[c] ? WORDS[c][many ? 1 : 0] : 'the letter ' + c;
  // why a near miss could be this one: "Zeros in place of the letter O"
  const why = (from, to) => {
    const a = clean(from), b = clean(to), pairs = {}; if (a.length !== b.length) return 'Another way it was read';
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) pairs[b[i] + a[i]] = (pairs[b[i] + a[i]] || 0) + 1;
    const L = Object.keys(pairs).map(p => say(p[0], pairs[p] > 1) + ' in place of ' + say(p[1], pairs[p] > 1)); return L.length && L.length < 3 ? L.join(', and ').replace(/^./, c => c.toUpperCase()) : 'Another way it was read';
  };
  const settle = (m, rep) => {
    const near = rep.near || {}, mo = rep.model || near.model, se = rep.serial || near.serial, model = text(mo, 32), serial = text(se, 24).replace(/ /g, ''), pt = RCLabel.plateType((rep.words || {}).hits || {}, 2);
    // what it could be instead: its own suggestions first, then the other ways it was read. Nothing is offered for one the app knows
    const mean = (f, as, on, max) => f && on ? [...(f.sug || []).map(x => text(x, max)), ...(f.alts || []).map(x => text(x, max))].filter((v, i, L) => v && clean(v) !== clean(as) && L.findIndex(y => clean(y) === clean(v)) === i).slice(0, 3).map(v => ({ v, m: why(as, v) })) : [];
    // every way it was read, the one it settled on first. A slash in a serial is a 7 that was read wrong, or a mark beside it
    const also = (f, as, max) => { const slash = /\//.test(as) && f === se ? [as.replace(/\//g, ''), as.replace(/\//g, '7')].sort((a, b) => Math.abs(a.length - 10) - Math.abs(b.length - 10)) : []; return f ? [as, ...slash, f.fixed ? text({ v: f.read }, max) : '', ...(f.alts || []).map(x => text(x, max))].filter((v, i, L) => v && L.findIndex(y => clean(y) === clean(v)) === i).slice(0, 3) : []; };
    // worth a look: a model the app doesn't know, or knows only after changing a character. And a serial that's odd
    const known = !!(rep.model && rep.model.known), odd = !!mo && !known && (!rep.model || (mo.sug || []).length > 0), doubt = [(!known || rep.model.fixed) && 'model', (!!se && !rep.serial || serial.includes('/')) && 'serial'].filter(Boolean);
    m.rep = rep; m.step = 'got'; m.src = m.src || rep.from.src;
    const c = RC.reader.close(rep); if (c) { m.close = { url: RC.photos.url(c.canvas, 1800), ar: c.ar, need: c.need, rings: c.rings }; c.canvas.width = c.canvas.height = 0; }
    A.now.plate = {
      key: m.key, kind: '', model, serial, rla: rep.rla ? String(rep.rla.v) : '', lra: rep.lra ? String(rep.lra.v) : '', refr: RC.plate.refr(rep.refr && rep.refr.v), brand: rep.brand ? RC.reader.knows.brandKey(rep.brand) : '', was: false,
      got: { model, serial, doubt, ask: [odd && 'model', !!se && !rep.serial && 'serial'].filter(Boolean), mean: { model: mean(mo, model, odd, 32), serial: mean(se, serial, !rep.serial, 24) }, also: { model: also(mo, model, 32), serial: also(se, serial, 24).map(v => v.replace(/ /g, '')) }, kinds: pt.pkg ? [] : pt.set || [] }
    };
    RC.reader.warm = true;
  };

  // ---- the camera
  const NO = { denied: ['The camera is turned off', 'Allow it for this app in your settings, use a photo, or type it.'], nocam: ['There’s no camera here', 'Use a photo, or type it.'], none: ['This browser can’t show the camera', 'Use a photo, or type it.'], busy: ['The camera didn’t start', 'Another app may be using it. Try again, use a photo, or type it.'] };
  P.scan = key => {
    const k = spot(key, true); if (!k) return null;
    const cam = RC.camera.at, no = NO[cam.why], base = { name: 'scan', title: 'Scan plate', step: 0, back: home(key), on: no ? 'no' : '' }, type = U.link('Type it', { act: 'typeIt:' + key });
    if (no) return { ...base, picture: U.one(A.picAt(k.s, k.id)), words: U.kicker('Scan plate') + U.h(no[0]) + U.p(no[1]) + U.links([/denied|busy/.test(cam.why) ? U.link('Try again', { act: 'camAgain' }) : '', type]), foot: U.big('From a photo', { act: 'fromPhoto:' + key }) };
    return {
      ...base,
      picture: `<div class="cam"><video autoplay muted playsinline disablepictureinpicture aria-label="What the camera sees"></video><div class="guide"><i></i><i></i><i></i><i></i></div></div>${cam.canLight ? U.btn('how light', { act: 'camLight' }, U.icon('light') + '<span>Light</span>', ` aria-pressed="${cam.light}"`) : ''}${cam.says ? `<p class="cam-says" role="status">${U.esc(cam.says)}</p>` : ''}`,
      words: U.kicker(k.id === 'any' ? 'Scan plate' : A.on(A.kindAt(k.s, k.id), k.n)) + U.h('Fit the plate in the box') + U.p('It reads by itself.') + type,
      foot: U.big('Take a photo', { act: 'snap:' + key, dim: !cam.on || cam.taking }),
      after: () => { const el = document.querySelector('.cam'); RC.camera.start(el.querySelector('video'), el.querySelector('.guide'), { brands: brands(key), done: rep => { const m = fresh(key); m.src = rep.from.src; settle(m, rep); toRead(key); }, lost: e => { Object.assign(fresh(key), { step: 'bad', why: e }); toRead(key); }, tired: x => askBox(key, x) }); }
    };
  };
  D.camAgain = () => RC.camera.again();
  D.camLight = () => { RC.camera.light(); };
  D.snap = key => { if (RC.camera.at.on && !RC.camera.at.taking) RC.camera.photo().then(x => { if (x) take(key, async () => x.src, x.had); }); };
  D.fromPhoto = key => A.pick({}, ([f]) => take(key, () => RC.reader.open(f)));

  // ---- reading it, and what it read
  const whole = (m, inside) => `<div class="shot" style="--ar:${m.ar.toFixed(4)}"><div class="whole"${inside && inside.box ? ' data-box' : ''}>${m.url ? `<img src="${m.url}" alt="The photo of the plate" draggable="false">` : ''}${inside ? inside.html : ''}</div></div>`;
  const closeUp = key => {
    const c = M && M.key === key && M.close; if (!c) return '';
    const pc = v => (v * 100).toFixed(2) + '%', [x, y, w, h] = c.need;
    return `<div class="shot" style="--ar:${c.ar.toFixed(4)};--x:${x.toFixed(4)};--y:${y.toFixed(4)};--w:${w.toFixed(4)};--h:${h.toFixed(4)}"><div class="near"><img src="${c.url}" alt="The plate up close" draggable="false">${c.rings.map((r, i) => `<span class="ring" style="left:${pc(r[0])};top:${pc(r[1])};width:${pc(r[2])};height:${pc(r[3])};animation-delay:${(.3 + i * .12).toFixed(2)}s"></span>`).join('')}</div></div>`;
  };
  const BAD = { photo: ['I couldn’t open that picture', 'Try another one', ''], load: ['The reader didn’t load', 'Try it again, or type it', 'It needs the internet the first time.'], '': ['The reader didn’t start', 'Try it again, or type it', ''] };
  P.read = key => {
    const k = spot(key, true); if (!k) return null;
    const d = A.now.plate && A.now.plate.key === key && A.now.plate.got ? A.now.plate : null, m = M && M.key === key ? M : null, base = { name: 'read', step: 0, back: home(key) };
    if (d) return got(key, k, d, { ...base, k: 'got' + (m ? m.id : ''), picture: closeUp(key) });
    if (!m) return { to: home(key) };
    const type = U.link('Type it', { act: 'typeIt:' + key }), other = U.link('Another photo', { act: 'fromPhoto:' + key }), on = { ...base, k: 'photo' + m.id, on: m.step + (m.tried ? 2 : '') };
    if (m.step === 'read') return { ...on, title: 'Reading the plate', picture: whole(m, m.url && { html: '<i class="sweep"></i>' }), words: U.kicker(m.first ? 'The first one takes a little longer' : 'One moment') + U.h('Reading the plate'), foot: U.big('Reading it', { dim: true }) };
    if (m.step === 'none') return {
      ...on, title: 'Show me where it is', picture: whole(m, { box: true, html: `<div class="box" style="left:${m.box[0] * 100}%;top:${m.box[1] * 100}%;width:${(m.box[2] - m.box[0]) * 100}%;height:${(m.box[3] - m.box[1]) * 100}%"><i></i><i></i><i></i><i></i></div>` }),
      words: U.kicker(m.tried ? 'I still can’t find the model' : 'I couldn’t find the model') + U.h('Show me where it is') + U.p('Drag the box around the plate. Close up and straight on works best.') + U.links([other, type]), foot: U.big('Read it', { act: 'readBox' })
    };
    const [a, b, c] = BAD[m.why] || BAD[''];
    return { ...on, title: b, picture: m.url ? whole(m) : U.one(A.picAt(k.s, k.id)), words: U.kicker(a) + U.h(b) + U.p(c) + U.links([m.why === 'photo' ? '' : U.link('Try again', { act: 'tryRead' }), other]), foot: U.big('Type it', { act: 'typeIt:' + key }) };
  };
  const got = (key, k, d, base) => {
    const g = d.got, f = g.ask[0], x = sum(d), pic = base.picture || U.one(PIC[x.kind] || A.picAt(k.s, k.id));
    // a near miss: it counts for nothing until it's looked at
    if (f) return {
      ...base, on: 'ask ' + f, title: 'Check it against the plate', picture: pic,
      words: U.kicker(f === 'model' ? 'Check it against the plate' : 'Check the serial against the plate') + U.h(d[f]) + (g.mean[f].length ? U.p(g.mean[f].length > 1 ? 'Did you mean one of these?' : 'Did you mean this one?', 'strong') : '')
        + U.rows([...g.mean[f].map((o, i) => ({ t: o.v, m: o.m, act: `mean:${f}:${i}` })), { t: 'It’s right as read', act: 'right:' + f }, { t: 'Fix it', pen: true, act: 'fixIt:' + f }]),
      foot: f === 'model' ? U.big('Don’t use it', { act: 'dontUse', dim: true }) : U.big('Leave it out', { act: 'noSerial', dim: true })
    };
    const row = (l, n, v, wide) => U.btn('said' + (wide ? ' wide' : ''), { act: 'fixIt:' + n }, `<span>${l}</span><b>${U.say(v || '—')}</b>`), out = x.at === 'out' || !x.at && k.id === 'out', any = !!(d.model || d.serial);
    return {
      ...base, on: 'got', title: x.name || 'Read from the plate', picture: pic,
      words: U.titled(U.kicker(g.doubt.length ? 'Check it against the plate' : 'Read from the plate'), U.link('Don’t use it', { act: 'dontUse' }, 'quiet'), true) + U.h(x.name || (d.model ? d.model : 'I couldn’t find the model')) + U.p([x.says, x.takes].filter(Boolean).join(' '))
        + (x.sure || !x.choices.length ? '' : U.p('What is it?', 'strong') + chips(x))
        + `<div class="saids">${row('Model', 'model', d.model, true)}${row('Serial', 'serial', d.serial, true)}${out ? row('RLA', 'rla', d.rla && d.rla + ' A') + row('LRA', 'lra', d.lra && d.lra + ' A') : ''}</div>` + U.link('Fix it', { act: 'fixIt:' }),
      foot: U.big('Use it', { act: 'useRead', dim: !any || !x.kind })
    };
  };
  D.readBox = () => { const m = M; if (!m || m.step !== 'none') return; m.asked = true; reading(m, m.box).catch(e => trouble(m, e)); };
  D.tryRead = () => { const m = M; if (!m) return; if (!m.src) return RC.nav.swap('#/scan/' + m.key); reading(m, m.asked ? m.box : [0, 0, 1, 1]).catch(e => trouble(m, e)); };
  const looked = f => { const g = A.now.plate.got; for (const l of ['ask', 'doubt']) g[l] = g[l].filter(x => x !== f); };
  D.mean = (f, i) => { const d = A.now.plate; d[f] = d.got.mean[f][Number(i)].v; looked(f); A.hold(); };
  D.right = f => { looked(f); A.hold(); };
  D.noSerial = () => { A.now.plate.serial = ''; looked('serial'); A.hold(); };
  D.fixIt = f => { A.now.fix = f; RC.nav.go('#/plate/' + A.now.plate.key); };
  D.dontUse = () => RC.nav.back(home(A.now.plate.key));
  D.useRead = () => {
    const d = A.now.plate, x = sum(d); if (!x.kind || !(d.model.trim() || d.serial.trim())) return;
    // the one that was opened to fix has been looked at. A near miss that nobody has looked at yet comes first
    if (RC.nav.here().startsWith('#/plate/')) looked(A.now.fix);
    if (d.got.ask.length) return RC.nav.back('#/read/' + d.key);
    if (x.asks) return RC.nav.go('#/same/' + d.key);
    use(d, x, sameUnit(d, x.old));
  };
  // the same unit again: what this plate didn't give stays. Without a model on one of the two, a different serial says it's another one
  const sameUnit = (d, old) => !!old && (clean(old.model) === clean(d.model) || (!old.model || !d.model.trim()) && (!old.serial || !d.serial.trim() || clean(old.serial) === clean(d.serial)));
  // what was fixed is a lesson for the reader. It's taken now, before the picture of the plate goes, and saved after the unit is in
  const use = (d, x, same) => { const lessons = M && M.key === d.key ? RC.lessons.from(M.rep, d.got, d) : []; putUnit(A.part(d.key).n, made(d, x, same ? x.old : null)); RC.lessons.keep(lessons); };

  // ---- the model was changed by hand, and it isn't the one that's on the call: the same unit, or another one?
  P.same = key => {
    const d = A.now.plate, k = spot(key, true); if (!k || !d || !d.got || d.key !== key) return { to: k ? home(key) : '#/call' };
    const x = sum(d), what = x.at === 'out' ? 'serial, year, RLA and LRA' : 'serial and year'; if (!x.asks) return { to: '#/read/' + key };
    return {
      name: 'same', title: 'The same unit?', step: 0, back: '#/read/' + key, picture: U.one(PIC[x.kind]), words: U.kicker(RC.plate.name(x.old) + ' is on this call now') + U.h(`Is ${x.name || d.model} the same unit?`) + U.rows([{ t: 'Same unit, corrected', m: `Its ${what} stay`, act: 'isSame:1' }, { t: 'A different unit', m: `The old ${what} come out`, act: 'isSame:' }]), foot: U.big('Go back', { act: 'back', dim: true })
    };
  };
  D.isSame = same => { const d = A.now.plate, x = sum(d); use(d, x, !!same); };

  // Leaving these pages without Use it: the photo and what was read go, and so does the camera
  A.leave.push(() => {
    const [, name, key] = RC.nav.here().split('/'), d = A.now.plate; A.now.fix = name === 'plate' ? A.now.fix : '';
    if (name !== 'scan') RC.camera.stop();
    if (/^(read|same|plate)$/.test(name) && (M ? M.key === key : d && d.got && d.key === key)) return;
    drop(); if (d && d.got) A.now.plate = null;
  });

  // ---- the box: a drag that starts on a corner pulls it, any other drag draws a new box. A drag from a corner that goes most of the way
  // across was meant as a new box too (src/label/11-taps.js)
  let pull = null;
  const where = e => { const r = pull.el.getBoundingClientRect(), c = v => Math.max(0, Math.min(1, v)); return { x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height), w: r.width, h: r.height }; };
  const area = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  A.box = {
    down(el, e) {
      if (!M || M.step !== 'none' || pull) return false;
      pull = { el, id: e.pointerId, old: M.box.slice(), at: null, corner: null, fresh: false }; const p = pull.at = where(e), b = M.box;
      pull.corner = [[0, 1], [2, 1], [2, 3], [0, 3]].find(([i, j]) => Math.abs(p.x - b[i]) * p.w <= 30 && Math.abs(p.y - b[j]) * p.h <= 30) || null;
      return true;
    },
    move(e) {
      if (!pull || e.pointerId !== pull.id || !M) return;
      const p = where(e), a = pull.at, mw = 44 / p.w, mh = 30 / p.h, drawn = [Math.min(a.x, p.x), Math.min(a.y, p.y), Math.max(a.x, p.x), Math.max(a.y, p.y)]; let b = drawn;
      if (pull.corner) {
        const [i, j] = pull.corner, o = pull.old, loose = o.slice(); b = o.slice(); loose[i] = p.x; loose[j] = p.y;
        b[i] = i ? Math.max(p.x, o[0] + mw) : Math.min(p.x, o[2] - mw); b[j] = j === 3 ? Math.max(p.y, o[1] + mh) : Math.min(p.y, o[3] - mh);
        pull.fresh = drawn[2] - drawn[0] >= mw && drawn[3] - drawn[1] >= mh && area(drawn) > area(loose) * (pull.fresh ? .8 : 1.25); if (pull.fresh) b = drawn;
      } else if (Math.abs(p.x - a.x) * p.w < 8 && Math.abs(p.y - a.y) * p.h < 8) return;
      M.box = b; A.draw();
    },
    // a tap, or a box too small to hold a line of print: it stays as it was
    up(e) { if (!pull || e.pointerId !== pull.id) return; const p = where(e), o = pull.old; pull = null; if (M && ((M.box[2] - M.box[0]) * p.w < 44 || (M.box[3] - M.box[1]) * p.h < 30)) { M.box = o; A.draw(); } }
  };
})(window.RC = window.RC || {});
