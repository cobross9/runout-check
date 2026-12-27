// The customer, from a screenshot or pasted: what it reads, fixing it, and that nothing goes in before Use it and nothing of the picture is kept.
// For Claude's checks only; no part of the app. Needs Playwright.  node app/tests/customer.js [part of a name]    PICTURES=<folder outside the repo>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./serve'), { open, run } = require('./tap'), { JOBS, job } = require('./screens');
const KEEP = process.env.PICTURES, png = (buffer, name = 'made-up.png') => ({ name, mimeType: 'image/png', buffer });
const done = h => h.p.waitForFunction(() => !document.querySelector('.sweep') && document.querySelector('[data-act=useShot], .foot [data-act=up]'), null, { timeout: 60000 });
const pick = async (h, file, tap) => { const w = h.p.waitForEvent('filechooser'); w.catch(() => {}); await (tap ? tap() : h.tap('From a screenshot')); const c = await w; await c.setFiles(file); await h.p.waitForFunction(() => location.hash === '#/screenshot'); await done(h); return { way: await c.element().getAttribute('capture'), many: c.isMultiple() }; };
const at = async h => { await h.tap('New call'); await h.page('#/customer', 'The customer'); await h.has('From a screenshot', 'Paste it'); };
const boxes = h => h.p.evaluate(() => { const s = RC.app.now.shot; return s && [s.name, s.addr, s.why, s.own]; }), who = async h => { const c = await h.call(); return [c.name, c.addr, c.why]; };
const box = (h, f) => h.p.locator(`[data-act="shotBox:${f}"]`), on = h => h.p.locator('.picks .chip.on').allInnerTexts();
// everything the app saved on the device, as one piece of text
const saved = h => h.p.evaluate(async () => { await RC.store.waiting(); const all = []; for (const d of await indexedDB.databases()) { const db = await new Promise((ok, no) => { const r = indexedDB.open(d.name); r.onsuccess = () => ok(r.result); r.onerror = no; }); for (const s of db.objectStoreNames) all.push(...await new Promise(ok => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); })); db.close(); } return JSON.stringify(all, (k, v) => v instanceof Blob || v instanceof ArrayBuffer ? 'A PICTURE' : v) + JSON.stringify(sessionStorage) + JSON.stringify(localStorage); });
const clip = (h, what) => h.p.evaluate(what => { // a pretend clipboard. what: { png, text, no: refused }
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), item = { types: [], getType: async t => t === 'image/png' ? new Blob([bytes(what.png)], { type: t }) : new Blob([what.text], { type: t }) };
  if (what.png) item.types.push('image/png'); if (what.text) item.types.push('text/plain'); window.asked = 0;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { read: async () => { window.asked++; if (what.no) throw new DOMException('no', 'NotAllowedError'); return item.types.length ? [item] : []; } } });
}, what);

