// ---- on screen: what changed is redrawn where it shows (the strip and its line, not the button, so a photo being picked isn't lost)
function phRedraw(){PH.ver++;
  document.querySelectorAll('[data-phbox]').forEach(el=>{const [a,b]=phKey(el.dataset.phbox),L=el.querySelector('.phlist');if(L)L.innerHTML=phList(a,b);const t=el.querySelector('.phadd>span');if(t)t.textContent=phFor(a,b).length?'Add another':'Add a photo'});
  document.querySelectorAll('[data-phshow]').forEach(el=>{const [a,b]=phKey(el.dataset.phshow);el.outerHTML=phShow(a,b)});
  if(SHOW&&WK.on&&WK.i>=0)wkCard();if(!$('phMan').hidden)phManPaint();if(!$('phView').hidden)phViewPaint();amSlotsRedraw();if(AMV)ampPaint(true);pipPaint()}
const PHIC={cam:'<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.6 6.6h2.5l1.4-2.1h5l1.4 2.1h2.5a1 1 0 0 1 1 1v7.6a1 1 0 0 1-1 1H3.6a1 1 0 0 1-1-1V7.6a1 1 0 0 1 1-1z"/><circle cx="10" cy="11.2" r="3.1"/></svg>'};
// the tech's: in the part's row (Your System), its photos, Add a photo, and how the store stands
function phBox(sel,sub){if(SHOW||!PH.on||!sel||phAft())return '';const k=esc(sel+'|'+sub),n=phFor(sel,sub).length;
  return `<div class="phbox" data-phbox="${k}"><div class="phhd"><span class="olab">Photos <i>· the customer sees these</i></span><label class="phadd"><input type="file" accept="image/*" multiple data-phadd="${k}" hidden>${PHIC.cam}<span>${n?'Add another':'Add a photo'}</span></label></div><div class="phlist">${phList(sel,sub)}</div></div>`}
function phList(sel,sub){const L=phFor(sel,sub),k=esc(sel+'|'+sub);return (L.length?`<div class="phstrip">${L.map(r=>phThumb(r,k,true)).join('')}</div>`:'')+phNote()}
function phThumb(r,set,del){const s=phSrc(r,false),th=`<button type="button" class="phth${r.p?' up':''}" data-phopen="${r.id}" data-phset="${set}" aria-label="Photo from ${esc(phDay(r.at))}${r.p?', waiting to go up':''}">${s?`<img src="${s}" alt="" loading="lazy" decoding="async">`:''}</button>`;
  if(!del)return th;const arm=PH.arm==='x:'+r.id;// the tech's (his row, Manage photos): a ✕ on its corner, a tap arms it, a second deletes it
  return `<span class="phw${arm?' arm':''}">${th}<button type="button" class="phdel" data-phdel="${r.id}" aria-label="${arm?'Tap again to delete this photo for good':'Delete this photo'}">${arm?'Delete?':'✕'}</button></span>`}
function phNote(){const n=phLive().length,pend=phLive().filter(r=>r.p).length,off=navigator.onLine===false,np=`${pend} photo${pend>1?'s':''}`;
  const t=PH.msg?PH.msg:PH.err==='full'?'Photo storage is full: delete some photos (or a manual) to add more.':pend?(off?`No signal: ${np} waiting here, going up when there is.`:PH.err==='auth'?`Photos can't go up right now: reload the page. ${np} waiting here.`:PH.err==='net'?`Not sent yet: ${np} waiting here, trying again.`:`Saving ${np}…`):`Each kept ${PH_DAYS} days · ${n.toLocaleString()} of ${PH_MAX.toLocaleString()} stored`;
  return `<p class="phnote${PH.err==='full'&&!PH.msg?' bad':''}" role="status"><span>${esc(t)}</span><button type="button" data-phman>Manage photos</button></p>`}
// the customer's: the part's photos as found, to tap open (in the caption and the walkthrough card)
function phShow(sel,sub){const k=esc(sel+'|'+sub);if(!PH.on||!sel||phAft())return `<div data-phshow="${k}" hidden></div>`;const L=phFor(sel,sub);
  return L.length?`<div class="phshow" data-phshow="${k}" role="group" aria-label="Photos">${L.map(r=>phThumb(r,k)).join('')}</div>`:`<div data-phshow="${k}" hidden></div>`}
