/* a galvanized wye for flex: the trunk's collar, a swaged round body, and two legs 30° either side of the trunk's line, a beaded collar on
   each opening. W: where the legs split, dir: the way the air goes, sg: which side branch A is on. Returns the metal as painter's pieces
   [depth, svg, which: T | A | B | hub] and each collar's base and axis (pointing out of the fitting) */
function wyeFit(W,dir,rT,rA,rB,sg){const rot=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a),0],dA=rot(dir,0.52*sg),dB=rot(dir,-0.52*sg),bk=[-dir[0],-dir[1],0];
  const rM=Math.max(rT,rA,rB),Lb=rM*1.2+1.5,CL=3,pcs=[],inS=vadd(W,bk,Lb),aS=vadd(W,dA,Lb),bS=vadd(W,dB,Lb);
  [[inS,rT,'T'],[aS,rA,'A'],[bS,rB,'B']].forEach(([e,r,k])=>pcs.push([vdep(vmid(W,e)),isoCyl(W,e,r+0.22,'galvT',{noFace:1}),k]));
  pcs.push([vdep(W)+0.01,isoBall(W,rT+0.25,'galvT'),'hub']);
  [[inS,bk,rT,'T'],[aS,dA,rA,'A'],[bS,dB,rB,'B']].forEach(([b0,ax,r,k])=>{const tip=vadd(b0,ax,CL);pcs.push([vdep(vmid(b0,tip)),isoCyl(b0,tip,r,'galvT',{noFace:1})+isoCyl(vadd(b0,ax,1.4),vadd(b0,ax,1.75),r+0.18,'galvT',{noFace:1}),k])});
  return {pcs,inS,bk,aS,dA,bS,dB,Lb,CL,rM}}
/* one supply run off the plenum: its collar and flex to its ceiling box; or, with a wye, a trunk to the wye and a branch off each leg to its
   own box. Wyes in Houston aren't wrapped separately: each duct's insulation and jacket are pulled up over the wye until they meet and are
   zip-tied to it. The wye hangs about 15" off the attic floor on its own strap (on the floor if the trunk is). Its default spot is halfway to
   where the run's box was; branch A keeps that box, branch B gets one swung off to the side away from the equipment; all three drag.
   o: {fz: attic floor z (null: none), bz: z of the ceiling boxes, rise, ctr: [x,y] center of the equipment, damp: draw the collar damper} */
