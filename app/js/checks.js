// What can be checked, what each check asks for, and in what order.
// A system keeps one set of readings (sys.v), so nothing is asked twice: the return air of the split is the same one the
// pressures use. sys.skip holds what was skipped, sys.did which checks were taken.
(RC => {
  const num = (label, unit, hint, more) => ({ label, unit, hint, ...more }), pick = (label, hint, choices, row) => ({ label, hint, choices, row });
  // more: abs = a gauge may show it as a minus, minus = it can really be under zero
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
    supply: num('Supply static', 'in', 'In the supply plenum, after the coil.', { abs: true }),
    ret: num('Return static', 'in', 'At the cabinet, before the filter.', { abs: true }),
    rated: num('Rated static', 'in', 'On the unit’s nameplate.', { abs: true }),
    filter: num('Filter pressure drop', 'in', 'Across the filter.', { abs: true }),
    coil: num('Coil pressure drop', 'in', 'Across the evaporator coil, when it’s dry.', { abs: true }),
    gasInput: num('Nameplate input', 'BTU', 'On the furnace’s nameplate.'),
    gasDial: pick('Which dial did you time?', 'On the gas meter.', [['0.5', '½ cubic foot'], ['1', '1 cubic foot'], ['2', '2 cubic feet']], 'Dial'),
    gasSeconds: num('Seconds for one turn', 'sec', 'Time one full turn of the dial, with all other gas off.'),
    gasReturn: num('Return air temp', '°F', 'Where the air goes back in, with the heat on.'),
    gasSupply: num('Supply air temp', '°F', 'Out of sight of the heat exchanger.'),
    riseFrom: num('Lowest temperature rise', '°F', 'On the furnace’s nameplate.'),
    riseTo: num('Highest temperature rise', '°F', 'On the furnace’s nameplate.'),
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
  const isHP = s => !!unit(s, 'out') && unit(s, 'out').kind === 'hp', gasIn = s => !unit(s, 'in') || unit(s, 'in').kind === 'furnace';

  // What a reading is worth: typed in a check first, then what the plates say
  const fromPlate = {
    refr: s => plate(s, 'out').refr || '', stages: s => plate(s, 'out').stages || '',
    meter: s => plate(s, 'coil').meter || plate(s, 'in').meter || '',
    rla: s => (unit(s, 'out') || {}).rla || '', lra: s => (unit(s, 'out') || {}).lra || '',
    gasInput: s => { const k = plate(s, 'in').kbtu; return k && unit(s, 'in').kind === 'furnace' ? String(k * 1000) : ''; },
    // not from a plate: with the supply warmer than the return the heat was on, so that return air is the one of the heating pressures too
    heatReturn: s => has(s.v.returnAir) && n(s.v.supplyAir) > n(s.v.returnAir) ? s.v.returnAir : ''
  };
  const get = (s, f) => has(s.v[f]) ? s.v[f] : fromPlate[f] ? fromPlate[f](s) : '';
  const val = (s, f) => { const x = get(s, f); return has(x) ? n(x) : undefined; };
  // Is a heat pump's heat on? Its supply air is warmer than the return then. Cooling that does nothing can read a degree or two warmer too,
  // so that close it only counts when it ran in heating last. back and out: the two temperatures, when they aren't in the call yet
  const heatOn = (s, back = val(s, 'returnAir'), out = val(s, 'supplyAir')) => { if (!isHP(s)) return false; const r = RC.rules.split({ returnAir: back, supplyAir: out }); return r.level === 'reversed' || s.run === 'heat' && r.split < 0; };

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
    // with a heat pump's heat on it's the two temperatures and the rise, so the wet bulbs aren't asked
    split: s => heatOn(s) ? ['returnAir', 'supplyAir'] : ['returnAir', 'wetBulb', 'supplyAir', 'supplyWet'],
    air: s => ['supply', 'ret', 'filter', ...(has(s.v.coil) || (val(s, 'supply') + val(s, 'ret')) > 1.2 * (val(s, 'rated') || .5) ? ['coil'] : [])],
    gas: s => [asked(s, 'gasInput') && 'gasInput', 'gasDial', 'gasSeconds', 'gasReturn', 'gasSupply', ...(has(s.v.gasSupply) && has(s.v.gasReturn) || has(s.v.riseFrom) || has(s.v.riseTo) ? ['riseFrom', 'riseTo'] : [])].filter(Boolean),
    zone: s => ['zoneExtra', ...(s.v.zoneExtra === 'bypass' ? ['zoneSet', 'zoneSupply', 'zoneReturn', 'zoneAir'] : [])],
    heat: s => [asked(s, 'refr') && 'refr', 'heatSuction', 'heatHead', 'heatOutdoor', asked(s, 'heatReturn') && 'heatReturn'].filter(Boolean)
  };
  const LIST = {
    cap: { name: 'Compressor capacitor', pic: 'capacitor-new' }, capf: { name: 'Condenser fan capacitor', pic: 'capacitor-new' },
    capb: { name: 'Blower capacitor', pic: 'capacitor-single-new' }, capi: { name: 'Inducer capacitor', pic: 'capacitor-single-new' },
    comp: { name: 'Compressor amps', sub: 'Running and starting', pic: 'compressor' }, cool: { name: 'Pressures', sub: 'Superheat and subcooling', pic: 'refrigerant' },
    split: { name: 'Temperature split', sub: 'Return and supply air', pic: 'supply-register' }, air: { name: 'Airflow', sub: 'Static pressure', pic: 'filter-new' },
    gas: { name: 'Gas input', sub: 'Clock the meter', pic: 'gas-furnace' }, zone: { name: 'Zones', sub: 'When only one is calling', pic: 'duct-joint-sealed' },
    heat: { name: 'Heating pressures', sub: 'Heat pump, with the heat on', pic: 'outdoor-unit' }
  };
  // the picture of one question, when it isn't the check's own
  const PICS = { meter: 'evaporator-coil', wetBulb: 'supply-register', returnAir: 'supply-register', stages: 'compressor', gasDial: 'gas-furnace', coil: 'evaporator-coil' };

  // A few of them see more in the same number than the check it was first typed for
  const HINTS = { 'cool.wetBulb': 'A piston’s superheat depends on it.' };
  const open = (s, id) => FLOW[id](s).filter(f => !has(s.v[f]) && !s.skip[id + '.' + f]);

  RC.checks = {
    LIST, FIELDS, CAPS, ORDER: Object.keys(LIST), has, get, val, plate, isHP, heatOn, cooling, couldChange,
    // what a check on this system is called
    name: (s, id) => id === 'split' && heatOn(s) ? 'Temperature rise' : LIST[id].name,
    flow: (s, id) => FLOW[id](s),
    // what a check still wants: neither answered nor skipped
    open, next: (s, id) => open(s, id)[0] || '',
    hint: (id, f) => HINTS[id + '.' + f] || FIELDS[f].hint,
    pic: (id, f) => id === 'cool' || f === 'gasDial' || f === 'coil' ? PICS[f] || LIST[id].pic : LIST[id].pic,
    // the checks that make sense on this system
    fits: (s, id) => id === 'gas' || id === 'capi' ? gasIn(s) : id === 'heat' ? isHP(s) : true,
    taken: s => Object.keys(LIST).filter(id => s.did[id]),
    // the first number a check still wants, a skipped one too when it can't answer without it. With both air temps of a furnace in and the gas
    // meter not timed, that's the rise on its plate
    gaps: (s, id) => { const need = open(s, id), rise = id === 'gas' && has(s.v.gasReturn) && has(s.v.gasSupply) && !has(s.v.gasSeconds); if (RC.answers.get(s, id).kind !== 'wait') return need; return FLOW[id](s).filter(f => need.includes(f) || !has(s.v[f]) && !(rise && /^gas/.test(f))); },
    // a number a picture can give: what's on the meter app's screens, and the starting amps on a photo of the meter
    shown: f => /^(suction|head|suctionLine|liquidLine|returnAir|wetBulb|supplyAir|supplyWet|startAmps|heatSuction|heatHead|heatReturn|gasReturn|gasSupply|cap[fbi]?(Rated|Measured|Amps|Volts))$/.test(f),
    // the numbers still missing, over every check that was started, in order
    missing: s => Object.keys(LIST).filter(id => s.did[id]).flatMap(id => RC.checks.gaps(s, id).map(f => ({ check: id, field: f }))),
    // one answer goes in: typed, picked or left blank. A check counts as taken once something was typed for it.
    put: (s, id, f, value) => {
      if (value !== undefined) { if (value === '') delete s.v[f]; else s.v[f] = value; }
      if (has(s.v[f])) { s.did[id] = 1; delete s.skip[id + '.' + f]; }
      else { delete s.v[f]; s.skip[id + '.' + f] = 1; if (!FLOW[id](s).some(x => has(s.v[x]))) { delete s.did[id]; Object.keys(s.skip).filter(k => k.startsWith(id + '.')).forEach(k => { delete s.skip[k]; }); } }
    }
  };
})(window.RC = window.RC || {});
