/* ---- opening the page with the row marked ---- */
function fcMarks(vp){const box=$('pdfMarks'),k=FC.mark;if(!k||!box||!k.b||PDF.manual!=='L:'+k.id||PDF.page!==k.p)return;
  const d=document.createElement('i');d.className='msmark on fcmark';const [x0,y0,x1,y1]=k.b;
  d.style.cssText=`left:${(x0*vp.width-3).toFixed(1)}px;top:${(y0*vp.height-3).toFixed(1)}px;width:${((x1-x0)*vp.width+6).toFixed(1)}px;height:${((y1-y0)*vp.height+6).toFixed(1)}px`;box.appendChild(d);
  if(k.scroll){k.scroll=false;requestAnimationFrame(()=>{try{d.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}})}}

/* ---- wiring ---- */
$('fcQ').addEventListener('input',()=>{FC.q=$('fcQ').value;FC.open='';fcRender()});
$('fcQ').addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();const r=document.querySelector('#fcList .fcrow');if(r){FC.open=r.dataset.k;fcRender();$('fcQ').blur()}}});
$('fcScope').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;FC.scope=b.dataset.v;FC.open='';fcRender()});
$('fcFlashChips').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;FC.flash=FC.flash===b.dataset.v?'':b.dataset.v;FC.open='';fcRender()});
$('fcMans').addEventListener('click',ev=>{const b=ev.target.closest('[data-mlsave]');if(b)lmFromLib(b,+b.dataset.mlsave)});
$('fcList').addEventListener('click',ev=>{const sv=ev.target.closest('[data-mlsave]');if(sv){lmFromLib(sv,+sv.dataset.mlsave);return}
  const row=ev.target.closest('.fcrow');if(!row)return;const key=row.dataset.k;
  if(ev.target.closest('.fchead')){FC.open=FC.open===key?'':key;fcRender();if(FC.open)requestAnimationFrame(()=>{const r=document.querySelector('.fcrow.on');if(r){const bb=r.getBoundingClientRect();if(bb.top<70||bb.top>innerHeight*.6)r.scrollIntoView({block:'start',behavior:'smooth'})}});return}
  const e=fcEntries().find(x=>x.key===key);if(!e)return;
  if(ev.target.closest('[data-fcopen]')){FC.mark={id:e.lm.id,p:e.p,b:e.a?e.a.b:fcBox(e.r.b),scroll:true};openManual('L:'+e.lm.id,{page:e.p});return}
  const add=ev.target.closest('[data-fcadd]');if(add){const part=fcAdd(e,add.dataset.fcadd);add.textContent=part==='ounit'?'Added to the outdoor unit':'Added to the '+unitWord().toLowerCase();add.disabled=true;return}
  const dv=ev.target.closest('[data-fcdev]');if(dv){const o=fcOk();o['d:'+key]=dv.dataset.fcdev;try{localStorage.setItem('runout-fc-ok',JSON.stringify(o))}catch(x){}
    if(e.a){e.a.dev=dv.dataset.fcdev;lmTx(['codes'],'readwrite',s=>{s('codes').put(e.a)}).catch(()=>{})}fcRender();return}// (the code stays open, for Confirm and Add to findings)
  if(ev.target.closest('[data-fcok]')){if(e.a){e.a.st='ok';lmTx(['codes'],'readwrite',s=>{s('codes').put(e.a)}).catch(()=>{})}else{const o=fcOk();o[key]=1;try{localStorage.setItem('runout-fc-ok',JSON.stringify(o))}catch(x){}}fcRender()}});
// a code logged on a part: taken off with its button on the part's line
$('bPanel').addEventListener('click',ev=>{const b=ev.target.closest('[data-fcdel]');if(!b)return;const [part,ix]=b.dataset.fcdel.split(':'),L={...(S.bCodes||{})},arr=(L[part]||[]).slice();
  arr.splice(+ix,1);if(arr.length)L[part]=arr;else delete L[part];S.bCodes=L;save();tick();render()});
// start: the auto-found codes, and any manual here not yet looked at for codes (from an older version, or interrupted)
(async()=>{try{await lmDb()}catch(e){return}await fcLoadAuto();await new Promise(r=>setTimeout(r,1500));
  // (and a manual whose codes were found here but that an update has since checked)
  LM.list.filter(m=>m.status==='ready'&&(m.codesV!==1||!m.fpr||(FC.auto.some(a=>a.m===m.id)&&fcLib().some(man=>man.fpr===m.fpr)))).forEach(m=>fcQueue(m.id));try{fcRender()}catch(e){}})();
function fcRenderIf(){const s=JSON.stringify([fcModels().map(x=>x.k),FC.scope,FC.q,FC.flash,LM.list.map(m=>m.id+m.status+(m.fpr||'')),FC.auto.length]);if(s!==FC.sig)fcRender()}
try{fcRender()}catch(e){}

