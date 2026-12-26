// Types into every field letter by letter, the way a phone's keyboard does (a word that keeps changing until it's done) and the way a
// plain keyboard does, then rubs it out again. The field has to stay the same one with its cursor, and hold exactly what was typed.
// For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/typing.js
const { chromium } = require('playwright'), { serve } = require('./serve');
const PHONE = { viewport: { width: 384, height: 638 }, isMobile: true, hasTouch: true }, IPAD = { viewport: { width: 1376, height: 893 }, isMobile: true, hasTouch: true };
const MODELS = ['el16xc1-048-230a04', 'ML180UH090P48C', 'CBA25UHV-048', '24acc636a003', 'CX35-48C-6F', 'zz1 what'], AC = { kind: 'ac', model: 'EL16XC1-048', serial: '5818C01234', rla: '20', lra: '110' };
const FULL = { units: { out: AC }, did: { cap: 1, air: 1, cool: 1 }, v: { capRated: '45', capMeasured: '41.5' } };
// a box of what was read off a screenshot, or here off pasted words, once it's typed in
const boxed = f => `const e = new ClipboardEvent('paste', { clipboardData: new DataTransfer(), bubbles: true }); e.clipboardData.setData('text/plain', 'Test Customer\\n123 Sample St, Sampletown\\nNo cooling, upstairs'); document.body.dispatchEvent(e); ${f === 'why' ? 'RC.acts.whyOwn(); RC.acts.shotLine(2); ' : ''}if (RC.app.now.shot && document.querySelector('.p-screenshot')) { RC.acts.shotBox('${f}'); if (!document.querySelector('.field')) RC.acts.shotBox('${f}'); }`;
// a page, what to do once it's open, and what to type in each field
const PAGES = [
  ['#/customer', '', ['Test Customer', '123 Sample St, Unit 4']], ['#/customer', `RC.acts.whyOwn()`, ['Test', '1 St', 'It’s loud at night']],
  ['#/customer', boxed('name'), ['Casey Example-Test']], ['#/customer', boxed('addr'), ['99 Other Way, Unit 4, Sampletown']], ['#/customer', boxed('why'), ['It’s loud at night & it drips']],
  ...['out', 'in', 'coil'].flatMap(p => MODELS.map(m => ['#/plate/1.' + p, `RC.app.now.plate = null; delete RC.app.call.sys[0].units.${p}; RC.app.draw()`, [m, '5818c01234', '20.1', '110']])),
  ['#/plate/1.out', '', ['EL16XP1-048']], ['#/about/1.cap/words', '', ['Capacitor is "tired" <i>', 'Two lines & more']], ['#/about/1.cap/own', '', ['new can | 45/5']], ['#/line/o3/0/words', '', ['What it is here', 'What we found here']],
  ['#/ask/1.cap/capRated', 'RC.acts.talk()', ['forty five point five']], ['#/ask/1.cool/suction', 'RC.acts.sayAll()', ['suction 118 head 332.5 outdoor eighty five']]
];
(async () => {
  const s = await serve(), b = await chromium.launch(); let bad = 0, n = 0;
  const jobs = [['phone', PHONE], ['iPad', IPAD]].flatMap(([size, o]) => ['a phone’s keyboard', 'a plain keyboard'].map(way => async () => {
    const c = await b.newContext({ ...o, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(), cdp = await c.newCDPSession(p), errors = []; p.on('pageerror', e => errors.push(String(e))); await p.goto(s.url + 'app/'); await p.waitForSelector('.page');
    for (const [at, first, texts] of PAGES) {
      await p.evaluate(([at, first, sys]) => { const A = RC.app; A.now = A.blank(); A.call = Object.assign(RC.call.fresh(), { sys: [Object.assign(RC.call.system(), JSON.parse(JSON.stringify(sys)))] }); A.change(() => {}, true); RC.nav.swap(at); if (RC.nav.here() !== at) throw new Error('went to ' + RC.nav.here()); if (first) (0, eval)(first); }, [at, first, FULL]);
      for (const [i, text] of texts.entries()) {
        const f = p.locator((await p.locator('.card').count() ? '.card ' : '.page ') + '.field').nth(i); if (!await f.count()) { if (/^#\/plate/.test(at)) continue; throw new Error(`${at} has no field ${i + 1}`); } // a unit that isn't outside has no RLA
        n++; const name = `${size}, ${way}, ${at}, ${await f.getAttribute('data-in')}`, look = () => p.evaluate(() => { const e = document.activeElement; return { mine: e === window.mine, value: e.value, cursor: e.selectionStart }; });
        await f.evaluate(e => { e.focus(); e.select(); window.mine = e; }); let was = ''; const wrong = async (want, when) => { const g = await look(); if (!g.mine || g.value !== want || g.cursor !== want.length) { bad++; console.log(`WRONG  ${name}: ${when} ${JSON.stringify(want)} the field ${g.mine ? `holds ${JSON.stringify(g.value)}, cursor at ${g.cursor}` : 'was gone'}`); return true; } return false; };
        const words = text.split(/(?<= )/); let stop = false; if (way === 'a plain keyboard') await p.keyboard.press('Backspace'); else await cdp.send('Input.insertText', { text: '' });
        for (const w of words) { for (let k = 1; k <= w.length && !stop; k++) { if (way === 'a plain keyboard') await p.keyboard.type(w[k - 1]); else await cdp.send('Input.imeSetComposition', { text: w.slice(0, k), selectionStart: k, selectionEnd: k }); stop = await wrong(was + w.slice(0, k), 'after'); } if (stop) break; if (way !== 'a plain keyboard') { await cdp.send('Input.insertText', { text: w }); stop = await wrong(was + w, 'at the end of the word in'); } was += w; }
        for (let k = was.length - 1; k >= 0 && !stop; k--) { await p.keyboard.press('Backspace'); stop = await wrong(was.slice(0, k), 'rubbed out to'); }
      }
    }
    if (errors.length) { bad++; console.log(`WRONG  ${size}, ${way}: ${[...new Set(errors)].join(' ')}`); } await c.close();
  }));
  await Promise.all(jobs.map(j => j())); console.log(bad ? bad + ' wrong' : `${n} fields typed in letter by letter, nothing wrong.`); await b.close(); await s.stop(); process.exitCode = bad ? 1 : 0;
})();
