// ---- shrunk on the iPad: one decode, two sizes, JPEG (what the store takes, and what every iPad saves); the canvases let go at once
// (v173) `now`: the JPEG is made at once (the label's photo, kept on the device). toBlob leaves the work for a moment when the page has
// nothing else to do, and in Chrome, with the app's drawing moving, that moment was measured not coming for about 4 s a picture
const jpegNow=(c,q)=>{const u=c.toDataURL('image/jpeg',q),i=u.indexOf(','),j=u.indexOf(';');if(i<0||j<5||j>i)throw 0;const t=atob(u.slice(i+1)),a=new Uint8Array(t.length);for(let k=0;k<t.length;k++)a[k]=t.charCodeAt(k);return new Blob([a],{type:u.slice(5,j)})};
async function phShrink(f,now){const url=URL.createObjectURL(f),img=new Image();
  try{img.src=url;await img.decode();const W=img.naturalWidth,H=img.naturalHeight;if(!W||!H)throw 0;
    const one=async(max,q)=>{const k=Math.min(1,max/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(W*k));c.height=Math.max(1,Math.round(H*k));
      try{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);const b=now?jpegNow(c,q):await new Promise((res,rej)=>c.toBlob(v=>v?res(v):rej(0),'image/jpeg',q));
        if(!/^image\/(jpeg|png|webp)$/.test(b.type))throw 0;return {b,w:c.width,h:c.height}}finally{c.width=c.height=0}};
    const A=await one(PH_BIG,0.82),B=await one(PH_SM,0.72);return {full:A.b,thumb:B.b,w:A.w,h:A.h}}
  finally{URL.revokeObjectURL(url);img.removeAttribute('src')}}
// ---- start: the iPad's copy at once, then what's waiting, then the store's own list (live)
async function phStart(){const C=window.claude;if(!C||typeof C.use!=='function')return;
  try{const [as,db]=await Promise.all([C.use('assets'),C.use('db')]);PH.as=as;PH.db=db}catch(e){}
  if(!PH.as||!PH.db)return;
  try{const a=JSON.parse(localStorage.getItem(PH_LS)||'[]');if(Array.isArray(a))PH.L=a.filter(phOk).map(r=>Object.assign(phRec(r.id,r),r.p?{p:1}:{}))}catch(e){PH.L=[]}
  PH.gone=new Set(phDelList().map(d=>d.id));
  const Q=await phQAll();Q.forEach((v,id)=>{if(!v||!(v.full instanceof Blob)||!(v.thumb instanceof Blob)||!v.meta||!phOk(Object.assign({},v.meta,{id})))return;PH.q.set(id,v);if(!PH.L.some(r=>r.id===id))PH.L.push(Object.assign(phRec(id,v.meta),{p:1}))});
  PH.L=PH.L.filter(r=>!PH.gone.has(r.id)&&(!r.p||PH.q.has(r.id))).sort((x,y)=>x.at-y.at);
  PH.on=true;
  // the live list; one that dies because the platform's bridge stopped answering is started again (that's its only way back), a few times
  let subN=0;const sub=()=>{try{PH.db.collection('photos').onSnapshot(phSnap,e=>{PH.live=false;if(e&&e.code==='unavailable'&&subN++<5)setTimeout(sub,15e3*subN)})}catch(e){}};sub();
  render();phPump();phDelPump();
  window.addEventListener('online',()=>{clearTimeout(PH.retryT);phPump();phDelPump();phRedraw()});window.addEventListener('offline',()=>phRedraw());
  PH.ticker=setInterval(()=>{if(PH.live&&!document.hidden)phSweep()},6*3600e3)}
// the store's list: every photo on every device; the ones still going up here and the ones being deleted kept as they are
function phSnap(snap){const rows=[];PH.raw=new Set();
  for(const d of snap.docs){const v=d.data()||{};['a','t'].forEach(k=>{if(typeof v[k]==='string'&&v[k])PH.raw.add(v[k])});if(phOk(Object.assign({},v,{id:d.id})))rows.push(phRec(d.id,v))}
  const ids=new Set(rows.map(r=>r.id)),pend=PH.L.filter(r=>r.p&&!ids.has(r.id));
  PH.L=rows.filter(r=>!PH.gone.has(r.id)).concat(pend).sort((x,y)=>x.at-y.at);
  const was=PH.live;PH.live=!(snap.metadata&&snap.metadata.fromCache);phSaveLocal();phRedraw();
  if(PH.live&&!was)setTimeout(phSweep,4000)}
