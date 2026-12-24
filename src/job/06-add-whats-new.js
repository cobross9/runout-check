/* ---- the plan: what Add what's new would do, from the file (P) and the device as it stands now. Changes nothing ---- */
function awPlan(P){const D=JSON.parse(AppCore.jobGet().before),F=JSON.parse(P.bj),B=awBaseGet(P.hid),hid=P.hid;
  const older=!!(B&&B.made&&P.made&&new Date(P.made)<new Date(B.made));
  const DU=awUnits(D),FU=awUnits(F),BU=B?awUnits(B.H):[],bu=id=>BU.find(u=>u.bUid===id)||null;
  const take=[],diff=[],cnt={rd:0,sc:0,x:0,codes:0,ductOut:0,sys:0,sysFull:0,ph:0,tags:0};
  const decide=(id,key,d,f,b,hasB,cls,st,cat,where)=>{if(awEq(d,f))return;if(key.startsWith('bNote:')&&awN(d)!=null&&awN(f)!=null&&String(d).split(' · ').includes(String(f)))return;// a note already kept here with this one joined in
    const lineDef=key.startsWith('bNote:')?'both':cls==='D'?'dev':'file',add=()=>{take.push({id,key,v:f});cnt[cat]=(cnt[cat]||0)+1};
    const list=def=>diff.push({k:id+'|'+key,id,key,where,label:awLabel(key),d,f,def,cat});
    if(older){list('dev');return}
    if(hasB){if(awEq(f,b))return;if(awEq(d,b)){add();return}list(lineDef);return}
    if(awEq(d,st)){add();return}if(awEq(f,st))return;list(lineDef)};
  DU.forEach((du,i)=>{const fu=FU.find(u=>u.bUid===du.bUid);if(!fu)return;const b=bu(du.bUid),dM=awItems(du),fM=awItems(fu),bM=b?awItems(b):null,ducts=awDucts(du),where=DU.length>1?awSysName(du,i):'';
    const keys=new Set([...dM.keys(),...fM.keys()]);
    keys.forEach(key=>{const di=dM.get(key),fi=fM.get(key),meta=di||fi,mk=key.slice(0,key.indexOf(':'));
      if(AW_MAPS.includes(mk)&&awDuctKey(key.slice(mk.length+1))&&!ducts.has(key.slice(mk.length+1))){if(fi&&awN(fi.v)!=null&&!awEq(di&&di.v,fi.v))cnt.ductOut++;return}
      const bi=bM?bM.get(key):null;decide(du.bUid,key,di?di.v:null,fi?fi.v:null,bi?bi.v:null,!!b,meta.cls,meta.st,meta.cat,where)});
    // fault codes: the file's new ones are added; none is removed
    const dc=isObj(du.bCodes)?du.bCodes:{},fc=isObj(fu.bCodes)?fu.bCodes:{},bc=b&&isObj(b.bCodes)?b.bCodes:null,ck=x=>[x.c,x.p,x.m,x.d].join('|');
    Object.keys(fc).forEach(p=>{const have=new Set((Array.isArray(dc[p])?dc[p]:[]).map(ck)),was=new Set(bc&&Array.isArray(bc[p])?bc[p].map(ck):[]),nw=(Array.isArray(fc[p])?fc[p]:[]).filter(x=>!have.has(ck(x))&&!was.has(ck(x)));
      if(nw.length){take.push({id:du.bUid,key:'codes:'+p,v:nw});cnt.codes+=nw.length}})});
  // the house's own: the Runout screen's single duct (gathered) and the job name (this device's)
  const hM=new Map(AW_HOUSE.map(k=>['h:'+k,{cls:'G',cat:'x'}]).concat([['h:jobName',{cls:'D',cat:'x'}]],CALL_K.map(k=>['h:'+k,{cls:'D',cat:'x'}])));
  hM.forEach((m,key)=>{const k=key.slice(2);decide('',key,D[k],F[k],B?B.H[k]:null,!!B,m.cls,S_INIT[k],m.cat,'')});
  // systems the file has and this device doesn't
  const newU=[];FU.forEach((fu,i)=>{if(DU.some(u=>u.bUid===fu.bUid))return;if(DU.length+newU.length>=AW_MAXU){cnt.sysFull++;return}newU.push({u:fu,name:awSysName(fu,i)})});cnt.sys=newU.length;
  // photos: new ones by id; a tag changed in the file, three ways
  const nw=P.photos.filter(p=>!P.have.has(p.id));cnt.ph=nw.length;const tagTake=[];
  P.photos.filter(p=>p.k==='job'&&P.have.has(p.id)).forEach(p=>{const r=JP.L.find(x=>x.id===p.id);if(!r)return;const tg=x=>[x.u,x.sel,x.sub],d=tg(r),f=tg(p),bt=B&&Array.isArray(B.tags[p.id])?B.tags[p.id].slice(0,3):null;
    if(awEq(d,f))return;const one={k:'ph|'+p.id,id:p.id,key:'p:'+p.id,where:jobDay(p.at),label:'Photo tag',d:{u:r.u,sel:r.sel,sub:r.sub,tn:r.tn},f:{u:p.u,sel:p.sel,sub:p.sub,tn:p.tn},def:'file',cat:'tags'};
    if(older){diff.push({...one,def:'dev'});return}if(bt){if(awEq(f,bt))return;if(awEq(d,bt)){tagTake.push(one.f&&{id:p.id,...one.f});cnt.tags++;return}diff.push(one);return}
    if(!r.sel){tagTake.push({id:p.id,...one.f});cnt.tags++;return}if(!p.sel)return;diff.push(one)});
  const design=AppCore.hasAfter()&&!AppCore.designFollows;
  return {hid,older,base:!!B,baseMade:B?B.made:'',take,diff,newU,tagTake,cnt,design,devJ:JSON.stringify(D),
    nothing:!take.length&&!diff.length&&!newU.length&&!nw.length&&!tagTake.length}}
