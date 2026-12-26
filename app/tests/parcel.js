// The file a call goes in: random calls have to come out exactly as they went in, and a file that's cut off, changed, newer, from the live
// app or something else has to say so and hand over nothing. For Claude's checks only; no part of the app.
//   node app/tests/parcel.js [how many calls] [seed]. OUT=folder keeps a few of the files, for looking at them with other PDF programs
const fs = require('fs'), T = require('./load'), { FILES, house } = require('./house');
const many = Number(process.argv[2]) || 200, seed = Number(process.argv[3]) || 7, r = T.random(seed), RC = T.app(...FILES, 'js/merge.js', 'js/older.js', 'js/pdf.js', 'js/parcel.js'), P = RC.parcel, ME = 'dtestphone1', H = house(RC, r);
// the same whatever the order of what's in it
const plain = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
let bad = 0; const wrong = (...t) => { bad++; if (bad < 12) console.log('WRONG', ...t); };
const box = n => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = Math.floor(r() * 256); return b.buffer; };
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');
const pic = t => ({ bytes: new Uint8Array(JPEG), w: 1, h: 1, px: 64, up: 1 });
const make = async (call, learned, more) => {
  const had = new Map(), photo = async id => { if (!had.has(id)) had.set(id, { bytes: box(r.between(200, 3000)), w: r.between(100, 2048), h: r.between(100, 2048) }); return had.get(id); };
  RC.merge.stamp(call, ME);
  return { ...await P.make({ call, learned, dev: ME, by: r.pick(['phone', 'iPad']), at: Date.now() - r.between(0, 9e8), app: 4, photo, pic, ...more }), had };
};
const codeOf = async f => { try { await P.open(f); return 'opened'; } catch (e) { return e.code || String(e.stack); } };

