// How strong a run capacitor is.
// The live app's rule (src/diagnose/02-readings.js, renderCapTest, v205).
// 2652 is 10⁶ ÷ (2π × 60 Hz), a capacitor's reactance at 60 cycles. The live app notes it from HVAC School and ACHR News,
// with no page. The 6 % and 10 % limits have no source recorded in the live app.
(RC => {
  RC.rules = RC.rules || {};
  // r: rated and measured in µF, or amps and volts on the start wire while it runs. Amps with volts win over the meter.
  // level: good (within 6 %), weak (6 to 10 % off, replace on this visit), failed (more than 10 % off)
  RC.rules.capacitor = r => {
    const underLoad = r.amps > 0 && r.volts > 0, size = underLoad ? 2652 * r.amps / r.volts : r.measured > 0 ? +r.measured : null;
    if (!(r.rated > 0) || size == null) return { level: 'waiting' };
    const percent = size / r.rated * 100, off = percent - 100;
    return { level: Math.abs(off) <= 6 ? 'good' : Math.abs(off) <= 10 ? 'weak' : 'failed', size, percent, underLoad,
      high: off > 6,                // over 106 %: it reads high instead of low
      wrongWire: off > 8 };         // reading high under load usually means the clamp caught the common wire
  };
})(window.RC = window.RC || {});
