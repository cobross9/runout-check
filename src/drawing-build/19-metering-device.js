/* the metering device seen through the coil's cut-away, on the line-set side, just behind the panel and clipped to the window. The liquid line comes in to
   - a TXV: forged brass body, stainless power head, capillary up to the sensing bulb strapped on the suction line, ¼" equalizer to the suction line;
   - an EEV: brass body and stainless can under the black stepper-motor coil, its harness off to the board, a sensor clipped on the suction line;
   - a piston: inside the big brass nut (the flowrator) right on top of the distributor;
   then the distributor and its small copper tubes out to the coil's circuits, and the suction outlet with the circuits coming into its header.
   org = the face origin, w = window [u0,v0,u1,v1] on the face, sl = the slabs as drawn, vsR = height where the suction line leaves the panel */
function meterDev(org,w,sl,flip,vsR,cid,acPref=3){
  const t=mType(),[X0,Y0,Z0]=org,Q=(u,d,v)=>[X0+u,Y0-d,Z0+v],sg=flip?-1:1,uE=flip?w[0]:w[2],W2=w[2]-w[0],H2=w[3]-w[1];
  // device column (acPref in from the window edge, clear of the line set in front), suction header beyond it, the inside lines run off past the window
  const k=Math.max(0.35,Math.min(1,H2/8.4,W2/4.4)),ac=Math.max(sg>0?2.1:1.2,Math.min(acPref,W2-1.4)),uc=uE-sg*ac,uh=uc-sg*3.6*k,uO=uE+sg*2,ub=uc-sg*1.7*k;
  const vS=Math.min(vsR,w[3]-1-1.15*k),vT=vS-3.1*k,dD=0.75,dS=1.05,P=[],put=(o,svg,sub)=>P.push([o,svg,sub,sub?'meter':undefined]);
  const thin=(pts,r,pal,b)=>isoHose(pts,r,pal,{bend:b,ew:0.07});
  // suction outlet from the header out toward the line set; the coil's circuits come into the header
  const hb=Math.max(w[1]+0.5,vS-5.4*k);
  for(let i=0;i<3;i++){const v=vS-1.5*k-i*1.4*k;if(v<hb+0.3)break;put(1,thin([Q(uh-sg*0.8*k,dS+0.8,v),Q(uh-sg*0.8*k,dS,v),Q(uh,dS,v)],0.15*k,PAL.copper,0.35*k))}
  put(2,isoHose([Q(uO,dS,vS),Q(uh,dS,vS),Q(uh,dS,hb)],0.42*k,PAL.copper,{bend:0.6*k,ew:0.12}));
  let dz;
  if(t==='txv'){const b0=vT-0.62*k,b1=vT+0.62*k,top=b1+0.58*k,ue=uc+sg*1.7*k,yb=dS-0.3*k,zb=vS+0.62*k,cb=ub+sg*1.15*k,dc=dS-0.64*k;dz=b0-0.42*k;
    put(5,isoCyl(Q(uc,dD,b0+0.05),Q(uc,dD,dz),0.4*k,'brass',{hex:1,noFace:1}),'meter');// outlet nut onto the distributor
    put(6,moldPrism(X0+uc,Y0-dD,0.6*k,0.5*k,0.15*k,Z0+b0,Z0+b1,'#c99f40'),'meter');// forged body
    const inl=isoCyl(Q(uc+sg*0.58*k,dD,vT),Q(uc+sg*1.1*k,dD,vT),0.4*k,'brass',{hex:1}),liq=isoCyl(Q(uc+sg*1.08*k,dD,vT),Q(uO,dD,vT),0.24*k,'copper',{noFace:1});
    if(sg>0){put(7,inl,'meter');put(7.2,liq)}else{put(4.6,liq);put(4.8,inl,'meter')}
    put(8,isoCyl(Q(uc,dD,b1-0.03),Q(uc,dD,b1+0.3*k),0.98*k,'galv',{noFace:1})+moldDome(X0+uc,Y0-dD,0.9*k,0.9*k,0.9*k,Z0+b1+0.3*k,0.28*k,'#cfd5db'),'meter');// power head
    put(10.8,thin([Q(uc,dD,top-0.05),Q(uc,dD,vS-0.9*k),Q(uc+sg*0.35*k,dc,vS-0.6*k),Q(uc+sg*0.35*k,dc,zb-0.1*k),Q(cb,yb,zb)],0.055*k,PAL.copper,0.3*k),'meter');// capillary up into the end of the bulb's wrap
    // the bulb sits on the suction outlet near the coil, strapped on; inside the coil it's in the air stream, so it's wrapped in foam insulation
    // over the bulb and the line around it (the straps and the bulb are under the wrap; the capillary goes in at its end)
    const wl=1.3*k;put(10.6,isoCyl(Q(ub-wl,dS,vS),Q(ub+wl,dS,vS),0.66*k,'foam',{bore:0.64,boreFill:TUBEFACE.copper,seam:1})+isoCyl(Q(ub-wl*0.94,yb,zb),Q(ub+wl*0.94,yb,zb),0.44*k,'foam'),'bulb');
    if(sg>0)put(10.7,isoCyl(Q(ub+wl-0.02,dS,vS),Q(ub+wl+0.9*k,dS,vS),0.42*k,'copper',{noFace:1}));// the line again where it comes out of the wrap toward you
    // external equalizer: out of the body's front, over and up to a flare fitting under the suction line, downstream of the bulb
    put(11,isoCyl(Q(uc,dD-0.45*k,vT-0.22*k),Q(uc,dD-0.62*k,vT-0.22*k),0.17*k,'brass',{hex:1}),'meter');
    put(11.1,thin([Q(uc,dD-0.6*k,vT-0.22*k),Q(uc,dD-0.68*k,vT-0.22*k),Q(ue,dD-0.68*k,vT-0.22*k),Q(ue,dD-0.68*k,vS-1.55*k),Q(ue,dS,vS-1.55*k),Q(ue,dS,vS-1.12*k)],0.11*k,PAL.copper,0.25*k),'meter');
    put(11.2,isoCyl(Q(ue,dS,vS-0.4*k),Q(ue,dS,vS-0.82*k),0.13*k,'copper',{noFace:1})+isoCyl(Q(ue,dS,vS-0.78*k),Q(ue,dS,vS-1.14*k),0.24*k,'brass',{hex:1}),'meter')}
  else if(t==='eev'){const b0=vT-0.5*k,b1=vT+0.45*k,c0=b1+0.3*k,c1=c0+1.5*k,ys=dS-0.3*k,zs=vS+0.55*k;dz=b0-0.5*k;
    put(5,isoCyl(Q(uc,dD,b0+0.05),Q(uc,dD,dz),0.24*k,'copper',{noFace:1}),'meter');// brazed outlet down to the distributor
    put(6,isoCyl(Q(uc,dD,b0),Q(uc,dD,b1),0.5*k,'brass'),'meter');
    const inl=isoCyl(Q(uc+sg*0.45*k,dD,vT),Q(uO,dD,vT),0.24*k,'copper',{noFace:1});if(sg>0)put(7,inl);else put(4.6,inl);
    put(7.5,isoCyl(Q(uc,dD,b1-0.05),Q(uc,dD,c0+0.05),0.4*k,'galv',{noFace:1}),'meter');// stainless can
    put(8,moldPrism(X0+uc,Y0-dD,0.8*k,0.8*k,0.5*k,Z0+c0,Z0+c1,'#2b2d30'),'meter');// stepper-motor coil
    const F=FP('y',[X0+uc-0.5*k,Y0-dD+0.81*k,Z0+c0]);put(8.2,`<path d="${frect(F,0,0.5*k,1.0*k,1.1*k)}" fill="#e6e8eb" fill-opacity=".85"/>`,'meter');// its label
    // harness: out of a boss on the side toward the line set, off to the board
    put(sg>0?8.3:7.8,moldPrism(X0+uc+sg*0.92*k,Y0-dD,0.14*k,0.3*k,0.05*k,Z0+c0+0.25*k,Z0+c0+0.8*k,'#222427'),'meter');put(sg>0?8.35:7.75,thin([Q(uc+sg*1.0*k,dD,c0+0.52*k),Q(uc+sg*1.7*k,dD,c0+0.52*k),Q(uO,dD,c0+0.52*k)],0.15*k,['#141516','#4b5056','#34383c','#9aa1a8'],0.4*k));// the harness runs off past the window, so it isn't part of the ring
    put(10,isoCyl(Q(ub-0.12*k,dS,vS),Q(ub+0.12*k,dS,vS),0.47*k,'galv',{noFace:1}),'sensor');
    put(10.2,isoCyl(Q(ub-0.45*k,ys,zs),Q(ub+0.45*k,ys,zs),0.17*k,'black'),'sensor');
    put(10.4,isoCyl(Q(ub-0.12*k,ys,zs),Q(ub+0.12*k,ys,zs),0.22*k,'galv',{noFace:1}),'sensor');put(10.5,thin([Q(ub+sg*0.45*k,ys,zs),Q(ub+sg*0.95*k,ys,zs),Q(ub+sg*0.95*k,ys,zs+0.6*k),Q(uO,ys,zs+0.6*k)],0.06*k,PAL.wireBk,0.25*k))}
  else{const nz1=vT+0.55*k,nz0=vT-0.25*k;dz=nz0;
    put(6,isoCyl(Q(uc,dD,nz1+0.34*k),Q(uc,dD,nz1-0.02),0.3*k,'brass',{noFace:1}),'meter');// tailpiece
    put(6.5,isoCyl(Q(uc,dD,nz1),Q(uc,dD,nz0),0.56*k,'brass',{hex:1}),'meter');// the flowrator nut: the piston sits inside
    put(6.8,thin([Q(uO,dD,vT+1.5*k),Q(uc,dD,vT+1.5*k),Q(uc,dD,nz1+0.3*k)],0.24*k,PAL.copper,0.6*k))}
  // distributor, and a fan of small copper tubes curving out of it into the coil's circuits on the ends of the slabs
  const neck=t!=='piston',dzb=dz-(neck?0.28*k:0),db=dzb-0.72*k;
  if(neck)put(4.2,isoCyl(Q(uc,dD,dz+0.02),Q(uc,dD,dzb-0.02),0.3*k,'brass',{noFace:1}),'dist');
  put(4.3,isoCyl(Q(uc,dD,dzb),Q(uc,dD,db),0.56*k,'brass',{noFace:1})+isoBall(Q(uc,dD,db),0.56*k,'brass'),'dist');
  const cand=[];sl.forEach(([p,q])=>{const n=Math.max(2,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/0.45));for(let i=0;i<=n;i++){const s=i/n;cand.push([p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s])}});
  const far=cand.filter(([u,v])=>{const d=Math.hypot(u-uc,v-db);return d>2.2*k&&d<7.5*k&&!(Math.abs(u-uc)<1.6*k&&v>db-0.3*k)&&u>w[0]+0.3&&u<w[2]-0.3&&v>w[1]+0.3&&v<w[3]-0.3});// not up into the valve
  const N=Math.min(6,far.length),ang=far.map(([u,v])=>Math.atan2(v-db,u-uc)),idx=far.map((_,i)=>i).sort((a,b)=>ang[a]-ang[b]),pick=[];for(let i=0;i<N;i++)pick.push(far[idx[Math.floor((i+0.5)*idx.length/N)]]);
  pick.forEach(([tu,tv],i)=>{const off=(i-(N-1)/2)*0.16*k,dd=dD+(i%2?0.12:-0.12)*k,S0=[uc+off,db-0.42*k],c1=[S0[0],S0[1]-1.3*k],c2=[tu+(S0[0]-tu)*0.35,tv-0.7*k],pts=[];
    for(let j=0;j<=14;j++){const s=j/14,m=1-s,a=m*m*m,b=3*m*m*s,c=3*m*s*s,e=s*s*s;pts.push(Q(a*S0[0]+b*c1[0]+c*c2[0]+e*tu,dd+(0.3-dd)*s*s,a*S0[1]+b*c1[1]+c*c2[1]+e*tv))}
    put(3,isoHose(pts,0.085*k,PAL.copper,{bend:0.05,ew:0.07})+isoBall(Q(tu,0.3,tv),0.13*k,'copper'),'dist')});
  const map={};P.forEach(e=>{if(e[2])(map[e[2]]=map[e[2]]||[]).push(e[1])});
  const labs=subLab('meter',lab(Q(uc-sg*(t==='eev'?1.2:1.0)*k,dD,vT-0.15*k),METER[t].s,sg>0?' text-anchor="end"':''))
    +(t==='txv'?subLab('bulb',lab(Q(ub,dS-0.3*k,vS+1.6*k),'sensing bulb',' text-anchor="middle"')):t==='eev'?subLab('sensor',lab(Q(ub,dS-0.3*k,vS+1.35*k),'sensor',' text-anchor="middle"')):'');
  return `<g data-asm="meter"><g clip-path="url(#${cid})">${sortEls(P)}</g>${labs}${flagsOnly(map)}</g>`}
