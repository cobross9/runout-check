/* the part's own strip, on his side only: under the part's row, the photos tagged to it on the system on screen */
function jpStrip(sel,sub){if(!JP||SHOW||phAft()||!sel)return '';sub=sub||'';const L=JP.L.filter(r=>r.h===S.hid&&r.u===S.bUid&&r.sel===sel&&r.sub===sub);if(!L.length)return '';clearTimeout(JP.fillT);JP.fillT=setTimeout(()=>jpFill(document),0);// the previews, once the strip is on the page
  return `<div class="phbox jpbox"><div class="phhd"><span class="olab">Your photos <i>· ${L.length}</i></span></div><div class="phstrip">${L.map(r=>`<button type="button" class="phth" data-jpopen="${esc(sel+'|'+sub)}" data-jpid="${r.id}" aria-label="${esc('Photo from '+phDay(r.at))}"><img data-jpimg="${r.id}" alt=""></button>`).join('')}</div></div>`}
/* ---- in a job file: a 2048 px copy of each of the house's photos, with its tag ---- */
async function jpPackOf(hid){const out=[];for(const r of JP.L.filter(x=>x.h===hid)){const o=await jpBlob(r.id);if(!o||!(o.full instanceof Blob)||!(o.thumb instanceof Blob))continue;
    let c;if(r.w>0&&r.ht>0&&Math.max(r.w,r.ht)<=JP_SEND)c={b:o.full,w:r.w,h:r.ht};// (v197) kept as a 2048 px copy already: carried as it is, not made smaller again
    else{const D=await jpDecode(o.full);try{c=await jpJpeg(D,JP_SEND,0.82)}finally{D.done()}}
    out.push({id:r.id,kind:'job',h:r.h,u:r.u,sel:r.sel,sub:r.sub,tn:r.tn,at:r.at,w:c.w,ht:c.h,type:'image/jpeg',full:await lsB64(c.b),thumb:await lsB64(o.thumb)})}return out}
/* in from a file, by id: one already here is left as it is (its tag too). One transaction: all or none. Returns the ids added */
async function jpIn(L){const add=[];if(!L.length)return add;const have=new Set(JP.L.map(r=>r.id));
  await jpTx(['p','b'],'readwrite',s=>{for(const r of L){if(have.has(r.id))continue;const m={id:r.id,h:r.h,u:r.u,sel:r.sel,sub:r.sub,tn:r.tn,at:r.at,w:r.w,ht:r.ht,b:r.full.size+r.thumb.size};s.p.put(m);s.b.put({id:r.id,full:r.full,thumb:r.thumb});add.push(m)}});
  add.forEach(m=>JP.L.push(m));JP.L.sort((a,b)=>a.at-b.at);return add.map(m=>m.id)}
const jpTagDiff=L=>L.filter(p=>{const r=JP.L.find(x=>x.id===p.id);return !!r&&(r.u!==p.u||r.sel!==p.sel||r.sub!==p.sub)}).length;
if(window.__rc)window.__rc.jp={J:()=>JP,full:on=>{JP.tfull=!!on},save:jpSave,del:jpDel,parts:jpParts,open:jpOpen,estimate:()=>JP.est,
  state:jpState,hput:jpHPut,track:jpTrack,shrink:jpShrinkAll,leave:houseLeave};// (v197) for the checks
jpStart();