/* how a photo's tag reads */
function awTagSay(t){if(!t||!t.sel)return 'untagged';let s=t.tn||t.sel;if(S.units&&S.units.length>1){const i=S.units.findIndex((u,j)=>(j===S.unitIx?S.bUid:u.bUid)===t.u);if(i>=0)s=unitName(i)+' · '+s}return s}
const awLineSay=(L,side)=>L.key.startsWith('p:')?awTagSay(side):awSay(L.key,side);
/* ---- apply: the device's record with the plan put in, and the picks on the list ---- */
function awMerged(M,picks){const D=JSON.parse(M.devJ),U=awUnits(D),find=id=>U.find(u=>u.bUid===id),noteJoin=(a,b)=>[awN(a),awN(b)].filter(x=>x!=null).join(' · ');
  const put=(id,key,v)=>{if(key.startsWith('h:')){D[key.slice(2)]=awClone(v);return}const u=find(id);if(!u)return;
    if(key.startsWith('codes:')){const p=key.slice(6),L={...(isObj(u.bCodes)?u.bCodes:{})};L[p]=(Array.isArray(L[p])?L[p]:[]).concat(awClone(v)).slice(0,12);u.bCodes=L;return}awSet(u,key,v)};
  M.take.forEach(t=>put(t.id,t.key,t.v));
  M.diff.forEach(L=>{if(L.key.startsWith('p:'))return;const p=picks[L.k]||L.def;if(p==='file')put(L.id,L.key,L.f);else if(p==='both')put(L.id,L.key,noteJoin(L.d,L.f))});
  M.newU.forEach(n=>U.push(awClone(n.u)));
  const ix=Math.max(0,Math.min(U.length-1,D.unitIx|0));UNITKEYS.forEach(k=>{if(k in U[ix])D[k]=awClone(U[ix][k])});D.units=U;D.unitIx=ix;return D}
function awTagPicks(M,picks){return M.tagTake.concat(M.diff.filter(L=>L.key.startsWith('p:')&&(picks[L.k]||L.def)==='file').map(L=>({id:L.id,...L.f})))}
async function awTagPut(L){const R=L.map(t=>{const r=JP.L.find(q=>q.id===t.id);return r?{r,o:{...r,u:t.u,sel:t.sel,sub:t.sub,tn:t.tn}}:null}).filter(Boolean);if(!R.length)return;
  await jpTx(['p'],'readwrite',s=>{R.forEach(x=>s.p.put(x.o))});R.forEach(x=>Object.assign(x.r,{u:x.o.u,sel:x.o.sel,sub:x.o.sub,tn:x.o.tn}))}
