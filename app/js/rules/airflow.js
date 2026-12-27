// What the static pressures say about the air.
// The live app's rule (src/system/02-screen.js, renderSystem, v205), without the two lines it took from a duct design book.
// The live app records no source for any of these limits: 120 % of the rating, 0.20 total, 0.10 and 0.15 in the supply,
// 0.20 across the filter, 0.30 across the coil, or one side being 1.5 times the other.
(RC => {
  const two = n => Number.isFinite(n) ? n.toFixed(2) : '—', whole = n => Number.isFinite(n) ? n.toFixed(0) : '—';
  RC.rules = RC.rules || {};
  // r: supply, ret (return), rated, filter, coil, all in inches of water, as positive numbers.
  // Every card the live app puts up, in its order. level: fault, check or normal.
  RC.rules.airflow = r => {
    const supply = +r.supply || 0, ret = +r.ret || 0, rated = +r.rated || .5, filter = +r.filter || 0, coil = +r.coil || 0;
    if (!(supply > 0) || !(ret > 0)) return { level: 'waiting', cards: [] };
    const total = supply + ret, percent = total / rated * 100, cards = [];
    const put = (level, id, name, why, look) => cards.push({ level, id, name, why, look: look || [] });
    if (total > rated * 1.2) {
      if (ret > supply * 1.5) put('fault', 'return', 'Return side is choking the blower', `${whole(ret / total * 100)}% of the static is on the return. The blower is working hard but the air can't get in.`,
        ['Filter: replace it; check the drop again (over 0.20" is too much)', 'Evaporator coil: pull the panel and look; a wet, matted coil is common', 'Return duct: undersized, crushed flex, collapsed board, or a closed return grille', 'Blower wheel: packed with dirt']);
      else if (supply > ret * 1.5) put('fault', 'supply', 'Supply side is restricted', `${whole(supply / total * 100)}% of the static is on the supply. The blower can get air in but can't push it out.`,
        ['Dampers closed at the plenum or in the trunk', 'Crushed or kinked trunk, undersized supply trunk', 'Too few supply runs for the tonnage', 'Plenum built too small or takeoffs too close together']);
      else put('fault', 'both', 'Both sides restricted', `Static is split evenly but the total is ${whole(percent)}% of rated. The whole duct system is undersized for this blower, or a high-MERV filter plus a small coil are stacking up.`,
        ['Filter and coil drops first', 'Measure the trunk and return sizes against the tonnage', 'Blower speed may be set too high for the ducts']);
      if (filter > .2) put('check', 'filter', 'Filter drop is ' + two(filter) + '"', 'Over 0.20" is a restrictive filter. Replace it or move to a 4" media cabinet.');
      if (coil > .3) put('check', 'coil', 'Coil drop is ' + two(coil) + '"', 'Over 0.30" dry means a dirty or undersized coil. Clean it and re-measure.');
    } else if (total < .2) {
      if (supply < .1) put('fault', 'nosupply', 'Supply pressure is escaping or not being made', `Only ${two(supply)}" in the plenum. Either the blower isn't moving air or the supply side is open.`,
        ['Blower: speed tap, ECM setting, capacitor, amps, wheel direction', 'Attic: a runout blown off the plenum collar, a collapsed junction box, a split trunk', 'Plenum seams and takeoff collars leaking', 'Many short runs with no dampers dumping the pressure']);
      else put('check', 'slow', 'Blower is moving less air than it should', 'Total static is low with a reasonable plenum reading. The blower is on a low speed or the return is very open.',
        ['Check the blower speed tap or ECM profile', 'Confirm the filter is in place', 'Look for a return leak pulling attic air']);
    } else {
      if (supply < .15) put('check', 'weaksupply', 'Plenum static is on the low side', `${two(supply)}" in the plenum with ${two(total)}" total. Far runs will come up short even if the ducts are fine.`,
        ['Return is taking most of the pressure: filter, coil, return size', 'Supply leaks in the attic', 'Close dampers on short runs to push pressure to the far ones']);
      else put('normal', 'normal', 'System static looks normal', `${two(total)}" total, ${two(supply)}" in the plenum. If one room is short, the problem is in that run.`);
      if (filter > .2) put('check', 'filter', 'Filter drop is ' + two(filter) + '"', 'Still restrictive. Replace it or go to a 4" media cabinet.');
      if (percent > 100) put('check', 'high', 'Above the blower\'s rated static', `${whole(percent)}% of rated. A PSC blower is losing airflow here; an ECM is holding CFM at the cost of watts and motor life.`);
    }
    return { level: cards.some(c => c.level === 'fault') ? 'fault' : cards.some(c => c.level === 'check') ? 'check' : 'normal', cards, total, percent, rated };
  };
})(window.RC = window.RC || {});
