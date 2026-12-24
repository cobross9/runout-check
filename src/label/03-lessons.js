/* ---- (v191) lessons, for training the reader on the tech's own plates. One for the model and one for the serial each time Use (or
   Save lesson in a practice scan) is tapped: the close-up strip the reader read for it (js/label.js: rep.model.strip, with rep.model.cut
   saying where its value sits in it and what that strip read), the text the tech confirmed, what the reader had reported, and whether
   it was changed under Fix. A value with no strip that was read has no lesson. Kept in this browser's own storage ('runout-lessons'),
   apart from the job and from the kept label photo: no whole photo, no place, nothing sent anywhere, and no time limit: they stay until
   the tech exports or deletes them (Equipment screen, Label lessons). Saving runs after Use is done and never holds it up; if it fails,
   one line says so. localStorage runout-lessons-on: '0' when saving is switched off ---- */
const LS={db:null,L:[],arm:false,armT:0,exp:null,msg:'',busy:false},LSON='runout-lessons-on';
const lsOn=()=>{try{return localStorage.getItem(LSON)!=='0'}catch(e){return true}};
function lsDb(){return LS.db||(LS.db=new Promise((res,rej)=>{let q;try{q=indexedDB.open('runout-lessons',1)}catch(e){rej(e);return}q.onupgradeneeded=()=>{q.result.createObjectStore('l',{keyPath:'id'})};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);q.onblocked=()=>rej(0)}).catch(e=>{LS.db=null;throw e}))}
async function lsTx(mode,fn){const db=await lsDb();return new Promise((res,rej)=>{let rq=null;const t=db.transaction('l',mode);t.oncomplete=()=>res(rq?rq.result:undefined);t.onerror=t.onabort=()=>rej(t.error);rq=fn(t.objectStore('l'))||null})}
/* which values on the result screen would make a lesson: a strip that was read, and text on the screen for it */
const lsWho=(rep,v)=>rep&&v?['model','serial'].filter(k=>{const f=lbF(rep,k);return f&&f.strip&&f.cut&&f.strip.width&&lblTxt(v[k])&&!(rep===LB.rep&&lbPend(k))}):[];// (v192) a near-miss too, once confirmed or changed
/* taken at the tap, before the screen (and its strips) goes: a copy of each strip, which is quick */
function lsTake(rep,v,fix,prac){if(!lsOn())return [];return lsWho(rep,v).map(k=>{const f=lbF(rep,k),s=f.strip,c=document.createElement('canvas');c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);
  const text=lblTxt(v[k]),read=lblTxt(f.v);return {field:k,text,read,saw:lblTxt(f.cut.read),changed:!!fix&&text!==read,prac:!!prac,cv:c,a:f.cut.a,b:f.cut.b}})}
const lsBlob=c=>new Promise((res,rej)=>{try{c.toBlob(b=>b?res(b):rej(0),'image/png')}catch(e){rej(e)}});
const lsId=()=>'ls-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
/* saved: the strip as it was read, and the line cut from it where the value's words start and end (the label left of it, read only as
   context, cut off), so the line picture and the text match */
async function lsSave(T){if(!T.length)return true;const rows=[];
  try{for(const t of T){const c=t.cv,pad=Math.round(c.height*0.25),x0=Math.max(0,Math.floor(t.a-pad)),x1=Math.min(c.width,Math.ceil(t.b+pad)),lc=document.createElement('canvas');lc.width=Math.max(4,x1-x0);lc.height=c.height;
      lc.getContext('2d').drawImage(c,x0,0,lc.width,c.height,0,0,lc.width,c.height);const img=await lsBlob(lc),strip=await lsBlob(c);lc.width=lc.height=0;
      rows.push({id:lsId(),at:Date.now(),field:t.field,text:t.text,read:t.read,saw:t.saw,changed:t.changed,prac:t.prac,img,strip})}
    await lsTx('readwrite',st=>{rows.forEach(r=>st.put(r))});rows.forEach(r=>LS.L.push({id:r.id,field:r.field,prac:r.prac,changed:r.changed}));LS.msg='';lsPaint();return true}
  catch(e){return false}finally{T.forEach(t=>{t.cv.width=t.cv.height=0})}}
