/* ---- (v191) the practice scan: for training only. Switched on in the live scanner (Practice scan); the same reads, but no card is
   filled: the result screen has no unit-type choices, no same-unit question and no Use, only Save lesson (after Fix, if needed), which
   keeps the lessons and goes straight back to the camera for the next plate. The job's brands are not handed to the reader. A violet
   band and title say which mode it is on every screen of it. It is off each time the scanner opens ---- */
const LVPR={t:'Practice scan',s:'Lessons only. Nothing goes on any job.'};
function lblPracBan(){return LB.practice&&LB.mode!=='photo'?'<p class="lbvprac" data-lbprac>Practice scan · saves lessons only · fills in nothing</p>':''}
function lblPracNote(){const W=lsWho(LB.rep,LB.v),n=W.length;
  return !lsOn()?'Saving lessons is switched off (Equipment screen, Label lessons), so Save lesson can’t keep anything.':n?`Save lesson keeps ${n===2?'2 lessons, the model and the serial,':'1 lesson, the '+W[0]+','} then goes back to the camera.`:'Nothing here can be kept: a lesson needs the close-up the reader read and text for it.'}
function lblPracWhy(k){const f=lbF(LB.rep,k),val=LB.v[k]||'';if(lbPend(k))return '<b>Not checked: read it against the plate.</b> Tap it’s right as read, or change it under Fix, to keep a lesson for it.';if(!f)return LB.fix?'Type it here, or leave it empty. It wasn’t read, so no lesson is kept for it.':'Not found in this scan: no lesson for it.';
  if(!f.cut)return 'No close-up of it was read, so no lesson is kept for it.';if(!lblTxt(val))return 'Left empty: no lesson for it.';
  return lblTxt(val)!==lblTxt(f.v)?`Read as <b>${esc(f.v)}</b>${lbNear(k)?' (not checked)':''}: it is kept as changed under Fix.`:lbNear(k)?'You said it’s right as read.':''}
function lblPracHTML(){const rep=LB.rep,v=LB.v,fix=LB.fix,none=!rep.model&&!rep.serial&&!lbNear('model')&&!lbNear('serial')&&!fix,can=lsOn()&&lsWho(rep,v).length>0;
  const row=(k,lab)=>{const f=lbF(rep,k),val=v[k]||'',st=f&&f.strip?`<div class="lbvstrip" data-lbstrip="${k}"></div>`:'',
      box=fix?`<input class="lbvin" data-lbin="${k}" value="${esc(val)}" placeholder="as printed on the plate" aria-label="${lab}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="${k==='serial'?24:32}">`:val?(lbPend(k)?`<b class="lbvv"><u class="lbvun">${esc(val)}</u></b>`:`<b class="lbvv">${esc(val)}</b>`):'';
    return `<div class="lbvrow${val||fix?'':' none'}"><span class="lbvk">${lab}</span><div class="lbvc">${st}${box}<p class="lbvwhy" data-lbpw="${k}">${lblPracWhy(k)}</p><div class="lbvalts" data-lbalt="${k}">${lbAltHTML(k)}</div></div></div>`};
  let h=`<div class="lbvtop"><span class="lbvt"><b>${none?'Practice scan: nothing found':'Practice scan: check what it read'}</b><span>${LVPR.s}</span></span><button type="button" class="lbvx" data-lbv="x" aria-label="Close">✕</button></div>`+lblPracBan()
    +`<div class="lbvres"><figure class="lbvpic"><div data-lbpic></div><figcaption>The label as it was read: cut to the box, straightened, contrast raised${rep.turn?', turned upright':''}.</figcaption></figure><div class="lbvpan">`;
  if(none)h+='<p class="lbvnone">Couldn’t find a model or a serial. Go back to the camera for another try, or draw a new box on this frame.</p>';
  else h+=row('model','Model')+row('serial','Serial')+(fix?'<p class="lbvhint">Change what’s wrong to match the plate, then tap Save lesson.</p>':'');
  h+=`<div class="lbvfoot">${none?'':`<p class="lbvwill" data-lbpwill>${lblPracNote()}</p>`}<div class="lbvacts">`+(none?'<button type="button" class="go" data-lbv="again">Back to camera</button><button type="button" data-lbv="rebox">New box</button>'
    :`<button type="button" class="go" data-lbv="save"${can?'':' disabled'}>Save lesson</button>${fix?'':'<button type="button" data-lbv="fix">Fix</button>'}<button type="button" data-lbv="rebox">New box</button><button type="button" data-lbv="again">Skip</button>`)+'</div></div></div></div>';
  return h}
