/* ---- Job photos: this house's photos (the untagged first, then by system and part, then the nameplates), and every other house that
   still has photos, to delete. A tap on a photo picks it: its tag (the same chips), Open it, Delete (two taps) ---- */
function jpOpen(from,id){JP.from=from||'';JP.sel=id||'';JP.arm='';JP.msg='';JP.amsg='';JP.view=null;JP.more=false;jpAutoTake();const v=$('jpView');if(v.hidden){JP.back=document.activeElement;v.hidden=false}JP.open=true;jpEst(true);jpPaint();
  setTimeout(()=>{const b=v.querySelector('[data-jpv="x"]');if(b)try{b.focus({preventScroll:true})}catch(e){}},30)}
function jpClose(){JP.open=false;JP.view=null;JP.sel='';JP.arm='';const v=$('jpView');v.hidden=true;v.innerHTML='';const b=JP.back;JP.back=null;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}if(LB.mode==='live'){jpCamUi();jpTagPaint()}}
const jpInst=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
function jpThumb(r,np){const on=JP.sel===r.id;return `<button type="button" class="phth jpth${on?' on':''}" data-jpsel="${r.id}" aria-pressed="${on}" aria-label="${esc((np?'Nameplate':r.sel?r.tn||'Photo':'Untagged photo')+', '+phDay(r.at))}">`
  +(np?`<img src="${lpSrc(r,false)}" alt="">`:`<img data-jpimg="${r.id}" alt="">`)+`</button>`}
function jpGroups(){const L=jpMine(),un=L.filter(r=>!r.sel),G=new Map(),multi=(S.units||[]).length>1;
  L.filter(r=>r.sel).forEach(r=>{const k=r.u+'|'+r.sel+'|'+r.sub;if(!G.has(k))G.set(k,{t:(multi?jpSysName(r.u)+' · ':'')+(r.tn||selName(r.sel,r.sub)||'A part'),L:[]});G.get(k).L.push(r)});
  return {un,G:[...G.values()],np:jpPlates()}}
function jpOthers(){const pbh=jpPbH(),hs=new Set(JP.L.map(r=>r.h).concat(LP.L.map(r=>r.h)));hs.delete(S.hid);
  return [...hs].map(h=>({h,...jpHouse(h),lab:JP.H[h]?JP.H[h].lab:'',pb:h===pbh,st:jpState(h)})).sort((a,b)=>b.a1-a.a1)}
/* (v197) a house in the clean-up list: sent or not, and when it goes on its own */
function jpOtherSay(o){const st=o.st,L=jpLast(st);
  if(o.pb)return {tag:'kept for Put back',c:'',more:' · not deleted while it waits in Put back'};
  if(st.k==='sent')return {tag:L.s.startsWith('Sent')?'sent '+phDay(L.t):'came in by Open '+phDay(L.t),c:' ok',more:st.off?` · deleted on its own ${phDay(st.off+JP_AWAY)}`:''};
  if(st.k==='part')return {tag:`${st.un} not sent`,c:' no',more:` · ${L.s.startsWith('Sent')?'sent':'came in by Open'} ${phDay(L.t)}, ${st.un} added after`};
  return {tag:'never sent',c:' no',more:''}}
