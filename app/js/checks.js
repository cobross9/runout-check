// What can be checked, what each check asks for, and in what order.
// A system keeps one set of readings (sys.v), so nothing is asked twice: the return air of the split is the same one the
// pressures use. sys.skip holds what was skipped, sys.did which checks were taken. On the pages a check is called a test.
(RC => {
  const num = (label, unit, hint, more) => ({ label, unit, hint, ...more }), pick = (label, hint, choices, row) => ({ label, hint, choices, row });
  const BURNERS = 'With the burners on. On a two-stage or modulating one, on high.', PLATE_RISE = 'On the furnace’s nameplate. On a two-stage, for the stage it’s on.';
  // more: abs = a gauge may show it as a minus, minus = it can really be under zero, ol = the meter can also say OL there, which is an answer
  const FIELDS = {
    refr: pick('Which refrigerant?', '', RC.pt.ORDER.map(k => [k, RC.pt.name(k)]), 'Refrigerant'),
    suction: num('Suction pressure', 'psi', 'At the big line’s service port.'),
    head: num('Head pressure', 'psi', 'At the small line’s service port.'),
    outdoor: num('Outdoor temp', '°F', 'In the shade, near the unit.'),
    suctionLine: num('Suction line temp', '°F', 'Clamp the big line at the service valve.'),
    liquidLine: num('Liquid line temp', '°F', 'Clamp the small line at the service valve.'),
    meter: pick('TXV or piston?', 'At the evaporator coil.', [['txv', 'TXV or EEV'], ['piston', 'Piston']], 'Metering device'),
    returnAir: num('Return air temp', '°F', 'Where the air goes back in.'),
    wetBulb: num('Return wet bulb', '°F', 'Same spot, with the wet sock on.'),
    stages: pick('One speed, two-stage or inverter?', 'It changes what the pressures should be.', [['1', 'One speed'], ['2', 'Two-stage'], ['v', 'Inverter']], 'Compressor'),
    supplyAir: num('Supply air temp', '°F', 'Right after the coil.'),
    supplyWet: num('Supply wet bulb', '°F', 'Same spot as the supply temp.'),
    rla: num('Nameplate RLA', 'A', 'On the condenser’s nameplate.'),
    amps: num('Running amps', 'A', 'Clamp the common wire while it runs.'),
    lra: num('Nameplate LRA', 'A', 'Right beside RLA.'),
    startAmps: num('Starting amps', 'A', 'The meter’s inrush reading as it starts.'),
    // Total static is over everything outside the unit's cabinet. The coil and the filter sit outside a furnace, so they count too (Goodman
    // MH95 manual, page 32). An air handler has its coil inside (hint, below)
    supply: num('Supply static', 'in', 'Between the furnace and the coil.', { abs: true }),
    ret: num('Return static', 'in', 'Between the filter and the unit.', { abs: true }),
    rated: num('Rated static', 'in', 'On the unit’s nameplate.', { abs: true }),
    filter: num('Filter pressure drop', 'in', 'Across the filter.', { abs: true }),
    coil: num('Coil pressure drop', 'in', 'Across the evaporator coil, when it’s dry.', { abs: true }),
    gasInput: num('Nameplate input', 'BTU', 'On the furnace’s nameplate.'),
    gasDial: pick('Which dial did you time?', 'On the gas meter.', [['0.5', '½ cubic foot'], ['1', '1 cubic foot'], ['2', '2 cubic feet']], 'Dial'),
    gasSeconds: num('Seconds for one turn', 'sec', 'Time one full turn of the dial, with all other gas off. On a two-stage, on high.'),
    gasReturn: num('Return air temp', '°F', 'Where the air goes back in, with the heat on.'),
    gasSupply: num('Supply air temp', '°F', 'Out of sight of the heat exchanger.'),
    riseFrom: num('Lowest temperature rise', '°F', PLATE_RISE),
    riseTo: num('Highest temperature rise', '°F', PLATE_RISE),
    flame: num('Flame signal', 'µA', 'In line with the sensor’s wire, with the burners on.'),
    ohms: num('Igniter ohms', 'Ω', 'Unplugged and cool. If it lights with a spark, skip this one.', { ol: true }),
    fuel: pick('Natural gas or propane?', '', [['ng', 'Natural gas'], ['lp', 'Propane']], 'Gas'),
    manifold: num('Manifold pressure', 'in', BURNERS),
    inlet: num('Inlet pressure', 'in', BURNERS),
    onPlate: num('Manifold on the plate', 'in', 'On the furnace’s nameplate.'),
    kit: num('Heat kit size', 'kW', 'On the heat kit’s label.'),
    kitVolts: num('Volts', 'V', 'At the kit, while it runs.'),
    kitAmps: num('Amps', 'A', 'One wire to the strips, with all of them on. With two breakers, add them up.'),
    zoneExtra: pick('Where does the extra air go?', '', [['bypass', 'Bypass damper'], ['dump', 'Dump zone'], ['none', 'No bypass']], 'Extra air'),
    zoneSet: num('Bypass setpoint', 'in', 'The pressure where the bypass starts to open.', { abs: true }),
    zoneSupply: num('Supply static', 'in', 'With only one zone calling.', { abs: true }),
    zoneReturn: num('Return static', 'in', 'With only one zone calling.', { abs: true }),
    zoneAir: num('Supply air temp', '°F', 'With only the smallest zone calling.'),
    heatSuction: num('Suction pressure', 'psi', 'Not during a defrost, or right after one.'),
    heatHead: num('Head pressure', 'psi', 'With the heat on for 15 minutes.'),
    heatOutdoor: num('Outdoor temp', '°F', 'In the shade, near the unit.', { minus: true }),
    heatReturn: num('Return air temp', '°F', 'Where the air goes back in.')
  };
  const CAPS = { cap: 'Compressor', capf: 'Condenser fan', capb: 'Blower', capi: 'Inducer' };
  for (const id in CAPS) Object.assign(FIELDS, {
    [id + 'Rated']: num('Rated size', 'µF', 'Printed on the side of the can.'),
    [id + 'Measured']: num('Measured size', 'µF', 'While it runs, or with the power off and the capacitor discharged. No number? Skip it and use amps and volts.'),
    [id + 'Amps']: num('Start wire amps', 'A', 'Clamp the motor’s start wire.'),
    [id + 'Volts']: num('Volts across it', 'V', 'Across that side, while it runs.')
  });

  // a lone point or minus isn't a number yet
  const n = x => Number(x), has = x => x !== undefined && x !== null && !/^-?\.?$/.test(x);
  const unit = (s, place) => s.units[place], plate = (s, place) => unit(s, place) ? RC.plate.read(unit(s, place), place) : {};
  // No indoor unit yet counts as a gas furnace. burns: gas makes the heat, as far as the call says. With a heat pump outside it takes a furnace to
  // say so, or the range off a furnace's plate
  const isHP = s => !!unit(s, 'out') && unit(s, 'out').kind === 'hp', gasIn = s => !unit(s, 'in') || unit(s, 'in').kind === 'furnace', burns = s => gasIn(s) && (!isHP(s) || !!unit(s, 'in') || has(s.v.riseFrom) || has(s.v.riseTo));
  // the air of the temperature rise, with the supply warmer than the return
  const warmer = s => has(s.v.gasSupply) && has(get(s, 'gasReturn')) && n(s.v.gasSupply) > n(get(s, 'gasReturn'));

  // What a reading is worth: typed in a check first, then what the plates say
  const fromPlate = {
    refr: s => plate(s, 'out').refr || '', stages: s => plate(s, 'out').stages || '',
    meter: s => plate(s, 'coil').meter || plate(s, 'in').meter || '',
    rla: s => (unit(s, 'out') || {}).rla || '', lra: s => (unit(s, 'out') || {}).lra || '',
    gasInput: s => { const k = plate(s, 'in').kbtu; return k && unit(s, 'in').kind === 'furnace' ? String(k * 1000) : ''; },
    // not from a plate: the return air with the heat on is the same one for the rise and for the heating pressures, whichever asked first
    gasReturn: s => has(s.v.heatReturn) ? s.v.heatReturn : '',
    heatReturn: s => has(s.v.gasReturn) && n(s.v.gasSupply) > n(s.v.gasReturn) ? s.v.gasReturn : ''
  };
  const get = (s, f) => has(s.v[f]) ? s.v[f] : fromPlate[f] ? fromPlate[f](s) : '';
  const val = (s, f) => { const x = get(s, f); return has(x) ? n(x) : undefined; };

  // The live app's own starting values stand in for what was skipped: a TXV, 78 °F return air, no wet bulb, speeds not known
  const cooling = (s, change) => {
    const at = f => val(s, f);
    return { refr: get(s, 'refr'), suction: at('suction'), head: at('head'), outdoor: at('outdoor'), suctionLine: at('suctionLine'), liquidLine: at('liquidLine'),
      returnAir: has(get(s, 'returnAir')) ? at('returnAir') : 78, wetBulb: at('wetBulb') || 0, meter: get(s, 'meter') || 'txv', stages: get(s, 'stages') || 'u',
      amps: at('amps') || 0, rla: at('rla') || 0, heatPump: isHP(s), ...change };
  };
  // Return air, wet bulb and the speeds are asked only when one of them could change the answer: the rule is run over every
  // likely value, and if the kind or the name of the answer moves, it's worth asking.
  const told = new Map();
  const couldChange = (s, f) => {
    const o = cooling(s), key = f + JSON.stringify(o);
    if (told.has(key)) return told.get(key);
    const say = c => { const r = RC.rules.cooling({ ...o, ...c }); return r.kind + r.cards.map(x => x.kind + x.name).join(); }, now = say({}), tries = [];
    if (f === 'returnAir') for (let t = 60; t <= 95; t++) tries.push({ returnAir: t });
    if (f === 'wetBulb') for (let t = 50; t < o.returnAir; t++) tries.push({ wetBulb: t });
    if (f === 'stages') tries.push({ stages: '1' }, { stages: '2' }, { stages: 'v' });
    const yes = tries.some(c => say(c) !== now);
    if (told.size > 400) told.clear();
    told.set(key, yes);
    return yes;
  };

  // The questions of a check, in order. One is left out when the plates answer it or when it can't matter.
  const asked = (s, f) => has(s.v[f]) || !fromPlate[f] || !has(fromPlate[f](s));
  const capFlow = id => s => [id + 'Rated', id + 'Measured', ...(!has(s.v[id + 'Measured']) && (s.skip[id + '.' + id + 'Measured'] || has(s.v[id + 'Amps']) || has(s.v[id + 'Volts'])) || has(s.v[id + 'Amps']) && has(s.v[id + 'Volts']) ? [id + 'Amps', id + 'Volts'] : [])];
  const FLOW = {
    cap: capFlow('cap'), capf: capFlow('capf'), capb: capFlow('capb'), capi: capFlow('capi'),
    comp: s => ['rla', 'amps', 'lra', 'startAmps'].filter(f => asked(s, f)),
    cool: s => {
      const ready = has(get(s, 'refr')) && val(s, 'suction') >= 20 && val(s, 'head') >= 60 && has(s.v.outdoor), lines = has(s.v.suctionLine) || has(s.v.liquidLine);
      const worth = f => has(s.v[f]) || ready && !has(get(s, f)) && couldChange(s, f);
      return [asked(s, 'refr') && 'refr', 'suction', 'head', 'outdoor', 'suctionLine', 'liquidLine', asked(s, 'meter') && lines && 'meter', worth('returnAir') && 'returnAir', worth('wetBulb') && 'wetBulb', worth('stages') && 'stages'].filter(Boolean);
    },
    split: () => ['returnAir', 'wetBulb', 'supplyAir', 'supplyWet'],
    // the coil's own drop only with a gas furnace: an air handler has its coil inside, so it's no part of the static there
    air: s => ['supply', 'ret', 'filter', ...(gasIn(s) && (has(s.v.coil) || (val(s, 'supply') + val(s, 'ret')) > 1.2 * (val(s, 'rated') || .5)) ? ['coil'] : [])],
    flame: () => ['flame'], ignite: () => ['ohms'], press: () => ['fuel', 'manifold', 'inlet'], strips: () => ['kit', 'kitVolts', 'kitAmps'],
    // only a gas furnace has a range on its plate
    rise: s => [asked(s, 'gasReturn') && 'gasReturn', 'gasSupply', ...(burns(s) && warmer(s) || has(s.v.riseFrom) || has(s.v.riseTo) ? ['riseFrom', 'riseTo'] : [])].filter(Boolean),
    gas: s => [asked(s, 'gasInput') && 'gasInput', 'gasDial', 'gasSeconds'].filter(Boolean),
    zone: s => ['zoneExtra', ...(s.v.zoneExtra === 'bypass' ? ['zoneSet', 'zoneSupply', 'zoneReturn', 'zoneAir'] : [])],
    heat: s => [asked(s, 'refr') && 'refr', 'heatSuction', 'heatHead', 'heatOutdoor', asked(s, 'heatReturn') && 'heatReturn'].filter(Boolean)
  };
  const LIST = {
    cap: { name: 'Compressor capacitor', pic: 'capacitor-new' }, capf: { name: 'Condenser fan capacitor', pic: 'capacitor-new' },
    capb: { name: 'Blower capacitor', pic: 'capacitor-single-new' }, capi: { name: 'Inducer capacitor', pic: 'capacitor-single-new' },
    flame: { name: 'Flame sensor', pic: 'flame-sensor' }, ignite: { name: 'Igniter', pic: 'igniter' }, press: { name: 'Gas pressure', pic: 'gas-valve' }, strips: { name: 'Heat strips', pic: 'heat-strips' },
    comp: { name: 'Compressor amps', pic: 'compressor' }, cool: { name: 'Pressures', pic: 'refrigerant' }, split: { name: 'Temperature split', pic: 'supply-register' }, air: { name: 'Airflow', pic: 'filter-new' },
    rise: { name: 'Temperature rise', pic: 'supply-register' }, gas: { name: 'Gas input', pic: 'gas-furnace' }, zone: { name: 'Zones', pic: 'duct-joint-sealed' }, heat: { name: 'Heating pressures', pic: 'outdoor-unit' }
  };
  // Every number that belongs to a test, also the ones only See the numbers shows. Gas input goes by natural gas or propane too, but it never
  // asks for it by itself
  const HAS = {
    ...Object.fromEntries(Object.keys(CAPS).map(id => [id, ['Rated', 'Measured', 'Amps', 'Volts'].map(k => id + k)])),
    flame: ['flame'], ignite: ['ohms'], press: ['fuel', 'manifold', 'inlet', 'onPlate'], strips: ['kit', 'kitVolts', 'kitAmps'], comp: ['rla', 'amps', 'lra', 'startAmps'],
    cool: ['refr', 'suction', 'head', 'outdoor', 'suctionLine', 'liquidLine', 'meter', 'returnAir', 'wetBulb', 'stages'], split: ['returnAir', 'wetBulb', 'supplyAir', 'supplyWet'], air: ['supply', 'ret', 'rated', 'filter', 'coil'],
    rise: ['gasReturn', 'gasSupply', 'riseFrom', 'riseTo'], gas: ['gasInput', 'gasDial', 'gasSeconds', 'fuel'], zone: ['zoneExtra', 'zoneSet', 'zoneSupply', 'zoneReturn', 'zoneAir'], heat: ['refr', 'heatSuction', 'heatHead', 'heatOutdoor', 'heatReturn']
  };

  // ---- heating and cooling
  const fits = (s, id) => id === 'strips' ? !gasIn(s) || !unit(s, 'in') && isHP(s) : /^(gas|capi|flame|ignite|press)$/.test(id) ? gasIn(s) : id === 'heat' ? isHP(s) : true;
  // The tests on What are you checking?, in the owner's order, and never more than seven: what's left over is behind More tests. cap stands
  // for the four motors, pt is the chart. Nothing in here goes by what was taken, so a test never moves on the page
  const tests = (s, side) => {
    const furnace = ['flame', 'ignite', 'press', 'rise', 'gas', 'cap', 'air'], fit = list => list.filter(id => !LIST[id] || id === 'cap' || fits(s, id));
    if (side !== 'heat') return { list: ['cool', 'split', 'cap', 'comp', 'air', 'pt'], more: [] };
    return isHP(s) ? { list: fit(['heat', 'rise', 'strips', 'cap', 'comp', 'air', 'pt']), more: fit(['flame', 'ignite', 'press', 'gas']) } : { list: gasIn(s) ? furnace : ['strips', 'rise', 'cap', 'air'], more: [] };
  };
  // Which motor?, that side's first. A heat pump's outdoor ones run in heat too
  const motors = (s, side) => (side === 'heat' && !isHP(s) ? ['capb', 'capi', 'cap', 'capf'] : ['cap', 'capf', 'capb', 'capi']).filter(id => fits(s, id));
  // How a test stands: found (it found something, or still needs a number), fine, read (it only shows numbers, or what it found was left
  // out), or nothing yet. Zones stand with the airflow, and with several motors the worst one leads
  const stands = (s, id) => { if (!s.did[id]) return ''; const k = RC.answers.get(s, id).kind, bad = k === 'fault' || k === 'check'; return k === 'wait' || RC.checks.gaps(s, id).length || bad && !s.left[id] ? 'found' : k === 'ok' ? 'fine' : 'read'; };
  const mark = (s, id) => { const all = (id === 'cap' ? Object.keys(CAPS) : id === 'air' ? ['air', 'zone'] : LIST[id] ? [id] : []).map(x => stands(s, x)); return ['found', 'fine', 'read'].find(m => all.includes(m)) || ''; };

  // ---- taking a test off the call: its numbers, what was skipped, and what was said about its answer. A number another test on the call has stays.
  // (Its picture goes in js/pages/found.js.)
  const LENT = { gasReturn: ['heat', 'heatReturn'], heatReturn: ['rise', 'gasReturn'] };
  const takeOut = (s, id) => {
    const others = Object.keys(LIST).filter(x => x !== id && s.did[x]);
    for (const f of HAS[id]) if (has(s.v[f]) && !others.some(x => HAS[x].includes(f))) {
      // the return air another test went by gets that test's name
      const [test, name] = LENT[f] || []; if (test && s.did[test] && !has(s.v[name]) && get(s, name) === s.v[f]) s.v[name] = s.v[f];
      delete s.v[f];
    }
    for (const k of Object.keys(s.skip)) if (k.startsWith(id + '.')) delete s.skip[k];
    for (const box of ['did', 'left', 'fixes', 'old']) if (s[box]) delete s[box][id];
  };
  // Supply air warmer than the return: the heat was on, so the two temperatures of a split are the rise. Not when the rise has its own already
  const toRise = s => {
    const back = s.v.returnAir, out = s.v.supplyAir;
    if (RC.rules.split({ returnAir: n(back), supplyAir: n(out) }).level !== 'reversed' || has(s.v.gasReturn) || has(s.v.gasSupply)) return false;
    takeOut(s, 'split'); Object.assign(s.v, { gasReturn: back, gasSupply: out }); s.did.rise = 1; for (const f of ['gasReturn', 'gasSupply']) delete s.skip['rise.' + f];
    return true;
  };

  // the picture of one question, when it isn't the check's own
  const PICS = { meter: 'evaporator-coil', wetBulb: 'supply-register', returnAir: 'supply-register', stages: 'compressor', coil: 'evaporator-coil', riseFrom: 'gas-furnace', riseTo: 'gas-furnace', onPlate: 'gas-furnace' };

  // A few of them see more in the same number than the check it was first typed for
  const HINTS = { 'cool.wetBulb': 'A piston’s superheat depends on it.' };
  // The rise goes with what makes the heat. The 10 minutes: Goodman RS6612022R1 (service manual)
  const hint = (s, id, f) => id === 'air' && f === 'supply' && !gasIn(s) ? 'Right after the air handler.' : id === 'rise' && f === 'gasReturn' && burns(s) ? 'After 10 minutes of heat.'
    : id === 'rise' && f === 'gasSupply' && !burns(s) ? isHP(s) ? FIELDS.supplyAir.hint : 'Out of sight of the heat strips.'
    : id === 'rise' && /^rise/.test(f) && isHP(s) ? FIELDS[f].hint + ' Skip it if the heat pump was running.' : HINTS[id + '.' + f] || FIELDS[f].hint;
  const open = (s, id) => FLOW[id](s).filter(f => !has(s.v[f]) && !s.skip[id + '.' + f]);

  RC.checks = {
    LIST, FIELDS, CAPS, HAS, ORDER: Object.keys(LIST), has, get, val, plate, isHP, gasIn, burns, cooling, couldChange, tests, motors, stands, mark, takeOut, toRise, hint, fits,
    name: id => LIST[id].name,
    flow: (s, id) => FLOW[id](s),
    // what a check still wants: neither answered nor skipped
    open, next: (s, id) => open(s, id)[0] || '',
    pic: (id, f) => (id === 'cool' || /^(coil|onPlate|rise(From|To))$/.test(f)) && PICS[f] || LIST[id].pic,
    taken: s => Object.keys(LIST).filter(id => s.did[id]),
    // the numbers a check still wants, a skipped one too when it can't answer without it
    gaps: (s, id) => { const need = open(s, id); return RC.answers.get(s, id).kind === 'wait' ? FLOW[id](s).filter(f => need.includes(f) || !has(s.v[f])) : need; },
    // a number a picture can give: what's on the meter app's screens, and the starting amps on a photo of the meter
    shown: f => /^(suction|head|suctionLine|liquidLine|returnAir|wetBulb|supplyAir|supplyWet|startAmps|heatSuction|heatHead|heatReturn|gasReturn|gasSupply|cap[fbi]?(Rated|Measured|Amps|Volts))$/.test(f),
    // the numbers still missing, over every check that was started, in order
    missing: s => Object.keys(LIST).filter(id => s.did[id]).flatMap(id => RC.checks.gaps(s, id).map(f => ({ check: id, field: f }))),
    // the questions before this one that were left blank
    skipped: (s, id, f) => { const all = FLOW[id](s); for (const x of all.slice(0, Math.max(0, all.indexOf(f)))) if (!has(s.v[x])) s.skip[id + '.' + x] = 1; },
    // one answer goes in: typed, picked or left blank. A check counts as taken once something was typed for it.
    put: (s, id, f, value) => {
      const to = LENT[f] && !has(s.v[f]) && has(get(s, f)) ? LENT[f][1] : f; // the same number, under the name of the test that asked first
      if (value !== undefined) { if (value === '') delete s.v[to]; else s.v[to] = value; }
      if (has(s.v[to])) { s.did[id] = 1; delete s.skip[id + '.' + f]; }
      else { delete s.v[to]; s.skip[id + '.' + f] = 1; if (!FLOW[id](s).some(x => has(s.v[x]))) { delete s.did[id]; Object.keys(s.skip).filter(k => k.startsWith(id + '.')).forEach(k => { delete s.skip[k]; }); } }
    }
  };
})(window.RC = window.RC || {});
