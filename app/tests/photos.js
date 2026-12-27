// Photos, lessons and running out of room, at the phone's and the iPad's size: what's on the pages, and what's really kept on the device.
// For Claude's checks only; no part of the app. Needs Playwright, and Python 3 for the laptop's own lesson tool.
//   node app/tests/photos.js [part of a name]      PICTURES=<folder outside the repo> keeps a picture of the pages on the way
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), { serve } = require('./serve'), { open, run, PHONE } = require('./tap'), { shot, tagged } = require('./shots'), { draw, PLATES } = require('./drawn');
const KEEP = process.env.PICTURES, MB = 1048576;
const UNITS = { out: { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5818C01234', rla: '20', lra: '110' }, in: { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }, coil: { kind: 'coil', model: 'CX35-48C-6F', serial: '' } };
// a weak capacitor, and a compressor that struggles to start and pulled 104 amps
const HURT = { units: UNITS, did: { cap: 1, comp: 1 }, v: { capRated: '45', capMeasured: '41.5', amps: '16', startAmps: '104' }, marks: { Compressor: 'Needs attention' }, fixes: { 'p:Compressor': { id: 'start' } } };
const house = (h, ...sys) => h.p.evaluate(x => { const A = RC.app; A.call = Object.assign(RC.call.fresh(), { name: 'Test Customer', sys: x.map(y => Object.assign(RC.call.system(), y)) }); A.now = A.blank(); A.change(() => {}); RC.nav.swap('#/call'); return RC.store.waiting(); }, sys);
const go = async (h, at) => { await h.p.evaluate(x => RC.nav.go(x), at); await h.p.waitForFunction(x => location.hash === x && !RC.nav.moving(), at); };
// everything in rc2-photos: { name: { type, w, h, bytes as text } }
const disk = h => h.p.evaluate(async () => { const o = {}; for (const k of await RC.store.photos.names()) { const r = await RC.store.photos.get(k); o[k] = { type: r.type, w: r.w, h: r.h, bytes: btoa(Array.from(new Uint8Array(r.bytes), c => String.fromCharCode(c)).join('')) }; } return o; });
const names = async h => Object.keys(await disk(h)).filter(k => !k.endsWith('.s')).sort(), named = async h => (await h.call()).photos.map(p => p.id).sort(), learned = h => h.p.evaluate(() => JSON.parse(JSON.stringify(RC.app.learned.pics)));
const file = (buffer, name = 'made-up.jpg') => ({ name, mimeType: 'image/jpeg', buffer });
// picks photos where the app asks for them, and waits until they're in or it says why not
const pick = async (h, files, tap) => {
  const w = h.p.waitForEvent('filechooser'); w.catch(() => {}); await tap(); const c = await w; await c.setFiles(files); const way = await c.element().getAttribute('capture');
  await h.p.waitForFunction(() => !/Adding (it|your photo|\d+ photos)/.test(document.querySelector('.page').parentElement.textContent)); await h.p.evaluate(() => RC.store.waiting()); await h.p.waitForTimeout(60); return { way, many: c.isMultiple() };
};
// the button on the picture of a problem: on the phone it's only its icon
const mine = async (h, t) => h.is(await h.p.locator('.my-photo').getAttribute('aria-label'), t, 'the photo button');
// small: a row may have the small copy
const shown = (h, id, where = '.picture', small) => h.p.waitForFunction(([w, id, small]) => { const u = [RC.photos.src(id), small && RC.photos.src(id, true)]; return [...document.querySelectorAll(w + ' img')].some(i => u.includes(i.getAttribute('src')) && i.complete && i.naturalWidth > 0); }, [where, id, small]);

const STORIES = {
  async 'photos on the call page'(h, o) {
    await house(h, { units: UNITS }); await h.has('Photos', 'None yet'); await h.tap('Photos'); await h.page('#/photos', 'Photos'); await h.has('Take photos', 'From my photos'); await o.pic('none');
    // one that was held sideways, with where and when in it, and three more
    const how = await pick(h, [file(tagged(await o.shot('topred', { w: 2800, h: 2100 }), { turn: 6 })), file(await o.shot('unit')), file(await o.shot('attic')), file(await o.shot('worn'))], () => h.tap('From my photos')); h.is(how, { way: null, many: true }, 'how it asks for them');
    h.is((await h.call()).photos.length, 4, 'the photos on the call'); await h.has('Photo 1 of 4', 'What is it of?', 'Condenser', 'Gas furnace', 'Evaporator coil', 'Filter', 'Ducts', 'Attic', 'Something else', 'Take it out'); await o.pic('what is it');
    await h.tap('Something else'); await h.big('Keep it'); await h.has('Photo 2 of 4'); await h.tap('Condenser'); await h.big('Keep it'); await h.has('Photo 3 of 4'); await h.tap('Attic'); await h.big('Keep it'); await h.has('Photo 4 of 4'); await h.tap('Take it out'); await h.page('#/photos');
    const list = (await h.call()).photos; h.is(list.map(p => p.of), ['Something else', 'unit:out', 'Attic'], 'what they’re of'); h.is(Object.keys(list[0]).sort(), ['id', 'of', 's', 't'], 'what the call knows about one'); await h.p.waitForFunction(async () => (await RC.store.photos.names()).length === 6); await o.pic('some');
    // what's kept: smaller copies, the right way up, with no notes of a camera in them
    const all = await disk(h); h.is(Object.keys(all).sort(), list.flatMap(p => [p.id, p.id + '.s']).sort(), 'what’s on the device');
    for (const [k, r] of Object.entries(all)) {
      const b = Buffer.from(r.bytes, 'base64'), t = b.toString('latin1'); h.is(Math.max(r.w, r.h), k.endsWith('.s') ? 400 : k === list[0].id ? 2048 : 1600, 'the long side of ' + k); if (/Exif|GPS|2026:07:04|http:\/\/ns\.adobe/.test(t)) throw new Error(`${k} still says where or when it was taken`);
      for (let i = 2; i < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + b.readUInt16BE(i + 2)) if ((b[i + 1] >= 0xe1 && b[i + 1] <= 0xef || b[i + 1] === 0xfe) && !b.subarray(i + 4, i + 16).equals(Buffer.from('ICC_PROFILE\0'))) throw new Error(`${k} has a camera’s note in it`);
    }
    const turned = all[list[0].id]; h.is([turned.w, turned.h], [1536, 2048], 'the size of the one held sideways'); // a small one isn't made larger
    const red = await h.p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const at = (a, b) => { const d = x.getImageData(a * im.width, b * im.height, 1, 1).data; return d[0] > 150 && d[1] < 90; }; return { right: at(.97, .5), left: at(.03, .5), top: at(.5, .03) }; }, turned.bytes); h.is(red, { right: true, left: false, top: false }, 'the way it was turned');
    // looking at one again, and back on the call
    await h.p.locator('.shot-small').nth(1).tap(); await h.p.waitForFunction(() => location.hash.startsWith('#/photo/')); await h.has('Photo 2 of 3'); await shown(h, list[1].id); await h.tap('Back'); await h.page('#/photos'); await h.big('Looks right'); await h.has('3 photos');
    // still there after the app was closed
    await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); await h.has('3 photos'); await h.tap('Photos'); await shown(h, list[2].id);
  },
  async 'my photo of a problem'(h, o) {
    await house(h, HURT); await h.tap('Photos'); h.is((await h.p.locator('.need').allInnerTexts()).map(t => t.trim()), ['Add a photo of the starting amps', 'Add a photo of the capacitor'], 'what needs a photo'); await o.pic('needs');
    await go(h, '#/about/1.cap'); await mine(h, 'Use my photo'); await pick(h, [file(await o.shot('worn'))], () => h.tap('Use my photo')); const [one] = await named(h); h.is((await h.call()).photos.map(p => [p.s, p.of]), [[0, 'Run capacitor']], 'the photo'); await shown(h, one); await mine(h, 'Change the photo'); await o.pic('with it');
    // another one takes its place, and the first one is gone from the device
    await pick(h, [file(await o.shot('unit'))], () => h.tap('Change the photo')); const [two] = await named(h); h.is(one === two, false, 'the same photo'); h.is(await names(h), [two], 'what’s on the device'); await shown(h, two);
    // it's on the call's Photos page too, and on Found
    await go(h, '#/photos'); await h.has('Add a photo of the starting amps', 'Change the photo of the capacitor'); await go(h, '#/found'); await shown(h, two, '.page');
    // the customer sees theirs next to the new one
    await go(h, '#/show/1.cap'); await h.has('Yours', 'A new one'); await o.pic('for the customer');
  },
  async 'your reading, for the customer'(h, o) {
    await house(h, HURT); await go(h, '#/about/1.compressor'); h.is(await h.p.evaluate(() => RC.app.list().length), 2, 'the problems'); await pick(h, [file(await o.shot('meter'))], () => h.tap('Use my photo')); const [m] = await named(h); h.is((await h.call()).photos[0].of, 'amps', 'what it’s of'); await shown(h, m);
    await go(h, '#/show/1.compressor'); await h.has('It pulled 104 amps to start.', 'Your reading'); await shown(h, m); await o.pic('reading');
    // the switch stands at the bottom, clear of the number a meter has at its top, and in the same place on both
    const low = () => h.p.evaluate(() => { const a = document.querySelector('.faces').getBoundingClientRect(), p = document.querySelector('.picture').getBoundingClientRect(); return [a.top > p.top + p.height * .7, Math.round(p.bottom - a.bottom)]; }), at = await low(); h.is(at[0], true, 'the switch being at the bottom');
    await h.p.locator('.faces button').nth(1).tap(); h.is(await low(), at, 'the place of the switch'); await h.not('It pulled 104 amps to start.'); await h.p.locator('.faces button').first().tap(); await h.has('It pulled 104 amps to start.');
  },
  async 'my own photo of a new part, every time'(h, o) {
    const line = () => h.p.evaluate(() => { const o = RC.app.call.os[1]; return `#/line/${o.id}/${o.it.findIndex(l => l.n === 'New capacitor')}`; }); await house(h, HURT); await go(h, await line()); await h.tap('Use my own photo'); await h.has('Your photos', 'Your reading', 'Theirs', 'The new one', 'Only on this call', 'Used every time you offer it'); await o.pic('window');
    await pick(h, [file(await o.shot('fresh'))], () => h.p.locator('.slot-pick').last().tap()); const own = (await learned(h))['New capacitor']; h.is(/^p[0-9a-z]{16}$/.test(own), true, 'its name'); h.is(await names(h), [own], 'what’s on the device'); h.is(await named(h), [], 'the call’s own photos');
    await pick(h, [file(await o.shot('worn'))], () => h.p.locator('.slot-pick').nth(1).tap()); const [theirs] = await named(h); await o.pic('window with two'); await h.tap('Done'); await shown(h, own); await shown(h, theirs); await go(h, '#/options'); await shown(h, own, '.page', true);
    // the next house: theirs is gone from the call, the new one is on the options again
    await h.p.evaluate(() => RC.acts.finish()); await h.big('Start a new house'); await h.big('Start the next call'); await house(h, HURT); await go(h, await line()); await shown(h, own); h.is(await named(h), [], 'photos on the next call'); await h.has('Your photos');
    // off again in What it learned: its drawing is back, and the picture is off the device
    await h.p.evaluate(() => RC.acts.learned()); await h.has('New capacitor', 'Your own photo'); await h.p.locator('.card [data-act="forget:pics:New capacitor"]').tap(); h.is(await learned(h), {}, 'what it knows'); await h.tap('Done'); await h.p.waitForFunction(id => !document.querySelector('.picture img.photo') && RC.store.photos.names().then(l => !l.includes(id)), own); await h.has('Use my own photo');
  },
  async 'photos go away with their call'(h, o) {
    const phone = await h.p.evaluate(() => RC.store.phone()); await house(h, HURT); await go(h, '#/about/1.cap'); await pick(h, [file(await o.shot('worn'))], () => h.tap('Use my photo')); const [id] = await named(h);
    // finished, and put back with its photo
    const finish = async () => { await h.p.evaluate(() => RC.acts.finish()); await h.big('Start a new house'); await h.big('Start the next call'); }; await finish(); h.is(await names(h), [id], 'what’s on the device'); await h.tap('Put Test Customer back'); await h.p.locator('.old').first().tap(); await h.p.waitForFunction(() => location.hash === '#/call' && RC.app.call.name === 'Test Customer' && !RC.nav.moving()); h.is(await named(h), [id], 'the photos that came back'); await go(h, '#/about/1.cap'); await shown(h, id);
    await finish(); const old = d => h.p.evaluate(async d => { const x = RC.app.done[0]; await RC.store.done.put({ ...x, at: Date.now() - d * RC.store.DAY }); await RC.app.call; for (const k of await RC.store.photos.names()) await RC.store.photos.put([[k, { ...await RC.store.photos.get(k), put: Date.now() - d * RC.store.DAY }]]); }, d), again = async () => { await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); await h.p.waitForTimeout(500); };
    await old(6); await again(); h.is(await names(h), [id], 'what’s on the device after 6 days'); await old(8); await again();
    // after 7 days the iPad lets go of the call and its photos. On the phone it stays until it's deleted
    if (phone) { h.is(await names(h), [id], 'what’s on the phone after 8 days'); await h.tap('Put Test Customer back'); await h.tap('Delete'); await h.p.locator('.old').first().tap(); await h.p.waitForFunction(() => !RC.app.done.length); }
    await h.p.waitForFunction(async () => !(await RC.store.photos.names()).length); h.is(await h.p.evaluate(() => RC.app.done.length), 0, 'the finished calls');
  },
  // the browser gives the app 10 MB in all: 8 are kept for the call, and the photos fill up the rest
  async 'no room left'(h, o) {
    const who = await h.p.evaluate(() => ({ phone: 'This phone', iPad: 'This iPad', device: 'This device' })[RC.store.device()]), spare = () => h.p.evaluate(() => new Promise(ok => { const q = indexedDB.open('rc2-photos'); q.onsuccess = () => { const g = q.result.transaction('spare').objectStore('spare').count(); g.onsuccess = () => { q.result.close(); ok(g.result); }; }; }));
    await house(h, HURT); const some = await o.shot('unit'); let n = 0; while (await h.at() !== '#/full' && n < 60) { if (await h.at() !== '#/photos') await go(h, '#/photos'); await h.p.evaluate(() => { RC.app.now.walk = null; }); await pick(h, [file(some), file(some), file(some)], () => h.tap('From my photos')); n += 3; await h.p.waitForTimeout(30); }
    await h.page('#/full', who + ' is out of room'); const lost = await h.p.evaluate(() => RC.app.unsaved.count()), kept = (await named(h)).length; h.is(kept > 3 && lost > 0 && kept + lost === n, true, `the sum of ${kept} saved and ${lost} not saved out of ${n}`); await h.has(lost === 1 ? 'Your last photo didn’t save. Everything before it did.' : `Your last ${lost} photos didn’t save. Everything before them did.`, lost === 1 ? 'Go on without it' : 'Go on without them'); await o.pic('out of room');
    h.is(await names(h), await named(h), 'what’s on the device');
    // then something else takes the room on the device: now it's less than what the app uses
    await h.limit(4); await h.has('Send this call'); await h.tap('Try again'); await h.page('#/full'); await h.tap('Go on without'); await h.page('#/photos'); h.is((await named(h)).length, kept, 'the photos on the call');
    // the call still saves, in what was kept for it
    const save = i => h.p.evaluate(async i => { RC.app.change(c => { c.addr = i + ' Sample Rd'; }); const ok = await RC.store.waiting(), r = await RC.store.load('call'); return ok && r.call.addr === i + ' Sample Rd' && location.hash === '#/photos'; }, i); h.is(await save(0), true, 'the call being saved on a full device');
    let i = 1; for (; i < 400 && await spare(); i++) if (!await save(i)) throw new Error(`the call wasn’t saved the ${i}th time`); h.is(await spare(), 0, `the room kept for the call after ${i} saves`); h.is(await save(i), true, 'the call being saved in the room that was kept'); h.is((await named(h)).length, kept, 'the photos on the call');
    // no photo goes in until that room can be kept again, and then they both are
    await pick(h, [file(some)], () => h.tap('Take photos')); await h.page('#/full', who + ' is out of room'); await h.has('Your last photo didn’t save. Everything before it did.'); await h.limit(200); await h.tap('Try again'); await h.p.waitForFunction(() => location.hash === '#/photos'); h.is([(await named(h)).length, await spare()], [kept + 1, 1], 'the photos, and the room kept for the call'); h.is(await names(h), await named(h), 'what’s on the device');
  },
  async 'a call that can’t be saved with its photo'(h, o) {
    await house(h, HURT); await go(h, '#/about/1.cap');
    // the picture goes in, and then there's no room for the call that names it, not even after letting go of what was kept for it: the
    // photo goes back out, and the call is saved without it
    await h.p.evaluate(() => { const put = IDBObjectStore.prototype.put; window.shut = () => false; IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a), t = this.transaction; if (t.db.name === 'rc2-app' && window.shut(a[0])) { Object.defineProperty(t, 'error', { value: new DOMException('no room', 'QuotaExceededError') }); t.abort(); } return r; }; window.shut = v => !!v.call && v.call.photos.length > 0; });
    await pick(h, [file(await o.shot('worn'))], () => h.tap('Use my photo')); await h.page('#/full'); await h.has('is out of room', 'Your last photo didn’t save. Everything before it did.'); h.is(await named(h), [], 'the photos on the call'); h.is(await names(h), [], 'what’s on the device');
    h.is(await h.p.evaluate(async () => { const c = (await RC.store.load('call')).call; return [c.name, c.sys[0].v.capMeasured, c.photos.length]; }), ['Test Customer', '41.5', 0], 'the call on the disk'); await h.p.evaluate(() => { window.shut = () => false; }); await h.tap('Try again'); await h.page('#/about/1.cap'); h.is((await named(h)).length, 1, 'the photo after Try again');
    // refused a few times and then not any more: nothing is said, and both are in
    await h.p.evaluate(() => { window.no = 3; window.shut = v => !!v.call && window.no-- > 0; }); await pick(h, [file(await o.shot('unit'))], () => h.tap('Change the photo')); await h.page('#/about/1.cap'); h.is([(await named(h)).length, await h.p.evaluate(() => window.no < 0)], [1, true], 'the photo, and whether its save was refused'); h.is(await h.p.evaluate(async () => (await RC.store.load('call')).call.photos.map(p => p.id)), await named(h), 'the photo on the disk');
  },
  async 'a call finished while a photo is still going in'(h, o) {
    // a slow device: each photo takes a second. The call is finished right behind picking two
    await house(h, HURT); await go(h, '#/photos'); await h.p.evaluate(() => { const two = RC.photos.two; RC.photos.two = async f => { await new Promise(ok => setTimeout(ok, 1000)); return two(f); }; }); const files = [file(await o.shot('unit')), file(await o.shot('worn'))];
    const w = h.p.waitForEvent('filechooser'); w.catch(() => {}); await h.tap('From my photos'); await (await w).setFiles(files); await h.has('Adding 2 photos'); await go(h, '#/options'); await h.p.evaluate(() => RC.acts.finish()); await h.has('Finish this call', 'Adding 2 photos'); await h.p.locator('.card .big').tap();
    await h.p.waitForFunction(() => location.hash === '#/next'); const done = await h.p.evaluate(async () => (await RC.store.done.all()).map(x => x.call.photos.map(p => p.id))); h.is([done.length, done[0].length], [1, 2], 'the finished call and its photos'); h.is(await names(h), done[0].sort(), 'what’s on the device'); h.is(await named(h), [], 'photos on the next call');
  },
  async 'something that isn’t a picture'(h, o) {
    await house(h, HURT); await go(h, '#/photos'); await pick(h, [file(Buffer.from('not a picture'), 'notes.jpg'), file(await o.shot('unit'))], () => h.tap('From my photos')); await h.page('#/full', 'Try another one'); await h.has('I couldn’t open 1 of the 2 pictures'); await o.pic('can’t open'); await h.big('Go back'); await h.page('#/photos'); h.is((await named(h)).length, 1, 'the one that could be opened');
    await go(h, '#/about/1.cap'); await pick(h, [file(Buffer.from('not a picture'), 'notes.jpg')], () => h.tap('Use my photo')); await h.has('I couldn’t open that picture'); await h.big('Go back'); await h.page('#/about/1.cap'); await mine(h, 'Use my photo');
  },
  async 'left over pictures'(h, o) {
    // one the battery took before the call could name it: gone at the next start, but not while it's new, and never one that's named
    await house(h, HURT); await go(h, '#/about/1.cap'); await pick(h, [file(await o.shot('worn'))], () => h.tap('Use my photo')); const [id] = await named(h);
    await h.p.evaluate(async id => { const r = await RC.store.photos.get(id), HOUR = 36e5; for (const [k, ago] of [['pold', 2 * HOUR], ['pnew', HOUR / 2]]) await RC.store.photos.put([[k, { ...r, put: Date.now() - ago }], [k + '.s', { ...r, put: Date.now() - ago }]]); for (const k of [id, id + '.s']) await RC.store.photos.put([[k, { ...await RC.store.photos.get(k), put: Date.now() - 99 * HOUR }]]); }, id);
    await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.waitForFunction(async () => !(await RC.store.photos.names()).includes('pold')); h.is(await names(h), [id, 'pnew'].sort(), 'what’s on the device'); await shown(h, id);
  },
  async 'a check first shows its part'(h, o) {
    await house(h, { units: UNITS, did: { cool: 1 }, v: { suction: '100', head: '320', suctionLine: '35', liquidLine: '86', outdoor: '84', meter: 'txv' } }); const first = await h.p.evaluate(() => { const x = RC.app.list().find(y => y.open); return x && [x.key, x.name]; }); h.is(first && first[1], 'Check the airflow', 'the check');
    await go(h, '#/about/' + first[0]); h.is(await h.p.evaluate(() => [...document.querySelectorAll('.picture img')].map(i => i.getAttribute('src'))), ['pictures/filter-new.webp'], 'its picture'); await o.pic('airflow');
    // all of them, with a furnace and with an air handler
    const all = kind => h.p.evaluate(kind => { const s = { units: { in: { kind } }, did: {}, v: {}, marks: {} }; return Object.fromEntries(Object.entries(RC.answers.FIRST).map(([id, f]) => [id, RC.pics.part(f.part, s)])); }, kind), want = Object.fromEntries(Object.entries({
      'refrigerant': 'lowcharge highsh lowsc highsc charge mixed cooling', 'evaporator-coil': 'restriction coil', 'outdoor-unit': 'headhigh', 'compressor': 'compressor amps', 'filter-new': 'airflow lowsh filter', 'duct-joint-sealed': 'static weaksupply bypass zonepanel', 'gas-furnace': 'speed', 'gas-valve': 'gaslow gashigh lowrise inlet lowfire', 'flame-sensor': 'flamelow', 'igniter': 'ignoff', 'heat-strips': 'kit steps' }).flatMap(([pic, ids]) => ids.split(' ').map(id => [id, pic])));
    const sorted = x => Object.entries(x).sort(); h.is(sorted(await all('furnace')), sorted(want), 'the pictures with a furnace'); h.is(sorted(await all('ah')), sorted({ ...want, speed: 'air-handler' }), 'the pictures with an air handler');
  },
  async 'a lesson, out to the laptop and deleted'(h, o) {
    await h.p.evaluate(() => RC.acts.learned()); await h.not('Plates you fixed', 'Export'); await h.tap('Done');
    await h.tap('Condenser'); await pick(h, [file(await o.plate())], () => h.tap('From a photo')); await h.p.waitForSelector('.saids', { timeout: 40000 }); await h.tap('Fix it'); await h.type('plate:model', 'ML14XC1-047-230A02'); await h.type('plate:serial', '5819C04513'); await h.big('Use it'); await h.page('#/call'); await h.p.waitForFunction(() => RC.lessons.at.n === 2);
    await h.p.evaluate(() => RC.acts.learned()); await h.has('Plates you fixed', '2 lessons for the plate reader', 'Export', 'Delete'); await o.pic('learned');
    // the file, read by the laptop's own tool in a folder of its own: label-tests/ in the repo is never touched
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rc2-lessons-')); try {
      fs.mkdirSync(path.join(dir, 'tools')); fs.copyFileSync(path.join(__dirname, '../../tools/lesson-unpack.py'), path.join(dir, 'tools/lesson-unpack.py')); const w = h.p.waitForEvent('download'); w.catch(() => {}); await h.tap('Export'); const d = await w, name = d.suggestedFilename(), to = path.join(dir, name); if (!/^runout-lessons-20\d\d-\d\d-\d\d-2\.json$/.test(name)) throw new Error('the file is called ' + name); await d.saveAs(to); await h.has(`Saved to this device’s Downloads as ${name}`);
      const said = execFileSync('python3', [path.join(dir, 'tools/lesson-unpack.py'), to], { encoding: 'utf8' }); if (!/^Unpacked 2 new lessons/.test(said) || /not usable/.test(said)) throw new Error('the laptop says: ' + said); const out = path.join(dir, 'label-tests/lessons'), all = fs.readdirSync(out);
      h.is(all.filter(f => f.endsWith('.gt.txt')).map(f => fs.readFileSync(path.join(out, f), 'utf8').trim()).sort(), ['5819C04513', 'ML14XC1-047-230A02'], 'the words that go with the pictures'); h.is([all.filter(f => f.endsWith('.png')).length, fs.readdirSync(path.join(out, 'as-read')).length], [2, 2], 'the pictures');
      const size = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }; for (const f of all.filter(f => f.endsWith('.png'))) { const [w, x] = size(path.join(out, f)), [W, X] = size(path.join(out, 'as-read', f)); if (x < 20 || w < x || W < w || X !== x) throw new Error(`a line is ${w} by ${x}, its strip ${W} by ${X}`); }
      if (KEEP) for (const f of all.filter(f => f.endsWith('.png'))) fs.copyFileSync(path.join(out, f), path.join(KEEP, `${o.n}-lesson-${f}`));
      const row = fs.readFileSync(path.join(out, 'index.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t')); h.is(row[0], ['id', 'at', 'field', 'changed', 'practice', 'read', 'saw', 'text'], 'the list’s heads'); h.is(row.slice(1).map(r => [r[2], r[3], r[4], r[5], r[7]]).sort(), [['model', 'yes', 'no', 'ML14XC1-036-230A02', 'ML14XC1-047-230A02'], ['serial', 'yes', 'no', '5819C04512', '5819C04513']], 'the list');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    // with a share menu it goes there: as a .txt on Android, as it is on an iPad, and closing the menu says nothing. Only the file goes in:
    // with a title or words beside it, Quick Share sends those and drops the file
    await h.p.evaluate(() => { window.SHARED = []; navigator.canShare = () => true; navigator.share = async o => { if (window.NO) throw new DOMException('no', 'AbortError'); SHARED.push([Object.keys(o).join(), o.files.length, o.files[0].name.replace(/\d{4}-\d\d-\d\d/, 'DAY'), o.files[0].type, JSON.parse(await o.files[0].text()).kind]); }; }); await h.tap('Export'); await h.p.waitForFunction(() => SHARED.length === 1); const ios = ['files', 1, 'runout-lessons-DAY-2.json', 'application/json', 'runout-lessons'];
    h.is(await h.p.evaluate(() => SHARED[0]), o.n === 'iPad' ? ios : ['files', 1, 'runout-lessons-DAY-2.txt', 'text/plain', 'runout-lessons'], 'what went to the share menu'); await h.has('Exported as runout-lessons-');
    await h.p.evaluate(() => { Object.defineProperty(navigator, 'userAgentData', { value: undefined }); }); await h.tap('Export'); await h.p.waitForFunction(() => SHARED.length === 2); h.is(await h.p.evaluate(() => SHARED[1]), ios, 'what went to the share menu on an iPad'); await h.p.evaluate(() => { window.NO = 1; }); await h.tap('Export'); await h.p.waitForTimeout(100); await h.not('Exported as', 'Saved to');
    // Delete takes a second tap, and then the row is gone. A finger that tapped twice doesn't count as two
    await h.p.evaluate(() => { for (let i = 0; i < 2; i++) document.querySelector('.card [data-act="cutLessons"]').click(); }); await h.has('Tap again to delete'); h.is(await h.p.evaluate(() => RC.store.lessons.count()), 2, 'the lessons after one tap'); await h.p.waitForTimeout(420); await h.tap('Tap again to delete'); await h.p.waitForFunction(() => RC.lessons.at.n === 0); await h.not('Plates you fixed', 'Export'); h.is(await h.p.evaluate(() => RC.store.lessons.count()), 0, 'the lessons');
  }
};

