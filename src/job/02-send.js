/* ---- Send: pack ---- */
async function jobPhotosOf(hid){try{return ((await lpTx('readonly',st=>st.getAll()))||[]).filter(r=>r&&r.h===hid&&Number.isFinite(r.at)&&r.full instanceof Blob&&r.thumb instanceof Blob).sort((a,b)=>a.at-b.at)}catch(e){return []}}
async function jobPack(){const J=AppCore.jobGet(),b=JSON.parse(J.before),a=J.after?JSON.parse(J.after):null;[b,a].forEach(o=>{if(o){delete o.brandFin;delete o.brandFinV}});
  const photos=[];for(const r of await jobPhotosOf(b.hid))photos.push({id:r.id,kind:'nameplate',sel:'out',sub:'oplate',h:r.h,u:r.u,at:r.at,w:r.w|0,ht:r.ht|0,type:'image/jpeg',full:await lsB64(r.full),thumb:await lsB64(r.thumb)});
  const nj=JP.L.filter(r=>r.h===b.hid).length;photos.push(...await jpPackOf(b.hid));// (v195) the job photos, each a 2048 px copy with its tag
  const name=jobNameClean(b.jobName),doc={kind:JOB_KIND,v:JOB_V,made:new Date().toISOString(),app:JOB_APP,name,house:{before:b,after:a,design:{auto:!!J.auto,from:String(J.from||'')}},photos};
  return {file:new File([JSON.stringify(doc)],jobFileName(name),{type:'application/json'}),n:photos.length,nj,label:jobLabel(b),hid:b.hid,ids:photos.map(p=>p.id)}}// (v197) hid, ids: what this file sends
async function jobSendStart(){const k=++JV.packing;JV.file=null;JV.err='';JV.msg='';jobPaint();
  try{const r=await jobPack();if(k!==JV.packing)return;JV.file=r}catch(e){if(k!==JV.packing)return;JV.err='The job couldn’t be packed. Nothing was sent.'}
  if(k===JV.packing){JV.packing=0;jobPaint()}}
async function jobShare(){const r=JV.file;if(!r||JV.busy||r.saved)return;const f=r.file;JV.busy=true;JV.msg='';jobPaint();
  try{const o=await fileOut(f);if(o.how==='shared')JV.msg=`Handed ${o.name} to the share menu.`;else if(o.how==='cancel')JV.msg='Share cancelled. Nothing was sent.';
    else{r.saved=true;JV.msg=fileOutSay(o,f)}// (v196) saved: the button says so, not Share
    if(o.how!=='cancel'){r.out=true;await jpMarkSent(r.hid,r.ids,o.how==='shared'?'share':'dl')}}// (v197) handed to the share menu or saved: this house's photos in the file count as sent
  catch(e){JV.msg='The file couldn’t be sent or saved. Try again.'}
  JV.busy=false;jobPaint()}
