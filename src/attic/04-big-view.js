/* ---- the attic view: the attic on its own, as a big cutaway across the house drawn to the stage's size in pixels (so its words stay readable on a
   phone), for the parts the system drawing can't show well: the ridge vent, the soffits, the radiant barrier. On a tall, narrow screen it shows
   one side, eave to ridge, twice as big. Each part is a group you can tap (data-at: vent, roof, ins, tight). o.sel dims all but the picked part;
   o.lay turns the airflow, heat and ducts on or off; o.done draws it done right; o.top / o.bottom keep it clear of the toolbar and what's along
   the bottom ---- */
function atticBigSVG(a0,W,H,o={}){
  const done=!!o.done,a=done?atticFixed(a0):a0,dk=isDarkUI(),closed=closedAttic(a),v=closed?{}:a.vent,tight=lowHead(a.head),sel=o.sel==null?null:o.sel;
  const lay={air:1,heat:1,ducts:1,...(o.lay||{})};if(sel==='vent')lay.air=1;if(sel==='roof'||sel==='ins')lay.heat=1;if(sel==='tight')lay.ducts=1;
  const f=n=>n.toFixed(1),pt=p=>f(p[0])+' '+f(p[1]),nrm=q=>{const l=Math.hypot(q[0],q[1])||1;return [q[0]/l,q[1]/l]},cl=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const ink=dk?'#e6e8eb':'#22262b',muted=dk?'#9aa0a6':'#6b7076',wood=dk?'#86694a':'#c9a36d',woodE=dk?'#5a4630':'#9a7848',osb=dk?'#8a7350':'#dcc191',sh=dk?'#3c3f44':'#55595e',
    dry=dk?'#5b5f66':'#d4d4d4',wallC=dk?'#3b3f45':'#e7e3dc',roomC=dk?'#24282d':'#f4f2ee',bad=dk?'#ff8a78':'#c4553b',heat=dk?'#ff8a5c':'#e0572a',tgt=ATC.target,I=INSUL[a.ins]||INSUL.none,ic=dk?I.cd:I.c;
  const hr=HEADRM[a.head]||HEADRM.avg,ins=a.ins==='none'?0:a.inch,R=insR(a),Tg=a.target,ti=insFor(a,Tg),jShow=joistShow(a)&&!closed,HRx=hr.h+Math.max(ins,joistOf(a).h);// the headroom is over the insulation
  const narrow=W<560,fs=narrow?12:13,lh=fs+5,mx=14,T0=o.top!=null?o.top:56,B0=o.bottom!=null?o.bottom:60;
  const T=(x,y,s,q={})=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${q.a||'start'}" font-size="${q.fs||fs}" font-weight="${q.w||600}" fill="${q.c||ink}">${s}</text>`;
  // ---- the words along the top: what the attic is (left), and with the heat on, what the sun does to it (right, by the sun)
  const head=[[`${hr.t} · about ${hr.ft} ft at the peak`,ink,800,fs+1]];
  if(closed)head.push([`${a.foam==='open'?'Open-cell':'Closed-cell'} spray foam on the roof deck: sealed`,muted,600,fs]);
  else{head.push([ins>0?`Now ${ins}" of ${INSUL[a.ins].s} · R-${R}${jShow?' · joists showing':''}`:'No insulation on the attic floor',ins>0&&R>=Tg*.8?ink:bad,700,fs]);head.push([`Target R-${Tg} · about ${ti}"`,tgt,700,fs])}
  if(lay.ducts&&tight&&!done&&(o.tightN==null||o.tightN>0))head.push(['Ducts crimped and touching: they sweat',ATC.water,700,fs]);
  const heatL=!lay.heat||(sel&&sel!=='roof')?[]:closed?[['Sealed: the attic stays near house temperature',muted]]:[['An attic like this can pass 130°F',heat],[a.rb==='none'?'The hot roof radiates heat down':'The foil turns most of that heat back',a.rb==='none'?heat:muted]];
  const tw=(s2,z)=>s2.length*z*.56,headW=Math.max(0,...head.map(q=>tw(q[0],q[3]))),heatW=Math.max(0,...heatL.map(q=>tw(q[0],fs-1)));
  const doneH=done?fs+12:0,headH=head.length*lh+doneH,heatH=heatL.length*lh,stack=heatL.length>0&&(narrow||mx+headW+28+heatW+cl(W*.016,9,14)*4.3>W),textH=stack?headH+heatH+4:Math.max(headH,heatH);
  // ---- layout below the words: sky over the roof for the vents and their names, the attic, the room under it
  const top=T0+textH+8,avH=Math.max(170,H-top-B0),half=W<600&&W<H*.9;
  const LD=o.load?(done?o.load.done:o.load.now):null,bandH=LD&&avH>=300?58:0,roomH=avH<300?cl(avH*.2,40,64):cl(avH*.2,64,96),skyH=avH<300?cl(avH*.13,34,46):cl(avH*.13,46,70),ohx=cl(W*.04,16,40),ridgeM=half?cl(W*.15,44,70):0;
  const hw=half?W-mx-ohx-8-ridgeM:Math.min((W-2*mx)/2/1.1,560);
  const ex=cl((avH-skyH-roomH-bandH)/(hw*(HRx+111)/400),1.15,half?2.6:2.1),k=hw*ex/200,Hp=Math.min(HRx*k,avH-skyH-roomH-bandH);// k: pixels per inch, up and down (across is squeezed: the roof isn't to scale)
  const blockH=skyH+Hp+roomH+bandH,y0=top+Math.max(0,(avH-blockH)*.45),yR=y0+skyH,yF=yR+Hp,yB=yF+roomH,xc=half?W-ridgeM:W/2,xL=xc-hw,xR=xc+hw;
  const sides=half?[-1]:[-1,1],sideR=half?-1:1;// what goes on the right slope goes on the left when only the left shows
  const uL=nrm([hw,-Hp]),uR=nrm([hw,Hp]),nL=[uL[1],-uL[0]],nR=[uR[1],-uR[0]];
  const roofY=x=>yF-Hp*(1-Math.abs(x-xc)/hw);// the underside of the roof (keeps going past the walls, out to the eaves)
  const tR=cl(k*3.4,7,15),tD=cl(k*.8,2.2,4),tS=cl(k*1.1,2.8,5.5),tT=tR+tD+tS;
  const EL=[xL-ohx,roofY(xL-ohx)],ER=[xR+ohx,roofY(xR+ohx)];// the eave tips, on the underside line
  const off=(p,n,t)=>[p[0]+n[0]*t,p[1]+n[1]*t],mit=t=>{const s=1+nL[0]*nR[0]+nL[1]*nR[1];return [xc+(nL[0]+nR[0])/s*t,yR+(nL[1]+nR[1])/s*t]};
  const band=(t0,t1)=>`M${pt(off(EL,nL,t0))}L${pt(mit(t0))}L${pt(off(ER,nR,t0))}L${pt(off(ER,nR,t1))}L${pt(mit(t1))}L${pt(off(EL,nL,t1))}Z`;
  const along=(fr,side,t=0)=>{const x=side<0?xc-hw*fr:xc+hw*fr;return off([x,roofY(x)],side<0?nL:nR,t)};// fr: 0 at the ridge, 1 at the wall
  const arrow=(pts,col,w=2,flow=false)=>{const d='M'+pts.map(pt).join('L'),A=pts[pts.length-1],B=pts[pts.length-2],an=Math.atan2(A[1]-B[1],A[0]-B[0]),h=cl(w*3.2,6,11);
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${flow?' class="aflow"':''}/><path d="M${pt([A[0]-h*Math.cos(an-.45),A[1]-h*Math.sin(an-.45)])}L${pt(A)}L${pt([A[0]-h*Math.cos(an+.45),A[1]-h*Math.sin(an+.45)])}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
  const wavy=(x0,ya,x1,yb,col,w=1.8)=>{const n=6,dx=x1-x0,dy=yb-ya,l=Math.hypot(dx,dy)||1,px=-dy/l,py=dx/l,amp=cl(l*.06,2,4.5);let d='';
    for(let i=0;i<=n*5;i++){const t=i/(n*5),s=Math.sin(t*n*Math.PI*2)*amp*(t<.82?1:(1-t)/.18);d+=(i?'L':'M')+pt([x0+dx*t+px*s,ya+dy*t+py*s])}
    const an=Math.atan2(dy,dx),h=6;return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><path d="M${pt([x1-h*Math.cos(an-.5),yb-h*Math.sin(an-.5)])}L${pt([x1,yb])}L${pt([x1-h*Math.cos(an+.5),yb-h*Math.sin(an+.5)])}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
  // a name in the sky over the left slope, its right end toward the ridge (the roof is highest there), with a line down to what it names
  const skyCall=(frEnd,to,s,col,lift=0,short='')=>{let xe=xc-hw*frEnd;if(short&&xe-s.length*fs*.56<mx)s=short;const w=s.length*fs*.56;if(xe-w<mx)xe=mx+w;const ye=Math.min(roofY(xe),roofY(xe-w))-tT-14-lift;return `<path d="M${pt([xe+2,ye+3])}L${pt(to)}" stroke="${col}" stroke-width="1.2"/><circle cx="${f(to[0])}" cy="${f(to[1])}" r="2.8" fill="${col}"/>`+T(xe,ye,s,{a:'end',c:col,w:700})};
  const id=n=>'ab'+n+(_cg++),cid=id('c'),gid=id('g'),hid=id('h'),interior=`M${f(xL)} ${f(yF)}L${f(xc)} ${f(yR)}L${f(xR)} ${f(yF)}Z`;
  const AN={ins:'Attic insulation',vent:'Attic ventilation',roof:'Roof deck',tight:'Ducts in a tight attic',ducts:'Ducts',eff:'What the attic costs the system'},grp=(at,body)=>body?`<g class="ag${sel&&at===sel?' on':''}" data-at="${at}"${at?` tabindex="0" role="button" aria-label="${AN[at]}"`:''}>${body}</g>`:'';
  const defs=`<clipPath id="${cid}"><path d="${interior}"/></clipPath><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="${dk?'#c9d1d8':'#d9e0e6'}"/><stop offset="1" stop-color="${dk?'#8d969e':'#98a2ab'}"/></linearGradient>`
    +`<linearGradient id="${hid}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(yR)}" x2="0" y2="${f(yR+Math.min(90,Hp*.6))}"><stop offset="0" stop-color="${heat}" stop-opacity="${dk?.3:.2}"/><stop offset="1" stop-color="${heat}" stop-opacity="0"/></linearGradient>`;
  const jh=joistOf(a).h*k,itop=yF-ins*k,yT=yF-ti*k,rowY=n=>yF+4+n*lh;
  let base='',insG='',roofG='',gvG='',ductG='',ventG='',heatG='';const dX=[];
  // ---- the words
  head.forEach(([s,c,w,z],i)=>{base+=T(mx+2,T0+fs+2+i*lh,s,{c,w,fs:z})});
  if(done){const y=T0+fs+2+head.length*lh-fs+2;base+=`<rect x="${f(mx)}" y="${f(y)}" width="90" height="${fs+8}" rx="${(fs+8)/2}" fill="${dk?'#1f6f45':'#e3f4ea'}"/>`+T(mx+45,y+fs+2,'Done right',{a:'middle',c:dk?'#bff0d2':'#1d7a46',w:800,fs:fs-1})}
  // ---- the room under the attic, its walls and ceiling, the joists; the truss behind the cut, faint
  const rx0=xL,rx1=half?W+2:xR;
  insG+=`<rect x="${f(rx0)}" y="${f(yF)}" width="${f(rx1-rx0)}" height="${f(roomH)}" fill="${roomC}"/><rect x="${f(xL-8)}" y="${f(yF)}" width="8" height="${f(roomH)}" fill="${wallC}" stroke="${muted}" stroke-opacity=".5" stroke-width=".8"/>`+(half?'':`<rect x="${f(xR)}" y="${f(yF)}" width="8" height="${f(roomH)}" fill="${wallC}" stroke="${muted}" stroke-opacity=".5" stroke-width=".8"/>`)
    +`<rect x="${f(rx0)}" y="${f(yF)}" width="${f(rx1-rx0)}" height="3" fill="${dry}"/><rect x="${f(rx0)}" y="${f(yF-jh)}" width="${f(rx1-rx0)}" height="${f(jh)}" fill="${wood}" stroke="${woodE}" stroke-width=".8"/>`
    +(narrow&&lay.heat&&!closed&&R<Tg||roomH<56?'':T(xL+8,yB-9,'your home',{c:muted,w:600,fs:fs-1}));
  {const p=[];for(const s of sides)p.push([[xc+s*hw/3,yF-jh],[xc+s*hw*.55,roofY(xc+s*hw*.55)]],[[xc+s*hw/3,yF-jh],[xc,yR]]);base+=`<path d="${p.map(q=>`M${pt(q[0])}L${pt(q[1])}`).join('')}" stroke="${wood}" stroke-opacity="${dk?.22:.28}" stroke-width="${f(cl(k*.9,2,4))}" stroke-linecap="round"/>`}
  // ---- insulation on the attic floor, between and over the joists, cut off by the roof at the eaves
  if(ins>0){let top='';const n=Math.max(30,Math.round(hw/6)),x1=half?W+2:xR;for(let i=0;i<=n;i++){const x=xL+(x1-xL)*i/n,w=a.ins==='batt'?0:(Math.sin(i*1.9)*1.1+Math.sin(i*.7+1)*.8)*cl(k/2.5,.7,1.6);top+=(i?'L':'M')+f(x)+' '+f(itop+w)}
    let tx='';if(a.ins==='batt'){for(let x=xL+cl(hw*.12,24,60);x<x1;x+=cl(hw*.12,24,60))tx+=`M${f(x)} ${f(itop)}V${f(yF)}`}else{const m=Math.round((x1-xL)/14);for(let i=0;i<m;i++){const x=xL+8+((i*37.7)%(x1-xL-16)),y=itop+3+((i*13.3)%Math.max(2,yF-itop-6)),l=cl(k*.9,2.4,5);tx+=`M${f(x)} ${f(y)}q${f(l/2)} ${f(-l*.5)} ${f(l)} 0`}}
    insG+=`<g clip-path="url(#${cid})"><path d="${top}L${f(x1)} ${f(yF)}L${f(xL)} ${f(yF)}Z" fill="${ic[0]}" stroke="${ic[2]}" stroke-width="1"/><path d="${tx}" fill="none" stroke="${ic[2]}" stroke-width="${a.ins==='batt'?.9:.8}" stroke-opacity=".8"/></g>`}
  // ---- the roof: spray foam on its underside in a sealed attic, the rafters, decking and shingles, the radiant barrier
  if(closed){const tf=cl(k*(a.foam==='open'?5.5:3),8,30),fc=a.foam==='open'?(dk?'#7e7660':'#efe3c1'):(dk?'#7b6d47':'#e7d18e'),fe=dk?'#988e72':'#c9b67c';let q='';const n=40;
    for(let i=0;i<=n;i++){const p=along(1-i/n,-1,0),w=Math.sin(i*1.7)*cl(k*.35,.8,2.4);q+=(i?'L':'M')+pt(off(p,nL,-tf-w))}for(let i=1;i<=n;i++){const p=along(i/n,1,0),w=Math.sin(i*2.1)*cl(k*.35,.8,2.4);q+='L'+pt(off(p,nR,-tf-w))}
    roofG+=`<path d="M${f(xL)} ${f(yF-jh)}${q.replace(/^M/,'L')}L${f(xR)} ${f(yF-jh)}L${pt(along(1,1,0))}L${pt(mit(0))}L${pt(along(1,-1,0))}Z" fill="${fc}" stroke="${fe}" stroke-width="1"/>`;
    for(const s of [-1,1]){const w0=s<0?xL:xR;roofG+=`<path d="M${f(w0)} ${f(yF-jh)}L${pt(along(1,s,-tf))}L${pt(along(.85,s,-tf))}L${f(w0-s*hw*.1)} ${f(yF-jh)}Z" fill="${fc}"/>`}
    roofG+=skyCall(half?.36:.3,along(half?.5:.46,-1,-tf*.5),`${a.foam==='open'?'open-cell':'closed-cell'} spray foam`,muted)}
  roofG+=`<path d="${band(0,tR)}" fill="${wood}" stroke="${woodE}" stroke-width="1"/><path d="${band(tR,tR+tD)}" fill="${osb}"/><path d="${band(tR+tD,tT)}" fill="${sh}"/>`;
  {let c='';const st=cl(10/hw,.012,.05);for(const s of [-1,1])for(let fr=st;fr<1+ohx/hw;fr+=st)c+=`M${pt(along(fr,s,tR+tD))}L${pt(along(fr,s,tT))}`;roofG+=`<path d="${c}" stroke="${dk?'#2a2c30':'#3d4146'}" stroke-width=".7" stroke-opacity=".7"/>`}// shingle courses
  if(!closed&&a.rb!=='none'){const t=-1.8,p1=off(EL,nL,t),p2=mit(t),p3=off(ER,nR,t),wv=a.rb==='paint'?cl(k*.7,2.2,3.4):cl(k*1.2,3.4,5.5);let d;
    if(a.rb==='foil'){d='';for(const [A,B] of [[p1,p2],[p2,p3]]){const n=Math.max(8,Math.round(Math.hypot(B[0]-A[0],B[1]-A[1])/24));for(let i=0;i<=n;i++){const t2=i/n,x=A[0]+(B[0]-A[0])*t2,y=A[1]+(B[1]-A[1])*t2+Math.sin(i*Math.PI)*cl(k*.55,1.2,2.8);d+=(d?'L':'M')+f(x)+' '+f(y)}}}
    else d=`M${pt(p1)}L${pt(p2)}L${pt(p3)}`;
    roofG+=`<path d="${d}" fill="none" stroke="${a.rb==='paint'?(dk?'#8e959c':'#b3b9bf'):`url(#${gid})`}" stroke-width="${f(wv)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${dk?'#c9d0d6':'#7d868e'}" stroke-width=".8" transform="translate(0 ${f(wv/2)})"/>`;
    roofG+=skyCall(half?.36:.3,along(half?.5:.46,-1,t-wv*.5),narrow?'radiant barrier':`radiant barrier · ${a.rb==='deck'?'foil-faced decking':a.rb==='foil'?'stapled foil':'spray-on'}`,dk?'#c9d0d6':'#5f6b75',v.power?lh*1.6:0,'radiant barrier')}
  if(sel==='roof'&&!closed&&a.rb==='none'){const t=-2,d=`M${pt(off(EL,nL,t))}L${pt(mit(t))}L${pt(off(ER,nR,t))}`;roofG+=`<path d="${d}" fill="none" stroke="${dk?'#c9d0d6':'#8d969e'}" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"/>`+skyCall(half?.36:.3,along(half?.5:.46,-1,t-1.5),'a radiant barrier would go here',dk?'#c9d0d6':'#5f6b75',v.power?lh*1.6:0,'radiant barrier here')}
  // ---- the eaves: the overhang's soffit board, vented or not, and the air coming in through it
  for(const s of sides){const tip=s<0?EL:ER,wx=s<0?xL-8:xR+8,y=tip[1];ventG+=`<path d="M${f(tip[0])} ${f(y)}H${f(wx)}" stroke="${wood}" stroke-width="${f(cl(k*.9,2.6,4.5))}"/><path d="M${f(tip[0])} ${f(y)}L${pt(off(tip,s<0?nL:nR,tT))}" stroke="${woodE}" stroke-width="2.2"/>`;
    if(v.soffit){let sl='';for(let x=Math.min(tip[0],wx)+3;x<Math.max(tip[0],wx)-2;x+=4)sl+=`M${f(x)} ${f(y-1.6)}v3.2`;ventG+=`<path d="${sl}" stroke="${dk?'#15171a':'#30343a'}" stroke-width="1.2"/>`;
      if(lay.air){const x0=(tip[0]+wx)/2;ventG+=arrow([[x0,y+28],[x0,y+4],[x0-s*4,y-8],along(.82,s,-7)],ATC.intake,2.6,true)}}
    else if(!closed){const xm2=(tip[0]+wx)/2;ventG+=`<path d="M${f(xm2-5)} ${f(y+6)}l10 10M${f(xm2+5)} ${f(y+6)}l-10 10" stroke="${bad}" stroke-width="2.2" stroke-linecap="round"/>`}}
  {const y=rowY(1);if(v.soffit){ventG+=T(xL+6,y,'soffit vents',{c:ATC.intake,w:700});if(!half)ventG+=T(xR-6,y,'soffit vents',{a:'end',c:ATC.intake,w:700})}else if(!closed)ventG+=T(xL+6,y,'no soffit vents',{c:bad,w:700})}
  // ---- up high: the ridge vent, a turbine, box vents, a power fan, a gable vent, and air going out through them
  const vH=closed?a.vent:v,up=(p,len,w=2.6)=>lay.air&&!closed?arrow([[p[0],p[1]],[p[0],p[1]-len]],ATC.exhaust,w,true):'',skyL=(x,y,s,a2)=>T(x,y,closed?s+': seal it':s,{a:a2,c:closed?bad:ATC.exhaust,w:700});
  const vp={turbine:half?.24:.33,box:half?.62:.56,power:half?.43:.42},vs={turbine:sideR,box:sideR,power:-1};
  if(vH.ridge){const c=mit(tT),w=cl(hw*(half?.05:.07),14,30),hh=cl(k*1.4,4,8);ventG+=`<path d="M${f(c[0]-w)} ${f(c[1]+hh*.55)}L${f(c[0]-w*.72)} ${f(c[1]-hh)}H${f(c[0]+w*.72)}L${f(c[0]+w)} ${f(c[1]+hh*.55)}Z" fill="${sh}" stroke="${dk?'#888':'#2c2f33'}" stroke-width="1"/><path d="M${f(c[0]-w*.6)} ${f(c[1]-hh*.15)}H${f(c[0]+w*.6)}" stroke="${dk?'#15171a':'#1f2226'}" stroke-width="1.4" stroke-dasharray="2 2"/>`+up([c[0],c[1]-hh-3],26)+(half?skyL(c[0]-w-8,c[1]-hh-6,'ridge vent','end'):skyL(c[0]+w+8,c[1]-hh-6,'ridge vent','start'))}
  const lab2=(p,dx,dy,s)=>{const sd=p[0]<xc?-1:1;return skyL(p[0]+sd*dx,p[1]+dy,s,sd<0?'end':'start')};
  if(vH.turbine){const p=along(vp.turbine,vs.turbine,tT),r=cl(k*2.4,8,16);ventG+=`<rect x="${f(p[0]-r*.42)}" y="${f(p[1]-r*.7)}" width="${f(r*.84)}" height="${f(r*.75)}" fill="${dk?'#9aa1a8':'#aab2ba'}"/><path d="M${f(p[0]-r)} ${f(p[1]-r*.7)}a${f(r)} ${f(r)} 0 0 1 ${f(2*r)} 0Z" fill="${dk?'#b7bec5':'#cfd5db'}" stroke="#6d737a" stroke-width="1"/><path d="M${f(p[0]-r*.5)} ${f(p[1]-r*.8)}v${f(-r*.6)}M${f(p[0])} ${f(p[1]-r*.8)}v${f(-r*.85)}M${f(p[0]+r*.5)} ${f(p[1]-r*.8)}v${f(-r*.6)}" stroke="#6d737a" stroke-width=".9"/>`+up([p[0],p[1]-r*1.8],22)+lab2(p,r+6,-r*1.2,'turbine')}
  if(vH.box){const p=along(vp.box,vs.box,tT),w=cl(k*2.6,9,18),hh=cl(k*1.6,5,10);ventG+=`<path d="M${f(p[0]-w)} ${f(p[1]+2)}L${f(p[0]-w*.65)} ${f(p[1]-hh)}H${f(p[0]+w*.65)}L${f(p[0]+w)} ${f(p[1]+2)}Z" fill="${sh}" stroke="${dk?'#888':'#2c2f33'}" stroke-width="1"/>`+up([p[0],p[1]-hh-3],22)+lab2(p,w+6,-hh+2,'box vent')}
  if(vH.power){const p=along(vp.power,vs.power,tT),q=along(vp.power,vs.power,-4),w=cl(k*2.8,10,19);ventG+=`<path d="M${f(p[0]-w)} ${f(p[1]+1)}a${f(w)} ${f(w*.7)} 0 0 1 ${f(2*w)} 0Z" fill="${dk?'#9aa1a8':'#c5ccd3'}" stroke="#6d737a" stroke-width="1"/><circle cx="${f(q[0])}" cy="${f(q[1]+w*.5)}" r="${f(w*.55)}" fill="none" stroke="${muted}" stroke-width="1.1"/><path d="M${f(q[0]-w*.38)} ${f(q[1]+w*.12)}L${f(q[0]+w*.38)} ${f(q[1]+w*.88)}M${f(q[0]+w*.38)} ${f(q[1]+w*.12)}L${f(q[0]-w*.38)} ${f(q[1]+w*.88)}" stroke="${muted}" stroke-width="1.1"/>`+up([p[0],p[1]-w*.8],24,3.2)+lab2(p,w+6,-w*.4,'power fan')}
  if(vH.gable){const gw=cl(hw*.1,22,46),gh=cl(Hp*.16,12,30),cy=yR+Math.max(gh/2+tT*.4+6,Hp*.2),aw=cl(hw*.07,14,30);let sl='';for(let i=1;i<5;i++)sl+=`M${f(xc-gw/2+2)} ${f(cy-gh/2+i*gh/5)}H${f(xc+gw/2-2)}`;
    gvG=`<rect x="${f(xc-gw/2)}" y="${f(cy-gh/2)}" width="${f(gw)}" height="${f(gh)}" fill="${dk?'#2c2f33':'#f4f1ea'}" stroke="${muted}" stroke-width="1.2"/><path d="${sl}" stroke="${muted}" stroke-width="1.1"/>`+(lay.air&&!closed?arrow([[xc-gw/2-3,cy],[xc-gw/2-aw,cy-6]],ATC.exhaust,2.2,true)+(half?'':arrow([[xc+gw/2+3,cy],[xc+gw/2+aw,cy-6]],ATC.exhaust,2.2,true)):'')
      +(()=>{const uTop=Math.min(yF-jh,itop+1)-3-cl(20*k,26,90),tw=9*fs*.56,lx=xc-gw/2-aw-6;const gl=closed?'gable vent: seal it':'gable vent',gc=closed?bad:ATC.exhaust;if(cy+gh/2+fs+6<uTop-4)return T(xc,cy+gh/2+fs+3,gl,{a:'middle',c:gc,w:700});
        if(lx-tw>xc-hw*((cy-yR)/Hp)+8)return T(lx,cy+4,gl,{a:'end',c:gc,w:700});return skyCall(.12,[xc-gw/2+3,cy-gh/2+3],gl,gc,vH.ridge?lh*1.8:0)})()}
  // the air's path: in low at the soffits, up along the underside of the deck, out where the exhaust is
  if(lay.air&&v.soffit&&(v.ridge||v.turbine||v.box||v.power||v.gable)){const ex2=v.ridge?['r']:v.gable?['g']:v.turbine?['turbine']:v.box?['box']:['power'];
    for(const s of sides){let to;if(ex2[0]==='r')to=[xc-s*cl(hw*.03,6,14),yR+tR*.3+10];else if(ex2[0]==='g')to=[xc-s*(cl(hw*.1,22,46)/2+4),yR+Math.max(cl(Hp*.16,12,30)/2+tT*.4+6,Hp*.2)];else{const q=along(vp[ex2[0]],vs[ex2[0]],-8);if(Math.sign(q[0]-xc)!==s&&!half)continue;to=q}
      const a1=along(.76,s,-9),a2=along(.32,s,-9);ventG+=`<g opacity=".85">${arrow(Math.abs(a2[0]-xc)>Math.abs(to[0]-xc)?[a1,a2,to]:[a1,to],ATC.intake,1.8,true)}</g>`}}
  // ---- the unit on its platform, and the ducts the way they sit
  if(lay.ducts){const uw=cl(hw*(half?.16:.22),48,120),uh=cl(20*k,26,90),py=Math.min(yF-jh,itop+1),ux=half?xc-uw*.15:xc;ductG+=`<rect x="${f(ux-uw*.65)}" y="${f(py-3)}" width="${f(uw*1.3)}" height="3" fill="${osb}"/><rect x="${f(ux-uw/2)}" y="${f(py-3-uh)}" width="${f(uw)}" height="${f(uh)}" rx="2" fill="${dk?'#5d636b':'#e9ebee'}" stroke="${muted}" stroke-width="1.1"/><path d="M${f(ux-uw*.32)} ${f(py-3-uh*.62)}h${f(uw*.64)}M${f(ux-uw*.32)} ${f(py-3-uh*.45)}h${f(uw*.64)}" stroke="${muted}" stroke-opacity=".6" stroke-width="1"/>`;
    const r=cl(4.2*k,7,22),jac=dk?'#8c929a':'#d3d7dc',jacE=dk?'#c3c8ce':'#6d737a',core=dk?'#2b2e33':'#4a4f56',strap=dk?'#c9ccd1':'#2a2d31';
    const duct=(x,yc,rx2,ry)=>`<ellipse cx="${f(x)}" cy="${f(yc)}" rx="${f(rx2)}" ry="${f(ry)}" fill="${jac}" stroke="${jacE}" stroke-width="1.2"/><ellipse cx="${f(x)}" cy="${f(yc)}" rx="${f(Math.max(2,rx2-r*.42))}" ry="${f(Math.max(1.2,ry-r*.42))}" fill="${core}"/>`+(ry<r*.86?`<path d="M${f(x-rx2*.78)} ${f(yc-ry+1)}l${f(r*.25)} ${f(r*.2)}M${f(x+rx2*.78)} ${f(yc-ry+1)}l${f(-r*.25)} ${f(r*.2)}" stroke="#000" stroke-opacity=".5" stroke-width="1"/>`:'');
    const drop=(x,y,sc=1)=>`<path d="M${f(x)} ${f(y)}q${f(3.2*sc)} ${f(4.2*sc)} 0 ${f(5.8*sc)}q${f(-3.2*sc)} ${f(-1.6*sc)} 0 ${f(-5.8*sc)}Z" fill="${ATC.water}"/>`;
    const rest=Math.min(itop+r*.3,yF-jh),dmark=(x,rx2)=>dX.push([x,rx2]);// lying down: sunk into the insulation a little, never below the joist tops
    const squeeze=(x0,dir,n)=>{const out=[];let x=x0;for(let i=0;i<n;i++){let rx2=r,ry=r;for(let it=0;it<3;it++){const room=rest-(roofY(x)+1.5);ry=Math.max(r*.45,Math.min(r,room/2));rx2=r+(r-ry)*.7;if(i)x=out[i-1][0]+dir*(out[i-1][1]+rx2)*.96}out.push([x,rx2,ry])}return out};
    if(tight&&!done&&(o.tightN==null||o.tightN>0)){const groups=half?[squeeze(xc-hw*.6,-1,3)]:[squeeze(xc-hw*.58,-1,3),squeeze(xc+hw*.62,1,2)];let wet='';
      for(const g of groups){g.forEach(([x,rx2,ry])=>{ductG+=duct(x,rest-ry,rx2,ry);dmark(x,rx2)});for(let i=0;i<g.length-1;i++){const xm2=g[i][0]+(g[i+1][0]-g[i][0])*g[i][1]/(g[i][1]+g[i+1][1]),yy=rest-Math.min(g[i][2],g[i+1][2]);
        wet+=drop(xm2-1,yy-2,cl(k/2.6,.8,1.6))+drop(xm2+2,yy+Math.min(g[i][2],g[i+1][2])*.9,cl(k/3.2,.7,1.3))+`<ellipse cx="${f(xm2)}" cy="${f(rest+3)}" rx="${f(r*.8)}" ry="${f(r*.2)}" fill="${ATC.water}" fill-opacity=".35"/>`}}
      ductG+=wet}
    else{const X=tight?[uw/2+r*1.6,uw/2+r*3.9]:[hw*.34,hw*.5];for(const s of sides)for(const dxp of X){const x=(half?ux:xc)+s*dxp,rf=roofY(x),space=rest-rf;
      dmark(x,r);if(tight||space<r*4.2)ductG+=duct(x,rest-r,r,r)+`<path d="M${f(x-r*1.05)} ${f(rest-r*.4)}q${f(r*1.05)} ${f(r*.85)} ${f(r*2.1)} 0" fill="none" stroke="${strap}" stroke-width="1.5"/>`;
      else{const yc=Math.min(rest-r*1.3,rf+space*.5);ductG+=`<path d="M${f(x-r*.42)} ${f(rf+2)}L${f(x-r*.95)} ${f(yc)}M${f(x+r*.42)} ${f(rf+2)}L${f(x+r*.95)} ${f(yc)}" stroke="${strap}" stroke-width="1.6"/>`+duct(x,yc,r,r)+`<path d="M${f(x-r*1.05)} ${f(yc+1)}q${f(r*1.05)} ${f(r*1.3)} ${f(r*2.1)} 0" fill="none" stroke="${strap}" stroke-width="1.8"/>`}}}}
  // the target, and a ruler stuck in the insulation with where it is now (between the ducts)
  {const fr=[.64,.76,.5,.86,.36].find(fr=>dX.every(([x,r2])=>Math.abs(xc+sideR*hw*fr-x)>r2+16))||.64,rx=xc+sideR*hw*fr;if(!closed)dX.push([rx,6]);
  if(!closed){insG+=`<g clip-path="url(#${cid})"><path d="M${f(xL)} ${f(yT)}H${f(half?W:xR)}" stroke="${tgt}" stroke-width="1.8" stroke-dasharray="7 5"/></g>`;
    const rTop=Math.max(Math.min(itop,yT)-12,roofY(rx)+4);let tk='';for(let i=2;yF-i*k>rTop+2;i+=2)tk+=`M${f(rx-4)} ${f(yF-i*k)}h${i%6===0?8:4.5}`;
    insG+=`<rect x="${f(rx-4)}" y="${f(rTop)}" width="8" height="${f(yF-rTop)}" rx="1" fill="#f2c94c" stroke="#8a6d1e" stroke-width=".8"/><path d="${tk}" stroke="#5c4810" stroke-width=".8"/>`+(ins>0?`<path d="M${f(rx-8)} ${f(itop)}h16" stroke="${ink}" stroke-width="2.4"/>`:'')}
  if(jShow&&roomH>=64){const jx=rx-sideR*18;insG+=arrow([[jx,rowY(2)-fs+2],[jx,yF-jh+2]],muted,1.4)+T(jx+(sideR<0?6:-6),rowY(2),'joists',{a:sideR<0?'start':'end',c:muted,w:700,fs:fs-1})}}
  // ---- heat: the sun on the roof, the hot deck radiating down (or a radiant barrier turning it back), heat through a thin ceiling into the rooms
  const clearFr=(s,n)=>{const c=[.16,.24,.66,.76,.86,.42,.56].map(fr=>[fr,Math.min(1e9,...dX.map(([x,rr])=>Math.abs(xc+s*hw*fr-x)-rr))]);return c.filter(q=>q[1]>cl(k*3,10,26)).slice(0,n).map(q=>q[0]).sort((p,q)=>p-q)};
  if(lay.heat){const sr=cl(W*.016,9,14),sx=W-mx-sr*1.9,sy=T0+sr*1.9;let rays='';for(let i=0;i<10;i++){const an=i/10*Math.PI*2;rays+=`M${pt([sx+Math.cos(an)*sr*1.35,sy+Math.sin(an)*sr*1.35])}L${pt([sx+Math.cos(an)*sr*1.85,sy+Math.sin(an)*sr*1.85])}`}
    heatG+=`<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="#f6c343"/><path d="${rays}" stroke="#f6c343" stroke-width="2" stroke-linecap="round"/>`;
    const hy0=stack?T0+headH+4+fs:T0+fs+2;heatL.forEach(([s,c],i)=>{heatG+=T(stack?W-mx:sx-sr*2.4,hy0+i*lh+(stack&&i===0?0:0),s,{a:'end',c,w:700,fs:fs-1})});
    if(!closed){if(a.rb==='none'){roofG+=`<path d="${interior}" fill="url(#${hid})"/>`;for(const s of sides)for(const fr of clearFr(s,half?3:2)){const p=along(fr,s,-7),len=Math.min(cl(Hp*.26,18,64),itop-p[1]-6);if(len>12)heatG+=wavy(p[0],p[1],p[0]-s*len*.12,p[1]+len,heat,1.9)}}
      else for(const s of sides)for(const fr of clearFr(s,half?2:1)){const p=along(fr,s,-4),len=cl(Hp*.15,12,32);heatG+=wavy(p[0]-s*3,p[1]+len,p[0],p[1]+3,heat,1.6)+`<path d="M${f(p[0]-9)} ${f(p[1]+len+4)}l9 -5l9 5" fill="none" stroke="${heat}" stroke-width="1.4" stroke-opacity=".75"/>`}}
    const nH=closed||R>=Tg?0:R>=Tg*.8?1:R>=Tg*.5?2:R>0?3:4;if(nH){const sw=(v.soffit||!closed?tw(v.soffit?'soffit vents':'no soffit vents',fs):0)+22,lo=xL+sw,hi=half?W-14:xR-(v.soffit?sw:14),span=Math.min(hi-lo-20,half?W*.45:hw*.42),c0=(lo+hi)/2;let hh='';if(yB-fs-14-(yF+5)>=18)for(let i=0;i<nH;i++){const x=c0+(nH>1?(i/(nH-1)-.5)*span:0);hh+=wavy(x,yF+5,x,yB-fs-14,heat,1.8)}
      insG+=hh+T(c0,yB-9,nH>2?'heat coming through the ceiling':'some heat through the ceiling',{a:'middle',c:heat,w:700,fs:fs-1})}}
  let effG='';if(bandH){const bx0=xL-4,bx1=(half?W-mx:xR+4),bw=bx1-bx0,by=yB+16,cap=LD.cap,segs=[[LD.ceil,heat,'ceiling'],[LD.duct,dk?'#f0b060':'#e8963a','ducts'],[LD.lost+LD.pull,dk?'#e07070':'#9b2c2c','lost']],tw2=(s2)=>s2.length*(fs-2)*.56;
    let x=bx0,bar='',labs='';const sc=bw/Math.max(cap,LD.total);for(const [v,c,n] of segs){if(v<=0)continue;const w=v*sc;bar+=`<rect x="${f(x)}" y="${f(by)}" width="${f(w)}" height="12" fill="${c}"/>`;const t2=`${n} ${Math.round(v/cap*100)}%`;if(tw2(t2)+6<w)labs+=T(x+3,by+26,t2,{c,w:700,fs:fs-2});x+=w}
    const left=Math.max(0,cap-LD.total);if(left>0){const w=left*sc;bar+=`<rect x="${f(x)}" y="${f(by)}" width="${f(w)}" height="12" fill="${ATC.intake}" fill-opacity=".85"/>`;const t2=`for the house ${Math.round(left/cap*100)}%`;if(tw2(t2)+6<w)labs+=T(x+w-3,by+26,t2,{a:'end',c:ATC.intake,w:700,fs:fs-2})}
    effG=`<rect x="${f(bx0-2)}" y="${f(by-fs-8)}" width="${f(bw+4)}" height="${f(fs+42)}" fill="transparent"/>`+T(bx0,by-5,`Your ${S.tons||3}-ton system on a ${ATT_OUT}°F afternoon`,{c:muted,w:700,fs:fs-1})+T(bx1,by-5,LD.total>cap?'the attic takes more than it can do':`${done?'done right, ':''}the attic takes ${LD.pct}%`,{a:'end',c:LD.pct>=25?heat:ink,w:800,fs:fs-1})+`<g clip-path="inset(0 round 6px)">${bar}</g><rect x="${f(bx0)}" y="${f(by)}" width="${f(bw)}" height="12" rx="6" fill="none" stroke="${muted}" stroke-opacity=".4"/>`+labs}
  const hasSel=!!sel&&sel!=='eff';
  return `<svg class="attbig${hasSel?' hassel':''}" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}" role="group" aria-label="Cutaway of the attic: tap a part to pull it up"><defs>${defs}</defs>`
    +grp('',base)+grp('ins',insG)+grp('roof',roofG)+grp('vent',gvG)+grp(tight?'tight':'ducts',ductG)+grp('vent',ventG)+grp('roof',heatG)+grp('eff',effG)+`</svg>`}
