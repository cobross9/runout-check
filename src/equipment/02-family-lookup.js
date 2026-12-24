/* (v170) from the user: Brand families is the data behind Look up a model. A prefix off the nameplate shows its family, tier, staging,
   blower and refrigerant; under it a tier ladder: the unit on this job lit, the same family's higher tiers above it, each offering only
   new-refrigerant (R-454B / R-32) models; R-410A prefixes are for identifying what's installed. Each rung's "Add to option sheet" puts
   that equipment on the option sheet, its price left for the tech. The tiers map to the sheet's as he set them (2026-12-18).
   (v171) a second pass over it: a unit is "on this job" only once what's typed settles on one family (a half-typed prefix lists the
   families it could be); a furnace's staging is the part of its row that names it; a Goodman indoor model is offered as its R-32 model,
   the way the line card prints it (AMST*13); a warning shows only for the models offered; and adding from Our Design goes back to Your
   System first, where the option sheet lives */
const EQ_TMAP={goodman:{Base:'eco',Mid:'mid','Upper-mid':'mid',Premium:'prem'},carrier:{Builder:'eco',Comfort:'mid',Performance:'mid',Infinity:'prem'},
  trane:{Choice:'eco',Priority:'mid',Premier:'prem'},lennox:{Merit:'eco',Elite:'mid',Signature:'prem'}};
const EQ_BN={goodman:'Goodman',carrier:'Carrier',trane:'Trane',lennox:'Lennox'},EQ_BF={goodman:'Goodman / Amana',carrier:'Carrier / Bryant',trane:'Trane / American Standard',lennox:'Lennox'};
const eqNz=p=>p.replace(/[^A-Z0-9]/g,'');
/* a prefix's refrigerant, only where the data or a document says so: 'new' R-454B / R-32, 'old' R-410A, 'na' a furnace, '' not known.
   Goodman: the 05.25 line card (every outdoor unit R-32; air handlers and coils both ways, EQ_GREF; the Legacy rows and the R-410A coil
   row old). Carrier: 26 / 27 and the fan coils with a 5 R-454B (FG5 by its row, FJ5 and FE5B by their manuals, FT5 by Carrier's product
   data), 24 / 25 and the 4s R-410A, the coil rows as named; Payne GA / GH, the MU inverters and their fan coils not stated, so ''.
   Trane: 5 = R-454B, 4 and the XR / XL / XV names R-410A. Lennox: K = R-454B, X = R-410A; CBK new, CBA old; CK coils new, CX / CH old. */
function eqRef(f,p){const P=eqNz(p);if(f.c==='Furnace')return 'na';
  if(f.b==='goodman'){if(f.t==='Legacy'||(f.c==='Coil'&&f.p.includes('CAPFA')))return 'old';return 'new'}
  if(f.b==='carrier'){if(/^(26|27)/.test(P)||/^F[GJTE]5/.test(P))return 'new';if(/^(24|25)/.test(P)||/^F[GJTE]4/.test(P))return 'old';
    if(f.c==='Coil')return /^45/.test(P)?'':f.p.includes('CAAVU')?'new':'old';return ''}
  if(f.b==='trane'){if(/^5/.test(P))return 'new';if(/^4|^X[RLV]/.test(P))return 'old';return ''}
  if(f.b==='lennox'){if(/^CBK|^CK/.test(P))return 'new';if(/^CBA|^CX|^CH/.test(P))return 'old';const m=P.match(/^(ML|EL|SL)\d\d([KX])/);return m?(m[2]==='K'?'new':'old'):''}
  return ''}
/* Goodman indoor models sold both ways, written as the 05.25 line card writes them ("AMST/AMST*13 · R-410A / R-32 (AMST*13 IS R-32)",
   "CAPTA/CAPT / CAPTA*3"). EQ_GNEW: the R-32 model a rung offers; EQ_GREF: what the lookup says of the prefix */
