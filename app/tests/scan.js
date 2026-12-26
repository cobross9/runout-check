// Scans made-up plates with a pretend camera and from a photo, at the phone's and the iPad's size: right, nearly right, not found, no
// camera, no engine, the same unit again, and leaving in the middle. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/scan.js [part of a name]      PICTURES=<folder outside the repo> keeps a picture of the pages on the way
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./serve'), { open, run, PHONE, IPAD } = require('./tap'), { draw, grainy, PLATES } = require('./drawn'), { film, hand, shoot, tidy } = require('./film'), { tagged } = require('./shots');
const KEEP = process.env.PICTURES;
// remembers every camera picture that was asked for, to see that it's off again
const WATCH = () => { const m = navigator.mediaDevices, ask = m && m.getUserMedia.bind(m); window.STREAMS = []; if (m) m.getUserMedia = async o => { const s = await ask(o); STREAMS.push(s); return s; }; };
const off = h => h.p.evaluate(() => STREAMS.length > 0 && STREAMS.every(s => s.getTracks().every(t => t.readyState === 'ended')) && !RC.camera.at.on);
const lessons = h => h.p.evaluate(async () => (await RC.store.lessons.all()).map(l => ({ field: l.field, text: l.text, read: l.read, png: atob(l.line).slice(1, 4) + atob(l.strip).slice(1, 4) })));
const unit = async (h, place) => (await h.call()).sys[0].units[place];
const got = h => h.p.waitForFunction(() => location.hash.startsWith('#/read') && document.querySelector('.saids, .p-read .rows, .box'), null, { timeout: 40000 }), quiet = h => h.p.waitForTimeout(60);
// a photo of a plate, picked from the device
const photo = async (h, file, t = 'From a photo') => { const w = h.p.waitForEvent('filechooser'); w.catch(() => {}); await h.tap(t); await (await w).setFiles(Buffer.isBuffer(file) ? { name: 'plate.jpg', mimeType: 'image/jpeg', buffer: file } : file); };
// a finger that goes from one spot of the box's picture to another, in shares of it
const drag = async (h, a, b) => {
  const r = await h.p.locator('.whole').boundingBox(), s = await h.p.context().newCDPSession(h.p), at = ([x, y]) => [{ x: r.x + x * r.width, y: r.y + y * r.height }];
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(a) });
  for (let i = 1; i <= 8; i++) await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at([a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8]) });
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await s.detach(); await quiet(h);
};
const inBox = h => h.p.evaluate(() => { const b = document.querySelector('.box').style; return ['left', 'top', 'width', 'height'].map(k => Math.round(parseFloat(b[k]))); });

