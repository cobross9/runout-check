/* ---- the list on the Equipment screen, and adding ---- */
function lmMeta(m){const mb=fin(m.size)?(m.size/1048576).toFixed(1)+' MB':'',pg=m.pages?m.pages+' pages':'';let st;
  if(m.status==='ready')st=m.ocrN?`searchable, ${m.ocrN} scanned page${m.ocrN===1?'':'s'} read`:'searchable';
  else if(m.status==='failed')st='could not be read'+(m.err?' ('+m.err+')':'');
  else if(m.phase==='ocr')st=`reading scanned pages: ${m.ocrDone||0} of ${(m.ocrTodo||[]).length}`+(m.ocrWait?' (tries again when the app next opens)':'');
  else st=m.pages?`reading for search: page ${Math.max(0,(m.next||1)-1)} of ${m.pages}`:'reading for search';
  return [mb,pg,st].filter(Boolean).join(' · ')}
function lmPaint(m){const el=document.getElementById('lmS-'+m.id);if(el)el.textContent=lmMeta(m);if(PDF.manual==='L:'+m.id&&MS.q)msNotePaint()}
function lmRender(){const el=$('lmList');if(!el)return;
  if(!LM.ok){el.innerHTML='<p class="note">This browser can\'t keep manuals.</p>';$('lmAdd').hidden=true;return}
  $('lmAdd').hidden=false;
  el.innerHTML=LM.list.length?LM.list.map(m=>`<div class="fix lmrow"><span><button class="lmopen" data-open="L:${esc(m.id)}">${esc(m.title)}</button><small class="lmmeta" id="lmS-${esc(m.id)}">${esc(lmMeta(m))}</small>${m.fams&&m.fams.length?`<small class="lmfams">${esc(m.fams.join(' · '))}</small>`:''}</span><button class="lmdel" data-lmdel="${esc(m.id)}">${LM.del===m.id?'Tap again to remove':'Remove'}</button></div>`).join('')
    :'<p class="note">No manuals on this iPad yet. Add one below, then tap its name to open it: the search box sits above its pages.</p>';
  if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{const t=LM.list.reduce((a,m)=>a+(m.size||0),0);$('lmUse').textContent=LM.list.length?`${LM.list.length} manual${LM.list.length===1?'':'s'}, ${(t/1048576).toFixed(0)} MB`+(e&&e.quota?` · ${(Math.max(0,e.quota-e.usage)/1073741824).toFixed(1)} GB free for the app`:''):''}).catch(()=>{});
}
$('lmFile').addEventListener('change',async()=>{const files=[...$('lmFile').files];$('lmFile').value='';if(!files.length)return;const st=$('lmStatus');
  const fams=$('lmFams').value.split(',').map(x=>x.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'')).filter(Boolean).slice(0,40);
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  let n=0;
  for(const f of files){
    if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){st.textContent=f.name+' is not a PDF.';continue}
    st.textContent=`Saving ${f.name} (${(f.size/1048576).toFixed(1)} MB)…`;
    const title=f.name.replace(/\.pdf$/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim().slice(0,120)||'Manual';
    try{await lmSave(new Blob([await f.arrayBuffer()],{type:'application/pdf'}),title,fams,'',f.name);n++}
    catch(e){st.textContent=e&&e.name==='QuotaExceededError'?'Not enough room on this iPad for '+f.name+'.':'Could not save '+f.name+' ('+(e&&(e.name||e.message)||'error')+').';return}
  }
  if(n){st.textContent=n===1?'Added. It\'s being read for search now; you can open it meanwhile.':`Added ${n} manuals. They're being read for search now; you can open them meanwhile.`;$('lmFams').value=''}
});
// a manual kept on the iPad: the file, and its line in the list; it's read for search at once
async function lmSave(blob,title,fams,src,name){
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const meta={id,title:String(title).slice(0,160),fams,size:blob.size,name:String(name||'').slice(0,200),src:src||'',addedAt:Date.now(),status:'new',next:1,pages:0,ocrTodo:[],ocrDone:0,ocrN:0};
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  await lmTx(['meta','files'],'readwrite',s=>{s('files').put(blob,id);s('meta').put(meta)});
  LM.list.push(meta);lmSync();lmQueue(id);return meta}
