// Checks readings that are said or pasted: random sentences read the same as in the live app's reading box, whatever the order, and
// numbers written out in words. For Claude's checks only; no part of the app.
//   node app/tests/say.js [sentences] [seed]
const T = require('./load'), path = require('path'), RC = T.app(...T.RULES, 'js/words.js', 'js/plate.js', 'js/checks.js', 'js/answers.js', 'js/hear.js', 'js/call.js'), N = +process.argv[2] || 40000, r = T.random(+process.argv[3] || 7), one = a => a[Math.floor(r() * a.length)];
let bad = 0; const wrong = t => { if (bad++ < 25) console.log('WRONG  ' + t); };

// ---- the live app's own reading box
const src = T.read(path.join(T.LIVE, 'src/diagnose/04-paste-readings.js')), live = new Function('S', 'PTD', 'satT', src.slice(0, src.indexOf("$('parseDiag')")) + '\nreturn parseReadings;');
const NAMES = { psuc: 'suction', phead: 'head', odt: 'outdoor', rat: 'returnAir', rwb: 'wetBulb', tsuc: 'suctionLine', tliq: 'liquidLine', camp: 'amps', rla: 'rla', lra: 'lra', inrush: 'startAmps', sup: 'supply', ret: 'ret', fdrop: 'filter', cdrop: 'coil', rated: 'rated' };
const SAID = { // what a person or a gauge app would write for each
  cool: { psuc: ['suction', 'Suction pressure', 'low side', 'SS', 'LP', 'vapor pressure'], phead: ['head', 'Head pressure', 'high side', 'discharge pressure', 'liquid pressure', 'HP'], odt: ['outdoor', 'OD', 'ambient', 'outside', 'outdoor temp'], tsuc: ['suction line', 'Suction line temp', 'SLT', 'suction temp', 'vapor line'], tliq: ['liquid line', 'Liquid line temp', 'LLT', 'liquid temp'], rat: ['return', 'return air', 'RAT', 'return temp', 'indoor temp'], rwb: ['wet bulb', 'WB', 'return wet bulb', 'indoor wet bulb'] },
  comp: { rla: ['RLA', 'RLA amps'], camp: ['amps', 'compressor amps', 'running amps'], lra: ['LRA', 'locked rotor', 'LRA amps'], inrush: ['inrush', 'starting amps', 'startup amps'] },
  air: { sup: ['supply', 'supply static', 'plenum'], ret: ['return', 'return static'], fdrop: ['filter', 'filter drop'], cdrop: ['coil', 'coil drop'], rated: ['rated', 'max static'] }
};
const RANGE = { psuc: [60, 190], phead: [180, 480], odt: [60, 115], tsuc: [35, 85], tliq: [70, 120], rat: [65, 89], rwb: [50, 79], camp: [6, 30], rla: [10, 30], lra: [60, 150], inrush: [60, 150] }, JOIN = [' ', ': ', ' is ', ' = ', ', ', ' was ', ' at '], NEXT = [', ', ' ', '\n', '. ', ' and ', '; '], UNIT = { psuc: ['', ' psi', ' PSIG'], phead: ['', ' psi', ' PSIG'], odt: ['', ' °F', '°', ' degrees'], tsuc: ['', ' °F', '°'], tliq: ['', ' °F', '°'], rat: ['', ' °F', '°'], rwb: ['', ' °F', '°'] };
for (let i = 0; i < N; i++) {
  const check = one(['cool', 'cool', 'cool', 'comp', 'air']), keys = Object.keys(SAID[check]).filter(() => r() < .75).sort(() => r() - .5); if (!keys.length) continue;
  const val = {}, text = keys.map(k => { val[k] = check === 'air' ? '.' + String(Math.floor(5 + r() * 90)).padStart(2, '0') : String(Math.round(RANGE[k][0] + r() * (RANGE[k][1] - RANGE[k][0]))); return one(SAID[check][k]) + one(JOIN) + val[k] + one(UNIT[k] || ['']); }).join(one(NEXT));
  const S = {}; live(S, {}, () => 0)(text, Object.keys(NAMES)); const mine = RC.hear.all(check, text, RC.call.system());
  for (const k of keys) { const got = mine[NAMES[k]], was = S[k]; if (Number(got) !== Number(val[k])) wrong(`"${text.replace(/\n/g, ' / ')}": ${NAMES[k]} is ${got}, was said as ${val[k]}${was === Number(val[k]) ? ' (the live app has it right)' : ` (the live app says ${was})`}`); }
  for (const f in mine) if (f !== 'refr' && !keys.some(k => NAMES[k] === f)) wrong(`"${text}": ${f} is ${mine[f]}, and nobody said it`);
}

