/* ==================== AppCore: the application's state, in one place ====================
   The engine (every calculation and the drawing) reads S, the live state of what's on screen. AppCore owns S and decides what's in it.
   · Two scenarios of the whole house: BEFORE, the house as found, and AFTER, the recommended system. Each is a full, separate copy of the
     state; the one on screen lives in S and the other waits, serialized. Switching swaps them in place, so S never changes identity and nothing
     holding it breaks. AFTER starts as BEFORE with everything flagged taken care of (every duct hung right, the attic to its target, missing
     parts installed); from there it's the tech's to change: bigger ducts, another return, a different system.
   · History: every change to the state lands on the undo stack, tagged with the scenario it was made in. Undo puts it back, switching to that
     scenario first so the change is in view; redo puts it forward. A run of typing or one drag is one step. Switching scenarios, systems or the
     mode isn't a change, and no step is recorded while history itself is putting things back.
   · Saving: BEFORE is stored where saves always went, so a save from an older version opens as the house as found; AFTER and the open
     scenario are stored beside it. Both go through the same checks on the way in (loadSaved).
   · The mode, Tech or Client presentation, is the engine's SHOW; AppCore reports it. */
AppCore=(()=>{
  const K_AFTER='runout-check-after',K_UI='runout-check-ui',MAX=200,MERGE_MS=1100,QUIET=new Set(['unitIx','bLockDucts']),UK=new Set(UNITKEYS);
  const LABELS=[[/bOpt$/,'Option sheet'],[/bPos$/,'Move a duct'],[/bDuct$/,'Duct condition'],[/bSize$/,'Duct size'],[/bLen$/,'Duct length'],[/bCfm$/,'Room airflow'],[/bWye$/,'Wye'],
    [/b(Top|Near|Far|End)[NS]$/,'Plenum collars'],[/bPlenC$/,'Plenum condition'],[/bStat$/,'Mark a part'],[/bNote$/,'Note'],[/bAttic$/,'Attic'],[/b(Ret|Chase)/,'Return'],[/bFilt/,'Filter'],
    [/bPlen/,'Supply plenum'],[/^jobName$/,'Job name'],[/^call[NAR]$/,'Call card'],[/:u[A-Z]/,'Equipment label'],[/^units#$/,'Add or remove a system'],[/^brandFin/,'Brand color'],[/bOut$/,'Outdoor unit'],[/:b[A-Z]/,'System setup'],[/^\d+:/,'Readings'],[/./,'Runout']];
  let scn='before',other=null,undo=[],redo=[],base=null,baseJ='',lastT=0,lastSig='',busy=0,fcheck=null,pend='',sim=false;
  /* isDragging: true from the moment a finger lands on the drawing or a parts card until it lifts. While it's true nothing synchronous runs
     on the house: no save, no history, no persistence, no airflow solve (ductFlows hands back its last answer), no design warm-up; the
     loop only chases the pointer. A save asked for meanwhile is remembered and made once, the moment the finger lifts */
  let dragging=false,savePend=false;
  /* Our Design follows Your System until it's changed by hand: while aAuto holds, switching to it rebuilds it from the house as it stands
     (aFrom fingerprints the Your System it was built from), so a finding marked or a duct added after the first look is in the design too.
     The first change made in Our Design itself makes it the tech's own, and from then on it stays exactly as left (↺ starts it over).
     DV is how it's built: 2 = put right, then sized (sizeHere); an Our Design saved by an older version is rebuilt the first time it opens */
  let aAuto=false,aFrom='';const DV=2;
  const hashJ=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+'.'+s.length};
  /* Our Design ready before it's asked for: once Your System has been still for a moment (and nothing on screen is moving), the design for it
     is worked out in the background and kept to one side (never while the air runs or the view moves, so nothing on screen stutters for it),
     so the first flip to Our Design is instant instead of a pause for the sizing.
     It only becomes Our Design when the switch is made, and only while Our Design still follows Your System */
  let warm={from:'',j:''},warmT=0;
  function prewarm(){clearTimeout(warmT);warmT=setTimeout(function go(){
      if(busy||scn!=='before'||other&&other.name==='after'&&!aAuto)return;
      if(sim||dragging||document.hidden||typeof VX!=='undefined'&&(VX.on||VX.down)||typeof _vAnim!=='undefined'&&_vAnim){warmT=setTimeout(go,sim?1500:900);return}// never over moving air, a moving view or a finger
      const cur=json(),h=hashJ(cur);if(warm.from===h||other&&other.name==='after'&&aFrom===h)return;
      try{warm={from:h,j:deriveAfter(cur)}}catch(e){warm={from:'',j:''}}},900)}
  const subs=new Map(),emit=(ev,d)=>(subs.get(ev)||[]).forEach(f=>{try{f(d)}catch(e){console.error('AppCore listener',e)}});
  const sync=()=>{if(Array.isArray(S.units)&&S.units.length)S.units[S.unitIx]=unitSnap()};
  const json=()=>{sync();return JSON.stringify(S)};
  // the house, one fingerprint per setting (each system's settings are read from units, where they all live): what history compares
  const prints=()=>{sync();const m={};for(const k of Object.keys(S)){if(QUIET.has(k)||UK.has(k))continue;
      if(k==='units'&&Array.isArray(S.units)){m['units#']=String(S.units.length);S.units.forEach((u,i)=>{if(u)for(const kk of Object.keys(u))m[i+':'+kk]=JSON.stringify(u[kk])})}
      else m[k]=JSON.stringify(S[k])}return m};
  const changed=(a,b)=>{const out=[];for(const k in b)if(a[k]!==b[k])out.push(k);for(const k in a)if(!(k in b))out.push(k);return out};
  const labelOf=ch=>{for(const [re,l] of LABELS)if(re.test(ch[0]))return l;return 'Change'};
  const load=j=>{Object.assign(S,JSON.parse(j))};
  const rebase=()=>{base=prints();baseJ=json();lastT=0;lastSig=''};
  const store=(k,v)=>{try{putLS(k,v)}catch(e){}};
  const keyOf=n=>n==='after'?K_AFTER:'runout-check';
  const persistUI=()=>store(K_UI,JSON.stringify({scn,auto:aAuto,from:aFrom,dv:DV}));
  // a selection the new state no longer has (a duct removed, a gas train on an electric system) is let go
  const fixSel=()=>{if(!buildSel)return;const ok=buildSel.startsWith('run:')?!!pieceOf(buildSel.slice(4)):buildSel.startsWith('asm:')?asmComps(buildSel.slice(4)).length>0:true;if(!ok){buildSel='';buildSub=''}};
  /* AFTER from BEFORE: each system in turn is loaded into S, put right, and read back; S is restored exactly as it was */
  function fixHere(){const iss=issues(),d={};ductPieces().forEach(p=>{d[p.id]={...DUCT_DEF}});d.ret={...DUCT_DEF};S.bDuct=d;// explicit, so a tight attic's crimping doesn't apply
    S.bAttic=atticFixed(atticRec());S.bStat={};S.bPlenC={q:'',at:'',amt:''};S.bOut=outFixed(outRec(),iss);if(S.bFiltCond==='dirty')S.bFiltCond='clean';if(S.bFilter==='none')S.bFilter='grille1';
    if(iss.some(x=>x.sub==='float2'))S.bSec='pan'}// no secondary protection: a pan with its float switch
  // each system put right, then sized (Our Design's sizes, sizeHere); a design that can't be sized is still put right
  const fixSize=()=>{fixHere();try{sizeHere()}catch(e){console.error('Our Design sizing',e)}};
  function deriveAfter(j){const o=JSON.parse(j),units=Array.isArray(o.units)&&o.units.length?o.units:null;busy++;
    try{if(units){for(let i=0;i<units.length;i++){unitLoad(units[i]);fixSize();units[i]=unitSnap()}const a=units[Math.max(0,Math.min(units.length-1,o.unitIx|0))];UNITKEYS.forEach(k=>{o[k]=JSON.parse(JSON.stringify(a[k]))})}
      else{fixSize();UNITKEYS.forEach(k=>{o[k]=JSON.parse(JSON.stringify(S[k]))})}}
    finally{load(j);busy--}return JSON.stringify(o)}
  // put the other scenario on screen (no drawing here: the caller renders). Our Design, still following Your System, is built fresh when the
  // house changed since it was built (keep: history is about to load a state of its own over it, so don't bother)
  function swapRaw(name,keep){if(name===scn)return false;const cur=json();let next=other&&other.name===name?other.j:null;
    if(name==='after'&&(!next||!keep&&aAuto&&aFrom!==hashJ(cur))){const h=hashJ(cur);next=warm.from===h?warm.j:deriveAfter(cur);aAuto=true;aFrom=h}
    if(!next)return false;
    other={name:scn,j:cur};scn=name;load(next);store(keyOf(scn),next);store(keyOf(other.name),other.j);return true}
  /* (v201) Our Design belongs to the house Your System holds. When a recorded change gives Your System a new house (a new house tag, hid:
     Start a new house, or Reset layout or a sample on a house of one system), the design waiting to one side is the last house's. It is
     let go there and then, from the device too, so nothing of the last house is left in Our Design or in a file from Send; Our Design is
     made fresh from the new house at the first look, as on a first start. The undo step for the new house keeps what was let go
     (d: {j, auto, from}; j null when there was no Our Design yet), so Undo brings the last house back whole and Redo lets it go again
     (step). Nothing here runs at start-up: an Our Design left on a device by an earlier version stays until the tech's own tap */
  const designNow=()=>({j:other&&other.name==='after'?other.j:null,auto:aAuto,from:aFrom});
  function designPut(d){if(scn!=='before')return;clearTimeout(warmT);warm={from:'',j:''};
    if(d.j){other={name:'after',j:d.j};store(K_AFTER,d.j)}else{other=null;try{localStorage.removeItem(K_AFTER)}catch(e){}}
    aAuto=!!d.auto;aFrom=String(d.from||'')}
  function commit(){if(busy||dragging)return;if(!base){rebase();return}const now=prints(),ch=changed(base,now);
    if(!ch.length){baseJ=json();if(scn==='before')prewarm();return}// nothing in the house changed (another system opened, the lock): just remember where things stand
    const sig=ch.join('|'),t=Date.now(),top=undo[undo.length-1],nh=scn==='before'&&ch.includes('hid');// (v201) nh: Your System is a new house now
    if(pend||!(top&&t-lastT<MERGE_MS&&sig===lastSig&&top.scn===scn)){const e={scn,j:baseJ,label:pend||labelOf(ch)};if(nh)e.d=designNow();undo.push(e);if(undo.length>MAX)undo.shift()}
    if(nh&&other)designPut({j:null,auto:false,from:''});// (v201) the last house's Our Design goes, kept by that undo step alone; what is stored then reads as on a first start
    if(scn==='after'&&aAuto)aAuto=false;// changed by hand: Our Design is the tech's own now
    redo.length=0;base=now;baseJ=json();lastT=t;lastSig=sig;store(keyOf(scn),baseJ);persistUI();if(scn==='before')prewarm();emit('history',{did:'change'})}// a change recorded is a change stored, whatever path made it
  function step(from,to,did){commit();const e=from.pop();if(!e)return null;let moved=false;const at=()=>[scn,S.hid,S.bUid].join('|'),was=at();busy++;
    try{if(e.scn!==scn)moved=swapRaw(e.scn,true);const back={scn,j:json(),label:e.label};
      if(e.d&&scn==='before'){back.d=designNow();designPut(e.d)}// (v201) a new house's step: the Our Design it kept goes back, and the one in its place is kept the same way
      to.push(back);load(e.j);fixSel();if(scn==='after')aAuto=false}finally{busy--}
    if(at()!==was)runUndoOff();// (v202) another house, design or system came up with it
    document.body.dataset.scn=scn;persistUI();return {did,label:e.label,scenario:scn,moved}}
  // one step, by name: everything fn changes (a part dropped from the tray can touch several settings and render more than once) lands as a
  // single undo step called label, never merged into the step before or after it
  function named(label,fn){commit();busy++;try{fn&&fn()}finally{busy--}pend=String(label||'Change');try{commit()}finally{pend='';lastSig=''}}
  // run fn (a render) with history paused, then take the result as the new starting point
  function quiet(fn){busy++;try{fn&&fn()}finally{busy--}rebase();store(keyOf(scn),json());if(scn==='before')prewarm();emit('history',{did:'settle'})}
  function setScenario(name){name=name==='after'?'after':'before';if(name===scn)return false;commit();let ok=false;busy++;try{ok=swapRaw(name);if(ok)fixSel()}finally{busy--}
    if(!ok)return false;document.body.dataset.scn=scn;persistUI();rebase();runUndoOff();emit('scenario',scn);return true}
  // the findings in the house as found, from either scenario: presenting After steps through what it fixes. Read by loading BEFORE into S
  // for a moment (as deriveAfter does), once per version of BEFORE
  // (with them, every duct that was in trouble there, its own finding or not: in a tight attic the crowded ducts share one)
  // (and each duct's size there, the returns' size and count, and what each room got: what Our Design changed, in its caption)
  let ib={j:'',v:{issues:[],ducts:[],size:{},ret:null,q:{}}};
  const readBefore=()=>{const F=ductFlows(false);return {issues:issues().map(x=>({...x})),ducts:[...ductPieces().map(pc=>pc.id),'ret'].filter(id=>ductBad(id)||ductTight(id)),
    size:Object.fromEntries(ductPieces().map(pc=>[pc.id,pc.size])),ret:{d:retSize(),n:S.bRet|0,chase:chaseOn()?S.bChase:''},filt:S.bFilter+':'+S.bFiltD,q:{...F.q},pin:plenInside()}};
  function beforeInfo(){if(scn==='before')return readBefore();const j=other&&other.name==='before'?other.j:null;if(!j)return {issues:[],ducts:[],size:{},ret:null,q:{}};if(ib.j===j)return ib.v;
    const keep=json();let v={issues:[],ducts:[],size:{},ret:null,q:{}};busy++;try{load(j);v=readBefore()}catch(e){}finally{load(keep);busy--}ib={j,v};return v}
  const issuesBefore=()=>beforeInfo().issues;
  // start AFTER over from the house as found (undoable)
  function resetAfter(){commit();const bj=scn==='before'?json():other&&other.name==='before'?other.j:null;if(!bj)return false;const prev=scn==='after'?json():other&&other.name==='after'?other.j:null,aj=deriveAfter(bj);
    if(prev){undo.push({scn:'after',j:prev,label:'Start Our Design over'});if(undo.length>MAX)undo.shift();redo.length=0}
    if(scn==='after'){busy++;try{load(aj);fixSel()}finally{busy--}store(K_AFTER,aj)}else{other={name:'after',j:aj};store(K_AFTER,aj)}aAuto=true;aFrom=hashJ(bj);persistUI();emit('history',{did:'reset'});return true}
  /* (v194) the whole job, for Send and Open (and Put back): both scenarios as they stand, whichever is on screen, and whether Our Design
     still follows Your System. A house from outside (a file, or the one kept for Put back) goes through loadSaved, as a save does, and
     comes back as the house it would open as, or null; S is left exactly as it was */
  function jobGet(){commit();const cur=json();return {before:scn==='before'?cur:other&&other.name==='before'?other.j:cur,after:scn==='after'?cur:other&&other.name==='after'?other.j:null,auto:aAuto,from:aFrom}}
  function checkHouse(o){if(!isObj(o))return null;const keep=json();let out=null;busy++;try{loadSaved(o);houseIds();out=json()}catch(e){out=null}finally{for(const k of Object.keys(S))delete S[k];load(keep);busy--}return out}
  /* a job put on screen in place of this one: both scenarios stored first (if storage says no, everything is put back as it was and the
     error goes to the caller), then Your System on screen. History starts over: undo can't reach into another job */
  function jobPut(bj,aj,auto,from){const ks=['runout-check',K_AFTER,K_UI],old=ks.map(k=>{try{return localStorage.getItem(k)}catch(e){return null}});
    try{localStorage.setItem('runout-check',bj);if(aj)localStorage.setItem(K_AFTER,aj);else localStorage.removeItem(K_AFTER)}
    catch(e){ks.forEach((k,i)=>{try{if(old[i]==null)localStorage.removeItem(k);else localStorage.setItem(k,old[i])}catch(e2){}});throw e}
    clearTimeout(warmT);warm={from:'',j:''};ib={j:'',v:{issues:[],ducts:[],size:{},ret:null,q:{}}};
    busy++;try{for(const k of Object.keys(S))delete S[k];load(bj);scn='before';other=aj?{name:'after',j:aj}:null;aAuto=aj?!!auto:true;aFrom=aj?String(from||''):'';undo.length=0;redo.length=0;pend='';fixSel()}finally{busy--}runUndoOff();
    document.body.dataset.scn=scn;rebase();persistUI();prewarm();emit('scenario',scn);emit('history',{did:'reset'})}
  /* (v198) Add what's new: Your System (on screen; the caller has switched to it) becomes bj, a house already checked, as one undo step
     called label. History is kept, so the top bar's Undo takes it back. Returns true when the house changed (an undo step was made) */
  function jobMerge(bj,label){if(scn!=='before')return false;runUndoOff();commit();const was=json();named(label,()=>{load(bj);fixSel()});return json()!==was}
  // the job's name lives in the house record, in both scenarios; Your System's is the one that counts
  function jobName(){if(scn==='before')return S.jobName||'';try{return other&&other.name==='before'?JSON.parse(other.j).jobName||'':S.jobName||''}catch(e){return S.jobName||''}}
  function setJobName(v){v=jobNameClean(v);if(v===jobName()&&v===(S.jobName||''))return false;
    named('Job name',()=>{S.jobName=v;if(other){try{const o=JSON.parse(other.j);o.jobName=v;other.j=JSON.stringify(o);store(keyOf(other.name),other.j)}catch(e){}}});return true}
  // (v199) the house's own fields (the call card, and the job name with it): Your System's are the ones that count; a change lands in both
  // scenarios as one undo step
  // (v202) the option sheet that counts is Your System's, for the system on screen; Our Design's own copy can be out of date
  let ho={j:'',o:null};
  houseOpt=()=>{if(scn==='before')return S.bOpt;const j=other&&other.name==='before'?other.j:'';if(!j)return null;
    try{if(ho.j!==j)ho={j,o:JSON.parse(j)};const u=ho.o.bUid===S.bUid?ho.o:(ho.o.units||[]).find(x=>x&&x.bUid===S.bUid);return u?u.bOpt:null}catch(e){return null}}
  function houseGet(k){if(scn==='before')return S[k];try{return other&&other.name==='before'?JSON.parse(other.j)[k]:S[k]}catch(e){return S[k]}}
  function houseSet(label,patch){const ks=Object.keys(patch);if(ks.every(k=>houseGet(k)===patch[k]&&S[k]===patch[k]))return false;
    named(label,()=>{Object.assign(S,patch);if(other){try{const o=JSON.parse(other.j);Object.assign(o,patch);other.j=JSON.stringify(o);store(keyOf(other.name),other.j)}catch(e){}}});return true}
  function init(){let ui={};try{ui=JSON.parse(localStorage.getItem(K_UI)||'{}')||{}}catch(e){ui={}}
    let aj=null;try{const raw=localStorage.getItem(K_AFTER);if(raw){const sv=JSON.parse(raw);if(isObj(sv)){const keep=json();busy++;try{loadSaved(sv);aj=json()}finally{load(keep);busy--}}}}catch(e){aj=null}
    if(aj){other={name:'after',j:aj};if(ui.dv===DV){aAuto=!!ui.auto;aFrom=String(ui.from||'')}else{aAuto=true;aFrom=''}}
    if(ui.scn==='after'&&aj){const bj=json();if(aAuto&&aFrom!==hashJ(bj)){try{aj=deriveAfter(bj);aFrom=hashJ(bj);store(K_AFTER,aj)}catch(e){}}other={name:'before',j:bj};scn='after';busy++;try{load(aj)}finally{busy--}}
    document.body.dataset.scn=scn;rebase();fcheck=checkFormulas();persistUI();if(scn==='before')prewarm();return api}
  const api={
    get state(){return S},get scenario(){return scn},get mode(){return SHOW?'client':'tech'},
    get canUndo(){return undo.length>0},get canRedo(){return redo.length>0},
    get undoLabel(){return undo.length?undo[undo.length-1].label:''},get redoLabel(){return redo.length?redo[redo.length-1].label:''},
    history:()=>({undo:undo.map(e=>({scenario:e.scn,label:e.label})),redo:redo.map(e=>({scenario:e.scn,label:e.label}))}),
    hasAfter:()=>scn==='after'||!!(other&&other.name==='after'),
    // true while Our Design still follows Your System (rebuilt on every switch), false once it's been changed by hand
    get designFollows(){return aAuto},
    snapshot:json,commit,quiet,setScenario,resetAfter,init,issuesBefore,beforeInfo,jobGet,checkHouse,jobPut,jobMerge,jobName,setJobName,houseGet,houseSet,
    undo:()=>step(undo,redo,'undo'),redo:()=>step(redo,undo,'redo'),
    on:(ev,f)=>{if(!subs.has(ev))subs.set(ev,[]);subs.get(ev).push(f);return ()=>{const a=subs.get(ev),i=a.indexOf(f);if(i>=0)a.splice(i,1)}},
    get formulaCheck(){return fcheck},formulas:FORMULAS,checkFormulas,formulaCases,named,
    // the airflow run: true sets the air moving through every duct on the drawing (a view, not a change to the house: never saved or undone)
    get isSimulating(){return sim},set isSimulating(v){v=!!v;if(v===sim)return;sim=v;emit('sim',v)},
    // a finger on the glass (see above): set at pointerdown, cleared at the lift, and the deferred save is made as it clears
    get isDragging(){return dragging},set isDragging(v){v=!!v;if(v===dragging)return;dragging=v;emit('drag',v);if(!v&&savePend){savePend=false;save()}},
    saveLater(){savePend=true}};
  return Object.freeze(api)})();

