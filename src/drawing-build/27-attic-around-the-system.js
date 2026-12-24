/* ---- the attic in the drawing ---- */
function insTex(type,c){const GR=bDrawSVG.grad;if(!GR||type==='batt'||type==='none')return '';const id='insT'+type+(isDarkUI()?'d':'');
  if(!GR['_'+id]){GR['_'+id]=1;let t='';const W=71,Hh=43;
    for(let i=0;i<46;i++){const x=(i*23.17+(i%5)*3.3)%W,y=(i*11.31+(i%7)*2.9)%Hh,l=1.1+((i*7)%5)*0.45;t+=type==='cell'?`M${x.toFixed(1)} ${y.toFixed(1)}h.01`:`M${x.toFixed(1)} ${y.toFixed(1)}q${(l/2).toFixed(1)} -${(l*0.45).toFixed(1)} ${l.toFixed(1)} 0`}
    GR.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${W}" height="${Hh}"><rect width="${W}" height="${Hh}" fill="${c[0]}"/><path d="${t}" fill="none" stroke="${c[2]}" stroke-width="${type==='cell'?1.2:0.6}" stroke-linecap="round" stroke-opacity=".8"/></pattern>`)}
  return id}
/* insulation on an attic floor (x0,y0,L,D at height z0): its top at its depth, minus a hole where the walk-board platform sits down in it (its far
   and left inside walls showing); the near and right edges cut like a slice so its depth shows, with the joists (running across in x, one every
   J.sp from the gable at o.jy) cut through end-on at the right. With none it's the bare drywall. top: the top surface only (it isn't tappable),
   else the cut faces and, up close, a ruler stuck in it with the target marked */
function atticFloorSVG(x0,y0,L,D,z0,hole,a,o={}){const none=a.ins==='none'||a.inch<0.5;
  const dk=isDarkUI(),I=INSUL[none?'none':a.ins],c=dk?I.cd:I.c,d=none?0:a.inch,zt=z0+d,J=joistOf(a),jy=o.jy!=null?o.jy:y0,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),Q=(x,y,z)=>F(P(x,y,z));
  const jys=[];for(let y=jy+J.sp;y<y0+D-0.75;y+=J.sp)if(y>y0+0.75)jys.push(y);
  const rect=(xa,ya,xb,yb,z,rev)=>rev?`M${Q(xa,ya,z)}L${Q(xa,yb,z)}L${Q(xb,yb,z)}L${Q(xb,ya,z)}Z`:`M${Q(xa,ya,z)}L${Q(xb,ya,z)}L${Q(xb,yb,z)}L${Q(xa,yb,z)}Z`;
  if(o.top){const top=rect(x0,y0,x0+L,y0+D,zt)+(hole?rect(hole[0],hole[1],hole[2],hole[3],zt,1):''),tex=none?'':insTex(a.ins,c);
    let s=`<path d="${top}" fill="${tex?`url(#${tex})`:c[0]}" fill-rule="evenodd"/>`;
    if(a.ins==='batt'&&!none){// batts lie in the bays between the joists: a seam over each joist (unless the joists stand above them), a butt joint every 93" or so
      let sm='';const inHole=(x,y)=>hole&&x>hole[0]&&x<hole[2]&&y>hole[1]&&y<hole[3];
      if(!joistShow(a))for(const y of jys){if(hole&&y>hole[1]&&y<hole[3])sm+=`M${Q(x0,y,zt)}L${Q(hole[0],y,zt)}M${Q(hole[2],y,zt)}L${Q(x0+L,y,zt)}`;else sm+=`M${Q(x0,y,zt)}L${Q(x0+L,y,zt)}`}
      const ys=[y0,...jys,y0+D];for(let i=0;i<ys.length-1;i++)for(let x=x0+20+(i*37)%60;x<x0+L-4;x+=93){const ya=ys[i],yb=ys[i+1];if(inHole(x,ya+0.1)||inHole(x,yb-0.1)||inHole(x,(ya+yb)/2))continue;sm+=`M${Q(x,ya,zt)}L${Q(x,yb,zt)}`}
      s+=`<path d="${sm}" fill="none" stroke="${c[2]}" stroke-width=".9" stroke-opacity=".75"/>`}
    return s}
  // a vertical face along a line with a fluffy top: ax 'y' runs along x at y=fixed (faces +y); 'x' runs along y at x=fixed (faces +x)
  const face=(ax,fixed,a0,a1,zb)=>{const n=Math.max(2,Math.round((a1-a0)/5)),pts=[];for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n,w=a.ins==='batt'?0:Math.sin(i*2.1+fixed)*0.45;pts.push(ax==='y'?P(t,fixed,zt+w):P(fixed,t,zt+w))}
    const b0=ax==='y'?P(a1,fixed,zb):P(fixed,a1,zb),b1=ax==='y'?P(a0,fixed,zb):P(fixed,a0,zb);
    return `<path d="M${pts.map(F).join('L')}L${F(b0)}L${F(b1)}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".55" stroke-opacity=".85"/>`};
  const dry=dk?'#6b6f75':'#d7d7d7',wood=dk?'#7a5f42':'#c59d65',woodE=dk?'#3f3020':'#7d5f36';
  let s='';
  if(hole&&!none)s+=face('y',hole[1],hole[0],hole[2],z0)+face('x',hole[0],hole[1],hole[3],z0);
  const near=o.near||[x0,x0+L];
  if(near[1]>near[0]){if(!none)s+=face('y',y0+D,near[0],near[1],z0-0.5);s+=`<path d="M${Q(near[0],y0+D,z0)}L${Q(near[1],y0+D,z0)}L${Q(near[1],y0+D,z0-0.5)}L${Q(near[0],y0+D,z0-0.5)}Z" fill="${dry}"/>`}
  if(o.right!==false){if(!none)s+=face('x',x0+L,y0,y0+D,z0-0.5);s+=`<path d="M${Q(x0+L,y0,z0)}L${Q(x0+L,y0+D,z0)}L${Q(x0+L,y0+D,z0-0.5)}L${Q(x0+L,y0,z0-0.5)}Z" fill="${dry}"/>`;
    let jd='';for(const y of jys)jd+=`M${Q(x0+L,y-0.75,z0)}L${Q(x0+L,y+0.75,z0)}L${Q(x0+L,y+0.75,z0+J.h)}L${Q(x0+L,y-0.75,z0+J.h)}Z`;
    if(jd)s+=`<path d="${jd}" fill="${wood}" stroke="${woodE}" stroke-width=".25" stroke-opacity=".8"/>`}
  // a ruler stuck in it: the inches, where it is now, where it should be
  if(o.ruler&&!closedAttic(a)&&!SHOW){const [rx,ry]=o.ruler,T=a.target,ti=insFor(a,T),zTop=z0+Math.max(d,ti)+3;
    let r=`<path d="M${Q(rx-0.7,ry,zt)}L${Q(rx+0.7,ry,zt)}L${Q(rx+0.7,ry,zTop)}L${Q(rx-0.7,ry,zTop)}Z" fill="#f2c94c" stroke="#8a6d1e" stroke-width=".25"/>`,tk='';
    for(let i=2;z0+i<zTop-0.5;i+=2)if(z0+i>zt)tk+=`M${Q(rx-0.7,ry,z0+i)}L${Q(rx+(i%6===0?0.7:0.1),ry,z0+i)}`;r+=`<path d="${tk}" stroke="#5c4810" stroke-width=".22"/>`;
    if(ti>d)r+=`<path d="M${Q(rx-3,ry,z0+ti)}L${Q(rx+3,ry,z0+ti)}" stroke="${ATC.target}" stroke-width=".45" stroke-dasharray="1 .7"/>`+lab([rx+3.6,ry,z0+ti-0.8],`R-${T} ≈ ${ti}"`,`style="font-size:3.4px;fill:${ATC.target};font-weight:700"`);
    r+=lab([rx+3.6,ry,zt-0.8],none?'none':`${d}" · R-${insR(a)}`,`style="font-size:3.4px;font-weight:700"`);s+=r}
  if(o.label){const p=o.label;s+=lab(p,none?'No insulation, bare joists':`${INSUL[a.ins].s}, ${d}" · R-${insR(a)}${joistShow(a)?' · joists showing':''}`,'style="font-size:6.5px;font-weight:600"')}
  return s}
