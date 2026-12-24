/* the house on screen: its photos (job photos and nameplates), and its label (the job name, else each system's name, brand and model) */
const jpMine=()=>JP.L.filter(r=>r.h===S.hid);
const jpPlates=()=>LP.L.filter(r=>r.h===S.hid);
const lpBytes=r=>((r.full&&r.full.size)||0)+((r.thumb&&r.thumb.size)||0);
function jpLab(){try{const U=(S.units||[]).map((u,i)=>i===S.unitIx?S:u);return jobLabel({jobName:S.jobName,units:U.length?U:[S]})}catch(e){return ''}}
function jpHouse(h){const P=JP.L.filter(r=>r.h===h),N=LP.L.filter(r=>r.h===h),all=P.map(r=>r.at).concat(N.map(r=>r.at));return {n:P.length+N.length,b:P.reduce((a,r)=>a+r.b,0)+N.reduce((a,r)=>a+lpBytes(r),0),a0:Math.min(...all),a1:Math.max(...all)}}
/* after each render: the house's label kept for the clean-up list (only a house that has photos), and the photos' previews filled in */
function jpAfter(){if(!JP)return;jpFill(document);clearTimeout(JP.labT);JP.labT=setTimeout(jpLabSave,1500);if(JP.ready&&S.hid!==JP.lastHid){JP.lastHid=S.hid;jpTrack()}}// (v197) a house left the screen (new house, Reset, a sample, Undo, Open)
async function jpLabSave(){const h=S.hid;if(!h||(!JP.L.some(r=>r.h===h)&&!LP.L.some(r=>r.h===h)))return;const lab=jpLab();if(!lab||(JP.H[h]&&JP.H[h].lab===lab))return;
  await jpHPut(h,{lab,at:Date.now()})}
/* how much room is left for this app (the browser's own estimate) */
async function jpEst(force){if(!navigator.storage||!navigator.storage.estimate)return;if(!force&&Date.now()-JP.estAt<15000)return;JP.estAt=Date.now();
  try{const e=await navigator.storage.estimate();JP.est={free:Math.max(0,(+e.quota||0)-(+e.usage||0)),usage:+e.usage||0};if(LB.mode==='live')jpCamUi();if(JP.open)jpPaint()}catch(e){}}
const jpGB=b=>b>=1073741824?(b/1073741824).toFixed(1)+' GB':jobMB(b);
const jpLow=()=>!!JP.est&&JP.est.free<JP_LOW;
const jpLowLine=()=>jpLow()?`Space on this device is getting low: about ${jpGB(JP.est.free)} left.`:'';
/* ---- the pictures: a preview's address, made once; the full picture only for the one open */
async function jpBlob(id){try{const o=await jpTx(['b'],'readonly',s=>{const r=s.b.get(id);return {get result(){return r.result}}});return o.result||null}catch(e){return null}}
async function jpUrl(id,big){const k=id+(big?'a':'t');if(JP.url[k])return JP.url[k];const o=await jpBlob(id);const b=o&&(big?o.full:o.thumb);if(!(b instanceof Blob))return '';if(JP.url[k])return JP.url[k];return JP.url[k]=URL.createObjectURL(b)}
function jpUrlFree(id){['a','t'].forEach(k=>{const u=JP.url[id+k];if(u){try{URL.revokeObjectURL(u)}catch(e){}delete JP.url[id+k]}})}
function jpFill(root){if(!root||!root.querySelectorAll)return;root.querySelectorAll('img[data-jpimg]:not([src])').forEach(async img=>{const id=img.dataset.jpimg,u=await jpUrl(id,false);if(u&&img.isConnected&&!img.getAttribute('src'))img.src=u})}
