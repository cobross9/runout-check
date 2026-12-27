// A heat pump's pressures with the heat on. Numbers only: the live app's heating limits aren't trusted yet, so nothing is judged.
// Same math as the live app (src/diagnose/01-pressure-tables.js, satNow, v205): the outdoor coil is read on dew, the indoor on bubble.
(RC => {
  RC.rules = RC.rules || {};
  // r: refr, suction, head, outdoor, returnAir
  RC.rules.heating = r => {
    const out = r.suction > 0 ? RC.pt.temp(r.refr, r.suction, 'dew') : null, inside = r.head > 0 ? RC.pt.temp(r.refr, r.head, 'bubble') : null;
    return { outdoorCoil: out, indoorCoil: inside,
      belowAir: out != null && r.outdoor != null ? r.outdoor - out : null, overReturn: inside != null && r.returnAir > 0 ? inside - r.returnAir : null };
  };
})(window.RC = window.RC || {});