// ---- adding: shrunk, made room for (the 1,000 rule), kept on the iPad, then sent up
async function phAdd(files,sel,sub){if(!PH.on||!sel)return;const u=S.bUid||'',h=S.hid||'';let bad=0;
  for(const f of files.slice(0,12)){PH.msg=files.length>1?'Shrinking the photos…':'Shrinking the photo…';phRedraw();let P;
    try{P=await phShrink(f)}catch(e){bad++;continue}
    const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),r={id,a:'',t:'',at:Date.now(),h,u,sel,sub,w:P.w,hh:P.h,b:P.full.size+P.thumb.size,p:1};
    phRoom(1,r.b);const q={full:P.full,thumb:P.thumb,meta:phRec(id,r)};PH.q.set(id,q);await phQPut(id,q);PH.L.push(r);phSaveLocal()}
  PH.msg=bad?(bad>1?bad+' photos couldn\'t be opened.':'That photo couldn\'t be opened.')+' Try a JPEG, or a screenshot of it.':'';phRedraw();phPump();
  if(bad)setTimeout(()=>{PH.msg='';phRedraw()},7000)}
// the 1,000 rule (n: how many are about to be added), and the safety net under it: the photos never take more of the store than what's left
// after everything else in it (the manuals) and 50 MB to spare; past that the oldest go first too (as of the last listing, PH.usage). When
// even that couldn't make room (the manuals alone fill it), nothing is deleted and the note says the store is full
function phRoom(n,add){const L=phLive(),srt=L.slice().sort((x,y)=>x.at-y.at),drop=srt.slice(0,Math.max(0,L.length+n-PH_MAX)),U=PH.usage,max=U?+U.maxBytes||0:0;
  if(max){const B=r=>+r.b||0,up=L.filter(r=>!r.p).reduce((a,r)=>a+B(r),0),room=max-Math.max(0,(+U.bytes||0)-up)-PH_SPARE,need=+add||0;
    let tot=L.reduce((a,r)=>a+B(r),0)+need-drop.reduce((a,r)=>a+B(r),0);
    if(room>need)for(const r of srt){if(tot<=room)break;if(r.p||drop.includes(r))continue;drop.push(r);tot-=B(r)}}
  drop.forEach(phDrop)}
// one at a time: its preview, its photo, then its row (the row last, so a row always has its files); no signal, try again later
async function phPump(){if(PH.busy||!PH.on)return;const r=PH.L.find(x=>x.p&&PH.q.has(x.id)&&!PH.gone.has(x.id));if(!r)return;
  PH.busy=r.id;const q=PH.q.get(r.id);let ok=false;
  try{if(!q.t){q.t=(await PH.as.upload(q.thumb,{type:q.thumb.type||'image/jpeg'})).id;await phQPut(r.id,q)}
    if(!q.a){q.a=(await PH.as.upload(q.full,{type:q.full.type||'image/jpeg'})).id;await phQPut(r.id,q)}
    if(PH.gone.has(r.id)){[q.a,q.t].forEach(a=>{if(a)PH.as.delete(a).catch(()=>{})});PH.q.delete(r.id);await phQDel(r.id);PH.busy='';phPump();return}
    await PH.db.collection('photos').doc(r.id).set({a:q.a,t:q.t,at:r.at,h:r.h,u:r.u,sel:r.sel,sub:r.sub,w:r.w,hh:r.hh,b:r.b});
    ['a','t'].forEach(k=>{if(!PH.url[r.id+k])try{PH.url[r.id+k]=URL.createObjectURL(k==='a'?q.full:q.thumb)}catch(e){}});// this session keeps showing (and saving) its own copy
    {const F=Object.keys(PH.url).filter(k=>/a$/.test(k)&&k!==r.id+'a'&&!PH.q.has(k.slice(0,-1))),at=k=>{const x=PH.L.find(y=>y.id===k.slice(0,-1));return x?x.at:0};
      if(F.length>23)F.sort((x,y)=>at(x)-at(y)).slice(0,F.length-23).forEach(k=>{try{URL.revokeObjectURL(PH.url[k])}catch(e){}delete PH.url[k]})}
    r.a=q.a;r.t=q.t;delete r.p;PH.q.delete(r.id);await phQDel(r.id);PH.err='';PH.tries=0;ok=true}
  catch(e){const c=String(e&&e.code||'');PH.err=c==='quota_or_state'||c==='quota_exceeded'?'full':/^(upstream_auth|not_granted|capability_disabled|capability_removed)$/.test(c)?'auth':'net';PH.tries++}
  PH.busy='';phSaveLocal();phRedraw();
  if(ok){if(!PH.L.some(x=>x.p&&!PH.gone.has(x.id)))phUsage();phPump()}else{clearTimeout(PH.retryT);PH.retryT=setTimeout(phPump,Math.min(600e3,15e3*2**Math.min(5,PH.tries-1)))}}