const EQ_GNEW={AMST:['AMST*13'],AWST:['AWST*13'],ACST:['ACST*13'],AMVT:['AMVT*13'],AHVE:['AHVE*13','AHVE*03']};
const EQ_GREF={AMST:'R-32 as AMST*13; other AMST models are R-410A',AWST:'R-32 as AWST*13; other AWST models are R-410A',ACST:'R-32, listed as ACST*13 (the R-410A ceiling model is ACSF)',
  AMVT:'R-32 as AMVT*13; other AMVT models are R-410A',AHVE:'R-32 as AHVE*13 (230 V) or AHVE*03 (115 V); other AHVE models are R-410A',
  CAPTA:'R-32 as CAPTA*3; other CAPTA models are R-410A',CHPTA:'R-32 as CHPTA*3; other CHPTA models are R-410A',CAPEA:'R-32 as CAPEA*3; other CAPEA models are R-410A',
  CHPEA:'R-32, listed as CHPEA*3 (the R-410A model is CHPE)',CAPFA:'R-410A or R-22; R-32 as CAPFA*3',CAUFA:'R-410A or R-22: identify only',CSCF:'R-410A or R-22: identify only'};
const eqRefTxt=(f,p)=>{const r=eqRef(f,p);if(r==='na')return '— (gas furnace)';if(f.b==='goodman'&&EQ_GREF[p])return EQ_GREF[p];
  return r==='new'?(f.b==='goodman'?'R-32':'R-454B'):r==='old'?'R-410A: identify only':'Not stated in this data'};
/* the table's notes as warnings, shown when that equipment is picked (from its own row or the coil rows that name it): the words, and
   the prefixes they are about (every model of the row, when left out); a warning shows only when one of its prefixes is offered */
const EQ_W={gtxv:['Pair with an R-32 TXV coil: CAPTA*3, CAUTA, CHPTA*3 or CSCT.'],lcoil:['Pair with an R-454B coil: CK, where rev 71 = R-454B TXV. CX / CH coils are R-410A.'],
  tac:['Coil: 5MXC is fixed orifice, single-stage only. 5TXC (TXV) is listed for all compressors.'],thp:['Coil: 5TXC (TXV) is listed for all compressors and as heat-pump capable. 5MXC is fixed orifice, single-stage only.']};
const EQ_WARN={
 'goodman|Base|Air handler':[['Airflow derates 0.98 horizontal-left, 0.96 horizontal-right or downflow (AMST table).',/^AMST/],['R-32 only as AMST*13, AWST*13 and ACST*13. Other AMST and AWST models are R-410A.']],
 'goodman|Premium|Air handler':[['AHVE is ComfortNet communicating only.',/^AHVE/],['R-32 only as AMVT*13, AHVE*13 (230 V) and AHVE*03 (115 V). Other AMVT and AHVE models are R-410A.']],
 'goodman|Base|AC':[EQ_W.gtxv],'goodman|Mid|AC':[EQ_W.gtxv],'goodman|Upper-mid|AC':[EQ_W.gtxv],'goodman|Base|Heat pump':[EQ_W.gtxv],'goodman|Mid|Heat pump':[EQ_W.gtxv],'goodman|Upper-mid|Heat pump':[EQ_W.gtxv],
 'goodman|Premium|AC':[['GXV inverters need an EEV coil: CAPEA*3 or CHPEA*3, not a TXV coil.'],['ComfortNet communicating only.']],
 'goodman|Premium|Heat pump':[['GZV inverters need an EEV coil: CAPEA*3 or CHPEA*3, not a TXV coil.'],['ComfortNet communicating only.']],
 'carrier|Comfort|Air handler':[['45MUAAQ is the fan coil for the MURA inverter.',/^45MUAAQ/]],
 'carrier|Comfort|Heat pump':[['37MURAQ inverter: fan coil 45MUAAQ; coil 45MULAQ (EEV), which is for MURA / MUHA only.',/^3[78]MURA/]],
 'carrier|Performance|Heat pump':[['37MUHAQ inverter: coil 45MULAQ (EEV), which is for MURA / MUHA only.',/^37MUHA/]],
 'trane|Priority|AC':[EQ_W.tac],'trane|Premier|AC':[EQ_W.tac],'trane|Choice|Heat pump':[EQ_W.thp],'trane|Priority|Heat pump':[EQ_W.thp],'trane|Premier|Heat pump':[EQ_W.thp],
 'lennox|Merit|AC':[EQ_W.lcoil],'lennox|Elite|AC':[EQ_W.lcoil],'lennox|Signature|AC':[EQ_W.lcoil],'lennox|Merit|Heat pump':[EQ_W.lcoil],'lennox|Elite|Heat pump':[EQ_W.lcoil],'lennox|Signature|Heat pump':[EQ_W.lcoil]};
