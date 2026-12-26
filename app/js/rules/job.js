// What a screenshot of a call says: who it's for, where, and why. The live app's rules (src/call/01-reading.js, v205) without its page
// parts. js/label.js reads the lines, each with where it stands. On a job screen with the labels below, the name is the line under
// LOCATION / BILL TO, the address the two lines under Address, and the reason what stands behind Job summary and Issue. A screen without
// those labels gets no guesses, and the technician picks the lines.
// What gets picked is learned as a place ("the first line under Address") and counted. Never what the line said.
(RC => {
  const FIELDS = ['name', 'addr', 'why'], JOIN = { name: ' ', addr: ', ', why: ' · ' }, MOST = { name: 80, addr: 160, why: 300 };
  const USUAL = { name: 'loc.b1', addr: 'addr.b1+addr.b2', why: 'sum.r0+iss.r0' };
  // The screen's labels, as they're matched. colon: its value stands behind it. exact: 1 letter for letter, 2 the label is the whole line
  const LABELS = [
    { id: 'loc', p: 'location bill to' }, { id: 'ask', p: 'ask atlas' }, { id: 'contact', p: 'contact details' }, { id: 'sched', p: 'scheduled', exact: 1 }, { id: 'jobno', p: 'job#', exact: 1 },
    { id: 'type', p: 'type', colon: 1, exact: 1 }, { id: 'bu', p: 'business unit', colon: 1 }, { id: 'sum', p: 'job summary', colon: 1 }, { id: 'iss', p: 'issue', colon: 1, exact: 1 },
    { id: 'nsys', p: 'no of system s', colon: 1 }, { id: 'age', p: 'age', colon: 1, exact: 1 }, { id: 'spec', p: 'special instruc' }, { id: 'less', p: 'less', exact: 2 }, { id: 'arr', p: 'arrival window' },
    { id: 'starts', p: 'starts', exact: 2 }, { id: 'ends', p: 'ends', exact: 2 }, { id: 'addr', p: 'address', exact: 2 }, { id: 'tax', p: 'tax zone' }, { id: 'calc', p: 'calculate distance and drive time' },
    { id: 'callrec', p: 'call recording' }, { id: 'recest', p: 'recommended estimates' }, { id: 'pinned', p: 'pinned notes' }, { id: 'review', p: 'review', exact: 2 }, { id: 'dash', p: 'dashboard', exact: 2 }
  ], IDS = LABELS.map(a => a.id), CORE = ['loc', 'addr', 'sum', 'iss', 'tax', 'calc', 'sched', 'jobno', 'bu', 'type', 'arr'];
  const plain = s => String(s || '').toLowerCase().replace(/[^a-z0-9#]+/g, ' ').trim(), letters = s => (s.match(/[A-Za-z0-9]/g) || []).length;
  const clean = (v, f) => String(v || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MOST[f]);
  const far = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };

  // is this line one of the labels? { id, rest (what stands behind its colon on the same line) }
  const label = t => {
    const z = plain(t), w = z.split(' '); if (!z) return null;
    for (const a of LABELS) {
      const head = w.slice(0, a.p.split(' ').length).join(' ');
      if (a.exact === 2) { if (z === a.p || z.length <= a.p.length + 1 && far(z, a.p) <= (a.p.length > 5 ? 1 : 0)) return { id: a.id, rest: '' }; continue; }
      if (a.exact ? head !== a.p : far(head, a.p) > Math.max(1, Math.round(a.p.length * .15))) continue;
      if (!a.colon) return { id: a.id, rest: '' };
      const i = t.indexOf(':'); if (a.exact && (i < 0 || i > a.p.length + 3)) continue;
      return { id: a.id, rest: i >= 0 ? t.slice(i + 1).trim() : '' };
    }
    return null;
  };

  // the lines in reading order: row by row, left to right, without the stray marks. Each one gets i (its number), h, cy and an (its label)
  const lines = raw => {
    const L = raw.map(q => ({ t: String(q.t || '').replace(/\s+/g, ' ').trim(), x0: +q.x0 || 0, y0: +q.y0 || 0, x1: +q.x1 || 0, y1: +q.y1 || 0, ws: Array.isArray(q.ws) ? q.ws.filter(w => Array.isArray(w) && w.length === 3).map(w => [+w[0] || 0, +w[1] || 0, String(w[2] || '')]) : null })).filter(q => q.t);
    for (const q of L) { q.h = Math.max(4, q.y1 - q.y0); q.cy = (q.y0 + q.y1) / 2; }
    const rows = [], out = [];
    for (const q of L.sort((a, b) => a.cy - b.cy)) {
      const r = rows[rows.length - 1];
      if (r && Math.abs(q.cy - r.cy) < .5 * Math.max(q.h, r.h)) { r.L.push(q); r.cy = r.L.reduce((a, x) => a + x.cy, 0) / r.L.length; r.h = Math.max(r.h, q.h); } else rows.push({ cy: q.cy, h: q.h, L: [q] });
    }
    for (const r of rows) {
      const R = [];
      for (const q of r.L.sort((a, b) => a.x0 - b.x0)) {
        const p = R[R.length - 1], h = p ? Math.max(p.h, q.h) : 0;
        // a line that was read in two pieces
        if (p && q.x0 - p.x1 < 1.6 * h && letters(p.t) >= 2) { p.t += (q.x0 - p.x1 < .2 * h ? '' : ' ') + q.t; p.ws = p.ws && q.ws ? p.ws.concat(q.ws) : null; p.x1 = Math.max(p.x1, q.x1); p.y0 = Math.min(p.y0, q.y0); p.y1 = Math.max(p.y1, q.y1); p.h = Math.max(4, p.y1 - p.y0); p.cy = (p.y0 + p.y1) / 2; } else R.push({ ...q });
      }
      out.push(...R.filter(q => letters(q.t) >= 2));
    }
    // the map pin beside an address, read as a letter or two: the line under it starts under this line's second word
    for (const q of out) {
      const W = q.ws; if (!W || W.length < 2 || W[0][2].length > 2 || /^[A-Za-z]{2}$/.test(W[0][2])) continue;
      const B = out.find(b => b !== q && b.y0 > q.y1 - .2 * q.h && b.y0 - q.y1 < 1.2 * q.h && Math.abs(b.x0 - W[1][0]) < .6 * q.h); if (!B || B.x0 - W[0][1] < .15 * q.h) continue;
      q.ws = W.slice(1); q.t = q.ws.map(w => w[2]).join(' '); q.x0 = W[1][0];
    }
    out.forEach((q, i) => { q.i = i; q.an = label(q.t); });
    return out;
  };

  // ---- the line at a place. below: the first, second… under a label, in its column, until another label or a wide gap
  const below = (L, A, n) => {
    const h = A.h, C = L.filter(q => q !== A && q.y0 >= A.y1 - .3 * h && q.x0 >= A.x0 - 1.5 * h && q.x0 <= A.x0 + 5 * h).sort((a, b) => a.y0 - b.y0); let prev = A.y1, k = 0, last = -1e9;
    for (const q of C) { if (q.y0 - prev > 3.5 * Math.max(h, q.h) || q.an) return null; if (Math.abs(q.cy - last) < .5 * q.h) continue; k++; last = q.cy; if (k === n) return q; prev = q.y1; }
    return null;
  };
  // a line together with the ones it goes on in: right below it, under its label or under its first word, until the next label.
  // Not as in the live app: there a label in the other column of a wide screen ended it too, and so did the third line, and the rest was lost.
  // It also took lines of the other column. And where the labels stand in a column of their own, what's behind the next one belongs to that one
  const goesOn = (L, V, t) => {
    const src = [V.i], far = V.x0 + (1 - t.length / Math.max(1, V.t.length)) * (V.x1 - V.x0) + 1.5 * V.h, next = q => L.some(a => a !== V && a.an && a.x1 < q.x0 && /:\s*$/.test(a.t) && Math.abs(a.cy - q.cy) < .6 * a.h); let prev = V;
    for (const q of L.filter(q => q.y0 > V.y0 + .5 * V.h && q.x0 >= V.x0 - V.h && q.x0 <= far).sort((a, b) => a.y0 - b.y0)) { if (q.an || q.y0 - prev.y1 > .9 * V.h || next(q) || src.length >= 9) break; t += ' ' + q.t; src.push(q.i); prev = q; }
    return { src, t };
  };
  // beside: behind its colon, else to its right on the same row, and then the lines it goes on in
  const beside = (L, A) => {
    const V = A.an && A.an.rest ? A : L.filter(q => !q.an && q.x0 > A.x1 && Math.abs(q.cy - A.cy) < .6 * A.h).sort((a, b) => a.x0 - b.x0)[0] || null, t = V ? V === A ? A.an.rest : V.t : '';
    return t ? goesOn(L, V, t) : null;
  };
  // a place, or a few: 'addr.b1+addr.b2' is the first two lines under Address, 'iss.r0' is what stands behind Issue
  const isPlace = r => typeof r === 'string' && r.length < 80 && r.split('+').every(p => { const m = p.match(/^([a-z]+)\.(r0|b[1-6])$/); return m && IDS.includes(m[1]); });
  const at = (L, f, place) => {
    const parts = [];
    for (const p of place.split('+')) { const [id, w] = p.split('.'), A = L.find(q => q.an && q.an.id === id); if (!A) continue; const v = w === 'r0' ? beside(L, A) : below(L, A, +w.slice(1)); if (v) parts.push(v.src ? v : { src: [v.i], t: v.t }); }
    const v = parts.length ? value(f, parts.map(p => p.t)) : ''; return v ? { v, src: parts.flatMap(p => p.src), place } : null;
  };

  // ---- the words that go in: without a label in front of them, the map pin, or what ran in from beside them. All capitals made normal
  const said = q => q.an && q.an.rest ? q.an.rest : q.t;
  const small = (s, addr) => {
    if (/[a-z]/.test(s)) return s;
    const t = s.toLowerCase().replace(/(^|[\s\-'’(/.])([a-z])/g, (m, a, b) => a + b.toUpperCase());
    return !addr ? t : t.replace(/,\s*([A-Za-z]{2})(?=\s+\d{5}|\s*$)/, (m, a) => ', ' + a.toUpperCase()).replace(/\b(Ne|Nw|Se|Sw)\b/g, m => m.toUpperCase()).replace(/\bPo Box\b/g, 'PO Box');
  };
  const value = (f, list) => {
    let T = list.map(t => String(t || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (f !== 'why') T = T.map(t => t.replace(/\s*\b(tax\s*zone|calculate distance|ask atlas|contact details)\b.*$/i, '').replace(/^\S{0,2}[^A-Za-z0-9\s,.#'’-]\S{0,2}\s+/, '').replace(/^[^A-Za-z0-9]+/, '').replace(/^[A-Za-z]\s+(?=\d)/, '').trim()).filter(Boolean).map(t => small(t, f === 'addr'));
    return clean(T.join(JOIN[f]), f);
  };

  // ---- what it guesses. known: at least three of the job screen's own labels are there. counts: what was picked before, by place. A place
  // of the technician's own leads once it was used twice, because the usual one counts for one and a half
  const known = L => new Set(L.filter(q => q.an && CORE.includes(q.an.id)).map(q => q.an.id)).size >= 3;
  const kept = (counts, f) => Object.fromEntries(Object.entries(counts && counts[f] || {}).filter(([r, n]) => isPlace(r) && +n > 0).map(([r, n]) => [r, Math.min(999, +n | 0)]));
  const guess = (L, counts) => Object.fromEntries(FIELDS.map(f => {
    const m = kept(counts, f), d = USUAL[f]; m[d] = Math.max(1.5, (m[d] || 0) + .5);
    for (const r of Object.keys(m).sort((a, b) => m[b] - m[a])) { const g = at(L, f, r); if (g) return [f, g]; }
    return [f, null];
  }));
  // the place of the lines that were used, and one more for it in the counts. At most 12 places for each field.
  // Not as in the live app: a line that goes on in the next one has one place. There the second half was learned as a place of its own as
  // well, and once that led, the second half came out twice
  const place = (L, src) => {
    const parts = [], had = new Set(), whole = (A, i) => { const r = beside(L, A); if (r && r.src[0] === i) r.src.forEach(j => had.add(j)); };
    for (const i of src) {
      const q = L[i]; if (!q || had.has(i)) continue; let p = '';
      if (q.an && q.an.rest) { p = q.an.id + '.r0'; whole(q, i); }
      else {
        const left = L.filter(a => a.an && a.x1 < q.x0 && Math.abs(a.cy - q.cy) < .6 * a.h).sort((a, b) => b.x1 - a.x1)[0];
        if (left && !left.an.rest) { p = left.an.id + '.r0'; whole(left, i); }
        else for (const A of L.filter(a => a.an && a.y1 <= q.y0 + .3 * a.h && q.x0 >= a.x0 - 1.5 * a.h && q.x0 <= a.x0 + 5 * a.h).sort((a, b) => b.y0 - a.y0)) { for (let n = 1; n <= 6 && !p; n++) if (below(L, A, n) === q) p = A.an.id + '.b' + n; if (p) break; }
      }
      if (p && !parts.includes(p)) parts.push(p);
    }
    return parts.join('+');
  };
  // what there is to pick from: each line without its label, and one that goes on in the next as one piece. A label with nothing behind it is left out
  const pieces = L => {
    // a line on the same row as a label may stand under a heading of its own, in the other column
    const out = [], had = new Set(), under = q => L.some(a => a.an && !/:/.test(a.t) && [1, 2].some(n => below(L, a, n) === q)), words = q => !q.an ? q.t : q.an.rest || (q.t.match(/:\s*(\S.*)$/) || [])[1] || '';
    for (const q of L) {
      if (had.has(q.i)) continue; const t = words(q), r = q.an && !t && /:$/.test(q.t) ? beside(L, q) : null, p = !q.an ? { src: [q.i] } : t ? goesOn(L, q, t) : r && !under(L[r.src[0]]) ? r : null, src = p ? p.src.filter(i => !had.has(i)) : [];
      if (src.length) { src.forEach(i => had.add(i)); out.push({ src, t: src.map(i => words(L[i])).join(' '), id: q.an ? q.an.id : '' }); }
    }
    return out;
  };
  const learn = (counts, L, used) => {
    const next = {}; let any = false;
    for (const f of FIELDS) {
      const m = kept(counts, f), r = used[f] && used[f].length ? place(L, used[f]) : '';
      if (r && isPlace(r)) { m[r] = (m[r] || 0) + 1; any = true; }
      for (const x of Object.keys(m).sort((a, b) => m[b] - m[a]).slice(12)) delete m[x];
      next[f] = m;
    }
    return any ? next : null;
  };

  // ---- New, not in the live app: a name off a picture. A capital I looks just like a small l there, so Ian came out as lan, and III as lll. No
  // word of a name starts with a small l, so there it's an I again. The small words in a name (de la, de los) stay. Where the whole line is in
  // small letters the l can be a true one, and then it only gets its capital
  const LITTLE = /^(?:l[ao]s?|les?|del?|d[aiu]|v[ao]n|de[rn]|y|e|and|of|the|jr|sr)$/, OF_ITS_OWN = /^(?:l[ao]s?|les?)$/;
  const person = t => {
    if (/\d/.test(t)) return t;
    const W = String(t || '').split(' '), bare = W.map(w => w.replace(/^[^A-Za-z|]+|[^A-Za-z|]+$/g, '')), tall = w => /^[A-Z]/.test(w), others = i => bare.filter((w, j) => j !== i && /^[A-Za-z]/.test(w));
    return W.map((w, i) => {
      const b = bare[i], put = x => w.replace(b, () => x), mixed = others(i).some(tall);
      if (i && mixed && (/^[lIi|]{3}$/.test(b) || /^[l|][lIi|]$/.test(b))) return put('I'.repeat(b.length)); // the second, the third
      if (b === '|') return i && mixed && (i === W.length - 1 || i === 1) ? put('I') : w; // an initial
      if (/^[l|][A-Za-z]/.test(b)) {
        const rest = b.slice(1), own = OF_ITS_OWN.test(b), true_l = own || /^i/.test(rest) || !mixed && !/^(?:[^aeiouyl]|ai?n$)/.test(rest);
        if (!i) return put((true_l && b[0] === 'l' ? 'L' : 'I') + rest);
        if (!own && others(i).every(x => tall(x) || LITTLE.test(x) || x[0] === 'l')) return put((true_l && b[0] === 'l' ? 'L' : 'I') + rest);
      }
      // the second half of a name: Mclntosh, Test-lbarra
      return put(b.replace(/^(Ma?c)l(?=[^aeiouy])/, '$1I').replace(/-l(?=[^aeiouyl])/g, '-I'));
    }).join(' ');
  };

  // ---- New, not in the live app: the quick choice that the reason fits. Only when it fits one, and only that one. Anything that isn't
  // clear stays in the screen's own words. (A leak is only a water leak when water, a drain or a ceiling is named.)
  const NO = '(?:not|isn[\'’]?t|is not|won[\'’]?t|wont|will not|doesn[\'’]?t|does not|never|can[\'’]?t|cannot|stopped|quit|no longer)', TWO = '\\s+(?:[a-z]+\\s+){0,2}?';
  const LINK = '(?:\\s+(?:unit|system|is|are|has|was|it|its|both|upstairs|downstairs|just|completely|totally|currently|went|gone|in|the|whole|entire|house|home|again))*?';
  const DEAD = `(?:out|down|dead|died|broke|broken|quit|stopped|${NO}\\s+(?:work(?:ing)?|run(?:ning)?|start(?:ing)?|com(?:e|ing) on|turn(?:ing)? on|on))(?![a-z])(?!\\s+of\\b)`, AC = 'a[/. ]?c|air\\s?cond(?:itioner|itioning|\\.)?', HEAT = 'heat(?:er|ing)?|furnace';
  const FITS = {
    'No cooling': [`\\bno\\s+(?:cool(?:ing)?|cold air|cool air|${AC})\\b`, `\\b${NO}${TWO}(?:cool(?:ing)?|cold)\\b`, `\\b(?:${AC})${LINK}\\s+${DEAD}`, '\\bblow(?:s|ing)?\\s+(?:out\\s+)?(?:warm|hot)\\b', '\\b(?:warm|hot) air (?:coming|blowing)\\b'],
    'No heat': [`\\bno\\s+(?:heat(?:ing)?|hot air|warm air)\\b`, `\\b${NO}${TWO}(?:heat(?:ing)?|warm|hot)\\b`, `\\b(?:${HEAT})${LINK}\\s+${DEAD}`, `\\b(?:${HEAT})${LINK}\\s+blow(?:s|ing)?\\s+(?:out\\s+)?(?:cold|cool)\\b`],
    'Water leak': ['\\bwater\\s+(?:is\\s+)?(?:leak|drip|coming|pouring|damage)', '\\bleak(?:s|ing)?\\s+(?:out\\s+)?water\\b', '\\b(?:leak(?:s|ing)?|drip(?:s|ping)?)\\s+(?:[a-z]+\\s+){0,3}ceiling\\b', '\\bceiling\\s+(?:is\\s+)?(?:leak|drip)', '\\bwater\\s+(?:in|on|from|around|under)\\s+(?:the\\s+)?(?:drain |secondary |emergency )?(?:pan|attic|ceiling|floor|closet|unit|vent|vents|furnace|air handler)\\b',
      '\\b(?:drain|condensate|drain line|drain pan|condensate line|pan)\\s+(?:is\\s+)?(?:leak|clog|back(?:ed|ing)? ?up|full|overflow|drip|plug)', '\\b(?:clogged|plugged|backed up|overflowing|leaking)\\s+(?:ac\\s+|condensate\\s+)?(?:drain|drain line|drain pan|condensate|pan)\\b'],
    Maintenance: ['\\bmaint(?:enance|\\b)', '\\btune\\s?-?\\s?ups?\\b', '\\bcheck\\s?-?\\s?ups?\\b', '\\b(?:seasonal|spring|fall|annual|yearly|routine|preventive|preventative)\\s+(?:[a-z/]+\\s+)?(?:service|visit|check|inspection|cleaning)\\b']
  }, TESTS = Object.entries(FITS).map(([t, list]) => [t, new RegExp(list.join('|'), 'i')]);
  // "not blowing hot air" is about the heat, and "blowing hot air" is about the cooling
  const NOT_HOT = new RegExp(`\\b(?:no|${NO})${TWO}(?:warm|hot)\\b`, 'gi');
  const choice = text => { const t = clean(text, 'why').toLowerCase(), fits = TESTS.filter(([n, re]) => re.test(n === 'No cooling' ? t.replace(NOT_HOT, ';') : t)); return fits.length === 1 ? fits[0][0] : ''; };

  // ---- New, not in the live app: is the reason about the heating or the cooling? The quick choice it fits, else words that are only about one
  // of the two. A heat pump does both, a water heater is neither, and a furnace that leaks water does it with the cooling on just as well, so
  // those say nothing. '' when it isn't clear
  const WARM = /\b(?:heat(?:s|er|ers|ing)?|furnaces?|burners?|pilot|ignit(?:e|er|or|ion))\b/i, COLD = /(?:^|[^a-z0-9])(?:a[/.]?c|air\s?cond[a-z]*|cool(?:s|ing)?)(?![a-z0-9])/i;
  const side = text => {
    const t = clean(text, 'why').replace(/\bheat\s?pumps?\b|\b(?:hot\s+)?water\s+heaters?\b/gi, ';'), fits = choice(t); if (fits === 'No heat') return 'heat'; if (fits === 'No cooling') return 'cool';
    const warm = WARM.test(fits === 'Water leak' ? t.replace(/\bfurnaces?\b/gi, ';') : t), cold = COLD.test(t); return warm === cold ? '' : warm ? 'heat' : 'cool';
  };

  RC.rules = RC.rules || {};
  RC.rules.job = { FIELDS, MOST, clean, plain, lines, known, guess, said, value, person, pieces, place, learn, choice, side };
})(window.RC = window.RC || {});
