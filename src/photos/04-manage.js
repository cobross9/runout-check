// ---- Manage photos: how full the store is, this house's by part, the earlier houses' by house (each with the day it goes)
function phManOpen(){if(!PH.on)return;PH.back=document.activeElement;PH.arm='';const m=$('phMan');m.hidden=false;phManPaint();phUsage();setTimeout(()=>{const b=m.querySelector('[data-phm="x"]');if(b)try{b.focus({preventScroll:true})}catch(e){}},30)}
function phManClose(){$('phMan').hidden=true;$('phMan').innerHTML='';PH.arm='';const b=PH.back;PH.back=null;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
// a group's Delete these (a second tap: Tap again: delete N)
function phDelG(id,n){const arm=PH.arm==='g:'+id;return `<button type="button" data-phm="delg" data-g="${esc(id)}" class="${arm?'arm':''}">${arm?`Tap again: delete ${n}`:'Delete these'}</button>`}
function phManPaint(){const m=$('phMan'),L=phLive(),h=S.hid||'',U=PH.usage,multi=(S.units||[]).length>1,pb=L.reduce((a,r)=>a+(r.b||0),0),used=U?+U.bytes||0:0,max=U?+U.maxBytes||0:0,pct=b=>max?Math.max(0,Math.min(100,b/max*100)):0,
    until=t=>new Date(t+PH_DAYS*864e5).toLocaleDateString([],{month:'short',day:'numeric'});
  PH.mg={};let html='';
  const mine=L.filter(r=>r.h===h);if(mine.length){const by=new Map();mine.forEach(r=>{const k=r.u+'|'+r.sel+'|'+r.sub;if(!by.has(k))by.set(k,[]);by.get(k).push(r)});let gi=0;
    html+=`<div class="phgrp"><h3>This house</h3>`;by.forEach((rs,k)=>{const r=rs[0],id='m:'+k,key='g:'+id;PH.mg[id]=rs.map(x=>x.id);
      html+=`<div class="phset"><div class="phsh"><span><b>${esc((multi||!phHas(r.u)?phSys(r.u)+' · ':'')+(selName(r.sel,r.sub)||'Photo'))}</b> · ${rs.length} · kept until ${esc(until(r.at))}</span>${phDelG(id,rs.length)}</div><div class="phstrip">${rs.map(x=>phThumb(x,esc(key),true)).join('')}</div></div>`});html+='</div>'}
  const old=new Map();L.filter(r=>r.h!==h).forEach(r=>{if(!old.has(r.h))old.set(r.h,[]);old.get(r.h).push(r)});
  const olds=[...old.values()].sort((a,b)=>b[b.length-1].at-a[a.length-1].at);
  if(olds.length){html+=`<div class="phgrp"><h3>Earlier houses</h3>`;olds.forEach(rs=>{const last=rs[rs.length-1],id='o:'+last.h,key='g:'+id;PH.mg[id]=rs.map(x=>x.id);
      html+=`<div class="phset"><div class="phsh"><span><b>${esc(new Date(last.at).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</b> · ${rs.length} photo${rs.length>1?'s':''} · kept until ${esc(until(rs[0].at))}</span>${phDelG(id,rs.length)}</div><div class="phstrip">${rs.map(x=>phThumb(x,esc(key),true)).join('')}</div></div>`});html+='</div>'}
  if(L.length){const arm=PH.arm==='all';html+=`<div class="phall"><button type="button" data-phm="all" class="${arm?'arm':''}">${arm?`Tap again: delete all ${L.length.toLocaleString()} photo${L.length>1?'s':''} for good`:'Delete all photos'}</button></div>`}
  if(!L.length)html+='<p class="note" style="margin-top:18px">No photos yet. Add one in a part\'s row (the capacitor, the contactor, anything the customer should see): it shows on their screens with that part.</p>';
  m.innerHTML=`<div class="phmhd"><h2>Photos</h2><button type="button" data-phm="x" aria-label="Close">✕</button></div><div class="phmb"><div class="phmeter">`
    +(U&&max?`<div class="phbar" role="img" aria-label="${esc(`Storage: photos ${phMB(pb)}, other files ${phMB(Math.max(0,used-pb))}, ${phMB(Math.max(0,max-used))} free`)}"><i class="ph" style="width:${pct(pb).toFixed(2)}%"></i><i class="ot" style="width:${pct(Math.max(0,used-pb)).toFixed(2)}%"></i></div>`:'')
    +`<p><b>${L.length.toLocaleString()} of ${PH_MAX.toLocaleString()} photos</b> · ${phMB(pb)}</p>`
    +(U&&max?`<p class="note">Storage: ${phMB(used)} of ${phMB(max)} used${used-pb>1048576?`, ${phMB(used-pb)} of it your manuals`:''}.</p>`:'')
    +`<p class="note">Each photo is kept ${PH_DAYS} days, then deleted on its own. Past ${PH_MAX.toLocaleString()}, or if the store runs short of room, the oldest go first.</p></div>${html}</div>`}
// ---- taps, picks and keys
const phRefocus=sel=>{const b=document.querySelector(sel);if(b)try{b.focus({preventScroll:true})}catch(e){}};
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;
  const dx=t.closest('[data-phdel]');if(dx){const id=dx.dataset.phdel,r=PH.L.find(x=>x.id===id),inMan=!!dx.closest('#phMan'),had=document.activeElement===dx;if(!r)return;
    if(PH.arm==='x:'+id){PH.arm='';phDrop(r);phRedraw()}else{phArm('x:'+id,phRedraw);if(had)phRefocus((inMan?'#phMan ':'#bPanel ')+'[data-phdel="'+id+'"]')}return}
  const o=t.closest('[data-phopen]');if(o){const k=o.dataset.phset||'';let ids;if(k.startsWith('g:'))ids=(PH.mg[k.slice(2)]||[]).slice();else{const [a,b]=phKey(k);ids=phFor(a,b).map(r=>r.id)}phOpen(ids,ids.indexOf(o.dataset.phopen));return}
  if(t.closest('[data-phman]')){phManOpen();return}
  const m=t.closest('[data-phm]');if(m){if(m.dataset.phm==='x'){phManClose();return}
    if(m.dataset.phm==='delg'){const id=m.dataset.g,key='g:'+id;if(PH.arm===key){PH.arm='';(PH.mg[id]||[]).map(i=>PH.L.find(r=>r.id===i)).filter(Boolean).forEach(phDrop);phRedraw()}else{phArm(key,phManPaint);phRefocus('#phMan [data-phm="delg"][data-g="'+id.replace(/["\\]/g,'')+'"]')}}
    else if(m.dataset.phm==='all'){if(PH.arm==='all'){PH.arm='';phLive().forEach(phDrop);phRedraw()}else{phArm('all',phManPaint);phRefocus('#phMan [data-phm="all"]')}}return}
  const v=t.closest('[data-phv]');if(v)phViewAct(v.dataset.phv)});
const phPick=e=>{const t=e.target;if(e._ph||!t||!t.matches||!t.matches('input[data-phadd]'))return;e._ph=1;const [a,b]=phKey(t.dataset.phadd),f=[...(t.files||[])];t.value='';if(f.length)phAdd(f,a,b)};
document.addEventListener('change',phPick);
// the camera can take a while, and a redraw in the meantime can take the picker's input out of the page, when its change never reaches the
// document: so, once tapped, the input hears it itself too (the first to hear it marks it, so a photo is never added twice)
document.addEventListener('click',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-phadd]')&&!t._phL){t._phL=1;t.addEventListener('change',phPick)}},true);
// while a photo or Manage photos is up, the keys are theirs: Escape closes, the arrows go through the photos, and the app's own shortcuts
// (⌘Z and the rest) don't reach the house underneath; Tab, Enter and Space still work the buttons
document.addEventListener('keydown',e=>{if(!$('phView').hidden){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();phClose()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();phViewAct(e.key==='ArrowRight'?'next':'prev')}else if(e.key!=='Tab')e.stopImmediatePropagation();return}
  if(!$('phMan').hidden){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();phManClose()}else if(e.key!=='Tab')e.stopImmediatePropagation()}},true);
document.addEventListener('error',e=>{const i=e.target;if(i&&i.tagName==='IMG'&&i.closest&&i.closest('.phth,.phvimg'))i.classList.add('phx')},true);
{let x0=null;const v=$('phView');v.addEventListener('pointerdown',e=>{x0=e.target.closest&&e.target.closest('.phvimg')&&!e.target.closest('button')?e.clientX:null},{passive:true});
  v.addEventListener('pointerup',e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>50)phViewAct(dx<0?'next':'prev')},{passive:true})}
setTimeout(phStart,0);
if(window.__rc)window.__rc.ph={st:PH,phFor,sweep:phSweep,delPump:phDelPump};
