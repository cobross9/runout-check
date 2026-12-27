// Pressure and temperature of the five refrigerants.
// The numbers are the live app's (src/diagnose/01-pressure-tables.js, v205). Its notes give these sources:
//   R-22, R-410A, R-407C: Arkema Forane wall chart
//   R-32: Hudson Technologies
//   R-454B: Chemours Opteon XL41 properties, converted from psia
// The live app didn't record a page for any of them.
(RC => {
  // psig every 5 °F, starting at "from". bubble = liquid, dew = vapor. dew is null when one line covers both.
  const TABLES = {
    410: { name: 'R-410A', from: -40, bubble: [
      10.8, 14.1, 17.8, 21.9, 26.3, 31.2, 36.5, 42.2, 48.4, 55.2, 62.4, 70.3, 78.7,
      87.7, 97.4, 107.7, 118.8, 130.6, 143.2, 156.5, 170.7, 185.8, 201.8, 218.7, 236.5, 255.4,
      275.4, 296.4, 318.6, 341.9, 366.4, 392.3, 419.4, 447.9, 477.9, 509.4, 542.5, 577.3, 613.9
    ], dew: null },
    454: { name: 'R-454B', from: -40, bubble: [
      9.5, 12.7, 16.2, 20.1, 24.3, 28.9, 33.9, 39.4, 45.3, 51.7, 58.5, 66, 73.9,
      82.5, 91.7, 101.5, 112, 123.1, 135, 147.7, 161.1, 175.4, 190.5, 206.5, 223.4, 241.2,
      260, 279.9, 300.8, 322.8, 345.9, 370.2, 395.7, 422.4, 450.5, 479.9, 510.7, 543, 576.8
    ], dew: [
      8.4, 11.4, 14.8, 18.5, 22.6, 27, 31.8, 37, 42.7, 48.8, 55.4, 62.6, 70.3,
      78.5, 87.4, 96.9, 107, 117.8, 129.3, 141.6, 154.6, 168.5, 183.1, 198.7, 215.2, 232.6,
      251, 270.4, 290.9, 312.5, 335.2, 359.1, 384.3, 410.8, 438.7, 468, 498.8, 531.3, 565.4
    ] },
    32: { name: 'R-32', from: -40, bubble: [
      11, 14.4, 18.2, 22.3, 26.8, 31.7, 37.1, 42.9, 49.3, 56.1, 63.5, 71.5, 80,
      89.2, 99.1, 109.7, 121, 133, 145.9, 159.5, 174.1, 189.5, 205.8, 223.2, 241.5, 260.9,
      281.3, 302.9, 325.7, 349.6, 374.9, 401.4, 429.3, 458.6, 489.4, 521.8, 555.7, 591.4, 628.8
    ], dew: null },
    407: { name: 'R-407C', from: -20, bubble: [
      13.7, 17.2, 20.9, 25, 29.5, 34.3, 39.5, 45.2, 51.2, 57.7, 64.7, 72.2, 80.2,
      88.8, 97.9, 107.6, 118, 128.9, 140.5, 152.8, 165.8, 179.6, 194.1, 209.4, 225.5, 242.4,
      260.3, 279, 298.6, 319.2, 340.7, 363.3, 387, 411.7, 437.5
    ], dew: [
      6.5, 9.3, 12.3, 15.7, 19.4, 23.5, 27.9, 32.7, 37.9, 43.5, 49.6, 56.1, 63.2,
      70.7, 78.8, 87.5, 96.8, 106.7, 117.3, 128.6, 140.5, 153.2, 166.7, 181, 196.1, 212.1,
      229, 246.9, 265.8, 285.7, 306.7, 328.8, 352.1, 376.6, 402.5
    ] },
    22: { name: 'R-22', from: -40, bubble: [
      0.6, 2.6, 4.9, 7.4, 10.2, 13.2, 16.5, 20.1, 24, 28.3, 32.8, 37.8, 43.1,
      48.8, 55, 61.5, 68.6, 76.1, 84.1, 92.6, 101.6, 111.3, 121.4, 132.2, 143.6, 155.7,
      168.4, 181.8, 195.9, 210.8, 226.4, 242.8, 260, 278, 296.9, 316.7, 337.4, 359, 381.7
    ], dew: null }
  };
  const ORDER = ['410', '454', '32', '407', '22'];
  const LINES = {};
  for (const k in TABLES) {
    const t = TABLES[k], pairs = list => list.map((p, i) => [p, t.from + 5 * i]);
    LINES[k] = { bubble: pairs(t.bubble), dew: pairs(t.dew || t.bubble) };
  }
  const line = (ref, side) => (LINES[ref] || LINES['410'])[side];

  // psig at a temperature, and the temperature at a psig. Between two points on the chart it's a straight line.
  const psig = (ref, T, side = 'dew') => {
    const t = line(ref, side);
    if (T <= t[0][1]) return t[0][0];
    for (let i = 1; i < t.length; i++) if (T <= t[i][1]) { const a = t[i - 1], b = t[i]; return a[0] + (b[0] - a[0]) * (T - a[1]) / (b[1] - a[1]); }
    return t[t.length - 1][0];
  };
  const temp = (ref, p, side = 'dew') => {
    const t = line(ref, side);
    if (p <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) if (p <= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); }
    return t[t.length - 1][1];
  };
  // The middle of dew and bubble. At one pressure a blend's two are apart (R-407C by about 10 °F), so the coil, the
  // condenser and the amps are judged there. Superheat stays on dew and subcooling on bubble.
  const middle = (ref, p) => (temp(ref, p, 'dew') + temp(ref, p, 'bubble')) / 2;
  const psigAtMiddle = (ref, T) => {
    if (!(TABLES[ref] || TABLES['410']).dew) return psig(ref, T);
    let a = psig(ref, T, 'dew'), b = psig(ref, T, 'bubble');
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (middle(ref, m) < T) a = m; else b = m; }
    return (a + b) / 2;
  };
  const name = ref => (TABLES[ref] || {}).name || '';

  RC.pt = { TABLES, ORDER, psig, temp, middle, psigAtMiddle, name };
})(window.RC = window.RC || {});
