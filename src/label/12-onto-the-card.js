const numIn=(v,lo,hi)=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.]/g,''));return Number.isFinite(n)&&n>=lo&&n<=hi?n:0};
/* puts what was read onto the right card (by what the label is for), decodes it, and says what was read */
let _lblOut=false;// (v161) the last label read was an outdoor unit's, read: its photo is kept as the nameplate's
function applyLabel(r,w0){_lblOut=false;if(!r||typeof r!=='object'||Array.isArray(r))throw {code:'invalid_json'};const unit=String(r.unit||'').toLowerCase();
  const out=/condenser|heat pump|outdoor/.test(unit),ind=/furnace|air handler|fan coil/.test(unit),coil=!ind&&/coil/.test(unit),w=out?'O':ind?'I':coil?'C':w0;// (v187) a coil's label: the coil's card
  const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9\-\/ ]/g,'').trim().slice(0,32),model=clean(r.model),serial=clean(r.serial).replace(/\s/g,'').slice(0,24);
  if(!model&&!serial)return 'Couldn\'t find a model or serial in that photo. Try again closer to the label, in focus, without glare.'+(r.note?' ('+String(r.note).slice(0,120)+')':'');
  /* (v188) a different model on the card: the old unit's serial, year and (coil, outside) own brand go, so the card never shows what
     came from another unit; (v189) on the outside card its RLA and LRA too. What this label gives is put back below */
  if(lbReplaces(r,w)){S['uSerial'+w]='';S['uYear'+w]=0;if(w==='C')S.uBrandC='';if(w==='O'){S.uBrandO='';S.rla=0;S.lra=0}}// (v189) the outside unit's amps go with it; its kept photo, in lblUse
  const mb=matchBrand(r.brand);if(mb){if(w==='C'){if(mb.k!=='other')S.uBrandC=mb.k===S.uBrand?'':mb.k}else if(w==='I'||!S.uBrand){S.uBrand=mb.k;if(mb.k==='other')S.uBrandX=mb.x}else if(mb.k!=='other'&&famOf(mb.k)!==famOf(S.uBrand))S.uBrandO=mb.k}
  if(model)S['uModel'+w]=model;if(serial)S['uSerial'+w]=serial;
  let y=0;const md=String(r.mfgDate||''),m4=md.match(/(19[5-9]\d|20\d\d)/);if(m4)y=+m4[1];else{const m2=md.match(/\b\d{1,2}[\/\-.](\d{2})\b/);if(m2){const n=+m2[1];y=n<=(YEAR_NOW%100)+1?2000+n:1900+n}}
  if(!y){const sd=serialDate(brandFor(w),S['uSerial'+w]);if(sd)y=sd.y}if(y>=1960&&y<=YEAR_NOW)S['uYear'+w]=y;
  const info=modelInfo(S['uModel'+w],w)||{},kind=out?(/heat pump/.test(unit)?'hp':'ac'):/furnace/.test(unit)?'furnace':/air handler|fan coil/.test(unit)?'ah':coil?'coil':info.kind;
  const t=numIn(r.tons,1,6),bi=numIn(r.btuIn,20000,250000),af=numIn(r.afue,60,99),o={...info,kind,generic:0};if(t&&TONC[Math.round(t*12)])o.tons=t;if(bi)o.kbtu=Math.round(bi/1000);if(af){o.afue=af;o.eff=af>=90?'90':'80'}const rk=refrKey(r.refrigerant);if(rk)o.refr=rk;
  applyInfo(o,w);
  let amp='';if(out){const ra=numIn(r.rla,1,80),la=numIn(r.lra,5,400);if(ra)S.rla=Math.round(ra*10)/10;if(la&&la>S.rla)S.lra=Math.round(la*10)/10;amp=[ra?'RLA '+amN(S.rla):'',la&&la>S.rla?'LRA '+amN(S.lra):''].filter(Boolean).join(' · ')}_lblOut=out;// (v161)
  const bits=[brandName(w==='I'?S.uBrand:brandFor(w)),model].filter(Boolean).join(' ');
  return 'Read: '+(bits||'the label')+(serial?' · serial '+serial:'')+(y?' · made '+y:'')+(amp?' · '+amp:'')+'. Check it against the plate.'+(r.note?' '+String(r.note).slice(0,120):'')}
