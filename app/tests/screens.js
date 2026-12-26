// Made-up screenshots, drawn for the checks: no real customer, no real reading, no logo. For Claude's checks only; no part of the app.
//   const { job, JOBS } = require('./screens'); const png = await job(browser, JOBS.cooling, 'phone')
// ---- a call on a job screen: the labels a real one has, with made-up words behind them. bare: a message with no labels at all
const JOBS = {
  cooling: { name: 'Test Customer', street: '123 Sample St', town: 'Sampletown, TX 75000', type: 'No Cool', sum: 'AC not cooling upstairs', iss: 'No cooling', spec: 'Gate code on file' },
  noise: { name: 'SAMPLE, JORDAN', street: '4567 N TEST LOOP', town: 'SAMPLEVILLE, TX 75001', type: 'Service', sum: 'Outdoor unit makes a loud noise when it shuts off', iss: 'Noise', spec: '' },
  quiet: { name: 'Alex Sample-Test', street: '89 Example Cove Ct Apt 210', town: 'Test City, TX 75002', type: 'Service', sum: '', iss: '', spec: '' },
  other: { name: 'Pat Example', street: '10201 Example Pkwy', town: 'Sampletown, TX 75000', type: 'Maintenance', sum: 'Fall tune-up, 2 systems', iss: 'Maintenance', spec: 'Dog in the yard' },
  bare: { lines: ['New job for you', 'Test Customer', '123 Sample St, Sampletown', 'No cooling, upstairs', 'Tomorrow 8 to 10 AM'] },
  blank: { lines: [] }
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
Object.assign(exports, { JOBS, job });
