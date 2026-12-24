/* ---- the labels' size and their room (v126). A label is sized for the zoom: one size at the fit, growing as the drawing is zoomed in
   (by the zoom to the 0.35 power, so a 2x zoom makes it about a quarter bigger) and a little smaller zoomed out, never under 1.5 px less
   or over 6 px more than its fit size (labF). And it keeps clear of the parts: what the parts cover is drawn once per drawing into a grid
   (occRaster: every shape of the equipment, ducts, boxes, pipes and lines filled and stroked as drawn, the attic and the labels left out,
   read back as a summed-area table, so the share of any box the parts cover is four lookups). tagsSolve then gives each label its own
   spot if that is clear, or else the best of rings of spots round where the drawing put it, nearest first: little over the parts,
   nothing over another label, inside the clear part of the screen, a leader not run across the parts, as close in as it can. A label
   moved off its part gets a fine leader back to it, with a dot where it points; the leader is drawn in em inside the label's own shift
   group, so it scales with the label through a zoom and never needs drawing again until the next solve. The grid is made off the critical
   path (a moment after the drawing changes, never under a finger), and until it is, the last one stands in when it is for the same
   drawing; a zoom that settles solves again at its new size, in a few milliseconds ---- */
const LAB_DIRS=[...Array(16)].map((_,k)=>{const a=k*Math.PI/8;return [Math.cos(a),Math.sin(a)]}),LAB_R=[0.3,0.8,1.4,2.2,3.2,4.4,5.8,7.6,9.8,12.5];
// do the segments a-b and c-d cross (touching ends don't count)
const segX=(ax,ay,bx,by,cx,cy,dx,dy)=>{const o=(px,py,qx,qy,rx,ry)=>(qx-px)*(ry-py)-(qy-py)*(rx-px),d1=o(cx,cy,dx,dy,ax,ay),d2=o(cx,cy,dx,dy,bx,by),d3=o(ax,ay,bx,by,cx,cy),d4=o(ax,ay,bx,by,dx,dy);return d1*d2<0&&d3*d4<0};
let _tgS=0,_tgT=0,_tgF=0,_fitS=0,_fitK='',_labV=0;
function labF(s){const b=labPx();if(!(_fitS>0)||!(s>0))return b;return Math.max(b-1.5,Math.min(b+6,b*Math.pow(s/_fitS,0.35)))}
/* what the parts cover: the shapes under groups (filled and stroked as they carry it, inherited through their groups, transforms followed),
   drawn into a canvas of cells cs units square over the box bx [x0,y0,w,h], read back as a summed-area table. Faint shapes (under a quarter
   opaque: shadows, glows) and what skip() names are left out, and with hidden set, any group the page has hidden; an outline thinner than a
   cell round a shape that is filled anyway adds nothing, so it isn't drawn. As a job: the shapes are listed in one quick pass, then drawn a
   slice at a time (step(ms) draws for about that long, has the canvas paint what it has so far, and says whether it's done), so a big
   drawing never holds the page up for more than a slice */
