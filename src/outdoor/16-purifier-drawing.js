function purSVG(W,H,o){const dk=isDarkUI(),kind=o.kind,T=Math.max(0,o.T||0),rm=!!o.rm,f=v=>v.toFixed(1),narrow=W<560,on=kind==='with',esc2=esc;
  const ad=(d,dur)=>`animation-delay:${(d-T).toFixed(3)}s${dur?`;animation-duration:${dur}s`:''}`,bg=d=>`${(d-T).toFixed(3)}s`;
  const rnd=k=>{const s=Math.sin(k*12.9898+78.233)*43758.5453;return s-Math.floor(s)};
  const C={ink:dk?'#e6e8eb':'#22262b',ink2:dk?'#b0bac8':'#4b525c',muted:dk?'#9aa0a6':'#6b7076',wall:dk?'#69727b':'#c3cad1',wallE:dk?'#3c434a':'#7d868f',inside:dk?'#232a33':'#f3f5f7',back:dk?'#1c222a':'#e7eaee',
    cab:dk?'#59616a':'#dfe3e7',cabE:dk?'#2f353b':'#8c949c',fin:dk?'#8d97a2':'#a9b3bd',finL:dk?'#5c6670':'#7d8792',copper:dk?'#d0935c':'#b8693a',pan:dk?'#4a5560':'#8f9aa5',
    flex:dk?'#8a9299':'#d3d8dd',flexE:dk?'#555c63':'#8f979f',air:dk?'#8cc4f2':'#5aa2dc',bad:dk?'#ff8a78':'#c4553b',good:dk?'#5fe39a':'#1f9d55',uv:dk?'#c6a8ff':'#8b5cf6',uvL:dk?'#e9dcff':'#ede5ff',
    house:dk?'#2a313b':'#ffffff',houseE:dk?'#7f8a96':'#7d868f',mold:dk?'#5e6e42':'#3f4a2c',moldD:dk?'#8a9c62':'#222a14',pur:dk?'#3a4048':'#f4f5f6',purE:dk?'#7b838c':'#8a929a'};
  const horiz=S.bOrient==='horiz',down=S.bOrient==='down',gas=S.bHeat==='gas';
  // ---- the scene along the air, in inches: u along it (the blower's outlet at u=0 of the coil's box... ), v across it (0: the wall the
  //      purifier and the top collars are on). The coil's box 0..20, the plenum 20..20+PL, the house beyond it
  const HH=20,PL=Math.max(24,Math.min(48,Number(S.bPlenL)||30)),P0=20,P1=P0+PL,uZ=P0+7.5,nTop=Math.min(4,Math.max(0,S.bTopN|0)),nEnd=Math.min(1,Math.max(0,S.bEndN|0)),nSide=Math.min(3,(S.bFarN|0)+(S.bNearN|0));
  const outs=[];// where the air leaves: the top collars, the side openings, the end cap
  {const a=P0+15,b=P1-4,dT=Math.max(5,Math.min(8,Number(S.bTopS)||6)),dS=Math.max(6,Math.min(10,Number(S.bFarS)||Number(S.bNearS)||8));
    for(let k=0;k<nTop;k++)outs.push({t:'top',u:nTop>1?a+(b-a)*k/(nTop-1):(a+b)/2,d:dT});
    {const a2=P0+10,sp=b-a2,n=Math.min(nSide,Math.max(nSide?1:0,Math.floor(sp/(dS+1.5))));for(let k=0;k<n;k++)outs.push({t:'side',u:a2+sp*(k+0.5)/n,d:dS})}// (as many as fit along it, after the purifier)
    if(nEnd||!outs.length)outs.push({t:'end',u:P1,d:Math.max(8,Math.min(12,Number(S.bEndS)||10))})}
  const hu0=P1+13,HW=23,HHt=22,hv0=-11;// the house: its wall toward the plenum at hu0, its middle across at hv0+HHt/2
  // the ducts out to the house (their centerlines, in u, v), each into the house's near wall at its own height
  const nD=outs.filter(q=>q.t!=='side').length;let di=0;
  for(const q of outs){if(q.t==='side'){q.path=[[q.u,HH*0.55]];continue}const vin=hv0+HHt*0.34+HHt*0.5*(nD>1?di/(nD-1):0.5);di++;
    if(q.t==='top'){const vr=-4-3*(di%2);q.path=[[q.u,-0.9],[q.u,vr-2],[q.u+4,vr-6],[hu0-6,Math.min(vin,vr-6)],[hu0+1,vin]]}
    else q.path=[[P1+0.9,HH/2],[P1+6,HH/2],[hu0-5,vin],[hu0+1,vin]]}
  // ---- the bounds, and the fit: the card over it, or beside it when the area is wide
  const U0=-10,U1=hu0+HW+2,V0=Math.min(hv0-2,-12),V1=HH+6;
  const cw=Math.min(narrow?W-28:380,W-28),tf=narrow?14.5:15.5,bf=narrow?12.5:13.5,hf=narrow?11.5:12,pad=12;
  const wrap=t=>{const ls=[];let c='';for(const wd of t.split(' ')){const tr=c?c+' '+wd:wd;if(c&&txtW(tr,bf,500)>cw-pad*2){ls.push(c);c=wd}else c=tr}if(c)ls.push(c);return ls};
  const A=on?{t:'An air purifier',b:wrap('It goes in the plenum right after the coil, where all of your air passes on its way to your rooms.')}
    :{t:'Cool, damp air',b:wrap('Your coil pulls water out of the air, so the coil and the plenum after it stay cool and damp, and all of your air goes through them.')};
  const B=on?{t:'With an air purifier',b:wrap('Its light treats the air as it passes, to cut down the mold, germs and odors that reach your rooms, and it helps keep the coil and the plenum clean.')}
    :{t:'Without an air purifier',b:wrap('Mold can grow on the coil and inside the plenum. Its spores, with germs and odors, ride the air through your ducts to every room.')};
  const hOf=(q,x)=>pad+tf+7+q.b.length*(bf+5)+(x?hf+6:0)+pad-3,ch=Math.max(hOf(A),hOf(B,1)),top=(o.top??56)+6,mb=o.bottom??56,mr=narrow?12:56,legH=34;
  const L0=o.left??14,cSide=W-L0-14-mr-cw-16>(H-top-mb)*1.1,mt=top+(cSide?0:ch+12),ml=L0+(cSide?cw+16:0),aw=Math.max(60,W-ml-mr),ah=Math.max(60,H-mt-mb-legH);
  // the turn: along the air left to right (horizontal), up (upflow) or down (downflow)
  const vert=!horiz,eu=vert?(V1-V0):(U1-U0),ev=vert?(U1-U0):(V1-V0),k=Math.min(aw/eu,ah/ev,14);
  const ox=ml+(aw-eu*k)/2,oy=mt+(ah-ev*k)/2;
  const M=(u,v)=>!vert?[ox+(u-U0)*k,oy+(v-V0)*k]:down?[ox+(v-V0)*k,oy+(u-U0)*k]:[ox+(v-V0)*k,oy+(U1-u)*k];
  const q2=p=>f(p[0])+' '+f(p[1]),poly=pp=>'M'+pp.map(p=>q2(M(...p))).join('L')+'Z',rect=(u0,v0,u1,v1)=>poly([[u0,v0],[u1,v0],[u1,v1],[u0,v1]]),line=pp=>'M'+pp.map(p=>q2(M(...p))).join('L');
  const smooth=pp=>{const P=pp.map(p=>M(...p));if(P.length<3)return 'M'+P.map(q2).join('L');let d='M'+q2(P[0]);for(let i=1;i<P.length-1;i++){const m=[(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2];d+=`Q${q2(P[i])} ${q2(m)}`}return d+'L'+q2(P[P.length-1])};
  let s='',fx='',lab='',tg='';const obst=[];
  // ---- the furnace or air handler's end, cut open: its blower's wheel in its housing
  s+=`<path d="${rect(-9.5,0,0,HH)}" fill="${C.cab}" stroke="${C.cabE}" stroke-width="1.4"/><path d="${rect(-8.8,0.8,-0.4,HH-0.8)}" fill="${C.back}"/>`;
  {const c=M(-4.6,HH/2),r=4.2*k,hub=M(-4.6,HH/2);let vanes='';for(let j=0;j<24;j++){const t=j/24*Math.PI*2;vanes+=`M${f(c[0]+Math.cos(t)*r*0.62)} ${f(c[1]+Math.sin(t)*r*0.62)}L${f(c[0]+Math.cos(t+0.18)*r)} ${f(c[1]+Math.sin(t+0.18)*r)}`}
    s+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r*1.08)}" fill="none" stroke="${C.cabE}" stroke-width="1.2"/><g class="${rm?'':'pdspin'}"><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${C.finL}" stroke-width="1"/><path d="${vanes}" stroke="${C.finL}" stroke-width="${f(Math.max(1,0.18*k))}"/></g><circle cx="${f(hub[0])}" cy="${f(hub[1])}" r="${f(r*0.22)}" fill="${C.cabE}"/>`}
  // ---- the coil's box, cut open, and the coil in it (an A-coil, an N-coil or a slab, as this one is), its drain pan
  s+=`<path d="${rect(0,-0.9,20,HH+0.9)}" fill="${C.wall}" stroke="${C.wallE}" stroke-width="1.2"/><path d="${rect(0,0,20,HH)}" fill="${C.inside}"/>`;
  const slabs=S.bCoil==='slab'?[[[2,HH-1.2],[18,1.2]]]:S.bCoil==='N'?[[[1.2,HH-1.2],[7,1.2]],[[7,1.2],[13,HH-1.2]],[[13,HH-1.2],[18.8,1.2]]]:[[[1.2,1.2],[18,HH/2]],[[1.2,HH-1.2],[18,HH/2]]];
  const slabPoly=(a,b,w)=>{const du=b[0]-a[0],dv=b[1]-a[1],L=Math.hypot(du,dv),nu=-dv/L*w/2,nv=du/L*w/2;return [[a[0]+nu,a[1]+nv],[b[0]+nu,b[1]+nv],[b[0]-nu,b[1]-nv],[a[0]-nu,a[1]-nv]]};
  for(const [a,b] of slabs){const pp=slabPoly(a,b,2.6),du=b[0]-a[0],dv=b[1]-a[1],L=Math.hypot(du,dv);let fins='';
    for(let t=0.4;t<L-0.2;t+=0.42){const p=[a[0]+du*t/L,a[1]+dv*t/L],nu=-dv/L*1.3,nv=du/L*1.3;fins+=`M${q2(M(p[0]+nu,p[1]+nv))}L${q2(M(p[0]-nu,p[1]-nv))}`}
    s+=`<path d="${poly(pp)}" fill="${C.fin}" stroke="${C.finL}" stroke-width="1"/><path d="${fins}" stroke="${C.finL}" stroke-width="${f(Math.max(0.6,0.07*k))}" stroke-opacity=".8"/>`;
    for(let t=1.4;t<L-0.8;t+=2.6){const p=M(a[0]+du*t/L,a[1]+dv*t/L);s+=`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(1.4,0.34*k))}" fill="${C.copper}"/>`}}
  const panP=vert?rect(0.2,0.8,1.3,HH-0.8):rect(0.6,HH-1.5,19.4,HH-0.2);s+=`<path d="${panP}" fill="${C.pan}" stroke="${C.wallE}" stroke-width="1"/>`;
  // ---- the plenum, cut open: its walls (wrapped in foil), the far wall in shade, its end cap; the side collars as openings in the far wall
  s+=`<path d="${rect(P0,-0.9,P1+0.9,HH+0.9)}" fill="${C.wall}" stroke="${C.wallE}" stroke-width="1.2"/><path d="${rect(P0,0,P1,HH)}" fill="${C.back}"/>`;
  for(const q of outs)if(q.t==='side'){const c=M(q.u,HH*0.55),r=q.d/2*k;s+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${dk?'#0d1014':'#5b636c'}" fill-opacity=".5" stroke="${C.wallE}" stroke-width="${f(Math.max(1.6,0.25*k))}"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r*0.72)}" fill="${dk?'#0d1014':'#3b4249'}" fill-opacity=".35"/>`}
  // the ducts to the house, under the collars
  for(const q of outs){if(q.t==='side')continue;const d=smooth(q.path),w=q.d*0.92*k;s+=`<path d="${d}" stroke="${C.flexE}" stroke-width="${f(w+2.4)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${C.flex}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const st=q.t==='top'?rect(q.u-q.d/2,-2.8,q.u+q.d/2,-0.9):rect(P1+0.9,HH/2-q.d/2,P1+2.8,HH/2+q.d/2);s+=`<path d="${st}" fill="${C.wall}" stroke="${C.wallE}" stroke-width="1.2"/>`}
  // ---- the purifier (with one): its housing on the wall right after the coil, its cell through the wall into the air
  const pCell=[uZ-1.3,0,uZ+1.3,9],plm=[];// (plm: the plenum's mold, without one)
  if(on){const hb=rect(P0+3,-4.6,P0+12,-0.9),fl=rect(P0+2.4,-1.5,P0+12.6,-0.9),led=M(P0+10.6,-2.8);
    s+=`<path d="${fl}" fill="${C.purE}"/><path d="${hb}" fill="${C.pur}" stroke="${C.purE}" stroke-width="1.3" stroke-linejoin="round"/><path d="${line([[P0+4.2,-3.6],[P0+8.6,-3.6]])}M${q2(M(P0+4.2,-2.6))}L${q2(M(P0+7.4,-2.6))}" stroke="${C.purE}" stroke-width="1.2" stroke-linecap="round"/>`
      +`<circle class="pdin" cx="${f(led[0])}" cy="${f(led[1])}" r="${f(Math.max(2.2,0.5*k))}" fill="${C.uv}" style="${ad(0.4)}"/>`
      +`<path d="${smooth([[P0+12,-3],[P0+14.5,-3.4],[P0+15.5,-6],[P0+13,-9],[P0+16,-12]])}" stroke="${C.ink2}" stroke-width="${f(Math.max(1.4,0.22*k))}" fill="none" stroke-linecap="round"/>`;
    // its light: a glow through the plenum round the cell, on just after it starts, breathing
    const gc=M(uZ,5.5);s+=`<defs><radialGradient id="pdUv"><stop offset="0" stop-color="${C.uvL}" stop-opacity=".95"/><stop offset=".35" stop-color="${C.uv}" stop-opacity=".42"/><stop offset="1" stop-color="${C.uv}" stop-opacity="0"/></radialGradient></defs>`
      +`<g class="pdin" style="${ad(0.45,0.7)}"><circle class="${rm?'':'pdbreathe'}" cx="${f(gc[0])}" cy="${f(gc[1])}" r="${f(12*k)}" fill="url(#pdUv)"/></g>`;
    // the cell: a tube, its honeycomb sleeve, lit
    let hx='';const cu0=pCell[0],cu1=pCell[2];for(let v=0.6;v<8.6;v+=0.9)for(let u=cu0+0.2+((Math.round(v/0.9))%2?0.35:0);u<cu1-0.2;u+=0.7){const c=M(u,v);hx+=`M${f(c[0]-0.22*k)} ${f(c[1])}h${f(0.44*k)}`}
    s+=`<path d="${rect(...pCell)}" fill="${C.uvL}" stroke="${C.purE}" stroke-width="1.2"/><path d="${hx}" stroke="${C.uv}" stroke-width="${f(Math.max(0.8,0.1*k))}" stroke-opacity=".55"/>`;
    // and on the coil's face: its light keeps it clean
    s+=`<path class="pdin" d="${rect(12,0.4,20,HH-0.4)}" fill="${C.uv}" fill-opacity=".1" style="${ad(0.6,0.8)}"/>`}
  else{// mold on the coil (without one): dark spots coming up on the fins and the plenum's first few inches
    let mo='';let j=0;for(const [a,b] of slabs){const du=b[0]-a[0],dv=b[1]-a[1];for(let t=0.12;t<0.95;t+=0.11,j++){const p=M(a[0]+du*t+(rnd(j+50)-0.5)*1.2,a[1]+dv*t+(rnd(j+70)-0.5)*1.2),r=(0.55+0.65*rnd(j+90))*k;
        mo+=`<circle class="pdgrow" cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${C.mold}" fill-opacity=".72" style="${ad(0.6+1.5*rnd(j+110),0.9)}"/>`}}
    // (v154, from the user) and mold inside the plenum: colonies on its top and its bottom, its far wall, round its collars and in its
    //      corners, thickest right after the coil (the coldest, wettest air), each one coming up in turn on down the plenum
    const col=(u,v,sz,del,seed)=>{const c=M(u,v),R=sz*k;let g=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R*1.3)}" fill="url(#pdMold)"/>`;
      for(let i=0;i<7;i++){const t=rnd(seed+i*3)*Math.PI*2,dd=R*0.78*Math.sqrt(rnd(seed+i*3+1)),r=R*(0.15+0.22*rnd(seed+i*3+2));g+=`<circle cx="${f(c[0]+Math.cos(t)*dd)}" cy="${f(c[1]+Math.sin(t)*dd)}" r="${f(Math.max(0.9,r))}" fill="${C.moldD}" fill-opacity=".88"/>`}
      return `<g class="pdgrow pdpm" data-u="${u.toFixed(1)}" style="${ad(del,1.1)}">${g}</g>`};
    for(let n=0,u=P0+0.6;u<P1-0.8;n++,u+=1.8+2.6*rnd(n+400)){const near=1-(u-P0)/PL;
      if(rnd(n+420)<0.55+0.45*near)plm.push([u,0.55+0.7*rnd(n+440),0.7+0.9*near*rnd(n+460)+0.15]);
      if(rnd(n+480)<0.65+0.35*near)plm.push([u+0.8,HH-0.55-0.7*rnd(n+500),0.75+1.0*near*rnd(n+520)+0.15])}
    for(let i=0;i<9;i++)plm.push([P0+1+PL*0.62*Math.pow(rnd(i+700),1.6),2+(HH-4)*rnd(i+720),0.6+0.8*rnd(i+740)]);// on the far wall, mostly near the coil
    for(const q of outs){if(q.t==='top')plm.push([q.u-q.d/2-0.4,0.5,0.75],[q.u+q.d/2+0.3,0.55,0.6]);else if(q.t==='side')plm.push([q.u+q.d*0.32,HH*0.55+q.d*0.36,0.65]);else plm.push([P1-0.6,HH/2-q.d/2-0.7,0.7])}// round its collars
    plm.push([P0+0.55,0.65,1.3],[P0+0.65,HH-0.75,1.5],[P1-0.7,HH-0.65,0.9]);// in its corners
    mo+=`<defs><radialGradient id="pdMold"><stop offset="0" stop-color="${C.mold}" stop-opacity=".72"/><stop offset=".6" stop-color="${C.mold}" stop-opacity=".36"/><stop offset="1" stop-color="${C.mold}" stop-opacity="0"/></radialGradient></defs>`;
    plm.forEach(([u,v,sz],i)=>{mo+=col(u,v,sz,0.8+1.7*(u-P0)/PL+0.25*rnd(i+760),i*31+5)});
    s+=mo}
  // the air itself: soft streaks running through, from the blower to the ducts
  {let a3='';for(let j=0;j<5;j++){const v=HH*(0.18+0.64*j/4);a3+=`<path d="${smooth([[-8.6,v],[0,v],[19,HH/2+(v-HH/2)*0.7],[P0+8,HH/2+(v-HH/2)*0.6],[P1-2,HH/2+(v-HH/2)*0.5]])}" class="${rm?'':'pdflow'}" stroke="${C.air}" stroke-width="${f(Math.max(1.4,0.28*k))}" stroke-opacity=".5" fill="none" stroke-dasharray="${f(1.4*k)} ${f(1.1*k)}" stroke-linecap="round" style="--dp:${f(-2.5*k)}px"/>`}s+=a3}
  // ---- what rides the air: mold spores, germs, odors and dust, each its own mark (a key under the scene says which is which)
  const kinds=['sp','gm','od','du'],KN={sp:'mold spores',gm:'germs',od:'odors',du:'dust'},rP=Math.max(2.6,Math.min(6,0.48*k));
  const defs=`<defs><g id="pdk-sp"><circle r="${f(rP)}" fill="#7f8f3a" stroke="#4f5a22" stroke-width="1"/><circle cx="${f(-rP*0.35)}" cy="${f(-rP*0.2)}" r="${f(rP*0.22)}" fill="#c3cf86"/><circle cx="${f(rP*0.3)}" cy="${f(rP*0.25)}" r="${f(rP*0.18)}" fill="#c3cf86"/></g>`
    +`<g id="pdk-gm"><path d="${[0,1,2,3,4,5,6,7].map(j=>{const t=j/8*Math.PI*2;return `M${f(Math.cos(t)*rP*0.8)} ${f(Math.sin(t)*rP*0.8)}L${f(Math.cos(t)*rP*1.45)} ${f(Math.sin(t)*rP*1.45)}`}).join('')}" stroke="#c2416c" stroke-width="${f(Math.max(1,rP*0.26))}" stroke-linecap="round"/><circle r="${f(rP*0.85)}" fill="#e0608a" stroke="#a3294f" stroke-width="1"/></g>`
    +`<g id="pdk-od"><path d="M${f(-rP*1.4)} 0q${f(rP*0.35)} ${f(-rP*0.9)} ${f(rP*0.7)} 0t${f(rP*0.7)} 0t${f(rP*0.7)} 0t${f(rP*0.7)} 0" stroke="#9b6bd6" stroke-width="${f(Math.max(1.4,rP*0.42))}" fill="none" stroke-linecap="round"/></g>`
    +`<g id="pdk-du"><circle r="${f(rP*0.7)}" fill="#b39468" stroke="#7d6440" stroke-width="1"/></g></defs>`;
  // each one's way: in from the blower, through the coil, through the plenum and out one of its ways (its share of each), to the house
  const N=30,SPD=22,pathOf=(j,q)=>{const v0=2.4+(HH-4.8)*rnd(j+7),vc=HH/2+(v0-HH/2)*0.55,pp=[[-9,v0],[0,v0],[19,vc],[uZ,HH/2+(v0-HH/2)*0.45]];
      if(q.t==='side')pp.push([q.u,HH*0.55]);else{const p0=q.path[0];pp.push(q.t==='top'?[p0[0],2]:[P1-2,HH/2]);pp.push(...q.path)}return pp};
  const plen=pp=>{let L=0;for(let i=1;i<pp.length;i++)L+=Math.hypot(pp[i][0]-pp[i-1][0],pp[i][1]-pp[i-1][1]);return L};
  const cut=(pp,u)=>{const o2=[pp[0]];for(let i=1;i<pp.length;i++){const a=pp[i-1],b=pp[i];if(b[0]>=u&&a[0]<u){const t=(u-a[0])/((b[0]-a[0])||1);o2.push([u,a[1]+(b[1]-a[1])*t]);return o2}o2.push(b)}return o2};
  const atLen=(pp,s0)=>{for(let i=1;i<pp.length;i++){const a=pp[i-1],b=pp[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s0<=l){const t=s0/(l||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}s0-=l}return pp[pp.length-1]};
  let pts2='',zaps='';const share=outs.map(q=>q.t==='side'?0.6:1),shT=share.reduce((a,b)=>a+b,0);
  for(let j=0;j<N;j++){let r0=rnd(j+900)*shT,oi=0;while(oi<outs.length-1&&r0>share[oi]){r0-=share[oi];oi++}const q=outs[oi],kd=kinds[j%4];
    const full=pathOf(j,q),zap=on&&rnd(j+300)<0.8,pp=zap?cut(full,uZ):full,L=plen(pp),dur=L/SPD,beg=j*(4.6/N)+(on?0:0);
    const d=smooth(pp);
    if(rm){const p=M(...atLen(pp,L*(zap?0.25+0.6*rnd(j+40):0.1+0.85*rnd(j+40))));pts2+=`<use href="#pdk-${kd}" x="${f(p[0])}" y="${f(p[1])}"/>`;continue}
    const end=zap?`<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.9;1" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/>`:`<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.94;1" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/>`;
    pts2+=`<g opacity="0"><use href="#pdk-${kd}"/><animateMotion path="${d}" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite" calcMode="linear"/>${end}</g>`;
    if(zap){const zp=M(...pp[pp.length-1]);zaps+=`<circle cx="${f(zp[0])}" cy="${f(zp[1])}" r="${f(rP*1.6)}" fill="${C.uvL}" opacity="0"><animate attributeName="opacity" values="0;0;.95;0" keyTimes="0;0.86;0.93;1" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/></circle>`}}
  // without one: spores off the mold on the coil, once it's grown, into the air
  if(!on&&!rm)for(let j=0;j<8;j++){const q=outs[j%outs.length],v0=2+(HH-4)*rnd(j+600),pp=[[14+rnd(j+620)*4,v0],[uZ,HH/2+(v0-HH/2)*0.45]];if(q.t==='side')pp.push([q.u,HH*0.55]);else{pp.push(q.t==='top'?[q.path[0][0],2]:[P1-2,HH/2]);pp.push(...q.path)}
    const L=plen(pp),dur=L/SPD,beg=1.9+j*0.55;pts2+=`<g opacity="0"><use href="#pdk-sp"/><animateMotion path="${smooth(pp)}" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.94;1" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/></g>`}
  // (v154) and off the mold in the plenum, from its colonies in the first half (the air carries them on down to the house)
  if(!on&&!rm){const src=plm.filter(x=>x[0]<P0+PL*0.55);for(let j=0;j<Math.min(7,src.length);j++){const [cu,cv]=src[Math.floor(rnd(j+800)*src.length)],dn=outs.filter(q=>(q.t==='end'?P1:q.u)>cu+2),q=dn.length?dn[j%dn.length]:outs[outs.length-1];
    const pp=[[cu,cv],[cu+3,HH/2+(cv-HH/2)*0.55]];if(q.t==='side')pp.push([q.u,HH*0.55]);else{pp.push(q.t==='top'?[q.path[0][0],2]:[P1-2,HH/2]);pp.push(...q.path)}
    const L=plen(pp),dur=L/SPD,beg=2.4+j*0.6;pts2+=`<g opacity="0"><use href="#pdk-sp"/><animateMotion path="${smooth(pp)}" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.94;1" dur="${dur.toFixed(2)}s" begin="${bg(beg)}" repeatCount="indefinite"/></g>`}}
  fx+=zaps+pts2;
  // ---- the house the ducts feed (drawn upright wherever the air ends up), and what's got into it
  {const hc=M(hu0+HW/2,hv0+HHt/2),hw=HW*k*0.92,hh=HHt*k*0.8,x0=hc[0]-hw/2,y0=hc[1]-hh/2+hh*0.18,x1=hc[0]+hw/2,y1=hc[1]+hh/2,ry=hh*0.36;
    s+=`<path d="M${f(x0)} ${f(y0)}L${f(hc[0])} ${f(y0-ry)}L${f(x1)} ${f(y0)}V${f(y1)}H${f(x0)}Z" fill="${C.house}" stroke="${C.houseE}" stroke-width="2" stroke-linejoin="round"/>`
      +`<path d="M${f(x0+hw*0.14)} ${f(y1)}V${f(y1-hh*0.42)}H${f(x0+hw*0.32)}V${f(y1)}M${f(x1-hw*0.36)} ${f(y0+hh*0.18)}h${f(hw*0.22)}v${f(hh*0.2)}h${f(-hw*0.22)}Z" fill="none" stroke="${C.houseE}" stroke-width="1.6" stroke-linejoin="round"/>`;
    const n=on?3:14;let inn='';for(let j=0;j<n;j++){const p=[x0+hw*(0.14+0.72*rnd(j+700)),y0+(y1-y0)*(0.14+0.72*rnd(j+740))];inn+=`<use class="pdin" href="#pdk-${kinds[j%4]}" x="${f(p[0])}" y="${f(p[1])}" style="${ad(on?2.6+j*0.4:1.5+j*0.17,0.4)}"/>`}
    fx+=inn;const lf=Math.max(12,Math.min(15,0.6*k));lab+=vert?`<text class="pdlab" x="${f(x1+10)}" y="${f((y0+y1)/2)}" dominant-baseline="central" font-size="${f(lf)}">your rooms</text>`:`<text class="pdlab" x="${f(hc[0])}" y="${f(y1+lf+6)}" text-anchor="middle" font-size="${f(lf)}">your rooms</text>`;
    // the house's mark: a green check with one, a red count without
    const mk=[x1-hw*0.02,y0-ry*0.55],r4=Math.max(13,Math.min(20,1.25*k));
    fx+=on?`<g class="pdpop" style="${ad(2.6)}"><circle cx="${f(mk[0])}" cy="${f(mk[1])}" r="${f(r4)}" fill="${C.good}" stroke="#ffffff" stroke-width="2"/><path d="M${f(mk[0]-r4*0.42)} ${f(mk[1]+r4*0.02)}l${f(r4*0.3)} ${f(r4*0.32)}l${f(r4*0.55)} ${f(-r4*0.6)}" stroke="#ffffff" stroke-width="${f(Math.max(2.2,r4*0.17))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
      :`<g class="pdpop" style="${ad(2.6)}"><circle cx="${f(mk[0])}" cy="${f(mk[1])}" r="${f(r4)}" fill="${C.bad}" stroke="#ffffff" stroke-width="2"/><path d="M${f(mk[0])} ${f(mk[1]-r4*0.5)}V${f(mk[1]+r4*0.1)}" stroke="#ffffff" stroke-width="${f(Math.max(2.2,r4*0.18))}" stroke-linecap="round"/><circle cx="${f(mk[0])}" cy="${f(mk[1]+r4*0.42)}" r="${f(r4*0.12)}" fill="#ffffff"/></g>`;
    obst.push([x0,y0-ry,hw,hh+ry])}
  // ---- the names of the parts, upright, out from each part (below it on a horizontal one, beside it standing up)
  {const lf=Math.max(12,Math.min(15,0.62*k));
    const below=vert?(u,txt,cls)=>{const p=M(u,HH+0.9);return `<text class="pdlab${cls||''}" x="${f(p[0]+8)}" y="${f(p[1]+lf*0.35)}" text-anchor="start" font-size="${f(lf)}">${esc2(txt)}</text>`}:(u,txt,cls)=>{const p=M(u,HH+0.9);return `<text class="pdlab${cls||''}" x="${f(p[0])}" y="${f(p[1]+lf+5)}" text-anchor="middle" font-size="${f(lf)}">${esc2(txt)}</text>`};
    lab+=below(-4.6,gas?'furnace':'air handler')+below(10,'coil')+below((P0+P1)/2,'supply plenum');
    if(on){const p=M(P0+7.5,-4.6);lab+=vert?`<text class="pdlab on" x="${f(p[0]-8)}" y="${f(p[1]+lf*0.35)}" text-anchor="end" font-size="${f(lf)}">air purifier</text>`:`<text class="pdlab on" x="${f(p[0])}" y="${f(p[1]-7)}" text-anchor="middle" font-size="${f(lf)}">air purifier</text>`}}
  // ---- what it did, tagged once the card says it: red without one, green with
  {const tf2=Math.max(12,Math.min(15,0.62*k)),th=tf2+10,tagAt=(p,txt,good,del,dx=0,dy=0,al='c')=>{const w=txtW(txt,tf2,700)+16,x0=al==='l'?p[0]+dx:al==='r'?p[0]-w+dx:p[0]-w/2+dx,x=Math.max(8,Math.min(W-w-8,x0)),y=Math.max(top,Math.min(H-mb-th,p[1]-th/2+dy));
      return `<g class="pdtag${good?' ok':''}" style="${ad(del)}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${th}" rx="${f(th*0.3)}"/><text x="${f(x+8)}" y="${f(y+th/2)}" dominant-baseline="central" font-size="${f(tf2)}">${esc2(txt)}</text></g>`};
    const coilP=vert?M(P0,-0.9):M(P0-0.5,-0.9);// (v154: the coil and the plenum together, at the joint between them)
    const t2=vert?M(P0+PL*0.62,HH+0.9):M(P1-2,HH+0.9),c2=vert?[-12,0,'r']:[0,-20,'r'],d2=vert?[14,-th*1.6,'l']:[0,40,'c'];
    if(on){tg+=tagAt(coilP,'coil and plenum: kept clean',1,2.55,...c2);tg+=tagAt(t2,'most of it treated on the way',1,2.85,...d2)}
    else{tg+=tagAt(coilP,'coil and plenum: mold growing',0,2.55,...c2);tg+=tagAt(t2,'spores, germs, odors: to every room',0,2.85,...d2)}}
  // ---- the key: which mark is which
  let key='';{const kf=Math.max(12,Math.min(13.5,0.56*k));let x=(cSide?ml:L0)+4;const y=H-mb-legH/2+4,list=['sp','gm','od','du'];
    for(const kd of list){const w=txtW(KN[kd],kf,600);if(x+w+40>W-8)break;key+=`<use href="#pdk-${kd}" x="${f(x+rP*1.4)}" y="${f(y)}"/><text class="pdkey" x="${f(x+rP*3+6)}" y="${f(y)}" dominant-baseline="central" font-size="${f(kf)}">${KN[kd]}</text>`;x+=rP*3+6+w+18}}
  // ---- the card: what's happening, then what it does
  let card='';{const cx=L0,cy=top,c=(q,cls,del,more)=>{const yB=cy+pad+tf+7+q.b.length*(bf+5);return `<g class="pdcard ${cls}" style="${ad(del)}"><rect x="${cx}" y="${f(cy)}" width="${f(cw)}" height="${f(hOf(q,more))}" rx="12"/><text class="ost" x="${cx+pad}" y="${f(cy+pad+tf*0.82)}" font-size="${tf}">${esc2(q.t)}</text>`
      +q.b.map((l,j)=>`<text class="osb" x="${cx+pad}" y="${f(cy+pad+tf+7+bf*0.82+j*(bf+5))}" font-size="${bf}">${esc2(l)}</text>`).join('')+(more?`<text class="osh" x="${cx+pad}" y="${f(yB+hf*0.82+3)}" font-size="${hf}">${more}</text>`:'')+'</g>'};
    card=c(A,'pdtell',0)+c(B,(on?'good':'bad')+' pdin',2.3,'Tap anywhere to go back')}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" class="pdsvg ${on?'pdwith':'pdwithout'}${rm?' still':''}" role="img" aria-label="${on?'The supply plenum up close with an air purifier: its light treats most of what rides the air, and the coil and the plenum stay clean':'The supply plenum up close without an air purifier: mold grows on the coil and inside the plenum, and its spores, germs and odors ride the air to every room'}">${defs}<g class="pdscene">${s}<g class="pdfx">${fx}</g>${lab}</g><g class="pdtags">${tg}</g><g class="pdkeyrow">${key}</g>${card}</svg>`}
