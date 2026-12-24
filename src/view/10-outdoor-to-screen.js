
/* the Outdoor view, drawn to its box (like the attic's) */
function bigTop(el){const r=el.getBoundingClientRect();let t=56;document.querySelectorAll('#hud .bsub').forEach(n=>{const b=n.getBoundingClientRect();if(b.width>0&&b.height>0&&b.bottom>r.top&&b.top<r.top+200&&b.left<r.left+r.width*0.6)t=Math.max(t,b.bottom-r.top+10)});return t}
function renderOut(){const el=$('bOut');if(VIEW!=='out'||el.hidden)return;const r=el.getBoundingClientRect();if(r.width<40||r.height<40)return;
  const cap=$('bCap'),capR=SHOW&&!cap.hidden?cap.getBoundingClientRect():null,capH=capR?Math.max(capR.height,r.bottom-capR.top-6):0,bottomSheet=!SHOW&&$('bStage').classList.contains('open')&&innerWidth<760;
  let selCh=false;{const key=(buildSel==='out'?buildSub:'')+'|'+(S.unitIx|0);if(key!==OZ.key){selCh=OZ.key!==null;OZ.key=key;OZ.k=1;OZ.px=0;OZ.py=0}}// a part picked (or none, or another system): its own view again
  if(SDEMO&&(buildSel!=='out'||SDEMO.key!==buildSub+'|'+(S.unitIx|0)||SDEMO.sig!==sdSig())){clearTimeout(SDEMO.tm);clearTimeout(SDEMO.cut);SDEMO=null;setTimeout(sdemoSync)}// another part picked, or the unit changed: the surge is over
  // the controls up close (v137): drawn instead of the unit while they're open (a pick away from them closes them); the scene's zoom is one
  //      transform on it (drawn at the base view each time); the back button and the play button over it
  if(OCTL&&!octlOn()){OCTL=null;cdemoStop(true)}
  if(CDEMO&&CDEMO.sig!==sdSig()){const again=SHOW&&!!OCTL&&!!OCTL.whole&&!CDEMO.hs,all=!!(OCTL&&OCTL.all);cdemoStop(true);if(again&&octlOn()){cdemoMk('');OCTL.whole=true;OCTL.all=all}}// (v160) presenting: Your System ↔ Our Design, the whole unit plays it again as that side has it
  // (v139) the whole unit running, while How it works plays (or holds its end): drawn as the unit, not up close
  const whole=octlOn()&&!!OCTL.whole&&!!CDEMO;
  const shOver=bottomSheet&&!$('bSheet').hidden?Math.max(0,r.bottom-$('bSheet').getBoundingClientRect().top):0;
  if(octlOn()&&!whole){const narrow=r.width<560,rmo=matchMedia('(prefers-reduced-motion: reduce)').matches,bot=SHOW?(capH?capH+18:16):bottomSheet?shOver+10:56,top=bigTop(el),playing=!!CDEMO&&!CDEMO.done&&!rmo;
    const pl=`data-octl="${playing?'stop':'play'}"`,plT=playing?'■ Stop':CDEMO?'↻ Play it again':'▶ How it works',bw=t=>Math.ceil(txtW(t,14,750))+34,whT='The whole unit ›';
    // while it plays (or holds its end): the whole unit, the same cycle seen from outside the box (v139)
    // (v145) a line's card up: it has its own way back and its own "See it work", so the unit's are left off until that plays
    const wkI=SHOW&&WK.on&&WK.i>=0,x0=wkI?8:118,wl=x0+bw(plT)+8,w2=wl+bw(whT)>r.width-66,wh=CDEMO?(narrow?`<button type="button" class="octlb" data-octl="whole" style="left:${w2?x0:wl}px;top:${top+(w2?46:0)}px">${whT}</button>`:`<button type="button" class="octlb" data-octl="whole" style="left:50%;transform:translateX(5px);bottom:${bot+8}px">${whT}</button>`):'';
    el.innerHTML=outCtlSVG(r.width,r.height,{sel:buildSub,show:SHOW,top,bottom:bot,tight:bottomSheet})
      +(wkI?'':`<button type="button" class="octlb back" data-octl="back" style="left:${narrow?8:98}px;top:${top+(narrow?0:4)}px" aria-label="Back to the unit">‹ The unit</button>`)
      +(wkI&&!CDEMO?'':narrow?`<button type="button" class="octlb${playing?'':' play'}" ${pl} style="left:${x0}px;top:${top}px">${plT}</button>`:`<button type="button" class="octlb${playing?'':' play'}" ${pl} style="left:50%;transform:translateX(${CDEMO?'calc(-100% - 5px)':'-50%'});bottom:${bot+8}px">${plT}</button>`)+wh;
    _outSize=[r.width,r.height];const svg=el.querySelector('svg'),V=outCtlSVG.view;if(svg&&!rmo&&performance.now()-OCTL.t0<320)svg.classList.add('ocenter');
    OZ.c=V.c;OZ.kMin=V.kMin;OZ.kMax=V.kMax;OZ.aw=V.aw;OZ.ah=V.ah;OZ.k=Math.max(V.kMin,Math.min(V.kMax,OZ.k));ozClamp();OZ.rk=1;OZ.rpx=0;OZ.rpy=0;
    if(svg&&!ozDefault()){const sc=svg.querySelector('.oscene'),c=V.c,q=OZ.k;sc.style.transformOrigin='0 0';sc.style.transform=`translate(${(c[0]+OZ.px-q*c[0]).toFixed(1)}px,${(c[1]+OZ.py-q*c[1]).toFixed(1)}px) scale(${q.toFixed(4)})`}
    el.classList.remove('run');_outLastT=performance.now();ozSync();pipPaint();return}
  const dm=SDEMO?SDEMO.kind:'',rm=matchMedia('(prefers-reduced-motion: reduce)').matches,prevCam=_outCam,prevOpen=_outOpen,t0=performance.now(),recent=t0-_outLastT<4000;
  const wN=whole&&r.width<560,opts={sel:buildSel==='out'&&!dm&&!whole?buildSub:'',show:SHOW,top:bigTop(el)+(wN?46:0),bottom:(SHOW?(capH?capH+18:16):bottomSheet?(whole?shOver+10:10):56)+(whole&&!wN?50:0),view:{k:OZ.k,px:OZ.px,py:OZ.py},demo:dm,demoT:dm?(t0-SDEMO.t0)/1000:0,whole:whole?ouWhole():null};
  el.innerHTML=outBigSVG(r.width,r.height,opts);_outSize=[r.width,r.height];
  // what's open now against the last drawing: an opening plays its piece coming away; one that just shut is drawn open once more, the piece
  //      going back on (v136)
  const now=outBigSVG.openNow||{cut:false,pan:false,u:-1},same=!!prevOpen&&prevOpen.u===now.u,newCam={...outBigSVG.cam,l:r.left,t:r.top};
  const closing=!dm&&!rm&&same&&recent?{cut:prevOpen.cut&&!now.cut,pan:prevOpen.pan&&!now.pan}:{};
  if(closing.cut||closing.pan){el.innerHTML=outBigSVG(r.width,r.height,{...opts,closing});outBigSVG.openNow=now}
  _outOpen={...now};_outLastT=performance.now();_outCam=newCam;
  {const svg=el.querySelector('svg');if(svg&&!dm&&!rm){if(now.cut&&!(same&&prevOpen.cut))svg.classList.add('anicut');if(now.pan&&!(same&&prevOpen.pan))svg.classList.add('anipan');if(closing.cut)svg.classList.add('anicutin');if(closing.pan)svg.classList.add('anipanin');
    svg.querySelectorAll('.ocutov,.opanov').forEach(ov=>ov.addEventListener('animationend',e=>{if(e.target!==ov)return;
      if(!svg.classList.contains(ov.classList.contains('ocutov')?'anicutin':'anipanin'))ov.style.display='none'}));
    if(closing.cut||closing.pan){const shut=()=>{if(el.querySelector('svg')===svg)renderOut()};
      requestAnimationFrame(()=>{let fin=[];try{fin=svg.getAnimations({subtree:true}).filter(a=>{const t=a.effect&&a.effect.getComputedTiming();return t&&isFinite(t.endTime)})}catch(e){}
        if(fin.length)Promise.all(fin.map(a=>a.finished.catch(()=>{}))).then(shut);else setTimeout(shut,900)})}
    // a part picked: the view glides from where it was to it (the scene moves; the tags come in once it's there)
    if(selCh&&recent&&prevCam&&newCam.sc){const k=prevCam.sc/newCam.sc,tx=prevCam.ox+prevCam.l-newCam.l-k*newCam.ox,ty=prevCam.oy+prevCam.t-newCam.t-k*newCam.oy,scn=svg.querySelector('.oscene');
      if(scn&&(Math.abs(k-1)>0.03||Math.abs(tx)>3||Math.abs(ty)>3)){scn.style.transformOrigin='0 0';scn.style.transform=`matrix(${k.toFixed(5)},0,0,${k.toFixed(5)},${tx.toFixed(2)},${ty.toFixed(2)})`;scn.getBoundingClientRect();
        scn.style.transition='transform .6s cubic-bezier(.3,.1,.25,1)';scn.style.transform='';svg.classList.add('oglide');setTimeout(()=>{if(scn.style.transition)scn.style.transition=''},700)}}}}
  const V=outBigSVG.view;if(V){OZ.c=V.c;OZ.kMin=V.kMin;OZ.kMax=V.kMax;OZ.aw=V.aw;OZ.ah=V.ah;OZ.k=Math.max(V.kMin,Math.min(V.kMax,OZ.k))}OZ.rk=OZ.k;OZ.rpx=OZ.px;OZ.rpy=OZ.py;
  el.classList.toggle('run',!!AppCore&&AppCore.isSimulating);outTagsPlace(el.querySelector('svg'));ozSync();
  if(whole){{const sv=el.querySelector('svg'),W2=opts.whole;if(sv&&W2&&W2.gc){ougSet(sv,W2,W2.t);if(W2.live){const me={w:W2,t0:CDEMO.t0,end:W2.s.E.end};OUG=me;requestAnimationFrame(()=>{if(OUG===me)ougTick()})}}}// (v160) the gauges
    const playing=!CDEMO.done&&!rm,pl=`data-octl="${playing?'stop':'play'}"`,plT=playing?'■ Stop':'↻ Play it again',bt=(bottomSheet?shOver+10:opts.bottom-50)+8,ctT=OCTL.all?'‹ The unit':'‹ The controls',ctA=OCTL.all?'unit':'ctl',ctL=OCTL.all?'Back to the whole unit':'Back to the controls up close',tp=opts.top-46;
    el.insertAdjacentHTML('beforeend',wN?`<button type="button" class="octlb" data-octl="${ctA}" style="left:8px;top:${tp}px" aria-label="${ctL}">${ctT}</button><button type="button" class="octlb${playing?'':' play'}" ${pl} style="left:${8+Math.ceil(txtW(ctT,14,750))+34+10}px;top:${tp}px">${plT}</button>`
      :`<button type="button" class="octlb" data-octl="${ctA}" style="left:50%;transform:translateX(calc(-100% - 5px));bottom:${bt}px" aria-label="${ctL}">${ctT}</button><button type="button" class="octlb${playing?'':' play'}" ${pl} style="left:50%;transform:translateX(5px);bottom:${bt}px">${plT}</button>`)}
  else if(SHOW&&!buildSub&&!dm&&!(WK.on&&WK.i>=0))el.insertAdjacentHTML('beforeend',`<button type="button" class="octlb play" data-octl="watch" style="left:50%;transform:translateX(-50%);bottom:${opts.bottom+8}px">▶ Watch it run</button>`)// (v160)
  else if(buildSel==='out'&&OCTL_P.includes(buildSub)&&!dm){const bt=(bottomSheet?shOver+10:opts.bottom)+8,two=buildSub==='ohs';// (v161) the hard start kit: Starting amps beside it
    el.insertAdjacentHTML('beforeend',`<button type="button" class="octlb" data-octl="open" style="left:50%;transform:translateX(${two?'calc(-100% - 5px)':'-50%'});bottom:${bt}px">⤢ Up close</button>`+(two?`<button type="button" class="octlb amp" data-octl="amps" style="left:50%;transform:translateX(5px);bottom:${bt}px">${amIcon('bolt')}Starting amps</button>`:''))}pipPaint()}