const OCC_SKIP=new Set(['text','title','desc','defs','clipPath','mask','pattern','linearGradient','radialGradient','filter','style','image','foreignObject','use','marker','symbol','script']);
function occJob(groups,bx,cs,skip,hidden){const W=Math.max(1,Math.ceil(bx[2]/cs)),H=Math.max(1,Math.ceil(bx[3]/cs));let x;
  try{const cv=document.createElement('canvas');cv.width=W;cv.height=H;x=cv.getContext('2d',{willReadFrequently:true})}catch(e){return null}if(!x)return null;
  const B=new DOMMatrix([1/cs,0,0,1/cs,-bx[0]/cs,-bx[1]/cs]),n1=v=>{const n=parseFloat(v);return isNaN(n)?1:n},TAU=6.2832,thin=cs*0.8,L=[];x.lineJoin='round';x.lineCap='round';
  const mat=(M,e)=>{if(!e.hasAttribute('transform'))return M;const T=e.transform&&e.transform.baseVal,m=T&&T.numberOfItems?T.consolidate():null;if(!m)return M;const q=m.matrix;return M.multiply(new DOMMatrix([q.a,q.b,q.c,q.d,q.e,q.f]))};
  const node=(c,M,fl,st,sw,op)=>{const tg=c.localName;if(OCC_SKIP.has(tg)||(skip&&skip(c)))return;M=mat(M,c);
    const fc=c.getAttribute('fill')??fl,sc=c.getAttribute('stroke')??st,wc=c.getAttribute('stroke-width')??sw,oc=op*n1(c.getAttribute('opacity'));
    if(tg==='g'||tg==='a'||tg==='svg'){if(oc<0.25||(hidden&&getComputedStyle(c).display==='none'))return;for(const k of c.children)node(k,M,fc,sc,wc,oc);return}
    const f=fc!=='none'&&oc*n1(c.getAttribute('fill-opacity'))>=0.25,w=parseFloat(wc),k=sc&&sc!=='none'&&w>0&&oc*n1(c.getAttribute('stroke-opacity'))>=0.25&&(!f||w>=thin);
    if(f||k)L.push([c,tg,M,f?(c.getAttribute('fill-rule')==='evenodd'?2:1):0,k?w:0])};
  for(const g of groups){let M=B;const ch=[];for(let e=g.parentNode;e&&e.nodeType===1&&e.localName!=='svg';e=e.parentNode)ch.push(e);for(let i=ch.length-1;i>=0;i--)M=mat(M,ch[i]);node(g,M,null,null,'1',1)}
  const shape=(c,tg)=>{const a=k=>parseFloat(c.getAttribute(k))||0;let p=null;try{switch(tg){
      case'path':p=new Path2D(c.getAttribute('d')||'');break;case'rect':p=new Path2D();p.rect(a('x'),a('y'),a('width'),a('height'));break;
      case'circle':p=new Path2D();p.arc(a('cx'),a('cy'),a('r'),0,TAU);break;case'ellipse':p=new Path2D();p.ellipse(a('cx'),a('cy'),a('rx'),a('ry'),0,0,TAU);break;
      case'line':p=new Path2D();p.moveTo(a('x1'),a('y1'));p.lineTo(a('x2'),a('y2'));break;
      case'polygon':case'polyline':{const q=(c.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number);p=new Path2D();for(let i=0;i+1<q.length;i+=2){if(i)p.lineTo(q[i],q[i+1]);else p.moveTo(q[i],q[i+1])}if(tg==='polygon')p.closePath();break}}}catch(e){p=null}return p};
  let i=0,lastM=null,res=null;
  return {n:L.length,step(ms){const t0=performance.now();
      while(i<L.length){const [c,tg,M,f,w]=L[i++],p=shape(c,tg);if(p){if(M!==lastM){x.setTransform(M);lastM=M}if(f)x.fill(p,f===2?'evenodd':'nonzero');if(w){x.lineWidth=w;x.stroke(p)}}
        if((i&31)===0&&performance.now()-t0>ms)break}
      if(i<L.length){try{x.getImageData(0,0,1,1)}catch(e){}return false}
      let d;try{d=x.getImageData(0,0,W,H).data}catch(e){return true}
      const I=new Int32Array((W+1)*(H+1));for(let j=0;j<H;j++){let row=0;const o=j*W*4,r0=j*(W+1),r1=r0+W+1;for(let q=0;q<W;q++){if(d[o+q*4+3]>60)row++;I[r1+q+1]=I[r0+q+1]+row}}
      res={x0:bx[0],y0:bx[1],cs,W,H,I};return true},
    get result(){return res}}}
