/* rigid pipe through 3D corner points (each leg on one axis) with real fittings: hub = fitting radius (PVC elbows), 0 = plain knuckle.
   Returns [depth, svg] pieces so other fittings on the same line can be sorted in with them. */
function tubeEls(pts,r,mat,o={}){const hub=o.hub||0,hl=hub?(o.hl||1.15):0,els=[],n=pts.length,dirs=[],cum=[0];
  for(let i=0;i<n-1;i++){dirs.push(vdir(pts[i],pts[i+1]));cum.push(cum[i]+Math.hypot(...[0,1,2].map(k=>pts[i+1][k]-pts[i][k])))}
  const sk=o.skip||[];// spans (arc length along pts) hidden under insulation: no pipe and no fittings drawn there
  for(let i=0;i<n-1;i++){const d=dirs[i],sA=cum[i]+(i>0?hl:(o.trimA||0)),sB=cum[i+1]-(i<n-2?hl:(o.trimB||0));let parts=[[sA,sB]];
    sk.forEach(([a,b])=>{parts=parts.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[...(a>p?[[p,a]]:[]),...(b<q?[[b,q]]:[])])});
    parts.forEach(([p,q])=>{if(q-p<0.02)return;const a=vadd(pts[i],d,p-cum[i]),b=vadd(pts[i],d,q-cum[i]),atA=p===sA,atB=q===sB;
      const open=(i===0&&o.openA&&atA)?'a':(i===n-2&&o.openB&&atB)?'b':'';let s=isoCyl(a,b,r,mat,{noFace:!open,faceOnly:open,bore:0.74,noEnds:!hub});
      if(o.primer&&hub){const pr={tint:'#7b3cae',op:.4,noFace:1},pl=Math.min(0.6,q-p);if(atA&&(i>0||o.primerA))s+=isoCyl(a,vadd(a,d,pl),r*1.03,mat,pr);if(atB&&(i<n-2||o.primerB))s+=isoCyl(vadd(b,d,-pl),b,r*1.03,mat,pr)}
      els.push([vdep(vmid(a,b)),s,undefined,undefined,{leg:i}])})}
  for(let j=1;j<n-1;j++){if(sk.some(([a,b])=>cum[j]>a&&cum[j]<b))continue;const c=pts[j],vi=dirs[j-1].map(v=>-v),vo=dirs[j],m={corner:j};
    if(hub){els.push([vdep(vadd(c,vi,hl/2)),isoCyl(c,vadd(c,vi,hl),hub,mat),undefined,undefined,m]);els.push([vdep(vadd(c,vo,hl/2)),isoCyl(c,vadd(c,vo,hl),hub,mat),undefined,undefined,m])}
    els.push([vdep(c),isoBall(c,hub||r,mat),undefined,undefined,m])}
  return els}
const plen=pts=>pts.slice(1).reduce((t,q,i)=>t+Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1],q[2]-pts[i][2]),0);
/* PVC ball valve in the drain, slip × slip like a compact Schedule 40 valve: white body around the ball, solvent-weld sockets each end,
   the stem up top and a red T-handle, turned in line with the pipe (open). c = center, ax = the pipe's direction (along x or y) */
function pvcValveEls(c,ax){const at=t=>vadd(c,ax,t),els=[],up=t=>vadd(c,[0,0,1],t);
  [-1,1].forEach(s=>els.push([vdep(at(s*1.0)),isoCyl(at(s*0.55),at(s*1.45),0.86,'pvc')]));// sockets
  els.push([vdep(c),isoCyl(at(-0.62),at(0.62),1.02,'pvc',{noFace:1})+isoCyl(at(-0.68),at(-0.52),1.08,'pvc',{noFace:1})+isoCyl(at(0.52),at(0.68),1.08,'pvc',{noFace:1})]);// ball housing and its rims
  els.push([vdep(up(1.2))+0.4,isoCyl(up(0.9),up(1.5),0.32,'pvc')]);// stem boss
  const H={top:'#d23a2e',tintTop:0.05,tint:'#3d0805'},hz=c[2]+1.5,L=2.6,Wd=0.55,bar=ax[0]?[c[0]-L/2,c[1]-Wd/2,L,Wd]:[c[0]-Wd/2,c[1]-L/2,Wd,L];
  els.push([vdep(up(1.8))+1,isoBox(c[0]-0.3,c[1]-0.3,hz-0.05,0.6,0.6,0.3,H)+isoBox(bar[0],bar[1],hz+0.22,bar[2],bar[3],0.34,H)]);// T-handle
  return els}