function lblPracLive(){const v=$('lblView');['model','serial'].forEach(k=>{const el=v.querySelector(`[data-lbpw="${k}"]`);if(el)el.innerHTML=lblPracWhy(k)});const w=v.querySelector('[data-lbpwill]');if(w)w.innerHTML=lblPracNote();
  const b=v.querySelector('[data-lbv="save"]');if(b)b.disabled=!(lsOn()&&lsWho(LB.rep,LB.v).length)}
/* Save lesson: the lessons copied now, the camera back at once, and the line over it says when they are kept (or that they weren't) */
function lblPracSave(){const T=lsTake(LB.rep,LB.v,LB.fix,true);if(!T.length)return;lvAgain(LB.w,'Saving…');
  lsSave(T).then(ok=>lvSaid(ok?(T.length===2?'2 lessons saved: the model and the serial.':'1 lesson saved: the '+T[0].field+'.'):'The lesson wasn’t kept.'))}
function lvAgain(w,said){lblClose();lvOpen(w||'',true);lvSaid(said||'')}
function lvSaid(t){LV.said=t;const el=LB.mode==='live'&&$('lblView').querySelector('[data-lvsaved]');if(el){el.textContent=t;el.hidden=!t}}
/* the switch, written in place (painting the view again would drop the camera). What was found so far goes: reads count only in the
   mode they were made in */
function lvPrac(){const on=LB.practice=!LB.practice,v=$('lblView');v.classList.toggle('prac',on);const t=v.querySelector('.lbvt b'),sb=v.querySelector('[data-lbsub]');if(t)t.textContent=on?LVPR.t:'Scan the label';if(sb)sb.textContent=on?LVPR.s:'Nothing is filled in until you tap Use.';
  const bn=v.querySelector('[data-lbprac]');if(on&&!bn){const tp=v.querySelector('.lbvtop');if(tp)tp.insertAdjacentHTML('afterend',lblPracBan())}else if(!on&&bn)bn.remove();
  const b=v.querySelector('[data-lbv="prac"]');if(b)b.setAttribute('aria-pressed',String(on));
  LV.keep.concat(LV.last||[]).forEach(lvDrop);LV.keep=[];LV.last=null;Object.assign(LV,{cand:Object.fromEntries(LVK.concat('brand','nmodel','nserial').map(k=>[k,new Map()])),found:{},nf:{},mt:new Set(),wf:{},wp:{},reads:0});lvSaid('');lvUi()}
/* the line over the box, what is found, the light: written in place, never by painting the view again (that would drop the camera) */
function lvUi(){if(LB.mode!=='live')return;const v=$('lblView'),h=v.querySelector('[data-lvhint]'),L=LV.look,fd=LV.found;if(!h)return;
  const t=!LV.stream?'Starting the camera…':LV.fail>=3?'The reader couldn’t start on this device. Close this and type the model and serial.':LV.busy?'Reading…':!L?'Fit the model and serial lines in the box.'
    :L.motion>=LVP.motion||LV.n<LVP.steadyN?'Hold still.':L.range<LVP.range?'Fit the model and serial lines in the box.':!L.ok?'Not sharp yet: hold still, or move back a little.':'Reading…';
  if(h.textContent!==t)h.textContent=t;
  for(const k of ['model','serial']){const el=v.querySelector(`[data-lvk="${k}"]`);if(!el)continue;const f=fd[k],n=!f&&LV.nf&&LV.nf[k],s=f?String(f.f.v):n?String(n.f.v):'looking…';el.classList.toggle('ok',!!f);el.classList.toggle('nc',!!n);const b=el.querySelector('b');if(b.textContent!==s)b.textContent=s;const i=el.querySelector('i');i.textContent=f?'✓':n?'not checked':''}// (v192) a near-miss: underlined, not checked
  const lb=v.querySelector('[data-lbv="light"]');if(lb){lb.hidden=!LV.canTorch||!LV.stream;lb.setAttribute('aria-pressed',String(LV.torch));lb.textContent=LV.torch?'Light off':'Light'}jpCamUi()}
document.addEventListener('visibilitychange',()=>{if(LB.mode!=='live')return;if(document.hidden)lvStop(false);else if(!LV.stream)lvStart()});
window.addEventListener('pagehide',()=>{if(LB.mode==='live')lblClose()});
