// A line with volts, phase or hertz is never a serial: the words by themselves, then drawn plates where the serial is left blank, stands
// beside the volts, or has a table's heading over it. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/volts.js
const { chromium } = require('playwright'), { serve } = require('./serve'), { draw } = require('./drawn');
const LINES = ['208/230', '208/230 PH1', '208/230 1PH 60HZ', '208/230V-1PH-60HZ', '208/230-1-60', '208-230/1/60', '200-230/3/60', '460/3/60', '460V 3PH 60HZ', '575-3-60', 'AC230V50/60HZ', 'AC 230V 50/60HZ', '115V 60HZ 1PH', '120/60/1', '220-240V~50HZ', '2081230PH1', '2087230', '20B/23O V', '2O8/230-1-6O', 'VOLTS 208/230', '187-253 VOLTS', '1PH60HZ', '208/230VAC', '230/1/60', '265V 1PH 60H2', '208/240', '240/120'];
const SERIALS = ['5819C04512', '19204KX23F', '5918E07733', '1620B01234', '6019D00123', '2105123456', '10284PH53F', '11163HZ42F', '1202301601', '1501234567', '2005600115', '2308201230', '3015E20860', 'A120860230', '0600115120', 'W2305012', '2F5010001', '1108230601', '20823012', 'RX60HZ1234F', '208230111', '4517V60HB12'];
const row = (...c) => c, M = row(['MODEL NO.', 'ML14XC1-036-230A02', 1]), AMPS = row(['RLA', '16.7'], ['LRA', '79']), W = { word: 'SAMPLE AIR' };
// [the plate, the serial that has to come out of it]
const PLATES = {
  'no serial at all': [[M, 0, row(['VOLTS', '208/230'], ['PHASE', '1'], ['HERTZ', '60']), AMPS], ''],
  'left blank': [[M, row(['SERIAL NO.', '']), row(['VOLTS', '208/230'], ['PH', '1'], ['HZ', '60']), AMPS], ''],
  'left blank, big': [[M, row(['SERIAL NO.', ' ', 1]), row(['VOLTS', '208/230 1PH 60HZ', 1]), AMPS], ''],
  'left blank, joined': [[M, row(['SERIAL', '']), row(['208/230V-1PH-60HZ', '', 1]), AMPS], ''],
  'left blank, dashes': [[M, row(['SERIAL NO.', '']), row(['208/230-1-60', '', 1])], ''],
  'left blank, AC': [[M, row(['S/N', '']), row(['AC 230V 50/60HZ', '', 1])], ''],
  'left blank, a range': [[M, row(['SERIAL NO.', '']), row(['VOLTAGE RANGE', '187-253', 1]), AMPS], ''],
  'beside the volts': [[M, row(['SERIAL NO.', '5819C04512', 1], ['VOLTS', '208/230'])], '5819C04512'],
  'behind the volts': [[M, row(['VOLTS', '208/230'], ['SERIAL NO.', '5819C04512', 1])], '5819C04512'],
  'over the volts': [[M, row(['SERIAL NO.', '5819C04512', 1]), row(['208/230V-1PH-60HZ', '', 1])], '5819C04512'],
  'in a table': [[M, row(['SERIAL NO.', ''], ['VOLTS', ''], ['PH', ''], ['HZ', '']), row(['5819C04512', '', 1], ['208/230', ''], ['1', ''], ['60', ''])], '5819C04512']
};
(async () => {
  const s = await serve(), b = await chromium.launch(), names = Object.keys(PLATES); let at = 0, bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'WRONG ') + t); };
  const pages = await Promise.all([0, 1, 2].map(async () => { const p = await b.newPage({ viewport: { width: 384, height: 638 } }); await p.goto(s.url + 'app/'); await p.waitForFunction(() => window.RC && RC.reader && RC.app.call); return p; }));
  const said = await pages[0].evaluate(([L, S]) => [L.filter(t => !RC.reader.power(t)), S.filter(t => RC.reader.power(t))], [LINES, SERIALS]);
  say(!said[0].length, `${LINES.length} lines with volts are known for what they are${said[0].length ? ', but not ' + said[0].join(' | ') : ''}`); say(!said[1].length, `${SERIALS.length} serials aren’t taken for one${said[1].length ? ', but ' + said[1].join(' | ') : ''}`);
  await Promise.all(pages.map(async p => {
    while (at < names.length) {
      const k = names[at++], [rows, want] = PLATES[k], jpg = await draw(b, { ...W, rows });
      const r = await p.evaluate(async d => { const src = await RC.reader.open(new Blob([Uint8Array.from(atob(d), c => c.charCodeAt(0))], { type: 'image/jpeg' })), r = await RC.reader.read(src, [0, 0, 1, 1], {}), n = r.near || {}; return [r.model ? r.model.v : '', r.serial ? r.serial.v : '', n.serial ? n.serial.v : '']; }, jpg.toString('base64'));
      say(r[0] === 'ML14XC1-036-230A02' && r[1] === want && !(want === '' && r[2]), `${k}: ${want || 'no serial'}${r[1] === want && !(want === '' && r[2]) ? '' : `, but it says ${r[1] || '~' + r[2]}`}`);
    }
  }));
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