/* the one line when a lesson from a job scan wasn't kept: under the line Use left, or on its own */
function lsFail(){const b=$('scanMsg'),m='The lesson from this scan wasn’t kept.';const p=b&&!b.hidden&&b.querySelector('.emw');if(p)p.insertAdjacentHTML('afterend',`<p class="emw lsfail">${m}</p>`);else scanSay({html:m})}
async function lsStart(){try{const all=(await lsTx('readonly',st=>st.getAll()))||[];LS.L=all.map(r=>({id:r.id,field:r.field,prac:!!r.prac,changed:!!r.changed}))}catch(e){LS.L=[]}lsPaint()}
/* the place: Equipment screen, under Models you've scanned. How many, Export, Delete all (two taps), saving on or off */
function lsPaint(){const el=$('lsBox');if(!el)return;const L=LS.L,n=L.length,nm=L.filter(r=>r.field==='model').length,np=L.filter(r=>r.prac).length,nc=L.filter(r=>r.changed).length,on=lsOn(),pl=(k,w)=>k+' '+w+(k===1?'':'s');
  const ex=LS.exp&&LS.exp.ids.length?`<div class="lsoffer"><p class="note" style="margin:0">${esc(LS.exp.say)} Clear the ${pl(LS.exp.ids.length,'lesson')} that went into it from this device?</p><div class="lsrow"><button type="button" class="cta" data-ls="clear" style="margin:0">Clear them</button><button type="button" class="cta" data-ls="keep" style="margin:0;background:var(--chip);color:var(--ink)">Keep them</button></div></div>`:'';
  el.innerHTML=`<p class="lscount"><b>${n?pl(n,'lesson')+' saved':'No lessons saved'}</b>${n?` · ${nm} model${nm===1?'':'s'}, ${n-nm} serial${n-nm===1?'':'s'}${nc?` · ${nc} changed under Fix`:''}${np?` · ${np} from practice scans`:''}`:''}</p>`
    +ex+`<div class="lsrow"><button type="button" class="cta" data-ls="export" style="margin:0"${n&&!LS.busy?'':' disabled'}>${LS.busy?'Exporting…':'Export'}</button><button type="button" class="cta lsdel${LS.arm?' arm':''}" data-ls="del" style="margin:0"${n?'':' disabled'}>${LS.arm?'Tap again to delete all':'Delete all'}</button></div>`
    +`<label class="lbvchk lson"><input type="checkbox" data-ls="on"${on?' checked':''}> Save lessons</label>`+(on?'':'<p class="note" style="margin:4px 0 0">Saving is off: Use and Save lesson keep nothing.</p>')+(LS.msg?`<p class="note lsmsg" role="status">${esc(LS.msg)}</p>`:'')}
const lsB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
/* Export: every lesson in one file, runout-lessons-<day>.json, to move to the PC (tools/lesson-unpack.py). On an iPad or a phone it goes
   to the share sheet (Save to Files, AirDrop); elsewhere it downloads. (v196) It goes out the way Send's file does (fileOut): on Android the
   share menu gets the same contents as a .txt, and where sharing fails it is saved to Downloads. Then the tech is offered to clear the
   lessons that went into it */
async function lsExport(){if(LS.busy)return;LS.busy=true;LS.msg='';LS.exp=null;lsPaint();let ok=false,ids=[],say='';
  try{const all=((await lsTx('readonly',st=>st.getAll()))||[]).sort((a,b)=>a.at-b.at);if(!all.length)throw 0;const items=[];
    for(const r of all)items.push({id:r.id,at:new Date(r.at).toISOString(),field:r.field,text:r.text,read:r.read,saw:r.saw||'',changed:!!r.changed,practice:!!r.prac,line:await lsB64(r.img),strip:await lsB64(r.strip)});
    const day=new Date().toISOString().slice(0,10),name='runout-lessons-'+day+'-'+all.length+'.json',f=new File([JSON.stringify({kind:'runout-lessons',v:1,made:new Date().toISOString(),lessons:items})],name,{type:'application/json'});
    ids=all.map(r=>r.id);
    const o=await fileOut(f);if(o.how==='cancel')LS.msg='Export cancelled. Nothing was cleared.';else{ok=true;say=o.how==='shared'?`Exported ${o.name}.`:fileOutSay(o,f)}}
  catch(e){if(!LS.msg)LS.msg='The export didn’t finish. Nothing was cleared.'}
  LS.busy=false;if(ok)LS.exp={ids,say};lsPaint()}
async function lsDelete(ids){const set=ids?new Set(ids):null;try{await lsTx('readwrite',st=>{if(set)set.forEach(id=>st.delete(id));else st.clear()});LS.L=set?LS.L.filter(r=>!set.has(r.id)):[];LS.msg=set?'Cleared the exported lessons.':'All lessons deleted.'}catch(e){LS.msg='They couldn’t be deleted. Try again.'}LS.exp=null;lsPaint()}
if($('lsBox')){$('lsBox').addEventListener('click',e=>{const b=e.target.closest('button[data-ls]');if(!b||b.disabled)return;const a=b.dataset.ls;
    if(a==='export'){LS.arm=false;lsExport()}
    else if(a==='del'){if(!LS.arm){LS.arm=true;LS.msg='';lsPaint();clearTimeout(LS.armT);LS.armT=setTimeout(()=>{if(LS.arm){LS.arm=false;lsPaint()}},4000);return}LS.arm=false;clearTimeout(LS.armT);lsDelete(null)}
    else if(a==='clear'&&LS.exp)lsDelete(LS.exp.ids);else if(a==='keep'){LS.exp=null;LS.msg='';lsPaint()}});
  $('lsBox').addEventListener('change',e=>{const i=e.target;if(!i.matches('input[data-ls="on"]'))return;try{if(i.checked)localStorage.removeItem(LSON);else localStorage.setItem(LSON,'0')}catch(err){}LS.msg='';lsPaint()});
  lsStart()}
