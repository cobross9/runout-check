async function jobPutBack(){const o=pbGet();if(!o||JV.busy)return;JV.busy=true;JV.err='';
  let bj=null,aj=null;try{bj=AppCore.checkHouse(JSON.parse(o.before));if(bj&&typeof o.after==='string')aj=AppCore.checkHouse({...JSON.parse(o.after),hid:JSON.parse(bj).hid})}catch(e){bj=null}
  if(!bj){try{localStorage.removeItem(PB_KEY)}catch(e){}JV.busy=false;JV.err='The job kept for Put back couldn’t be read, so it was let go. Nothing on screen changed.';jobPaint();return}
  const name=jobLabelJ(bj),was=jobLabelJ(AppCore.jobGet().before);
  try{await jobSwap({before:bj,after:aj,auto:!!o.auto,from:String(o.from||'')},[]);JV.P=null;JV.mode='done';JV.msg=`Put back ${name}. ${was} is kept for Put back now, so one tap switches back.`}
  catch(e){JV.err=e==='full'?JOB_FULL:'Put back didn’t work. Nothing was changed.'}
  JV.busy=false;jobPaint()}
async function jobOpenFile(file){if(!file)return;JV.mode='open';JV.P=null;JV.M=null;JV.sub='';JV.picks=null;JV.err='';JV.msg='';JV.busy=true;jobShow();jobPaint();
  try{JV.P=await jobRead(file)}catch(e){JV.err=JOB_ERR[typeof e==='string'&&JOB_ERR[e]?e:'damaged']}
  JV.busy=false;jobPaint()}
/* ---- (v197) call photos: before a new house replaces the one on screen (Start a new house; Reset layout or a sample on a house of one
   system), the house's photos are offered for deletion with one tap. Sent with nothing added since: Delete, Keep, Cancel. Never sent, or
   photos added after the send: Send first, Delete anyway, Keep for now. A house with no photos goes straight on, as before ---- */
const JOB_LVT={new:'Start a new house',reset:'Reset layout',sample:'Load a sample'};
function houseLeave(why,go){const h=S.hid;if(!h||!jpState(h).n||!JP.ready){go();return}
  clearTimeout(JP.labT);jpLabSave();// its label for the clean-up list, kept now while it's still on screen
  JV.go=go;JV.why=why;JV.P=null;JV.warn=false;JV.file=null;JV.msg='';JV.err='';jobShow('leave');jobPaint()}
function jobLeaveBox(say){const h=S.hid,st=jpState(h),nP=JP.L.filter(r=>r.h===h).length,nN=LP.L.filter(r=>r.h===h).length,ok=st.k==='sent',dis=JV.busy?' disabled':'';
  let b=(JV.why&&JV.why!=='new'?`<p class="note">On a house of one system, ${JV.why==='reset'?'Reset layout':'a sample'} starts a new house.</p>`:'')
    +`<div class="phmeter"><p><b>${esc(jpLab()||'The house on screen')}</b></p><p class="note">${jobPl(st.n,'photo')} · ${jobPl(nP,'job photo')}, ${jobPl(nN,'nameplate')} · ${jobMB(jpHouse(h).b)}</p>`
    +`<p class="note${ok?'':' jpbad'}">${esc(jpSentSay(st))}</p><p class="note">Sent means handed to the share menu or saved. Check it opened on the other device before deleting.</p></div>`+say;
  if(ok)b+=`<button type="button" class="cta" data-job="lvdel"${dis}>Delete ${jobPl(st.n,'photo')}, start the new house</button><button type="button" class="cta jobsec" data-job="lvkeep"${dis}>Keep photos, start the new house</button><button type="button" class="cta jobsec" data-job="close">Cancel</button>`;
  else b+=`<button type="button" class="cta" data-job="lvsend"${dis}>Send first</button><button type="button" class="cta jobdanger" data-job="lvdel"${dis}>Delete anyway (${jobPl(st.n,'photo')})</button><button type="button" class="cta jobsec" data-job="lvkeep"${dis}>Keep for now</button>`
    +`<p class="note">Keep for now: the photos stay, marked not sent in Job photos, under Other houses.</p>`;
  return b+`<p class="note">Label lessons are not touched. Undo brings the house back, but not deleted photos.</p>`}
async function jobLeaveGo(del){const go=JV.go;if(!go||JV.busy)return;
  if(del){const h=S.hid,ids=JP.L.filter(r=>r.h===h).map(r=>r.id).concat(LP.L.filter(r=>r.h===h).map(r=>r.id));JV.busy=true;JV.err='';jobPaint();const ok=await jpDel(ids);JV.busy=false;
    if(!ok){JV.err='Those photos couldn’t be deleted. Nothing changed.';jobPaint();return}}
  jobClose();go()}