/* the joists on an attic floor (the trusses' bottom chords, running across in x like the trusses, one every J.sp from the gable at o.jy): only
   what stands above the insulation, so they're there to see when it's thinner than they are tall, and all of them on a bare floor */
function atticJoistsSVG(x0,y0,L,D,z0,hole,a,o={}){if(!joistShow(a))return '';
  const dk=isDarkUI(),J=joistOf(a),zt=z0+(a.ins==='none'?0:a.inch),zj=z0+J.h,hw=0.75,jy=o.jy!=null?o.jy:y0,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),Q=(x,y,z)=>F(P(x,y,z));
  let tp='',sd='',en='',gr='';
  for(let y=jy+J.sp;y<y0+D-hw;y+=J.sp){if(y<y0+hw)continue;
    const segs=hole&&y+hw>hole[1]&&y-hw<hole[3]?[[x0,hole[0]],[hole[2],x0+L]]:[[x0,x0+L]];
    for(const [xa,xb] of segs){if(xb-xa<1)continue;
      tp+=`M${Q(xa,y-hw,zj)}L${Q(xb,y-hw,zj)}L${Q(xb,y+hw,zj)}L${Q(xa,y+hw,zj)}Z`;
      sd+=`M${Q(xa,y+hw,zt)}L${Q(xb,y+hw,zt)}L${Q(xb,y+hw,zj)}L${Q(xa,y+hw,zj)}Z`;
      if(xb<x0+L-0.5)en+=`M${Q(xb,y-hw,zt)}L${Q(xb,y+hw,zt)}L${Q(xb,y+hw,zj)}L${Q(xb,y-hw,zj)}Z`;
      if(o.LOD)gr+=`M${Q(xa,y-0.22,zj)}L${Q(xb,y-0.22,zj)}M${Q(xa,y+0.3,zj)}L${Q(xb,y+0.3,zj)}`}}
  if(!tp)return '';
  const top=dk?'#8f7150':'#d9b77f',side=dk?'#6b5339':'#b38b55',end=dk?'#7a5f42':'#c59d65',edge=dk?'#3f3020':'#7d5f36';
  return `<path d="${sd}" fill="${side}" stroke="${edge}" stroke-width=".3" stroke-opacity=".7"/>`+(en?`<path d="${en}" fill="${end}" stroke="${edge}" stroke-width=".25" stroke-opacity=".7"/>`:'')
    +`<path d="${tp}" fill="${top}" stroke="${edge}" stroke-width=".3" stroke-opacity=".7"/>`+(gr?`<path d="${gr}" fill="none" stroke="${edge}" stroke-width=".12" stroke-opacity=".4" stroke-dasharray="17 3 31 2 9 4"/>`:'')}
