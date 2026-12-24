/* (v187) the kinds: the ones offered first, and Something else for the rest; all five once one outside them is picked */
function lblTypeBtns(){const P=LB.plan;if(!P)return '';const T=P.T,all=LB.more||T.set.length>=LBT.length||(!!LB.t&&!T.set.includes(LB.t)),L=all?LBT:LBT.filter(x=>T.set.includes(x[0]));
  return L.map(([v,t])=>`<button type="button" data-lbv="t:${v}" aria-pressed="${P.kind===v}">${t}</button>`).join('')+(all?'':'<button type="button" class="lbvmore" data-lbv="tmore">Something else</button>')}
/* (v190) the model was changed under Fix and isn't the one on the card: same unit, or another? */
function lblSameHTML(N){const P=LB.plan;if(!N.same||!P)return '';const cur=S['uModel'+P.w]||'';
  return `<p class="lbvwhy">${lblCard(P.w,P.kind).replace(/^./,c=>c.toUpperCase())} has model <b>${esc(cur)}</b>, and you changed this one under Fix. Is it the same unit?</p><div class="lbvwb" role="group" aria-label="Same unit or another"><button type="button" data-lbv="same:same" aria-pressed="${lbSame(P.r.model)==='same'}">Same unit, corrected</button><button type="button" data-lbv="same:diff" aria-pressed="${lbSame(P.r.model)==='diff'}">A different unit</button></div>`}
const lblNomHTML=N=>N.nom?(N.nomline?`<p class="nmline">${esc(N.nomline)}</p>`:'')+N.nom:'';
/* (v179) the model as shown, underlined where no maker's chart checked it (by the breakdown, which counts only letters and digits) */
function nomMark(val,d){const ok=new Array(d.q.length).fill(false);d.parts.forEach(r=>{if(r.lv==='ok')for(let i=r.i0;i<r.i1;i++)ok[i]=true});
  let j=0,out='',run='',ru=null;const flush=()=>{if(run)out+=ru?`<u class="lbvun">${esc(run)}</u>`:esc(run);run=''};
  for(const ch of String(val)){let u;if(/[A-Za-z0-9]/.test(ch)){u=!ok[j];j++}else u=ru===null?false:ru;if(u!==ru){flush();ru=u}run+=ch}flush();return out}
