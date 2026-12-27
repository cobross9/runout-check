// Made-up screenshots, drawn for the checks: no real customer, no real reading, no logo. For Claude's checks only; no part of the app.
//   const { job, JOBS } = require('./screens'); const png = await job(browser, JOBS.cooling, 'phone')
// ---- a call on a job screen: the labels a real one has, with made-up words behind them. bare: a message with no labels at all
const JOBS = {
  cooling: { name: 'Test Customer', street: '123 Sample St', town: 'Sampletown, TX 75000', type: 'No Cool', sum: 'AC not cooling upstairs', iss: 'No cooling', spec: 'Gate code on file' },
  noise: { name: 'SAMPLE, JORDAN', street: '4567 N TEST LOOP', town: 'SAMPLEVILLE, TX 75001', type: 'Service', sum: 'Outdoor unit makes a loud noise when it shuts off', iss: 'Noise', spec: '' },
  quiet: { name: 'Alex Sample-Test', street: '89 Example Cove Ct Apt 210', town: 'Test City, TX 75002', type: 'Service', sum: '', iss: '', spec: '' },
  other: { name: 'Pat Example', street: '10201 Example Pkwy', town: 'Sampletown, TX 75000', type: 'Maintenance', sum: 'Fall tune-up, 2 systems', iss: 'Maintenance', spec: 'Dog in the yard' },
  bare: { lines: ['New job for you', 'Test Customer', '123 Sample St, Sampletown', 'No cooling, upstairs', 'Tomorrow 8 to 10 AM'] },
  blank: { lines: [] },
  // a capital I looks like a small l
  ian: { name: 'Ian Sample', street: '12 Example Trl', town: 'Sampletown, TX 75000', type: 'No Cool', sum: 'Ice on the line outside', iss: 'No cooling', spec: '' },
  third: { lines: ['New job for you', 'Paula Iacono', '12 Example Trl, Sampletown', 'No cooling, upstairs'] }
};
const SIZES = { phone: [360, 780, 3], ipad: [1376, 1032, 2] };
const jobPage = (j, size) => {
  const wide = size === 'ipad', pin = '<svg width="16" height="20" viewBox="0 0 16 20"><path d="M8 1a7 7 0 0 1 7 7c0 5-7 11-7 11S1 13 1 8a7 7 0 0 1 7-7Z" fill="none" stroke="#5a6672" stroke-width="2"/><circle cx="8" cy="8" r="2.4" fill="#5a6672"/></svg>';
  const css = `*{box-sizing:border-box}body{margin:0;background:#f3f5f7;color:#1c242c;font:${wide ? 17 : 15}px/1.45 Arial,Liberation Sans,Helvetica,sans-serif}.bar{background:#fff;padding:${wide ? '16px 24px' : '34px 16px 10px'};border-bottom:1px solid #d8dee4;display:flex;justify-content:space-between;color:#5a6672}.in{display:${wide ? 'grid' : 'block'};grid-template-columns:1fr 1fr;gap:18px;padding:${wide ? '18px 24px' : '10px 12px'}}.c{background:#fff;border-radius:8px;padding:${wide ? '16px 20px' : '12px 14px'};margin-bottom:12px}
    .l{color:#6b7783;font-size:.82em;letter-spacing:.02em}.n{font-size:1.2em;font-weight:700}.a{color:#1565c0}.r{display:flex;gap:26px}.p{display:flex;gap:9px;align-items:flex-start}.p svg{margin-top:2px}p{margin:0 0 5px}`;
  if (j.lines) return `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="bar"></div><div class="in">${j.lines.length ? `<div class="c" style="font-size:1.15em">${j.lines.map(t => `<p style="margin:0 0 12px">${t}</p>`).join('')}</div>` : ''}</div>`;
  const who = `<div class="c"><div class="l">LOCATION / BILL TO</div><p class="n">${j.name}</p><p class="a">Ask Atlas</p><p class="a">Contact details</p></div>`, when = `<div class="c"><div class="r"><div><div class="l">SCHEDULED</div><p>Mon, Jan 5</p></div><div><div class="l">JOB#</div><p>12345678</p></div></div><div class="l">Arrival Window</div><p>8:00 AM - 12:00 PM</p></div>`;
  const what = `<div class="c">${[['Type:', j.type], ['Business Unit:', 'HVAC Service'], ['Job summary:', j.sum], ['Issue:', j.iss], ['No. of System(s):', '2'], ['Age:', '12'], ['Special Instruc:', j.spec]].map(([l, v]) => `<p><b>${l}</b> ${v}</p>`).join('')}<p class="a">Less</p></div>`, where = `<div class="c"><div class="l">Address</div><div class="p">${pin}<div><p style="margin:0">${j.street}</p><p>${j.town}</p></div></div><div class="l">TAX ZONE</div><p>Sample County</p><p class="a">Calculate Distance and Drive Time</p></div>`, more = '<div class="c"><p>Pinned notes</p><p>Recommended estimates</p></div>';
  return `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="bar"><span>DASHBOARD</span><span>Review</span></div><div class="in">${wide ? `<div>${who}${when}${more}</div><div>${what}${where}</div>` : who + when + what + where}</div>`;
};
const job = async (browser, j, size = 'phone') => {
  const [width, height, scale] = SIZES[size], pg = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  try { await pg.setContent(jobPage(j, size)); return await pg.screenshot({ type: 'png' }); } finally { await pg.close(); }
};

