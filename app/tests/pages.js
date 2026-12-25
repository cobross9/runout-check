// Opens every page at the phone's and the iPad's size with made-up calls, and checks that nothing is cut off, covered, wider than the
// screen, squeezed to a sliver, too small to tap (44 by 44), or a tap that leads nowhere. For Claude's checks only; no part of the app. Needs Playwright.
//   node app/tests/pages.js [phone|ipad|ipadtouch|small|tall|sideways|standing|half|typing|ipadtyping]     the sizes to look at; none = phone and iPad
//   PICTURES=<folder outside the repo> node app/tests/pages.js   also keeps a picture of every page
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { serve } = require('./serve');
const SIZES = { phone: [384, 638, true], ipad: [1376, 893], ipadtouch: [1376, 893, true], small: [360, 560, true], tall: [430, 780, true], sideways: [832, 304, true], standing: [1032, 1237], half: [688, 893],
  // with the on-screen keyboard up. Android makes the page itself shorter; on an iPad the app does (js/start.js, fit).
  typing: [384, 338, true], ipadtyping: [1376, 893] }, TYPING = { typing: 338, ipadtyping: 470 };
const KEEP = process.env.PICTURES;

// ---- made-up calls. Each page is an address, with what's on the screen while it's open.
const AC = { kind: 'ac', model: 'EL16XC1-048-230A04', serial: '5818C01234', rla: '20', lra: '110' }, HP = { kind: 'hp', model: 'EL16XP1-048-230A04', serial: '', rla: '20', lra: '110' }, FU = { kind: 'furnace', model: 'ML180UH090P48C', serial: '' }, AH = { kind: 'ah', model: 'CBA25UHV-048', serial: '' }, COIL = { kind: 'coil', model: 'CX35-48C-6F', serial: '' };
const FULL = { units: { out: AC, in: FU, coil: COIL }, did: { cap: 1, cool: 1, comp: 1, split: 1, air: 1 }, v: { capRated: '45', capMeasured: '41.5', suction: '118', head: '332', suctionLine: '51', liquidLine: '92', outdoor: '85', meter: 'txv', amps: '16', startAmps: '104', returnAir: '77', wetBulb: '65', supplyAir: '58', supplyWet: '55', supply: '.38', ret: '.42', filter: '.15' } };
const marks = (...list) => Object.fromEntries(list.map(p => [p, 'Needs attention']));
const LONG = { name: 'Alexandria Montgomery-Featherstonehaugh', addr: '12345 North Sampleville Boulevard, Building 4, Unit 210', why: 'Upstairs never gets cool after 3 pm and the fan is loud' };

