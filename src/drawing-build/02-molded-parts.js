/* ---- molded plastic parts (smooth shading by surface normal, light from the upper left like everything else) ---- */
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgbHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function shadeN(B,n){const d=Math.max(0,0.199*n[0]+0.497*n[1]+0.845*n[2]),h=Math.max(0,0.40*n[0]+0.55*n[1]+0.73*n[2]),sp=Math.pow(h,6)*0.42,k=0.62+0.5*d;return rgbHex(B.map(v=>v*k+(255-v*k)*sp))}
/* rounded-rectangle footprint, counter-clockwise from the +x+y corner: [x, y, nx, ny] */
function rrPts(cx,cy,a,b,r,seg=6){r=Math.max(0.005,Math.min(r,a,b));const out=[];[[cx+a-r,cy+b-r,0],[cx-a+r,cy+b-r,90],[cx-a+r,cy-b+r,180],[cx+a-r,cy-b+r,270]].forEach(([x,y,t0])=>{for(let i=0;i<=seg;i++){const t=(t0+i*90/seg)*Math.PI/180;out.push([x+r*Math.cos(t),y+r*Math.sin(t),Math.cos(t),Math.sin(t)])}});return out}
const frontIdx=R=>{const N=R.length,vis=R.map(q=>q[2]+q[3]>-1e-6);let st=0;for(let i=0;i<N;i++)if(vis[i]&&!vis[(i-1+N)%N]){st=i;break}const idx=[];for(let j=0;j<N;j++){const i=(st+j)%N;if(!vis[i])break;idx.push(i)}return idx};// right silhouette → left silhouette
/* an upright molded block with rounded vertical edges: smooth shaded sides, flat top, outline */
function moldPrism(cx,cy,a,b,r,z0,z1,base,o={}){const B=hex2rgb(base),f=v=>v.toFixed(2),R=rrPts(cx,cy,a,b,r),N=R.length,idx=frontIdx(R),id='cg'+(_cg++),sw=(0.16*ISO.sc).toFixed(2);
  const top=idx.map(i=>P(R[i][0],R[i][1],z1)),bot=idx.map(i=>P(R[i][0],R[i][1],z0)),xl=top[top.length-1][0],xr=top[0][0],w=xr-xl||1;
  let s=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(xl)}" y1="0" x2="${f(xr)}" y2="0">${idx.map((i,j)=>[(top[j][0]-xl)/w,shadeN(B,[R[i][2],R[i][3],0])]).reverse().map(([q,c])=>`<stop offset="${Math.max(0,Math.min(1,q)).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const pp=a=>a.map(q=>f(q[0])+' '+f(q[1])).join('L');
  s+=`<path d="M${pp([...top,...bot.slice().reverse()])}Z" fill="url(#${id})"/>`;
  const ring=R.map(q=>P(q[0],q[1],z1));
  if(o.top!==false)s+=`<path d="M${pp(ring)}Z" fill="${shadeN(B,[0,0,1])}"/><path d="M${pp(top)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="${f(0.07*ISO.sc)}"/>`;
  if(o.outline!==false){let back=[],i=idx[0];do{back.push(ring[i]);i=(i-1+N)%N}while(i!==idx[idx.length-1]);back.push(ring[idx[idx.length-1]]);
    s+=`<path d="M${pp([...bot.slice().reverse(),top[0],...(o.top!==false?back:top.slice(1))])}${o.top!==false?'Z':''}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="${sw}" stroke-linejoin="round"/>`}
  return s}
/* a molded dome on top of a footprint (quarter-ellipse profile), drawn as small facets so its top and back slope show */
function moldDome(cx,cy,a,b,r,z0,h,base){const B=hex2rgb(base),f=v=>v.toFixed(2),K=7,m=Math.min(a,b)-0.04,rings=[];
  for(let k=0;k<=K;k++){const t=k/K*Math.PI/2,ins=(1-Math.cos(t))*m;rings.push({z:z0+h*Math.sin(t),nz:m*Math.sin(t)/Math.hypot(h*Math.cos(t),m*Math.sin(t)),p:rrPts(cx,cy,a-ins,b-ins,Math.max(0.02,r-ins*0.7))})}
  let s='';const all=[];
  for(let k=0;k<K;k++){const A=rings[k],C=rings[k+1],nz=(A.nz+C.nz)/2,nh=Math.sqrt(1-nz*nz),N=A.p.length;
    for(let i=0;i<N;i++){const j=(i+1)%N,nx=(A.p[i][2]+A.p[j][2])/2*nh,ny=(A.p[i][3]+A.p[j][3])/2*nh;if(nx+ny+nz<=0.02)continue;
      const q=[P(A.p[i][0],A.p[i][1],A.z),P(A.p[j][0],A.p[j][1],A.z),P(C.p[j][0],C.p[j][1],C.z),P(C.p[i][0],C.p[i][1],C.z)],c=shadeN(B,[nx,ny,nz]);
      s+=`<path d="M${q.map(p=>f(p[0])+' '+f(p[1])).join('L')}Z" fill="${c}" stroke="${c}" stroke-width="${f(0.05*ISO.sc)}" stroke-linejoin="round"/>`}}
  const T=rings[K];s+=`<path d="M${T.p.map(q=>{const p=P(q[0],q[1],T.z);return f(p[0])+' '+f(p[1])}).join('L')}Z" fill="${shadeN(B,[0,0,1])}"/>`;
  rings.forEach(R=>R.p.forEach(q=>all.push(P(q[0],q[1],R.z))));
  // outline: convex hull of the dome
  all.sort((u,v)=>u[0]-v[0]||u[1]-v[1]);const cr=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]);const lo=[],hi=[];
  all.forEach(p=>{while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)});for(let i=all.length-1;i>=0;i--){const p=all[i];while(hi.length>1&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}
  const hull=lo.slice(0,-1).concat(hi.slice(0,-1));s+=`<path d="M${hull.map(p=>f(p[0])+' '+f(p[1])).join('L')}Z" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="${f(0.16*ISO.sc)}" stroke-linejoin="round"/>`;
  return s}
