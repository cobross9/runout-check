function outCtlSVG(W,H,o={}){
  const dk=isDarkUI(),show=!!o.show,sel=o.sel||'',cur=S.unitIx|0,narrow=W<560,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hx=h=>{h=String(h);if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))},cm=(a,b,t)=>'#'+hx(a).map((v,i)=>Math.round(v+(hx(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
  const st=c=>ostat(c),qs=c=>st(c)==='attn'?oqOf(c):[],r=outRec(S),wire=r.side==='wire',pc0=(OUT_PAINT[outFin(S)]||OUT_PAINT.gray)[0],pc=dk?cm(pc0,'#1c1f23',0.36):pc0;
  const C={bad:dk?'#ff8a78':'#c4553b',warn:dk?'#ffcf6b':'#c98a12',good:dk?'#6fe0a0':'#1f9d55',pow:'#ffd23f',powC:'#fff6c8',lv:'#56c8ff',lvC:'#d9f4ff',edge:dk?'#0d0f11':'#2a2e33'};
  // the play: where the cycle is (T, seconds since it started), each piece's delay from it
  const story=ocStory(),E=story.E,run=!!CDEMO,still=run&&rm,Tn=run?(still?E.end+1:Math.max(0,(performance.now()-CDEMO.t0)/1000)):0,done=run&&(CDEMO.done||Tn>=E.end);
  const live=run&&!still&&!done,dl=t=>(t-Tn).toFixed(3)+'s',win=(a,b)=>live?` class="ocw" style="animation-delay:${dl(a)},${dl(b==null?1e4:b)}"`:'',on1=a=>live?` class="ocin" style="animation-delay:${dl(a)}"`:'';
  // how things stand in a frame held still (reduced motion, or the cycle over): running (or as it ends)
  const heldClosed=still?!story.coil&&!story.ants:done?!!story.stuck:false;
  // the frame: the plate's working part, fit to the box between the header and the buttons, clear of the rails
  const L=narrow?8:98,R=W-(narrow?62:72),T=(o.top??56)+(narrow?46:8),B=H-(o.bottom??56)-(narrow?6:64),u0=narrow?-0.3:-0.8,u1=narrow?10.0:10.4,v0=narrow?-3.9:-4.6,v1=12.3;// (v163: lower, for the wires coming in under the shelf)
  const cardRoom=narrow&&o.tight&&live?Math.max(...story.cards.map(c2=>18+16.8+Math.ceil(txtW(c2[2],13,500)/(W-52)+0.25)*17.94+10))+8:0;
  const k=Math.max(6,Math.min((R-L)/(u1-u0),(B-cardRoom-T)/(v1-v0))),ox=(L+R)/2-k*(u0+u1)/2,oy=(T+B-cardRoom)/2+k*(v0+v1)/2;
  const X=u=>ox+u*k,Y=v=>oy-v*k,f=n=>n.toFixed(1),P2=(u,v)=>f(X(u))+' '+f(Y(v)),pp=a=>'M'+a.map(p=>P2(p[0],p[1])).join('L')+'Z';
  const rr=(a,b,c,d,rad,fill,ex='')=>`<rect x="${f(X(Math.min(a,c)))}" y="${f(Y(Math.max(b,d)))}" width="${f(Math.abs(c-a)*k)}" height="${f(Math.abs(d-b)*k)}" rx="${f(rad*k)}" fill="${fill}" ${ex}/>`;
  const sw=Math.max(.6,.035*k).toFixed(2),eg=c=>`stroke="${cm(c,'#000000',.45)}" stroke-width="${sw}"`;
  const screw=(u,v,rad,a=0.6,col='#dfe3e6')=>{const x=X(u),y=Y(v),R2=rad*k,dx=Math.cos(a)*R2*0.72,dy=Math.sin(a)*R2*0.72;return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R2)}" fill="${col}" ${eg(col)}/><circle cx="${f(x-R2*0.25)}" cy="${f(y-R2*0.28)}" r="${f(R2*0.45)}" fill="#ffffff" fill-opacity=".45"/><path d="M${f(x-dx)} ${f(y-dy)}L${f(x+dx)} ${f(y+dy)}" stroke="#4b5157" stroke-width="${f(Math.max(.8,R2*0.28))}" stroke-linecap="round"/>`};
  const cscr=(u,v,rad,a)=>{const x=X(u),y=Y(v),R2=rad*k,dx=Math.cos(a+Math.PI/2)*R2*0.48,dy=Math.sin(a+Math.PI/2)*R2*0.48;return screw(u,v,rad,a,'#e3e6e9')+`<path d="M${f(x-dx)} ${f(y-dy)}L${f(x+dx)} ${f(y+dy)}" stroke="#4b5157" stroke-width="${f(Math.max(.8,R2*0.24))}" stroke-linecap="round"/>`};
  const tx=(u,v,s,fs,col,ex='')=>`<text x="${f(X(u))}" y="${f(Y(v))}" font-size="${f(fs*k)}" fill="${col}" ${ex}>${s}</text>`;
  // a smooth path through points (rounded corners), for wires and their flow
  const sm=(a,rad=0.45)=>{let d='M'+P2(a[0][0],a[0][1]);for(let i=1;i<a.length-1;i++){const A=a[i-1],Bp=a[i],Cp=a[i+1],la=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]),lc=Math.hypot(Cp[0]-Bp[0],Cp[1]-Bp[1]);if(la<1e-6||lc<1e-6){d+='L'+P2(Bp[0],Bp[1]);continue}
      const q=Math.min(rad,la/2,lc/2);d+='L'+P2(Bp[0]-(Bp[0]-A[0])/la*q,Bp[1]-(Bp[1]-A[1])/la*q)+'Q'+P2(Bp[0],Bp[1])+' '+P2(Bp[0]+(Cp[0]-Bp[0])/lc*q,Bp[1]+(Cp[1]-Bp[1])/lc*q)}return d+'L'+P2(a[a.length-1][0],a[a.length-1][1])};
  const wr=(a,col,w=0.17,rad)=>{const d=sm(a,rad),W2=w*k,hl=cm(col,'#ffffff',.55);return `<path d="${d}" stroke="#000000" stroke-opacity=".28" stroke-width="${f(W2*1.25)}" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${f(W2*0.35)} ${f(W2*0.5)})"/>`
    +`<path d="${d}" stroke="${cm(col,'#000000',.45)}" stroke-width="${f(W2*1.18)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${f(W2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    +`<path d="${d}" stroke="${hl}" stroke-opacity=".7" stroke-width="${f(W2*0.28)}" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${f(-W2*0.18)} ${f(-W2*0.22)})"/>`};
  const Wc={k:'#1d2023',w:'#eceae4',r:'#c8302a',g:'#2f8f47',y:'#e3bd1c',b:'#2f6fd0',n:'#7a4b2a',p:'#7d42a3',bn:'#8a5a34'};
  let defs='',s='';const gid=n=>'oc'+n+cur;
  // ---- the cabinet round the opening: the unit's back panel on the left, its side and the coil on the right, the top's underside up top
  {const bk=cm(pc,'#000000',dk?0.45:0.28),sd=cm(pc,'#000000',dk?0.35:0.17),cs=dk?'#2c3035':'#4b5056';
    s+=`<rect x="0" y="0" width="${W}" height="${H}" fill="${dk?'#16181b':'#d9dcdf'}"/>`;
    s+=`<rect x="0" y="0" width="${f(X(-0.35))}" height="${H}" fill="${bk}"/><rect x="${f(X(-0.35))}" y="0" width="${f(0.35*k)}" height="${H}" fill="${cm(bk,'#000000',.25)}"/>`;
    s+=`<rect x="${f(X(9.6))}" y="0" width="${f(0.9*k)}" height="${H}" fill="${sd}"/><rect x="${f(X(10.5))}" y="0" width="${f(Math.max(0,W-X(10.5)))}" height="${H}" fill="${cs}"/>`;
    if(wire){let d='';for(let u=10.75;X(u)<W+4;u+=0.46)d+=`M${f(X(u))} 0V${H}`;s+=`<path d="${d}" stroke="${dk?'#a9afb5':'#eceeef'}" stroke-width="${f(Math.max(.6,.07*k))}" fill="none"/>`;let b='';for(let v=-2;v<16;v+=4.8)b+=`M${f(X(10.55))} ${f(Y(v))}H${W}`;s+=`<path d="${b}" stroke="${dk?'#a9afb5':'#eceeef'}" stroke-width="${f(Math.max(.8,.12*k))}" fill="none"/>`}
    else{let d='',h='';for(let v=-3.4;v<16;v+=1.3){d+=`M${f(X(10.75))} ${f(Y(v))}H${W}`;h+=`M${f(X(10.75))} ${f(Y(v+0.32))}H${W}`}s+=`<path d="${d}" stroke="${cm(sd,'#000000',.22)}" stroke-width="${f(0.5*k)}" fill="none"/><path d="${h}" stroke="${cm(sd,'#ffffff',.18)}" stroke-width="${f(Math.max(.6,.06*k))}" fill="none"/>`}
    s+=`<path d="M${f(X(9.6))} 0V${H}" stroke="${cm(sd,'#ffffff',.25)}" stroke-width="${f(Math.max(1,.06*k))}"/>`}
  // ---- the plate: galvanized, its spangle, a knockout or two, the slots stamped in it; a shadow under the top
  {const g0=dk?'#7b838b':'#ccd2d7',g1=dk?'#6a727a':'#b9c0c6';defs+=`<linearGradient id="${gid('pl')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset=".55" stop-color="${g0}"/><stop offset="1" stop-color="${cm(g0,'#000000',.06)}"/></linearGradient>`;
    s+=`<rect x="${f(X(0))}" y="${f(Y(16))}" width="${f(9.6*k)}" height="${f(16*k)}" fill="url(#${gid('pl')})"/>`;
    let sp='';for(let i=0;i<46;i++){const u=0.2+((i*0.618)%1)*9.2,v=0.4+((i*0.381)%1)*15,rx=(0.25+((i*0.27)%1)*0.5)*k;sp+=`<ellipse cx="${f(X(u))}" cy="${f(Y(v))}" rx="${f(rx)}" ry="${f(rx*0.7)}" transform="rotate(${(i*37)%180} ${f(X(u))} ${f(Y(v))})"/>`}
    s+=`<g fill="#ffffff" fill-opacity="${dk?.05:.16}">${sp}</g>`;
    s+=rr(8.3,8.7,8.52,9.9,0.1,dk?'#2a2e32':'#4a5056',`stroke="${cm(g0,'#ffffff',.4)}" stroke-width="${sw}"`)+rr(8.85,8.7,9.07,9.6,0.1,dk?'#2a2e32':'#4a5056',`stroke="${cm(g0,'#ffffff',.4)}" stroke-width="${sw}"`);
    s+=`<rect x="${f(X(0))}" y="${f(Y(16))}" width="${f(9.6*k)}" height="${f(Math.max(0,Y(12.9)-Y(16)))}" fill="#000000" fill-opacity=".12"/>`}
  const whip=[2.0,-1.05],cH=[8.75,0.95],psG=[narrow?5.5:6.25,-1.05],jE=[psG[0]+0.3,-0.75],nR=[psG[0]+0.75,-0.55],nW=[psG[0]-0.4,-0.45],lvN=nR,ENT={};
  // ---- the shelf: its top seen from a little above, its front edge curved round the corner, its lip; under it, the dark of the valves' corner
  const shF=u=>-0.55-1.55*Math.sin(Math.PI*Math.max(0,Math.min(1,u/9.6)));
  {const top=[],lip=[];for(let i=0;i<=24;i++){const u=-0.35+i/24*9.95;top.push([u,shF(u)])}
    {const vc=cm(pc,'#000000',dk?0.55:0.42);defs+=`<linearGradient id="${gid('vs')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
      s+=`<rect x="${f(X(-0.35))}" y="${f(Y(-0.6))}" width="${f(9.95*k)}" height="${f(Math.max(0,H-Y(-0.6)))}" fill="${vc}"/><rect x="${f(X(-0.35))}" y="${f(Y(-0.6))}" width="${f(9.95*k)}" height="${f(2.6*k)}" fill="url(#${gid('vs')})"/>`}
    // ---- (v163) from the user: the wires seen coming in from the bottom. Under the shelf, from the bottom of the view: the whip (the high
    //      voltage, 240 V from the disconnect), gray liquid-tight straight up into its connector (the connector's sealing nut and hex body
    //      under the shelf, its locknut on top), a stretch of its jacket cut away to show the black, the white and the green inside; and the
    //      furnace's 18/3 (the low voltage, 24 V, its brown jacket) up into its grommet. The shelf's lip goes over their tops (ENT: their
    //      paths, for How it works's flows, and where their signs go)
    {const vB=(oy-H)/k-0.4,eT=u=>shF(u)-0.34,wx=whip[0],wT=eT(wx),hw=0.39*k,cx=X(wx),gw=gid('wj'),gz=gid('wz');
      defs+=`<linearGradient id="${gw}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#454b51"/><stop offset=".26" stop-color="#959ca3"/><stop offset=".45" stop-color="#c8cdd1"/><stop offset=".7" stop-color="#838a91"/><stop offset="1" stop-color="#40464c"/></linearGradient>`
        +`<linearGradient id="${gz}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c848b"/><stop offset=".3" stop-color="#dfe3e6"/><stop offset=".5" stop-color="#f3f5f6"/><stop offset=".78" stop-color="#a7afb5"/><stop offset="1" stop-color="#6b737a"/></linearGradient>`;
      const c0=wT-0.6,cA=c0-0.55,cB=Math.max(vB+0.5,cA-1.15),win=cB<cA-0.5;
      const jk=(v1,v2)=>v1>v2?`<rect x="${f(cx-hw)}" y="${f(Y(v1))}" width="${f(2*hw)}" height="${f(Y(v2)-Y(v1))}" fill="url(#${gw})"/>`:'';
      let w='',rb='',rh='';
      w+=jk(c0,win?cA:vB)+(win?jk(cB,vB):'');
      for(let v=c0-0.06;v>vB;v-=0.105){if(win&&v<cA+0.03&&v>cB-0.03)continue;rb+=`M${f(cx-hw)} ${f(Y(v))}L${f(cx+hw)} ${f(Y(v-0.045))}`;rh+=`M${f(cx-hw*0.8)} ${f(Y(v)+0.022*k)}L${f(cx+hw*0.8)} ${f(Y(v-0.045)+0.022*k)}`}
      w+=`<path d="${rb}" stroke="#2c3136" stroke-opacity=".42" stroke-width="${f(Math.max(.6,.028*k))}" fill="none"/><path d="${rh}" stroke="#ffffff" stroke-opacity=".22" stroke-width="${f(Math.max(.5,.02*k))}" fill="none"/>`;
      if(win){// cut away: its inside, the three wires up through it, the cut edges (the lower one's ring seen from a little above)
        w+=`<rect x="${f(cx-hw*0.84)}" y="${f(Y(cA))}" width="${f(hw*1.68)}" height="${f(Y(cB)-Y(cA))}" fill="#202428"/>`
          +`<ellipse cx="${f(cx)}" cy="${f(Y(cB))}" rx="${f(hw)}" ry="${f(0.085*k)}" fill="#7b8389"/><ellipse cx="${f(cx)}" cy="${f(Y(cB))}" rx="${f(hw*0.8)}" ry="${f(0.065*k)}" fill="#202428"/>`;
        [[-0.18,Wc.k],[0,Wc.w],[0.18,Wc.g]].forEach(([du,col])=>{const x=X(wx+du),ww=0.15*k;w+=`<rect x="${f(x-ww/2)}" y="${f(Y(cA)-1)}" width="${f(ww)}" height="${f(Y(cB)-Y(cA)+0.03*k)}" rx="${f(ww/2)}" fill="${col}" stroke="${cm(col,'#000000',.45)}" stroke-width="${f(Math.max(.5,.012*k))}"/><rect x="${f(x-ww*0.3)}" y="${f(Y(cA))}" width="${f(ww*0.22)}" height="${f(Y(cB)-Y(cA))}" fill="#ffffff" fill-opacity=".38"/>`});
        w+=`<rect x="${f(cx-hw)}" y="${f(Y(cA)-0.03*k)}" width="${f(2*hw)}" height="${f(0.05*k)}" fill="#5b6269"/><rect x="${f(cx-hw*0.84)}" y="${f(Y(cA)+0.02*k)}" width="${f(hw*1.68)}" height="${f(0.09*k)}" fill="#000000" fill-opacity=".35"/>`}
      // the connector under the shelf: the sealing nut on the conduit, the hex body over it
      const nut=(v1,v2,hx,fill,facets)=>`<rect x="${f(cx-hx*k)}" y="${f(Y(v1))}" width="${f(2*hx*k)}" height="${f(Y(v2)-Y(v1))}" rx="${f(0.03*k)}" fill="${fill}" stroke="#4c5359" stroke-width="${f(Math.max(.6,.02*k))}"/>`+facets.map(du=>`<path d="M${f(X(wx+du))} ${f(Y(v1)+1)}V${f(Y(v2)-1)}" stroke="#4c5359" stroke-opacity=".55" stroke-width="${f(Math.max(.5,.016*k))}"/>`).join('');
      w+=nut(wT-0.32,c0,0.47,`url(#${gz})`,[-0.32,-0.16,0,0.16,0.32])+nut(wT+0.05,wT-0.32,0.56,`url(#${gz})`,[-0.28,0.28]);
      s+=`<g class="ocent hv" aria-hidden="true">${w}</g>`;
      // the 18/3 up from the bottom into its grommet (its underside under the shelf)
      const gT=eT(psG[0]),lvB=qs('owir').includes('lv'),cab=[[psG[0]+0.95,vB],[psG[0]+0.9,vB+(gT-vB)*0.35],[psG[0]+0.15,gT-0.75],[psG[0],gT-0.2],[psG[0],gT+0.06]];
      s+=`<g class="ocent lv" aria-hidden="true">${wr(cab,lvB?'#8a7f74':'#9e7c66',0.2,0.55)}<ellipse cx="${f(X(psG[0]))}" cy="${f(Y(gT+0.02))}" rx="${f(0.25*k)}" ry="${f(0.085*k)}" fill="#1c1e21"/></g>`;
      ENT.hv=[[wx,vB],[wx,wT]];ENT.lv=cab;ENT.hvS=Math.max(v0+0.4,cA-0.45);ENT.lvS=Math.max(v0+0.25,gT-1.1);ENT.zx=cx-hw-0.25*k}
    for(let i=24;i>=0;i--)lip.push([top[i][0],top[i][1]-0.36]);
    s+=`<path d="${pp([[-0.35,0],[9.6,0]].concat(top.slice().reverse()))}" fill="${dk?'#8a9198':'#c5cacf'}"/><path d="${pp(top.concat(lip))}" fill="${dk?'#4f565d':'#8c939a'}"/>`;
    s+=`<path d="M${P2(-0.35,0)}L${P2(9.6,0)}" stroke="#000000" stroke-opacity=".25" stroke-width="${f(Math.max(1,.08*k))}"/>`;
    let du='';for(let i=0;i<18;i++){const u=0.4+((i*0.53)%1)*8.6,v=-0.15-((i*0.71)%1)*(-shF(u)-0.35);du+=`<circle cx="${f(X(u))}" cy="${f(Y(v))}" r="${f((0.05+((i*0.37)%1)*0.06)*k)}"/>`}
    s+=`<g fill="${dk?'#5b5246':'#9a8f7e'}" fill-opacity=".55">${du}</g>`}
  // ---- what's on the shelf: the whip's connector up through it (its locknut, its bushing); the grommet the furnace's 18/3 comes up
  //      through (its slack coiled outside the unit), its two splices; low on the plate's right, the grommeted hole the
  //      compressor's leads go through (and the pressure switches' lead, in and back out)
  // (v140: the 18/3 up through the shelf's far side from the whip; a little nearer the middle on a narrow screen, its splices clear of the signs)
  {const ell=(c,rx,ry,fill,ex='')=>`<ellipse cx="${f(X(c[0]))}" cy="${f(Y(c[1]))}" rx="${f(rx*k)}" ry="${f(ry*k)}" fill="${fill}" ${ex}/>`;
    s+=ell(whip,0.62,0.22,'#9aa2aa',eg('#9aa2aa'))+ell([whip[0],whip[1]+0.06],0.42,0.15,'#6f777e')+ell([whip[0],whip[1]+0.09],0.3,0.1,'#15171a');
    s+=`<circle cx="${f(X(cH[0]))}" cy="${f(Y(cH[1]))}" r="${f(0.46*k)}" fill="#1c1e21" stroke="#000000" stroke-opacity=".35" stroke-width="${sw}"/><circle cx="${f(X(cH[0]))}" cy="${f(Y(cH[1]))}" r="${f(0.3*k)}" fill="#08090a"/>`
      +`<path d="M${f(X(cH[0])-0.33*k)} ${f(Y(cH[1])-0.12*k)}A${f(0.36*k)} ${f(0.36*k)} 0 0 1 ${f(X(cH[0])+0.2*k)} ${f(Y(cH[1])-0.31*k)}" stroke="#ffffff" stroke-opacity=".16" stroke-width="${f(Math.max(.8,.05*k))}" fill="none"/>`}
  // ---- the ground lug, and the green wire's screw in it
  const lug=[0.95,1.25];s+=rr(lug[0]-0.42,lug[1]-0.3,lug[0]+0.42,lug[1]+0.3,0.06,'#b9c0c6',eg('#b9c0c6'))+screw(lug[0],lug[1],0.2,0.9,'#7fbf6a');
  // ---- the run capacitor (v151: as a modern one looks): a bright aluminum can, its rolled seam and the groove under it (what lets the top
  //      push up when it fails), strapped low to the plate; its white label round it, a dark band across its top (DUAL RUN CAPACITOR) and a
  //      red rule under that, its size printed big (the tech's, off the real one's label: 45 + 5 µF) with its tolerance and voltage under it
  //      (blank print till he puts the size in); a black molded cover on top (domed if it's bulged), the three terminals on their bosses
  //      (HERM, C, FAN), their tabs bright tin
  const cq=qs('ocap'),bulge=cq.includes('bulge'),leak=cq.includes('leak'),cburn=cq.includes('term'),cX=2.8,cR=1.25,cv0=6.3,cv1=10.9,ry=0.3,dome=bulge?0.55:0,capE=capEval(r);
  const capT={H:[cX-0.62,cv1+dome*0.55+0.28],C:[cX,cv1+dome+0.36],F:[cX+0.62,cv1+dome*0.55+0.28]};
  {let c='';const can=dk?['#59616a','#a3acb4','#d3d9de','#b4bcc3','#78818a','#555d65']:['#7a838b','#d4dade','#fbfcfd','#e2e7ea','#a7afb6','#7b848b'];
    defs+=`<linearGradient id="${gid('cn')}" x1="0" y1="0" x2="1" y2="0">${can.map((col,i)=>`<stop offset="${[0,.14,.3,.48,.8,1][i]}" stop-color="${col}"/>`).join('')}</linearGradient>`
      +`<linearGradient id="${gid('cs')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".22" stop-color="#fff" stop-opacity=".2"/><stop offset=".36" stop-color="#fff" stop-opacity=".04"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>`
      +`<radialGradient id="${gid('ct')}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#424950"/><stop offset=".6" stop-color="#1d2125"/><stop offset="1" stop-color="#0d0f11"/></radialGradient>`;
    const band=(v0,v1,fill,ex='')=>`<path d="M${P2(cX-cR,v1)}L${P2(cX-cR,v0)}A${f(cR*k)} ${f(ry*k)} 0 0 0 ${P2(cX+cR,v0)}L${P2(cX+cR,v1)}A${f(cR*k)} ${f(ry*k)} 0 0 1 ${P2(cX-cR,v1)}Z" fill="${fill}" ${ex}/>`;
    const arc=(v,col,w,op)=>`<path d="M${P2(cX-cR,v)}A${f(cR*k)} ${f(ry*k)} 0 0 0 ${P2(cX+cR,v)}" stroke="${col}" stroke-opacity="${op}" stroke-width="${f(w)}" fill="none"/>`;
    // its shadow on the plate, the can, its seam and groove
    c+=`<rect x="${f(X(cX-cR)+0.18*k)}" y="${f(Y(cv1)+0.25*k)}" width="${f(2*cR*k)}" height="${f((cv1-cv0)*k)}" rx="${f(cR*k*0.25)}" fill="#000" fill-opacity=".18"/>`;
    c+=`<path d="M${P2(cX-cR,cv1)}L${P2(cX-cR,cv0)}A${f(cR*k)} ${f(ry*k)} 0 0 0 ${P2(cX+cR,cv0)}L${P2(cX+cR,cv1)}Z" fill="url(#${gid('cn')})" ${eg('#6f787f')}/>`;
    c+=arc(cv1-0.2,'#5b636b',Math.max(.8,.05*k),.8)+arc(cv1-0.25,'#ffffff',Math.max(.6,.03*k),.7)+arc(cv1-0.5,'#4b535b',Math.max(.9,.07*k),.75)+arc(cv1-0.56,'#ffffff',Math.max(.6,.035*k),.55);
    // the label: white, its dark band and red rule, then its print
    const lb0=cv0+0.5,lb1=cv1-0.72,has=capE.o.cH!=='',fit=(t,fs,w,mx)=>Math.min(fs,fs*mx/Math.max(1,txtW(t,fs,w)));
    c+=band(lb0,lb1,dk?'#dfe3e5':'#f8f9f7')+band(lb1-0.5,lb1,'#20252b')+band(lb1-0.57,lb1-0.5,'#c8352b');
    {const t0=capE.dual||!has?'DUAL RUN CAPACITOR':'RUN CAPACITOR',f0=fit(t0,0.17*k,800,cR*1.6*k);c+=`<text x="${f(X(cX))}" y="${f(Y(lb1-0.25-ry)+f0*0.36)}" font-size="${f(f0)}" font-weight="800" fill="#eef1f3" text-anchor="middle" letter-spacing="${f(f0*0.08)}">${t0}</text>`}
    if(has){const big=capFmt(capE.o.cH)+(capE.dual?'+'+capFmt(capE.o.cF):''),fB=0.66*k,fU=0.36*k,w0=txtW(big,fB,800)+txtW('µF',fU,700)+fU*0.25,sc2=Math.min(1,cR*1.66*k/w0),xw=w0*sc2/2;
      c+=`<text class="oclabel" x="${f(X(cX)-xw)}" y="${f(Y(lb1-1.58))}" font-size="${f(fB*sc2)}" font-weight="800" fill="#16191c">${big}<tspan font-size="${f(fU*sc2)}" font-weight="700" dx="${f(fU*sc2*0.25)}">µF</tspan></text>`;
      const l2=`±${capE.tol}%  ·  ${capE.o.cV} VAC`,f2=fit(l2,0.24*k,700,cR*1.7*k);c+=`<text x="${f(X(cX))}" y="${f(Y(lb1-2.1))}" font-size="${f(f2)}" font-weight="700" fill="#2f353b" text-anchor="middle">${l2}</text>`;
      c+=`<text x="${f(X(cX))}" y="${f(Y(lb1-2.45))}" font-size="${f(0.17*k)}" font-weight="600" fill="#6b7279" text-anchor="middle">50/60 Hz · Protected</text>`}
    else{let ln='';[[1.25,1.6],[1.75,1.1],[2.1,1.35],[2.43,0.8]].forEach(([dv,w])=>{ln+=`M${P2(cX-w/2,lb1-dv)}L${P2(cX+w/2,lb1-dv)}`});c+=`<path d="${ln}" stroke="#aab1b8" stroke-width="${f(Math.max(1,.11*k))}" stroke-linecap="round"/>`}
    c+=band(lb0,lb1,`url(#${gid('cs')})`);
    // the strap, low round the can, its bracket and screw on the plate
    const sv=cv0+1.02;c+=rr(cX-cR-0.85,sv-0.42,cX-cR+0.1,sv+0.42,0.05,'#aab2ba',eg('#aab2ba'))+screw(cX-cR-0.48,sv,0.17,0.3)+band(sv-0.2,sv+0.2,'#b8c0c7',eg('#b8c0c7'))+band(sv-0.2,sv+0.2,`url(#${gid('cs')})`);
    // the top: the rim, the black cover (domed if it's bulged), the terminals on their bosses, their names
    c+=`<ellipse cx="${f(X(cX))}" cy="${f(Y(cv1))}" rx="${f(cR*k)}" ry="${f(ry*k)}" fill="${dk?'#a9b2b9':'#e3e8eb'}" ${eg('#9aa3ab')}/>`;
    if(bulge)c+=`<path d="M${P2(cX-cR*0.9,cv1+0.02)}Q${P2(cX-cR*0.7,cv1+dome*1.6)} ${P2(cX,cv1+dome*1.25)}Q${P2(cX+cR*0.7,cv1+dome*1.6)} ${P2(cX+cR*0.9,cv1+0.02)}A${f(cR*0.9*k)} ${f(ry*0.9*k)} 0 0 1 ${P2(cX-cR*0.9,cv1+0.02)}Z" fill="url(#${gid('ct')})" ${eg('#0d0f11')}/>`;
    c+=`<ellipse cx="${f(X(cX))}" cy="${f(Y(cv1+dome*0.6+0.04))}" rx="${f(cR*0.9*k)}" ry="${f(ry*0.9*k)}" fill="url(#${gid('ct')})" ${eg('#0d0f11')}/>`
      +`<path d="M${P2(cX-cR*0.78,cv1+dome*0.6+0.06)}A${f(cR*0.78*k)} ${f(ry*0.78*k)} 0 0 1 ${P2(cX+cR*0.3,cv1+dome*0.6+0.06+ry*0.74)}" stroke="#ffffff" stroke-opacity=".16" stroke-width="${f(Math.max(.8,.05*k))}" fill="none"/>`;
    const post=(p,nm,n)=>{const w=n*0.13+0.1;let t=rr(p[0]-w/2,p[1]-0.14,p[0]+w/2,p[1]+0.02,0.05,'#3a4046',eg('#3a4046'));
      for(let j=0;j<n;j++){const dx=(j-(n-1)/2)*0.13;t+=rr(p[0]+dx-0.045,p[1]-0.04,p[0]+dx+0.045,p[1]+0.3,0.015,'#e9edf0',eg('#c9cfd4'))}
      return t+tx(p[0],p[1]-0.36,nm,0.15,'#f1f3f5',`text-anchor="middle" font-weight="800"`)};
    c+=post(capT.H,'HERM',3)+post(capT.C,'C',4)+post(capT.F,'FAN',3);
    if(leak){let d='';[[cX+0.25,2.6],[cX+0.55,3.4],[cX-0.05,1.9]].forEach(([u,len])=>{d+=`M${P2(u-0.1,cv1-0.1)}Q${P2(u+0.08,cv1-len*0.5)} ${P2(u,cv1-len)}`});c+=`<path d="${d}" stroke="#6b4a12" stroke-opacity=".85" stroke-width="${f(0.16*k)}" fill="none" stroke-linecap="round"/>`
      +`<ellipse cx="${f(X(cX+0.3))}" cy="${f(Y(-0.5))}" rx="${f(0.9*k)}" ry="${f(0.22*k)}" fill="#5a3d0d" fill-opacity=".6"/>`}
    if(cburn)c+=`<ellipse cx="${f(X(cX-0.3))}" cy="${f(Y(cv1+0.35))}" rx="${f(0.75*k)}" ry="${f(0.35*k)}" fill="#140c06" fill-opacity=".55"/><ellipse cx="${f(X(cX+0.6))}" cy="${f(Y(cv1+0.3))}" rx="${f(0.45*k)}" ry="${f(0.25*k)}" fill="#140c06" fill-opacity=".5"/>`;
    // inside it (shown while it works): its two rolled windings, the big one the compressor's and the small one the fan's, glowing as they
    //      fill and empty
    const roll=(a,b2,c2,d2)=>{let t=rr(a,b2,c2,d2,0.2,'#b98d4a',`fill-opacity=".92" ${eg('#b98d4a')}`);for(let v=b2+0.25;v<d2-0.15;v+=0.22)t+=`<path d="M${P2(a+0.04,v)}L${P2(c2-0.04,v+0.05)}" stroke="#7a5a2a" stroke-opacity=".55" stroke-width="${f(Math.max(.4,.02*k))}"/>`;return t};
    const xin=`<g class="ocxcap"><g${win(E.pow??1e4,E.powoff)}>`+`<rect x="${f(X(cX-cR*0.86))}" y="${f(Y(cv1-0.3))}" width="${f(cR*1.72*k)}" height="${f((cv1-cv0-0.6)*k)}" rx="${f(0.25*k)}" fill="#0c0e10" fill-opacity=".62"/>`
      +roll(cX-cR*0.74,cv0+0.45,cX+cR*0.16,cv1-0.45)+roll(cX+cR*0.26,cv0+2.6,cX+cR*0.74,cv1-0.45)
      +`<g class="ocpul a">${rr(cX-cR*0.74,cv0+0.45,cX+cR*0.16,cv1-0.45,0.2,C.pow,`fill-opacity="${story.weak?.18:.5}"`)}</g><g class="ocpul b">${rr(cX+cR*0.26,cv0+2.6,cX+cR*0.74,cv1-0.45,0.18,C.pow,`fill-opacity="${story.weak?.15:.5}"`)}</g>`
      +tx(cX-cR*0.29,cv1-0.95,'HERM',0.2,'#3d2a10',`text-anchor="middle" font-weight="800"`)+tx(cX+cR*0.5,cv1-0.95,'FAN',0.2,'#3d2a10',`text-anchor="middle" font-weight="800"`)+'</g></g>';
    if(run&&!story.coil&&!story.ants&&!story.open&&(live||still))c+=xin;
    if(bulge||leak||cburn)c+=`<ellipse class="oring" cx="${f(X(cX))}" cy="${f(Y((cv0+cv1)/2+0.6))}" rx="${f((cR+0.55)*k)}" ry="${f((cv1-cv0)/2*k+0.9*k)}" fill="none" stroke="${C.bad}" stroke-width="1.6"/>`;
    s+=`<g class="og${sel==='ocap'?' on':''}" data-os="ocap" data-ou="${cur}" tabindex="0" role="button" aria-label="Capacitor${capE.o.cH!==''?', '+capSize(capE.o):''}">${c}</g>`}
  // ---- the contactor: a single-pole definite-purpose contactor, as most condensers have: the switched pole on the left under its cover,
  //      the shunt on the right tying L2 straight through to T2 (so that leg is always live). Its zinc mounting plate and the two hex-head
  //      screws through it; the black body, its ends low (the decks the terminals sit on: the line, L1 and L2, at the bottom, up from the
  //      whip; the load, T1 and T2, at the top, the small wires on their tabs), each terminal a tinned strap with two quick-connect tabs out
  //      past the end (its saddle clamp and combination screw are drawn over the wires' ends, below); the cover over the pole and its two
  //      screws; the shunt side's channel; the coil's two terminals, one out each side (the black common on the left one, the lead back
  //      from the pressure switches on the right one). While it plays the cover goes clear: the contact bridge with a contact at
  //      each end, the actuator across it (pulled in, darker, while the coil holds; chattering if it can't hold steady), the screws holding
  //      the fixed contacts. How it moves is drawn beside it (cut in half, from the side)
  const kq=qs('ocon'),kX=5.85,ku0=5.0,ku1=6.7,kv0=2.55,kv1=5.65,TL={L1:[5.42,2.95],L2:[6.3,2.95],T1:[5.42,5.25],T2:[6.3,5.25]};
  const coL=[4.87,3.5],coR=[7.32,4.22];// the coil's two tabs' tips: the left one points down, the right one out to the right
  const closedNow=heldClosed,tin='#d2d5d2',tinE='#8e938f',bx=5.42,bt=4.58,bb=3.66,pitB=story.pit||story.open||kq.includes('pit')||kq.includes('open'),opnB=story.open||kq.includes('open'),bur=dk?'#5a3b22':'#6e4626';// the bridge: its line, its two contacts; pitted or burnt
  const tabsOf=nm=>{const p=TL[nm],up=nm[0]==='T';return [-0.15,0.15].map(d=>[p[0]+d,up?kv1+0.36:kv0-0.36])};// each tab's tip
  {let c='';const blk=dk?'#16181b':'#1f2226',blk2=dk?'#23262a':'#2c3035',pk=dk?'#0c0d0f':'#131517',zn='#c3c9cf',cream=dk?'#cdc5ae':'#ebe3cb';
    defs+=`<linearGradient id="${gid('zn')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e7ea"/><stop offset=".55" stop-color="${zn}"/><stop offset="1" stop-color="#9aa2a9"/></linearGradient>`
      +`<linearGradient id="${gid('kb')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cm(blk,'#ffffff',.1)}"/><stop offset="1" stop-color="${blk}"/></linearGradient>`
      +(pitB?`<radialGradient id="${gid('st')}"><stop offset="0" stop-color="#120a05" stop-opacity=".92"/><stop offset=".5" stop-color="#24160c" stop-opacity=".6"/><stop offset="1" stop-color="#24160c" stop-opacity="0"/></radialGradient>`:'')
      +`<linearGradient id="${gid('kg')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c7a36"/><stop offset=".4" stop-color="#d9b56a"/><stop offset="1" stop-color="#a8843f"/></linearGradient>`;
    // its shadow; the mounting plate, its two slots and the screws through them
    c+=`<g fill="#000000" fill-opacity=".17" transform="translate(${f(0.1*k)} ${f(0.15*k)})">${rr(4.6,2.9,7.1,5.3,0.07,'#000000')+rr(ku0,kv0-0.3,ku1,kv1+0.3,0.1,'#000000')}</g>`;
    c+=rr(4.6,2.9,7.1,5.3,0.07,`url(#${gid('zn')})`,eg('#9aa2a9'));
    const hexs=(u,v)=>{const x=X(u),y=Y(v),r1=0.16*k,r2=0.11*k;let h='';for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;h+=(i?'L':'M')+f(x+Math.cos(a)*r2)+' '+f(y+Math.sin(a)*r2)}
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r1)}" fill="#cdd2d6" ${eg('#cdd2d6')}/><path d="${h}Z" fill="#e4e7ea" ${eg('#e4e7ea')}/><path d="M${f(x-r2*0.5)} ${f(y-r2*0.62)}L${f(x+r2*0.4)} ${f(y-r2*0.7)}" stroke="#ffffff" stroke-opacity=".8" stroke-width="${f(Math.max(.6,r2*0.2))}" stroke-linecap="round"/>`};
    c+=rr(4.71,4.9,4.85,5.26,0.07,'#3a3f44')+rr(6.85,2.94,6.99,3.3,0.07,'#3a3f44')+hexs(4.78,5.12)+hexs(6.92,3.08);
    // the body, its two low decks, the straps on them and their tabs out past the ends, the barrier between each pair
    c+=rr(ku0,kv0,ku1,kv1,0.1,`url(#${gid('kb')})`,eg(blk));
    c+=rr(ku0+0.06,4.98,ku1-0.06,kv1,0.04,pk)+rr(ku0+0.06,kv0,ku1-0.06,3.22,0.04,pk);
    for(const [nm,p] of Object.entries(TL)){const up=nm[0]==='T',vi=up?5.02:3.18,ve=up?kv1:kv0,vt=up?kv1+0.36:kv0-0.36;
      c+=rr(p[0]-0.28,Math.min(vi,ve),p[0]+0.28,Math.max(vi,ve),0.03,tin,eg(tin));
      for(const d of [-0.15,0.15])c+=rr(p[0]+d-0.11,Math.min(ve,vt),p[0]+d+0.11,Math.max(ve,vt),0.025,tin,eg(tin))+`<circle cx="${f(X(p[0]+d))}" cy="${f(Y(vt+(up?-0.13:0.13)))}" r="${f(0.033*k)}" fill="${tinE}"/>`}
    c+=rr(5.8,4.98,5.92,kv1,0.03,blk2,eg(blk))+rr(5.8,kv0,5.92,3.22,0.03,blk2,eg(blk));
    // the shunt side: its frame, the channel, the shunt down it from L2 to T2
    c+=rr(5.88,3.22,ku1-0.04,4.98,0.05,blk2,eg(blk))+rr(5.98,3.32,6.56,4.88,0.04,pk)+rr(6.21,3.3,6.39,4.9,0.02,cm(tin,'#000000',.38));
    // the pole, open in front like the real ones (v141, from the user's photo; it used to sit under a cover that only cleared while it
    //      played): the hollow, the dots molded in its wall, the fixed contacts' straps and their screws, and over them the brass bridge with
    //      its two contacts and the black actuator across its middle. Pitted or burnt (v141): the contacts black and cratered with a bead
    //      of melted copper, soot round them over the bridge and the straps, the straps' ends heat-tinted, the fixed contacts charred,
    //      spatter about the hollow
    let xr=rr(5.06,3.26,5.82,4.96,0.04,'#0a0b0c',`stroke="${cm(blk,'#ffffff',.2)}" stroke-width="${sw}"`);
    for(const v of [3.75,4.1,4.45])xr+=`<circle cx="${f(X(5.14))}" cy="${f(Y(v))}" r="${f(0.035*k)}" fill="#2e3237"/>`;
    const fxC=pitB?'#3b3029':'#dfe3e6';
    // (v141: the bridge as broad as on the real ones, half the hollow, its contacts big rivets, each strap's screw just past its end)
    xr+=rr(bx-0.15,bt+0.02,bx+0.15,4.98,0.03,tin,eg(tin))+rr(bx-0.15,3.22,bx+0.15,bb-0.02,0.03,tin,eg(tin));
    if(pitB)xr+=rr(bx-0.15,bt+0.02,bx+0.15,4.98,0.03,bur,'fill-opacity=".55"')+rr(bx-0.15,3.22,bx+0.15,bb-0.02,0.03,bur,'fill-opacity=".55"');
    xr+=rr(bx-0.25,bt-0.09,bx+0.25,bt+0.1,0.04,fxC,eg(fxC))+rr(bx-0.25,bb-0.1,bx+0.25,bb+0.09,0.04,fxC,eg(fxC));
    const ph=(u,v,rad)=>{const x=X(u),y=Y(v),R2=rad*k;return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R2)}" fill="#cfd4d8" ${eg('#cfd4d8')}/><path d="M${f(x-R2*0.55)} ${f(y)}H${f(x+R2*0.55)}M${f(x)} ${f(y-R2*0.55)}V${f(y+R2*0.55)}" stroke="#4b5157" stroke-width="${f(Math.max(.6,R2*0.28))}" stroke-linecap="round"/>`};
    xr+=ph(bx,4.86,0.085)+ph(bx,3.38,0.085);
    if(pitB){let sp='';for(const [du,dv,r,col] of [[-0.3,0.12,0.022,'#d08a4e'],[0.29,-0.05,0.018,'#cfd4d8'],[-0.28,-0.16,0.016,'#d08a4e'],[0.31,0.19,0.014,'#d08a4e']])for(const v of [bt,bb])sp+=`<circle cx="${f(X(bx+du))}" cy="${f(Y(v+(v===bt?dv:-dv)))}" r="${f(Math.max(.5,r*k))}" fill="${col}"/>`;xr+=sp}
    // each contact on the bridge: copper, or (pitted) a black cratered lump in a ring of soot, or (burnt open, v142) eaten away to a
    //      flat black crater, the bare metal showing brown in it, more soot
    const ctc=v=>{const x=X(bx),y=Y(v),R=0.13*k;if(!pitB)return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.115*k)}" fill="#c47a45" ${eg('#c47a45')}/><circle cx="${f(x-0.03*k)}" cy="${f(y-0.03*k)}" r="${f(0.05*k)}" fill="#d99566" fill-opacity=".6"/>`;
      let d='';for(let i=0;i<11;i++){const a=i/11*2*Math.PI,r=R*(0.84+((i*0.618+v*1.7)%1)*0.3);d+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)}
      if(opnB){let d2='';for(let i=0;i<9;i++){const a=i/9*2*Math.PI+0.4,r=R*0.5*(0.8+((i*0.618+v*2.3)%1)*0.4);d2+=(i?'L':'M')+f(x+Math.cos(a)*r)+' '+f(y+Math.sin(a)*r)}
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.42*k)}" fill="url(#${gid('st')})"/><path d="${d}Z" fill="#0f0905" stroke="#4a3a30" stroke-width="${f(Math.max(.5,.016*k))}" stroke-linejoin="round"/><path d="${d2}Z" fill="#5a3a22"/>`
          +[[-0.5,0.3,0.02],[0.45,-0.35,0.016]].map(([dx,dy,r])=>`<circle cx="${f(x+dx*R)}" cy="${f(y+dy*R)}" r="${f(Math.max(.4,r*k))}" fill="#7d6e60"/>`).join('')}
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.34*k)}" fill="url(#${gid('st')})"/><path d="${d}Z" fill="#1d1510" stroke="#5a473b" stroke-width="${f(Math.max(.5,.016*k))}" stroke-linejoin="round"/>`
        +[[-0.36,-0.22,0.022],[0.3,0.16,0.018],[-0.04,0.42,0.02],[0.16,-0.4,0.016],[-0.42,0.2,0.014]].map(([dx,dy,r])=>`<circle cx="${f(x+dx*R)}" cy="${f(y+dy*R)}" r="${f(Math.max(.4,r*k))}" fill="#8f7f70"/>`).join('')
        +`<circle cx="${f(x+0.44*R)}" cy="${f(y-0.3*R)}" r="${f(Math.max(.45,.02*k))}" fill="#e3a060"/>`};
    const ps=story.ants?0.95:0.9,nCh=live&&story.buzz&&E.open?Math.max(2,2*Math.round((E.open-E.close-0.3)/0.14)):0,goCls=live&&E.close!=null?(story.stuck?' go dn':' go'):'';
    const mv=rr(bx-0.2,bb-0.16,bx+0.2,bt+0.16,0.19,`url(#${gid('kg')})`,eg('#a8843f'))+[bt,bb].map(ctc).join('')
      +rr(5.11,3.95,5.73,4.31,0.07,'#26292d',eg('#26292d'))+`<path d="M${P2(5.16,4.27)}L${P2(5.68,4.27)}" stroke="#ffffff" stroke-opacity=".22" stroke-width="${f(Math.max(.6,.03*k))}" stroke-linecap="round"/>`+rr(5.36,4.02,5.48,4.24,0.02,'#3b3f45');
    const shade=rr(5.13,3.5,5.71,4.74,0.06,'#000000',`fill-opacity="${story.ants?.14:.28}"`),inNow=E.close!=null&&(live||closedNow);
    xr+=`<g class="ocpush${goCls}" style="--ps:${ps};${goCls?`animation-delay:${dl(E.close)},${dl(E.open??1e4)}`:closedNow?`transform:scale(${ps})`:''}"><g${nCh?` class="ocpch" style="--cs:1.05;animation-delay:${dl(E.close+0.3)};animation-iteration-count:${nCh}"`:''}>${mv}${inNow?(live?`<g${win(E.close,E.open)}>${shade}</g>`:shade):''}</g></g>`;
    if(kq.includes('ants')){let a='';for(const [u,v,an] of [[5.3,4.62,0.4],[5.56,3.66,2.4],[5.6,4.5,1.2],[5.25,3.8,3.0]]){const dx=Math.cos(an)*0.07*k,dy=Math.sin(an)*0.07*k,x=X(u),y=Y(v);
        a+=`<circle cx="${f(x-dx)}" cy="${f(y-dy)}" r="${f(.034*k)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(.027*k)}"/><circle cx="${f(x+dx*1.1)}" cy="${f(y+dy*1.1)}" r="${f(.042*k)}"/>`}xr+=`<g fill="#3a1d0c">${a}</g>`}
    c+=`<g class="ocxr">${xr}</g>`;
    // the coil's two terminals, one out each side: the left one's tab down, the right one's out to the right
    c+=rr(4.72,3.84,5.05,4.7,0.05,cream,eg(cream))+rr(4.8,coL[1],4.94,3.86,0.02,tin,eg(tin))+`<circle cx="${f(X(4.87))}" cy="${f(Y(3.66))}" r="${f(0.028*k)}" fill="${tinE}"/>`;
    c+=rr(6.65,3.84,6.98,4.7,0.05,cream,eg(cream))+rr(6.96,coR[1]-0.11,coR[0],coR[1]+0.11,0.02,tin,eg(tin))+`<circle cx="${f(X(7.18))}" cy="${f(Y(coR[1]))}" r="${f(0.028*k)}" fill="${tinE}"/>`;
    // what's wrong with it, as it shows round the pole: pitted or burnt contacts run hot, so scorch on the decks where the pole's straps
    //      leave it and its straps out to T1 and L1 heat-tinted (brown, going blue at the terminal); the coil's left terminal charred, ants
    if(pitB)c+=`<ellipse cx="${f(X(5.44))}" cy="${f(Y(5.05))}" rx="${f(0.33*k)}" ry="${f(0.085*k)}" fill="${bur}" fill-opacity=".75"/><ellipse cx="${f(X(5.44))}" cy="${f(Y(3.17))}" rx="${f(0.33*k)}" ry="${f(0.085*k)}" fill="${bur}" fill-opacity=".75"/>`
      +rr(TL.T1[0]-0.28,5.02,TL.T1[0]+0.28,kv1,0.03,'#8a5426','fill-opacity=".55"')+rr(TL.T1[0]-0.28,5.4,TL.T1[0]+0.28,kv1,0.03,'#4f5f96','fill-opacity=".3"')
      +rr(TL.L1[0]-0.28,kv0,TL.L1[0]+0.28,3.18,0.03,'#8a5426','fill-opacity=".5"')+rr(TL.L1[0]-0.28,kv0,TL.L1[0]+0.28,2.8,0.03,'#4f5f96','fill-opacity=".26"');
    if(kq.includes('coil'))c+=`<ellipse cx="${f(X(4.9))}" cy="${f(Y(4.28))}" rx="${f(0.26*k)}" ry="${f(0.5*k)}" fill="#140c06" fill-opacity=".72"/>`;
    if(kq.includes('ants')){let a='';for(let i=0;i<14;i++){const u=ku0+0.1+((i*0.37)%1)*(ku1-ku0-0.2),v=kv0+0.1+((i*0.61)%1)*(kv1-kv0-0.2),an=i*0.9,dx=Math.cos(an)*0.09*k,dy=Math.sin(an)*0.09*k,x=X(u),y=Y(v);
        a+=`<circle cx="${f(x-dx)}" cy="${f(y-dy)}" r="${f(.045*k)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(.035*k)}"/><circle cx="${f(x+dx*1.1)}" cy="${f(y+dy*1.1)}" r="${f(.055*k)}"/>`}c+=`<g fill="${dk?'#0a0503':'#1a0d06'}">${a}</g>`}
    if(kq.length)c+=`<rect class="oring" x="${f(X(ku0-0.65))}" y="${f(Y(kv1+0.65))}" width="${f((ku1-ku0+1.3)*k)}" height="${f((kv1-kv0+1.3)*k)}" rx="${f(0.5*k)}" fill="none" stroke="${C.bad}" stroke-width="1.6"/>`;
    s+=`<g class="og${sel==='ocon'?' on':''}" data-os="ocon" data-ou="${cur}" tabindex="0" role="button" aria-label="Contactor">${c}</g>`}
  // ---- the wiring: the whip's black and white up to L1 and L2, its green to the lug; the compressor's leads from T1 and T2 up, round
  //      and down the right into the grommeted hole low on the plate; the capacitor's C onto T2's tab (the shunt's leg), the fan's common onto T1's and up to the
  //      fan; the capacitor's HERM over its top and down the right with the compressor's pair, its FAN up to the fan. The 24 volts: the
  //      furnace's 18/3 (18 gauge, three wires) up through its grommet in the shelf (its slack coiled outside); its red nutted to the yellow lead
  //      with the brown stripe (into the compressor's hole to the pressure switches, and back out up to the coil's right terminal: the
  //      switches in series with the coil); its white nutted to the black common up to the coil's left terminal; its green left in the
  //      jacket, a spare. Each end on its terminal (under a saddle clamp, a connector on a tab)
  const wq=qs('owir'),loose=wq.includes('loose'),chew=wq.includes('chewed'),wburn=wq.includes('burnt'),lvBad=wq.includes('lv');
  const t2b=tabsOf('T2')[1],t1a=tabsOf('T1')[0];// the tabs the capacitor's wire (T2's) and the fan's (T1's) go on
  const RT={L1:[[whip[0]-0.12,whip[1]+0.1],[whip[0]-0.05,0.65],[3.6,1.45],[TL.L1[0],1.85],[TL.L1[0],TL.L1[1]]],L2:[[whip[0]+0.12,whip[1]+0.1],[whip[0]+0.25,0.35],[4.3,0.9],[TL.L2[0],1.5],[TL.L2[0],TL.L2[1]]],
    G:[[whip[0]-0.25,whip[1]+0.05],[1.6,0.15],[lug[0]+0.15,lug[1]-0.1]],
    T1c:[[TL.T1[0],TL.T1[1]],[TL.T1[0],6.45],[8.1,6.75],[8.9,5.6],[8.88,1.75],[cH[0]+0.1,cH[1]+0.08]],T2c:[[TL.T2[0],TL.T2[1]],[TL.T2[0],6.3],[7.9,6.3],[8.64,5.5],[8.64,1.75],[cH[0]-0.08,cH[1]+0.08]],
    T1C:[[t2b[0],t2b[1]+0.28],[t2b[0]-0.05,7.0],[5.3,8.0],[4.62,10.6],[4.15,12.15],[capT.C[0]+0.35,capT.C[1]+0.9],[capT.C[0]+0.02,capT.C[1]+0.3]],
    T2F:[[t1a[0],t1a[1]+0.28],[t1a[0]-0.12,7.2],[4.95,10.6],[4.7,13.6],[4.55,16.5]],
    HERM:[[capT.H[0],capT.H[1]+0.3],[capT.H[0]+0.02,capT.H[1]+0.78],[3.0,capT.H[1]+0.95],[3.95,capT.H[1]+0.58],[5.7,9.2],[7.7,7.2],[9.12,6.1],[9.12,1.75],[cH[0]+0.24,cH[1]+0.12]],
    FAN:[[capT.F[0],capT.F[1]+0.3],[capT.F[0]+0.3,capT.F[1]+1.1],[3.7,13.6],[3.75,16.5]],
    CAB:[[psG[0],psG[1]+0.02],[psG[0]+0.12,psG[1]+0.22],jE],
    TR:[[jE[0]+0.03,jE[1]-0.03],[jE[0]+0.25,-0.86],[nR[0]-0.02,nR[1]+0.06]],TW:[[jE[0]-0.03,jE[1]-0.03],[jE[0]-0.4,-0.8],[nW[0]+0.02,nW[1]+0.06]],
    PSA:[[nR[0]+0.03,nR[1]+0.06],[nR[0]+0.35,-0.66],[nR[0]+0.75,-0.4],[8.1,0.15],[cH[0]-0.2,cH[1]-0.22]],
    PSB:[[cH[0]-0.16,cH[1]+0.1],[8.2,1.55],[7.8,3.0],[7.72,3.75],[7.68,4.05],[coR[0]+0.27,coR[1]]],
    CM:[[nW[0]-0.03,nW[1]+0.06],[nW[0]-0.2,-0.7],[nW[0]-0.35,-0.35],[Math.max(4.88,nW[0]-0.55),0.5],[4.95,1.5],[4.84,2.35],[coL[0],coL[1]-0.38]]};
  {let c='';c+=wr(RT.HERM,Wc.b,0.15)+wr(RT.FAN,Wc.bn,0.15)+wr(RT.T1C,Wc.r,0.15)+wr(RT.T1c,wburn?'#3b2a1d':Wc.k,0.17)+wr(RT.T2c,Wc.y,0.17)+wr(RT.G,Wc.g,0.16);
    // the pressure switches' lead, yellow with a brown stripe (from its splice into the compressor's hole, and back out of it up to the
    //      coil's right terminal); the black common up to the coil's left terminal; the furnace's 18/3 (brown) up out of its grommet, its
    //      jacket cut back, its red and white out to their splices (its green left in the jacket, a spare)
    const wrs=(a,col,str,w,rad)=>wr(a,col,w,rad)+`<path d="${sm(a,rad)}" stroke="${str}" stroke-width="${f(w*k*0.3)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    c+=wrs(RT.PSA,'#e6c22a','#7a4b2a',0.075,0.3)+wrs(RT.PSB,'#e6c22a','#7a4b2a',0.075,0.3)+wr(RT.CM,'#202326',0.075,0.3);
    c+=wr(RT.CAB,lvBad?'#8a7f74':'#9e7c66',0.15,0.3)+`<ellipse cx="${f(X(jE[0]))}" cy="${f(Y(jE[1]+0.02))}" rx="${f(0.065*k)}" ry="${f(0.085*k)}" fill="#3a2a20"/>`;
    c+=wr(RT.TR,lvBad?'#8f5a52':Wc.r,0.06,0.2)+wr(RT.TW,lvBad?'#9a9a9a':Wc.w,0.06,0.2)+`<circle cx="${f(X(jE[0]+0.01))}" cy="${f(Y(jE[1]+0.06))}" r="${f(0.03*k)}" fill="#2f8f47"/>`+wr(RT.T2F,Wc.p,0.15);
    if(loose){const a=RT.L2.slice(0,4).concat([[TL.L2[0]+0.45,TL.L2[1]-0.75]]);c+=wr(a,Wc.w,0.18)}else c+=wr(RT.L2,Wc.w,0.18);
    c+=wr(RT.L1,Wc.k,0.18);
    // the ends: the connectors on the capacitor's tabs, on the contactor's (the capacitor's wire on T2's, the fan's on T1's) and on the
    //      coil's; the 18/3's grommet; its two splices (the heavy wires' ends go under the contactor's saddle clamps, drawn next)
    for(const p of [capT.H,capT.C,capT.F])c+=rr(p[0]-0.09,p[1]+0.12,p[0]+0.09,p[1]+0.42,0.03,'#d23a2f',eg('#d23a2f'));
    for(const p of [t2b,t1a])c+=rr(p[0]-0.11,kv1+0.08,p[0]+0.11,p[1]+0.28,0.04,'#d23a2f',eg('#d23a2f'));
    c+=rr(coL[0]-0.1,coL[1]-0.42,coL[0]+0.1,coL[1]+0.12,0.04,'#2f6fd0',eg('#2f6fd0'))+rr(7.04,coR[1]-0.12,coR[0]+0.28,coR[1]+0.12,0.04,'#2f6fd0',eg('#2f6fd0'));
    c+=`<ellipse cx="${f(X(psG[0]))}" cy="${f(Y(psG[1]))}" rx="${f(0.26*k)}" ry="${f(0.1*k)}" fill="#1c1e21"/><ellipse cx="${f(X(psG[0]))}" cy="${f(Y(psG[1]+0.02))}" rx="${f(0.15*k)}" ry="${f(0.05*k)}" fill="#08090a"/>`;
    const nut=n=>`<path d="M${P2(n[0]-0.17,n[1]+0.05)}L${P2(n[0]+0.17,n[1]+0.05)}L${P2(n[0]+0.08,n[1]+0.5)}L${P2(n[0]-0.08,n[1]+0.5)}Z" fill="#f08a1c" ${eg('#f08a1c')}/>`;
    c+=nut(nR)+nut(nW);if(lvBad)c+=`<ellipse cx="${f(X(nR[0]))}" cy="${f(Y(nR[1]+0.12))}" rx="${f(0.2*k)}" ry="${f(0.11*k)}" fill="#9fc9a6" fill-opacity=".85"/>`;
    // zip ties round the compressor's three down the right
    c+=rr(8.47,2.35,9.3,2.52,0.04,'#efede6',eg('#efede6'))+rr(8.47,4.55,9.3,4.72,0.04,'#efede6',eg('#efede6'));
    if(chew){const a=RT.L1[1],b=RT.L1[2],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];c+=`<circle cx="${f(X(m[0]))}" cy="${f(Y(m[1]))}" r="${f(0.12*k)}" fill="#c47a45"/>`;
      let d='';for(let i=0;i<5;i++){const p=[1.2+i*0.5,0.3+((i*0.37)%1)*0.4];d+=`<ellipse cx="${f(X(p[0]))}" cy="${f(Y(p[1]))}" rx="${f(0.09*k)}" ry="${f(0.05*k)}"/>`}c+=`<g fill="#2a1d12">${d}</g>`}
    if(wburn){const p=RT.T1c[1];c+=`<ellipse cx="${f(X(p[0]+0.6))}" cy="${f(Y(p[1]))}" rx="${f(0.7*k)}" ry="${f(0.32*k)}" fill="#140c06" fill-opacity=".5"/>`}
    if(wq.length){const p=loose?[TL.L2[0]+0.4,TL.L2[1]-0.7]:chew?RT.L1[2]:wburn?[RT.T1c[1][0]+0.6,RT.T1c[1][1]]:lvN;c+=`<circle class="oring" cx="${f(X(p[0]))}" cy="${f(Y(p[1]))}" r="${f(0.6*k)}" fill="none" stroke="${C.bad}" stroke-width="1.6"/>`}
    s+=`<g class="og${sel==='owir'?' on':''}" data-os="owir" data-ou="${cur}" tabindex="0" role="button" aria-label="Wiring">${c}</g>`}
  // ---- the contactor's terminal hardware, over the wires' ends: each saddle clamp (its sides bent down round the wire) under its
  //      combination screw, the stripped end of the wire showing past the clamp (the line's come up from below, the load's down from above)
  {let c='';for(const [nm,p] of Object.entries(TL)){const top=nm[0]==='T';
      if(!(loose&&nm==='L2'))c+=rr(p[0]-0.06,top?p[1]-0.33:p[1]+0.15,p[0]+0.06,top?p[1]-0.15:p[1]+0.33,0.02,'#d08a4e',eg('#d08a4e'));
      c+=rr(p[0]-0.26,p[1]-0.21,p[0]+0.26,p[1]+0.21,0.035,`url(#${gid('zn')})`,eg('#9aa2a9'))+rr(p[0]-0.26,p[1]-0.21,p[0]-0.2,p[1]+0.21,0.02,'#8f979e')+rr(p[0]+0.2,p[1]-0.21,p[0]+0.26,p[1]+0.21,0.02,'#8f979e')
        +(pitB&&(nm==='T1'||nm==='L1')?rr(p[0]-0.26,p[1]-0.21,p[0]+0.26,p[1]+0.21,0.035,'#9a6430','fill-opacity=".34"'):'')+cscr(p[0],p[1],0.165,0.6)}
    s+=`<g class="og${sel==='ocon'?' on':''}" data-os="ocon" data-ou="${cur}" aria-hidden="true">${c}</g>`}
  // ---- the cycle's flows over the wires: the 24 volts (cool blue) while the thermostat calls, up the furnace's 18/3, out its red, over
  //      to the pressure switches (into the compressor's hole) and back out to the coil, and its white and the black common to the coil's
  //      other side; the 240 volts (warm) through the line and the load
  //      wires while the contacts are closed; the capacitor's push out to each motor
  if(run&&(live||still)){const flo=(a,col,core,w,cls='',da=[0.16,0.34])=>{const d=sm(a,0.45);return `<path d="${d}" stroke="${col}" stroke-opacity=".3" stroke-width="${f(w*k*2)}" fill="none" stroke-linecap="round"/><path class="ocflo${cls}" d="${d}" stroke="${core}" stroke-width="${f(w*k)}" fill="none" stroke-linecap="round" stroke-dasharray="${f(da[0]*k)} ${f(da[1]*k)}" style="--do:${f(-(da[0]+da[1])*k*2)}px"/>`};
    s+=`<g aria-hidden="true"${win(E.call,E.endcall)}>${flo(ENT.lv,C.lv,C.lvC,0.06,' ocentf')+flo(RT.CAB,C.lv,C.lvC,0.06)+[RT.TR,RT.PSA,RT.PSB,RT.TW,RT.CM].map(a=>flo(a,C.lv,C.lvC,0.07)).join('')}</g>`;
    if(E.close!=null){const fl=story.pit||story.ants?' flick':'',pw=(a,w=0.09,c='')=>flo(a,C.pow,C.powC,w,fl+c),lw=story.pit?0.055:0.09;
      if(story.hs){const hv=(a,w)=>flo(a,'#ff7a3d','#ffd9bf',w,' flick',[0.2,0.22]),hE=story.hard?E.trip:E.kickoff;
        s+=`<g aria-hidden="true"${win(E.pow,E.powoff)}>${pw(ENT.hv,0.13,' ocentf')+pw(RT.L1)+pw(RT.L2)+pw(RT.T1C,lw)+pw(RT.T2F,lw)}</g><g aria-hidden="true"${win(E.pow,story.hard?E.trip:E.powoff)}>${pw(RT.T1c,lw)+pw(RT.T2c,lw)}</g>`;
        if(live)s+=`<g aria-hidden="true"${win(E.pow,hE)}>${hv(RT.T1c,0.13)+hv(RT.T2c,0.13)+hv(RT.HERM,0.11)}</g>`}
      else s+=`<g aria-hidden="true"${win(E.pow,E.powoff)}${story.ants&&live?` data-weak="1"`:''}>${pw(ENT.hv,0.13,' ocentf')+pw(RT.L1)+pw(RT.L2)}${story.ants||story.open?'':pw(RT.T1c,lw)+pw(RT.T2c,lw)+pw(RT.T1C,lw)+pw(RT.T2F,lw)}</g>`;
      if(story.pit){defs+=`<radialGradient id="${gid('hg')}"><stop offset="0" stop-color="#ffc061" stop-opacity=".95"/><stop offset=".45" stop-color="#ff7a1a" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a00" stop-opacity="0"/></radialGradient>`;
        s+=`<g aria-hidden="true"${win(E.pow,E.powoff)}><g class="ocheat">${[bt,bb].map(v=>`<circle cx="${f(X(bx))}" cy="${f(Y(v))}" r="${f(0.34*k)}" fill="url(#${gid('hg')})"/>`).join('')}</g></g>`}
      if(!story.ants&&!story.open)s+=`<g aria-hidden="true"${win(E.pow+0.4,story.hard?E.trip:E.powoff)}>${flo(RT.HERM,C.pow,'#ffe08a',story.weak?0.05:0.09,' cap',[0.1,0.9])+flo(RT.FAN,C.pow,'#ffe08a',0.08,' cap',[0.1,0.9])}</g>`;
      // the click as it pulls in (round the bridge), and arcing on pitted (or ant-jammed) contacts at its two ends
      if(live)s+=`<g aria-hidden="true" class="occlk" style="animation-delay:${dl(E.close+0.1)}"><circle cx="${f(X(bx))}" cy="${f(Y((bt+bb)/2))}" r="${f(0.6*k)}" fill="none" stroke="#ffffff" stroke-width="${f(Math.max(1,.06*k))}"/></g>`;
      if(story.pit||story.ants){let d='';for(const v of [bt,bb])for(let i=0;i<6;i++){const a=i*1.05+v,r1=0.15*k,r2=(0.26+(i%3)*0.06)*k;d+=`M${f(X(bx)+Math.cos(a)*r1)} ${f(Y(v)+Math.sin(a)*r1)}L${f(X(bx)+Math.cos(a)*r2)} ${f(Y(v)+Math.sin(a)*r2)}`}
        s+=`<g aria-hidden="true"${win(E.close+0.05,E.open??E.end)}><path class="ocspk" d="${d}" stroke="#fff3a0" stroke-width="${f(Math.max(1,.035*k))}" stroke-linecap="round" fill="none"/></g>`}
      if(story.cterm)s+=`<g aria-hidden="true"${win(E.pow+0.6,E.powoff)}><g class="ocspk">${[capT.H,capT.F].map(p=>`<circle cx="${f(X(p[0]))}" cy="${f(Y(p[1]+0.2))}" r="${f(0.22*k)}" fill="#fff3a0" fill-opacity=".85"/>`).join('')}</g></g>`}}
  // ---- inside the contactor, cut in half and seen from the side, beside it while it plays (where there's room: right of the capacitor,
  //      over the contactor): the iron core in the base with its coil round the middle leg and the copper shading rings on its poles, the
  //      return springs, the armature over it, the actuator up from the armature through the top with the contact bridge across it (its
  //      spring on top), the fixed contacts on the line strap and the load strap, the saddle clamps on the decks and the wires in and out.
  //      The coil glows and its field runs round the iron; the armature, the actuator and the bridge come down till the contacts touch;
  //      the power runs through. What's wrong shows here too: the burnt coil (it never pulls in), ants on the contacts (they can't close),
  //      pitted contacts (they arc), welded ones (they don't let go), the chatter
  // ---- (v147) the hard start kit, from the user's photos of one: the start capacitor (the tall black can, its warning label, the bleed
  //      resistor across its two terminals) and, beside it, its relay flat against the plate, its face toward you and its mounting ear (the
  //      screw hole, the screw in it) up top, as in the user's photo: the molded ribs across its face, two connectors standing at the top left
  //      (its red and yellow leads, up and over to the run capacitor's HERM and C, on their free tabs), one out to the right at the top and
  //      one at the bottom (the black and the red of its loop round to the can's two terminals), the brass strip at the bottom left and a spare
  //      tab beside the bottom connector. Shown while
  //      the compressor is started with one: as the contactor closes it kicks in (the can glows and its leads carry the burst to HERM), then
  //      the relay clicks it back out. (v148) A part of its own now (its row after the capacitor's): drawn whenever it's installed (still,
  //      but for With one), a dashed outline where it would go when it's recommended (or picked, with none), left out while Without one
  //      plays; the kit and its name tap as the kit
  const hsK=run?story.hs:'',kitM=hsK==='with'?'kit':hsK==='without'?'':r.hs==='yes'?'kit':r.hs==='rec'||sel==='ohs'?'ghost':'';
  if(kitM){let c='';const hX=6.05,hR=0.74,hv0=6.85,hv1=9.55,hry=0.17,ru0=7.15,ru1=8.75,rv0=7.62,rv1=9.02,rt=0.42;
    if(kitM==='ghost'){const gc=dk?'#8fb4ff':'#3b6fd8',gs=`stroke="${gc}" stroke-width="1.4" stroke-dasharray="4 3"`;
      c+=`<path d="M${P2(hX-hR,hv1)}L${P2(hX-hR,hv0)}A${f(hR*k)} ${f(hry*k)} 0 0 0 ${P2(hX+hR,hv0)}L${P2(hX+hR,hv1)}Z" fill="${gc}" fill-opacity=".1" ${gs}/>`
        +`<ellipse cx="${f(X(hX))}" cy="${f(Y(hv1))}" rx="${f(hR*k)}" ry="${f(hry*k)}" fill="${gc}" fill-opacity=".06" ${gs}/>`
        +rr(ru0+0.5,rv1-0.1,ru0+0.92,rv1+rt,0.13,gc,`fill-opacity=".06" ${gs}`)+rr(ru0,rv0,ru1,rv1,0.12,gc,`fill-opacity=".1" ${gs}`)}
    else{
    defs+=`<linearGradient id="${gid('hk')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050607"/><stop offset=".22" stop-color="#2b2f34"/><stop offset=".38" stop-color="#4a5056"/><stop offset=".55" stop-color="#1c1f22"/><stop offset="1" stop-color="#060708"/></linearGradient>`
      +`<linearGradient id="${gid('hr')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34383d"/><stop offset="1" stop-color="#16181b"/></linearGradient>`;
    const kT=[[hX-0.28,hv1+0.02],[hX+0.28,hv1+0.02]],rT=[[ru0+0.3,rv1-0.1],[ru0+0.54,rv1-0.1],[ru1+0.14,rv1-0.34],[ru1+0.14,rv0+0.34]];// the can's two terminals; where each of the relay's wires leaves its connector
    // the can: its shadow, the black can, its warning label (safety orange, a hazard triangle, a few lines of print), a glint, its top, its two
    //      terminals and the bleed resistor across them
    c+=`<rect x="${f(X(hX-hR)+0.16*k)}" y="${f(Y(hv1)+0.22*k)}" width="${f(2*hR*k)}" height="${f((hv1-hv0)*k)}" rx="${f(hR*k*0.3)}" fill="#000" fill-opacity=".2"/>`;
    c+=`<path d="M${P2(hX-hR,hv1)}L${P2(hX-hR,hv0)}A${f(hR*k)} ${f(hry*k)} 0 0 0 ${P2(hX+hR,hv0)}L${P2(hX+hR,hv1)}Z" fill="url(#${gid('hk')})" ${eg('#111316')}/>`;
    {const lu0=hX-hR*0.8,lu1=hX-hR*0.06,lv0=hv0+0.42,lv1=hv1-0.42,tu=(lu0+lu1)/2,tv=lv0+0.5,ts=0.2;
      c+=rr(lu0,lv0,lu1,lv1,0.07,'#e0632a')+rr(lu0+0.05,lv0+0.05,lu1-0.05,lv1-0.05,0.05,'none',`stroke="#f6c2a2" stroke-opacity=".75" stroke-width="${f(Math.max(.5,.02*k))}"`);
      c+=`<path d="M${P2(tu,tv+ts)}L${P2(tu+ts*1.1,tv-ts*0.8)}L${P2(tu-ts*1.1,tv-ts*0.8)}Z" fill="none" stroke="#ffffff" stroke-width="${f(Math.max(.6,.03*k))}" stroke-linejoin="round"/>`;
      let ln='';for(let i=0;i<5;i++){const v=lv1-0.3-i*0.25,w=(lu1-lu0)*[0.7,0.55,0.74,0.5,0.62][i];ln+=`M${P2(tu-w/2,v)}L${P2(tu+w/2,v)}`}
      c+=`<path d="${ln}" stroke="#3a1a08" stroke-opacity=".5" stroke-width="${f(Math.max(.5,.045*k))}"/>`}
    c+=`<path d="M${P2(hX+hR*0.36,hv1-0.2)}L${P2(hX+hR*0.36,hv0+0.25)}" stroke="#ffffff" stroke-opacity=".12" stroke-width="${f(0.12*k)}"/>`;
    c+=`<ellipse cx="${f(X(hX))}" cy="${f(Y(hv1))}" rx="${f(hR*k)}" ry="${f(hry*k)}" fill="#24282c" ${eg('#111316')}/><ellipse cx="${f(X(hX))}" cy="${f(Y(hv1+0.01))}" rx="${f(hR*0.82*k)}" ry="${f(hry*0.82*k)}" fill="#3a2a24"/>`;
    for(const p of kT)c+=rr(p[0]-0.06,p[1],p[0]+0.06,p[1]+0.26,0.015,'#dfe3e6',eg('#dfe3e6'));
    c+=`<path d="M${P2(kT[0][0],kT[0][1]+0.12)}L${P2(kT[1][0],kT[1][1]+0.12)}" stroke="#c9ced3" stroke-width="${f(Math.max(.6,.025*k))}"/>`+rr(hX-0.15,hv1+0.07,hX+0.15,hv1+0.19,0.05,'#4f7fc4',eg('#4f7fc4'))
      +[hX-0.07,hX,hX+0.07].map((u,i)=>`<path d="M${P2(u,hv1+0.07)}L${P2(u,hv1+0.19)}" stroke="${['#c9a227','#8a5a34','#1d2023'][i]}" stroke-width="${f(Math.max(.5,.025*k))}"/>`).join('');
    // the relay: its shadow, the mounting ear up top with the screw through its hole, the black body and its molded ribs, the brass, and
    //      the four red connectors
    c+=`<rect x="${f(X(ru0)+0.14*k)}" y="${f(Y(rv1)+0.2*k)}" width="${f((ru1-ru0)*k)}" height="${f((rv1-rv0)*k)}" rx="${f(0.12*k)}" fill="#000" fill-opacity=".22"/>`;
    c+=rr(ru0+0.5,rv1-0.1,ru0+0.92,rv1+rt,0.13,'#1b1d20',eg('#1b1d20'))+rr(ru0+0.63,rv1+0.06,ru0+0.79,rv1+0.32,0.07,'#060708')+screw(ru0+0.71,rv1+0.19,0.095,0.4);
    c+=rr(ru0,rv0,ru1,rv1,0.12,`url(#${gid('hr')})`,eg('#16181b'))+`<path d="M${P2(ru1-0.04,rv1-0.1)}L${P2(ru1-0.04,rv0+0.1)}" stroke="#000000" stroke-opacity=".35" stroke-width="${f(0.07*k)}"/>`;
    {const rib=(a2,b2,c2,d2)=>`<path d="M${P2(a2,b2)}L${P2(c2,d2)}" stroke="#30353a" stroke-width="${f(0.06*k)}" stroke-linecap="round"/><path d="M${P2(a2,b2)}L${P2(c2,d2)}" stroke="#ffffff" stroke-opacity=".08" stroke-width="${f(0.02*k)}" stroke-linecap="round" transform="translate(${f(-0.02*k)} ${f(-0.02*k)})"/>`;
      c+=rib(ru0+0.92,rv0+0.62,ru0+0.92,rv1-0.1)+rib(ru0+0.1,rv0+0.62,ru1-0.1,rv0+0.62)+rib(ru0+0.98,rv0+0.12,ru0+0.98,rv0+0.56)}
    c+=rr(ru0+0.1,rv0+0.12,ru0+0.86,rv0+0.38,0.03,'#d9bf6a',eg('#b0953f'));
    {let d='';for(const u of [ru0+0.28,ru0+0.48,ru0+0.68])d+=`M${P2(u,rv0+0.12)}L${P2(u,rv0+0.38)}`;c+=`<path d="${d}" stroke="#9c7f2e" stroke-width="${f(Math.max(.5,.02*k))}"/>`}
    c+=rr(ru1-0.74,rv0+0.24,ru1-0.5,rv0+0.44,0.02,'#d9bf6a',eg('#b0953f'));
    // the connectors: the two up at the top left, the two out to the right (each on its brass tab, its red sleeve, the wire leaving it)
    for(const [i,p] of [rT[0],rT[1]].entries())c+=rr(p[0]-0.05,rv1-0.58,p[0]+0.05,rv1-0.4,0.015,'#d9bf6a',eg('#b0953f'))+rr(p[0]-0.085,rv1-0.5,p[0]+0.085,p[1],0.035,'#d8453f',eg('#d8453f'));
    for(const p of [rT[2],rT[3]])c+=rr(ru1-0.5,p[1]-0.05,ru1-0.32,p[1]+0.05,0.015,'#d9bf6a',eg('#b0953f'))+rr(ru1-0.4,p[1]-0.085,p[0],p[1]+0.085,0.035,'#d8453f',eg('#d8453f'));
    // its own loop between the relay and the can (black to one terminal, red to the other), and its leads out to the run capacitor, over the
    //      can and the capacitor's top: red to HERM, yellow to C, each on a free tab
    const toH=[capT.H[0]+0.13,capT.H[1]+0.12],toC=[capT.C[0]+0.13,capT.C[1]+0.12];
    const LK=[rT[2],[rT[2][0]+0.25,rT[2][1]+0.05],[rT[2][0]+0.32,rv1+0.4],[ru1-0.2,rv1+0.85],[7.25,hv1+0.95],[kT[1][0]+0.15,hv1+0.7],[kT[1][0],kT[1][1]+0.24]];
    const LQ=[rT[3],[rT[3][0]+0.36,rT[3][1]+0.08],[rT[3][0]+0.46,rv1+0.25],[rT[3][0]+0.1,rv1+1.15],[7.1,hv1+1.3],[kT[0][0]-0.1,hv1+1.0],[kT[0][0],kT[0][1]+0.24]];
    const LR=[rT[0],[rT[0][0]-0.04,rv1+0.75],[6.6,hv1+1.5],[5.0,11.05],[4.2,11.55],[3.3,11.98],[toH[0]+0.25,12.05],[toH[0],toH[1]+0.55],[toH[0],toH[1]+0.28]];
    const LY=[rT[1],[rT[1][0]-0.02,rv1+1.0],[6.8,hv1+1.75],[5.3,11.4],[4.35,11.82],[3.5,12.02],[toC[0]+0.3,11.98],[toC[0],toC[1]+0.5],[toC[0],toC[1]+0.28]];
    c+=wr(LK,Wc.k,0.1,0.4)+wr(LQ,Wc.r,0.1,0.4)+wr(LY,Wc.y,0.11,0.4)+wr(LR,Wc.r,0.11,0.4);
    for(const [p,col] of [[toH,'#c8302a'],[toC,'#e3bd1c']])c+=rr(p[0]-0.08,p[1]+0.06,p[0]+0.08,p[1]+0.34,0.03,col,eg(col));
    // the kick: the can glowing and the burst down its leads while it's in; the relay's click as it lets go
    if(live&&hsK==='with'){const flk=a=>{const d=sm(a,0.4);return `<path d="${d}" stroke="${C.pow}" stroke-opacity=".35" stroke-width="${f(0.17*k)}" fill="none" stroke-linecap="round"/><path class="ocflo" d="${d}" stroke="#fff2b8" stroke-width="${f(0.08*k)}" fill="none" stroke-linecap="round" stroke-dasharray="${f(0.14*k)} ${f(0.22*k)}" style="--do:${f(-0.72*k)}px"/>`};
      c+=`<g aria-hidden="true"${win(E.kick,E.kickoff)}><g class="ocpul a">${rr(hX-hR*0.9,hv0+0.15,hX+hR*0.9,hv1-0.1,0.3,C.pow,'fill-opacity=".45"')}</g>${flk(LQ)}${flk(LR)}${flk(LY)}</g>`
        +`<g aria-hidden="true" class="occlk" style="animation-delay:${dl(E.kickoff)}"><circle cx="${f(X((ru0+ru1)/2))}" cy="${f(Y((rv0+rv1)/2))}" r="${f(0.8*k)}" fill="none" stroke="#ffffff" stroke-width="${f(Math.max(1,.06*k))}"/></g>`}
    }
    s+=`<g class="og ${kitM==='ghost'?'ohsg':'ohsk'}${sel==='ohs'?' on':''}" data-os="ohs" data-ou="${cur}" tabindex="0" role="button" aria-label="Hard start kit">${c}</g>`;
    // its name, under the relay
    //      (on a phone, short; clear of the rail; over the contactor's name if they'd touch, where it sits small)
    {const fs=Math.max(12,Math.min(15,0.4*k)),t=kitM==='ghost'?(r.hs==='rec'?(narrow?'hard start kit':'hard start kit · recommended'):'no hard start kit'):'hard start kit',w=txtW(t,fs,650)+18,h2=fs*1.55,x=Math.max(narrow?6:L-8,Math.min((narrow?R:W-6)-w,X(hX+hR+0.12)));let y=Y(rv0-0.42)-fs*0.78;
      {const cw=txtW(st('ocon')==='attn'?'contactor · attention':'contactor',fs,650)+18,cx=Math.max(narrow?6:L-8,Math.min(W-cw-6,X(ku1+0.65))),cy=Y(kv1+0.75)-fs*0.78;if(x<cx+cw+3&&cx<x+w+3&&y<cy+h2+3&&cy<y+h2+3)y=cy-h2-3}
      s+=`<g class="otag ohstag${kitM==='ghost'&&r.hs==='rec'?' rec':''}${sel==='ohs'?' on':''}" data-os="ohs" data-ou="${cur}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(fs*1.55)}" rx="${f(fs*0.5)}"/><text x="${f(x+9)}" y="${f(y+fs*1.1)}" font-size="${f(fs)}">${t}</text></g>`}}
  if(run&&(live||still)&&!story.hs){
    // where it goes: the bigger of right of the capacitor over the contactor (under the status signs, above the contactor's name) and
    //      right of the plate (there's room there in the client view); (v148) with the hard start kit on the plate, a little further left,
    //      so it covers the kit whole while it plays rather than leaving a sliver of it showing
    const A0=-0.7,A1=3.7,B0=-0.16,B1=2.72,tagTop=Y(kv1+0.75)-Math.max(12,Math.min(15,0.4*k))*0.78-6;
    const fit=(x0,y0,x1,y1)=>{const fs=Math.min(13.5,Math.max(12,(x1-x0)/22)),th=fs+12,ks=Math.min(76,(x1-x0-16)/(A1-A0),(y1-y0-th-10)/(B1-B0));return {x0,y0,x1,y1,fs,th,ks}};
    // (clear of the contactor's name, wherever that sits)
    const tfs=Math.max(12,Math.min(15,0.4*k)),ttx=st('ocon')==='attn'?'contactor · attention':'contactor',tw=txtW(ttx,tfs,650)+18,tx0=Math.max(6,Math.min(W-tw-6,X(ku1+0.65))),ty0=Y(kv1+0.75)-tfs*0.78;
    const tg={x0:tx0-6,y0:ty0-6,x1:tx0+tw+6,y1:ty0+tfs*1.55+6},clear=r=>r.x1<=tg.x0||r.x0>=tg.x1||r.y1<=tg.y0||r.y0>=tg.y1?[r]:[{...r,y1:tg.y0},{...r,y0:tg.y1},{...r,x1:tg.x0},{...r,x0:tg.x1}];
    const spot=[{x0:X(narrow?4.45:kitM?4.2:4.75),y0:Y(10.95),x1:Math.min(R-4,W-8),y1:tagTop},{x0:X(9.75),y0:Y(11.0),x1:R-4,y1:Y(2.0)}].flatMap(clear).filter(r=>r.x1-r.x0>60&&r.y1-r.y0>60).map(r=>fit(r.x0,r.y0,r.x1,r.y1)).sort((a,b)=>b.ks-a.ks)[0]||{ks:0};
    const ks=spot.ks,fsT=spot.fs,th=spot.th,iw=(A1-A0)*ks+16,ih=(B1-B0)*ks+th+10;
    if(ks>=34){
      const ix=spot.x0+(spot.x1-spot.x0-iw)/2,iy=spot.y0+(spot.y1-spot.y0-ih)/2,ax0=ix+8-A0*ks,by0=iy+ih-6+B0*ks;
      const IX=a=>ax0+a*ks,IY=b=>by0-b*ks,I2=(a,b)=>f(IX(a))+' '+f(IY(b));
      const ir=(a,b,c2,d,rad,fill,ex='')=>`<rect x="${f(IX(Math.min(a,c2)))}" y="${f(IY(Math.max(b,d)))}" width="${f(Math.abs(c2-a)*ks)}" height="${f(Math.abs(d-b)*ks)}" rx="${f(rad*ks)}" fill="${fill}" ${ex}/>`;
      const g=0.12,gA=story.ants?g*0.55:g,isw=Math.max(.5,.018*ks).toFixed(2),ie=c2=>`stroke="${cm(c2,'#000000',.45)}" stroke-width="${isw}"`,moving=live&&E.close!=null;
      const cu='#c47a45',ag='#e3e6e9',fe=dk?'#7c848b':'#8d959c',hb=dk?'#0b0c0e':'#16181b',cav=dk?'#2a2e33':'#3a3f45';
      let q=`<rect class="ocib" x="${f(ix)}" y="${f(iy)}" width="${f(iw)}" height="${f(ih)}" rx="12"/><text class="ocit" x="${f(ix+12)}" y="${f(iy+8+fsT)}" font-size="${f(fsT)}">Inside the contactor</text>`;
      if(iw>=txtW('Inside the contactor',fsT,800)+txtW('cut in half, from the side',fsT-2,600)+40)q+=`<text class="ocis" x="${f(ix+iw-12)}" y="${f(iy+8+fsT)}" font-size="${f(fsT-2)}" text-anchor="end">cut in half, from the side</text>`;// (v148: only where it fits beside the title)
      // the body, cut (its plastic hatched), its hollow; the mounting plate under it
      defs+=`<pattern id="${gid('ih')}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="#ffffff" stroke-opacity=".09" stroke-width="1.4"/></pattern>`
        +`<pattern id="${gid('il')}" width="${f(Math.max(2.5,0.06*ks))}" height="4" patternUnits="userSpaceOnUse"><path d="M0 0V4" stroke="#000000" stroke-opacity=".16" stroke-width="1"/></pattern>`;
      const shell=`M${I2(0,0)}L${I2(3,0)}L${I2(3,1.77)}L${I2(2.5,1.77)}L${I2(2.5,2.45)}L${I2(0.5,2.45)}L${I2(0.5,1.77)}L${I2(0,1.77)}Z`;
      q+=ir(-0.06,-0.1,3.06,0,0.02,'#c3c9cf',ie('#c3c9cf'))+`<path d="${shell}" fill="${hb}"/><path d="${shell}" fill="url(#${gid('ih')})"/>`;
      q+=ir(0.15,0.13,2.85,1.6,0.06,cav)+ir(0.66,1.55,2.34,2.33,0.05,cav)+ir(1.2,2.3,1.8,2.45,0,cav);
      // the iron core (laminated), the shading rings on its outer poles; the coil round its middle leg (cut: its windings), its glow and
      //      the field round the iron while it's on
      const Ec=`M${I2(0.62,0.16)}L${I2(2.38,0.16)}L${I2(2.38,1.12)}L${I2(2.14,1.12)}L${I2(2.14,0.4)}L${I2(1.62,0.4)}L${I2(1.62,1.12)}L${I2(1.38,1.12)}L${I2(1.38,0.4)}L${I2(0.86,0.4)}L${I2(0.86,1.12)}L${I2(0.62,1.12)}Z`;
      q+=`<path d="${Ec}" fill="${fe}" ${ie(fe)}/><path d="${Ec}" fill="url(#${gid('il')})"/>`+ir(0.64,1.0,0.76,1.12,0.01,cu)+ir(2.24,1.0,2.36,1.12,0.01,cu);
      const cuC=story.coil?'#4a2c18':cu;
      q+=ir(0.89,0.43,1.37,1.09,0.03,'#1d2024')+ir(1.63,0.43,2.11,1.09,0.03,'#1d2024')+ir(0.93,0.47,1.33,1.05,0.02,cuC)+ir(1.67,0.47,2.07,1.05,0.02,cuC);
      {let d='';for(let b=0.53;b<1.02;b+=0.065)for(const a0 of [0.93,1.67])d+=`M${I2(a0+0.02,b)}L${I2(a0+0.38,b)}`;q+=`<path d="${d}" stroke="${story.coil?'#1a0e06':'#8a4f22'}" stroke-opacity=".6" stroke-width="${f(Math.max(.4,.014*ks))}"/>`}
      if(story.coil)q+=`<path d="M${I2(1.0,0.98)}L${I2(1.14,0.8)}L${I2(1.05,0.7)}L${I2(1.22,0.52)}" stroke="#000000" stroke-width="${f(Math.max(1,.03*ks))}" fill="none"/>`;
      else{const gl=ir(0.93,0.47,1.33,1.05,0.02,C.pow,'fill-opacity=".75"')+ir(1.67,0.47,2.07,1.05,0.02,C.pow,'fill-opacity=".75"');
        q+=live?`<g${win(E.coil,E.coiloff??E.endcall)}><g class="ocpul a">${gl}</g></g>`:gl;
        const loop=a1=>`M${I2(1.5,0.28)}L${I2(1.5,1.26)}L${I2(a1,1.26)}L${I2(a1,0.28)}Z`;
        const fd=`<path class="ocflo" d="${loop(0.74)+loop(2.26)}" stroke="${C.lv}" stroke-width="${f(Math.max(1,.03*ks))}" fill="none" stroke-linejoin="round" stroke-dasharray="${f(0.07*ks)} ${f(0.06*ks)}" style="--do:${f(-0.26*ks)}px"/>`;
        q+=live?`<g${win(E.coil,E.coiloff??E.endcall)}>${fd}</g>`:fd}
      // the return springs, from the floor up to the armature (squeezed while it's pulled in)
      const sprI=a=>{const n=9,h=(1.24-0.13)/n;let d=`M${I2(a,0.13)}`;for(let i=1;i<=n;i++)d+=`L${I2(a+(i===n?0:(i%2?0.08:-0.08)),0.13+i*h)}`;return `<path d="${d}" stroke="#b7bec5" stroke-width="${f(Math.max(.8,.025*ks))}" fill="none" stroke-linejoin="round"/>`};
      const syI=((1.24-0.13-gA)/(1.24-0.13)).toFixed(3),spC=moving?(story.stuck?'ocspr dn':'ocspr'):'';
      q+=`<g class="ocsp ${spC}" style="--sy:${syI};${moving?`animation-delay:${dl(E.close)},${dl(E.open??1e4)}`:closedNow?`transform:scaleY(${syI})`:''}">${sprI(0.42)+sprI(2.58)}</g>`;
      // the line strap and the load strap through the walls, their fixed contacts (pitted, if they are); the wires in and out under the
      //      saddle clamps on the decks
      const agP=story.pit||story.open?'#3b3029':ag,pT=story.open?1.862:1.91,pB=story.open?2.078:2.03,pI=story.open?0.03:0;
      q+=ir(0.04,1.77,1.0,1.85,0.01,cu,ie(cu))+ir(2.0,1.77,2.96,1.85,0.01,cu,ie(cu))+ir(0.82+pI,1.85,1.0-pI,pT,0.01,agP,ie(agP))+ir(2.0+pI,1.85,2.18-pI,pT,0.01,agP,ie(agP));
      const pits=b=>{let d='';for(const a0 of [0.82,2.0])for(let i=0;i<4;i++)d+=`<circle cx="${f(IX(a0+0.03+i*0.04))}" cy="${f(IY(b+((i%2)*0.012)))}" r="${f(Math.max(.6,.013*ks))}"/>`;return `<g fill="#9a8a7a">${d}</g>`};
      if(story.pit)q+=pits(1.885);
      const wI=(a0,a1)=>`<path d="M${I2(a0,1.89)}L${I2(a1,1.89)}" stroke="${cm(Wc.k,'#000000',.45)}" stroke-width="${f(0.15*ks)}" stroke-linecap="round"/><path d="M${I2(a0,1.89)}L${I2(a1,1.89)}" stroke="${Wc.k}" stroke-width="${f(0.12*ks)}" stroke-linecap="round"/>`;
      q+=wI(A0+0.08,0.27)+wI(2.73,A1-0.08);
      for(const a0 of [0.27,2.73])q+=ir(a0-0.17,1.85,a0+0.17,1.94,0.015,'#d2d5d2',ie('#d2d5d2'))+ir(a0-0.12,1.94,a0+0.12,2.06,0.03,'#e3e6e9',ie('#e3e6e9'))+`<path d="M${I2(a0,2.0)}L${I2(a0,2.06)}" stroke="#4b5157" stroke-width="${f(Math.max(.6,.02*ks))}"/>`;
      if(story.ants){let d='';for(const [a0,b0,an] of [[0.88,1.95,0.3],[2.1,1.94,2.6],[0.62,1.9,0.0],[2.4,1.92,3.1]]){const x=IX(a0),y=IY(b0),dx=Math.cos(an)*0.05*ks,dy=Math.sin(an)*0.05*ks;
          d+=`<circle cx="${f(x-dx)}" cy="${f(y-dy)}" r="${f(.022*ks)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(.018*ks)}"/><circle cx="${f(x+dx*1.1)}" cy="${f(y+dy*1.1)}" r="${f(.028*ks)}"/>`}q+=`<g fill="#1a0d06">${d}</g>`}
      // what moves: the armature, the actuator up from it (its window, the contact spring in it), the bridge with its two contacts
      const mvI=ir(0.3,1.24,2.7,1.44,0.02,fe,ie(fe))+ir(0.3,1.24,2.7,1.44,0.02,`url(#${gid('il')})`)
        +`<path d="M${I2(1.2,1.44)}L${I2(1.8,1.44)}L${I2(1.8,2.58)}L${I2(1.2,2.58)}Z M${I2(1.28,1.98)}L${I2(1.28,2.32)}L${I2(1.72,2.32)}L${I2(1.72,1.98)}Z" fill="${dk?'#50565d':'#5c636b'}" fill-rule="evenodd" ${ie('#5c636b')}/>`
        +`<path d="M${I2(1.5,2.32)}${[1,2,3,4,5].map(i=>`L${I2(1.5+(i===5?0:(i%2?0.07:-0.07)),2.32-i*0.03)}`).join('')}" stroke="#b7bec5" stroke-width="${f(Math.max(.7,.022*ks))}" fill="none"/>`
        +ir(0.8,2.09,2.2,2.17,0.02,cu,ie(cu))+ir(0.82+pI,pB,1.0-pI,2.09,0.01,agP,ie(agP))+ir(2.0+pI,pB,2.18-pI,2.09,0.01,agP,ie(agP))+(story.pit?pits(2.055):'');
      const dyI=(gA*ks).toFixed(2),nChI=live&&story.buzz&&E.open?Math.max(2,2*Math.round((E.open-E.close-0.3)/0.14)):0;
      q+=`<g class="${moving?(story.stuck?'ocmov dn':'ocmov'):''}" style="--dy:${dyI}px;${moving?`animation-delay:${dl(E.close)},${dl(E.open??1e4)}`:''}"${closedNow?` transform="translate(0 ${dyI})"`:''}><g${nChI?` class="occh" style="--ch:${(-0.045*ks).toFixed(2)}px;animation-delay:${dl(E.close+0.3)};animation-iteration-count:${nChI}"`:''}>${mvI}</g></g>`;
      // the power through it while the contacts are closed (only up to the contacts, sputtering, if ants hold them apart); the click as
      //      they land, the arcing on pitted (or ant-jammed) contacts, the flash as they open, welded ones glowing once the coil lets go
      if(E.close!=null){const flI=(pts,w,cls)=>{const d='M'+pts.map(p=>I2(p[0],p[1])).join('L');return `<path d="${d}" stroke="${C.pow}" stroke-opacity=".3" stroke-width="${f(w*ks*2.2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="ocflo${cls}" d="${d}" stroke="${C.powC}" stroke-width="${f(w*ks)}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${f(0.09*ks)} ${f(0.16*ks)}" style="--do:${f(-0.5*ks)}px"/>`};
        const fl=story.pit||story.ants?' flick':'',bb=2.13-gA;
        q+=`<g${win(E.pow,E.powoff)}>${flI([[A0+0.08,1.89],[0.27,1.89],[0.27,1.81],[0.91,1.81]],0.05,fl)}${story.ants||story.open?'':flI([[0.91,1.81],[0.91,bb],[2.09,bb],[2.09,1.81],[2.73,1.81],[2.73,1.89],[A1-0.08,1.89]],0.05,fl)}</g>`;
        if(live)q+=`<g class="occlk" style="animation-delay:${dl(E.close+0.1)}">${[0.91,2.09].map(a=>`<circle cx="${f(IX(a))}" cy="${f(IY(1.94))}" r="${f(0.2*ks)}" fill="none" stroke="#ffffff" stroke-width="${f(Math.max(1,.025*ks))}"/>`).join('')}</g>`;
        if(story.pit||story.ants){let d='';for(const a of [0.91,2.09])for(let i=0;i<6;i++){const an=i*1.05+a,r1=0.03*ks,r2=(0.1+(i%3)*0.035)*ks;d+=`M${f(IX(a)+Math.cos(an)*r1)} ${f(IY(1.94)+Math.sin(an)*r1)}L${f(IX(a)+Math.cos(an)*r2)} ${f(IY(1.94)+Math.sin(an)*r2)}`}
          q+=`<g${win(E.close+0.05,E.open??E.end)}><path class="ocspk" d="${d}" stroke="#fff3a0" stroke-width="${f(Math.max(1,.02*ks))}" stroke-linecap="round" fill="none"/></g>`}
        if(live&&E.open&&!story.ants&&!story.open)q+=`<g class="occlk" style="animation-delay:${dl(E.open)}">${[0.91,2.09].map(a=>`<circle cx="${f(IX(a))}" cy="${f(IY(1.97))}" r="${f(0.075*ks)}" fill="#fff3a0"/>`).join('')}</g>`;
        if(live&&story.stuck)q+=`<g${win(E.coiloff,null)}>${[0.91,2.09].map(a=>`<ellipse cx="${f(IX(a))}" cy="${f(IY(1.9))}" rx="${f(0.14*ks)}" ry="${f(0.05*ks)}" fill="#ff8a3d" fill-opacity=".85"/>`).join('')}</g>`}
      // the parts named, where there's room
      if(ks>=46){const fs=ks>=58?11:10,lc=dk?'#c9ced3':'#3a3f45',lab=(t,b,ta,tb,side)=>{const w=txtW(t,fs,650)+10,x=side<0?IX(A0)+1:IX(A1)-1-w,y=IY(b)-fs*0.75,cx=side<0?x+w:x;
          return `<path d="M${f(cx)} ${f(IY(b))}L${f(IX(ta))} ${f(IY(tb))}" stroke="${lc}" stroke-width="1" fill="none"/><circle cx="${f(IX(ta))}" cy="${f(IY(tb))}" r="1.8" fill="${lc}"/><g class="ocil"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(fs*1.5)}" rx="${f(fs*0.5)}"/><text x="${f(x+5)}" y="${f(y+fs*1.08)}" font-size="${fs}">${t}</text></g>`};
        q+=lab(story.open?'contacts · burnt away':story.pit?'contacts · pitted':'contacts',2.42,0.91,1.99,-1)+lab(story.coil?'coil · burnt':'coil',0.85,1.13,0.78,-1)+lab('magnet',1.4,2.26,1.02,1)+lab('spring',0.55,2.58,0.6,1)}
      // a leader from the cut-away to the contactor
      const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lk=[cl(X(kX),ix+10,ix+iw-10),cl(Y(4.3),iy+10,iy+ih-10)],le=[cl(ix+iw/2,X(ku0)+6,X(ku1)-6),cl(iy+ih/2,Y(kv1)+6,Y(kv0)-6)],lc2=dk?'#9aa3ab':'#5d656c';
      s+=`<g aria-hidden="true"${win(E.x,E.xoff)}><g class="ocins"><path d="M${f(lk[0])} ${f(lk[1])}L${f(le[0])} ${f(le[1])}" stroke="${lc2}" stroke-width="1.3" stroke-dasharray="4 3" fill="none"/><circle cx="${f(le[0])}" cy="${f(le[1])}" r="2.6" fill="${lc2}"/>${q}</g></g>`}}
  // ---- where the wires go off the plate: little signs, and how the compressor and the fan are doing while it plays
  //      (v139: the ones that go somewhere are links to that part, data-ogo)
  const GOn={olps:'the pressure switches',ocomp:'the compressor',ofan:'the fan motor',odisc:'the disconnect'};
  const sgP=[],sign=(u,v,anchor,txt2,cls='',go='')=>{const fs=Math.max(11,Math.min(14,0.36*k)),w=txtW(txt2,fs,650)+16,x=Math.max(6,Math.min(W-w-6,anchor==='end'?X(u)-w:anchor==='middle'?X(u)-w/2:X(u))),h2=fs*1.5;let y=Y(v)-fs*0.75;
    // clear of the signs already up: moved down (or up, if it's over one) past any it runs into
    for(let n=0;n<4;n++){const q=sgP.find(r2=>x<r2[0]+r2[2]+3&&r2[0]<x+w+3&&y<r2[1]+r2[3]+3&&r2[1]<y+h2+3);if(!q)break;y=y+h2/2>=q[1]+q[3]/2?q[1]+q[3]+3:q[1]-h2-3}
    if(!cls)sgP.push([x,y,w,h2]);
    return `<g class="otag ocsign${cls}${go?' link':''}"${go?` data-ogo="${go}" tabindex="0" role="button" aria-label="Go to ${GOn[go]}"`:''}><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(fs*1.5)}" rx="${f(fs*0.75)}"/><text x="${f(x+8)}" y="${f(y+fs*1.08)}" font-size="${f(fs)}">${txt2}</text></g>`};
  const dead=story.coil||story.ants||story.open,hurt=story.weak||story.pit;// (v142: burnt-open contacts run nothing; pitted ones starve the motors)
  const hsA=story.hs?hsAmps():null;
  const comp=!run||dead?'':story.weak?'humming, can’t start':story.pit?'running hot':'running',fan=!run||dead?'':hurt?'running slow':'running';
  // (v163) the wires coming in, each its sign beside it under the shelf: what it carries, and where it comes from
  const sign2=(u,v,l1,l2,go='')=>{const fs=Math.max(11,Math.min(14,0.36*k)),w=Math.max(txtW(l1,fs,700),txtW(l2,fs,600))+18,h2=fs*2.75,x=Math.max(6,Math.min(W-w-6,X(u)));let y=Y(v)-h2/2;
    for(let n=0;n<4;n++){const q=sgP.find(r2=>x<r2[0]+r2[2]+3&&r2[0]<x+w+3&&y<r2[1]+r2[3]+3&&r2[1]<y+h2+3);if(!q)break;y=y+h2/2>=q[1]+q[3]/2?q[1]+q[3]+4:q[1]-h2-4}// (clear of the signs already up)
    sgP.push([x,y,w,h2]);
    return `<g class="otag ocsign ocin2${go?' link':''}"${go?` data-ogo="${go}" tabindex="0" role="button" aria-label="${esc(l1+', '+l2.replace(' ›','')+'. Go to '+GOn[go])}"`:''}><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h2)}" rx="${f(fs*0.7)}"/><text x="${f(x+9)}" y="${f(y+fs*1.2)}" font-size="${f(fs)}">${l1}</text><text class="ocs2" x="${f(x+9)}" y="${f(y+fs*2.35)}" font-size="${f(fs*0.92)}">${l2}</text></g>`};
  s+=sign(narrow?9.5:9.9,-0.35,'middle',narrow?'to compressor ›':'to the compressor ›','','ocomp')+sign(4.15,12.05,'middle',narrow?'to fan ›':'to the fan motor ›','','ofan')+sign2(whip[0]+0.55,ENT.hvS,narrow?'240 V in':'High voltage · 240 V','from the disconnect ›','odisc');
  s+=sign(narrow?9.5:9.9,-0.95,'middle',narrow?'pressure sw ›':'pressure switches ›','','olps')+sign2(psG[0]+0.38,ENT.lvS,narrow?'24 V in':'Low voltage · 24 V','from the furnace');
  //      (v142: the fan's status over the compressor's, so a long one for the compressor doesn't run into the fan's link sign)
  if(story.hs&&run&&(live||still)){const ue=Math.min(10.3,(R-6-ox)/k);s+=`<g${win(E.run,E.runoff)}>${sign(ue,12.2,'end','fan: running',' good')}</g>`;
    if(story.hard){if(live)s+=`<g${win(E.pow,E.trip)}>${sign(ue,11.35,'end',`compressor: humming, can’t start · ${hsA.lra} A`,' warn')}</g>`;s+=`<g${win(E.trip,E.runoff)}>${sign(ue,11.35,'end','compressor: tripped off · 0 A',' bad')}</g>`}
    else{if(live)s+=`<g${win(E.pow,E.kickoff)}>${sign(ue,11.35,'end',`compressor: starting · ${hsA.lra} A`,' warn')}</g>`;s+=`<g${win(E.kickoff,E.runoff)}>${sign(ue,11.35,'end',`compressor: running · ${hsA.run} A`,' good')}</g>`}}
  else if(run&&(live||still)&&comp){const ue=Math.min(10.3,(R-6-ox)/k);s+=`<g${win(E.run,E.runoff)}>${sign(ue,12.2,'end','fan: '+fan,hurt?' warn':' good')}</g><g${win(E.run,hurt&&E.trip?E.trip:E.runoff)}>${sign(ue,11.35,'end','compressor: '+comp,hurt?' warn':' good')}</g>`;
    if(hurt&&E.trip&&live)s+=`<g${win(E.trip,E.runoff)}>${sign(ue,11.35,'end','compressor: tripped off',' bad')}</g>`}
  else if(run&&(live||still)&&dead){const ue=Math.min(10.3,(R-6-ox)/k);s+=`<g${win(E.close??E.coil+0.6,E.end)}>${sign(ue,12.2,'end',story.ants?'fan: sputtering':'fan: off',' bad')}</g><g${win(E.close??E.coil+0.6,E.end)}>${sign(ue,11.35,'end',story.ants?'compressor: sputtering':'compressor: off',' bad')}</g>`}
  // where the trouble is (v142): pitted, the voltage lost across the contacts while power runs; burnt open, no contact while it's pulled in
  if(run&&(live||still)&&(story.pit||story.open))s+=`<g${win(story.open?E.close+0.2:E.pow,story.open?E.open:E.powoff)}>${sign(4.5,4.12,'end',story.open?'no contact':narrow?'V drop':'voltage drop',story.open?' bad':' warn')}</g>`;
  // ---- the parts' names
  const nm=(c,txt2,u,v,anchor)=>{const k2=st(c),cls=k2==='attn'?' attn':k2==='missing'?' miss':'',fs=Math.max(12,Math.min(15,0.4*k)),w=txtW(txt2,fs,650)+18,x=Math.max(narrow?6:L-8,Math.min(W-w-6,anchor==='end'?X(u)-w:X(u))),y=Y(v)-fs*0.78;
    return `<g class="otag${cls}${sel===c?' on':''}" data-os="${c}" data-ou="${cur}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(fs*1.55)}" rx="${f(fs*0.5)}"/><text x="${f(x+9)}" y="${f(y+fs*1.1)}" font-size="${f(fs)}">${txt2}</text></g>`};
  s+=nm('ocap',st('ocap')==='attn'?'capacitor · attention':'capacitor',cX-cR-1.0,cv0+2.9,'end')+nm('ocon',st('ocon')==='attn'?'contactor · attention':'contactor',ku1+0.65,kv1+0.75,'start');
  // (v151) what the capacitor reads, on a card under it (clear of the contactor): its size, then each side's reading and how far off it is;
  //      past its tolerance, the card goes red and says so
  if(capE.tested){const fs=narrow?11:Math.max(12,Math.min(14.5,0.31*k)),lh=fs*1.55,pd=narrow?8:11,x0=Math.max(narrow?6:L-6,X(narrow?-0.25:-0.6)),room=X(ku0-0.3)-x0,y0=Y(cv0-ry)+(narrow?6:10);
    const hd=capE.out?'OUT OF TOLERANCE':'TESTS GOOD',sub=`${capSize(capE.o)} · ±${capE.tol}%`,rw=capE.t.map(x=>[x.nm||'reads',capFmt(x.read)+' µF',capPct(x.d),x.out]);
    const wN=Math.max(...rw.map(x=>txtW(x[0],fs*0.85,800))),wV=Math.max(...rw.map(x=>txtW(x[1],fs,650))),wP=Math.max(...rw.map(x=>txtW(x[2],fs*1.08,800)));
    const need=Math.max(txtW(hd,fs*0.86,800)+fs*0.9,txtW(sub,fs*0.86,600),wN+wV+wP+fs*1.6)+pd*2,sc3=Math.min(1,room/need),F=fs*sc3,w=need*sc3,P0=pd*sc3,h=P0*2+F*1.25+F*1.3+rw.length*lh*sc3;
    if(F>=9.5){// (too small to read, as on a phone under the customer's caption, it's left off: the caption has the readings)
    const bad=capE.out,bg=bad?(dk?'#3a1d1a':'#fff1ee'):(dk?'#1f2427':'#ffffff'),bd=bad?C.bad:(dk?'#3d454c':'#c9d0d5'),ink=dk?'#eef1f3':'#1a1d20',mut=dk?'#a3abb2':'#5d656c';
    let t=`<rect x="${f(x0)}" y="${f(y0)}" width="${f(w)}" height="${f(h)}" rx="${f(F*0.7)}" fill="${bg}" stroke="${bd}" stroke-width="${bad?2:1}"/>`;
    t+=`<text x="${f(x0+P0)}" y="${f(y0+P0+F*0.9)}" font-size="${f(F*0.86)}" font-weight="800" letter-spacing="${f(F*0.06)}" fill="${bad?C.bad:C.good}">${bad?'✕ ':'✓ '}${hd}</text>`;
    t+=`<text x="${f(x0+P0)}" y="${f(y0+P0+F*1.25+F*1.0)}" font-size="${f(F*0.86)}" font-weight="600" fill="${mut}">${esc(sub)}</text>`;
    rw.forEach((x,j)=>{const yb=y0+P0+F*2.55+lh*sc3*(j+0.72),xr=x0+w-P0;t+=`<text x="${f(x0+P0)}" y="${f(yb)}" font-size="${f(F*0.85)}" font-weight="800" letter-spacing="${f(F*0.04)}" fill="${ink}">${x[0]}</text>`
      +`<text x="${f(xr-wP*sc3-F*0.7)}" y="${f(yb)}" font-size="${f(F)}" font-weight="650" fill="${ink}" text-anchor="end">${x[1]}</text><text x="${f(xr)}" y="${f(yb)}" font-size="${f(F*1.08)}" font-weight="800" fill="${x[3]?C.bad:C.good}" text-anchor="end">${x[2]}</text>`});
    s+=`<g class="ocrd${bad?' bad':''}" data-os="ocap" data-ou="${cur}" role="img" aria-label="${esc(`Capacitor ${sub}: `+rw.map(x=>`${x[0]} ${x[1]}, ${x[2]}${x[3]?', out of tolerance':''}`).join('; '))}">${t}</g>`}}
  if(st('owir')==='attn')s+=nm('owir','wiring · attention',0.1,-1.25,'start');
  // ---- the card that tells the cycle (each in its turn); held still: one card for all of it
  let card='';
  {const zw=ENT.zx-24,lft=!narrow&&zw>=250,cw=lft?Math.min(470,zw):Math.min(W-24,narrow?W-24:470),fsT=narrow?14:15.5,fsB=narrow?13:14,lh=fsB*1.38,x0=lft?12:Math.max(12,Math.min(W-cw-12,(L+R)/2-cw/2)),// (v163: on a wide screen, down at the left, clear of the wires coming in under the shelf, when there's room)
      wrap=(t,fs,w)=>{const out=[];let ln='';for(const wd of t.split(' ')){const tr=ln?ln+' '+wd:wd;if(txtW(tr,fs,500)>w&&ln){out.push(ln);ln=wd}else ln=tr}if(ln)out.push(ln);return out};
    const one=(c2,i,last)=>{const lines=wrap(c2[2],fsB,cw-28),h=18+fsT*1.2+lines.length*lh+10,y0=H-(o.bottom??56)-(narrow?8:70)-h,bad=/burnt|ants|pitted|weak|welded|chatters|Nothing|starved|trips|know/.test(c2[1]),t1=story.cards[i+1]?story.cards[i+1][0]:null;
      const body=`<rect x="${f(x0)}" y="${f(y0)}" width="${f(cw)}" height="${f(h)}" rx="12"/><text class="ost" x="${f(x0+14)}" y="${f(y0+12+fsT)}" font-size="${f(fsT)}">${esc(c2[1])}</text>`+lines.map((l,j)=>`<text class="osb" x="${f(x0+14)}" y="${f(y0+18+fsT*1.2+lh*(j+0.78))}" font-size="${f(fsB)}">${esc(l)}</text>`).join('');
      return `<g class="oscard${bad?' bad':''}${live?(t1==null?' ocin':' ocw'):''}"${live?` style="animation-delay:${t1==null?dl(c2[0]):dl(c2[0])+','+dl(t1)}"`:''}>${body}</g>`};
    if(live)card=story.cards.map((c2,i)=>one(c2,i)).join('');
    else if(run){const lastC=still&&story.hs?[0,story.hard?'Without a hard start kit':'With a hard start kit',story.hard?`The compressor can’t get turning against the pressure left in the system: it hums, stalled at about ${hsA.lra} amps, overheats and trips off on its overload. Every hard start wears it, and a new one runs about ${usd(costOf('comp'))}.`:`The kit’s start capacitor gives the compressor a burst of extra push: it’s turning in a split second, the relay takes the kit back out, and it runs at about ${hsA.run} amps. ${lpOff()?'A new compressor runs':`A kit is ${usd(fixPrice('ohs','hs'))}, a new compressor`} about ${usd(costOf('comp'))}.`]:still?[0,story.coil?'The coil is burnt open':story.open?'The contacts are burnt open':story.ants?'Ants are in the way':story.pit?'The contacts are pitted':'How it works','When the thermostat calls, 24 volts through the pressure switches to the coil makes it a magnet; it pulls the contacts closed and 240 volts runs the compressor and the fan, the capacitor giving each its push. When the call ends, a spring opens the contacts and it all stops.'+(story.coil?' Here the burnt coil never pulls in, so nothing runs.':story.open?' Here it pulls in, but the burnt contacts never touch, so nothing runs; one leg is still live through the shunt.':story.ants?' Here ants jam the contacts, so the power sputters.':story.pit&&!story.weak?' Here the pitted contacts lose some of the voltage as heat: the fan runs slow and the compressor runs hot until it trips.':story.weak?' Here the weak capacitor leaves the compressor humming until it trips.':'')]:story.cards[story.cards.length-1];
      card=one(lastC,story.cards.length-1)}}
  // the view's frame for pinching (the plate's middle, at most three times in), kept for renderOut
  outCtlSVG.view={c:[(L+R)/2,(T+B)/2],kMin:1,kMax:3,aw:R-L,ah:B-T};
  return `<svg class="octl${live?' ocrun':''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="The controls up close: the contactor${kitM==='kit'?', the capacitor and the hard start kit':' and the capacitor'}"><defs>${defs}</defs><g class="oscene">${s}</g>${card}</svg>`;
}