function occRaster(groups,bx,cs,skip,hidden){const j=occJob(groups,bx,cs,skip,hidden);if(!j)return null;while(!j.step(1e9));return j.result}
// the share of the box [x,y,w,h] (in the grid's own units) that the parts cover: what's off the grid counts as clear
function occFrac(m,x,y,w,h){if(!m||!(w>0)||!(h>0))return 0;const c=m.cs,W=m.W,R=W+1;let i0=Math.floor((x-m.x0)/c),j0=Math.floor((y-m.y0)/c),i1=Math.ceil((x+w-m.x0)/c),j1=Math.ceil((y+h-m.y0)/c);
  const A=Math.max(1,(i1-i0)*(j1-j0));i0=Math.max(0,Math.min(W,i0));i1=Math.max(0,Math.min(W,i1));j0=Math.max(0,Math.min(m.H,j0));j1=Math.max(0,Math.min(m.H,j1));if(i1<=i0||j1<=j0)return 0;
  const I=m.I;return (I[j1*R+i1]-I[j0*R+i1]-I[j1*R+i0]+I[j0*R+i0])/A}
// the system drawing's grid: its parts (not the attic, not the labels, flags or the spotlight), in drawing units, one per drawing and set of
// layers, made a slice at a time (8 ms, then the page gets a turn) a moment after the drawing changes, and never while a finger is on it
const OCC={key:'',m:null,base:'',t:0,ms:0,job:null};let _drawGen=0;
function occKey(){return _drawGen+'|'+(($('bStage').className.match(/\bhide-\w+/g)||[]).join(','))}
function occJobSys(svg){const b=bDrawSVG.base;if(!b||!(b[2]>0)||!(b[3]>0))return null;const cs=Math.max(0.5,Math.max(b[2],b[3])/340);
  const groups=[...svg.children].filter(g=>g.localName==='g'&&g.id!=='spotLayer'&&!g.classList.contains('atticp')&&!g.classList.contains('attdeco')&&!g.classList.contains('labtop')&&!g.classList.contains('runlab')&&!g.classList.contains('runflag')&&!g.hasAttribute('data-pflag'));
  return occJob(groups,b,cs,c=>{const k=c.classList;return !!k&&(k.contains('lbg')||k.contains('ldot')||k.contains('lsh')||k.contains('pflag-in')||k.contains('lld')||k.contains('lldot'))||c.hasAttribute('data-pflag')},/\bhide-/.test($('bStage').className))}
function occBuildSys(svg){const t0=performance.now(),j=occJobSys(svg);if(!j)return null;while(!j.step(1e9));OCC.ms=Math.round(performance.now()-t0);return j.result}
function occGet(svg){const k=occKey();if(OCC.m&&OCC.key===k)return OCC.m;occSoon();return OCC.m&&OCC.base===String(bDrawSVG.base)?OCC.m:null}
const occBusy=()=>VX.down||VX.on||_vAnim||(typeof pdrag!=='undefined'&&pdrag.live)||(AppCore&&AppCore.isDragging);
function occSoon(){if(OCC.t||OCC.job)return;OCC.t=setTimeout(function go(){OCC.t=0;const svg=$('bDraw').querySelector('svg');if(!svg||VIEW!=='sys'||$('bDraw').hidden)return;
    if(occBusy()){OCC.t=setTimeout(go,120);return}const k=occKey();if(OCC.m&&OCC.key===k)return;const j=occJobSys(svg);if(!j)return;
    OCC.job={j,k,svg,base:String(bDrawSVG.base),t0:performance.now(),work:0};occSlice()},30)}
function occSlice(){const J=OCC.job;if(!J)return;const svg=$('bDraw').querySelector('svg');
  if(svg!==J.svg||occKey()!==J.k||VIEW!=='sys'){OCC.job=null;if(svg&&VIEW==='sys')occSoon();return}// the drawing changed under it: start over
  if(occBusy()){setTimeout(occSlice,100);return}
  const t=performance.now(),done=J.j.step(8);J.work+=performance.now()-t;
  if(!done){setTimeout(occSlice,0);return}
  OCC.job=null;OCC.m=J.j.result;OCC.key=J.k;OCC.base=J.base;OCC.ms=Math.round(J.work);if(OCC.m)tagsSolve(svg)}
