/* ---- System | Attic: the drawing of the whole system, or the attic on its own as a big cutaway (its parts tappable). VIEW is which; ALAY is
   what the attic view shows (airflow, heat, ducts). Picking anything in the attic from ◎ or stepping through the issues goes to the attic view,
   anything else back to the system ---- */
let VIEW='sys',_attSize=null,_atScroll='';const ALAY={air:1,heat:1,ducts:1};
// the Outdoor view's own zoom and pan on top of its fit (k: zoom, px/py: pan in px), the one last drawn (rk..), and the gesture's state
const OZ={k:1,px:0,py:0,rk:1,rpx:0,rpy:0,c:[0,0],kMin:0.45,kMax:4,aw:600,ah:400,key:null,pts:new Map(),g:null,moved:false,eat:false,tapT:0,quiet:0,raf:0};
function renderAttic(){const el=$('bAtt');if(VIEW!=='attic'||el.hidden)return;const r=el.getBoundingClientRect();if(r.width<40||r.height<40)return;
  const cap=$('bCap'),capH=SHOW&&!cap.hidden?cap.getBoundingClientRect().height:0,bottomSheet=!SHOW&&$('bStage').classList.contains('open')&&innerWidth<760;
  // on After, an attic that was put right (it had findings as found, and has none now) wears its Done right badge
  const redone=!!AppCore&&AppCore.scenario==='after'&&!atticIssues().length&&AppCore.beforeInfo().issues.some(x=>x.sel==='attic');
  el.innerHTML=atticBigSVG(atticRec(),r.width,r.height,{sel:buildSel==='attic'?(buildSub||''):null,lay:ALAY,done:DUCTOK||redone,load:{now:atticLoad(false),done:atticLoad(true)},top:bigTop(el),bottom:SHOW?(capH?capH+18:16):bottomSheet?10:56,tightN:tightDucts().length});_attSize=[r.width,r.height]}
function syncView(){$('bView').querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===VIEW)));$('bLay').hidden=VIEW!=='attic';$('bLay').querySelectorAll('[data-lay]').forEach(b=>b.setAttribute('aria-pressed',String(!!ALAY[b.dataset.lay])))}
function setView(vw){if(vw===VIEW)return;VIEW=vw;if(vw==='out')OZ.key=null;$('bPick').hidden=true;closeFilt();if(vw==='attic'&&buildSel&&buildSel!=='attic'||vw==='out'&&buildSel&&buildSel!=='out'||vw==='sys'&&buildSel==='out'){buildSel='';buildSub=''}if(vw==='sys'&&!keepOK(buildSel))DUCTOK=false;renderBuild()}
/* the attic's sheet opens at the part tapped */
function atticSheetTo(){return;const k=buildSel==='attic'&&!SHOW?buildSub:'';if(k===_atScroll)return;_atScroll=k;if(!k)return;const g=$('bPanel').querySelector(`[data-agrp="${k}"]`);if(g)$('bSheet').scrollTop=Math.max(0,g.offsetTop-10)}
