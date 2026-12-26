// Drawing. A page is a piece of HTML. A new page takes the old one's place; on the same page only what changed is touched, so a
// field keeps its cursor and a picture doesn't start its entrance again. A piece with data-k is only kept while its data-k stays.
(RC => {
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // a model number stays in one piece, unless it has to break to fit
  const say = t => esc(t).replace(/(\w)-(?=\w)/g, '$1\u2060-\u2060').replace(/System (?=\d)/g, 'System\u00a0');
  const svg = (box, w, h, stroke, d) => `<svg width="${w}" height="${h}" viewBox="0 0 ${box}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    back: svg('12 20', 12, 20, 2.6, '<path d="M10 2 2 10 10 18"/>'),
    next: svg('12 20', 9, 15, 2.6, '<path d="M2 2 10 10 2 18"/>'),
    pen: svg('24 24', 22, 22, 2, '<path d="M4 20l1.2-4.8L16.5 3.9a1.8 1.8 0 0 1 2.6 0l1 1a1.8 1.8 0 0 1 0 2.6L8.8 18.8 4 20Z"/>'),
    mic: svg('34 34', 22, 22, 2.8, '<rect x="12" y="3.5" width="10" height="17" rx="5"/><path d="M7 16a10 10 0 0 0 20 0M17 26v5"/>'),
    ok: svg('16 13', 18, 15, 2.4, '<path d="M1.5 6.5 6 11 14.5 1.5"/>'),
    x: svg('18 18', 18, 18, 2, '<path d="M4 4 14 14M14 4 4 14"/>'),
    slide: svg('26 18', 26, 18, 2.4, '<path d="M8 2 2 9 8 16M18 2 24 9 18 16"/>'),
    del: svg('26 20', 26, 20, 2.2, '<path d="M8.5 2H22a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8.5L2 10Z"/><path d="M12.5 7l6 6M18.5 7l-6 6"/>'),
    scan: svg('34 34', 22, 22, 2.8, '<path d="M4 11V7a3 3 0 0 1 3-3h4M23 4h4a3 3 0 0 1 3 3v4M30 23v4a3 3 0 0 1-3 3h-4M11 30H7a3 3 0 0 1-3-3v-4M9 17h16"/>'),
    picture: svg('34 34', 22, 22, 2.8, '<rect x="4" y="6" width="26" height="22" rx="3"/><path d="M5 25l7.5-8 5.5 5.5 4-3.5 7 6.5"/><circle cx="22.5" cy="13" r="2" fill="currentColor"/>'),
    camera: svg('34 34', 22, 22, 2.8, '<path d="M4 10.5a3 3 0 0 1 3-3h4l2.4-3.5h7.2L23 7.5h4a3 3 0 0 1 3 3V26a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z"/><circle cx="17" cy="17.5" r="5.5"/>'),
    paste: svg('34 34', 22, 22, 2.8, '<path d="M12 6H8a2.5 2.5 0 0 0-2.5 2.5v19A2.5 2.5 0 0 0 8 30h18a2.5 2.5 0 0 0 2.5-2.5v-19A2.5 2.5 0 0 0 26 6h-4M12 4h10v5H12Z"/>'),
    light: svg('24 24', 22, 22, 2, '<path d="M7 2.5h10v4l-2.8 4V20a1.5 1.5 0 0 1-1.5 1.5h-1.4A1.5 1.5 0 0 1 9.8 20v-9.5L7 6.5ZM7 6h10M12 13v2.5"/>'),
    play: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 2.8v14.4L17 10Z"/></svg>',
    stop: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="1.5"/></svg>'
  };
  // what a tap does: go is an address, act is one of RC.acts
  const tap = o => o.go ? ` data-go="${esc(o.go)}"` : o.act ? ` data-act="${esc(o.act)}"` : '';
  const pc = v => (v * 100).toFixed(2) + '%', rings = list => list.map((r, i) => `<span class="ring" style="left:${pc(r[0])};top:${pc(r[1])};width:${pc(r[2])};height:${pc(r[3])};animation-delay:${(.3 + i * .12).toFixed(2)}s"></span>`).join('');
  const btn = (cls, o, inside, more) => `<button type="button"${cls ? ` class="${cls}"` : ''}${tap(o)}${more || ''}>${inside}</button>`;
  const ui = {
    esc, say, tap, btn, icon: n => ICONS[n],
    // a drawing by its name, or a photo by @ and its id. small is for rows and thumbnails
    img: (n, alt, small) => {
      if (n[0] !== '@') return `<img src="pictures/${n}.webp" alt="${esc(alt || '')}" draggable="false">`;
      const u = RC.photos.src(n.slice(1), small); return `<img class="photo${RC.photos.fits(n.slice(1)) ? ' fit' : ''}"${u ? ` src="${u}"` : ''} alt="${u ? esc(alt || 'Your photo') : ''}" draggable="false">`;
    },
    // who: somebody's name or address behind it, which may break at its own hyphen
    h: (t, who) => `<h1 class="h" tabindex="-1">${[say(t), esc(who)].filter(Boolean).join(' ')}</h1>`,
    kicker: t => `<p class="kicker">${say(t)}</p>`,
    p: (t, cls) => t ? `<p class="p${cls ? ' ' + cls : ''}">${say(t)}</p>` : '',
    link: (t, o, cls) => btn('link' + (cls ? ' ' + cls : ''), o, say(t)),
    // a heading, or a small line, with a link at its right end
    titled: (first, link, over) => link ? `<div class="titled${over ? ' over' : ''}">${first}${link}</div>` : first,
    links: list => { const l = list.filter(Boolean); return l.length ? `<div class="links">${l.join('')}</div>` : ''; },
    big: (t, o) => btn('big' + (o.dim ? ' dim' : ''), o, (o.icon ? ICONS[o.icon] : '') + say(t)),
    // a picture in hand. rings: where what was read stands in it, each [left, top, width, height] in shares of the picture
    rings,
    // all of it, with something over it (inside, and more for the tag that holds it)
    whole: (url, ar, alt, inside, more) => `<div class="shot" style="--ar:${ar.toFixed(4)}"><div class="whole"${more || ''}>${url ? `<img src="${url}" alt="${esc(alt)}" draggable="false">` : ''}${inside || ''}</div></div>`,
    // one part of a screenshot, on a card of its own. pic: { url, w, h }, part and marks: [x, y, w, h] in the picture's own pixels, most: how wide the card may get
    cutout: (pic, [x, y, w, h], marks, most, alt) => `<div class="cutout" style="--ar:${(w / h).toFixed(4)}${most ? `;--most:${Math.round(most)}px` : ''}"><img src="${pic.url}" alt="${esc(alt)}" draggable="false" style="left:${pc(-x / w)};top:${pc(-y / h)};width:${pc(pic.w / w)};height:${pc(pic.h / h)}">${rings(marks.map(r => [(r[0] - x) / w, (r[1] - y) / h, r[2] / w, r[3] / h]))}</div>`,
    one: n => `<div class="one${n[0] === '@' ? ' whole-photo' : ''}">${ui.img(n)}</div>`,
    // how a test that was taken stands: it found something or still needs a number, it's fine, or it only shows numbers
    mark: m => m ? `<span class="mark ${m}" role="img" aria-label="${{ found: 'Look at this one', fine: 'Fine', read: 'Numbers only' }[m]}">${m === 'found' ? '' : ICONS.ok}</span>` : '',
    // one of a few, all in a row: [what it does, its words], and which one is on
    which: (list, on) => `<div class="which">${list.map(([act, t]) => btn('', { act }, say(t), ` aria-pressed="${act === on}"`)).join('')}</div>`,
    // rows to tap: { t, m (a small line under it), go or act, on, pen, mark, quiet }
    rows: (list, two) => `<div class="rows${two ? ' two' : ''}">${list.map(r => btn('row' + (r.on ? ' on' : '') + (r.quiet ? ' quiet' : ''), r, `<span>${say(r.t)}${r.m ? `<small>${say(r.m)}</small>` : ''}</span>${ui.mark(r.mark)}${r.pen ? `<span class="pen">${ICONS.pen}</span>` : ICONS.next}`, r.on === undefined ? '' : ` aria-pressed="${!!r.on}"`)).join('')}</div>`,
    // what's in a call, or new in it: a small name and a few words
    holds: list => `<div class="holds">${list.map(([l, v]) => `<div><span>${l}</span><b>${say(v)}</b></div>`).join('')}</div>`,
    lines: list => list.length ? `<div class="lines">${list.map(t => `<p>${say(t)}</p>`).join('')}</div>` : '',
    chipsIn: list => list.map(c => btn('chip' + (c.on ? ' on' : ''), c, say(c.t), ` aria-pressed="${!!c.on}"`)).join(''),
    chips: list => `<div class="chips">${ui.chipsIn(list)}</div>`,
    field: (label, name, value, o) => `<label class="label${o && o.wide ? ' wide' : ''}">${esc(label)}<input type="text" class="field" data-in="${name}" value="${esc(value)}" autocomplete="off" enterkeyhint="${o && o.last ? 'done' : 'next'}" ${o && o.set || 'autocapitalize="words"'}${o && o.focus ? ' data-focus' : ''}></label>`,
    // the number keys. minus takes the point's place
    keys: minus => `<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', minus ? '−' : '.', '0', '⌫'].map(k => btn('key', { act: 'key:' + (k === '⌫' ? 'del' : k === '−' ? 'minus' : k) }, k === '⌫' ? ICONS.del : k, { '⌫': ' aria-label="Delete"', '.': ' aria-label="Point"', '−': ' aria-label="Minus"' }[k] || '')).join('')}</div>`,
    area: (label, name, value) => `<label class="label">${esc(label)}<textarea class="field" rows="3" data-in="${name}">${esc(value)}</textarea></label>`,
    // one that shows all of a long line. It's still one line, so the keyboard's Done works in it like in any other
    grow: (label, name, value, more) => `<textarea class="field grow" rows="${Math.max(1, Math.min(7, Math.ceil(value.length / (innerWidth < 700 ? 29 : 42))))}" data-one data-in="${name}" aria-label="${esc(label)}" autocomplete="off" enterkeyhint="done" ${more || ''}>${esc(value)}</textarea>`
  };

  // the same piece of the page: the same kind, the same first class, and the same data-k
  const cls = e => (e.getAttribute('class') || '').split(' ')[0];
  const same = (a, b) => a.nodeName === b.nodeName && (a.nodeType !== 1 || a.getAttribute('data-k') === b.getAttribute('data-k') && cls(a) === cls(b));
  const patch = (now, next) => {
    if (now.nodeType !== 1) { if (now.nodeValue !== next.nodeValue) now.nodeValue = next.nodeValue; return; }
    for (const a of [...now.attributes]) if (!next.hasAttribute(a.name)) now.removeAttribute(a.name);
    for (const a of next.attributes) if (now.getAttribute(a.name) !== a.value) now.setAttribute(a.name, a.value);
    // what's being typed is left alone, or the phone's keyboard starts repeating letters
    if (now.nodeName === 'INPUT' || now.nodeName === 'TEXTAREA') { if (now.value !== next.value && now !== document.activeElement) now.value = next.value; return; }
    children(now, next);
  };
  // A line that comes or goes above a field must never take the field with it, or the keyboard closes in the middle of a word:
  // a piece that's still there further on is kept, what stood before it is gone, and anything else is new.
  const children = (now, next) => {
    let a = now.firstChild;
    const drop = to => { while (a !== to) { const after = a.nextSibling; a.remove(); a = after; } };
    for (const b of [...next.childNodes]) {
      let m = a; while (m && !same(m, b)) m = m.nextSibling;
      if (!m) { now.insertBefore(b, a); continue; }
      drop(m); a = m.nextSibling; patch(m, b);
    }
    drop(null);
  };
  ui.fill = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; children(el, t.content); };
  RC.ui = ui;
})(window.RC = window.RC || {});