(async () => {
  let photos = 0, longest = 0;
  for (let i = 0; i < many; i++) {
    const M = H.learned(), c = H.call(M, r.between(0, 60)); for (const l of new Set(c.os.flatMap(o => o.it.map(x => x.n)))) if (r.chance(.2)) M.pics[l] = 'p' + H.hex(16);
    // sometimes it was sent before, and something from the other device is still being asked
    if (r.chance(.3)) { c.name = 'Test Customer'; RC.merge.stamp(c, ME); c.sent = { n: 1, at: 4 }; c.asks = [{ by: 'iPad', k: ['["call","name"]'], a: { '["call","name"]': '"Test Customer"' }, b: { '["call","name"]': 'x' }, d: { '["call","name"]': ['dother1234', 77] } }]; }
    RC.merge.stamp(c, ME); const want = plain(P.pack(c, M)), log = plain(c.log), before = plain(c), { file, had } = await make(c, M); longest = Math.max(longest, file.size);
    if (plain(c) !== before) wrong(i, 'making the file changed the call');
    let o; try { o = await P.open(file); } catch (e) { wrong(i, 'it doesn’t open:', e.code || e.stack); continue; }
    if (plain(o.call) !== want) { const a = plain(o.call); let j = 0; while (a[j] === want[j]) j++; wrong(i, 'it came out as', a.slice(Math.max(0, j - 60), j + 60), 'and went in as', want.slice(Math.max(0, j - 60), j + 60)); }
    if (plain(o.log) !== log) wrong(i, 'its log isn’t the same');
    if (plain(o.asked) !== plain(c.asks ? { '["call","name"]': ['dother1234', 77] } : {})) wrong(i, 'what’s still asked isn’t the same', plain(o.asked));
    if (o.call.sent || o.call.log || o.call.asks) wrong(i, 'something of this device only went along');
    for (const id of [...o.call.photos.map(p => p.id), ...Object.values(o.own)]) for (const k of [id, id + '.s']) { photos++; const x = await o.photo(k), y = had.get(k); if (Buffer.compare(Buffer.from(x.bytes), Buffer.from(y.bytes)) || x.w !== y.w || x.h !== y.h) wrong(i, 'a photo isn’t the same'); }
    const names = new Set(c.os.flatMap(x => x.it.map(l => l.n))); for (const n in M.pics) if (names.has(n) !== Object.hasOwn(o.own, n)) wrong(i, 'the photo of a new part', n, names.has(n) ? 'didn’t go along' : 'went along and isn’t on the call');
    // what was learned and isn't on the call stays here
    // nothing goes along of what was learned but what's on the call. Options changed by hand also say what their lines are for
    for (const b of ['words', 'rec', 'price']) for (const k in (o.call.from || {})[b]) if (plain(M[b][k]) !== plain(o.call.from[b][k]) && !(b === 'rec' && c.touched && RC.call.problems(c, M).some(x => x.learnKey === k && x.rec === o.call.from.rec[k])) && !(b === 'price' && c.os.some(q => q.it.some(l => l.n === k && l.p === o.call.from.price[k])))) wrong(i, 'it says it learned something it hadn’t', b, k);
    if (process.env.OUT && i < 12) fs.writeFileSync(`${process.env.OUT}/${i}.pdf`, Buffer.from(await file.arrayBuffer()));
  }
  console.log(`${many} random calls, ${photos} pictures, the longest file ${Math.round(longest / 1024)} KB`);

  // cut off: at every kind of place, and by one byte
  const M = H.learned(), c = H.call(M, 60); while (c.photos.length < 3) H.change(c, M, 'photo'); const { file } = await make(c, M), b = Buffer.from(await file.arrayBuffer()), FORM = 2, at = b.indexOf(`Runout Check call ${FORM}\n`), end = b.lastIndexOf('\nendstream');
  const codes = {}; for (let i = 0; i < 400; i++) { const n = i < 200 ? Math.floor(r() * end) : i < 320 ? at - 60 + i - 200 : end - 1 - (i - 320), x = await codeOf(new File([b.subarray(0, n)], 'x.pdf')); codes[x] = (codes[x] || 0) + 1; if (x !== (n < 60 ? x : 'cut')) wrong(`cut at ${n} of ${b.length} says`, x); }
  console.log('400 cut ones say', JSON.stringify(codes)); if (await codeOf(new File([b.subarray(0, end)], 'x.pdf')) !== 'opened') wrong('one with all of the call in it doesn’t open');
  if (await codeOf(new File([], 'x.pdf')) !== 'cut') wrong('an empty one isn’t cut off');
  // one byte changed: in the call or a photo it's broken, anywhere else it doesn't matter
  const other = {}; for (let i = 0; i < 400; i++) { const x = Buffer.from(b), n = i < 300 ? at + 20 + Math.floor(r() * (end - at - 20)) : Math.floor(r() * at); x[n] = x[n] ^ 1 + Math.floor(r() * 255); const y = await codeOf(new File([x], 'x.pdf')); other[y] = (other[y] || 0) + 1; if (n >= at + 20 && !['broken', 'cut'].includes(y)) wrong(`byte ${n} changed says`, y); }
  console.log('400 with a byte changed say', JSON.stringify(other));
  if (at < 0) wrong('the file doesn’t say it’s of FORM', FORM);
  // a newer one, the live app's, a text file with only a name in it, another PDF, and nothing at all like it
  const as = async (t, want, name) => { const x = await codeOf(new File([t], name || 'x.txt')); if (x !== want) wrong('says', x, 'and not', want); };
  await as(Buffer.concat([b.subarray(0, at), Buffer.from(`Runout Check call ${FORM + 1}\n`), b.subarray(at + 20)]), 'newer');
  const old = JSON.stringify({ kind: 'runout-job', v: 1, made: '2026-12-26T00:00:00.000Z', app: 'v205', name: 'Test Customer', house: { before: '{}' }, photos: [] }); await as(old, 'old'); await as(old.slice(0, 60), 'old');
  await as('runout-job-Test-Customer-2026-12-26-1414.txt', 'none'); await as('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF', 'none'); await as(JSON.stringify({ kind: 'runout-lessons' }), 'none'); await as(Buffer.from(box(5000)), 'none');
  // somebody else's hand in it: every sum is right, and what's in it isn't a call
  const forged = async (change, want) => { const x = P.pack(c, M); change(x); const y = await make(x, { ...M, pics: {} }).catch(e => null); if (y) await as(Buffer.from(await y.file.arrayBuffer()), want); };
  await forged(x => { x.id = '../../x'; }, 'broken'); await forged(x => { x.os = []; }, 'broken'); await forged(x => { x.photos[0].id = 'p<script>'; }, 'broken');
  console.log(bad ? `${bad} wrong` : 'all of it as it should be'); process.exit(bad ? 1 : 0);
})();