// ---- a meter app's three screens, with the same layout as the real ones and no logo. Every place and size is for a screen 1189 across, the
// width the shapes in js/shot.js were measured at, and it's drawn as large as asked for. A value that isn't a number (--, LINK TOOL, SELECT)
// stands in its box as it is. The typeface is Open Sans (its license is beside it in fonts/).
const fs = require('fs'), path = require('path'), FONT = [400, 600, 800].map(w => `@font-face{font-family:OS;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', `open-sans-latin-${w}-normal.woff2`)).toString('base64')})}`).join('');
const one = v => (Math.round(v * 10) / 10).toFixed(1), num = v => typeof v === 'number' ? one(v) : v;
// a box: its number with the unit beside its top, and its name under it. tall: how tall a digit is
const cell = (x, y, w, v, unit, name, o = {}) => {
  const tall = o.tall || 65, word = v !== '' && !/^-?[\d.]+$/.test(v), h = o.h || tall + 118;
  return `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="v" style="height:${tall}px;font-size:${tall / .74}px;top:${o.top || 34}px${word ? `;font-size:${o.word || 40}px;font-weight:600;color:${/^-+$/.test(v) ? '#1f242b' : '#1766ad'}` : ''}"><span>${v}${o.cursor ? '<s></s>' : ''}${word || !unit ? '' : `<i>${unit}</i>`}</span></div><div class="n" style="top:${(o.top || 34) + tall + 24}px">${name}</div></div>`;
};
const TOOL = {
  // amps on the start winding, the volts across it, the rated size and the variation, and the measured size beside CALC
  cap: v => `<h1>Capacitor Under Load</h1>${cell(60, 330, 1069, num(v.amps), 'A', 'Amperage of Motor Start Winding', { tall: 104 })}${cell(60, 590, 1069, num(v.volts), 'VAC', 'Voltage Across Capacitor', { tall: 104 })}
    <div class="t" style="left:237px;top:868px">Enter capacitance from capacitor data tag</div><div class="b" style="left:237px;top:948px;width:490px;height:150px"><div class="v" style="height:84px;font-size:113.5px;top:33px"><span>${num(v.measured)}</span></div></div><div class="go" style="left:760px;top:948px;width:190px;height:150px">CALC</div>
    ${cell(60, 1150, 520, num(v.rated), 'MFD', 'Capacitor Rated MFD', { cursor: v.cursor })}${cell(609, 1150, 520, num(v.variation), '%', 'MicroFarad Variation')}`,
  // suction on the left and liquid on the right. refr is on a button above them
  cool: v => `<h1>Refrigerant Side</h1><div class="pick" style="left:${v.at ? v.at[0] : 60}px;top:${v.at ? v.at[1] : 262}px;${v.css || ''}">${v.refr === undefined ? 'R-410A' : v.refr}</div>
    ${[[60, 'Suction', [[v.suction, 'psig', 'Pressure'], [v.suctionLine, '°F', 'Temperature'], [v.vapor, '°F', 'Vapor Saturation'], [v.superheat, '°F', 'Actual Superheat'], ['SELECT', '', 'Target Superheat']]], [609, 'Liquid', [[v.head, 'psig', 'Pressure'], [v.liquidLine, '°F', 'Temperature'], [v.liquid, '°F', 'Liquid Saturation'], [v.subcooling, '°F', 'Actual Subcooling'], [v.target === undefined ? '--' : num(v.target), '°F', 'Target Subcooling']]]]
    .map(([x, t, list]) => `<div class="c" style="left:${x}px;top:356px;width:520px">${t}</div>` + list.map(([n, u, l], i) => cell(x, 424 + i * 212, 520, u === 'psig' && typeof n === 'number' && Number.isInteger(n) && v.whole ? String(n) : num(n), u, l)).join('')).join('')}`,
  // return on the left and supply on the right, with Delta T under them
  split: v => `<h1>Air Side</h1>${[[60, 'Return', [[v.returnAir, 'Dry Bulb'], [v.wetBulb, 'Wet Bulb'], [v.returnRh === undefined ? 'LINK TOOL' : num(v.returnRh), 'Relative Humidity']]], [609, 'Supply', [[v.supplyAir, 'Dry Bulb'], [v.supplyWet, 'Wet Bulb'], [v.supplyRh === undefined ? 'LINK TOOL' : num(v.supplyRh), 'Relative Humidity']]]]
    .map(([x, t, list]) => `<div class="c" style="left:${x}px;top:270px;width:520px">${t}</div>` + list.map(([n, l], i) => cell(x, 340 + i * 212, 520, num(n), l === 'Relative Humidity' ? '%' : '°F', l)).join('')).join('')}${cell(334, 976, 520, num(v.delta), '°F', 'Delta T')}`
};
const toolPage = (kind, v) => `<!doctype html><meta charset="utf-8"><style>${FONT}*{box-sizing:border-box}body{margin:0;width:1189px;height:2640px;position:relative;background:#eef0f3;color:#1f242b;font-family:OS;-webkit-font-smoothing:antialiased}
  .bar{position:absolute;left:0;right:0;top:0;height:76px;padding:18px 48px;display:flex;justify-content:space-between;font-weight:600;font-size:32px}h1{position:absolute;left:60px;top:110px;margin:0;font-weight:600;font-size:52px}.sub{position:absolute;left:60px;top:190px;font-size:30px;color:#59626e}
  .b,.go,.pick,.c,.t{position:absolute}.b{background:#fff;border-radius:18px;border:2px solid #dfe3e8}.v{position:absolute;left:0;right:0;text-align:center;font-weight:800;line-height:1;display:flex;justify-content:center;align-items:center}.v span{position:relative;display:block}.v i{position:absolute;left:calc(100% + 10px);top:2px;font-style:normal;font-weight:600;font-size:30px;line-height:1}.v s{position:absolute;left:calc(100% + 2px);top:0;width:5px;height:80px;background:#1f242b}
  .n{position:absolute;left:0;right:0;text-align:center;font-weight:600;font-size:28.2px;line-height:1.2}.c{text-align:center;font-weight:600;font-size:40px;color:#59626e}.t{font-size:36.9px;white-space:nowrap}.go{background:#1766ad;color:#fff;border-radius:18px;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:44px}.pick{padding:14px 30px;border:2px solid #9aa4b0;border-radius:40px;font-weight:600;font-size:38px;line-height:1.2}
  .nav{position:absolute;left:0;right:0;bottom:0;height:170px;background:#fff;display:flex;justify-content:space-around;align-items:center;font-size:28px;color:#59626e}</style><div class="bar"><span>10:24</span><span>87%</span></div><div class="sub">${v.job || 'System 1'}</div>${TOOL[kind](v)}<div class="nav"><span>Tools</span><span>Measure</span><span>Jobs</span><span>More</span></div>`;
// the numbers that screen works out by itself
const works = (kind, v) => ({
  cap: () => { const m = v.measured === undefined ? Math.round(2652 * v.amps / v.volts * 10) / 10 : v.measured; return { measured: m, variation: Math.round((m / v.rated - 1) * 1000) / 10, ...v }; },
  cool: () => ({ superheat: v.suctionLine - v.vapor, subcooling: v.liquid - v.liquidLine, ...v }), split: () => ({ delta: v.returnAir - v.supplyAir, ...v })
}[kind]());
// width: how wide the picture is. jpeg: its quality, when it was sent on instead of taken here
const tool = async (browser, kind, v, { width = 1080, jpeg, high = 2640 } = {}) => {
  const pg = await browser.newPage({ viewport: { width: 1189, height: high }, deviceScaleFactor: width / 1189 });
  try { await pg.setContent(toolPage(kind, works(kind, v))); await pg.evaluate(() => document.fonts.ready); return await pg.screenshot(jpeg ? { type: 'jpeg', quality: jpeg } : { type: 'png' }); } finally { await pg.close(); }
};
Object.assign(exports, { JOBS, job, tool, works });
