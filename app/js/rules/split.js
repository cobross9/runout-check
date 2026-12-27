// Return air minus supply air, in cooling.
// The live app's target (src/diagnose/02-readings.js, v205): 12.2 + 0.66 × dry bulb − 0.70 × wet bulb, 3 °F either way, or
// 14 to 20 °F with no wet bulb. It notes the target as "a fit of the standard 400 cfm/ton chart" and names no document.
// Judging the split by itself is new here (the live app only uses it next to the pressures).
(RC => {
  RC.rules = RC.rules || {};
  // r: returnAir, wetBulb, supplyAir. level: good, low, high, reversed (supply air warmer than the return)
  RC.rules.split = r => {
    if (!(r.returnAir > 0) || !(r.supplyAir > 0)) return { level: 'waiting' };
    const wb = r.wetBulb > 0 && r.wetBulb < r.returnAir ? +r.wetBulb : null, split = Math.round((r.returnAir - r.supplyAir) * 10) / 10, speck = 1e-9;
    const target = wb != null ? Math.min(26, Math.max(12, 12.2 + .66 * r.returnAir - .7 * wb)) : null, from = target != null ? target - 3 : 14, to = target != null ? target + 3 : 20;
    return { level: split < -2 ? 'reversed' : split < from - speck ? 'low' : split > to + speck ? 'high' : 'good', split, target, from, to, wetBulb: wb };
  };
})(window.RC = window.RC || {});
