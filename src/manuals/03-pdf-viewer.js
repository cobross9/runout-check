/* in-app PDF viewer (pdf.js) */
const PDF={doc:null,page:1,scale:0,manual:null,lib:null,libP:null,rendering:false,pending:null,req:0};
function loadScript(src){return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=src;sc.onload=res;sc.onerror=()=>rej(new Error('script'));document.head.appendChild(sc)})}
/* pdf.js, loaded once: two manuals opened back to back share the one load, and a failed load can be tried again */
function pdfLib(){
  if(PDF.lib)return Promise.resolve(PDF.lib);
  if(!PDF.libP)PDF.libP=(async()=>{
    // (v168) the app's own copy, its worker in a thread of its own so reading a manual for search never stalls the screen
    await loadScript('vendor/pdfjs/pdf.min.js');if(!window.pdfjsLib)throw new Error('pdf.js did not load');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.js',location.href).href;
    return PDF.lib=window.pdfjsLib})().catch(e=>{PDF.libP=null;throw e});
  return PDF.libP;
}
// opt (v168): keep — a search match is being followed (the search stays as it is); page — the page to show
async function openManual(docId,opt){opt=opt||{};
  const m=LMAN.find(x=>x.docId===docId);if(!m||!m.id)return;
  const v=$('pdfView');v.hidden=false;$('pdfTitle').textContent=String(m.title||'Manual');msViewer(opt.keep);
  if(PDF.manual!==docId)$('pdfStatus').textContent='Loading'+(fin(m.size)?' '+(m.size/1048576).toFixed(1)+' MB':'')+'…';
  $('pdfJumps').innerHTML=Object.entries(isObj(m.pages)?m.pages:{}).filter(([k,pg])=>fin(Number(pg))).map(([k,pg])=>`<button data-pg="${Number(pg)}">${esc(k)} · p.${Number(pg)}</button>`).join('');
  if(!opt.keep)v.scrollIntoView({behavior:'smooth',block:'start'});
  const my=++PDF.req;// the newest request wins: an older one still loading is let go when it lands
  try{
    const lib=await pdfLib();if(my!==PDF.req)return;
    if(PDF.manual!==docId){const bytes=await lmBytes(m.lid);if(my!==PDF.req)return;
      const doc=await lib.getDocument({data:new Uint8Array(bytes)}).promise;if(my!==PDF.req){try{doc.destroy()}catch(e){}return}
      const old=PDF.doc;PDF.doc=doc;PDF.manual=docId;PDF.page=1;PDF.scale=0;PDF.pending=false;if(old&&old!==doc)try{old.destroy()}catch(e){}}
    if(opt.page){PDF.page=Math.max(1,Math.min(PDF.doc.numPages,opt.page));$('pdfWrap').scrollTop=0}
    $('pdfStatus').textContent='';renderPdfPage();
  }catch(e){if(my!==PDF.req)return;$('pdfStatus').textContent='Could not open this PDF here ('+(e&&e.message||'error')+').'}
}
async function renderPdfPage(){
  if(!PDF.doc)return;if(PDF.rendering){PDF.pending=true;return}PDF.rendering=true;const doc=PDF.doc;
  try{
    const page=await doc.getPage(PDF.page);if(doc!==PDF.doc)throw {stale:1};
    const wrapW=$('pdfWrap').clientWidth-2;const base=page.getViewport({scale:1});
    const scale=PDF.scale||(wrapW/base.width);const dpr=Math.min(window.devicePixelRatio||1,2);
    const vp=page.getViewport({scale});const c=$('pdfCanvas');c.width=Math.floor(vp.width*dpr);c.height=Math.floor(vp.height*dpr);c.style.width=Math.floor(vp.width)+'px';c.style.height=Math.floor(vp.height)+'px';$('pdfMarks').innerHTML='';
    const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    await page.render({canvasContext:ctx,viewport:vp}).promise;if(doc!==PDF.doc)throw {stale:1};
    $('pdfPageOut').textContent=PDF.page+' / '+doc.numPages;$('pdfZoomOut2').textContent=PDF.scale?Math.round(scale/(wrapW/base.width)*100)+'%':'fit';
    try{await lmMarks(page,vp)}catch(e){}// (v168) the search's matches marked on the page
    try{fcMarks(vp)}catch(e){}// (v169) the code's row, opened from Fault codes
  }catch(e){if(!(e&&e.stale))$('pdfStatus').textContent='Render failed on page '+PDF.page}
  finally{PDF.rendering=false}
  if(PDF.pending){PDF.pending=false;renderPdfPage()}
}
function goPage(n){if(!PDF.doc)return;PDF.page=Math.max(1,Math.min(PDF.doc.numPages,n));$('pdfWrap').scrollTop=0;renderPdfPage()}
$('pdfPrev').addEventListener('click',()=>goPage(PDF.page-1));$('pdfNext').addEventListener('click',()=>goPage(PDF.page+1));
$('pdfGoto').addEventListener('change',()=>{const n=parseInt($('pdfGoto').value,10);if(n)goPage(n)});
$('pdfJumps').addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(b)goPage(Number(b.dataset.pg))});
$('pdfZoomIn').addEventListener('click',()=>{const wrapW=$('pdfWrap').clientWidth-2;PDF.doc&&PDF.doc.getPage(PDF.page).then(pg=>{const fit=wrapW/pg.getViewport({scale:1}).width;PDF.scale=Math.min(8,(PDF.scale||fit)*1.25);renderPdfPage()}).catch(()=>{})});
$('pdfZoomOut').addEventListener('click',()=>{const wrapW=$('pdfWrap').clientWidth-2;PDF.doc&&PDF.doc.getPage(PDF.page).then(pg=>{const fit=wrapW/pg.getViewport({scale:1}).width;const s=(PDF.scale||fit)/1.25;PDF.scale=s<=fit*1.01?0:s;renderPdfPage()}).catch(()=>{})});
$('pdfClose').addEventListener('click',()=>{$('pdfView').hidden=true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openManual(b.dataset.open)});
document.addEventListener('click',e=>{if(!e.target.closest('#sendDiag'))return;const q=($('q').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const lennox=q.length>=6&&/^(ML|EL|SL)\d\d[KX][CPL]/.test(q)?decodeLennox(q):null;const dec=lennox||decodeOther(q);if(!dec)return;
  const {o,label}=decodeToState(dec);Object.assign(S,o);if(o.gIn){$('foldGas').open=true}
  activeScreen='diagnose';location.hash='#diagnose';render();$('pasteDiagStatus').textContent='Set from '+$('q').value.toUpperCase()+': '+label.join(', ')+'.';window.scrollTo({top:0,behavior:'smooth'});tick()});
window.__rc={open:openManual,state:()=>PDF};
