// What a typed model and serial number say: what the unit is, its size, its refrigerant, the year it was made.
// The patterns, the size codes and the serial rules are the live app's (src/equipment/04-brand-and-serial.js, 05-model-patterns.js and the
// prefixes of 01-family-table.js, v205). It records no document for them, except where a line below says so. The makers' own model
// charts are in js/nomen.js, loaded from where it is; it names the document behind each code, and only the codes with one count here.
(RC => {
  const TONC = { 18: 1.5, 24: 2, 30: 2.5, 36: 3, 42: 3.5, 48: 4, 60: 5 }, CFMT = { '08': 2, 10: 2.5, 12: 3, 14: 3.5, 16: 4, 20: 5 };
  const GTON = n => n <= 20 ? 1.5 : n <= 26 ? 2 : n <= 32 ? 2.5 : n <= 38 ? 3 : n <= 44 ? 3.5 : n <= 50 ? 4 : 5;
  const MP = [
    // Lennox furnaces: ML180UH070P36B, EL296UH070XV36B, SL280UH070V36B, SLP98UH070V36B
    [/^(ML|EL|SL)([12P])(80|9\d)(UH|DF|UC|DH|HO)(\d{3})[A-Z]?([EPV])(\d{2})([ABCD])?/,m=>({brand:'lennox',kind:'furnace',afue:+m[3],kbtu:+m[5],tons:TONC[m[7]]})],
    // older Lennox furnaces: G51MP-36B-070, G61MPV-36B-071, G40UH-36A-070
    [/^G(\d{2})([A-Z]{1,4})(\d{2})([A-D])(\d{3})/,m=>({brand:'lennox',kind:'furnace',afue:{40:80,43:80,50:80,51:92,60:92,61:95,71:95}[m[1]],kbtu:Math.floor(+m[5]/5)*5,tons:TONC[m[3]]})],
    // Lennox air handlers: CBX25UH-036, CBX26UHV-036, CBA25UHV-036, CBK45UHET-036
    [/^CB[AKX]?(\d{2})([A-Z]{0,5})(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:'ah',tons:TONC[+m[3]]})],
    // Lennox outdoor: ML14XC1-036, EL16XC1-036, SL18XCV-036, ML17KC2-036 (K = R-454B), ML14XP1-036
    [/^(ML|EL|SL)(\d{2})([KX])([CPL])([12V])?(018|024|030|036|042|048|060)?/,m=>({brand:'lennox',kind:m[4]==='C'?'ac':'hp',refr:m[3]==='K'?'454':'410',stages:{1:'1',2:'2',V:'v'}[m[5]],tons:m[6]?TONC[+m[6]]:undefined})],
    // older Lennox outdoor: XC13-036, XC21-036, XP16-036, 13ACX-036, 14HPX-036
    [/^X([CP])(\d{2})(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:m[1]==='C'?'ac':'hp',tons:TONC[+m[3]]})],
    [/^(\d{2})(ACX|HPX|ACB|HPB)(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:/HP/.test(m[2])?'hp':'ac',tons:TONC[+m[3]]})],
    // Carrier outdoor: 24ACC636A003, 25HCC536A003, 24ANB136, 24VNA036 (24/26 AC, 25/27 heat pump; 26/27 R-454B)
    [/^(24|25|26|27)([A-Z]{3})(\d)\d?[A-Z]?(18|24|30|36|42|48|60)/,m=>({brand:'carrier',kind:{24:'ac',25:'hp',26:'ac',27:'hp'}[m[1]],refr:+m[1]>=26?'454':'410',tons:TONC[+m[4]],stages:/VNA/.test(m[2])?'v':/ANB|ACB|TPA|TPB|HNB|HCB/.test(m[2])?'2':undefined})],
    // Bryant outdoor: 113ANA036, 180ANA036 (1xx AC), 213ANA036, 286BNC036 (2xx heat pump)
    [/^([12])(1\d|2\d|8\d)([A-Z]{3})0?(18|24|30|36|42|48|60)/,m=>({brand:'bryant',kind:m[1]==='1'?'ac':'hp',tons:TONC[+m[4]]})],
    // Payne outdoor: PA13NA036 (AC), PH13NA036 (heat pump)
    [/^P([AH])(\d{2})[A-Z]{2,3}0?(18|24|30|36|42|48|60)/,m=>({brand:'payne',kind:m[1]==='A'?'ac':'hp',tons:TONC[+m[3]]})],
    // Carrier furnaces: 58STA090, 58TN0A060M14, 59SC5A080E17-14 (58 = 80 %, 59 = 90 %+; the width, then the airflow in hundreds of CFM)
    [/^(58|59)([A-Z]{2,4})\d?[A-Z]?(\d{3})(?:[A-Z](14|17|21|24)(08|10|12|14|16|20)?)?/,m=>({brand:'carrier',kind:'furnace',eff:m[1]==='58'?'80':'90',kbtu:+m[3],tons:m[5]?CFMT[m[5]]:undefined})],
    // Bryant furnaces: 800SA36040E14 (8xx 80 %), 926TB36060V17 (9xx 90 %+); older 315AAV036070 (80 %), 355MAV042080 (90 %+)
    [/^([89])\d\d[A-Z]{1,3}(\d{2})(\d{3})(?:[A-Z](14|17|21|24))?/,m=>({brand:'bryant',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]]})],
    [/^3([15])\d[A-Z]{2,3}0?(\d{2})(\d{3})/,m=>({brand:'bryant',kind:'furnace',eff:m[1]==='1'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]]})],
    // Payne furnaces: PG8MAA036070 (80 %), PG92ESA36060 (90 %+)
    [/^PG([89])\d?[A-Z]{1,4}\d?[A-Z]{0,3}0?(\d{2})(\d{3})/,m=>({brand:'payne',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]]})],
    // Trane outdoor: 4TTR3036D1000A (AC), 4TWR4036 (heat pump); American Standard: 4A7A3036 (7 AC), 4A6H5036 (6 heat pump); 2 = R-22, 4 = R-410A, 5 = R-454B
    [/^([2-5])(TT|TW)([A-Z])(\d)0?(18|24|30|36|42|48|60)/,m=>({brand:'trane',kind:m[2]==='TT'?'ac':'hp',refr:{2:'22',4:'410',5:'454'}[m[1]],tons:TONC[+m[5]],stages:m[3]==='V'?'v':undefined})],
    [/^([2-5])A([67])([A-Z])(\d)0?(18|24|30|36|42|48|60)/,m=>({brand:'amstd',kind:m[2]==='7'?'ac':'hp',refr:{2:'22',4:'410',5:'454'}[m[1]],tons:TONC[+m[5]]})],
    // Trane furnaces: S9V2B060U3PSAA, S8X1B060M3PSCA (the width letter, then the input, then the airflow in tons)
    [/^S([89])([A-Z])(\d)([A-D])(\d{3})[UDM]?([2-5])?/,m=>({brand:'trane',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[5],tons:m[6]?+m[6]:undefined})],
    // American Standard furnaces: A801X060AU3SAA, A952V080BU4VAA
    [/^A(80|9[2-8])(\d)([A-Z])(\d{3})([A-D])?[UDM]?([2-5])?/,m=>({brand:'amstd',kind:'furnace',afue:+m[1],kbtu:+m[4],tons:m[6]?+m[6]:undefined})],
    // older Trane / American Standard furnaces: TUD2B080A9V3VB, TUE1A040A9241A, AUD2B080A9V3VB
    [/^([TA])([UD])([A-Z])(\d)([A-D])(\d{3})/,m=>({brand:m[1]==='T'?'trane':'amstd',kind:'furnace',kbtu:+m[6]})],
    // Trane / American Standard air handlers: TEM4A0B36S31SA, TAM7A0C36H31SB, GAM5A0C36M31SA
    [/^(TEM|TAM|GAM|GAT|TMM)(\d)[A-Z]\d([A-D])(18|24|30|36|42|48|60)/,m=>({brand:/^GA/.test(m[1])?'amstd':'trane',kind:'ah',tons:TONC[+m[4]]})],
    // Goodman / Amana / Daikin outdoor: GSX140361, GSZ140361 (Z = heat pump), GSXC180361, ASX140361, DX16SA0361
    [/^(GSXC|GSZC|GSXN|GSXH|GSZH|GSXB|GSZB|GSXM|GSZM|GSXV|GSZV|GSX|GSZ|AVXC|AVZC|ASXC|ASZC|ASX|ASZ|ANX|ANZ|GXV|GZV|DX|DZ)(\d{2})[A-Z0-9]{0,3}?0?(18|24|30|36|42|48|60)/,m=>({brand:m[1][0]==='A'?'amana':m[1][0]==='D'?'daikin':'goodman',kind:/Z/.test(m[1])?'hp':'ac',tons:TONC[+m[3]],stages:/V/.test(m[1])?'v':undefined})],
    [/^(GLXS|GLZS|GLXT|GLZT)\d[A-Z]{2}(18|24|30|36|42|48|60)/,m=>({brand:'goodman',kind:/Z/.test(m[1])?'hp':'ac',refr:'32',tons:TONC[+m[2]],stages:/T$/.test(m[1])?'2':undefined})],
    // Goodman / Amana furnaces: GMS80603AN, GMVC960803BN, GMEC960603BN, GM9S960603BN, GDH81005CN, AMVC960603BN (AFUE, input, blower tons, width letter)
    [/^([GA])([MCD])\d?([A-Z]{1,3})(8|9\d)0?(\d{2,3})(\d)([A-D])/,m=>({brand:m[1]==='G'?'goodman':'amana',kind:'furnace',afue:m[4]==='8'?80:+m[4],kbtu:+m[5],tons:+m[6]>=2&&+m[6]<=5?+m[6]:undefined})],
    // Daikin furnaces: DM80SE0603BN, DM96VC0803BN
    [/^D([MCD])(80|9\d)([A-Z]{2})(\d{3})(\d)([A-D])/,m=>({brand:'daikin',kind:'furnace',afue:+m[2],kbtu:+m[4],tons:+m[5]>=2&&+m[5]<=5?+m[5]:undefined})],
    // Goodman air handlers and furnace coils: ARUF37C14, ASPT37C14, AVPTC37C14; CAPF3636B6, CHPF
    [/^(ARUF|ASPT|AVPTC|AMVT|ARPT|AWUF|ASUF|AVPEC|AHVE|ARUM|AWST)(\d{2})/,m=>({brand:'goodman',kind:'ah',tons:GTON(+m[2])})],
    [/^(CAPF|CAPT|CHPF|CAUF|CSCF|CHPT)(\d{2})/,m=>({brand:'goodman',kind:'coil',tons:GTON(+m[2])})],
    // Rheem / Ruud outdoor: RA1336AJ1NA (RA AC), RP1436AJ1NA (RP heat pump), UA / UP for Ruud; older RAKA-036JAZ
    [/^([RU])([AP])(\d{2})[A-Z]{0,2}(18|24|30|36|42|48|60)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:m[2]==='A'?'ac':'hp',tons:TONC[+m[4]]})],
    [/^([RU])([AP])[A-Z]{2}0?(18|24|30|36|42|48|60)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:m[2]==='A'?'ac':'hp',tons:TONC[+m[3]]})],
    // Rheem / Ruud furnaces: R801SA075314ZSB, R96VA0702521MSA, U95VA0703521MSA (AFUE, input, airflow, cabinet width)
    [/^([RU])(80|9\d)\d?([A-Z]{1,3})(\d{3})(\d{1,2})(14|17|21|24)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace',afue:+m[2],kbtu:+m[4],tons:m[5].length===2?({15:1.5,25:2.5,35:3.5}[m[5]]||+m[5][0]):+m[5]})],
    [/^([RU])(80|9\d)\d?([A-Z]{1,3})(\d{3})/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace',afue:+m[2],kbtu:+m[4]})],
    [/^([RU])G[A-Z]{2}\d{2}[A-Z]/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace'})],
    // Rheem / Ruud air handlers: RH1T3617STANJA, RHMV2421, UH1T3617 (tons, then cabinet width)
    [/^([RU])H[0-9A-Z]{1,5}?(18|24|30|36|42|48|60)(14|17|21|24)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'ah',tons:TONC[+m[2]]})],
    // York outdoor: YCJF36S41S1A (YC AC), YHJF36S41S1A (YH heat pump), YXV36 / YZV36 (variable); furnaces TG8S060B12MP11, TM9V100C20MP11, YP9C080B12MP12
    [/^Y([CH])[A-Z]{1,3}(18|24|30|36|42|48|60)/,m=>({brand:'york',kind:m[1]==='C'?'ac':'hp',tons:TONC[+m[2]]})],
    [/^Y([XZ])V(18|24|30|36|42|48|60)/,m=>({brand:'york',kind:m[1]==='X'?'ac':'hp',tons:TONC[+m[2]],stages:'v'})],
    [/^(T[GLMH]|Y[PG])([89])([A-Z])(\d{3})([A-D])(08|10|12|14|16|20)?/,m=>({brand:'york',kind:'furnace',eff:m[2]==='8'?'80':'90',kbtu:+m[4],tons:m[6]?CFMT[m[6]]:undefined})],
    // Heil / Tempstar family furnaces: N8MSN0701714A, N9MSB0601716A, F9MXT0601714A (input, cabinet width, airflow)
    [/^([NFGHTC])([89])M[A-Z]{2}(\d{3})(14|17|21|24)?(08|10|12|14|16|20)?/,m=>({brand:'',kind:'furnace',eff:m[2]==='8'?'80':'90',kbtu:+m[3],tons:m[5]?CFMT[m[5]]:undefined})],
    [/^[NHTCF]?4([AH])\d{1,2}?(18|24|30|36|42|48|60)/,m=>({brand:'',kind:m[1]==='A'?'ac':'hp',tons:TONC[+m[2]]})]
  ];

  // Families the patterns don't cover: brand, what it is, the metering device when the family has only one (EEV counts as a TXV), prefixes.
  // The Goodman coils' metering devices are from the Goodman line card 05.25, as the live app records it.
  const FAMILIES = [
    ['goodman', 'ah', '', 'AMST AWST ACST AMVT AHVE ARUF ASPT AVPTC AMVE MBVC MBVK'],
    ['goodman', 'furnace', '', 'GR9S GD9S AR9S AD9S GR9T GD9T GRVM97 GDVM97 GRVT96 GDVT96 GRVS96 GRVT80 GRVS80 GMVC GMVM GMSS GMES GMS8 GCVC AMVC AMVM AMES AMEC'],
    ['goodman', 'ac', '', 'GLXS GLXT GXV6S GXV9S'], ['goodman', 'hp', '', 'GLZS GLZT GZV6S GZV7S'],
    ['goodman', 'coil', 'txv', 'CAPT CAUTA CHPT CSCT CAPE CHPEA'], ['goodman', 'coil', 'piston', 'CAPF CAUF CSCF CHPF'],
    ['carrier', 'ah', 'txv', 'FG5 FG4 FJ5 45MUAAQ FT52 FT4B2 45MUHAQ FE5B FE4B FE4A'], ['carrier', 'ah', '', 'FJ4D 40MUAAQ FMA5 FMU5 FMC5 FMA4'],
    ['carrier', 'furnace', '', '59SC2 59SC5 59TP6 59TP5 59MN7 59TN6'], ['bryant', 'furnace', '', '915S 926T 987M 986T'], ['payne', 'furnace', '', 'PG96'],
    ['carrier', 'ac', '', '26SCA 24SCA 26SPA 26TPA 24SPA 24TPA 24TPB 26VNA 24VNA'], ['payne', 'ac', '', 'GA5SAN GA4SAN GA8TAN GA7TAN'],
    ['carrier', 'hp', '', '27SCA 25SCA 37MURA 38MURA 27SPA 27TPA 25SPA 25TPA 37MUHA 27VNA 25VNA'], ['payne', 'hp', '', 'GH5SAN GH8TAN GH7TAN'],
    ['carrier', 'coil', 'txv', 'CAAVU CAAMP CVAVA CVAMA CSAHP 45MULAQ'], ['carrier', 'coil', '', 'CAPVU CAPMP CNPVP CSPHP CVPVA CVPMA'],
    ['trane', 'ah', 'txv', '5TEM4'], ['trane', 'ah', '', '4TEM4 TEM4 5TEM6 4TEM6 TEM6 5TAM5 5TMM5 5TEMC 5TAMX TAM7 TAM9 4TEM7'],
    ['trane', 'furnace', '', 'S9X1 S8X1 S8B1 S9X2 S8X2 L8V S9V2 XC95M'], ['trane', 'hp', '', '5HPL5'],
    ['trane', 'coil', 'txv', '5TXC 5PXFH'], ['trane', 'coil', 'piston', '5MXC'], ['trane', 'coil', '', '5PXC 5AXA 4TXC 4MXC 4PXC'],
    ['lennox', 'ah', '', 'CBK45 CBA25 CBK47 CBA27 CBK48 CBA38'], ['lennox', 'coil', 'txv', 'CK40 CK41 CK42 CKU CKC CKH CKD CX35 CX38 CH35'],
    ['lennox', 'coil', '', 'C33 C35 CH33 CH23 CR33 CX34'] // older ones, in the design's list
  ].flatMap(([brand, kind, meter, list]) => list.split(' ').map(p => ({ brand, kind, meter, p }))).sort((a, b) => b.p.length - a.p.length);

  const BRANDS = { lennox: 'Lennox', carrier: 'Carrier', trane: 'Trane', amstd: 'American Standard', goodman: 'Goodman', amana: 'Amana', rheem: 'Rheem', ruud: 'Ruud', bryant: 'Bryant', payne: 'Payne', york: 'York', daikin: 'Daikin', heil: 'Heil', tempstar: 'Tempstar' };
  // brands that write their serial numbers the same way
  const SERIAL = { carrier: 'carrier', bryant: 'carrier', payne: 'carrier', trane: 'trane', amstd: 'trane', goodman: 'goodman', amana: 'goodman', daikin: 'goodman', rheem: 'rheem', ruud: 'rheem', lennox: 'lennox' };
  const clean = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  // The live app's modelInfo, without its line of text: every fact a pattern gives, and how many characters it covers
  const pattern = (q, outside) => {
    let o = null, span = 0;
    for (const [re, f] of MP) { const m = q.match(re); if (m && (o = f(m))) { span = m[0].length; break; } }
    if (!o && outside) { const m = q.match(/[A-Z]0?(18|24|30|36|42|48|60)(?=[A-Z]|$)/); if (m) o = { brand: '', kind: '', tons: TONC[+m[1]], sizeOnly: true }; }
    if (!o) return null;
    if (!(o.kbtu >= 30 && o.kbtu <= 200)) delete o.kbtu;
    if (!(o.afue >= 78 && o.afue <= 99)) delete o.afue;
    if (o.afue) o.eff = o.afue >= 90 ? '90' : '80';
    return { ...o, span };
  };
  // The makers' charts: only what a named document backs up
  const chart = model => {
    const d = typeof NOM === 'undefined' ? null : NOM.decode(model), o = {};
    if (!d) return o;
    if (d.kindOk) o.kind = d.kind;
    o.brand = d.b;
    for (const p of d.parts) if (p.lv === 'ok' && /metering|expansion/i.test(p.n)) o.meter = /orifice|flowrator|piston/i.test(p.m) ? 'piston' : /TXV|EEV|thermal|electronic/i.test(p.m) ? 'txv' : '';
    return o;
  };
  // A coil's size: the first two digits after its family's prefix. 43 means 42, the way the makers use it
  const coilTons = (q, p) => { const m = q.slice(p.length).match(/^[A-Z]*0?(\d\d)/), n = m ? +m[1] : 0; return n < 17 || n > 62 ? 0 : TONC[[18, 24, 30, 36, 42, 48, 60].reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a)]; };

  // The year a unit was made, from its serial number. Lennox: plant, then the year (digits 3 and 4). Trane and American Standard: the
  // year first (two digits since 2010, one digit 2002 to 2009). Carrier, Bryant and Payne: week, then year. Goodman, Amana and Daikin:
  // year, then month. Rheem and Ruud: a letter, then week and year. York and the rest aren't read.
  const year = (brand, serial, now = new Date().getFullYear()) => {
    const s = clean(serial), f = SERIAL[brand], full = n => n <= now % 100 + 1 ? 2000 + n : 1900 + n, week = n => n >= 1 && n <= 53;
    let m;
    if (s.length < 6 || !f) return 0;
    if (f === 'lennox') return (m = s.match(/^\d{2}(\d{2})[A-HJ-M]/)) ? full(+m[1]) : 0;
    if (f === 'trane') {
      if (s.length >= 10 && (m = s.match(/^(\d{2})(\d{2})\d/)) && +m[1] >= 10 && 2000 + +m[1] <= now && week(+m[2])) return 2000 + +m[1];
      return s.length === 9 && (m = s.match(/^([2-9])(\d{2})\d/)) && week(+m[2]) ? 2000 + +m[1] : 0;
    }
    if (f === 'carrier') return (m = s.match(/^(\d{2})(\d{2})[A-Z]\d/)) && week(+m[1]) ? full(+m[2]) : 0;
    if (f === 'goodman') return (m = s.match(/^(\d{2})(\d{2})\d{4}/)) && +m[2] >= 1 && +m[2] <= 12 ? full(+m[1]) : 0;
    return (m = s.match(/^[A-Z](\d{2})(\d{2})\d/)) && week(+m[1]) ? full(+m[2]) : 0;
  };

  const KINDS = { ac: 'Condenser', hp: 'Heat pump', furnace: 'Gas furnace', ah: 'Air handler', coil: 'Evaporator coil' };
  const PLACE = { ac: 'out', hp: 'out', furnace: 'in', ah: 'in', coil: 'coil' };
  const kept = new Map();
  // Everything the plate says. unit: { kind, model, serial }, and when it was read off a plate, brand and refr: the brand word and the
  // refrigerant printed on it. place: the page it's typed on (out, in or coil)
  const read = (unit, place) => {
    const key = [unit.model, unit.serial, unit.kind, unit.brand, unit.refr, place].join('|');
    if (kept.has(key)) return kept.get(key);
    const q = clean(unit.model), at = place || PLACE[unit.kind] || '', c = q.length < 5 ? {} : chart(unit.model), p = q.length < 5 ? null : pattern(q, at === 'out'), fam = q.length < 5 ? null : FAMILIES.find(f => q.startsWith(f.p));
    const kind = c.kind || p && p.kind || fam && fam.kind || '', o = { ...(p || {}), kind: kind || unit.kind || '', sure: !!kind };
    // the model's brand leads, and the refrigerant printed on the plate does (src/label/12-onto-the-card.js)
    o.brand = p && p.brand || c.brand || fam && fam.brand || unit.brand || '';
    if (unit.refr) o.refr = unit.refr;
    o.meter = c.meter || fam && fam.kind === o.kind && fam.meter || '';
    if (o.kind === 'coil' && !o.tons && fam) o.tons = coilTons(q, fam.p);
    if (o.kind === 'furnace') delete o.tons;
    if (kind) delete o.sizeOnly;
    o.year = year(o.brand, unit.serial);
    if (kept.size > 200) kept.clear();
    kept.set(key, o);
    return o;
  };
  // Does the model's pattern say one kind of unit and its maker's chart another? One misread letter can make a condenser a furnace, so a
  // plate that was read decides nothing then, and the technician says what it is (src/label/05-kind-of-unit.js)
  const torn = model => {
    const q = clean(model), kind = q.length < 5 ? '' : (pattern(q, false) || {}).kind || (FAMILIES.find(f => q.startsWith(f.p)) || {}).kind || '', d = kind && typeof NOM !== 'undefined' && NOM.decode(model);
    if (!d) return false;
    const can = d.kind ? [d.kind] : Object.values((NOM.L.find(l => l.id === d.id) || { kind: [0, {}] }).kind[1]);
    return can.length > 0 && !can.includes(kind);
  };
  // The refrigerant printed on a plate, as this app keeps it (src/equipment/04-brand-and-serial.js)
  const refr = t => { const s = String(t || '').toUpperCase(); return /454/.test(s) ? '454' : /410/.test(s) ? '410' : /407/.test(s) ? '407' : /R-?32\b/.test(s) ? '32' : /R-?22\b/.test(s) ? '22' : ''; };
  // The front of a model number, as far as the patterns know it: EL16XC1-048 out of EL16XC1-048-230A04, ML180UH090 out of ML180UH090P48C
  const short = model => {
    const q = clean(model), p = pattern(q, false), btu = p && p.kbtu ? [...q.slice(0, p.span).matchAll(new RegExp('0?' + p.kbtu, 'g'))].pop() : null, n = btu && btu.index > 2 ? btu.index + btu[0].length : p ? p.span : 0; let j = 0, out = '';
    if (!n) return String(model || '');
    for (const ch of model) { if (j >= n) break; out += ch; if (/[A-Z0-9]/i.test(ch)) j++; }
    return out.replace(/[-/ ]+$/, '');
  };
  const name = unit => [BRANDS[read(unit).brand], short(unit.model)].filter(Boolean).join(' ') || KINDS[unit.kind] || 'This unit';
  const big = t => t ? t[0].toUpperCase() + t.slice(1) : t;

  RC.plate = {
    KINDS, PLACE, BRANDS, read, name, year, clean, pattern, torn, refr,
    place: unit => PLACE[unit.kind] || '',
    // One line for the call: Lennox EL16XC1-048, 4 ton. Lennox ML180UH090, 80 %
    line: unit => { const i = read(unit), t = unit.kind === 'furnace' ? i.afue && i.afue + ' %' : i.tons && i.tons + ' ton'; return name(unit) + (t ? ', ' + t : ''); },
    // One line that says what it is: 4 ton condenser, R-410A, made in 2019.
    says: (unit, place) => {
      const i = read(unit, place), k = unit.kind || i.kind, t = i.tons ? i.tons + ' ton ' : '';
      const what = !k ? '' : k === 'furnace' ? (i.afue ? i.afue + ' % ' : '') + 'gas furnace' + (i.kbtu ? ', ' + i.kbtu + ',000 BTU' : '') : t + KINDS[k].toLowerCase();
      // the kind alone says nothing new
      if (!i.tons && !i.refr && !i.year && !i.afue && !i.kbtu) return '';
      const line = [what, PLACE[k] === 'out' && i.refr ? RC.pt.name(i.refr) : '', i.year ? 'made in ' + i.year : ''].filter(Boolean).join(', ');
      return line ? big(line) + '.' : '';
    }
  };
})(window.RC = window.RC || {});
