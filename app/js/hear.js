// Readings said or pasted all at once, like "suction 118.4, head 331, outdoor 85". Tenths are kept.
// It works the way the live app's reading box does (src/diagnose/04-paste-readings.js): every number is matched to the words in front of
// it, a number two of them want goes to the one that ends nearest, and the longer words win when they end together.
(RC => {
  const T = '(-?\\d{1,3}(?:\\.\\d+)?)', P = '(\\d{2,3}(?:\\.\\d+)?)', A = '(\\d{1,3}(?:\\.\\d+)?)', S = '(-?0?\\.\\d{1,3})';
  const W = { // the words for each reading
    suction: ['(?:suction|vapor|low)(?:\\s*side)?(?:\\s*line)?(?:\\s*press(?:ure)?)?|ss|lp', P], head: ['(?:head|high\\s*side|high|discharge|liquid(?:\\s*line)?(?=\\s*press))(?:\\s*line)?(?:\\s*press(?:ure)?)?|hp', P],
    outdoor: ['outdoor|outside|ambient|od|oat', T], suctionLine: ['(?:suction|vapor|big)\\s*(?:line(?:\\s*temp(?:erature)?)?|temp(?:erature)?)|slt', T], liquidLine: ['(?:liquid|small)\\s*(?:line(?:\\s*temp(?:erature)?)?|temp(?:erature)?)|liquid|llt', T],
    returnAir: ['return(?:\\s*air)?(?:\\s*temp(?:erature)?)?|indoor(?:\\s*temp(?:erature)?)?|rat', T], wetBulb: ['(?:return\\s*(?:air\\s*)?|indoor\\s*)?wet\\s*bulb|r?wb|iwb', T],
    supplyAir: ['supply(?:\\s*air)?(?:\\s*temp(?:erature)?)?|sat', T], supplyWet: ['supply\\s*(?:air\\s*)?wet\\s*bulb|swb', T], superheat: ['super\\s*heat|sh', T], subcooling: ['sub\\s*cool(?:ing)?|sc', T],
    rla: ['rla(?:\\s*amps?)?|rated\\s*load(?:\\s*amps?)?', A], amps: ['running(?:\\s*amps?)?|comp(?:ressor)?\\s*amps?|amps?', A], lra: ['lra(?:\\s*amps?)?|locked[\\s-]*rotor(?:\\s*amps?)?', A], startAmps: ['in-?rush(?:\\s*amps?)?|start(?:ing|-?\\s*up)?(?:\\s*amps?)?', A],
    supply: ['supply(?:\\s*(?:static|plenum))?|plenum', S], ret: ['return(?:\\s*static)?', S], filter: ['filter(?:\\s*(?:pressure\\s*)?drop)?', S], coil: ['(?:evaporator\\s*)?coil(?:\\s*(?:pressure\\s*)?drop)?', S], rated: ['rated(?:\\s*static)?|max(?:imum)?\\s*static', S]
  };
  const heat = { heatSuction: W.suction, heatHead: W.head, heatOutdoor: W.outdoor, heatReturn: W.returnAir };
  const SETS = {
    cool: { list: ['suction', 'head', 'outdoor', 'suctionLine', 'liquidLine', 'returnAir', 'wetBulb', 'superheat', 'subcooling'], like: 'suction 105, head 300, outdoor 85, suction line 62, liquid line 92' },
    heat: { list: Object.keys(heat), like: 'suction 75, head 340, outdoor 38, return 70' },
    split: { list: ['returnAir', 'wetBulb', 'supplyAir', 'supplyWet'], like: 'return 77, wet bulb 65, supply 58, supply wet bulb 55' },
    comp: { list: ['rla', 'amps', 'lra', 'startAmps'], like: 'RLA 20, running 16, LRA 110, starting 104' },
    air: { list: ['supply', 'ret', 'filter', 'coil', 'rated'], like: 'supply .38, return .42, filter .15' }
  };
  const tidy = (v, f) => { let x = String(v); if (RC.checks.FIELDS[f] && RC.checks.FIELDS[f].abs) x = x.replace('-', ''); return x.slice(0, 6); };
  const all = (check, text, s) => {
    const t = String(text).replace(/\bminus\s*(?=\d)/gi, '-').replace(/\bpoint\s*(?=\d)/gi, '.').replace(/(\d),(?=\d{3}\b)/g, '$1'), hits = [];
    for (const f of SETS[check].list) {
      const [words, number] = heat[f] || W[f], re = new RegExp(`(${words})[^0-9.\\-]{0,14}(?:-(?!\\.?\\d))?${number}`, 'gi');
      for (let m; (m = re.exec(t));) {
        re.lastIndex = m.index + 1;
        if (/[a-z]/i.test(t[m.index - 1] || '')) continue;
        if (/^(suctionLine|liquidLine)$/.test(f) && /press|psi/i.test(m[0])) continue;
        const v = m[2], from = m.index + m[0].length - v.length;
        if (/\d/.test(t[from + v.length] || '')) continue;
        hits.push({ f, v, from, to: from + v.length, start: m.index, end: m.index + m[1].trim().length });
      }
    }
    const mine = f => hits.find(a => a.f === f && !hits.some(b => b.f !== f && b.from < a.to && a.from < b.to && (b.end > a.end || b.end === a.end && b.start < a.start)));
    const out = {};
    for (const f of SETS[check].list) { const h = mine(f); if (h) out[f] = tidy(h.v, f); }
    if (check === 'cool' || check === 'heat') { const m = t.match(/\br[\s-]?(410|454|407|32|22)\s*[abc]?\b/i); if (m) out.refr = m[1]; }
    // superheat and subcooling turn into the line temperatures they came from, when those weren't said
    if (check === 'cool') {
      const refr = out.refr || RC.checks.get(s, 'refr'), at = f => Number(out[f] || RC.checks.get(s, f));
      for (const [said, line, p, side, way] of [['superheat', 'suctionLine', 'suction', 'dew', 1], ['subcooling', 'liquidLine', 'head', 'bubble', -1]]) {
        if (out[said] !== undefined && out[line] === undefined && refr && at(p) >= RC.rules.LEAST[p]) out[line] = String(Math.round((RC.pt.temp(refr, at(p), side) + way * Number(out[said])) * 10) / 10);
        delete out[said];
      }
    }
    return out;
  };
  RC.hear = {
    can: check => !!SETS[check], like: check => 'Like: ' + SETS[check].like, all,
    // the first number in what was said, for one reading
    one: (text, f) => { const m = String(text).replace(/\bminus\s*(?=\d)/gi, '-').replace(/\bpoint\s*(?=\d)/gi, '.').replace(/(\d),(?=\d{3}\b)/g, '$1').match(/-?(?:\d+(?:\.\d+)?|\.\d+)/); if (!m) return ''; const F = RC.checks.FIELDS[f]; return tidy(F.minus ? m[0] : m[0].replace('-', ''), f); }
  };
})(window.RC = window.RC || {});
