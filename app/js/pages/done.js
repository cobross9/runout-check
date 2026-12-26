// The end of a call and what comes after it: finishing, the next house, putting a call back. And the other small windows.
(RC => {
  const A = RC.app, U = RC.ui, C = RC.checks, W = RC.words, S = RC.store, L = RC.lessons, P = RC.pages, D = RC.acts, I = RC.inputs, V = RC.windows;

  // ---- finish
  D.finish = () => { A.now.sheet = { kind: 'finish' }; A.hold(); };
  V.finish = () => { const none = RC.call.empty(A.call); return { title: 'Finish this call', wide: 460, words: U.big(A.adds() || 'Start a new house', { act: 'newHouse', dim: !!A.adds() }) + (none ? '' : U.btn('second', { act: 'send:finish' }, 'Send this call') + U.p(A.stays(A.call))) + U.link('Cancel', { act: 'shut' }, 'quiet') }; };
  // A call that's over, or that makes room for another one. It's on the disk before anything takes its place, and then the app learns from
  // it, also when most of it was done on the other device. Hands back how many things were new
  A.putAway = async call => {
    await S.done.put({ id: call.id, at: Date.now(), call, sent: A.allSent(call) }); A.done = await S.done.all();
    for (const s of call.sys) for (const p of A.PLACES) if (s.units[p] && RC.plate.clean(s.units[p].model)) A.seen(s.units[p]);
    const n = RC.call.learn(call, A.learned); A.keepLearned(); return n;
  };
  D.newHouse = async () => {
    const call = A.call; await A.photosIn(); if (A.trouble || A.call !== call) return;
    let learnt = 0; try { if (!RC.call.empty(call)) learnt = await A.putAway(call); } catch (e) { A.now.sheet = null; return A.stuck(e); }
    A.call = RC.call.fresh(); A.now = { ...A.blank(), learnt };
    RC.nav.restart('#/next');
  };
  const known = () => { const M = A.learned; return ['last', 'words', 'rec', 'own', 'price', 'pics'].some(k => Object.keys(M[k]).length) || L.at.n; };
  P.next = () => {
    if (!RC.call.empty(A.call)) return { to: '#/call' };
    const n = A.now.learnt;
    return { name: 'next', title: 'Ready for the next house.', bare: true, picture: U.one('outdoor-unit'), words: U.h('Ready for the next house.') + (n ? U.p(`It learned ${n === 1 ? 'one thing' : n + ' things'} from you on that call.`) : '') + (known() ? U.link('See what it learned', { act: 'learned' }) : ''), foot: U.big('Start the next call', { act: 'startNext' }) };
  };
  // a good moment to move to a newer version: nothing is on the screen that could be lost
  D.startNext = async () => { RC.nav.back('#/call'); if (A.newer) { A.keep(); await S.waiting(); location.reload(); } };

  // ---- what it learned
  D.learned = () => { sure = 0; L.at.says = ''; A.now.sheet = { kind: 'learned' }; A.hold(); };
  V.learned = () => {
    const M = A.learned, app = f => f.startsWith('first:') ? RC.answers.FIRST[f.slice(6)].name : RC.call.spec(f).name, nm = f => (M.words[f] || {}).name || app(f);
    const got = [
      ...Object.keys(M.words).map(f => [app(f), 'You call it: ' + M.words[f].name, 'words', f]),
      ...Object.keys(M.rec).map(f => [nm(f), M.rec[f] ? 'You recommend: ' + M.rec[f] : 'You recommend nothing', 'rec', f]),
      ...Object.keys(M.last).map(f => [app(f), 'You said it was: ' + (M.last[f].name || nm(M.last[f].id)), 'last', f]),
      ...Object.keys(M.own).flatMap(f => M.own[f].filter(t => t !== M.rec[f]).map(t => [nm(f), 'You added: ' + t, 'own', f + '|' + t])),
      ...Object.keys(M.price).map(n => [n, 'Your price: ' + A.money(RC.call.money(M.price[n])), 'price', n]),
      ...Object.keys(M.pics).map(n => [n, 'Your own photo', 'pics', n])
    ], n = L.at.n;
    return { title: 'What it learned from you', wide: 560, words: (got.length ? `<div>${got.map(([a, b, box, k]) => `<div class="memory"><div><b>${U.say(a)}</b><span>${U.say(b)}</span></div>${U.link('Forget', { act: `forget:${box}:${k}` }, 'quiet')}</div>`).join('')}</div>` : n ? '' : U.p('Nothing yet. It learns when you finish a call.')) + (got.length > 1 ? U.link('Forget all of it', { act: 'forgetAll' }, 'quiet') : '')
      + (n ? `<div class="memory"><div><b>Plates you fixed</b><span>${n === 1 ? 'One lesson' : n + ' lessons'} for the plate reader</span></div>${sure ? '' : U.link('Export', { act: 'outLessons' })}${U.link(sure ? 'Tap again to delete' : 'Delete', { act: 'cutLessons' }, 'quiet')}</div>` : '') + U.p(L.at.says) + U.link('Done', { act: 'shut' }, 'quiet') };
  };
  // the lessons for the plate reader. Delete takes a second tap, as in the live app: they can't be had back. Not one that comes right
  // behind the first: that's a finger that tapped twice
  let sure = 0, calm = 0;
  D.outLessons = async () => {
    try { const o = await L.out(); L.at.says = !o || o.how === 'cancelled' ? '' : o.how === 'shared' ? `Exported as ${o.name}` : `Saved to this device’s Downloads as ${o.name}`; } catch (e) { L.at.says = 'The export didn’t finish. Nothing is lost.'; }
    A.draw();
  };
  D.cutLessons = async () => {
    if (sure && Date.now() - sure < 400) return;
    clearTimeout(calm); if (!sure) { sure = Date.now(); calm = setTimeout(() => { sure = 0; A.draw(); }, 4000); return A.draw(); }
    sure = 0; try { await L.clear(); L.at.says = ''; } catch (e) { L.at.says = 'They couldn’t be deleted. Try again.'; } A.draw();
  };
  const unpic = ids => RC.photos.drop(ids); // their pictures go with them
  D.forget = (box, ...rest) => { const k = rest.join(':'), M = A.learned; if (box === 'pics') unpic([M.pics[k]]); if (box === 'own') { const i = k.indexOf('|'), f = k.slice(0, i), t = k.slice(i + 1); M.own[f] = M.own[f].filter(x => x !== t); if (!M.own[f].length) delete M.own[f]; } else delete M[box][k]; A.keepLearned(); A.draw(); };
  D.forgetAll = () => { unpic(Object.values(A.learned.pics)); A.learned = RC.call.nothing(); A.keepLearned(); A.draw(); };

  // ---- put a call back
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], day0 = t => new Date(t).setHours(0, 0, 0, 0);
  const when = x => {
    const ago = Math.round((day0(Date.now()) - day0(x.at)) / S.DAY), d = new Date(x.at), day = ago <= 0 ? 'Today' : ago === 1 ? 'Yesterday' : ago < 7 ? DAYS[d.getDay()] : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    // on the phone one that was never sent, or changed after that, stays until it's deleted
    return S.phone() && !x.sent ? day + '. Not sent yet' : ago <= 0 ? day : `${day}. Here until ${ago < 6 ? 'next ' + DAYS[d.getDay()] : ago < 7 ? 'tomorrow' : 'today'}`;
  };
  let del = false;
  A.leave.push(() => { del = false; });
  P.back = () => {
    const list = A.done; if (!list.length || !RC.call.empty(A.call)) return { to: '#/call' };
    return {
      name: 'back', title: 'Put a call back', step: 0, back: '#/call', picture: U.one('outdoor-unit'),
      words: U.titled(U.h('Put a call back'), S.phone() ? U.link(del ? 'Done' : 'Delete', { act: 'delOn' }, 'quiet') : '') + `<div>${list.map(x => U.btn('old', { act: (del ? 'delCall:' : 'putBack:') + x.id }, `<span>${U.say([x.call.name, x.call.addr].filter(Boolean).join(', ') || 'No name yet')}<small>${U.esc(when(x))}</small></span>${del ? '<em>Delete</em>' : U.icon('next')}`)).join('')}</div>`,
      foot: U.big('Go back', { act: 'back', dim: true })
    };
  };
  D.delOn = () => { del = !del; A.draw(); };
  D.delCall = async id => { const x = A.done.find(y => y.id === id); try { await S.done.take(id); A.done = await S.done.all(); } catch (e) { return A.stuck(e); } if (x) RC.photos.drop(RC.photos.list(x.call).map(p => p.id)); if (!A.done.length) del = false; A.draw(); };
  D.putBack = async id => {
    const x = A.done.find(y => y.id === id); await A.photosIn(); if (!x || A.trouble || !RC.call.empty(A.call)) return;
    A.call = JSON.parse(JSON.stringify(x.call)); A.now = A.blank();
    A.keep();
    // it only leaves the list once it's saved as the call on the screen
    if (await S.waiting()) { try { await S.done.take(id); A.done = await S.done.all(); } catch (e) { /* it stays on the list too, which loses nothing */ } }
    RC.nav.back('#/call');
  };

  // ---- the last change didn't save
  A.stuck = e => { A.trouble = e && e.name === 'QuotaExceededError' ? 'full' : 'other'; if (RC.nav.here() !== '#/full') RC.nav.go('#/full'); else A.draw(); };
  P.full = () => {
    if (!A.trouble) return { to: RC.nav.before() && RC.nav.before() !== '#/full' ? RC.nav.before() : '#/call' };
    const who = { phone: 'This phone', iPad: 'This iPad', device: 'This device' }[S.device()], n = A.unsaved.count(), base = { name: 'full', title: 'Not saved', step: 0, back: RC.nav.before() || '#/call', picture: U.one('outdoor-unit') };
    if (A.trouble === 'picture') return { ...base, title: 'Try another one', words: U.kicker(A.unsaved.says()) + U.h('Try another one'), foot: U.big('Go back', { act: 'up', dim: true }) };
    // sending it needs no room, so that's the way out. With nothing on the call there's nothing to send
    const photo = A.trouble.startsWith('photo') && n, can = !RC.call.empty(A.call);
    return { ...base, words: U.kicker('Not saved') + U.h(who + (/full$/.test(A.trouble) ? ' is out of room' : ' isn’t saving')) + U.p(!photo ? 'Your last change didn’t save. Everything before it did.' : n === 1 ? 'Your last photo didn’t save. Everything before it did.' : `Your last ${n} photos didn’t save. Everything before them did.`) + U.links([can ? U.link('Try again', { act: 'tryAgain' }) : '', photo ? U.link(n === 1 ? 'Go on without it' : 'Go on without them', { act: 'up' }, 'quiet') : '']), foot: can ? U.big('Send this call', { act: 'send' }) : U.big('Try again', { act: 'tryAgain' }) };
  };
  D.tryAgain = async () => { if (A.off) return location.reload(); A.keep(); if (await S.waiting() && await A.unsaved.again()) { A.trouble = ''; D.up(); } else A.draw(); };

  // ---- several readings said or pasted in one go, looked over before they go in
  V.say = sheet => {
    const k = A.part(sheet.key); if (!k || !RC.hear.can(k.id)) return null;
    const got = RC.hear.all(k.id, sheet.text, k.s), f = Object.keys(got), show = (x, v) => { const F = C.FIELDS[x]; return F.choices ? (F.choices.find(c => c[0] === v) || [v, v])[1] : v === 'OL' ? v : `${v} ${F.unit}`; };
    return {
      title: 'Say them', wide: 560, high: true,
      words: `<textarea class="field" rows="3" data-in="sayAll" aria-label="Say them" placeholder="${U.esc(RC.hear.like(k.id))}" data-focus>${U.esc(sheet.text)}</textarea>` + U.p('Tap the microphone on your keyboard and talk.')
        + (f.length ? `<div>${f.map(x => { const was = k.s.v[x], now = show(x, got[x]); return `<div class="value"><span>${U.say(C.FIELDS[x].row || C.FIELDS[x].label)}${C.has(was) && show(x, was) !== now ? `<small>was ${U.say(show(x, was))}</small>` : ''}</span><b>${U.say(now)}</b></div>`; }).join('')}</div>` + U.big(f.length === 1 ? 'Use this one' : 'Use these ' + f.length, { act: 'useSaid' }) : '') + U.link('Cancel', { act: 'shut' }, 'quiet')
    };
  };

  // ---- the pressure and temperature chart
  D.pt = n => { const s = A.call.sys[n - 1]; A.now.sheet = { kind: 'pt', r: C.get(s, 'refr') || '410', p: 118 }; A.hold(); };
  D.ptRef = r => { A.now.sheet.r = r; A.hold(); };
  I.pt = v => { A.now.sheet.p = Number(v); A.hold(); };
  V.pt = ({ r, p }) => {
    const dew = RC.pt.temp(r, p, 'dew'), bubble = RC.pt.temp(r, p, 'bubble');
    return { title: 'Pressure and temperature', wide: 560, words: `<div class="refs">${RC.pt.ORDER.map(k => U.btn('row' + (k === r ? ' on' : ''), { act: 'ptRef:' + k }, `<span>${U.say(RC.pt.name(k))}</span>`, ` aria-pressed="${k === r}"`)).join('')}</div><p class="degrees"><span>${p} psi</span><b>${Math.round(dew)} °F</b></p>${Math.abs(dew - bubble) > .6 ? U.p(`Use ${Math.round(dew)} for superheat and ${Math.round(bubble)} for subcooling.`) : ''}<input type="range" class="range" data-in="pt" min="20" max="550" step="1" value="${p}" aria-label="Pressure">` + U.link('Done', { act: 'shut' }, 'quiet') };
  };
})(window.RC = window.RC || {});