/* a label moved by (dx,dy) em: its shift group, and the leader from where it was to the near edge of its plate where it is now */
function labMove(d,dx,dy){if(!d.w8)return false;const ch=Math.abs(dx-d.dx)>1e-3||Math.abs(dy-d.dy)>1e-3;d.dx=dx;d.dy=dy;
  if(ch){d.w8.style.transform=dx||dy?`translate(calc(var(--fs,11px)*${dx.toFixed(3)}),calc(var(--fs,11px)*${dy.toFixed(3)}))`:'';_labV++}
  const Ay=d.y0+d.h/2,X0=d.x0+dx,Y0=d.y0+dy,px=Math.max(X0,Math.min(0,X0+d.w)),py=Math.max(Y0,Math.min(Ay,Y0+d.h));
  if(Math.hypot(px,py-Ay)<=0.3){if(d.ld){d.ld.style.display='none';d.lp.style.display='none'}return ch}
  if(!d.ld){const tr=`translate(${d.ax} ${d.ay})`,l=document.createElementNS(SVGNS,'line'),c=document.createElementNS(SVGNS,'circle');l.setAttribute('class','lld');c.setAttribute('class','lldot');
    l.setAttribute('transform',tr);c.setAttribute('transform',tr);c.setAttribute('r','.17em');d.w8.insertBefore(c,d.w8.firstChild);d.w8.insertBefore(l,c);d.ld=l;d.lp=c}
  const e=v=>v.toFixed(3)+'em';d.ld.style.display='';d.lp.style.display='';
  d.ld.setAttribute('x1',e(-dx));d.ld.setAttribute('y1',e(Ay-dy));d.ld.setAttribute('x2',e(px-dx));d.ld.setAttribute('y2',e(py-dy));d.lp.setAttribute('cx',e(-dx));d.lp.setAttribute('cy',e(Ay-dy));return ch}
/* the solve, in drawing units at this zoom. The flags and the selected part's label stay where the drawing put them; the rest, those
   already clear first, each take the cheapest spot: 9 for every share of it over the parts, 40 for any over another label, 6 for any off
   the clear part of the screen, a quarter for every share of its leader over the parts, 0.8 for every leader it crosses and 1.2 for every
   label its leader runs under, and for leaving its own spot 0.3 plus 0.2 an em of distance (0.3 for a duct's tag, by its duct's end) */