const STORIES = {
  async 'from a screenshot'(h, o) {
    await at(h); await o.pic('customer'); const how = await pick(h, o.png('cooling')); h.is(how, { way: null, many: false }, 'how it asks for the picture'); await o.pic('read');
    await h.page('#/screenshot', 'The customer'); await h.has('Read from your picture. Check it.', 'Test Customer'); const [name, addr, why, own] = await boxes(h); h.is([name, addr.toLowerCase(), why, own], ['Test Customer', '123 sample st, sampletown, tx 75000', 'No cooling', false], 'what it read');
    h.is(await h.p.locator('.chip.on').allInnerTexts(), ['No cooling'], 'the quick choice'); h.is(await who(h), ['', '', ''], 'the call before Use it'); if ((await saved(h)).match(/ATLAS|Business|Gate code|A PICTURE|HVAC Service/i)) throw new Error('something else off the screenshot was saved');
    await h.big('Use it'); await h.page('#/call'); h.is(await who(h), ['Test Customer', addr, 'No cooling'], 'the call'); await h.has('Test Customer', 'No cooling');
    const all = await saved(h); if (/Atlas|Business Unit|Gate code|A PICTURE|HVAC Service|upstairs/i.test(all)) throw new Error('something else off the screenshot was kept'); h.is(await h.p.evaluate(() => [RC.app.now.shot, RC.app.call.photos.length, !!document.querySelector('[src^="blob:"]')]), [null, 0, false], 'the picture afterwards');
    // it learned where they stand, and no words of the customer's
    const l = await h.p.evaluate(() => RC.app.learned.places); h.is(Object.keys(l).sort(), ['addr', 'name', 'why'], 'the places it learned'); if (/test|sample|cool/i.test(JSON.stringify(l))) throw new Error('what it learned has the customer in it: ' + JSON.stringify(l));
  },
  async 'in its own words'(h, o) {
    await at(h); await pick(h, o.png('noise')); h.is((await boxes(h)).slice(2), ['Outdoor unit makes a loud noise when it shuts off · Noise', true], 'the reason'); h.is(await h.p.locator('.chip.on').allInnerTexts(), ['Something else'], 'the quick choice'); await o.pic('own words');
    // a quick choice after all, and back to the screen's own words
    await h.tap('No heat'); h.is((await boxes(h)).slice(2), ['No heat', false], 'picked by hand'); await h.tap('Something else'); h.is((await boxes(h)).slice(2), ['Outdoor unit makes a loud noise when it shuts off · Noise', true], 'its own words again');
    // only one of the two lines
    await box(h, 'why').tap(); h.is(await on(h), ['Outdoor unit makes a loud noise when it shuts off', 'Noise'], 'the lines that are used'); await o.pic('the lines for it'); await h.p.locator('.picks .chip', { hasText: /^Noise$/ }).tap(); h.is((await boxes(h))[2], 'Outdoor unit makes a loud noise when it shuts off', 'one line'); await h.big('Use it'); h.is((await who(h))[2], 'Outdoor unit makes a loud noise when it shuts off', 'the reason on the call'); await o.pic('on the call');
  },
  async 'a wrong line'(h, o) {
    await at(h); await pick(h, o.png('other')); h.is((await boxes(h)).slice(2), ['Maintenance', false], 'the reason'); await box(h, 'name').tap(); await h.has('Tap the right line for the name', 'Type it'); h.is(await on(h), ['Pat Example'], 'the line that is used'); await o.pic('picking a line');
    // the first tap takes its place, the next ones add to it
    await h.tap('More lines'); await h.p.locator('.picks .chip', { hasText: 'Dog in the yard' }).tap(); h.is((await boxes(h))[0], 'Dog in the yard', 'the name'); await h.p.locator('.picks .chip', { hasText: 'Pat Example' }).tap(); h.is((await on(h)).length, 2, 'two lines'); await h.p.locator('.picks .chip', { hasText: 'Dog in the yard' }).tap(); h.is((await boxes(h))[0], 'Pat Example', 'the name again');
    h.is(await who(h), ['', '', ''], 'the call before Use it'); await h.big('Use it'); h.is((await who(h))[0], 'Pat Example', 'the name on the call');
  },
  async 'typed'(h, o) {
    await at(h); await pick(h, o.png('cooling')); await box(h, 'addr').tap(); await h.tap('Type it'); await h.p.waitForFunction(() => document.activeElement.dataset.in === 'shot:addr'); await o.pic('typing');
    await h.type('shot:addr', '99 Other Way, Sampletown'); await h.p.keyboard.press('Enter'); await h.page('#/screenshot'); h.is((await boxes(h))[1], '99 Other Way, Sampletown', 'the address'); await h.p.waitForFunction(() => !document.querySelector('.field')); await h.has('Tap the right line for the address');
    // a second tap on the box types too, and a tap somewhere else puts the box back
    await box(h, 'name').tap(); await box(h, 'name').tap(); await h.type('shot:name', 'Casey Example'); await h.tap('Water leak'); h.is(await boxes(h), ['Casey Example', '99 Other Way, Sampletown', 'Water leak', false], 'the boxes'); await h.p.waitForFunction(() => !document.querySelector('.field'));
    h.is(await who(h), ['', '', ''], 'the call before Use it'); await h.big('Use it'); h.is(await who(h), ['Casey Example', '99 Other Way, Sampletown', 'Water leak'], 'the call'); h.is(await h.p.evaluate(() => Object.keys(RC.app.learned.places)), [], 'what typing taught it');
  },
  async 'a screen it doesn’t know'(h, o) {
    await at(h); await pick(h, o.png('bare')); h.is(await boxes(h), ['', '', '', false], 'what it read'); await h.has('Tap the right line for the name', 'Test Customer', '123 Sample St, Sampletown'); h.is(await h.p.locator('.foot .big').evaluate(b => b.classList.contains('dim')), true, 'Use it being off'); await o.pic('a screen it doesn’t know');
    await h.tap('Test Customer'); await box(h, 'addr').tap(); await h.has('Tap the right line for the address'); await h.tap('123 Sample St, Sampletown'); await h.tap('No cooling'); await h.big('Use it'); h.is(await who(h), ['Test Customer', '123 Sample St, Sampletown', 'No cooling'], 'the call');
    // a line without a label near it has no place to learn
    h.is(await h.p.evaluate(() => JSON.stringify(RC.app.learned.places)), '{}', 'what it learned');
  },
  async 'a capital I'(h, o) {
    await at(h); await pick(h, o.png('ian')); h.is((await boxes(h))[0], 'Ian Sample', 'the name'); await o.pic('a capital I'); await box(h, 'name').tap(); h.is((await on(h))[0], 'Ian Sample', 'its line'); await h.big('Use it'); h.is((await who(h))[0], 'Ian Sample', 'the name on the call');
    // the same when the line is picked by hand
    await h.p.evaluate(() => { const A = RC.app; A.call = RC.call.fresh(); A.now = A.blank(); A.change(() => {}); RC.nav.swap('#/call'); }); await at(h); await pick(h, o.png('third')); await h.tap('Paula Iacono'); h.is((await boxes(h))[0], 'Paula Iacono', 'the name picked by hand');
    // words that were pasted are right as they are
    await h.tap('Back'); await h.page('#/customer'); await clip(h, { text: 'New job\nlola sample test\n9 Test Ct' }); await h.tap('Paste it'); await h.p.waitForFunction(() => location.hash === '#/screenshot'); await done(h); await h.tap('lola sample test'); h.is((await boxes(h))[0], 'lola sample test', 'a pasted name');
  },
  async 'what was there'(h, o) {
    await at(h); await h.type('who:name', 'Someone Else'); await h.type('who:addr', '1 Old Rd'); await h.tap('No heat'); await h.big('Use it'); await h.tap('Someone Else'); await h.page('#/customer'); await pick(h, o.png('cooling')); await h.has('was Someone Else', 'was 1 Old Rd', 'was No heat'); await o.pic('was');
    h.is(await who(h), ['Someone Else', '1 Old Rd', 'No heat'], 'the call before Use it'); await box(h, 'name').tap(); await h.p.locator('.picks .chip', { hasText: 'Someone Else' }).tap(); await h.not('was Someone Else'); await h.big('Use it'); const [n, , w] = await who(h); h.is([n, w], ['Someone Else', 'No cooling'], 'the call');
    // one that doesn't say a thing about the reason leaves it alone
    await h.tap('Someone Else'); await pick(h, o.png('quiet')); h.is((await boxes(h)).slice(2), ['No cooling', false], 'the reason'); await h.big('Use it'); h.is((await who(h)).slice(0, 3), ['Alex Sample-Test', '89 Example Cove Ct Apt 210, Test City, TX 75002', 'No cooling'], 'the call');
  },
  async 'one it can’t read'(h, o) {
    await at(h); await h.type('who:name', 'Half Typed'); await pick(h, o.png('blank')); await h.has('I can’t read this one yet', 'Another screenshot'); await o.pic('can’t read'); await h.big('Type it'); await h.page('#/customer'); h.is(await h.p.locator('[data-in="who:name"]').inputValue(), 'Half Typed', 'what was typed before');
    await pick(h, { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('not a picture at all') }); await h.has('I couldn’t open that picture'); await pick(h, o.png('cooling'), () => h.tap('Another screenshot')); h.is((await boxes(h))[0], 'Test Customer', 'the second one'); h.is(await who(h), ['', '', ''], 'the call');
  },
  async 'pasted'(h, o) {
    await at(h); await clip(h, {}); await h.tap('Paste it'); await h.p.waitForFunction(() => /There’s nothing to paste yet\. Take the screenshot, tap Copy/.test(document.body.innerText)); await clip(h, { no: true }); await h.tap('Paste it'); await h.p.waitForFunction(() => /Nothing was pasted/.test(document.body.innerText)); await o.pic('nothing pasted');
    await clip(h, { png: o.png('cooling').buffer.toString('base64') }); await h.tap('Paste it'); await h.p.waitForFunction(() => location.hash === '#/screenshot'); await done(h); h.is((await boxes(h))[0], 'Test Customer', 'the picture that was pasted'); await h.tap('Back'); await h.page('#/customer'); await h.not('Nothing was pasted');
    // words, off a message
    await clip(h, { text: 'New job for you\nPat Example\n456 Test Ave, Sampletown\nwater under the furnace' }); await h.tap('Paste it'); await h.p.waitForFunction(() => location.hash === '#/screenshot'); await done(h); await h.has('Read from what you pasted. Check it.'); await h.tap('Pat Example'); await box(h, 'addr').tap(); await h.tap('456 Test Ave, Sampletown'); await h.tap('Something else'); await h.tap('water under the furnace'); await o.pic('pasted words'); await h.big('Use it'); h.is(await who(h), ['Pat Example', '456 Test Ave, Sampletown', 'water under the furnace'], 'the call');
    // the keyboard's own paste, outside a box and in one
    await h.tap('Pat Example'); const keys = (inBox, text) => h.p.evaluate(([inBox, text]) => { const d = new DataTransfer(); d.setData('text/plain', text); const e = new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }); (inBox ? document.querySelector('.field') : document.body).dispatchEvent(e); return e.defaultPrevented; }, [inBox, text]);
    h.is(await keys(true, 'Jamie Example'), false, 'a paste in a box being taken away from it'); await h.page('#/customer'); h.is(await keys(false, 'Jamie Example\n7 Test Ct'), true, 'a paste outside a box'); await h.page('#/screenshot');
  },
  async 'it learns the place'(h, o) {
    // twice the technician keeps only one of the two lines for the reason. The third time it does that by itself, also after the app was closed
    const again = async () => { await h.p.evaluate(() => { const A = RC.app; A.call = RC.call.fresh(); A.now = A.blank(); A.change(() => {}); RC.nav.swap('#/call'); }); await at(h); await pick(h, o.png('noise')); }, both = 'Outdoor unit makes a loud noise when it shuts off · Noise';
    for (let i = 0; i < 2; i++) { await again(); h.is((await boxes(h))[2], both, 'the reason, time ' + (i + 1)); await box(h, 'why').tap(); await h.p.locator('.picks .chip', { hasText: 'Outdoor unit' }).tap(); h.is((await boxes(h))[2], 'Noise', 'the line that was kept'); await h.big('Use it'); }
    await h.p.evaluate(() => RC.store.waiting()); await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); h.is(await h.p.evaluate(() => JSON.stringify(RC.app.learned.places.why)), JSON.stringify({ 'iss.r0': 2 }), 'what it learned'); await again(); h.is((await boxes(h)).slice(2), ['Noise', true], 'the reason, time 3');
    if (/noise|sample|jordan|test/i.test(await h.p.evaluate(() => JSON.stringify(RC.app.learned.places)))) throw new Error('it learned words of the screen');
  },
  async 'left in the middle'(h, o) {
    // back while it's still reading
    await at(h); const w = h.p.waitForEvent('filechooser'); await h.tap('From a screenshot'); await (await w).setFiles(o.png('noise')); await h.p.waitForFunction(() => location.hash === '#/screenshot'); await h.has('Reading your picture'); await o.pic('reading'); await h.p.goBack(); await h.page('#/customer'); await h.p.waitForTimeout(2500); await h.page('#/customer'); h.is([await boxes(h), await who(h)], [null, ['', '', '']], 'what it left behind');
    // closed while it was being looked over: what was read is still there to finish, and none of it is in the call
    await pick(h, o.png('cooling')); await box(h, 'addr').tap(); await h.p.evaluate(() => RC.store.waiting()); await h.p.reload(); await h.p.waitForSelector('.page'); await h.p.evaluate(() => { RC.app.guard = 0; }); await h.page('#/customer', 'The customer'); h.is(await h.p.locator('[data-in="who:name"]').inputValue(), 'Test Customer', 'the name'); h.is(await who(h), ['', '', ''], 'the call'); await h.has('From a screenshot'); await h.big('Use it'); h.is([(await who(h))[0], (await who(h))[2]], ['Test Customer', 'No cooling'], 'the call afterwards');
  }
};

(async () => {
  const s = await serve(), b = await chromium.launch(), drawn = {}; for (const size of ['phone', 'ipad']) for (const k in JOBS) drawn[size + k] = await job(b, JOBS[k], size);
  const bad = await run(STORIES, async (size, name, n) => { const h = await open(b, s.url, size, { wait: 15000 }); size.png = k => png(drawn[n.toLowerCase() + k]); let i = 0; size.pic = async t => { if (!KEEP) return; await h.p.waitForTimeout(700); fs.mkdirSync(KEEP, { recursive: true }); await h.p.screenshot({ path: path.join(KEEP, `${n}-customer-${name}-${++i}-${t}.png`.replace(/[’\s]/g, '-')) }); }; return h; }, { only: process.argv[2], many: 4 });
  await b.close(); await s.stop(); console.log(bad ? bad + ' of them went wrong.' : 'Nothing wrong.'); process.exit(bad ? 1 : 0);
})();
