// Made-up nameplates, drawn for the checks: no real unit, no real plate, no logo. For Claude's checks only; no part of the app.
//   const { draw, PLATES } = require('./drawn'); const jpeg = await draw(browser, PLATES.condenser)
// rows: [label, value] pairs on one line. turn: degrees. tilt: shot from the side. far: how much of the photo the plate takes.
const row = (...c) => c;
const PLATES = {
  condenser: { word: 'SAMPLE AIR', rows: [row(['MODEL NO.', 'ML14XC1-036-230A02', 1]), row(['SERIAL NO.', '5819C04512', 1]), 0, row(['VOLTS', '208/230'], ['PHASE', '1'], ['HERTZ', '60']), row(['COMPRESSOR', ''], ['RLA', '16.7'], ['LRA', '79']), row(['FAN MOTOR', ''], ['FLA', '1.1'], ['HP', '1/6']), row(['MIN CIRCUIT AMPACITY', '21.9'], ['MAX FUSE', '35']), row(['REFRIGERANT', 'R-410A'], ['CHARGE', '6 LBS 9 OZ'])] },
  heatpump: { word: 'SAMPLE AIR', rows: [row(['MODEL', '4TWR4036D1000AA', 1]), row(['SERIAL', '19204KX23F', 1]), 0, row(['VOLTS', '208/230'], ['PH', '1'], ['HZ', '60']), row(['COMP', ''], ['RLA', '14.1'], ['LRA', '73']), row(['REFRIGERANT', 'R-410A'], ['CHARGE', '8 LBS 2 OZ'])] },
  furnace: { word: 'SAMPLE HEAT', rows: [row(['MODEL NO.', 'ML180UH070P36B', 1]), row(['SERIAL NO.', '5918E07733', 1]), 0, row(['CATEGORY I FORCED AIR GAS FURNACE', '']), row(['INPUT BTU/HR', '66,000'], ['OUTPUT', '54,000']), row(['MANIFOLD PRESSURE', '3.5 IN WC'], ['AIR RISE', '25-55 F']), row(['VOLTS', '120'], ['HZ', '60'], ['MAX AMPS', '9.2'])] },
  handler: { word: 'SAMPLE AIR', rows: [row(['MODEL', 'CBA25UH-036-230', 1]), row(['SERIAL', '1620B01234', 1]), 0, row(['AIR HANDLER', ''], ['VOLTS', '208/240']), row(['REFRIGERANT', 'R-410A'], ['MOTOR FLA', '4.3'])] },
  coil: { word: 'SAMPLE AIR', rows: [row(['MODEL NO.', 'CX35-36B-6F-1', 1]), row(['SERIAL NO.', '6019D00123', 1]), 0, row(['INDOOR COIL', ''], ['REFRIGERANT', 'R-410A']), row(['DESIGN PRESSURE', '450 PSIG'])] },
  // a model the app doesn't know, on a plate that says what it is
  unknown: { word: 'SAMPLE AIR', rows: [row(['MODEL NO.', 'HX4827KT', 1]), row(['SERIAL NO.', '2105123456', 1]), 0, row(['CONDENSING UNIT', ''], ['VOLTS', '208/230']), row(['COMPRESSOR', ''], ['RLA', '17.9'], ['LRA', '96'])] },
  // and one that says nothing about what it is
  silent: { word: 'SAMPLE', rows: [row(['MODEL NO.', 'HX4827KT', 1]), row(['SERIAL NO.', '2105123456', 1]), 0, row(['VOLTS', '115'], ['PHASE', '1'], ['HERTZ', '60'])] },
  // one look-alike off a model the app knows: T where a 7 belongs. Beside MN it's a near miss, beside MODEL NO. it counts, with a suggestion
  near: { word: 'SAMPLE AIR', rows: [row(['MN', '4ATB5036A1000AA', 1]), row(['SERIAL NO.', '5919C12345', 1]), 0, row(['VOLTS', '208/230'], ['PHASE', '1'], ['HERTZ', '60']), row(['MIN CIRCUIT AMPACITY', '21.9'], ['MAX FUSE', '35'])] },
  notknown: { word: 'SAMPLE AIR', rows: [row(['MODEL NO.', '4ATB5036A1000AA', 1]), row(['SERIAL NO.', '5919C12345', 1]), 0, row(['VOLTS', '208/230'], ['PHASE', '1'], ['HERTZ', '60']), row(['MIN CIRCUIT AMPACITY', '21.9'], ['MAX FUSE', '35'])] },
  // no plate at all: a wall
  wall: { none: true, rows: [] }
};
exports.PLATES = PLATES;
exports.page = p => {
  const line = r => r === 0 ? '<hr>' : `<div class="r">${r.map(([l, v, big]) => `<span class="${big ? 'big' : ''}"><i>${l}</i>${v ? ` <b data-v="${l}">${v}</b>` : ''}</span>`).join('')}</div>`, w = p.w || 1600, h = p.h || 1200, z = p.far || .82, dark = p.dark;
  return `<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${p.wall || 'linear-gradient(115deg,#8c9094,#a9adb0 45%,#7d8185)'};perspective:1500px;display:flex;align-items:center;justify-content:center;font-family:Arial,Liberation Sans,Helvetica,sans-serif}
    .pl{width:${Math.round(w * z)}px;zoom:1;background:${dark ? '#22262b' : 'linear-gradient(100deg,#e3e5e6,#d3d6d8 60%,#e6e8e9)'};color:${dark ? '#e9ecee' : '#16181b'};border-radius:10px;padding:${Math.round(w * z * .028)}px ${Math.round(w * z * .04)}px;box-shadow:0 6px 22px rgba(0,0,0,.45);transform:${p.tilt ? `rotateY(${p.tilt}deg) rotateX(${p.tilt / 3}deg) ` : ''}rotate(${p.turn || 0}deg)}
    .w{font-weight:700;font-size:${Math.round(w * z * .036)}px;letter-spacing:.06em;margin-bottom:.35em}.r{display:flex;gap:1.6em;font-size:${Math.round(w * z * .0235)}px;line-height:1.75;white-space:nowrap}.r i{font-style:normal}.r b{font-weight:600}.big{font-size:${Math.round(w * z * .034)}px;font-weight:700}.big i{display:inline-block;min-width:6.4em}hr{border:0;border-top:3px solid;opacity:.6;margin:.5em 0}
    small{display:block;font-size:${Math.round(w * z * .017)}px;margin-top:.8em}</style>${p.none ? '' : `<div class="pl"><div class="w">${p.word || ''}</div>${p.rows.map(line).join('')}<small>MADE UP FOR TESTING. NOT A REAL UNIT.</small></div>`}`;
};
// a dark, grainy photo of one. light: how much of the light is left, noise: how strong the grain is. Some of these an engine never gets through
exports.grainy = async (browser, jpeg, light, noise) => {
  const pg = await browser.newPage();
  try {
    return Buffer.from(await pg.evaluate(async ([d, light, noise]) => {
      const im = new Image(); im.src = 'data:image/jpeg;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const q = x.getImageData(0, 0, c.width, c.height), a = q.data; let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, g = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;
      for (let i = 0; i < a.length; i += 4) { const n = g() * noise; for (let k = 0; k < 3; k++) a[i + k] = a[i + k] * light + 14 + n + g() * noise * .4; } x.putImageData(q, 0, 0); return c.toDataURL('image/jpeg', .85).split(',')[1];
    }, [jpeg.toString('base64'), light, noise]), 'base64');
  } finally { await pg.close(); }
};
exports.draw = async (browser, p) => {
  const pg = await browser.newPage({ viewport: { width: p.w || 1600, height: p.h || 1200 }, deviceScaleFactor: 1 });
  try { await pg.setContent(exports.page(p)); if (p.blur) await pg.addStyleTag({ content: `body{filter:blur(${p.blur}px)}` }); return await pg.screenshot({ type: 'jpeg', quality: p.quality || 88 }); } finally { await pg.close(); }
};
