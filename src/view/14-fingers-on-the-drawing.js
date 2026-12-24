let bLastTap=null;
// a flick keeps the view gliding on the GPU layer, then draws it for real where it stops
function fling(vx,vy){let v=[vx,vy];let last=performance.now();animView(now=>{const dt=Math.min(40,now-last);last=now;bZ.cx-=v[0]*dt/bZ.scale;bZ.cy-=v[1]*dt/bZ.scale;v=[v[0]*Math.pow(0.0025,dt/1000),v[1]*Math.pow(0.0025,dt/1000)];const more=Math.hypot(v[0],v[1])>0.02;if(more)viewFast();else applyView();return more})}
/* pan, pinch, wheel and dragging a box, wye or grille. The handlers record the fingers and arm a task; the task runs once per frame:
   a pan or pinch becomes one GPU transform (viewFast), a wheel step the same, and a dragged box moves two ways at once: it rides under
   the finger every frame as a plain translate, while its duct is re-routed (the engine's own lite redraw) as often as this device can
   manage, measured as it goes, never more than once a frame and never queued up. */
/* what a tap on the drawing points at: an assembly (and the piece of it), a duct (by its box, its tag or a wye), a part. null: nothing */
function tapPick(el){if(!el||!el.closest('#bDraw'))return null;{const pn=SHOW&&el.closest('[data-pin]');if(pn){const [ps,pb]=pn.dataset.pin.split('|');if(ps)return [ps,pb||'']}}const as=el.closest('[data-asm]');if(as){const sb=el.closest('[data-sub]');return ['asm:'+as.dataset.asm,sb&&as.contains(sb)&&COMP[sb.dataset.sub]?sb.dataset.sub:'']}
  const bt=el.closest('[data-boot]'),g=el.closest('g.part'),bid=bt&&bt.dataset.boot,rl=el.closest('g.runlab'),rd=el.closest('g[data-run]'),rid=rl?(rl.dataset.run?'run:'+rl.dataset.run:rl.dataset.pmx==='ret'?'ret':''):'';
  const id=rid||(bid&&/^r\d+[ab]?$/.test(bid)?'run:'+bid:bid&&/^w\d+$/.test(bid)?'run:r'+bid.slice(1):rd&&/^r\d+[ab]?$/.test(rd.dataset.run)?'run:'+rd.dataset.run:g?g.dataset.part:'');return id?[id,'']:null}
