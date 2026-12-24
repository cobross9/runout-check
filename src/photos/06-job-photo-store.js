/* ==================== (v195) Photo mode: photos taken in the app, kept on this device, carried by Send ====================
   From the user: his phone is his gathering tool and photos are most of what he gathers. The live camera (Scan) has a switch, Scan |
   Photo. On Photo the guide box and the reader rest and a shutter shows: each tap takes the largest picture the camera gives (a still
   where the browser has one, ImageCapture.takePhoto; else the video's own frame), saves it to the house on screen and leaves the camera
   open. A photo goes in untagged; a card over the picture offers a tag (which system, which part: the app's own parts in the order of
   its Point out list, the tags used most recently first), and stays until the next photo; the shutter is never under it.
   Kept in this browser's own storage ('runout-jobph': 'p' what each photo is, 'b' its picture and its preview, 'h' each house's record,
   so a tag never rewrites a picture); never sent anywhere except in a job file he sends. (v197, call photos) From the user: this app is
   not a customer record, ServiceTitan is. A photo is for the call he's on: showing the customer, and training his reader once the job
   file reaches his laptop. So a photo is kept as a 2048 px copy (the camera's original isn't kept), and the house's photos (job photos
   and nameplates) are offered for deletion with one tap when a new house starts; a sent house's photos go on their own 7 days after it
   leaves the screen, and photos never sent stay until he deletes them. Job photos: the house's photos by tag, the untagged first, to
   tag, open or delete; and every other house that still has photos, by its label, sent or never sent, to delete with two taps (not the
   one waiting in Put back). On his side only: never in Client view, the walkthrough or the option sheet, and not in Our Design. In a
   job file a photo is its 2048 px copy (kind 'job') */
var JP=null;JP={db:null,L:[],H:{},url:{},q:0,busy:false,last:'',lastWH:'',cmsg:'',tag:null,more:false,sel:'',arm:'',view:null,back:null,est:null,estAt:0,labT:0,open:false,from:'',tfull:false,msg:''};
const JP_T='Take photos',JP_S='Each tap saves a photo to the job on screen. Tagging is optional.',JP_LOW=500*1048576,JP_SM=400,JP_SEND=2048,JP_RT='runout-jp-tags',
  JP_FULL='There isn’t room on this device for this photo. It wasn’t saved. Delete some photos, then try again.';
function jpDb(){return JP.db||(JP.db=new Promise((res,rej)=>{let q;try{q=indexedDB.open('runout-jobph',1)}catch(e){rej(e);return}
  q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('p'))d.createObjectStore('p',{keyPath:'id'});if(!d.objectStoreNames.contains('b'))d.createObjectStore('b',{keyPath:'id'});if(!d.objectStoreNames.contains('h'))d.createObjectStore('h',{keyPath:'h'})};
  q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);q.onblocked=()=>rej(0)}).catch(e=>{JP.db=null;throw e}))}
/* one transaction over the stores named; fn gets the stores by name. A write that finds the storage full rejects with 'full' */
async function jpTx(names,mode,fn){if(mode==='readwrite'&&JP.tfull)throw 'full';const db=await jpDb();
  return new Promise((res,rej)=>{let out;const t=db.transaction(names,mode),st={};names.forEach(n=>{st[n]=t.objectStore(n)});
    t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>{const e=t.error;rej(e&&e.name==='QuotaExceededError'?'full':e||0)};try{out=fn(st)}catch(e){try{t.abort()}catch(e2){}}})}
const jpGetAll=n=>jpTx([n],'readonly',s=>{const r=s[n].getAll();return {get result(){return r.result}}}).then(o=>o.result||[]);
const jpOk=r=>isObj(r)&&typeof r.id==='string'&&/^j[a-z0-9]{6,40}$/.test(r.id)&&typeof r.h==='string'&&Number.isFinite(r.at);
async function jpStart(){try{const [L,H]=await Promise.all([jpGetAll('p'),jpGetAll('h')]);JP.L=L.filter(jpOk).map(r=>({id:r.id,h:r.h,u:typeof r.u==='string'?r.u:'',sel:typeof r.sel==='string'?r.sel:'',sub:typeof r.sub==='string'?r.sub:'',tn:typeof r.tn==='string'?r.tn:'',at:r.at,w:r.w|0,ht:r.ht|0,b:+r.b||0})).sort((a,b)=>a.at-b.at);
    JP.H={};H.forEach(o=>{if(isObj(o)&&typeof o.h==='string')JP.H[o.h]=jpHClean(o)})}catch(e){JP.L=[]}
  if(JP.L.length)render();jpEst();try{await LP_READY}catch(e){}JP.ready=true;JP.lastHid=S.hid;jpTrack()}