// ---- one number, in words
for (const [t, want, f] of [['forty five', '45'], ['forty-five', '45'], ['Forty five point five', '45.5'], ['Five.', '5'], ['one eighteen', '118'], ['1:18', '118'], ['three thirty-two', '332'], ['3:32', '332'], ['three hundred thirty two', '332'], ['a hundred and four', '104'], ['a hundred', '100'], ['one hundred eighteen point four', '118.4'], ['one oh four', '104'], ['one one eight', '118'], ['point three eight', '.38'], ['zero point three eight', '0.38'], ['41 point 5', '41.5'], ['41 point five', '41.5'], ['that one is 45', '45'], ['oh, 45', '45'], ['ninety', '90'], ['two hundred', '200'], ['one twenty', '120'], ['twelve', '12'], ['41.5 microfarads', '41.5'], ['118.4 PSI', '118.4'], ['nothing', ''], ['', ''], ['someone weighted it', ''], ['minus five', '-5', 'heatOutdoor'], ['minus 5', '-5', 'heatOutdoor'], ['-5', '-5', 'heatOutdoor'], ['minus five', '5']]) { const got = RC.hear.one(t, f || 'capRated'); if (got !== want) wrong(`"${t}" is ${got || 'nothing'}, not ${want || 'nothing'}`); }
// ---- several, in words
const s = RC.call.system(); for (const [c, t, want] of [
  ['cool', 'suction one eighteen head three thirty two outdoor eighty five suction line fifty one liquid line ninety two', { suction: '118', head: '332', outdoor: '85', suctionLine: '51', liquidLine: '92' }],
  ['cool', 'suction 1:18, head 3:32, outdoor 85', { suction: '118', head: '332', outdoor: '85' }], ['cool', 'suction one hundred eighteen point five head three hundred and thirty two', { suction: '118.5', head: '332' }],
  ['cool', 'R four ten A suction 118 head 332 superheat ten subcooling eleven', { suction: '118', head: '332', refr: '410', suctionLine: '49.6', liquidLine: '91.9' }], ['cool', 'the suction one is 118 and the head is 332', { suction: '118', head: '332' }],
  ['cool', 'suction line 51 degrees suction 118.4 liquid line 92.5 head 332', { suction: '118.4', head: '332', suctionLine: '51', liquidLine: '92.5' }], ['cool', 'suction 51°F head 332', { head: '332' }],
  ['air', 'supply point three eight return point four two filter point one five', { supply: '.38', ret: '.42', filter: '.15' }], ['comp', 'RLA twenty running sixteen LRA one ten starting one oh four', { rla: '20', amps: '16', lra: '110', startAmps: '104' }],
  ['split', 'return seventy seven wet bulb sixty five supply fifty eight supply wet bulb fifty five', { returnAir: '77', wetBulb: '65', supplyAir: '58', supplyWet: '55' }]]) {
  const got = RC.hear.all(c, t, s), a = JSON.stringify(Object.entries(got).sort()), b = JSON.stringify(Object.entries(want).sort()); if (a !== b) wrong(`"${t}" is ${a}, not ${b}`);
}
console.log(bad ? bad + ' wrong' : `${N} sentences and every number in words, right.`); process.exitCode = bad ? 1 : 0;