/* RectorSeal AquaGuard-style pan float switch (AG-1100): olive-tan float housing hanging inside the pan with a domed cap and maroon label band,
   held by a bracket that slides over the pan wall and tightens with two black thumb screws on the outside; three red leads out of a black grommet
   (common and N.C. to the 24 V circuit, the short N.O. lead capped with a wire nut) and the yellow warning tag.
   xo = outside face of the end lip (1.2" thick), yc = where along the lip, zf = pan floor, zt = top of the lip. `inner` goes before the lip, `outer` after it. */
const AQ='#b6a670',AQR='#8a2a2e';
function panSwitch(xo,yc,zf,zt,nolab){const xi=xo-1.2,a=0.8,b=1.25,cx=xi-0.08-a,z0=zf+0.1,z1=z0+2.4,dh=0.66,zb=zt+0.36;
  let inner=moldPrism(cx,yc,a,b,0.38,z0,z1,AQ)
    +moldPrism(cx,yc,a+0.02,b+0.02,0.39,z1-0.82,z1-0.22,AQR,{top:false});// label band
  {const F=FP('x',[cx+a+0.03,yc-b,z1-0.82]);inner+=fring(F,0.42,0.3,0.16,'#d9b46a')+`<path d="${fpath(F,[[0.7,0.38],[1.85,0.38]],false)}M${fpath(F,[[0.7,0.2],[1.6,0.2]],false).slice(1)}" stroke="#f1d9a8" stroke-opacity=".75" stroke-width=".07" fill="none"/>`}
  inner+=moldDome(cx,yc,a-0.1,b-0.1,0.3,z1,dh,AQ);
  const gx=cx+0.05,gy=yc+0.32,gz=z1+dh-0.12;inner+=isoCyl([gx,gy,gz],[gx,gy,gz+0.34],0.2,'black');
  // bracket over the pan wall and the outer leg with its thumb screws
  let outer=moldPrism((xi-0.4+xo+0.3)/2,yc,(xo+0.3-(xi-0.4))/2,0.82,0.08,zb,zb+0.3,AQ)
    +moldPrism(xo+0.17,yc,0.13,0.82,0.06,zt-1.2,zb+0.3,AQ);
  {const F=FP('x',[xo+0.3,yc-0.82,zt-1.2]);for(const v of [0.25,0.5])outer+=`<path d="${fpath(F,[[0.12,v],[1.52,v]],false)}" stroke="#000" stroke-opacity=".28" stroke-width=".07" fill="none"/>`}
  [yc-0.46,yc+0.46].forEach(y=>{const z=zt-0.55;outer+=isoCyl([xo+0.28,y,z],[xo+0.5,y,z],0.13,'galvT',{noFace:1})+isoCyl([xo+0.46,y,z],[xo+0.7,y,z],0.3,'black')+moldPrism(xo+0.82,y,0.12,0.08,0.04,z-0.36,z+0.36,'#2c2c2c')});
  // leads: two up and over to the unit's low-voltage circuit, the short third one capped
  const t0=gz+0.3;
  [[0.15,1.25],[-0.15,1.55]].forEach(([dy,hz])=>{outer+=isoHose([[gx,gy+dy*0.5,t0],[gx,gy+dy,t0+hz],[gx-4.6,gy+dy,t0+hz],[gx-4.6,gy+dy,t0+7.5]],0.075,PAL.wireR,{bend:0.7})});
  {const F=FP('y',[gx-2.9,gy+0.22,t0+1.25]);outer+=`<path d="${fpath(F,[[0,0],[0.85,0],[0.85,-0.75],[0,-0.75]])}" fill="#f2c81c" stroke="#6b5208" stroke-width=".06"/><path d="${fpath(F,[[0.12,-0.28],[0.72,-0.28]],false)}M${fpath(F,[[0.12,-0.48],[0.6,-0.48]],false).slice(1)}" stroke="#3a2f08" stroke-width=".06" fill="none"/>`}
  if(!nolab)outer+=lab([xo+0.6,yc-2.4,zt+3.1],'secondary safety switch');
  return {inner,outer}}