const eqWarn=(f,offered)=>(EQ_WARN[f.b+'|'+f.t+'|'+f.c]||[]).filter(w=>!w[1]||offered.some(p=>w[1].test(p))).map(w=>w[0]);
// the new-refrigerant prefixes of a row (a furnace has no refrigerant: all of them), and the models a rung offers for them
const eqNew=f=>f.p.filter((p,i,a)=>{const r=eqRef(f,p);return (r==='new'||r==='na')&&a.findIndex(x=>eqNz(x)===eqNz(p))===i});
const eqNewNames=f=>eqNew(f).flatMap(p=>f.b==='goodman'&&EQ_GNEW[p]||[p]);
const EQ_OUT=c=>c==='AC'||c==='Heat pump';
const EQ_CN={AC:'air conditioner','Heat pump':'heat pump','Air handler':'air handler',Furnace:'furnace',Coil:'coil'};
/* a furnace's heat staging, in its row's own words: the part of the name that names this prefix ("was S9X1", "GMSS/GMES = single-stage"),
   else all the row says (a row can hold more than one staging); a Lennox furnace by the number its row spells out (ML / EL / SL, the
   stages 1 / 2 / P, the AFUE) */
function eqStage(f,p){const P=eqNz(p),stg=s=>/stage|modulat/i.test(s);
  if(f.b==='lennox'){const m=P.match(/^(?:ML|EL|SL)([12P])(\d\d)?/);if(m)return {1:'Single-stage',2:'Two-stage',P:'Precise Comfort modulating'}[m[1]]+(m[2]?', '+m[2]+'% AFUE':'')}
  const bare=s=>s.replace(/\s*\([^)]*\)/g,'').trim(),segs=f.n.split(' · ');
  const own=segs.find(s=>{const w=s.match(/\(was ([^)]+)\)/i);return !!w&&P.startsWith(eqNz(w[1].toUpperCase()))});if(own)return bare(own);
  const eq=f.n.match(/\(([^)]*=[^)]*)\)/);
  if(eq){const hit=eq[1].split(',').map(x=>x.split('=').map(y=>y.trim())).find(x=>x[1]&&x[0].split('/').some(n=>P.startsWith(eqNz(n.toUpperCase()))));
    if(hit&&stg(hit[1]))return hit[1][0].toUpperCase()+hit[1].slice(1)}
  const t=segs.map(bare).join(' · ');return stg(t)?t:'Not stated in this data'}
/* what a family says about itself, for the lookup: staging (outdoor: its compressor; furnace: its heat), blower (indoor) */
function eqFacts(f,m){const out=EQ_OUT(f.c),T=EQ_TMAP[f.b][f.t];
  return [['Family',f.n],['Tier',f.t+(T?' · '+OPT_TN[T]+' on the option sheet':f.t==='Legacy'?' · older line, identify only':f.t==='Coils'?'':' · not mapped to the option sheet')],
    ['Staging',out?f.m:f.c==='Furnace'?eqStage(f,m):'—'],['Blower',out||f.c==='Coil'?'— ('+(out?'outdoor unit':'coil')+')':f.m],
    ...(f.c==='Coil'?[['Metering',f.m]]:[]),['Refrigerant',eqRefTxt(f,m)]]}
