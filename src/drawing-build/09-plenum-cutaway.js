/* (v155) the cut in the supply plenum: an inspection opening in a face of it you can see, and the inside through it as the eye meets it.
   G: the box as drawn {x0,y0,z0,L,D,H}, its layout (horiz, right, down), its collars (T: face, pos, size) and, standing up, where the near
   and far sides' collars line up (nu, fu). The view runs down and back along (-1,-1,-1), so through any opening the eye lands on the far
   wall, the floor or the left end (between them they tile the inside), whichever it meets first; the opening's left and bottom edges show
   the board's thickness (foil, fiberglass, the black mat inside). The cut goes on the near side first, then the end you can see, then the
   top: the biggest patch clear of the collars (1" past their jackets), 0.8" in past the board, nearest where the growth is (the coil end first). Outside, it
   shows sweating and a seam's tape coming loose. Returns {svg, tags (looking inside: what's where), bb: the box on screen, win: the cut
   (or null), face, spots: where each marked thing shows (out: on the outside, where the cut can't show it), and for the view: wbb (the cut
   on screen), fpts (the outside spots), xa and tagc (where the names end, and the longest)} */
const PCUT_C=dk=>dk?{back:'#2a2f35',floor:'#343a41',left:'#24292f',core:'#a68d4c',coreL:'#7f6b37',foil:'#a7aeb5',mat:'#121518',coil:'#3f4851',fin:'#5f6a75',flange:'#2b3138',
    fuzz:'#b7c19f',halo:'#98a382',spot:'#3e4b27',spotD:'#273115',speck:'#dde2cf',dust:'#8e877b',dustD:'#6d675d',water:'#5b7890',waterL:'#a9c2d6',stain:'#0e0c0a',drop:'#8db5d4',tape:'#c4c9ce',ring:'#7d868f',hole:'#0b0d0f'}
  :{back:'#3c4147',floor:'#4a5056',left:'#33383e',core:'#dcbf6c',coreL:'#a98a3c',foil:'#f5f7f9',mat:'#1d2125',coil:'#58626d',fin:'#85909c',flange:'#3e464e',
    fuzz:'#cdd5b8',halo:'#aeb998',spot:'#4d5c31',spotD:'#2e3a1c',speck:'#f1f4ea',dust:'#a69d8e',dustD:'#867e71',water:'#5f7f99',waterL:'#cfe1ee',stain:'#17130f',drop:'#7aa6cb',tape:'#eceff2',ring:'#98a1a9',hole:'#0d0f11'};
const pcRnd=k=>{const s=Math.sin(k*12.9898+78.233)*43758.5453;return s-Math.floor(s)};
// the clear patch on one face: F {U,V: its span, cols: [[u,v,r]] the collars' circles grown by the clearance, al(u,v): 0 at the coil, 1 at the end cap, pref}
function pcutFit(F,tgt,minS){const st=0.5,[ua,ub]=F.U,[va,vb]=F.V;if(ub-ua<minS||vb-va<minS)return null;const span=ub-ua,maxW=span>20?span*0.68:span;let best=null;
  for(let a=va;a<=vb-minS+1e-6;a+=st)for(let b=vb;b>=a+minS-1e-6;b-=st){
    const bl=F.cols.filter(c=>c[1]+c[2]>a&&c[1]-c[2]<b).map(c=>[c[0]-c[2],c[0]+c[2]]).sort((x,y)=>x[0]-y[0]);let s=ua;const gaps=[];
    for(const [x,y] of bl){if(x>s)gaps.push([s,Math.min(x,ub)]);s=Math.max(s,y);if(s>=ub)break}if(s<ub)gaps.push([s,ub]);
    for(const [g0,g1] of gaps){const gw=g1-g0;if(gw<minS)continue;const w=Math.min(gw,maxW),h=b-a;
      for(const u0 of gw>w+0.01?[g0,(g0+g1-w)/2,g1-w]:[g0]){const u1=u0+w,al=F.al((u0+u1)/2,(a+b)/2),ar=Math.min(w*h,190),asp=Math.max(w/h,h/w);
        const px=1-Math.abs(al-tgt),sc=ar*F.pref*(0.35+1.3*px*px)*(asp>2.6?0.6:1);if(!best||sc>best.sc+1e-9)best={u0,u1,v0:a,v1:b,sc}}}}
  return best}
