// What the readings say, in the app's own words.
// The rules in js/rules/ decide, with the live app's names and lines. This file gives every answer its name on the page, the sentence
// under it, and what could be found when it's only a check. RC.answers.get(system, check) hands back:
//   kind   fault (a problem), check (check first), ok (green check), note (a number, not judged), wait (needs a number)
//   id     the problem it is (a fault), or the check-first it is, in FIRST below
//   name, why, more   the title, the line under it, one more line
//   say    the one number that tells the most, in a sentence
//   look   the live app's own lines for what to look at        finds  what could be found, for a check
//   rows   the numbers, worked out        notes  what it leaned on because it was skipped
//   ask    a check: the question that was left blank and could change the answer ('press.fuel')
//   again  a check: the numbers have to be read again first
//   leans  a fine answer: what it leans on because it was left blank, for its own page
//
// SURE. A fault comes up as a problem right away, so it has to be sure: the reading proves it on every unit and in every way of reading it,
// and nothing that was left blank could change it. When it isn't, it's a check. That's stricter than the live app, on purpose (the owner's
// orders of 27 December 2026, in app/CLAUDE.md). The rules in js/rules/ still say what the live app says.
(RC => {
  const C = RC.checks, has = C.has, val = C.val, get = C.get;
  const minus = t => t.replace(/^-/, '−'), n0 = x => minus(String(Math.round(x) || 0)), n1 = x => minus(String(Math.round(x * 10) / 10 || 0)), n2 = x => x.toFixed(2), group = x => Math.round(x).toLocaleString('en-US');
  const nice = t => t.replace(/'/g, '’').replace(/(\d)–(\d)/g, '$1 to $2');

  // The names of a check-first, what could be found, and the part it's about
  const FIRST = {
    lowcharge: { name: 'Check for a low charge', part: 'Refrigerant', finds: ['low', 'leakcoil', 'block'] },
    restriction: { name: 'Check for a restriction', part: 'Metering device', finds: ['drier', 'txvshut', 'block', 'low'] },
    compressor: { name: 'Check the compressor', part: 'Compressor', finds: ['pump', 'lowstage', 'revvalve'] },
    airflow: { name: 'Check the airflow', part: 'Filter', finds: ['plugged', 'dirtycoil', 'slowblower'] },
    highsh: { name: 'Check why superheat is high', part: 'Refrigerant', finds: ['low', 'block', 'hotline'] },
    lowsh: { name: 'Check why superheat is low', part: 'Filter', finds: ['plugged', 'dirtycoil', 'slowblower', 'txvopen', 'over'] },
    lowsc: { name: 'Check why subcooling is low', part: 'Refrigerant', finds: ['low', 'leakcoil'] },
    highsc: { name: 'Check why subcooling is high', part: 'Refrigerant', finds: ['over', 'drier'] },
    charge: { name: 'Check the charge', part: 'Refrigerant', finds: ['over', 'txvopen', 'mixed'] },
    headhigh: { name: 'Check why head pressure is high', part: 'Condenser coil', finds: ['hot', 'weakfan', 'over', 'mixed'] },
    amps: { name: 'Check why the amps are high', part: 'Compressor', finds: ['volts', 'hot', 'failing'] },
    mixed: { name: 'The numbers don’t agree yet', part: 'Refrigerant', finds: [] },
    cooling: { name: 'Check why it isn’t cooling', part: 'Refrigerant', finds: ['low', 'atticair', 'pump'] },
    static: { name: 'Check why static is high', part: 'Return duct', finds: ['plugged', 'dirtycoil', 'tightret', 'tightsup'] },
    weaksupply: { name: 'Check why the supply is low', part: 'Return duct', finds: ['tightret', 'plugged', 'dirtycoil'] },
    speed: { name: 'Check the blower speed', part: 'Blower', finds: ['slowblower', 'atticair', 'nosupply'] },
    filter: { name: 'Check the filter', part: 'Filter', finds: ['plugged'] },
    coil: { name: 'Check the evaporator coil', part: 'Evaporator coil', finds: ['dirtycoil'] },
    bypass: { name: 'Check the bypass', part: 'Supply plenum', finds: ['zone'] },
    zonepanel: { name: 'Check the zone panel', part: 'Supply plenum', finds: ['zone'] },
    gaslow: { name: 'Check the gas pressure', part: 'Gas valve', finds: ['gaslow'] },
    gashigh: { name: 'Check the gas pressure', part: 'Gas valve', finds: ['gashigh'] },
    inlet: { name: 'Check the gas pressure', part: 'Gas valve', finds: ['gasover'] },
    lowfire: { name: 'Is it on low fire?', part: 'Gas valve', finds: ['gaslow'] },
    lowrise: { name: 'Check why the rise is low', part: 'Gas valve', finds: ['gaslow'] },
    flamelow: { name: 'Flame signal is low', part: 'Flame sensor', finds: ['flame'] },
    ignoff: { name: 'Igniter reads off', part: 'Igniter', finds: ['igniter'] },
    steps: { name: 'Are all the strips on?', part: 'Heat strips', finds: ['strips'] },
    kit: { name: 'The numbers don’t agree yet', part: 'Heat strips', finds: [] }
  };
  const fault = (id, x) => ({ kind: 'fault', id, name: RC.words.PROBLEMS[id].name, ...x });
  const first = (id, x) => ({ kind: 'check', id, name: FIRST[id].name, finds: FIRST[id].finds, ...x });
  const wait = (name, why) => ({ kind: 'wait', name, why, more: 'Add the readings you skipped to get an answer.' });

  // ---- what was left blank, skipped or not asked yet. Every value it could well have is tried, and when the answer comes out different, the
  // answer leans on it. Then a problem isn't sure, and a fine answer says what it was counted as
  const SPECK = 1e-9, BLANK = { fuel: 'natural gas or propane', gasDial: 'which dial you timed', inlet: 'the inlet pressure', meter: 'TXV or piston', suctionLine: 'the suction line temp', liquidLine: 'the liquid line temp',
    returnAir: 'the return air temp', wetBulb: 'the return wet bulb', amps: 'the running amps', rla: 'the nameplate RLA', filter: 'the filter’s pressure drop', coil: 'the coil’s pressure drop', zoneAir: 'the supply air temp' };
  const cap1 = t => t[0].toUpperCase() + t.slice(1), field = q => q.split('.')[1], steps = (from, to, by, make) => { const all = []; for (let x = from; x <= to + SPECK; x += by) all.push(make(Math.round(x * 100) / 100)); return all; };
  const skipped = (s, q) => !!s.skip[q] || field(q) === 'fuel' && ['press', 'gas'].some(id => s.skip[id + '.fuel']); // natural gas or propane is asked once
  // so: what it means for the answer
  const isBlank = (s, q, so) => { const x = BLANK[field(q)]; return (skipped(s, q) ? 'You skipped ' + x : cap1(x) + (C.FIELDS[field(q)].choices ? ' hasn’t been said' : ' isn’t in yet')) + so; };
  const could = (s, q) => isBlank(s, q, ', and that could change this.'), because = (s, q) => skipped(s, q) ? 'because you skipped it.' : C.FIELDS[field(q)].choices ? 'because it hasn’t been said.' : 'because it isn’t in yet.';
  // verdict: what the numbers in o come to, as text. blanks: [question, what to try for it], in the order they're asked. Hands back the
  // questions the answer leans on
  const tried = new Map();
  const leaning = (id, verdict, o, blanks) => {
    const key = id + JSON.stringify([o, blanks.map(b => b[0])]); if (tried.has(key)) return tried.get(key);
    const now = verdict(o), list = blanks.filter(([, tries]) => tries().some(t => verdict({ ...o, ...t }) !== now)).map(b => b[0]);
    if (tried.size > 400) tried.clear(); tried.set(key, list); return list;
  };

  // ---- cooling pressures
  const LABEL = { superheat: 'Superheat', subcooling: 'Subcooling', coil: 'Coil temperature', returnOverCoil: 'Return air over the coil', condensing: 'Condensing over outdoor', lift: 'Lift', amps: 'Compressor amps' };
  const FAULT = { 'Low charge': 'low', 'Restriction': 'block', 'Compressor is not doing full work': 'pump', 'Condenser not rejecting heat': 'hot', 'Overcharge or non-condensables': 'overair' };
  const CHECK = { 'Low charge': 'lowcharge', 'Restriction': 'restriction', 'Compressor is not doing full work': 'compressor', 'Condenser not rejecting heat': 'headhigh', 'Overcharge or non-condensables': 'headhigh',
    'Low airflow across the coil': 'airflow', 'Superheat is high': 'highsh', 'Superheat is low': 'lowsh',
    'Subcooling is low': 'lowsc', 'Subcooling is high': 'highsc', 'Overcharged or TXV flooding': 'charge', 'Overcharged': 'charge', 'Compressor running hot or high amps': 'amps', 'Mixed pattern': 'mixed' };
  const HIGH_AMPS = 'Compressor running hot or high amps';
  // the number that tells the most about an answer, best one first
  const TELLS = { hot: ['condensing'], overair: ['condensing', 'subcooling'], headhigh: ['condensing', 'subcooling'], pump: ['lift', 'amps', 'superheat'], compressor: ['lift', 'amps', 'superheat'], lowsc: ['subcooling'], highsc: ['subcooling'] };

  const should = (n, piston) => n.id === 'superheat' && n.from == null ? 'no target, too dry or hot'
    : n.id === 'subcooling' && piston ? '8 to 14 on a TXV'
    : n.to == null ? n.from + ' or more' : n0(n.from) + ' to ' + n0(n.to) + (n.id === 'amps' ? ' %' : '');
  const inWords = (n, piston) => {
    const at = LABEL[n.id] + (n.id === 'amps' ? ' are at ' : ' is ') + n0(n.value) + (n.id === 'amps' ? ' %' : ' °F');
    if (n.id === 'superheat' && n.from == null || n.id === 'subcooling' && piston) return at + '.';
    return at + ', and ' + (n.id === 'amps' ? 'they' : 'it') + ' should be ' + (n.to == null ? n.from + ' or more' : 'between ' + n0(n.from) + ' and ' + n0(n.to)) + '.';
  };
  const whyPressures = (card, id, r, read) => {
    const o = r.off, off = f => r.numbers.some(n => n.id === f), sh = off('superheat');
    switch (id) {
      case 'low': case 'lowcharge':
        return o.scLo ? 'High superheat with low subcooling. The coil isn’t getting enough.' : o.loS ? 'Low suction with high superheat. The coil isn’t getting enough.' : 'High superheat. The coil isn’t getting enough.';
      case 'block': case 'restriction': return 'High superheat, but there is plenty of liquid behind it.';
      case 'pump': case 'compressor':
        return o.far ? 'High suction with low head.' : o.apLo ? 'The pressures are close, but the amps are low for them.' : 'The pressures are close, but superheat and subcooling are both high for them.';
      case 'hot': case 'overair': case 'headhigh': return 'Head pressure is too high for how hot it is outside' + (id === 'overair' || o.scHi ? ', and subcooling is high too.' : '.');
      case 'airflow':
        return sh ? 'The coil is cold and superheat is low' + (o.scHi ? '. Subcooling is high too, so it could also be too much refrigerant.' : ', so it isn’t picking up heat.')
          : 'The coil is too cold' + (o.scHi ? '. Subcooling is high too, so it could also be too much refrigerant.' : ', so it may not be getting enough air.');
      case 'highsh': return off('subcooling') ? 'Superheat is high, but subcooling is fine. A long or hot suction line can do this on a good system.' : 'It takes subcooling to tell a low charge from a restriction.';
      case 'lowsh': return 'More refrigerant is reaching the coil than the air across it can boil off.';
      case 'lowsc': return 'Compare it with the subcooling number on the unit first. Well under it usually means a low charge.';
      case 'highsc': return 'Compare it with the subcooling number on the unit first. ' + (o.loS ? 'With low suction too, look at the airflow and the filter drier before taking any out.' : 'Well over it usually means too much refrigerant.');
      case 'charge': return 'Low superheat with high subcooling.';
      // a condenser can't be cooler than the air it gives its heat to, so one of these two numbers is wrong
      case 'mixed': return Math.round(r.numbers.find(n => n.id === 'condensing').value) > 0 ? 'The pressures are off, but superheat and subcooling don’t point one way yet.'
        : 'With ' + n0(read.head) + ' psi of head, it can’t be ' + n0(read.outdoor) + ' °F outside. One of those two is off.';
    }
    return nice(card.why);
  };
  // Readings that can't be right, and a day that's too cold to go by them. With one of these nothing about the refrigerant is sure, and the
  // live app's own line for it is the first thing to look at. It has a line for a liquid line more than 2 °F colder than the air outside:
  // here any colder counts
  const RUN_IT = 'Run it at full speed, then read again';
  const doubts = (r, o) => {
    const at = id => { const n = r.numbers.find(n => n.id === id); return n ? +n.value.toFixed(0) : 0; };
    return [at('superheat') < 0 && 'Superheat below 0 can’t be right: check the clamp, the gauge and the refrigerant picked', at('subcooling') < 0 && 'Subcooling below 0 can’t be right: check the clamp, the gauge and the refrigerant picked',
      o.liquidLine > 0 && o.liquidLine < o.outdoor && 'Liquid line reads colder than the outdoor air: check the clamp, and take the outdoor temperature in the shade at the condenser',
      o.outdoor < 70 && 'Under 70 °F outside: check this unit’s lowest outdoor temperature for charging'].filter(Boolean);
  };
  // What the pressures come to. Sure is only: a low charge with subcooling under 5, a restriction with subcooling over 16, and a head pressure
  // that's too high. A compressor never is: a good two-stage in low reads the same, and so does a heat pump with a leaking reversing valve
  const pressures = (o, r = RC.rules.cooling(o)) => {
    const card = r.cards[0]; if (!card) return 'wait'; if (r.kind === 'normal' || card.name === HIGH_AMPS) return 'ok';
    const id = r.kind === 'fault' && FAULT[card.name], sure = id && id !== 'pump' && (id === 'low' ? r.off.scLo : id === 'block' ? r.off.scHi : true) && !doubts(r, o).length;
    return sure ? 'fault ' + id : 'check ' + CHECK[card.name];
  };
  // The checks an answer to a blank question could make sure, or into something else
  const HELD = /^(fault|check (lowcharge|restriction|highsh|headhigh)$)/;
  // One speed, two-stage or inverter isn't in here: it only ever changes what's said about the compressor, and that's never sure
  const blankCool = (s, o) => {
    const list = [], blank = (f, tries, id = 'cool') => { if (!has(get(s, f))) list.push([id + '.' + f, tries]); }, P = RC.pt, dew = P.temp(o.refr, o.suction, 'dew');
    blank('suctionLine', () => steps(0, 60, 1, x => ({ suctionLine: dew + x }))); blank('liquidLine', () => steps(o.outdoor, P.temp(o.refr, o.head, 'bubble'), 1, x => ({ liquidLine: x })));
    // a piston goes by the wet bulb too, and that one can't be over the return air
    const wets = has(get(s, 'wetBulb')) ? [] : steps(50, has(get(s, 'returnAir')) ? o.returnAir - 1 : 94, 1, x => ({ wetBulb: x, returnAir: Math.max(o.returnAir, x + 1) }));
    if (o.suctionLine > 0 || o.liquidLine > 0) blank('meter', () => [{}, ...wets].map(w => ({ ...w, meter: 'piston' })));
    blank('returnAir', () => steps(60, 95, 1, x => ({ returnAir: x }))); if (o.meter === 'piston') blank('wetBulb', () => wets);
    // the amps belong to a test of their own, and count here once that one was taken
    if (s.did.comp) { blank('rla', () => steps(30, 130, 5, x => ({ rla: 1000, amps: x * 10, ...(o.amps > 0 ? { rla: o.amps / x * 100, amps: o.amps } : {}) })), 'comp'); blank('amps', () => steps(30, 130, 5, x => ({ rla: 1000, amps: x * 10, ...(o.rla > 0 ? { rla: o.rla, amps: o.rla * x / 100 } : {}) })), 'comp'); }
    return list;
  };
  const cool = (s, _, was) => {
    if (!has(get(s, 'refr'))) return wait('Need the refrigerant', 'The pressures can’t be read without it.');
    const o = C.cooling(s), r = RC.rules.cooling(o), piston = o.meter === 'piston';
    if (r.kind === 'waiting') {
      const least = RC.rules.LEAST, low = o.suction < least.suction || o.head < least.head;
      if (!(o.suction > 0) || !(o.head > 0)) return wait('Need both pressures', 'Suction and head come first.');
      if (low) return { ...wait('The pressures are too low to read', `It takes ${least.suction} psi of suction and ${least.head} psi of head to say what’s wrong.`), more: 'Look for a leak, and make sure the gauges are open.' };
      return wait('Need the outdoor temp', 'The head pressure can’t be judged without it.');
    }
    const typed = f => has(get(s, f)), notes = [], lines = has(s.v.suctionLine) || has(s.v.liquidLine);
    const SO = { 'cool.meter': 'Counted as a TXV, ' + because(s, 'cool.meter'), 'cool.returnAir': 'Return air counted as 78 °F, ' + because(s, 'cool.returnAir'), 'cool.wetBulb': 'No target superheat, because ' + (s.skip['cool.wetBulb'] ? 'you skipped the wet bulb.' : 'the wet bulb isn’t in yet.'),
      'comp.rla': isBlank(s, 'comp.rla', ', so the amps weren’t checked.'), 'comp.amps': isBlank(s, 'comp.amps', ', so they weren’t checked.') };
    if (lines && !typed('meter')) notes.push(SO['cool.meter']);
    if (!typed('returnAir') && C.couldChange(s, 'returnAir')) notes.push(SO['cool.returnAir']);
    if (typed('wetBulb') && !(o.wetBulb < o.returnAir)) notes.push('The return wet bulb wasn’t used, because it isn’t under the return air.');
    else if (piston && !typed('wetBulb') && C.couldChange(s, 'wetBulb')) notes.push(SO['cool.wetBulb']);
    const shown = r.numbers.filter(n => n.id !== 'returnOverCoil' || typed('returnAir'));
    const rows = [...shown].sort((a, b) => b.off - a.off).map(n => ({ l: LABEL[n.id], n: should(n, piston), v: n0(n.value) + (n.id === 'amps' ? ' %' : ' °F'), tone: n.off ? 'off' : n.ok ? 'ok' : '' }));
    const base = { rows, notes, psi: r.psi, rule: r }, card = r.cards[0], now = pressures(o, r), doubt = doubts(r, o), lean = !was && (now === 'ok' || HELD.test(now) && !doubt.length) ? leaning('cool', pressures, o, blankCool(s, o)) : [];
    // High amps are an answer about the compressor. They show on the amps check, so the pressures keep the green check here.
    if (now === 'ok') {
      const both = ['superheat', 'subcooling'].every(id => r.numbers.some(n => n.id === id && n.ok)), [sl, ll] = ['cool.suctionLine', 'cool.liquidLine'].map(q => lean.includes(q) && q), pair = sl && ll && skipped(s, sl) === skipped(s, ll);
      const leans = [pair && (skipped(s, sl) ? 'You skipped both line temps' : 'The line temps aren’t in yet') + ', so superheat and subcooling weren’t checked.', !pair && sl && isBlank(s, sl, ', so superheat wasn’t checked.'), !pair && ll && isBlank(s, ll, ', so subcooling wasn’t checked.'), ...lean.map(q => SO[q])].filter(Boolean);
      return { kind: 'ok', id: '', name: 'Pressures look right', why: both ? 'Superheat and subcooling are both where they should be.' : 'They fit how hot it is outside.', more: 'If it still isn’t cooling, check the airflow next.', ...base, leans };
    }
    const [kind, id] = was ? r.kind === 'fault' ? ['fault', FAULT[card.name]] : ['check', CHECK[card.name]] : now.split(' '), order = TELLS[id] || ['superheat', 'subcooling', 'coil', 'condensing', 'lift', 'amps'];
    const tell = order.map(k => r.numbers.find(n => n.id === k && n.off)).find(Boolean) || r.numbers.find(n => n.off), live = card.look.map(nice);
    const x = { why: whyPressures(card, id, r, o), say: tell ? inWords(tell, piston) : '', look: live, ...base };
    if (lean.length) return first(kind === 'fault' ? CHECK[card.name] : id, { ...x, ask: lean[0], look: live.filter(t => !/^Add (suction|liquid) line temp/.test(t)),
      why: (/^(hot|overair|headhigh)$/.test(id) ? 'The head pressure is ' + n0(o.head) + ' psi.' : 'Superheat is ' + n0(r.numbers.find(n => n.id === 'superheat').value) + ' °F.') + ' ' + could(s, lean[0]) });
    if (kind === 'fault') return fault(id, x);
    // The lines about the reading itself go first. A compressor gets run at full speed before anything else, unless it only has one
    const lead = was ? [] : [...(id === 'compressor' && o.stages !== '1' ? [RUN_IT] : []), ...doubt];
    return first(id, { ...x, look: [...lead, ...live.filter(t => !lead.includes(t))], ...(id === 'mixed' ? { again: true } : id === 'airflow' && r.off.scHi ? { finds: [...FIRST.airflow.finds, 'over'] } : {}) });
  };

  // ---- compressor amps. With the pressures in, the live app's rule says when they count.
  const comp = s => {
    const rla = val(s, 'rla'), amps = val(s, 'amps'), lra = val(s, 'lra'), start = val(s, 'startAmps'), percent = rla > 0 && amps > 0 ? amps / rla * 100 : null;
    const starting = lra > 0 && start > 0 ? [{ l: 'Starting, of its LRA', n: '', v: n0(start / lra * 100) + ' %', tone: '' }] : [];
    if (percent == null) return { ...(starting.length || start > 0 ? { ...wait('Need its running amps', 'Starting amps don’t say good or bad by themselves.'), more: 'Clamp the common wire while it runs.' } : wait('Need its amps', 'Compare what it pulls with what’s on the nameplate.')), rows: starting };
    const c = s.did.cool && has(get(s, 'refr')) ? RC.rules.cooling(C.cooling(s)) : null, r = c && c.kind !== 'waiting' ? c : null, n = r && r.numbers.find(x => x.id === 'amps');
    const at = r && r.cards.findIndex(x => x.name === HIGH_AMPS), pct = n0(percent) + ' %';
    const rows = tone => [{ l: 'Running, of its RLA', n: n ? n.from + ' to 100 %' : 'up to 100 %', v: pct, tone }, ...starting], shown = 'It’s running at ' + n1(amps) + ' amps, and it’s rated for ' + n1(rla) + '.';
    const high = look => first('amps', { why: 'It pulls more than its nameplate says while it runs.', say: shown, look: look.map(nice), rows: rows('off') });
    if (!r) return percent > 100 ? high(['Take the pressures next: they can push the amps up by themselves', ...RC.rules.HIGH_AMPS])
      : { kind: 'note', id: '', name: 'Compressor amps are at ' + pct, why: 'Low amps can be normal, and only the pressures can tell.', rows: rows('') };
    if (at === 0) return high(r.cards[0].look);
    if (at > 0) return high(['Settle the pressures first, then look at voltage and the compressor itself', ...r.cards[at].look]);
    if (r.off.apHi) return { kind: 'note', id: '', name: 'Compressor amps are at ' + pct, why: 'Settle the pressures first. They can push the amps up by themselves.', rows: rows('off') };
    if (r.off.apLo) return { kind: 'note', id: '', name: 'Compressor amps are at ' + pct, rows: rows('off'),
      why: r.off.comp ? 'That’s low, and it fits what the pressures say.' : r.kind === 'normal' ? 'That’s low for this head pressure, ' + (/^[2v]$/.test(get(s, 'stages')) ? 'as it can be at low speed.' : 'so check the clamp and the RLA.') : 'That’s low. Settle the pressures first.' };
    return { kind: 'ok', id: '', name: 'Compressor amps look right', why: 'What it pulls fits its nameplate.', more: 'Nothing to do here.', rows: rows('ok') };
  };

  // ---- capacitors
  const cap = (s, id) => {
    const end = id.slice(3), motor = C.CAPS[id], r = RC.rules.capacitor({ rated: val(s, id + 'Rated'), measured: val(s, id + 'Measured'), amps: val(s, id + 'Amps'), volts: val(s, id + 'Volts') });
    if (r.level === 'waiting') return wait('Need its size', 'What it’s rated for, and what it really measures.');
    const rated = n1(val(s, id + 'Rated')), size = n1(r.size), good = r.level === 'good', tone = good ? 'ok' : 'off', pct = n0(r.percent), run = r.underLoad ? ' while running' : '';
    const x = { rows: [{ l: 'Measured', n: 'rated ' + rated, v: size + ' µF', tone }, { l: 'Strength', n: r.high ? '106 % or less' : '94 % or more', v: pct + ' %', tone }], size, rated, percent: r.percent };
    if (good) return { kind: 'ok', id: '', name: motor + ' capacitor is good', why: 'It’s holding its rated strength' + run + '.', more: 'Nothing to do here.', ...x };
    return fault((r.high ? 'highcap' : r.level === 'weak' ? 'weakcap' : 'deadcap') + end, { why: 'It’s at ' + pct + ' % of its rating' + run + '.', say: 'It measures ' + size + ' µF, and it’s rated for ' + rated + '.', gauge: { value: size, of: rated, share: r.percent / 100, high: r.high }, high: r.high,
      lead: r.high ? 'Reading high usually means the clamp caught the wrong wire. Clamp only the start wire, then read it again.' : '', look: ['Replace it with the same size and voltage'], ...x });
  };

  // ---- the split, dew point, enthalpy and cooling delivered
  const split = s => {
    const back = val(s, 'returnAir'), out = val(s, 'supplyAir'), wet = val(s, 'wetBulb'), wetOut = val(s, 'supplyWet'), r = RC.rules.split({ returnAir: back, wetBulb: wet, supplyAir: out });
    if (r.level === 'waiting') return wait('Need both air temps', 'The split is the return air minus the supply air.');
    // it only stays here when the rise has numbers of its own already (toRise in js/checks.js)
    if (r.level === 'reversed') return { kind: 'note', id: '', name: 'Air was read in heating', why: 'The supply air is ' + n0(-r.split) + ' °F warmer than the return.', more: 'Read it again with the cooling running.', rows: [{ l: 'Supply over return', n: 'heating', v: n0(-r.split) + ' °F', tone: '' }] };
    const good = r.level === 'good', damp = r.wetBulb != null, rows = [{ l: 'Split', n: damp ? 'target ' + n0(r.target) : '14 to 20', v: n0(r.split) + ' °F', tone: good ? 'ok' : 'off' }], notes = [];
    const a = damp ? RC.rules.air(back, r.wetBulb) : null, b = a && wetOut <= out ? RC.rules.air(out, wetOut) : null, tons = RC.call.tons(s);
    if (a && b) {
      rows.push({ l: 'Dew point', n: 'return and supply', v: n0(a.dewPoint) + ' and ' + n0(b.dewPoint) + ' °F', tone: '' }, { l: 'Enthalpy', n: 'return and supply', v: n1(a.enthalpy) + ' and ' + n1(b.enthalpy), tone: '' });
      if (tons) rows.push({ l: 'Cooling delivered', n: 'if it moves ' + group(RC.rules.CFM_PER_TON * tons) + ' CFM', v: n1(RC.rules.delivered(a, b, tons)) + ' of ' + n1(tons) + ' tons', tone: '' });
    } else if (a) rows.push({ l: 'Dew point', n: 'return air', v: n0(a.dewPoint) + ' °F', tone: '' }, { l: 'Enthalpy', n: 'return air', v: n1(a.enthalpy), tone: '' });
    const noWet = 'No target for this humidity, because ' + (s.skip['split.wetBulb'] ? 'you skipped the return wet bulb.' : 'the return wet bulb isn’t in yet.');
    if (has(wet) && !damp) notes.push('The return wet bulb wasn’t used, because it isn’t under the return air.');
    else if (!damp) notes.push(noWet);
    if (a && wetOut > out) notes.push('The supply wet bulb wasn’t used, because it’s over the supply air.');
    if (good) return { kind: 'ok', id: '', name: 'The split is right', why: damp ? 'For this humidity, it’s cooling the air as much as it should.' : 'It’s cooling the air as much as it should.', more: 'If a room is still warm, check that duct.', rows, notes,
      leans: has(wet) || !leaning('split', o => RC.rules.split(o).level, { returnAir: back, supplyAir: out }, [['split.wetBulb', () => steps(50, back - 1, 1, x => ({ wetBulb: x }))]]).length ? [] : [noWet] };
    const say = 'The split is ' + n0(r.split) + ' °F, and it should be ' + (damp ? 'about ' + n0(r.target) : 'between 14 and 20') + '.';
    return r.level === 'high' ? first('airflow', { why: 'The air is staying on the coil too long and coming out too cold.', say, look: ['Filter, blower wheel, evaporator coil, blower speed tap', 'Closed registers, collapsed flex, undersized return'], rows, notes })
      : first('cooling', { why: 'The split is lower than it should be' + (damp ? ' for this humidity.' : '.'), say, look: s.did.cool ? ['Airflow and duct losses, when the pressures look right'] : ['Take the pressures next', 'Airflow and duct losses, when the pressures look right'], rows, notes });
  };

  // ---- static pressure
  // The total is over everything outside the unit's cabinet: the filter, the ducts, and on a gas furnace the coil too (Goodman MH95 manual,
  // page 32). An air handler has its coil inside. So when the total is too high, the filter's own drop counts first, then a furnace's coil,
  // and only then the ducts. Which side of them is too tight goes by the ducts alone
  const AIR = { return: 'tightret', supply: 'tightsup', both: 'tightboth', nosupply: 'nosupply' }, AIRCHECK = { high: 'static', weaksupply: 'weaksupply', slow: 'speed', nosupply: 'speed', filter: 'filter', coil: 'coil' };
  const over120 = c => /^(return|supply|both)$/.test(c.id);
  // the ducts by themselves: { ret, supply }. Under zero can't be right, because a drop is a part of the static on its side
  const ducts = o => ({ ret: Math.round((o.ret - (o.filter || 0)) * 1000) / 1000, supply: Math.round((o.supply - (o.coil || 0)) * 1000) / 1000 });
  const leads = cards => cards.find(c => c.level === 'fault') || ['high', 'weaksupply', 'slow', 'filter'].map(id => cards.find(c => c.id === id)).find(Boolean);
  // o: supply, ret, rated, filter, and coil only with a gas furnace. side: which of the live app's three cards the ducts are
  const airflow = o => {
    const r = RC.rules.airflow(o), lead = leads(r.cards); if (r.level === 'waiting') return 'wait'; if (!lead) return 'ok'; if (!over120(lead)) return 'check ' + lead.id;
    if (o.filter > .2) return 'check filter'; if (o.coil > .3) return 'check coil';
    const d = ducts(o); return d.ret < 0 || d.supply < 0 ? 'check clash' : 'fault ' + (d.ret > d.supply * 1.5 + SPECK ? 'return' : d.supply > d.ret * 1.5 + SPECK ? 'supply' : 'both');
  };
  const CARD = id => RC.rules.airflow({ return: { supply: 1, ret: 3 }, supply: { supply: 3, ret: 1 }, both: { supply: 2, ret: 2 } }[id]).cards[0]; // the live app's own lines for a side
  const air = (s, _, was) => {
    const v = f => val(s, f), out = was || C.gasIn(s), o = { supply: v('supply'), ret: v('ret'), rated: v('rated'), filter: v('filter'), ...(out ? { coil: v('coil') } : {}) }, r = RC.rules.airflow(o), rows = [], notes = [];
    if (v('filter') > 0) rows.push({ l: 'Filter', n: 'up to 0.20', v: n2(v('filter')), tone: v('filter') > .2 ? 'off' : 'ok' });
    if (o.coil > 0) rows.push({ l: 'Coil', n: 'up to 0.30', v: n2(o.coil), tone: o.coil > .3 ? 'off' : 'ok' });
    if (r.level === 'waiting') return { ...wait('Need supply and return', 'Both are needed for the total.'), rows };
    const now = was ? '' : airflow(o), by = id => r.cards.find(c => c.id === id), [kind, what] = now.split(' ');
    const lead = was || now === 'ok' ? leads(r.cards) : by(what) || CARD(what === 'clash' ? 'both' : what), rated = n2(r.rated), total = n2(r.total), over = r.total > r.rated + 1e-9;
    rows.unshift({ l: 'Total static', n: 'up to ' + rated, v: total, tone: over || by('slow') || by('nosupply') ? 'off' : 'ok' });
    if (by('weaksupply') || by('nosupply')) rows.splice(1, 0, { l: 'Supply static', n: by('nosupply') ? '0.10 or more' : '0.15 or more', v: n2(v('supply')), tone: 'off' });
    if (!has(s.v.rated)) notes.push('Rated static counted as 0.50.');
    const blanks = was ? [] : [['filter', o.ret], ...(out ? [['coil', o.supply]] : [])].filter(([f]) => !has(s.v[f])).map(([f, most]) => ['air.' + f, () => steps(0, most, .01, x => ({ [f]: x }))]);
    const lean = now === 'ok' || kind === 'fault' ? leaning('air', airflow, o, blanks) : [];
    if (!lead) return { kind: 'ok', id: '', name: 'Airflow has room', why: 'Total static is inside what the blower is rated for.', more: 'If one room is still weak, check that duct.', rows, notes, leans: lean.includes('air.filter') ? [isBlank(s, 'air.filter', ', so the filter wasn’t checked.')] : [] };
    // the lines of the other cards join the list, the filter's first
    const extra = r.cards.filter(c => c !== lead && c.level === 'check').sort((a, b) => (b.id === 'filter') - (a.id === 'filter')).map(c => nice(c.id === 'high' ? c.why : c.name + '. ' + c.why));
    const look = [...extra, ...(lead.look.length ? lead.look.map(nice) : [nice(lead.why)])], isOver = 'Total static is ' + total + ', and it should be ' + rated + ' or less.', supplyIs = 'Supply static is only ' + n2(v('supply')) + '.';
    if (lean.length) return first('static', { rows, notes, look, say: isOver, ask: lean[0], why: 'Total static is ' + total + '. ' + could(s, lean[0]), finds: RC.call.uniq([AIR[what], ...FIRST.static.finds]) });
    if (what === 'clash') {
      const [drop, side, spot] = ducts(o).ret < 0 ? ['filter', 'return', 'the filter and the unit'] : ['coil', 'supply', 'the furnace and the coil'];
      return first('static', { rows, notes, say: isOver, again: true, look: ['Read the static again between ' + spot + ', and the drop across the ' + drop], why: 'The ' + drop + '’s pressure drop is more than all of the ' + side + ' static. One of those two is off.' });
    }
    const side = lead.id === 'return' ? 'return' : 'supply', noAir = 'The blower isn’t moving air, or the supply side is open somewhere.';
    if (was ? lead.level === 'fault' : kind === 'fault') return fault(AIR[lead.id], { rows, notes, look, say: lead.id === 'nosupply' ? supplyIs : isOver,
      why: lead.id === 'both' ? 'Total static is over the rating, and both sides are part of it.' : lead.id === 'nosupply' ? noAir : 'Total static is over the rating' + (was ? ', and' : '. Without the filter' + (out ? ' and the coil' : '') + ',') + ' most of it is on the ' + side + ' side.' });
    return first(was && lead.id === 'coil' ? 'filter' : AIRCHECK[lead.id], { rows, notes, look, ...(lead.id === 'nosupply' ? { finds: RC.call.uniq(['nosupply', ...FIRST.speed.finds]) } : {}),
      say: { high: isOver, filter: 'The filter’s pressure drop is ' + n2(v('filter') || 0) + ', and it should be 0.20 or less.', coil: 'The coil’s pressure drop is ' + n2(o.coil || 0) + ', and it should be 0.30 or less.', weaksupply: supplyIs, nosupply: supplyIs }[lead.id] || 'Total static is only ' + total + '.',
      why: { high: 'Total static is a little over what the blower is rated for.', weaksupply: 'Far rooms can come up short, even when their ducts are fine.', slow: 'Static is low, but the supply side holds pressure. The blower may be moving less air than it should.', nosupply: noAir,
        filter: 'The filter is holding back too much air.', coil: 'The evaporator coil is holding back too much air.' }[lead.id] });
  };

  // ---- a gas furnace: what it burns, and how much it warms the air. Each is a test of its own, and says so when the other one is off too
  const HOT = ['Filter, blower speed tap for heat, dirty blower wheel or coil', 'Closed registers, undersized return', 'A high-limit trip is coming'], COOL = ['Too much air for the fire: the blower speed for heat', 'Under-fired: clock the meter'];
  // The meter only knows natural gas: a cubic foot of propane has a lot more heat in it. The dial counts as 1 foot when it was left blank
  const meter = s => ({ nameplate: val(s, 'gasInput'), dial: has(s.v.gasDial) ? val(s, 'gasDial') : 1, seconds: val(s, 'gasSeconds'), fuel: get(s, 'fuel') || 'ng' }), isLp = s => get(s, 'fuel') === 'lp';
  const burnt = s => RC.rules.gas(meter(s)), burning = r => 'It’s burning ' + n0(r.percent) + ' % of its nameplate input.';
  const input = o => {
    const r = RC.rules.gas(o); if (o.fuel === 'lp') return 'note'; if (r.level === 'waiting') return 'wait'; if (r.level === 'good') return 'ok';
    return RC.rules.stage(r.percent) ? 'check lowfire' : (r.level === 'fault' ? 'fault ' : 'check ') + (r.over ? 'gashigh' : 'gaslow');
  };
  const ON_HIGH = ['Run it on high, then read it again', 'If it only has one stage, the gas is too low'], NATURAL = s => 'Counted as natural gas, ' + because(s, 'press.fuel');
  const risen = s => { const back = val(s, 'gasReturn'), out = val(s, 'gasSupply'), up = back === undefined || out === undefined ? null : Math.round((out - back) * 10) / 10; return { up, ...RC.rules.rise({ rise: up, from: val(s, 'riseFrom'), to: val(s, 'riseTo') }) }; };
  const gas = (s, _, was) => {
    if (!was && isLp(s)) return { kind: 'note', id: '', name: 'Gas input', why: 'This only works for natural gas.', numbersOnly: true };
    const o = meter(s), r = RC.rules.gas(o), t = s.did.rise && C.burns(s) ? risen(s) : { level: 'waiting' }, judged = r.level !== 'waiting', plate = o.nameplate, x = { rows: [], notes: [] }, DIAL = 'Counted as the 1 cubic foot dial, ' + because(s, 'gas.gasDial');
    if (r.input) x.rows.push({ l: 'Real input', n: plate > 0 ? 'plate ' + group(plate) : '', v: (Math.round(r.input / 100) * 100).toLocaleString('en-US'), tone: !judged ? '' : r.level === 'good' ? 'ok' : 'off' });
    if (r.input && !has(s.v.gasDial)) x.notes.push(DIAL);
    if (r.input && !has(s.v.fuel)) x.notes.push(NATURAL(s));
    if (!judged) return { ...(r.input ? wait('Need the nameplate input', 'It says what the furnace should burn.') : { ...wait('Need the time', 'One turn of the dial tells you the input.'), more: 'Time one full turn of the dial.' }), ...x };
    const now = input(o), blanks = [['gas.gasDial', () => [.5, 2].map(dial => ({ dial }))], ['gas.fuel', () => [{ fuel: 'lp' }]]].filter(([q]) => !has(s.v[field(q)])), lean = was ? [] : leaning('gas', input, o, blanks);
    if (r.level === 'good') return { kind: 'ok', id: '', name: 'Input is right', why: burning(r), more: t.level === 'waiting' ? 'Check the temperature rise next.' : t.level === 'good' ? 'The temperature rise is right too.' : 'The temperature rise is off, so settle that next.', ...x, leans: lean.map(q => q === 'gas.fuel' ? NATURAL(s) : DIAL) };
    // other appliances that run while it's timed use gas too, so they make it read high
    const look = [...(r.over ? ['High manifold pressure', 'Wrong orifices', 'A high-altitude kit missing', 'Other appliances running during the clock'] : ['Low manifold pressure, undersized gas line, regulator']),
      ...(t.level === 'fault' ? ['The rise is high too. ' + HOT[0]] : t.level === 'check' ? ['The rise is low too. ' + COOL[0]] : [])], id = r.over ? 'gashigh' : 'gaslow';
    if (lean.length) return first(id, { ...x, why: burning(r) + ' ' + could(s, lean[0]), say: burning(r), look, ask: lean[0] });
    if (!was && now === 'check lowfire') return first('lowfire', { ...x, why: burning(r) + ' A two-stage can do that on low.', say: burning(r), look: ON_HIGH, again: true });
    return (r.level === 'fault' ? fault : first)(id, { why: burning(r), look, ...x });
  };
  // The rise, on any heat. Only a gas furnace has a range on its plate, so for a heat pump and for electric heat it's numbers only. So it is for a
  // heat pump with a furnace when that range was skipped: then the heat pump was running. Before Version 5 (was) it was a part of Gas input,
  // and judged on any unit
  const rise = (s, _, was) => {
    const v = f => val(s, f), t = risen(s), up = t.up, burns = was || C.burns(s), judged = burns && t.level !== 'waiting', x = { rows: [], notes: [] };
    if (up == null) return wait('Need both air temps', 'The rise is the supply air minus the return air.');
    if (up <= 0) return { kind: 'note', id: '', name: 'Air was read in cooling', why: Math.round(-up) ? 'The supply air is ' + n0(-up) + ' °F colder than the return.' : 'The supply air isn’t warmer than the return.', more: 'Read it again with the heat on.', rows: [{ l: 'Supply under return', n: 'cooling', v: n0(-up) + ' °F', tone: '' }] };
    x.rows.push({ l: 'Temperature rise', n: judged ? v('riseFrom') + ' to ' + v('riseTo') : '', v: n0(up) + ' °F', tone: !judged ? '' : t.level === 'good' ? 'ok' : 'off' });
    // what the meter said only counts when nothing about it was left blank. unsure: it was clocked, or can't be, and it says nothing here
    const clocked = burns && s.did.gas ? burnt(s) : { level: 'waiting' }, unsure = burns && (isLp(s) || clocked.level !== 'waiting' && !(has(s.v.gasDial) && has(s.v.fuel))), g = unsure ? { level: 'waiting' } : clocked, kit = !burns && !C.isHP(s) && s.did.strips ? electric(s) : {};
    const cfm = kit.making ? RC.rules.stripAir(kit.making, up) : burns && (judged || !C.isHP(s)) ? RC.rules.riseAir(v('gasInput') > 0 ? v('gasInput') : g.input, C.plate(s, 'in').afue, up) : null;
    if (cfm) x.rows.push({ l: 'Air it moves in heat', n: '', v: 'about ' + group(Math.round(cfm / 10) * 10) + ' CFM', tone: '' });
    if (!burns || !judged && C.isHP(s) && (s.skip['rise.riseFrom'] || s.skip['rise.riseTo'])) return { kind: 'note', id: '', name: 'Temperature rise', why: 'Numbers only. It doesn’t judge heat yet.', numbersOnly: true, ...x };
    if (!judged) return { ...wait('Need the rise on the plate', 'It says how much warmer the air should get.'), ...x };
    const why = 'The rise is ' + n0(up) + ' °F, and its plate says ' + v('riseFrom') + ' to ' + v('riseTo') + '.', off = g.level === 'check' || g.level === 'fault';
    if (t.level === 'fault') return fault('hotrise', { why, look: [...HOT, ...(off ? [burning(g) + ' Check the gas pressure too'] : [])], ...x });
    if (t.level === 'check') return first('lowrise', { why, look: [COOL[0], off ? burning(g) + ' Check the gas pressure too' : g.level === 'good' ? 'The input is right, so it isn’t the gas' : unsure ? 'Under-fired: check the gas pressure' : COOL[1]], ...x });
    return { kind: 'ok', id: '', name: 'Temperature rise is right', why, more: g.level === 'good' ? 'What it burns is right too.' : off ? 'What it burns is off, so settle that next.' : unsure ? 'Nothing to do here.' : 'Clock the meter to know what it burns.', ...x };
  };

  // ---- a gas furnace's flame sensor, igniter and gas pressure. The limits and where they're from: js/rules/furnace.js
  const brand = s => { const b = C.gasIn(s) ? C.plate(s, 'in').brand : ''; return RC.plate.BRANDS[b] ? b : ''; }, called = b => { const n = RC.plate.BRANDS[b]; return (/^[AEIOU]/.test(n) ? 'an ' : 'a ') + n; }, is = x => minus(String(+x.toFixed(2)));
  const normal = (s, r, range) => 'Normal' + (r.own ? ' on ' + called(brand(s)) : '') + ' is ' + range + '.';
  // what it leaned on, when the brand has no numbers of its own
  const anyBrand = (s, r) => r.own ? [] : [(brand(s) ? 'Nothing was found for ' + called(brand(s)) : 'The furnace’s brand isn’t on the call') + ', so this goes by what’s normal on any furnace.'];
  const flame = s => {
    const signal = val(s, 'flame'), r = RC.rules.flame({ brand: brand(s), signal });
    if (r.level === 'waiting') return wait('Need the flame signal', 'It says how well the sensor sees the flame.');
    const x = { why: 'The flame signal is ' + is(signal) + ' µA. ' + normal(s, r, is(r.from) + ' or more'), notes: anyBrand(s, r) }, look = ['Clean the sensor with fine steel wool, then read it again', 'The sensor’s wire and the burner’s ground'];
    // too low is only the signal: a bad wire or ground does that too, not just a dirty sensor
    return r.level === 'fault' ? fault('flamesignal', { ...x, look }) : r.level === 'check' ? first('flamelow', { ...x, look }) : { kind: 'ok', id: '', name: 'Flame sensor looks right', more: 'Nothing to do here.', ...x };
  };
  const ignite = s => {
    const open = get(s, 'ohms') === 'OL', ohms = open ? undefined : val(s, 'ohms'), r = RC.rules.igniter({ brand: brand(s), ohms, open });
    if (r.level === 'waiting') return wait('Need its ohms', 'They say if the igniter is still in one piece.');
    const x = { why: 'The igniter reads ' + (open ? 'OL' : is(ohms) + ' Ω') + '. ' + normal(s, r, r.from + ' to ' + r.to), notes: anyBrand(s, r) };
    return r.level === 'fault' ? fault('igniter', x) : r.level === 'check' ? first('ignoff', { ...x, look: ['Read it again, unplugged and cool', 'Look for a crack or a white spot', 'An older one can read higher'] })
      : { kind: 'ok', id: '', name: 'Igniter looks right', more: 'It can still have a crack, so look it over.', ...x };
  };
  const pressing = s => ({ brand: brand(s), fuel: get(s, 'fuel') || 'ng', manifold: val(s, 'manifold'), inlet: val(s, 'inlet'), plate: val(s, 'onPlate') }), pressed = s => RC.rules.gasPressure(pressing(s));
  // An inlet that's off for sure leads: the manifold can't be right without it. One that's only off on some brands comes last, so it never
  // hides what the manifold says for sure
  const pressure = o => {
    const { inlet: a, manifold: b } = RC.rules.gasPressure(o); if (a.level === 'waiting' && b.level === 'waiting') return 'wait';
    if (a.every) return a.level === 'low' ? 'fault gasin' : 'fault gasover';
    if (/low|high/.test(b.level)) return b.stage ? 'check lowfire' : b.level === 'low' ? 'fault gaslow' : 'fault gashigh';
    return /low|high/.test(a.level) ? 'check inlet' : 'ok';
  };
  const press = s => {
    const o = pressing(s), r = RC.rules.gasPressure(o), a = r.inlet, b = r.manifold, x = { notes: [] }, now = pressure(o), [kind, id] = now.split(' ');
    if (now === 'wait') return wait('Need the gas pressure', 'The manifold, the inlet, or both.');
    if (!has(s.v.fuel)) x.notes.push(NATURAL(s));
    if (a.level !== 'waiting') x.notes.push(...anyBrand(s, r));
    const alone = a.level === 'waiting' ? 'The inlet pressure isn’t in, so this is only the manifold.' : b.level === 'waiting' ? 'The manifold pressure isn’t in, so this is only the inlet.' : '', say = t => [t, alone].filter(Boolean).join(' ');
    // An off manifold with no inlet reading leans on that one too: with an inlet that's off, that's what's wrong
    const blanks = [['press.fuel', () => [{ fuel: 'lp' }]], ...(kind === 'fault' && b.level !== 'waiting' ? [['press.inlet', () => steps(1, 20, .5, inlet => ({ inlet }))]] : [])].filter(([q]) => !has(s.v[field(q)])), lean = leaning('press', pressure, o, blanks);
    const byInlet = b.level === 'waiting' || /^(gasin|gasover|inlet)$/.test(id), off = byInlet ? 'The inlet pressure is ' + is(o.inlet) + ' in' : 'The manifold pressure is ' + is(o.manifold) + ' in';
    const some = 'The furnace’s plate and papers say what it takes', also = !byInlet && !a.every && /low|high/.test(a.level) ? ['The inlet pressure is ' + is(o.inlet) + ' in. That’s fine on some brands. ' + some] : [];
    if (kind === 'ok') return { kind: 'ok', id: '', name: 'Gas pressure looks right', why: alone ? 'It’s where it should be.' : 'Manifold and inlet are both where they should be.', more: alone || 'Nothing to do here.', ...x, leans: lean.includes('press.fuel') ? [NATURAL(s)] : [] };
    if (lean.length || kind === 'check') {
      if (alone) x.notes.push(alone);
      if (lean.length) return first({ gasin: 'inlet', gasover: 'inlet' }[id] || id, { why: off + '. ' + could(s, lean[0]), say: off + '.', look: byInlet ? [some] : also, ask: lean[0], ...(id === 'gasin' ? { finds: ['gasin'] } : {}), ...x });
      return id === 'inlet' ? first(id, { why: off + '. That’s fine on some brands.', say: off + '.', look: [some], ...x }) : first(id, { why: off + '. A two-stage can read that on low.', say: off + '.', look: [...ON_HIGH, ...also], again: true, ...x });
    }
    return fault(id, { why: say(off + ', and ' + (byInlet ? (r.own ? 'on ' + called(brand(s)) + ' ' : '') + 'it should be ' + a.from + ' to ' + a.to : (o.plate > 0 ? 'its plate says ' : 'it should be ') + is(r.should)) + '.'), look: also, ...x });
  };

  // ---- electric heat strips. The limits: js/rules/strips.js
  const electric = s => RC.rules.strips({ size: val(s, 'kit'), volts: val(s, 'kitVolts'), amps: val(s, 'kitAmps') });
  const strips = s => {
    const r = electric(s), size = val(s, 'kit'), volts = val(s, 'kitVolts');
    if (r.level === 'waiting') return wait('Need its size, volts and amps', 'Together they say how much heat it makes.');
    const why = 'They’re making ' + n1(r.making) + ' of their ' + is(size) + ' kW.', x = { rows: [{ l: 'What it should pull', n: '', v: n1(r.should) + ' A', tone: '' }, { l: 'Heat they make', n: 'of ' + is(size) + ' kW', v: n1(r.making) + ' kW', tone: r.level === 'good' ? 'ok' : 'off' }] };
    if (r.level === 'over') return first('kit', { why: 'They’re pulling ' + is(val(s, 'kitAmps')) + ' A. That’s more than a kit that size can pull.', look: ['Check the size on its label'], again: true, ...x });
    if (r.level === 'some') return first('steps', { why, say: why, look: ['Some kits turn on in steps. Make sure every step is on, then read it again'], again: true, ...x });
    if (r.level === 'none') return fault('nostrips', { why, ...x });
    return { kind: 'ok', id: '', name: 'Heat strips look right', why, more: r.most < size * .95 ? 'At ' + is(volts) + ' volts a kit that size can make ' + n1(r.most) + '.' : 'Nothing to do here.', ...x };
  };

  // ---- zones, with one calling
  const zone = s => {
    const v = f => val(s, f), extra = s.v.zoneExtra, set = v('zoneSet'), r = RC.rules.zones({ extra, setpoint: set, supply: v('zoneSupply'), ret: v('zoneReturn'), supplyAir: v('zoneAir') }), by = id => r.cards.find(c => c.id === id), rows = [];
    if (!extra) return wait('Need where the extra air goes', 'It’s a bypass, a dump zone, or neither.');
    if (extra === 'dump') return { kind: 'ok', id: '', name: 'A dump zone takes the extra air', why: 'The coil sees real return air that way.', more: 'Make sure its damper opens when a small zone calls alone.', rows };
    if (extra === 'none') return first('zonepanel', { why: 'With no bypass, the blower has to slow down when one zone calls.', look: ['It only works with an ECM blower and a zone panel that cuts the air per zone, and a compressor that can stage down', 'Check the panel’s capacity settings and the smallest CFM per zone'], rows });
    if (r.total != null) rows.push({ l: 'Total static', n: set > 0 ? n2(set - .1) + ' to ' + n2(set + .1) : '', v: n2(r.total), tone: by('over') || by('dumping') ? 'off' : set > 0 ? 'ok' : '' });
    if (v('zoneAir') > 0) rows.push({ l: 'Supply air', n: '50 or more', v: n0(v('zoneAir')) + ' °F', tone: v('zoneAir') < 50 ? 'off' : 'ok' });
    if (r.level === 'waiting') return { ...wait('Need the static with one zone', 'The setpoint and both static readings say if the bypass keeps up.'), rows };
    const side = by('bypass').look.map(nice), cold = v('zoneAir') > 0 && v('zoneAir') < 50, coldIs = 'Supply air at ' + n0(v('zoneAir') || 0) + ' °F is too cold: raise the bypass setpoint, add a dump zone, or slow the blower when one zone calls';
    if (by('over')) return fault('zone', { why: 'With one zone calling, static is ' + n2(r.total) + ', and the bypass is set at ' + n2(set) + '.', look: ['The bypass is undersized, stuck, or set too high', 'The damper swings freely, and it’s sized for what the smallest zone can’t take', ...(cold ? [coldIs] : [])], rows });
    if (by('dumping') || cold) return first('bypass', { why: by('dumping') ? 'Static is low with one zone calling, so the bypass may be dumping too much.' : 'The supply air gets too cold with one zone calling.', look: [...(by('dumping') ? ['It opens too easily, or it’s too big'] : []), ...(cold ? [coldIs] : []), ...side], rows });
    const leans = [r.total == null || !(set > 0) ? 'Without the setpoint and both static readings, only the supply air was checked.' : '', !(v('zoneAir') > 0) ? isBlank(s, 'zone.zoneAir', ', so that wasn’t checked.') : ''].filter(Boolean);
    return { kind: 'ok', id: '', name: 'The bypass keeps up', why: 'With one zone calling, the extra air has somewhere to go.', more: 'Nothing to do here.', rows, leans };
  };

  // ---- a heat pump with the heat on: numbers only
  const heat = s => {
    if (!has(get(s, 'refr'))) return wait('Need the refrigerant', 'The pressures can’t be read without it.');
    const v = f => val(s, f), r = RC.rules.heating({ refr: get(s, 'refr'), suction: v('heatSuction'), head: v('heatHead'), outdoor: v('heatOutdoor'), returnAir: v('heatReturn') }), rows = [];
    if (r.belowAir != null) rows.push({ l: 'Outdoor coil below the air', n: '', v: n0(r.belowAir) + ' °F', tone: '' });
    if (r.overReturn != null) rows.push({ l: 'Indoor coil over the return', n: '', v: n0(r.overReturn) + ' °F', tone: '' });
    return { kind: 'note', id: '', name: 'Heating pressures', why: 'Numbers only. It doesn’t judge heat yet.', rows, numbersOnly: true };
  };

  const RUN = { cap, capf: cap, capb: cap, capi: cap, flame, ignite, press, strips, comp, cool, split, air, rise, gas, zone, heat };
  // The readings behind an answer, in order: what was typed, and what the plates say
  const TYPED = {
    comp: () => C.HAS.comp, press: () => C.HAS.press, air: s => ['supply', 'ret', 'rated', 'filter', ...(has(s.v.coil) || C.flow(s, 'air').includes('coil') ? ['coil'] : [])],
    rise: s => C.HAS.rise.filter(f => !/^rise/.test(f) || C.burns(s) || C.flow(s, 'rise').includes(f)), gas: () => C.HAS.gas, heat: () => C.HAS.heat,
    cool: s => { const f = C.flow(s, 'cool'); return ['refr', 'suction', 'head', 'outdoor', 'suctionLine', 'liquidLine', ...(has(s.v.suctionLine) || has(s.v.liquidLine) ? ['meter'] : []), ...['returnAir', 'wetBulb', 'stages'].filter(x => f.includes(x) || x === 'returnAir' && has(s.v.returnAir))]; }
  };
  // The normal range of a number that was typed, where there is one. In tenths, and never wider than the limit itself
  const RANGE = {
    cool: s => { const p = RC.answers.get(s, 'cool').psi; return p ? { suction: p.suction.join(' to '), head: p.head.join(' to ') } : {}; },
    flame: s => ({ flame: RC.rules.flame({ brand: brand(s) }).from + ' or more' }), ignite: s => { const r = RC.rules.igniter({ brand: brand(s) }); return { ohms: r.from + ' to ' + r.to }; },
    press: s => { const { manifold: b, inlet: a } = pressed(s); return { manifold: is(b.from) + ' to ' + is(b.to), inlet: a.from + ' to ' + a.to }; },
    strips: s => { const r = electric(s); return r.should ? { kitAmps: is(Math.ceil(r.from * 10 - 1e-6) / 10) + ' to ' + is(Math.floor(r.to * 10 + 1e-6) / 10) } : {}; }
  };
  const shownValue = (s, f) => {
    const F = C.FIELDS[f], x = get(s, f);
    if (F.choices) return (F.choices.find(c => c[0] === String(x)) || [])[1] || '—';
    // what stands in for it until the plate's own is typed
    if (f === 'rated' && !has(x)) return '0.50 in';
    if (f === 'onPlate' && !has(x)) return RC.rules.MANIFOLD[get(s, 'fuel') === 'lp' ? 'lp' : 'ng'] + ' in';
    if (!has(x)) return '—';
    if (F.ol && x === 'OL') return 'OL';
    return (F.unit === 'BTU' ? group(Number(x)) : minus(String(x).replace(/^(-?)\./, '$10.'))) + ' ' + F.unit;
  };
  // ---- a call from Versions 1 to 4 keeps the problems it had. js/older.js puts down which of its answers are another one today, with the numbers
  // they went by (print, in s.old). As long as those are the same, the answer is the one from before
  const PRINT = { cool: s => C.cooling(s), air: s => C.HAS.air.map(f => val(s, f)), gas: s => [...C.HAS.gas.slice(0, 3).map(f => val(s, f)), get(s, 'fuel')], rise: s => C.HAS.rise.map(f => val(s, f)) }, print = (s, id) => PRINT[id] ? JSON.stringify(PRINT[id](s)) : '';
  const full = (s, id, was) => { const a = { check: id, look: [], rows: [], notes: [], leans: [], finds: [], why: '', say: '', more: '', ...RUN[id](s, id, was) }; a.notes = RC.call.uniq([...a.notes, ...a.leans]); return a; };
  RC.answers = {
    FIRST, get: (s, id) => full(s, id, !!s.old && !!s.old[id] && s.old[id].includes(print(s, id))), before: (s, id) => full(s, id, true), print,
    // rows of what was typed: { field, l (label), n (its normal range), v }
    typed: (s, id) => {
      const range = RANGE[id] ? RANGE[id](s) : {};
      const list = C.CAPS[id] ? (has(s.v[id + 'Amps']) && has(s.v[id + 'Volts']) ? ['Rated', 'Amps', 'Volts'] : C.flow(s, id).map(f => f.slice(id.length))).map(k => id + k) : (TYPED[id] || (x => C.flow(x, id)))(s);
      return list.map(f => ({ field: f, l: C.FIELDS[f].row || C.FIELDS[f].label, n: range[f] || '', v: shownValue(s, f) }));
    },
    shownValue
  };
})(window.RC = window.RC || {});
