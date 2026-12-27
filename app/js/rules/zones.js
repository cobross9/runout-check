// A zoned system with only one zone calling.
// The live app's rule (src/system/02-screen.js, renderSystem, v205). It records no source for its limits: 0.10 either side of
// the bypass setpoint, 0.12 in the supply, or 50 °F supply air.
(RC => {
  const two = n => Number.isFinite(n) ? n.toFixed(2) : '—';
  RC.rules = RC.rules || {};
  // r: extra (where the extra air goes: bypass, dump or none), setpoint, supply, ret, supplyAir. All read with one zone calling.
  RC.rules.zones = r => {
    const cards = [], put = (level, id, name, why, look) => cards.push({ level, id, name, why, look: look || [] });
    const supply = +r.supply || 0, ret = +r.ret || 0, both = supply > 0 && ret > 0, total = both ? supply + ret : null;
    if (r.extra === 'bypass') {
      if (both && r.setpoint > 0 && total > r.setpoint + .1) put('fault', 'over', 'Static is above the bypass setpoint', `${two(total)}" with the bypass set at ${two(+r.setpoint)}". Either the bypass is undersized, stuck, or set too high. Check that the damper swings freely and that it is sized for the smallest zone's missing CFM.`);
      if (both && r.setpoint > 0 && total < r.setpoint - .1 && supply < .12) put('check', 'dumping', 'Bypass may be dumping too much', 'Static is low with one zone calling, which fits a bypass that opens too easily or is oversized. The calling zone gets less air than it should and the return air gets cold.');
      const air = r.supplyAir > 0 ? +r.supplyAir : 0;
      put(air && air < 50 ? 'check' : 'note', 'bypass', 'Bypass side effects to check', `Bypassed air goes back across the coil already cold. With one zone calling: supply temp drops, suction pressure drops, and the coil can ice. ${air ? air < 50 ? 'Supply at ' + air + ' °F is too cold: raise the bypass setpoint, add a dump zone, or use blower CFM reduction instead.' : 'Supply at ' + air + ' °F is acceptable.' : 'Measure supply air temp with the smallest zone calling alone.'}`,
        [`Bypass damper swings free, weight or spring set to ${two(+r.setpoint)}"`, 'Low-temp or freeze stat present and wired to the zone panel', 'Zone panel staging: single-stage compressor on a small zone is the usual icing case', 'Return air temp with one zone calling (bypass makes it cold)']);
    } else if (r.extra === 'dump') {
      put('normal', 'dump', 'Dump zone instead of bypass', 'Excess air goes to a hallway or large room, so the coil sees real return air. Confirm the dump zone damper actually opens when a small zone calls alone.');
    } else if (r.extra === 'none') {
      put('check', 'none', 'No bypass: airflow reduction only', 'Works only with an ECM blower and a zone panel that cuts CFM per zone, and only if the compressor can stage down. Verify the panel\'s capacity settings and the minimum CFM per zone.');
    }
    const answered = r.extra === 'dump' || r.extra === 'none' || r.extra === 'bypass' && (both && r.setpoint > 0 || r.supplyAir > 0);
    return { level: !answered ? 'waiting' : cards.some(c => c.level === 'fault') ? 'fault' : cards.some(c => c.level === 'check') ? 'check' : 'normal', cards, total };
  };
})(window.RC = window.RC || {});