/* the plan's list keys: the list shown must be the list applied */
const awSig=M=>M.diff.map(L=>L.k+'='+awK(L.d)+'/'+awK(L.f)).join('|')+'#'+M.take.length+'#'+M.newU.length;
async function jobAddNew(){const P=JV.P;if(!P||JV.busy||P.hid!==S.hid)return;JV.busy=true;JV.err='';JV.msg='';jobPaint();
  if(AppCore.scenario==='after'&&AppCore.setScenario('before')){AppCore.quiet(()=>{});syncCore()}
  let M;try{M=awPlan(P)}catch(e){JV.busy=false;JV.err='The file couldn’t be compared with this job. Nothing was changed.';jobPaint();return}
  if(JV.M&&awSig(M)!==awSig(JV.M)){JV.M=M;JV.sub='';JV.busy=false;JV.msg='The job on this device changed since the summary was made. Here is the summary again.';jobPaint();return}
  JV.M=M;if(M.nothing){JV.busy=false;JV.msg='Nothing new in this file. Nothing changed.';jobPaint();return}
  const picks=JV.picks||{},cur=AppCore.jobGet(),tags=awTagPicks(M,picks),tagPrev=tags.map(t=>{const r=JP.L.find(x=>x.id===t.id);return r?{id:r.id,u:r.u,sel:r.sel,sub:r.sub,tn:r.tn}:null}).filter(Boolean);
  let mj=null;try{mj=AppCore.checkHouse(awMerged(M,picks))}catch(e){mj=null}
  if(!mj||JSON.parse(mj).hid!==P.hid){JV.busy=false;JV.err='The job couldn’t be put together. Nothing was changed.';jobPaint();return}
  const baseWas=awBaseRaw(P.hid),hWas=JP.H[P.hid]?{...JP.H[P.hid],ids:[...(JP.H[P.hid].ids||[])]}:null;clearTimeout(JP.labT);await jpLabSave();
  let added=[];try{added=await jobPhotosIn(P.photos.filter(p=>!P.have.has(p.id)))}catch(e){JV.busy=false;JV.err=JOB_FULL;jobPaint();return}
  try{await awTagPut(tags)}catch(e){await jobPhotosOut(added);try{await awTagPut(tagPrev)}catch(e2){}JV.busy=false;JV.err=JOB_FULL;jobPaint();return}
  let step=false;try{step=AppCore.jobMerge(jobBrand(mj),AW_LABEL)}catch(e){await jobPhotosOut(added);try{await awTagPut(tagPrev)}catch(e2){}JV.busy=false;JV.err=JOB_FULL;jobPaint();return}
  if(step){AW_HIST.u.push({h:P.hid,raw:baseWas});if(AW_HIST.u.length>50)AW_HIST.u.shift();AW_HIST.r.length=0}
  const kept=awBasePut(P.hid,P);await jpMarkOpened(P.hid,P.photos.map(p=>p.id));
  tick();AppCore.quiet(render);syncCore();if(AMV)ampPaint(true);
  JV.undo={hid:P.hid,step,post:AppCore.snapshot(),depth:AppCore.history().undo.length,added,tagPrev,baseWas,hWas,was:cur.before};
  const c=M.cnt,picked=M.diff.length,bits=[];if(c.rd)bits.push(jobPl(c.rd,'reading'));if(c.sc)bits.push(jobPl(c.sc,'scan'));if(c.sys)bits.push(jobPl(c.sys,'system'));if(added.length)bits.push(jobPl(added.length,'photo'));
  if(c.x+c.codes+c.tags)bits.push(jobPl(c.x+c.codes+c.tags,'other detail'));
  JV.P=null;JV.M=null;JV.picks=null;JV.mode='done';
  JV.msg=`Added what’s new to ${jobLabelJ(AppCore.jobGet().before)}`+(bits.length?': '+bits.join(', ')+'.':'.')+(picked?` ${jobPl(picked,'difference')} settled as you picked.`:'')
    +(kept?'':' This device couldn’t keep a copy of the file, so next time every difference will be listed.')+' Your drawing, Our Design and the option sheet weren’t touched.';
  JV.busy=false;jobPaint()}
/* the panel's undo: while nothing else has changed since */
const awCanUndo=()=>{const U=JV.undo;if(!U||U.hid!==S.hid||!AppCore||AppCore.scenario!=='before')return false;if(AppCore.snapshot()!==U.post)return false;
  return U.step?AppCore.history().undo.length===U.depth&&AppCore.undoLabel===AW_LABEL:true};
async function jobAddUndo(){const U=JV.undo;if(!U||JV.busy)return;if(!awCanUndo()){JV.undo=null;JV.err='Something changed since, so Undo Add what’s new isn’t possible now. The top bar’s Undo still steps back.';jobPaint();return}
  JV.busy=true;JV.err='';JV.msg='';jobPaint();
  if(U.step){const r=AppCore.undo();if(r){tick();AppCore.quiet(render);syncCore();if(r.label===AW_LABEL)awHistStep(-1)}}else awBaseSet(U.hid,U.baseWas);
  await jobPhotosOut(U.added);try{await awTagPut(U.tagPrev)}catch(e){}
  if(U.hWas)await jpHPut(U.hid,U.hWas);else if(JP.H[U.hid])await jpHPut(U.hid,{sent:null,op:0,ids:[]});
  render();if(AMV)ampPaint(true);JV.undo=null;JV.mode='done';JV.msg=`Took back Add what’s new: the job is as it was`+(U.added.length?`, the ${jobPl(U.added.length,'photo')} it added ${U.added.length===1?'is':'are'} gone`:'')+(U.tagPrev.length?`, and the tags it changed are back`:'')+'.';JV.busy=false;jobPaint()}
