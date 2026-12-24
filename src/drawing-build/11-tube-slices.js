/* metalized foil: light from the upper left, bright sky above, dark attic floor below, a hard specular streak */
function shadeFoil(B,n){const d=Math.max(0,0.199*n[0]+0.497*n[1]+0.845*n[2]),sp=Math.pow(Math.max(0,0.40*n[0]+0.55*n[1]+0.73*n[2]),16),k=0.26+0.3*d+0.44*(0.5+0.5*n[2]);return rgbHex(B.map(v=>v*k+(255-v*k)*sp*0.8))}
const shadeMatte=(B,n)=>{const d=Math.max(0,0.199*n[0]+0.497*n[1]+0.845*n[2]);return rgbHex(B.map(v=>v*(0.5+0.55*d)))};
function tubeFrames(pts){const N=pts.length,T=pts.map((p,i)=>v3.norm(v3.sub(pts[Math.min(N-1,i+1)],pts[Math.max(0,i-1)])));
  let u=Math.abs(T[0][2])>0.9?[1,0,0]:v3.cross(T[0],[0,0,1]);u=v3.norm(v3.sub(u,v3.mul(T[0],v3.dot(u,T[0]))));const U=[u],V=[v3.cross(T[0],u)];
  for(let i=1;i<N;i++){let w=v3.sub(U[i-1],v3.mul(T[i],v3.dot(U[i-1],T[i])));if(Math.hypot(...w)<1e-6)w=U[i-1];w=v3.norm(w);U.push(w);V.push(v3.cross(T[i],w))}
  return {T,U,V}}
/* tube pieces: each short slice of a tube is the convex hull of its two end circles, shaded across by the real surface normals.
   Slices from every layer of a run are painted far to near, so bends, ends and layers always cover each other correctly.
   o.ring: (i) -> ring kind drawn at circle i ('crease' | 'wire' | 'fiber'); o.rim: colored edge along the silhouettes; o.DB: data attribute */
function tubeUnits(pts,r,shade,o={}){
  const N=pts.length,f=v=>v.toFixed(2),Rr=Array.isArray(r)?r:pts.map(()=>r),{T,U,V}=tubeFrames(pts),DB=o.DB||'',s=ISO.sc,M=18,out=[];
  const nrm=(i,th)=>v3.add(v3.mul(U[i],Math.cos(th)),v3.mul(V[i],Math.sin(th))),circ=(i,th)=>v3.add(pts[i],v3.mul(nrm(i,th),Rr[i]));
  const phi=pts.map((p,i)=>Math.atan2(v3.dot(V[i],VW),v3.dot(U[i],VW)));
  const ring=pts.map((p,i)=>{const q=[];for(let k=0;k<M;k++)q.push(P(...circ(i,k/M*Math.PI*2)));return q});
  const pp=a=>a.map(q=>f(q[0])+' '+f(q[1])).join('L');
  const hull=all=>{all=all.slice().sort((u,v)=>u[0]-v[0]||u[1]-v[1]);const cr=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]),lo=[],hi=[];
    for(const p of all){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=all.length-1;i>=0;i--){const p=all[i];while(hi.length>1&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}return lo.slice(0,-1).concat(hi.slice(0,-1))};
  for(let i=0;i<N-1;i++){
    let dph=phi[i+1]-phi[i];if(dph>Math.PI)dph-=2*Math.PI;if(dph<-Math.PI)dph+=2*Math.PI;const ph=phi[i]+dph/2;
    const cm=v3.mul(v3.add(pts[i],pts[i+1]),0.5),rm=(Rr[i]+Rr[i+1])/2,nm=th=>v3.norm(v3.add(nrm(i,th),nrm(i+1,th)));
    const m1=P(...v3.add(cm,v3.mul(nm(ph+Math.PI/2),rm))),m2=P(...v3.add(cm,v3.mul(nm(ph-Math.PI/2),rm))),dx=m2[0]-m1[0],dy=m2[1]-m1[1],L2=dx*dx+dy*dy||1,id='cg'+(_cg++);
    const st=[];for(let k=0;k<=6;k++){const n=nm(ph+Math.PI/2-k*Math.PI/6),q=P(...v3.add(cm,v3.mul(n,rm)));st.push([Math.max(0,Math.min(1,((q[0]-m1[0])*dx+(q[1]-m1[1])*dy)/L2)),shade(n)])}
    st.sort((u,v)=>u[0]-v[0]);
    let g=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(m1[0])}" y1="${f(m1[1])}" x2="${f(m2[0])}" y2="${f(m2[1])}">${st.map(([q,c])=>`<stop offset="${q.toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`
      +`<path${DB} d="M${pp(hull(ring[i].concat(ring[i+1])))}Z" fill="url(#${id})" stroke="url(#${id})" stroke-width="${f(0.04*s)}" stroke-linejoin="round"/>`;
    if(o.rim){const a1=P(...circ(i,phi[i]+Math.PI/2)),b1=P(...circ(i+1,phi[i+1]+Math.PI/2)),a2=P(...circ(i,phi[i]-Math.PI/2)),b2=P(...circ(i+1,phi[i+1]-Math.PI/2));
      g+=`<path${DB} d="M${pp([a1,b1])}M${pp([a2,b2])}" fill="none" stroke="${o.rim}" stroke-opacity=".85" stroke-width="${f((o.rimW||0.5)*s)}" stroke-linecap="round"/>`}
    if(o.ringEvery){const sl=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1],pts[i+1][2]-pts[i][2]);let p1='',p2='';
      for(let d=o.ringEvery*0.5;d<sl-0.05;d+=o.ringEvery){const t=d/sl,rr=(Rr[i]+(Rr[i+1]-Rr[i])*t)*1.006,c=v3.add(pts[i],v3.mul(T[i],d)),c2=v3.add(c,v3.mul(T[i],0.06)),q=[],q2=[];
        for(let k=0;k<=12;k++){const n=nrm(i,phi[i]+Math.PI/2-k/12*Math.PI);q.push(P(...v3.add(c,v3.mul(n,rr))));q2.push(P(...v3.add(c2,v3.mul(n,rr))))}p1+='M'+pp(q);p2+='M'+pp(q2)}
      if(p1)g+=o.ringKind==='wire'?`<path d="${p1}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="${f(0.07*s)}"/><path d="${p2}" fill="none" stroke="#8f969d" stroke-opacity=".8" stroke-width="${f(0.05*s)}"/>`
        :`<path d="${p1}" fill="none" stroke="${o.ringCol||'#a8505e'}" stroke-opacity=".5" stroke-width="${f(0.06*s)}" stroke-dasharray="${f(0.05*s)} ${f(0.09*s)}"/>`}
    out.push([vdep(cm),g])}
  return out}