// Save to this iPad on a free manual: fetched from its site with the progress on the button, checked to be a PDF, kept, read for search.
// Its prefixes are the model families it's listed under, so it shows in lookups like one added by hand
async function lmFromLib(b,i){const m=MAN_LIB[i];if(!m||b.disabled)return;const u=String(m[4]).replace(/^~(\d+):/,(x,n)=>MAN_LIB_P[+n]||'');
  if(!manLibCanSave(u)||lmBySrc(u))return;const row=b.closest('.mlib'),old=row&&row.nextElementSibling;if(old&&old.classList.contains('mlerr'))old.remove();
  if(!LM.ok){b.textContent='Not on this browser';return}
  b.disabled=true;b.textContent='Saving…';
  try{const r=await fetch(u,{mode:'cors',credentials:'omit'});if(!r.ok)throw new Error('the site answered '+r.status);
    const total=Number(r.headers.get('content-length'))||0;let blob;
    if(total&&r.body&&r.body.getReader){const rd=r.body.getReader(),parts=[];let got=0;
      for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;b.textContent=`Saving ${Math.min(99,Math.round(got/total*100))}%`}
      blob=new Blob(parts,{type:'application/pdf'})}
    else blob=new Blob([await r.arrayBuffer()],{type:'application/pdf'});
    if(String.fromCharCode(...new Uint8Array(await blob.slice(0,5).arrayBuffer()))!=='%PDF-')throw new Error('the site sent something other than a PDF');
    const fams=[...new Set(String(m[2]).match(/\b[A-Z0-9]{4,}\b/g)||[])].filter(t=>/\d/.test(t)&&/[A-Z]/.test(t)).slice(0,12);
    await lmSave(blob,`${m[0]} ${m[2]} · ${m[1]} · ${m[3]}`,fams,u,u.split('/').pop());
  }catch(err){b.disabled=false;b.textContent='Save to this iPad';
    if(row){const p=document.createElement('p');p.className='note mlerr';
      p.textContent=(err&&err.name==='QuotaExceededError'?'Not enough room on this iPad for it.':navigator.onLine===false?'Saving it needs the internet.':`Couldn't save it here (${err&&err.message||'error'}).`)+' You can open it and use Share, then Save to Files, then add it from Files.';
      row.after(p)}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mlsave]');if(b)lmFromLib(b,Number(b.dataset.mlsave))});
$('lmList').addEventListener('click',async e=>{const b=e.target.closest('[data-lmdel]');if(!b)return;const id=b.dataset.lmdel;
  if(LM.del!==id){LM.del=id;lmRender();setTimeout(()=>{if(LM.del===id){LM.del=null;lmRender()}},4000);return}// a second tap within 4 s removes it
  LM.del=null;b.disabled=true;
  try{await lmTx(['meta','files','pages','codes'],'readwrite',s=>{s('meta').delete(id);s('files').delete(id);s('pages').delete(lmRange(id));s('codes').delete(lmRange(id))});try{fcForget(id)}catch(e){}
    LM.list=LM.list.filter(m=>m.id!==id);delete LM.cache[id];LM.queue=LM.queue.filter(x=>x!==id);
    if(PDF.manual==='L:'+id){$('pdfView').hidden=true;PDF.manual=null;if(PDF.doc){try{PDF.doc.destroy()}catch(x){}PDF.doc=null}}
    lmSync();if(MS.q.length>=2)msRun();
  }catch(err){b.disabled=false;b.textContent='Failed: '+(err&&err.name||'error')}
});

