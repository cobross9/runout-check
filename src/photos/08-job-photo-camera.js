/* ---- taking one: the camera's still where there is one, else the video's frame; a preview made from it */
async function jpGrab(){const t=LV.track,vd=$('lblView').querySelector('video');let b=null;
  if(t&&t.readyState==='live'&&typeof window.ImageCapture==='function'){try{const ic=new ImageCapture(t);let o;
      try{const c=await ic.getPhotoCapabilities();if(c&&c.imageWidth&&c.imageWidth.max>0&&c.imageHeight&&c.imageHeight.max>0)o={imageWidth:c.imageWidth.max,imageHeight:c.imageHeight.max}}catch(e){}
      b=await ic.takePhoto(o)}catch(e){b=null}}
  if(!(b instanceof Blob)||!b.size||!/^image\//.test(b.type||'image/')){b=null;if(!vd||!vd.videoWidth)throw 'cam';const c=document.createElement('canvas');c.width=vd.videoWidth;c.height=vd.videoHeight;
    try{c.getContext('2d').drawImage(vd,0,0);b=await new Promise((res,rej)=>c.toBlob(v=>v?res(v):rej('cam'),'image/jpeg',0.92))}finally{c.width=c.height=0}}
  return b}
async function jpDecode(b){if(window.createImageBitmap){try{const bm=await createImageBitmap(b);return {src:bm,w:bm.width,h:bm.height,done(){if(bm.close)bm.close()}}}catch(e){}}
  const u=URL.createObjectURL(b),img=new Image();try{img.src=u;await img.decode()}catch(e){URL.revokeObjectURL(u);throw 'cam'}return {src:img,w:img.naturalWidth,h:img.naturalHeight,done(){URL.revokeObjectURL(u);img.removeAttribute('src')}}}