/* (v197) each house's record ('h'): its label; when its job was last handed to the share menu or saved (sent: {at, how 'share'|'dl'});
   when photos last came in for it by Open (op); the photos that went out in a sent file or came in by Open (ids: these count as sent);
   when it left the screen and wasn't waiting in Put back (off, 0 while it's on screen or in Put back) */
function jpHClean(o){o=isObj(o)?o:{};const s=o.sent;return {lab:typeof o.lab==='string'?o.lab:'',at:+o.at||0,sent:isObj(s)&&+s.at>0?{at:+s.at,how:s.how==='dl'?'dl':'share'}:null,
  op:+o.op>0?+o.op:0,ids:Array.isArray(o.ids)?o.ids.filter(x=>typeof x==='string').slice(0,5000):[],off:+o.off>0?+o.off:0}}
/* change a house's record: kept in memory at once (so two changes in a row both land), then stored */
async function jpHPut(h,patch){if(!h)return false;const o={...jpHClean(JP.H[h]),...patch};JP.H[h]=o;try{await jpTx(['h'],'readwrite',s=>{s.h.put({h,...o})});return true}catch(e){return false}}
/* a house's photos, sent or not: k 'none' (no photos), 'sent' (every one went out in a sent file or came in by Open), 'part' (some were added
   after that), 'never'; un: how many aren't sent */
function jpState(h){const R=JP.H[h]||{},ids=new Set(R.ids||[]),all=JP.L.filter(r=>r.h===h).concat(LP.L.filter(r=>r.h===h)),un=all.filter(r=>!ids.has(r.id)).length,was=!!(R.sent||R.op);
  return {k:!all.length?'none':!was?'never':un?'part':'sent',n:all.length,un,sent:R.sent||null,op:R.op||0,off:R.off||0}}
/* the latest of a send and an Open: what to say about it */
const jpLast=st=>st.sent&&(!st.op||st.sent.at>=st.op)?{t:st.sent.at,s:`Sent ${jobDay(st.sent.at)} (${st.sent.how==='dl'?'saved to Downloads':'share menu'})`}:st.op?{t:st.op,s:`Came in by Open ${jobDay(st.op)}`}:null;
function jpSentSay(st){const L=jpLast(st);if(!L)return 'Never sent from this device.';
  return st.un?`${L.s}, but ${jobPl(st.un,'photo')} ${st.un===1?'was':'were'} added after that.`:L.s+'. Nothing added since.'}
/* the photos still here that count as sent, with more added */
const jpIdsWith=(h,ids)=>{const have=new Set(JP.L.map(r=>r.id).concat(LP.L.map(r=>r.id))),s=new Set(((JP.H[h]||{}).ids||[]).filter(id=>have.has(id)));ids.forEach(id=>{if(have.has(id))s.add(id)});return [...s]};
async function jpMarkSent(h,ids,how){if(h)await jpHPut(h,{sent:{at:Date.now(),how},ids:jpIdsWith(h,ids||[])})}
async function jpMarkOpened(h,ids){if(h&&ids&&ids.length)await jpHPut(h,{op:Date.now(),ids:jpIdsWith(h,ids)})}
/* (v197) the house waiting in Put back */
const jpPbH=()=>{try{const o=pbGet();return o?String(JSON.parse(o.before).hid||''):''}catch(e){return ''}};
/* each time the house on screen or the one in Put back changes, and at start: a house that is neither gets the time it left (its 7 days
   start then; for the one let go from Put back, when it was let go), one that is either has it cleared; then the backstop runs */
function jpTrack(){JP.trk=(JP.trk||Promise.resolve()).then(jpTrack1).catch(()=>{});return JP.trk}
async function jpTrack1(){if(!JP.ready)return;const here=new Set([S.hid,jpPbH()].filter(Boolean)),now=Date.now(),hs=new Set(JP.L.map(r=>r.h).concat(LP.L.map(r=>r.h)));
  for(const h of hs){const off=(JP.H[h]||{}).off||0;if(here.has(h)){if(off)await jpHPut(h,{off:0})}else if(!off)await jpHPut(h,{off:now})}
  await jpNoPhotos(here,hs);await jpSweep(here,now)}
