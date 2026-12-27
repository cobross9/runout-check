// A gas furnace: what it burns, and how much it warms the air.
// The live app's rule (src/diagnose/02-readings.js, renderGas, v205). 1030 BTU in a cubic foot of natural gas and the limits
// of 5 % and 10 % have no source recorded there. The rise's range is the one on the furnace's own nameplate.
(RC => {
  const PER_CUBIC_FOOT = 1030;
  RC.rules = RC.rules || {};
  // r: nameplate (BTU an hour), dial (cubic feet in one turn), seconds (for that turn)
  // level: good (within 5 %), check (5 to 10 % off), fault (more than 10 % off)
  RC.rules.gas = r => {
    if (!(r.seconds > 0)) return { level: 'waiting' };
    const input = Number(r.dial) * PER_CUBIC_FOOT * 3600 / r.seconds;
    if (!(r.nameplate > 0)) return { level: 'waiting', input };
    const percent = input / r.nameplate * 100, off = Math.abs(percent - 100);
    return { level: off <= 5 ? 'good' : off <= 10 ? 'check' : 'fault', input, percent, over: percent > 100 };
  };
  // r: rise, from, to (all °F). level: good, check (under the range), fault (over it)
  RC.rules.rise = r => !(r.rise > 0) || !(r.from > 0) || !(r.to > 0) ? { level: 'waiting' }
    : { level: r.rise < r.from ? 'check' : r.rise > r.to ? 'fault' : 'good', rise: r.rise, over: r.rise > r.to };
  // The air it moves: output ÷ (1.08 × rise), a textbook formula. afue is its efficiency in percent.
  RC.rules.riseAir = (btu, afue, rise) => btu > 0 && afue > 0 && rise > 0 ? btu * afue / 100 / (1.08 * rise) : null;
})(window.RC = window.RC || {});
