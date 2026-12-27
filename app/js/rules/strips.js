// Electric heat strips: do they pull what their size says?
// New here, the live app has none of it. The owner picked these limits (26 December 2026).
// What a kit should pull is its size in watts x volts ÷ 240 ÷ 240, because its size is what it makes at 240 volts. Lennox 508923-01 has the
// same: a 5 kW kit pulls 18.06 A at 208 V and 19.97 A at 230 V.
// 85 % is the owner's own, with no document. Kits are often smaller than their name (Trane's 08 is 7.5 kW and its 20 is 19.2, J4AH4 heater
// kit sheet; Goodman's 10 is 9.5, HKP20 spec sheet), and one dead strip out of four leaves 75 %, one out of five 80 %.
// The 10 and the 115 % are the owner's own too. From 10 up to 85 % nothing has to be wrong: some kits turn on in steps, so it's only a check.
(RC => {
  const speck = 1e-9, HOME = 240;
  RC.rules = RC.rules || {};
  // r: size (kW), volts, amps
  // level: good (85 % of what it should pull, or more), some (under 85 %), none (under 10 %), over (more than 115 %)
  RC.rules.strips = r => {
    if (!(r.size > 0) || !(r.volts > 0) || r.amps == null) return { level: 'waiting' };
    const should = r.size * 1000 * r.volts / HOME / HOME, percent = r.amps / should * 100;
    return { should, percent, from: should * .85, to: should * 1.15, making: r.volts * r.amps / 1000, most: r.size * (r.volts / HOME) ** 2,
      level: percent < 10 - speck ? 'none' : percent < 85 - speck ? 'some' : percent > 115 + speck ? 'over' : 'good' };
  };
  // The air it moves: kW x 3413 (BTU an hour in a kW) ÷ (1.08 x rise), a textbook formula
  RC.rules.stripAir = (kw, rise) => kw > 0 && rise > 0 ? kw * 3413 / (1.08 * rise) : null;
})(window.RC = window.RC || {});
