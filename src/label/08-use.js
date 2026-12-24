/* Use: the values on the screen go through applyLabel; an outside unit's photo is kept (with the job's photos where they exist, else on this device) */
/* (v176) what Use filled in, in one short line: the card, then the model, serial and year when they are among it, then the rest */
/* (v190) does Use put another unit on card w? The model going onto the card against the one already on it:
     the same (after Fix, if any)                         no: nothing is cleared
     another, as this scan read it (the model not changed under Fix)   yes: a new unit
     another, and the model was changed under Fix        the tech says which (lbSameAsk; Use waits): only "A different unit" clears */
const lbNz=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const lbSame=md=>LB.same&&LB.sameFor===lbNz(md)?LB.same:'';// the answer counts only for the model it was given for
function lbSameAsk(r,w){const old=lbNz(S['uModel'+w]),md=lbNz(r&&r.model);return !!old&&!!md&&md!==old&&lbNz(r.modelRead)!==md}
function lbReplaces(r,w){const old=lbNz(S['uModel'+w]),md=lbNz(r&&r.model);return !!old&&!!md&&md!==old&&(lbNz(r.modelRead)===md||r.diff===true)}
const lbAnd=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join('');
function lblSaid(D,w,k){const L=(D&&D.will)||[],pri=['the model','the serial','the year'],a=pri.filter(n=>L.includes(n)).concat(L.filter(n=>!pri.includes(n))),nm=(S.units||[]).length>1?' for '+esc(unitName(S.unitIx)):'';
  const cl=D&&D.clr&&D.clr.length?` Cleared ${esc(lbAnd(D.clr))}.`:'';// (v188)
  if(!a.length)return `Nothing new: all of it was already on <b>${lblCard(w,k)}</b>${nm}.`+cl;
  const show=a.length>4?a.slice(0,3):a,more=a.length-show.length,list=more?show.join(', ')+' and '+more+' more':show.length>1?show.slice(0,-1).join(', ')+' and '+show[show.length-1]:show[0];
  return `Filled in on <b>${lblCard(w,k)}</b>${nm}: ${esc(list)}.`+cl}
async function lblUse(){const P=LB.plan;if(LB.mode!=='result'||LB.practice||!P||!P.kind||!P.w||!(P.r.model||P.r.serial))return;const file=LB.file,w0=LB.w,ix=S.unitIx,D=lblDry(P.r,w0,P.w);let msg='',bad=false;
  const LL=lsTake(LB.rep,LB.v,LB.fix,false);// (v191) the lessons, copied now: the screen and its strips go below
  const gone=P.w==='O'&&lbReplaces(P.r,'O')&&!PH.on?lpFor().map(r=>r.id):[];// (v189) the old outside unit's photo, kept on this device
  try{msg=applyLabel(P.r,w0)}catch(e){bad=true;msg='Couldn’t fill that in. Type the model and serial instead.'}
  if(!bad&&gone.length){for(const id of gone)await lpDel(id);render();if(AMV)ampPaint(true)}
  if(!bad&&LB.t&&P.r.model&&!['model','families','breakdown','split'].includes(P.T.src))lbPickSave(P.r.model,LB.t);// (v187) the tech's own pick, for a model the app doesn't know
  const keep=_lblOut&&!phAft()&&!!file;lblClose();delete UPH.I;delete UPH.C;delete UPH.O;UPH[P.w]={msg};tick();render();
  {const c=$('bPanel').querySelector('.xuc [data-ucard="'+P.w+'"]'),rw=c&&c.closest('.orw'),tg=rw&&rw.querySelector(':scope>.ortog');if(tg&&tg.getAttribute('aria-expanded')==='false')tg.click()}// the card it went on is the one left open
  scanSay({w:P.w,html:bad?esc(msg):lblSaid(D,P.w,P.kind)});// (v176) back where the tech was, with one line: what was filled in and on which card
  if(bad)LL.forEach(t=>{t.cv.width=t.cv.height=0});else if(LL.length)lsSave(LL).then(ok=>{if(!ok)lsFail()});// (v191) after Use is done, never before it
  if(!keep)return;if(PH.on){phAdd([file],'out','oplate');return}
  const ok=await lpAdd(file);if(!ok&&S.unitIx===ix&&UPH[P.w]&&UPH[P.w].msg===msg)UPH[P.w]={msg:msg+' The photo couldn’t be kept on this device.'};render();if(AMV)ampPaint(true)}