// what's under the spotlight's veil at a point (the veil lifted for the look); the attic floor everything sits on counts as nothing, so a
// tap on open space still closes
function underVeil(x,y){const L=$('bDraw').querySelector('#spotLayer');if(!L)return null;const d=L.style.display;L.style.display='none';let u=null;try{u=document.elementFromPoint(x,y)}finally{L.style.display=d}const t=tapPick(u);return t&&t[0]!=='attic'?t:null}
function attachPanZoom(){const svg=$('bDraw').querySelector('svg');if(!svg)return;const pts=new Map();let moved=false,start=null,startC=null,pinch=null,dragBoot=null,lockTry=false,pend=false;
  let vel=[0,0],lastMove=null;
  const viewTask=()=>{if(!pend)return false;pend=false;
    if(pts.size===2&&pinch){const a=[...pts.values()];const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);bZ.scale=Math.max(0.2,Math.min(40,pinch.scale*d/pinch.d));viewFast();return false}
    if(pts.size===1&&start&&moved&&!dragBoot){const c=pts.values().next().value;bZ.cx=startC[0]-(c[0]-start[0])/bZ.scale;bZ.cy=startC[1]-(c[1]-start[1])/bZ.scale;viewFast()}return false};
  /* a dragged box: pure vector chase. Each frame the newest finger position becomes one whole-inch position on the attic floor (the grid
     snap) kept in dragBoot.cur, and the box (with its label and flag) rides as a single translate; the duct stays drawn where it was,
     dimmed, with a dashed lead line from its fixed end to where the box now is. No state is written, nothing is re-routed, nothing is
     solved or saved: all of that happens once, in the drop */
  const bootTask=()=>{if(!dragBoot||!dragBoot.pend)return false;const c=dragBoot.pend;dragBoot.pend=null;const r=drawBox();
    const vx=bZ.cx+(c[0]-r.left-r.width/2)/bZ.scale,vy=bZ.cy+(c[1]-r.top-r.height/2)/bZ.scale,w=unP(vx,vy,zOfBoot(dragBoot.id));if(!dragBoot.base)dragBoot.base=bootPos(dragBoot.id);
    const nx=Math.round(dragBoot.base[0]+(w[0]-dragBoot.w0[0])),ny=Math.round(dragBoot.base[1]+(w[1]-dragBoot.w0[1])),cur=dragBoot.cur;if(cur&&cur[0]===nx&&cur[1]===ny)return false;
    dragBoot.cur=[nx,ny];svg.dataset.lift=dragBoot.id;
    const dx=nx-dragBoot.base[0],dy=ny-dragBoot.base[1],tx=(dx-dy)*0.866,ty=(dx+dy)*0.5,tr=`translate(${tx.toFixed(2)} ${ty.toFixed(2)})`;
    if(!dragBoot.parts){dragBoot.parts=[...svg.querySelectorAll(`[data-boot="${dragBoot.id}"]`)];dragBoot.parts.forEach(g=>{g.dataset.tr0=g.getAttribute('transform')||''});leadStart(svg,dragBoot)}
    for(const g of dragBoot.parts)g.setAttribute('transform',tr+(g.dataset.tr0?' '+g.dataset.tr0:''));
    leadTo(dragBoot,tx,ty,dx,dy);return false};
  // the ducts that meet this box, known by name (a run or branch ends at its ceiling box; trunk rN ends at wye wN and branches rNa and rNb
  // begin there; return gN begins at its grille), are drawn live as rubber bands while the box moves: from the end that stays where it is
  // to the box's collar, leaving each collar along its own axis, so a duct never looks torn off. Only the box itself moves as a picture;
  // the duct's own pieces (they carry the box's name) are hidden for the drag, and the real duct comes back, re-routed, at the drop
  function leadStart(svg,d){d.leads=[];const L=document.createElementNS(SVGNS,'g');L.setAttribute('class','leadlayer');svg.appendChild(L);d.layer=L;const PA=bDrawSVG.paths||{},dark=isDarkUI();
    const m=/^w(\d+)$/.exec(d.id),ids=m?['r'+m[1],'r'+m[1]+'a','r'+m[1]+'b']:[d.id],un=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
    for(const id of ids){const pa=PA[id];if(!pa||!pa.p3||pa.p3.length<4)continue;const p3=pa.p3,n=p3.length,nearA=m?id!=='r'+m[1]:pa.kind==='ret';
      const N=nearA?p3[0]:p3[n-1],Ni=nearA?p3[1]:p3[n-2],F=nearA?p3[n-1]:p3[0],Fi=nearA?p3[n-2]:p3[1],R=pa.R||((pa.dia||8)+4)/2,W=2.45*R*ISO.sc;
      const g=document.createElementNS(SVGNS,'g');g.setAttribute('class','dprev');g.dataset.prev=id;
      const mk=(c,w,op)=>{const e=document.createElementNS(SVGNS,'path');e.setAttribute('fill','none');e.setAttribute('stroke',c);e.setAttribute('stroke-width',w.toFixed(2));e.setAttribute('stroke-linecap','round');e.setAttribute('stroke-linejoin','round');if(op<1)e.setAttribute('stroke-opacity',String(op));g.appendChild(e);return e};
      const el={o:mk(pa.kind==='ret'?'var(--ret)':'var(--accent)',W+1.1*ISO.sc,0.9),b:mk(dark?'#7c7e83':'#b6b8bd',W,1),h:mk('#fff',W*0.3,dark?0.12:0.3),r:mk('#000',0.14*ISO.sc,dark?0.28:0.2)};
      // painted where the duct itself was in the drawing's far-to-near order, so what stood in front of the duct stands in front of the band
      const run=svg.querySelector(`g[data-run="${id}"]:not(.runlab)`),own=[...svg.querySelectorAll(`[data-boot="${id}"]`)].find(x=>!x.classList.contains('boot')&&x.hasAttribute('data-bb')),at=run||own;
      if(at&&at.parentNode)at.parentNode.insertBefore(g,at.nextSibling);else L.appendChild(g);
      d.leads.push({id,N,aN:un([Ni[0]-N[0],Ni[1]-N[1],Ni[2]-N[2]]),F,aF:un([Fi[0]-F[0],Fi[1]-F[1],Fi[2]-F[2]]),R,W,el,g});
      svg.querySelectorAll(`g[data-run="${id}"]`).forEach(x=>x.classList.add('mvh'))}
    if(d.parts)d.parts=d.parts.filter(x=>{if(x.classList.contains('boot'))return true;x.classList.add('mvh');return false})}
  // each rubber band for the box moved dx, dy on the floor: a curve from the far collar to the moved one, along each collar's axis, with
  // short ribs across it every few inches; one path per layer, so a frame costs four attribute writes per duct
  function leadTo(d,tx,ty,dx,dy){if(!d.leads)return;dx=dx||0;dy=dy||0;
    for(const l of d.leads){const N=[l.N[0]+dx,l.N[1]+dy,l.N[2]],F=l.F,D=Math.hypot(F[0]-N[0],F[1]-N[1],F[2]-N[2]),h=Math.max(2.2*l.R,0.38*D),c1=[0,1,2].map(k=>N[k]+l.aN[k]*h),c2=[0,1,2].map(k=>F[k]+l.aF[k]*h);
      const q3=[],pts=[];for(let i=0;i<=40;i++){const t=i/40,u=1-t,q=[0,1,2].map(k=>u*u*u*N[k]+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t*t*t*F[k]);q3.push(q);pts.push(P(q[0],q[1],q[2]))}
      const dd='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');l.el.o.setAttribute('d',dd);l.el.b.setAttribute('d',dd);l.el.h.setAttribute('d',dd);
      let rs='',acc=0;for(let i=1;i<pts.length;i++){acc+=Math.hypot(q3[i][0]-q3[i-1][0],q3[i][1]-q3[i-1][1],q3[i][2]-q3[i-1][2]);if(acc<2.6||i===pts.length-1)continue;acc=0;
        const a=pts[i-1],b=pts[i],ux=b[0]-a[0],uy=b[1]-a[1],ul=Math.hypot(ux,uy)||1,nx=-uy/ul*l.W*0.46,ny=ux/ul*l.W*0.46;rs+=`M${(b[0]-nx).toFixed(1)} ${(b[1]-ny).toFixed(1)}L${(b[0]+nx).toFixed(1)} ${(b[1]+ny).toFixed(1)}`}
      l.el.r.setAttribute('d',rs)}}
  function leadEnd(svg,d){if(d.layer)d.layer.remove();if(d.leads)for(const l of d.leads)if(l.g)l.g.remove();svg.querySelectorAll('.mvh').forEach(g=>g.classList.remove('mvh'));if(d.parts)for(const g of d.parts){g.setAttribute('transform',g.dataset.tr0||'');if(!g.dataset.tr0)g.removeAttribute('transform')}}
  svg.addEventListener('pointerdown',e=>{stopView();if(AppCore)AppCore.isDragging=true;vel=[0,0];lastMove=[e.clientX,e.clientY,performance.now()];pts.set(e.pointerId,[e.clientX,e.clientY]);try{svg.setPointerCapture(e.pointerId)}catch(err){}moved=false;pend=false;start=[e.clientX,e.clientY];startC=[bZ.cx,bZ.cy];VX.down=true;
    const bt0=SHOW||e.target.closest('#spotLayer')?null:e.target.closest('[data-boot]'),bt=S.bLockDucts?null:bt0;lockTry=!!(bt0&&S.bLockDucts);dragBoot=bt&&pts.size===1?{id:bt.dataset.boot,sx:e.clientX,sy:e.clientY,pend:null,cur:null,parts:null,leads:null}:null;
    if(dragBoot){if(VX.on)applyView();const r=drawBox();const vx=bZ.cx+(e.clientX-r.left-r.width/2)/bZ.scale,vy=bZ.cy+(e.clientY-r.top-r.height/2)/bZ.scale;dragBoot.w0=unP(vx,vy,zOfBoot(dragBoot.id));dragBoot.p0=S.bPos[dragBoot.id]?S.bPos[dragBoot.id].slice():null}
    if(pts.size===2){const a=[...pts.values()];pinch={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),scale:bZ.scale}}});
  svg.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2&&pinch){moved=true;pend=true;RL.add(viewTask);return}
    if(pts.size===1&&start&&dragBoot){if(!moved&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>3)moved=true;if(moved){dragBoot.pend=[e.clientX,e.clientY];RL.add(bootTask)}return}
    if(pts.size===1&&start){if(!moved&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4){const ae=document.activeElement;if(ae&&svg.contains(ae)&&ae.blur)ae.blur();moved=true;if(e.pointerType==='mouse')svg.classList.add('dragging');if(lockTry){lockTry=false;lockHint()}}
      if(moved){const now=performance.now();if(lastMove){const dt=Math.max(1,now-lastMove[2]);vel=[0.6*vel[0]+0.4*(e.clientX-lastMove[0])/dt,0.6*vel[1]+0.4*(e.clientY-lastMove[1])/dt]}lastMove=[e.clientX,e.clientY,now];pend=true;RL.add(viewTask)}}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(svg.classList.contains('dragging'))svg.classList.remove('dragging');if(pts.size===0){VX.down=false;const tapped=!moved;start=null;pend=false;
      /* the drop, as one batch: the last finger position snapped to the grid, that one position written to the house, the gate opened,
         then a single render: the duct re-routed to its box, every airflow solved again, the drawing drawn once, saved once, one undo step.
         A cancelled touch (the system took it) puts the box back and writes nothing */
      if(dragBoot&&moved){if(dragBoot.pend)bootTask();const d=dragBoot;dragBoot=null;delete svg.dataset.lift;leadEnd(svg,d);
        if(e.type!=='pointerup'||!d.cur){if(AppCore)AppCore.isDragging=false;return}
        S.bPos={...S.bPos,[d.id]:d.cur};if(AppCore)AppCore.isDragging=false;tick();render();return}
      if(AppCore)AppCore.isDragging=false;
      const flung=e.type==='pointerup'&&!dragBoot&&moved&&lastMove&&performance.now()-lastMove[2]<80&&Math.hypot(vel[0],vel[1])>0.15;if(flung)fling(vel[0],vel[1]);else if(moved)applyView();dragBoot=null;// a cancelled touch settles where it is
      if(tapped&&e.type==='pointerup'){const el=document.elementFromPoint(e.clientX,e.clientY);
      if(el&&el.closest('#spotLayer')){const sb=el.closest('.spotmag [data-sub]');if(sb){const s2=sb.dataset.sub;if(buildSel.startsWith('asm:')&&COMP[s2]&&s2!==buildSub){buildSub=s2;tick();renderBuild()}}
        else if(!el.closest('.spotmag')){// presenting: a tap on a dimmed part explains that part straight away; a tap on nothing closes
          const t=SHOW?underVeil(e.clientX,e.clientY):null;if(t&&(t[0]!==buildSel||t[1]!==buildSub))selectTarget(t[0],t[1]);else selectTarget('')}return}
      if(SHOW){const pn=el&&el.closest('[data-pin]');if(pn){const [ps,pb]=pn.dataset.pin.split('|');if(ps){selectTarget(ps,pb||'');return}}}// (v156) a pin or a part's name
      const as=el&&el.closest('[data-asm]');if(as){const sb=el.closest('[data-sub]'),s2=sb&&as.contains(sb)&&COMP[sb.dataset.sub]?sb.dataset.sub:'';selectTarget('asm:'+as.dataset.asm,s2);return}
      const bt=el&&el.closest('[data-boot]'),g=el&&el.closest('g.part'),bid=bt&&bt.dataset.boot,rl=el&&el.closest('g.runlab'),rid=rl?(rl.dataset.run?'run:'+rl.dataset.run:rl.dataset.pmx==='ret'?'ret':''):'';const id=rid||(bid&&/^r\d+[ab]?$/.test(bid)?'run:'+bid:bid&&/^w\d+$/.test(bid)?'run:r'+bid.slice(1):g?g.dataset.part:'');if(SHOW){selectTarget(id);return}const now=performance.now();if(id&&bLastTap&&bLastTap.id===id&&now-bLastTap.t<380){bLastTap=null;if(buildSel!==id){buildSel=id;renderBuild()}zoomToPart(id);return}bLastTap={id,t:now};selectPart(id)}}};
  svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
  // a wheel (or a trackpad pinch) zooms about the pointer; the view is drawn once the wheel goes quiet
  const wheelTask=()=>{viewFast();return false};
  svg.addEventListener('wheel',e=>{e.preventDefault();const r=drawBox();const k=Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?0.01:0.0022));const ox=e.clientX-r.left-r.width/2,oy=e.clientY-r.top-r.height/2;const px=bZ.cx+ox/bZ.scale,py=bZ.cy+oy/bZ.scale;bZ.scale=Math.max(0.2,Math.min(40,bZ.scale*k));bZ.cx=px-ox/bZ.scale;bZ.cy=py-oy/bZ.scale;RL.add(wheelTask)},{passive:false});
  // a trackpad's pinch as Safari sends it (gesture events, no finger down: a pinch on the screen is the pointers' own), zoomed like the wheel
  let sg=null;
  svg.addEventListener('gesturestart',e=>{e.preventDefault();if(pts.size||VIEW!=='sys'){sg=null;return}stopView();const r=drawBox(),ox=(Number.isFinite(e.clientX)?e.clientX:r.left+r.width/2)-r.left-r.width/2,oy=(Number.isFinite(e.clientY)?e.clientY:r.top+r.height/2)-r.top-r.height/2;
    sg={s:bZ.scale,ox,oy,px:bZ.cx+ox/bZ.scale,py:bZ.cy+oy/bZ.scale}},{passive:false});
  svg.addEventListener('gesturechange',e=>{e.preventDefault();if(!sg||pts.size||!(e.scale>0))return;bZ.scale=Math.max(0.2,Math.min(40,sg.s*e.scale));bZ.cx=sg.px-sg.ox/bZ.scale;bZ.cy=sg.py-sg.oy/bZ.scale;RL.add(wheelTask)},{passive:false});
  svg.addEventListener('gestureend',e=>{e.preventDefault();sg=null},{passive:false});
  applyView();
}
if(window.ResizeObserver)new ResizeObserver(()=>applyView()).observe($('bDraw'));
{const d=$('bDraw');new MutationObserver(ms=>{for(const m of ms){if(m.target===d&&m.type==='attributes')continue;if(m.type==='attributes'&&m.oldValue===m.target.getAttribute(m.attributeName))continue;picSoon(900);return}}).observe(d,{subtree:true,childList:true,attributes:true,attributeOldValue:true,characterData:true});// (a change to the drawing: after the sheet has slid in)
  try{if(matchMedia('(pointer: coarse)').matches)picLayers(true)}catch(e){}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)picSoon()});if(_mqDark&&_mqDark.addEventListener)_mqDark.addEventListener('change',()=>picSoon());
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{PIC.svg=null;picSoon()});// the labels' font arriving changes the drawing
  {let taps=[];const v=document.querySelector('.brandchip .ver');if(v)v.addEventListener('click',()=>{const t=performance.now();taps=taps.filter(x=>t-x<1000);taps.push(t);if(taps.length>=3){taps=[];picDiag()}})}}
