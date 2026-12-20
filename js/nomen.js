/* Runout Check (v179, v181): what each part of a model number means, position by position.

   Two levels of trust, and nothing in between:
   - a meaning with a source id from SRC was matched to the maker's own model number chart, in a manual of the manuals library (the
     document as MAN_LIB names it, and the page). Those parts count as checked.
   - a meaning marked D comes only from a draft the user was given (December 2026), not from a maker's document. It is shown with an
     unverified mark, is never counted as checked, and never changes what Use fills in.
   Only the facts are kept here: the position, the codes it holds, a short meaning in our own words, where it came from. Where a maker's
   chart and the draft disagreed the chart's meaning is the one kept. The manuals themselves are never stored with the app.

   A layout is tried against the model with every character but letters and digits taken out. Each part is a regular expression; a
   part marked k must hold one of its listed codes for the layout to apply at all (it is what tells this layout from the others). Any
   other part holding a code its chart doesn't list is flagged as a possible misread; one only the draft covers is just unchecked.
   A capacity code between the standard sizes (43 between 42 and 48) is the nearest standard size, shown as "about", not flagged. */
const NOM=(()=>{
const SRC={// id: [brand, family, document as MAN_LIB names it, page]
  L30:['Lennox','ML14XC1','Service manual, Corp 1502-L7',2],
  L34:['Lennox','EL17XC1','Service manual, 100048',2],
  L54:['Lennox','CBA25UH','Service manual, Corp 1705-L7',4],
  L57:['Lennox','CBA25UHV','Service manual, Corp 1917',4],
  L58:['Lennox','CBX32MV','Installation, 506274-01',4],
  G27:['Goodman / Amana','ASXC / GSXC / ASZC / GSZC (R-410A)','Service manual, RS6200007R27',4],
  G27a:['Goodman / Amana','ASXC / GSXC / ASZC / GSZC (R-410A)','Service manual, RS6200007R27',5],
  G28:['Goodman / Amana','GLXT7C / GLZT7C / ALXT7C / ALZT7C (R-32)','Service manual, RS6200007R28',4],
  G80S:['Goodman / Amana','GM9S80 / AM9S80','Service manual, RS6621008R3',3],
  G80C:['Goodman / Amana','GM9C80 / AM9C80','Service manual, RS6621007R3',4],
  G96:['Goodman / Amana','GM9S92 / GM9S96 / AM9S96','Service manual, RS6612022R3',3],
  GR96:['Goodman / Amana','GR9S92 / GR9S96 / AR9S96','Service manual, RS6612301R2',3],
  G97:['Goodman / Amana','GMVM97 / AMVM97 (BA revision and later)','Service manual, RS6612015R9',5],
  R61:['Ruud','RA14 (older)','Installation, 92-104921-01-00',5],
  R62:['Ruud','RA16 (older)','Installation, 92-104921-03-01',5],
  R64:['Ruud','RA17 / RA20','Installation, 92-104921-07-01',5],
  R66:['Ruud','RA13NZ / RA14AZ (SEER2)','Installation, 92-104921-22-02',6],
  R67:['Ruud','RP14 / RP15','Installation, 92-105074-04-17',6],
  R68:['Ruud','RP13 / RP14 / RP15 (older)','Installation, 92-105074-04-13',6],
  R70:['Ruud','RP14AZ','Installation',6],
  R71:['Ruud','RP14AY / RP15AY','Installation, 92-104921-51-03',8],
  R84:['Ruud','RH1P / RH1Q / RH1T / RH2T','Installation, 92-20521-110-06',7],
  R85:['Ruud','RH1T / RH2T (older)','Installation, 92-20521-66-09',7],
  R86:['Ruud','RH1P (older)','Installation, 92-20521-64-00',7],
  R87:['Ruud','RH1V / RH2V','Installation, 92-20521-65-06',6],
  R88:['Ruud','RHMV','Installation, 92-20521-102-11',7],
  R89:['Ruud','RF1P / RF1T','Installation, 92-20521-99-00',7],
  // pages where a manual lists its own models (not a chart): a code seen only there is real, so it is not flagged
  L58m:['Lennox','CBX32MV','Installation, 506274-01',27],
  L59m:['Lennox','CBX40UHV','Installation, 506275-01',5],
  G282m:['Goodman / Amana','AMVT (R-410A)','Installation, IOG-4040C',18],
  G284m:['Goodman / Amana','AMST (R-32)','Installation, IO-4011J',17],
  G288m:['Goodman / Amana','AHVE','Installation, IOA-4039D',5],
  G289m:['Goodman / Amana','AHVE (115 V)','Installation, IOA-4041C',4]};
/* (v181) codes the maker's own model lists show, in a position whose chart doesn't list them: [layout, family, part, code, source].
   Such a code is not a misread; it stays unchecked (underlined), since no chart says what it means. */
const ML=[
  ['lennox-ah-mv','CBX32MV',4,'068','L58m'],
  ['lennox-ah','CBX40UHV',2,'40','L59m'],
  ['goodman-ah','AMVT',9,'00','G282m'],['goodman-ah','AMST',9,'00','G284m'],['goodman-ah','AHVE',9,'00','G288m'],['goodman-ah','AHVE',7,'0','G289m']];
const D='D',STD=[18,24,30,36,42,48,60],tn=n=>(n%1?n.toFixed(1):String(n)),
  near=n=>STD.reduce((a,b)=>Math.abs(b-n)<Math.abs(a-n)?b:a);
/* a part: n its name, re its expression, c its codes {code:[meaning, source or sources]}, any [meaning(code), source] for a field whose
   value is its own meaning (a SEER, a revision), cap 1: a capacity code read in thousands of BTU/h, k 1: a key part, h 1: not shown when
   empty */
const P=(n,re,c,o)=>Object.assign({n,re,c:c||{}},o||{});
const L=[];
/* ---------------- Lennox ---------------- */
const LOUT=['L30','L34'];
L.push({id:'lennox-out',b:'lennox',t:'Lennox outdoor unit',fam:5,kind:[3,{C:'ac',P:'hp'}],parts:[
  P('Product tier','[A-Z]{2}',{ML:['Merit series','L30'],EL:['Elite series','L34'],SL:['Dave Lennox Signature series',D]},{k:1}),
  P('Nominal SEER','[0-9A-Z]{2}',{14:['14 SEER','L30'],17:['17 SEER2','L34']},{any:[c=>/^\d\d$/.test(c)&&+c>=14&&+c<=28?c+' SEER or SEER2':'',D]}),
  P('Refrigerant','[A-Z]',{X:['R-410A',LOUT],K:['R-454B',D],L:['R-454B',D]}),
  P('Unit type','[A-Z]',{C:['air conditioner',LOUT],P:['heat pump',D]}),
  P('Cooling stages','[0-9A-Z]',{1:['single-stage compressor',LOUT],2:['two-stage compressor',D],V:['variable capacity',D]}),
  P('Regional standard','S?',{S:['North and South regions','L30']},{h:1}),
  P('Nominal cooling capacity','[0-9A-Z]{3}',{'018':['1.5 tons',LOUT],'024':['2 tons',LOUT],'030':['2.5 tons',LOUT],'036':['3 tons',LOUT],'041':['3.5 tons',LOUT],
    '042':['3.5 tons',LOUT],'047':['4 tons',LOUT],'048':['4 tons',LOUT],'059':['5 tons','L30'],'060':['5 tons',LOUT]},{cap:1}),
  P('Voltage','(?:[PY](?=[0-9A-Z]?(?:[0-9A-Z]{2})?$)|[0-9A-Z]{3}(?=[0-9A-Z]?(?:[0-9A-Z]{2})?$))?',{230:['208/230 V, 1 phase, 60 Hz',LOUT],P:['208/230 V, 1 phase',D],Y:['208/230 V, 3 phase',D]},{h:1}),
  P('Ratings revision','(?:[0-9A-Z](?=(?:[0-9A-Z]{2})?$))?',{},{any:[c=>/^[A-Z]$/.test(c)?'revision letter':'',LOUT],h:1}),
  P('Minor revision','(?:[0-9A-Z]{2})?',{},{any:[c=>/^\d\d$/.test(c)?'revision number':'',LOUT],h:1})]});
L.push({id:'lennox-furn',b:'lennox',t:'Lennox gas furnace',fam:4,kind:[0,{ML:'furnace',EL:'furnace',SL:'furnace'}],parts:[
  P('Product tier','[A-Z]{2}',{ML:['Merit series',D],EL:['Elite series',D],SL:['Dave Lennox Signature series',D]},{k:1}),
  P('Heating stages','[12P]',{1:['single-stage',D],2:['two-stage',D],P:['modulating',D]},{k:1}),
  P('AFUE','[89]\\d',{80:['80 % AFUE',D],96:['96 % AFUE',D],99:['99 % AFUE',D]}),
  P('Configuration','[A-Z]{2}',{UH:['upflow / horizontal',D],DF:['downflow / horizontal',D]}),
  P('Input','\\d{3}',{},{any:[c=>+c>=45&&+c<=135?(+c)+',000 BTU/h input':'',D]}),
  P('Emissions','[A-Z]',{X:['low NOx',D],N:['ultra-low NOx',D]}),
  P('Blower motor','[A-Z]',{E:['constant-torque ECM',D],V:['variable-speed ECM',D]}),
  P('Cooling airflow','\\d{2}',{},{any:[c=>+c>=24&&+c<=60?tn(+c/12)+' ton cooling airflow':'',D]}),
  P('Cabinet width','[A-Z]',{A:['14.5 in cabinet',D],B:['17.5 in cabinet',D],C:['21 in cabinet',D],D:['24.5 in cabinet',D]})]});
const LAH=['L54','L57'];
L.push({id:'lennox-ah-mv',b:'lennox',t:'Lennox air handler',fam:4,kind:[0,{CB:'ah'}],parts:[
  P('Unit type','CB',{CB:['air handler','L58']},{k:1}),
  P('Refrigerant','[A-Z]',{X:['HFC-410A','L58']}),
  P('Series','[0-9A-Z]{2}',{32:['series 32','L58']}),
  P('Configuration','MV',{MV:['multi-position, variable-speed blower','L58']},{k:1}),
  P('Nominal cooling capacity','[0-9A-Z]{3}',{'018':['1.5 to 2 tons','L58'],'024':['1.5 to 2 or 2 to 2.5 tons (the chart lists 024 twice)','L58'],'030':['2 to 2.5 tons','L58'],
    '036':['3 tons','L58'],'048':['4 tons','L58'],'060':['5 tons','L58']},{cap:1}),
  P('Voltage','(?:[0-9A-Z]{3}(?=[0-9A-Z]?(?:[0-9A-Z]{2})?$))?',{230:['208/230 V, 1 phase, 60 Hz','L58']},{h:1}),
  P('Metering device','(?:[0-9A-Z](?=[0-9A-Z]{2}$|$))?',{2:['fixed orifice','L58'],3:['TXV, bleed port (indoor)','L58'],4:['TXV, non-bleed port (indoor)','L58'],
    5:['TXV, non-bleed port (outdoor)','L58'],6:['TXV, R-410A non-bleed port (indoor)','L58']},{h:1}),
  P('Minor revision','(?:[0-9A-Z]{2})?',{},{any:[c=>/^\d\d$/.test(c)?'revision number':'','L58'],h:1})]});
L.push({id:'lennox-ah',b:'lennox',t:'Lennox air handler',fam:5,kind:[0,{CB:'ah'}],parts:[
  P('Unit type','CB',{CB:['air handler',['L54','L57','L58']]},{k:1}),
  P('Coil / refrigerant','[A-Z]',{A:['aluminum coil, R-410A',LAH],X:['HFC-410A','L58'],K:['R-454B',D]}),
  P('Series','[0-9A-Z]{2}',{25:['series 25',LAH],32:['series 32','L58'],27:['series 27',D],38:['series 38',D]}),
  P('Configuration','[A-Z]{2}',{UH:['upflow / horizontal',LAH]}),
  P('Blower motor','[A-Z]?',{V:['variable-speed blower','L57'],E:['constant-torque ECM blower',D]},{h:1}),
  P('Nominal cooling capacity','[0-9A-Z]{3}',{'018':['1.5 tons',LAH],'024':['2 tons',LAH],'030':['2.5 tons',LAH],'036':['3 tons',LAH],'042':['3.5 tons',LAH],
    '048':['4 tons',LAH],'060':['5 tons',LAH]},{cap:1}),
  P('Voltage','(?:[0-9A-Z]{3}(?=(?:[0-9A-Z]{2})?$))?',{230:['208/230 V, 1 phase, 60 Hz',LAH]},{h:1}),
  P('Minor revision','(?:[0-9A-Z]{2})?',{},{any:[c=>/^\d\d$/.test(c)?'revision number':'',LAH],h:1})]});

/* ---------------- Trane / American Standard: no chart in the manuals library, so every part is the draft's ---------------- */
L.push({id:'trane-out',b:'trane',bp:[1,{A:'amstd'}],t:'Trane / American Standard outdoor unit',fam:5,kind:[2,{T:'ac',W:'hp'}],parts:[
  P('Refrigerant','[45]',{4:['R-410A',D],5:['R-454B',D]},{k:1}),
  P('Brand','[TA]',{T:['Trane',D],A:['American Standard',D]},{k:1}),
  P('Unit type','[TW]',{T:['cooling only (air conditioner)',D],W:['heat pump',D]},{k:1}),
  P('Tier','[A-Z]',{Z:['leadership / variable',D],X:['premium',D],R:['mid tier',D],B:['basic',D]}),
  P('SEER tier','\\d',{},{any:[()=>'SEER / SEER2 tier digit',D]}),
  P('Cooling capacity','\\d{3}',{'018':['1.5 tons',D],'024':['2 tons',D],'030':['2.5 tons',D],'036':['3 tons',D],'042':['3.5 tons',D],'048':['4 tons',D],'060':['5 tons',D]},{cap:1}),
  P('Major design','[A-Z]?',{},{any:[()=>'major design letter',D],h:1}),
  P('Voltage','[0-9]?',{1:['208/230 V, 1 phase',D],3:['208/230 V, 3 phase',D],4:['460 V, 3 phase',D]},{h:1})]});

/* (v184) Trane S9V2 gas furnaces, from a second draft (December 2026), family by family: all unverified, no chart. All 26 full S9V2
   models in the manuals fit it. (v185) A third draft adds blower sizes 4 and 5. */
L.push({id:'trane-s9v2',b:'trane',t:'Trane gas furnace',fam:3,kind:[0,{S:'furnace'}],parts:[
  P('Product line','S',{S:['S-series gas furnace',D]},{k:1}),
  P('Efficiency family','9',{9:['90 %+ AFUE, condensing',D]},{k:1}),
  P('Staging and blower','V2',{V2:['variable-speed ECM blower, two-stage gas valve',D]},{k:1}),
  P('Cabinet width','[A-Z]',{A:['14.5 in',D],B:['17.5 in',D],C:['21 in',D],D:['24.5 in',D]}),
  P('Heating input','\\d{3}',{},{any:[c=>(+c)+',000 BTU/h input',D]}),
  P('Airflow orientation','[A-Z]',{U:['upflow / horizontal',D],D:['downflow',D]}),
  P('Blower size','\\d',{3:['up to 3 tons (1,200 CFM) of cooling airflow',D],4:['up to 4 tons (1,600 CFM) of cooling airflow',D],
    5:['up to 5 tons (2,000 CFM) of cooling airflow',D]}),
  P('Configuration','(?:[A-Z]{2})?',{PS:['two-speed draft inducer',D],VS:['variable-speed draft inducer',D]},{h:1}),
  P('Revision','(?:[A-Z]{2})?',{},{any:[c=>/^[A-Z]{2}$/.test(c)?'engineering revision':'',D],h:1})]});

/* (v185) the other Trane S-series gas furnaces, from a third draft: it gives positions 1-4, 9 and 10 for the whole series. The S8X1, S8X2,
   S8B1, S9X1, S9X2, S9B1 and S9VM models in the manuals fit it. (v186) At the user's word the S9V2 entry's width, input, revision and
   its two configuration codes (PS, VS) apply here too; any other configuration code shows as not in the draft. S8V2 (…PC, …PCB, …PD) doesn't fit and is left undecoded. */
L.push({id:'trane-s',b:'trane',t:'Trane gas furnace',fam:3,kind:[0,{S:'furnace'}],parts:[
  P('Product line','S',{S:['S-series gas furnace',D]},{k:1}),
  P('Efficiency family','[89]',{8:['80 % AFUE, non-condensing',D],9:['90 %+ AFUE, condensing',D]},{k:1}),
  P('Blower and gas valve','X1|X2|B1|VM',{X1:['constant-torque ECM blower, single-stage gas valve',D],X2:['constant-torque ECM blower, two-stage gas valve',D],
    B1:['basic constant-torque ECM blower, single-stage gas valve',D],VM:['variable-speed ECM blower, modulating gas valve',D]},{k:1}),
  P('Cabinet width','[A-Z]',{A:['14.5 in',D],B:['17.5 in',D],C:['21 in',D],D:['24.5 in',D]}),
  P('Heating input','\\d{3}',{},{any:[c=>(+c)+',000 BTU/h input',D]}),
  P('Airflow orientation','[A-Z]',{U:['upflow / horizontal, not downflow',D],D:['downflow only',D],M:['4-way multi-poise',D]}),
  P('Blower size','\\d',{3:['up to 3 tons (1,200 CFM) of cooling airflow',D],4:['up to 4 tons (1,600 CFM) of cooling airflow',D],
    5:['up to 5 tons (2,000 CFM) of cooling airflow',D]}),
  P('Configuration','(?:[A-Z]{2})?',{PS:['two-speed draft inducer',D],VS:['variable-speed draft inducer',D]},{h:1}),
  P('Revision','(?:[A-Z]{2})?',{},{any:[c=>/^[A-Z]{2}$/.test(c)?'engineering revision':'',D],h:1})]});

/* (v185) Trane TEM and TAM air handlers, from a draft: all unverified, no chart. The TEM4, TEM6, TAM4 and TAM9 models in the manuals fit
   it. The draft's U (TXV on TAM4) is left out: every TAM4 in the manuals has S there. Its leading A for American Standard, its 8, 7 and X
   tiers and its R-454B 5TEM6 form have no models in the manuals to check, so they aren't loaded. */
L.push({id:'trane-ah',b:'trane',t:'Trane air handler',fam:3,kind:[1,{EM:'ah',AM:'ah'}],kindD:1,parts:[
  P('Brand','T',{T:['Trane',D]},{k:1}),
  P('Cabinet','EM|AM',{EM:['convertible steel cabinet, 4-way multi-position',D],AM:['Hyperion double-wall composite cabinet',D]},{k:1}),
  P('Blower tier','[0-9X]',{4:['constant-torque multi-speed ECM blower',D],6:['variable-speed ECM blower',D],9:['top-tier variable-speed blower, communicating or 24 V',D]},{k:1}),
  P('Design series','[A-Z]',{A:['design series A',D],B:['design series B',D]}),
  P('Factory electric heat','\\d',{0:['none (0 kW); heat strips are added in the field',D]}),
  P('Cabinet width','[A-Z]',{A:['17.5 in',D],B:['18.5–21.5 in',D],C:['23.5 in',D],D:['26.5 in',D]}),
  P('Nominal capacity','\\d{2}',{18:['1.5 tons',D],24:['2 tons',D],30:['2.5 tons',D],36:['3 tons',D],42:['3.5 tons',D],48:['4 tons',D],60:['5 tons',D]},{cap:1}),
  P('Metering device','[A-Z]',{H:['TXV, heat pump or AC',D],M:['orifice (flowrator)',D],V:['electronic expansion valve (EEV)',D]}),
  P('Blower drive','\\d',{2:['1.5–2.5 tons of airflow',D],3:['3 tons of airflow',D],4:['3.5–4 tons of airflow',D],5:['5 tons of airflow',D]}),
  P('Power supply','\\d',{1:['208–230 V, 1 phase, 60 Hz',D],3:['208–230 V, 3 phase',D]}),
  P('Controls','(?:[A-Z])?',{S:['24 V, non-communicating',D],D:['dual: communicating or 24 V',D]},{h:1}),
  P('Revision','(?:[A-Z])?',{},{any:[c=>/^[A-Z]$/.test(c)?'minor engineering revision':'',D],h:1})]});

/* ---------------- Goodman / Amana / Daikin (v181) ----------------
   The charts give A (Amana) for the outdoor units and air handlers; G (Goodman) there is the draft's. */
const rv=(src)=>({any:[c=>/^[A-Z]$/.test(c)?'revision letter':'',src],h:1}),
  eng=src=>({any:[c=>/^[A-Z]{1,2}$/.test(c)?'major / minor revision':'',src],h:1});
L.push({id:'goodman-out-c',b:'goodman',bp:[0,{A:'amana'}],t:'Goodman / Amana outdoor unit',fam:5,kind:[2,{X:'ac',Z:'hp'}],parts:[
  P('Brand','[AG]',{A:['Amana brand','G27'],G:['Goodman brand',D]},{k:1}),
  P('Product category','S',{S:['split system','G27']},{k:1}),
  P('Unit type','[XZ]',{X:['condenser (air conditioner), R-410A','G27'],Z:['heat pump, R-410A','G27']},{k:1}),
  P('Communication','C',{C:['communicating (ComfortBridge)','G27']},{k:1}),
  P('Efficiency','\\d{2}',{16:['16 SEER','G27'],18:['18 SEER','G27'],20:['20 SEER','G27']},{k:1}),
  P('Nominal capacity','[0-9A-Z]{3}',{'024':['2 tons','G27'],'036':['3 tons','G27'],'048':['4 tons','G27'],'060':['5 tons','G27']},{cap:1}),
  P('Electrical','[0-9A-Z]?',{1:['208/230 V, 1 phase, 60 Hz','G27']},{h:1}),
  P('Engineering','(?:[0-9A-Z]{1,2})?',{},eng('G27'))]});
const SEER2S={3:['13.4 to 13.7 SEER2 (the chart also lists 3 for 14.6 to 15.5)','G27'],4:['13.8 to 14.5 SEER2','G27'],5:['SEER2 tier 5',D],6:['15.6 to 16.5 SEER2','G27'],
  7:['16.6 to 17.5 SEER2','G27'],8:['17.6 to 18.5 SEER2','G27'],9:['18.6 to 19.5 SEER2','G27'],0:['19.6 SEER2 or more','G27']};
const CAP2=src=>({18:['1.5 tons',src],24:['2 tons',src],30:['2.5 tons',src],36:['3 tons',src],42:['3.5 tons',src],48:['4 tons',src],60:['5 tons',src]});
L.push({id:'goodman-out-s',b:'goodman',bp:[0,{A:'amana'}],t:'Goodman / Amana outdoor unit',fam:5,kind:[2,{X:'ac',Z:'hp'}],parts:[
  P('Brand','[AG]',{A:['Amana brand','G27'],G:['Goodman brand',D]},{k:1}),
  P('Product category','S',{S:['split system, R-410A','G27']},{k:1}),
  P('Unit type','[XZ]',{X:['condenser (air conditioner)','G27'],Z:['heat pump','G27']},{k:1}),
  P('Feature','[A-Z]',{N:['single stage','G27'],B:['two stage','G27'],M:['multi-family','G27'],H:['enhanced','G27'],C:['premium','G27'],V:['ultimate','G27'],
    S:['single stage',D],T:['two stage',D]},{k:1}),
  P('SEER2','\\d',SEER2S),
  P('Sales region','[0-9A-Z]',{N:['north','G27'],S:['southeast and north','G27'],O:['all regions','G27'],0:['all regions (the chart prints it as the letter O)','G27']}),
  P('Nominal capacity','[0-9A-Z]{2}',CAP2('G27'),{cap:1}),
  P('Electrical','[0-9A-Z]',{1:['208/230 V, 1 phase, 60 Hz','G27']}),
  P('Variation','(?:[0-9A-Z](?=[0-9A-Z]{0,2}$))?',{},{any:[c=>c?'variation':'','G27'],h:1}),
  P('Major revision','(?:[0-9A-Z](?=[0-9A-Z]?$))?',{},rv('G27')),P('Minor revision','[0-9A-Z]?',{},rv('G27'))]});
L.push({id:'goodman-out-l',b:'goodman',bp:[0,{A:'amana'}],t:'Goodman / Amana outdoor unit (R-32)',fam:5,kind:[2,{X:'ac',Z:'hp'}],parts:[
  P('Brand','[AG]',{A:['Amana brand','G28'],G:['Goodman brand',D]},{k:1}),
  P('Type','L',{L:['R-32 split system','G28']},{k:1}),
  P('Outdoor type','[XZ]',{X:['condenser (air conditioner)','G28'],Z:['heat pump','G28']},{k:1}),
  P('Compressor','[A-Z]',{S:['single stage','G28'],T:['two stage','G28'],V:['variable speed','G28']}),
  P('SEER2','\\d',{3:['13.4 to 13.7 SEER2','G28'],4:['13.8 to 14.5 SEER2','G28'],5:['14.6 to 15.5 SEER2','G28'],6:['16.0 to 16.9 SEER2','G28'],7:['17.0 to 17.9 SEER2','G28'],
    8:['18.0 to 18.9 SEER2','G28'],9:['19.0 SEER2 or more','G28']}),
  P('Feature','[A-Z]',{B:['standard','G28'],M:['multi-family','G28'],C:['communicating (top flow)','G28'],S:['side discharge, communicating','G28']}),
  P('Sales region','[0-9A-Z]',{N:['north','G28'],S:['southeast and north','G28'],A:['all regions','G28']}),
  P('Nominal capacity','[0-9A-Z]{2}',CAP2('G28'),{cap:1}),
  P('Electrical','[0-9A-Z]',{1:['208/230 V, 1 phase, 60 Hz','G28']}),
  P('Variation','(?:[0-9A-Z](?=[0-9A-Z]{0,2}$))?',{},{any:[c=>c?'variation':'','G28'],h:1}),
  P('Major revision','(?:[0-9A-Z](?=[0-9A-Z]?$))?',{},rv('G28')),P('Minor revision','[0-9A-Z]?',{},rv('G28'))]});
L.push({id:'goodman-ah',b:'amana',bp:[0,{D:'daikin'}],t:'Amana / Daikin air handler',fam:4,kind:[0,{A:'ah',D:'ah'}],parts:[
  P('Product','[AD]',{A:['Amana air handler (the chart: corporate)','G27a'],D:['Daikin air handler','G27a']},{k:1}),
  P('Application','[A-Z]',{C:['ceiling mount','G27a'],M:['multi-position','G27a'],W:['wall mount','G27a'],F:['fit-compatible multi-position','G27a'],
    H:['horizontal-discharge-compatible multi-position','G27a']},{k:1}),
  P('Motor','[A-Z]',{S:['multi-speed ECM','G27a'],V:['variable-speed ECM, communicating','G27a']},{k:1}),
  P('Expansion device','[A-Z]',{E:['electronic expansion valve','G27a'],F:['flowrator','G27a'],T:['thermal expansion valve','G27a']},{k:1}),
  P('Nominal capacity','[0-9A-Z]{2}',Object.assign({12:['1 ton','G27a']},CAP2('G27a')),{cap:1}),
  P('Cabinet width','[A-Z]',{B:['17.5 in (AM series)','G27a'],C:['21 in (AM series)','G27a'],D:['24.5 in (AM series)','G27a'],M:['43.25 in (AC series)','G27a'],
    L:['49.25 in on AC models, 24 in on AW models','G27a'],S:['20.2 in (AW series)','G27a']}),
  P('Cabinet','[A-Z]',{N:['uncased','G27a'],P:['painted','G27a'],U:['unpainted','G27a']}),
  P('Electrical','[0-9A-Z]',{1:['208/240 V, 1 phase, 60 Hz','G27a']}),
  P('Refrigerant','[0-9A-Z]',{3:['R-32','G27a'],4:['R-410A','G27a'],6:['R-410A or R-22','G27a']}),
  P('Electric heat','(?:[0-9A-Z]{2})?',{'05':['5 kW','G27a'],'08':['8 kW','G27a'],10:['10 kW','G27a']},{h:1}),
  P('Engineering','(?:[0-9A-Z]{1,2})?',{},eng('G27a'))]});
const F4=['G80S','G80C','G96','GR96'],F5=F4.concat('G97');
L.push({id:'goodman-furn',b:'goodman',bp:[0,{A:'amana'}],t:'Goodman / Amana gas furnace',fam:6,kind:[0,{G:'furnace',A:'furnace',V:'furnace'}],kindD:1,parts:[
  P('Brand','[AGV]',{G:['Goodman brand',F4],A:['Amana brand',['G80S','G96','GR96','G97']],V:['GMC brand',['G80S','G96']]},{k:1}),
  P('Configuration','[A-Z]',{M:['upflow / horizontal',F5],C:['downflow / horizontal',F5],R:['upflow / horizontal (the chart adds R-32)','GR96'],
    D:['downflow / horizontal (the chart adds R-32)','GR96']},{k:1}),
  P('Motor','[0-9A-Z]',{9:['multi-speed ECM, nine speeds',F4],V:['variable-speed ECM, communicating',['GR96','G97']],E:['multi-speed ECM','G97'],S:['single-speed blower','G97']},{k:1}),
  P('Gas valve','[A-Z]',{S:['single stage',['G80S','G96','GR96','G97']],C:['two stage',['G80S','G80C','G96','G97']],T:['two stage','GR96'],M:['modulating','G97']},{k:1}),
  P('AFUE','\\d{2}',{80:['80 % AFUE',F4],92:['92 % AFUE',F5],96:['96 % AFUE',F5],97:['97 % AFUE',F5]},{k:1}),
  P('Input','[0-9A-Z]{3}',{'030':['30,000 BTU/h',F4],'040':['40,000 BTU/h',F5],'060':['60,000 BTU/h',F5],'080':['80,000 BTU/h',F4],100:['100,000 BTU/h',F4],120:['120,000 BTU/h',F5]}),
  P('Maximum airflow','[0-9A-Z]',{2:['800 CFM','G97'],3:['1,200 CFM',F5],4:['1,600 CFM',F5],5:['2,000 CFM',F5]}),
  P('Cabinet width','[A-Z]',{A:['14 in',F4],B:['17.5 in',F5],C:['21 in',F5],D:['24.5 in',F5]}),
  P('NOx','[A-Z]',{N:['over 40 ng/J (the 90 %+ charts call N low NOx)',F5],X:['low NOx, under 40 ng/J',F4],U:['ultra-low NOx, under 14 ng/J',['G80S','G96','GR96']]}),
  P('Major revision','(?:[0-9A-Z](?=[0-9A-Z]?$))?',{},rv(F5)),P('Minor revision','[0-9A-Z]?',{},rv(F5))]});

/* ---------------- Ruud / Rheem (v182) ----------------
   R is Rheem or Ruud on the makers' charts (the draft said Rheem only: the chart wins). U for Ruud is the draft's alone. */
const RBR=['R70','R71'],RB=(x)=>P('Brand','[RU]',{R:['Rheem / Ruud',x||RBR],U:['Ruud',D]},{k:1}),
  CAPR=src=>({18:['18,000 BTU/h',src],24:['24,000 BTU/h',src],30:['30,000 BTU/h',src],36:['36,000 BTU/h',src],42:['42,000 BTU/h',src],48:['48,000 BTU/h',src],60:['60,000 BTU/h',src]});
const RAO=['R61','R62','R64'],RPO=['R67','R68'];
L.push({id:'ruud-ac-old',b:'rheem',bp:[0,{U:'ruud'}],t:'Rheem / Ruud air conditioner',fam:3,kind:[1,{A:'ac'}],parts:[RB(),
  P('Product','A',{A:['air conditioner (condenser)',['R62','R64']]},{k:1}),
  P('SEER','\\d{2}',{14:['14 SEER','R61'],16:['16 SEER','R62'],17:['17 SEER','R64']},{any:[c=>+c>=13&&+c<=20?c+' SEER':'',D]}),
  P('Capacity','[0-9A-Z]{2}',Object.assign(CAPR(['R61','R62']),{24:['24,000 BTU/h',RAO],36:['36,000 BTU/h',RAO],48:['48,000 BTU/h',RAO],60:['60,000 BTU/h',RAO]}),{cap:1,k:0}),
  P('Major series','[A-Z]',{},{any:[c=>/^[A-Z]$/.test(c)?'major series letter':'',RAO],k:0}),
  P('Voltage','[A-Z]',{J:['208/230 V, 1 phase, 60 Hz',RAO],C:['208/230 V, 3 phase, 60 Hz',['R61','R62']],D:['460 V, 3 phase, 60 Hz','R61'],Y:['575 V, 3 phase, 60 Hz','R61']}),
  P('Type','[0-9A-Z]',{1:['single stage',['R61','R62']],2:['two stage',['R61','R64']],V:['inverter','R61'],P:['piston','R61']}),
  P('Controls','[A-Z]',{C:['communicating',RAO],N:['non-communicating',['R61','R62']]}),
  P('Minor series','[0-9A-Z]?',{},{any:[c=>/^[A-Z]$/.test(c)?'minor series letter':'',RAO],h:1})]});
L.push({id:'ruud-hp-old',b:'rheem',bp:[0,{U:'ruud'}],t:'Rheem / Ruud heat pump',fam:3,kind:[1,{P:'hp'}],parts:[RB(),
  P('Product','P',{P:['heat pump',RPO]},{k:1}),
  P('SEER','\\d{2}',{14:['14 SEER',RPO],15:['15 SEER',RPO]},{any:[c=>+c>=13&&+c<=20?c+' SEER':'',D]}),
  P('Capacity','[0-9A-Z]{2}',CAPR(RPO),{cap:1}),
  P('Design','[A-Z]',{A:['national heat pump, first design',RPO],B:['national heat pump, second design',RPO],C:['national heat pump, third design','R67'],
    F:['dual fuel heat pump',RPO],G:['dual fuel heat pump, second design','R67']}),
  P('Voltage','[A-Z]',{J:['208/230 V, 1 phase, 60 Hz',RPO],C:['208/230 V, 3 phase, 60 Hz',RPO],D:['460 V, 3 phase, 60 Hz',RPO]}),
  P('Type','[0-9A-Z]',{1:['single stage with TXV',RPO],P:['single stage with piston',RPO]}),
  P('Controls','[A-Z]',{N:['non-communicating',RPO]}),
  P('Minor series','[0-9A-Z]?',{},{any:[c=>/^[A-Z]$/.test(c)?'minor series letter':'',RPO],h:1})]});
const RN=(id,t,cat,kd,src,seer,reg,ref,volt,typ)=>L.push({id,b:'rheem',bp:[0,{U:'ruud'}],t,fam:5,kind:[1,{[cat]:kd}],parts:[RB(),
  P('Product',cat,{[cat]:[kd==='ac'?'air conditioner':'heat pump',src]},{k:1}),
  P('SEER2','\\d{2}',seer),P('Region','[A-Z]',reg,{k:1}),P('Refrigerant','[A-Z]',ref,{k:1}),
  P('Capacity','[0-9A-Z]{2}',CAPR(src),{cap:1}),P('Major series','[0-9A-Z]',{A:['first design series',src]}),
  P('Voltage','[0-9A-Z]',volt),P('Type','[0-9A-Z]',typ),P('Controls','[0-9A-Z]',{N:['non-communicating',src]}),
  P('Minor series','[0-9A-Z]?',{A:['first design series',src]},{h:1}),
  P('Option','(?:[0-9A-Z]{3})?',kd==='ac'?{LHP:['with high and low pressure controls','R66']}:{},{h:1})]});
RN('ruud-ac-s2','Rheem / Ruud air conditioner','A','ac',['R66'],{14:['14.3 or 13.8 SEER2','R66'],13:['13.4 SEER2','R66']},
  {A:['all regions','R66'],N:['north','R66']},{Z:['R-410A','R66'],Y:['R-454B','R66']},{J:['208/230 V, 1 phase, 60 Hz','R66']},{1:['single stage','R66']});
RN('ruud-hp-s2','Rheem / Ruud heat pump','P','hp',['R70','R71'],{14:['14.3 SEER2',['R70','R71']],15:['15.2 SEER2',['R70','R71']]},
  {A:['all regions',['R70','R71']]},{Z:['R-410A','R70'],Y:['R-454B',['R70','R71']]},
  {J:['208/230 V, 1 phase, 60 Hz',['R70','R71']],C:['208/230 V, 3 phase, 60 Hz',['R70','R71']],D:['460 V, 3 phase, 60 Hz',['R70','R71']],Y:['575 V, 3 phase, 60 Hz','R71']},
  {1:['single stage',['R70','R71']],2:['two stage',['R70','R71']]});
const RH=['R84','R85','R86','R87','R88'],RH4=['R84','R85','R86','R87'];
L.push({id:'ruud-ah',b:'rheem',bp:[0,{U:'ruud'}],t:'Rheem / Ruud air handler',fam:4,kind:[1,{H:'ah'}],parts:[RB(RBR.concat('R89')),
  P('Product','H',{H:['air handler',RH]},{k:1}),
  P('Airflow stages','[0-9A-Z]',{1:['single stage',RH4],2:['two stage',['R84','R85','R87','R88']],M:['modulating','R88']},{k:1}),
  P('Motor','[A-Z]',{P:['PSC',['R84','R86']],T:['constant torque',['R84','R85','R88']],Q:['constant torque','R84'],V:['ECM (variable speed)',['R87','R88']]},{k:1}),
  P('Capacity','[0-9A-Z]{2}',{18:['18,000 BTU/h',['R84','R86']],24:['24,000 BTU/h (18,000 to 24,000 on the T, V and M models)',RH],30:['30,000 BTU/h',['R84','R86']],
    36:['36,000 BTU/h (30,000 to 36,000 on the T, V and M models)',RH],42:['42,000 BTU/h',['R84','R86']],48:['48,000 BTU/h (42,000 to 48,000 on the T, V and M models)',RH],60:['60,000 BTU/h',RH]},{cap:1}),
  P('Width','[0-9A-Z]{2}',{17:['17.5 in, 600 to 1,200 CFM',RH],21:['21 in, 800 to 1,600 CFM',RH],24:['24.5 in, 1,400 to 1,800 CFM',RH]}),
  P('Coil efficiency','[A-Z]',{S:['standard',RH],M:['medium',RH],H:['high',RH],U:['ultra','R88']}),
  P('Metering device','[A-Z]',{T:['TXV',RH],P:['piston',RH4],E:['EEV',['R85','R86','R87','R88']]}),
  P('Major series','[0-9A-Z]',{A:['first design',RH],B:['second design','R84']}),
  P('Controls','[A-Z]',{N:['non-communicating',RH4],C:['communicating',['R85','R86','R87','R88']]}),
  P('Voltage','[0-9A-Z]',{A:['115 V, 1 phase, 60 Hz',RH4],D:['480 V, 3 phase, 60 Hz',RH4],J:['208/240 V, 1 phase, 60 Hz',RH],T:['220/240 V, 1 phase, 50 Hz','R87']}),
  P('Minor series','[0-9A-Z]?',{},{any:[c=>/^[A-Z]$/.test(c)?'minor series letter':'',RH],h:1}),
  P('Option code','(?:[0-9A-Z]{1,3})?',{},{any:[c=>c?'option code':'',RH],h:1})]});
L.push({id:'ruud-ahf',b:'rheem',bp:[0,{U:'ruud',D:'other',TZ:'other',S:'other',W:'other',T:'other'}],t:'Rheem front-return air handler',fam:4,kind:[1,{F:'ah'}],parts:[
  P('Trade brand','TZ|[RDSWTU]',{R:['Rheem','R89'],D:['Duroguard','R89'],TZ:['ThermalZone','R89'],S:['Sure Comfort','R89'],W:['Weatherking','R89'],T:['Tradebrand','R89'],U:['Ruud',D]},{k:1}),
  P('Product','F',{F:['front-return air handler','R89']},{k:1}),
  P('Airflow stages','[0-9A-Z]',{1:['single stage','R89'],2:['two stage (RF1T)','R89']},{k:1}),
  P('Motor','[A-Z]',{P:['PSC','R89'],T:['constant torque','R89']},{k:1}),
  P('Capacity','[0-9A-Z]{2}',{18:['18,000 BTU/h','R89'],24:['24,000 BTU/h','R89'],30:['30,000 BTU/h','R89'],36:['36,000 BTU/h','R89']},{cap:1}),
  P('Width','[0-9A-Z]{2}',{21:['21.5 in on RF1P, 20.5 in on RF1T','R89'],24:['24 in','R89']}),
  P('Efficiency','[A-Z]',{S:['standard','R89'],M:['medium','R89'],H:['high','R89']}),
  P('Metering device','[A-Z]',{T:['TXV','R89'],P:['piston','R89']}),
  P('Major series','[0-9A-Z]',{A:['first','R89']}),P('Controls','[0-9A-Z]',{N:['non-communicating','R89']}),
  P('Voltage','[0-9A-Z]',{J:['208/240 V, 1 phase, 60 Hz','R89']}),P('Minor series','[0-9A-Z]',{A:['first','R89']}),
  P('Disconnect','[0-9A-Z]?',{B:['breaker','R89'],N:['none','R89']},{h:1}),
  P('Factory heat','(?:[0-9A-Z]{2})?',{'00':['no heat','R89'],'03':['3 kW','R89'],'05':['5 kW','R89'],'08':['8 kW','R89'],10:['10 kW','R89']},{h:1}),
  P('Option code','(?:[0-9A-Z]{1,3})?',{},{any:[c=>c?'option code':'','R89'],h:1})]});

/* ---------------- Carrier (v183) ----------------
   The 58 and 59 furnace manuals' "Model Nomenclature" tables give only the order of the positions, with one example and no codes, so
   every meaning here is the draft's and nothing counts as checked. Those tables put voltage and minor series between the width and the
   cooling airflow, which the draft leaves out: the chart's order is kept, and a plate may show them as dashes. The draft's outdoor and
   air handler layouts fit none of the real models in the manuals, so they are not used. */
L.push({id:'carrier-furn',b:'carrier',t:'Carrier gas furnace',fam:6,kind:[0,{58:'furnace',59:'furnace'}],parts:[
  P('Efficiency class','5[89]',{58:['80 % AFUE',D],59:['90 %+ AFUE',D]},{k:1}),
  P('Staging','[A-Z]',{S:['single stage',D],T:['two stage',D],M:['modulating',D]},{k:1}),
  P('Tier','[A-Z]',{C:['Comfort',D],P:['Performance',D],N:['Infinity',D]},{k:1}),
  P('AFUE digit','\\d',{0:['90 % AFUE',D],6:['96 % AFUE',D]}),
  P('Series','[A-Z]',{},{any:[c=>/^[A-Z]$/.test(c)?'series letter':'',D]}),
  P('Heating size','\\d{3}',{},{any:[c=>+c>=40&&+c<=140?(+c)+',000 BTU/h input':'',D]}),
  P('Motor','[A-Z]',{S:['PSC',D],E:['constant-torque ECM',D],V:['variable-speed ECM',D]}),
  P('Width','\\d{2}',{14:['14 in',D],17:['17 in',D],21:['21 in',D],24:['24 in',D]}),
  P('Voltage and minor series','(?:[0-9A-Z]{2}(?=\\d{2}$))?',{},{h:1}),
  P('Cooling airflow','(?:\\d{2})?',{},{any:[c=>+c>=8&&+c<=22?(+c*100)+' CFM maximum cooling airflow':'',D],h:1})]});

/* ---------------- the decoder ---------------- */
L.forEach(l=>{l.rx=new RegExp('^'+l.parts.map(p=>'('+p.re+')').join(''))});
const srcs=s=>s===D?[]:Array.isArray(s)?s:[s];
function part(p,s){const r={s,n:p.n};let e=p.c[s];
  if(e){r.m=e[0];r.src=srcs(e[1]);r.lv=r.src.length?'ok':'dr';return r}
  if(p.any){const m=p.any[0](s);if(m){r.m=m;r.src=srcs(p.any[1]);r.lv=r.src.length?'ok':'dr';return r}}
  if(p.cap&&/^\d{2,3}$/.test(s)){const k=+s;if(k>=18&&k<=60){r.m='about '+tn(near(k)/12)+' tons';r.lv='nr';r.src=[];return r}}
  const charted=Object.values(p.c).some(x=>srcs(x[1]).length)||!!(p.any&&srcs(p.any[1]).length);
  r.m=charted?'not on the maker’s chart: possible misread':'not in the draft';r.lv=charted?'bad':'un';r.src=[];return r}
/* (v181) a model a maker's manual lists that fits none of its brand's charts (SL28UH070V36A, in the SL280UHV manual p. 4, reads like a
   misprint of SL280UH070V36A): not flagged as a misread, so it is left undecoded */
/* (v185) three S8X2 models in the S8X2 manual end in three letters (…PSAAA, …PSAAB, …PTAAA), which the S-series draft doesn't
   allow: left undecoded */
const NOFIT=new Set(['SL28UH070V36A','S8X2B060M4PSAAA','S8X2B060M4PSAAB','S8X2B060M4PTAAA']);
function decode(raw){const q=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(q.length<5)return null;if(NOFIT.has(q))return null;
  for(const l of L){const m=q.match(l.rx);if(!m)continue;if(l.parts.some((p,i)=>p.k&&!p.c[m[i+1]]))continue;
    let at=0;const parts=l.parts.map((p,i)=>{const s=m[i+1],r=part(p,s);r.pi=i;r.i0=at;at+=s.length;r.i1=at;r.hide=!s&&!!p.h;return r}).filter(r=>!r.hide);
    const fam=l.parts.slice(0,l.fam).map((p,i)=>m[i+1]).join('');
    parts.forEach(r=>{if(r.lv!=='bad')return;const w=ML.find(x=>x[0]===l.id&&x[1]===fam&&x[2]===r.pi&&x[3]===r.s);
      if(w){r.lv='ml';r.m='on the maker’s own model list; its chart doesn’t say what it means';r.src=[w[4]]}});
    const tail=q.slice(at),ks=l.kind,kp=parts.find(r=>r.pi===ks[0]),
      kind=kp&&ks[1][kp.s]?ks[1][kp.s]:'',sh=parts.filter(r=>r.s),ok=sh.filter(r=>r.lv==='ok').length;
    const used=[...new Set(sh.flatMap(r=>r.src))];
    const bp=l.bp&&m[l.bp[0]+1];return {id:l.id,b:bp&&l.bp[1][bp]||l.b,t:l.t,q,parts:sh,tail,fam,kind,kindOk:!!(kp&&kp.lv==='ok'&&kind&&!l.kindD),
      bad:sh.filter(r=>r.lv==='bad').length,lvl:ok===sh.length&&!tail?'confirmed':ok?'partly':'unverified',src:used.map(id=>({id,b:SRC[id][0],f:SRC[id][1],d:SRC[id][2],p:SRC[id][3]}))}}
  return null}
return {decode,SRC,L}})();
