// Readings said or pasted all at once, like "suction 118.4, head 331, outdoor 85". Tenths are kept.
// It works the way the live app's reading box does (src/diagnose/04-paste-readings.js): every number is matched to the words in front of
// it, a number two of them want goes to the one that ends nearest, and the longer words win when they end together.
(RC => {
  const T = '(-?\\d{1,3}(?:\\.\\d+)?)', P = '(\\d{2,3}(?:\\.\\d+)?)', A = '(\\d{1,3}(?:\\.\\d+)?)', S = '(-?0?\\.\\d{1,3})';
  const W = { // the words for each reading
    suction: ['(?:suction|low)(?:\\s*side)?(?:(?:\\s*line)?\\s*press(?:ure)?)?|vapor(?:\\s*line)?\\s*press(?:ure)?|ss|lp', P], head: ['(?:head|high(?:\\s*side)?)(?:\\s*press(?:ure)?)?|(?:discharge|liquid)(?:\\s*line)?\\s*press(?:ure)?|hp', P],
    outdoor: ['outdoor|outside|ambient|od|oat', T], suctionLine: ['(?:suction|vapor|big)\\s*(?:line(?:\\s*temp(?:erature)?)?|temp(?:erature)?)|slt', T], liquidLine: ['(?:liquid|small)\\s*(?:line(?:\\s*temp(?:erature)?)?|temp(?:erature)?)|liquid|llt', T],
    returnAir: ['return(?:\\s*air)?(?:\\s*temp(?:erature)?)?|indoor(?:\\s*temp(?:erature)?)?|rat', T], wetBulb: ['(?:return\\s*(?:air\\s*)?|indoor\\s*)?wet\\s*bulb|r?wb|iwb', T],
    supplyAir: ['supply(?:\\s*air)?(?:\\s*temp(?:erature)?)?|sat', T], supplyWet: ['supply\\s*(?:air\\s*)?wet\\s*bulb|swb', T], superheat: ['super\\s*heat|sh', T], subcooling: ['sub\\s*cool(?:ing)?|sc', T],
    rla: ['rla(?:\\s*amps?)?|rated\\s*load(?:\\s*amps?)?', A], amps: ['running(?:\\s*amps?)?|comp(?:ressor)?\\s*amps?|amps?', A], lra: ['lra(?:\\s*amps?)?|locked[\\s-]*rotor(?:\\s*amps?)?', A], startAmps: ['in-?rush(?:\\s*amps?)?|start(?:ing|-?\\s*up)?(?:\\s*amps?)?', A],
    supply: ['supply(?:\\s*(?:static|plenum))?|plenum', S], ret: ['return(?:\\s*static)?', S], filter: ['filter(?:\\s*(?:pressure\\s*)?drop)?', S], coil: ['(?:evaporator\\s*)?coil(?:\\s*(?:pressure\\s*)?drop)?', S], rated: ['rated(?:\\s*static)?|max(?:imum)?\\s*static', S],
    flame: ['flame(?:\\s*(?:signal|current|sens(?:or|e)))?|signal|micro\\s*amps?', A], ohms: ['ohms?|igniter|resistance', A], manifold: ['manifold(?:\\s*pressure)?', A], inlet: ['inlet(?:\\s*pressure)?|incoming|supply', A],
    kit: ['(?:heat\\s*)?kit(?:\\s*size)?|size|kilo\\s*watts?|kw', A], kitVolts: ['volt(?:s|age)?|v', P], kitAmps: ['amp(?:s|erage)?|pull(?:s|ing)?|a', A], riseFrom: ['(?:temp(?:erature)?\\s*)?rise(?:\\s*range)?|low(?:est)?(?:\\s*rise)?|from', T], riseTo: ['to|high(?:est)?(?:\\s*rise)?', T]
  };
  const as = { heatSuction: W.suction, heatHead: W.head, heatOutdoor: W.outdoor, heatReturn: W.returnAir, gasReturn: W.returnAir, gasSupply: W.supplyAir };
  const SETS = {
    cool: { list: ['suction', 'head', 'outdoor', 'suctionLine', 'liquidLine', 'returnAir', 'wetBulb', 'superheat', 'subcooling'], like: 'suction 105, head 300, outdoor 85, suction line 62, liquid line 92' },
    heat: { list: ['heatSuction', 'heatHead', 'heatOutdoor', 'heatReturn'], like: 'suction 75, head 340, outdoor 38, return 70' },
    split: { list: ['returnAir', 'wetBulb', 'supplyAir', 'supplyWet'], like: 'return 77, wet bulb 65, supply 58, supply wet bulb 55' },
    comp: { list: ['rla', 'amps', 'lra', 'startAmps'], like: 'RLA 20, running 16, LRA 110, starting 104' },
    air: { list: ['supply', 'ret', 'filter', 'coil', 'rated'], like: 'supply .38, return .42, filter .15' },
    flame: { list: ['flame'], like: 'flame signal 3.2' }, ignite: { list: ['ohms'], like: '52 ohms, or OL' }, press: { list: ['manifold', 'inlet'], like: 'natural gas, manifold 3.5, inlet 7' },
    strips: { list: ['kit', 'kitVolts', 'kitAmps'], like: '10 kilowatts, 240 volts, 38 amps' }, rise: { list: ['gasReturn', 'gasSupply', 'riseFrom', 'riseTo'], like: 'return 70, supply 120' }
  };
  // Some keyboards write a spoken number in words, or take it for a time of day: three thirty-two, or 3:32, for 332.
  const N = { oh: 0, zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const any = Object.keys(N).join('|'), point = `point(?=[\\s-]+(?:${any})\\b)`, SPOKEN = new RegExp(`\\b(?!oh\\b)(?:a\\s+(?=hundred))?(?:${any}|hundred|${point})(?:[\\s-]+(?:and\\s+(?=(?:${any})\\b))?(?:${any}|hundred|${point}))*\\b`, 'gi');
  const run = list => list.reduce((s, w, i) => N[list[i - 1]] >= 20 && N[w] > 0 && N[w] < 10 ? s.slice(0, -1) + N[w] : s + N[w], '');
  const spell = said => {
    const t = said.toLowerCase().split(/[\s-]+/).filter(w => w !== 'a' && w !== 'and'), p = t.indexOf('point'), whole = p < 0 ? t : t.slice(0, p), h = whole.indexOf('hundred');
    return (h < 0 ? run(whole) : (run(whole.slice(0, h)) || '1') + run(whole.slice(h + 1)).padStart(2, '0')) + (p < 0 ? '' : '.' + run(t.slice(p + 1).filter(w => w in N)));
  };
  const digits = text => String(text).replace(/\b(\d{1,2}):(\d{2})\b/g, '$1$2').replace(/(\d)\s*\bpoint\s+(?=[a-z\d])/gi, '$1.').replace(SPOKEN, m => /^one$/i.test(m) ? m : spell(m))
    .replace(/\bminus\s*(?=\d)/gi, '-').replace(/\bpoint\s*(?=\d)/gi, '.').replace(/(\d),(?=\d{3}\b)/g, '$1');
  const tidy = (v, f) => { let x = String(v); if (RC.checks.FIELDS[f] && RC.checks.FIELDS[f].abs) x = x.replace('-', ''); return x.slice(0, 6); };
  // An open igniter has no number: the meter says OL
  const OPEN = /\bo\s*\.?\s*l\b|\bopen\b|\binfinit|\bover\s*(?:load|limit)/i;
  // What a size, volts and amps are is mostly said behind the number: 10 kilowatts, 240 volts. Whichever comes first in the text goes for all of it
  const behind = (t, list) => {
    const out = {}; if (!/^[^a-z]*\d/i.test(t.replace(/^\s*(?:it(?:'|’)?s|it is|a|an|the)\b/i, ''))) return out;
    for (const f of list) { const m = t.match(new RegExp(`(?:^|[^\\d.])${W[f][1]}\\s*(?:${W[f][0]})\\b`, 'i')); if (m) out[f] = tidy(m[1], f); }
    return out;
  };
  const all = (check, text, s) => {
    const t = digits(text), hits = [], C = RC.checks, list = SETS[check].list.filter(f => !/^rise/.test(f) || C.burns(s));
    if (check === 'ignite' && OPEN.test(text)) return { ohms: 'OL' };
    const said = check === 'strips' ? behind(t, list) : {}; if (Object.keys(said).length) return said;
    for (const f of list) {
      const [words, number] = as[f] || W[f], re = new RegExp(`(${words})[^0-9.\\-]{0,14}(?:-(?!\\.?\\d))?${number}`, 'gi');
      for (let m; (m = re.exec(t));) {
        re.lastIndex = m.index + 1;
        if (/[a-z]/i.test(t[m.index - 1] || '')) continue;
        const v = m[2], from = m.index + m[0].length - v.length, after = t.slice(from + v.length, from + v.length + 9), psi = /press|psi/i.test(m[0]) || /^\s*psi/i.test(after);
        // a pressure is never a temperature, or the other way around
        if (/^(suctionLine|liquidLine)$/.test(f) && psi || /^(suction|head)$/.test(f) && /^\s*(?:°|deg|f\b)/i.test(after)) continue;
        if (/\d/.test(t[from + v.length] || '')) continue;
        hits.push({ f, v, from, to: from + v.length, start: m.index, end: m.index + m[1].trim().length });
      }
    }
    const mine = f => hits.find(a => a.f === f && !hits.some(b => b.f !== f && b.from < a.to && a.from < b.to && (b.end > a.end || b.end === a.end && b.start < a.start)));
    const out = {}, gas = check === 'press' && (/\bpropane\b|\blpg?\b/i.test(t) ? 'lp' : /\bnatural\b/i.test(t) ? 'ng' : ''); if (gas) out.fuel = gas;
    for (const f of list) { const h = mine(f); if (h) out[f] = tidy(h.v, f); }
    // a test with one number doesn't need its name said
    if (list.length === 1 && !Object.keys(out).length) { const v = RC.hear.one(text, list[0]); if (v) out[list[0]] = v; }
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
    one: (text, f) => { const m = digits(text).match(/-?(?:\d+(?:\.\d+)?|\.\d+)/); if (!m) return ''; const F = RC.checks.FIELDS[f]; return tidy(F.minus ? m[0] : m[0].replace('-', ''), f); }
  };
})(window.RC = window.RC || {});