function tagsSolve(svg){if(!svg)return;const s=bZ.scale||1,F=labF(s),u=F/s,M=occGet(svg);_tgS=s;_tgF=F;const fixed=[],mv=[];let moved=false;
  for(const t of svg.querySelectorAll('text.lab.hasbg')){const d=t._tg;if(!d)continue;if(!(t.getBoundingClientRect().width>0))continue;// hidden with its layer: it takes no room (getBBox still measures a hidden one)
    if(d.fix||!d.w8||t.closest('.sel,.runsel')){if(d.w8&&(d.dx||d.dy||d.ld))moved=labMove(d,0,0)||moved;fixed.push(d)}else mv.push(d)}
  if(!fixed.length&&!mv.length)return;
  const r=drawBox(),si=r.width>10?safeIn():{l:0,r:0,t:0,b:0},V=[bZ.cx+(si.l-r.width/2)/s,bZ.cy+(si.t-r.height/2)/s,bZ.cx+(r.width/2-si.r)/s,bZ.cy+(r.height/2-si.b)/s];
  const box=(d,dx,dy)=>[d.ax+(d.x0+dx)*u,d.ay+(d.y0+dy)*u,d.w*u,d.h*u],mg=0.16*u,pad=0.12*u;
  const over=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])+mg-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])+mg-Math.max(a[1],b[1]));
  const occ=q=>M?occFrac(M,q[0]+pad,q[1]+pad,q[2]-2*pad,q[3]-2*pad):0;
  const offV=q=>{const ix=Math.max(0,Math.min(q[0]+q[2],V[2])-Math.max(q[0],V[0])),iy=Math.max(0,Math.min(q[1]+q[3],V[3])-Math.max(q[1],V[1]));return 1-ix*iy/(q[2]*q[3])};
  const placed=fixed.map(d=>box(d,0,0)),leads=[];
  // a leader's line through a box (the near edge of a label it would run under)
  const thru=(x1,y1,x2,y2,q)=>{const X0=q[0],Y0=q[1],X1=q[0]+q[2],Y1=q[1]+q[3];if(Math.max(x1,x2)<X0||Math.min(x1,x2)>X1||Math.max(y1,y2)<Y0||Math.min(y1,y2)>Y1)return false;
    return segX(x1,y1,x2,y2,X0,Y0,X1,Y1)||segX(x1,y1,x2,y2,X0,Y1,X1,Y0)};
  for(const {d} of mv.map(d=>({d,c:occ(box(d,0,0))})).sort((a,b)=>a.c-b.c)){
    const Ax=d.ax,Ay=d.ay+(d.y0+d.h/2)*u,inV=Ax>=V[0]&&Ax<=V[2]&&Ay>=V[1]&&Ay<=V[3],kd=d.run?0.3:0.2,cx0=d.x0+d.w/2,cy0=d.y0+d.h/2,area=d.w*d.h*u*u;
    const end=q=>[Math.max(q[0],Math.min(Ax,q[0]+q[2])),Math.max(q[1],Math.min(Ay,q[1]+q[3]))];
    const score=(q,rr)=>{let o=0;for(const p of placed){o+=over(p,q);if(o>area*2)break}let c=9*occ(q)+40*o/area+(inV?6*offV(q):0);
      if(rr){c+=kd*rr+0.3;const [px,py]=end(q);
        if(M){let lo=0;for(const k of [0.3,0.55,0.8])lo+=occFrac(M,Ax+(px-Ax)*k-0.2*u,Ay+(py-Ay)*k-0.2*u,0.4*u,0.4*u);c+=0.25*lo}
        for(const L of leads)if(segX(Ax,Ay,px,py,L[0],L[1],L[2],L[3]))c+=0.8;
        for(const p of placed)if(thru(Ax,Ay,px,py,p))c+=1.2}
      return c};
    let best=[0,0],bc=score(box(d,0,0),0);
    if(bc>0.02)for(const rr of LAB_R){if(bc<=kd*rr+0.3)break;
      for(const [ux,uy] of LAB_DIRS){const ex=Math.min(d.w/2/Math.max(1e-6,Math.abs(ux)),d.h/2/Math.max(1e-6,Math.abs(uy))),dx=ux*(rr+ex)-cx0,dy=cy0+uy*(rr+ex)-cy0,c=score(box(d,dx,dy),rr);if(c<bc){bc=c;best=[dx,dy]}}}
    const q=box(d,best[0],best[1]);placed.push(q);if(best[0]||best[1]){const [px,py]=end(q);if(Math.hypot(px-Ax,py-Ay)>0.3*u)leads.push([Ax,Ay,px,py])}
    moved=labMove(d,best[0],best[1])||moved}
  if(moved&&typeof picSoon==='function'&&!PIC.dead)picSoon()}
function tagsSoon(){clearTimeout(_tgT);_tgT=setTimeout(function go(){const svg=$('bDraw').querySelector('svg');if(!svg||!bZ.scale)return;if(_vAnim||VX.down||VX.on){_tgT=setTimeout(go,60);return}
  if(Math.abs(bZ.scale/(_tgS||1)-1)>0.003||Math.abs(labF(bZ.scale)-_tgF)>0.05)tagsSolve(svg)},40)}
function rebadge(svg){if(!svg)return;svg.querySelectorAll('.lbg,.ldot,.lld,.lldot').forEach(n=>n.remove());svg.querySelectorAll('text.hasbg').forEach(t=>t.classList.remove('hasbg'));badgeLabels(svg);tagsSolve(svg)}
function markSel(){const svg=$('bDraw').querySelector('svg');if(!svg||!buildSel)return;if(buildSel.startsWith('run:')){const id=buildSel.slice(4);svg.querySelectorAll(`g[data-run="${id}"],g.boot[data-boot="${id}"]`).forEach(g=>g.classList.add('runsel'));return}svg.querySelectorAll(`g.part[data-part="${buildSel}"]`).forEach(g=>g.classList.add('sel'))}
