/* ---- (v187) what kind of unit the label is from: one of five, each with its card. Worked out in this order, and the result screen says
   which one decided it: the model (the app's patterns, a Brand families prefix, a breakdown whose kind is checked against the maker's
   chart); the plate's own words, when two readings agree on them (js/label.js plateType); then, only as suggestions shown as such, an
   unverified breakdown and the tech's own earlier pick for models with the same first 5 letters and digits. A label read from a card's
   own button starts on that card's kind. Otherwise the screen asks. The five choices are always there, and the tech's tap wins ---- */
const isKind=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(LBU,k),LBT=[['furnace','Furnace'],['ah','Air handler'],['coil','Evaporator coil'],['ac','AC condenser'],['hp','Heat pump']],LBTN=Object.fromEntries(LBT),
  LBTA={furnace:'a furnace',ah:'an air handler',coil:'an evaporator coil',ac:'an AC condenser',hp:'a heat pump'},
  lbCardOf=k=>k==='furnace'||k==='ah'?'I':k==='coil'?'C':k==='ac'||k==='hp'?'O':'',
  LBWORD={FURNACE:'FURNACE',GASFIRED:'GAS-FIRED',MANIFOLD:'MANIFOLD',GASINPUT:'a gas input rating',AIRHANDLER:'AIR HANDLER',FANCOIL:'FAN COIL',EVAPORATOR:'EVAPORATOR',INDOORCOIL:'INDOOR COIL',COIL:'COIL',INDOOR:'INDOOR SECTION',CONDENSING:'CONDENSING UNIT',AIRCOND:'AIR CONDITIONER',HEATPUMP:'HEAT PUMP',OUTDOOR:'OUTDOOR UNIT',RLA:'RLA or LRA'};
/* the tech's own picks, kept on this device by the model's first 5 letters and digits; the newest pick for a lead wins.
   localStorage runout-typepicks: {lead: {k kind, t day}} */
const LBPICK='runout-typepicks',lbLead=md=>{const q=String(md||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return q.length>=5?q.slice(0,5):''};
function lbPicks(){try{const o=JSON.parse(localStorage.getItem(LBPICK)||'{}');return isObj(o)?o:{}}catch(e){return {}}}
function lbPickOf(md){const l=lbLead(md),r=l&&lbPicks()[l];return r&&isKind(r.k)?r.k:''}
function lbPickSave(md,k){const l=lbLead(md);if(!l||!isKind(k)||NOKEY.has(l))return;const o=lbPicks();delete o[l];o[l]={k,t:new Date().toISOString().slice(0,10)};
  const ks=Object.keys(o);if(ks.length>300)ks.slice(0,ks.length-300).forEach(x=>delete o[x]);try{localStorage.setItem(LBPICK,JSON.stringify(o))}catch(e){}}
const LBSURE=['model','families','breakdown','words'];
function lblType(md,kn,nm){const rep=LB.rep||{},pt=rep.words&&RCLabel.plateType?RCLabel.plateType(rep.words.hits,2):{set:[],used:[]},
    T={k:'',src:'',used:pt.used||[],hint:pt.hint||'',pkg:!!pt.pkg,wset:pt.pkg?[]:pt.set||[],set:[]},fits=k=>!T.wset.length||T.wset.includes(k);
  if(kn&&isKind(kn.kind)){T.k=kn.kind;T.src=kn.how==='prefix'?'families':'model'}
  else if(nm&&nm.kindOk&&isKind(nm.kind)){T.k=nm.kind;T.src='breakdown'}
  else if(T.wset.length===1){T.k=T.wset[0];T.src='words'}
  else if(nm&&isKind(nm.kind)&&fits(nm.kind)){T.k=nm.kind;T.src='unverified'}
  else{const pk=md?lbPickOf(md):'';if(pk&&fits(pk)){T.k=pk;T.src='pick'}
    else if(LB.w){const d=LB.w==='I'?(S.bHeat==='gas'?'furnace':'ah'):LB.w==='C'?'coil':outHP(S)?'hp':'ac';if(fits(d)){T.k=d;T.src='card'}}}
  /* (v202) the kind and the model's breakdown disagree (one misread letter can make a condenser a furnace): nothing is decided, and the tech
     says what it is. A breakdown with no kind of its own (nm.kind '') could be any kind its format makes */
  {const nk=!nm?[]:nm.kind?[nm.kind]:Object.values((NOM.L.find(l=>l.id===nm.id)||{kind:[0,{}]}).kind[1]);if(T.k&&nk.length&&!nk.includes(T.k)){T.was=T.k;T.by=T.src;T.nt=nm.t;T.k='';T.src='split'}}
  /* the choices offered first: only those the words leave, while nothing surer has decided it */
  T.set=T.wset.length>1&&!['model','families','breakdown'].includes(T.src)?T.wset:LBT.map(x=>x[0]);return T}
