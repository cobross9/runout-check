$('bPick').addEventListener('click',e=>{
  if(e.target.closest('#bClrMarks')){clearTimeout(_clr.t);
    if(!_clr.arm){_clr.arm=1;_clr.t=setTimeout(()=>{_clr.arm=0;if(!$('bPick').hidden)renderPick()},4000);renderPick();return}
    _clr.arm=0;_clr.undo={bStat:S.bStat||{},bNote:S.bNote||{},bDuct:S.bDuct||{}};S.bStat={};S.bNote={};S.bDuct=tightAtt()?Object.fromEntries([...ductPieces().map(p=>p.id),'ret'].map(id=>[id,{x:'ok',q:'round'}])):{};DUCTOK=false;tick();render();renderPick();
    _clr.t=setTimeout(()=>{_clr.undo=null;if(!$('bPick').hidden)renderPick()},10000);return}
  if(e.target.closest('#bClrUndo')){clearTimeout(_clr.t);const u=_clr.undo;_clr.undo=null;if(u){S.bStat=u.bStat;S.bNote=u.bNote;S.bDuct=u.bDuct||{};tick();render()}renderPick();return}
  const b=e.target.closest('[data-psel]');if(b)selectTarget(b.dataset.psel,b.dataset.psub)});
document.addEventListener('pointerdown',e=>{const p=$('bPick');if(!p.hidden&&!e.target.closest('#bPick')&&!e.target.closest('#bPoint'))p.hidden=true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-sdemo]');if(b)surgeDemo(b.dataset.sdemo)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-pdemo]');if(b)purDemo(b.dataset.pdemo)});// (v153) the purifier's
{let rq=0;window.addEventListener('resize',()=>{if(!PDEMO||rq)return;rq=requestAnimationFrame(()=>{rq=0;renderPur()})})}// (drawn again for the new size, from where it was)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PDEMO){e.stopImmediatePropagation();purEnd()}},true);
{let d0=null;document.addEventListener('pointerdown',e=>{d0=PDEMO&&!e.target.closest('[data-pdemo]')?[e.clientX,e.clientY,e.timeStamp]:null},true);
  document.addEventListener('pointerup',e=>{const q=d0;d0=null;if(q&&PDEMO&&Math.hypot(e.clientX-q[0],e.clientY-q[1])<12&&e.timeStamp-q[2]<700)setTimeout(()=>{if(PDEMO)purEnd()})})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hsdemo]');if(b)hsDemo(b.dataset.hsdemo)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SDEMO){e.stopImmediatePropagation();surgeEnd()}},true);// Esc ends the surge first (not the part, not presenting)
{let d0=null;document.addEventListener('pointerdown',e=>{d0=SDEMO&&!e.target.closest('[data-sdemo],#bZin,#bZout')?[e.clientX,e.clientY,e.timeStamp]:null},true);
  document.addEventListener('pointerup',e=>{const q=d0;d0=null;if(q&&SDEMO&&Math.hypot(e.clientX-q[0],e.clientY-q[1])<12&&e.timeStamp-q[2]<700)setTimeout(()=>{if(SDEMO)surgeEnd()})})}