// ---- the viewer: one big, the rest of that part's (or that house's) beside it; the tech can save a copy or delete one for good
function phOpen(ids,i){ids=ids.filter(id=>PH.L.some(r=>r.id===id));if(!ids.length)return;PH.back=document.activeElement;PH.view={ids,i:Math.max(0,Math.min(ids.length-1,i|0))};PH.arm='';PH.vmsg='';
  const v=$('phView');v.hidden=false;phViewPaint();setTimeout(()=>{const b=v.querySelector('[data-phv="x"]');if(b)try{b.focus({preventScroll:true})}catch(e){}},30)}
function phClose(){$('phView').hidden=true;$('phView').innerHTML='';PH.view=null;PH.arm='';PH.vmsg='';const b=PH.back;PH.back=null;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
function phViewPaint(){const V=PH.view,v=$('phView');if(!V)return;V.ids=V.ids.filter(id=>PH.L.some(r=>r.id===id&&!PH.gone.has(id)));if(!V.ids.length){phClose();return}V.i=Math.min(V.i,V.ids.length-1);
  const r=PH.L.find(x=>x.id===V.ids[V.i]),d=new Date(r.at),nm=selName(r.sel,r.sub)||'Photo',multi=(S.units||[]).length>1,tech=!SHOW,n=V.ids.length;
  v.innerHTML=`<div class="phvtop"><span class="phvt"><b>${esc((multi||!phHas(r.u)?phSys(r.u)+' · ':'')+nm)}</b><span>${esc(d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})+' · '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}${n>1?` · ${V.i+1} of ${n}`:''}</span></span><button type="button" class="phvx" data-phv="x" aria-label="Close">✕</button></div>`
    +`<div class="phvimg" style="background-image:url('${phSrc(r,false)}')"><img src="${phSrc(r,true)}" alt="${esc('Photo: '+nm)}">${n>1?`<button type="button" class="phvnav prev" data-phv="prev" aria-label="Previous photo"${V.i?'':' disabled'}>‹</button><button type="button" class="phvnav next" data-phv="next" aria-label="Next photo"${V.i<n-1?'':' disabled'}>›</button>`:''}</div>`
    +(tech?(PH.vmsg?`<p class="phvmsg" role="status">${esc(PH.vmsg)}</p>`:'')+`<div class="phvbar">${PH.dl===null?'':'<button type="button" data-phv="save">Save a copy</button>'}<button type="button" class="del${PH.arm===r.id?' arm':''}" data-phv="del">${PH.arm===r.id?'Tap again to delete it for good':'Delete'}</button></div>`:'<div class="phvbar"></div>')}
function phArm(key,paint){PH.arm=key;paint();clearTimeout(PH.armT);PH.armT=setTimeout(()=>{if(PH.arm===key){PH.arm='';paint()}},4000)}
const phFile=r=>{const d=new Date(r.at),p=n=>String(n).padStart(2,'0');return (selName(r.sel,r.sub)||'photo').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)+`-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.jpg`};
async function phViewAct(a){const V=PH.view;if(!V)return;const r=PH.L.find(x=>x.id===V.ids[V.i]);
  if(a==='x'){phClose();return}
  if(a==='prev'||a==='next'){const j=V.i+(a==='next'?1:-1);if(j>=0&&j<V.ids.length){V.i=j;PH.arm='';PH.vmsg='';phViewPaint()}return}
  if(!r||SHOW)return;
  if(a==='del'){if(PH.arm===r.id){PH.arm='';phDrop(r);phRedraw()}else phArm(r.id,phViewPaint);return}
  if(a==='save'){try{if(PH.dl===undefined){const C=window.claude;PH.dl=C&&C.use?(await C.use('downloads'))||null:null}
      if(!PH.dl){PH.vmsg='Saving a copy isn\'t available here.';phViewPaint();return}
      PH.vmsg='Getting the photo…';phViewPaint();const res=await fetch(phSrc(r,true));if(!res.ok)throw {code:'missing'};const b=await res.blob();if(!b.size)throw {code:'missing'};
      await PH.dl.save({filename:phFile(r),data:b});PH.vmsg='Saved.'}
    catch(e){const c=e&&e.code;PH.vmsg=c==='declined'?'Not saved.':c==='missing'?'That photo isn\'t in the store any more.':'Couldn\'t save it ('+(c||'no signal')+').'}
    if(PH.view)phViewPaint()}}