function lblResHTML(){const rep=LB.rep,v=LB.v,fix=LB.fix,N=lblNotes(),P=LB.plan,none=!rep.model&&!rep.serial&&!lbNear('model')&&!lbNear('serial')&&!fix;
  if(LB.nomRec!==rep){LB.nomRec=rep;if(rep.model&&rep.model.v)nomRecord(rep.model.v)}// (v179) the family goes on this device's list
  const row=(k,lab,ph,sm,num)=>{const val=v[k]||'',f=lbF(rep,k),st=f&&f.strip?`<div class="lbvstrip" data-lbstrip="${k}"></div>`:'',
      box=fix?`<input class="lbvin" data-lbin="${k}" value="${esc(val)}" placeholder="${ph}" aria-label="${lab}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="${num?6:k==='serial'?24:32}"${num?' inputmode="decimal"':''}>`
        :val?(lbPend(k)?`<b class="lbvv"><u class="lbvun">${esc(val)}</u></b>`:k==='model'&&N.mark?`<b class="lbvv">${N.mark}</b>`:k==='model'&&N.cut[1]&&N.cut[0]+N.cut[1]===val?`<b class="lbvv">${esc(N.cut[0])}${N.cut[1]?`<u class="lbvun">${esc(N.cut[1])}</u>`:''}</b>`:`<b class="lbvv">${esc(val)}</b>`):'';// (v174) the part of the model nothing checked is underlined; (v175) all of a model the app doesn't know
    return `<div class="lbvrow${sm?' sm':''}${val||fix?'':' none'}"><span class="lbvk">${lab}</span><div class="lbvc">${sm?`<div class="lbvpair">${st}${box}</div>`:st+box}<p class="lbvwhy" data-lbwhy="${k}">${N[k]||''}</p>${sm?'':`<div class="lbvalts" data-lbalt="${k}">${lbAltHTML(k)}</div>`}</div></div>`};
  let h=`<div class="lbvtop"><span class="lbvt"><b>${none?'No model or serial found':'Check what it read'}</b><span>${none?'Nothing was filled in.':'Nothing is filled in until you tap Use.'}</span></span><button type="button" class="lbvx" data-lbv="x" aria-label="Close">✕</button></div>`
    +`<div class="lbvres"><figure class="lbvpic"><div data-lbpic></div><figcaption>The label as it was read: cut to your box, straightened, contrast raised${rep.turn?', turned upright':''}.</figcaption></figure><div class="lbvpan">`;
  if(none)h+=`<p class="lbvnone">Couldn’t find a model or a serial in this photo. Try a new box closer around the label, or another photo: in focus, straight on, without glare. Or type them on the card.</p>`;
  else{h+=`<p class="lbvdest" data-lbdest>${N.dest}</p>`
      +`<div class="lbvwb lbvt5" data-lbwb role="group" aria-label="What this unit is">${lblTypeBtns()}</div>`// (v187) the five kinds, always
      +row('model','Model','as printed on the plate')+`<div class="lbvsame" data-lbsame>${lblSameHTML(N)}</div>`+`<div class="lbvnom" data-lbnom>${lblNomHTML(N)}</div>`+row('serial','Serial','as printed on the plate')
      +(P.out&&rep.rla?row('rla','RLA','amps',1,1):'')+(P.out&&rep.lra?row('lra','LRA','amps',1,1):'')+(P.out&&rep.refr?row('refr','Refrigerant','R-410A',1):'')
      +`<div class="lbvrow lbvbr" data-lbbr${N.brand||N.brandOff?'':' hidden'}><span class="lbvk">Brand</span><div class="lbvc"><p class="lbvwhy" data-lbwhy="brand">${N.brand}</p>${fix?`<label class="lbvchk"><input type="checkbox" data-lbbrand${N.brandOff?'':' checked'}> Set the brand</label>`:''}</div></div>`
      +(fix?`<p class="lbvhint">${rep.model||rep.serial?'Change what’s wrong, then tap Use.':'Type them as printed on the plate, then tap Use.'} A box left empty isn’t filled in.</p>`:'')}
  h+=`<div class="lbvfoot">${none?'':`<p class="lbvwill" data-lbwhy="will">${N.will}</p>`}<div class="lbvacts">`+(none?`<button type="button" class="go" data-lbv="rebox">New box</button><button type="button" data-lbv="fix">Type them here</button><button type="button" data-lbv="x">Close</button>`
    :`<button type="button" class="go" data-lbv="use"${N.use?'':' disabled'}>Use</button>${fix?'':'<button type="button" data-lbv="fix">Fix</button>'}<button type="button" data-lbv="rebox">New box</button>`)+`</div></div></div></div>`;
  return h}
/* a value changed under Fix: the words beside it follow, and the boxes keep the finger's place */
function lblLive(){const v=$('lblView');v.querySelectorAll('[data-lbalt]').forEach(el=>{const h=lbAltHTML(el.dataset.lbalt);if(el.innerHTML!==h)el.innerHTML=h});// (v192)
  if(LB.practice){lblPracLive();return}const N=lblNotes();{const nb=v.querySelector('[data-lbnom]');if(nb)nb.innerHTML=lblNomHTML(N)}v.querySelectorAll('[data-lbwhy]').forEach(el=>{el.innerHTML=N[el.dataset.lbwhy]||''});const d=v.querySelector('[data-lbdest]');if(d)d.innerHTML=N.dest;
  const br=v.querySelector('[data-lbbr]');if(br)br.hidden=!(N.brand||N.brandOff);const u=v.querySelector('[data-lbv="use"]');if(u)u.disabled=!N.use;
  const wb=v.querySelector('[data-lbwb]'),tb=lblTypeBtns();if(wb&&wb.innerHTML!==tb)wb.innerHTML=tb;
  const sq=v.querySelector('[data-lbsame]'),sh=lblSameHTML(N);if(sq&&sq.innerHTML!==sh)sq.innerHTML=sh}// (v190) the same-unit question follows the model typed// (v187) a model typed under Fix that says what the unit is: the choices follow
