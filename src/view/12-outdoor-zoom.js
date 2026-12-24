/* ---- the Outdoor view zooms and pans like the system drawing (v126): two fingers pinch about where they are (and carry it along), the
   wheel or a trackpad pinch zooms about the pointer, one finger drags it; picking a part, or the fit button, puts it back. While it moves,
   the scene and its tags only move (one transform on each, against the view last drawn); once it stops it is drawn again at the new view,
   the tags sized for it and laid out again clear of the parts. A drag never counts as a tap ---- */
const ozDefault=()=>OZ.k===1&&!OZ.px&&!OZ.py;
function ozSync(){$('bStage').classList.toggle('ozoom',VIEW==='out'&&!ozDefault())}
function ozClamp(){OZ.k=Math.max(OZ.kMin,Math.min(OZ.kMax,OZ.k));const lx=OZ.aw*OZ.k*0.5+40,ly=OZ.ah*OZ.k*0.5+40;OZ.px=Math.max(-lx,Math.min(lx,OZ.px));OZ.py=Math.max(-ly,Math.min(ly,OZ.py))}
function ozLive(){OZ.raf=0;const svg=$('bOut').querySelector('svg');if(!svg)return;const c=OZ.c,q=OZ.k/OZ.rk,tx=c[0]+OZ.px-q*(c[0]+OZ.rpx),ty=c[1]+OZ.py-q*(c[1]+OZ.rpy),T=`translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${q.toFixed(4)})`;
  const sc=svg.querySelector('.oscene');if(sc){sc.style.transition='';sc.style.transformOrigin='0 0';sc.style.transform=T}
  // the tags ride on the points they name and grow only the way they will once it's drawn again (about the cube root of the zoom, within
  // a point under and four over their base size), so they're already about the right size before they're laid out again
  const E=outBigSVG.tags&&outBigSVG.tags.env,f0=E?E.fs:13,b0=E&&E.fs0?E.fs0:f0,st=Math.max(b0-1,Math.min(b0+4,f0*Math.pow(q,0.3)))/f0;
  for(const g of svg.querySelectorAll('.otags .otag')){const ax=+g.dataset.ax||0,ay=+g.dataset.ay||0;g.style.transformOrigin='0 0';g.style.transform=`translate(${(tx+(q-st)*ax).toFixed(1)}px,${(ty+(q-st)*ay).toFixed(1)}px) scale(${st.toFixed(4)})`}}
const ozLiveSoon=()=>{if(!OZ.raf)OZ.raf=requestAnimationFrame(ozLive)};
function ozSettle(ms){clearTimeout(OZ.quiet);OZ.quiet=setTimeout(()=>{if(OZ.pts.size||VIEW!=='out')return;renderOut()},ms==null?110:ms)}
const ozAt=(e,r)=>[e.clientX-r.left,e.clientY-r.top];
$('bOut').addEventListener('pointerdown',e=>{if(VIEW!=='out'||(e.pointerType==='mouse'&&e.button!==0))return;const r=$('bOut').getBoundingClientRect();if(e.isPrimary&&OZ.pts.size)OZ.pts.clear();OZ.pts.set(e.pointerId,ozAt(e,r));
  if(OZ.pts.size===1){OZ.g={x:e.clientX,y:e.clientY,px:OZ.px,py:OZ.py};OZ.moved=false;window.addEventListener('pointermove',ozMove,{passive:false});window.addEventListener('pointerup',ozUp);window.addEventListener('pointercancel',ozUp)}
  else if(OZ.pts.size===2){const a=[...OZ.pts.values()];OZ.g={pinch:true,d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1,m:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],k:OZ.k,px:OZ.px,py:OZ.py};OZ.moved=true}});