(async () => {
  const s = await serve(), b = await chromium.launch(), made = {}; let plate = null; if (KEEP) fs.mkdirSync(KEEP, { recursive: true });
  const o = (h, name, n) => ({ n, url: s.url, shot: (x, how) => { const k = x + JSON.stringify(how || ''); return made[k] = made[k] || shot(b, x, how); }, plate: () => plate = plate || draw(b, PLATES.condenser), pic: async t => { if (!KEEP) return; await h.p.waitForTimeout(900); await h.p.screenshot({ path: path.join(KEEP, `${n}-${name}-${t}`.replace(/[^a-zA-Z0-9]+/g, '-') + '.png') }); } });
  // how many MB the browser gives the app, from its very first save on
  const origin = new URL(s.url).origin, make = async (size, name) => { let c = null; const limit = mb => c.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: mb * MB }), h = await open(b, s.url, size, { wait: 8000, more: { deviceScaleFactor: KEEP ? 2 : 1, acceptDownloads: true }, first: name === 'no room left' && (async p => { c = await p.context().newCDPSession(p); await limit(10); }) }); return Object.assign(h, { limit }); };
  const bad = await run(Object.fromEntries(Object.entries(STORIES).map(([name, f]) => [name, (h, size) => f(h, o(h, name, size === PHONE ? 'phone' : 'iPad'))])), make, { only: process.argv[2], many: 3 });
  await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