function lblPaint(){const v=$('lblView'),m=LB.mode;if(!m){v.hidden=true;LB.pk='';return}
  {const k=m+(LB.fix?'|fix':'')+(LB.arm?'|arm':'');if(k!==LB.pk){LB.pk=k;LB.at=performance.now()}}
  const top=(t,s)=>`<div class="lbvtop"><span class="lbvt"><b>${t}</b><span data-lbsub role="status">${s}</span></span><button type="button" class="lbvx" data-lbv="x" aria-label="Close">✕</button></div>`+lblPracBan();let h='';
  if(m==='load')h=top('Opening the photo…','')+'<div class="lbvstage"></div><div class="lbvbar"></div>';
  else if(m==='crop'||m==='busy')h=top(m==='busy'?'Reading the label…':'Drag a box around the label',m==='busy'?esc(LB.step):'Drag across the photo to draw the box, or pull a corner. Only what’s inside it is read.')
    +`<div class="lbvstage" data-lbstage><div class="lbvfit" data-lbfit><canvas></canvas><div class="lbvbox" data-lbbox><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div></div>`
    +(LB.msg&&m==='crop'?`<p class="lbvmsg" role="status">${esc(LB.msg)}</p>`:'')
    +(m==='busy'?`<div class="lbvprog" aria-hidden="true"><i data-lbbar style="width:${LB.pct||6}%"></i></div>`:'')
    +`<div class="lbvbar">${m==='busy'?'<button type="button" data-lbv="stop">Stop</button>':(LB.practice?'<button type="button" data-lbv="again">Back to camera</button>':'')+'<button type="button" data-lbv="whole">Whole photo</button><button type="button" class="go" data-lbv="read">Read it</button>'}</div>`;
  else if(m==='result')h=LB.practice?lblPracHTML():lblResHTML();
  else if(m==='live')h=top(LB.practice?LVPR.t:LB.pm?JP_T:'Scan the label',LB.practice?LVPR.s:LB.pm?JP_S:'Nothing is filled in until you tap Use.')// (v178) the live camera, the guide box, what is found so far
    +`<div class="lbvstage lvstage"><video playsinline muted autoplay disablepictureinpicture></video><div class="lvwrap"><p class="lvhint" data-lvhint role="status"></p><div class="lvbox" data-lvbox></div>`
    +`<div class="lvfound">${['model','serial'].map(k=>`<p data-lvk="${k}"><span>${k==='model'?'Model':'Serial'}</span><b>looking…</b><i aria-hidden="true"></i></p>`).join('')}</div><p class="lvsaved" data-lvsaved role="status"${LV.said?'':' hidden'}>${esc(LV.said||'')}</p></div>`
    +jpCamHTML()// (v195) Photo mode: the count line and the tag card over the picture, then the switch, and the shutter's bar
    +`<div class="lbvbar lvscan"><button type="button" class="lvprac" data-lbv="prac" aria-pressed="${!!LB.practice}">Practice scan</button><button type="button" data-lbv="light" aria-pressed="false" hidden>Light</button><button type="button" class="go" data-lbv="done">Done</button></div>`+jpBarHTML();
  else if(m==='photo'){const L=lpFor();if(!L.length){lblClose();return}LB.ph.i=Math.max(0,Math.min(L.length-1,LB.ph.i));const r=L[LB.ph.i],n=L.length,d=new Date(r.at);
    h=top('The label’s photo',esc('Kept on this device since '+d.toLocaleDateString([],{month:'short',day:'numeric'})+(n>1?` · ${LB.ph.i+1} of ${n}`:'')+' · cleared with this house’s photos'))
      +`<div class="lbvstage"><img class="lbvph" src="${lpSrc(r,true)}" alt="The label’s photo">${n>1?`<button type="button" class="phvnav prev" data-lbv="prev" aria-label="Previous photo"${LB.ph.i?'':' disabled'}>‹</button><button type="button" class="phvnav next" data-lbv="next" aria-label="Next photo"${LB.ph.i<n-1?'':' disabled'}>›</button>`:''}</div>`
      +`<div class="lbvbar">${SHOW?'':`<button type="button" class="del${LB.arm?' arm':''}" data-lbv="del">${LB.arm?'Tap again to delete it for good':'Delete'}</button>`}</div>`}
  v.className='lbv '+m+(LB.practice&&m!=='photo'?' prac':'')+(m==='live'&&LB.pm?' pm':'');v.innerHTML=h;v.hidden=false;
  /* while a label is being read the app behind is not drawn: its moving drawing was measured taking the processor from the read
     (about 10 s a label with it, about 2 s without, on the same PC) */
  document.documentElement.classList.toggle('lbv-on',m!=='photo');
  if(m==='crop'||m==='busy'){lblFit();window.removeEventListener('resize',lblFit);window.addEventListener('resize',lblFit)}
  if(m==='result'){const rep=LB.rep,pic=v.querySelector('[data-lbpic]');if(pic&&rep.view)pic.appendChild(rep.view);v.querySelectorAll('[data-lbstrip]').forEach(el=>{const f=lbF(rep,el.dataset.lbstrip),c=f&&f.strip;if(c)el.appendChild(c)})}
  const f=v.querySelector('.go:not(:disabled)')||v.querySelector('[data-lbv="stop"]')||v.querySelector('.lbvx');if(f)try{f.focus({preventScroll:true})}catch(e){}}// never a text box: the keyboard would cover what was read
