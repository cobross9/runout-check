/* ==================== (v194) Send and Open: the job on screen as one file ====================
   From the user: he gathers on his Android phone and finishes on his iPad. Send packs the job on screen into one file and hands it to the
   share menu (or, where the share menu won't take it, saves it to Downloads and says so); Open reads such a file, checks it, shows what is
   in it and changes nothing until he taps. (v195: no photo is left out for its age; the job photos travel as 2048 px copies with their
   tags, and one already here keeps the tag it has here. v197: a file handed to the share menu or saved marks the house as sent, with the
   photos in it; photos that come in by Open count as sent too, for the call-photos clean-up.)
   In the file (runout-job-<name>-<day>-<time>.json): {kind:'runout-job', v:1, made, app, name, house:{before, after, design:{auto, from}},
   photos:[{id, kind, sel, sub, h, u, at, w, ht, type, full, thumb}]} (v195: a job photo, kind 'job', with tn, its part's name, too). before / after: Your System and Our Design as stored ('runout-check',
   'runout-check-after'), the Runout screen's single duct with them; brand colours stay on each device (never in the file, never changed by
   Open). photos: this house's photos kept on this device, each JPEG as base64; today only the outside unit's nameplate photo (kind
   'nameplate'), the list made to carry other kinds later. v says how it's laid out: a file from a newer layout is turned away with a line
   saying so, an older one is read the way it was written.
   Everything read from a file is checked as a save is (loadSaved, through AppCore.checkHouse); a photo must be a JPEG that decodes, with
   its house's id. Nothing on the device is ever removed by Open: photos are added by their id (one already here is left as it is), so a
   file opened twice doubles nothing. Settings for this device and the library (lessons, manuals, saved runs, price list, scanned
   families) are never in the file and never touched.
   Open's choices: Replace the job on screen (after a warning; the job it replaces is kept for Put back, one level, and Put back swaps them,
   so a Put back can itself be put back), or (v198) Add what's new, which took the place of Add photos only (only for the same house:
   what the file has that this device doesn't, photos included, keeping what was done here; see its own notes below). 'runout-putback' holds the job kept for Put back until the
   next Replace or Put back takes its place */
const JOB_KIND='runout-job',JOB_V=1,JOB_APP='v205',JOB_MAX=60*1048576,JOB_EMAIL=25*1048576,PB_KEY='runout-putback';
const JV={mode:'',file:null,packing:0,P:null,msg:'',err:'',busy:false,back:null,M:null,sub:'',picks:null,undo:null};// (v198) M, sub, picks: Add what's new's plan, its list and the picks on it; undo: what its Undo takes back
const jobMB=b=>b>=1048576?(b/1048576).toFixed(b>=10485760?0:1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const jobDay=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'})+', '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const jobPl=(n,w)=>n+' '+w+(n===1?'':'s');
/* the name to show: the one typed, else each system's name, brand and model */
function jobLabel(o){if(!isObj(o))return 'A job with no name';const n=jobNameClean(o.jobName);if(n)return n;
  const U=Array.isArray(o.units)&&o.units.length?o.units:[o];
  const t=U.map((u,i)=>{if(!isObj(u))return '';const b=u.uBrand==='other'?String(u.uBrandX||''):(BRANDS.find(x=>x[0]===u.uBrand)||[])[1]||'';
    return [String(u.uName||'').trim()||'System '+(i+1),b,u.uModelO||u.uModelI||u.uModelC||''].map(x=>String(x).replace(/[<>]/g,'').trim()).filter(Boolean).join(' ')}).filter(Boolean).join(' · ');
  return t.slice(0,120)||'A job with no name'}
const jobLabelJ=j=>{try{return jobLabel(JSON.parse(j))}catch(e){return 'A job with no name'}};
/* what the summary counts: systems, readings entered (a reading not at its starting value, and the outdoor unit's capacitor, amps and
   volts as read), and the model and serial numbers on the cards. (v205) JOB_RF, the refrigerant part, counts once both pressures and
   the outdoor temperature are in */
const JOB_RD=['sup','ret','fdrop','cdrop','psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','inrush','dt','cRated','cMeas','cAmps','cVolts','gIn','gSec','gRise'],
  JOB_RF=new Set(['psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','dt']),JOB_RDO=['rH','rF','aH','aF','vH','vF'],JOB_SC=['uModelI','uSerialI','uModelO','uSerialO','uModelC','uSerialC'];
function jobCount(o){const U=isObj(o)&&Array.isArray(o.units)&&o.units.length?o.units:[o];let rd=0,sc=0;
  U.forEach(u=>{if(!isObj(u))return;const rf=rdIn(u);JOB_RD.forEach(k=>{if(k in u&&u[k]!==S_INIT[k]&&(rf||!JOB_RF.has(k)))rd++});if(isObj(u.bOut))JOB_RDO.forEach(k=>{if(u.bOut[k]!==''&&u.bOut[k]!=null)rd++});
    JOB_SC.forEach(k=>{if(typeof u[k]==='string'&&u[k].trim())sc++})});return {sys:U.length,rd,sc}}
/* brand colours are this device's own: the house that comes in takes them from the one on screen */
function jobBrand(j){if(!j)return j;const o=JSON.parse(j);o.brandFin=JSON.parse(JSON.stringify(S.brandFin||{}));o.brandFinV=S.brandFinV;return JSON.stringify(o)}
const jobSafe=n=>String(n||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9 _-]+/g,'').trim().replace(/[\s_]+/g,'-').replace(/-+/g,'-').slice(0,40).replace(/^-+|-+$/g,'');
function jobFileName(name){const d=new Date(),p=n=>String(n).padStart(2,'0'),day=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),s=jobSafe(name);
  return 'runout-job-'+(s?s+'-':'')+day+'-'+p(d.getHours())+p(d.getMinutes())+'.json'}
