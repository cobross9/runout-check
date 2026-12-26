// The call: its units, who it's for, what was read and marked. Then the customer, the list of readings, and what's marked.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, P = RC.pages, D = RC.acts, I = RC.inputs;
  // an air handler has its own coil inside
  const places = s => A.PLACES.filter(p => p !== 'coil' || s.units.coil || !RC.pics.handler(s));
  const nothingRead = call => !call.sys.some(s => C.taken(s).length) && !A.list().length;
  const bare = call => !call.sys.some(s => A.PLACES.some(p => s.units[p])) && nothingRead(call);

  // the small switch, only when there's a second system. It stays on the kind of page it's on.
  A.which = to => A.call.sys.length < 2 ? '' : `<div class="which${A.call.sys.length > 4 ? ' tight' : ''}">${A.call.sys.map((s, i) => U.btn('', { act: 'system:' + i + ':' + to }, `<span>System </span>${i + 1}`, ` aria-pressed="${i === A.call.at}"`)).join('')}</div>`;
  D.system = (i, to) => { A.change(c => { c.at = Number(i); }, true); RC.nav.swap(to === 'check' ? '#/check/' + (Number(i) + 1) : '#/call'); };

  P.call = () => {
    const call = A.call, si = call.at, s = call.sys[si], n = si + 1, L = A.list(), list = places(s), none = list.filter(p => !s.units[p]).length, empty = bare(call), read = C.taken(s).length, gaps = C.missing(s).length, photos = RC.photos.list(call).length;
    const thing = p => {
      const u = s.units[p];
      return `<div class="thing${u ? '' : ' none'}${A.now.lit === n + '.' + p ? ' new' : ''}">${U.btn('thing-go', { go: `#/unit/${n}.${p}` }, `<span class="thing-pic">${U.img(A.picAt(s, p))}</span><span class="thing-kind">${A.kindAt(s, p)}</span><b class="thing-name">${U.say(u ? RC.plate.line(u) : 'None yet')}</b>`)}`
        + U.btn('pill' + (u ? ' small' : ''), { go: `#/scan/${n}.${p}` }, U.icon('scan') + (u ? '' : '<span>Scan plate</span>'), ' aria-label="Scan plate"') + '</div>';
    };
    const parts = RC.call.uniq(L.filter(x => x.si === si && !x.open).map(x => A.short(x.part, s))), marked = parts.join(', ');
    const fact = (l, v, go, m) => U.btn('fact', { go }, `<span>${l}</span><b>${U.say(v)}</b>${m ? `<em>${U.say(m)}</em>` : ''}`);
    const who = `<div class="who${call.why.length > 16 ? ' long' : ''}">${U.btn('who-name' + (call.name || call.addr ? '' : ' new'), { go: '#/customer' }, call.name || call.addr ? U.esc(call.name || 'No name yet') : 'New call<span class="link">Add the customer</span>')}${U.p(call.addr)}${call.why ? U.btn('who-why', { go: '#/customer' }, U.say(call.why)) : ''}</div>`;
    const blank = RC.call.empty(call), back = blank && A.done.length ? U.links([U.link(A.done.length === 1 ? `Put ${A.done[0].call.addr || A.done[0].call.name || 'the last call'} back` : 'Put a call back', { go: '#/back' }, 'quiet')]) : '';
    const first = A.gaps()[0];
    return {
      name: 'call', title: call.name || 'New call', step: 0,
      picture: `<div class="things${list.length > 2 ? ' many' : ''}${none > 1 ? ' few' : ''}">${list.map(thing).join('')}</div>`,
      words: who + A.which('call') + `<div class="facts">${fact('Readings', read ? read + (read === 1 ? ' reading' : ' readings') : 'None yet', read ? `#/readings/${n}` : `#/check/${n}`, gaps ? gaps + ' missing' : '')}${fact('Marked', marked ? marked[0].toUpperCase() + marked.slice(1) : 'Nothing yet', `#/marked/${n}`)}${fact('Photos', photos ? photos + (photos === 1 ? ' photo' : ' photos') : 'None yet', '#/photos')}</div>` + back
        + (blank ? `<p class="version">Version ${A.version}${A.ready ? '. Ready with no signal' : ''}</p>` : ''),
      foot: empty ? U.big('Scan a plate', { go: `#/scan/${n}.any`, icon: 'scan' }) : nothingRead(call) ? U.big('Take the readings', { go: `#/check/${n}` }) : U.big('Looks right', { go: first ? A.gapPage(first) : '#/found' })
    };
  };

  // ---- the customer
  const draft = () => A.now.who = A.now.who || { name: A.call.name, addr: A.call.addr, why: A.call.why, own: !!A.call.why && !W.REASONS.includes(A.call.why) };
  P.customer = () => {
    const w = draft(), any = !!(w.name.trim() || w.addr.trim() || w.why.trim());
    return {
      name: 'customer', title: 'The customer', step: 0, back: '#/call', cls: 'no-pic-phone', picture: U.one('outdoor-unit'),
      words: U.h('The customer') + U.field('Name', 'who:name', w.name) + U.field('Address', 'who:addr', w.addr, { last: !w.own }) + '<p class="label">What’s the call?</p>'
        + U.chips([...W.REASONS.map(t => ({ t, on: !w.own && w.why === t, act: 'why:' + t })), { t: 'Something else', on: w.own, act: 'whyOwn' }])
        + (w.own ? `<input type="text" class="field" data-in="who:why" aria-label="What’s the call?" value="${U.esc(w.why)}" placeholder="Say it in a few words" autocomplete="off" enterkeyhint="done" data-focus>` : ''),
      foot: U.big(any ? 'Use it' : 'Skip this one', { act: 'useWho', dim: !any })
    };
  };
  I.who = (v, k) => { draft()[k] = v; A.hold(); };
  D.why = t => { const w = draft(); w.why = !w.own && w.why === t ? '' : t; w.own = false; A.hold(); };
  D.whyOwn = () => { const w = draft(); w.own = !w.own; w.why = ''; A.hold(); };
  D.useWho = () => { const w = draft(); A.change(c => { c.name = w.name.trim(); c.addr = w.addr.trim(); c.why = w.why.trim(); }, true); A.now.who = null; RC.nav.back('#/call'); };

  // ---- what was read, and what needs something
  P.readings = n => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    const list = C.taken(s); if (!list.length) return { to: '#/check/' + n };
    return { name: 'readings', title: 'Readings', step: 0, back: '#/call', picture: U.one('outdoor-unit'), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h('Readings') + U.rows(list.map(id => ({ t: RC.call.words(s, C.LIST[id].name), go: C.gaps(s, id).length ? A.gapPage({ n, check: id, field: C.gaps(s, id)[0] }) : A.open(n - 1, id) }))), foot: U.big('Looks right', { act: 'toCall' }) };
  };
  P.marked = n => {
    const s = A.call.sys[n - 1]; if (!s) return null;
    const list = A.list().filter(x => x.si === n - 1 && !x.open);
    return { name: 'marked', title: 'Marked', step: 0, back: '#/call', picture: U.one('outdoor-unit'), words: (A.call.sys.length > 1 ? U.kicker('System ' + n) : '') + U.h('Marked') + (list.length ? U.rows(list.map(x => ({ t: x.name, go: '#/about/' + x.key }))) : U.p('Nothing is marked yet.')), foot: U.big('Looks right', { act: 'toCall' }) };
  };
})(window.RC = window.RC || {});
