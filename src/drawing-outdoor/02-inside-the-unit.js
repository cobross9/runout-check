/* ---- inside the unit (v134): where everything sits, for any system's unit (its record in the drawing: e.D, e.ux0, e.uy0, e.uz0, e.lX, e.u).
   The control box in the corner by the wall, behind the service panel (from the panel's bottom edge to the top), its back plate 3.4" in;
   the compressor on the base pan a little toward the front corner, where the cabinet is cut away to show it (the cut through the louvers
   and the coil behind them, from just over the base to just under the top, from past the badge on the front round the corner to just
   short of the service panel); the coil's header just behind the cut edge by the control box, the hot gas in at its top; the lines down
   low to the valves on the cut corner. A rotary is slimmer and shorter than a scroll, its accumulator beside it */
/* the service corner is cut off flat from the base pan to the top (v136): the valves on the fixed panel low on it, the service panel above
   wrapping round it (a lip on the side, the flat, a lip round the back). The control box behind sits square to the flat; it's drawn in its
   own frame and turned into place: outRT, about the flat's front end (x1, y0+ct) by the flat's angle */
const outRT=e=>{const W0=e.D.W,ct=Math.min(...outSvc(W0))-0.6,cb=ct*0.45,LD=Math.hypot(ct,cb);return {x:e.ux0+W0,y:e.uy0+ct,c:ct/LD,s:-cb/LD}};
const OUT_INSIDE=['ocon','ocap','ohs','owir','ocomp','osol','odry','olps','ohps'],OUT_GDM=['goodman','amana','daikin'],outDrierIn=u=>OUT_GDM.includes(outBrand(u)),outRotary=u=>String(u&&u.stages)==='v'&&outRec(u).comp==='rotary';
function outInG(e){const W0=e.D.W,H0=e.D.H,x0=e.ux0,y0=e.uy0,z0=e.uz0,x1=x0+W0,y1=y0+W0,bH=2.4,uX=outSvc(W0)[1],zPB=Math.max(bH+9.5,H0*0.42),bw=Math.min(7.5,W0*0.25),ctc=1.9,dB=3,u=e.u,rot=outRotary(u);
  const g={W0,H0,x0,y0,z0,x1,y1,bH,uX,zPB,ctc,dB,fl:1,rot,two:String(u&&u.stages)==='2',dIn:outDrierIn(u),uYa:Math.max(W0*0.62,W0/2+bw/2+0.7),uXa:uX+1.1,vw0:bH+2.2,vw1:H0-1.1};
  const Rc=Math.max(3.1,Math.min(4.1,W0*0.12))*(rot?0.92:1),cx=x0+W0*0.57,cy=y0+W0*0.56,zc0=z0+1.78,Hc=Math.max(10.5,Math.min(15,H0*0.39))*(rot?0.75:1),zc1=zc0+Hc,hd=Rc*(rot?0.42:0.38);
  const pol=(t,r,z)=>[cx+r*Math.cos(t),cy+r*Math.sin(t),z],lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);Object.assign(g,{Rc,cx,cy,zc0,Hc,zc1,hd,pol});
  // the valves on the cut corner (where the lines outside are drawn from), and where their stubs come through to the inside
  const ct=uX-0.6,cb=ct*0.45,LD=Math.hypot(ct,cb),nX=ct/LD,nY=-cb/LD,on3=(q,h)=>[x1-cb/LD*q,y0+ct-ct/LD*q,h],ax=(A,d)=>[A[0]+nX*d,A[1]+nY*d,A[2]];
  const sV=on3(LD*0.58,z0+6.2),lV=on3(LD*0.3,z0+4.8),sIn=ax(sV,-0.3),lIn=ax(lV,-0.3);Object.assign(g,{sV,lV,sIn,lIn,nX,nY,ct,cb,LD});
  g.rt=outRT(e);g.R=p=>rtPt(g.rt,p);g.Ri=p=>{const r=g.rt,dx=p[0]-r.x,dy=p[1]-r.y;return [r.x+dx*r.c+dy*r.s,r.y-dx*r.s+dy*r.c,p[2]]};
  // the coil's header (the hot gas in at its top, its stubs into the coil); the liquid out of the coil's bottom
  const hx=x1-ctc-0.6,hy=y0+g.uXa-0.3,hz0=z0+5,hz1=Math.max(zc1+hd+2.6,z0+H0*0.5),zL=z0+3;Object.assign(g,{hx,hy,hz0,hz1,zL});
  // the suction line: out of the scroll's side (a rotary's: up out of its accumulator) and down to its valve
  //   (going round the shell from the suction fitting, the discharge a sixth of the way, the terminal box a third, as on the real one);
  //   turned so the suction fitting points at the suction valve, the discharge comes off the dome toward the front, the terminal box faces
  //   front and to the left. The lines run straight, the way they're piped: the suction out of its fitting, down, and straight back to its
  //   valve; a rotary's up out of the top of its accumulator and over
  const ts=-0.7,tt=1.48,td=0.35,zs=zc0+Hc*0.62,zd=zc1+hd*0.3;let S;
  if(rot){const ta=-0.95,ra=Rc*0.42,A=pol(ta,Rc+ra+0.3,0),az0=zc0+1.3,az1=az0+Hc*0.8;g.acc={x:A[0],y:A[1],r:ra,z0:az0,z1:az1,t:ta};S=[[A[0],A[1],az1+ra*0.36],[A[0],A[1],az1+ra*0.36+1.5]]}
  else S=[pol(ts,Rc+0.55,zs),pol(ts,Rc+1.6,zs),pol(ts,Rc+1.6,z0+6.2)];
  const s3=ax(sIn,-0.9);S.push(s3,sIn);Object.assign(g,{suc:S,ts,tt,td,zs,zd,lps:rot?lerp(S[1],s3,0.35):lerp(S[2],s3,0.4)});
  // the liquid line: out of the coil's bottom, in under the header, over and back out to its valve (Goodman's drier on that last run)
  const L2x=x1-ctc-6.2;g.liq=[[x1-ctc+0.2,hy,zL],[L2x,hy,zL],[L2x,lIn[1],zL],[lIn[0]-1,lIn[1],zL],[lIn[0]-0.4,lIn[1],lIn[2]],lIn];g.dry=[x1-ctc-3.55,hy,zL];g.dryL=4.2;
  // the discharge line: up out of the dome, over and down into the header's top, the high-pressure switch on it (on every unit: it's
  //   always on the discharge line); the two-stage plug on the shell; the terminal box on the side (on a rotary, its cover on the top)
  const D0=rot?pol(-1.9,Rc*0.36,zc1+hd*0.93):pol(td,Rc+0.7,zd),zD=Math.max(D0[2]+(rot?1.8:2.2),hz1+1),D1=pol(td,Rc+1.55,zd);
  g.dis=rot?[D0,[D0[0],D0[1],zD],[hx,hy,zD],[hx,hy,hz1+0.05]]:[D0,D1,[D1[0],D1[1],zD],[hx,hy,zD],[hx,hy,hz1+0.05]];
  g.hps=lerp(g.dis[g.dis.length-3],g.dis[g.dis.length-2],0.3);g.sol=pol(0.95,Rc,zc1-1.6);g.tb=rot?pol(0.55,Rc*0.32,zc1+hd*0.86):pol(tt,Rc+0.62,zc0+Hc*0.64);
  // the controls, the way they're built (v136): a flat plate set at an angle across the corner, square to the valves' panel and just behind
  //   it (drawn in its own frame, g.rt: x out of the plate, y along it toward the side), from the back of the unit to the side's edge; at
  //   its foot a shelf, its front edge curved round the corner (the service panel wraps round that curve, rP); the whip comes up through
  //   the shelf (whXY); the compressor's wires through a grommeted hole low on the plate's far end (grH)
  const dP=1.5,rP=Math.min(5,uX*0.58),bx0=x1-dP,ly=wy=>y0+ct+(wy-y0-ct+dP*g.rt.s)/g.rt.c;
  Object.assign(g,{dP,rP,bx0,by0:ly(y0),by1:ly(y0+uX),bz0:z0+zPB+0.25,bz1:z0+H0-0.2,whXY:[x1-1.6,y0+2.0]});g.grH=[bx0,g.by0+(g.by1-g.by0)*0.6,g.bz0+1.05];
  // the others' drier, outside on the liquid line's run along the pad toward the wall
  const yW=outRun(u)==='wall'?4.2:1.9,lE=ax(lV,1.7*1.05+0.7);g.dryOut=[e.lX+2.4,yW+(lE[1]-yW)*0.58,z0+4.8];
  return g}
/* the view's frame for each of them: the control box for its parts, the cutaway for the compressor, close round the small ones */
function outInSB(E){const g=outInG(E),near=(p,r)=>[p[0]-r,p[1]-r,p[2]-r*0.75,p[0]+r,p[1]+r,p[2]+r*0.75+3],psA=[near(g.lps,7),near(g.hps,7)],psB=[0,1,2].map(k=>Math.min(psA[0][k],psA[1][k])).concat([3,4,5].map(k=>Math.max(psA[0][k],psA[1][k]))),
    bx=[g.x1-6.2,g.y0-1.2,g.bz0-1.5,g.x1+2.2,g.y0+g.uX+1.4,Math.min(g.z0+g.H0+1,g.bz0+13)];
  return {ocon:bx,ocap:bx,ohs:bx,owir:bx,ocomp:[g.x0+g.W0*0.38,g.y0+g.W0*0.3,g.z0+1.5,g.x1+2,g.y1+2,g.z0+g.H0-0.5],osol:near(g.sol,8),olps:psB,ohps:psB,odry:g.dIn?near(g.dry,8):near(g.dryOut,7)}}