/* the insulation pushed up around the foot of a rectangular box on the attic floor (its two faces you see) */
function rectSkirt(x0,y0,lx,ly,z0,a){if(!a||a.ins==='none'||a.inch<0.5)return '';const dk=isDarkUI(),c=dk?INSUL[a.ins].cd:INSUL[a.ins].c,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),e=0.6,xa=x0-e,ya=y0-e,x1=x0+lx+e,y1=y0+ly+e,zt=z0+a.inch;
  const wav=pts=>pts.map((p,i)=>F(P(p[0],p[1],p[2]+(i%2?0.35:-0.2)))).join('L'),n=Math.max(4,Math.round(lx/4)),m=Math.max(4,Math.round(ly/4)),fy=[],fx=[];
  for(let i=0;i<=n;i++)fy.push([xa+(x1-xa)*i/n,y1,zt]);for(let i=0;i<=m;i++)fx.push([x1,y1-(y1-ya)*i/m,zt]);
  return `<path d="M${wav(fy)}L${F(P(x1,y1,z0))}L${F(P(xa,y1,z0))}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".4"/><path d="M${wav(fx)}L${F(P(x1,ya,z0))}L${F(P(x1,y1,z0))}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".4"/>`}
/* the top of a built-in return chase, up in the attic: a box rising out of the ceiling (sheet metal or ductboard), the chase going on down
   through the ceiling to the grille in the house (dashed below the floor), and with collar: a round collar on top for its duct */