async function jpJpeg(D,max,q){const k=Math.min(1,max/Math.max(D.w,D.h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(D.w*k));c.height=Math.max(1,Math.round(D.h*k));
  try{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(D.src,0,0,c.width,c.height);const b=await new Promise((res,rej)=>c.toBlob(v=>v?res(v):rej('cam'),'image/jpeg',q));return {b,w:c.width,h:c.height}}finally{c.width=c.height=0}}
/* saved to the house it was taken in (v197, call photos): a 2048 px copy, made as Send makes it (so Send carries it as it is), and its
   preview. The camera's original isn't kept: photos are for the call he's on, and the copy is what Send and his reader use */
async function jpSave(raw,h){const D=await jpDecode(raw);if(!D.w||!D.h){D.done();throw 'cam'}
  try{const c=await jpJpeg(D,JP_SEND,0.82),th=(await jpJpeg(D,JP_SM,0.72)).b;
    const r={id:freshId('j'),h,u:'',sel:'',sub:'',tn:'',at:Date.now(),w:c.w,ht:c.h,b:c.b.size+th.size};
    await jpTx(['p','b'],'readwrite',s=>{s.p.put(r);s.b.put({id:r.id,full:c.b,thumb:th})});JP.L.push(r);return r}finally{D.done()}}
/* ---- the camera on Photo ---- */
function jpCamHTML(){return `<div class="jpcam"><p class="jpcnt" data-jpcnt role="status"></p><div class="jptag" data-jptag hidden></div></div></div>`
  +`<div class="lvseg" role="group" aria-label="Camera"><button type="button" data-lbv="mscan" aria-pressed="${!LB.pm}">Scan</button><button type="button" data-lbv="mphoto" aria-pressed="${!!LB.pm}">Photo</button></div>`}
function jpBarHTML(){return `<div class="jpbar"><button type="button" class="jplast" data-lbv="jplast" aria-label="Job photos" hidden><b data-jpn></b></button><button type="button" class="jpshut" data-lbv="shoot" aria-label="Take a photo"></button>`
  +`<span class="jpr"><button type="button" data-lbv="plight" aria-pressed="false" hidden>Light</button><button type="button" class="go" data-lbv="pdone">Done</button></span></div>`}
function jpMode(pm){const v=$('lblView');if(LB.mode!=='live'||LB.practice)return;LB.pm=!!pm;v.classList.toggle('pm',LB.pm);
  const t=v.querySelector('.lbvt b'),sb=v.querySelector('[data-lbsub]');if(t)t.textContent=LB.pm?JP_T:'Scan the label';if(sb)sb.textContent=LB.pm?JP_S:'Nothing is filled in until you tap Use.';
  v.querySelectorAll('[data-lbv="mscan"],[data-lbv="mphoto"]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.lbv==='mphoto')===LB.pm)));
  if(LB.pm){JP.tag=null;jpEst();jpCamUi()}else{JP.tag=null;jpCamUi();lvUi();if((LV.found.model||LV.nf.model)&&(LV.found.serial||LV.nf.serial))lvDone()}}
function jpCamAct(a){if(a==='mscan')jpMode(false);else if(a==='mphoto')jpMode(true);else if(a==='shoot'){if(LB.pm)jpShoot()}else if(a==='pdone')lblClose();else if(a==='plight'){lvLight().then(jpCamUi)}else if(a==='jplast')jpOpen('cam')}
function jpShoot(){if(LB.mode!=='live'||!LB.pm||!LV.stream)return;JP.q++;jpCamUi();if(!JP.busy)jpPump()}
async function jpPump(){JP.busy=true;
  while(JP.q>0&&LB.mode==='live'){JP.q--;const h=S.hid;let r=null;
    try{const raw=await jpGrab();if(LB.mode!=='live')break;r=await jpSave(raw,h)}catch(e){JP.cmsg=e==='full'?JP_FULL:'That photo couldn’t be taken. Try again.';JP.q=0}
    if(r){JP.last=r.id;JP.lastWH=r.w+' × '+r.ht;JP.cmsg='';JP.tag={id:r.id,u:S.bUid};JP.more=false;jpEst()}
    jpCamUi();jpTagPaint()}
  JP.q=0;JP.busy=false;jpCamUi();render()}
function jpCamUi(){if(LB.mode!=='live')return;const v=$('lblView'),c=v.querySelector('[data-jpcnt]'),L=jpMine(),n=L.length+jpPlates().length,b=L.reduce((a,r)=>a+r.b,0)+jpPlates().reduce((a,r)=>a+lpBytes(r),0);
  if(c){const t=JP.cmsg||[`${jpLab()||'This job'} · ${jobPl(n,'photo')} · ${jobMB(b)}`,JP.lastWH?'Last photo '+JP.lastWH:'',JP.busy?'Saving…':'',jpLowLine()].filter(Boolean).join(' · ');
    if(c.textContent!==t)c.textContent=t;c.classList.toggle('bad',!!JP.cmsg)}
  const lb=v.querySelector('[data-lbv="jplast"]');if(lb){const r=JP.L.find(x=>x.id===JP.last&&x.h===S.hid)||L[L.length-1];lb.hidden=!n;const nb=lb.querySelector('[data-jpn]');if(nb)nb.textContent=n;lb.setAttribute('aria-label',`Job photos: ${jobPl(n,'photo')}. Open them`);
    if(r&&lb.dataset.id!==r.id){lb.dataset.id=r.id;jpUrl(r.id,false).then(u=>{if(u&&lb.dataset.id===r.id)lb.style.backgroundImage=`url('${u}')`})}}
  const sh=v.querySelector('[data-lbv="shoot"]');if(sh){sh.classList.toggle('busy',JP.busy);sh.disabled=!LV.stream}
  const pl=v.querySelector('[data-lbv="plight"]');if(pl){pl.hidden=!LV.canTorch||!LV.stream;pl.setAttribute('aria-pressed',String(LV.torch));pl.textContent=LV.torch?'Light off':'Light'}}
