// Sending the call to the other device: Send at the top right of the phone, its window, and what there is to send after that.
//   call.sent: { at (when it went out last), n (this device's count in the call's log then, js/merge.js), own (the technician's own photos of
//   new parts that went along), down (when it only got as far as Downloads. That isn't sent: the app can't know what happens to it there) }
(RC => {
  const A = RC.app, U = RC.ui, S = RC.store, F = RC.parcel, G = RC.merge, K = RC.call, D = RC.acts, V = RC.windows;

  // ---- what the other device doesn't have yet
  const mine = call => K.uniq(call.os.flatMap(o => o.it.map(l => l.n))).filter(n => A.learned.pics[n]), own = A.ownPhotos = call => mine(call).map(n => A.learned.pics[n]);
  const state = call => {
    const s = call.sent || {}, both = !!s.at || Object.keys((call.log || { seen: {} }).seen).some(d => d !== A.me); // it was sent, or it came from there
    const keys = both ? G.unsent(call, A.me) : [], pics = both ? mine(call).filter(n => !(s.own || []).includes(A.learned.pics[n])) : [];
    return { both, at: s.at || 0, down: s.down || 0, keys, pics, all: both && !keys.length && !pics.length };
  };
  A.allSent = call => state(call).all;
  // the button at the top right, on the phone and once there's something on the call. A dot means there's something new since
  A.sendButton = () => {
    if (!S.phone() || K.empty(A.call)) return '';
    const s = state(A.call), fresh = s.both && !s.all;
    return U.btn('send' + (fresh ? ' new' : ''), { act: 'send' }, s.at && s.all ? 'Sent' : 'Send', fresh ? ' aria-label="Send. There’s something new"' : '');
  };
  // how long a call can be put back once it's finished
  A.stays = call => { const s = state(call), days = 'You can put this one back for 7 days.', kept = 'You can put this one back until you delete it.', sent = s.at ? `Sent ${F.when(s.at)}` : ''; return s.all ? (sent ? sent + '. ' : '') + days : S.phone() ? (sent ? sent + ', and changed since. ' : '') + kept : days; };

  // ---- the file. It's made as soon as the window opens, because a share menu only opens right at a tap.
  // job: { id (which call), step: making, ready or failed, slow (it takes a moment), done (a promise), file, at, n, own, lost, name (in Downloads) }
  let job = null, last = -1e4; const had = new Map(); // the photos that were read for it already
  const over = () => { job = null; had.clear(); };
  // a line with letters the PDF's own fonts don't have, drawn with the ones on this device
  const drawn = (t, bold, color) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), say = t.slice(0, 300), font = px => `${bold ? 700 : 400} ${px}px Lexend, system-ui, sans-serif`; x.font = font(96);
    const px = Math.min(96, 96 * 6000 / x.measureText(say).width), up = Math.ceil(px * 1.15); x.font = font(px); c.width = Math.ceil(x.measureText(say).width) + 8; c.height = Math.ceil(px * 1.55);
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.font = font(px); x.fillStyle = color; x.fillText(say, 4, up);
    return { ...RC.photos.copy(c, 6100, .9), px, up };
  };
  const ready = () => {
    const j = job = { id: A.call.id, step: 'making' };
    return j.done = (async () => {
      const late = setTimeout(() => { j.slow = true; if (job === j) A.draw(); }, 250);
      try {
        await A.photosIn(); if (job !== j) return;
        const call = A.call; K.settle(call, A.learned); G.stamp(call, A.me); A.keep();
        Object.assign(j, { at: Date.now(), n: call.log.seen[A.me] || 0, own: own(call) });
        const o = await F.make({ call, learned: A.learned, dev: A.me, by: S.device(), at: j.at, app: Number(A.version), photo: id => S.photos.get(id).catch(() => null), pic: drawn, had });
        Object.assign(j, { file: o.file, lost: o.lost, step: 'ready' });
      } catch (e) { console.error(e); j.step = 'failed'; }
      clearTimeout(late); if (job === j) A.draw();
    })();
  };

  // ---- the window
  D.send = from => { over(); A.now.sheet = { kind: 'send', from: from || '' }; RC.nav.under(); A.hold(); };
  const shut = D.shut; D.shut = () => { over(); shut(); };
  A.leave.push(() => { if (!A.now.sheet || A.now.sheet.kind !== 'send') over(); });
  // it goes back to where it was opened: the page, or the window that finishes the call
  D.sendDone = () => { const from = (A.now.sheet || {}).from; over(); A.now.sheet = from ? { kind: from } : null; A.hold(); };
  V.send = sheet => {
    const call = A.call, phone = S.phone(), s = state(call), to = phone ? 'iPad' : 'phone', name = `Send to my ${to}`, wide = 460;
    if (!job || job.id !== call.id) ready(); // the window was still open when the app was closed
    const j = job, cancel = U.link('Cancel', { act: 'sendDone' }, 'quiet'), lost = j.lost ? U.p(j.lost === 1 ? 'One photo isn’t on this device any more, so it doesn’t go along.' : `${j.lost} photos aren’t on this device any more, so they don’t go along.`, 'strong') : '';
    if (j.name) return { title: 'It’s in Downloads', wide, words: U.p(`The share menu couldn’t take it, so it’s saved on this ${S.device()}. Send it from Downloads:`) + U.p(j.name, 'strong') + lost + U.big('Done', { act: 'sendDone' }) };
    if (j.step === 'failed') return { title: name, wide, words: U.p('The file couldn’t be made. Nothing is lost.') + U.big('Try again', { act: 'sendAgain' }) + cancel };
    if (s.at && s.all) return { title: 'Sent ' + F.when(s.at), wide, words: U.p(`On your ${to}:`) + `<ol class="todo">${(phone ? ['Close the page that opens.', 'Open Runout Check.', 'Tap Open the call from my phone.', 'Pick the file. It’s in Downloads, or in your Drive.'] : ['Open Runout Check.', 'On a new call, tap Open a call.', 'Pick the file. It’s in Downloads, or in your Drive.']).map(t => `<li>${U.say(t)}</li>`).join('')}</ol>` + lost + U.big('Done', { act: 'sendDone' }) + U.link('Send it again', { act: 'sendIt' }, 'quiet') };
    const T = G.things(call), rows = s.both && !s.all ? U.holds(A.news(call, s.keys.map(k => ({ k, now: T.get(k) })), s.pics)) : '';
    return { title: name, wide, words: (rows ? U.p(s.at ? `Sent ${F.when(s.at)}. New since then:` : `New since it came from your ${to}:`) + rows + (phone || s.at ? '' : U.p('Save it to your Drive, then open it on your phone.')) : U.p('One file with the plates, readings, marks and photos. ' + (phone ? 'Quick Share sends it straight to your iPad. Drive works too.' : 'Save it to your Drive, then open it on your phone.')))
      + (s.down > s.at ? U.p(`It was saved to Downloads ${F.when(s.down)}.`) : '') + lost + (j.slow && j.step === 'making' ? U.big(A.adds() || 'Getting it ready', { act: 'sendIt', dim: true }) : U.big('Send it', { act: 'sendIt' })) + cancel };
  };
  D.sendAgain = () => { over(); A.draw(); };

  // Nothing waits for the share menu to close: a browser that never says it did would lock the app
  D.sendIt = () => { go(); };
  const go = async () => {
    if (performance.now() - last < 1200) return; last = performance.now(); // the second tap of a double one
    if (!job) return;
    if (job.step === 'making') await job.done; else if (job.step === 'ready' && F.clock(job.at) !== F.clock(Date.now())) await ready(); // the page in it says when it was sent
    const j = job; if (!j || j.step !== 'ready') return;
    const r = await RC.send(j.file, true), call = A.call.id === j.id ? A.call : null; last = -1e4; if (!call) return;
    if (r.how === 'shared') call.sent = { at: j.at, n: j.n, own: j.own };
    if (r.how === 'saved') { call.sent = { ...call.sent, down: j.at }; j.name = r.name; }
    A.keep(); A.draw();
  };
})(window.RC = window.RC || {});
