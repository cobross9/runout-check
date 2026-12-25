// Which picture goes with what. They are the owner's own drawings, the same ones the design uses.
(RC => {
  const LINE = {
    'New capacitor': 'capacitor-new', 'New blower capacitor': 'capacitor-single-new', 'New inducer capacitor': 'capacitor-single-new', 'New contactor': 'contactor-new',
    'New filter': 'filter-new', 'Media air filter': 'filter-new', 'Surge protector': 'surge-protector', 'Hard start kit': 'hard-start-kit', 'Float switch': 'float-switch',
    'Drain line cleaning': 'float-switch', 'In-duct air purifier': 'air-purifier', 'Seal the duct joints': 'duct-joint-sealed', 'Replace the duct run': 'duct-joint-sealed',
    'Rehang the duct': 'duct-joint-sealed', 'Add a second run': 'duct-joint-sealed', 'Add a return': 'duct-joint-sealed', 'Condenser coil cleaning': 'outdoor-unit',
    'New condenser fan motor': 'outdoor-unit', 'New condenser': 'outdoor-unit', 'New reversing valve': 'outdoor-unit', 'New defrost board': 'outdoor-unit', 'New line insulation': 'outdoor-unit',
    'Set the refrigerant charge': 'refrigerant', 'Weigh in a new charge': 'refrigerant', 'Add refrigerant': 'refrigerant', 'Find and repair the leak': 'refrigerant',
    'New compressor': 'compressor', 'Repair the second stage': 'compressor', 'New filter drier': 'filter-drier', 'New evaporator coil': 'evaporator-coil', 'Evaporator coil cleaning': 'evaporator-coil',
    'New metering device': 'evaporator-coil', 'Repair the sensing bulb': 'evaporator-coil',
    // where it goes, a gas furnace or an air handler
    'Blower cleaning': 'fur', 'New blower motor': 'fur', 'Set the blower speed': 'fur', 'Set the gas pressure': 'fur', 'New gas valve': 'fur', 'New igniter': 'fur', 'Flame sensor cleaning': 'fur'
  };
  const OLD = { 'New capacitor': 'capacitor-failing', 'New blower capacitor': 'capacitor-single-failing', 'New inducer capacitor': 'capacitor-single-failing', 'New contactor': 'contactor-worn', 'New filter': 'filter-dirty' };
  const PART = { 'Refrigerant': 'refrigerant', 'Compressor': 'compressor', 'Run capacitor': 'capacitor-new', 'Blower capacitor': 'capacitor-single-new', 'Inducer capacitor': 'capacitor-single-new', 'Contactor': 'contactor-new', 'Drain': 'float-switch' };
  const handler = s => !!s && !!s.units.in && s.units.in.kind === 'ah';
  const group = (g, s) => g === 'fur' ? (handler(s) ? 'air-handler' : 'gas-furnace') : g === 'coil' ? 'evaporator-coil' : g === 'duct' ? 'duct-joint-sealed' : g === 'ret' ? 'filter-new' : 'outdoor-unit';
  const part = (p, s) => PART[p] || group((RC.words.PARTS[p] || {}).in, s);
  const line = (n, s, p) => LINE[n] === 'fur' ? group('fur', s) : LINE[n] || (n && !RC.words.LINES[n] && p ? part(p, s) : '');
  RC.pics = {
    handler, group, part, line, old: n => OLD[n] || '',
    // the picture of something found: a check-first shows its check, a worn part shows the worn one, the rest show what fixes it
    found: (x, s) => {
      if (x.open) return RC.checks.LIST[x.checks[0]].pic;
      const worn = /^(part:|weak|dead|swell|plugged)/.test(x.id), fix = x.recs[x.recs[0] === '' ? 1 : 0] || '';
      return worn && OLD[fix] || line(x.rec, s, x.part) || part(x.part, s);
    }
  };
})(window.RC = window.RC || {});
