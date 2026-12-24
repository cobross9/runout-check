// how much of the overscan the live view has used up (1 = an edge of the box is about to show blank): the layer, moved by tx and scaled by k about
// the box's center, must still cover the box; zoomed out it covers less, zoomed in more
function viewDrift(){const r=drawBox();if(!VX.s0||!r.width)return 0;const k=bZ.scale/VX.s0,tx=Math.abs(VX.cx0-bZ.cx)*bZ.scale,ty=Math.abs(VX.cy0-bZ.cy)*bZ.scale;
  return Math.max(((r.width/2+tx)/k-r.width/2)/(OV*r.width),((r.height/2+ty)/k-r.height/2)/(OV*r.height))}
function viewFast(){const d=$('bDraw'),g=$('bGrid');if(!d||!bZ.scale||!VX.s0||!d.querySelector('svg')){applyView();return}
  if(!VX.on){VX.on=true;d.style.transformOrigin='50% 50%';if(g)g.style.transformOrigin=(d.offsetLeft+d.offsetWidth/2-g.offsetLeft)+'px '+(d.offsetTop+d.offsetHeight/2-g.offsetTop)+'px';setMoving(true);RL.add(viewWatch);picOn()}
  VX.t=performance.now();layerXform()}
function viewSettle(){if(!VX.on)return;VX.on=false;const g=VX.g;VX.g=null;
  if(g&&g.n>1){const ms=g.last-g.t0,L={n:g.n,ms:Math.round(ms),fps:Math.round((g.n-1)*1000/Math.max(1,ms)),worst:Math.round(g.worst),over:g.over,pic:g.pic,rel:0};PIC.lastG=L;const t=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{L.rel=Math.round(performance.now()-t)}))}
  picOff();if(!(typeof pdrag!=='undefined'&&pdrag.card&&pdrag.live))setMoving(false)}
/* the glass bars while something moves: blur off and a solid tint, set on each bar itself (about twenty elements, a trivial style pass)
   rather than through a class on <body>, which would send the browser through every node on the page, the drawing's thousands included */
const GLASS='#hud .brandchip,#hud .scnchip,.modesw,.histbar,.rail,.trail,.bvrow,.blay,.bhud>*,.scnsw,#hud .bsub .ubar,.bcfg,.tbtn,.btray,.simleg,.tabbar,.bghost';let _glass=null;
function glassStill(on){if(!_glass)_glass=[...document.querySelectorAll(GLASS)].map(el=>({el,bg:el.style.getPropertyValue('background')}));
  for(const {el,bg} of _glass){const st=el.style;if(on){st.setProperty('-webkit-backdrop-filter','none');st.setProperty('backdrop-filter','none');st.setProperty('background','var(--glass-still)')}
    else{st.removeProperty('-webkit-backdrop-filter');st.removeProperty('backdrop-filter');if(bg)st.setProperty('background',bg);else st.removeProperty('background')}}}
function setMoving(on){on=!!on;if(document.body.classList.contains('moving')===on)return;document.body.classList.toggle('moving',on);glassStill(on)}
// a gesture that simply stops (a finger lifted without a fling, a wheel gone quiet) is drawn for real a moment later
// a gesture still going (or a glide) that has panned past the overscan is drawn again where it is, so it never runs into blank
function viewWatch(now){if(!VX.on)return false;{const g=VX.g||(VX.g={t0:now,last:now,n:0,worst:0,over:0,pic:PIC.on});if(g.n){const dt=now-g.last;if(dt>g.worst)g.worst=dt;if(dt>34)g.over++}g.last=now;g.n++;if(PIC.on)g.pic=true}if(VX.down||_vAnim||now-VX.t<160){if(viewDrift()>=1){picOff();anchorView()}return true}applyView();return false}
function applyView(){viewSettle();anchorView()}
/* the drawing at the live view. Same scale, inside the overscan: only the layer transform moves (nothing drawn). Otherwise the drawing
   is drawn for real at this view and becomes the new anchor: the viewBox, OV of the box past every edge; the level of detail; the labels'
   size for this zoom (labF); the grid to match */