async function lblRead(){if(LB.mode!=='crop'||!LB.src)return;const ctl=LB.ctl=new AbortController(),bs=lvBrands();LB.mode='busy';LB.step='Getting it ready…';LB.msg='';LB.t0=performance.now();lblPaint();
  /* how far along it is: the step it is on, the bar a step further each time, the seconds once a second. No running animation: the
     read needs the processor, and one was measured doubling the time it takes */
  const tell=()=>{if(LB.ctl!==ctl)return;const v=$('lblView'),el=v.querySelector('[data-lbsub]'),br=v.querySelector('[data-lbbar]'),s=Math.round((performance.now()-LB.t0)/1000);if(el)el.textContent=LB.step+(s>=2?' · '+s+' s':'');if(br)br.style.width=LB.pct+'%'},tm=setInterval(tell,1000);LB.pct=6;
  try{const rep=await RCLabel.read(LB.src,LB.box,{signal:ctl.signal,brands:bs,onStep:t=>{if(LB.ctl!==ctl)return;LB.step=t;LB.pct=/Straight/.test(t)?14:/once more/.test(t)?88:/Checking/.test(t)?70:34;tell()}});clearInterval(tm);
    if(LB.ctl!==ctl){lblFree(rep);return}LB.ctl=null;LB.rep=rep;LB.fix=false;LB.ok={};LB.v={model:(lbF(rep,'model')||{}).v||'',serial:(lbF(rep,'serial')||{}).v||'',rla:rep.rla?String(rep.rla.v):'',lra:rep.lra?String(rep.lra.v):'',refr:rep.refr?rep.refr.v:'',nobrand:false};LB.mode='result';lblPaint()}
  catch(e){clearInterval(tm);if(LB.ctl!==ctl)return;LB.ctl=null;LB.mode='crop';LB.msg=ctl.signal.aborted||(e&&e.code==='cancelled')?'Stopped. Nothing was filled in.':'The reader couldn’t start on this device. Nothing was filled in: type the model and serial on the card.';lblPaint()}}
