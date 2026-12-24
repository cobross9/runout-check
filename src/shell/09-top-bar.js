/* ==================== the studio shell: mode, scenario, history ==================== */
const MOD_KEY=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||'')?'⌘':'Ctrl+';
const labPx=()=>SHOW?12.5:11;// labels a little bigger when the homeowner's reading them from across the table
function syncCore(){if(!AppCore)return;const sc=AppCore.scenario,u=$('hUndo'),r=$('hRedo');
  u.disabled=!AppCore.canUndo;r.disabled=!AppCore.canRedo;
  u.dataset.tip=AppCore.canUndo?'Undo: '+AppCore.undoLabel.toLowerCase()+' · '+MOD_KEY+'Z':'Nothing to undo';r.dataset.tip=AppCore.canRedo?'Redo: '+AppCore.redoLabel.toLowerCase()+' · ⇧'+MOD_KEY+'Z':'Nothing to redo';
  u.setAttribute('aria-label',AppCore.canUndo?'Undo '+AppCore.undoLabel.toLowerCase():'Undo');r.setAttribute('aria-label',AppCore.canRedo?'Redo '+AppCore.redoLabel.toLowerCase():'Redo');
  $('scnSw').querySelectorAll('[data-scn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scn===sc)));
  $('mTech').setAttribute('aria-pressed',String(!SHOW));$('bShow').setAttribute('aria-pressed',String(SHOW));if(SHOW)$('mTech').setAttribute('aria-label','End the presentation');else{$('mTech').removeAttribute('aria-label');$('mTech').classList.remove('hint','holding')}{const bp=$('bPoint'),pt=SHOW?'Take a closer look':'Point out a part';bp.dataset.tip=pt;bp.setAttribute('aria-label',pt)}
  document.body.dataset.mode=SHOW?'client':'tech';document.body.dataset.scn=sc;$('scnChip').hidden=!(sc==='after'&&activeScreen!=='build'&&!SHOW);$('scnReset').hidden=!(AppCore.hasAfter()&&!SHOW);hudFitSoon();
  if(typeof setTray==='function'){if(SHOW||activeScreen!=='build'||VIEW!=='sys')setTray(false);const ts=document.querySelector('#bTray [data-tscn]');if(ts)ts.textContent=sc==='after'?'Our Design (recommended)':'Your System (as found)';try{simKick()}catch(e){}}}
/* the top bar fits itself. One line when everything fits with the switch dead centre; otherwise, one step at a time until nothing touches,
   runs off the edge or gets cut short: the systems and the setup button drop to a line of their own under the brand, the brand shrinks to
   its mark, the switch to Tech / Client, the systems row loses its "Add a system" words, the switch to two icons, the setup button narrows.
   Then it tells the panels how tall it came out: --hud (all of it) and --hud1 (its first line) */
function hudFit(){const h=$('hud');if(!h)return;const R1=['two','f1','f2','off','f4'],R2=['f3','f5'];h.classList.remove(...R1,...R2);
  const vw=document.documentElement.clientWidth,q=s=>h.querySelector(s),vis=e=>!!e&&e.getClientRects().length>0,cut=e=>vis(e)&&e.scrollWidth>e.clientWidth+1;
  // presenting on a wide screen, Your System / Our Design sits in the top bar's middle (it lives on the stage; see the CSS), so it counts too
  const sw=SHOW&&vw>=760?$('scnSw'):null;
  const parts=()=>[q('.brandchip'),q('.scnchip'),q('.bsub'),q('.modesw'),q('.bopt'),q('.histbar'),sw].filter(vis).map(e=>({e,r:e.getBoundingClientRect(),low:h.classList.contains('two')&&e.matches('.bsub,.scnchip')}));
  // 1: the first line needs room (fixed first: an overfull first line widens the second too), 2: only the second line does, 0: all clear
  const check=()=>{const P=parts();let r1=false,r2=false;const flag=(...xs)=>{if(xs.every(x=>x.low))r2=true;else r1=true};
    for(const a of P)if(a.r.left<-0.5||a.r.right>vw+0.5)flag(a);
    for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].r,b=P[j].r;if(a.top<b.bottom-2&&b.top<a.bottom-2&&a.left<b.right+6&&b.left<a.right+6)flag(P[i],P[j])}
    if([q('.bcfg b'),q('.bsub .useg')].some(cut)){if(h.classList.contains('two'))r2=true;else r1=true}
    return r1?1:r2?2:0};
  // the second line's troubles stay on the second line: once it has nothing left to give, a long name just scrolls or trails off
  let i1=0,i2=0;for(let g=0;g<10;g++){const bad=check();if(!bad)break;if(bad===2){if(i2<R2.length)h.classList.add(R2[i2++]);else break}else if(i1<R1.length)h.classList.add(R1[i1++]);else if(i2<R2.length)h.classList.add(R2[i2++]);else break}
  // the panels on the right start under the first line, unless the second line reaches in under them
  const t0=h.getBoundingClientRect().top,P=parts(),all=Math.max(0,...P.map(p=>p.r.bottom-t0)),low=P.filter(p=>p.low),reach=Math.max(0,...low.map(p=>p.r.right)),col=vw-14-Math.min(460,vw-28)-8;
  const one=reach>col?all:Math.max(0,...P.filter(p=>!p.low).map(p=>p.r.bottom-t0)),st=document.documentElement.style;
  if(all>0){st.setProperty('--hud',Math.round(all)+'px');st.setProperty('--hud1',Math.round(one||all)+'px')}
  // for the tech, Your System / Our Design shares the top bar's second line when that line leaves it the middle (so it takes nothing more
  // from the drawing); otherwise it sits just under the bar (the CSS default)
  {const sw0=$('scnSw');let top='';if(!SHOW&&sw0&&h.classList.contains('two')&&vw>600){const bs=q('.bsub'),w=sw0.offsetWidth,hh=sw0.offsetHeight;if(bs&&vis(bs)&&w){const b=bs.getBoundingClientRect();if(b.right+16<(vw-w)/2)top=Math.round(b.top-t0+(b.height-hh)/2)+'px'}}
    if(top)st.setProperty('--scnt',top);else st.removeProperty('--scnt')}}