// runs inside the page: hands back what's wrong with what's on the screen
const look = () => {
  const bad = [], W = innerWidth, H = innerHeight, layer = document.querySelector('.card') || document.querySelector('.page'), TAP = '[data-go],[data-act],input,textarea,[role=slider]', name = el => `"${(el.getAttribute('aria-label') || el.innerText || el.dataset.in || el.className || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const scrollers = [...document.querySelectorAll('.words, .card-in, .compare, .wide-table, .things.long, .strip')], tops = scrollers.map(e => [e, e.scrollTop, e.scrollLeft]);
  for (const e of scrollers) if (e.scrollWidth > e.clientWidth + 1 && !e.matches('.wide-table, .strip')) bad.push(`.${e.className} is ${e.scrollWidth - e.clientWidth} too wide`);
  if (document.documentElement.scrollWidth > W) bad.push('the page is wider than the screen');
  // every tap leads to a page that exists or does something, and what's typed goes somewhere
  for (const el of document.querySelectorAll('[data-go],[data-act],[data-in]')) {
    const { go, act, in: field } = el.dataset;
    if (go && !RC.pages[go.split('/')[1]] || act && typeof RC.acts[act.split(':')[0]] !== 'function' || field && typeof RC.inputs[field.split(':')[0]] !== 'function') bad.push(`${name(el)} leads nowhere: ${go || act || field}`);
  }
  for (const el of layer.querySelectorAll(TAP)) {
    if (!el.getClientRects().length) continue; // not on this size
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect(), hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h.closest(TAP) === el || h.closest('label') && h.closest('label').contains(el)); };
    // the middle, or any other spot of it: a big area may have a smaller button standing on it
    let cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (!hit(cx, cy)) { cy = r.bottom - 23; if (!hit(cx, cy)) { bad.push(`${name(el)} is covered`); continue; } }
    let a = 0, b = 0, c = 0, d = 0;
    while (a < 60 && hit(cx - a - 1, cy)) a++; while (b < 60 && hit(cx + b + 1, cy)) b++; while (c < 60 && hit(cx, cy - c - 1)) c++; while (d < 60 && hit(cx, cy + d + 1)) d++;
    if (a + b + 1 < 43.5 || c + d + 1 < 43.5) bad.push(`${name(el)} is only ${a + b + 1} by ${c + d + 1}`);
  }
  for (const [e, t, l] of tops) { e.scrollTop = t; e.scrollLeft = l; }
  const big = layer.querySelector('.foot > .big'); if (big) { const r = big.getBoundingClientRect(); if (r.bottom > H + .5 || r.top < 0 || r.right > W + .5) bad.push('the big button is off the screen'); if (big.scrollWidth > big.clientWidth + 1) bad.push('the big button cuts its words'); }
  // words: cut off by their own box, past the edge of the screen, or lying on other words
  const seen = [], walk = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement, st = getComputedStyle(el); if (st.visibility === 'hidden' || el.closest('textarea')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 1 || r.bottom <= 0 || r.top >= H) continue;
      const b = { left: 0, right: W, top: 0, bottom: H }; for (let e = el; (e = e.parentElement.closest('.words, .card-in, .wide-table, .compare, .things, .foot, .top, .picture')); ) { const q = e.getBoundingClientRect(); b.left = Math.max(b.left, q.left); b.right = Math.min(b.right, q.right); b.top = Math.max(b.top, q.top); b.bottom = Math.min(b.bottom, q.bottom); }
      if (!el.closest('.wide-table') && (r.left < b.left - 1 || r.right > b.right + 1)) { if (!el.closest('.fact')) bad.push(`"${n.nodeValue.trim().slice(0, 40)}" runs past its edge`); }
      if (r.top < b.top - 1 || r.bottom > b.bottom + 1) continue; // scrolled away for now
      seen.push({ n, r, t: n.nodeValue.trim().slice(0, 30) });
    }
    if (/hidden|clip/.test(st.overflowX) && el.scrollWidth > el.clientWidth + 1 && !el.closest('.fact')) bad.push(`"${n.nodeValue.trim().slice(0, 40)}" is cut off`);
  }
  const stuck = el => el.closest('.item, .table-title');
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const x = seen[i], y = seen[j]; if (x.n === y.n || stuck(x.n.parentElement) !== stuck(y.n.parentElement)) continue;
    const w = Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left), h = Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top);
    if (w > 2 && h > 6) bad.push(`"${x.t}" lies on "${y.t}"`);
  }
  // pictures squeezed to a sliver: how tall and wide each one is really drawn inside its box
  const drawn = [...layer.querySelectorAll('.picture img, .band img, .slider img')].map(e => { const r = e.getBoundingClientRect(), k = e.naturalWidth ? Math.min(r.width / e.naturalWidth, r.height / e.naturalHeight) : 0; return [e.src.split('/').pop(), e.naturalWidth * k, e.naturalHeight * k, !!e.closest('.one, .still, .slider')]; });
  for (const [n, w, h, alone] of drawn) if (w && Math.max(w, h) < (alone ? 80 : 30)) bad.push(`the picture ${n} is only ${Math.round(w)} by ${Math.round(h)}`);
  const goes = scrollers.filter(e => e.matches('.words, .card-in, .compare') && e.scrollHeight > e.clientHeight + 1).map(e => e.scrollHeight - e.clientHeight);
  if (!document.fonts.check('600 20px Lexend')) bad.push('the font isn’t there');
  return { bad: [...new Set(bad)], scrolls: Math.max(0, ...goes) };
};

// the same for each field on the page, with the keyboard up: the field and the big button are both in sight, and neither covers the other
const type = high => {
  const root = document.getElementById('app'), bad = [], layer = document.querySelector('.card') || document.querySelector('.page'), fields = [...layer.querySelectorAll('.field')], before = [root.style.height, root.style.top];
  if (high < innerHeight) { root.style.height = high + 'px'; root.style.top = '0px'; }
  for (const f of fields) {
    f.focus(); f.scrollIntoView({ block: 'nearest' }); const r = f.getBoundingClientRect(), nm = f.getAttribute('aria-label') || f.dataset.in, big = layer.querySelector('.foot > .big'), q = big && big.getBoundingClientRect(), at = (x, y) => { const h = document.elementFromPoint(x, y); return h === f; };
    if (r.top < 0 || r.bottom > high + .5) bad.push(`${nm} isn't in sight (${r.top.toFixed(0)} to ${r.bottom.toFixed(0)} of ${high})`); else if (![r.top + 5, r.top + r.height / 2, r.bottom - 5].every(y => at(r.left + 20, y))) bad.push(`${nm} is partly covered`);
    if (q && (q.bottom > high + .5 || q.top < 0)) bad.push('the big button is off the screen'); if (q && q.top < r.bottom - .5 && q.bottom > r.top) bad.push('the big button lies on ' + nm);
  }
  const more = high < innerHeight ? [] : look().bad; [root.style.height, root.style.top] = before; return { bad: [...new Set([...bad, ...more])], fields: fields.length };
};