/* the panel's pieces: the summary with its button, the list of differences, and the undo */
function awSumBox(){const P=JV.P;if(!JV.M){try{JV.M=awPlan(P)}catch(e){return `<p class="jobmsg bad">The file couldn’t be compared with this job.</p>`}}
  const M=JV.M,{L,N}=awSummary(M),n=M.diff.length,dis=JV.busy?' disabled':'';
  let h=`<div class="phmeter"><p class="awhd"><b>${AW_LABEL}</b>${M.nothing?'':L.length?' will bring in:':': nothing new to bring in, only differences.'}</p>`;
  if(M.nothing)h+=`<p class="note">Nothing new in this file. Everything in it is already on this device.</p>`;
  else{h+=(L.length?`<ul class="jobsum">${L.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'')+`<p class="awhd">Kept as it is on this device:</p><ul class="jobsum"><li>The drawing, Our Design and the option sheet</li><li>Everything done here that isn’t in the file</li></ul>`;
    if(n)h+=`<p class="note awdif">${n===1?'1 thing differs':n+' things differ'} between this device and the file. Check ${n===1?'it':'them'} first.</p>`}
  h+=N.map(t=>`<p class="note">${esc(t)}</p>`).join('')+`</div>`;
  if(!M.nothing)h+=n?`<button type="button" class="cta" data-job="awlist"${dis}>Check ${jobPl(n,'difference')}</button>`:`<button type="button" class="cta" data-job="addnew"${dis}>${AW_LABEL}</button>`;
  return h}
function awListBox(M,say){const P=JV.picks||(JV.picks={}),dis=JV.busy?' disabled':'';
  let h=`<div class="phmeter"><p class="awhd"><b>${jobPl(M.diff.length,'difference')}</b> · tap a value to pick it</p>`;
  M.diff.forEach((L,i)=>{const p=P[L.k]||L.def,d=awLineSay(L,L.d),f=awLineSay(L,L.f),both=L.key.startsWith('bNote:');
    const btn=(w,t,v)=>`<button type="button" data-awp="${i}:${w}" aria-pressed="${p===w}"><span>${t}</span>${esc(v)}</button>`;
    h+=`<div class="awrow"><p><b>${esc(L.label)}</b>${L.where?` <i>· ${esc(L.where)}</i>`:''}</p><div class="awch" role="group" aria-label="${esc(L.label)}">${btn('dev','This device',d)}${btn('file','The file',f)}${both?btn('both','Both',[awN(L.d),awN(L.f)].filter(x=>x!=null).join(' · ')):''}</div></div>`});
  return h+`</div>`+say+`<button type="button" class="cta" data-job="addnew"${dis}>${AW_LABEL} with these picks</button><div class="jobrow"><button type="button" class="cta jobsec" data-job="awback"${dis}>Back</button></div>`}
function awUndoBox(){if(!awCanUndo())return '';const U=JV.undo;
  return `<div class="phmeter"><p>Undo takes back ${AW_LABEL}: the job as it was${U.added.length?`, and the ${jobPl(U.added.length,'photo')} it added`:''}${U.tagPrev.length?`, and the tags it changed`:''}. It stays here until anything else changes.</p><button type="button" class="cta jobsec" data-job="awundo"${JV.busy?' disabled':''}>Undo ${AW_LABEL}</button></div>`}
/* the summary, in plain words */
function awSummary(M){const c=M.cnt,L=[];
  if(c.rd)L.push(`${jobPl(c.rd,'reading')} added or updated`);if(c.sc)L.push(`${jobPl(c.sc,'scanned card')} (model and serial) added or updated`);
  if(c.x+c.codes)L.push(`${jobPl(c.x+c.codes,'other detail')} (statuses, notes, fault codes, equipment)`);if(c.tags)L.push(`${jobPl(c.tags,'photo tag')} updated`);
  const ns=c.sys?`${jobPl(c.sys,'system')} (${M.newU.map(n=>n.name).join(', ')})`:'',np=c.ph?jobPl(c.ph,'photo'):'';
  if(ns||np)L.push(`${[np,ns].filter(Boolean).join(' and ')} that ${c.sys+c.ph===1?'is':'are'} not on this device will be added`);
  const N=[];if(c.ductOut&&!M.nothing)N.push(`${jobPl(c.ductOut,'status')} for ducts this device doesn’t have will be left out.`);
  if(c.sysFull)N.push(`${jobPl(c.sysFull,'system')} will be left out: a house holds ${AW_MAXU} systems at most.`);
  if(c.sys&&M.design)N.push(`Our Design was changed by hand, so it stays as it is. The new ${c.sys===1?'system isn’t':'systems aren’t'} in it.`);
  if(M.older)N.push(`This file is older than the one brought in ${jobDay(M.baseMade)}. Its values may be out of date, so every difference keeps this device’s value unless you pick the file’s.`);
  else if(!M.base)N.push('This device has no copy of an earlier file for this house, so everything that differs is listed.');
  return {L,N}}