/* (v199) a house with no photos that is neither on screen nor waiting in Put back: its saved copy of the last file and its record (when it
   was sent, its label) go at once. They can hold a name and an address now, and nothing else would ever clear them. A house with photos
   keeps them until its photos go (jpDel) */
async function jpNoPhotos(here,hs){const gone=new Set(Object.keys(JP.H).filter(h=>!here.has(h)&&!hs.has(h)));
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(AW_BASE)){const h=k.slice(AW_BASE.length);if(h&&!here.has(h)&&!hs.has(h))gone.add(h)}}}catch(e){}
  if(!gone.size)return;const rec=[...gone].filter(h=>JP.H[h]);
  if(rec.length){try{await jpTx(['h'],'readwrite',s=>{rec.forEach(h=>s.h.delete(h))});rec.forEach(h=>{delete JP.H[h]})}catch(e){}}
  gone.forEach(h=>awBaseSet(h,null))}
/* the backstop: a house not on screen and not in Put back, every photo of it sent, that left the screen more than 7 days ago: its photos
   (job photos and nameplates) are deleted on their own, and Job photos says so once. A photo never sent is never deleted on its own */
const JP_AWAY=7*864e5,JP_AUTO='runout-jp-auto';
const jpAutoGet=()=>{try{const a=JSON.parse(localStorage.getItem(JP_AUTO)||'[]');return Array.isArray(a)?a.filter(isObj):[]}catch(e){return []}};
async function jpSweep(here,now){const hs=new Set(JP.L.map(r=>r.h).concat(LP.L.map(r=>r.h))),done=[];
  for(const h of hs){if(here.has(h))continue;const R=JP.H[h];if(!R||!R.off||now-R.off<=JP_AWAY)continue;const st=jpState(h);if(st.k!=='sent')continue;
    const L=jpLast(st),lab=R.lab||'An earlier house',ids=JP.L.filter(r=>r.h===h).map(r=>r.id).concat(LP.L.filter(r=>r.h===h).map(r=>r.id));
    if(await jpDel(ids))done.push({lab,n:ids.length,at:L?L.t:0,op:!!L&&!st.sent||!!L&&st.op>st.sent.at})}
  if(done.length){try{localStorage.setItem(JP_AUTO,JSON.stringify(jpAutoGet().concat(done).slice(-20)))}catch(e){}if(JP.open){jpAutoTake();jpPaint()}}}
/* the backstop's deletions, said once: taken when Job photos opens */
function jpAutoTake(){const a=jpAutoGet();if(!a.length)return;try{localStorage.removeItem(JP_AUTO)}catch(e){}
  JP.amsg='Deleted on their own, 7 days after they left the screen: '+a.map(o=>`${o.lab}, ${jobPl(o.n|0,'photo')}${o.at?(o.op?' (came in by Open ':' (sent ')+phDay(o.at)+')':''}`).join('; ')+'.'}
/* (v197) photos kept full size before v197: one tap makes each a 2048 px copy, as photos are kept now. One at a time */
const jpBigL=()=>JP.L.filter(r=>Math.max(r.w|0,r.ht|0)>JP_SEND);
async function jpShrinkAll(){const L=jpBigL();if(!L.length||JP.shr)return;JP.shr={i:0,n:L.length};JP.msg='';let freed=0,done=0,fail=0;
  for(const r of L){JP.shr.i++;if(JP.open)jpPaint();
    try{const o=await jpBlob(r.id);if(!o||!(o.full instanceof Blob)||!(o.thumb instanceof Blob)){fail++;continue}const D=await jpDecode(o.full);let c;try{c=await jpJpeg(D,JP_SEND,0.82)}finally{D.done()}
      const nb=c.b.size+o.thumb.size,m={id:r.id,h:r.h,u:r.u,sel:r.sel,sub:r.sub,tn:r.tn,at:r.at,w:c.w,ht:c.h,b:nb};
      await jpTx(['p','b'],'readwrite',s=>{s.p.put(m);s.b.put({id:r.id,full:c.b,thumb:o.thumb})});freed+=Math.max(0,r.b-nb);Object.assign(r,{w:c.w,ht:c.h,b:nb});jpUrlFree(r.id);done++}catch(e){fail++}}
  JP.shr=null;JP.msg=`Shrunk ${jobPl(done,'photo')} to 2048 px copies. Freed ${jobMB(freed)}.`+(fail?` ${jobPl(fail,'photo')} couldn’t be shrunk and ${fail===1?'was':'were'} left as before.`:'');
  jpEst(true);render();if(JP.open)jpPaint()}
