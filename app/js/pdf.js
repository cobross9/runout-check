// A PDF, written by hand: one page with a few lines to read, and one file inside it. Nothing in it is compressed. How each piece is written is
// in ISO 32000-1:2008 (PDF 1.7): objects and strings 7.3, the file as a whole 7.5, the page 7.7.3, a file inside a PDF 7.11.3 and 7.11.4,
// lines and boxes 8.5, text 9.4, and the fonts every reader has by itself, so they don't have to go along, 9.6.2.2.
(RC => {
  const bytes = t => Uint8Array.from(t, c => c.charCodeAt(0)); // a letter is a byte here
  // What those fonts can show (WinAnsi, annex D.2): plain letters and the accents of western Europe under their own numbers, and these
  const MORE = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
  const code = c => { const n = c.codePointAt(0); return n > 31 && n < 127 || n > 159 && n < 256 ? n : MORE[c] || 0; };
  const plain = t => [...t].every(code);
  // How wide each letter is in the bold font, from the space on, in thousandths of its height (Adobe's Helvetica-Bold.afm). The other font is
  // a bit narrower, so what fits in bold fits in both
  const WIDE = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  const wide = (t, size) => [...t].reduce((a, c) => a + (WIDE[c.normalize('NFD').charCodeAt(0) - 32] || 1000), 0) * size / 1000;

  const n2 = v => String(Math.round(v * 100) / 100), hex = (v, n) => v.toString(16).padStart(n, '0');
  const shown = t => '(' + [...t].map(c => String.fromCharCode(code(c) || 63)).join('').replace(/[\\()]/g, '\\$&') + ')';
  const named = t => '<feff' + Array.from({ length: t.length }, (_, i) => hex(t.charCodeAt(i), 4)).join('') + '>'; // any letter at all
  const when = at => { const d = new Date(at), z = -d.getTimezoneOffset(), p = v => String(v).padStart(2, '0'), a = Math.abs(z); return `(D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${z < 0 ? '-' : '+'}${p(Math.floor(a / 60))}'${p(a % 60)}')`; };
  const color = c => [1, 3, 5].map(i => n2(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');

  // o: { w, h (the page), title, at (when it was made), mark (a line near the top of the file, for whoever looks for it)
  //      boxes: [{ x, y, w, h, c }], lines: [{ t, x, y, size, bold, c, pic }], from the top left. y is the line the letters stand on. pic is the
  //             line as a JPEG { bytes, w, h, px (how big its letters are), up (how much of it is above that line) }, for letters the fonts don't have
  //      name, about, inside: [ArrayBuffer, typed array or Blob], long (how many bytes that is) }
  // Hands back the pieces of the file, in order
  const make = o => {
    const out = [], starts = [], size = b => b.byteLength === undefined ? b.size : b.byteLength, pics = o.lines.filter(l => l.pic), first = 9; let at = 0;
    const add = x => { const b = typeof x === 'string' ? bytes(x) : x; out.push(b); at += size(b); };
    const object = (...body) => { starts.push(at); add(starts.length + ' 0 obj\n'); body.forEach(add); add('\nendobj\n'); };
    const stream = (more, long, ...body) => object(`<< ${more}/Length ${long} >>\nstream\n`, ...body, '\nendstream');
    const draw = [
      ...o.boxes.map(b => `${color(b.c)} rg ${n2(b.x)} ${n2(o.h - b.y - b.h)} ${n2(b.w)} ${n2(b.h)} re f`),
      ...o.lines.map(l => { if (!l.pic) return `BT /${l.bold ? 'B' : 'R'} ${n2(l.size)} Tf ${color(l.c)} rg ${n2(l.x)} ${n2(o.h - l.y)} Td ${shown(l.t)} Tj ET`; const p = l.pic, k = l.size / p.px; return `q ${n2(p.w * k)} 0 0 ${n2(p.h * k)} ${n2(l.x)} ${n2(o.h - l.y - (p.h - p.up) * k)} cm /P${pics.indexOf(l)} Do Q`; })
    ].join('\n');
    add(`%PDF-1.7\n%\xe2\xe3\xcf\xd3\n%${o.mark}\n`);
    object(`<< /Type /Catalog /Pages 2 0 R /PageMode /UseNone /ViewerPreferences << /DisplayDocTitle true >> /Names << /EmbeddedFiles << /Names [${shown(o.name)} 8 0 R] >> >> >>`);
    object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${o.w} ${o.h}] /Resources << /Font << /R 5 0 R /B 6 0 R >>${pics.length ? ` /XObject << ${pics.map((l, i) => `/P${i} ${first + i} 0 R`).join(' ')} >>` : ''} >> /Contents 4 0 R >>`);
    stream('', draw.length, draw);
    for (const f of ['Helvetica', 'Helvetica-Bold']) object(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    object(`<< /Title ${named(o.title)} /CreationDate ${when(o.at)} /ModDate ${when(o.at)} >>`);
    object(`<< /Type /Filespec /F ${shown(o.name)} /UF ${named(o.name)} /Desc ${named(o.about)} /EF << /F ${first + pics.length} 0 R /UF ${first + pics.length} 0 R >> >>`);
    for (const l of pics) stream(`/Type /XObject /Subtype /Image /Width ${l.pic.w} /Height ${l.pic.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode `, size(l.pic.bytes), l.pic.bytes);
    stream(`/Type /EmbeddedFile /Subtype /application#2Foctet-stream /Params << /Size ${o.long} /CreationDate ${when(o.at)} /ModDate ${when(o.at)} >> `, o.long, ...o.inside);
    const table = at, id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => hex(b, 2)).join('');
    add(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n${starts.map(s => String(s).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${starts.length + 1} /Root 1 0 R /Info 7 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${table}\n%%EOF\n`);
    return out;
  };
  RC.pdf = { make, plain, wide };
})(window.RC = window.RC || {});