(async () => {
  const sizes = process.argv.slice(2).filter(x => SIZES[x]), s = await serve(), b = await chromium.launch(); let failed = 0;
  const one = async size => {
    const [width, height, isMobile] = SIZES[size], log = [], long = []; let pages = 0;
    const c = await b.newContext({ viewport: { width, height }, screen: isMobile && width > height ? { width: height + 60, height: width } : { width, height: height + 60 }, isMobile: !!isMobile, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(), errors = [];
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(s.url + 'app/'); await p.waitForSelector('.page'); await p.evaluate(() => document.fonts.ready); await p.evaluate(`window.look = ${look}; window.typeIn = ${type}`);
    // puts a call on the screen and opens an address, then maybe does one more thing (then runs in the page)
    const page = async (name, sys, go, o = {}, then = '') => {
      const got = await p.evaluate(async ([sys, go, o, then, high]) => {
        const A = RC.app; A.now = A.blank(); A.trouble = '';
        if (sys) { A.call = Object.assign(RC.call.fresh(), { name: 'Test Customer', addr: '123 Sample St', why: 'No cooling', sys: sys.map(x => Object.assign(RC.call.system(), JSON.parse(JSON.stringify(x)))) }, o); if (!sys.length) A.call.sys = [RC.call.system()]; A.change(() => {}, true); }
        if (o.trouble) A.trouble = o.trouble;
        if (RC.nav.here() !== go) RC.nav.swap(go); else A.draw();
        if (then) { await (0, eval)(`(async () => { const A = RC.app, D = RC.acts; ${then} })()`); }
        await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
        if (high) { const t = typeIn(high); return { bad: t.bad, fields: t.fields, scrolls: 0, at: RC.nav.here() }; }
        return { ...look(), at: RC.nav.here() };
      }, [sys, go, o, then, TYPING[size]]);
      if (TYPING[size] && !got.fields) return;
      pages++;
      if (got.at !== go && !then) got.bad.push('it went to ' + got.at);
      if (got.bad.length) { failed++; log.push(`  ${name} (${go}): ${got.bad.join('; ')}`); }
      if (got.scrolls) long.push(`${name} ${got.scrolls}`);
      if (KEEP) { fs.mkdirSync(KEEP, { recursive: true }); await p.screenshot({ path: path.join(KEEP, `${size}-${name.replace(/[^a-z0-9]+/gi, '-')}.png`) }); }
    };
    const none = { name: '', addr: '', why: '' };
    // ---- the call
    await page('empty call', [], '#/call', none);
    await page('empty call with one to put back', [], '#/call', none, `A.done = [{ id: 'a', at: Date.now() - 864e5, sent: false, call: { name: 'Sample Two', addr: '456 Sample Ave' } }]; A.ready = true; A.draw();`);
    await page('put a call back', null, '#/back');
    await page('put a call back, delete', null, '#/back', {}, `D.delOn();`);
    await p.evaluate(() => { RC.app.done = []; });
    await page('call, a plate', [{ units: { out: AC } }], '#/call'); await page('call, full', [FULL], '#/call'); await page('call, heat pump', [{ units: { out: HP, in: AH } }], '#/call');
    await page('call, a long name', [FULL], '#/call', LONG); await page('call, two systems', [FULL, { units: { out: AC } }], '#/call', { at: 1 }); await page('call, six systems', [FULL, FULL, FULL, FULL, FULL, FULL], '#/call');
    await page('call, a lot marked', [{ ...FULL, marks: marks('Contactor', 'Compressor', 'Igniter', 'Filter', 'Drain') }], '#/call');
    await page('customer', [], '#/customer', none); await page('customer, filled', [], '#/customer'); await page('customer, own reason', [], '#/customer', LONG);
    for (const [k, u] of [['out', AC], ['in', FU], ['coil', COIL]]) {
      await page('unit ' + k, [{ units: {} }], '#/unit/1.' + k, {}, `A.recent = [{ kind: 'ac', model: 'EL16XC1-048-230A04' }, { kind: 'furnace', model: 'ML180UH090P48C' }, { kind: 'coil', model: 'CX35-48C-6F' }]; A.draw();`); await page('unit, in ' + k, [{ units: { [k]: u } }], '#/unit/1.' + k);
      await page('plate ' + k, [{ units: {} }], '#/plate/1.' + k); await page('plate, typed ' + k, [{ units: { [k]: u } }], '#/plate/1.' + k);
    }
    await page('plate, not known', [{ units: { out: { kind: 'ac', model: 'ZZ9948A1', serial: '', rla: '', lra: '' } } }], '#/plate/1.out');
    await page('readings', [FULL], '#/readings/1'); await page('marked', [FULL], '#/marked/1');
    // ---- checking
    await page('what are you checking', [{ units: { out: HP } }], '#/check/1'); await page('what are you checking, six systems', [FULL, FULL, FULL, FULL, FULL, FULL], '#/check/2'); await page('which motor', [FULL], '#/check/1/cap');
    const asks = await p.evaluate(() => Object.keys(RC.checks.LIST).flatMap(id => { const s = { ...RC.call.system(), units: { out: { kind: 'hp', model: '' } } }, all = Object.keys(RC.checks.FIELDS); const f = new Set(); for (let i = 0; i < 40; i++) { s.v = {}; for (const k of all) if (Math.random() < .5) s.v[k] = RC.checks.FIELDS[k].choices ? RC.checks.FIELDS[k].choices[0][0] : '60'; RC.checks.flow(s, id).forEach(x => f.add(x)); } return [...f].map(x => [id, x, RC.checks.isHP(s) ? 1 : 0]); }));
    for (const [id, f] of asks) await page(`ask ${id} ${f}`, [{ units: { out: { kind: 'hp', model: 'ZZ9948A1', serial: '', rla: '', lra: '' } } }], `#/ask/1.${id}/${f}`);
    await page('ask, a long number', [{ units: { out: AC }, did: { gas: 1 }, v: { gasInput: '120000' } }], '#/ask/1.gas/gasInput'); await page('ask, talking', [FULL], '#/ask/1.cap/capRated', {}, 'D.talk();');
    await page('missing one, two systems', [FULL, { ...FULL, v: { ...FULL.v, amps: undefined, suction: undefined } }], '#/missing/2.cool/suction'); await page('changing one', [FULL], '#/fix/1.cool/suction');
    for (const g of ['out', 'fur', 'coil', 'duct', 'ret']) await page('parts ' + g, [FULL], '#/parts/1.' + g);
    for (const part of await p.evaluate(() => Object.keys(RC.words.PARTS).map(x => [RC.words.PARTS[x].in, RC.call.partSlug(x)]))) await page('part ' + part[1], [FULL], `#/part/1.${part[0]}/${part[1]}`);
    // ---- found, and every answer there is, with every page behind it
    await page('found nothing', [{ units: { out: AC } }], '#/found');
    for (const [n, list] of [[1, []], [2, ['Compressor']], [3, ['Compressor', 'Contactor']], [4, ['Compressor', 'Contactor', 'Filter']], [6, ['Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain']], [10, ['Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain', 'Blower', 'Fan motor', 'Condenser coil', 'Gas valve']]]) await page('found ' + n, [{ ...FULL, did: { ...FULL.did, air: 0 }, marks: marks(...list) }], '#/found');
    await page('a marked compressor', [{ ...FULL, marks: marks('Compressor') }], '#/about/1.compressor'); await page('a marked compressor, numbers', [{ ...FULL, marks: marks('Compressor') }], '#/about/1.compressor/numbers');
    await page('found on two systems', [FULL, { ...FULL, marks: marks('Compressor', 'Contactor') }], '#/found');
    const kinds = await p.evaluate(() => {
      const R = n => Math.random() * n, C = RC.checks, got = {}, hp = { kind: 'hp', model: 'EL16XP1-048-230A04', serial: '', rla: '20', lra: '110' }, range = { suction: [60, 190], head: [180, 520], outdoor: [70, 110], suctionLine: [30, 90], liquidLine: [70, 120], returnAir: [68, 88], wetBulb: [55, 75], supplyAir: [45, 90], supplyWet: [44, 70], rla: [15, 25], amps: [6, 30], lra: [90, 130], startAmps: [60, 130], supply: [.02, .6], ret: [.05, .6], filter: [.05, .4], coil: [.05, .5], gasSeconds: [25, 60], gasReturn: [65, 72], gasSupply: [90, 150], heatSuction: [40, 120], heatHead: [250, 420], heatOutdoor: [10, 60], heatReturn: [65, 75], zoneSet: [.4, .7], zoneSupply: [.05, .7], zoneReturn: [.05, .4], zoneAir: [40, 60] };
      for (let i = 0; i < 5000; i++) for (const id of Object.keys(C.LIST)) {
        const s = RC.call.system(); s.units.out = hp; s.did[id] = 1;
        for (const f in range) if (Math.random() < .9) s.v[f] = (range[f][0] + R(range[f][1] - range[f][0])).toFixed(range[f][1] < 2 ? 2 : 0);
        Object.assign(s.v, { gasInput: '90000', gasDial: '1', riseFrom: '40', riseTo: '70', zoneExtra: ['bypass', 'dump', 'none'][Math.floor(R(3))], meter: Math.random() < .5 ? 'txv' : 'piston' });
        for (const c of Object.keys(C.CAPS)) { s.v[c + 'Rated'] = '45'; if (Math.random() < .9) s.v[c + 'Measured'] = (30 + R(22)).toFixed(1); }
        const a = RC.answers.get(s, id), k = id + ' ' + a.kind + ' ' + (a.id || a.name); if (!got[k]) got[k] = { id, kind: a.kind, sys: s };
      }
      return Object.entries(got);
    });
    for (const [k, { id, kind, sys }] of kinds) {
      const at = '#/about/1.' + id, x = kind === 'fault' || kind === 'check';
      await page(k, [sys], at); if (!(id === 'heat')) await page(k + ', numbers', [sys], at + '/numbers');
      if (x) await page(k + ', change', [sys], at + '/change');
      if (kind === 'fault') { await page(k + ', recommend', [sys], at + '/recommend'); await page(k + ', show', [sys], '#/show/1.' + id, {}, `for (const o of A.call.os) for (const l of o.it) l.p = '1285'; A.draw();`); }
    }
    const mine = then => `const was = A.learned; A.learned = { ...was, words: { weakcap: { name: 'Capacitor is tired', reads: 'It’s wearing out.' } }, rec: { weakcap: 'New capacitor' } }; A.change(() => {}, true); ${then} A.draw(); A.learned = was;`;
    await page('in its own words', [FULL], '#/about/1.cap', {}, mine('')); await page('in its own words, two systems, many problems', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter') }, { ...FULL, marks: marks('Compressor') }], '#/about/2.cap', {}, mine('')); await page('in its own words, change', [FULL], '#/about/1.cap/change', {}, mine(''));
    await page('say it my way', [FULL], '#/about/1.cap/words'); await page('own recommendation', [FULL], '#/about/1.cap/own');
    // ---- the options
    const priced = `for (const o of A.call.os) for (const l of o.it) l.p = '12850';`, more = n => `${priced} while (A.call.os.length < ${n}) { A.now.foc = 'o2'; D.another(); }`;
    await page('options', [FULL], '#/options'); await page('options with prices', [FULL], '#/options', {}, priced + 'A.draw();'); await page('options, two systems', [FULL, FULL], '#/options'); await page('options, a lot', [{ ...FULL, marks: marks('Compressor', 'Contactor', 'Filter', 'Igniter', 'Drain', 'Blower') }], '#/options');
    for (const n of [4, 6]) { await page(n + ' options', [FULL], '#/options', {}, more(n) + 'A.draw();'); await page(n + ' options, edit', [FULL], '#/options/edit', {}, more(n) + 'A.draw();'); }
    await page('options, edit', [FULL], '#/options/edit'); await page('options, edit, empty', [{ units: { out: AC } }], '#/options/edit'); await page('one line', [FULL], '#/line/o3/0', {}, priced + 'A.draw();'); await page('one line, its words', [FULL], '#/line/o3/0/words'); await page('how it works', [FULL], '#/line/o3/0', {}, 'D.film();'); await page('another option picked', [FULL], '#/options', {}, `${priced} D.choose('o3');`);
    // ---- the small windows, and the pages after a call
    await page('window, price', [FULL], '#/options', {}, `D.price('o2', 0);`); await page('window, add', [FULL], '#/options/edit', {}, 'D.add();'); await page('window, finish', [FULL], '#/options', {}, 'D.finish();');
    await page('window, pressure chart', [FULL], '#/check/1', {}, `D.pt(1); D.ptRef('454');`); await page('window, say them', [FULL], '#/ask/1.cool/suction', {}, `D.sayAll(); RC.inputs.sayAll('suction 120 head 335 outdoor 90 suction line 52 liquid line 93 return 78 wet bulb 66');`); await page('window, say them, empty', [FULL], '#/ask/1.air/supply', {}, 'D.sayAll();');
    await page('the next house', [], '#/next', none, 'A.now.learnt = 3; A.learned.price["New capacitor"] = "285"; A.draw();');
    await page('window, what it learned', [], '#/next', none, `Object.assign(A.learned, { words: { weakcap: { name: 'Capacitor is tired', reads: 'x' } }, rec: { weakcap: 'New capacitor' }, last: { 'first:airflow': { id: 'dirtycoil' } }, own: { weakcap: ['A new capacitor and a new contactor'] }, price: { 'New capacitor': '285' } }); D.learned();`);
    await page('out of room', [FULL], '#/full', { trouble: 'full' });
    if (errors.length) { failed++; log.push('  errors: ' + [...new Set(errors)].slice(0, 5).join(' | ')); }
    await c.close();
    console.log(`${size}, ${width} by ${height}: ${pages} pages, ${log.length ? log.length + ' with something wrong' : 'nothing wrong'}`); if (log.length) console.log(log.join('\n'));
    if (long.length) console.log(`  longer than the screen, so they scroll: ${long.join(', ')}`);
  };
  try { await Promise.all((sizes.length ? sizes : ['phone', 'ipad']).map(one)); } finally { await b.close(); await s.stop(); }
  process.exitCode = failed ? 1 : 0;
})();
