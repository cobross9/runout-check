/* ---- the outside unit's label photo, kept on this device. The job's photo store lives in Claude; where it isn't there, the photo a label
   was read from stays in this browser's own storage: shrunk (which drops where it was taken), never sent anywhere, shown on the outside
   unit's card and as the nameplate in Starting amps. Since v197 (call photos) it is one of the house's photos: offered for deletion with
   them when a new house starts, and deleted on its own 7 days after a sent house leaves the screen (v195-v196: until he deleted it) ---- */
function lpDb(){return LP.db||(LP.db=new Promise((res,rej)=>{let q;try{q=indexedDB.open('runout-label',1)}catch(e){rej(e);return}q.onupgradeneeded=()=>{q.result.createObjectStore('p',{keyPath:'id'})};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);q.onblocked=()=>rej(0)}).catch(e=>{LP.db=null;throw e}))}
async function lpTx(mode,fn){const db=await lpDb();return new Promise((res,rej)=>{let rq=null;const t=db.transaction('p',mode);t.oncomplete=()=>res(rq?rq.result:undefined);t.onerror=t.onabort=()=>rej(t.error);rq=fn(t.objectStore('p'))||null})}
let _lpReady;const LP_READY=new Promise(r=>{_lpReady=r});// (v197) the call-photos clean-up waits for both photo stores
async function lpStart(){try{const all=(await lpTx('readonly',st=>st.getAll()))||[];// (v197) cleared with the house's job photos (call photos), as they are
    LP.L=all.filter(r=>r&&r.full&&r.thumb&&Number.isFinite(r.at)).sort((a,b)=>a.at-b.at)}catch(e){LP.L=[]}
  _lpReady();if(LP.L.length){render();if(AMV)ampPaint(true)}}
function lpFor(){const h=S.hid||'',u=S.bUid||'';return LP.L.filter(r=>r.h===h&&r.u===u)}
function lpSrc(r,big){const k=r.id+(big?'a':'t');if(LP.url[k])return LP.url[k];try{return LP.url[k]=URL.createObjectURL(big?r.full:r.thumb)}catch(e){return ''}}
async function lpAdd(file){const h=S.hid||'',u=S.bUid||'';// whose label it is: the unit on screen when Use was tapped, not the one there once the photo is shrunk
  try{const s=await phShrink(file,1),r={id:freshId('l'),h,u,at:Date.now(),full:s.full,thumb:s.thumb,w:s.w,ht:s.h};await lpTx('readwrite',st=>{st.put(r)});LP.L.push(r);return true}catch(e){return false}}
async function lpDel(id){const i=LP.L.findIndex(r=>r.id===id);if(i<0)return;LP.L.splice(i,1);['a','t'].forEach(k=>{const u=LP.url[id+k];if(u){try{URL.revokeObjectURL(u)}catch(e){}delete LP.url[id+k]}});try{await lpTx('readwrite',st=>{st.delete(id)})}catch(e){}}
function lpAm(L,chip){const r=L[L.length-1];return `<div class="amph"><button type="button" class="amphb" data-lpopen="${r.id}" aria-label="The nameplate, open the photo" style="background-image:url('${lpSrc(r,false)}')"><img src="${lpSrc(r,true)}" alt="" decoding="async"></button>`+(chip?`<span class="amchip">${esc(chip)}</span>`:'')+(L.length>1?`<span class="amphn">${L.length} photos</span>`:'')+'</div>'}
