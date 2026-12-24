/* ---- reading a manual for search: the text of every page first, then the scanned pages' words ---- */
function lmQueue(id){if(!LM.queue.includes(id))LM.queue.push(id);lmPump()}
async function lmPump(){if(LM.busy)return;LM.busy=true;
  try{while(LM.queue.length){const id=LM.queue[0];
    try{await lmIndex(id)}catch(e){const m=lmGet(id);if(m){m.status='failed';m.err=String(e&&e.message||e).slice(0,60);await lmPut(m).catch(()=>{});lmPaint(m)}}
    LM.queue.shift()}}
  finally{LM.busy=false;lmOcrStop()}}
// a page's text as one string, with where each piece came from (the same build at search time and when marking a match)
function lmText(items){let s='',prev=null;const map=[];
  items.forEach((it,i)=>{if(typeof it.str!=='string')return;const t=it.str.normalize?it.str.normalize('NFKC'):it.str;
    if(t){if(prev&&s&&!/\s$/.test(s)&&!/^\s/.test(t)){const dy=Math.abs(it.transform[5]-prev.transform[5]),gap=it.transform[4]-(prev.transform[4]+prev.width);if(dy>1||gap>1)s+=' '}
      map.push([s.length,s.length+t.length,i]);s+=t;prev=it}
    if(it.hasEOL){if(s&&!/\s$/.test(s))s+='\n';prev=null}});
  return {s,map}}
const lmHasImage=(ops,O)=>ops.fnArray.some(f=>f===O.paintImageXObject||f===O.paintJpegXObject||f===O.paintInlineImageXObject||f===O.paintImageXObjectRepeat);
async function lmIndex(id){let m=lmGet(id);if(!m||m.status==='ready'||m.status==='failed')return;
  const lib=await pdfLib();const doc=await lib.getDocument({data:new Uint8Array(await lmBytes(id))}).promise;
  try{
    m.pages=doc.numPages;m.status='indexing';m.ocrTodo=m.ocrTodo||[];m.ocrWait=false;lmPaint(m);
    let batch=[];
    const flush=async()=>{const b=batch;batch=[];const mm=Object.assign({},m);await lmTx(['pages','meta'],'readwrite',s=>{b.forEach(r=>s('pages').put(r));s('meta').put(mm)});delete LM.cache[id]};
    for(let p=m.next||1;p<=doc.numPages;p++){
      if(!lmGet(id))return;// removed meanwhile
      const page=await doc.getPage(p);const tc=await page.getTextContent();const {s}=lmText(tc.items);
      if(s.replace(/\s+/g,'').length<25){try{const ops=await page.getOperatorList();if(lmHasImage(ops,lib.OPS)&&!m.ocrTodo.includes(p))m.ocrTodo.push(p)}catch(e){}}
      page.cleanup();batch.push({m:id,p,s});m.next=p+1;
      if(batch.length>=8||p===doc.numPages){await flush();lmPaint(m)}
    }
    if(m.ocrTodo.length>(m.ocrDone||0)){m.phase='ocr';lmPaint(m);
      for(let i=m.ocrDone||0;i<m.ocrTodo.length;i++){if(!lmGet(id))return;const p=m.ocrTodo[i];let rec;
        try{rec=await lmOcrPage(doc,p,id)}catch(e){m.ocrWait=true;await lmPut(m).catch(()=>{});lmPaint(m);return}// can't read scans right now: next time the app opens
        const had=await lmTx(['pages'],'readonly',s=>s('pages').get([id,p])).catch(()=>null),len=t=>String(t||'').replace(/\s+/g,'').length,use=len(rec.s)>len(had&&had.s);
        m.ocrDone=i+1;if(use)m.ocrN=(m.ocrN||0)+1;
        const mm=Object.assign({},m);await lmTx(['pages','meta'],'readwrite',s=>{if(use)s('pages').put(rec);s('meta').put(mm)});delete LM.cache[id];lmPaint(m)}
    }
    m.status='ready';m.phase='';await lmPut(m);lmPaint(m);try{fcQueue(id)}catch(e){}if(MS.q.length>=2&&(MS.scope==='all'||msOpenId()===id))msRun(true);
  }finally{try{doc.destroy()}catch(e){}}
}
// the text reader, started when a scanned page needs it and stopped when the reading is done
function lmOcr(){if(LM.ocr)return Promise.resolve(LM.ocr);
  if(!LM.ocrP)LM.ocrP=(async()=>{if(!window.Tesseract)await loadScript('vendor/tesseract/tesseract.min.js');
    const base=new URL('vendor/tesseract/',location.href).href;
    let simd=false;try{simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){}
    const w=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+(simd?'tesseract-core-simd-lstm.js':'tesseract-core-lstm.js'),langPath:base.replace(/\/$/,''),workerBlobURL:false,gzip:true,cacheMethod:'none'});
    return LM.ocr=w})().catch(e=>{LM.ocrP=null;throw e});
  return LM.ocrP}
function lmOcrStop(){const w=LM.ocr;LM.ocr=null;LM.ocrP=null;if(w)try{w.terminate()}catch(e){}}
async function lmOcrPage(doc,p,id){const page=await doc.getPage(p);const v1=page.getViewport({scale:1});const vp=page.getViewport({scale:Math.min(3,Math.max(1.5,1800/v1.width))});
  const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:ctx,viewport:vp}).promise;page.cleanup();
  const w=await lmOcr();const r=await w.recognize(c,{},{text:false,blocks:true,hocr:false,tsv:false});
  let s='';const words=[];
  ((r&&r.data&&r.data.blocks)||[]).forEach(b=>(b.paragraphs||[]).forEach(pa=>(pa.lines||[]).forEach(l=>{
    (l.words||[]).forEach(wd=>{const t=String(wd.text||'').normalize('NFKC');if(!t.trim())return;if(s&&!/\s$/.test(s))s+=' ';const st=s.length;s+=t;const bb=wd.bbox;
      words.push([bb.x0/c.width,bb.y0/c.height,bb.x1/c.width,bb.y1/c.height,st,s.length])});
    if(s&&!/\n$/.test(s))s+='\n'})));
  c.width=c.height=0;return {m:id,p,s,ocr:1,words}}

