// What the cooling pressures say.
// This is the live app's rule (src/diagnose/02-readings.js, renderDiag, v205) without its page parts and without heat.
// The names, the kinds and the lines are the live app's own, word for word, so app/tests/same-answers.js can compare every one.
// What the app calls each answer on its pages is in js/answers.js.
//
// Where the limits come from: the live app names no manual or page for any of them. It records this much:
//   - the superheat a piston should have is "a fixed-orifice chart approximation"
//   - the limits on the coil, the head, the lift and the amps were set in v204 and v205 so that a good unit's normal
//     pressures never read as a problem
//   - no source is recorded for superheat 8 to 14 and subcooling 8 to 14
(RC => {
  const { temp, middle, psigAtMiddle } = RC.pt;
  const fmt = (n, d = 0) => Number.isFinite(n) ? n.toFixed(d) : '—';
  const whole = n => +fmt(n); // answers go by the whole numbers on the screen, so the page and its answer can't disagree
  const cap = t => t[0].toUpperCase() + t.slice(1);

  // r: refr, suction, head, outdoor, suctionLine, liquidLine, returnAir, wetBulb, meter (txv or piston),
  //    stages (1, 2, v or u for not known), amps, rla, heatPump
  RC.rules = RC.rules || {};
  // What to look at when the amps are high
  RC.rules.HIGH_AMPS = ['Supply voltage under load, loose lugs, bad contactor pole', 'Run capacitor out of tolerance',
    'Low superheat with liquid return washing out oil, or very high superheat overheating the motor', 'Hard-start kit masking a failing compressor'];
  // The least the rule can read, in psi: under these an answer means nothing
  RC.rules.LEAST = { suction: 20, head: 60 };
  RC.rules.cooling = r => {
    const has = n => n > 0 ? +n : 0;
    const suction = has(r.suction), head = has(r.head), outdoor = r.outdoor, suctionLine = has(r.suctionLine), liquidLine = has(r.liquidLine);
    const returnAir = has(r.returnAir), wetBulb = has(r.wetBulb), amps = has(r.amps), rla = has(r.rla), txv = r.meter === 'txv', stages = String(r.stages || 'u');
    if (suction < RC.rules.LEAST.suction || head < RC.rules.LEAST.head || outdoor == null || !Number.isFinite(outdoor)) return { kind: 'waiting', pattern: '', cards: [], numbers: [], off: {} };

    const coil = middle(r.refr, suction), condensing = middle(r.refr, head), lift = condensing - coil;
    const sh = suctionLine ? suctionLine - temp(r.refr, suction, 'dew') : null, sc = liquidLine ? temp(r.refr, head, 'bubble') - liquidLine : null;
    const over = condensing - outdoor, split = returnAir - coil, ap = amps && rla ? amps / rla * 100 : null, wb = wetBulb && wetBulb < returnAir ? wetBulb : null;

    // Superheat a piston should have. Under 5 it's too dry inside, or too hot outside, to charge by superheat.
    const targetRaw = wb != null ? (3 * wb - 80 - outdoor) / 2 : null, target = targetRaw == null ? null : Math.min(40, Math.max(5, Math.round(targetRaw)));
    const shFrom = txv ? 8 : target != null ? target - 5 : 5, shTo = txv ? 14 : target != null ? target + 5 : 25;

    /* What's normal: coil 33 to 57 °F. Condensing 6 to 30 °F over outdoor, or 14 to 30 with the coil more than 42 °F under
       the return air (cold): a low charge can run there, a good unit doesn't. Lift (condensing over the coil) at least
       liftMin, which climbs with the outdoor temperature. Amps from ampsMin to 100 % of RLA; the low end climbs with the
       condensing temperature. A weak compressor shows as a coil over 48 with the head under 14 over outdoor. With the lift
       low there too (far) the pressures are enough by themselves. With the lift normal (near) many good units look the
       same, so another reading has to back it up: low amps, or high superheat together with high subcooling (pair). */
    const liftMin = Math.max(0, whole(50.6 + .87 * (outdoor - 95))), ampsMin = Math.max(0, whole(42 + .8 * (condensing - 100)));
    const short = whole(lift) < liftMin, lowLift = short && whole(coil) > 48, far = lowLift && whole(over) < 14, near = !short && whole(coil) > 48 && whole(over) < 14;
    const cold = whole(split) > 42, overMin = cold ? 14 : 6, headMin = Math.max(overMin, Math.min(29, liftMin + Math.min(coil, 57.49) - outdoor));

    const hiS = whole(coil) > 57 || lowLift, loS = whole(coil) < 33, hiH = whole(over) > 30, loH = whole(over) < overMin || short && !lowLift;
    const shHi = sh != null && sh > shTo + 4, shLo = sh != null && sh < shFrom - 3, scHi = sc != null && sc > 16;
    const apLo = ap != null && whole(ap) < ampsMin, apHi = ap != null && ap > 100;

    const cards = [];
    let kind = 'normal', pattern = 'Pressures in range';
    const put = (k, name, why, look) => cards.push({ kind: k, name, why, look: look || [] });
    const leak = ['Leak search: Schraders, flares, coil U-bends, line set', 'Weigh the charge in after the repair, never top off by pressure alone'];
    const drier = ['Temperature drop across the filter drier (more than 3 °F = plugged)', 'TXV screen, stuck valve, lost bulb charge (warm bulb, valve closed)', 'Kinked or crushed liquid line, piston installed backward'];
    const motor = end => put('check', 'Compressor running hot or high amps', `${apHi ? 'Amps ' + fmt(ap) + '% of RLA. ' : ''}${end}`, [...RC.rules.HIGH_AMPS]);

    // superheat and subcooling count even when the pressures look fine
    const shN = sh == null ? null : whole(sh), scN = sc == null ? null : whole(sc), under = scN != null && scN < 5, overSc = scN != null && scN > 16;
    const nHi = shN != null && (loS ? shHi : shN > shTo + 4), nLo = shN != null && (shN < shFrom - 3 || !txv && shN < 5), up = nHi && !hiS && (loS || !hiH);
    const lone = txv && loS && sh == null && under; // low suction, low subcooling, no suction line temperature
    const clamp = 'Liquid line reads colder than the outdoor air: check the clamp, and take the outdoor temperature in the shade at the condenser';
    const wrong = shN != null && shN < 0 ? 'Superheat below 0 can\'t be right: check the clamp, the gauge and the refrigerant picked'
      : scN != null && scN < 0 ? 'Subcooling below 0 can\'t be right: check the clamp, the gauge and the refrigerant picked'
      : liquidLine && liquidLine < outdoor - 2 ? clamp : null;
    const cool = txv && outdoor < 70 ? 'Under 70 °F outside: check this unit\'s lowest outdoor temperature for charging' : null;
    const warm = returnAir > 80 && (txv || wb == null) ? 'House over 80 °F raises superheat by itself: let it cool, then read again' : null; // with a wet bulb, a piston's target already follows the house
    const sure = wrong || cool || !txv && wb == null ? 'check' : 'fault'; // these three can fool superheat, so a low charge and a restriction are only a check then
    const against = txv || target == null ? '' : targetRaw < 5 ? ' against a target under 5' : ' against a target of ' + target, againstLow = targetRaw < 5 ? '' : against;
    const notOver = under || loS || loH; // too much refrigerant would push both pressures and subcooling up, so low superheat is something else
    const unsure = 'Likely a starved coil: add the wet bulb to be sure.', atCoil = 'Superheat at the evaporator coil: 15 °F or less means the suction line added the rest';
    const air = 'Filter, blower wheel, evaporator coil, blower speed tap', addLine = 'Add suction line temperature';

    // the pattern names what's off, pressures first
    const names = (...x) => cap(x.filter(Boolean).join(' · ')), offP = [loS ? 'low suction' : lowLift && whole(coil) < 58 ? 'low lift' : hiS ? 'high suction' : null, loH ? 'low head' : null];
    const say = (k, off, name, why, look) => {
      kind = k; pattern = names(...offP, off);
      put(k, name, why, [wrong, ...look].filter(Boolean));
      if (apHi && !(loS && (nHi || sh == null))) motor('Settle the answer above first, then look at voltage and the compressor itself.');
    };
    /* Slow, a two-stage or inverter unit has low lift anyway, and a hot house brings the suction up, so with either one it's
       a check that says what to do first; in a hot house low amps still make it a fault. High superheat with high
       subcooling at these pressures means the liquid line reads colder than the outdoor air, so one of the readings can't
       be right: by itself that pair is a check too. */
    const pair = near && shN > 18 && scN > 14, comp = far || near && (apLo || pair), slow = /^[2v]$/.test(stages), hotHouse = returnAir > 80;
    const again = [slow ? 'Run it at full speed, then read again' : null, hotHouse ? 'House over 80 °F: let it cool, then read again' : null];

    if (comp) {
      pattern = far ? 'Low lift' : names(...offP, apLo ? 'low amps' : null, pair ? 'high superheat · high subcooling' : null);
      kind = !slow && (apLo || far && !hotHouse) ? 'fault' : 'check';
      put(kind, 'Compressor is not doing full work', (near
        ? `Evap sat ${fmt(coil)} °F and condensing ${fmt(over)} °F over ambient${hiS || loH ? ', with' : ' can be normal, but not with'} ${[apLo ? `amps at ${fmt(ap)}% of RLA` : null, pair ? `superheat at ${shN} °F and subcooling at ${scN} °F` : null].filter(Boolean).join(', ')}.`
        : `Evap sat ${fmt(coil)} °F with only ${fmt(lift)} °F of lift; ${liftMin} or more is normal at ${outdoor} °F outside.`)
        + ` Refrigerant is moving but not being compressed hard enough. A TXV cannot cause or fix this.${apLo && !near ? ' Amps at ' + fmt(ap) + '% of RLA confirm it.' : ''}`, [
        ...again, pair ? clamp : wrong,
        stages === '2' || stages === 'u' ? 'Two-stage unit stuck in low stage: solenoid plug on the compressor, 24 V to it on a full call, Y2 wired, board set for the thermostat type' : null,
        stages === 'v' || stages === 'u' ? 'Inverter limited to low speed: drive fault code, outdoor sensor, thermostat max-capacity setting' : null,
        'Wrong or undersized replacement compressor: model on the compressor vs the unit data plate',
        'Internal relief stuck open after a high-head event: amps low, discharge cool, pressures equalize in seconds at shutdown',
        r.heatPump ? 'Reversing valve bypassing: more than 3–5 °F between the suction line from the coil and the line leaving the valve' : null,
        'Capacity mismatch: condenser tonnage vs coil and blower setting',
        '3-phase scroll running backward (light commercial): loud, swap two legs'].filter(Boolean));
    } else if (loS && shHi && !scHi && !(txv && scN >= 8)) {
      pattern = 'Low suction · high superheat'; kind = 'fault';
      put('fault', 'Low charge', `Evap sat ${fmt(coil)} °F, superheat ${fmt(sh)} °F${sc != null ? ', subcooling ' + fmt(sc) : ''}. Starved coil with little liquid in the condenser.`,
        [sc == null ? 'Add liquid line temperature: it tells a low charge from a restriction' : null, ...leak].filter(Boolean));
    } else if (loS && shHi && scHi) {
      pattern = 'Low suction · high superheat · high subcooling'; kind = 'fault';
      put('fault', 'Restriction', `Liquid is backing up behind something. Subcooling ${fmt(sc)} °F with superheat ${fmt(sh)} °F.`, drier);
    } else if (up && scN == null) {
      say('check', 'high superheat', 'Superheat is high', `Superheat ${shN} °F${against}. It takes subcooling to tell a low charge from a restriction.`, [warm, cool, 'Add liquid line temperature']);
    } else if (up && txv && !loS && !under && !overSc) {
      say('check', 'high superheat', 'Superheat is high', `Superheat ${shN} °F, subcooling ${scN} °F. A long or hot suction line can do this on a good system.`,
        [warm, cool, atCoil, 'Over 15 °F there, look for a restriction: temperature drop across the filter drier (more than 3 °F = plugged), then the TXV', 'Subcooling against the number on the unit: well under it, look for a low charge']);
    } else if (up && (txv ? under : !overSc)) {
      say(sure, txv ? 'high superheat · low subcooling' : 'high superheat', 'Low charge',
        txv ? `Superheat ${shN} °F, subcooling ${scN} °F. Starved coil with little liquid in the condenser.`
          : `Superheat ${shN} °F${against}, subcooling ${scN} °F. ${target == null ? unsure : targetRaw < 5 ? 'Starved coil. Charge this one by weight.' : 'Starved coil, and a piston is charged by superheat.'}`,
        [warm, cool, txv ? 'Subcooling against the number on the unit: close to it, look for a restriction instead' : null, txv ? atCoil : null, ...leak]);
    } else if (up) {
      say(sure, overSc ? 'high superheat · high subcooling' : 'high superheat', 'Restriction',
        overSc ? `Liquid is backing up behind something. Subcooling ${scN} °F with superheat ${shN} °F.${!txv && wb == null ? ' ' + unsure : ''}`
          : `Subcooling ${scN} °F with superheat ${shN} °F. Liquid in the condenser but a starved coil points to a restriction between them.`,
        [warm, cool, txv ? 'Subcooling against the number on the unit: well under it, look for a low charge instead' : null, txv ? atCoil : null, ...drier]);
    } else if (loS && (shLo || sh == null) && !hiH && !lone) {
      pattern = 'Low suction · low superheat'; kind = 'check';
      // the live app has one more line here, about two of its own screens
      put('check', 'Low airflow across the coil', `Evap sat ${fmt(coil)} °F with return-to-coil split of ${fmt(split)} °F. The coil is cold but not enough air is crossing it.`,
        [air, 'Coil iced: shut down and thaw before any refrigerant reading means anything', 'Closed registers, collapsed flex, undersized return']);
    } else if (hiS && shLo && scHi) {
      pattern = names(...offP, 'low superheat · high subcooling'); kind = 'check';
      put('check', 'Overcharged or TXV flooding', `Liquid is reaching the compressor. Subcooling ${fmt(sc)} °F, superheat ${fmt(sh)} °F.`,
        ['Recover to the nameplate charge by weight', 'TXV bulb loose, uninsulated, or external equalizer not connected', 'Blower on too high a speed for the coil']);
    } else if (hiH && scHi) {
      pattern = 'High head · high subcooling'; kind = 'fault';
      put('fault', 'Overcharge or non-condensables', `Condensing ${fmt(over)} °F over ambient with ${fmt(sc)} °F subcooling.`,
        ['Air in the system: with the unit off and equalized to ambient, pressure above the PT value for ambient temp = non-condensables', 'Overcharge: recover to nameplate weight', 'Was the system evacuated to 500 microns?']);
    } else if (hiH) {
      pattern = 'High head'; kind = 'fault';
      put('fault', 'Condenser not rejecting heat', `Condensing ${fmt(over)} °F over ambient${sc == null ? '' : under ? ' with low subcooling' : ' with normal subcooling'}.`,
        ['Dirty condenser coil (wash from inside out)', 'Condenser fan: capacitor, motor, blade, rotation', 'Recirculated hot air: clearance, fence, second unit blowing into it', 'Restricted discharge or liquid line']);
    } else if (nLo && overSc && !loS && !loH) {
      if (txv) say('check', 'low superheat · high subcooling', 'Overcharged or TXV flooding', `Liquid is reaching the compressor. Subcooling ${scN} °F, superheat ${shN} °F.`,
        [cool, 'Subcooling over the number on the unit: recover to the nameplate charge by weight', 'TXV bulb loose, uninsulated, or external equalizer not connected']);
      else say('check', 'low superheat · high subcooling', 'Overcharged', `Subcooling ${scN} °F, superheat ${shN} °F${againstLow}. Too much refrigerant for the air across the coil.`,
        ['Recover to the nameplate charge by weight', 'Then the piston: wrong size or not seated']);
    } else if (nLo) {
      say('check', 'low superheat', 'Superheat is low',
        txv ? `Superheat ${shN} °F. Flooded coil: more refrigerant than the air across it can boil off. Near 0, liquid reaches the compressor.`
          : shN < 5 ? `Superheat ${shN} °F${againstLow}. Under 5 is too low on any piston: liquid can reach the compressor.`
          : notOver ? `Superheat ${shN} °F${againstLow}. Flooded coil: more refrigerant than the air across it can boil off.`
          : `Superheat ${shN} °F${againstLow}: too much refrigerant for the air across the coil.`,
        ['Airflow first: filter, blower wheel, evaporator coil, blower speed tap', sc == null ? 'Add liquid line temperature' : null,
          txv || notOver ? null : target != null && targetRaw >= 5 ? `Then too much refrigerant: recover until superheat is up to ${target} °F` : 'Then too much refrigerant: recover to the nameplate charge by weight',
          txv ? 'Then the TXV: bulb loose or uninsulated, equalizer not connected, valve stuck open' : 'Then the piston: wrong size or not seated']);
    } else if (txv && !nHi && under && !hiS) {
      say('check', 'low subcooling', 'Subcooling is low', `Subcooling ${scN} °F. Compare it with the subcooling number on the unit first, each unit has its own. Well under it usually means a low charge.`,
        [sh == null ? addLine : null, loS ? air : null, lone ? 'Coil iced: shut down and thaw before any refrigerant reading means anything' : null, cool, ...leak]);
    } else if (txv && !nHi && overSc && !loH) {
      say('check', 'high subcooling', 'Subcooling is high', `Subcooling ${scN} °F. Compare it with the subcooling number on the unit first, each unit has its own. ${loS ? 'With low suction too, check airflow and the filter drier before taking refrigerant out.' : 'Well over it usually means too much refrigerant.'}`,
        [sh == null ? addLine : null, loS ? air : null, cool, drier[0], loS ? null : 'Recover to the nameplate charge by weight']);
    } else if (apHi) {
      pattern = 'Compressor overloaded'; kind = 'check';
      motor('Pressures are close to normal, so look at voltage and the compressor itself.');
    } else if (loS || hiS || loH) {
      pattern = names(...offP); kind = 'check';
      put('check', 'Mixed pattern', `Evap sat ${fmt(coil)} °F, condensing ${fmt(over)} °F over ambient. The pressures are off but superheat and subcooling don't point one way yet.`,
        [...again, sh == null ? 'Add suction line temperature' : null, sc == null ? 'Add liquid line temperature' : null, 'Re-check after 15 minutes of steady run with the condenser clean and the filter in', 'Confirm outdoor temperature was taken in the shade at the condenser inlet'].filter(Boolean));
    } else {
      // the live app has one more line here, about two of its own screens
      put('normal', 'Refrigerant side looks normal', `Evap ${fmt(coil)} °F, condensing ${fmt(over)} °F over ambient, lift ${fmt(lift)} °F.${apLo ? ` Amps at ${fmt(ap)}% of RLA are low for this head pressure, ${slow ? 'as they can be at low speed' : 'so check the clamp and the RLA'}.` : ''}`,
        [near && ap == null ? 'If it isn\'t keeping up, add compressor amps and RLA' : null, 'If it short-cycles, check thermostat location, pressure switches, float switch', 'Verify with superheat and subcooling if they were not entered'].filter(Boolean));
    }

    // Every number, with its normal range. off = far enough out that the rule counts it, ok = inside the range.
    const row = (id, value, from, to, off) => ({ id, value, from, to, off: !!off, ok: !off && (from == null || whole(value) >= from) && (to == null || whole(value) <= to) });
    const numbers = [
      sh != null && row('superheat', sh, !txv && targetRaw != null && targetRaw < 5 ? null : shFrom, !txv && targetRaw != null && targetRaw < 5 ? 10 : shTo, nHi || nLo),
      sc != null && row('subcooling', sc, 8, 14, txv ? under || overSc : overSc && (nHi || nLo || hiH)), // on a piston it only counts next to something else
      row('coil', coil, 33, 57, loS || whole(coil) > 57),
      returnAir && row('returnOverCoil', split, returnAir - 57, returnAir - 33, false),
      row('condensing', over, overMin, 30, hiH || whole(over) < overMin || (far || near && comp) && whole(over) < 14),
      row('lift', lift, liftMin, null, short),
      ap != null && row('amps', ap, ampsMin, 100, apLo || apHi)
    ].filter(Boolean);
    const psi = {
      suction: [Math.ceil(psigAtMiddle(r.refr, 32.5)), Math.floor(psigAtMiddle(r.refr, 57.49))],
      head: [Math.ceil(psigAtMiddle(r.refr, outdoor + headMin - .5)), Math.floor(psigAtMiddle(r.refr, outdoor + 30.49))]
    };
    return { kind, pattern, cards, numbers, psi, target, targetRaw, off: { loS, hiS, loH, hiH, shHi: nHi, shLo: nLo, scHi: overSc, scLo: under, apLo, apHi, lowLift, far, near, pair, comp, cold } };
  };
})(window.RC = window.RC || {});