function chaseBox(x0,y0,lx,ly,zB,zT,a,o={}){const board=S.bChaseMat==='board',[ca,cb]=chaseDim(),cx=x0+lx/2,cy=y0+ly/2,ha=Math.min(ca,lx-2)/2,hb=Math.min(cb,ly-2)/2,z1=zB-34,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1);
  const cn=[[cx-ha,cy-hb],[cx+ha,cy-hb],[cx+ha,cy+hb],[cx-ha,cy+hb]];let d='';for(const [x,y] of cn)d+=`M${F(P(x,y,zB))}L${F(P(x,y,z1))}`;d+='M'+cn.map(([x,y])=>F(P(x,y,z1))).join('L')+'Z';
  let s=`<path d="${d}" fill="none" stroke="var(--ret)" stroke-opacity=".6" stroke-width="1.1" stroke-dasharray="3.5 2.5" vector-effect="non-scaling-stroke"/>`;
  s+=isoBoxM(x0,y0,zB,lx,ly,zT-zB,board?'foil':'galv',{tint:'var(--ret)',tintOp:0.08,tape:board?1:0})+rectSkirt(x0,y0,lx,ly,zB,a);
  if(o.collar){const r=o.collar/2;s+=isoCyl([cx,cy,zT],[cx,cy,zT+2.2],r+0.15,'galvT')}
  if(o.lab){const out=o.out||0,nm=board?'chase box (ductboard)':'chase box (sheet metal)',L2=lab([cx,cy+hb,z1-2.5],'chase down to the hall grille',' text-anchor="middle"')
      +(out<0?lab([x0-1.5,y0+ly,zT-3],nm,' text-anchor="end"'):out>0?lab([x0+lx+1.5,y0,zT-3],nm):lab([cx,y0+ly,zT+2.5],nm,' text-anchor="middle"'));
    if(o.labs)o.labs.push(L2);else s+=L2}
  return s}
/* a ceiling box buried deep in the insulation: all that shows is the ring where its duct goes down into it */
function buriedRing(x,y,r,z,a,open){const dk=isDarkUI(),c=dk?INSUL[a.ins].cd:INSUL[a.ins].c,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),ro=[],ri=[],h=r+5,sq=[[-h,-h],[h,-h],[h,h],[-h,h]].map(q=>F(P(x+q[0],y+q[1],z))).join('L');
  for(let i=0;i<28;i++){const t=i/28*6.2832,w=Math.sin(i*2.3)*.35;ro.push(F(P(x+Math.cos(t)*(r+3+w),y+Math.sin(t)*(r+3+w),z+.5)));ri.push(F(P(x+Math.cos(t)*(r+.3),y+Math.sin(t)*(r+.3),z-.2)))}
  // something to grab it by (the duct, drawn over it, keeps its own taps), the ring of insulation, and a dark hole when its duct has come off
  return `<path d="M${sq}Z" fill="transparent"/><path d="M${ro.join('L')}ZM${ri.join('L')}Z" fill="${c[1]}" fill-rule="evenodd" stroke="${c[2]}" stroke-width=".45"/><path d="M${ri.join('L')}Z" fill="${open?'#15171a':'none'}" fill-opacity=".85" stroke="#000" stroke-opacity=".25" stroke-width=".7"/>`}
