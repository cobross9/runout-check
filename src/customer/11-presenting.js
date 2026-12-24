/* ---- Client Presentation View: the option sheet, and each line on its own screen ---- */
/* the screens: every line item, tier by tier, option by option */
function wkList(){const D=optData(),L=[];for(const [t] of OPT_T)for(const o of D.o)if(o.t===t&&o.it.length)o.it.forEach((it,ii)=>L.push({o,it,ii,n:o.it.length}));return L}
/* the selection a line shows, set without drawing (the next render draws it): the drawing closes in on its part, the controls up close for
   a part in the control box; a line with no part on this system shows the system whole */
function wkPrep(s){const it=s.it,ok=optSelOK(it.sel,it.sub);$('bPick').hidden=true;if(SDEMO)surgeEnd();if(PDEMO)purEnd();cdemoStop(true);OZ.k=1;OZ.px=0;OZ.py=0;
  VIEW=it.sel==='attic'?'attic':it.sel==='out'?'out':'sys';
  if(!ok){buildSel='';buildSub='';OCTL=null;return}
  if(!keepOK(it.sel))DUCTOK=false;unhideFor(it.sel);buildSel=it.sel;buildSub=it.sel==='out'||it.sel==='attic'||it.sel.startsWith('asm:')?it.sub:'';
  OCTL=it.sel==='out'&&OCTL_P.includes(it.sub)?{u:S.unitIx|0,t0:performance.now()}:null}
/* presenting starts here: Your System as found, on the option sheet when it has a line (else the drawing, to explore, as before); keep: a
   part the tech chose to show stays the presentation it was. Where the tech was (the part, the view, the zoom) is kept for Tech Mode */
function wkArm(keep,ps,pb){WK.prev=null;if(WK.off){WK.on=false;WK.i=-1;return}// (the older tests present the drawing itself: they turn this off)
  WK.prev={sel:ps!==undefined?ps:buildSel,sub:pb!==undefined?pb:buildSub,view:VIEW,scn:AppCore?AppCore.scenario:'before',z:bZ.scale?{scale:bZ.scale,cx:bZ.cx,cy:bZ.cy}:null,oz:{k:OZ.k,px:OZ.px,py:OZ.py},fk:_frame.key,fb:_frame.back?{..._frame.back}:null,sb:_spot.back?{..._spot.back}:null};
  if(AppCore&&AppCore.scenario==='after'&&AppCore.setScenario('before')){AppCore.quiet(()=>{});syncCore()}
  WK.L=wkList();WK.fx=false;WK.gk='';
  if(keep&&buildSel&&buildSel!=='sys'&&buildSel!=='opt'){WK.on=false;WK.i=-1}else if(WK.L.length){WK.on=true;WK.i=-1;buildSel='';buildSub='';OCTL=null}else{WK.on=false;WK.i=-1;if(buildSel==='opt'){buildSel='';buildSub=''}}}
/* Tech Mode: back where the tech was */
function wkDisarm(){const P=WK.prev;WK.on=false;WK.i=-1;WK.fx=false;WK.prev=null;if(!P)return;
  if(SDEMO)surgeEnd();if(PDEMO)purEnd();cdemoStop(true);OCTL=null;buildSel=P.sel;buildSub=P.sub;VIEW=P.view;if(AppCore&&AppCore.scenario!==P.scn&&AppCore.setScenario(P.scn)){AppCore.quiet(()=>{});syncCore()}
  stopView();if(P.z)Object.assign(bZ,P.z);Object.assign(OZ,P.oz);_frame.key=P.fk;_frame.back=P.fb;_spot.key='';_spot.prev=null;_spot.geo=null;_spot.k=1;_spot.back=P.sb}// (the presented part's spotlight let go without gliding back to where it began)
/* to line i (-1: the option sheet), drawn once */
function wkGo(i){if(!SHOW)return;if(WK.fx){WK.fx=false;if(AppCore&&AppCore.scenario==='after'&&AppCore.setScenario('before'))AppCore.quiet(()=>{})}
  if(!WK.on||i<0){WK.L=wkList();WK.gk=''}if(!WK.L.length){if(WK.on)wkEnd();return}WK.on=true;i=i|0;if(i>=WK.L.length)i=-1;WK.i=i;
  if(i<0){if(SDEMO)surgeEnd();if(PDEMO)purEnd();cdemoStop(true);OCTL=null;buildSel='';buildSub=''}else wkPrep(WK.L[i]);tick();renderBuild();syncCore();
  if(i<0){const g=$('bWk');if(g)g.scrollTop=0}}
/* out of the option sheet, to the drawing to explore (the whole system, as found) */
function wkEnd(){if(!WK.on)return;if(WK.fx){WK.fx=false;if(AppCore&&AppCore.scenario==='after'&&AppCore.setScenario('before'))AppCore.quiet(()=>{})}
  WK.on=false;WK.i=-1;if(SDEMO)surgeEnd();if(PDEMO)purEnd();cdemoStop(true);OCTL=null;VIEW='sys';buildSel='';buildSub='';tick();renderBuild();syncCore();
  if(typeof presentOn==='function')setTimeout(()=>{if(!SHOW||WK.on||buildSel||VIEW!=='sys')return;const r=drawBox();if(r.width<10||!bDrawSVG.base)return;viewTo(fitView(r),380)},60)}
/* Now / With it (As found / Fixed for a repair): Our Design, the part put right */
function wkFix(on){on=!!on;if(!AppCore||!SHOW||!WK.on||WK.i<0||on===WK.fx)return;WK.fx=on;goScenario(on?'after':'before')}
const optCanFix=it=>optSelOK(it.sel,it.sub)&&(it.kind==='fix'||it.sub==='osurge'&&/^(rec|spent)$/.test(outRec().surge||'')||(it.sub==='ohs'||it.k==='a:hardstart')&&outRec().hs==='rec');
/* the stage's classes first, so the drawing is laid out for the card before it's drawn */
function wkClass(){const on=SHOW&&WK.on&&activeScreen==='build',f=on&&WK.i>=0?WK.L[WK.i]:null,st=$('bStage');if(on&&WK.i>=0&&!f){WK.i=-1}
  st.classList.toggle('wk',on);st.classList.toggle('wkg',on&&WK.i<0);st.classList.toggle('wkf',on&&!!f);st.classList.toggle('wkdemo',on&&!!f&&(!!CDEMO||!!SDEMO||!!PDEMO));$('bWk').hidden=!(on&&WK.i<0);$('bWkCard').hidden=!(on&&!!f)}
function wkPaint(){if(!SHOW||!WK.on)return;if(WK.i<0)wkGlance();else wkCard()}
const WKIC={chev:'<svg class="wkic2" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',back:'<svg class="wkic2" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  look:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',warn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l9 16H3l9-16z"/><path d="M12 10v4"/><path d="M12 17.2v.3"/></svg>',
  fix:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0-5.4 5.1L4 16.7 7.3 20l5.1-5.1a4 4 0 0 0 5.1-5.4l-2.4 2.4-2.6-.5-.5-2.6 2.5-2.3z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z"/></svg>',shield:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>'};
const optSys=()=>((S.units||[]).length>1?unitName(S.unitIx)+' · ':'')+tonTxt(S.tons||3)+' ton '+(S.sysType==='hp'||S.bHeat==='ahhp'?'heat pump':'system');
