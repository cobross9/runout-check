/* ---- the panel ---- */
function jobShow(mode){const v=$('jobView');if(mode)JV.mode=mode;if(mode&&mode!=='leave'&&mode!=='send')JV.go=null;if(v.hidden){JV.back=document.activeElement;v.hidden=false}}
function jobClose(){JV.packing=0;JV.file=null;JV.P=null;JV.M=null;JV.sub='';JV.picks=null;JV.go=null;JV.mode='';JV.msg='';JV.err='';const v=$('jobView');v.hidden=true;v.innerHTML='';const b=JV.back;JV.back=null;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
function jobPick(){const i=$('jobFile');i.value='';i.click()}
const jobPbBox=()=>{const o=pbGet();if(!o)return '';const n=pbName(o);
  return `<div class="phmeter jobpb"><p><b>Put back</b> brings back <b>${esc(n)}</b>, the job replaced ${esc(jobDay(o.at))}, kept until ${esc(pbDate(pbUntil(o)))}. The job on screen, ${esc(jobLabelJ(AppCore.jobGet().before))}, takes its place, so you can switch back. Undo is cleared.</p><button type="button" class="cta jobsec" data-job="putback"${JV.busy?' disabled':''}>Put back ${esc(n)}</button></div>`};
function jobNameBox(){const cur=AppCore.jobGet(),n=AppCore.jobName(),fb=(()=>{try{const o=JSON.parse(cur.before);o.jobName='';return jobLabel(o)}catch(e){return ''}})();
  return `<label class="jobnm"><span>Job name</span><input id="jobNm" type="text" maxlength="60" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(n)}" placeholder="${esc(fb)}"></label><p class="note jobnote">Saved with this house and used in the file’s name.${n?'':' Empty: the systems’ names, brands and models are used.'}</p>`}
/* (v199) the line that opens the call card: on a phone the top bar has no room for its own button, so the card is here, above the job name */
function jobCallLine(){const w=callWho();return `<button type="button" class="jobphl" data-job="call"><span><b>Call</b> · ${w?esc(w):'empty'}</span><i aria-hidden="true">›</i></button>`}
/* (v195) the line that opens Job photos */
function jobPhLine(){const L=JP.L.filter(r=>r.h===S.hid),N=LP.L.filter(r=>r.h===S.hid),n=L.length+N.length,b=L.reduce((a,r)=>a+r.b,0)+N.reduce((a,r)=>a+lpBytes(r),0);
  return `<button type="button" class="jobphl" data-job="photos"><span><b>Job photos</b> · ${n?jobPl(n,'photo')+' · '+jobMB(b):'none yet'}</span><i aria-hidden="true">›</i></button>`}
function jobPaint(){const v=$('jobView');if(v.hidden)return;const m=JV.mode;let b='';
  const say=JV.err?`<p class="jobmsg bad" role="alert">${esc(JV.err)}</p>`:JV.msg?`<p class="jobmsg" role="status">${esc(JV.msg)}</p>`:'';
  if(m==='menu')b=jobCallLine()+jobNameBox()+jobPhLine()+say+awUndoBox()+`<div class="jobrow"><button type="button" class="cta" data-job="send">Send</button><button type="button" class="cta jobsec" data-job="pick">Open</button></div><p class="note">Send packs this job into one file for the share menu. Open reads a job file and shows what is in it before anything changes.</p>`+jobPbBox();
  else if(m==='send'){const r=JV.file;b=jobNameBox()+jobPhLine();
    if(JV.packing)b+=`<p class="jobmsg" role="status">Packing the job…</p>`;
    else if(r){const sz=r.file.size,sh=jobCanShare(r.file),big=sz>JOB_MAX,nm=sh&&!shareBig(r.file)&&!r.saved?shareForm(r.file).name:r.file.name;b+=`<div class="phmeter"><p><b>${esc(nm)}</b></p><p class="note">${esc(r.label)} · ${jobPl(r.n,'photo')} · ${jobMB(sz)}</p>`
      +(r.nj?`<p class="note">Photos in the file are 2048 pixels on the long side.</p>`:'')
      +(big?`<p class="note jpbad">This file is ${jobMB(sz)}. Runout Check opens job files up to ${jobMB(JOB_MAX)}, so another device won’t open it. Delete some of this job’s photos, then Send again.</p>`:sz>JOB_EMAIL?`<p class="note">This file is ${jobMB(sz)}, which may be too big to email.</p>`:'')+`</div>`
      +say+(r.saved?`<button type="button" class="cta" disabled>Saved to Downloads</button>`
        :`<button type="button" class="cta" data-job="share"${JV.busy||big?' disabled':''}>${sh&&!shareBig(r.file)?'Share':'Save to Downloads'} (${jobMB(sz)})</button>`
        +(sh&&shareBig(r.file)&&!big?`<p class="note">This file is more than the share menu takes (${jobMB(SHARE_MAX)}). It will be saved to the Downloads folder instead.</p>`
          :!sh&&navigator.maxTouchPoints>0?`<p class="note">This device’s share menu won’t take this file. It will be saved to the Downloads folder instead.</p>`:''))}
    else b+=say;
    if(JV.go&&r&&r.out)b+=`<button type="button" class="cta" data-job="lvback">Start the new house</button>`}// (v197) Send first, from the new-house offer
  else if(m==='leave')b=jobLeaveBox(say);
  else if(m==='open'){const P=JV.P;
    if(JV.busy&&!P)b=`<p class="jobmsg" role="status">Reading the file…</p>`;
    else if(!P)b=say+`<div class="jobrow"><button type="button" class="cta jobsec" data-job="pick">Choose another file</button></div>`+jobPbBox();
    else{const same=P.hid===S.hid,cur=AppCore.jobGet(),ident=same&&jobBrand(P.bj)===jobBrand(cur.before)&&(P.aj?!!cur.after&&jobBrand(P.aj)===jobBrand(cur.after):!cur.after),nw=P.photos.filter(p=>!P.have.has(p.id)).length,c=P.count;
      const notes=[];if(P.diff&&!same)notes.push(`${jobPl(P.diff,'photo')} already here ${P.diff===1?'has':'have'} a different tag on this device. This device’s ${P.diff===1?'tag':'tags'} will be kept.`);// (v198) the same house: Add what's new lists a changed tag, and Replace's warning says what Replace does
      if(P.bad)notes.push(`${jobPl(P.bad,'photo')} couldn’t be read and ${P.bad===1?'was':'were'} left out.`);if(P.other)notes.push(`${jobPl(P.other,'photo')} of a kind this version can’t show ${P.other===1?'was':'were'} left out.`);
      b=`<div class="phmeter"><p><b>${esc(P.name)}</b>${P.named?'':' <span class="note">(no job name)</span>'}</p><p class="note">Made ${esc(jobDay(P.made)||'at an unknown time')}${P.app?' · app '+esc(P.app):''} · ${jobMB(P.size)}</p>
        <ul class="jobsum"><li>${jobPl(c.sys,'system')}</li><li>${jobPl(c.rd,'reading')} entered</li><li>${jobPl(c.sc,'model and serial number')}</li><li>${jobPl(P.photos.length,'photo')}${P.photos.length?` (${P.photos.length-nw} already on this device)`:''}</li><li>Our Design: ${P.aj?'included':'not made yet'}</li></ul>${notes.map(t=>`<p class="note">${esc(t)}</p>`).join('')}</div>`+say;
      if(JV.mode==='open'&&JV.warn){const pb=pbGet(),cn=jobLabelJ(cur.before);
        b+=`<div class="phmeter jobwarn" role="alert"><p><b>Replace ${esc(cn)} with ${esc(P.name)}?</b></p><ul class="jobsum"><li>${esc(cn)} is kept for Put back: one tap brings it back.</li>${pb?`<li>The job kept for Put back now, ${esc(pbName(pb))}, will be let go.</li>`:''}<li>Undo is cleared. Put back is the way back.</li><li>No photo on this device is removed.</li>${P.diff?`<li>${jobPl(P.diff,'photo')} already here ${P.diff===1?'keeps its':'keep their'} tag on this device.</li>`:''}</ul>
          <button type="button" class="cta jobdanger" data-job="replace"${JV.busy?' disabled':''}>Replace</button><div class="jobrow"><button type="button" class="cta jobsec" data-job="sendfirst">Send ${esc(cn)} first</button><button type="button" class="cta jobsec" data-job="nowarn">Cancel</button></div></div>`}
      else if(same&&JV.sub==='list'&&JV.M)b=awListBox(JV.M,say);// (v198) the list of differences, in place of the summary
      else{if(ident)b+=`<p class="jobmsg" role="status">This file matches the job on screen. There is nothing to change.</p>`;
        if(same)b+=awSumBox();// (v198) Add what's new, for the same house: its summary and its button
        b+=`<button type="button" class="cta${same?' jobsec':''}" data-job="warn"${JV.busy||ident?' disabled':''}>Replace the job on screen</button>`
          +(!same?`<p class="note">Add what’s new works only for the same house as the job on screen. This file is a different house.</p>`:'')
          +`<div class="jobrow"><button type="button" class="cta jobsec" data-job="close">Cancel</button></div>`}}}
  else if(m==='done')b=say+awUndoBox()+`<div class="jobrow"><button type="button" class="cta" data-job="close">Done</button></div>`+jobPbBox();
  v.innerHTML=`<div class="phmhd"><h2>${m==='leave'?JOB_LVT[JV.why]||JOB_LVT.new:m==='send'?'Send this job':m==='open'||m==='done'?'Open a job':'Job file'}</h2><button type="button" data-job="close" aria-label="Close">✕</button></div><div class="phmb">${b}</div>`}
function jobNameSet(){const i=$('jobNm');if(!i)return;const ch=AppCore.setJobName(i.value);if(ch&&JV.mode==='send'){jobSendStart();return}
  // otherwise only the note changes: the panel isn't drawn again, so a tap on Send that took the focus from the field still lands
  const nt=$('jobView').querySelector('.jobnote');if(ch&&nt)nt.textContent='Saved with this house and used in the file’s name.'+(AppCore.jobName()?'':' Empty: the systems’ names, brands and models are used.')}
if($('jobView')){
  $('jobView').addEventListener('click',e=>{const pk=e.target.closest('[data-awp]');if(pk&&JV.M&&!JV.busy){const [i,w]=pk.dataset.awp.split(':'),L=JV.M.diff[+i];if(L){(JV.picks||(JV.picks={}))[L.k]=w;jobPaint()}return}// (v198) a pick on the list
    const b=e.target.closest('[data-job]');if(!b||b.disabled)return;const a=b.dataset.job;
    if(a==='close')jobClose();else if(a==='send'){JV.mode='send';jobSendStart()}else if(a==='pick')jobPick();else if(a==='share')jobShare();
    else if(a==='warn'){JV.warn=true;jobPaint()}else if(a==='nowarn'){JV.warn=false;jobPaint()}else if(a==='replace'){JV.warn=false;jobReplace()}
    else if(a==='sendfirst'){JV.warn=false;JV.P=null;JV.mode='send';jobSendStart()}else if(a==='lvsend'){JV.msg='';JV.err='';JV.mode='send';jobSendStart()}
    else if(a==='lvback'){JV.file=null;JV.msg='';JV.err='';JV.mode='leave';jobPaint()}else if(a==='lvkeep')jobLeaveGo(false);else if(a==='lvdel')jobLeaveGo(true);else if(a==='addnew')jobAddNew();else if(a==='awlist'){JV.sub='list';JV.msg='';JV.err='';jobPaint()}else if(a==='awback'){JV.sub='';JV.msg='';jobPaint()}else if(a==='awundo')jobAddUndo();else if(a==='putback')jobPutBack();else if(a==='photos'){jobClose();jpOpen('job')}else if(a==='call'){jobClose();callOpen()}});
  $('jobView').addEventListener('change',e=>{if(e.target.id==='jobNm')jobNameSet()});
  $('jobView').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='jobNm'){e.preventDefault();e.target.blur()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('jobView').hidden){e.preventDefault();e.stopImmediatePropagation();jobClose()}},true);
  $('jobFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f){JV.warn=false;jobOpenFile(f)}});
  // the phone's button in the top bar: the sheet; the iPad's pair in the rail: Send opens the panel at its Send step (the job name at its
  // top), Open goes straight to the file picker unless there's a job to put back, which the panel offers
  $('hJob').addEventListener('click',()=>{JV.warn=false;JV.P=null;JV.msg='';JV.err='';jobShow('menu');jobPaint()});
  document.querySelectorAll('[data-jobr]').forEach(b=>b.addEventListener('click',()=>{JV.warn=false;JV.P=null;JV.msg='';JV.err='';
    if(b.dataset.jobr==='send'){jobShow('send');jobSendStart()}else if(pbGet()){jobShow('menu');jobPaint()}else jobPick()}))}
if(window.__rc)window.__rc.job={pack:jobPack,read:jobRead,open:jobOpenFile,pb:pbGet,plan:awPlan,base:awBaseGet,JV:()=>JV};// (v198) plan, base, JV: for the checks