/* the near half of that lip, drawn after the duct so the duct goes down into the insulation behind it */
function nearRim(x,y,r,z,a){if(!a||a.ins==='none')return '';const dk=isDarkUI(),c=dk?INSUL[a.ins].cd:INSUL[a.ins].c,F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2),o=[],n=[];
  for(let i=0;i<=16;i++){const t=(-0.25+i/16)*Math.PI,w=Math.sin((t/6.2832*28)*2.3)*.35;o.push(F(P(x+Math.cos(t)*(r+3+w),y+Math.sin(t)*(r+3+w),z+.5)));n.push(F(P(x+Math.cos(t)*(r+.3),y+Math.sin(t)*(r+.3),z-.2)))}
  return `<path d="M${o.join('L')}L${n.slice().reverse().join('L')}Z" fill="${c[1]}"/><path d="M${o.join('L')}M${n.join('L')}" fill="none" stroke="${c[2]}" stroke-width=".45"/>`}
/* a ceiling box down in the insulation: its two faces you see covered up to the insulation, and the top too when it's buried */
function bootSkirt(x,y,bx,h,z0,a,dia){if(a.ins==='none'||a.inch<0.5)return '';const dk=isDarkUI(),c=dk?INSUL[a.ins].cd:INSUL[a.ins].c,d=a.inch,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),e=0.5,x0=x-bx/2-e,x1=x+bx/2+e,y0=y-bx/2-e,y1=y+bx/2+e,zt=Math.min(z0+d,z0+h+2.4);
  const wav=(pts)=>pts.map((p,i)=>F(P(p[0],p[1],p[2]+(i%2?0.35:-0.2)))).join('L');
  let s='';const n=6,fy=[],fx=[];for(let i=0;i<=n;i++){fy.push([x0+(x1-x0)*i/n,y1,zt]);fx.push([x1,y1-(y1-y0)*i/n,zt])}
  s+=`<path d="M${wav(fy)}L${F(P(x1,y1,z0))}L${F(P(x0,y1,z0))}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".4"/><path d="M${wav(fx)}L${F(P(x1,y0,z0))}L${F(P(x1,y1,z0))}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".4"/>`;
  if(z0+d>z0+h){const r=(dia||6)/2+0.9,z=Math.min(z0+d,z0+h+0.3),ring=[];for(let i=0;i<20;i++){const t=i/20*6.2832;ring.push(F(P(x+Math.cos(t)*r,y+Math.sin(t)*r,z)))}
    s+=`<path d="M${F(P(x0,y0,z))}L${F(P(x1,y0,z))}L${F(P(x1,y1,z))}L${F(P(x0,y1,z))}ZM${ring.join('L')}Z" fill="${c[0]}" fill-rule="evenodd" stroke="${c[2]}" stroke-width=".35"/>`}
  return s}
/* the gable end of the attic, cut through the roof: the wall's inside face (framing, or foam in a sealed attic), the roof in section past the walls
   to the eaves (rafter, deck, shingles), radiant barrier or foam on its underside, soffits, the vents and the air going through them.
   The plane x=x0; eaves at yA and yB, the peak at yR, H above the attic floor z0 */