const jpDays=(a,b)=>{const f=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric'});return f(a)===f(b)?f(a):f(a)+' – '+f(b)};
function jpPick(r,np){if(!r)return '';const arm=JP.arm==='p:'+r.id;
  return `<div class="phmeter jppick"><p><b>${np?'The nameplate':r.sel?esc((S.units.length>1?jpSysName(r.u)+' · ':'')+(r.tn||selName(r.sel,r.sub))):'Not tagged'}</b> · ${esc(phDay(r.at))} · ${r.w} × ${r.ht}</p>`
    +(np?'':`<p class="note">${r.sel?'Tap another part to change its tag.':'Tap a system and a part to tag it.'}</p>`+jpChips(JP.tsys||r.u||S.bUid,r.sel?r:null,JP.more,false))
    +`<div class="jobrow"><button type="button" class="cta jobsec" data-jpv="view">Open it</button><button type="button" class="cta lsdel${arm?' arm':''}" data-jpv="del">${arm?'Tap again to delete it for good':'Delete'}</button></div></div>`}
function jpPaint(){const v=$('jpView');if(v.hidden)return;if(JP.view){jpViewPaint();return}
  const {un,G,np}=jpGroups(),L=jpMine(),n=L.length+np.length,b=L.reduce((a,r)=>a+r.b,0)+np.reduce((a,r)=>a+lpBytes(r),0),all=JP.L.reduce((a,r)=>a+r.b,0)+LP.L.reduce((a,r)=>a+lpBytes(r),0);
  const selR=JP.L.find(r=>r.id===JP.sel&&r.h===S.hid),selN=!selR&&np.find(r=>r.id===JP.sel);
  const grp=(t,list,nplate)=>`<div class="jpgrp"><h3>${esc(t)} · ${list.length}</h3><div class="jpgrid">${list.map(r=>jpThumb(r,nplate)).join('')}</div>${list.some(r=>r.id===JP.sel)?jpPick(selR||selN,!!nplate):''}</div>`;
  let h=`<div class="phmeter"><p><b>${esc(jpLab()||'This job')}</b>: ${jobPl(n,'photo')} · ${jobMB(b)}</p>${n?`<p class="note${jpState(S.hid).k==='sent'?'':' jpbad'}">${esc(jpSentSay(jpState(S.hid)))}</p>`:''}<p class="note">Photos are for the call you’re on. A sent house’s photos are deleted on their own 7 days after it leaves the screen. Photos never sent stay until you delete them. All photos on this device: ${jobMB(all)}${JP.est?`. This app can use about ${jpGB(JP.est.free)} more`:''}.</p>`
    +(jpLow()?`<p class="note jpbad">${esc(jpLowLine())}</p>`:'')+(jpInst()?'':`<p class="note">This app is open in a browser tab. Photos are safer when the app is installed to the home screen.</p>`)+`</div>`;
  if(JP.amsg)h+=`<p class="jobmsg" role="status">${esc(JP.amsg)}</p>`;
  if(JP.msg)h+=`<p class="jobmsg" role="status">${esc(JP.msg)}</p>`;
  const B=jpBigL();if(B.length||JP.shr)h+=`<div class="phmeter">${JP.shr?`<p role="status">Shrinking ${JP.shr.i} of ${JP.shr.n}…</p>`:`<p><b>${jobPl(B.length,'photo')}</b> on this device ${B.length===1?'is':'are'} full size (${jobMB(B.reduce((a,r)=>a+r.b,0))}). New photos are kept as 2048 px copies.</p><button type="button" class="cta jobsec" data-jpv="shrink">Shrink to 2048 px copies</button>`}</div>`;// (v197)
  if(!n)h+=`<p class="note jpnone">No photos for this job yet. Open Scan and switch to Photo to take some.</p>`;
  if(un.length)h+=grp('Not tagged',un);G.forEach(g=>{h+=grp(g.t,g.L)});if(np.length)h+=grp('Nameplates',np,true);
  const O=jpOthers();if(O.length){h+=`<div class="jpgrp jpold"><h3>Other houses · ${O.length}</h3><p class="note">Photos of houses that aren’t on screen. A sent house’s photos go on their own 7 days after it left the screen. Photos never sent are deleted only when you tap Delete twice.</p>`
    +O.map(o=>{const arm=JP.arm==='h:'+o.h,t=jpOtherSay(o);return `<div class="jphouse"><div><b>${esc(o.lab||'An earlier house')} <span class="jpst${t.c}">${esc(t.tag)}</span></b><span class="note">${jobPl(o.n,'photo')} · ${jobMB(o.b)} · ${esc(jpDays(o.a0,o.a1))}${esc(t.more)}</span></div>${o.pb?'':`<button type="button" class="cta lsdel${arm?' arm':''}" data-jph="${esc(o.h)}">${arm?`Tap again: delete ${jobPl(o.n,'photo')}`:'Delete'}</button>`}</div>`}).join('')+`</div>`}
  v.innerHTML=`<div class="phmhd"><h2>Job photos</h2><button type="button" data-jpv="x" aria-label="Close">✕</button></div><div class="phmb">${h}</div>`;jpFill(v)}
/* one photo, big: its tag, when, its size in pixels; ‹ › through the list it was opened from */
function jpViewPaint(){const v=$('jpView'),V=JP.view;const ok=id=>JP.L.some(r=>r.id===id)||LP.L.some(r=>r.id===id);V.ids=V.ids.filter(ok);if(!V.ids.length){JP.view=null;jpPaint();return}V.i=Math.max(0,Math.min(V.i,V.ids.length-1));
  const id=V.ids[V.i],r=JP.L.find(x=>x.id===id),p=!r&&LP.L.find(x=>x.id===id),q=r||p,nm=p?'The nameplate':r.sel?(S.units.length>1?jpSysName(r.u)+' · ':'')+(r.tn||selName(r.sel,r.sub)):'Not tagged',n=V.ids.length,arm=JP.arm==='v:'+id;
  v.innerHTML=`<div class="phmhd"><h2>${esc(nm)}</h2><button type="button" data-jpv="back" aria-label="${JP.from==='part'?'Close':'Back to Job photos'}">✕</button></div><div class="jpbig">${p?`<img src="${lpSrc(p,true)}" alt="${esc(nm)}">`:`<img data-jpbig="${id}" alt="${esc(nm)}">`}`
    +(n>1?`<button type="button" class="phvnav prev" data-jpv="prev" aria-label="Previous photo"${V.i?'':' disabled'}>‹</button><button type="button" class="phvnav next" data-jpv="next" aria-label="Next photo"${V.i<n-1?'':' disabled'}>›</button>`:'')+`</div>`
    +`<div class="phmb jpvb"><p class="note">${esc(phDay(q.at))} · ${q.w|0} × ${(q.ht|0)}${n>1?` · ${V.i+1} of ${n}`:''}</p><div class="jobrow"><button type="button" class="cta jobsec" data-jpv="back">Back</button><button type="button" class="cta lsdel${arm?' arm':''}" data-jpv="vdel">${arm?'Tap again to delete it for good':'Delete'}</button></div></div>`;
  const im=v.querySelector('img[data-jpbig]');if(im)jpUrl(id,true).then(u=>{if(u&&im.isConnected)im.src=u})}
function jpArm(k){JP.arm=k;jpPaint();clearTimeout(JP.armT);JP.armT=setTimeout(()=>{if(JP.arm===k){JP.arm='';if(JP.open)jpPaint()}},4000)}
async function jpDel(ids){const j=ids.filter(id=>id[0]==='j'),l=ids.filter(id=>id[0]==='l');
  if(j.length){try{await jpTx(['p','b'],'readwrite',s=>{j.forEach(id=>{s.p.delete(id);s.b.delete(id)})})}catch(e){return false}const s=new Set(j);JP.L=JP.L.filter(r=>!s.has(r.id));j.forEach(jpUrlFree)}
  for(const id of l)await lpDel(id);
  const left=new Set(JP.L.map(r=>r.h).concat(LP.L.map(r=>r.h)));const gone=Object.keys(JP.H).filter(h=>!left.has(h));if(gone.length){try{await jpTx(['h'],'readwrite',s=>{gone.forEach(h=>s.h.delete(h))})}catch(e){}gone.forEach(h=>{delete JP.H[h];awBaseSet(h,null)})}// (v198) a house's photos all cleared: its saved copy of the last file goes too
  render();if(AMV)ampPaint(true);jpEst(true);return true}
if($('jpView')){
  $('jpView').addEventListener('click',async e=>{const v=$('jpView');
    const t=e.target.closest('[data-jpt]');if(t){const r=JP.L.find(x=>x.id===JP.sel);if(!r)return;const a=t.dataset.jpt;
      if(a==='more'){JP.more=true;jpPaint();return}if(a.startsWith('u:')){JP.tsys=a.slice(2);jpPaint();return}
      if(a.startsWith('p:')){const x=(JP.tl||[])[+a.slice(2)];if(!x)return;const su=JP.tsys||r.u||S.bUid,ok=await jpSetTag(r.id,su,x);JP.msg=ok?`Tagged: ${(S.units.length>1?jpSysName(su)+' · ':'')+x.n}.`:'The tag couldn’t be saved. Try again.';JP.sel='';JP.more=false;JP.tsys='';render();jpPaint()}return}
    const s=e.target.closest('[data-jpsel]');if(s){const id=s.dataset.jpsel;JP.sel=JP.sel===id?'':id;JP.arm='';JP.more=false;JP.msg='';JP.tsys='';jpPaint();return}
    const hb=e.target.closest('[data-jph]');if(hb){const h=hb.dataset.jph;if(h===jpPbH())return;if(JP.arm!=='h:'+h){jpArm('h:'+h);return}JP.arm='';const o=jpHouse(h),lab=JP.H[h]?JP.H[h].lab:'An earlier house';
      const ok=await jpDel(JP.L.filter(r=>r.h===h).map(r=>r.id).concat(LP.L.filter(r=>r.h===h).map(r=>r.id)));JP.msg=ok?`Deleted ${jobPl(o.n,'photo')} of ${lab}.`:'Those photos couldn’t be deleted. Try again.';jpPaint();return}
    const b=e.target.closest('[data-jpv]');if(!b||b.disabled)return;const a=b.dataset.jpv;
    if(a==='x'){jpClose();return}
    if(a==='shrink'){jpShrinkAll();return}
    if(a==='back'){if(JP.from==='part'){jpClose();return}JP.view=null;JP.arm='';jpPaint();return}// opened from a part's strip: back to the part
    if(a==='view'){const {un,G,np}=jpGroups(),grp=[un,...G.map(g=>g.L),np].find(L=>L.some(r=>r.id===JP.sel))||[];JP.view={ids:grp.map(r=>r.id),i:Math.max(0,grp.findIndex(r=>r.id===JP.sel))};JP.arm='';jpPaint();return}
    if(a==='prev'||a==='next'){if(JP.view){JP.view.i+=a==='prev'?-1:1;JP.arm='';jpPaint()}return}
    if(a==='del'||a==='vdel'){const id=a==='del'?JP.sel:JP.view&&JP.view.ids[JP.view.i];if(!id)return;const k=(a==='del'?'p:':'v:')+id;if(JP.arm!==k){jpArm(k);return}JP.arm='';
      const ok=await jpDel([id]);JP.msg=ok?'Photo deleted.':'The photo couldn’t be deleted. Try again.';if(a==='del')JP.sel='';jpPaint();return}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('jpView').hidden){e.preventDefault();e.stopImmediatePropagation();if(JP.view&&JP.from!=='part'){JP.view=null;jpPaint()}else jpClose()}},true);
  document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('[data-jpopen]');if(!s)return;const [sel,sub]=s.dataset.jpopen.split('|'),L=JP.L.filter(r=>r.h===S.hid&&r.u===S.bUid&&r.sel===sel&&r.sub===(sub||''));
    const i=L.findIndex(r=>r.id===s.dataset.jpid);jpOpen('part');JP.view={ids:L.map(r=>r.id),i:Math.max(0,i)};jpPaint()})}