/* the ladder: this family's tiers that go on the option sheet, from the one on the job up (all of them when the unit is older or unmapped) */
function eqLadder(h){const f=h.f;if(f.c==='Coil')return '';const M=EQ_TMAP[f.b],ti=TIERORDER.indexOf(f.t);
  const rungs=EQ.filter(r=>r.b===f.b&&r.c===f.c&&M[r.t]).sort((a,b)=>TIERORDER.indexOf(b.t)-TIERORDER.indexOf(a.t));
  const here=M[f.t]?rungs.filter(r=>TIERORDER.indexOf(r.t)>=ti):rungs;if(!here.length)return '';
  const old=eqRef(f,h.m)==='old';
  return `<div class="ladder"><div class="ladh"><b>Tier ladder</b><span>${EQ_BN[f.b]} ${EQ_CN[f.c]}s${f.c==='Furnace'?'':' · new refrigerant only'}</span></div>`+here.map(r=>{const on=r===f,nw=eqNewNames(r),k=EQ.indexOf(r);
    const btn=r.v?`<span class="rnote">Verify: kept off the option sheet until it's checked</span>`:!nw.length?`<span class="rnote">No R-454B / R-32 model stated for it in this data</span>`:`<button type="button" class="radd" data-eqadd="${k}">Add to option sheet</button>`;
    return `<div class="rung${on?' on':''}"><div class="rtier"><b>${r.t}</b><span>${OPT_TN[EQ_TMAP[r.b][r.t]]}</span>${on?'<em>On this job</em>':''}</div>`+
      `<div class="rbody">${on&&old&&nw.length?`<p class="rjob"><code>${h.m}</code> is R-410A. Same tier, new refrigerant:</p>`:''}<p><code>${(nw.length?nw:r.p).join(' · ')}</code>${r.v?' <em class="vtag">verify</em>':''}</p><p>${r.n}</p><p class="rm">${r.m}</p></div><div class="ract">${btn}</div></div>`}).join('')+
    (!M[f.t]?`<div class="rung on"><div class="rtier"><b>${f.t}</b><em>On this job</em></div><div class="rbody"><p><code>${h.m}</code>${f.v?' <em class="vtag">verify</em>':''}</p><p>${f.n}</p></div><div class="ract"></div></div>`:'')+'</div>'}
// a line's name holds 80 characters: the equipment, and as many of its models as fit whole
function eqLineName(f,nw){const base=EQ_BN[f.b]+' '+f.t+' '+EQ_CN[f.c];for(let k=nw.length;k>0;k--){const s=base+' ('+nw.slice(0,k).join(' / ')+(k<nw.length?' / …':'')+')';if(s.length<=80)return s}return base}
/* onto the option sheet: the open option of its tier, else a new one; then a message saying where, with Undo and Change. The sheet is
   Your System's (v145): from Our Design, back to it first, as the Options button does (eqYours; the message says so) */
const EQ_UI={last:null,chg:false};
function eqYours(){if(AppCore&&AppCore.scenario==='after'&&AppCore.setScenario('before')){AppCore.quiet(render);syncCore();return true}return false}
function eqAdd(k){const f=EQ[k];if(!f||f.v)return;const T=EQ_TMAP[f.b][f.t];if(!T)return;const nw=eqNewNames(f);if(!nw.length)return;const back=eqYours(),D=optData();
  // what the customer reads about it (where it goes, what it does, how it helps) is left for the tech, like the price: the table's
  // family descriptions are his shorthand (v170 put one under "What it does")
  const it={id:optId(),k:'e:'+f.b+':'+f.t+':'+f.c,n:eqLineName(f,nw),p:0,sel:'',sub:'',kind:'add',w:'',t1:'',t2:'',t3:''};
  let o=D.o.find(q=>q.id===OPT_UI.open&&q.t===T)||D.o.find(q=>q.t===T);const made=!o;
  optDo('Add a line item',()=>{if(!o){o={id:optId(),t:T,n:'',it:[]};D.o.push(o)}o.it.push(it)});OPT_UI.tier=T;OPT_UI.open=o.id;
  EQ_UI.last={it:it.id,o:o.id,made,back,warn:eqWarn(f,eqNew(f))};EQ_UI.chg=false;tick();try{optChip()}catch(e){}eqMsg()}
