/* Runout Check (v179): what each part of a model number means, position by position.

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
  L58:['Lennox','CBX32MV','Installation, 506274-01',4]};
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

/* ---------------- the decoder ---------------- */
L.forEach(l=>{l.rx=new RegExp('^'+l.parts.map(p=>'('+p.re+')').join(''))});
const srcs=s=>s===D?[]:Array.isArray(s)?s:[s];
function part(p,s){const r={s,n:p.n};let e=p.c[s];
  if(e){r.m=e[0];r.src=srcs(e[1]);r.lv=r.src.length?'ok':'dr';return r}
  if(p.any){const m=p.any[0](s);if(m){r.m=m;r.src=srcs(p.any[1]);r.lv=r.src.length?'ok':'dr';return r}}
  if(p.cap&&/^\d{2,3}$/.test(s)){const k=+s;if(k>=18&&k<=60){r.m='about '+tn(near(k)/12)+' tons';r.lv='nr';r.src=[];return r}}
  const charted=Object.values(p.c).some(x=>srcs(x[1]).length)||!!(p.any&&srcs(p.any[1]).length);
  r.m=charted?'not on the maker’s chart: possible misread':'not in the draft';r.lv=charted?'bad':'un';r.src=[];return r}
function decode(raw){const q=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(q.length<5)return null;
  for(const l of L){const m=q.match(l.rx);if(!m)continue;if(l.parts.some((p,i)=>p.k&&!p.c[m[i+1]]))continue;
    let at=0;const parts=l.parts.map((p,i)=>{const s=m[i+1],r=part(p,s);r.pi=i;r.i0=at;at+=s.length;r.i1=at;r.hide=!s&&!!p.h;return r}).filter(r=>!r.hide);
    const tail=q.slice(at),ks=l.kind,kp=parts.find(r=>r.pi===ks[0]),
      kind=kp&&ks[1][kp.s]?ks[1][kp.s]:'',sh=parts.filter(r=>r.s),ok=sh.filter(r=>r.lv==='ok').length;
    const used=[...new Set(sh.flatMap(r=>r.src))];
    const bp=l.bp&&m[l.bp[0]+1];return {id:l.id,b:bp&&l.bp[1][bp]||l.b,t:l.t,q,parts:sh,tail,fam:l.parts.slice(0,l.fam).map((p,i)=>m[i+1]).join(''),kind,kindOk:!!(kp&&kp.lv==='ok'&&kind),
      bad:sh.filter(r=>r.lv==='bad').length,lvl:ok===sh.length&&!tail?'confirmed':ok?'partly':'unverified',src:used.map(id=>({id,b:SRC[id][0],f:SRC[id][1],d:SRC[id][2],p:SRC[id][3]}))}}
  return null}
return {decode,SRC,L}})();