/* Armaflex sleeve over the same corner points, for the arc-length spans `ints`: the foam bends with the pipe (a rounded knuckle at each corner),
   and a cut end shows the foam ring around the white pipe. Pieces carry their leg / corner like tubeEls. o.softA / o.softB: that end butts into
   another piece of foam (the trap's sleeve), so it gets no cut face and no outline across it */
function foamEls(pts,ints,fr=1.15,o={}){const n=pts.length,dirs=[],cum=[0],els=[];
  for(let i=0;i<n-1;i++){dirs.push(vdir(pts[i],pts[i+1]));cum.push(cum[i]+Math.hypot(...[0,1,2].map(k=>pts[i+1][k]-pts[i][k])))}
  ints.forEach(([s0,s1])=>{
    for(let i=0;i<n-1;i++){const p=Math.max(s0,cum[i]),q=Math.min(s1,cum[i+1]);if(q-p<0.02)continue;const a=vadd(pts[i],dirs[i],p-cum[i]),b=vadd(pts[i],dirs[i],q-cum[i]);
      const sa=p===s0&&o.softA&&s0===ints[0][0],sb=q===s1&&o.softB&&s1===ints[ints.length-1][1],ea=p===s0&&!sa,eb=q===s1&&!sb;
      els.push([vdep(vmid(a,b))+0.01,isoCyl(a,b,fr,'foam',{noFace:!ea&&!eb,faceOnly:ea&&eb?'':ea?'a':'b',noEnds:sa||sb,bore:0.55,boreFill:'#eceef1',seam:1}),undefined,undefined,{leg:i}])}
    for(let j=1;j<n-1;j++)if(cum[j]>s0&&cum[j]<s1)els.push([vdep(pts[j])+0.01,isoBall(pts[j],fr,'foam'),undefined,undefined,{corner:j}])});
  return els}
/* a molded bend in one piece: short straight pieces along the centerline Q, each shaded from where the light falls across it (up and to the left, the
   way the straight pipes are lit), so the shine slides smoothly around the curve instead of jumping sides; one outline under the lot, and the pieces
   nearer the eye go on last so the bend hides itself where it crosses over. o.faceA / o.faceB: a cut end at the first / last point, drawn if it faces
   you (o.bore, o.boreFill: what shows inside it, as on isoCyl); an end without one is left soft, to butt into the next piece */
