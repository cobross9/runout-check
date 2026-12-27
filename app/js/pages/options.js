// The options side by side, changing them, one line opened up, and what the customer sees.
(RC => {
  const A = RC.app, U = RC.ui, W = RC.words, T = RC.photos, P = RC.pages, D = RC.acts, I = RC.inputs, uniq = RC.call.uniq;
  const money = A.money = v => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 }), has = l => RC.call.money(l.p) > 0;
  const nameOf = o => { const same = A.call.os.filter(x => x.t === o.t); return W.TIERS[o.t] + (same.length > 1 ? ' ' + (same.indexOf(o) + 1) : ''); };
  const chosen = () => A.call.os.find(o => o.id === A.now.foc) || A.call.os[1] || A.call.os[0];
  const sysOf = l => A.call.sys[l.s] || A.call.sys[0];
  const at = l => A.list().find(x => x.key === l.k), nameIn = l => RC.call.words(sysOf(l), l.n);
  const pic = l => { const x = at(l); return RC.pics.line(l.n, sysOf(l), x && x.part); };
  const which = l => A.call.sys.length > 1 ? `<small>System ${l.s + 1}</small>` : '';
  const twin = l => m => m.n === l.n && m.s === l.s;
  const total = o => { const t = RC.call.total(o); return t ? money(t) : '—'; };

  const compare = () => {
    const call = A.call, os = call.os, on = chosen(), short = on.it.filter(l => !has(l)).length, most = [...os].sort((a, b) => b.it.length - a.it.length), rows = [];
    for (const o of most) for (const l of o.it) if (!rows.some(twin(l))) rows.push(l);
    const pics = uniq(on.it.map(pic)).slice(0, 4);
    const cell = (l, o, last) => {
      const i = o.it.findIndex(twin(l)), m = o.it[i];
      return `<div class="cell${o === on ? ' on' : ''}${last ? ' last' : ''}">${!m ? '<i></i>' : has(m) ? U.icon('ok') + `<span>${money(RC.call.money(m.p))}</span>` : U.link('Price', { act: `price:${o.id}:${i}` })}</div>`;
    };
    const table = `<div class="wide-table"><div class="table${os.length > 6 ? ' many' : ''}" style="--n:${os.length}"><div class="table-title">${U.h('Options')}${U.link('Edit', { go: '#/options/edit' })}</div>`
      + os.map(o => U.btn('tier' + (o === on ? ' on' : ''), { act: 'choose:' + o.id }, (o.id === call.rec ? '<span class="ours">Our pick</span>' : '') + `<span>${U.esc(nameOf(o))}</span><b>${total(o)}</b>`, ` aria-pressed="${o === on}"`)).join('')
      + rows.map((l, r) => { const o = on.it.some(twin(l)) ? on : os.find(x => x.it.some(twin(l))), p = pic(l); return U.btn('item', { go: `#/line/${o.id}/${o.it.findIndex(twin(l))}` }, (p ? U.img(p, '', true) : '') + `<span>${U.say(nameIn(l))}${which(l)}</span>`) + os.map(x => cell(l, x, r === rows.length - 1)).join(''); }).join('') + '</div></div>';
    return {
      name: 'options', title: 'Options', step: 9, back: A.lastProblem(), cls: 'options',
      body: `<div class="compare"><div class="band">${pics.map(p => U.img(p)).join('')}</div>${table}</div>`,
      foot: `<div class="foot-side">${on.id === call.rec ? '' : U.link('Make it our pick', { act: 'ours' })}${U.p(short ? (short === 1 ? 'One price is missing' : short + ' prices are missing') : '')}</div>` + U.big('Finish this call', { act: 'finish' })
    };
  };
  D.choose = id => { A.now.foc = id; A.hold(); };
  D.ours = () => { const o = chosen(); A.change(c => { c.rec = o.id; }); };

  // ---- changing them: one option at a time
  const editing = () => {
    const os = A.call.os, on = chosen(), any = os.some(o => o.it.length), pics = uniq(on.it.map(pic)).slice(0, 4), many = os.filter(o => o.t === on.t).length > 1;
    return {
      name: 'edit', title: 'Options', step: 9, back: any ? '#/options' : A.lastProblem(), picture: pics.length ? `<div class="bundle">${pics.map(p => U.img(p)).join('')}</div>` : U.one('outdoor-unit'),
      words: U.h('Options') + `<div class="tiers${os.length > 4 ? ' three' : os.length > 3 ? ' two' : ''}" role="tablist">${os.map(o => U.btn('', { act: 'choose:' + o.id }, `<span>${U.esc(nameOf(o))}</span><b>${total(o)}</b>`, ` role="tab" aria-selected="${o === on}"`)).join('')}</div>`
        + `<div>${on.it.map((l, i) => `<div class="edit-line">${U.btn('', { go: `#/line/${on.id}/${i}` }, U.say(nameIn(l)) + which(l))}${U.link(has(l) ? money(RC.call.money(l.p)) : 'Price', { act: `price:${on.id}:${i}` })}${U.btn('remove', { act: `cutLine:${on.id}:${i}` }, U.icon('x'), ` aria-label="Remove ${U.esc(l.n)}"`)}</div>`).join('')}</div>`
        + `<div class="edit-more">${U.link('Add something', { act: 'add' })}${os.length < 6 ? U.link('+ Another ' + W.TIERS[on.t].toLowerCase(), { act: 'another' }, 'quiet') : ''}${many ? U.link('Remove ' + nameOf(on), { act: 'cutOption' }, 'quiet') : ''}${any ? U.link('Done editing', { act: 'back' }) : ''}</div>`,
      foot: U.big('Finish this call', { act: 'finish' }), cls: 'edit'
    };
  };
  P.options = part => part === 'edit' ? editing() : A.call.os.some(o => o.it.length) ? compare() : { to: '#/options/edit' };
  const byHand = fn => A.change(c => { c.touched = true; fn(c); });
  D.cutLine = (id, i) => byHand(c => RC.call.cutLine(c, c.os.find(o => o.id === id), Number(i), A.learned));
  D.another = () => { const on = chosen(), id = 'o' + Date.now().toString(36); A.now.foc = id; byHand(c => { c.os.splice(c.os.findIndex(o => o.id === on.id) + 1, 0, { ...JSON.parse(JSON.stringify(on)), id }); }); };
  D.cutOption = () => { const on = chosen(); A.now.foc = A.call.os.find(o => o.t === on.t && o !== on).id; byHand(c => { c.os = c.os.filter(o => o.id !== on.id); }); };

  // ---- add something: what was recommended first, then the usual extras
  D.add = () => { A.now.sheet = { kind: 'add', o: chosen().id }; A.hold(); };
  D.none = () => {}; // it's on the option already
  RC.windows.add = sheet => {
    const o = A.call.os.find(x => x.id === sheet.o); if (!o) return null;
    const fix = A.list().filter(x => x.rec).map(x => ({ n: x.rec, k: x.key, s: x.si })), list = [...fix.filter((l, i) => fix.findIndex(twin(l)) === i)];
    for (const n of W.ADDS) if (!fix.some(l => l.n === n)) list.push({ n, k: '', s: A.call.at });
    const card = l => { const inIt = o.it.some(l.k ? twin(l) : m => m.n === l.n), p = pic(l); return U.btn(inIt ? 'on' : '', inIt ? { act: 'none' } : { act: `addLine:${o.id}:${l.s}:${l.k}:${l.n}` }, `<span>${p ? U.img(p, '', true) : ''}</span><b>${U.say(nameIn(l))}</b>${l.k ? which(l) : ''}${inIt ? '<small>Added</small>' : l.k ? '<small>You recommend this</small>' : ''}`); };
    return { title: 'Add to ' + nameOf(o), wide: 920, words: `<div class="adds">${list.map(card).join('')}</div>` + U.link('Cancel', { act: 'shut' }, 'quiet') };
  };
  D.addLine = (id, s, k, ...n) => { const name = n.join(':'); A.now.sheet = null; byHand(c => RC.call.addLine(c, c.os.find(o => o.id === id), { n: name, p: RC.call.know(c, A.learned).price[name] || '', k, s: Number(s) })); };

  // ---- a price. It goes on the same line in every option, and it's kept for next time. The other system's line with the same name
  //      takes it too, but only when it has none yet.
  D.price = (id, i) => { const l = A.call.os.find(o => o.id === id).it[Number(i)]; A.now.sheet = { kind: 'price', n: l.n, s: l.s, v: String(l.p || ''), fresh: true }; A.hold(); };
  RC.windows.price = sheet => ({
    title: A.on(nameIn(sheet), sheet.s + 1), wide: 460,
    words: `<p class="money" aria-live="polite">$${U.esc(sheet.v || '0')}</p>` + U.keys() + U.big('Done', { act: 'priced' })
  });
  D.priceKey = k => { const s = A.now.sheet, v = A.typed(s.v, k, s.fresh, 7); if (!/\.\d{3}$/.test(v)) s.v = v; s.fresh = false; A.hold(); };
  D.priced = () => { const s = A.now.sheet, v = RC.call.money(s.v) ? String(RC.call.money(s.v)) : ''; A.now.sheet = null; A.change(c => { for (const o of c.os) for (const l of o.it) if (l.n === s.n && (l.s === s.s || v && !has(l))) { l.p = v; l.typed = 1; } if (v) c.touched = true; }); };

  // ---- one line, as the customer reads it: what we found or what it does, then what it is
  const wordsOf = (l, x) => { const w = W.LINES[l.n] || {}, T = t => RC.call.words(sysOf(l), t || ''); return { is: l.is !== undefined ? l.is : T(w.is), does: l.does !== undefined ? l.does : x ? x.reads : T(w.does) }; };
  // the photo of the meter that goes with a line, and what the customer reads next to it
  const reading = (l, x) => { const s = sysOf(l), c = T.proof(l, x, s), photo = c && T.find(l.s, c); return photo ? { id: photo.id, says: T.says(c, s) } : null; };
  const picture = (l, x) => {
    // theirs only stands next to the new one when something is wrong with it: their own photo of it, else a drawing of a worn one
    const p = pic(l), yours = x && T.find(x.si, x.part), old = yours ? '@' + yours.id : x ? RC.pics.old(l.n) : '', w = W.LINES[l.n] || {}, film = A.now.film >= 0 && w.film, r = reading(l, x), read = r && !film && (!p || A.now.face !== 'new');
    if (!p && !read) return '';
    const at = A.now.pct === undefined ? 50 : A.now.pct, both = p && old && !film && !read, now = /^New /.test(l.n) ? 'A new one' : nameIn(l), was = yours ? 'Yours' : w.old, face = (k, t) => U.btn('', { act: 'face:' + k }, U.esc(t), ` aria-pressed="${(A.now.face === 'new') === (k === 'new')}"`);
    return (read ? `<div class="still" data-act="closer" data-k="read">${U.img('@' + r.id, 'Your reading')}</div>`
      : both ? `<div class="slider${(p + old).includes('@') ? ' panes' : ''}" data-slide style="--at:${at}%">${U.img(p, now)}${U.img(old, was)}<i></i><p>${U.esc(was)}</p><p>${U.esc(now)}</p><button type="button" role="slider" aria-label="Slide between the old one and a new one" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(at)}">${U.icon('slide')}</button></div>`
      : `<div class="still${film ? ' film' : ''}"${film ? '' : ' data-act="closer"'}>${U.img(p, l.n)}</div>`)
      + (film ? `<p class="caption" aria-live="polite" data-k="${A.now.film}">${U.esc(w.film[A.now.film])}</p>` : '')
      + (w.film && !read ? U.btn('how', { act: 'film' }, U.icon(film ? 'stop' : 'play') + `<span>${film ? 'Stop' : 'Show how it works'}</span>`, ` aria-label="${film ? 'Stop' : 'Show how it works'}"`) : '')
      + (r && p && !film ? `<div class="faces">${face('read', 'Your reading')}${face('new', now)}</div>` : '');
  };
  // the words that go with the photo of the meter, while it's the one that shows
  const measured = (l, x) => { const r = A.now.face === 'new' ? null : reading(l, x); return r ? U.p(r.says, 'strong') : ''; };
  D.face = k => { A.now.face = k; A.draw(); };
  P.line = (id, i, part) => {
    const o = A.call.os.find(x => x.id === id), l = o && o.it[Number(i)]; if (!l) return { to: '#/options' };
    const x = at(l), w = wordsOf(l, x), p = picture(l, x), typing = part === 'words', here = `#/line/${id}/${i}`, photos = T.own(l.n) || x && T.find(x.si, x.part) || reading(l, x);
    return {
      name: 'line', title: l.n, bare: true, cls: 'show' + (p ? '' : ' no-pic') + (typing ? ' typing' : ''), picture: p, stack: has(l) ? 'priced' : '',
      words: U.h(nameIn(l)) + (typing ? U.area('What it is', 'line:is', w.is) + U.area(x ? 'What we found' : 'What it does for you', 'line:does', w.does) : measured(l, x) + U.p(w.does) + U.p(w.is))
        + `<div class="tools">${typing ? U.link('Done', { act: 'back' }) : U.link(photos ? 'Your photos' : 'Use my own photo', { act: `yourPhotos:${id}:${i}` }) + U.link('Change the words', { go: here + '/words' })}</div>`
        + (o.it.length > 1 && !typing ? `<div class="strip">${o.it.map((m, j) => U.btn('', { act: `lineAt:${id}:${j}` }, pic(m) ? U.img(pic(m), '', true) : `<b>${U.esc(m.n)}</b>`, ` aria-label="${U.esc(m.n)}"${j === Number(i) ? ' aria-current="true"' : ''}`)).join('')}</div>` : '')
        + (has(l) ? `<b class="price">${money(RC.call.money(l.p))}</b>` : U.link('Add its price', { act: `price:${id}:${i}` })),
      foot: U.big('Back to Options', { act: 'toOptions' }), back: typing ? here : came()
    };
  };
  D.lineAt = (id, j) => RC.nav.swap(`#/line/${id}/${j}`);
  // back to the page it was opened from, the table or the edit page
  const came = () => RC.nav.last('#/options', '#/options/edit') || '#/options';
  D.toOptions = () => RC.nav.back(came());
  I.line = (v, k) => { const [, , id, i] = RC.nav.here().split('/'), l = A.call.os.find(o => o.id === id).it[Number(i)], same = twin(l); A.change(c => { c.touched = true; for (const o of c.os) for (const m of o.it) if (same(m)) m[k] = v; }); };

  // ---- show the customer: one problem, with what fixes it
  P.show = key => {
    const L = A.list(), i = L.findIndex(y => y.key === key), x = L[i]; if (!x || x.open) return { to: x ? '#/about/' + key : '#/found' };
    const os = A.call.os, line = [os[1], os[0], ...os.slice(2)].filter(Boolean).flatMap(o => o.it).find(l => l.k === key), l = line || { n: x.rec, p: '', k: key, s: x.si }, w = l.n ? wordsOf(l, x) : { is: '', does: x.reads }, p = l.n ? picture(l, x) : '';
    return {
      name: 'show', title: l.n || x.name, bare: true, back: '#/about/' + key, cls: 'show' + (p ? '' : ' no-pic'), picture: p, stack: has(l) ? 'priced' : '',
      words: U.h(l.n ? nameIn(l) : x.name) + (l.n ? measured(l, x) : '') + U.p(w.does) + U.p(w.is) + (has(l) ? `<b class="price">${money(RC.call.money(l.p))}</b>` : ''),
      // after the last one it's always the options, also with nothing on them. Finish this call is only on Found and Options, and this page has
      // no Back arrow: with that button on it there was no way back from here
      foot: i + 1 < L.length ? U.big('Next', A.onward(i + 1)) : U.big('See the options', { go: '#/options' })
    };
  };
  let timer = 0;
  const play = i => { clearTimeout(timer); A.now.film = i; if (i >= 0) timer = setTimeout(() => play(i < 2 ? i + 1 : -1), 3400); A.draw(); };
  D.film = () => play(A.now.film >= 0 ? -1 : 0);
  A.leave.push(() => { clearTimeout(timer); A.now.film = -1; A.now.pct = undefined; A.now.face = ''; });
  // tap a picture to look closer, tap again to move back out
  D.closer = () => {
    const el = A.event.target.closest('.still'), img = el.querySelector('img'), r = img.getBoundingClientRect(), e = A.event, out = img.style.transform;
    img.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)';
    img.style.transformOrigin = out ? img.style.transformOrigin : `${((e.clientX - r.left) / r.width * 100).toFixed(0)}% ${((e.clientY - r.top) / r.height * 100).toFixed(0)}%`;
    img.style.transform = out ? '' : 'scale(1.9)';
  };
})(window.RC = window.RC || {});
