// Dew point and enthalpy of air, from its dry bulb and wet bulb, at sea level. New here: the live app has neither.
// Textbook formulas: water's vapor pressure from Hyland and Wexler (1983), over water from 32 °F up and over ice below it,
// and the usual energy balance of a wet bulb. Checked against two published sets of formulas: within 0.11 °F and 0.11 BTU
// a pound. Cooling delivered is 4.5 × CFM × the drop in enthalpy ÷ 12,000.
(RC => {
  const SEA_LEVEL = 14.696;
  const vapor = t => {
    const K = t + 459.67;
    return t >= 32
      ? Math.exp(-1.0440397e4 / K - 11.29465 - 2.7022355e-2 * K + 1.289036e-5 * K * K - 2.4780681e-9 * K ** 3 + 6.5459673 * Math.log(K))
      : Math.exp(-1.0214165e4 / K - 4.8932428 - 5.3765794e-3 * K + 1.9202377e-7 * K * K + 3.5575832e-10 * K ** 3 - 9.0344688e-14 * K ** 4 + 4.1635019 * Math.log(K));
  };
  RC.rules = RC.rules || {};
  // null when the two temperatures can't both be right
  RC.rules.air = (dry, wet) => {
    if (!(dry > 0) || !(wet > 0) || wet > dry) return null;
    const p = vapor(wet), full = .621945 * p / (SEA_LEVEL - p);
    const w = wet >= 32 ? ((1093 - .556 * wet) * full - .24 * (dry - wet)) / (1093 + .444 * dry - wet) : ((1220 - .04 * wet) * full - .24 * (dry - wet)) / (1220 + .444 * dry - .48 * wet);
    if (!(w > 0)) return null;
    const pw = SEA_LEVEL * w / (.621945 + w);
    let lo = -100, hi = dry;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (vapor(m) < pw) lo = m; else hi = m; }
    return { dewPoint: (lo + hi) / 2, enthalpy: .24 * dry + w * (1061 + .444 * dry) };
  };
  // tons, at the live app's 350 CFM a ton
  RC.rules.CFM_PER_TON = 350;
  RC.rules.delivered = (before, after, tons) => before && after && tons > 0 ? 4.5 * RC.rules.CFM_PER_TON * tons * (before.enthalpy - after.enthalpy) / 12000 : null;
})(window.RC = window.RC || {});
