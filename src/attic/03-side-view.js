/* a side view of the attic for the sheet and the customer: the roof at its pitch, what's on the underside of the deck, the vents with the air
   moving through them, the insulation at its depth against a ruler and the target, and ducts the way they sit (hung, or in a tight attic
   pressed together on the insulation, crimped under the roof and sweating where they touch). done: the same attic done right */
function atticSection(a,done,fit=true){if(done)a=atticFixed(a);const dk=isDarkUI(),I=INSUL[a.ins]||INSUL.none,ic=dk?I.cd:I.c,closed=closedAttic(a),v=closed?{}:a.vent,tight=lowHead(a.head);
  const k=Math.min(1.4,160/((HEADRM[a.head]||HEADRM.avg).h+Math.max(a.ins==='none'?0:a.inch,joistOf(a).h))),fy=164,xl=40,xr=280,xm=160,hw=xm-xl,H=((HEADRM[a.head]||HEADRM.avg).h+Math.max(a.ins==='none'?0:a.inch,joistOf(a).h))*k,ry=fy-H,f=n=>n.toFixed(1),pt=p=>f(p[0])+' '+f(p[1]);
  const roofY=x=>fy-H*Math.max(0,1-Math.abs(x-xm)/hw),jt=joistOf(a).h*k,flo=fy-jt,ins=a.ins==='none'?0:a.inch,itop=fy-ins*k;
  const nrm=v2=>{const l=Math.hypot(v2[0],v2[1])||1;return [v2[0]/l,v2[1]/l]};
  const uL=nrm([hw,ry-fy]),uR=nrm([hw,fy-ry]),nL=[uL[1],-uL[0]],nR=[uR[1],-uR[0]];
  const oh=16/uL[0],EL=[xl-uL[0]*oh,fy-uL[1]*oh],ER=[xr+uR[0]*oh,fy+uR[1]*oh],RG=[xm,ry];
  const off=(p,n,t)=>[p[0]+n[0]*t,p[1]+n[1]*t],mit=t=>{const s=1+nL[0]*nR[0]+nL[1]*nR[1];return [xm+(nL[0]+nR[0])/s*t,ry+(nL[1]+nR[1])/s*t]};
  const band=(t0,t1)=>`M${pt(off(EL,nL,t0))}L${pt(mit(t0))}L${pt(off(ER,nR,t0))}L${pt(off(ER,nR,t1))}L${pt(mit(t1))}L${pt(off(EL,nL,t1))}Z`;
  const along=(fr,side,t=0)=>{const p=side<0?[xm-(xm-xl)*fr,0]:[xm+(xr-xm)*fr,0];p[1]=roofY(p[0]);return off(p,side<0?nL:nR,t)};// fr: 0 at the ridge, 1 at the wall
  const muted=dk?'#8f949a':'#6b7076',txt=(x,y,s,anc='middle',col=muted,w=500)=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${anc}" font-size="8" font-weight="${w}" fill="${col}">${s}</text>`;
  const arrow=(pts,col,w=1.4,dash='')=>{const q=pts.map(pt).join('L'),a2=pts[pts.length-1],b2=pts[pts.length-2],an=Math.atan2(a2[1]-b2[1],a2[0]-b2[0]),h=4.2;
    return `<path d="M${q}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/><path d="M${pt([a2[0]-h*Math.cos(an-0.5),a2[1]-h*Math.sin(an-0.5)])}L${pt(a2)}L${pt([a2[0]-h*Math.cos(an+0.5),a2[1]-h*Math.sin(an+0.5)])}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
  const interior=`M${xl} ${fy}L${xm} ${f(ry)}L${xr} ${fy}Z`,cid='asc'+(_cg++);
  let s=`<defs><clipPath id="${cid}"><path d="${interior}"/></clipPath></defs>`;
  // walls and ceiling
  const wallC=dk?'#3b3f45':'#e7e3dc',dry=dk?'#55595f':'#d4d4d4',wood=dk?'#7c6243':'#c9a36d',woodE=dk?'#5a4630':'#9a7848';
  s+=`<rect x="${xl-6}" y="${fy}" width="6" height="16" fill="${wallC}" stroke="currentColor" stroke-opacity=".35" stroke-width=".6"/><rect x="${xr}" y="${fy}" width="6" height="16" fill="${wallC}" stroke="currentColor" stroke-opacity=".35" stroke-width=".6"/>`;
  s+=`<rect x="${xl}" y="${fy}" width="${xr-xl}" height="2.5" fill="${dry}"/><rect x="${xl}" y="${f(flo)}" width="${xr-xl}" height="${f(jt)}" fill="${wood}" stroke="${woodE}" stroke-width=".5"/>`;
  // insulation on the floor, clipped by the roof near the eaves
  if(ins>0){let top='';const n=48;for(let i=0;i<=n;i++){const x=xl+(xr-xl)*i/n,w=a.ins==='batt'?0:Math.sin(i*1.9)*0.9+Math.sin(i*0.7+1)*0.6;top+=(i?'L':'M')+f(x)+' '+f(itop+w)}
    s+=`<g clip-path="url(#${cid})"><path d="${top}L${xr} ${fy}L${xl} ${fy}Z" fill="${ic[0]}" stroke="${ic[2]}" stroke-width=".7"/>`;
    if(a.ins==='batt'){let sm='';for(let x=xl+24;x<xr;x+=24)sm+=`M${x} ${f(itop)}V${fy}`;s+=`<path d="${sm}" stroke="${ic[2]}" stroke-width=".6" stroke-opacity=".7"/>`}
    else{let tf='';for(let i=0;i<26;i++){const x=xl+6+((i*37)%(xr-xl-12)),y=itop+3+((i*13)%Math.max(2,(fy-itop-5)));tf+=`M${f(x)} ${f(y)}q2 -1.6 4 0`}s+=`<path d="${tf}" fill="none" stroke="${ic[2]}" stroke-width=".6" stroke-opacity=".8"/>`}
    s+='</g>'}
  // the target depth and a ruler stuck in the insulation
  if(!closed){const T=a.target,ti=insFor(a,T),yT=fy-ti*k;
    s+=`<g clip-path="url(#${cid})"><path d="M${xl} ${f(yT)}H${xr}" stroke="${ATC.target}" stroke-width="1.1" stroke-dasharray="3 2.5"/></g>`;
    const rx=xm+(tight&&!done?74:76),top=fy-Math.max(ins,ti)*k-6,ry2=Math.max(top,roofY(rx)+2);let tk='';for(let i=2;fy-i*k>ry2;i+=2)tk+=`M${rx-2.2} ${f(fy-i*k)}h${i%6===0?4.4:2.6}`;
    s+=`<rect x="${rx-2}" y="${f(ry2)}" width="4" height="${f(fy-ry2)}" fill="#f2c94c" stroke="#8a6d1e" stroke-width=".5"/><path d="${tk}" stroke="#5c4810" stroke-width=".5"/>`;
    if(ins>0)s+=`<path d="M${rx-4} ${f(itop)}h8" stroke="${dk?'#e8eaed':'#1f2226'}" stroke-width="1.3"/>`;
    // the readout along the bottom: now, and the target
    const by=195;s+=`<rect x="10" y="${by-6}" width="4" height="7" fill="#f2c94c" stroke="#8a6d1e" stroke-width=".5"/>`+txt(18,by,ins>0?`now ${ins}" of ${INSUL[a.ins].s} · R-${insR(a)}`:'no insulation now','start',dk?'#d8dadd':'#2b2f34',700)
      +`<path d="M${226} ${by-2.5}h12" stroke="${ATC.target}" stroke-width="1.2" stroke-dasharray="3 2"/>`+txt(242,by,`target R-${T} ≈ ${ti}"`,'start',ATC.target,700)}
  // a gable vent is in the end wall, centered under the ridge: in a tight attic it sits down behind the unit, with its arrows level and its name over the roof
  const gableV=()=>{const cx=xm,cy=ry+16;let sl='';for(let i=1;i<5;i++)sl+=`M${f(cx-11)} ${f(cy-7+i*2.8)}H${f(cx+11)}`;return `<rect x="${f(cx-12)}" y="${f(cy-7)}" width="24" height="14" fill="${dk?'#2c2f33':'#f4f1ea'}" stroke="${muted}" stroke-width=".7"/><path d="${sl}" stroke="${muted}" stroke-width=".7"/>`
    +(tight?arrow([[cx-13,cy+1],[cx-22,cy+1]],ATC.exhaust,1.2)+arrow([[cx+13,cy+1],[cx+22,cy+1]],ATC.exhaust,1.2)+txt(cx-16,ry-11,'gable vent','end',ATC.exhaust,600):arrow([[cx-13,cy],[cx-24,cy-6]],ATC.exhaust,1.2)+arrow([[cx+13,cy],[cx+24,cy-6]],ATC.exhaust,1.2)+txt(cx+27,cy+3,'gable vent','start',ATC.exhaust,600))};
  if(v.gable&&tight)s+=gableV();
  // the unit on its platform
  s+=`<rect x="${xm-25}" y="${flo-2.2}" width="50" height="2.2" fill="${dk?'#8a7350':'#d7b98b'}"/><rect x="${xm-20}" y="${flo-30}" width="40" height="27.8" rx="1.2" fill="${dk?'#5d636b':'#e9ebee'}" stroke="currentColor" stroke-opacity=".45" stroke-width=".7"/>`;
  // ducts, end-on
  const duct=(x,yc,ry0,r=7)=>{const rr=Math.min(r,ry0);return `<ellipse cx="${f(x)}" cy="${f(yc)}" rx="${f(r+(r-rr)*0.6)}" ry="${f(rr)}" fill="${dk?'#8c929a':'#d3d7dc'}" stroke="${dk?'#c3c8ce':'#6d737a'}" stroke-width=".8"/><ellipse cx="${f(x)}" cy="${f(yc)}" rx="${f(Math.max(1.5,r-3+(r-rr)*0.6))}" ry="${f(Math.max(1,rr-3))}" fill="${dk?'#2b2e33':'#4a4f56'}"/>`+(rr<r-1?`<path d="M${f(x-r*0.8)} ${f(yc-rr+0.6)}l2 1.4M${f(x+r*0.8)} ${f(yc-rr+0.6)}l-2 1.4" stroke="#000" stroke-opacity=".5" stroke-width=".6"/>`:'')};
  const drop=(x,y,sc=1)=>`<path d="M${f(x)} ${f(y)}q${f(2.4*sc)} ${f(3.2*sc)} 0 ${f(4.3*sc)}q${f(-2.4*sc)} ${f(-1.1*sc)} 0 ${f(-4.3*sc)}Z" fill="${ATC.water}"/>`;
  const sit=Math.min(itop+2.5,flo);// a duct lying on the insulation sinks in a little, but no lower than the joist tops
  if(tight&&!done){const L=[xm-52,xm-66,xm-80],R=[xm+38,xm+52];let wet='';
    [...L,...R].forEach(x=>{const room=sit-(roofY(x)+0.6),ry0=Math.min(7,room/2);s+=duct(x,sit-ry0,ry0)});
    [[L[0],L[1]],[L[1],L[2]],[R[0],R[1]]].forEach(([x1,x2])=>{const x=(x1+x2)/2;wet+=drop(x-0.6,sit-7.5)+drop(x+1.2,sit-1,0.8);wet+=`<ellipse cx="${f(x)}" cy="${f(sit+2.4)}" rx="5" ry="1.4" fill="${ATC.water}" fill-opacity=".35"/>`});
    s+=wet+txt(xm-58,fy+13,'crimped, touching, sweating','middle',ATC.water,700)}
  else{const X=tight?[xm-33,xm-49,xm+33,xm+49]:[xm-40,xm-58,xm+40,xm+58];
    X.forEach(x=>{const rf=roofY(x),space=sit-rf;if(tight||space<20){s+=duct(x,sit-7,7)+`<path d="M${f(x-7.5)} ${f(sit-3)}q7.5 6 15 0" fill="none" stroke="${dk?'#c9ccd1':'#2a2d31'}" stroke-width="1.1"/>`}
      else{const yc=Math.min(sit-9,rf+space*0.48);s+=`<path d="M${f(x-3)} ${f(rf+1)}L${f(x-6.6)} ${f(yc)}M${f(x+3)} ${f(rf+1)}L${f(x+6.6)} ${f(yc)}" stroke="${dk?'#c9ccd1':'#2a2d31'}" stroke-width="1.2"/>`+duct(x,yc,7)+`<path d="M${f(x-7.4)} ${f(yc+1)}q7.4 9 14.8 0" fill="none" stroke="${dk?'#c9ccd1':'#2a2d31'}" stroke-width="1.3"/>`}})}
  if(joistShow(a)&&!closed){const lx=258;s+=arrow([[lx,fy+8.5],[lx,flo+1.2]],muted,1)+txt(276,fy+15,ins>0?'joist tops showing':'bare joists','end',dk?'#d8dadd':'#2b2f34',700)}
  // the roof: rafters and deck in a band, shingles outside; foam or radiant barrier on the underside
  const rb=a.rb,sh=dk?'#3c3f44':'#55595e';
  if(closed){const t=a.foam==='open'?8:4.5;let lump='';const n=30;
    for(const side of [-1,1]){for(let i=0;i<=n;i++){const fr=1-i/n,p=along(fr,side,0),q=off(p,side<0?nL:nR,-t-Math.sin(i*1.7+side)*0.9);lump+=(i?'L':'M')+pt(q)}
      for(let i=n;i>=0;i--){const p=along(1-i/n,side,0);lump+='L'+pt(p)}lump+='Z'}
    s+=`<path d="${lump}" fill="${a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e')}" stroke="${dk?'#988e72':'#cbb97f'}" stroke-width=".6"/>`;
    // the eaves foamed shut too
    s+=`<path d="M${xl} ${fy}L${pt(along(1,-1,-t))}L${pt(along(0.86,-1,-t))}L${xl+14} ${fy}Z" fill="${a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e')}"/><path d="M${xr} ${fy}L${pt(along(1,1,-t))}L${pt(along(0.86,1,-t))}L${xr-14} ${fy}Z" fill="${a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e')}"/>`}
  s+=`<path d="${band(0,7.2)}" fill="${wood}" stroke="${woodE}" stroke-width=".6"/><path d="${band(7.2,9.6)}" fill="${sh}"/>`;
  if(!closed&&rb!=='none'){const p1=along(1,-1,-0.6),p2=mit(-0.6),p3=along(1,1,-0.6);
    if(rb==='foil'){let w='';for(const [A,B] of [[p1,p2],[p2,p3]]){const n=14;for(let i=0;i<=n;i++){const t=i/n,x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t+Math.sin(i*Math.PI)*0.9;w+=(i||A!==p1?'L':'M')+f(x)+' '+f(y)}}s+=`<path d="${w}" fill="none" stroke="${dk?'#c9d0d6':'#dfe5ea'}" stroke-width="2.2"/><path d="${w}" fill="none" stroke="#8d969e" stroke-width=".5"/>`}
    else s+=`<path d="M${pt(p1)}L${pt(p2)}L${pt(p3)}" fill="none" stroke="${rb==='paint'?(dk?'#8e959c':'#b3b9bf'):(dk?'#cfd6dc':'#e6ebef')}" stroke-width="${rb==='paint'?1.4:2.2}"/>`+(rb==='deck'?`<path d="M${pt(p1)}L${pt(p2)}L${pt(p3)}" fill="none" stroke="#8d969e" stroke-width=".45" transform="translate(0 1.1)"/>`:'');
  }
  if(closed){const fcol=a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e'),by=195;s+=`<rect x="10" y="${by-6}" width="7" height="7" rx="1" fill="${fcol}" stroke="${dk?'#988e72':'#cbb97f'}" stroke-width=".6"/>`+txt(21,by,`${a.foam==='open'?'open-cell':'closed-cell'} spray foam on the roof deck`,'start',dk?'#d8dadd':'#2b2f34',700)+(ins>0?txt(312,by,`floor: ${ins}" ${INSUL[a.ins].s}`,'end',muted,600):'')}
  // soffits under the overhangs, and the air coming in through them
  for(const side of [-1,1]){const tip=side<0?EL:ER,wx=side<0?xl-6:xr+6,y=tip[1];s+=`<path d="M${f(tip[0])} ${f(y)}H${f(wx)}" stroke="${wood}" stroke-width="2.4"/>`;
    if(v.soffit){let sl='';for(let x=Math.min(tip[0],wx)+3;x<Math.max(tip[0],wx)-2;x+=3.2)sl+=`M${f(x)} ${f(y-1)}v2`;s+=`<path d="${sl}" stroke="${dk?'#1d1f22':'#30343a'}" stroke-width=".9"/>`;
      const x0=(tip[0]+wx)/2,p=along(0.78,side,-5);s+=arrow([[x0,y+13],[x0,y+3],[x0+side*-2,y-4],p],ATC.intake)}}
  if(v.soffit)s+=txt((EL[0]+xl-6)/2+4,187,'soffit vents','start',ATC.intake,600);
  // up high: ridge vent, turbines, box vents, a power fan, a gable vent
  const up=(p,len,w=1.4)=>arrow([[p[0],p[1]],[p[0],p[1]-len]],ATC.exhaust,w);
  if(v.ridge){const c=mit(9.6);s+=`<path d="M${f(c[0]-9)} ${f(c[1]+2.6)}L${f(c[0]-6)} ${f(c[1]-1.6)}H${f(c[0]+6)}L${f(c[0]+9)} ${f(c[1]+2.6)}Z" fill="${sh}" stroke="${dk?'#777':'#333'}" stroke-width=".5"/>`+up([c[0],c[1]-3],14)+txt(c[0]+12,c[1]-8,'ridge vent','start',ATC.exhaust,600)}
  if(v.turbine){const p=along(0.34,1,9.6);s+=`<rect x="${f(p[0]-2.5)}" y="${f(p[1]-5)}" width="5" height="5" fill="${dk?'#9aa1a8':'#aab2ba'}"/><path d="M${f(p[0]-6)} ${f(p[1]-5)}a6 6 0 0 1 12 0Z" fill="${dk?'#b7bec5':'#cfd5db'}" stroke="#6d737a" stroke-width=".6"/><path d="M${f(p[0]-3)} ${f(p[1]-5.5)}v-4M${f(p[0])} ${f(p[1]-5.5)}v-5.6M${f(p[0]+3)} ${f(p[1]-5.5)}v-4" stroke="#6d737a" stroke-width=".5"/>`+up([p[0],p[1]-12],12)+txt(p[0]+8,p[1]-9,'turbine','start',ATC.exhaust,600)}
  if(v.box){const p=along(0.56,1,9.6);s+=`<path d="M${f(p[0]-6)} ${f(p[1])}L${f(p[0]-4)} ${f(p[1]-5)}H${f(p[0]+4)}L${f(p[0]+6)} ${f(p[1])}Z" fill="${sh}" stroke="${dk?'#888':'#2c2f33'}" stroke-width=".5"/>`+up([p[0],p[1]-6],11)+txt(p[0]+8,p[1]-4,'box vent','start',ATC.exhaust,600)}
  if(v.power){const p=along(0.42,-1,9.6),q=along(0.42,-1,-3);s+=`<path d="M${f(p[0]-7)} ${f(p[1])}a7 5 0 0 1 14 0Z" fill="${dk?'#9aa1a8':'#c5ccd3'}" stroke="#6d737a" stroke-width=".6"/><circle cx="${f(q[0])}" cy="${f(q[1]+3)}" r="4.2" fill="none" stroke="${muted}" stroke-width=".7"/><path d="M${f(q[0]-3)} ${f(q[1]+1.4)}L${f(q[0]+3)} ${f(q[1]+4.6)}M${f(q[0]+3)} ${f(q[1]+1.4)}L${f(q[0]-3)} ${f(q[1]+4.6)}" stroke="${muted}" stroke-width=".7"/>`+up([p[0],p[1]-6],14,2)+txt(p[0]-9,p[1]-4,'power fan','end',ATC.exhaust,600)}
  if(v.gable&&!tight)s+=gableV();
  if(v.soffit&&(v.ridge||v.turbine||v.box||v.power||v.gable)){const top=v.ridge?[xm,ry+9]:v.gable?[xm,ry+9]:along(0.4,1,-6);
    s+=`<g opacity=".7">`+arrow([along(0.66,-1,-4),along(0.25,-1,-4),[top[0]-8,top[1]]],ATC.intake,0.9,'2.4 2.2')+arrow([along(0.66,1,-4),along(0.25,1,-4),[top[0]+8,top[1]]],ATC.intake,0.9,'2.4 2.2')+'</g>'}
  const top=fit?Math.floor(ry-46):Math.min(0,Math.floor(ry-46)),hr=HEADRM[a.head]||HEADRM.avg;s+=txt(8,top+11,`${hr.t} · about ${hr.ft} ft at the peak`,'start',dk?'#d8dadd':'#2b2f34',700);
  if(closed)s+=txt(312,top+11,'sealed: no vents','end',muted,600);
  else{const nov=!v.soffit&&!v.ridge&&!v.gable&&!v.turbine&&!v.box&&!v.power;if(nov)s+=txt(312,top+11,'no attic vents','end',ATC.exhaust,700);
    if(rb!=='none'){const y=top+(nov?22:11),w=rb==='paint'?'spray-on radiant barrier':rb==='foil'?'stapled foil radiant barrier':'foil-faced decking';s+=`<path d="M${312-w.length*3.95-16} ${y-2.6}h11" stroke="${rb==='paint'?(dk?'#8e959c':'#b3b9bf'):(dk?'#cfd6dc':'#c9d0d6')}" stroke-width="2.2"/>`+txt(312,y,w,'end',muted,600)}}
  return `<svg class="atsec" viewBox="0 ${top} 320 ${200-top}" role="img" aria-label="Side view of the attic">${s}</svg>`}