// ---- with the camera: [the plate in front of it, what's checked]
const CAMERA = {
  'a condenser, from the empty call': ['condenser', async (h, o) => {
    // on the phone that's the yellow button, for any unit. On the iPad it's on the unit
    const phone = await h.p.evaluate(() => RC.store.phone()); if (phone) { await h.big('Scan a plate'); await h.page('#/scan/1.any', 'Fit the plate in the box'); } else { await h.has('Open the call from my phone'); await h.tap('Scan plate'); await h.page('#/scan/1.out', 'Fit the plate in the box'); } await h.p.waitForFunction(() => RC.camera.at.on); await o.pic('scan'); await got(h); await o.pic('read');
    await h.page(phone ? '#/read/1.any' : '#/read/1.out', 'Lennox ML14XC1-036'); await h.has('Read from the plate', 'ML14XC1-036-230A02', '5819C04512', '16.7 A', '79 A', '3 ton condenser, R-410A, made in 2019'); h.is(await off(h), true, 'the camera being off');
    h.is((await h.call()).sys[0].units, {}, 'the units before Use it'); h.is(await h.p.locator('.near img').count() > 0 && await h.p.locator('.ring').count() >= 3, true, 'the close-up with its rings');
    await h.big('Use it'); await h.page('#/call'); const c = await h.call(); h.is(c.sys[0].units.out, { kind: 'ac', model: 'ML14XC1-036-230A02', serial: '5819C04512', rla: '16.7', lra: '79', refr: '410' }, 'the condenser');
    // RLA and LRA off a plate aren't readings
    h.is([c.sys[0].v, c.sys[0].did], [{}, {}], 'the readings'); await h.has('None yet'); h.is(await lessons(h), [], 'the lessons');
  }],
  'a heat pump, scanned as the condenser': ['heatpump', async h => { await h.tap('Condenser'); await h.tap('Scan plate'); await got(h); await h.has('Trane 4TWR4036', 'heat pump'); await h.big('Use it'); await h.has('Heat pump'); h.is((await unit(h, 'out')).kind, 'hp', 'its kind'); }],
  'an air handler, scanned where the furnace goes': ['handler', async h => {
    await h.p.evaluate(() => { const u = RC.app.call.sys[0].units; u.in = { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }; u.coil = { kind: 'coil', model: 'CX35-48C-6F', serial: '' }; RC.app.change(() => {}); });
    await h.tap('Gas furnace'); await h.tap('Scan plate'); await got(h); await h.has('Lennox CBA25UH', 'air handler'); await h.big('Use it'); await h.not('Evaporator coil', 'Gas furnace'); await h.has('Air handler'); h.is(Object.keys((await h.call()).sys[0].units), ['in'], 'what stands inside');
  }],
  'a near miss': ['near', async (h, o) => {
    await h.tap('Gas furnace'); await h.tap('Scan plate'); await got(h); await h.page('#/read/1.in', '4ATB5036A1000AA'); await o.pic('near'); await h.has('Check it against the plate', 'Did you mean', '4A7B5036A1000AA', 'A 7 in place of the letter T', 'It’s right as read', 'Fix it', 'Don’t use it');
    // what it said is taken as it is, and it's a lesson
    await h.tap('4A7B5036A1000AA'); await h.has('Model', '5919C12345'); await h.big('Use it'); if ((await h.at()).startsWith('#/read')) { await h.tap('It’s right as read'); await h.big('Use it'); }
    await h.page('#/call'); const u = (await h.call()).sys[0].units; h.is(Object.values(u).map(x => x.model), ['4A7B5036A1000AA'], 'the model'); await h.p.waitForFunction(() => RC.lessons.at.n === 1); h.is(await lessons(h), [{ field: 'model', text: '4A7B5036A1000AA', read: '4ATB5036A1000AA', png: 'PNGPNG' }], 'the lesson');
  }],
  'no plate, a photo of it, and a box around it': ['wall', async (h, o) => {
    await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.on); await h.p.waitForTimeout(1500); await h.page('#/scan/1.out'); await h.big('Take a photo'); await got(h); h.is(await off(h), true, 'the camera being off');
    await h.has('I couldn’t find the model', 'Show me where it is', 'Another photo', 'Type it'); await o.pic('none'); h.is(await inBox(h), [10, 25, 80, 50], 'the box');
    await drag(h, [.1, .25], [.2, .4]); h.is(await inBox(h), [20, 40, 70, 35], 'the box pulled by its corner'); await drag(h, [.3, .05], [.95, .35]); h.is(await inBox(h), [30, 5, 65, 30], 'a new box'); await drag(h, [.6, .2], [.605, .2]); h.is(await inBox(h), [30, 5, 65, 30], 'the box after a tap');
    await h.big('Read it'); await h.p.waitForFunction(() => /still can’t/.test(document.querySelector('.page').innerText), null, { timeout: 40000 }); await h.has('I still can’t find the model'); await h.tap('Type it'); await h.page('#/plate/1.out'); await h.tap('Back'); await h.page('#/unit/1.out'); h.is((await h.call()).sys[0].units, {}, 'the units');
  }],
  'a plate it can’t read stops by itself': ['wall', async (h, o) => {
    // walking up to it doesn't count, and neither does starting the engine: 20 seconds of holding still
    await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.on && RC.reader.on()); const t0 = Date.now(), guide = await h.p.evaluate(() => { const v = document.querySelector('video').getBoundingClientRect(), g = document.querySelector('.guide').getBoundingClientRect(); return (g.top + g.height / 2 - v.top) / v.height; });
    await h.p.waitForSelector('.box', { timeout: 40000 }); const took = (Date.now() - t0) / 1000; if (took < 18 || took > 26) throw new Error(`it stopped after ${took} seconds`); h.is(await off(h), true, 'the camera being off');
    await h.has('I couldn’t find the model', 'Show me where it is', 'Another photo', 'Type it'); await o.pic('stopped'); const [x, y, w, hi] = await inBox(h); h.is([x >= 0, x + w <= 100, Math.abs(y + hi / 2 - guide * 100) < 6, w > 40], [true, true, true, true], `the box, ${[x, y, w, hi]}, being where the plate was held`); h.is(await h.p.evaluate(() => { const i = document.querySelector('.whole img'); return i.naturalWidth > 600; }), true, 'the photo');
    h.is((await h.call()).sys[0].units, {}, 'the units');
  }],
  'from a photo, with the camera on': ['wall', async (h, o) => {
    // the scan page has both ways out: a photo that's there already, or typing it. Without a pick the camera goes on
    const phone = await h.p.evaluate(() => RC.store.phone()), key = phone ? '1.any' : '1.out', scan = async () => { if (phone) await h.big('Scan a plate'); else await h.tap('Scan plate'); await h.page('#/scan/' + key, 'Fit the plate in the box'); await h.p.waitForFunction(() => RC.camera.at.on); }; await scan(); await h.has('From a photo', 'Type it');
    const w = h.p.waitForEvent('filechooser'); await h.tap('From a photo'); await w; await h.p.waitForTimeout(300); await h.page('#/scan/' + key); h.is(await h.p.evaluate(() => RC.camera.at.on), true, 'the camera while nothing is picked'); await o.pic('scan page');
    await photo(h, await o.plate('condenser')); await got(h); await h.page('#/read/' + key, 'Lennox ML14XC1-036'); h.is(await off(h), true, 'the camera being off'); h.is((await h.call()).sys[0].units, {}, 'the units before Use it'); await h.big('Use it'); await h.page('#/call'); h.is((await unit(h, 'out')).model, 'ML14XC1-036-230A02', 'its model');
    // Type it from there, and Back from that goes where the scan page was opened from
    await h.tap('Gas furnace'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.on); await h.tap('Type it'); await h.page('#/plate/1.in'); h.is(await off(h), true, 'the camera being off');
  }],
  'Back, and out of sight, turn the camera off': ['wall', async h => {
    await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.on);
    const see = v => h.p.evaluate(v => { Object.defineProperty(document, 'hidden', { value: !v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await see(false); await h.p.waitForTimeout(100); h.is(await off(h), true, 'the camera out of sight being off'); await see(true); await h.p.waitForFunction(() => RC.camera.at.on); await h.tap('Back'); await h.page('#/unit/1.out'); h.is(await off(h), true, 'the camera after Back being off');
  }],
  'leaving what it read, and a reload in the middle': ['condenser', async (h, o) => {
    await h.tap('Condenser'); await h.tap('Scan plate'); await got(h); await h.tap('Don’t use it'); await h.page('#/unit/1.out'); h.is((await h.call()).sys[0].units, {}, 'the units');
    await h.tap('Scan plate'); await got(h); await h.p.evaluate(() => RC.store.waiting()); await h.p.reload(); await h.p.waitForSelector('.saids'); await h.p.evaluate(() => { RC.app.guard = 0; }); await h.has('Lennox ML14XC1-036', '5819C04512'); await o.pic('after a reload'); await h.big('Use it'); await h.page('#/call'); h.is((await unit(h, 'out')).serial, '5819C04512', 'the serial');
  }],
  'the same unit again': ['condenser', async (h, o) => {
    await h.p.evaluate(() => { RC.app.call.sys[0].units.out = { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5818C01234', rla: '20', lra: '110' }; RC.app.change(() => {}); });
    // another unit takes its place: nothing of the old one stays
    await h.tap('Condenser'); await h.tap('Scan plate'); await got(h); await h.big('Use it'); h.is(await unit(h, 'out'), { kind: 'ac', model: 'ML14XC1-036-230A02', serial: '5819C04512', rla: '16.7', lra: '79', refr: '410' }, 'the condenser');
    // the model changed by hand: it's asked, and the same unit keeps what it had
    await h.tap('Condenser'); await h.tap('Scan plate'); await got(h); await h.tap('Fix it'); await h.type('plate:model', 'ML14XC1-047-230A02'); await h.type('plate:serial', ''); await o.pic('fix'); await h.big('Use it'); await h.page('#/same/1.out'); await h.has('Lennox ML14XC1-036 is on this call now', 'Same unit, corrected', 'A different unit'); await o.pic('same');
    await h.tap('Same unit, corrected'); await h.page('#/call'); h.is((await unit(h, 'out')).serial, '5819C04512', 'the serial that stayed'); h.is((await unit(h, 'out')).model, 'ML14XC1-047-230A02', 'the model'); await h.p.waitForFunction(() => RC.lessons.at.n === 1); h.is((await lessons(h)).map(l => l.field), ['model'], 'the lessons');
  }]
};
// ---- without one. o.b: a browser with no camera, or with one that isn't allowed
const NONE = {
  'there’s no camera': [[], async (h, o) => { await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.why); await h.has('There’s no camera here', 'Use a photo, or type it.', 'Type it'); await h.not('Try again'); await o.pic('no camera'); await photo(h, await o.plate('condenser')); await got(h); await h.has('Lennox ML14XC1-036'); await h.big('Use it'); await h.has('Lennox ML14XC1-036'); }],
  'the camera is turned off': [['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream=deny'], async (h, o) => { await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.why); await h.has('The camera is turned off', 'Allow it for this app in your settings', 'Try again', 'Type it'); await o.pic('turned off'); await h.tap('Try again'); await h.p.waitForTimeout(300); await h.has('The camera is turned off');
    // allowed after all
    await h.p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; c.getContext('2d').fillRect(0, 0, 640, 480); const s = c.captureStream(10); STREAMS.push(s); return s; }; }); await h.tap('Try again'); await h.p.waitForFunction(() => RC.camera.at.on); await h.has('Fit the plate in the box'); await h.tap('Type it'); await h.page('#/plate/1.out'); h.is(await off(h), true, 'the camera being off'); }],
  'walking up to the plate doesn’t count': [[], async h => {
    // a pretend camera that's carried around, then held still. A short limit, so the check is quick
    await h.p.evaluate(() => { RC.reader.limit = 2500; navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 640; c.height = 480; let n = 0; window.WALK = true; setInterval(() => { if (WALK) n++; g.fillStyle = '#888'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect((i * 130 + n * 61) % 700 - 60, (i * 90 + n * 37) % 480, 90, 70); }, 60); const s = c.captureStream(20); STREAMS.push(s); return s; }; });
    await h.tap('Condenser'); await h.tap('Scan plate'); await h.p.waitForFunction(() => RC.camera.at.on && RC.reader.on(), null, { timeout: 30000 }); await h.p.waitForTimeout(7000); await h.page('#/scan/1.out', 'Fit the plate in the box'); h.is(await h.p.evaluate(() => RC.camera.at.on), true, 'the camera being on');
    await h.p.evaluate(() => { WALK = false; }); await h.p.waitForSelector('.box', { timeout: 9000 }); await h.has('Show me where it is'); h.is(await off(h), true, 'the camera being off');
  }]
};
// ---- from a photo
const PHOTO = {
  'a photo that was held sideways, and fixing it': async (h, o) => {
    // the phone wrote in it how it was held: a quarter turn
    const side = await o.b.newPage({ viewport: { width: 1200, height: 1600 } }), up = (await o.plate('condenser')).toString('base64'); await side.setContent(`<body style="margin:0;overflow:hidden"><img src="data:image/jpeg;base64,${up}" style="position:absolute;width:1600px;height:1200px;transform-origin:0 0;transform:translate(0,1600px) rotate(-90deg)">`); const turned = tagged(await side.screenshot({ type: 'jpeg', quality: 90 }), { turn: 6 }); await side.close();
    await h.tap('Condenser'); await photo(h, turned); await got(h); await h.has('Lennox ML14XC1-036', '5819C04512', '16.7 A', '79 A'); await o.pic('from a photo');
    await h.tap('Serial'); await h.page('#/plate/1.out'); h.is(await h.p.evaluate(() => document.activeElement.dataset.in), 'plate:serial', 'the field that’s ready'); await h.type('plate:serial', '5819c04513'); await h.tap('Back'); await h.has('5819C04513'); await h.big('Use it'); h.is((await unit(h, 'out')).serial, '5819C04513', 'the serial'); await h.p.waitForFunction(() => RC.lessons.at.n === 1); h.is((await lessons(h)).map(l => [l.field, l.text, l.read]), [['serial', '5819C04513', '5819C04512']], 'the lesson');
  },
  'a coil, with an air handler in': async (h, o) => {
    await h.p.evaluate(() => { RC.app.call.sys[0].units.in = { kind: 'ah', model: 'CBA25UHV-048', serial: '' }; RC.app.change(() => {}); }); await h.tap('Air handler'); await photo(h, await o.plate('coil')); await got(h); await h.has('Lennox CX35-36B', 'It takes the place of Lennox CBA25UHV'); await h.big('Use it'); h.is(Object.keys((await h.call()).sys[0].units), ['coil'], 'what stands inside'); await h.has('Gas furnace', 'Evaporator coil');
  },
  'one it doesn’t know': async (h, o) => {
    // the plate says it's a condensing unit, so that's picked already. One that says nothing is asked once
    await h.tap('Condenser'); await photo(h, await o.plate('unknown')); await got(h); if (await h.p.locator('.p-read .rows').count()) await h.tap('It’s right as read'); await h.has('HX4827KT', 'What is it?'); await h.p.waitForSelector('.chip.on:has-text("Condenser")'); await o.pic('not known'); await h.tap('Heat pump'); await h.big('Use it'); h.is((await unit(h, 'out')).kind, 'hp', 'its kind');
    await h.tap('Gas furnace'); await photo(h, await o.plate('silent')); await got(h); if (await h.p.locator('.p-read .rows').count()) await h.tap('It’s right as read'); await h.has('What is it?', 'Gas furnace', 'Air handler');
  },
  'a dark, grainy photo stops by itself': async (h, o) => {
    // this one keeps the engine busy for minutes
    const p = await grainy(o.b, await draw(o.b, PLATES.condenser), 0, 60); await h.tap('Condenser'); await photo(h, p); await h.p.waitForFunction(() => RC.reader.on(), null, { timeout: 30000 }); const t0 = Date.now(); await h.has('Reading the plate');
    await h.p.waitForSelector('.box', { timeout: 40000 }); const took = (Date.now() - t0) / 1000; if (took < 19 || took > 24) throw new Error(`it stopped after ${took} seconds`); await h.has('I couldn’t find the model', 'Show me where it is', 'Another photo', 'Type it');
    // the reader still works after that
    await photo(h, await o.plate('condenser'), 'Another photo'); await h.p.waitForSelector('.saids', { timeout: 40000 }); await h.has('Lennox ML14XC1-036', '5819C04512');
  },
  'something that isn’t a picture': async h => { await h.tap('Condenser'); await photo(h, { name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') }); await h.p.waitForFunction(() => /couldn’t open/.test(document.body.innerText), null, { timeout: 15000 }); await h.has('I couldn’t open that picture', 'Try another one', 'Another photo'); await h.big('Type it'); await h.page('#/plate/1.out'); },
  'no signal the first time': async (h, o) => {
    o.cut(true); await h.tap('Condenser'); await photo(h, await o.plate('condenser')); await h.p.waitForFunction(() => /didn’t load/.test(document.body.innerText), null, { timeout: 15000 }); await h.has('The reader didn’t load', 'It needs the internet the first time.', 'Try again', 'Another photo'); await o.pic('didn’t load'); h.errors.length = 0;
    o.cut(false); await h.tap('Try again'); await got(h); await h.has('Lennox ML14XC1-036');
  }
};

(async () => {
  let none = false; const only = process.argv[2], s = await serve((p, b) => { if (none && p.startsWith('vendor/tesseract')) throw 0; return b; }), b = await chromium.launch(), made = {}, open1 = {}; let bad = 0;
  const plate = n => made[n] = made[n] || draw(b, PLATES[n]), pic = (h, name, n) => async t => { if (!KEEP) return; fs.mkdirSync(KEEP, { recursive: true }); await h.p.waitForTimeout(900); await h.p.screenshot({ path: path.join(KEEP, `${n}-${name}-${t}`.replace(/[^a-zA-Z0-9]+/g, '-') + '.png') }); };
  // a browser for each film and size: the phone is held upright, the iPad on its side
  const films = {}, camera = (p, n) => films[p + n] = films[p + n] || (async () => { const f = await film(b, hand({ ...PLATES[p], ...(n === 'phone' ? {} : { far: .5 }) }), n === 'phone' ? { w: 1080, h: 1440 } : { w: 1600, h: 1200 }), x = await shoot(f); return { x, end: async () => { await x.close(); tidy(f); } }; })();
  const stories = (all, how) => Object.fromEntries(Object.entries(all).map(([name, x]) => [name, async (h, size) => { const n = size === PHONE ? 'phone' : 'iPad', f = Array.isArray(x) ? x[1] : x; await f(h, { b, plate, pic: pic(h, name, n), cut: v => { none = v; } }); }]));
  const more = { deviceScaleFactor: KEEP ? 2 : 1 };
  // the readings are slow work, so only two at a time; the ones with no reader last, by themselves
  bad += await run(stories(CAMERA), async (size, name, n) => open((await camera(CAMERA[name][0], n)).x, s.url, size, { before: WATCH, wait: 15000, more }), { only, many: 2 });
  for (const f of Object.values(films)) await (await f).end();
  bad += await run(stories(NONE), async (size, name) => { const k = NONE[name][0].join(), x = open1[k] = open1[k] || await chromium.launch({ args: NONE[name][0] }); return open(x, s.url, size, { before: WATCH, wait: 15000, more }); }, { only, many: 2 });
  const last = 'no signal the first time', { [last]: l, ...rest } = PHOTO;
  bad += await run(stories(rest), size => open(b, s.url, size, { before: WATCH, wait: 15000, more }), { only, many: 2 });
  bad += await run(stories({ [last]: l }), size => open(b, s.url, size, { before: WATCH, wait: 15000, more }), { only, many: 1 });
  for (const x of Object.values(open1)) await x.close();
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
