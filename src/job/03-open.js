/* ---- Open: read and check, changing nothing ---- */
const b64Bytes=s=>{if(typeof s!=='string'||!s||s.length>16e6||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))return null;try{const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a}catch(e){return null}};
const isJpeg=a=>!!a&&a.length>3&&a[0]===0xFF&&a[1]===0xD8&&a[2]===0xFF;
async function jpegSize(b){try{if(window.createImageBitmap){const bm=await createImageBitmap(b),w=bm.width,h=bm.height;if(bm.close)bm.close();return w>0&&h>0?{w,h}:null}
  const u=URL.createObjectURL(b),img=new Image();try{img.src=u;await img.decode();return img.naturalWidth?{w:img.naturalWidth,h:img.naturalHeight}:null}finally{URL.revokeObjectURL(u)}}catch(e){return null}}
const JOB_ERR={big:'This file is too large to open here.',notjob:'This isn’t a Runout Check job file. Nothing was changed.',damaged:'This file is damaged or incomplete. Nothing was changed.',
  newer:'This job was made by a newer version of Runout Check. Update the app, then open it again.',read:'The file couldn’t be read. Nothing was changed.'};
async function jobRead(file){if(!file)throw 'read';if(file.size>JOB_MAX)throw 'big';let txt='';try{txt=await file.text()}catch(e){throw 'read'}
  let doc=null;try{doc=JSON.parse(txt)}catch(e){throw /"kind"\s*:\s*"runout-job"/.test(txt.slice(0,200))?'damaged':'notjob'}txt='';
  if(!isObj(doc)||doc.kind!==JOB_KIND)throw 'notjob';if(!Number.isInteger(doc.v)||doc.v<1)throw 'damaged';if(doc.v>JOB_V)throw 'newer';
  const H=doc.house;if(!isObj(H)||!isObj(H.before))throw 'damaged';const hid=H.before.hid;if(typeof hid!=='string'||!/^h[a-z0-9]{4,40}$/.test(hid))throw 'damaged';
  const bj=AppCore.checkHouse(H.before);if(!bj)throw 'damaged';const bo=JSON.parse(bj);if(bo.hid!==hid)throw 'damaged';
  let aj=null;if(isObj(H.after)){const o={...H.after,hid};aj=AppCore.checkHouse(o)}
  const D=isObj(H.design)?H.design:{},auto=D.auto===true,from=typeof D.from==='string'?D.from.slice(0,40):'';
  const L=Array.isArray(doc.photos)?doc.photos.slice(0,1000):[],now=Date.now(),photos=[],seen=new Set();let other=0,bad=0,old=0;
  const tagOk=v=>typeof v==='string'&&v.length<=60&&/^[A-Za-z0-9:_-]*$/.test(v);// (v195) a job photo's tag: a system's id, a part's keys and its name
  for(const p of L){if(!isObj(p)){bad++;continue}const job=p.kind==='job';if(p.kind!=='nameplate'&&!job){other++;continue}
    if(typeof p.id!=='string'||!(job?/^j[a-z0-9]{6,40}$/:/^l[a-z0-9]{6,40}$/).test(p.id)||seen.has(p.id)||p.h!==hid||typeof p.u!=='string'||!(job&&p.u===''||/^u[a-z0-9]{4,40}$/.test(p.u))||!Number.isFinite(p.at)||p.at<=0||p.at>now+864e5){bad++;continue}
    if(job&&(!tagOk(p.sel)||!tagOk(p.sub)||typeof p.tn!=='string'||p.tn.length>80||!p.sel&&(p.u||p.sub||p.tn))){bad++;continue}
    const fa=b64Bytes(p.full),ta=b64Bytes(p.thumb);if(!isJpeg(fa)||!isJpeg(ta)||fa.length>12*1048576||ta.length>2*1048576){bad++;continue}
    const full=new Blob([fa],{type:'image/jpeg'}),thumb=new Blob([ta],{type:'image/jpeg'}),sz=await jpegSize(full);if(!sz||!(await jpegSize(thumb))){bad++;continue}
    seen.add(p.id);photos.push(job?{id:p.id,k:'job',h:hid,u:p.u,sel:p.sel,sub:p.sub,tn:p.tn.replace(/[<>\u0000-\u001f]/g,'').trim(),at:p.at,full,thumb,w:sz.w,ht:sz.h}:{id:p.id,h:hid,u:p.u,at:p.at,full,thumb,w:sz.w,ht:sz.h})}
  const have=new Set(await jobHave(photos.map(p=>p.id))),made=typeof doc.made==='string'&&!isNaN(new Date(doc.made))?doc.made:'';
  const app=typeof doc.app==='string'&&/^v\d{1,4}$/.test(doc.app)?doc.app:'';
  return {bj,aj,auto,from,hid,name:jobLabel(bo),named:!!jobNameClean(bo.jobName),made,app,photos,have,other,bad,old,diff:jpTagDiff(photos.filter(p=>p.k==='job')),count:jobCount(bo),size:file.size}}
async function jobHave(ids){if(!ids.length)return [];const j=new Set(JP.L.map(r=>r.id));try{const all=(await lpTx('readonly',st=>st.getAllKeys()))||[],s=new Set(all.map(String));return ids.filter(id=>s.has(id)||j.has(id))}catch(e){return ids.filter(id=>j.has(id))}}
/* photos in, by their id: one already here is left as it is. One transaction: all of them, or none. Returns the ids added */
async function jobPhotosIn(A){const add=[];if(!A.length)return add;const L=A.filter(r=>r.k!=='job'),J=A.filter(r=>r.k==='job');
  if(L.length)await lpTx('readwrite',st=>{for(const r of L){const q=st.count(r.id);q.onsuccess=()=>{if(!q.result){st.put({id:r.id,h:r.h,u:r.u,at:r.at,full:r.full,thumb:r.thumb,w:r.w,ht:r.ht});add.push(r.id)}}}});
  const set=new Set(add);L.forEach(r=>{if(set.has(r.id)&&!LP.L.some(x=>x.id===r.id))LP.L.push({id:r.id,h:r.h,u:r.u,at:r.at,full:r.full,thumb:r.thumb,w:r.w,ht:r.ht})});LP.L.sort((a,b)=>a.at-b.at);
  if(J.length){try{add.push(...await jpIn(J))}catch(e){await jobPhotosOut(add);throw e}}return add}// (v195) the job photos in their own store: both in, or neither
async function jobPhotosOut(ids){if(!ids.length)return;const l=ids.filter(id=>id[0]!=='j'),j=ids.filter(id=>id[0]==='j');
  if(l.length){try{await lpTx('readwrite',st=>{l.forEach(id=>st.delete(id))})}catch(e){}const s=new Set(l);LP.L=LP.L.filter(r=>!s.has(r.id))}
  if(j.length){try{await jpTx(['p','b'],'readwrite',s=>{j.forEach(id=>{s.p.delete(id);s.b.delete(id)})})}catch(e){}const s=new Set(j);JP.L=JP.L.filter(r=>!s.has(r.id))}}