function anchorView(){const svg=$('bDraw').querySelector('svg');if(!svg)return;const r=drawBox();if(r.width<10||r.height<10)return;const b=bDrawSVG.base;
  if(!bZ.scale){stopView();Object.assign(bZ,fitView(r))}// a fit starts the view over: a glide still running (back from a part, a fling) is stale
  const det=bZ.scale>LOD_AT||spotOn()||soloSmall();if(det!==!!bDrawSVG.detail){bDrawSVG.detail=det;redrawInPlace()}
  svg.classList.toggle('focus',det&&!!buildSel&&!buildSel.startsWith('run:')&&buildSel!=='attic'&&buildSel!=='sys'&&!spotOn());
  {const fk=Math.round(r.width)+'x'+Math.round(r.height)+'|'+(b?b.join(','):'');if(fk!==_fitK){_fitK=fk;_fitS=fitView(r).scale}
    const lk=labF(bZ.scale)/11;svg.style.setProperty('--fs',(11*lk/bZ.scale).toFixed(3)+'px');svg.style.setProperty('--fs2',(12.5*lk/bZ.scale).toFixed(3)+'px');svg.style.setProperty('--fs3',(16*lk/bZ.scale).toFixed(3)+'px')}
  // the drawing this anchor was set on, at the same scale, still inside the overscan: only the layer moves (a fresh drawing from render() is anchored)
  if(svg===VX.svg&&bZ.scale===VX.s0&&r.width===VX.w&&r.height===VX.h&&svg.getAttribute('viewBox')===VX.vb&&viewDrift()<1){layerXform();setSpotK();if(!picValid()&&PIC.bad!==VX.vb)picSoon();return}
  const w=r.width*(1+2*OV)/bZ.scale,h=r.height*(1+2*OV)/bZ.scale,vb=`${(bZ.cx-w/2).toFixed(1)} ${(bZ.cy-h/2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;svg.setAttribute('viewBox',vb);VX.svg=svg;VX.vb=vb;VX.s0=bZ.scale;VX.cx0=bZ.cx;VX.cy0=bZ.cy;VX.w=r.width;VX.h=r.height;layerXform();setSpotK();tagsSoon();picSoon();
  {const g=$('bGrid'),sr=$('bStage').getBoundingClientRect();if(g&&sr.width>10){const x0=bZ.cx-(r.left-sr.left+r.width/2+OV*sr.width)/bZ.scale,y0=bZ.cy-(r.top-sr.top+r.height/2+OV*sr.height)/bZ.scale;
    g.setAttribute('viewBox',`${x0.toFixed(1)} ${y0.toFixed(1)} ${(sr.width*(1+2*OV)/bZ.scale).toFixed(1)} ${(sr.height*(1+2*OV)/bZ.scale).toFixed(1)}`);g.style.setProperty('--gk',(1/bZ.scale).toFixed(4));g.style.setProperty('--gmin',Math.max(0,Math.min(1,(bZ.scale-0.35)/0.8)).toFixed(2))}}}
function panTo(x,y){const svg=$('bDraw').querySelector('svg');if(!svg)return;const r=drawBox();const w=r.width/bZ.scale,h=r.height/bZ.scale;
  const dx=x-bZ.cx,dy=y-bZ.cy;if(Math.abs(dx)<w*0.3&&Math.abs(dy)<h*0.3)return;
  const x0=bZ.cx,y0=bZ.cy,t0=performance.now();animView(now=>{const t=Math.max(0,Math.min(1,(now-t0)/220)),e=1-Math.pow(1-t,3);bZ.cx=x0+dx*e;bZ.cy=y0+dy*e;applyView();return t<1})}
/* screen (viewBox units) -> deck coordinates at height z: inverse of P() */
const unP=(sx,sy,z)=>{const u=sx/0.866,v=(sy+z)/0.5;return [(u+v)/2,(v-u)/2]};
const zOfBoot=id=>{const z=(bDrawSVG.zMap||{})[id];return z!=null?z:(bDrawSVG.bootZ||0)};// a wye hangs in the air; the boxes sit on the ceiling
function bootPos(id){const b=(bDrawSVG.bootMap||{})[id];return b?[b[0],b[1]]:[0,0]}
let _redrawQ=false;function redrawNow(lite){const svg=$('bDraw').querySelector('svg');if(!svg)return;const html=bDrawSVG();svg.innerHTML=html.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');_drawGen++;markSel();markSpot();badgeLabels(svg);if(!lite)tagsSolve(svg)}
// a lite redraw (a box being dragged) skips the tag solver; the full render at the drop runs it
function redrawInPlace(){if(_redrawQ)return;_redrawQ=true;requestAnimationFrame(()=>{_redrawQ=false;redrawNow(false)})}