function supplyRun(t,c,ax,B,o){const id=t.id,wy=(S.bWye||{})[id],X=(k,b,more)=>({...(o.fz==null?{}:{floor:o.fz,boot:b}),cond:ductCond(k),sel:buildSel==='run:'+k,lk:k,...more});
  const sunk=o.ez!=null&&o.ez>o.bz+6,ez=sunk?o.ez:o.bz+6,bury=k=>{const L=bDrawSVG.len||{};if(sunk&&L[k]!=null)L[k]+=ez-o.bz-6},
    endL=sunk?0:2.5,endO=sunk?0.3:0.4,sink=k=>sunk&&ductCond(k).c!=='off'?{sink1:2}:{},rim=(k,Bx,size)=>sunk&&ductCond(k).c!=='off'?nearRim(Bx[0],Bx[1],flexOD(size)/2,ez,o.atr):'';
  const jk=k=>{const d=ductCond(k),bare=d.w==='bare',offB=o.fz!=null&&d.c==='off';return {bare,end:!sunk&&!offB?{cover1:0.01}:{}}};
  if(!wy){const J=jk(id),svg=`<g data-run="${id}">`+collarRun(c,ax,t.size/2,flexRun(c,ax,4.5,1.8,[B[0],B[1],ez],[0,0,1],endL,endO,o.rise,t.size,'','sup',id,X(id,[B[0],B[1],o.bz],{...sink(id),...J.end,...(J.bare?{bare0:true}:{cover0:0.01})})),o.damp,J.bare?0:flexOD(t.size)/2)+rim(id,B,t.size)+'</g>';bury(id);
    bDrawSVG.runInfo[id]={bb:bbOf(svg+isoBox(B[0]-8,B[1]-8,o.bz,16,16,8)),tip:P(B[0],B[1],o.bz+8),foot:P(B[0]+8,B[1]+8,o.bz)};
    return {svg,boots:[{b:B,id,dia:t.size}]}}
  const n=id.slice(1),sA=wy.a,sB=wy.b,rT=t.size/2,cT=ductCond(id),cov=cT.w!=='bare',tip=vadd(c,ax,6.5),pos=S.bPos||{};
  const BA=pos[id+'a']?[pos[id+'a'][0],pos[id+'a'][1],B[2]]:B;
  let W=pos['w'+n]?pos['w'+n].slice(0,2):[tip[0]+(BA[0]-tip[0])*0.5,tip[1]+(BA[1]-tip[1])*0.5];
  const rM=Math.max(rT,sA/2,sB/2),zW=o.fz==null?tip[2]:cT.h==='floor'?o.fz+rM+0.4:o.fz+15+rM;W=[W[0],W[1],zW];
  let BB;if(pos[id+'b'])BB=[pos[id+'b'][0],pos[id+'b'][1],B[2]];else{let ux=BA[0]-W[0],uy=BA[1]-W[1];const l=Math.hypot(ux,uy)||1,L=Math.max(36,l);ux/=l;uy/=l;
    const out=(q,r)=>r?Math.max(r[0]-q[0],q[0]-r[2],r[1]-q[1],q[1]-r[3]):99,oth=(o.others||[]).concat([BA]);let best=-1e9;
    for(const sg of [1,-1])for(const a of [0.85,1.1,1.35,1.6])for(const kL of [1,1.3]){const cs=Math.cos(sg*a),sn=Math.sin(sg*a),q=[W[0]+(ux*cs-uy*sn)*L*kL,W[1]+(ux*sn+uy*cs)*L*kL,B[2]];
      const sc=Math.min(70,...oth.map(b=>Math.hypot(q[0]-b[0],q[1]-b[1])))+0.6*Math.min(30,Math.max(0,out(q,o.keep)))-(out(q,o.deck)>-10?80:0)-Math.abs(a-1.1)*4-(kL-1)*10;if(sc>best){best=sc;BB=q}}}
  let dW=[(BA[0]+BB[0])/2-W[0],(BA[1]+BB[1])/2-W[1],0];{const l=Math.hypot(dW[0],dW[1]);if(l>2)dW=[dW[0]/l,dW[1]/l,0];else{const v=vdir(tip,W),h=Math.hypot(v[0],v[1])||1;dW=[v[0]/h,v[1]/h,0]}}
  const sg=(dW[0]*(BA[1]-W[1])-dW[1]*(BA[0]-W[0]))>=0?1:-1,wf=wyeFit(W,dW,rT,sA/2,sB/2,sg);
  // the trunk, its jacket pulled on over the wye's inlet leg (not when it's come off the wye, or the jackets have slid back)
  const offT=cT.c==='off'&&o.fz!=null,coverT=cov&&!offT;
  const trunk=collarRun(c,ax,rT,flexRun(c,ax,4.5,1.8,wf.inS,wf.bk,wf.CL,0.5,o.rise,t.size,'','sup','w'+n,X(id,[W[0],W[1],o.fz],{half:wf.Lb+wf.CL,cover1:coverT?wf.Lb:0,bare1:!cov,...(cov?{cover0:0.01}:{bare0:true})})),o.damp,cov?flexOD(t.size)/2:0);
  const br=(k,S0,ax0,size,Bx)=>flexRun(S0,ax0,wf.CL,0.5,[Bx[0],Bx[1],ez],[0,0,1],endL,endO,12,size,'','sup',k,X(k,[Bx[0],Bx[1],o.bz],{cover0:cov?wf.Lb:0,bare0:!cov,...sink(k),...jk(k).end}))+rim(k,Bx,size);
  const gA=br(id+'a',wf.aS,wf.dA,sA,BA),gB=br(id+'b',wf.bS,wf.dB,sB,BB);bury(id+'a');bury(id+'b');
  // the bare metal where nothing covers it: all of it with the jackets slid back, the inlet leg when the trunk has come off. Bare metal in a
  // humid attic sweats, so it drips
  let metal='',drops='';if(!cov||offT){const pc=cov?wf.pcs.filter(q=>q[2]==='T'||q[2]==='hub'):wf.pcs;metal=pc.slice().sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('')}
  if(!cov&&!DUCTOK){const f=v=>v.toFixed(2),dr=(p,k)=>{const [x,y]=P(...p);return `<path d="M${f(x)} ${f(y)}c${f(.45*k)} ${f(.6*k)} ${f(.62*k)} ${f(.9*k)} ${f(.62*k)} ${f(1.15*k)}a${f(.62*k)} ${f(.62*k)} 0 0 1-${f(1.24*k)} 0c0-${f(.25*k)} ${f(.17*k)}-${f(.55*k)} ${f(.62*k)}-${f(1.15*k)}z" fill="#58a8e8" stroke="#1d5f99" stroke-opacity=".55" stroke-width=".08"/><path d="M${f(x-.2*k)} ${f(y+.72*k)}l.01 .32" stroke="#fff" stroke-opacity=".85" stroke-width="${f(.15*k)}" stroke-linecap="round"/>`};
    drops=dr(vadd(W,[0,0,1],-wf.rM-0.4),0.95)+dr(vadd(vadd(wf.aS,wf.dA,-1),[0,0,1],-sA/2-0.35),0.8)+dr(vadd(vadd(wf.bS,wf.dB,-1.6),[0,0,1],-sB/2-0.35),0.75)+dr(vadd(W,[0,0,1],-wf.rM-3.4),0.85)}
  // its own strap, around the wye where the jackets meet
  const xs=[],st=o.fz!=null&&cT.h!=='floor'?strapParts(W,dW,cov?flexOD(t.size)/2+0.1:rT+0.35,zW+wf.rM+11,cT.h==='sag',xs):null;
  const ch=[[vdep(wf.inS)-0.01,`<g data-run="${id}">${trunk}</g>`],[vdep(wf.aS),`<g data-run="${id}a">${gA}</g>`],[vdep(wf.bS),`<g data-run="${id}b">${gB}</g>`]];
  if(metal||drops)ch.push([vdep(W)+(cov?-1:0),`<g data-run="${id}" data-boot="w${n}">${metal}${drops}</g>`]);
  ch.sort((a,b)=>a[0]-b[0]);
  const svg=(st?`<g data-run="${id}" data-boot="w${n}">${st.back}</g>`:'')+ch.map(q=>q[1]).join('')+(st?`<g data-run="${id}" data-boot="w${n}">${st.front}</g>`:'');
  bDrawSVG.runInfo[id]={bb:bbOf(`<g>${trunk}</g>`+metal+(st?st.back+st.front:'')),tip:P(...W),foot:P(W[0],W[1],zW-wf.rM-3)};
  bDrawSVG.runInfo[id+'a']={bb:bbOf(gA+isoBox(BA[0]-8,BA[1]-8,o.bz,16,16,8)),tip:P(BA[0],BA[1],o.bz+8),foot:P(BA[0]+8,BA[1]+8,o.bz)};
  bDrawSVG.runInfo[id+'b']={bb:bbOf(gB+isoBox(BB[0]-8,BB[1]-8,o.bz,16,16,8)),tip:P(BB[0],BB[1],o.bz+8),foot:P(BB[0]+8,BB[1]+8,o.bz)};
  return {svg,boots:[{b:BA,id:id+'a',dia:sA},{b:BB,id:id+'b',dia:sB}],wye:{id:'w'+n,pos:[W[0],W[1]],z:zW}}}