// only when something it depends on changed: the width, the screen, Tech or Client, the scenario, the system's name, the systems
let _hudKey='';function hudFitSoon(force){const u=S.units||[],k=[document.documentElement.clientWidth,activeScreen,SHOW,AppCore&&AppCore.scenario,($('bCfgN')||{}).textContent,($('bOptC')||{}).textContent,u.length,u.map((x,i)=>unitName(i)).join('|')].join('·');
  if(!force&&k===_hudKey)return;_hudKey=k;hudFit()}
let _toastT=0;
function toast(msg){const t=$('coreToast');if(!t||activeScreen!=='build')return;t.textContent=msg;t.classList.remove('out');t.hidden=false;t.style.animation='none';void t.offsetWidth;t.style.animation='';clearTimeout(_toastT);
  _toastT=setTimeout(()=>{t.classList.add('out');_toastT=setTimeout(()=>{t.hidden=true;t.classList.remove('out')},260)},1700)}
/* one scenario dissolving into the other: a snapshot of the drawing as it was fades out over the new one (skipped when motion is reduced,
   in the attic view, or for a drawing too big to copy quickly) */
function crossfade(fn){if(VX.on)applyView();const d=$('bDraw'),f=$('bFade'),old=activeScreen==='build'&&VIEW==='sys'&&!d.hidden?d.querySelector('svg'):null;
  if(!old||reduceMotion()||old.getElementsByTagName('*').length>16000){fn();return}
  const g=old.cloneNode(true);f.classList.remove('go');f.replaceChildren(g);f.style.transform=d.style.transform;f.style.transformOrigin=d.style.transformOrigin;f.hidden=false;try{fn()}finally{clearTimeout(crossfade.t);// the copy keeps the old drawing's layer transform: it was drawn at an earlier anchor than the new one will be
    requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.add('go')));crossfade.t=setTimeout(()=>{f.hidden=true;f.classList.remove('go');f.replaceChildren();f.style.transform=''},520)}}
function goScenario(name){if(!AppCore||name===AppCore.scenario)return;tick();crossfade(()=>{if(AppCore.setScenario(name))AppCore.quiet(render)});syncCore();
  toast(name==='after'?'Our Design · the recommended system':'Your System · the house as found');flipFx(name)}
// After made fresh from the house as found (the tech's changes to After go, and come back with undo)
function restartAfter(){if(!AppCore)return;tick();const inAfter=AppCore.scenario==='after',go=()=>{if(AppCore.resetAfter()&&inAfter)AppCore.quiet(render)};if(inAfter)crossfade(go);else go();syncCore();toast('Our Design starts over from your system as found')}
function histStep(dir){if(!AppCore)return;const r=dir<0?AppCore.undo():AppCore.redo();if(!r)return;if(r.label===AW_LABEL)awHistStep(dir);/* (v198) the saved copy of the last file goes with it */tick();const go=()=>AppCore.quiet(render);if(r.moved){crossfade(go);flipFx(r.scenario)}else go();syncCore();
  toast((r.did==='undo'?'Undone: ':'Redone: ')+r.label.toLowerCase()+(r.moved?' · '+(r.scenario==='after'?'Our Design':'Your System'):''))}
