/* ---- Put back: the job a Replace took off the screen ---- */
/* (v199) a job is kept for Put back 7 days from when it went in; then it is let go as a Replace lets it go (its house's photos start their
   own 7 days, and a house with none has its saved copy and record cleared: jpTrack). From the user: it can hold a name and an address now */
const PB_DAYS=7*864e5,pbUntil=o=>(+o.at||0)+PB_DAYS;
function pbGet(){let o=null;try{o=JSON.parse(localStorage.getItem(PB_KEY)||'null')}catch(e){o=null}if(!isObj(o)||typeof o.before!=='string')return null;
  if(!(+o.at>0)||Date.now()>pbUntil(o)){try{localStorage.removeItem(PB_KEY)}catch(e){}setTimeout(()=>{if(typeof jpTrack==='function')jpTrack()},0);return null}return o}
const pbName=o=>o?jobLabelJ(o.before):'';
const pbDate=t=>{try{return new Date(t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}catch(e){return ''}};
/* the screen after a job comes in: nothing picked, the view fitted afresh, the label reader closed */
function jobShown(){if(LB.mode)lblClose();PLOOK=null;buildSel='';buildSub='';_spot.prev=_spot.back=null;bZ.scale=0;DUCTOK=false;for(const k of Object.keys(UPH))delete UPH[k];render();if(AMV)ampPaint(true)}
/* swap the job on screen for J ({before, after, auto, from}), keeping the one on screen for Put back. Storage full: nothing changes */
async function jobSwap(J,photos){clearTimeout(JP.labT);await jpLabSave();const cur=AppCore.jobGet(),prev=(()=>{try{return localStorage.getItem(PB_KEY)}catch(e){return null}})();
  const keep={v:1,at:Date.now(),before:cur.before,after:cur.after,auto:!!cur.auto,from:String(cur.from||'')};let added=[];
  try{added=await jobPhotosIn(photos||[])}catch(e){throw 'full'}
  try{localStorage.setItem(PB_KEY,JSON.stringify(keep))}catch(e){await jobPhotosOut(added);throw 'full'}
  try{AppCore.jobPut(jobBrand(J.before),J.after?jobBrand(J.after):null,J.auto,J.from);AW_HIST.u.length=AW_HIST.r.length=0}
  catch(e){try{if(prev==null)localStorage.removeItem(PB_KEY);else localStorage.setItem(PB_KEY,prev)}catch(e2){}await jobPhotosOut(added);throw 'full'}
  jobShown();jpTrack();return added}// (v197) the house let go from Put back starts its 7 days now
const JOB_FULL='There isn’t room on this device. Nothing was changed.';
const jobDiffSay=P=>P&&P.diff?` ${jobPl(P.diff,'photo')} ${P.diff===1?'has':'have'} a different tag on this device; this device’s ${P.diff===1?'tag was':'tags were'} kept.`:'';
async function jobReplace(){const P=JV.P;if(!P||JV.busy)return;JV.busy=true;JV.err='';JV.msg='';const was=jobLabelJ(AppCore.jobGet().before);
  try{const add=await jobSwap({before:P.bj,after:P.aj,auto:P.auto,from:P.from},P.photos);JV.P=null;JV.mode='done';awBasePut(P.hid,P);JV.undo=null;await jpMarkOpened(P.hid,P.photos.map(p=>p.id));// (v198) the copy Add what's new compares with
    JV.msg=`Opened ${P.name}.`+(add.length?` Added ${jobPl(add.length,'photo')}.`:'')+jobDiffSay(P)+` ${was} is kept for Put back.`}
  catch(e){JV.mode='open';JV.err=e==='full'?JOB_FULL:'The job couldn’t be opened. Nothing was changed.'}
  JV.busy=false;jobPaint()}
