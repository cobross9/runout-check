/* drawing on a flat face of a box: FP(face,origin)(u,v) -> screen. 'y' = a face looking +y (u along x, v up), 'x' = looking +x (u along y, v up), 'top' (u along x, v along y) */
const FP=(face,o)=>(u,v)=>face==='y'?P(o[0]+u,o[1],o[2]+v):face==='x'?P(o[0],o[1]+u,o[2]+v):P(o[0]+u,o[1]+v,o[2]);
const fpath=(F,pts,close=true)=>'M'+pts.map(([u,v])=>F(u,v).map(n=>n.toFixed(2)).join(' ')).join('L')+(close?'Z':'');
const frect=(F,u0,v0,u1,v1)=>fpath(F,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
const fring=(F,u,v,r,fill,extra='')=>{const pts=[];for(let k=0;k<18;k++){const t=k/18*Math.PI*2;pts.push([u+r*Math.cos(t),v+r*Math.sin(t)])}return `<path d="${fpath(F,pts)}" fill="${fill}" ${extra}/>`};
const fscrew=(F,u,v)=>fring(F,u,v,0.34,'#9aa1a8','stroke="#30353a" stroke-width=".12"')+fring(F,u-0.06,v+0.08,0.12,'#fff','fill-opacity=".7"');
/* a removable service panel: dark seam, light bevel on two edges, screws */
function fpanel(F,u0,v0,u1,v1,o={}){const s=ISO.sc;let g=`<path d="${frect(F,u0,v0,u1,v1)}" fill="${o.fill||'none'}" stroke="#000" stroke-opacity=".45" stroke-width="${(0.3*s).toFixed(2)}" stroke-linejoin="round"/>`
  +`<path d="${fpath(F,[[u0+0.3,v0+0.35],[u0+0.3,v1-0.3],[u1-0.35,v1-0.3]],false)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${(0.2*s).toFixed(2)}"/>`;
  (o.screws||[]).forEach(([u,v])=>g+=fscrew(F,u,v));return g}
/* a box in a real material (galv sheet metal, foil ductboard, painted cabinet): same geometry and outline as isoBox; o.tape wraps every visible edge in foil tape */
function isoBoxM(x0,y0,z0,L,D,H,mat,o={}){
  const a=P(x0,y0,z0+H),b=P(x0+L,y0,z0+H),c=P(x0+L,y0+D,z0+H),d=P(x0,y0+D,z0+H),e=P(x0+L,y0,z0),f=P(x0+L,y0+D,z0),g=P(x0,y0+D,z0);
  const M={galv:['--m-galv-t','--m-galv-f','--m-galv-s'],foil:['--m-foil-t','--m-foil-f','--m-foil-s'],paint:['--m-paint-t','--m-paint-f','--m-paint-s'],site:['--m-site-t','--m-site-f','--m-site-s'],blue:['--m-blue-t','--m-blue-f','--m-blue-s']}[mat];
  const pth=pts=>'M'+pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';const F3=[[a,b,c,d],[b,e,f,c],[d,c,f,g]],V=[M[0],M[2],M[1]];
  let s='';F3.forEach((pts,i)=>{s+=`<path d="${pth(pts)}" fill="var(${V[i]})"/>`;if(o.tint)s+=`<path d="${pth(pts)}" fill="${o.tint}" fill-opacity="${o.tintOp??0.1}"/>`});
  if(mat==='paint'||mat==='site'){// baked enamel: no hard streak, just the light falling off softly across each face
    const g=[0,0,0].map(()=>'cg'+(_cg++)),q=v=>v.toFixed(1),lg=(id,p,r,st)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${q(p[0])}" y1="${q(p[1])}" x2="${q(r[0])}" y2="${q(r[1])}">${st.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
    s+=lg(g[0],d,f,[[0,'#fff','var(--m-sa,.11)'],[.3,'#fff','var(--m-sb,.04)'],[.55,'#fff',0],[1,'#000','var(--m-sc,.08)']])+lg(g[1],c,f,[[0,'#fff','var(--m-sd,.05)'],[.45,'#fff','var(--m-se,0)'],[1,'#000','var(--m-sf,.09)']])+lg(g[2],a,c,[[0,'#fff','var(--m-sg,.1)'],[1,'#fff',0]])
      +`<path d="${pth(F3[2])}" fill="url(#${g[0]})"/><path d="${pth(F3[1])}" fill="url(#${g[1]})"/><path d="${pth(F3[0])}" fill="url(#${g[2]})"/>`}
  else if(mat!=='blue'){// soft sheen streak across each side face
    [[d,f,c,g],[b,f,e,c]].forEach(([p,q])=>{const id='cg'+(_cg++);s+=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"><stop offset=".15" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity="${mat==='foil'?.32:.22}"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>`});
    const id0=_cg-2,id1=_cg-1;s+=`<path d="${pth(F3[2])}" fill="url(#cg${id0})"/><path d="${pth(F3[1])}" fill="url(#cg${id1})"/>`}
  if(o.tape){const tw=(2.2*ISO.sc).toFixed(1),ed=[[a,b],[b,c],[c,d],[d,a],[b,e],[c,f],[d,g],[e,f],[f,g]],ep=ed.map(([p,q])=>`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');
    // kept to the faces you see: along an outside edge the half that would wrap onto a hidden face doesn't spill out past the box (over whatever's behind it)
    const cid='cg'+(_cg++);s+=`<clipPath id="${cid}"><path d="${pth([a,b,e,f,g,d])}"/></clipPath><g clip-path="url(#${cid})"><path d="${ep}" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="${(2.2*ISO.sc+0.5).toFixed(1)}"/><path d="${ep}" fill="none" stroke="var(--m-tape)" stroke-opacity=".85" stroke-width="${tw}"/></g>`}
  const dash=o.dash?' stroke-dasharray="3 3"':'';F3.forEach(pts=>s+=`<path class="face" d="${pth(pts)}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"${dash}/>`);
  return s}