function ozMove(e){if(!OZ.pts.has(e.pointerId))return;const r=$('bOut').getBoundingClientRect();OZ.pts.set(e.pointerId,ozAt(e,r));const g=OZ.g;if(!g)return;
  if(g.pinch&&OZ.pts.size>=2){const a=[...OZ.pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1,mid=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];
    const k=Math.max(OZ.kMin,Math.min(OZ.kMax,g.k*d/g.d)),q=k/g.k,c=OZ.c;OZ.k=k;OZ.px=q*g.px+(1-q)*(g.m[0]-c[0])+(mid[0]-g.m[0]);OZ.py=q*g.py+(1-q)*(g.m[1]-c[1])+(mid[1]-g.m[1]);ozClamp();ozLiveSoon();e.preventDefault();return}
  if(!g.pinch){const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!OZ.moved&&Math.hypot(dx,dy)<7)return;OZ.moved=true;OZ.px=g.px+dx;OZ.py=g.py+dy;ozClamp();ozLiveSoon();e.preventDefault()}}
function ozUp(e){if(!OZ.pts.has(e.pointerId))return;OZ.pts.delete(e.pointerId);
  // a finger (or pen) lifted without moving: a tap, the drawing's own (the page's click isn't waited for: a touch the drawing owns may never make one)
  if(!OZ.pts.size&&!OZ.moved&&e.type==='pointerup'&&e.pointerType!=='mouse'&&VIEW==='out'){window.removeEventListener('pointermove',ozMove);window.removeEventListener('pointerup',ozUp);window.removeEventListener('pointercancel',ozUp);OZ.g=null;
    OZ.tapT=performance.now();outPick(document.elementFromPoint(e.clientX,e.clientY));return}
  if(OZ.pts.size===1){const p=[...OZ.pts.values()][0],r=$('bOut').getBoundingClientRect();OZ.g={x:p[0]+r.left,y:p[1]+r.top,px:OZ.px,py:OZ.py};return}
  if(OZ.pts.size)return;window.removeEventListener('pointermove',ozMove);window.removeEventListener('pointerup',ozUp);window.removeEventListener('pointercancel',ozUp);OZ.g=null;
  if(OZ.moved){OZ.eat=true;setTimeout(()=>{OZ.eat=false},400);ozSettle(60)}}
$('bOut').addEventListener('click',e=>{if(OZ.eat){OZ.eat=false;e.stopImmediatePropagation();e.preventDefault()}},true);
$('bOut').addEventListener('wheel',e=>{if(VIEW!=='out')return;e.preventDefault();const r=$('bOut').getBoundingClientRect(),f=ozAt(e,r),c=OZ.c;
  const k=Math.max(OZ.kMin,Math.min(OZ.kMax,OZ.k*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?0.01:0.0022)))),q=k/OZ.k;OZ.px=q*OZ.px+(1-q)*(f[0]-c[0]);OZ.py=q*OZ.py+(1-q)*(f[1]-c[1]);OZ.k=k;ozClamp();ozLiveSoon();ozSettle(140)},{passive:false});
/* a trackpad's pinch, as Safari sends it (gesture events, no finger on the screen; a pinch on the screen comes as pointers and is taken
   above, so these do nothing while a finger is down): the same zoom about where the pinch is, drawn again once it stops */
let OG=null;
$('bOut').addEventListener('gesturestart',e=>{e.preventDefault();if(VIEW!=='out'||OZ.pts.size){OG=null;return}const r=$('bOut').getBoundingClientRect();
  OG={k:OZ.k,px:OZ.px,py:OZ.py,f:[(Number.isFinite(e.clientX)?e.clientX:r.left+r.width/2)-r.left,(Number.isFinite(e.clientY)?e.clientY:r.top+r.height/2)-r.top]}},{passive:false});
$('bOut').addEventListener('gesturechange',e=>{e.preventDefault();if(!OG||OZ.pts.size||!(e.scale>0))return;const c=OZ.c,k=Math.max(OZ.kMin,Math.min(OZ.kMax,OG.k*e.scale)),q=k/OG.k;
  OZ.k=k;OZ.px=q*OG.px+(1-q)*(OG.f[0]-c[0]);OZ.py=q*OG.py+(1-q)*(OG.f[1]-c[1]);ozClamp();ozLiveSoon();ozSettle(180)},{passive:false});
$('bOut').addEventListener('gestureend',e=>{e.preventDefault();if(OG){OG=null;ozSettle(60)}},{passive:false});
