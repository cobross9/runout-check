// Does it read the refrigerant's name off a screenshot of the pressures? Nobody here knows where it stands on the real screen or how it looks,
// so it's tried in several places and styles. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/refrigerant.js [part of a style's name]
const { chromium } = require('playwright'), { serve } = require('./serve'), S = require('./screens');
const V = { suction: 121.4, head: 338.2, suctionLine: 52.3, liquidLine: 93.8, vapor: 41.9, liquid: 102.6 }, only = process.argv[2] || '';
const STYLES = {
  'a round button': '', 'small and gray': 'font-size:28px;color:#6a7480;border-color:transparent;padding:0', 'gray on gray': 'background:#dfe3e8;color:#77818d;border-color:#dfe3e8', 'a small bold tag': 'font-size:26px;font-weight:800;padding:4px 12px;border-radius:6px',
  'white on blue': 'background:#1766ad;color:#fff;border-color:#1766ad', 'white on green': 'background:#3b9a5a;color:#fff;border-color:#3b9a5a', 'white on dark': 'background:#1f242b;color:#fff;border-color:#1f242b;border-radius:0', 'a wide bar, white on blue': 'left:0;width:1189px;border-radius:0;background:#1766ad;color:#fff;text-align:center'
};
const NAMES = { 'R-410A': '410', 'R-454B': '454', 'R-32': '32', 'R-407C': '407', 'R-22': '22', 'Refrigerant: R-410A': '410', 'R410A': '410' };
// what a line of print means, without a picture: the looks-alikes, one the app has no chart for, two of them, and what only looks like one
const LINES = [[['R-410A'], '410'], [['R41OA'], '410'], [['(R-4548)'], '454'], [['R-4548B'], '454'], [['R 32'], '32'], [['R-2Z'], '22'], [['Refrigerant R407C'], '407'], [['410A'], '410'], [['407C ▾'], '407'], [['R-410A', 'R410A'], '410'], [['R-404A'], 'R-404A'], [['R-134a'], 'R-134A'],
  [['R-410A', 'R-22'], ''], [['32'], ''], [['22 A'], ''], [['Rev 22'], ''], [['10:24', '87%'], ''], [['System 1', '121.4 psig', '338.2'], ''], [['Return'], ''], [['RH 32'], ''], [['R-32A'], ''], [['R4'], ''], [['Target 10.5 °F'], ''], [['12:32'], ''], [['AR-22'], ''], [['FOR 32'], '']];
(async () => {
  const s = await serve(), b = await chromium.launch(), bad = []; let n = 0, slow = 0;
  const work = Object.entries(STYLES).filter(([how]) => how.includes(only)).flatMap(([how, css]) => Object.entries(NAMES).flatMap(([name, want]) => [1080, 1440, 720].map(width => ({ how, css, name, want, width }))));
  const other = [{ how: 'nothing there', css: 'display:none', name: '', want: '' }, { how: 'a button with no name yet', css: '', name: 'Refrigerant', want: '' }, { how: 'one the app has no chart for', css: '', name: 'R-404A', want: 'R-404A' }].map(o => ({ ...o, width: 1080 }));
  const one = async p => { while (work.length) { const o = work.shift(), buf = await S.tool(b, 'cool', { ...V, refr: o.name, css: o.css }, { width: o.width, high: 1900, ...(o.width < 1000 ? { jpeg: 75 } : {}) });
    const got = await p.evaluate(async d => { const f = new File([Uint8Array.from(atob(d), c => c.charCodeAt(0))], 'x.png', { type: 'image/png' }), cv = await RC.reader.open(f), r = await RC.shot.scan(cv); if (!r) return { none: true }; const t = performance.now(), refr = await RC.shot.which(cv, r.size, f); return { refr, ms: performance.now() - t }; }, buf.toString('base64'));
    n++; slow = Math.max(slow, got.ms || 0); if (got.refr !== o.want) bad.push(`${o.how}, ${o.name}, ${o.width} across: ${got.none ? 'the screen wasn’t read' : JSON.stringify(got.refr)}`); } };
  if (!only) work.push(...other); const pages = await Promise.all([1, 2, 3].map(async () => { const p = await b.newPage(); await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); return p; }));
  await Promise.all(pages.map(one)); for (const [l, want] of LINES) { const got = await pages[0].evaluate(l => RC.shot.refrigerant(l), l); if (got !== want) bad.push(`${l} means ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); }
  await b.close(); await s.stop(); console.log(`${n} made-up screens and ${LINES.length} lines of print. The slowest took ${(slow / 1000).toFixed(1)} s.`); console.log(bad.length ? bad.length + ' wrong:\n' + bad.slice(0, 20).join('\n') : 'Every refrigerant right.'); process.exitCode = bad.length ? 1 : 0;
})();