function atticGableSVG(axis,c0,yA,yB,yR,H,z0,a,LOD,clip,pk){const dk=isDarkUI(),closed=closedAttic(a),v=closed?{}:a.vent,F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),u0=clip?Math.max(clip[0],yA):yA-14,u1=clip?Math.min(clip[1],yB):yB+14,inU=u=>u>=u0-0.01&&u<=u1+0.01;
  const W=(u,z,d=0)=>axis==='y'?[u,c0+d,z0+z]:[c0+d,u,z0+z],G=(u,z,d=0)=>P(...W(u,z,d)),GF=(u,z,d=0)=>F(G(u,z,d));
  const sA=H/(yR-yA),sB=H/(yB-yR),roofZ=y=>y<=yR?(y-yA)*sA:(yB-y)*sB,nn=v=>{const l=Math.hypot(v[0],v[1]);return [v[0]/l,v[1]/l]},nA=nn([-sA,1]),nB=nn([sB,1]);
  const osb=dk?'#6f5c40':'#dcc191',fc=a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e'),fcE=dk?'#988e72':'#c9b67c',wood=dk?'#86694a':'#c9a36d',woodE=dk?'#5a4630':'#9a7848',sh=dk?'#3c3f44':'#55595e';
  const wa=Math.max(u0,yA),wb=Math.min(u1,yB),wall=[[wa,0],[wa,roofZ(wa)],...(yR>wa&&yR<wb?[[yR,H]]:[]),[wb,roofZ(wb)],[wb,0]];
  let s=`<path d="M${wall.map(q=>GF(q[0],q[1])).join('L')}Z" fill="${closed?fc:osb}" stroke="#000" stroke-opacity=".25" stroke-width=".8"/>`;
  if(!closed){let st='';for(let y=yA+16;y<yB-4;y+=16){if(!inU(y))continue;const zt=roofZ(y)-1;if(zt<5)continue;st+=`M${GF(y-0.75,0,0.1)}L${GF(y+0.75,0,0.1)}L${GF(y+0.75,zt,0.1)}L${GF(y-0.75,zt,0.1)}Z`}
    s+=`<path d="${st}" fill="${wood}" stroke="#000" stroke-opacity=".2" stroke-width=".4"/>`}
  else{let tf='';for(let i=0;i<70;i++){const y=yA+8+((i*37.3)%(yB-yA-16)),z=2+((i*11.7)%Math.max(4,H-4));if(z>roofZ(y)-3||!inU(y))continue;tf+=`M${GF(y,z)}q1.4 -1.2 2.8 0`}s+=`<path d="${tf}" fill="none" stroke="${fcE}" stroke-width=".7" stroke-opacity=".9"/>`}
  const oh=14,EA=[yA-oh,-oh*sA],EB=[yB+oh,-oh*sB],m=t=>{const d2=1+nA[0]*nB[0]+nA[1]*nB[1];return [yR+(nA[0]+nB[0])/d2*t,H+(nA[1]+nB[1])/d2*t]};
  const rz2=u=>u<=yR?(u-yA)*sA:(yB-u)*sB,pa=clip?[u0,rz2(u0),u0<=yR?nA:nB]:[EA[0],EA[1],nA],pb=clip?[u1,rz2(u1),u1<=yR?nA:nB]:[EB[0],EB[1],nB],withPeak=pa[0]<yR&&pb[0]>yR;
  const band=(t0,t1)=>{const off=(q,t)=>[q[0]+q[2][0]*t,q[1]+q[2][1]*t],inner=[off(pa,t0),...(withPeak?[m(t0)]:[]),off(pb,t0)],outer=[off(pb,t1),...(withPeak?[m(t1)]:[]),off(pa,t1)];return 'M'+inner.concat(outer).map(q=>GF(q[0],q[1])).join('L')+'Z'};
  if(closed){const t=a.foam==='open'?5.5:3,q=[];const n=24;
    for(let i=0;i<=n;i++){const y=yA+(yR-yA)*i/n,z=roofZ(y),w=Math.sin(i*1.9)*0.6;q.push(GF(y-nA[0]*(t+w),z-nA[1]*(t+w)))}
    for(let i=1;i<=n;i++){const y=yR+(yB-yR)*i/n,z=roofZ(y),w=Math.sin(i*2.3)*0.6;q.push(GF(y-nB[0]*(t+w),z-nB[1]*(t+w)))}
    s+=`<path d="M${GF(yA,0)}L${q.join('L')}L${GF(yB,0)}Z" fill="${fc}" stroke="${fcE}" stroke-width=".6"/>`}
  s+=`<path d="${band(0,5.5)}" fill="${wood}" stroke="${woodE}" stroke-width=".5"/><path d="${band(5.5,6.1)}" fill="${dk?'#8a7350':'#d7b98b'}"/><path d="${band(6.1,6.7)}" fill="${sh}"/>`;
  if(!closed&&a.rb!=='none'){const t=-0.35,p=[[yA+nA[0]*t,nA[1]*t],m(t),[yB+nB[0]*t,nB[1]*t]],d='M'+p.map(q=>GF(q[0],q[1])).join('L');
    s+=`<path d="${d}" fill="none" stroke="${a.rb==='paint'?(dk?'#8e959c':'#b3b9bf'):(dk?'#cfd6dc':'#eef2f5')}" stroke-width="${a.rb==='paint'?1.2:1.9}"${a.rb==='foil'?' stroke-dasharray="5 1.2"':''}/><path d="${d}" fill="none" stroke="#7d868e" stroke-width=".35"/>`}
  for(const [tip,wy,sg] of [[EA,yA,-1],[EB,yB,1]]){if(clip&&!inU(tip[0]))continue;const z=tip[1];s+=`<path d="M${GF(tip[0],z)}L${GF(wy,z)}" stroke="${wood}" stroke-width="2"/>`;
    if(v.soffit){let sl='';for(let y=Math.min(tip[0],wy)+2;y<Math.max(tip[0],wy)-1;y+=2.4)sl+=`M${GF(y,z-0.6)}L${GF(y,z+0.6)}`;s+=`<path d="${sl}" stroke="#2a2e33" stroke-width=".6"/>`;
      const y0=(tip[0]+wy)/2,sg2=sg<0?1:-1,pin=[wy+sg2*10,roofZ(wy+sg2*10)-4];s+=arr3([G(y0,z-10,1),G(y0,z-1,1),G(wy+sg2*2,1.5,1),G(pin[0],pin[1],1)],ATC.intake,1.2)}}
  const outer=(y,t=6.7)=>{const z=roofZ(y),n=y<=yR?nA:nB;return [y+n[0]*t,z+n[1]*t]},onRoof=fr=>outer(yR-(yR-yA)*fr);
  if(v.ridge&&inU(yR)){const c=m(6.7);s+=`<path d="M${GF(c[0]-7,c[1]-1.5)}L${GF(c[0]-4.5,c[1]+1.6)}L${GF(c[0]+4.5,c[1]+1.6)}L${GF(c[0]+7,c[1]-1.5)}Z" fill="${sh}" stroke="#222" stroke-width=".4"/>`+arr3([G(c[0],c[1]+1.6),G(c[0],c[1]+13)],ATC.exhaust,1.3)}
  if(v.turbine&&inU(onRoof(0.3)[0])){const [y,z]=onRoof(0.3);s+=isoCyl(W(y,z),W(y,z+3),1.3,'galvT')+`<path d="M${GF(y-3.4,z+3)}A3.4 2.8 0 0 1 ${GF(y+3.4,z+3)}Z" fill="${dk?'#b7bec5':'#cfd5db'}" stroke="#6d737a" stroke-width=".4"/>`+arr3([G(y,z+7),G(y,z+16)],ATC.exhaust,1.2)}
  if(v.box&&inU(onRoof(0.52)[0])){const [y,z]=onRoof(0.52);s+=`<path d="M${GF(y-3.5,z)}L${GF(y-2.5,z+3)}L${GF(y+2.5,z+3)}L${GF(y+3.5,z)}Z" fill="${sh}" stroke="#222" stroke-width=".4"/>`+arr3([G(y,z+4),G(y,z+13)],ATC.exhaust,1.2)}
  if(v.power&&inU(onRoof(0.72)[0])){const [y,z]=onRoof(0.72);s+=`<path d="M${GF(y-4,z)}A4 2.6 0 0 1 ${GF(y+4,z)}Z" fill="${dk?'#9aa1a8':'#c5ccd3'}" stroke="#6d737a" stroke-width=".45"/>`+arr3([G(y,z+3),G(y,z+15)],ATC.exhaust,1.8)}
  if(v.gable&&H>26&&inU(yR)){const gy=yR,gz=H-13,w=11,h=6;let sl='';for(let i=1;i<4;i++)sl+=`M${GF(gy-w,gz-h+i*3)}L${GF(gy+w,gz-h+i*3)}`;
    s+=`<path d="M${GF(gy-w,gz-h)}L${GF(gy+w,gz-h)}L${GF(gy+w,gz+h)}L${GF(gy-w,gz+h)}Z" fill="${dk?'#2c2f33':'#f4f1ea'}" stroke="#555" stroke-width=".5"/><path d="${sl}" stroke="#666" stroke-width=".5"/>`
      +arr3([G(gy-5,gz-1,12),G(gy-5,gz-1,2)],ATC.exhaust,1.1)+arr3([G(gy+5,gz-1,12),G(gy+5,gz-1,2)],ATC.exhaust,1.1)}
  if(v.soffit&&(v.ridge||v.turbine||v.box||v.power||v.gable)&&!clip){const g=t=>{const y=yA+(yR-yA)*t;return G(y,roofZ(y)-3.5,1)},h2=t=>{const y=yB-(yB-yR)*t;return G(y,roofZ(y)-3.5,1)};
    s+=`<g opacity=".7">${arr3([g(0.25),g(0.6),g(0.9)],ATC.intake,0.8,'2 1.6')}${arr3([h2(0.25),h2(0.6),h2(0.9)],ATC.intake,0.8,'2 1.6')}</g>`}
  if(LOD){const L2=(y,z,t,anc='middle',col)=>lab(W(y,z,1),t,`text-anchor="${anc}" style="font-size:5px;font-weight:600${col?';fill:'+col:''}"`);
    if(v.soffit&&inU(EA[0]))s+=L2(EA[0]+2,EA[1]-7,'soffit vents','middle',ATC.intake);
    if(v.ridge&&inU(yR))s+=L2(yR+5,H+16,'ridge vent','start',ATC.exhaust);
    if(v.turbine&&inU(onRoof(0.3)[0])){const [y,z]=onRoof(0.3);s+=L2(y,z+19,'turbine','middle',ATC.exhaust)}
    if(v.box&&inU(onRoof(0.52)[0])){const [y,z]=onRoof(0.52);s+=L2(y,z+16,'box vent','middle',ATC.exhaust)}
    if(v.power&&inU(onRoof(0.72)[0])){const [y,z]=onRoof(0.72);s+=L2(y,z+18,'power fan','middle',ATC.exhaust)}
    if(v.gable&&H>26&&inU(yR))s+=L2(yR,H-23,'gable vent','middle',ATC.exhaust);
    if(closed)s+=L2(yR,H*0.42,(a.foam==='open'?'open':'closed')+'-cell spray foam');
    else if(a.rb!=='none'){const y=yA+(yR-yA)*0.55;s+=L2(y,roofZ(y)-8,'radiant barrier')}
    s+=L2(yR,Math.max(5,H*(v.gable?0.3:0.45)),`about ${pk?(f2=>Math.floor(f2)+(f2%1?'½':''))(Math.round(pk/6)/2):(HEADRM[a.head]||HEADRM.avg).ft} ft at the peak`)}
  return s}
/* an arrow through 3D points already projected */
function arr3(pts,col,w=1.2,dash=''){const F=p=>p[0].toFixed(1)+' '+p[1].toFixed(1),a=pts[pts.length-1],b=pts[pts.length-2],an=Math.atan2(a[1]-b[1],a[0]-b[0]),h=2.6+w;
  return `<path d="M${pts.map(F).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/><path d="M${F([a[0]-h*Math.cos(an-0.5),a[1]-h*Math.sin(an-0.5)])}L${F(a)}L${F([a[0]-h*Math.cos(an+0.5),a[1]-h*Math.sin(an+0.5)])}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`}
/* the roof peak running the length of the attic, faint, so you can see how much room the ducts have under it */
function atticRidge(xR,y0,y1,H,z0){const a=P(xR,y0,z0+H),b=P(xR,y1,z0+H);return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`}

