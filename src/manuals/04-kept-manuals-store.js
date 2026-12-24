/* ==================== Manuals on this iPad, and searching them (v168) ====================
   From the user: manuals live on the iPad, never in the page's public repo. Each one is read for search the moment it's added, and
   all of it works offline (pdf.js and the text reader ship with the app, vendor/). A scanned page (little text, a picture on it)
   has its words read on the iPad by Tesseract (free, no service). The open manual gets a search box: every match with its page and
   a snippet; a tap goes to the page with the word marked, and ‹ › step through them; this manual by default, or all of them.
   Related HVAC terms count as the same word (LM_TERMS, the user's), and the user can add their own groups (localStorage).
   Where they live: IndexedDB 'runout-manuals': meta (one per manual: title, prefixes, pages, how far the reading has got), files
   (the PDF), pages (one per page: its text; for a scanned page each word's box, 0..1 of the page). A manual still being read when
   the app closes picks up where it left off the next time it opens; a scanned page that couldn't be read is tried again then. */
const LM={dbP:null,ok:false,list:[],queue:[],busy:false,cache:{},ocr:null,ocrP:null,del:null};
const LM_TERMS=[['airflow','cfm','blower speed'],['static','static pressure']];
function lmDb(){
  if(!LM.dbP)LM.dbP=new Promise((res,rej)=>{if(!window.indexedDB){rej(new Error('no storage'));return}
    const r=indexedDB.open('runout-manuals',2);// (v169) 2: the codes store
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'id'});
      if(!d.objectStoreNames.contains('files'))d.createObjectStore('files');if(!d.objectStoreNames.contains('pages'))d.createObjectStore('pages',{keyPath:['m','p']});
      if(!d.objectStoreNames.contains('codes'))d.createObjectStore('codes',{keyPath:['m','p','i']})};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('storage busy'))}).catch(e=>{LM.dbP=null;throw e});
  return LM.dbP;
}
// one transaction: fn gets the stores by name; what it returns (a request's result, once the transaction is done) comes back
async function lmTx(stores,mode,fn){const d=await lmDb();return new Promise((res,rej)=>{const t=d.transaction(stores,mode);let out;
  try{out=fn(n=>t.objectStore(n))}catch(e){try{t.abort()}catch(x){}rej(e);return}
  t.oncomplete=()=>res(out instanceof IDBRequest?out.result:out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('aborted'))})}
const lmGet=id=>LM.list.find(m=>m.id===id);
const lmPut=m=>lmTx(['meta'],'readwrite',s=>{s('meta').put(Object.assign({},m))});
const lmRange=id=>IDBKeyRange.bound([id,0],[id,1e9]);
async function lmBytes(id){const b=await lmTx(['files'],'readonly',s=>s('files').get(id));if(!b)throw new Error('file missing');return b.arrayBuffer()}
// how a manual shows in lookups and opens in the viewer
const lmShape=m=>({docId:'L:'+m.id,id:'L:'+m.id,lid:m.id,title:String(m.title||'Manual').replace(/[<>"]/g,''),fams:(m.fams||[]).map(f=>String(f).replace(/[^A-Z0-9-]/gi,'')),size:m.size,local:true});
function lmSync(){LM.list.sort((a,b)=>String(a.title).localeCompare(String(b.title)));LMAN=LM.list.map(lmShape);lmRender();try{renderEquip()}catch(e){}}