// the message, drawn from where the line is now; gone once its line is (undone from the top bar, another system opened) or Our Design is up
function eqMsg(){const b=$('eqMsg'),L=EQ_UI.last;if(!b)return;const off=()=>{EQ_UI.last=null;if(!b.hidden){b.hidden=true;b.innerHTML=''}};
  if(!L||AppCore&&AppCore.scenario==='after'){off();return}const D=optData(),o=D.o.find(q=>q.id===L.o);if(!o||!o.it.some(q=>q.id===L.it)){off();return}
  const multi=(S.units||[]).length>1;
  b.innerHTML=`<p class="emw">${L.moved?'Moved to':'Added to'} <b>${esc(optName(o))}</b> (${OPT_TN[o.t]})${multi?' for '+esc(unitName(S.unitIx)):''}. Price left for you.</p>`+
    (L.back?`<p class="emn">Back on Your System: the option sheet is built there.</p>`:'')+(L.warn.length?`<ul class="ewarn">${L.warn.map(w=>`<li>${w}</li>`).join('')}</ul>`:'')+
    `<div class="eact"><button type="button" data-equndo>Undo</button><button type="button" data-eqchg aria-expanded="${EQ_UI.chg}">Change</button><button type="button" data-eqok>Done</button></div>`+
    (EQ_UI.chg?`<div class="echg">${D.o.filter(q=>q.id!==o.id).map(q=>`<button type="button" data-eqto="${q.id}">${esc(optName(q))}<small>${OPT_TN[q.t]}</small></button>`).join('')}${OPT_T.map(([t,n])=>`<button type="button" data-eqnew="${t}">New ${n.toLowerCase()} option</button>`).join('')}</div>`:'');
  b.hidden=false}
function eqTake(){const L=EQ_UI.last,D=optData(),o=L&&D.o.find(q=>q.id===L.o);if(!o)return null;const it=o.it.find(q=>q.id===L.it);if(!it)return null;return {o,it}}
document.addEventListener('click',e=>{const t=e.target;let b;
  if((b=t.closest('[data-eqadd]'))){eqAdd(+b.dataset.eqadd);return}
  if((b=t.closest('[data-spq]'))){$('q').value=b.dataset.spq;renderEquip();return}// (v172) a model picked in Component specs
  if(!t.closest('#eqMsg'))return;eqYours();const L=EQ_UI.last,x=eqTake(),D=optData();if(!L||!x){EQ_UI.last=null;eqMsg();return}
  const drop=()=>{x.o.it=x.o.it.filter(q=>q!==x.it);if(L.made&&!x.o.it.length)D.o=D.o.filter(q=>q!==x.o)};
  if(t.closest('[data-equndo]')){optDo('Remove a line item',drop);EQ_UI.last=null;tick();try{optChip()}catch(e){}eqMsg();return}
  if(t.closest('[data-eqok]')){EQ_UI.last=null;eqMsg();return}
  if(t.closest('[data-eqchg]')){EQ_UI.chg=!EQ_UI.chg;eqMsg();return}
  if((b=t.closest('[data-eqto],[data-eqnew]'))){let to=b.dataset.eqto?D.o.find(q=>q.id===b.dataset.eqto):null;const nt=b.dataset.eqnew;if(!to&&!OPT_TN[nt])return;
    optDo('Move a line item',()=>{drop();if(!to){to={id:optId(),t:nt,n:'',it:[]};D.o.push(to)}to.it.push(x.it)});
    L.o=to.id;L.made=!b.dataset.eqto;L.moved=1;OPT_UI.tier=to.t;OPT_UI.open=to.id;EQ_UI.chg=false;tick();try{optChip()}catch(e){}eqMsg()}});

let eqBrand='goodman';
