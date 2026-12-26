// A gas furnace's flame sensor, igniter and gas pressure: what's normal for its brand.
// New here, the live app has none of it. The owner picked these limits, each with the document and page it's from (26 December 2026).
// The makers' own sites couldn't be opened from where this was built. What a web search shows of the same documents says the same, but
// two were never seen: Lennox's inlet pressures, and the Goodman manual itself (a sister guide of it has the same numbers).
// Numbers right at a limit are fine.
(RC => {
  // brands that are built the same way
  const LIKE = { lennox: 'lennox', carrier: 'carrier', bryant: 'carrier', payne: 'carrier', goodman: 'goodman', amana: 'goodman', daikin: 'goodman', trane: 'trane', amstd: 'trane' };
  // what a table says for a brand, or for any furnace. own: it's the brand's
  const of = (table, brand) => { const own = table[LIKE[brand]]; return { row: own || table.any, own: !!own }; };
  const speck = 1e-9;

  // The flame signal, in µA: normal from, and too low under.
  //   Lennox: 100161 (ML180UH unit information), page 17, table 7. Normal is 1.5 or more, low is 0.5 to 1.4, and it drops out at 0.4.
  //   Carrier, Bryant, Payne: PG9UAA service manual, page 36, and 58MVP, page 45. 0.5 to 6, and 4 to 6 is typical.
  //   Goodman, Amana, Daikin: RS6612022R1 (service manual), Checking flame sensor. 1 to 4.
  //   Trane, American Standard: S8B1 and S8X1 wiring diagram, note 5. 0.75 to 3.
  //   Nothing was found for Rheem and Ruud. They and every other brand get Lennox's.
  const FLAME = { lennox: [1.5, .5], carrier: [4, .5], goodman: [1, 1], trane: [.75, .75], any: [1.5, .5] };

  // The igniter, in ohms, unplugged and cool: from and to.
  //   Lennox: 100161, page 18. 39 to 70.
  //   Goodman, Amana, Daikin: RS6612022R1, Checking hot surface igniter. 37 to 68, at 70 to 77 °F.
  //   Carrier, Bryant, Payne: PG9UAA service manual, page 36, 40 to 70. 58MVP, page 45: 45 to 90 for the older kind, unused, and it goes
  //     up over time. So 40 to 90 covers both.
  //   Any other brand, or not known: the widest of them, 37 to 90.
  //   An older carbide one can read 30 to 300 (Amana GMS8 service manual, page 64), so a number outside is only a check.
  const IGNITER = { lennox: [39, 70], goodman: [37, 68], carrier: [40, 90], any: [37, 90] };

  // The gas pressure, in inches of water, with the burners on, on high.
  //   Manifold, every brand: 3.5 on natural gas, 10 on propane, and 0.3 off either way is fine (Goodman RS6612022R1, Checking gas
  //     pressure). The furnace's own plate leads over it.
  //   Inlet, Goodman, Amana, Daikin: the same place. Lennox: 100161, page 27, table 13. Trane, American Standard: 18-CE16D1-1C
  //     (installer's guide), pages 19 and 21. Any other brand, or not known: Goodman's, the tightest.
  const MANIFOLD = { ng: 3.5, lp: 10 }, OFF = .3;
  const INLET = {
    ng: { goodman: [4.5, 10], lennox: [4.5, 13], trane: [5, 13.8], any: [4.5, 10] },
    lp: { goodman: [11, 13], lennox: [11, 13], trane: [11, 13.8], any: [11, 13] }
  };

  RC.rules = RC.rules || {};
  // r: brand (an id of RC.plate.BRANDS), signal. level: good, check (between the two), fault (too low)
  RC.rules.flame = r => {
    const { row: [from, least], own } = of(FLAME, r.brand);
    return { from, least, own, level: r.signal == null ? 'waiting' : r.signal < least ? 'fault' : r.signal < from ? 'check' : 'good' };
  };
  // r: brand, ohms, open (it reads OL). level: good, check (outside), fault (open)
  RC.rules.igniter = r => {
    const { row: [from, to], own } = of(IGNITER, r.brand);
    return { from, to, own, level: r.open ? 'fault' : r.ohms == null ? 'waiting' : r.ohms < from || r.ohms > to ? 'check' : 'good' };
  };
  // r: brand, fuel (ng or lp), manifold, inlet, plate (the manifold pressure on the furnace's own plate, when there is one).
  // Each of the two comes back with its range and with low, high or good, or waiting when it wasn't read
  RC.rules.gasPressure = r => {
    const lp = r.fuel === 'lp', should = r.plate > 0 ? +r.plate : MANIFOLD[lp ? 'lp' : 'ng'], { row: [from, to], own } = of(INLET[lp ? 'lp' : 'ng'], r.brand);
    const says = (x, a, b) => x == null ? 'waiting' : x < a - speck ? 'low' : x > b + speck ? 'high' : 'good';
    return { own, should, inlet: { from, to, level: says(r.inlet, from, to) }, manifold: { from: should - OFF, to: should + OFF, level: says(r.manifold, should - OFF, should + OFF) } };
  };
  RC.rules.MANIFOLD = MANIFOLD;
})(window.RC = window.RC || {});