// Tech or Client: the engine's SHOW. Presenting always happens on the drawing
function setMode(m){const c=m==='client';if(c&&activeScreen!=='build'){SHOW=true;if(buildSel==='sys'){buildSel='';buildSub=''}$('bPick').hidden=true;wkArm();location.hash='#build';syncCore();presentOn(true);return}
  if(c!==SHOW)setShow(c);syncCore()}
function setReport(open){const p=$('bReport');if(!p||open===!p.hidden)return;p.hidden=!open;$('bStage').classList.toggle('rep',open);$('bReportBtn').setAttribute('aria-expanded',String(open));if(open){closeHelp();closeFilt();$('bPick').hidden=true}}
AppCore.init();window.AppCore=AppCore;if(window.__rc)window.__rc.core=AppCore;AppCore.on('history',callOnHistory);AppCore.on('scenario',callOnHistory);// (v199) the call card
hudFitSoon(true);window.addEventListener('resize',()=>hudFitSoon());if(MOD_KEY!=='⌘')document.querySelectorAll('#bHelpPop .hkeys kbd').forEach(k=>{if(k.textContent==='⌘')k.textContent='Ctrl'});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>hudFitSoon(true));
AppCore.on('history',syncCore);AppCore.on('scenario',syncCore);
$('hUndo').addEventListener('click',()=>histStep(-1));$('hRedo').addEventListener('click',()=>histStep(1));
$('scnSw').addEventListener('click',e=>{const b=e.target.closest('[data-scn]');if(b)goScenario(b.dataset.scn)});
$('scnChip').addEventListener('click',()=>{goScenario('before');syncCore()});
$('scnReset').addEventListener('click',restartAfter);
/* (v156) presenting, the way back to Tech Mode is the small round button in the corner. A finger holds it down (a ring fills round it in
   about half a second) so a customer's stray tap can't drop the screen into Tech Mode; a short tap only says to hold it. A click with the
   trackpad or a mouse, or the keyboard, is deliberate and ends the presentation at once (so does Esc). In Tech Mode it's the switch's button */
{const b=$('mTech');let t=0,pt='',ht=0;const stop=()=>{if(t){clearTimeout(t);t=0}b.classList.remove('holding')};
  b.addEventListener('pointerdown',e=>{pt=e.pointerType||'';if(!SHOW||pt==='mouse')return;stop();b.classList.remove('hint');b.classList.add('holding');t=setTimeout(()=>{t=0;b.classList.remove('holding');setMode('tech')},600)});
  const up=()=>{if(!t)return;stop();if(!SHOW)return;b.classList.add('hint');clearTimeout(ht);ht=setTimeout(()=>b.classList.remove('hint'),2000)};
  b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',stop);
  b.addEventListener('contextmenu',e=>{if(SHOW)e.preventDefault()});
  b.addEventListener('click',()=>{const p=pt;pt='';if(SHOW&&(p==='touch'||p==='pen'))return;b.classList.remove('hint');setMode('tech')})}
$('bReportBtn').addEventListener('click',()=>setReport($('bReport').hidden));
$('bReport').addEventListener('click',e=>{if(e.target.closest('[data-rclose]'))setReport(false)});
document.addEventListener('pointerdown',e=>{if(!$('bReport').hidden&&!e.target.closest('#bReport')&&!e.target.closest('#bReportBtn'))setReport(false)});
// undo and redo from the keyboard (a text field keeps its own)
document.addEventListener('keydown',e=>{const mod=e.metaKey||e.ctrlKey;if(!mod||e.altKey)return;const k=(e.key||'').toLowerCase();if(k!=='z'&&k!=='y')return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;if(SHOW)return;e.preventDefault();histStep(k==='y'||e.shiftKey?1:-1)});
// Safari's own pinch on the page: the drawing handles its pinches, nothing else zooms
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
// …and every touch that starts on a drawing that zooms (System, Outdoor) is the drawing's own, from the first finger. iOS settles whether
//   the page may zoom or scroll the moment a touch begins (and, with the app shown inside another page, pays no heed to touch-action), so
//   waiting for the second finger is too late: the whole page zooms, toolbar and all, the drawing never hears the pinch, and its labels
//   just get bigger with everything. The drawings take their taps on pointerup (the Outdoor view's below, the System view's always have),
//   and a touch on one still lets go of a text field, as a tap anywhere would
['bDraw','bOut'].forEach(id=>{const el=$(id),own=e=>{if(e.cancelable)e.preventDefault()};
  el.addEventListener('touchstart',e=>{const a=document.activeElement;if(a&&!el.contains(a)&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))a.blur();own(e)},{passive:false});
  el.addEventListener('touchmove',own,{passive:false});
  ['gesturestart','gesturechange','gestureend'].forEach(t=>el.addEventListener(t,e=>e.preventDefault(),{passive:false}))});

