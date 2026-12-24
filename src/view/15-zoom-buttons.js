$('bFit').addEventListener('click',()=>{if(VIEW==='out'){OZ.k=1;OZ.px=0;OZ.py=0;renderOut();return}stopView();bZ.scale=0;renderBuild()});
/* zoom in and out (the buttons over the fit button, and + / − on a keyboard): the drawing's own zoom about the middle of the view, so the
   labels are sized and laid out for it. On an iPad a pinch can be the device's (the whole page zooms, toolbar and all, and a page shown
   inside another page can neither stop that nor see it), so these are the sure way in */
function zoomBy(f){
  if(VIEW==='out'){const k0=OZ.k,px0=OZ.px,py0=OZ.py,k1=Math.max(OZ.kMin,Math.min(OZ.kMax,k0*f));if(Math.abs(k1/k0-1)<1e-3)return;const t0=performance.now();
    const step=now=>{const t=Math.max(0,Math.min(1,(now-t0)/180)),e=1-Math.pow(1-t,3),k=k0*Math.pow(k1/k0,e),q=k/k0;OZ.k=k;OZ.px=px0*q;OZ.py=py0*q;ozClamp();
      if(t>=1&&Math.abs(OZ.k-1)<1e-3){OZ.k=1;if(Math.abs(OZ.px)<0.5)OZ.px=0;if(Math.abs(OZ.py)<0.5)OZ.py=0}// back at the fit: exactly (the fit button goes)
      ozLive();if(t<1)requestAnimationFrame(step);else ozSettle(0)};
    requestAnimationFrame(step);return}
  if(VIEW!=='sys')return;stopView();if(!bZ.scale)applyView();const s0=bZ.scale,s1=Math.max(0.2,Math.min(40,s0*f));if(!s0||Math.abs(s1/s0-1)<1e-3)return;const t0=performance.now();
  animView(now=>{const t=Math.max(0,Math.min(1,(now-t0)/200)),e=1-Math.pow(1-t,3);bZ.scale=s0*Math.pow(s1/s0,e);applyView();return t<1})}
$('bZin').addEventListener('click',()=>zoomBy(1.6));$('bZout').addEventListener('click',()=>zoomBy(1/1.6));
document.addEventListener('keydown',e=>{const k=e.key;if((k!=='+'&&k!=='='&&k!=='-'&&k!=='_')||activeScreen!=='build'||e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target;
  if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;if(VIEW!=='out'&&VIEW!=='sys')return;e.preventDefault();zoomBy(k==='+'||k==='='?1.6:1/1.6)});// a glide still running (a fling) stops, so the fit stays put
