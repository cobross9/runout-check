/* ======================================================================================================================
   PHOTOS (v149, from the user): photos of what he wants the customer to see (a bulged capacitor, a pitted contactor), each on the part it
   shows, in this house, on this system. Where they live: the bytes in the artifact's own asset store (1 GB and 5,000 files, shared with the
   manuals' PDFs), never in the saved house (the iPad keeps only a few MB, and the undo history would copy them) nor in the page itself;
   their list in the artifact's db ('photos', a document each, so a cleared iPad or another device still finds them), mirrored on the iPad
   ('runout-photos') so the strips show at once. Each is shrunk on the iPad before it's kept: 2048 px on its long side as a JPEG (about
   0.3-0.6 MB, the camera's GPS stamp left behind) and a 400 px preview (about 30 KB) for the strips, so a full photo is only fetched when it's
   opened. No signal: it waits on the iPad (IndexedDB) and goes up when there is. A house's photos are its own (S.hid, new with Reset or a
   preset; undo brings the old house and its photos back); an earlier house's stay in Manage photos. The user's rule: each photo kept 30
   days, then deleted on its own, and past 1,000 the oldest go first (and past what the store has room for: phRoom). Deleting is for good (the asset store has no undo): the row first, so
   nothing points at the files, then the files; a delete cut off is remembered ('runout-photos-del') and finished later. Files no row points at
   (an upload or a delete cut off midway) are swept too, but only JPEGs (the photos' own kind: the manuals are PDFs) two days old or more,
   and only against the full list the store itself gave. Shown only with the store there (an owner's view) and only in Your System: Our
   Design is the house put right
   ====================================================================================================================== */
const PH_DAYS=30,PH_MAX=1000,PH_BIG=2048,PH_SM=400,PH_SPARE=50*1048576,PH_LS='runout-photos',PH_LSD='runout-photos-del';
const PH={L:[],raw:new Set(),as:null,db:null,dl:undefined,on:false,live:false,q:new Map(),url:{},gone:new Set(),busy:'',dbusy:0,tries:0,err:'',msg:'',
  usage:null,retryT:0,view:null,vmsg:'',arm:'',armT:0,mg:{},ver:0,back:null,ticker:0};
const phNewHid=()=>freshId('h');
// a sample or Reset layout starts this system over: on a house of one system that's the next house (its last one's photos never show on
// it); with more than one, it's still this house, and its photos stay where they are
// (v201) on Our Design it's still this house too: a sample or Reset layout there changes the design, never the house it is for (before
// v201 it gave Our Design a house tag of its own, so the two designs stood for different houses)
const onDesign=()=>!!AppCore&&AppCore.scenario==='after';
const phNextHid=()=>((S.units||[]).length>1||onDesign())&&S.hid?S.hid:phNewHid();
const phOk=r=>!!r&&typeof r==='object'&&typeof r.id==='string'&&/^p[a-z0-9]{8,40}$/.test(r.id)&&Number.isFinite(+r.at)&&+r.at>0&&typeof r.sel==='string'&&!!r.sel&&typeof r.sub==='string';
const phRec=(id,v)=>({id,a:typeof v.a==='string'?v.a:'',t:typeof v.t==='string'?v.t:'',at:+v.at,h:typeof v.h==='string'?v.h:'',u:typeof v.u==='string'?v.u.slice(0,40):'',sel:String(v.sel||''),sub:String(v.sub||''),w:v.w|0,hh:v.hh|0,b:v.b|0});
const phKey=k=>{const i=k.indexOf('|');return i<0?[k,'']:[k.slice(0,i),k.slice(i+1)]};
const phAft=()=>!!AppCore&&AppCore.scenario==='after';
const phLive=()=>PH.L.filter(r=>!PH.gone.has(r.id));
const phMB=b=>b>=1073741824*0.995?(b/1073741824).toFixed(2).replace(/\.?0+$/,'')+' GB':b>=1048576?(b/1048576).toFixed(b>=104857600?0:1)+' MB':Math.max(0,Math.round(b/1024))+' KB';
const phDay=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric'});
// this house's photos of one part on this system, oldest first
function phFor(sel,sub){const h=S.hid||'',u=S.bUid||'';return phLive().filter(r=>r.h===h&&r.u===u&&r.sel===sel&&r.sub===sub)}
// the name of the system a photo was taken on (by its id), or that it's since been removed
const phHas=u=>u===S.bUid||(S.units||[]).some(x=>x&&x.bUid===u);
const phSys=u=>{const i=u===S.bUid?S.unitIx:(S.units||[]).findIndex(x=>x&&x.bUid===u);return i<0?'A removed system':unitName(i)};
function phSaveLocal(){try{localStorage.setItem(PH_LS,JSON.stringify(PH.L.map(r=>Object.assign(phRec(r.id,r),r.p?{p:1}:{}))))}catch(e){}}
function phDelList(set){if(set){try{localStorage.setItem(PH_LSD,JSON.stringify(set))}catch(e){}return set}
  try{const a=JSON.parse(localStorage.getItem(PH_LSD)||'[]');return Array.isArray(a)?a.filter(d=>d&&typeof d.id==='string'):[]}catch(e){return []}}
// ---- waiting on the iPad: each photo not up yet, its two files and what it is, in IndexedDB
let _phIdb=null;
function phIdb(){if(!_phIdb)_phIdb=new Promise((res,rej)=>{try{const q=indexedDB.open('runout-photos',1);q.onupgradeneeded=()=>{try{q.result.createObjectStore('q')}catch(e){}};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}});return _phIdb}
const phTx=(mode,fn)=>phIdb().then(d=>new Promise((res,rej)=>{const t=d.transaction('q',mode);fn(t.objectStore('q'));t.oncomplete=()=>res();t.onerror=t.onabort=()=>rej(t.error)}));
const phQPut=(id,v)=>phTx('readwrite',st=>st.put(v,id)).catch(()=>{});
const phQDel=id=>phTx('readwrite',st=>st.delete(id)).catch(()=>{});
async function phQAll(){try{const d=await phIdb();return await new Promise((res,rej)=>{const out=new Map(),t=d.transaction('q','readonly'),c=t.objectStore('q').openCursor();
    c.onsuccess=()=>{const k=c.result;if(k){out.set(String(k.key),k.value);k.continue()}};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})}catch(e){return new Map()}}
// ---- where a photo shows from: this session's own copy if it has one (taken here), else the store's
function phSrc(r,big){const k=r.id+(big?'a':'t');if(PH.url[k])return PH.url[k];const q=PH.q.get(r.id),b=q&&(big?q.full:q.thumb);
  if(b)try{return PH.url[k]=URL.createObjectURL(b)}catch(e){}const id=big?r.a:r.t;return id&&/^[A-Za-z0-9_-]{8,128}$/.test(id)?'/_blob/'+id:''}// (an opaque 32-character id today; anything path-safe is taken)
