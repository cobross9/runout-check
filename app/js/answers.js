// What the readings say, in the app's own words.
// The rules in js/rules/ decide, with the live app's names and lines. This file gives every answer its name on the page, the sentence
// under it, and what could be found when it's only a check. RC.answers.get(system, check) hands back:
//   kind   fault (a problem), check (check first), ok (green check), note (a number, not judged), wait (needs a number)
//   id     the problem it is (a fault), or the check-first it is, in FIRST below
//   name, why, more   the title, the line under it, one more line
//   say    the one number that tells the most, in a sentence
//   look   the live app's own lines for what to look at        finds  what could be found, for a check
//   rows   the numbers, worked out        notes  what it leaned on because it was skipped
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
    amps: { name: 'Check why the amps are high', part: 'Compressor', finds: ['volts', 'hot', 'failing'] },
    mixed: { name: 'The numbers don’t agree yet', part: 'Refrigerant', finds: [] },
    cooling: { name: 'Check why it isn’t cooling', part: 'Refrigerant', finds: ['low', 'atticair', 'pump'] },
    static: { name: 'Check why static is high', part: 'Return duct', finds: ['plugged', 'dirtycoil', 'tightret', 'tightsup'] },
    weaksupply: { name: 'Check why the supply is low', part: 'Return duct', finds: ['tightret', 'plugged', 'dirtycoil'] },
    speed: { name: 'Check the blower speed', part: 'Blower', finds: ['slowblower', 'atticair'] },
    filter: { name: 'Check the filter', part: 'Filter', finds: ['plugged'] },
    bypass: { name: 'Check the bypass', part: 'Supply plenum', finds: ['zone'] },
    zonepanel: { name: 'Check the zone panel', part: 'Supply plenum', finds: ['zone'] },
    gaslow: { name: 'Check the gas pressure', part: 'Gas valve', finds: ['gaslow'] },
    gashigh: { name: 'Check the gas pressure', part: 'Gas valve', finds: ['gashigh'] },
    lowrise: { name: 'Check why the rise is low', part: 'Gas valve', finds: ['gaslow'] },
    flamelow: { name: 'Flame signal is low', part: 'Flame sensor', finds: ['flame'] },
    ignoff: { name: 'Igniter reads off', part: 'Igniter', finds: ['igniter'] },
    kit: { name: 'The numbers don’t agree yet', part: 'Heat strips', finds: [] }
  };
  const fault = (id, x) => ({ kind: 'fault', id, name: RC.words.PROBLEMS[id].name, ...x });
  const first = (id, x) => ({ kind: 'check', id, name: FIRST[id].name, finds: FIRST[id].finds, ...x });
  const wait = (name, why) => ({ kind: 'wait', name, why, more: 'Add the readings you skipped to get an answer.' });

  // ---- cooling pressures
  const LABEL = { superheat: 'Superheat', subcooling: 'Subcooling', coil: 'Coil temperature', returnOverCoil: 'Return air over the coil', condensing: 'Condensing over outdoor', lift: 'Lift', amps: 'Compressor amps' };
  const FAULT = { 'Low charge': 'low', 'Restriction': 'block', 'Compressor is not doing full work': 'pump', 'Condenser not rejecting heat': 'hot', 'Overcharge or non-condensables': 'overair' };
  const CHECK = { 'Low charge': 'lowcharge', 'Restriction': 'restriction', 'Compressor is not doing full work': 'compressor', 'Low airflow across the coil': 'airflow', 'Superheat is high': 'highsh', 'Superheat is low': 'lowsh',
    'Subcooling is low': 'lowsc', 'Subcooling is high': 'highsc', 'Overcharged or TXV flooding': 'charge', 'Overcharged': 'charge', 'Compressor running hot or high amps': 'amps', 'Mixed pattern': 'mixed' };
  const HIGH_AMPS = 'Compressor running hot or high amps';
  // the number that tells the most about an answer, best one first
  const TELLS = { hot: ['condensing'], overair: ['condensing', 'subcooling'], pump: ['lift', 'amps', 'superheat'], compressor: ['lift', 'amps', 'superheat'], lowsc: ['subcooling'], highsc: ['subcooling'] };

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
      case 'hot': return 'Head pressure is too high for how hot it is outside.';
      case 'overair': return 'Head pressure is too high for how hot it is outside, and subcooling is high too.';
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
  const cool = s => {
    if (!has(get(s, 'refr'))) return wait('Need the refrigerant', 'The pressures can’t be read without it.');
    const o = C.cooling(s), r = RC.rules.cooling(o), piston = o.meter === 'piston';
    if (r.kind === 'waiting') {
      const least = RC.rules.LEAST, low = o.suction < least.suction || o.head < least.head;
      if (!(o.suction > 0) || !(o.head > 0)) return wait('Need both pressures', 'Suction and head come first.');
      if (low) return { ...wait('The pressures are too low to read', `It takes ${least.suction} psi of suction and ${least.head} psi of head to say what’s wrong.`), more: 'Look for a leak, and make sure the gauges are open.' };
      return wait('Need the outdoor temp', 'The head pressure can’t be judged without it.');
    }
    const typed = f => has(get(s, f)), notes = [], lines = has(s.v.suctionLine) || has(s.v.liquidLine);
    if (lines && !typed('meter')) notes.push('Counted as a TXV, because ' + (s.skip['cool.meter'] ? 'you skipped it.' : 'it hasn’t been said.'));
    if (!typed('returnAir') && C.couldChange(s, 'returnAir')) notes.push('Return air counted as 78 °F, because you skipped it.');
    if (!typed('stages') && C.couldChange(s, 'stages')) notes.push('Counted as one speed, because you skipped it.');
    if (typed('wetBulb') && !(o.wetBulb < o.returnAir)) notes.push('The return wet bulb wasn’t used, because it isn’t under the return air.');
    else if (piston && !typed('wetBulb') && C.couldChange(s, 'wetBulb')) notes.push('No target superheat, because you skipped the wet bulb.');
    const shown = r.numbers.filter(n => n.id !== 'returnOverCoil' || typed('returnAir'));
    const rows = [...shown].sort((a, b) => b.off - a.off).map(n => ({ l: LABEL[n.id], n: should(n, piston), v: n0(n.value) + (n.id === 'amps' ? ' %' : ' °F'), tone: n.off ? 'off' : n.ok ? 'ok' : '' }));
    const base = { rows, notes, psi: r.psi, rule: r }, card = r.cards[0];
    // High amps are an answer about the compressor. They show on the amps check, so the pressures keep the green check here.
    if (r.kind === 'normal' || card.name === HIGH_AMPS) {
      const both = ['superheat', 'subcooling'].every(id => r.numbers.some(n => n.id === id && n.ok));
      return { kind: 'ok', id: '', name: 'Pressures look right', why: both ? 'Superheat and subcooling are both where they should be.' : 'They fit how hot it is outside.', more: 'If it still isn’t cooling, check the airflow next.', ...base };
    }
    const id = (r.kind === 'fault' ? FAULT : CHECK)[card.name], order = TELLS[id] || ['superheat', 'subcooling', 'coil', 'condensing', 'lift', 'amps'];
    const tell = order.map(k => r.numbers.find(n => n.id === k && n.off)).find(Boolean) || r.numbers.find(n => n.off);
    const x = { why: whyPressures(card, id, r, o), say: tell ? inWords(tell, piston) : '', look: card.look.map(nice), ...base };
    return r.kind === 'fault' ? fault(id, x) : first(id, { ...x, ...(id === 'airflow' && r.off.scHi ? { finds: [...FIRST.airflow.finds, 'over'] } : {}) });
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
    if (has(wet) && !damp) notes.push('The return wet bulb wasn’t used, because it isn’t under the return air.');
    else if (!damp) notes.push('No target for this humidity, because you skipped the return wet bulb.');
    if (a && wetOut > out) notes.push('The supply wet bulb wasn’t used, because it’s over the supply air.');
    if (good) return { kind: 'ok', id: '', name: 'The split is right', why: damp ? 'For this humidity, it’s cooling the air as much as it should.' : 'It’s cooling the air as much as it should.', more: 'If a room is still warm, check that duct.', rows, notes };
    const say = 'The split is ' + n0(r.split) + ' °F, and it should be ' + (damp ? 'about ' + n0(r.target) : 'between 14 and 20') + '.';
    return r.level === 'high' ? first('airflow', { why: 'The air is staying on the coil too long and coming out too cold.', say, look: ['Filter, blower wheel, evaporator coil, blower speed tap', 'Closed registers, collapsed flex, undersized return'], rows, notes })
      : first('cooling', { why: 'The split is lower than it should be' + (damp ? ' for this humidity.' : '.'), say, look: s.did.cool ? ['Airflow and duct losses, when the pressures look right'] : ['Take the pressures next', 'Airflow and duct losses, when the pressures look right'], rows, notes });
  };

  // ---- static pressure
  const AIR = { return: 'tightret', supply: 'tightsup', both: 'tightboth', nosupply: 'nosupply' }, AIRCHECK = { high: 'static', weaksupply: 'weaksupply', slow: 'speed', filter: 'filter', coil: 'filter' };
  const air = s => {
    const v = f => val(s, f), r = RC.rules.airflow({ supply: v('supply'), ret: v('ret'), rated: v('rated'), filter: v('filter'), coil: v('coil') }), rows = [], notes = [];
    if (v('filter') > 0) rows.push({ l: 'Filter', n: 'up to 0.20', v: n2(v('filter')), tone: v('filter') > .2 ? 'off' : 'ok' });
    if (v('coil') > 0) rows.push({ l: 'Coil', n: 'up to 0.30', v: n2(v('coil')), tone: v('coil') > .3 ? 'off' : 'ok' });
    if (r.level === 'waiting') return { ...wait('Need supply and return', 'Both are needed for the total.'), rows };
    const rated = n2(r.rated), total = n2(r.total), over = r.total > r.rated + 1e-9, by = id => r.cards.find(c => c.id === id), lead = r.cards.find(c => c.level === 'fault') || ['high', 'weaksupply', 'slow', 'filter'].map(by).find(Boolean);
    rows.unshift({ l: 'Total static', n: 'up to ' + rated, v: total, tone: over || by('slow') || by('nosupply') ? 'off' : 'ok' });
    if (by('weaksupply') || by('nosupply')) rows.splice(1, 0, { l: 'Supply static', n: by('nosupply') ? '0.10 or more' : '0.15 or more', v: n2(v('supply')), tone: 'off' });
    if (!has(s.v.rated)) notes.push('Rated static counted as 0.50.');
    if (!lead) return { kind: 'ok', id: '', name: 'Airflow has room', why: 'Total static is inside what the blower is rated for.', more: 'If one room is still weak, check that duct.', rows, notes };
    // the lines of the other cards join the list, the filter's first
    const extra = r.cards.filter(c => c !== lead && c.level === 'check').sort((a, b) => (b.id === 'filter') - (a.id === 'filter')).map(c => nice(c.id === 'high' ? c.why : c.name + '. ' + c.why));
    const look = [...extra, ...(lead.look.length ? lead.look.map(nice) : [nice(lead.why)])], side = lead.id === 'return' ? 'return' : 'supply', isOver = 'Total static is ' + total + ', and it should be ' + rated + ' or less.', supplyIs = 'Supply static is only ' + n2(v('supply')) + '.';
    if (lead.level === 'fault') return fault(AIR[lead.id], { rows, notes, look, say: lead.id === 'nosupply' ? supplyIs : isOver,
      why: lead.id === 'both' ? 'Total static is over the rating, and both sides are part of it.' : lead.id === 'nosupply' ? 'The blower isn’t moving air, or the supply side is open somewhere.' : 'Total static is over the rating, and most of it is on the ' + side + ' side.' });
    return first(AIRCHECK[lead.id], { rows, notes, look, say: lead.id === 'high' ? isOver : lead.id === 'filter' ? 'The filter’s pressure drop is ' + n2(v('filter')) + ', and it should be 0.20 or less.' : lead.id === 'weaksupply' ? supplyIs : 'Total static is only ' + total + '.',
      why: { high: 'Total static is a little over what the blower is rated for.', weaksupply: 'Far rooms can come up short, even when their ducts are fine.', slow: 'Static is low, but the supply side holds pressure. The blower may be moving less air than it should.', filter: 'The filter is holding back too much air.' }[lead.id] });
  };

  // ---- a gas furnace: what it burns, and how much it warms the air. Each is a test of its own, and says so when the other one is off too
  const HOT = ['Filter, blower speed tap for heat, dirty blower wheel or coil', 'Closed registers, undersized return', 'A high-limit trip is coming'], COOL = ['Too much air for the fire: the blower speed for heat', 'Under-fired: clock the meter'];
  const burnt = s => RC.rules.gas({ nameplate: val(s, 'gasInput'), dial: has(s.v.gasDial) ? val(s, 'gasDial') : 1, seconds: val(s, 'gasSeconds') }), burning = r => 'It’s burning ' + n0(r.percent) + ' % of its nameplate input.';
  const risen = s => { const back = val(s, 'gasReturn'), out = val(s, 'gasSupply'), up = back === undefined || out === undefined ? null : Math.round((out - back) * 10) / 10; return { up, ...RC.rules.rise({ rise: up, from: val(s, 'riseFrom'), to: val(s, 'riseTo') }) }; };
  const gas = s => {
    const r = burnt(s), t = s.did.rise && C.burns(s) ? risen(s) : { level: 'waiting' }, input = r.input, judged = r.level !== 'waiting', plate = val(s, 'gasInput'), x = { rows: [], notes: [] };
    if (input) x.rows.push({ l: 'Real input', n: plate > 0 ? 'plate ' + group(plate) : '', v: (Math.round(input / 100) * 100).toLocaleString('en-US'), tone: !judged ? '' : r.level === 'good' ? 'ok' : 'off' });
    if (input && !has(s.v.gasDial)) x.notes.push('Counted as the 1 cubic foot dial, because you skipped it.');
    if (!judged) return { ...(input ? wait('Need the nameplate input', 'It says what the furnace should burn.') : { ...wait('Need the time', 'One turn of the dial tells you the input.'), more: 'Time one full turn of the dial.' }), ...x };
    if (r.level === 'good') return { kind: 'ok', id: '', name: 'Input is right', why: burning(r), more: t.level === 'waiting' ? 'Check the temperature rise next.' : t.level === 'good' ? 'The temperature rise is right too.' : 'The temperature rise is off, so settle that next.', ...x };
    const look = [...(r.over ? ['High manifold pressure', 'Wrong orifices', 'A high-altitude kit missing'] : ['Low manifold pressure, undersized gas line, regulator', 'Other appliances running during the clock']),
      ...(t.level === 'fault' ? ['The rise is high too. ' + HOT[0]] : t.level === 'check' ? ['The rise is low too. ' + COOL[0]] : [])];
    return (r.level === 'fault' ? fault : first)(r.over ? 'gashigh' : 'gaslow', { why: burning(r), look, ...x });
  };
  // The rise, on any heat. Only a gas furnace has a range on its plate, so for a heat pump and for electric heat it's numbers only. So it is for a
  // heat pump with a furnace when that range was skipped: then the heat pump was running
  const rise = s => {
    const v = f => val(s, f), t = risen(s), up = t.up, burns = C.burns(s), judged = burns && t.level !== 'waiting', x = { rows: [], notes: [] };
    if (up == null) return wait('Need both air temps', 'The rise is the supply air minus the return air.');
    if (up <= 0) return { kind: 'note', id: '', name: 'Air was read in cooling', why: Math.round(-up) ? 'The supply air is ' + n0(-up) + ' °F colder than the return.' : 'The supply air isn’t warmer than the return.', more: 'Read it again with the heat on.', rows: [{ l: 'Supply under return', n: 'cooling', v: n0(-up) + ' °F', tone: '' }] };
    x.rows.push({ l: 'Temperature rise', n: judged ? v('riseFrom') + ' to ' + v('riseTo') : '', v: n0(up) + ' °F', tone: !judged ? '' : t.level === 'good' ? 'ok' : 'off' });
    const g = burns && s.did.gas ? burnt(s) : { level: 'waiting' }, kit = !burns && !C.isHP(s) && s.did.strips ? electric(s) : {};
    const cfm = kit.making ? RC.rules.stripAir(kit.making, up) : burns && (judged || !C.isHP(s)) ? RC.rules.riseAir(v('gasInput') > 0 ? v('gasInput') : g.input, C.plate(s, 'in').afue, up) : null;
    if (cfm) x.rows.push({ l: 'Air it moves in heat', n: '', v: 'about ' + group(Math.round(cfm / 10) * 10) + ' CFM', tone: '' });
    if (!burns || !judged && C.isHP(s) && (s.skip['rise.riseFrom'] || s.skip['rise.riseTo'])) return { kind: 'note', id: '', name: 'Temperature rise', why: 'Numbers only. It doesn’t judge heat yet.', numbersOnly: true, ...x };
    if (!judged) return { ...wait('Need the rise on the plate', 'It says how much warmer the air should get.'), ...x };
    const why = 'The rise is ' + n0(up) + ' °F, and its plate says ' + v('riseFrom') + ' to ' + v('riseTo') + '.', off = g.level === 'check' || g.level === 'fault';
    if (t.level === 'fault') return fault('hotrise', { why, look: [...HOT, ...(off ? [burning(g) + ' Check the gas pressure too'] : [])], ...x });
    if (t.level === 'check') return first('lowrise', { why, look: [COOL[0], off ? burning(g) + ' Check the gas pressure too' : g.level === 'good' ? 'The input is right, so it isn’t the gas' : COOL[1]], ...x });
    return { kind: 'ok', id: '', name: 'Temperature rise is right', why, more: g.level === 'good' ? 'What it burns is right too.' : off ? 'What it burns is off, so settle that next.' : 'Clock the meter to know what it burns.', ...x };
  };

  // ---- a gas furnace's flame sensor, igniter and gas pressure. The limits and where they're from: js/rules/furnace.js
  const brand = s => { const b = C.gasIn(s) ? C.plate(s, 'in').brand : ''; return RC.plate.BRANDS[b] ? b : ''; }, called = b => { const n = RC.plate.BRANDS[b]; return (/^[AEIOU]/.test(n) ? 'an ' : 'a ') + n; }, is = x => minus(String(+x.toFixed(2)));
  const normal = (s, r, range) => 'Normal' + (r.own ? ' on ' + called(brand(s)) : '') + ' is ' + range + '.';
  // what it leaned on, when the brand has no numbers of its own
  const anyBrand = (s, r) => r.own ? [] : [(brand(s) ? 'Nothing was found for ' + called(brand(s)) : 'The furnace’s brand isn’t on the call') + ', so this goes by what’s normal on any furnace.'];
  const flame = s => {
    const signal = val(s, 'flame'), r = RC.rules.flame({ brand: brand(s), signal });
    if (r.level === 'waiting') return wait('Need the flame signal', 'It says how well the sensor sees the flame.');
    const x = { why: 'The flame signal is ' + is(signal) + ' µA. ' + normal(s, r, is(r.from) + ' or more'), notes: anyBrand(s, r) };
    return r.level === 'fault' ? fault('flame', x) : r.level === 'check' ? first('flamelow', { ...x, look: ['Clean the sensor with fine steel wool, then read it again', 'The sensor’s wire and the burner’s ground'] })
      : { kind: 'ok', id: '', name: 'Flame sensor looks right', more: 'Nothing to do here.', ...x };
  };
  const ignite = s => {
    const open = get(s, 'ohms') === 'OL', ohms = open ? undefined : val(s, 'ohms'), r = RC.rules.igniter({ brand: brand(s), ohms, open });
    if (r.level === 'waiting') return wait('Need its ohms', 'They say if the igniter is still in one piece.');
    const x = { why: 'The igniter reads ' + (open ? 'OL' : is(ohms) + ' Ω') + '. ' + normal(s, r, r.from + ' to ' + r.to), notes: anyBrand(s, r) };
    return r.level === 'fault' ? fault('igniter', x) : r.level === 'check' ? first('ignoff', { ...x, look: ['Read it again, unplugged and cool', 'Look for a crack or a white spot', 'An older one can read higher'] })
      : { kind: 'ok', id: '', name: 'Igniter looks right', more: 'It can still have a crack, so look it over.', ...x };
  };
  const pressed = s => RC.rules.gasPressure({ brand: brand(s), fuel: get(s, 'fuel'), manifold: val(s, 'manifold'), inlet: val(s, 'inlet'), plate: val(s, 'onPlate') });
  const press = s => {
    const r = pressed(s), a = r.inlet, b = r.manifold, x = { notes: [] };
    if (a.level === 'waiting' && b.level === 'waiting') return wait('Need the gas pressure', 'The manifold, the inlet, or both.');
    if (!has(get(s, 'fuel'))) x.notes.push('Counted as natural gas, because ' + (s.skip['press.fuel'] ? 'you skipped it.' : 'it hasn’t been said.'));
    if (a.level !== 'waiting') x.notes.push(...anyBrand(s, r));
    const alone = a.level === 'waiting' ? 'The inlet pressure isn’t in, so this is only the manifold.' : b.level === 'waiting' ? 'The manifold pressure isn’t in, so this is only the inlet.' : '', say = t => [t, alone].filter(Boolean).join(' ');
    // an inlet that's off leads: the manifold can't be right without it
    if (a.level === 'low' || a.level === 'high') return fault(a.level === 'low' ? 'gasin' : 'gasover', { why: say('The inlet pressure is ' + is(val(s, 'inlet')) + ' in, and ' + (r.own ? 'on ' + called(brand(s)) + ' ' : '') + 'it should be ' + a.from + ' to ' + a.to + '.'), ...x });
    if (b.level === 'low' || b.level === 'high') return fault(b.level === 'low' ? 'gaslow' : 'gashigh', { why: say('The manifold pressure is ' + is(val(s, 'manifold')) + ' in, and ' + (val(s, 'onPlate') > 0 ? 'its plate says ' : 'it should be ') + is(r.should) + '.'), ...x });
    return { kind: 'ok', id: '', name: 'Gas pressure looks right', why: alone ? 'It’s where it should be.' : 'Manifold and inlet are both where they should be.', more: alone || 'Nothing to do here.', ...x };
  };

  // ---- electric heat strips. The limits: js/rules/strips.js
  const electric = s => RC.rules.strips({ size: val(s, 'kit'), volts: val(s, 'kitVolts'), amps: val(s, 'kitAmps') });
  const strips = s => {
    const r = electric(s), size = val(s, 'kit'), volts = val(s, 'kitVolts');
    if (r.level === 'waiting') return wait('Need its size, volts and amps', 'Together they say how much heat it makes.');
    const why = 'They’re making ' + n1(r.making) + ' of their ' + is(size) + ' kW.', x = { rows: [{ l: 'What it should pull', n: '', v: n1(r.should) + ' A', tone: '' }, { l: 'Heat they make', n: 'of ' + is(size) + ' kW', v: n1(r.making) + ' kW', tone: r.level === 'good' ? 'ok' : 'off' }] };
    if (r.level === 'over') return first('kit', { why: 'They’re pulling ' + is(val(s, 'kitAmps')) + ' A. That’s more than a kit that size can pull.', look: ['Check the size on its label'], ...x });
    if (r.level !== 'good') return fault(r.level === 'none' ? 'nostrips' : 'strips', { why, ...x });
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
    return { kind: 'ok', id: '', name: 'The bypass keeps up', why: 'With one zone calling, the extra air has somewhere to go.', more: 'Nothing to do here.', rows };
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
    comp: () => C.HAS.comp, press: () => C.HAS.press, air: s => ['supply', 'ret', 'rated', 'filter', ...(C.flow(s, 'air').includes('coil') ? ['coil'] : [])],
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
  RC.answers = {
    FIRST, get: (s, id) => ({ check: id, look: [], rows: [], notes: [], finds: [], why: '', say: '', more: '', ...RUN[id](s, id) }),
    // rows of what was typed: { field, l (label), n (its normal range), v }
    typed: (s, id) => {
      const range = RANGE[id] ? RANGE[id](s) : {};
      const list = C.CAPS[id] ? (has(s.v[id + 'Amps']) && has(s.v[id + 'Volts']) ? ['Rated', 'Amps', 'Volts'] : C.flow(s, id).map(f => f.slice(id.length))).map(k => id + k) : (TYPED[id] || (x => C.flow(x, id)))(s);
      return list.map(f => ({ field: f, l: C.FIELDS[f].row || C.FIELDS[f].label, n: range[f] || '', v: shownValue(s, f) }));
    },
    shownValue
  };
})(window.RC = window.RC || {});