// ---- deleting, for good
function phDrop(r){if(!r||PH.gone.has(r.id))return;PH.gone.add(r.id);const q=PH.q.get(r.id);
  phDelList(phDelList().concat([{id:r.id,a:r.a||(q&&q.a)||'',t:r.t||(q&&q.t)||''}]));
  PH.L=PH.L.filter(x=>x.id!==r.id);phSaveLocal();['a','t'].forEach(k=>{const u=PH.url[r.id+k];if(u){try{URL.revokeObjectURL(u)}catch(e){}delete PH.url[r.id+k]}});phDelPump()}
async function phDelPump(){if(PH.dbusy||!PH.on)return;const L=phDelList();if(!L.length)return;const d=L[0];PH.dbusy=1;
  try{const q=PH.q.get(d.id);if(q){if(PH.busy===d.id){PH.dbusy=0;setTimeout(phDelPump,3000);return}d.a=d.a||q.a||'';d.t=d.t||q.t||'';PH.q.delete(d.id);await phQDel(d.id)}
    await PH.db.collection('photos').doc(d.id).delete();
    for(const a of [d.a,d.t])if(a)await PH.as.delete(a);
    phDelList(phDelList().filter(x=>x.id!==d.id));if(!phDelList().length)phUsage()}
  catch(e){const c=String(e&&e.code||''),rest=phDelList().filter(x=>x.id!==d.id),never=/^(invalid_request|not_uploader)$/.test(c);PH.dbusy=0;
    if(never){phDelList(rest);phDelPump();return}phDelList(rest.concat([d]));setTimeout(phDelPump,c==='rate_limited'?60000:30000);return}
  PH.dbusy=0;phDelPump()}
// ---- the rule, on its own: past 30 days, past 1,000, and files nothing points at (see the head of this section)
async function phSweep(){if(!PH.on||!PH.live)return;const now=Date.now(),cut=now-PH_DAYS*864e5;let R=null;
  try{R=await PH.as.list();PH.usage=R.usage||PH.usage}catch(e){}
  phLive().filter(r=>r.at<cut).forEach(phDrop);phRoom(0);
  try{if(R&&PH.live&&!PH.busy){const keep=new Set(PH.raw);PH.L.forEach(r=>{if(r.a)keep.add(r.a);if(r.t)keep.add(r.t)});PH.q.forEach(q=>{if(q.a)keep.add(q.a);if(q.t)keep.add(q.t)});phDelList().forEach(d=>{if(d.a)keep.add(d.a);if(d.t)keep.add(d.t)});
      for(const x of (R.assets||[])){if(!x||x.contentType!=='image/jpeg'||keep.has(x.id))continue;const t=Date.parse(x.createdAt);if(!(now-t>2*864e5))continue;try{await PH.as.delete(x.id)}catch(e){break}}}}catch(e){}
  phRedraw()}
async function phUsage(){if(!PH.as)return;try{const R=await PH.as.list();PH.usage=R.usage||null}catch(e){}if(!$('phMan').hidden)phManPaint()}