function plenCut(G){const {x0,y0,z0,L,D,H,horiz,right,down,LOD}=G,T=G.T||[],sc=ISO.sc,f2=v=>v.toFixed(2),Pq=p=>P(p[0],p[1],p[2]),pt=p=>{const q=Pq(p);return f2(q[0])+' '+f2(q[1])},poly=a=>'M'+a.map(pt).join('L')+'Z';
  const cn=[[x0,y0,z0],[x0+L,y0,z0],[x0+L,y0+D,z0],[x0,y0+D,z0],[x0,y0,z0+H],[x0+L,y0,z0+H],[x0+L,y0+D,z0+H],[x0,y0+D,z0+H]].map(Pq);
  const bb=[Math.min(...cn.map(q=>q[0])),Math.min(...cn.map(q=>q[1])),Math.max(...cn.map(q=>q[0])),Math.max(...cn.map(q=>q[1]))],out={svg:'',tags:'',bb,G,win:null,face:'',spots:[]};
  const q=pqOf(),ins=q.filter(k=>PQ_IN.includes(k)),look=plookOn(),at=patOf(),amt=pamtOf(),C=PCUT_C(isDarkUI());
  const fp=plenFit(),th=fp.p&&fp.p[4]==='R8'?2.2:1.5,m=th+0.8,R=t=>flexOD(t.size)/2+1;
  const alH=u=>Math.max(0,Math.min(1,right?(x0+L-u)/L:(u-x0)/L)),alV=v=>Math.max(0,Math.min(1,down?(z0+H-v)/H:(v-z0)/H));
  const FM={near:(u,v,d=0)=>[u,y0+D-d,v],side:(u,v,d=0)=>[x0+L-d,u,v],top:(u,v,d=0)=>[u,v,z0+H-d]};
  // ---- where the cut goes (worked out always: whether it can go anywhere decides whether you can look inside)
  let win=null;{const tgt=q.includes('growth')?(at.includes('coil')||!at.length?0.1:at.includes('end')?0.9:0.5):q.includes('wet')?0.2:0.45,faces=[],cl=f=>T.filter(t=>t.face===f);
    if(horiz){faces.push({f:'near',U:[x0+m,x0+L-m],V:[z0+m,z0+H-m],cols:cl('near').map(t=>[x0+L*t.pos,z0+H/2,R(t)]),al:u=>alH(u),pref:1.25});
      if(!right)faces.push({f:'side',U:[y0+m,y0+D-m],V:[z0+m,z0+H-m],cols:cl('end').map(t=>[y0+D/2,z0+H/2,R(t)]),al:()=>1,pref:1});
      faces.push({f:'top',U:[x0+m,x0+L-m],V:[y0+m,y0+D-m],cols:cl('top').map(t=>[x0+L*t.pos,y0+D/2,R(t)]),al:u=>alH(u),pref:0.8})}
    else{const up=t=>z0+H*(down?1-t.pos:t.pos);faces.push({f:'near',U:[x0+m,x0+L-m],V:[z0+m,z0+H-m],cols:cl('near').map(t=>[G.nu==null?x0+L/2:G.nu,up(t),R(t)]),al:(u,v)=>alV(v),pref:1.25});
      faces.push({f:'side',U:[y0+m,y0+D-m],V:[z0+m,z0+H-m],cols:cl('end').map(t=>[y0+D/2,up(t),R(t)]),al:(u,v)=>alV(v),pref:1});
      if(!down)faces.push({f:'top',U:[x0+m,x0+L-m],V:[y0+m,y0+D-m],cols:cl('top').map(t=>[x0+L*t.pos,y0+D/2,R(t)]),al:()=>1,pref:0.75})}
    for(const F of faces){const w=pcutFit(F,tgt,4);if(w&&(!win||w.sc>win.sc))win={...w,f:F.f}}}
  if(win){out.win=[win.u0,win.u1,win.v0,win.v1];out.face=win.f}
  // ---- outside: sweating (beads all over what you can see of it, drips off the bottom), a seam's tape peeling off along the top
  let outer='';
  if(q.includes('sweat')){let d='';const bead=(f,U,V,n,sd)=>{for(let i=0;i<n;i++){const u=U[0]+(U[1]-U[0])*pcRnd(sd+i*3.7),v=V[0]+(V[1]-V[0])*pcRnd(sd+i*5.3+1);
      if(win&&(ins.length||look)&&f===win.f&&u>win.u0-0.7&&u<win.u1+0.7&&v>win.v0-0.7&&v<win.v1+0.7)continue;const p=Pq(FM[f](u,v,-0.05)),rx=(0.24+0.17*pcRnd(sd+i*1.3))*sc;
      d+=`<ellipse cx="${f2(p[0])}" cy="${f2(p[1])}" rx="${f2(rx)}" ry="${f2(rx*1.22)}" fill="${C.drop}" fill-opacity=".62"/><circle cx="${f2(p[0]-rx*0.34)}" cy="${f2(p[1]-rx*0.42)}" r="${f2(rx*0.3)}" fill="#fff" fill-opacity=".8"/>`}};
    const nB=LOD?1:0.45;bead('near',[x0+0.8,x0+L-0.8],[z0+0.8,z0+H-0.8],Math.round(L*H/9*nB),500);if(horiz?!right:true)bead('side',[y0+0.8,y0+D-0.8],[z0+0.8,z0+H-0.8],Math.round(D*H/10*nB),700);
    if(horiz||!down)bead('top',[x0+0.8,x0+L-0.8],[y0+0.8,y0+D-0.8],Math.round(L*D/14*nB),900);
    for(let i=0;i<5;i++){const u=x0+L*(0.12+0.76*pcRnd(600+i)),a=Pq(FM.near(u,z0+0.15)),hh=sc*(0.7+0.7*pcRnd(610+i)),w=0.22*sc;
      d+=`<path d="M${f2(a[0]-w)} ${f2(a[1])}Q${f2(a[0]-w)} ${f2(a[1]+hh*0.7)} ${f2(a[0])} ${f2(a[1]+hh)}Q${f2(a[0]+w)} ${f2(a[1]+hh*0.7)} ${f2(a[0]+w)} ${f2(a[1])}Z" fill="${C.drop}" fill-opacity=".75"/>`}
    outer+=`<g class="psweat">${d}</g>`}
  if(q.includes('seams')){const ua=x0+L*0.58,ub=x0+L*0.84,zt=z0+H,N=FM.near;
    outer+=`<g class="pseam"><path d="M${pt(N(ua,zt-1.1))}L${pt(N(ub,zt-1.1))}L${pt(N(ub,zt))}L${pt(N(ua,zt))}Z" fill="#000" fill-opacity=".22"/><path d="M${pt(N(ua+0.3,zt-0.05))}L${pt(N(ub-0.3,zt-0.05))}" stroke="#000" stroke-opacity=".55" stroke-width="${f2(0.22*sc)}"/>`
      +`<path d="M${pt(N(ua,zt))}C${pt(N(ua+0.2,zt-1.4,-0.6))} ${pt(N(ua+0.5,zt-2.6,-1.9))} ${pt(N(ua+0.9,zt-3.1,-2.6))}L${pt(N(ub-0.6,zt-2.8,-2.4))}C${pt(N(ub-0.4,zt-2.3,-1.7))} ${pt(N(ub-0.2,zt-1.2,-0.5))} ${pt(N(ub,zt))}Z" fill="${C.tape}" stroke="#000" stroke-opacity=".28" stroke-width="${f2(0.1*sc)}"/>`
      +`<path d="M${pt(N(ua+0.9,zt-3.1,-2.6))}L${pt(N(ub-0.6,zt-2.8,-2.4))}" stroke="#fff" stroke-opacity=".7" stroke-width="${f2(0.14*sc)}"/></g>`}
  if(!win||!(ins.length||look)){out.svg=outer;return out}
  const F=FM[win.f],{u0,u1,v0,v1}=win,Wo=[F(u0,v0),F(u1,v0),F(u1,v1),F(u0,v1)],Wi=[F(u0,v0,th),F(u1,v0,th),F(u1,v1,th),F(u0,v1,th)],Wos=Wo.map(Pq),Wis=Wi.map(Pq);
  const inPoly=(Q,p,mg)=>{const c=[Q.reduce((a,v)=>a+v[0],0)/Q.length,Q.reduce((a,v)=>a+v[1],0)/Q.length];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],ex=b[0]-a[0],ey=b[1]-a[1],l=Math.hypot(ex,ey)||1,cc=(ex*(c[1]-a[1])-ey*(c[0]-a[0]))/l,cp=(ex*(p[1]-a[1])-ey*(p[0]-a[0]))/l;if(cc*cp<=0||Math.abs(cp)<mg)return false}return true};
  const seen=(p,mg=0.35*sc)=>inPoly(Wos,p,mg)&&inPoly(Wis,p,mg);out.wbb=[Math.min(...Wos.map(q=>q[0])),Math.min(...Wos.map(q=>q[1])),Math.max(...Wos.map(q=>q[0])),Math.max(...Wos.map(q=>q[1]))];
  // ---- the inside: its three far faces (in past the board), and what each one is
  const xi0=x0+th,xi1=x0+L-th,yi0=y0+th,yi1=y0+D-th,zi0=z0+th,zi1=z0+H-th;
  const SF={back:{o:[xi0,yi0,zi0],e1:[1,0,0],e2:[0,0,1],w:xi1-xi0,h:zi1-zi0},floor:{o:[xi0,yi0,zi0],e1:[1,0,0],e2:[0,1,0],w:xi1-xi0,h:yi1-yi0},left:{o:[xi0,yi0,zi0],e1:[0,1,0],e2:[0,0,1],w:yi1-yi0,h:zi1-zi0}};
  const at3=(k,s,t)=>{const f=SF[k];return [f.o[0]+f.e1[0]*s*f.w+f.e2[0]*t*f.h,f.o[1]+f.e1[1]*s*f.w+f.e2[1]*t*f.h,f.o[2]+f.e1[2]*s*f.w+f.e2[2]*t*f.h]},at3s=k=>[at3(k,0,0),at3(k,1,0),at3(k,1,1),at3(k,0,1)];
  const coilS=horiz?(right?'':'left'):(down?'':'floor'),endS=horiz?(right?'left':''):(down?'floor':''),wallOf=k=>k!==coilS&&!(k==='floor'&&!horiz),al3=p=>horiz?alH(p[0]):alV(p[2]);
  const cid='cg'+(_cg++),gid='cg'+(_cg++);
  let s=`<path d="${poly(at3s('back'))}" fill="${C.back}"/><path d="${poly(at3s('floor'))}" fill="${C.floor}"/><path d="${poly(at3s('left'))}" fill="${C.left}"/>`;
  // the coil, where the plenum's built onto it: its fins from the leaving side, inside the cabinet's flange
  if(coilS){const k=coilS,f=SF[k],gs=LOD?0.55:1.4;let fins='';for(let a=0.8;a<=f.w-0.8;a+=gs)fins+='M'+pt(at3(k,a/f.w,0.07))+'L'+pt(at3(k,a/f.w,0.93));
    s+=`<path d="${poly([at3(k,0.03,0.03),at3(k,0.97,0.03),at3(k,0.97,0.97),at3(k,0.03,0.97)])}" fill="${C.coil}"/><path d="${fins}" stroke="${C.fin}" stroke-width="${f2(0.16*sc)}" stroke-opacity=".85" fill="none"/>`
      +`<path d="${poly(at3s(k))}" fill="none" stroke="${C.flange}" stroke-width="${f2(0.9*sc)}"/>`}
  // collars you can see from inside: the far side's, and the end cap's when it's the end you see
  const holes=[];
  T.forEach(t=>{const r=t.size/2;if(t.face==='far')holes.push({k:'back',c:horiz?[x0+L*t.pos,yi0,z0+H/2]:[G.fu==null?x0+L/2:G.fu,yi0,z0+H*(down?1-t.pos:t.pos)],r});
    else if(t.face==='end'&&horiz&&endS==='left')holes.push({k:'left',c:[xi0,y0+D/2,z0+H/2],r});else if(t.face==='top'&&down&&endS==='floor')holes.push({k:'floor',c:[x0+L*t.pos,y0+D/2,zi0],r})});
  const ring=(h,rr,n=26)=>{const f=SF[h.k],a=[];for(let i=0;i<n;i++){const t=i/n*6.2832;a.push([h.c[0]+(f.e1[0]*Math.cos(t)+f.e2[0]*Math.sin(t))*rr,h.c[1]+(f.e1[1]*Math.cos(t)+f.e2[1]*Math.sin(t))*rr,h.c[2]+(f.e1[2]*Math.cos(t)+f.e2[2]*Math.sin(t))*rr])}return poly(a)};
  holes.forEach(h=>{s+=`<path d="${ring(h,h.r+0.35)}" fill="${C.ring}" fill-opacity=".9"/><path d="${ring(h,h.r)}" fill="${C.hole}"/>`});
  // the light falls off into it, darker up under the top of the cut
  const ga=Pq(F((u0+u1)/2,v1)),gb=Pq(F((u0+u1)/2,v1-(v1-v0)*0.55)),defs=`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f2(ga[0])}" y1="${f2(ga[1])}" x2="${f2(gb[0])}" y2="${f2(gb[1])}"><stop offset="0" stop-color="#000" stop-opacity=".46"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  // ---- what he marked, where it shows: places on the inside you can see, sampled over each face
  const cand=[];['back','floor','left'].forEach((k,ki)=>{if(k===coilS)return;for(let i=0;i<14;i++)for(let j=0;j<11;j++){const sx=(i+0.2+0.6*pcRnd(ki*97+i*13+j))/14,ty=(j+0.2+0.6*pcRnd(ki*61+j*17+i*3))/11,p3=at3(k,sx,ty),p=Pq(p3);if(seen(p))cand.push({k,s:sx,t:ty,p3,p,al:al3(p3),z:p3[2]})}});
  const nOf={light:3,mod:5,heavy:8}[amt]||5,rOf=i=>{const r=({light:[0.75,1.15],mod:[1.05,1.85],heavy:[1.5,2.7]}[amt]||[1.05,1.85]);return r[0]+(r[1]-r[0])*pcRnd(i*7.3+1.1)};
  const pick=(list,n,key,dmin)=>{const L2=list.slice().sort((a,b)=>key(a)-key(b)),o=[];for(const c of L2){if(o.length>=n)break;if(o.some(d=>Math.hypot(d.p[0]-c.p[0],d.p[1]-c.p[1])<dmin))continue;o.push(c)}return o};
  const dmin=sc*({light:2.8,mod:2.4,heavy:1.7}[amt]||2.4),add3=(c,e1,e2,a,b)=>[c[0]+e1[0]*a+e2[0]*b,c[1]+e1[1]*a+e2[1]*b,c[2]+e1[2]*a+e2[2]*b];
  const blob=(c,e1,e2,r,sd,n=9)=>{const ps=[];for(let i=0;i<n;i++){const a=i/n*6.2832+pcRnd(sd+i)*0.55,k=r*(0.66+0.52*pcRnd(sd*3.1+i*1.7));ps.push(Pq(add3(c,e1,e2,Math.cos(a)*k,Math.sin(a)*k)))}
    let d='M'+f2((ps[n-1][0]+ps[0][0])/2)+' '+f2((ps[n-1][1]+ps[0][1])/2);for(let i=0;i<n;i++){const a=ps[i],b=ps[(i+1)%n];d+='Q'+f2(a[0])+' '+f2(a[1])+' '+f2((a[0]+b[0])/2)+' '+f2((a[1]+b[1])/2)}return d+'Z'};
  // a colony: a soft fuzzy halo, the body, darker spots in it, specks of it around the edge
  const colony=(c,e1,e2,r,sd)=>{let g=`<path d="${blob(c,e1,e2,r*1.45,sd+7)}" fill="${C.halo}" fill-opacity=".22"/><path d="${blob(c,e1,e2,r,sd)}" fill="${C.fuzz}" fill-opacity=".82"/><path d="${blob(c,e1,e2,r*0.62,sd+5)}" fill="${C.spot}" fill-opacity=".55"/>`;
    for(let i=0;i<(LOD?4:2);i++){const a=pcRnd(sd+20+i)*6.2832,k=r*0.45*pcRnd(sd+30+i);g+=`<path d="${blob(add3(c,e1,e2,Math.cos(a)*k,Math.sin(a)*k),e1,e2,r*(0.18+0.16*pcRnd(sd+40+i)),sd+50+i,7)}" fill="${i%2?C.spotD:C.spot}" fill-opacity=".95"/>`}
    if(LOD)for(let i=0;i<6;i++){const a=pcRnd(sd+60+i)*6.2832,k=r*(1.02+0.42*pcRnd(sd+70+i)),p=Pq(add3(c,e1,e2,Math.cos(a)*k,Math.sin(a)*k));g+=`<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(sc*r*(0.07+0.07*pcRnd(sd+80+i)))}" fill="${i%3?C.fuzz:C.speck}" fill-opacity=".85"/>`}
    return g};
  let rim='';const spots=[],onF={back:'',floor:'',left:''},put=(k,svg)=>{onF[k]=(onF[k]||'')+svg};
  if(q.includes('growth')){const locs=at.length?at:['coil'];let seed=11;
    // the opening's own edges: growth on the inside of the board you cut through, peeking round the cut
    const rimOn=locs.some(k=>k==='walls'||k==='top'||k==='all'||k==='collars');
    if(rimOn){const all4=locs.some(k=>k!=='top'&&k!=='collars'),step=amt==='heavy'?1.3:amt==='light'?2.6:1.8,rr=amt==='heavy'?1.05:amt==='light'?0.6:0.82,E=win.f==='near'?[[1,0,0],[0,0,1]]:win.f==='side'?[[0,1,0],[0,0,1]]:[[1,0,0],[0,1,0]];let n=0;
      const fz=(p3,r,sd)=>{rim+=`<path d="${blob(p3,E[0],E[1],r*1.5,sd+3)}" fill="${C.halo}" fill-opacity=".32"/><path d="${blob(p3,E[0],E[1],r,sd)}" fill="${C.fuzz}" fill-opacity=".85"/>`+(LOD?`<path d="${blob(p3,E[0],E[1],r*0.32,sd+9,7)}" fill="${C.spot}" fill-opacity=".9"/>`:'')};
      for(let u=u0+0.9;u<u1-0.4;u+=step*(0.8+0.4*pcRnd(n+3)))fz(F(u,v1-0.45,0.5),rr*(0.75+0.5*pcRnd(n*5+1)),200+(n++)*11);
      if(all4){for(let v=v0+0.9;v<v1-0.6;v+=step*(0.8+0.4*pcRnd(n+5)))fz(F(u1-0.45,v,0.5),rr*(0.75+0.5*pcRnd(n*5+2)),200+(n++)*11);
        for(let v=v0+0.9;v<v1-0.6;v+=step*1.15*(0.8+0.4*pcRnd(n+7)))fz(F(u0,v,th),rr*0.7*(0.75+0.5*pcRnd(n*5+3)),200+(n++)*11);
        for(let u=u0+0.9;u<u1-0.4;u+=step*1.15*(0.8+0.4*pcRnd(n+9)))fz(F(u,v0,th),rr*0.7*(0.75+0.5*pcRnd(n*5+4)),200+(n++)*11)}}
    // each place he marked, on the inside faces you can see there; when none of that place shows through the cut, as close to it as it can
    const near=(c,hs)=>Math.min(...hs.map(h=>Math.hypot(h[0]-c.p[0],h[1]-c.p[1]))),topXs=horiz?T.filter(t=>t.face==='top').map(t=>x0+L*t.pos):[];
    const shows={coil:()=>cand.some(c=>c.al<0.34)||!!coilS&&seen(Pq(at3(coilS,0.5,0.15)),0)||!!coilS&&seen(Pq(at3(coilS,0.15,0.5)),0),end:()=>cand.some(c=>c.al>0.7||c.k===endS),bottom:()=>cand.some(c=>c.k==='floor'),
      top:()=>cand.some(c=>wallOf(c.k)&&c.k!=='floor'&&c.t>0.58),walls:()=>cand.some(c=>wallOf(c.k)&&c.k!=='floor'),collars:()=>holes.length>0||rimOn,all:()=>true};
    // on the outside: over the place, on the near side (the top for up top)
    const outAt=k=>{const N=FM.near,mid=z0+H/2;if(horiz){const xc=right?x0+L-4:x0+4,xe=right?x0+4:x0+L-4;return k==='coil'?N(xc,mid,-0.1):k==='end'?N(xe,mid,-0.1):k==='bottom'?N(x0+L/2,z0+2,-0.1):k==='top'?FM.top(x0+L/2,y0+D/2,-0.1):N(x0+L/2,mid,-0.1)}
      const zc=down?z0+H-4:z0+4,ze=down?z0+4:z0+H-4;return k==='coil'?N(x0+L/2,zc,-0.1):k==='end'?N(x0+L/2,ze,-0.1):N(x0+L/2,mid,-0.1)};
    locs.forEach((k,li)=>{let pool=cand,key=c=>pcRnd(c.s*31+c.t*17+li),n=nOf*(k==='all'?2:1);
      if(shows[k]&&!shows[k]()){spots.push({k,p3:outAt(k),out:1});seed+=17;return}
      if(k==='coil'){pool=cand.filter(c=>c.al<0.34);key=c=>c.al+0.08*pcRnd(c.s*13+c.t*7);if(!pool.length)pool=cand}
      else if(k==='end'){pool=cand.filter(c=>c.al>0.7||c.k===endS);key=c=>(c.k===endS?-0.5:0)-c.al+0.08*pcRnd(c.s*11+c.t);if(!pool.length)pool=cand}
      else if(k==='bottom'){pool=cand.filter(c=>c.k==='floor');if(!pool.length){pool=cand;key=c=>c.z}}
      else if(k==='top'){pool=cand.filter(c=>wallOf(c.k)&&c.k!=='floor'&&c.t>0.58);key=c=>-c.z+0.5*pcRnd(c.s*9+c.t*3);if(!pool.length){pool=cand;key=c=>-c.z}}
      else if(k==='walls'){pool=cand.filter(c=>wallOf(c.k)&&c.k!=='floor');if(!pool.length)pool=cand}
      else if(k==='collars'){const hs=holes.map(h=>Pq(h.c));if(hs.length){key=c=>near(c,hs);n=Math.max(2,Math.round(n*0.6))}
        else if(topXs.length){pool=cand.filter(c=>c.k==='back'&&c.t>0.55);key=c=>Math.min(...topXs.map(x=>Math.abs(c.p3[0]-x)))-c.t*4;if(!pool.length){pool=cand;key=c=>-c.z}}else n=0}
      const got=pick(pool,n,key,dmin);
      // right after the coil: on the coil's leaving face too, low and round its edges where the plenum meets it (it's wet there)
      if(k==='coil'&&coilS){const cc=[];for(let i=0;i<12;i++)for(let j=0;j<9;j++){const sx=(i+0.5)/12,ty=(j+0.5)/9;if(!(ty<0.3||sx<0.15||sx>0.85))continue;const p3=at3(coilS,sx,ty),p=Pq(p3);if(seen(p))cc.push({k:coilS,s:sx,t:ty,p3,p})}
        pick(cc,amt==='heavy'?5:amt==='light'?2:3,c=>pcRnd(c.s*19+c.t*5+3),dmin*1.1).forEach(c=>got.push(c))}
      if(k==='collars')holes.forEach((h,hi)=>{const f=SF[h.k],nn=amt==='heavy'?7:amt==='light'?3:5;for(let i=0;i<nn;i++){const a=i/nn*6.2832+pcRnd(hi*9+i),rr=h.r+0.9+0.9*pcRnd(hi*5+i*3),c=add3(h.c,f.e1,f.e2,Math.cos(a)*rr,Math.sin(a)*rr),p=Pq(c);if(seen(p))got.push({k:h.k,p3:c,p})}});
      got.forEach((c,i)=>{const f=SF[c.k],r=rOf(seed+i)*(k==='collars'?0.7:1);if(amt==='heavy'&&i%2===0)put(c.k,`<path d="${blob(c.p3,f.e1,f.e2,r*2.6,seed*5+i)}" fill="${C.halo}" fill-opacity=".12"/>`);put(c.k,colony(c.p3,f.e1,f.e2,r,seed*13+i*7))});
      seed+=17;if(got.length)spots.push({k,p3:got[0].p3})});
    if(rimOn&&!spots.some(x=>x.k==='walls'||x.k==='top'||x.k==='all'||x.k==='collars'))spots.push({k:locs.find(k=>k==='walls'||k==='top'||k==='all'||k==='collars'),p3:F((u0+u1)/2,v1-0.6,0.5)})}
  // dust: a film over the floor and the low walls, and clumps of it
  if(q.includes('dust')){const dk=horiz||endS==='floor'?'floor':'back';put(dk,`<path d="${poly(at3s(dk))}" fill="${C.dust}" fill-opacity=".5"/>`);
    ['back','left'].forEach(k=>{if(k===coilS||k===dk)return;put(k,`<path d="${poly([at3(k,0,0),at3(k,1,0),at3(k,1,0.3),at3(k,0,0.3)])}" fill="${C.dust}" fill-opacity=".26"/>`)});
    pick(cand.filter(c=>c.k===dk||c.t<0.25),LOD?16:8,c=>pcRnd(c.s*41+c.t*23),sc*1.2).forEach((c,i)=>{const f=SF[c.k];put(c.k,`<path d="${blob(c.p3,f.e1,f.e2,0.28+0.38*pcRnd(i*3+5),300+i*7,7)}" fill="${C.dustD}" fill-opacity=".85"/>`)});
    const c0=cand.find(c=>c.k===dk)||cand[0];if(c0)spots.push({k:'dust',p3:c0.p3})}
  // water: a puddle on the floor by the coil and the ring it leaves; standing up, it runs down the walls
  if(q.includes('wet')){if(horiz||endS==='floor'){const pool=cand.filter(c=>c.k==='floor'),c=pick(pool.length?pool:cand,1,c=>c.al+0.1*pcRnd(c.s*7),0)[0];
      if(c){const f=SF[c.k];put(c.k,`<path d="${blob(c.p3,f.e1,f.e2,4.4,401,11)}" fill="none" stroke="${C.stain}" stroke-opacity=".45" stroke-width="${f2(0.3*sc)}"/><path d="${blob(c.p3,f.e1,f.e2,3.6,402,11)}" fill="${C.stain}" fill-opacity=".28"/><path d="${blob(c.p3,f.e1,f.e2,2.6,403,11)}" fill="${C.water}" fill-opacity=".82"/>`
        +`<path d="${blob(add3(c.p3,f.e1,f.e2,-0.7,0.5),f.e1,f.e2,0.9,404,7)}" fill="${C.waterL}" fill-opacity=".45"/>`);spots.push({k:'wet',p3:c.p3})}}
    else{['back','left'].filter(k=>k!==coilS).forEach((k,ki)=>{for(let i=0;i<5;i++){const sx=0.12+0.76*pcRnd(i*7+ki*3+1),h=0.22+0.3*pcRnd(i*3+ki+1),a=at3(k,sx,0.02),b=at3(k,sx+0.015,h);put(k,`<path d="M${pt(a)}L${pt(b)}" stroke="${C.stain}" stroke-opacity=".5" stroke-width="${f2((0.45+0.4*pcRnd(i+ki))*sc)}" stroke-linecap="round"/>`)}});
      const c=cand.find(c=>c.t<0.25)||cand[0];if(c)spots.push({k:'wet',p3:c.p3})}}
  // the cut edges: the board's thickness along the two you can see into
  const bandA=[F(u0,v0),F(u0,v1),F(u0,v1,th),F(u0,v0,th)],bandB=[F(u0,v0),F(u1,v0),F(u1,v0,th),F(u0,v0,th)];
  let band=`<path d="${poly(bandA)}" fill="${C.core}"/><path d="${poly(bandA)}" fill="#000" fill-opacity=".14"/><path d="${poly(bandB)}" fill="${C.core}"/>`;
  if(LOD){let fib='';const nA=Math.round((v1-v0)*2.2),nB=Math.round((u1-u0)*2.2);
    for(let i=0;i<nA;i++){const v=v0+(v1-v0)*pcRnd(i*3.3+1),d=th*(0.12+0.76*pcRnd(i*5.1+2)),l=0.5+0.9*pcRnd(i*7.7+3);fib+='M'+pt(F(u0,v,d))+'L'+pt(F(u0,Math.min(v1,v+l),d+0.05))}
    for(let i=0;i<nB;i++){const u=u0+(u1-u0)*pcRnd(i*4.1+5),d=th*(0.12+0.76*pcRnd(i*6.3+6)),l=0.5+0.9*pcRnd(i*8.9+7);fib+='M'+pt(F(u,v0,d))+'L'+pt(F(Math.min(u1,u+l),v0,d+0.05))}
    band+=`<path d="${fib}" fill="none" stroke="${C.coreL}" stroke-width="${f2(0.1*sc)}" stroke-opacity=".55" stroke-linecap="round"/>`}
  band+=`<path d="M${pt(F(u0,v1,th))}L${pt(F(u0,v0,th))}L${pt(F(u1,v0,th))}" fill="none" stroke="${C.mat}" stroke-width="${f2(0.32*sc)}"/>`;
  // (its clip and its shading go with the drawing's own defs: inside the part, the spotlight's hidden original would take the clip with it)
  const fid={};let fdef='';['back','floor','left'].forEach(k=>{if(!onF[k])return;fid[k]='cg'+(_cg++);fdef+=`<clipPath id="${fid[k]}"><path d="${poly(at3s(k))}"/></clipPath>`});
  const GR=bDrawSVG.grad;if(GR)GR.defs.push(defs+fdef+`<clipPath id="${cid}"><path d="${poly(Wo)}"/></clipPath>`);
  const on=['back','floor','left'].map(k=>onF[k]?`<g clip-path="url(#${fid[k]})">${onF[k]}</g>`:'').join('');
  s=(GR?'':`<defs>${defs}${fdef}<clipPath id="${cid}"><path d="${poly(Wo)}"/></clipPath></defs>`)+`<g clip-path="url(#${cid})">`+s+on+`<path d="${poly(Wo)}" fill="url(#${gid})"/>`+band+rim+`</g>`
    +`<path d="${poly(Wo)}" fill="none" stroke="${C.foil}" stroke-width="${f2(0.15*sc)}"/><path d="${poly(Wo)}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="${f2(0.06*sc)}"/>`;
  out.svg=`<g class="pcut" data-pcut="${win.f}">${s}</g>`+outer;out.spots=spots;out.box=[x0,y0,z0,L,D,H];out.fpts=spots.filter(x=>x.out).map(x=>Pq(x.p3));
  // looking inside: what's where, named beside the cut with a line to it (the growth's places, the dust, the water; in our design, that it's clean)
  if(look){const tg=spots.map(x=>[x,Pq(x.p3),!!x.out]).sort((a,b)=>a[1][1]-b[1][1]);let g1=true;tg.forEach(r=>{const x=r[0];r[0]=x.k==='dust'?'dust built up':x.k==='wet'?'water':(g1?'microbial growth · ':'growth · ')+patSay(x.k)+(x.out?' (inside)':'');if(PAT_K.includes(x.k))g1=false});// the first one read says what it is
    if(!tg.length&&cand.length)tg.push([ins.length?'inside':'clean inside',cand[Math.floor(cand.length/2)].p]);
    const W0=out.wbb,gap=2.7*sc,xa=Math.min(W0[0],...tg.map(x=>x[1][0]))-2.4*sc,L4=tg.slice(0,4).sort((a,b)=>a[1][1]-b[1][1]);let yPrev=-1e9;const lead=[],txt=[],cls=ins.length?'lab flaglab attn pctag ckeep':'lab pcok pctag ckeep';
    L4.forEach(([t,p,o],i)=>{const y=Math.max(p[1],yPrev+gap),cl=ins.length?'var(--warn)':'var(--good)';yPrev=y;lead.push(`<path d="M${f2(xa+0.5*sc)} ${f2(y)}L${f2(p[0])} ${f2(p[1])}" fill="none" stroke="${cl}" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linecap="round"${o?' stroke-dasharray="4 3"':''}/>`+(o?`<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(0.55*sc)}" fill="#fff" fill-opacity=".7" stroke="${cl}" stroke-width="2" vector-effect="non-scaling-stroke"/>`:`<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(0.42*sc)}" fill="${cl}" stroke="#fff" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`));
      txt.push(`<text class="${cls}" x="${f2(xa)}" y="${f2(y)}" dy=".35em" text-anchor="end" style="font-size:7.5px">${esc(t)}</text>`)});
    out.tags=`<g class="pclead">${lead.join('')}</g>`+txt.join('');out.xa=xa;out.tagc=Math.max(0,...L4.map(r=>r[0].length))}
  return out}