/* one file out: a download (the lesson export uses it too) */
function fileDownload(f){const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60e3)}
/* (v196) the share menu. Chrome (on Android, and Chromium anywhere) takes only certain file types: a .txt that is text/plain is one, a
   .json is not. Its canShare doesn't look at the type, so it says yes, and share() then refuses with NotAllowedError (Chromium's
   ShareServiceImpl permitted extensions and MIME types; navigator_share.cc). So there the same contents go to the share menu as a .txt,
   checked by Open exactly as a .json is. Safari (iPad) takes the .json, so it keeps it, and a download is always the .json. Chromium also
   refuses a share over 50 MB (kMaxSharedFileBytes), so a file that big goes straight to Downloads there */
const SHARE_MAX=50*1048576;
const shareTxt=()=>/Android/i.test(navigator.userAgent||'')||!!navigator.userAgentData;
const shareForm=f=>shareTxt()?new File([f],f.name.replace(/\.json$/i,'')+'.txt',{type:'text/plain'}):f;
const shareBig=f=>shareTxt()&&f.size>SHARE_MAX;
const jobCanShare=f=>{try{return navigator.maxTouchPoints>0&&!!navigator.share&&!!navigator.canShare&&navigator.canShare({files:[shareForm(f)]})}catch(e){return false}};
/* one file out: to the share menu where it takes it, else to Downloads. how: shared, cancel (nothing sent), failed (the share menu
   refused it, so it was saved), big (too big for the share menu, so it was saved), noshare (a touch device with no share menu for it, so it
   was saved) or saved (a computer: a plain download). name: the name it went out under */
async function fileOut(f){const t=navigator.maxTouchPoints>0;
  if(jobCanShare(f)){if(shareBig(f)){fileDownload(f);return {how:'big',name:f.name}}
    const s=shareForm(f);try{await navigator.share({files:[s],title:s.name});return {how:'shared',name:s.name}}
    catch(e){if(e&&e.name==='AbortError')return {how:'cancel',name:s.name}}
    fileDownload(f);return {how:'failed',name:f.name}}
  fileDownload(f);return {how:t?'noshare':'saved',name:f.name}}
/* what to say once a file has gone to Downloads */
function fileOutSay(o,f){const at=`saved to this device’s Downloads folder as ${o.name}.`,go=' Open the Files app, then Downloads, to send it.';
  return o.how==='failed'?`The share menu wouldn’t take the file, so it was ${at}${go}`:o.how==='big'?`At ${jobMB(f.size)} the file is more than the share menu takes (${jobMB(SHARE_MAX)}), so it was ${at}${go}`
    :o.how==='noshare'?`This device’s share menu won’t take this file, so it was ${at}${go}`:`Saved to your Downloads folder as ${o.name}.`}
