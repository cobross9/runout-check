// Does it read the meter app's screens right? Made-up ones with random numbers, drawn like the real ones with no logo (screens.js): as wide as
// a phone takes them, as wide as a larger phone does, and made smaller on the way. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/meter.js [how many of each] [a number to start the made-up ones from]
const { chromium } = require('playwright'), { serve } = require('./serve'), T = require('./load'), S = require('./screens'), { draw, PLATES } = require('./drawn');
const N = +process.argv[2] || 5, rnd = T.random(+process.argv[3] || 5), r1 = (a, b) => Math.round((a + rnd() * (b - a)) * 10) / 10, f1 = v => typeof v === 'number' ? v.toFixed(1) : v;
const MAKE = {
  cap: () => { const rated = rnd.pick([5, 7.5, 10, 35, 40, 45, 50, 60, 80]), measured = r1(rated * .7, rated * 1.12), volts = r1(330, 470); return { rated, amps: Math.round(measured * volts / 2652 * 10) / 10, volts, cursor: rnd.chance(.3) }; },
  cool: () => { const vapor = r1(12, 58), liquid = r1(80, 135); return { suction: r1(45, 190), head: r1(180, 520), vapor, liquid, suctionLine: r1(vapor - 2, vapor + 40), liquidLine: r1(liquid - 30, liquid + 1), whole: rnd.chance(.3), target: rnd.chance(.5) ? r1(6, 14) : undefined }; },
  split: () => { const heat = rnd.chance(.4), returnAir = r1(60, 88); return { returnAir, supplyAir: heat ? r1(90, 155) : r1(46, 66), wetBulb: r1(50, 74), supplyWet: r1(45, 68), returnRh: rnd.chance(.5) ? r1(30, 70) : undefined }; }
};
const GIVES = { cap: ['rated', 'measured'], cool: ['suction', 'head', 'suctionLine', 'liquidLine'], split: ['returnAir', 'supplyAir', 'wetBulb', 'supplyWet'] }, OWN = { cap: ['variation'], cool: ['vapor', 'liquid', 'superheat', 'subcooling'], split: ['delta'] };
const bad = [], same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); };
(async () => {
  const s = await serve(), b = await chromium.launch(), p = await b.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); let n = 0, all = 0, low = 1;
  const read = async (buf, want) => p.evaluate(async ([d, t, want]) => { const im = new Image(); const c = document.createElement('canvas'), bytes = Uint8Array.from(atob(d), x => x.charCodeAt(0)); im.src = URL.createObjectURL(new Blob([bytes], { type: t })); await im.decode(); URL.revokeObjectURL(im.src); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return RC.shot.scan(c, want); }, [buf.toString('base64'), buf[0] === 0xff ? 'image/jpeg' : 'image/png', want]);
  // one screen: every number is right, its own ones too, and a box without a number gives none
  const one = async (name, kind, v, o, fits = true) => {
    const full = S.works(kind, v), r = await read(await S.tool(b, kind, v, { high: 1900, ...o })), whole = k => v.whole && /suction$|head/.test(k) && Number.isInteger(v[k]) ? String(v[k]) : f1(full[k]); n++;
    if (!r) { bad.push(`${name}: not read`); return null; } same(name + ', which screen', r.kind, kind); const is = k => /^-?[\d.]+$/.test(f1(full[k])); all += GIVES[kind].length + OWN[kind].length; low = Math.min(low, r.low);
    same(name, r.v, Object.fromEntries((kind === 'cap' && !is('measured') ? ['rated', 'amps', 'volts'] : GIVES[kind]).filter(is).map(k => [k, whole(k)]))); same(name + ', its own numbers', r.own, Object.fromEntries(OWN[kind].filter(is).map(k => [k, f1(full[k])]))); same(name + ', do they fit together', r.fits, fits);
    return r;
  };
  for (const [size, o] of [['1080 across', { width: 1080 }], ['1440 across', { width: 1440 }], ['720, sent on', { width: 720, jpeg: 75 }], ['540, sent on', { width: 540, jpeg: 65 }]]) for (const kind in MAKE) for (let i = 0; i < N; i++) await one(`${kind}, ${size}`, kind, MAKE[kind](), o);
  // a tiny one, sent on more than once: it may miss a number, and what it does read is right
  let there = 0, got = 0; for (const width of [430, 360]) for (const kind in MAKE) for (let i = 0; i < N; i++) { const v = { ...MAKE[kind](), whole: false }, full = S.works(kind, v), r = await read(await S.tool(b, kind, v, { high: 1900, width, jpeg: 70 })); n++; there += GIVES[kind].length; for (const k in r ? r.v : {}) { got++; same(`${kind}, ${width}, tiny: ${k}`, r.v[k], f1(full[k])); } }
  if (got < .85 * there) bad.push(`the tiny ones gave only ${got} of ${there} numbers`);
  // a box with dashes, LINK TOOL or SELECT has no number, and the rest still counts
  for (const none of ['--', '- - -', '---', 'LINK TOOL', 'SELECT', '']) for (const [kind, part] of [['cool'], ['split'], ['cap', 'measured'], ['cap', 'rated']]) { const v = MAKE[kind](), k = part || rnd.pick(GIVES[kind]); if (kind === 'cap') Object.assign(v, { cursor: false, [k]: none, variation: none }); else { const w = S.works(kind, v); for (const x of OWN[kind]) v[x] = w[x]; v[k] = none; } if (v.whole) v.whole = false; await one(`${kind} with ${none || 'nothing'} for ${k}`, kind, v, { width: 1080 }); }
  // numbers under zero, and the screen's own math not fitting: superheat, subcooling, Delta T, the variation, and the size from the amps and the volts
  await one('below zero', 'cool', { suction: 41.5, head: 240, vapor: 12.4, liquid: 81.2, suctionLine: 9.8, liquidLine: 83.3 }, { width: 1080 }); await one('below zero, outside in winter', 'split', { returnAir: -4.2, supplyAir: 18.6, wetBulb: -5.1, supplyWet: 9.9 }, { width: 1080 });
  for (const [kind, k] of [['cool', 'superheat'], ['cool', 'subcooling'], ['split', 'delta'], ['cap', 'variation'], ['cap', 'amps']]) { const v = MAKE[kind](), w = S.works(kind, v); await one(`a ${k} that doesn’t fit`, kind, { ...v, whole: false, ...(k === 'amps' ? { measured: w.measured, amps: Math.round((v.amps + 1.4) * 10) / 10, rated: 45, variation: Math.round((w.measured / 45 - 1) * 1000) / 10 } : { [k]: Math.round((w[k] + 3) * 10) / 10 }) }, { width: 1080 }, false); }
  // where to look: the marks lie on the numbers and inside the part that's shown
  const r = await one('where to look', 'cool', { suction: 121.4, head: 338.2, suctionLine: 52.3, liquidLine: 93.8, vapor: 41.9, liquid: 102.6 }, { width: 1080, high: 2640 }); same('how many marks', r.marks.length, 4);
  for (const m of r.marks) if (!(m[0] > r.part[0] && m[1] >= r.part[1] - .001 && m[0] + m[2] < r.part[0] + r.part[2] && m[1] + m[3] <= r.part[1] + r.part[3] + .001 && m[2] < .3 && m[3] < .05)) bad.push('a mark stands in the wrong place: ' + m.map(x => x.toFixed(3)));
  // and what isn't one of those screens gives nothing, quickly
  for (const [what, buf] of [['a job screen', await S.job(b, S.JOBS.cooling)], ['a plate', await draw(b, PLATES.condenser)], ['a wall', await draw(b, PLATES.wall)]]) { const t = Date.now(); if (await read(buf)) bad.push(what + ' was read as a meter'); if (Date.now() - t > 6000) bad.push(`${what} took ${Date.now() - t} ms`); }
  await b.close(); await s.stop(); console.log(`${n} made-up screens, ${all} numbers. The least clear digit was ${low.toFixed(2)} like the real shape.`); console.log(bad.length ? bad.length + ' wrong:\n' + bad.slice(0, 15).join('\n') : 'Every number right.'); process.exitCode = bad.length ? 1 : 0;
})();