function isoBend(Q,r,mat,o={}){const R=r*1.2247*ISO.sc,e=R*0.5774,f=v=>v.toFixed(2),Ld=[-Math.SQRT1_2,-Math.SQRT1_2],c=TUBE[mat].map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)));
  const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t),hex=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const ramp=[[-0.35,c[4]],[0.2,c[3]],[0.82,c[2]],[1,c[1]]],col=I=>{let k=0;while(k<2&&I>ramp[k+1][0])k++;return mix(ramp[k][1],ramp[k+1][1],Math.max(0,Math.min(1,(I-ramp[k][0])/(ramp[k+1][0]-ramp[k][0]))))};
  const pcs=[];
  for(let i=0;i<Q.length-1;i++){const A=P(...Q[i]),B=P(...Q[i+1]),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<1e-6)continue;
    // across the piece: the light's share on this piece's normal (ln) and toward the eye (0.69) set where the shine sits; the rims go darker
    const u=[dx/L,dy/L],n=[-u[1],u[0]],ln=0.72*(n[0]*Ld[0]+n[1]*Ld[1]),m=Math.hypot(ln,0.69),ang=(Math.atan2(u[1],u[0])*180/Math.PI).toFixed(1),id='cg'+(_cg++);
    const st=[0,.1,.2,.45,.8,1].map(o=>{const x=2*o-1,I=(x*ln+Math.sqrt(1-x*x)*0.69)/m;return `<stop offset="${o}" stop-color="${hex(mix(col(I),c[0],o===0||o===1?0.85:0))}"/>`}).join('');
    const q=(C,du,dn)=>`${f(C[0]+u[0]*du+n[0]*dn)} ${f(C[1]+u[1]*du+n[1]*dn)}`;
    pcs.push([vdep(vmid(Q[i],Q[i+1])),`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(A[0]-n[0]*R)}" y1="${f(A[1]-n[1]*R)}" x2="${f(A[0]+n[0]*R)}" y2="${f(A[1]+n[1]*R)}">${st}</linearGradient>`
      +`<path d="M${q(A,0,-R)}L${q(B,0,-R)}A${f(e)} ${f(R)} ${ang} 0 1 ${q(B,0,R)}L${q(A,0,R)}A${f(e)} ${f(R)} ${ang} 0 1 ${q(A,0,-R)}Z" fill="url(#${id})"/>`])}
  pcs.sort((a,b)=>a[0]-b[0]);
  const cap=(a,b)=>{if((b[0]-a[0])+(b[1]-a[1])+(b[2]-a[2])>=0)return '';// the end at a, if it faces you
    const A=P(...a),B=P(...b),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1e-6,u=[dx/L,dy/L],n=[-u[1],u[0]],ang=(Math.atan2(u[1],u[0])*180/Math.PI).toFixed(1);
    const q=(du,dn)=>`${f(A[0]+u[0]*du+n[0]*dn)} ${f(A[1]+u[1]*du+n[1]*dn)}`,el=k=>`M${q(0,-R*k)}A${f(e*k)} ${f(R*k)} ${ang} 0 1 ${q(0,R*k)}A${f(e*k)} ${f(R*k)} ${ang} 0 1 ${q(0,-R*k)}Z`;
    return `<path d="${el(1)}" fill="${TUBEFACE[mat]}" stroke="#0b0b0b" stroke-opacity=".6" stroke-width="${f(0.18*ISO.sc)}" stroke-linejoin="round"/>`+(o.bore?`<path d="${el(o.bore)}" fill="${o.boreFill||'#15181b'}"/>`:'')};
  return `<path d="M${Q.map(p=>P(...p).map(f).join(' ')).join('L')}" fill="none" stroke="#0b0b0b" stroke-opacity=".6" stroke-linejoin="round" stroke-width="${f(2*R+0.26*ISO.sc)}"/>`+pcs.map(p=>p[1]).join('')
    +(o.faceA?cap(Q[0],Q[1]):'')+(o.faceB?cap(Q[Q.length-1],Q[Q.length-2]):'')}
/* the one-piece molded PVC P-trap, socket × socket like a ¾" Schedule 40 condensate trap: the inlet socket stands straight up with its mouth at `top`,
   the body drops into the U and swings back up and over into a level outlet socket heading along o (a unit vector along x or y). Returns its pieces
   (the body goes on before its sockets, so each end disappears into one), its centerline from mouth to mouth (spine: what an insulation sleeve follows),
   the inlet socket's depth, the outlet socket's mouth (the next pipe starts there), the outlet's height and the trap's lowest point */
function pTrap(top,o){const sl=0.95,li=0.85,R=1.05,s0=0.25,vB=-sl-li,vO=vB+R,W=(u,v)=>[top[0]+o[0]*u,top[1]+o[1]*u,top[2]+v];
  const C=[W(0,-sl*0.6),W(0,vB)];for(let k=1;k<=180;k++){const t=Math.PI*(1+k/180);C.push(W(R+R*Math.cos(t),vB+R*Math.sin(t)))}
  for(let k=1;k<=90;k++){const t=k/180*Math.PI;C.push(W(3*R-R*Math.cos(t),vB+R*Math.sin(t)))}C.push(W(3*R+s0+sl*0.6,vO));
  // keep a point only where the curve has turned a few degrees on screen since the last one kept
  const S=C.map(q=>P(...q)),dir=i=>Math.atan2(S[i+1][1]-S[i][1],S[i+1][0]-S[i][0]),tol=bDrawSVG.lite?0.18:0.1,Q=[C[0]];let j=0;
  for(let i=1;i<C.length-1;i++){let d=Math.abs(dir(i)-dir(j));if(d>Math.PI)d=2*Math.PI-d;if(d>tol){Q.push(C[i]);j=i}}Q.push(C[C.length-1]);
  const inA=W(0,0),inB=W(0,-sl),outA=W(3*R+s0,vO),outB=W(3*R+s0+sl,vO),dIn=vdep(vmid(inA,inB)),dOut=vdep(vmid(outA,outB));
  return {els:[[Math.min(dIn,dOut)-0.05,isoBend(Q,0.72,'pvc')],[dIn,isoCyl(inA,inB,0.86,'pvc')],[dOut,isoCyl(outA,outB,0.86,'pvc')]],spine:[inA,...Q.slice(1,-1),outB],dIn,out:outB,zO:top[2]+vO,bot:top[2]+vB-R-0.72}}
