/* ---- what a model number says: the brand family, what the unit is, a furnace's efficiency, input and cabinet width, the tonnage, the
   refrigerant. Patterns for the families common in Houston; anything else is left for the tech (or the photo) to fill in ---- */
const TONC={18:1.5,24:2,30:2.5,36:3,42:3.5,48:4,60:5},WIDL={A:14.5,B:17.5,C:21,D:24.5},WIDN={14:14.5,17:17.5,21:21,24:24.5},CFMT={'08':2,10:2.5,12:3,14:3.5,16:4,20:5};
const GTON=n=>n<=20?1.5:n<=26?2:n<=32?2.5:n<=38?3:n<=44?3.5:n<=50?4:5;
const MP=[
  /* Lennox furnaces: ML180UH070P36B, EL296UH070XV36B, SL280UH070V36B, SLP98UH070V36B */
  [/^(ML|EL|SL)([12P])(80|9\d)(UH|DF|UC|DH|HO)(\d{3})[A-Z]?([EPV])(\d{2})([ABCD])?/,m=>({brand:'lennox',kind:'furnace',afue:+m[3],kbtu:+m[5],blower:{E:'ecm',P:'psc',V:'vs'}[m[6]],tons:TONC[m[7]],width:WIDL[m[8]]})],
  /* older Lennox furnaces: G51MP-36B-070, G61MPV-36B-071, G40UH-36A-070 */
  [/^G(\d{2})([A-Z]{1,4})(\d{2})([A-D])(\d{3})/,m=>({brand:'lennox',kind:'furnace',afue:{40:80,43:80,50:80,51:92,60:92,61:95,71:95}[m[1]],kbtu:Math.floor(+m[5]/5)*5,tons:TONC[m[3]],width:WIDL[m[4]]})],
  /* Lennox air handlers: CBX25UH-036, CBX26UHV-036, CBA25UHV-036, CBK45UHET-036 */
  [/^CB[AKX]?(\d{2})([A-Z]{0,5})(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:'ah',tons:TONC[+m[3]],blower:/V/.test(m[2])?'vs':/E/.test(m[2])?'ecm':undefined})],
  /* Lennox outdoor: ML14XC1-036, EL16XC1-036, SL18XCV-036, ML17KC2-036 (K = R-454B), ML14XP1-036 */
  [/^(ML|EL|SL)(\d{2})([KX])([CPL])([12V])?(018|024|030|036|042|048|060)?/,m=>({brand:'lennox',kind:m[4]==='C'?'ac':'hp',refr:m[3]==='K'?'454':'410',stages:{1:'1',2:'2',V:'v'}[m[5]],tons:m[6]?TONC[+m[6]]:undefined})],
  /* older Lennox outdoor: XC13-036, XC21-036, XP16-036, 13ACX-036, 14HPX-036 */
  [/^X([CP])(\d{2})(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:m[1]==='C'?'ac':'hp',tons:TONC[+m[3]]})],
  [/^(\d{2})(ACX|HPX|ACB|HPB)(018|024|030|036|042|048|060)/,m=>({brand:'lennox',kind:/HP/.test(m[2])?'hp':'ac',tons:TONC[+m[3]]})],
  /* Carrier outdoor: 24ACC636A003, 25HCC536A003, 24ANB136, 24VNA036 (24/26 AC, 25/27 heat pump; 26/27 R-454B) */
  [/^(24|25|26|27)([A-Z]{3})(\d)\d?[A-Z]?(18|24|30|36|42|48|60)/,m=>({brand:'carrier',kind:{24:'ac',25:'hp',26:'ac',27:'hp'}[m[1]],refr:+m[1]>=26?'454':'410',tons:TONC[+m[4]],stages:/VNA/.test(m[2])?'v':/ANB|ACB|TPA|TPB|HNB|HCB/.test(m[2])?'2':undefined})],
  /* Bryant outdoor: 113ANA036, 180ANA036 (1xx AC), 213ANA036, 286BNC036 (2xx heat pump) */
  [/^([12])(1\d|2\d|8\d)([A-Z]{3})0?(18|24|30|36|42|48|60)/,m=>({brand:'bryant',kind:m[1]==='1'?'ac':'hp',tons:TONC[+m[4]]})],
  /* Payne outdoor: PA13NA036 (AC), PH13NA036 (heat pump) */
  [/^P([AH])(\d{2})[A-Z]{2,3}0?(18|24|30|36|42|48|60)/,m=>({brand:'payne',kind:m[1]==='A'?'ac':'hp',tons:TONC[+m[3]]})],
  /* Carrier furnaces: 58STA090, 58TN0A060M14, 59SC5A080E17-14 (58 = 80 %, 59 = 90 %+; the width, then the airflow in hundreds of CFM) */
  [/^(58|59)([A-Z]{2,4})\d?[A-Z]?(\d{3})(?:[A-Z](14|17|21|24)(08|10|12|14|16|20)?)?/,m=>({brand:'carrier',kind:'furnace',eff:m[1]==='58'?'80':'90',kbtu:+m[3],width:WIDN[m[4]],tons:m[5]?CFMT[m[5]]:undefined})],
  /* Bryant furnaces: 800SA36040E14 (8xx 80 %), 926TB36060V17 (9xx 90 %+); older 315AAV036070 (80 %), 355MAV042080 (90 %+) */
  [/^([89])\d\d[A-Z]{1,3}(\d{2})(\d{3})(?:[A-Z](14|17|21|24))?/,m=>({brand:'bryant',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]],width:WIDN[m[4]]})],
  [/^3([15])\d[A-Z]{2,3}0?(\d{2})(\d{3})/,m=>({brand:'bryant',kind:'furnace',eff:m[1]==='1'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]]})],
  /* Payne furnaces: PG8MAA036070 (80 %), PG92ESA36060 (90 %+) */
  [/^PG([89])\d?[A-Z]{1,4}\d?[A-Z]{0,3}0?(\d{2})(\d{3})/,m=>({brand:'payne',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[3],tons:TONC[+m[2]]})],
  /* Trane outdoor: 4TTR3036D1000A (AC), 4TWR4036 (heat pump); American Standard: 4A7A3036 (7 AC), 4A6H5036 (6 heat pump); 2 = R-22, 4 = R-410A, 5 = R-454B */
  [/^([2-5])(TT|TW)([A-Z])(\d)0?(18|24|30|36|42|48|60)/,m=>({brand:'trane',kind:m[2]==='TT'?'ac':'hp',refr:{2:'22',4:'410',5:'454'}[m[1]],tons:TONC[+m[5]],stages:m[3]==='V'?'v':undefined})],
  [/^([2-5])A([67])([A-Z])(\d)0?(18|24|30|36|42|48|60)/,m=>({brand:'amstd',kind:m[2]==='7'?'ac':'hp',refr:{2:'22',4:'410',5:'454'}[m[1]],tons:TONC[+m[5]]})],
  /* Trane furnaces: S9V2B060U3PSAA, S8X1B060M3PSCA (the width letter, then the input, then the airflow in tons) */
  [/^S([89])([A-Z])(\d)([A-D])(\d{3})[UDM]?([2-5])?/,m=>({brand:'trane',kind:'furnace',eff:m[1]==='8'?'80':'90',kbtu:+m[5],width:WIDL[m[4]],tons:m[6]?+m[6]:undefined,blower:m[2]==='V'?'vs':undefined})],
  /* American Standard furnaces: A801X060AU3SAA, A952V080BU4VAA */
  [/^A(80|9[2-8])(\d)([A-Z])(\d{3})([A-D])?[UDM]?([2-5])?/,m=>({brand:'amstd',kind:'furnace',afue:+m[1],kbtu:+m[4],width:WIDL[m[5]],tons:m[6]?+m[6]:undefined,blower:m[3]==='V'?'vs':undefined})],
  /* older Trane / American Standard furnaces: TUD2B080A9V3VB, TUE1A040A9241A, AUD2B080A9V3VB */
  [/^([TA])([UD])([A-Z])(\d)([A-D])(\d{3})/,m=>({brand:m[1]==='T'?'trane':'amstd',kind:'furnace',kbtu:+m[6],width:WIDL[m[5]]})],
  /* Trane / American Standard air handlers: TEM4A0B36S31SA, TAM7A0C36H31SB, GAM5A0C36M31SA */
  [/^(TEM|TAM|GAM|GAT|TMM)(\d)[A-Z]\d([A-D])(18|24|30|36|42|48|60)/,m=>({brand:/^GA/.test(m[1])?'amstd':'trane',kind:'ah',width:WIDL[m[3]],tons:TONC[+m[4]],blower:m[2]==='7'||m[2]==='8'?'vs':undefined})],
  /* Goodman / Amana / Daikin outdoor: GSX140361, GSZ140361 (Z = heat pump), GSXC180361, ASX140361, DX16SA0361 */
  [/^(GSXC|GSZC|GSXN|GSXH|GSZH|GSXB|GSZB|GSXM|GSZM|GSXV|GSZV|GSX|GSZ|AVXC|AVZC|ASXC|ASZC|ASX|ASZ|ANX|ANZ|GXV|GZV|DX|DZ)(\d{2})[A-Z0-9]{0,3}?0?(18|24|30|36|42|48|60)/,m=>({brand:m[1][0]==='A'?'amana':m[1][0]==='D'?'daikin':'goodman',kind:/Z/.test(m[1])?'hp':'ac',tons:TONC[+m[3]],stages:/V/.test(m[1])?'v':undefined})],
  [/^(GLXS|GLZS|GLXT|GLZT)\d[A-Z]{2}(18|24|30|36|42|48|60)/,m=>({brand:'goodman',kind:/Z/.test(m[1])?'hp':'ac',refr:'32',tons:TONC[+m[2]],stages:/T$/.test(m[1])?'2':undefined})],
  /* Goodman / Amana furnaces: GMS80603AN, GMVC960803BN, GMEC960603BN, GM9S960603BN, GDH81005CN, AMVC960603BN (AFUE, input, blower tons, width letter) */
  [/^([GA])([MCD])\d?([A-Z]{1,3})(8|9\d)0?(\d{2,3})(\d)([A-D])/,m=>({brand:m[1]==='G'?'goodman':'amana',kind:'furnace',afue:m[4]==='8'?80:+m[4],kbtu:+m[5],tons:+m[6]>=2&&+m[6]<=5?+m[6]:undefined,width:WIDL[m[7]],blower:/V/.test(m[3])?'vs':/E/.test(m[3])?'ecm':undefined})],
  /* Daikin furnaces: DM80SE0603BN, DM96VC0803BN */
  [/^D([MCD])(80|9\d)([A-Z]{2})(\d{3})(\d)([A-D])/,m=>({brand:'daikin',kind:'furnace',afue:+m[2],kbtu:+m[4],tons:+m[5]>=2&&+m[5]<=5?+m[5]:undefined,width:WIDL[m[6]],blower:/V/.test(m[3])?'vs':undefined})],
  /* Goodman air handlers and furnace coils: ARUF37C14, ASPT37C14, AVPTC37C14; CAPF3636B6, CHPF */
  [/^(ARUF|ASPT|AVPTC|AMVT|ARPT|AWUF|ASUF|AVPEC|AHVE|ARUM|AWST)(\d{2})/,m=>({brand:'goodman',kind:'ah',tons:GTON(+m[2]),blower:/^AV|^AMV/.test(m[1])?'vs':undefined})],
  [/^(CAPF|CAPT|CHPF|CAUF|CSCF|CHPT)(\d{2})/,m=>({brand:'goodman',kind:'coil',tons:GTON(+m[2])})],
  /* Rheem / Ruud outdoor: RA1336AJ1NA (RA AC), RP1436AJ1NA (RP heat pump), UA / UP for Ruud; older RAKA-036JAZ */
  [/^([RU])([AP])(\d{2})[A-Z]{0,2}(18|24|30|36|42|48|60)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:m[2]==='A'?'ac':'hp',tons:TONC[+m[4]]})],
  [/^([RU])([AP])[A-Z]{2}0?(18|24|30|36|42|48|60)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:m[2]==='A'?'ac':'hp',tons:TONC[+m[3]]})],
  /* Rheem / Ruud furnaces: R801SA075314ZSB, R96VA0702521MSA, U95VA0703521MSA (AFUE, input, airflow, cabinet width) */
  [/^([RU])(80|9\d)\d?([A-Z]{1,3})(\d{3})(\d{1,2})(14|17|21|24)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace',afue:+m[2],kbtu:+m[4],width:WIDN[m[6]],tons:m[5].length===2?({15:1.5,25:2.5,35:3.5}[m[5]]||+m[5][0]):+m[5],blower:/V/.test(m[3])?'vs':undefined})],
  [/^([RU])(80|9\d)\d?([A-Z]{1,3})(\d{3})/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace',afue:+m[2],kbtu:+m[4]})],
  [/^([RU])G[A-Z]{2}\d{2}[A-Z]/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'furnace'})],
  /* Rheem / Ruud air handlers: RH1T3617STANJA, RHMV2421, UH1T3617 (tons, then cabinet width) */
  [/^([RU])H[0-9A-Z]{1,5}?(18|24|30|36|42|48|60)(14|17|21|24)/,m=>({brand:m[1]==='R'?'rheem':'ruud',kind:'ah',tons:TONC[+m[2]],width:WIDN[m[3]]})],
  /* York outdoor: YCJF36S41S1A (YC AC), YHJF36S41S1A (YH heat pump), YXV36 / YZV36 (variable); furnaces TG8S060B12MP11, TM9V100C20MP11, YP9C080B12MP12 */
  [/^Y([CH])[A-Z]{1,3}(18|24|30|36|42|48|60)/,m=>({brand:'york',kind:m[1]==='C'?'ac':'hp',tons:TONC[+m[2]]})],
  [/^Y([XZ])V(18|24|30|36|42|48|60)/,m=>({brand:'york',kind:m[1]==='X'?'ac':'hp',tons:TONC[+m[2]],stages:'v'})],
  [/^(T[GLMH]|Y[PG])([89])([A-Z])(\d{3})([A-D])(08|10|12|14|16|20)?/,m=>({brand:'york',kind:'furnace',eff:m[2]==='8'?'80':'90',kbtu:+m[4],width:WIDL[m[5]],tons:m[6]?CFMT[m[6]]:undefined,blower:m[3]==='V'?'vs':undefined})],
  /* Heil / Tempstar family furnaces: N8MSN0701714A, N9MSB0601716A, F9MXT0601714A (input, cabinet width, airflow) */
  [/^([NFGHTC])([89])M[A-Z]{2}(\d{3})(14|17|21|24)?(08|10|12|14|16|20)?/,m=>({brand:'',kind:'furnace',eff:m[2]==='8'?'80':'90',kbtu:+m[3],width:WIDN[m[4]],tons:m[5]?CFMT[m[5]]:undefined})],
  [/^[NHTCF]?4([AH])\d{1,2}?(18|24|30|36|42|48|60)/,m=>({brand:'',kind:m[1]==='A'?'ac':'hp',tons:TONC[+m[2]]})]
];
const KINDN={furnace:'furnace',ah:'air handler',coil:'coil',ac:'AC condenser',hp:'heat pump'};
function modelInfo(raw,w){const q=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(q.length<5)return null;let o=null;
  for(const [re,f] of MP){const m=q.match(re);if(m){o=f(m);if(o)break}}
  if(!o&&w==='O'){const m=q.match(/[A-Z]0?(18|24|30|36|42|48|60)(?=[A-Z]|$)/);if(m)o={brand:'',kind:'',tons:TONC[+m[1]],generic:1}}
  if(!o)return null;
  if(!(o.kbtu>=30&&o.kbtu<=200))delete o.kbtu;if(!(o.afue>=78&&o.afue<=99))delete o.afue;if(o.afue)o.eff=o.afue>=90?'90':'80';Object.keys(o).forEach(k=>{if(o[k]===undefined)delete o[k]});
  const p=[];const bn=o.brand?brandName(o.brand):'';
  p.push(o.generic?'Size digits read as '+tonTxt(o.tons)+' ton (check it)':((bn?bn+' ':'')+(KINDN[o.kind]||'unit')).replace(/^./,c=>c.toUpperCase()));
  if(!o.generic){if(o.afue)p.push(o.afue+' %');else if(o.eff)p.push(o.eff==='80'?'80 %':'90 %+');if(o.kbtu)p.push(o.kbtu+',000 BTU');if(o.tons)p.push(tonTxt(o.tons)+(o.kind==='furnace'?'-ton blower':' ton'));if(o.width)p.push(widTxt(o.width)+' cabinet');if(o.refr)p.push(REFN[o.refr]);if(o.stages)p.push({1:'single-stage',2:'two-stage',v:'inverter'}[o.stages]);if(o.blower)p.push({psc:'PSC blower',ecm:'constant-torque blower',vs:'variable-speed blower'}[o.blower])}
  o.txt=p.join(' · ');return o}
/* (v174) how much of a model the patterns above really check: how many of its leading letters and digits the pattern that knows it
   covers. Every pattern starts at the front of the model and none reads to its end, so the ending of a model a pattern "knows" was
   never looked at. 0: no pattern knows it. (The same walk through MP as modelInfo, which is left as it was) */
function modelSpan(raw){const q=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(q.length<5)return 0;for(const [re,f] of MP){const m=q.match(re);if(m&&f(m))return m[0].length}return 0}
