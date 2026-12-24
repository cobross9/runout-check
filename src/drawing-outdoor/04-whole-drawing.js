function outBigSVG(W,H,o={}){
  const dk=isDarkUI(),show=!!o.show,sel=o.sel||'',multi=Array.isArray(S.units)&&S.units.length>1,cur=multi?Math.max(0,Math.min(S.units.length-1,S.unitIx|0)):0,U=multi?S.units.map((u,i)=>i===cur?S:u||S):[S];
  const coilK=sdCoil(o.demo);// (v153) the coil's demo (dirty, clean) rather than a surge (without, with)
  const f=v=>v.toFixed(1),hx=h=>{h=String(h);if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))},cm=(a,b,t)=>'#'+hx(a).map((v,i)=>Math.round(v+(hx(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
  const C={ink:dk?'#e6e8eb':'#22262b',muted:dk?'#9aa0a6':'#6b7076',lawn:dk?'#33493a':'#b5d29a',lawnE:dk?'#2a3d30':'#a3c487',bed:dk?'#4b4741':'#dcd4c7',bedD:dk?'#5c574f':'#c5bcae',brick:dk?'#6b5649':'#caa48a',brick2:dk?'#604d41':'#bf987d',mortar:dk?'#3d3935':'#ece6dd',
    slab:dk?'#55585c':'#d3d3d0',roof:dk?'#2c2f33':'#5b6066',fascia:dk?'#4a4e54':'#fbfaf8',gutter:dk?'#5c6168':'#f0efed',conc:dk?'#6e7175':'#d8d9d7',plas:dk?'#55595e':'#8e959b',metal:dk?'#7b8289':'#a9b0b7',
    bad:dk?'#ff8a78':'#c4553b',warn:dk?'#ffcf6b':'#c98a12',water:dk?'#86bdf0':'#3b82c4',plant:dk?'#3f6b45':'#5e9a55',plant2:dk?'#335a39':'#4c8546',edge:dk?'#0d0f11':'#2a2e33'};
  const ZS=100,OV=18;// the eave: the soffit 100" up, the roof out 18" from the wall
  // ---- each system laid out left to right: its outlet on the wall at its left, its pad out from the wall, its line set, disconnect and surge protector at its right
  let x=30;const L=U.map((u,i)=>{const dmo=!!o.demo&&i===cur,r0=outRec(u),r=dmo&&!coilK?{...r0,surge:o.demo==='with'?'yes':'none'}:r0,D=outDims(u),pl=D.W+6,g=r.wall,st=c=>ostat(c,u),
      qs=c=>{const q=oqOf(c,u);if(!(dmo&&coilK&&c==='ounit'))return q;const z=q.filter(k=>k!=='dirty');return o.demo==='dirty'?[...z,'dirty']:z};// (v153) the coil drawn dirty, or clean, for its demo
    const pq=qs('opad'),zP=r.pad==='ground'?0:r.pad==='stand'?16:pq.includes('sink')?1.2:pq.includes('low')?1.3:3;
    const e={i,u,r,D,pl,g,st,qs,dmo,x0:x,zP,hp:outHP(u),fin:outFin(u),ux0:x+3,uy0:g+3,uz0:r.pad==='ground'?-0.8:zP,dX:x+pl+16,lX:x+pl+3.6,oX:x+pl+22.5};x+=pl+50;return e});
  const XR=x-50+44,YB=Math.max(...L.map(e=>e.g+e.pl))+12,YG=YB+18,GX0=-14,GX1=XR+14,GT=7,att=(cfgLoc()!=='vc');
  // ---- what the view takes in: the whole scene, or the part picked (and its neighbors)
  const E=L[cur],ux1=E.ux0+E.D.W,uy1=E.uy0+E.D.W,[,eX]=outSvc(E.D.W),runE=outRun(E.u),top=E.uz0+E.D.H,SB={ounit:[E.ux0-8,E.uy0-8,0,ux1+12,E.uy0+E.D.W+8,top+12],opad:[E.x0-8,E.g-6,0,E.x0+E.pl+10,E.g+E.pl+10,top+4],otie:[E.x0-8,E.g-6,0,E.x0+E.pl+10,E.g+E.pl+10,top],
    oclear:[E.ux0-16,0,0,ux1+34,E.uy0+E.D.W+16,top+64],odisc:E.qs('odisc').includes('panel')&&E.st('odisc')!=='missing'?[ux1-6,E.uy0-3,E.uz0+6,ux1+10,E.uy0+eX+3,top+2]:[E.dX-15,0,30,E.dX+20,16,62],owhip:[ux1-4,0,0,E.dX+9,E.uy0+10,56],orcpt:[E.oX-12,0,6,E.oX+12,14,34],osurge:E.qs('odisc').includes('panel')&&E.st('odisc')!=='missing'?[ux1-6,E.uy0-3,E.uz0+6,ux1+12,E.uy0+eX+8,top+4]:[E.dX-9,0,32,E.dX+20,12,58],
    olins:[ux1-6,0,0,E.lX+12,E.uy0+10,runE==='cover'?ZS:E.uz0+24],olsup:[E.lX-14,0,0,E.lX+16,12,ZS],owall:runE==='cover'?[E.lX-16,0,ZS-26,E.lX+18,OV+6,ZS+8]:[E.lX-14,0,E.uz0,E.lX+16,14,E.uz0+26],ocaps:[ux1-6,E.uy0-3,E.uz0+2,ux1+7,E.uy0+9,E.uz0+12],ofan:[E.ux0-1,E.uy0-1,top-7,ux1+1,E.uy0+E.D.W+1,top+15]};
  Object.assign(SB,outInSB(E));
  const wb=o.whole?[E.ux0-6,E.uy0-6,0,ux1+12,uy1+11,top+17]:null,zoom=(!!wb||!!(sel&&SB[sel]))&&!o.demo,dT=o.demoT||0,dWide=!!o.demo&&!coilK&&dT<SD_CUT,dTight=coilK?[E.ux0-16,E.uy0-6,0,ux1+14,uy1+10,top+28]:[E.ux0-2,0,0,E.dX+10,E.uy0+E.D.W*0.65,63],dfr=o.demo?(dWide?[E.x0-4,0,0,E.dX+12,E.uy0+E.D.W+4,ZS+6]:dTight):null,bx=dfr||wb||(zoom?SB[sel]:[GX0,0,-GT,GX1,YG,ZS+12]);
  const head=[],obst=[],hdTxt=(t,c,w,fs)=>head.push([t,c,w,fs]),narrow=W<560,fs=narrow?12:13,lh=fs+5,x1Of=e=>e.ux0+e.D.W,zPBof=e=>Math.max(11.9,e.D.H*0.42);
  if(!o.demo&&!(o.whole&&narrow)&&!(show&&WK.on)){ const u=E.u,b=brandName(outBrand(u)),yr=u.uYearO||0,iss=outIssues(u).length,aft=!!AppCore&&AppCore.scenario==='after',was=aft&&AppCore.beforeInfo().issues.some(x=>x.sel==='out');
    hdTxt((multi?unitName(cur)+' · ':'')+(show?'Your outdoor unit':(b?b+' ':'Outdoor unit: ')+outKind(u)+' · '+tonTxt(Number(u.tons)||3)+' ton'+(String(u.stages)==='2'?', two-stage':String(u.stages)==='v'?', variable-speed':'')),C.ink,800,fs+1);
    if(yr)hdTxt(`Made ${yr} · ${ageTxt(yr)}${yr<2010&&!show?' · built before 2010: check for R-22':''}`,yr<2010&&!show?C.bad:C.muted,600,fs);
    if(aft&&was&&!iss)hdTxt('Done right',dk?'#7fd49a':'#2f8f55',800,fs);else if(iss&&!show)hdTxt(`${iss} thing${iss>1?'s':''} to point out outside`,C.bad,700,fs)}
  // the surge's caption card, while it plays: what's happening, then what it did. Room is made for it over the drawing, or beside it when
  //      the drawing's area is wide (presenting on a tablet held sideways), clear of the rail on a phone
  const dcard=o.demo?(()=>{const w=Math.min(narrow?W-74:390,W-28),tf=narrow?14.5:15.5,bf=narrow?12.5:13.5,hf=narrow?11.5:12,pad=12,
      wrap=t=>{const ls=[];let c='';for(const wd of t.split(' ')){const tr=c?c+' '+wd:wd;if(c&&txtW(tr,bf,500)>w-pad*2){ls.push(c);c=wd}else c=tr}if(c)ls.push(c);return ls};
      let A,B;if(coilK){// (v153) the coil: what dirt does to it, or what a cleaning does
        const rk=riskOf('coil',S),tot=riskSum(rk);
        A=o.demo==='dirty'?{t:'A dirty coil',b:wrap('The coil is where your home’s heat leaves the house. Dirt, grass and cottonwood plug its fins, so the air can’t get through.')}
          :{t:'A coil cleaning',b:wrap('We spray a coil cleaner into the fins and rinse the dirt out, so the air gets through again.')};
        B=o.demo==='dirty'?{t:'With a dirty coil',b:wrap('The heat stays in. The pressure climbs, so the compressor runs hotter and longer and can use up to 30% more power. On the hottest days it can overheat and shut off.'),bill:{steps:rk.map((k,j)=>riskSum(rk.slice(0,j+1))),tot,x:'+ up to 30% more power'}}
          :{t:'With a clean coil',b:wrap('The air passes through freely and carries the heat away. The compressor runs cooler, and your system runs less.'),bill:{ok:1,tot,fix:fixPrice('ounit','coil')}}}
      else{A={t:'A power surge',b:wrap("Lightning nearby or the grid switching sends a spike through the house's wiring, out to the unit.")};
        const rk=riskOf('surge',S),rest=rk.filter(k=>k!=='comp'&&k!=='fan').map(k=>COST_NM[k].toLowerCase()),tot=riskSum(rk);
        B=o.demo==='with'?{t:'With a surge protector',b:wrap('It catches the spike at the disconnect and sends it to ground. The unit runs on.'),bill:{ok:1,tot,fix:fixPrice('osurge','surge')}}
          :{t:'No surge protector',b:wrap(`The spike goes through the disconnect and down the whip into the unit. It can burn out the compressor and the fan motor${rest.length?`, and take out the ${joinSay(rest)}`:''}.`),bill:{steps:rk.map((k,j)=>riskSum(rk.slice(0,j+1))),tot}}}
      const bF=Math.round(bf*1.6),hOf=(q,x)=>pad+tf+7+q.b.length*(bf+5)+(q.bill?bF+10+(q.bill.x?bf+6:0):0)+(x?hf+6:0)+pad-3;return {w,tf,bf,hf,pad,A,B,bF,hOf,h:Math.max(hOf(A),hOf(B,1)),y:(o.top??56)+head.length*lh+6}})():null;
  // the whole unit running (v139): its cards, laid out like the surge's (over the drawing, or beside it when there's room across)
  const wcard=o.whole?(()=>{const w=Math.min(narrow?W-74:390,W-28),tf=narrow?14.5:15.5,bf=narrow?12.5:13.5,pad=12,
      wrap=t=>{const ls=[];let c='';for(const wd of t.split(' ')){const tr=c?c+' '+wd:wd;if(c&&txtW(tr,bf,500)>w-pad*2){ls.push(c);c=wd}else c=tr}if(c)ls.push(c);return ls};
      const list=o.whole.cards.map(q=>({t0:q[0],t:q[1],b:wrap(q[2]),bad:q[3]==='bad'})),hOf=q=>pad+tf+7+q.b.length*(bf+5)+pad-3;
      return {w,tf,bf,pad,list,hOf,h:Math.max(...list.map(hOf)),y:(o.top??56)+head.length*lh+6}})():null,cd=dcard||wcard;
  // (v160) the whole unit: How it's running, its gauges, at the right (not on a phone)
  const gcard=o.whole&&o.whole.gc&&!narrow?(()=>{const g=o.whole.gc,rows=['pw','ht','lt',...(g.pit||g.buzz?['vt']:[])],A=g.A;return {w:252,rh:52,rows,h:40+rows.length*52,nf:(A.run+1.4)/(A.lra*1.15)}})():null;
  const mt0=(o.top??56)+head.length*lh+10,mb=o.bottom??56,mr=narrow?14:64,cSide=!!cd&&W-28-mr-cd.w-16>(H-mt0-mb)*1.1,mt=mt0+(cd&&!cSide?cd.h+10:0),ml=14+(cSide?cd.w+16:0),aw=Math.max(60,W-ml-mr-(gcard?gcard.w+16:0)),ah=Math.max(60,H-mt-mb);// (v160) room at the right for the gauges
  const keep={...ISO};let out='';
  try{
    ISO.sc=1;ISO.ox=0;ISO.oy=0;ISO.zl=0;outBigSVG.openNow={cut:false,pan:false,u:cur};
    const cs=[];for(const xx of [bx[0],bx[3]])for(const yy of [bx[1],bx[4]])for(const zz of [bx[2],bx[5]])cs.push(P(xx,yy,zz));
    const b0=[Math.min(...cs.map(p=>p[0])),Math.min(...cs.map(p=>p[1])),Math.max(...cs.map(p=>p[0])),Math.max(...cs.map(p=>p[1]))],bw=b0[2]-b0[0],bh=b0[3]-b0[1];
    const camB=dWide?(()=>{const q=[];for(const xx of [dTight[0],dTight[3]])for(const yy of [dTight[1],dTight[4]])for(const zz of [dTight[2],dTight[5]])q.push(P(xx,yy,zz));return [Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))]})():null;
    // the whole scene's fit (the tags are sized against it)
    const scAll=zoom||dfr?(()=>{const q=[];for(const xx of [GX0,GX1])for(const yy of [0,YG])for(const zz of [-GT,ZS+12])q.push(P(xx,yy,zz));const w2=Math.max(...q.map(p=>p[0]))-Math.min(...q.map(p=>p[0])),h2=Math.max(...q.map(p=>p[1]))-Math.min(...q.map(p=>p[1]));return Math.min(aw/w2,ah/h2,9)})():0;
    let sc=Math.min(aw/bw,ah/bh,zoom?({ocaps:18,ofan:15,ocon:22,ocap:22,ohs:22,owir:22,osol:18,olps:18,ohps:18,odry:16,ocomp:14})[sel]||11:dfr?12:9);ISO.sc=sc;ISO.ox=ml+(aw-bw*sc)/2-b0[0]*sc;ISO.oy=mt+(ah-bh*sc)/2-b0[1]*sc;
    // the user's own zoom and pan on top (pinch, wheel, drag), about the middle of the drawing's area
    const vc=[ml+aw/2,mt+ah/2],kMax=Math.max(1,32/sc),kMin=0.45;outBigSVG.view={c:vc,kMin,kMax,aw,ah};
    // a surge pushing in: the move from the wide frame to the close one, done by CSS (the close frame's own fit, against this one)
    let cam=null;if(camB){const w2=camB[2]-camB[0],h2=camB[3]-camB[1],s2=Math.min(aw/w2,ah/h2,12),k=s2/sc;cam={k,tx:ml+(aw-w2*s2)/2-camB[0]*s2-k*ISO.ox,ty:mt+(ah-h2*s2)/2-camB[1]*s2-k*ISO.oy}}
    {const v=dWide?null:o.view;if(v&&(v.k!==1||v.px||v.py)){const kU=Math.max(kMin,Math.min(kMax,v.k));sc*=kU;ISO.sc=sc;ISO.ox=vc[0]+kU*(ISO.ox-vc[0])+v.px;ISO.oy=vc[1]+kU*(ISO.oy-vc[1])+v.py}}outBigSVG.cam={sc:ISO.sc,ox:ISO.ox,oy:ISO.oy};
    // the tags a little bigger as it's zoomed in (to the 0.3 power of the zoom against the whole scene), never over 4 px more
    const fsT=Math.round(Math.max(fs-1,Math.min(fs+4,fs*Math.pow(sc/(scAll||sc/((o.view&&o.view.k)||1)),0.3)))*2)/2;
    const pts=a=>'M'+a.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z',sw=Math.max(0.5,Math.min(1.3,0.16*sc)).toFixed(2);
    const qd=(a,b,c,d,fill,ex='')=>`<path d="${pts([P(...a),P(...b),P(...c),P(...d)])}" fill="${fill}" ${ex}/>`;
    const ln=(a,b,stroke,w,ex='')=>{const A=P(...a),B=P(...b);return `<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" ${ex}/>`};
    const eg=c=>`stroke="${cm(c,C.edge,0.55)}" stroke-width="${sw}" stroke-linejoin="round"`;
    // a solid box lit from the upper left: top, the +y face and the +x face (darkest)
    const box=(x0,y0,z0,l,d,h,c,o2={})=>{const t=cm(c,'#ffffff',o2.lt??0.14),fx=cm(c,'#000000',o2.dk??0.2),e=o2.noEdge?'':eg(c);
      return qd([x0,y0,z0+h],[x0+l,y0,z0+h],[x0+l,y0+d,z0+h],[x0,y0+d,z0+h],t,e)+qd([x0,y0+d,z0],[x0+l,y0+d,z0],[x0+l,y0+d,z0+h],[x0,y0+d,z0+h],c,e)+qd([x0+l,y0,z0],[x0+l,y0+d,z0],[x0+l,y0+d,z0+h],[x0+l,y0,z0+h],fx,e)};
    const ghost=(x0,y0,z0,l,d,h,c)=>{const a=[[x0,y0,z0+h],[x0+l,y0,z0+h],[x0+l,y0+d,z0+h],[x0,y0+d,z0+h]],bb=[[x0+l,y0+d,z0],[x0,y0+d,z0],[x0+l,y0,z0]];
      return `<g class="oghost"><path d="${pts([P(...a[0]),P(...a[1]),P(...a[2]),P(...a[3])])}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="1.4" stroke-dasharray="4 3"/>`
        +`<path d="M${P(...a[3]).map(f).join(' ')}L${P(...bb[1]).map(f).join(' ')}L${P(...bb[0]).map(f).join(' ')}L${P(...bb[2]).map(f).join(' ')}L${P(...a[1]).map(f).join(' ')}M${P(...bb[0]).map(f).join(' ')}L${P(...a[2]).map(f).join(' ')}" fill="${c}" fill-opacity=".06" stroke="${c}" stroke-width="1.4" stroke-dasharray="4 3"/></g>`};
    // a box with softly rounded upright corners (radius r), lit like box(): the +y face in the light, the +x face in shade, each corner turning
    // from one to the other; with its rounded top and one crisp outline round what shows
    const rbox=(x0,y0,z0,L,D,H,r,c,o2={})=>{const cY=o2.cY||c,cX=o2.cX||cm(c,'#000000',0.18),top=o2.top||cm(c,'#ffffff',0.12),x1=x0+L,y1=y0+D,z1=z0+H,Q=Math.PI/4,ph=ISO.rt?Math.atan2(ISO.rt.s,ISO.rt.c):0;
      const shade=t=>t>=2*Q?cm(cY,'#ffffff',Math.min(1,(t-2*Q)/Q)*0.07):t<=0?cm(cX,'#000000',Math.min(1,-t/Q)*0.1):cm(cY,cX,1-t/(2*Q));
      const at=(cx,cy,t,z)=>P(cx+r*Math.cos(t),cy+r*Math.sin(t),z);
      const arc=(cx,cy,a0,a1,n)=>{let o='';for(let k=0;k<n;k++){const t0=a0+(a1-a0)*k/n,t1=a0+(a1-a0)*(k+1)/n;o+=`<path d="${pts([at(cx,cy,t0,z0),at(cx,cy,t1,z0),at(cx,cy,t1,z1),at(cx,cy,t0,z1)])}" fill="${shade((t0+t1)/2)}" stroke="${shade((t0+t1)/2)}" stroke-width=".4"/>`}return o};
      let o=qd([x0+r,y1,z0],[x1-r,y1,z0],[x1-r,y1,z1],[x0+r,y1,z1],cY)+qd([x1,y1-r,z0],[x1,y0+r,z0],[x1,y0+r,z1],[x1,y1-r,z1],cX)
        +arc(x0+r,y1-r,2*Q,3*Q-ph,2)+arc(x1-r,y1-r,0,2*Q,6)+arc(x1-r,y0+r,-Q-ph,0,2);
      const tp=[];[[x1-r,y1-r,0],[x0+r,y1-r,2*Q],[x0+r,y0+r,4*Q],[x1-r,y0+r,6*Q]].forEach(([cx,cy,a])=>{for(let k=0;k<=5;k++)tp.push(at(cx,cy,a+k/5*2*Q,z1))});
      o+=`<path d="${pts(tp)}" fill="${top}"/>`;
      if(!o2.noEdge){const bot=[],ls=at(x0+r,y1-r,3*Q-ph,z1),rs=at(x1-r,y0+r,-Q-ph,z1);for(let k=0;k<=3;k++)bot.push(at(x0+r,y1-r,3*Q-ph-k/3*(Q-ph),z0));for(let k=0;k<=6;k++)bot.push(at(x1-r,y1-r,2*Q-k/6*2*Q,z0));for(let k=0;k<=3;k++)bot.push(at(x1-r,y0+r,-k/3*(Q+ph),z0));
        o+=`<path d="M${f(ls[0])} ${f(ls[1])}L${bot.map(p=>f(p[0])+' '+f(p[1])).join('L')}L${f(rs[0])} ${f(rs[1])}" fill="none" ${eg(c)}/><path d="${pts(tp)}" fill="none" ${eg(top)}/>`}
      return o};
    const flat=(cx,cy,cz,r,n=40)=>{const a=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2;a.push(P(cx+r*Math.cos(t),cy+r*Math.sin(t),cz))}return a};
    const wallC=(cx,cz,r,y=0,n=28)=>{const a=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2;a.push(P(cx+r*Math.cos(t),y,cz+r*Math.sin(t)))}return a};
    const REL={oclear:['oclear','ounit','opad'],opad:['opad','ounit','otie'],otie:['otie','opad','ounit'],ounit:['ounit','opad','ofan'],ofan:['ofan','ounit'],olins:['olins','olsup','owall','ocaps'],olsup:['olsup','olins'],owall:['owall','olins'],odisc:['odisc','osurge','owhip'],osurge:['osurge','odisc'],owhip:['owhip','odisc'],ocon:['ocon','ocap','ohs','owir','ounit'],ocap:['ocap','ocon','ohs','owir','ounit'],ohs:['ohs','ocap','ocon','owir','ounit'],owir:['owir','ocon','ocap','ohs','ounit'],ocomp:['ocomp','osol','olps','ohps','odry','ounit'],osol:['osol','ocomp','olps','ohps','odry','ounit'],olps:['olps','ohps','ocomp','osol','odry','ounit'],ohps:['ohps','olps','ocomp','osol','odry','ounit'],odry:outDrierIn(E.u)?['odry','ocomp','osol','olps','ohps','ounit']:['odry','olins']},lit=s2=>(REL[sel]||[sel]).includes(s2);
    const grp=(i,sub,body,lab)=>{if(!body)return '';const on=i===cur&&lit(sub);return `<g class="og${on?' on':''}" data-os="${sub}" data-ou="${i}" tabindex="0" role="button" aria-label="${esc(lab||COMP[sub].n)}">${body}</g>`};
    const tags=[];const tag=(i,sub,p3,text,side,k,ns)=>{if(o.demo&&(coilK||!['odisc','owhip','osurge','ounit'].includes(sub)))return;const p=P(...p3);tags.push({i,sub,ax:p[0],ay:p[1],text,side,k:k||'',ns:!!ns})};
    // ---- the picture's own patterns: brick on the wall's plane, gravel on the ground's
    const m=(a,b,c,d,e,g2)=>`matrix(${[a,b,c,d,e,g2].map(v=>v.toFixed(4)).join(' ')})`;
    let defs=`<pattern id="obrk" patternUnits="userSpaceOnUse" width="16.75" height="5.25" patternTransform="${m(0.866*sc,0.5*sc,0,sc,ISO.ox,ISO.oy)}"><rect width="16.75" height="5.25" fill="${C.mortar}"/>`
      +`<rect x="0" y="0" width="8" height="2.25" fill="${C.brick}"/><rect x="8.375" y="0" width="8" height="2.25" fill="${C.brick2}"/><rect x="-4.19" y="2.625" width="8" height="2.25" fill="${C.brick2}"/><rect x="4.19" y="2.625" width="8" height="2.25" fill="${C.brick}"/><rect x="12.56" y="2.625" width="8" height="2.25" fill="${C.brick2}"/></pattern>`
      +`<pattern id="ogrv" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="${m(0.866*sc,0.5*sc,-0.866*sc,0.5*sc,ISO.ox,ISO.oy)}"><rect width="7" height="7" fill="${C.bed}"/><circle cx="1.2" cy="1.5" r=".7" fill="${C.bedD}"/><circle cx="4.6" cy="3.1" r=".55" fill="${C.bedD}"/><circle cx="2.8" cy="5.6" r=".6" fill="${C.bedD}"/><circle cx="6.1" cy="6.2" r=".45" fill="${C.bedD}"/></pattern>`
      +`<radialGradient id="osh"><stop offset="0" stop-color="#000" stop-opacity="${dk?.45:.28}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
    // ---- the yard and the wall
    // the yard as a slice of ground (its soil edge showing), gravel along the house, the brick wall the width of it standing on its slab
    const soil=dk?'#4a3b2e':'#9a7a58',soil2=dk?'#3d3026':'#86694b';
    out+=qd([GX0,YG,-GT],[GX1,YG,-GT],[GX1,YG,0],[GX0,YG,0],soil,eg(soil))+qd([GX1,0,-GT],[GX1,YG,-GT],[GX1,YG,0],[GX1,0,0],soil2,eg(soil2))+qd([GX0,0,0],[GX1,0,0],[GX1,YG,0],[GX0,YG,0],C.lawn,eg(C.lawn));
    out+=qd([GX0,0,0],[GX1,0,0],[GX1,YB,0],[GX0,YB,0],'url(#ogrv)')+ln([GX0,YB,0],[GX1,YB,0],cm(C.bed,'#000',.25),Math.max(1,sc*.5));
    out+=qd([GX0,0,0],[GX1,0,0],[GX1,0,ZS],[GX0,0,ZS],'url(#obrk)')+qd([GX1,-9,-GT],[GX1,0,-GT],[GX1,0,ZS],[GX1,-9,ZS],cm(C.brick,'#000',.28),eg(C.brick))+qd([GX0,0,0],[GX1,0,0],[GX1,0,6],[GX0,0,6],C.slab,eg(C.slab));
    // ---- on the wall, system by system: the outlet, what crowds it, the line set and the power coming down from the attic, the disconnect, the surge protector
    L.forEach(e=>{const {i,r,st,qs}=e,cq=qs('oclear');let w='';
      // the service outlet: GFCI in a weatherproof box, its bubble cover
      {const s0=st('orcpt'),q=qs('orcpt');let b='';if(s0==='missing')b=ghost(e.oX-1.8,0,15,3.6,2.4,5.4,C.bad);
        else{b=box(e.oX-1.7,0,15.2,3.4,2.2,5,dk?'#c9c6be':'#f3f1ec')+qd([e.oX-1.1,2.21,16.1],[e.oX+1.1,2.21,16.1],[e.oX+1.1,2.21,17.8],[e.oX-1.1,2.21,17.8],dk?'#dcd8ce':'#ffffff',eg('#cccccc'))+qd([e.oX-1.1,2.21,18.4],[e.oX+1.1,2.21,18.4],[e.oX+1.1,2.21,19.6],[e.oX-1.1,2.21,19.6],dk?'#dcd8ce':'#ffffff',eg('#cccccc'));
          if(!q.includes('cover'))b+=`<g opacity=".55">${box(e.oX-2.4,0,14.2,4.8,4,7.6,dk?'#8a9097':'#c9ced3',{lt:.25,dk:.12})}</g>`}
        if(i===cur)tag(i,'orcpt',[e.oX+2.4,1,17],'service outlet','r',s0);w+=grp(i,'orcpt',b)}
      if(cq.includes('gas')){const gx=e.x0-4;w+=grp(i,'oclear',box(gx-3.5,0,22,7,5.5,8.5,C.metal)+box(gx-0.6,0,30.5,1.2,1.2,4,'#4d5157')+box(gx-2.2,0,34,4.4,3.2,2.6,'#8f969c')+box(gx-0.6,0,6,1.2,1.2,16,'#4d5157'))}
      if(cq.includes('dryer')){const vx=e.x0+5;w+=grp(i,'oclear',box(vx-2.2,0,12,4.4,3.2,3.6,dk?'#bfbcb4':'#f1efea')+[[2,4,15.5,1.6],[4.5,6.5,14,2],[7.5,8.5,16,2.4]].map(([dx,dy,dz,rr])=>{const p=P(vx+dx,dy,dz);return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(rr*sc)}" fill="${dk?'#c9ccd0':'#ffffff'}" fill-opacity=".7"/>`}).join(''))}
      // the power coming down from the attic in conduit, down the wall beside the disconnect and up into its bottom, the way they're piped
      //      (both conduits into the bottom: the house's power on the left, the whip on the right)
      const discM=!e.dmo&&st('odisc')==='missing',onUnit=qs('odisc').includes('panel'),dW=6.4,dD=3.6,dH=10.6,zDb=40,dx0=e.dX-dW/2,cx2=dx0-3.2;
      e.supP=discM||onUnit?[[cx2,1.3,ZS-1],[cx2,1.3,discM?30:e.uz0+e.D.H-4]]:[[cx2,1.9,ZS-1],[cx2,1.9,zDb-3.6],[dx0+1.4,1.9,zDb-3.6],[dx0+1.4,1.9,zDb-0.9]];
      e.dbox=discM?null:onUnit?null:[dx0,0,zDb,dW,dD,dH];
      w+=isoHose(e.supP,0.45,PAL.conduit,{ew:0.12,bend:2});
      // the line set: most houses have it built in, coming out of the wall right by the unit (zX up); a replaced one runs up the outside of the
      //      wall to the eave in a metal cover (hat channel, flanges screwed to the wall, telescoping sections) with the lines coming out its foot
      const run=outRun(e.u),ins=st('olins'),iq=qs('olins'),zR=e.uz0+6.2,zX=e.uz0+13,zIn=ZS-1;
      const foamPal=iq.includes('sun')?['#3b352d','#8a7e6c','#6e6352','#b3a690']:r.cov==='wrap'?['#22262a','#8d9399','#6e747a','#c8cdd1']:PAL.foam;
      if(run==='cover'){const cS=st('olsup'),cq=qs('olsup'),zCb=e.uz0+(cq.includes('open')?18:10.5),cx0=e.lX-1.5,cx1=e.lX+3.9,dp=3.3;
        let ls=isoHose([[e.lX+2.4,1.9,e.uz0+4.8],[e.lX+2.4,1.9,zIn]],0.28,PAL.copper,{ew:0.07})+(ins==='missing'?isoHose([[e.lX,1.9,zR],[e.lX,1.9,zIn]],0.44,PAL.copper,{ew:0.08}):isoHose([[e.lX,1.9,zR],[e.lX,1.9,zIn]],1,foamPal,{ew:0.12}));
        if(cS==='missing'&&ins!=='missing'&&iq.includes('torn'))[0.32,0.58].forEach(t=>{const z=zR+(zIn-zR)*t;ls+=isoHose([[e.lX,1.9,z],[e.lX,1.9,z+5]],0.44,PAL.copper,{ew:0.08})});
        if(cS==='missing'&&ins!=='missing'&&iq.includes('tape'))[0.25,0.5,0.75].forEach(t=>{const z=zR+(zIn-zR)*t;ls+=isoHose([[e.lX,1.9,z],[e.lX,1.9,z+1.1]],1.08,['#8d8d8d','#f4f4f2','#dddddd','#ffffff'],{ew:0.06})});
        w+=grp(i,'olins',ls);
        let b='';if(cS==='missing')b=ghost(cx0,0,zCb,cx1-cx0,dp,zIn-zCb,C.bad);
        else{const mF=dk?'#8b939a':'#d3d8dc',mS=dk?'#666e75':'#a4abb2',mL=dk?'#a9b0b6':'#f1f3f5',zT=zIn+0.4,zJ=zCb+(zT-zCb)*0.55,dn=cq.includes('loose')?0.9:0;
          b+=box(cx0-0.8,0,zCb,0.8,0.16,zT-zCb,mS,{lt:.12,dk:.1})+box(cx1,0,zCb,0.8,0.16,zT-zCb,mS,{lt:.12,dk:.1})+box(cx0,dn,zCb,cx1-cx0,dp,zT-zCb,mF,{lt:.14,dk:.24});
          b+=qd([cx0+1.1,dn+dp+0.02,zCb],[cx0+1.9,dn+dp+0.02,zCb],[cx0+1.9,dn+dp+0.02,zT],[cx0+1.1,dn+dp+0.02,zT],mL,'fill-opacity=".8"');
          b+=ln([cx0,dn+dp+0.02,zJ],[cx1,dn+dp+0.02,zJ],cm(mF,'#000000',.32),Math.max(.5,.12*sc))+ln([cx1+0.02,dn,zJ],[cx1+0.02,dn+dp,zJ],cm(mS,'#000000',.32),Math.max(.5,.12*sc))
            +ln([cx0,dn+dp+0.02,zJ+0.35],[cx1,dn+dp+0.02,zJ+0.35],mL,Math.max(.4,.08*sc));
          for(let z=zCb+3;z<zT-2;z+=16)[cx0-0.4,cx1+0.4].forEach(xx=>{const c=P(xx,0.18,z);b+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(.5,.17*sc))}" fill="${cm(mS,'#000000',.4)}"/>`});
          if(dn)b+=qd([cx0,0.05,zT-30],[cx1,0.05,zT-30],[cx1,dn,zT-30],[cx0,dn,zT-30],'#111','fill-opacity=".5"');
          if(cq.includes('dent')){const c=P(cx0+2.6,dp+0.05,zCb+(zT-zCb)*0.3);b+=`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(1.5*sc)}" ry="${f(1*sc)}" fill="${cm(mF,'#000000',.3)}" fill-opacity=".7" transform="rotate(-25 ${f(c[0])} ${f(c[1])})"/>`}}
        w+=grp(i,'olsup',b);if(i===cur)tag(i,'olsup',[cx1+0.8,2,Math.min(zIn-14,e.uz0+48)],show?'line set cover':'line set cover','r',cS)}
      // where the lines go in: out of the wall by the unit, or up into the eave at the top of the cover
      {const wo=qs('owall').includes('open');let b='';
        if(run==='cover')b=`<path d="${pts(flat(e.lX+1.2,2.2,ZS-1.2,wo?4.6:3.4))}" fill="${wo?'#111':cm(C.slab,'#000',.15)}" fill-opacity="${wo?.75:.9}" ${eg(C.slab)}/>`;
        else b=`<path d="${pts(wallC(e.lX+1.2,zX,wo?4.4:3.4,0.05))}" fill="${wo?'#111':dk?'#9a978f':'#e9e6df'}" ${eg('#bbbbbb')}/>`;
        w+=grp(i,'owall',b);if(i===cur&&sel==='owall')tag(i,'owall',[e.lX+1.2,2,run==='cover'?ZS-2:zX+3],'wall seal','r',st('owall'))}
      // the disconnect as they're made: a painted steel box, its hood folded over the top and out past the cover, a panel pressed up in the
      //      cover, the padlock tab at the bottom, the connectors of both conduits in its bottom
      if(!onUnit){let b='';if(discM)b=ghost(dx0,0,zDb,dW,dD,dH,C.bad);
        else{const dc=qs('odisc').includes('rust')?(dk?'#7a6150':'#a58468'):(dk?'#8f979e':'#c9cfd3'),F=(u,v,o=0)=>P(dx0+u,dD+0.02+o,zDb+v),hd=0.95;
          b=rbox(dx0,0,zDb,dW,dD,dH-hd+0.05,0.22,dc)
            +rbox(dx0-0.28,0,zDb+dH-hd,dW+0.56,dD+0.42,hd,0.25,cm(dc,'#ffffff',.06),{cX:cm(dc,'#000000',.2)})// the hood
            +ln([dx0-0.2,dD+0.43,zDb+dH-hd+0.06],[dx0+dW+0.2,dD+0.43,zDb+dH-hd+0.06],cm(dc,'#000',.3),Math.max(.5,.1*sc))
            +rbox(dx0+dW*0.2,dD,zDb+dH*0.56,dW*0.6,0.32,dH*0.2,0.45,cm(dc,'#ffffff',.03),{cX:cm(dc,'#000000',.24),top:cm(dc,'#ffffff',.22)});// the pressed panel
          if(r.disc==='breaker')b+=`<path d="${pts([F(2,2.4),F(dW-2,2.4),F(dW-2,5),F(2,5)])}" fill="#1c2024" fill-opacity=".55" stroke="#555" stroke-width="${sw}"/>`+box(e.dX-0.45,dD,zDb+3.2,0.9,0.5,1.3,'#2a2d31',{noEdge:1});
          else if(r.disc==='fused')b+=`<path d="${pts([F(1.6,3),F(dW-1.6,3),F(dW-1.6,3.7),F(1.6,3.7)])}" fill="#c8352b"/>`;
          // the padlock tab, and the conduits' connectors in the bottom: the house's power on the left, the whip on the right
          b+=box(e.dX-0.55,dD-0.3,zDb-0.6,1.1,0.3,0.8,cm(dc,'#000',.06),{lt:.2});{const c=P(e.dX,dD+0.01,zDb-0.25);b+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(.6,.16*sc))}" fill="#30343a"/>`}
          b+=isoCyl([dx0+1.4,1.9,zDb+0.01],[dx0+1.4,1.9,zDb-0.9],0.62,'galv',{noFace:1})+isoCyl([e.dX+1.6,1.9,zDb+0.01],[e.dX+1.6,1.9,zDb-0.9],0.62,'galv',{noFace:1})}
        w+=grp(i,'odisc',b);if(i===cur)tag(i,'odisc',[dx0,2,zDb+dH*0.68],show?'power switch':'disconnect','l',st('odisc'))}
      // ---- the surge protector, on the disconnect as they go on: a small box on a short nipple into the disconnect's side, its clear cover over
      //      the label, its green light on while it can still protect (out once it has used itself up). On a disconnect hung on the unit's
      //      panel it goes on that box's side the same way (drawn with the unit's front parts, e.spdSvg, so the unit doesn't cover it). Where
      //      it goes is kept (e.spd) for the surge to play through
      {const box3=onUnit?{x:x1Of(e)+0.35,y:e.uy0+outSvc(e.D.W)[1]+0.85,z:e.uz0+zPBof(e)+3.6,w:2.3,d:3.8,h:4.7,front:'x'}:{x:dx0+dW+0.85,y:0.15,z:zDb+2.9,w:3.8,d:2.25,h:4.7,front:'y'};
        e.spd=discM?null:box3;
        if(r.surge!=='none'&&!discM){const q=box3,spent=r.surge==='spent';let b='';
          if(r.surge==='rec')b=ghost(q.x,q.y,q.z,q.w,q.d,q.h,dk?'#8fb4ff':'#3b6fd8');
          else{const pc2=dk?'#a3abb2':'#d9dee2',lab=dk?'#c7ccd1':'#eef1f3',mid=q.z+q.h*0.5;
            b=q.front==='y'?isoCyl([dx0+dW-0.05,1.2,mid],[q.x+0.05,1.2,mid],0.42,'galv',{noFace:1}):isoCyl([q.x+1.2,q.y-0.85,mid],[q.x+1.2,q.y+0.05,mid],0.42,'galv',{noFace:1});
            b+=rbox(q.x,q.y,q.z,q.w,q.d,q.h,0.35,pc2,{top:cm(pc2,'#ffffff',.25)});
            // the clear cover over its label (generic lines, no maker's mark)
            if(q.front==='y'){const G=(u,v)=>P(q.x+u,q.y+q.d+0.02,q.z+v);b+=`<path d="${pts([G(0.35,0.35),G(q.w-0.35,0.35),G(q.w-0.35,q.h-0.35),G(0.35,q.h-0.35)])}" fill="${lab}" stroke="${cm(pc2,'#000',.25)}" stroke-width="${sw}"/>`;
              const pt2=p=>f(p[0])+' '+f(p[1]);let t='';for(let k=0;k<5;k++){const v=q.h-0.9-k*0.55;t+='M'+pt2(G(0.75,v))+'L'+pt2(G(q.w-0.75-(k%3)*0.55,v))}b+=`<path d="${t}" stroke="#7d848b" stroke-width="${Math.max(.35,.08*sc).toFixed(2)}" fill="none"/>`}
            else{const G=(u,v)=>P(q.x+q.w+0.02,q.y+u,q.z+v);b+=`<path d="${pts([G(0.35,0.35),G(q.d-0.35,0.35),G(q.d-0.35,q.h-0.35),G(0.35,q.h-0.35)])}" fill="${lab}" stroke="${cm(pc2,'#000',.25)}" stroke-width="${sw}"/>`}
            // its light: green while it can protect, dark once it's used up
            const lp=q.front==='y'?P(q.x+q.w-0.95,q.y+q.d+0.04,q.z+1):P(q.x+q.w+0.04,q.y+q.d-0.95,q.z+1),lr=Math.max(1.2,0.3*sc);
            b+=spent?`<circle cx="${f(lp[0])}" cy="${f(lp[1])}" r="${f(lr)}" fill="#3a3f44" stroke="#22262a" stroke-width="${sw}"/>`
              :`<circle class="osled" cx="${f(lp[0])}" cy="${f(lp[1])}" r="${f(lr*2.4)}" fill="#46e08a" fill-opacity=".28"/><circle cx="${f(lp[0])}" cy="${f(lp[1])}" r="${f(lr)}" fill="#5cf29b" stroke="#1f9d55" stroke-width="${sw}"/>`}
          {const g2=grp(i,'osurge',b);if(onUnit)e.spdSvg=g2;else w+=g2}if(i===cur)tag(i,'osurge',[q.x+q.w,q.y+q.d*0.5,q.z+q.h*0.6],r.surge==='rec'?'surge protector · recommended':spent?'surge protector · light out':'surge protector','r',r.surge==='rec'?'rec':spent?'attn':'',1)}}
      out+=w});
    // ---- the eave over it all: the roof's edge, the fascia, the gutter (or none, and the roof's water coming down)
    out+=box(GX0-2,-9,ZS-1,GX1-GX0+4,OV+9,6,C.fascia,{lt:0,dk:.06})+qd([GX0-2,-9,ZS+5],[GX1+2,-9,ZS+5],[GX1+2,OV,ZS+5],[GX0-2,OV,ZS+5],C.roof,eg(C.roof))
      +[0.3,0.6].map(t=>qd([GX0-2,OV*t,ZS+5.02],[GX1+2,OV*t,ZS+5.02],[GX1+2,OV*t+0.6,ZS+5.02],[GX0-2,OV*t+0.6,ZS+5.02],cm(C.roof,'#000',.25))).join('');
    if(E.r.gut)out+=box(GX0-2,OV,ZS-0.5,GX1-GX0+4,4.2,4.4,C.gutter,{lt:.05,dk:.1})+qd([GX0-1.4,OV+0.5,ZS+3.85],[GX1+1.4,OV+0.5,ZS+3.85],[GX1+1.4,OV+3.7,ZS+3.85],[GX0-1.4,OV+3.7,ZS+3.85],cm(C.gutter,'#000',.35));
    // ---- each system's pad and unit, left to right, with what plugs into it
    L.forEach(e=>{const {i,r,D,st,qs,hp}=e,on=i===cur,W0=D.W,H0=D.H,x0=e.ux0,y0=e.uy0,z0=e.uz0,x1=x0+W0,y1=y0+W0,z1=z0+H0,cq=qs('oclear'),pq=qs('opad'),uq=qs('ounit');
      let pad='',unit='',front='',flowLab='',w24='';
      // a soft shadow under it
      {const c=P(e.x0+e.pl/2,e.g+e.pl/2,0);pad+=`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(e.pl*0.95*sc)}" ry="${f(e.pl*0.55*sc)}" fill="url(#osh)"/>`}
      if(cq.includes('plant')){const c=P(x0-6,y0+W0*0.6,9),rr=8*sc;pad+=`<g>${[[-.5,.15,.75],[.35,-.25,.7],[.1,.35,.8],[-.2,-.4,.6]].map(([dx,dy,k])=>`<circle cx="${f(c[0]+dx*rr)}" cy="${f(c[1]+dy*rr)}" r="${f(k*rr)}" fill="${k>.7?C.plant:C.plant2}"/>`).join('')}</g>`}
      let room='';if(on&&sel==='oclear'){// the room the manual wants: on the ground around it, and clear above
        const a=[[x0-12,y0-Math.min(12,e.g+3)+0,0.05],[x1+30,y0-Math.min(12,e.g+3),0.05],[x1+30,y1+12,0.05],[x0-12,y1+12,0.05]],ac=dk?'#8fb4ff':'#3b6fd8';
        room+=`<path d="${pts(a.map(p=>P(...p)))}" fill="${ac}" fill-opacity=".1" stroke="${ac}" stroke-width="1.6" stroke-dasharray="6 4"/>`+ln([x0+W0/2,y0+W0/2,z1],[x0+W0/2,y0+W0/2,z1+60],ac,1.6,'stroke-dasharray="6 4"');
        tag(i,'oclear',[x0-12,y1,0],'12" on the coil sides','l','');tag(i,'oclear',[x1+30,y0+W0/2,0],'30" at the service panel','r','');tag(i,'oclear',[x0+W0/2,y0+W0/2,z1+60],'60" clear above','r','');
        tag(i,'oclear',[x0,e.g/2,0.1],`${e.g}" from the house`,'l',e.g<12?'attn':'')}
      // the pad: concrete, plastic, a stand, or nothing (sitting in the dirt)
      if(r.pad==='concrete'||r.pad==='plastic'){const pc=r.pad==='concrete'?C.conc:C.plas;if(r.pad==='concrete'&&e.zP>=2){const bz=0.7,X0=e.x0,Y0=e.g,X1=e.x0+e.pl,Y1=e.g+e.pl,zA=e.zP-bz,zT=e.zP;// (v159) cast with its top edge beveled: the bevel toward you and at the side, the top inside it
          pad+=box(X0,Y0,0,e.pl,e.pl,zA,pc,{lt:.06,dk:.22})+'<g class="opadbev">'+qd([X0,Y1,zA],[X1,Y1,zA],[X1-bz,Y1-bz,zT],[X0+bz,Y1-bz,zT],cm(pc,'#ffffff',.03),eg(pc))+qd([X1,Y1,zA],[X1,Y0,zA],[X1-bz,Y0+bz,zT],[X1-bz,Y1-bz,zT],cm(pc,'#000000',.1),eg(pc))+qd([X0+bz,Y0+bz,zT],[X1-bz,Y0+bz,zT],[X1-bz,Y1-bz,zT],[X0+bz,Y1-bz,zT],cm(pc,'#ffffff',.1),eg(pc))+'</g>'}
        else pad+=box(e.x0,e.g,0,e.pl,e.pl,e.zP,pc,{lt:.06,dk:.22});
        if(r.pad==='plastic')for(let k=1;k<6;k++)pad+=ln([e.x0+e.pl*k/6,e.g+e.pl,0.3],[e.x0+e.pl*k/6,e.g+e.pl,e.zP-0.3],cm(pc,'#000',.3),Math.max(.5,sc*.12));
        if(pq.includes('crack')){const a=P(e.x0+e.pl*0.15,e.g+e.pl*0.2,e.zP),b=P(e.x0+e.pl*0.45,e.g+e.pl*0.55,e.zP),c=P(e.x0+e.pl*0.38,e.g+e.pl*0.98,e.zP);pad+=`<path d="M${a.map(f).join(' ')}L${b.map(f).join(' ')}L${c.map(f).join(' ')}" stroke="${cm(pc,'#000',.6)}" stroke-width="${Math.max(1,sc*.25).toFixed(2)}" fill="none"/>`}}
      else if(r.pad==='stand'){[[0,0],[1,0],[1,1],[0,1]].forEach(([a,b])=>{pad+=box(e.x0+1+a*(e.pl-4),e.g+1+b*(e.pl-4),0,2,2,e.zP-1.6,C.metal,{lt:.2})});pad+=box(e.x0,e.g,e.zP-1.6,e.pl,e.pl,1.6,C.metal,{lt:.2})}
      else{const c=P(e.x0+e.pl/2,e.g+e.pl/2,0);pad+=`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(e.pl*0.62*sc)}" ry="${f(e.pl*0.36*sc)}" fill="${dk?'#4a3d30':'#8a6f52'}" fill-opacity=".8"/>`+ghost(e.x0,e.g,0,e.pl,e.pl,3,C.bad)}
      if(r.wind){[[x0-0.6,y1-1.5],[x1-1.4,y0-0.6],[x1-1.4,y1-1.5]].forEach(([a,b])=>{pad+=r.tie?box(a,b,z0-0.1,2,2,2.6,'#6c7379',{lt:.3}):''});if(!r.tie)pad+=ghost(x0-1,y0-1,z0,W0+2,W0+2,2.6,C.bad);if(on)tag(i,'otie',[x0,y1,z0+1],'tie-downs','l',st('otie'))}
      // ---- the cabinet the way nearly all of them are built now: a base pan, a corner post at each corner, a louvered panel over the coil filling
      //      each side between the posts almost top to bottom, the service panel bent round the back corner by the wall, where the line set goes
      //      (from up under the top down to about halfway, the corner cut off under it where the service valves sit), and the top with its rounded
      //      corners and the domed wire fan guard.
      //      A plain badge: no maker's name on it
      const [pc0,tc0]=OUT_PAINT[e.fin]||OUT_PAINT.gray,pc=dk?cm(pc0,'#1c1f23',0.36):pc0,tc=dk?cm(tc0,'#0e1012',0.3):tc0;
      const wire=r.side==='wire',rc=wire?Math.min(3.2,W0*0.1):0.8,bH=2.4,cpw=Math.max(2.6,W0*0.09),[uY,uX]=outSvc(W0),ct=Math.min(uY,uX)-0.6,cb=ct*0.45,zPB=Math.max(bH+9.5,H0*0.42),vb=bH+1.6,vt=H0-2.2,baseC=wire?cm(pc,'#000000',dk?0.25:0.12):dk?'#15171a':'#2a2d31',sY=pc,sX=cm(pc,'#000000',0.17);
      const fY=(u,v)=>P(x0+u,y1,z0+v),fX=(u,v)=>P(x1,y0+u,z0+v),pt2=p=>f(p[0])+' '+f(p[1]);
      const LDc=Math.hypot(ct,cb),cdX=-cb/LDc,cdY=-ct/LDc,cnX=ct/LDc,cnY=-cb/LDc,fC=(q,v,o=0)=>P(x1+cdX*q+cnX*o,y0+ct+cdY*q+cnY*o,z0+v),c3=(q,v,o=0)=>[x1+cdX*q+cnX*o,y0+ct+cdY*q+cnY*o,z0+v];
      const rq=(F,u0,v0,u1,v1,fill,ex='')=>`<path d="${pts([F(u0,v0),F(u1,v0),F(u1,v1),F(u0,v1)])}" fill="${fill}" ${ex}/>`;
      // (v153) where the coil shows (the front and the side you see, as u along and v up), for the coil's demo
      if(e.dmo&&coilK)e.cface={fY,fX,y:[wire?rc:cpw,W0-(wire?rc:cpw)],x:[uX+(wire?0.6:0.9),W0-(wire?rc:cpw)],v:[wire?bH:vb,wire?H0:vt]};
      const seam=c=>`stroke="${cm(c,'#000000',.38)}" stroke-width="${sw}" stroke-linejoin="round"`;
      // a liquid line filter drier (v140, as they come from the supply house, from the user's photos): a black steel shell, its ends
      //      swaged down round onto the copper stubs (a dark collar where each goes in), a weld bead round its middle, its flow arrow
      //      printed on it (white). c its middle, ax its axis ('x' or 'y'), hl half the shell's length; the arrow toward -ax, the way the
      //      liquid goes. Drawn far end to near, so each piece lies over the one behind it
      const drierS=(c,ax,hl)=>{const at=(t,dr=0,dz=0)=>ax==='x'?[c[0]+t,c[1]+dr,c[2]+dz]:[c[0]+dr,c[1]+t,c[2]+dz],cy=(t0,t1,r,mat,o)=>isoCyl(at(t0),at(t1),r,mat,o),R=1.0,SH=[[0.07,0.5],[0.18,0.72],[0.3,0.88],[0.45,0.97]];
        let s2=cy(-hl-0.55,-hl+0.05,0.19,'copper')+cy(-hl-0.06,-hl+0.06,0.27,'black');
        SH.forEach(([d,r],k)=>{s2+=cy(-hl+(k?SH[k-1][0]:0),-hl+d,r,'black')});
        s2+=cy(-hl+0.45,hl-0.45,R,'black')+cy(-0.07,0.07,R*1.035,'black',{noFace:1});
        for(let k=SH.length-1;k>=0;k--){const [d,r]=SH[k];s2+=cy(hl-d,hl-(k?SH[k-1][0]:0),r,'black')}
        s2+=cy(hl-0.06,hl+0.06,0.27,'black')+cy(hl-0.05,hl+0.55,0.19,'copper');
        const A=P(...at(0.85,R*0.7,R*0.72)),B=P(...at(-0.85,R*0.7,R*0.72)),an=Math.atan2(B[1]-A[1],B[0]-A[0]),h2=Math.max(2.6,0.3*sc),w2=Math.max(1,0.12*sc).toFixed(2);
        return s2+`<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}M${f(B[0]-h2*Math.cos(an-0.5))} ${f(B[1]-h2*Math.sin(an-0.5))}L${f(B[0])} ${f(B[1])}L${f(B[0]-h2*Math.cos(an+0.5))} ${f(B[1]-h2*Math.sin(an+0.5))}" stroke="#f2f2f0" stroke-width="${w2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`};
      // ---- inside the unit (v134). The service panel comes off to show the control box when a part in it is picked, or marked; the front
      //      corner is cut away to show the compressor and what's on its lines when one of them is picked or marked (the drier only when
      //      it's built in); with one of them picked, only its own opening (the other stays shut). What's inside is drawn first, each part its own group inside the unit's (so it taps as itself and dims and
      //      lights with the unit); the cabinet over it has those openings cut out of it. Its parts' tags show while it's open: all of the
      //      open part's neighbors while one is picked, just what's marked with nothing picked
      const IG=outInG(e),CBX=['ocon','ocap','ohs','owir'],CUTP=['ocomp','osol','odry','olps','ohps'],inHas=c=>outComps(e.u).includes(c),cutOf=c=>CUTP.includes(c)&&(c!=='odry'||IG.dIn);
      const cl=on&&o.closing||{},inSel=CBX.includes(sel)||cutOf(sel),pOffB=on&&!o.demo&&(!!o.whole||CBX.includes(sel)||!inSel&&CBX.some(c=>c!=='ohs'&&st(c)!=='ok')),cOpenB=on&&!o.demo&&(!!o.whole||cutOf(sel)||sel==='ounit'||!inSel&&CUTP.some(c=>inHas(c)&&cutOf(c)&&st(c)!=='ok'));
      const pOff=pOffB||!!cl.pan,cOpen=cOpenB||!!cl.cut;if(on)outBigSVG.openNow={cut:cOpenB,pan:pOffB,u:i};
      const PSW=['olps','ohps'],inTag=c=>on&&!o.demo&&inHas(c)&&(o.whole?['ocomp','ocon'].includes(c)||st(c)!=='ok':sel?c===sel||PSW.includes(sel)&&PSW.includes(c)||(CBX.includes(sel)?CBX.includes(c):cutOf(sel)&&cutOf(c))&&st(c)!=='ok':st(c)!=='ok');// (v139: both pressure switches named when one's picked)
      const winP=[fY(IG.uYa,IG.vw0),fY(W0,IG.vw0),fX(IG.uXa,IG.vw0),fX(IG.uXa,IG.vw1),fY(W0,IG.vw1),fY(IG.uYa,IG.vw1)],pR=IG.rP,fA=(t,v)=>P(x1-pR+pR*Math.cos(t),y0+pR+pR*Math.sin(t),z0+v),pAT=[0,1,2,3,4,5,6,7,8].map(k=>-k/8*Math.PI/4),
        panP=[fX(uX,zPB),...pAT.map(t=>fA(t,zPB)),...pAT.slice().reverse().map(t=>fA(t,H0)),fX(uX,H0)],lipP=[fX(ct,zPB),fX(uX,zPB),fX(uX,H0),fX(ct,H0)];
      let inS='';
      if(pOff||cOpen){
        const WIRE={k:['#000000','#383c41','#17191c','#8b9096'],r:['#4f0b07','#d2342c','#98201a','#ff9a92'],g:['#0b3516','#2f9a4a','#1f6f35','#93dba8'],y:['#5a4805','#e8c21a','#b8960f','#fff3a8'],
            b:['#0a2246','#2f6fd0','#1f4f9a','#a3c4f7'],n:['#2c180a','#8a5530','#603a1d','#cf9b6c'],p:['#2a1038','#7d42a3','#5a2b78','#cba0e4'],w:['#777777','#f2f2f2','#cfcfcf','#ffffff'],
            j:['#000000','#3b3f45','#1b1d20','#7d838a'],brn:['#1d130c','#6e4a2c','#4b321f','#a3703f']};
        const wr=(pp,col,r0=0.1,bend=0.55)=>isoHose(pp,r0,col,{bend,ew:0.035}),add=(a,b)=>a.map((v,k)=>v+b[k]),lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),q2=p=>{const c=P(...p);return [c[0],c[1]]};
        const circ=(pl,c,r0,n=18)=>{const a=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2,u=r0*Math.cos(t),v=r0*Math.sin(t);a.push(P(...(pl==='x'?[c[0],c[1]+u,c[2]+v]:pl==='y'?[c[0]+u,c[1],c[2]+v]:[c[0]+u,c[1]+v,c[2]])))}return a};
        const ringBad=(p,r0=1.1,col=C.bad)=>{const c=P(...p);return `<circle class="oring" cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(4,r0*sc))}" fill="none" stroke="${col}" stroke-width="1.5"/>`};
        const soot=(p,r0,op=0.75)=>{const c=P(...p),id='osoot'+i+'_'+(_cg++);return `<radialGradient id="${id}"><stop offset="0" stop-color="#140c06" stop-opacity="${op}"/><stop offset=".6" stop-color="#2a1a0e" stop-opacity="${op*0.55}"/><stop offset="1" stop-color="#2a1a0e" stop-opacity="0"/></radialGradient><ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r0*1.25*sc)}" ry="${f(r0*0.95*sc)}" fill="url(#${id})"/>`};
        const arcs=(p,col,k0=1)=>{const c=P(...p);let d='';for(let k=0;k<3;k++){const rr=(0.7+k*0.6)*sc*k0;d+=`M${f(c[0]+rr*0.5)} ${f(c[1]-rr*0.85)}A${f(rr)} ${f(rr)} 0 0 1 ${f(c[0]+rr*0.5)} ${f(c[1]+rr*0.85)}M${f(c[0]-rr*0.5)} ${f(c[1]-rr*0.85)}A${f(rr)} ${f(rr)} 0 0 0 ${f(c[0]-rr*0.5)} ${f(c[1]+rr*0.85)}`}
          return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${Math.max(1.1,.16*sc).toFixed(2)}" stroke-linecap="round"/>`};
        const spark=(p,k0=1)=>{const c=P(...p),R=Math.max(5,0.9*sc*k0);let d='';for(let k=0;k<8;k++){const t=k*Math.PI/4,r1=k%2?R*0.45:R;d+=(k?'L':'M')+f(c[0]+r1*Math.cos(t))+' '+f(c[1]+r1*Math.sin(t))}
          return `<path d="${d}Z" fill="#ffe14a" stroke="#ff7a1a" stroke-width="1"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R*0.25)}" fill="#fff"/>`};
        // a box turned to angle t about its own upright axis (hr out along t, ht across it, hz up), lit like box()
        const obx=(c,t,hr,ht,hz,col,o2={})=>{const ax=[Math.cos(t),Math.sin(t),0],ay=[-Math.sin(t),Math.cos(t),0],V=(a,b,d)=>[c[0]+ax[0]*a*hr+ay[0]*b*ht,c[1]+ax[1]*a*hr+ay[1]*b*ht,c[2]+d*hz];let s2='';
          for(const [n,qq] of [[ax,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[[-ax[0],-ax[1],0],[[-1,-1,-1],[-1,1,-1],[-1,1,1],[-1,-1,1]]],[ay,[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],[[-ay[0],-ay[1],0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]]]){
            if(n[0]+n[1]+n[2]<=1e-6)continue;const fc=n[2]>0.5?cm(col,'#ffffff',o2.lt??0.16):cm(col,'#000000',Math.max(0,Math.min(1,(n[0]-n[1]+1)/2))*(o2.dk??0.22));
            s2+=`<path d="${pts(qq.map(v=>P(...V(...v))))}" fill="${fc}" ${eg(col)}/>`}return s2};
        // a dome (a spheroid's cap) over a round top: its outline is the hull of points on it, shaded from the upper left
        const hull=ps=>{ps=ps.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o0,a,b)=>(a[0]-o0[0])*(b[1]-o0[1])-(a[1]-o0[1])*(b[0]-o0[0]),lo=[],up=[];
          for(const p of ps){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let k=ps.length-1;k>=0;k--){const p=ps[k];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
          return lo.slice(0,-1).concat(up.slice(0,-1))};
        const dome=(c,R,h,cols,fill)=>{const qq=[];for(let a=0;a<40;a++){const t=a/40*Math.PI*2;for(let b=0;b<=6;b++){const p=b/6*Math.PI/2;qq.push(P(c[0]+R*Math.cos(t)*Math.cos(p),c[1]+R*Math.sin(t)*Math.cos(p),c[2]+h*Math.sin(p)))}}
          const hp2=hull(qq);if(fill)return `<path d="${pts(hp2)}" ${fill}/>`;const ce=P(c[0],c[1],c[2]+h*0.55),Rs=R*1.2247*sc,id='odm'+(_cg++);
          return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(ce[0]-Rs*0.38)}" cy="${f(ce[1]-Rs*0.3)}" r="${f(Rs*1.45)}"><stop offset="0" stop-color="${cols[0]}"/><stop offset=".45" stop-color="${cols[1]}"/><stop offset="1" stop-color="${cols[2]}"/></radialGradient><path d="${pts(hp2)}" fill="url(#${id})" ${eg(cols[1])}/>`};
        const arcF=(c,R,z,t0,t1,n=14)=>{const a=[];for(let k=0;k<=n;k++){const t=t0+(t1-t0)*k/n;a.push(P(c[0]+R*Math.cos(t),c[1]+R*Math.sin(t),z))}return 'M'+a.map(p=>f(p[0])+' '+f(p[1])).join('L')};
        // a pressure switch screwed onto a line at B (the top of the pipe), pointing up: its brass hex, its body with the colored cap
        const flowArrow=(a,b)=>{const A=P(...a),B=P(...b),an=Math.atan2(B[1]-A[1],B[0]-A[0]),hd2=Math.max(3,0.32*sc),w=Math.max(.8,.11*sc).toFixed(2);
          return `<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}M${f(B[0]-hd2*Math.cos(an-0.5))} ${f(B[1]-hd2*Math.sin(an-0.5))}L${f(B[0])} ${f(B[1])}L${f(B[0]-hd2*Math.cos(an+0.5))} ${f(B[1]-hd2*Math.sin(an+0.5))}" stroke="#3a3226" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`};
        const pswitch=(B,mat)=>isoCyl(B,add(B,[0,0,0.5]),0.3,'brass',{hex:1})+isoCyl(add(B,[0,0,0.45]),add(B,[0,0,1.4]),0.42,mat);
        if(pOff){ISO.rt=IG.rt;try{
          // ==== the controls, the service panel off (v136), the way they're built: a flat plate at an angle across the corner (galvanized),
          //      the shelf at its foot with its front edge curved round the corner, the unit's back past the plate's far end; a grommet in the
          //      shelf where the compressor's wires come up, one up top in the plate for the fan motor's; the whip up through the shelf (its
          //      locknut and bushing), the ground lug by it. The plate and what's on it are drawn in the plate's frame (x out of it, y along
          //      it) and turned into place (ISO.rt); the shelf in place (the turn off while it's drawn)
          const bx0=IG.bx0,by0=IG.by0,by1=IG.by1,bz0=IG.bz0,bz1=IG.bz1,gP=dk?'#7a838b':'#c9cfd4',gW=dk?'#69717a':'#b0b7bd',gF=dk?'#5d656c':'#a3aab1';
          let s='';
          {ISO.rt=null;const Wb=IG.R([bx0,by0,bz0]),Wa=IG.R([bx0,by1,bz0]),rP=IG.rP,ac=[x1-rP,y0+rP],fl=[P(...Wb)];
            for(let k=0;k<=12;k++){const t=-Math.PI/2+k/12*Math.PI/2;fl.push(P(ac[0]+rP*Math.cos(t),ac[1]+rP*Math.sin(t),bz0))}
            fl.push(P(x1,y0+uX,bz0),P(...Wa));
            s+=`<path d="${pts([P(...Wb),P(ac[0],y0,bz0),P(ac[0],y0,bz1),P(Wb[0],Wb[1],bz1)])}" fill="${gW}"/><path d="${pts(fl)}" fill="${gF}" ${eg(gF)}/>`;
            ISO.rt=IG.rt}
          s+=qd([bx0,by0,bz0],[bx0,by1,bz0],[bx0,by1,bz1],[bx0,by0,bz1],gP)
            +qd([bx0,by0,bz1-1.8],[bx0,by1,bz1-1.8],[bx0,by1,bz1],[bx0,by0,bz1],'#000000','fill-opacity=".16"')+qd([bx0+0.01,by0,bz0],[bx0+0.01,by0+0.9,bz0],[bx0+0.01,by0+0.9,bz1],[bx0+0.01,by0,bz1],'#000000','fill-opacity=".1"');
          const gr1=IG.grH,gr2=[bx0,by0+(by1-by0)*0.42,bz1-1.3],ent=IG.Ri([IG.whXY[0],IG.whXY[1],bz0]),lug=[bx0+0.9,y0+0.4,bz0];
          s+=`<path d="${pts(circ('x',gr1,0.48))}" fill="#1c1e21" stroke="${cm(gP,'#000000',.35)}" stroke-width="${sw}"/><path d="${pts(circ('x',gr1,0.3))}" fill="#08090a"/>`
            +`<path d="${pts(circ('x',gr2,0.42))}" fill="#1c1e21" stroke="${cm(gP,'#000000',.35)}" stroke-width="${sw}"/><path d="${pts(circ('x',gr2,0.23))}" fill="#08090a"/>`;
          s+=`<path d="${pts(circ('z',ent,0.62,6))}" fill="${cm(gF,'#ffffff',.25)}" ${eg(gF)}/><path d="${pts(circ('z',ent,0.4))}" fill="#16181a"/>`;// the locknut and the bushing's mouth
          s+=`<path d="${pts(circ('z',lug,0.32,6))}" fill="#7fbf6a" ${eg('#4f8f3a')}/>`;
          // the wiring diagram, stuck to the plate up top, when there's room over the capacitor
          const cr0=1.25,cpx=bx0+cr0+0.2,cpy=y0+1.6,cz0=bz0+6.3,cz1=cz0+4.6,capZt=cz1+(qs('ocap').includes('bulge')?0.9:0);
          if(bz1-cz1>5.4){const za=cz1+1.6,zb=Math.min(bz1-2.1,za+5.5),ya=y0+uX*0.3,yb=by1-0.5;s+=qd([bx0+0.02,ya,za],[bx0+0.02,yb,za],[bx0+0.02,yb,zb],[bx0+0.02,ya,zb],dk?'#b9b8ae':'#f4f2e8',`stroke="#8d8a7e" stroke-width="${sw}"`);
            let d='';for(let z2=zb-0.8;z2>za+0.5;z2-=0.75)d+='M'+pt2(P(bx0+0.03,yb-0.5,z2))+'L'+pt2(P(bx0+0.03,ya+0.5+((z2*7)%1.6),z2));s+=`<path d="${d}" stroke="#8d8a7e" stroke-width="${Math.max(.3,.07*sc).toFixed(2)}" fill="none"/>`}
          // ---- (v148) the hard start kit, where it is up close (beside the capacitor, over the contactor): the start capacitor's black can
          //      on its strap (its orange label round it, its two terminals on top) and its relay flat on the plate (black, its mounting ear up
          //      top, its red connectors), its loop to the can and its leads up and over to the run capacitor's HERM and C. Installed, it's
          //      drawn; recommended (or picked, with none), a dashed outline where it would go. Further along the plate than the capacitor,
          //      so drawn before it (its leads after, over the capacitor's top to its terminals)
          let hsB='',hsL='';
          {const hsv=r.hs,kitM=hsv==='yes'?'kit':hsv==='rec'||sel==='ohs'?'ghost':'';
            if(kitM){const hR=0.74,hx=bx0+hR+0.14,hy=by0+6.05,hz0=bz0+6.85,hz1=bz0+9.55,ry0=by0+7.15,ry1=by0+8.75,rz0=bz0+7.62,rz1=bz0+9.02,rd=0.62,fr=bx0+rd+0.12;let c='';
              if(kitM==='ghost'){const gc=dk?'#8fb4ff':'#3b6fd8';c+=ghost(bx0,hy-hR,hz0,hR*2+0.14,hR*2,hz1-hz0,gc)+ghost(bx0,ry0,rz0,rd,ry1-ry0,rz1-rz0,gc)}
              else{
                c+=obx([bx0+0.07,hy,(hz0+hz1)/2],0,0.07,0.4,1,'#9aa2aa')+isoCyl([hx,hy,hz0],[hx,hy,hz1],hR,'motor',{noFace:1})+isoCyl([hx,hy,hz0+0.55],[hx,hy,hz1-0.5],hR*1.004,'motor',{tint:'#e0632a',op:0.9});
                c+=`<path d="${pts(circ('z',[hx,hy,hz1],hR,28))}" fill="#2a2e33" ${eg('#2a2e33')}/>`;
                for(const dy of [-0.28,0.28])c+=box(hx-0.07,hy+dy-0.08,hz1,0.14,0.16,0.26,'#dfe3e6',{lt:.2,dk:.25});
                c+=box(bx0,ry0,rz0,rd,ry1-ry0,rz1-rz0,'#1f2226',{lt:.16,dk:.3})+box(bx0,ry0+0.5,rz1,0.16,0.42,0.42,'#1b1d20',{lt:.16,dk:.3});
                for(const yy of [ry0+0.3,ry0+0.54])c+=box(bx0+rd,yy-0.07,rz1-0.55,0.12,0.14,0.32,'#d8453f',{lt:.2,dk:.25});
                for(const zz of [rz1-0.34,rz0+0.34])c+=box(bx0+rd,ry1-0.42,zz-0.07,0.12,0.42,0.14,'#d8453f',{lt:.2,dk:.25});
                const kA=[hx,hy-0.28,hz1+0.26],kB=[hx,hy+0.28,hz1+0.26];
                c+=wr([[fr,ry1-0.2,rz1-0.34],[fr+0.25,ry1-0.1,rz1+0.3],[hx+0.3,hy+0.6,hz1+0.9],add(kB,[0,0,0.3]),kB],WIRE.k,0.06,0.4)
                  +wr([[fr,ry1-0.2,rz0+0.34],[fr+0.4,ry1+0.05,rz1],[hx+0.4,hy+0.3,hz1+1.2],add(kA,[0,0,0.35]),kA],WIRE.r,0.06,0.4);
                const Hh=[cpx-0.05,cpy-0.62,capZt+0.42],Cc=[cpx,cpy,capZt+0.5];
                hsL=grp(i,'ohs',wr([[fr,ry0+0.3,rz1-0.25],[fr+0.15,ry0+0.2,rz1+0.9],[cpx+0.6,cpy+1.2,Hh[2]+1.1],add(Hh,[0,0,0.5]),Hh],WIRE.r,0.06,0.4)
                  +wr([[fr,ry0+0.54,rz1-0.25],[fr+0.2,ry0+0.5,rz1+1.1],[cpx+0.7,cpy+1.0,Cc[2]+1.0],add(Cc,[0,0,0.45]),Cc],WIRE.y,0.06,0.4))}
              hsB=grp(i,'ohs',c);if(inTag('ohs'))tag(i,'ohs',[hx-hR*0.7,hy+hR*0.7,(hz0+hz1)/2+0.5],kitM==='ghost'?(hsv==='rec'?'hard start kit · recommended':'no hard start kit'):'hard start kit','l',kitM==='ghost'&&hsv==='rec'?'rec':'',1)}}
          s+=hsB;
          // ---- the run capacitor (v151, as a modern one looks): a bright aluminum can strapped low to the plate, its white label round it with
          //      a dark band across the top and a red rule under that, a black molded cover on top and its three terminals (HERM, C, FAN) on
          //      their bosses. Its tag says what it reads, once it's been read: how far off, in red past its tolerance
          {const cq2=qs('ocap'),bulge=cq2.includes('bulge'),leak=cq2.includes('leak'),burnt=cq2.includes('term'),zs=cz0+1.05;let c='';
            c+=obx([bx0+0.12,cpy,zs],0,0.12,0.5,1.1,'#9aa2aa')+isoCyl([cpx,cpy,cz0],[cpx,cpy,cz1],cr0,'galv',{noFace:1})
              +isoCyl([cpx,cpy,cz0+0.45],[cpx,cpy,cz1-0.75],cr0*1.004,dk?'capld':'capl',{noFace:1,noEnds:1,band:1})
              +isoCyl([cpx,cpy,cz1-1.32],[cpx,cpy,cz1-0.75],cr0*1.006,'capb',{noFace:1,noEnds:1,band:1})+isoCyl([cpx,cpy,cz1-1.42],[cpx,cpy,cz1-1.32],cr0*1.006,'capr',{noFace:1,noEnds:1,band:1})
              +isoCyl([cpx,cpy,zs-0.3],[cpx,cpy,zs+0.3],cr0+0.07,'galv',{noFace:1,band:1});
            if(bulge)c+=dome([cpx,cpy,cz1],cr0,0.9,['#59606a','#22262b','#0c0e10']);
            else c+=`<path d="${pts(circ('z',[cpx,cpy,cz1],cr0,32))}" fill="${TUBEFACE.galv}" ${eg('#b8c0c8')}/><path d="${pts(circ('z',[cpx,cpy,cz1+0.05],cr0*0.88,32))}" fill="#1d2125" ${eg('#0d0f11')}/>`;
            const zt=cz1+(bulge?0.9:0.05),tm=[[cpx-0.05,cpy-0.62,zt],[cpx,cpy,zt+0.08],[cpx+0.05,cpy+0.62,zt]];
            tm.forEach((p,j)=>{c+=box(p[0]-0.25,p[1]-0.27,p[2],0.5,0.54,0.12,'#3a4046',{lt:.16,dk:.3})+box(p[0]-0.18,p[1]-0.22,p[2]+0.12,0.36,0.44,j===1?0.44:0.38,'#e6eaed',{lt:.2,dk:.25})});
            if(burnt)c+=soot(tm[0],0.7)+soot(tm[2],0.6);
            if(leak){const qq=[],t0=0.62,t1=1.2,DZ=[2.4,3.5,1.8,4.1,2.6,3.1,1.5],sf=(t,z)=>P(cpx+cr0*1.012*Math.cos(t),cpy+cr0*1.012*Math.sin(t),z),fl=P(cpx+cr0*1.05,cpy+cr0*0.75,bz0+0.02);
              for(let k=0;k<=6;k++)qq.push(sf(t0+(t1-t0)*k/6,cz1-0.05));for(let k=6;k>=0;k--)qq.push(sf(t0+(t1-t0)*k/6,cz1-DZ[k]));
              const dr=[1,3,5].map(k=>sf(t0+(t1-t0)*k/6,cz1-DZ[k]-0.45));
              c+=`<path d="${pts(qq)}" fill="#6b4a12" fill-opacity=".82"/>${dr.map(p=>`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(Math.max(.8,.13*sc))}" ry="${f(Math.max(1.1,.2*sc))}" fill="#6b4a12" fill-opacity=".85"/>`).join('')}<ellipse cx="${f(fl[0])}" cy="${f(fl[1])}" rx="${f(1.2*sc)}" ry="${f(0.5*sc)}" fill="#5a3d0d" fill-opacity=".62"/>`}
            if(bulge||burnt)c+=ringBad([cpx,cpy,zt+0.4],1.5);
            s+=grp(i,'ocap',c);
            if(inTag('ocap')){const ce=capEval(r),ck=st('ocap');let ct='capacitor',k2=ck==='ok'?'':ck,ns=0;
              if(ce.out){const w=ce.worst;ct=`capacitor · ${w.nm&&!SHOW?w.nm+' ':''}${Math.round(Math.abs(w.d))}% ${w.d<0?'low':'high'}`;k2='missing';ns=1}
              else if(ce.volt.length){ct=`capacitor · over its ${ce.o.cV} V`;ns=1}
              else if(ce.tested&&ck==='ok'){ct='capacitor · tests good';ns=1}else if(ck==='ok'&&ce.o.cH!==''){ct='capacitor · '+capSize(ce.o);ns=1}
              tag(i,'ocap',[cpx,cpy,zt+0.5],ct,'r',k2,ns)}}
          s+=hsL;// (the kit's leads, over the capacitor's top to its HERM and C)
          // ---- the contactor: its black base on the plate, the raised carrier in the middle (its coil behind it), the line terminals (L1, L2)
          //      along the bottom and the load terminals (T1, T2) along the top, the coil's two spades one out each side (the far one drawn
          //      first, so the body hides it). Before it, the 24 V's common: from its splice at the shelf's far end, under the contactor and up behind
          //      it to the far spade (drawn first too, so it's hidden where it goes behind)
          const kd=2.4,kw=2.8,kh=3.6,ky=y0+3.9,kz=bz0+4.3,kx=bx0,xf=kx+kd*0.62,TL=[[xf+0.25,ky-kw*0.4,kz-kh*0.36],[xf+0.25,ky+kw*0.4,kz-kh*0.36],[xf+0.25,ky-kw*0.4,kz+kh*0.36],[xf+0.25,ky+kw*0.4,kz+kh*0.36]];
          const spY=[kx+kd*0.18+0.25,ky+kw/2+0.12,kz],spK=[kx+kd*0.18+0.25,ky-kw/2-0.12,kz],lv=IG.Ri([x1-0.45,y0+7.5,bz0]),nA=add(lv,[-0.15,0.35,1.2]),nB=add(lv,[0.25,-0.2,0.94]);
          s+=grp(i,'owir',wr([add(nB,[0,0,0.35]),add(nB,[0.15,-0.4,0.75]),[kx+kd*0.62+0.15,ky+kw/2-0.3,bz0+1.85],[kx+kd*0.62+0.05,ky-0.3,bz0+2.0],[kx+0.9,ky-kw/2+0.1,bz0+2.15],[kx+0.55,spK[1]-0.15,bz0+2.6],[kx+0.55,spK[1]-0.18,kz-0.9],[spK[0]-0.05,spK[1]-0.1,kz-0.25],spK],WIRE.k,0.065,0.4)).replace(/ tabindex="0" role="button" aria-label="[^"]*"/,' aria-hidden="true"');
          {const kq=qs('ocon');let c=box(kx+kd*0.18,ky-kw/2-0.12,kz-0.16,0.5,0.12,0.32,'#c8a24a',{lt:.2,dk:.2})+box(kx,ky-kw/2,kz-kh/2,kd*0.62,kw,kh,'#2a2d32',{lt:.18,dk:.28})+box(xf,ky-kw*0.3,kz-kh*0.37,kd*0.38,kw*0.6,kh*0.74,'#3c4047',{lt:.2,dk:.28});
            // the pole open in front (v141, like the real ones, from the user's photo): its brass bridge with a contact at each end and the
            //      black actuator across its middle, on the L1–T1 side, moving in with the actuator (.oplng); the shunt down the other side in
            //      its channel. Pitted or burnt: the contacts black, soot round them
            {const xF=xf+kd*0.38,yP=ky-kw*0.15,yS=ky+kw*0.15,pit3=kq.includes('pit')||kq.includes('open'),pa=P(xF,ky,kz),pb=P(xF-0.13,ky,kz);
              c+=qd([xF+0.004,yS-0.13,kz-1.15],[xF+0.004,yS+0.13,kz-1.15],[xF+0.004,yS+0.13,kz+1.15],[xF+0.004,yS-0.13,kz+1.15],'#16181b')
                +qd([xF+0.008,yS-0.05,kz-1.1],[xF+0.008,yS+0.05,kz-1.1],[xF+0.008,yS+0.05,kz+1.1],[xF+0.008,yS-0.05,kz+1.1],'#8e959b');
              let m3=box(xF,yP-0.13,kz-1.05,0.05,0.26,2.1,'#c9a04a',{lt:.25,dk:.25});
              for(const z of [kz+0.82,kz-0.82]){const cc=[xF+0.055,yP,z],cf=pit3?'#1d1510':'#c47a45';if(pit3)m3+=soot(cc,0.34,0.92);m3+=`<path d="${pts(circ('x',cc,0.1,14))}" fill="${cf}" ${eg(cf)}/>`}
              m3+=box(xF,yP-0.32,kz-0.22,0.16,0.64,0.44,'#26292d',{lt:.2,dk:.25});
              c+=`<g class="oplng${kq.includes('coil')?' off':kq.includes('stuck')?' in':''}" style="--plx:${f(pb[0]-pa[0])}px;--ply:${f(pb[1]-pa[1])}px">${m3}</g>`}
            if(kq.includes('coil'))c+=soot([xf+kd*0.38,ky,kz],0.9,0.85);
            TL.forEach(p=>{c+=box(xf,p[1]-0.3,p[2]-0.24,0.22,0.6,0.48,'#b9c0c6',{lt:.2,dk:.25})+`<circle cx="${f(P(...p)[0])}" cy="${f(P(...p)[1])}" r="${f(Math.max(.8,.17*sc))}" fill="#e3e6e9" stroke="#7a8188" stroke-width="${sw}"/>`});
            c+=box(kx+kd*0.18,ky+kw/2,kz-0.16,0.5,0.12,0.32,'#c8a24a',{lt:.2,dk:.2});
            if(kq.includes('pit')||kq.includes('open'))c+=soot(TL[2],0.55)+soot(TL[0],0.5);// (the pole's terminals, T1 and L1, run hot: heat-darkened)
            if(kq.includes('stuck'))c+=spark([xf+kd*0.38,ky-kw*0.1,kz+kh*0.28],0.6);
            if(kq.includes('ants')){let a2='';for(let k=0;k<13;k++){const yy=ky-kw*0.55+((k*0.37)%1)*kw*1.1,zz=kz-kh*0.55+((k*0.61)%1)*kh*1.05,p=P(xf+kd*0.38+0.02,yy,zz),an=k*0.9,dx=Math.cos(an)*0.16*sc,dy=Math.sin(an)*0.16*sc;
                a2+=`<circle cx="${f(p[0]-dx)}" cy="${f(p[1]-dy)}" r="${f(Math.max(.6,.08*sc))}"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(.5,.065*sc))}"/><circle cx="${f(p[0]+dx*1.1)}" cy="${f(p[1]+dy*1.1)}" r="${f(Math.max(.7,.1*sc))}"/>`}
              for(let k=0;k<6;k++){const p=P(bx0+0.4+((k*0.43)%1)*1.8,y0+0.6+((k*0.71)%1)*4.4,bz0+0.02);a2+=`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(.6,.08*sc))}"/><circle cx="${f(p[0]+.15*sc)}" cy="${f(p[1]+.05*sc)}" r="${f(Math.max(.7,.1*sc))}"/>`}
              c+=`<g fill="${dk?'#0a0503':'#1a0d06'}">${a2}</g>`}
            if(kq.includes('buzz'))c+=arcs([xf+kd*0.38,ky,kz],C.warn,1.1);
            if(kq.includes('coil')||kq.includes('pit')||kq.includes('open'))c+=ringBad([xf+kd*0.38,ky,kz],1.7);
            s+=grp(i,'ocon',c);if(inTag('ocon')){const wh=!!o.whole&&(st('ocon')==='ok'||!!o.whole.cs);tag(i,'ocon',[kx+kd,ky,kz],'contactor'+(wh?' · '+o.whole.ts.con:''),'l',st('ocon'),wh&&st('ocon')!=='ok')}}
          // ---- the wiring: the whip's black and red up to L1 and L2, its green to the lug; from T1 and T2 to the compressor (out through the
          //      grommet in the plate) and the capacitor's C; the capacitor's HERM to the compressor, its FAN up to the fan motor; the 24 V
          //      (below)
          {const wq=qs('owir'),Cc=[cpx,cpy,capZt+0.5],Hh=[cpx-0.05,cpy-0.62,capZt+0.42],Ff=[cpx+0.05,cpy+0.62,capZt+0.42];let c='';
            const L1=TL[0],L2=TL[1],T1=TL[2],T2=TL[3];
            const wL1=[add(ent,[0,-0.14,0.05]),add(ent,[0,-0.14,L1[2]-bz0-1.5]),[L1[0]+0.15,L1[1],L1[2]-0.7],L1],wL2=[add(ent,[0.1,0.14,0.05]),add(ent,[0.1,0.14,L2[2]-bz0-1.1]),[L2[0]+0.2,L2[1],L2[2]-0.55],L2];
            const chew=wq.includes('chewed'),loose=wq.includes('loose');
            c+=wr(wL1,WIRE.k,0.15);
            if(chew){const a=lerp(wL1[0],wL1[1],0.45),b=lerp(wL1[0],wL1[1],0.62);c+=isoHose([a,b],0.07,PAL.copper,{ew:0.02});[0.3,0.5,0.7].forEach((t,k)=>{const p=P(ent[0]-0.7-k*0.45,ent[1]+0.6+k*0.7,bz0+0.03);c+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(Math.max(.9,.16*sc))}" ry="${f(Math.max(.5,.08*sc))}" fill="#2a1d12"/>`})}
            if(loose){const w2=wL2.slice(0,3);w2[2]=[L2[0]+0.55,L2[1]+0.25,L2[2]-1.15];c+=wr(w2,WIRE.r,0.15)+spark([L2[0]+0.3,L2[1],L2[2]-0.3],0.45)}else c+=wr(wL2,WIRE.r,0.15);
            c+=wr([add(ent,[0.25,0,0.05]),add(ent,[0.3,0,0.6]),add(lug,[0,0,0.5]),lug],WIRE.g,0.13);
            const toG=(A,dy)=>[A,add(A,[0.3,0,0.55]),[gr1[0]+0.6,gr1[1]+dy,A[2]-0.4],[gr1[0]+0.35,gr1[1]+dy,gr1[2]+0.7],[gr1[0],gr1[1]+dy*0.5,gr1[2]]];
            const burnt=wq.includes('burnt'),wT1=toG(T1,-0.18);
            c+=wr(toG(T2,0.18),WIRE.y,0.12)+wr(burnt?wT1.slice(0,3):wT1,burnt?WIRE.brn:WIRE.k,0.12);
            c+=wr([T1,add(T1,[0.2,0,0.6]),[Cc[0]+0.5,Cc[1]+0.4,Cc[2]+1.2],add(Cc,[0,0,0.4]),Cc],WIRE.r,0.11);
            c+=wr([Hh,add(Hh,[0.3,0,0.8]),[gr1[0]+0.9,gr1[1]-0.45,Hh[2]-1.2],[gr1[0]+0.4,gr1[1]-0.3,gr1[2]+0.3],[gr1[0],gr1[1]-0.1,gr1[2]-0.05]],WIRE.b,0.11);
            c+=wr([Ff,add(Ff,[0.2,0,0.9]),[gr2[0]+0.8,gr2[1]+0.1,gr2[2]-0.9],[gr2[0]+0.25,gr2[1],gr2[2]],gr2],WIRE.n,0.11)+wr([T2,add(T2,[0.3,0,0.6]),[gr2[0]+0.9,gr2[1]-0.2,gr2[2]-1.2],[gr2[0]+0.25,gr2[1]-0.15,gr2[2]],[gr2[0],gr2[1]-0.15,gr2[2]]],WIRE.p,0.11);
            // the 24 V: the furnace's 18/3 up through its grommet at the shelf's far end from the whip (v140: where the run outside comes in, up
            //      through its bushing in the lip below), its jacket cut back, its green
            //      left in it; its red nutted to the yellow lead, back under the contactor into the compressor's grommet (to the pressure
            //      switches) and out again up the near side to the coil's spade; its white nutted to the black common (drawn before the contactor)
            {const jt=add(lv,[0,0,0.62]),J3=['#3a2a20','#9e7c66','#76594a','#d8bfae'],gi=add(gr1,[0,0.02,0.02]),gp=P(...add(jt,[0.03,0.03,0.03]));
              c+=`<path d="${pts(circ('z',lv,0.3))}" fill="#1c1e21"/><path d="${pts(circ('z',lv,0.17))}" fill="#08090a"/>`;
              c+=wr([add(lv,[0,0,-0.05]),jt],J3,0.1,0.4)+`<circle cx="${f(gp[0])}" cy="${f(gp[1])}" r="${f(Math.max(.5,.035*sc))}" fill="#2f8f47"/>`
                +wr([jt,add(jt,[-0.05,0.15,0.2]),add(nA,[0,0,-0.3])],WIRE.r,0.04,0.4)+wr([jt,add(jt,[-0.08,-0.12,0.15]),add(nB,[0,0,-0.3])],WIRE.w,0.04,0.4);
              c+=wr([add(nA,[0,0,0.35]),add(nA,[-0.1,-0.3,0.8]),[kx+kd*0.5,gi[1]+0.4,gi[2]+0.6],[gi[0]+0.45,gi[1]+0.05,gi[2]+0.15],gi],WIRE.y,0.065,0.4)
                +wr([add(gi,[0,0.1,0.05]),[gi[0]+0.5,gi[1]+0.45,gi[2]+0.3],[spY[0]+0.25,spY[1]+0.3,bz0+2.3],[spY[0]+0.25,spY[1]+0.25,kz-0.9],[spY[0]+0.12,spY[1]+0.12,kz-0.2],spY],WIRE.y,0.065,0.4);
              for(const p of [nA,nB]){if(wq.includes('lv'))c+=isoCyl(add(p,[0,0,-0.3]),add(p,[0,0,0.35]),0.26,'galv',{tint:'#9fc9a6',op:0.95})+soot(p,0.45,0.4);else c+=isoCyl(add(p,[0,0,-0.3]),add(p,[0,0,0.35]),0.24,'galv',{tint:'#f08a1c',op:1})}}
            if(burnt){const p=wT1[2],p2=lerp(wT1[1],wT1[2],0.5);c+=soot(lerp(p2,p,0.5),0.9,0.8)+ringBad(p,1.2)}
            if(chew||loose)c+=ringBad(chew?lerp(wL1[0],wL1[1],0.55):[L2[0]+0.3,L2[1],L2[2]-0.6],1.1);
            s+=grp(i,'owir',c);if(inTag('owir'))tag(i,'owir',lerp(wL2[1],wL2[2],0.4),'wiring','r',st('owir'))}
          inS+=`<clipPath id="opo${i}"><path d="${pts(panP)}"/></clipPath><g clip-path="url(#opo${i})">${s}</g>`}finally{ISO.rt=null}}
        if(cOpen){
          // ==== the cutaway at the front corner
          const G=IG,ctc=G.ctc,zF=z0+G.fl,xa=x0+G.uYa,ya=y0+G.uXa,za=z0+G.vw0,zb=z0+G.vw1,tubeC='#c47a45',finC=dk?'#858d95':'#cfd4d9',finE=dk?'#5b6168':'#99a1a8',wallC2=dk?'#6a7178':'#b1b8bf',wallE=dk?'#4b5157':'#8a929a';
          // the coil's fins and tubes as patterns on its planes: the far walls (x and y planes), the bottom of the cut (z plane)
          {const M=(a,b,c2,d,e2,f2)=>`matrix(${[a,b,c2,d,e2,f2].map(v=>v.toFixed(4)).join(' ')})`,ox=ISO.ox,oy=ISO.oy,
              wp=(id,tr)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="0.45" height="1" patternTransform="${tr}"><rect width="0.45" height="1" fill="${wallC2}"/><path d="M0 0V1" stroke="${wallE}" stroke-width="0.08"/><path d="M0 0.5H0.45" stroke="${tubeC}" stroke-opacity=".28" stroke-width="0.12"/></pattern>`,
              bp=(id,tr,dir)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="0.4" height="0.4" patternTransform="${tr}"><rect width="0.4" height="0.4" fill="${finC}"/><path d="${dir?'M0 0H0.4':'M0 0V0.4'}" stroke="${finE}" stroke-width="0.07"/></pattern>`,hz=M(0.866*sc,0.5*sc,-0.866*sc,0.5*sc,ox,oy-za*sc);
            defs+=wp(`oifx${i}`,M(-0.866*sc,0.5*sc,0,sc,ox+0.866*(x0+ctc)*sc,oy+0.5*(x0+ctc)*sc))+wp(`oify${i}`,M(0.866*sc,0.5*sc,0,sc,ox-0.866*(y0+ctc)*sc,oy+0.5*(y0+ctc)*sc))+bp(`oibx${i}`,hz,0)+bp(`oiby${i}`,hz,1)}
          // the base pan's floor, the inside of the coil on the two far sides (in shade), the control box's side
          let s=qd([x0+0.3,y0+0.3,zF],[x1-0.3,y0+0.3,zF],[x1-0.3,y1-0.3,zF],[x0+0.3,y1-0.3,zF],dk?'#24282c':'#555b62');
          const zW=z0+G.H0-1.6,yE=x1-G.dB-0.4;
          s+=qd([x0+ctc,y0+ctc,zF],[x0+ctc,y1-ctc,zF],[x0+ctc,y1-ctc,zW],[x0+ctc,y0+ctc,zW],`url(#oifx${i})`)+qd([x0+ctc,y0+ctc,zF],[x0+ctc,y1-ctc,zF],[x0+ctc,y1-ctc,zW],[x0+ctc,y0+ctc,zW],'#000000',`fill-opacity="${dk?.3:.2}"`)
            +qd([x0+ctc,y0+ctc,zF],[yE,y0+ctc,zF],[yE,y0+ctc,zW],[x0+ctc,y0+ctc,zW],`url(#oify${i})`)+qd([x0+ctc,y0+ctc,zF],[yE,y0+ctc,zF],[yE,y0+ctc,zW],[x0+ctc,y0+ctc,zW],'#000000',`fill-opacity="${dk?.24:.12}"`)
            +ln([x0+ctc,y0+ctc,zF],[x0+ctc,y0+ctc,zW],'#000000',Math.max(.6,.14*sc),'stroke-opacity=".35"');
          // the refrigerant through the coil while it runs (v139; with the lines' flows, .oflow): row by row along its tubes, each row the
          //      other way from the one over it, hot gas at the top giving up its heat on the way down, liquid at the bottom
          {const cq4=qs('ocomp'),off4=['trip','ground','hum'].some(k=>cq4.includes(k)),n4=Math.max(5,Math.round((zW-zF-2.6)/2.8)),xw=x0+ctc+0.08,yw=y0+ctc+0.08,fw4=Math.max(o.whole?1.6:1.1,0.16*sc),
              ramp=['#ff4b37','#ff6a3d','#ff8744','#ffa04e','#ffb65b','#ffc66a','#ffd47c'];let d4='';
            for(let k=0;k<n4;k++){const z=zW-1.2-k*(zW-zF-2.6)/(n4-1),a=[[yE-0.4,yw,z],[xw,yw,z],[xw,y1-ctc-0.4,z]],q=(k%2?a.slice().reverse():a).map(p=>P(...p));
              const dq='M'+q.map(pt2).join('L'),col=ramp[Math.round(k/(n4-1)*(ramp.length-1))];
              d4+=`<path d="${dq}" stroke="${col}" stroke-opacity=".3" stroke-width="${(fw4*2.4).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path class="oflo" d="${dq}" stroke="${col}" stroke-width="${fw4.toFixed(2)}" stroke-dasharray="4 8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`}
            s+=`<g class="oflow ocoilf${off4?' off':''}" aria-hidden="true">${d4}</g>`}
          // leaves and grass blown in through a dirty coil, lying in the pan
          if(uq.includes('dirty'))for(let k=0;k<9;k++){const p=P(G.cx-G.Rc*1.4+((k*0.37)%1)*G.Rc*3.4,G.cy+G.Rc*0.9+((k*0.59)%1)*(y1-ctc-G.cy-G.Rc*0.9),zF+0.05),rr=Math.max(1.6,(0.5+((k*0.29)%1)*0.4)*sc);
            s+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rr)}" ry="${f(rr*0.42)}" transform="rotate(${(k*47)%180} ${f(p[0])} ${f(p[1])})" fill="${['#7a5a2b','#8f7a34','#5f4a22'][k%3]}" fill-opacity=".9"/>`}
          {const gW=dk?'#69717a':'#b0b7bd',bz0=z0+zPB,bz1=z0+G.H0-0.2,Wa=G.R([G.bx0,G.by1,0]);s+=qd([Wa[0],y0+uX,bz0],[x1,y0+uX,bz0],[x1,y0+uX,bz1],[Wa[0],y0+uX,bz1],gW,eg(gW))}
          // ---- the compressor, drawn from the real thing. A scroll stands tall and slim (about 7" across and 16" high for 3 tons), glossy
          //      black, on a stamped base with a foot at each corner, a rubber grommet and a bolt through each; a weld bead low on the shell;
          //      its top cap a dome over a skirt, a little lug on top; the discharge fitting straight out the side of the dome; the suction
          //      fitting straight out the side of the shell about two thirds up; the terminal box about as high, a third of the way round
          //      from it (a fence on the shell, a plastic cover clipped over it with its yellow warning stickers), turned toward the control
          //      box; a big white label low on the front with its red warning strip. A rotary: shorter, its accumulator strapped beside it,
          //      its terminals under a cover on top
          const cqq=qs('ocomp'),{cx,cy,Rc,zc0,zc1,Hc,hd,pol}=G,rot=G.rot,two=G.two&&inHas('osol'),tt=G.tt,tbz=G.tb[2],shC=['#9aa1a8','#2c3136','#0b0c0e'];let c='';
          if(rot){const A=G.acc;c+=isoHose([[A.x,A.y,A.z0+0.1],[A.x,A.y,zc0+0.75],pol(A.t,Rc+0.2,zc0+0.75),pol(A.t,Rc-0.2,zc0+0.75)],0.3,PAL.copper,{bend:0.6,ew:0.06})
              +isoCyl([A.x,A.y,A.z0],[A.x,A.y,A.z1],A.r,'motor',{noFace:1})+dome([A.x,A.y,A.z1],A.r,A.r*0.36,shC)}
          // its base: a grommet under each foot, the plate (its edge, then its top), the bolts
          {const zb0=zc0-0.18,FT=[1.25,0.75,1.75,0.25].map(k=>k*Math.PI),fr=t=>Rc*(1.12+0.42*Math.pow(Math.max(0,Math.cos(2*(t-Math.PI/4))),2)),
              pl=z=>{const a=[];for(let k=0;k<72;k++){const t=k/72*Math.PI*2;a.push(P(cx+fr(t)*Math.cos(t),cy+fr(t)*Math.sin(t),z))}return a};
            FT.forEach(t=>{const g0=pol(t,Rc*1.3,zF);c+=isoCyl(g0,[g0[0],g0[1],zb0],0.5,'black')});
            c+=`<path d="${pts(pl(zb0))}" fill="#050506"/><path d="${pts(pl(zc0))}" fill="${dk?'#1c1f22':'#24272b'}" ${eg('#24272b')}/>`;
            FT.forEach(t=>{const g0=pol(t,Rc*1.3,zc0);c+=isoCyl(g0,[g0[0],g0[1],zc0+0.3],0.3,'galv',{hex:1})})}
          // its wires: out of the bottom of the terminal box, down the shell, round behind it (this stretch drawn before the shell), out past
          //   its right side and over to the hole low in the control box's plate (on a rotary, from the cover on top straight over to it)
          const zH=zc0+2.2,RH=Rc+0.68,hb=t=>pol(t,RH,zH),boxIn=G.R([G.grH[0]-0.05,G.grH[1],G.grH[2]]),bxU=G.R([G.grH[0]-1.5,G.grH[1]-0.6,G.grH[2]-1.1]),bxB=G.R([G.grH[0]-0.6,G.grH[1],G.grH[2]]),
            hA=[pol(tt,Rc+0.62,tbz-1.62),pol(tt+0.12,Rc+0.78,tbz-2.6),pol(tt+0.42,RH,zH+0.6),hb(2.45)],hB=[hb(2.45),hb(3.1),hb(3.8),hb(4.5),hb(5.2),hb(5.5)],
            hC=rot?[[G.tb[0]+0.9,G.tb[1]-0.3,G.tb[2]],add([G.tb[0]+0.9,G.tb[1]-0.3,G.tb[2]],[1.1,-0.4,0.2]),bxU,bxB,boxIn]
              :[hb(5.5),pol(5.62,RH+0.6,zH+0.8),bxU,bxB,boxIn];
          if(!rot)c+=wr(hB,WIRE.j,0.22,1.2);
          // the shell, the weld bead low on it, the top cap's skirt and dome, the lug on top
          c+=isoCyl([cx,cy,zc0],[cx,cy,zc1-0.85],Rc,'motor',{noFace:1})+isoCyl([cx,cy,zc0+0.3],[cx,cy,zc0+0.75],Rc*1.014,'motor',{noFace:1})
            +isoCyl([cx,cy,zc1-0.95],[cx,cy,zc1],Rc*1.022,'motor',{noFace:1})+dome([cx,cy,zc1],Rc*1.022,hd,shC);
          if(!rot){const q=pol(2.5,Rc*0.32,zc1+hd*0.94);c+=isoCyl(q,[q[0],q[1],q[2]+0.4],0.32,'motor')}
          if(rot){const A=G.acc;c+=`<path d="${arcF([cx,cy],Rc+0.05,zc0+Hc*0.62,-Math.PI/4,Math.PI*3/4)}${arcF([A.x,A.y],A.r+0.05,zc0+Hc*0.62,-Math.PI/4,Math.PI*3/4)}" fill="none" stroke="#8a9197" stroke-width="${Math.max(.8,.22*sc).toFixed(2)}"/>`}
          // the gloss: the light from up front to the left, a streak down the shell and on the dome
          {const band=(t0,t1,za,zb2,op)=>{const qq=[];for(let k=0;k<=4;k++)qq.push(P(...pol(t0+(t1-t0)*k/4,Rc*1.006,za)));for(let k=4;k>=0;k--)qq.push(P(...pol(t0+(t1-t0)*k/4,Rc*1.006,zb2)));return `<path d="${pts(qq)}" fill="#ffffff" fill-opacity="${op}"/>`};
            c+=band(1.98,2.1,zc0+1,zc1-1.1,dk?.16:.3)+band(1.7,1.76,zc0+1,zc1-1.1,dk?.08:.14);const hq=P(cx-Rc*0.12,cy+Rc*0.5,zc1+hd*0.62);c+=`<ellipse cx="${f(hq[0])}" cy="${f(hq[1])}" rx="${f(Rc*0.32*sc)}" ry="${f(Rc*0.12*sc)}" fill="#ffffff" fill-opacity="${dk?.14:.26}"/>`}
          // the label, low on the front: white, a gray band at its end, its red warning strip, the fine print
          {const t0=rot?1.1:0.26,t1=rot?1.85:1.83,zl0=zc0+Hc*(rot?0.3:0.18),zl1=zc0+Hc*(rot?0.55:0.5),sf=(t,z)=>P(...pol(t,Rc*1.004,z)),pq=(ta,tb2,za,zb2)=>{const qq=[];for(let k=0;k<=8;k++)qq.push(sf(ta+(tb2-ta)*k/8,za));for(let k=8;k>=0;k--)qq.push(sf(ta+(tb2-ta)*k/8,zb2));return pts(qq)};
            const zr0=zl0+(zl1-zl0)*0.22,zr1=zl0+(zl1-zl0)*0.36;
            c+=`<path d="${pq(t0,t1,zl0,zl1)}" fill="${dk?'#b4b8bb':'#f1f2f3'}"/><path d="${pq(t1-0.16,t1,zr1,zl1)}" fill="#59606a"/><path d="${pq(t0,t1,zr0,zr1)}" fill="#e05a4e"/>`;
            let d='';for(let k=1;k<=4;k++){const zz=zr1+(zl1-zr1)*k/5.2;d+=arcF([cx,cy],Rc*1.006,zz,t0+0.1,t1-0.24-(k%2)*0.2,6)}for(let k=1;k<=2;k++){const zz=zl0+(zr0-zl0)*k/3;d+=arcF([cx,cy],Rc*1.006,zz,t0+0.1,t1-0.3,6)}
            c+=`<path d="${d}" stroke="#7b8187" stroke-width="${Math.max(.3,.07*sc).toFixed(2)}" fill="none"/>`}
          // the terminal box (the fence, the cover, its stickers) or a rotary's cover on top; the suction fitting; the discharge fitting
          if(rot)c+=obx(G.tb,0.55,0.9,1.15,0.5,'#3b4046');
          else{const ax2=[Math.cos(tt),Math.sin(tt)],tn=[-Math.sin(tt),Math.cos(tt)],fc=(r0,dt,dz)=>P(cx+ax2[0]*r0+tn[0]*dt,cy+ax2[1]*r0+tn[1]*dt,tbz+dz),stk=(z0b,z1b)=>{const r0=Rc+1.095;return `<path d="${pts([fc(r0,-0.95,z0b),fc(r0,0.95,z0b),fc(r0,0.95,z1b),fc(r0,-0.95,z1b)])}" fill="#e9b52a"/>`};
            c+=obx(pol(tt,Rc+0.15,tbz),tt,0.22,1.45,1.85,'#16181b')+obx(G.tb,tt,0.46,1.3,1.62,'#2b2e33')+stk(0.78,1.32)+stk(-1.32,-0.78)
              +`<path d="${pts([fc(Rc+1.095,-0.55,-0.5),fc(Rc+1.095,0.55,-0.5),fc(Rc+1.095,0.55,0.5),fc(Rc+1.095,-0.55,0.5)])}" fill="#3b4047"/>`}
          if(!rot)c+=wr(hA,WIRE.j,0.22,1.2)+isoCyl(pol(G.ts,Rc*0.98,G.zs),pol(G.ts,Rc+0.3,G.zs),0.62,'motor')+isoCyl(pol(G.ts,Rc+0.2,G.zs),pol(G.ts,Rc+0.75,G.zs),0.5,'copper');
          if(rot)c+=isoCyl(G.dis[0],add(G.dis[0],[0,0,0.55]),0.38,'copper');else c+=isoCyl(pol(G.td,Rc*0.96,G.zd),pol(G.td,Rc+0.8,G.zd),0.34,'copper');
          // what's wrong with it: hot (tripping on its overload), humming, knocking, grounded, its terminals burnt, oil from a leak
          const tbF=rot?G.tb:pol(tt,Rc+1.12,tbz);
          if(cqq.includes('leak')){const p=P(...pol(0.95,Rc*1.01,zc0+Hc*0.1)),p2=P(cx+Rc*0.5,cy+Rc*0.6,zF);c+=`<ellipse cx="${f(p2[0])}" cy="${f(p2[1])}" rx="${f(Rc*1.7*sc)}" ry="${f(Rc*0.7*sc)}" fill="#14100a" fill-opacity=".5"/><ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(Rc*0.55*sc)}" ry="${f(Hc*0.12*sc)}" fill="#1a1208" fill-opacity=".55"/>`}
          if(cqq.includes('trip')){c+=isoCyl([cx,cy,zc0],[cx,cy,zc1],Rc*1.022,'motor',{tint:'#ff5a1f',op:0.32})+dome([cx,cy,zc1],Rc*1.022,hd,null,'fill="#ff6a2a" fill-opacity=".3"');
            let d='';for(let k=0;k<3;k++){const b3=P(cx+(k-1)*Rc*0.45,cy-(k-1)*Rc*0.2,zc1+hd+0.8);let s2=`M${pt2(b3)}`;for(let j=1;j<=16;j++)s2+=`L${f(b3[0]+Math.sin(j*Math.PI/5+k)*0.45*sc)} ${f(b3[1]-j*0.36*sc)}`;d+=s2}
            c+=`<path d="${d}" stroke="${C.bad}" stroke-width="${Math.max(1.1,.2*sc).toFixed(2)}" fill="none" stroke-linecap="round" opacity=".85"/>`}
          if(cqq.includes('hum'))c+=arcs(pol(2.4,Rc+0.9,zc0+Hc*0.55),C.warn,1.2);
          if(cqq.includes('noise'))c+=arcs(pol(-0.5,Rc+1.1,zc0+Hc*0.8),C.bad,1.1);
          if(cqq.includes('term'))c+=soot(tbF,1.1,0.85);
          if(cqq.includes('ground'))c+=spark(rot?add(G.tb,[0,0,0.6]):pol(tt,Rc+1.2,tbz-0.4),1.1);
          if(cqq.length&&!cqq.every(k=>k==='leak'))c+=ringBad(tbF,1.6);
          const cRun=cqq.includes('trip')||cqq.includes('ground')?' off':cqq.includes('hum')?' hum':cqq.includes('noise')?' knock':'';
          s+=grp(i,'ocomp','<g class="ocvib'+cRun+'">'+c+'</g>')+grp(i,'ocomp',wr(hC,WIRE.j,0.22,1.2));
          // ---- the suction line down to its valve, the low-pressure switch on it
          s+=isoHose(G.suc,0.44,PAL.copper,{bend:1.3,ew:0.08});
          const lpsB=add(G.lps,[0,0,0.44]),lpsT=add(lpsB,[0,0,1.45]),swW=(T,dy,cut)=>{const a=[T,add(T,[0.2,dy,1.4]),[x1-1.7,y0+uX-0.6+dy,z0+zPB-1.6],[x1-1.7,y0+uX-0.6+dy,z0+zPB+0.1]];return cut?a.slice(0,2).concat([add(a[1],[0.8,0.4,-0.7])]):a};
          {const k=qs('olps');let c2=pswitch(lpsB,'capB')+wr(swW(lpsT,-0.1),WIRE.j,0.075)+wr(swW(lpsT,0.12,k.includes('wire')),WIRE.j,0.075);if(k.length)c2+=ringBad(lpsT,1.1);s+=grp(i,'olps',c2);if(inTag('olps'))tag(i,'olps',lpsT,'low-pressure switch','r',st('olps'))}
          // ---- the liquid line out of the coil and back to its valve; Goodman's drier on it
          s+=isoHose(G.liq,0.19,PAL.copper,{bend:0.7,ew:0.05});
          let dryG='';// (drawn once the refrigerant's flows are on, so its shell hides the liquid line's flow through it)
          if(G.dIn){const d0=G.dry,hl=G.dryL/2,dq=qs('odry'),miss=st('odry')==='missing';let c2='';
            if(miss)c2+=ghost(d0[0]-hl,d0[1]-1,d0[2]-1,G.dryL,2,2,C.bad);
            else{c2+=drierS(d0,'x',hl);
              if(dq.includes('restrict')){let fr='';for(let k=0;k<26;k++){const xx=d0[0]-hl*((k*0.37)%1),t=k*2.4,p=P(xx,d0[1]+0.98*Math.cos(t),d0[2]+0.98*Math.sin(t)+0.05);fr+=`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(.5,.09*sc))}"/>`}
                c2+=isoCyl([d0[0]-hl-0.55,d0[1],d0[2]],[d0[0],d0[1],d0[2]],1.04,'copper',{tint:'#eef6ff',op:0.55})+`<g fill="#ffffff">${fr}</g>`;for(let k=0;k<3;k++){const p=P(d0[0]-hl*0.3-k*0.7,d0[1],d0[2]-1.3-k*0.15);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(Math.max(.8,.12*sc))}" ry="${f(Math.max(1.1,.17*sc))}" fill="${C.water}"/>`}}
              if(dq.includes('rust'))[[-0.8,0.3],[0.6,-0.2],[1.3,0.25]].forEach(([dx,dz])=>{const p=P(d0[0]+dx,d0[1]+0.92,d0[2]+dz);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(0.42*sc)}" ry="${f(0.3*sc)}" fill="#8b4a1c" fill-opacity=".75"/>`});
              if(dq.includes('leak')){const p=P(d0[0]-hl-0.2,d0[1],d0[2]-0.2),p2=P(d0[0]-hl-0.2,d0[1]+0.3,zF);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(0.55*sc)}" ry="${f(0.42*sc)}" fill="#1a1208" fill-opacity=".6"/><ellipse cx="${f(p2[0])}" cy="${f(p2[1])}" rx="${f(0.9*sc)}" ry="${f(0.36*sc)}" fill="#1a1208" fill-opacity=".45"/>`}
              if(dq.length)c2+=ringBad(d0,1.9)}
            dryG=grp(i,'odry',c2);if(inTag('odry'))tag(i,'odry',d0,'filter drier','r',st('odry'))}
          const hpsLine=0.25,hpsB=add(G.hps,[0,0,hpsLine]),hpsT=add(hpsB,[0,0,1.45]);
          const hpsSvg=()=>{const k=qs('ohps');let c2=pswitch(hpsB,'capR')+wr(swW(hpsT,-0.3),WIRE.j,0.075)+wr(swW(hpsT,-0.08,k.includes('wire')),WIRE.j,0.075);if(k.length)c2+=ringBad(hpsT,1.1);if(inTag('ohps'))tag(i,'ohps',hpsT,'high-pressure switch','r',st('ohps'));return grp(i,'ohps',c2)};
          // ---- the coil's header and its stubs into the coil, the hot gas line down into its top, the high-pressure switch on it
          s+=isoCyl([G.hx,G.hy,G.hz0],[G.hx,G.hy,G.hz1],0.34,'copper');
          for(let z2=G.hz0+0.9;z2<G.hz1-0.5;z2+=1.9)s+=isoCyl([G.hx+0.25,G.hy,z2],[x1-ctc+0.5,G.hy,z2],0.17,'copper',{noFace:1});
          s+=isoHose(G.dis,0.25,PAL.copper,{bend:1.1,ew:0.06});
          s+=hpsSvg();
          // ---- the refrigerant moving while it runs (Run the air, or a part on it picked): cool gas back to the compressor in the suction line,
          //      hot gas up to the coil in the discharge line, warm liquid out of the coil to its valve
          {const fp=a=>{const q=a.map(p=>P(...p));let d='M'+pt2(q[0]);for(let k=1;k<q.length-1;k++){const A=q[k-1],B=q[k],C2=q[k+1],la=Math.hypot(B[0]-A[0],B[1]-A[1]),lc=Math.hypot(C2[0]-B[0],C2[1]-B[1]);
                if(la<0.5||lc<0.5){d+='L'+pt2(B);continue}const rr=Math.min(la,lc)*0.45;d+='L'+pt2([B[0]-(B[0]-A[0])/la*rr,B[1]-(B[1]-A[1])/la*rr])+'Q'+pt2(B)+' '+pt2([B[0]+(C2[0]-B[0])/lc*rr,B[1]+(C2[1]-B[1])/lc*rr])}return d+'L'+pt2(q[q.length-1])},
              fw=Math.max(o.whole?1.9:1.2,(o.whole?0.24:0.16)*sc).toFixed(2),fl=(a,col)=>`<path class="oflo" d="${fp(a)}" stroke="${col}" stroke-width="${fw}" stroke-dasharray="${o.whole?'4 8':'3 9'}" stroke-linecap="round" fill="none"/>`;
            const cq3=qs('ocomp'),still=['trip','ground','hum'].some(k=>cq3.includes(k));
            // (v139) the hot gas down the coil's header and out its stubs into the coil
            let hf=fl([[G.hx,G.hy,G.hz1],[G.hx,G.hy,G.hz0+0.5]],'#ff6a3d');for(let z2=G.hz0+0.9;z2<G.hz1-0.5;z2+=1.9)hf+=fl([[G.hx+0.25,G.hy,z2],[x1-ctc+0.5,G.hy,z2]],'#ff6a3d');
            s+=`<g class="oflow${still?' off':''}" aria-hidden="true">${fl(G.suc.slice().reverse(),'#8fd0ff')}${fl(G.dis,'#ff7a45')}${hf}${fl(G.liq,'#ffc56b')}</g>`;
            // (v139) while the whole unit runs: what's in each line, named by it (over the cabinet, so not cut off at the opening's edge)
            if(o.whole&&on&&!still){const fz=Math.max(11,Math.min(14,0.72*sc)),lab=(p3,t2,col,dy)=>{const p=P(...p3),w=txtW(t2,fz,750),x=Math.max(w/2+8,Math.min(W-w/2-8,p[0])),y=p[1]+dy*fz;obst.push([x-w/2-4,y-fz,w+8,fz*1.35]);
                return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" class="oflab" font-size="${f(fz)}" fill="${col}">${t2}</text>`};
              const dm=G.dis.length>=4?lerp(G.dis[G.dis.length-3],G.dis[G.dis.length-2],0.5):G.dis[0],lm=lerp(G.liq[1],G.liq[2],0.5),sm2=G.suc[Math.floor(G.suc.length/2)];
              flowLab=`<g class="oflow" aria-hidden="true">${lab([dm[0],dm[1],dm[2]+0.6],'hot gas',dk?'#ff9f80':'#c2410c',-0.5)}${lab([lm[0],lm[1],lm[2]-0.4],'warm liquid',dk?'#ffd27a':'#9a5b00',1.3)}${lab([sm2[0],sm2[1],sm2[2]],'cool gas',dk?'#9fd8ff':'#1d64a8',-0.9)}</g>`}}
          s+=dryG;
          // ---- the two-stage plug on the shell above the terminal box, its wires down into the terminal box's (or the plug hanging off by them)
          if(two){const kq=qs('osol'),off=kq.includes('plug'),pS=G.sol,pP=off?pol(0.95,Rc+1.0,zc1-3.9):pol(0.95,Rc+0.42,zc1-1.6);let c2='';
            c2+=isoCyl(pol(0.95,Rc-0.05,zc1-1.6),pol(0.95,Rc+0.3,zc1-1.6),0.32,'gray');
            const ww=d=>(off?[add(pP,[0,0,0.55]),pol(1.15+d*0.3,Rc+0.85,tbz+0.9)]:[add(pP,[0,0,-0.6]),pol(1.05+d*0.3,Rc+0.55,zc1-2.8),pol(1.2+d*0.3,Rc+0.62,tbz+0.9)]).concat([pol(1.3+d*0.3,Rc+0.7,tbz-0.6),pol(1.38+d*0.3,Rc+0.72,tbz-1.75)]);
            c2+=wr(ww(-0.1),WIRE.r,0.08)+wr(ww(0.12),WIRE.k,0.08)+obx(pP,0.95,0.42,0.56,0.62,'#1d2023');
            if(off)c2+=ringBad(pS,1.0);else if(kq.length)c2+=ringBad(pP,1.0);
            s+=grp(i,'osol',c2);if(inTag('osol'))tag(i,'osol',pP,show?'second-stage plug':'2nd-stage solenoid','r',st('osol'))}
          if(inTag('ocomp')){const wh=!!o.whole&&(st('ocomp')==='ok'||!!o.whole.cs);tag(i,'ocomp',pol(1.95,Rc,zc0+Hc*0.38),(show?'compressor':rot?'rotary compressor':'scroll compressor')+(wh?' · '+o.whole.ts.comp:''),'l',wh&&o.whole.hurt?'attn':st('ocomp'),wh&&o.whole.hurt)}
          // ---- the cut: through the louvered panel and the coil behind it, its edges showing the tubes in their fins, the paint on the face
          {let tb='';
            const skY=wire?(dk?'#454b51':'#6a7178'):pc,skX=wire?skY:sX;
            s+=qd([xa,y1-ctc,za],[xa,y1,za],[xa,y1,zb],[xa,y1-ctc,zb],finC,eg(finC))+qd([xa,y1-0.22,za],[xa,y1,za],[xa,y1,zb],[xa,y1-0.22,zb],skY)
              +qd([x1-ctc,ya,za],[x1,ya,za],[x1,ya,zb],[x1-ctc,ya,zb],finC,eg(finC))+qd([x1-0.22,ya,za],[x1,ya,za],[x1,ya,zb],[x1-0.22,ya,zb],skX)
              +qd([xa,y1-ctc,za],[x1,y1-ctc,za],[x1,y1,za],[xa,y1,za],`url(#oibx${i})`)+qd([x1-ctc,ya,za],[x1,ya,za],[x1,y1-ctc,za],[x1-ctc,y1-ctc,za],`url(#oiby${i})`)
              +qd([xa,y1-0.22,za],[x1,y1-0.22,za],[x1,y1,za],[xa,y1,za],cm(skY,'#ffffff',.08))+qd([x1-0.22,ya,za],[x1,ya,za],[x1,y1,za],[x1-0.22,y1,za],cm(skX,'#ffffff',.08));
            for(let z2=za+0.6;z2<zb-0.4;z2+=1.0)for(const [dd,of] of [[0.95,0],[1.5,0.5]]){const zz=z2+of;if(zz>zb-0.35)continue;tb+=pts(circ('x',[xa,y1-dd,zz],0.2,10))+pts(circ('y',[x1-dd,ya,zz],0.2,10))}
            s+=`<path d="${tb}" fill="${tubeC}" stroke="${cm(tubeC,'#000000',.4)}" stroke-width="${Math.max(.3,.05*sc).toFixed(2)}"/>`}
          inS+=`<clipPath id="ocv${i}"><path d="${pts(winP)}"/></clipPath><g clip-path="url(#ocv${i})">${s}</g>`}
      }
      const cwG=s=>cOpen?`<g clip-path="url(#ocw${i})">${s}</g>`:s;
      // ---- the sides (v136): louvered panels (the coil's fins showing upright through every opening), or a wire grille over the coil the
      //      way older units are built: the coil's fins behind, rods up and down about an inch apart, bands round it every five inches,
      //      the corners rounded with the coil bent round them
      const coilC=dk?'#2c3035':'#4b5056',dirty=uq.includes('dirty');
      const bodyS=()=>rbox(x0,y0,z0+bH,W0,W0,H0-bH,rc,wire?coilC:sY,wire?{cX:cm(coilC,'#000000',.22),top:coilC}:{cX:sX,top:cm(sY,'#ffffff',.1)});
      // (v164) from the user's photos of real units (Lennox): each side a stamped louvered panel over the coil. A plain band across the top
      //      and the bottom; between them the louvers in columns about 4½" wide, a flat rib between each column, each column pressed in a
      //      little; in each column short slats straight across about every ¾", the slat's lip catching the light and under it a narrow dark
      //      opening with the coil's fins upright behind it (olv; the cutaway's piece draws its own, olv2). The corner posts are plain,
      //      their rounded faces catching the light
      const louverFaces=ov=>{const open=dirty?(dk?'#3b2f22':'#5a4630'):(dk?'#0d0f11':'#272b30');
        const os=oSty(e.u);
        const fld=(F,u0,u1,c,lit,pid)=>{const fn=os.lv==='fine'||os.lv==='bands',fc=cm(c,'#000000',fn?.12:.05),hl=cm(c,'#ffffff',(lit?(dk?0.14:0.55):(dk?0.07:0.28))*(fn?.4:1)),lw=Math.max(.3,.1*sc).toFixed(2),Q=(a,b,cc,dd)=>'M'+[F(a,b),F(cc,b),F(cc,dd),F(a,dd)].map(pt2).join('L')+'Z';let d='',h='',e1='',e2='';
          if(os.lv==='fine'){// fine louvers straight across, about every ½"
            const uA=u0+0.3,uB=u1-0.3,vA=vb+0.9,vB=vt-1.4,pv=0.52,nl=Math.max(6,Math.floor((vB-vA)/pv)),v0=vB-nl*pv;
            for(let j=0;j<nl;j++){const va=v0+j*pv,vc=va+0.22;d+=Q(uA,va,uB,vc);h+='M'+pt2(F(uA,vc+0.04))+'L'+pt2(F(uB,vc+0.04))}}
          else if(os.lv==='bands'){// bands about 3½" high of fine upright slats, a flat rail between each band
            const uA=u0+0.3,uB=u1-0.3,vA=vb+0.9,vB=vt-1.4,nb=Math.max(5,Math.round((vB-vA)/3.6)),pb=(vB-vA)/nb,rt=0.42,pu=0.42,sl=0.2,ns=Math.max(4,Math.floor((uB-uA)/pu));
            for(let r2=0;r2<nb;r2++){const va=vA+r2*pb+rt/2,vc=vA+(r2+1)*pb-rt/2;for(let k=0;k<ns;k++){const ua=uA+k*pu+0.1;d+=Q(ua,va,ua+sl,vc);h+='M'+pt2(F(ua+sl+0.03,va))+'L'+pt2(F(ua+sl+0.03,vc))}
              e1+='M'+pt2(F(uA,vc+0.05))+'L'+pt2(F(uB,vc+0.05));e2+='M'+pt2(F(uA,vc+rt*0.5))+'L'+pt2(F(uB,vc+rt*0.5))}}
          else if(os.lv==='ribs'){// upright ribs about every 1½", a narrow opening between
            const uA=u0+0.4,uB=u1-0.4,vA=vb+0.9,vB=vt-1.4,pu=1.5,n=Math.max(4,Math.floor((uB-uA)/pu));
            for(let k=0;k<n;k++){const ua=uA+k*pu+0.55;d+=Q(ua,vA,ua+0.32,vB);h+='M'+pt2(F(ua+0.38,vA))+'L'+pt2(F(ua+0.38,vB))}}
          else{// louvers in columns, a flat rib between each column, each column pressed in a little; short slats about every ¾"
            const rw=0.75,uA=u0+0.5,uB=u1-0.5,vA=vb+1.1,vB=vt-1.8,nc=Math.max(2,Math.round((uB-uA+rw)/((os.cw||4.6)+rw))),cw=(uB-uA-(nc-1)*rw)/nc,pv=0.78,nl=Math.max(4,Math.floor((vB-vA)/pv)),v0=vB-nl*pv,go=0.32;
            for(let k=0;k<nc;k++){const ua=uA+k*(cw+rw),ub=ua+cw;
              for(let j=0;j<nl;j++){const va=v0+j*pv,vc=va+go;d+=Q(ua,va,ub,vc);h+='M'+pt2(F(ua,vc+0.05))+'L'+pt2(F(ub,vc+0.05))}
              e1+='M'+pt2(F(ua,v0-0.15))+'L'+pt2(F(ua,vB+0.15))+'L'+pt2(F(ub,vB+0.15));// the column's pressed edge: in shade along the left and the top,
              e2+='M'+pt2(F(ua,v0-0.15))+'L'+pt2(F(ub,v0-0.15))+'L'+pt2(F(ub,vB+0.15))}}//      lit along the bottom and the right
          return rq(F,u0,vb,u1,vt,fc,seam(fc))+rq(F,u0,vt-0.4,u1,vt,cm(fc,'#000000',.16))
            +`<path class="${ov?'olv2':'olv'}" d="${d}" fill="url(#${pid})"/>`
            +`<path d="${h}" stroke="${hl}" stroke-width="${lw}" fill="none"/>`
            +(e1?`<path d="${e1}" stroke="${cm(fc,'#000000',dk?.4:.3)}" stroke-width="${sw}" fill="none" stroke-linejoin="round"/>`:'')
            +(e2?`<path d="${e2}" stroke="${cm(fc,'#ffffff',lit?(dk?.1:.4):(dk?.05:.16))}" stroke-width="${sw}" fill="none" stroke-linejoin="round"/>`:'')};
        // a corner post: plain painted metal, its rounded face lit down the middle and turning into shade toward each edge
        const slats=(F,ua,ub,c,lit)=>{const um=ua+(ub-ua)*0.42;
          return `<path d="M${pt2(F(um,vb+0.3))}L${pt2(F(um,vt-0.3))}" stroke="${cm(c,'#ffffff',lit?(dk?.12:.42):(dk?.06:.2))}" stroke-width="${Math.max(.5,.35*sc).toFixed(2)}" stroke-linecap="round" fill="none"/>`
            +`<path d="M${pt2(F(ub-0.05,vb+0.2))}L${pt2(F(ub-0.05,vt-0.2))}M${pt2(F(ua+0.05,vb+0.2))}L${pt2(F(ua+0.05,vt-0.2))}" stroke="#000000" stroke-opacity="${dk?.3:.18}" stroke-width="${sw}" fill="none"/>`};
        // (Ruud) a corner post slotted across: a dark slot under each slat, the light along its lip
        const slots=(F,ua,ub,c,lit)=>{let g='',l='';for(let v=vt-0.9;v-0.45>vb;v-=1.05){g+='M'+[F(ua+0.15,v-0.42),F(ub-0.15,v-0.42),F(ub-0.15,v),F(ua+0.15,v)].map(pt2).join('L')+'Z';l+='M'+pt2(F(ua+0.15,v+0.05))+'L'+pt2(F(ub-0.15,v+0.05))}
          return `<path class="oslat" d="${g}" fill="${cm(c,'#000000',dk?.5:.42)}"/><path d="${l}" stroke="${cm(c,'#ffffff',lit?(dk?.12:.45):(dk?.06:.2))}" stroke-width="${Math.max(.35,.1*sc).toFixed(2)}" fill="none"/>`};
        if(!ov){const pM=(a,b,c2,d,e2,f2)=>`matrix(${[a,b,c2,d,e2,f2].map(v=>v.toFixed(4)).join(' ')})`,lvp=(id,tr)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="0.45" height="1" patternTransform="${tr}"><rect width="0.45" height="1" fill="${open}"/><path d="M0.22 0V1" stroke="${cm(open,'#ffffff',dk?.17:.3)}" stroke-width="0.09"/></pattern>`;
          defs+=lvp(`olvy${i}`,pM(0.866*sc,0.5*sc,0,sc,ISO.ox-0.866*y1*sc,ISO.oy+0.5*y1*sc))+lvp(`olvx${i}`,pM(-0.866*sc,0.5*sc,0,sc,ISO.ox+0.866*x1*sc,ISO.oy+0.5*x1*sc))}
        if(os.post==='wrap')return fld(fY,rc+0.2,W0-rc-0.2,sY,1,`olvy${i}`)+fld(fX,uX+0.9,W0-rc-0.2,sX,0,`olvx${i}`);// round the corners, no posts
        const pp=os.post==='slots'?slots:slats;
        return fld(fY,cpw,W0-cpw,sY,1,`olvy${i}`)+fld(fX,uX+0.9,W0-cpw,sX,0,`olvx${i}`)
          +pp(fY,rc+0.2,cpw-0.25,sY,1)+pp(fY,W0-cpw+0.25,W0-rc-0.2,sY,1)+pp(fX,W0-cpw+0.25,W0-rc-0.2,sX,0)};
      const wireFaces=()=>{const zA=z0+bH+0.15,zB=z0+H0-0.3,fl=dk?'#666d74':'#8a9198',go=0.32,R2=rc+go,cF=[x1-rc,y1-rc],cL=[x0+rc,y1-rc],yE=y0+uX+0.6;let o2='',d='';
        // the coil's fins, upright: on the flat of the front and the side, round the front corner and the visible part of the left one
        const fin=(x,y)=>{d+=`M${pt2(P(x,y,zA))}L${pt2(P(x,y,zB))}`};
        for(let x=x0+rc;x<=x1-rc+1e-6;x+=0.32)fin(x,y1);for(let y=y1-rc;y>=yE;y-=0.32)fin(x1,y);
        for(let t=0;t<=Math.PI/2+1e-6;t+=0.32/rc)fin(cF[0]+rc*Math.cos(t),cF[1]+rc*Math.sin(t));for(let t=Math.PI/2;t<=Math.PI*0.75+1e-6;t+=0.32/rc)fin(cL[0]+rc*Math.cos(t),cL[1]+rc*Math.sin(t));
        o2+=`<path d="${d}" stroke="${fl}" stroke-opacity="${dk?.5:.55}" stroke-width="${Math.max(.3,.06*sc).toFixed(2)}" fill="none"/>`;
        if(dirty)o2+=rq(fY,rc,bH,W0-rc,H0,'#6b5233','fill-opacity=".38"')+rq(fX,uX+0.6,bH,W0-rc,H0,'#6b5233','fill-opacity=".38"');
        // the grille's outline, a little out from the coil: the left corner's visible part, the front, round the front corner, the side to the service panel
        const ol=[];for(let k=0;k<=6;k++){const t=Math.PI*0.75-k/6*Math.PI/4;ol.push([cL[0]+R2*Math.cos(t),cL[1]+R2*Math.sin(t)])}
        ol.push([x1-rc,y1+go]);for(let k=1;k<=12;k++){const t=Math.PI/2-k/12*Math.PI/2;ol.push([cF[0]+R2*Math.cos(t),cF[1]+R2*Math.sin(t)])}ol.push([x1+go,yE]);
        const cum=[0];for(let k=1;k<ol.length;k++)cum.push(cum[k-1]+Math.hypot(ol[k][0]-ol[k-1][0],ol[k][1]-ol[k-1][1]));const tot=cum[cum.length-1];
        const at=sA=>{let k=1;while(k<cum.length-1&&cum[k]<sA)k++;const t=(sA-cum[k-1])/Math.max(1e-6,cum[k]-cum[k-1]);return [ol[k-1][0]+(ol[k][0]-ol[k-1][0])*t,ol[k-1][1]+(ol[k][1]-ol[k-1][1])*t]};
        // the wires up and down, close together the way they're made (about every half inch), thin; a heavier one where the grille's
        //      sections meet (a third of the way along the front, and at each end of the front corner); the bands round it over them. Each
        //      wire casts a faint shadow on the coil behind it
        const wc=dk?'#a9afb5':'#eceeef',ws=dk?'#0b0c0e':'#2f3439',rw=Math.max(.5,.085*sc),hw=Math.max(.85,.16*sc),bw=Math.max(.8,.15*sc);let rods='',heavy='',bands='';
        const rod=sA=>{const q=at(sA);return `M${pt2(P(q[0],q[1],zA-0.05))}L${pt2(P(q[0],q[1],zB))}`},c1=R2*Math.PI/4,fW=W0-2*rc;
        for(let sA=0.25;sA<tot-0.12;sA+=0.46)rods+=rod(sA);
        [c1+fW*0.35,c1+fW,c1+fW+R2*Math.PI/2].forEach(sA=>{if(sA<tot-0.1)heavy+=rod(sA)});
        const nb=Math.max(4,Math.round((zB-zA-1.2)/4.8));for(let k=0;k<=nb;k++){const z=zA+0.6+(zB-zA-1.2)*k/nb;bands+='M'+ol.map(q=>pt2(P(q[0],q[1],z))).join('L')}
        const sh=f(Math.max(.4,.07*sc)),wire2=(dd,w0,op)=>`<path d="${dd}" stroke="${ws}" stroke-opacity="${op}" stroke-width="${(w0*1.3).toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${sh} ${sh})"/><path d="${dd}" stroke="${wc}" stroke-width="${w0.toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        return o2+wire2(rods,rw,dk?.55:.4)+wire2(heavy,hw,dk?.6:.45)+wire2(bands,bw,dk?.6:.45)};
      const faceS=ov=>wire?wireFaces():louverFaces(ov);
      unit+=inS+(cOpen?`<clipPath id="ocw${i}"><path clip-rule="evenodd" d="M-99999 -99999H99999V99999H-99999Z${pts(winP)}"/></clipPath>`:'')+cwG(rbox(x0,y0,z0,W0,W0,bH,wire?rc:0.6,baseC,{cX:cm(baseC,'#000000',.3),top:baseC}))
        +`<clipPath id="obc${i}"><path clip-rule="evenodd" d="M-99999 -99999H99999V99999H-99999Z${pts([fX(0,bH),fX(ct,bH),fX(ct,H0),fX(0,H0)])}${cOpen?pts(winP):''}${pOff?pts(lipP):''}"/></clipPath><g clip-path="url(#obc${i})">`+bodyS()+'</g>'+cwG(faceS(false));
      // the piece of the cabinet the cutaway takes out, drawn over the opening for the moment it comes away (or goes back on); it's only
      //      shown while that plays (svg.anicut / anicutin), and it pulls straight out toward you as it fades
      if(cOpen)unit+=`<clipPath id="ocx${i}"><path d="${pts(winP)}"/></clipPath><g class="ocutov" clip-path="url(#ocx${i})" style="--cx:0px;--cy:${f(5*sc)}px" aria-hidden="true">${bodyS()}${faceS(true)}</g>`;
      // the service corner (v136), by the wall where the line set and the power come in, built the way they are: low on it the valves on a
      //      flat panel across the corner (set back; a knockout, a label, two screws); above it the controls on a plate at the same angle, a
      //      shelf at its foot with its front edge curved round the corner, and the service panel wrapped round that curve like a U: flat
      //      along the side, round the corner, back along the unit's back (that part faces the wall). The shelf hangs out over the valves;
      //      the whip comes up into it from under. Tap the panel and it comes off (the contactor picked): it slides off the corner and fades
      {const s2X=cm(sX,'#ffffff',.04),lw=Math.max(.3,.12*sc).toFixed(2),D=fC,LD=LDc,dC=cm(s2X,'#000000',dk?.1:.07);
        const dot=(p,c)=>`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(.45,.16*sc))}" fill="${cm(c,'#000000',.42)}"/>`,
          kc=(q,v,r0)=>{const a=[];for(let k=0;k<24;k++){const t=k/24*Math.PI*2;a.push(D(q+r0*Math.cos(t),v+r0*Math.sin(t)))}return a};
        // the valves' panel, up under the shelf in its shadow: a knockout, a label, two screws
        const lipQ=[fX(uX,zPB),...pAT.map(t=>fA(t,zPB)),...pAT.slice().reverse().map(t=>fA(t,zPB-0.34)),fX(uX,zPB-0.34)],sq=q=>'M'+q.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
        unit+=`<clipPath id="orc${i}"><path d="${pts([D(0,bH),D(LD,bH),D(LD,zPB),D(0,zPB)])}"/></clipPath><clipPath id="orx${i}"><path clip-rule="evenodd" d="M-1e6 -1e6H1e6V1e6H-1e6Z${sq(panP)}${sq(lipQ)}"/></clipPath><g clip-path="url(#orc${i})"><g clip-path="url(#orx${i})">`
          +`<path d="${pts([D(0,bH),D(LD,bH),D(LD,zPB),D(0,zPB)])}" fill="${dC}"/>`
          +`<path d="${pts([D(0,zPB-1.1),D(LD,zPB-1.1),D(LD,zPB),D(0,zPB)])}" fill="#000000" fill-opacity=".24"/><path d="${pts([D(0,zPB-2.6),D(LD,zPB-2.6),D(LD,zPB-1.1),D(0,zPB-1.1)])}" fill="#000000" fill-opacity=".08"/>`
          +`<path d="${pts(kc(LD*0.15,bH+6.4,0.75))}" fill="${cm(dC,'#000000',.18)}" stroke="${cm(dC,'#ffffff',.18)}" stroke-width="${sw}"/>`
          +`<path d="${pts([D(LD*0.2,bH+1.2,0.12),D(LD*0.72,bH+1.2,0.12),D(LD*0.72,bH+5.4,0.12),D(LD*0.2,bH+5.4,0.12)])}" fill="${cm(dC,'#ffffff',.08)}" ${seam(dC)}/>`
          +[0.24,0.68].map(q=>dot(D(LD*q,bH+1.8,0.13),dC)).join('')+'</g></g>';
        // the shelf's curved edge under the panel's bottom edge (it stays when the panel's off)
        unit+=`<path d="${pts(lipQ)}" fill="${cm(sX,'#000000',dk?.3:.22)}"/>`;
        // the panel: flat along the side, then round the corner to where it turns out of sight, each strip darker as it turns from the light;
        //      its edges, the light along the start of the curve; the rating plate and a warning label on the flat; two screws by its edge
        const nS=8,shd=k=>cm(s2X,'#000000',(dk?0.22:0.27)*Math.pow((k+0.5)/nS,1.15));
        let panS=rq(fX,pR,zPB,uX,H0,s2X);
        for(let k=0;k<nS;k++){const t0=pAT[k],t1=pAT[k+1];panS+=`<path d="${pts([fA(t0,zPB),fA(t1,zPB),fA(t1,H0),fA(t0,H0)])}" fill="${shd(k)}" stroke="${shd(k)}" stroke-width=".4"/>`}
        panS+=`<path d="M${[fX(uX,H0),fX(uX,zPB),...pAT.map(t=>fA(t,zPB))].map(pt2).join('L')}" fill="none" ${seam(s2X)}/>`
          +`<path d="M${[fX(uX-0.1,zPB+0.14),...pAT.slice(0,8).map(t=>fA(t,zPB+0.14))].map(pt2).join('L')}" fill="none" stroke="${cm(s2X,'#ffffff',dk?.12:.32)}" stroke-width="${Math.max(.4,.11*sc).toFixed(2)}" stroke-linejoin="round"/>`
          +`<path d="M${pt2(fA(pAT[8],zPB+0.1))}L${pt2(fA(pAT[8],H0-0.1))}" stroke="${cm(s2X,'#000000',.45)}" stroke-width="${sw}" fill="none"/>`
          +`<path d="M${pt2(fA(-0.12,zPB+0.35))}L${pt2(fA(-0.12,H0-0.4))}" stroke="${cm(s2X,'#ffffff',dk?.1:.26)}" stroke-width="${Math.max(.6,.32*sc).toFixed(2)}" fill="none" stroke-linecap="round"/>`;
        {const lp0=pR+0.35,lp1=uX-0.55,lv1=H0-3.4,lv0=Math.max(zPB+7,lv1-Math.min(6.5,H0*0.2));
          panS+=rq(fX,lp0,lv0,lp1,lv1,dk?'#a3abb3':'#e9ecef',`stroke="#8f969c" stroke-width="${sw}" stroke-opacity=".6"`);
          let tl='';for(let k=0;k<4;k++){const v=lv1-1-k*1.15;if(v<lv0+0.6)break;tl+='M'+pt2(fX(lp0+0.45,v))+'L'+pt2(fX(lp1-0.45-(k%2)*0.9,v))}
          {const w1=lv0-0.9,w0=Math.max(zPB+2,w1-3.4);if(w1-w0>1.6){panS+=rq(fX,lp0+0.15,w0,lp1-0.2,w1,dk?'#c9cbc7':'#f7f7f4',`stroke="#9aa0a6" stroke-width="${sw}" stroke-opacity=".5"`)+rq(fX,lp0+0.15,w1-0.7,lp1-0.2,w1,'#e3a21a');
            tl+='M'+pt2(fX(lp0+0.5,w1-1.4))+'L'+pt2(fX(lp1-0.6,w1-1.4))+'M'+pt2(fX(lp0+0.5,w1-2.3))+'L'+pt2(fX(lp1-1.3,w1-2.3))}}
          panS+=`<path d="${tl}" stroke="${dk?'#6c737a':'#a2a8ae'}" stroke-width="${lw}" fill="none"/>`}
        panS+=dot(fX(uX-0.4,H0-1.8),s2X)+dot(fX(uX-0.4,zPB+1.1),s2X);
        // off: the opening's edge, the cabinet's cut edge beside it, and the panel over it for the moment it comes away (svg.anipan /
        //      anipanin), out off the corner; on: the panel, a part of its own to tap (it takes itself off and picks the contactor)
        if(pOff)unit+=`<path d="${pts(panP)}" fill="none" stroke="${cm(sX,'#000000',.45)}" stroke-width="${Math.max(.8,.2*sc).toFixed(2)}" stroke-linejoin="round"/>`+qd([x1-0.3,y0+uX,z0+zPB],[x1,y0+uX,z0+zPB],[x1,y0+uX,z0+H0],[x1-0.3,y0+uX,z0+H0],cm(sY,'#ffffff',.06))
          +`<g class="opanov" style="--px:${f(7.3*sc)}px;--py:${f(-0.8*sc)}px" aria-hidden="true">${panS}</g>`;
        else unit+=`<g class="og${on&&lit('ounit')?' on':''}" data-os="@panel" data-ou="${i}" tabindex="0" role="button" aria-label="Service panel: take it off to see the controls">${panS}</g>`}
      // a badge up front on the grille (v159, after the user's picture): plain blue, its corners rounded, no name on it (a wire grille has none)
      // (v164) on a Lennox, its oval badge as on the user's photos: white, a red ring round it, the name in red italic capitals
      const obb=wire?'':brandBadge(fY,W0/2,vt-3.3,outBrand(e.u),1);// (v164) the maker's own badge, high on the front
      if(obb)unit+=obb;
      else if(!wire){const bw=Math.min(8,W0*0.27),bh=2.3,bv=vt-3.1,uc=W0/2,br=0.6,bq=[],bc2=dk?'#3d74bb':'#2f6cb3';
        [[uc+bw/2-br,bv-bh/2+br,-Math.PI/2],[uc+bw/2-br,bv+bh/2-br,0],[uc-bw/2+br,bv+bh/2-br,Math.PI/2],[uc-bw/2+br,bv-bh/2+br,Math.PI]].forEach(([a,b2,t0])=>{for(let k=0;k<=4;k++){const t=t0+k/4*Math.PI/2;bq.push(fY(a+br*Math.cos(t),b2+br*Math.sin(t)))}});
        unit+=`<path class="obadge" d="${pts(bq)}" fill="${bc2}" stroke="${cm(bc2,'#ffffff',dk?.3:.6)}" stroke-width="${Math.max(.5,.13*sc).toFixed(2)}" stroke-linejoin="round"/>`
          +`<path d="M${pt2(fY(uc-bw/2+br,bv+bh/2-0.34))}L${pt2(fY(uc+bw/2-br,bv+bh/2-0.34))}" stroke="#ffffff" stroke-opacity="${dk?.22:.38}" stroke-width="${Math.max(.4,.1*sc).toFixed(2)}" stroke-linecap="round"/>`}
      if(uq.includes('rust'))unit+=rq(fY,1,bH-0.6,W0*0.5,bH+2.4,dk?'#7a4a2a':'#9b5a2c','fill-opacity=".55"')+rq(fX,W0*0.5,bH-0.6,W0-1,bH+2,dk?'#7a4a2a':'#9b5a2c','fill-opacity=".55"');
      // the top: a touch proud of the cabinet, its corners rounded off, a bead round its edge; (v159) a round collar standing up round the fan
      //      opening, and on it the wire guard, rising only a little to the crown (older: domed up off the top), its
      //      eight spokes running down over the rings and four of them bolted to the top, the motor's plate at the crown; the blades show through
      unit+='<g class="otop">'+rbox(x0-0.6,y0-0.6,z1,W0+1.2,W0+1.2,1.4,2.4,tc,{cX:cm(tc,'#000000',.15),top:cm(tc,'#ffffff',.06)})+'</g>';let fanS='',airS='';
      {const zt=z1+1.42,cH=1.1,zc=zt+cH,cx=x0+W0/2,cy=y0+W0/2,R=W0*0.43,R0=R-0.7,Rc=R+0.8,rp=R*0.2,Hd=R*0.17,hz=r=>zc+Hd*(1-(r/R)*(r/R)),
          ring=(r0,z=zt,n=64)=>{const q=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2;q.push(P(cx+r0*Math.cos(t),cy+r0*Math.sin(t),z))}return q},
          rr=(xa,ya,xb,yb,r,z)=>{const q=[];[[xb-r,yb-r,0],[xa+r,yb-r,Math.PI/2],[xa+r,ya+r,Math.PI],[xb-r,ya+r,1.5*Math.PI]].forEach(([a,b2,t0])=>{for(let k=0;k<=6;k++){const t=t0+k/6*Math.PI/2;q.push(P(a+r*Math.cos(t),b2+r*Math.sin(t),z))}});return q},
          gcol=dk?'#3a3e43':'#26292d',gw=Math.max(0.45,0.1*sc);// (v164) the guard is black-coated wire, as on the user's photos
        unit+=`<path d="${pts(rr(x0+0.25,y0+0.25,x1-0.25,y1-0.25,1.7,zt))}" fill="none" stroke="${cm(tc,'#ffffff',dk?.1:.22)}" stroke-width="${Math.max(.5,.14*sc).toFixed(2)}"/>`
          +`<path d="${pts(rr(x0+0.45,y0+0.45,x1-0.45,y1-0.45,1.5,zt))}" fill="none" stroke="${cm(tc,'#000000',.22)}" stroke-width="${sw}"/>`;
        // the opening the fan sits in, and (v159) the round collar standing up round it: its outside on the side toward you, turning from the
        //      light into the shade; its rim; the inside of its far side; and down in it, the dark (the blade, the motor and the guard over
        //      them are the fan's own part, ofan, below: seen through the collar's rim and the opening under it, ofd and ofc)
        {const arc2=(r0,z,t0,t1,n=24)=>{const q=[];for(let k=0;k<=n;k++){const t=t0+(t1-t0)*k/n;q.push(P(cx+r0*Math.cos(t),cy+r0*Math.sin(t),z))}return q},tA=-Math.PI/4,tB=Math.PI*0.75,nS2=14;
          let cw='';for(let k=0;k<nS2;k++){const t0=tA+(tB-tA)*k/nS2,t1=tA+(tB-tA)*(k+1)/nS2,c2=cm(tc,'#000000',(dk?0.1:0.05)+0.17*(1-(k+0.5)/nS2));cw+=`<path d="${pts(arc2(Rc,zt,t0,t1,2).concat(arc2(Rc,zc,t1,t0,2)))}" fill="${c2}" stroke="${c2}" stroke-width=".4"/>`}
          unit+=`<g class="ocollar">${cw}<path d="M${arc2(Rc,zt,tA,tB).map(pt2).join('L')}" fill="none" ${seam(tc)}/>`
            +`<path fill-rule="evenodd" d="${pts(ring(Rc,zc,72))}${pts(ring(R0,zc,72))}" fill="${cm(tc,'#ffffff',dk?.05:.12)}" stroke="${cm(tc,'#000000',.28)}" stroke-width="${sw}"/>`
            +`<path d="${pts(ring(R0,zc))}" fill="${cm(tc,'#000000',dk?.62:.5)}"/>`
            +`<clipPath id="ofd${i}"><path d="${pts(ring(R0,zc))}"/></clipPath><clipPath id="ofc${i}"><path d="${pts(ring(R0))}"/></clipPath>`
            +`<g clip-path="url(#ofd${i})"><path d="${pts(ring(R0))}" fill="${dk?'#08090a':'#141619'}"/></g></g>`}
        // ---- the condenser fan (ofan), the way they're built: the motor hangs from the guard's crown, shaft down, the blade on the shaft just
        //      under the top, in the opening; its wires run in a loom along a spoke to the rim and down inside to the controls. It pulls outdoor
        //      air in through the coil on every side and throws it out the top, and that air carries off the heat the refrigerant brought out
        //      of the house. While the system runs (Run the air, presenting) or while it's the part picked, the blade turns and the air shows
        //      (CSS: .bout.run, svg.fanpick); what's wrong with it shows in how it turns: not at all, humming in place, slow
        {const fq=qs('ofan'),stop=fq.includes('stop'),hum=!stop&&(fq.includes('hum')||fq.includes('cap')),slow=!stop&&!hum&&fq.includes('slow'),spin=stop?'none':hum?'hum':slow?'slow':'ok';
          const rm=Math.max(2.3,R*0.21),zmT=hz(rp)-0.3,Lm=Math.min(4.6,Math.max(3.8,R*0.32)),zmB=zmT-Lm,zb=Math.min(zt-2.4,zmB-1.65),bc=dk?'#2a2f35':'#3b4148',bE=cm(bc,'#000000',.45),bHi=cm(bc,'#ffffff',dk?.24:.4),nw=v=>v.toFixed(2);
          // the blade: drawn flat in its own plane and set into the drawing by one matrix, so it turns the way a real one does (a turn in its
          //      plane, not on the screen); (v159) three broad swept blades, dark, riveted to a spider on its light hub (a ring the size of the
          //      whole blade, drawn as nothing, keeps it turning about the hub: CSS turns it about the middle of its box)
          const M=P(cx,cy,zb),mx=`matrix(${(0.866*sc).toFixed(4)} ${(0.5*sc).toFixed(4)} ${(-0.866*sc).toFixed(4)} ${(0.5*sc).toFixed(4)} ${f(M[0])} ${f(M[1])})`;
          const BL=[[0.2,0.24],[0.45,0.03],[0.72,-0.05],[0.9,0.03],[0.985,0.27],[0.975,0.66],[0.9,0.93],[0.72,1.02],[0.47,0.9],[0.23,0.66]],pq2=(a0,list)=>list.map(([r,da])=>[R0*r*Math.cos(a0+da),R0*r*Math.sin(a0+da)]);
          let bl=`<circle r="${nw(R0)}" fill="none"/>`;for(let k=0;k<3;k++){const a0=k*2*Math.PI/3+0.25,q=pq2(a0,BL),bent=fq.includes('blade')&&k===1,le=pq2(a0,BL.slice(0,5));
            const fb=bent?cm(bc,'#8a5426',.5):bc,te=pq2(a0,BL.slice(5)),mid=le.map((p,j)=>{const t2=te[te.length-1-j]||te[0];return [(p[0]+t2[0])/2,(p[1]+t2[1])/2]});mid[mid.length-1]=le[le.length-1];
            bl+=`<path class="obl" d="M${q.map(p=>nw(p[0])+' '+nw(p[1])).join('L')}Z" fill="${fb}" stroke="${bE}" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`
              +`<path d="M${mid.concat(te).map(p=>nw(p[0])+' '+nw(p[1])).join('L')}Z" fill="${cm(fb,'#000000',dk?.22:.18)}"/>`
              +`<path d="M${le.map(p=>nw(p[0])+' '+nw(p[1])).join('L')}" fill="none" stroke="${bHi}" stroke-width="${Math.max(1,0.16*sc).toFixed(2)}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
            if(bent){const c1=pq2(a0,[[0.62,0.18],[0.74,0.3],[0.7,0.38],[0.84,0.5]]);bl+=`<path d="M${c1.map(p=>nw(p[0])+' '+nw(p[1])).join('L')}" fill="none" stroke="${C.bad}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`}}
          for(let k=0;k<3;k++){const a0=k*2*Math.PI/3+0.25+0.45,r0=R0*0.26,p=[r0*Math.cos(a0),r0*Math.sin(a0)];bl+=`<circle cx="${nw(p[0])}" cy="${nw(p[1])}" r="${nw(0.34)}" fill="${bHi}"/>`}// rivets
          bl+=`<circle class="ohub" r="${nw(R0*0.2)}" fill="${dk?'#9aa1a8':'#dde0e3'}" stroke="${bE}" stroke-width="1" vector-effect="non-scaling-stroke"/><circle r="${nw(R0*0.075)}" fill="${dk?'#6c737a':'#a9afb5'}"/>`;
          // through the opening: the blade (and the blur of it turning), the hub and the shaft up into the motor
          fanS+=`<g clip-path="url(#ofd${i})"><g clip-path="url(#ofc${i})"><g transform="${mx}"><circle class="ofblur${spin==='ok'||spin==='slow'?' on':''}" r="${nw(R0*0.985)}" fill="${bc}"/><g class="ofspin ${spin}">${bl}</g></g>`
            +isoCyl([cx,cy,zb-0.45],[cx,cy,zb+0.9],1.05,'galv')+isoCyl([cx,cy,zb+0.85],[cx,cy,zmB-0.5],0.3,'galv',{noFace:1})+'</g></g>';
          // the motor: its aluminum end bell at the bottom, the black shell, the nameplate band round it; its top end under the crown
          fanS+=isoCyl([cx,cy,zmB-0.55],[cx,cy,zmB+0.12],rm*0.84,'galv',{noFace:1})+isoCyl([cx,cy,zmB],[cx,cy,zmT],rm,'motor');
          {const za=zmB+Lm*0.34,zb2=zmB+Lm*0.66,arc=(z,t0,t1,n=8)=>{const q=[];for(let k=0;k<=n;k++){const t=t0+(t1-t0)*k/n;q.push(P(cx+rm*1.01*Math.cos(t),cy+rm*1.01*Math.sin(t),z))}return q},t0=Math.PI/4-0.75,t1=Math.PI/4+0.55;
            let t='';for(let k=1;k<=3;k++){const z=za+(zb2-za)*(k/4.2),q=arc(z,t0+0.18,t1-0.15-(k===3?0.3:0),5);t+='M'+q.map(pt2).join('L')}
            fanS+=`<path d="${pts(arc(za,t0,t1).concat(arc(zb2,t1,t0)))}" fill="${dk?'#c9ccc8':'#eef0ec'}" stroke="#7d848b" stroke-width="${sw}"/><path d="${t}" stroke="#5f666d" stroke-width="${Math.max(.35,.08*sc).toFixed(2)}" fill="none"/>`}// its nameplate
          // its wires, in a loom along a spoke to the rim and down inside to the controls (burnt brown, if they've cooked or rubbed through)
          {const tw=Math.atan2(y0-cy,x1-cx),wc=Math.cos(tw),wn=Math.sin(tw),wp=[[cx+rm*wc,cy+rm*wn,zmT-1.3],[cx+(rm+1.1)*wc,cy+(rm+1.1)*wn,zmT-1.05]],burnt=fq.includes('wires');
            for(let k=1;k<=5;k++){const r=rm+1.1+(R0-0.7-rm-1.1)*k/5;wp.push([cx+r*wc,cy+r*wn,Math.max(zt+0.3,hz(r)-0.55)])}
            wp.push([cx+(R0-0.35)*wc,cy+(R0-0.35)*wn,zt-1.3]);
            fanS+=isoHose(wp,0.24,burnt?['#1d130c','#6e4a2c','#4b321f','#a3703f']:['#0b0c0d','#41464c','#25282c','#737a82'],{bend:1.1,ew:0.06});
            if(burnt){const q=wp[3],c=P(...q);fanS+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(1.6,0.55*sc))}" fill="#1a0f08"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(2.8,0.95*sc))}" fill="none" stroke="${C.bad}" stroke-width="1.4"/>`}}
          // the guard over it all (see-through while the fan is the part picked): its rings rising a little from the collar's rim to the
          //      crown, the spokes over them, four
          //      bolted down at the rim
          {const gs=oSty(e.u),nsp=gs.spk||8,nr=Math.max(12,Math.round((R-rp)/0.6));let g='',spk='',tb='';
            if(gs.guard==='bars'){for(let y=-R+0.3;y<R;y+=0.55){const w=Math.sqrt(Math.max(0,R*R-y*y)),q=[];for(let k=0;k<=8;k++){const x=-w+2*w*k/8;q.push(P(cx+x,cy+y,hz(Math.min(R,Math.hypot(x,y)))))}g+='M'+q.map(pt2).join('L')}}// (Amana) straight bars across the opening
            else for(let k=1;k<=nr;k++){const r=rp+(R-rp)*k/nr;g+=pts(ring(r,hz(r)))}
            for(let j=0;j<nsp;j++){const t=j*2*Math.PI/nsp+Math.PI/nsp,c=Math.cos(t),sn=Math.sin(t),q=[];for(let k=0;k<=8;k++){const r=rp+(R-rp)*k/8;q.push(P(cx+r*c,cy+r*sn,hz(r)))}
              if(j%2===0){q.push(P(cx+(R+0.55)*c,cy+(R+0.55)*sn,zc));const b3=P(cx+(R+0.42)*c,cy+(R+0.42)*sn,zc);tb+=`<circle cx="${f(b3[0])}" cy="${f(b3[1])}" r="${f(Math.max(.8,.32*sc))}" fill="${cm(gcol,'#000000',.25)}" stroke="${cm(gcol,'#000000',.45)}" stroke-width="${sw}"/>`}
              spk+='M'+q.map(pt2).join('L')}
            fanS+=`<g class="ofguard"><path d="${g}" fill="none" stroke="${gcol}" stroke-width="${gw.toFixed(2)}"/><path d="${spk}" fill="none" stroke="${gcol}" stroke-width="${(gw*1.7).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/>${tb}</g>`}
          // the plate at the crown the motor bolts to, a ring stamped in it and its four bolts
          {const zc=hz(rp);const cpC=cm(tc,'#000000',.12);fanS+=`<path d="${pts(ring(rp,zc))}" fill="${cpC}" stroke="${cm(cpC,'#000000',.35)}" stroke-width="${sw}"/><path d="${pts(ring(rp*0.55,zc))}" fill="none" stroke="${cm(cpC,'#000000',.22)}" stroke-width="${sw}" stroke-dasharray="${f(.5*sc)} ${f(.35*sc)}"/>`;
            for(let k=0;k<4;k++){const t=k*Math.PI/2+Math.PI/4,b3=P(cx+rp*0.72*Math.cos(t),cy+rp*0.72*Math.sin(t),zc);fanS+=`<circle cx="${f(b3[0])}" cy="${f(b3[1])}" r="${f(Math.max(.7,.28*sc))}" fill="${cm(gcol,'#000000',.4)}"/>`}}
          // worn bearings: it rattles
          if(fq.includes('noise')){const c=P(cx+rp*1.1,cy-rp*1.1,hz(rp)+1);let d='';for(let k=0;k<3;k++){const r=(1.1+k*0.9)*sc;d+=`M${f(c[0]+r*0.5)} ${f(c[1]-r*0.85)}A${f(r)} ${f(r)} 0 0 1 ${f(c[0]+r*0.5)} ${f(c[1]+r*0.85)}`}
            fanS+=`<path d="${d}" fill="none" stroke="${C.warn}" stroke-width="${Math.max(1.2,.2*sc).toFixed(2)}" stroke-linecap="round"/>`}
          // ---- the air it moves (not a part: nothing to tap, and the tags don't make room for it): outdoor air in through the coil on the two
          //      sides you see, hot air up out the top; with the blade stopped or humming, no air, and the heat piles up over the unit
          if(on){const moving=spin==='ok'||spin==='slow',dirty=uq.includes('dirty'),cIn=dk?'#7cc0ea':'#3d8fc4',cOut=dk?'#ff9a6a':'#e2632f',aw2=Math.max(1.4,0.34*sc),hd=Math.max(4,1.1*sc);
            const arrow=(pp,col,cls,wd)=>{const q=pp.map(p=>P(...p)),n=q.length,a2=q[n-1],a1=q[n-2],ang=Math.atan2(a2[1]-a1[1],a2[0]-a1[0]),h1=[a2[0]-hd*Math.cos(ang-0.45),a2[1]-hd*Math.sin(ang-0.45)],h2=[a2[0]-hd*Math.cos(ang+0.45),a2[1]-hd*Math.sin(ang+0.45)];
              return `<path class="${cls}" d="M${q.map(pt2).join('L')}" stroke="${col}" stroke-width="${wd.toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${pt2(h1)}L${pt2(a2)}L${pt2(h2)}" stroke="${col}" stroke-width="${wd.toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`};
            let a3='';
            if(moving){const wIn=aw2*(dirty?0.6:1),zs=[z0+H0*0.42,z0+H0*0.7];
              for(const zz of zs){for(const u of [W0*0.3,W0*0.7])a3+=arrow([[x0+u,y1+9,zz],[x0+u,y1+1.4,zz]],cIn,'fl',wIn);
                for(const u of [uX+(W0-uX)*0.3,uX+(W0-uX)*0.72])a3+=arrow([[x1+9,y0+u,zz],[x1+1.4,y0+u,zz]],cIn,'fl',wIn)}
              const rr2=R*0.62,ns=slow?2:4;for(let k=0;k<ns;k++){const t=slow?k*Math.PI:k*Math.PI/2,r0=rr2,b3=[cx+r0*Math.cos(t),cy+r0*Math.sin(t)],z3=hz(r0)+0.8,fl=1.18;
                a3+=arrow([[b3[0],b3[1],z3],[cx+(b3[0]-cx)*fl,cy+(b3[1]-cy)*fl,z3+(slow?7:11)]],cOut,'fl up',aw2*(slow?0.75:1.1))}}
            else{// no air moving: heat shimmering up off the top
              let d='';for(let k=0;k<4;k++){const t=k*Math.PI/2,b3=P(cx+R*0.6*Math.cos(t),cy+R*0.6*Math.sin(t),hz(R*0.6)+1);let s2=`M${pt2(b3)}`;for(let j=1;j<=24;j++)s2+=`L${f(b3[0]+Math.sin(j*Math.PI/6+k)*0.55*sc)} ${f(b3[1]-j*0.42*sc)}`;d+=s2}
              a3+=`<path class="fl heat" d="${d}" stroke="${C.bad}" stroke-width="${Math.max(1.2,.24*sc).toFixed(2)}" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>`}
            if(sel==='ofan'||o.whole&&!narrow){const fz=Math.max(11,Math.min(15,0.85*sc)),lab=(p,t2,col,cl='')=>{const w=txtW(t2,fz,750),x=Math.max(w/2+8,Math.min(W-w/2-8,p[0]));obst.push([x-w/2-4,p[1]-fz,w+8,fz*1.35]);return `<text x="${f(x)}" y="${f(p[1])}" text-anchor="middle" class="oflab${cl}" font-size="${f(fz)}" fill="${col}">${t2}</text>`};
              // over the hot air's arrows; over the tails of the outdoor air's top arrows on the front (the drawer or the screen's edge can take what's under them)
              const tA=P(cx,cy,hz(R*0.62)+0.8+(moving?(slow?7:11):9)+1.2),tB=P(x0+W0*0.3,y1+9,z0+H0*0.7);
              a3+=moving?lab([tA[0],tA[1]-fz*0.6],'hot air out: your house’s heat',cOut,' ohot')+lab([tB[0],tB[1]-fz*0.9],'outdoor air in through the coil',cIn):lab([tA[0],tA[1]-fz*0.6],'no air moving: the heat stays in',C.bad)}
            airS=`<g class="ofair${moving?'':' still'}" aria-hidden="true">${a3}</g>`}
          if(on){const wh=!!o.whole&&(st('ofan')==='ok'||!!o.whole.cs);tag(i,'ofan',[cx,cy,hz(0)+0.4],'fan motor'+(wh?' · '+o.whole.ts.fan:''),'r',wh&&(o.whole.hf??o.whole.hurt)?'attn':st('ofan'),wh&&(o.whole.hf??o.whole.hurt))}}}
      // the disconnect wrongly on the unit's own access panel
      //      (drawn after the whip: it hangs over the whip's top end and the back of its connector)
      let discOn='';if(qs('odisc').includes('panel')&&st('odisc')!=='missing'&&!pOff){discOn=grp(i,'odisc',rbox(x1,y0+uX-6.4,z0+zPB+1,3.4,6.4,10.6,0.8,dk?'#8d949b':'#d4d8dc'));if(on)tag(i,'odisc',[x1+3.4,y0+uX-4.6,z0+zPB+8],show?'power switch':'disconnect','r',st('odisc'))}
      // ---- the service valves on the flat panel across the cut corner by the wall, their ports' caps (locking, plain, or none)
      {const cs=st('ocaps'),cq2=qs('ocaps'),capC=cs==='missing'?null:cq2.includes('plain')?'#b8923a':'#c8352b';let v='';
        // each valve as they're made: a forged brass body out of the cabinet, its stem under a hex cap on top, and its service port pointing
        // out with the cap on it (a locking one in red, a plain brass one, or none and the port open)
        // the flat panel across the cut corner: q along it from the side's end toward the back, out square from it; ports point along it
        const ct=Math.min(...outSvc(W0))-0.6,cb=ct*0.45,LD=Math.hypot(ct,cb),dX=-cb/LD,dY=-ct/LD,nX=ct/LD,nY=-cb/LD;
        const on3=(q,o,h)=>[x1+dX*q+nX*o,y0+ct+dY*q+nY*o,h],ax=(A,d,s2=0,h=0)=>[A[0]+nX*d-dX*s2,A[1]+nY*d-dY*s2,A[2]+h];
        // each port points out into open space where a gauge hose goes on: the liquid valve's toward the panel's front end, the suction
        //      valve's the other way, toward the back (dir +1 / -1), never at the other valve
        const valve=(O,k,two,dir)=>{const r0=0.62*k;let t=isoCyl(ax(O,-0.3),ax(O,1.7*k),r0,'brass',{noFace:0})+isoCyl(ax(O,0.85*k,0,r0*0.7),ax(O,0.85*k,0,r0+0.95*k),0.4*k,'brass',{hex:1});
          const p0=r0*0.8,p1=p0+0.9*k,pz=-0.05,none=!capC||(two&&cq2.includes('one'));t+=isoCyl(ax(O,1.15*k,dir*(p0-0.4),pz),ax(O,1.15*k,dir*p1,pz),0.2*k,'brass');
          if(none){const c=P(...ax(O,1.15*k,dir*p1,pz));t+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(1.3,0.24*k*sc))}" fill="#111"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(2.6,0.75*k*sc))}" fill="none" stroke="${C.bad}" stroke-width="1.4"/>`}
          else t+=isoCyl(ax(O,1.15*k,dir*(p1-0.1),pz),ax(O,1.15*k,dir*(p1+0.75*k),pz),0.34*k,capC==='#c8352b'?'capR':'brass');return t};
        const sO=on3(LD*0.58,0,z0+6.2),lO=on3(LD*0.3,0,z0+4.8),sE=ax(sO,4.3),lE=ax(lO,1.7*1.05+0.7),sMiss=st('olins')==='missing';
        v+=valve(sO,1.4,false,-1)+valve(lO,1.05,true,1);
        // the lines off the valves, over to the wall
        const runU=outRun(e.u),zX=z0+13,yW=runU==='wall'?4.2:1.9,lq=qs('olins'),fPal=lq.includes('sun')?['#3b352d','#8a7e6c','#6e6352','#b3a690']:r.cov==='wrap'?['#22262a','#8d9399','#6e747a','#c8cdd1']:PAL.foam;
        front+=grp(i,'ocaps',v);v='';
        v+=isoHose([ax(sO,2.2),ax(sO,3.5)],0.44,PAL.copper,{ew:0.08})+isoHose([ax(sO,sMiss?2.2:3.3),sE,[e.lX,sE[1],z0+6.2],[e.lX,yW,z0+6.2]].concat(runU==='wall'?[[e.lX,yW,zX],[e.lX,0.2,zX]]:[]),sMiss?0.44:1,sMiss?PAL.copper:fPal,{bend:2.4,ew:0.12})
          +isoHose([ax(lO,1.7),lE,[e.lX+2.4,lE[1],z0+4.8],[e.lX+2.4,yW,z0+4.8]].concat(runU==='wall'?[[e.lX+2.4,yW,zX-0.4],[e.lX+2.4,0.2,zX-0.4]]:[]),0.28,PAL.copper,{bend:1.2,ew:0.07});
        // torn or taped insulation on the run along the pad
        {const yA=yW+0.25*(sE[1]-yW),yB=yW+0.6*(sE[1]-yW);if(!sMiss&&lq.includes('torn'))v+=isoHose([[e.lX,yB,z0+6.2],[e.lX,yB-3,z0+6.2]],0.44,PAL.copper,{ew:0.08});
          if(!sMiss&&lq.includes('tape'))[yA,yB].forEach(yy=>{v+=isoHose([[e.lX,yy,z0+6.2],[e.lX,yy-1.1,z0+6.2]],1.08,['#8d8d8d','#f4f4f2','#dddddd','#ffffff'],{ew:0.06})})}
        front+=grp(i,'olins',v);if(on)tag(i,'olins',[e.lX,(sE[1]+yW)/2,z0+7.4],show?'refrigerant lines':st('olins')==='ok'?'line set':'line insulation','r',st('olins'));v='';
        // the others' filter drier (v134), brazed into the liquid line outside on its run along the pad (or a ghost where it belongs)
        if(!IG.dIn&&inHas('odry')){const d0=IG.dryOut,hl=2.1,dq=qs('odry'),miss=st('odry')==='missing';let c2='';
          if(miss)c2+=ghost(d0[0]-1,d0[1]-hl,d0[2]-1,2,hl*2,2,C.bad);
          else{c2+=drierS(d0,'y',hl);
            if(dq.includes('restrict')){let fr='';for(let k=0;k<24;k++){const yy=d0[1]-hl*((k*0.37)%1),t=k*2.4,p=P(d0[0]+0.98*Math.cos(t),yy,d0[2]+0.98*Math.sin(t)+0.05);fr+=`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(.5,.09*sc))}"/>`}
              c2+=isoCyl([d0[0],d0[1]-hl-0.55,d0[2]],[d0[0],d0[1],d0[2]],1.04,'copper',{tint:'#eef6ff',op:0.55})+`<g fill="#ffffff">${fr}</g>`;
              for(let k=0;k<3;k++){const p=P(d0[0],d0[1]-hl*0.3-k*0.7,d0[2]-1.3-k*0.15);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(Math.max(.8,.12*sc))}" ry="${f(Math.max(1.1,.17*sc))}" fill="${C.water}"/>`}}
            if(dq.includes('rust'))[[0.8,0.3],[-0.6,-0.2],[-1.3,0.25]].forEach(([dy,dz])=>{const p=P(d0[0]+0.92,d0[1]+dy,d0[2]+dz);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(0.42*sc)}" ry="${f(0.3*sc)}" fill="#8b4a1c" fill-opacity=".75"/>`});
            if(dq.includes('leak')){const p=P(d0[0],d0[1]+hl+0.2,d0[2]-0.2),p2=P(d0[0]+0.3,d0[1]+hl+0.2,0.05);c2+=`<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(0.55*sc)}" ry="${f(0.42*sc)}" fill="#1a1208" fill-opacity=".6"/><ellipse cx="${f(p2[0])}" cy="${f(p2[1])}" rx="${f(0.9*sc)}" ry="${f(0.36*sc)}" fill="#1a1208" fill-opacity=".4"/>`}
            if(dq.length){const c=P(...d0);c2+=`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(Math.max(4,1.9*sc))}" fill="none" stroke="${C.bad}" stroke-width="1.5"/>`}}
          front+=grp(i,'odry',c2);if(on&&!o.demo&&(sel==='odry'||(!sel&&st('odry')!=='ok')))tag(i,'odry',[d0[0],d0[1],d0[2]+1.1],'filter drier','r',st('odry'))}
        // the furnace's 18/3 (the thermostat wire): out of the wall with the lines (or down out of their cover), along them to the unit,
        //      its slack coiled like a spring (v140, from the user's sketch: wound round a screwdriver and let out) standing against the unit's
        //      side just past the service valves, tight turns up from the bottom, a loose turn at the top, then straight up through its own
        //      grommeted hole in the bottom of the control box (the service panel's bottom lip) at the far end from the whip, to come up through
        //      the shelf there. Each turn's far half (against the cabinet) drawn first, its near half over it
        {const J3=['#3a2a20','#9e7c66','#76594a','#d8bfae'],cr=0.56,cX=x1+cr+0.14,cY=y0+9.15,zBot=z0+4.3,nT=9,pitch=0.9,zTop=zBot+nT*pitch,xT=e.lX+3.5,zT=z0+3.9,zL=z0+zPB;
          const lead=runU==='wall'?[[xT,0.2,zX-1.5],[xT,yW,zX-1.5],[xT,yW,zT]]:[[xT,1.9,z0+10.4],[xT,1.9,zT]];
          lead.push([xT,lE[1]-1.2,zT],[x1+2.6,y0+7.2,zT],[cX+cr*0.9,cY-0.9,zBot-0.4]);
          // the turns, bottom up: tight, the top one let out wider
          const N=nT*28,hp=k=>{const th=k/28*2*Math.PI,r=k>N-28?cr*(1+0.8*(k-(N-28))/28):cr;return [cX+r*Math.cos(th),cY+r*Math.sin(th),zBot+pitch*k/28]},near=k=>{const th=k/28*2*Math.PI;return Math.cos(th)+Math.sin(th)>0};
          const back=[],front2=[];let run=[hp(0)],nr=near(0);for(let k=1;k<=N;k++){const p=hp(k),n2=near(k);run.push(p);if(n2!==nr||k===N){(nr?front2:back).push(run);run=[p];nr=n2}}
          // off the top and straight up into its own hole in the bottom lip (the shelf's edge under the service panel) at the far end from the
          //      whip: a black snap bushing in the hole, its collar hanging under the lip like the whip's connector (its top behind it: owc)
          const gH=[x1-0.45,y0+7.5],tT=hp(N),over=[tT,[tT[0]-0.3,tT[1]-0.85,zTop+0.4],[x1+0.35,y0+7.85,zL-1.6],[gH[0]+0.04,gH[1]+0.06,zL-1.25],[gH[0],gH[1],zL-1.0]],into=[[gH[0],gH[1],zL-1.05],[gH[0],gH[1],zL+0.3]];
          let w3=back.map(a=>isoHose(a,0.15,J3,{bend:0.3,ew:0.035})).join('');
          w3+=isoHose(lead.concat([hp(0)]),0.16,J3,{bend:0.5,ew:0.04})+front2.map(a=>isoHose(a,0.15,J3,{bend:0.3,ew:0.035})).join('')+isoHose(over,0.15,J3,{bend:0.45,ew:0.035})
            +`<g clip-path="url(#owc${i})">${isoHose(into,0.15,J3,{bend:0.45,ew:0.035})+isoCyl([gH[0],gH[1],zL-0.98],[gH[0],gH[1],zL-0.5],0.27,'black')+isoCyl([gH[0],gH[1],zL-0.52],[gH[0],gH[1],zL-0.36],0.38,'black')+isoCyl([gH[0],gH[1],zL-0.37],[gH[0],gH[1],zL+0.02],0.3,'black',{noFace:1})}</g>`;
          const og=grp(i,'owir',w3);// (drawn over everything else outside the unit, w24: it stands in front of the valves' side)
          w24=pOff?og.replace(/ tabindex="0" role="button" aria-label="[^"]*"/,' aria-hidden="true"'):og}// one Wiring to tab to: with the panel off it's the box's
        if(on)tag(i,'ocaps',ax(sO,1.2,0,4.6),show?'tamper-proof caps':'locking caps','r',cs)}
      // ---- the whip from the disconnect into the unit (pulled out, cracked, or bare wires): gray liquid-tight out of the disconnect's bottom,
      //      a loop over the line set to the corner by the wall, and straight up into its connector in the bottom of the control box, under
      //      the service panel. The connector hangs from the box: its sealing nut on the conduit and its neck show under the panel's edge,
      //      its top (the locknut, up inside the corner) is behind the panel, so the panel's side is kept in front of it (owc: all but that)
      {const wq=qs('owhip'),ws=st('owhip'),dM=!e.dmo&&st('odisc')==='missing',onU=qs('odisc').includes('panel'),zA=dM?30:39.1,xs=dM?e.dX-6.4:e.dX+1.6,yW=dM?1.3:1.9;let b='';
        const LT=['#3a4046','#9ba2a9','#7b8289','#d9dde1'],zc=z0+zPB,[xC,yC]=IG.whXY,end=[xC,yC,zc-2.25],e1=[xC,yC,zc-3.7],c2=[x1+5,y0+4,z0+7.4],dU=y0+uX-3.2;
        const bz=(a,c1,c2,d,n=18)=>{const q=[];for(let k=1;k<=n;k++){const t=k/n,m=1-t;q.push([0,1,2].map(j=>m*m*m*a[j]+3*m*m*t*c1[j]+3*m*t*t*c2[j]+t*t*t*d[j]))}return q};
        const s1=[xs,yW,zA-3],loop=(d,c2)=>[[xs,yW,zA],s1].concat(bz(s1,[xs-1.5,yW+2,z0+9.5],c2,d));
        // a disconnect on the unit's own panel: its whip drops in front of the panel and goes in under it to the same connector
        const path=onU?[[x1+1.7,dU,zc+1.05],[x1+2.2,dU,zc-3],[xC+1.5,yC+0.7,zc-3.9],e1,end]:loop(e1,c2).concat([end]);e.whipP=path;e.whipEnd=[xC,yC,zc-1.2];
        const tagAt=onU?path[2]:path[path.length-5],out=wq.includes('out'),bare=!out&&wq.includes('bare'),WR=[['#111','#555'],['#b8261c','#e05a50'],['#2d7a3a','#5fb36b']];
        // pulled out: the conduit's end slipped down out of the sealing nut, hanging, the wires bare between it and the connector
        if(out){const Q=[xC+1.2,yC+0.2,zc-4.4],p2=onU?[path[0],path[1],Q]:loop(Q,c2);b+=isoHose(p2,0.5,LT,{bend:2,ew:0.12,spiral:1,spo:.16});
          WR.forEach(([c1,c2],k)=>{const d=(k-1)*0.18;b+=isoHose([[Q[0],Q[1]+d,Q[2]],[xC+0.45,yC+d*0.8,zc-3.3],[xC+d*0.4,yC+d*0.4,zc-2.15]],0.12,[c1,c2,c1,c2],{bend:0.9,ew:0.04})})}
        else if(bare)WR.forEach(([c1,c2],k)=>{const d=(k-1)*0.4,n=path.length;b+=isoHose(path.map((p,j)=>j?[p[0],p[1]+d*(j>=n-2?0.35:1),p[2]]:p),0.13,[c1,c2,c1,c2],{bend:2,ew:0.04})});
        else{b+=isoHose(path,0.5,LT,{bend:2,ew:0.12,spiral:1,spo:.16});if(wq.includes('crack')){const c=P(...tagAt);b+=`<path d="M${f(c[0]-3)} ${f(c[1]+6)}l3 -2l-1 4l3 -2" stroke="#f4f4f4" stroke-width="1.2" fill="none"/>`}}
        // the connector over the end of the conduit (or the wires), hanging from the shelf: the sealing nut, the neck, the locknut up against
        //      the shelf's underside; the shelf's edge and the panel (or what's inside, the panel off) are kept in front of its top (owc: all
        //      but them)
        {const pf=[panP,[fX(uX,zPB),...pAT.map(t=>fA(t,zPB)),...pAT.slice().reverse().map(t=>fA(t,zPB-0.34)),fX(uX,zPB-0.34)]].map(q=>'M'+q.map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z').join('');
          b+=`<clipPath id="owc${i}"><path clip-rule="evenodd" d="M-1e6 -1e6H1e6V1e6H-1e6Z${pf}"/></clipPath><g class="owcon" clip-path="url(#owc${i})">`
            +isoCyl([xC,yC,zc-2.4],[xC,yC,zc-1.55],0.76,'galv',{hex:1})+isoCyl([xC,yC,zc-1.6],[xC,yC,zc-0.3],0.6,'galv',{noFace:1})+isoCyl([xC,yC,zc-0.34],[xC,yC,zc],0.86,'galv',{hex:1,noFace:1})+'</g>'}
        front+=grp(i,'owhip',b)+discOn+(pOff&&qs('odisc').includes('panel')?'':(e.spdSvg||''));if(on)tag(i,'owhip',tagAt,show?'power cable':'whip','r',ws)}
      // tufts of grass over a unit sitting in the dirt
      if(r.pad==='ground'){let t='';for(let k=0;k<7;k++){const p=P(x0+k*W0/6,y1+0.4,0);t+=`<path d="M${f(p[0])} ${f(p[1])}l-1.5 -${f(1.6*sc)}M${f(p[0]+2)} ${f(p[1])}l1 -${f(1.3*sc)}" stroke="${C.plant}" stroke-width="1.3"/>`}front+=t}
      // ---- tie it together: the pad group, the unit group (the whole unit taps as the unit), what plugs into it
      const lvl=pq.includes('level')?(()=>{const c=P(e.x0+e.pl/2,e.g+e.pl/2,0);return ` transform="rotate(-2.4 ${f(c[0])} ${f(c[1])})"`})():'';
      const kq0=qs('ocon'),kc=kq0.includes('coil')||kq0.includes('open')?' class="kdead"':kq0.includes('ants')?' class="ksput"':kq0.includes('pit')?' class="klow"':'';
      // ---- (v159) presenting it as found, after a picture the user sent: the unit calls for attention. A glow behind it that pulses, red
      //      when something on it needs fixing now, amber when something needs fixing soon; strokes flaring off its top corners and zigzags
      //      at its sides (each over a light edge, so it shows on the brick); and, red, now and then it shudders (all CSS, held still with reduced motion). Nothing picked only, and never in
      //      Our Design, a demo or the whole unit's own story
      const alK=on&&show&&!sel&&!o.demo&&!o.whole&&!o.closing&&!(AppCore&&AppCore.scenario==='after')?outAlert(e.u):'';let alB='',alF='';
      if(alK){const col=alK==='bad'?C.bad:C.warn,pM2=P(x0+W0/2,y0+W0/2,z0+H0*0.52),pL=P(x0,y1,z1),pR=P(x1,y0,z1),wpx=Math.max(40,pR[0]-pL[0]),rG=wpx*0.95,g0=wpx*0.05,l0=wpx*0.085,sw2=f(Math.max(2,wpx*0.012));
        defs+=`<radialGradient id="oag${i}"><stop offset="0" stop-color="${col}" stop-opacity=".8"/><stop offset=".5" stop-color="${col}" stop-opacity=".58"/><stop offset=".78" stop-color="${col}" stop-opacity=".24"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
        alB=`<g class="oalert ${alK}" aria-hidden="true"><ellipse cx="${f(pM2[0])}" cy="${f(pM2[1])}" rx="${f(rG)}" ry="${f(rG*0.9)}" fill="url(#oag${i})"/></g>`;
        const flare=(p,a0)=>{let d='';[-0.45,0,0.45].forEach(da=>{const a=a0+da,c=Math.cos(a),s2=Math.sin(a),l=l0*(da?0.72:1);d+=`M${f(p[0]+c*g0)} ${f(p[1]+s2*g0)}L${f(p[0]+c*(g0+l))} ${f(p[1]+s2*(g0+l))}`});return d},
          zig=(p,dir)=>{const h=wpx*0.15,w=wpx*0.03;let d=`M${f(p[0]+dir*g0)} ${f(p[1]-h/2)}`;for(let k=1;k<=4;k++)d+=`L${f(p[0]+dir*(g0+(k%2?w:0)))} ${f(p[1]-h/2+h*k/4)}`;return d},
          hal=dk?'#14171a':'#ffffff',mk=d=>`<g><path d="${d}" stroke="${hal}" stroke-opacity=".85" stroke-width="${f(Math.max(2,wpx*0.012)*2.4)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${sw2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        alF=`<g class="oburst ${alK}" aria-hidden="true">${mk(flare(P(x0,y1,z1+1.2),-Math.PI*0.8))}${mk(flare(P(x1,y0,z1+1.2),-Math.PI*0.2))}${mk(zig(P(x0,y1,z0+H0*0.64),-1))}${mk(zig(P(x1,y0,z0+H0*0.84),1))}</g>`}
      // ---- (v160) the whole unit running as found: the compressor glowing as it heats (the gauges keep its glow to the clock), a ring as it
      //      trips, sparks at the contactor as it closes (pitted) or all the while it's in (chattering)
      let whFx='';
      if(o.whole&&o.whole.gc&&on){const W2=o.whole,gc=W2.gc,g2=outInG(e),pc=P(g2.cx,g2.cy,g2.zc0+g2.Hc*0.52),rx=g2.Rc*sc*2.1,ry=(g2.Hc*0.55+g2.Rc*0.7)*sc,v=ouGauge(W2,W2.t);
        defs+=`<radialGradient id="ouhg${i}"><stop offset="0" stop-color="#ff4d1a" stop-opacity=".8"/><stop offset=".5" stop-color="#ff7a2a" stop-opacity=".38"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>`;
        whFx+=`<ellipse class="ouheat" cx="${f(pc[0])}" cy="${f(pc[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#ouhg${i})" opacity="${ouHeatOp(v.heat).toFixed(2)}"/>`;
        if(isFinite(gc.tripT)&&!W2.still&&W2.Tn<gc.tripT+1.4)whFx+=`<ellipse class="outrip" cx="${f(pc[0])}" cy="${f(pc[1])}" rx="${f(rx*0.55)}" ry="${f(ry*0.5)}" style="animation-delay:${(gc.tripT-W2.Tn).toFixed(3)}s"/>`;
        const tk=tags.find(t=>t.i===i&&t.sub==='ocon'),E2=W2.s.E;
        if(tk&&(gc.buzz||gc.pit)){const k=Math.max(1.6,Math.min(2.6,sc/6)),spk=(x,y,cls,dl)=>{let d='';for(let j=0;j<9;j++){const a=j/9*Math.PI*2+0.3,r1=(3.5+(j*5)%3)*k,r2=r1+(6+(j*7)%5)*k;d+=`M${f(x+Math.cos(a)*r1)} ${f(y+Math.sin(a)*r1)}L${f(x+Math.cos(a)*r2)} ${f(y+Math.sin(a)*r2)}`}
            return `<g class="ouspk ${cls}"${dl!=null?` style="animation-delay:${dl.toFixed(3)}s"`:''}><circle cx="${f(x)}" cy="${f(y)}" r="${f(15*k)}" fill="#8fd0ff" opacity=".35"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(8*k)}" fill="#ffe36b" opacity=".6"/><path d="${d}" stroke="#ffb020" stroke-width="${f(1.7*k)}" stroke-linecap="round" fill="none"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(3.6*k)}" fill="#ffffff"/></g>`};
          if(gc.buzz)whFx+=spk(tk.ax,tk.ay,'chat',null)+spk(tk.ax+7*k,tk.ay-5*k,'chat',-0.42);
          else if(!W2.still&&W2.Tn<E2.close+1.2)whFx+=spk(tk.ax,tk.ay,'once',E2.close-W2.Tn)}}
      if(on||!multi){const sh0=alK==='bad'?'<g class="oshk">':'',sh1=alK==='bad'?'</g>':'';out+=alB+`<g${kc}${lvl}>`+grp(i,'opad',pad,'Pad')+grp(i,'oclear',room&&'<g class="oroom">'+room+'</g>')+sh0+grp(i,'ounit',unit,outKind(e.u))+grp(i,'ofan',fanS)+front+w24+airS+sh1+flowLab+'</g>'+whFx+alF;
        tag(i,'opad',[e.x0,e.g+e.pl,e.zP*0.5],'pad','l',st('opad'));tag(i,'ounit',[x0,y1,z0+H0*0.5],show?'outdoor unit':'outdoor unit · '+tonTxt(Number(e.u.tons)||3)+' ton','l',st('ounit'))}
      else{out+=`<g class="og ofar" data-os="ounit" data-ou="${i}" tabindex="0" role="button" aria-label="${esc(unitName(i))}: open it"${lvl}>${pad}${unit}${fanS}${front}</g>`;tag(i,'ounit',[x0+W0/2,y0+W0/2,z1+4],unitName(i),'up','')}
      // the roof's water coming down onto it with no gutter over it
      if(!E.r.gut||cq.includes('roof')){const ztop=(y0<OV)?z1:0;let d='';for(let k=0;k<6;k++){const xx=x0+2+k*(W0-4)/5,a=P(xx,OV,ZS-1.5),b=P(xx,OV,ztop+0.5);d+=`<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="${C.water}" stroke-width="${Math.max(1,0.22*sc).toFixed(2)}" stroke-dasharray="${f(2.2*sc)} ${f(3.4*sc)}" stroke-linecap="round" opacity=".8"/>`}
        out+=`<g class="odrip">${d}</g>`}});
    // ---- a power surge, played on demand (the surge protector's buttons: without one, with one). Lightning off behind the house (or the grid
    //      switching) sends a spike through the house's wiring: it comes down the wall in the house's conduit into the disconnect. Without a
    //      protector it goes on down the whip into the unit: a flash at the controls, sparks, the compressor glowing through the cabinet, the
    //      service panel scorched, smoke, the fan coasting to a stop. With one, the protector catches it (its light flares) and sends it to
    //      ground, and the unit runs on. The card over the drawing tells it. It starts wide (the strike, the spike coming down the wall) and
    //      pushes in on the disconnect, the whip and the unit as the spike gets there (.oscam, then drawn again close at SD_CUT). All CSS,
    //      each piece delayed from when it started (less T, the time gone, if it's drawn again while it plays); the base styles are the last
    //      frame, held. What's in the world goes in the scene (fx); the flash of the sky, the bolt and the card stay put over it (fx2)
    let fx2='';if(o.demo){const e=L[cur],kind=o.demo,T=dT,W0=e.D.W,H0=e.D.H,x0=e.ux0,y0=e.uy0,z0=e.uz0,x1=x0+W0,z1=z0+H0,zPB=zPBof(e),uX=outSvc(W0)[1],q2=p=>f(p[0])+' '+f(p[1]);
      const ad=(d,dur)=>`animation-delay:${(d-T).toFixed(3)}s${dur?`;animation-duration:${dur}s`:''}`;
      const hoseP=(pp,bend)=>{const o2=[pp[0]],n=pp.length;for(let j=1;j<n-1;j++){const c=pp[j],d1=vdir(pp[j-1],c),d2=vdir(c,pp[j+1]),Rb=Math.min(bend,Math.hypot(...[0,1,2].map(k=>c[k]-pp[j-1][k]))/2,Math.hypot(...[0,1,2].map(k=>pp[j+1][k]-c[k]))/2),O=vadd(vadd(c,d1,-Rb),d2,Rb);
          for(let k=0;k<=8;k++){const th=k/8*Math.PI/2;o2.push(O.map((v,i2)=>v-d2[i2]*Rb*Math.cos(th)+d1[i2]*Rb*Math.sin(th)))}}o2.push(pp[n-1]);return o2.map(p=>P(...p))};
      // a spike running along a wire: a bright core in a glow, travelling from its start to its end
      const wd=Math.max(2.4,0.46*sc),run=(q,del,dur,core,glow)=>{const d='M'+q.map(q2).join('L');return `<path class="osp" pathLength="100" d="${d}" stroke="${glow}" stroke-width="${f(wd*3.4)}" stroke-opacity=".5" style="${ad(del,dur)}"/><path class="osp" pathLength="100" d="${d}" stroke="${core}" stroke-width="${f(wd)}" style="${ad(del,dur)}"/>`};
      const glow=(p,r,col,del,dur,cls='osfl')=>`<circle class="${cls}" cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${col}" style="${ad(del,dur)}"/>`;
      const yel='#ffe066',core='#fffbe6',grn=dk?'#5fe39a':'#1f9d55';
      let fx=`<defs><radialGradient id="osgY"><stop offset="0" stop-color="#fff7c2" stop-opacity="1"/><stop offset=".45" stop-color="#ffd23f" stop-opacity=".75"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient><radialGradient id="osgR"><stop offset="0" stop-color="#ffd1a8" stop-opacity=".95"/><stop offset=".5" stop-color="#ff5a2a" stop-opacity=".6"/><stop offset="1" stop-color="#c0200e" stop-opacity="0"/></radialGradient><radialGradient id="osgG"><stop offset="0" stop-color="#d6ffe6" stop-opacity="1"/><stop offset=".5" stop-color="#3fd88a" stop-opacity=".6"/><stop offset="1" stop-color="#14a35a" stop-opacity="0"/></radialGradient><filter id="osblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(Math.max(1.5,0.5*sc))}"/></filter></defs>`;
      // (v153) the coil, played on demand (its buttons on the outdoor unit: dirty, cleaned). The unit runs (the fan turning, the air in
      //      through the coil and up out the top). Dirty: dirt cakes the fins (a brown film, darker cakes, cottonwood fluff and grass caught in
      //      them), the heat builds up inside (a glow through the cabinet, shimmer rising off the top), the pressure gauge climbs into the red,
      //      and what it costs is tagged (the compressor running hot, its price; the power it takes, up to 30% more). Cleaned: the same dirt
      //      washed off by a spray wand sweeping the front, the fins glinting, the gauge falling back to normal, a green check. A gauge, not a
      //      reading: no numbers on it. All CSS from when it started (ad), the base styles the last frame, as the surge's
      const coilFx=(e,kind)=>{const F=e.cface;if(!F)return '';const y1=y0+W0,dirty=kind==='dirty',rnd=k=>{const s=Math.sin(k*12.9898+78.233)*43758.5453;return s-Math.floor(s)};
        let s=`<defs><radialGradient id="ocgH"><stop offset="0" stop-color="#ffd7ad" stop-opacity=".95"/><stop offset=".45" stop-color="#ff6a2a" stop-opacity=".55"/><stop offset="1" stop-color="#d0300e" stop-opacity="0"/></radialGradient></defs>`;
        // the dirt on a face, in N strips across it (so the wash can take it off strip by strip as the wand goes by)
        const N=7,face=(Fn,u0,u1,seed)=>{const [v0,v1]=F.v,du=u1-u0,dv=v1-v0,st=[...Array(N)].map(()=>''),sOf=u=>Math.max(0,Math.min(N-1,Math.floor((u-u0)/du*N)));
          for(let k=0;k<N;k++)st[k]+=`<path d="${pts([Fn(u0+du*k/N,v0),Fn(u0+du*(k+1)/N,v0),Fn(u0+du*(k+1)/N,v1),Fn(u0+du*k/N,v1)])}" fill="${dk?'#5a4127':'#6b4f2e'}" fill-opacity="${dk?.52:.44}"/>`;
          for(let k=0;k<11;k++){const cu=u0+du*(0.06+0.88*rnd(seed+k)),cv=v0+dv*(0.08+0.84*rnd(seed+k+40)),r0=Math.min(du,dv)*(0.07+0.09*rnd(seed+k+80)),q=[];
            for(let j=0;j<8;j++){const t=j/8*Math.PI*2,rr=r0*(0.65+0.6*rnd(seed*3+k*8+j));q.push(Fn(Math.max(u0,Math.min(u1,cu+rr*Math.cos(t)*1.3)),Math.max(v0,Math.min(v1,cv+rr*Math.sin(t)))))}
            st[sOf(cu)]+=`<path d="${pts(q)}" fill="${dk?'#3e2c19':'#4b3420'}" fill-opacity=".55"/>`}
          for(let k=0;k<12;k++){const cu=u0+du*(0.05+0.9*rnd(seed+k+120)),cv=v0+dv*(0.1+0.8*rnd(seed+k+160));let t2='';// cottonwood fluff: a few small wisps together
            for(let j=0;j<3;j++){const p=Fn(cu+(rnd(seed+k*3+j+400)-0.5)*0.7,cv+(rnd(seed+k*3+j+440)-0.5)*0.6);t2+=`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(Math.max(0.8,(0.16+0.14*rnd(seed+k*3+j+480))*sc))}"/>`}
            st[sOf(cu)]+=`<g fill="${dk?'#d6d0c4':'#f6f3ec'}" fill-opacity=".78">${t2}</g>`}
          for(let k=0;k<7;k++){const u=u0+du*(0.04+0.92*rnd(seed+k+240)),a=Fn(u,v0+0.2),b=Fn(u+(rnd(seed+k+260)-0.5),v0+1.4+1.6*rnd(seed+k+280));
            st[sOf(u)]+=`<path d="M${q2(a)}L${q2(b)}" stroke="${dk?'#8a9a4c':'#6f8a2e'}" stroke-width="${f(Math.max(1,0.16*sc))}" stroke-linecap="round" fill="none"/>`}
          return st};
        const dF=face(F.fY,F.y[0],F.y[1],3),dX=face(F.fX,F.x[0],F.x[1],11);
        // the wash: a spray wand down the front, then down the side, each strip of dirt rinsing off as it goes by
        const WF=[0.45,1.0],WX=[1.45,0.9],wash=(st,u0,u1,uA,uB,w)=>st.map((g,k)=>{const uc=u0+(u1-u0)*(k+0.5)/N,t=w[0]+w[1]*Math.max(0,Math.min(1,(uc-uA)/((uB-uA)||1)));return `<g class="ocwash" style="${ad(t-0.12,0.38)}">${g}</g>`}).join('');
        if(dirty)s+=`<g class="osin" style="${ad(0.15,1.1)}">${dF.join('')+dX.join('')}</g>`;
        else{const uFA=F.y[0]+1.2,uFB=F.y[1]-1.2,uXA=F.x[1]-1.2,uXB=F.x[0]+1.2;s+=wash(dF,F.y[0],F.y[1],uFA,uFB,WF)+wash(dX,F.x[0],F.x[1],uXA,uXB,WX)}// (the side from the front corner back, where the front left off)
        const cmp=P(x0+W0*0.5,y0+W0*0.5,z0+H0*0.32),cf=F.fY((F.y[0]+F.y[1])/2,F.v[0]+(F.v[1]-F.v[0])*0.62),pw=P(...(e.whipEnd||[x1,y0+2,z0+zPB]));
        if(dirty){// the heat, building up inside and rising off the top
          s+=`<circle class="ocwarm" cx="${f(cmp[0])}" cy="${f(cmp[1])}" r="${f(Math.max(34,9.5*sc))}" fill="url(#ocgH)" style="${ad(0.9,1.6)}"/>`;
          let hz='';for(let k=0;k<5;k++){const t=k/5*Math.PI*2+0.4,b3=P(x0+W0*0.5+W0*0.26*Math.cos(t),y0+W0*0.5+W0*0.26*Math.sin(t),z1+1.5);let d=`M${q2(b3)}`;for(let j=1;j<=16;j++)d+=`L${f(b3[0]+Math.sin(j*0.9+k)*0.5*sc)} ${f(b3[1]-j*0.5*sc)}`;
            hz+=`<path class="ocheat" d="${d}" stroke="${C.bad}" stroke-width="${f(Math.max(1.4,0.26*sc))}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="${ad(1.2+k*0.32)}"/>`}
          s+=hz}
        else{// the wand and its spray, for each face in turn: from out in front of it, the water fanned onto the fins as it sweeps across
          const vm=(F.v[0]+F.v[1])/2,wc=dk?'#9fd3ff':'#3d8fd6',wand=(Fn,uA,uB,tipAt,hndAt,w)=>{const a=Fn(uA,vm),b=Fn(uB,vm),tip=P(...tipAt(uA,vm+1.5)),hnd=P(...hndAt(uA,vm-6));
            let sp='';for(let k=0;k<7;k++){const h=Fn(uA,F.v[0]+(F.v[1]-F.v[0])*(0.06+0.88*k/6));sp+=`M${q2(tip)}L${q2(h)}`}
            const m0=Fn(uA,F.v[0]+(F.v[1]-F.v[0])*0.04),m1=Fn(uA,F.v[1]-(F.v[1]-F.v[0])*0.04);// the mist the spray fans out in
            return `<g class="ocspray" style="--sx:${f(b[0]-a[0])}px;--sy:${f(b[1]-a[1])}px;${ad(w[0],w[1])}"><path d="M${q2(tip)}L${q2(m0)}L${q2(m1)}Z" fill="${wc}" fill-opacity=".16"/><path class="ocdrop" d="${sp}" stroke="${wc}" stroke-width="${f(Math.max(1.6,0.3*sc))}" stroke-opacity=".9" stroke-dasharray="${f(0.9*sc)} ${f(0.55*sc)}" fill="none" stroke-linecap="round" style="--dp:${f(-1.45*sc)}px"/>`
              +`<path d="M${q2(hnd)}L${q2(tip)}" stroke="${dk?'#c9ced4':'#59616a'}" stroke-width="${f(Math.max(2.6,0.48*sc))}" stroke-linecap="round"/><circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="${f(Math.max(2.2,0.4*sc))}" fill="${dk?'#e6e8eb':'#2f353b'}"/></g>`};
          s+=wand(F.fY,F.y[0]+1.2,F.y[1]-1.2,(u,v)=>[x0+u,y1+8,z0+v],(u,v)=>[x0+u-2,y1+21,z0+v],WF)+wand(F.fX,F.x[1]-1.2,F.x[0]+1.2,(u,v)=>[x1+8,y0+u,z0+v],(u,v)=>[x1+21,y0+u+3,z0+v],WX);
          let gl='';for(let k=0;k<7;k++){const side=k%2,Fn=side?F.fX:F.fY,uu=side?F.x:F.y,p=Fn(uu[0]+(uu[1]-uu[0])*(0.12+0.76*rnd(k+300)),F.v[0]+(F.v[1]-F.v[0])*(0.15+0.7*rnd(k+330))),r=Math.max(5,1.1*sc)*(0.7+0.5*rnd(k+360));
            gl+=`<path class="ocglint" d="M${f(p[0])} ${f(p[1]-r)}Q${f(p[0])} ${f(p[1])} ${f(p[0]+r)} ${f(p[1])}Q${f(p[0])} ${f(p[1])} ${f(p[0])} ${f(p[1]+r)}Q${f(p[0])} ${f(p[1])} ${f(p[0]-r)} ${f(p[1])}Q${f(p[0])} ${f(p[1])} ${f(p[0])} ${f(p[1]-r)}Z" fill="#ffffff" style="${ad(2.25+k*0.09)}"/>`}
          s+=gl}
        // the pressure gauge beside it: its needle climbing into the red, or falling back to normal
        {const gl=P(x0,y1,z0+H0*0.62),gr=Math.max(28,Math.min(50,3.6*sc)),gc=[gl[0]-gr-18,gl[1]-gr*0.15],rad=a=>a*Math.PI/180,pa=(a,r)=>[gc[0]+r*Math.sin(rad(a)),gc[1]-r*Math.cos(rad(a))];
          const arc=(a0,a1,col)=>{const r=gr*0.78,A=pa(a0,r),B=pa(a1,r);return `<path d="M${q2(A)}A${f(r)} ${f(r)} 0 ${a1-a0>180?1:0} 1 ${q2(B)}" stroke="${col}" stroke-width="${f(gr*0.15)}" fill="none"/>`};
          let g=`<circle cx="${f(gc[0])}" cy="${f(gc[1])}" r="${f(gr)}" fill="${dk?'#20252c':'#ffffff'}" stroke="${dk?'#59616b':'#9aa1a8'}" stroke-width="${f(Math.max(1.5,gr*0.07))}"/>`+arc(-125,-15,grn)+arc(-15,35,C.warn)+arc(35,125,C.bad);
          for(let a=-120;a<=120;a+=30)g+=`<path d="M${q2(pa(a,gr*0.56))}L${q2(pa(a,gr*0.64))}" stroke="${C.muted}" stroke-width="1.2"/>`;
          const a0=dirty?-75:88,a1=dirty?88:-72,ink=dk?'#f3f4f6':'#22262b',gfs=Math.max(11.5,Math.min(14,gr*0.36));
          g+=`<g class="ocndl" style="--a0:${a0}deg;--a1:${a1}deg;${ad(dirty?0.9:0.7,dirty?1.6:1.3)}"><circle cx="${f(gc[0])}" cy="${f(gc[1])}" r="${f(gr*0.74)}" fill="none"/><path d="M${f(gc[0])} ${f(gc[1]+gr*0.12)}L${f(gc[0])} ${f(gc[1]-gr*0.7)}" stroke="${ink}" stroke-width="${f(Math.max(2,gr*0.08))}" stroke-linecap="round"/></g><circle cx="${f(gc[0])}" cy="${f(gc[1])}" r="${f(gr*0.1)}" fill="${ink}"/>`
            +`<text class="oslab" x="${f(gc[0])}" y="${f(gc[1]+gr+gfs+3)}" text-anchor="middle" font-size="${f(gfs)}" fill="${C.ink}">pressure</text><text class="oslab osin" x="${f(gc[0])}" y="${f(gc[1]+gr+gfs*2+6)}" text-anchor="middle" font-size="${f(gfs)}" fill="${dirty?C.bad:grn}" style="${ad(2.2)}">${dirty?'too high':'normal'}</text>`;
          obst.push([gc[0]-gr-4,gc[1]-gr-4,gr*2+8,gr*2+gfs*2+16]);s+=`<g class="ocgauge">${g}</g>`}
        // the mark over the unit (too hot, or a green check), and what it costs, tagged one after another as the bill counts
        {const sh=P(x0+W0*0.5,y0+W0*0.5,z1+14),r4=Math.max(14,3*sc);
          s+=dirty?`<g class="osshield" style="${ad(2.5)}"><circle cx="${f(sh[0])}" cy="${f(sh[1])}" r="${f(r4)}" fill="${dk?'#e5533f':'#c8352b'}" stroke="#ffffff" stroke-width="2"/><path d="M${f(sh[0])} ${f(sh[1]+r4*0.18)}V${f(sh[1]-r4*0.5)}" stroke="#ffffff" stroke-width="${f(Math.max(2.4,r4*0.2))}" stroke-linecap="round"/><circle cx="${f(sh[0])}" cy="${f(sh[1]+r4*0.34)}" r="${f(r4*0.24)}" fill="#ffffff"/></g>`
            :`<g class="osshield" style="${ad(2.4)}"><circle cx="${f(sh[0])}" cy="${f(sh[1])}" r="${f(r4)}" fill="${grn}" stroke="#ffffff" stroke-width="2"/><path d="M${f(sh[0]-r4*0.42)} ${f(sh[1]+r4*0.02)}l${f(r4*0.3)} ${f(r4*0.32)}l${f(r4*0.55)} ${f(-r4*0.6)}" stroke="#ffffff" stroke-width="${f(Math.max(2.2,r4*0.17))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
          obst.push([sh[0]-r4,sh[1]-r4,r4*2,r4*2])}
        if(dirty){tags.push({i:cur,sub:'ounit',ax:cf[0],ay:cf[1],text:'coil: plugged with dirt',side:'l',k:'fried',od:0});
          riskOf('coil',e.u).forEach((k,j)=>tags.push({i:cur,sub:'ounit',ax:cmp[0],ay:cmp[1],text:'compressor: running hot',side:'r',k:'fried',cost:neg(costOf(k)),od:SD_STEP*(j+1)}));
          tags.push({i:cur,sub:'ounit',ax:pw[0],ay:pw[1],text:'power it uses',side:'r',k:'fried',cost:'up to +30%',od:SD_STEP*2})}
        else{tags.push({i:cur,sub:'ounit',ax:cf[0],ay:cf[1],text:'coil: clean',side:'l',k:'okd',od:0});tags.push({i:cur,sub:'ounit',ax:cmp[0],ay:cmp[1],text:'compressor: runs cooler',side:'r',k:'okd',od:SD_STEP})}
        return s};
      if(!coilK){
      // the strike: the sky flickers, a bolt comes down off behind the house (into the roof's far side, out of sight)
      {const rb=P(e.dX+10,-9,ZS+5),bx2=Math.max(30,Math.min(W-30,rb[0])),by=rb[1]-(rb[0]-bx2)*0.5/0.866,ht=Math.max(30,Math.min(52*sc,by-(o.top??56)+24)),k2=ht/52;let d=`M${f(bx2-5*k2)} ${f(by-ht)}`;
        for(const [dx,dy] of [[-1,-43],[-7,-34],[1,-25],[-4,-16],[2,-8],[0,0]])d+=`L${f(bx2+dx*k2*1.2)} ${f(by+dy*k2)}`;
        if(dWide)fx2+=`<rect class="ossky" x="0" y="0" width="${f(W)}" height="${f(H)}" fill="#ffffff" style="${ad(0)}"/><path class="osbolt" d="${d}" stroke="${dk?'#ffd84d':'#ffb000'}" stroke-width="${f(wd*4.2)}" stroke-opacity="${dk?.45:.4}" fill="none" stroke-linejoin="round" style="${ad(0)}"/><path class="osbolt" d="${d}" stroke="${dk?'#fff3b0':'#f2a900'}" stroke-width="${f(wd*2.1)}" fill="none" stroke-linejoin="round" style="${ad(0)}"/><path class="osbolt" d="${d}" stroke="#ffffff" stroke-width="${f(wd*0.9)}" fill="none" stroke-linejoin="round" style="${ad(0)}"/>`}
      // in through the house's wiring: it shows where the house's conduit comes out under the eave, runs down it and into the disconnect,
      //      which flares as it comes in
      const sp=e.supP,db=e.dbox;fx+=glow(P(...sp[0]),Math.max(14,3.2*sc),'url(#osgY)',0.3,0.45)+run(hoseP(sp,2),0.35,1.0,core,yel);
      const dc=db?P(db[0]+db[3]/2,db[1]+db[4],db[2]+db[5]*0.45):P(...sp[sp.length-1]);fx+=glow(dc,Math.max(18,4.6*sc),'url(#osgY)',1.2,0.5);
      if(kind==='without'){// on down the whip into the unit: the controls flash, sparks fly, the compressor glows through the cabinet, the panel scorches, smoke
        if(e.whipP)fx+=run(hoseP(e.whipP,2),1.4,0.75,core,yel);
        const hit=P(...(e.whipEnd||[x1,y0+2,z0+zPB])),ctl=P(x1-1,y0+uX*0.5,z0+(zPB+H0)*0.5),cmp=P(x0+W0*0.5,y0+W0*0.5,z0+H0*0.32);
        {const s0=P(x1+0.05,y0+uX*0.79,z0+(zPB+H0)*0.62),rs=Math.max(12,3.1*sc);fx+=`<radialGradient id="ossoot"><stop offset="0" stop-color="#140904" stop-opacity=".95"/><stop offset=".55" stop-color="#2a1408" stop-opacity=".6"/><stop offset="1" stop-color="#2a1408" stop-opacity="0"/></radialGradient>`
          +`<g class="osscorch" style="${ad(2.2)}"><ellipse cx="${f(s0[0])}" cy="${f(s0[1])}" rx="${f(rs*1.05)}" ry="${f(rs*1.6)}" fill="url(#ossoot)" transform="rotate(-28 ${f(s0[0])} ${f(s0[1])})"/>`
          +`<path d="M${f(s0[0]-rs*0.2)} ${f(s0[1]-rs*0.4)}q${f(-rs*0.15)} ${f(-rs*0.5)} ${f(rs*0.05)} ${f(-rs*1.05)}M${f(s0[0]+rs*0.25)} ${f(s0[1]-rs*0.3)}q${f(rs*0.2)} ${f(-rs*0.45)} ${f(-rs*0.02)} ${f(-rs*0.95)}" stroke="#1a0d06" stroke-width="${f(Math.max(1.4,0.3*sc))}" stroke-opacity=".7" fill="none" stroke-linecap="round"/></g>`}
        fx+=glow(cmp,Math.max(26,6.5*sc),'url(#osgR)',2.25,1.8,'osburn')+glow(ctl,Math.max(30,8*sc),'url(#osgY)',2.08,0.55)+glow(hit,Math.max(16,3.6*sc),'url(#osgY)',2.08,0.5);
        let spk='';for(let k=0;k<12;k++){const t=k/12*Math.PI*2+0.3,r0=1.2*sc,r1=(2.6+(k%3)*1.1)*sc,c=k%2?hit:ctl;spk+=`M${f(c[0]+Math.cos(t)*r0)} ${f(c[1]+Math.sin(t)*r0)}L${f(c[0]+Math.cos(t)*r1)} ${f(c[1]+Math.sin(t)*r1)}`}
        fx+=`<path class="osspk" d="${spk}" stroke="#fff3a0" stroke-width="${f(Math.max(1.4,0.22*sc))}" stroke-linecap="round" fill="none" style="${ad(2.1)}"/>`;
        // smoke rolling up out of the controls and the top, on and on
        let sm='';for(let k=0;k<10;k++){const b3=P(x1-0.5-(k%3)*1.4,y0+uX*(0.25+(k%4)*0.17),z1+0.5),r3=Math.max(8,(2+(k%3)*0.7)*sc);
          sm+=`<circle class="ossmoke" cx="${f(b3[0])}" cy="${f(b3[1])}" r="${f(r3)}" fill="${dk?'#b4b9be':'#3f4449'}" style="${ad(2.3+k*0.27)}"/>`}
        fx+=`<g filter="url(#osblur)">${sm}</g>`;
        // a red mark over it: it's done for
        const xm=P(x0+W0*0.5,y0+W0*0.5,z1+14),r5=Math.max(13,2.8*sc);fx+=`<g class="osshield" style="${ad(2.5)}"><circle cx="${f(xm[0])}" cy="${f(xm[1])}" r="${f(r5)}" fill="${dk?'#e5533f':'#c8352b'}" stroke="#ffffff" stroke-width="2"/><path d="M${f(xm[0]-r5*0.38)} ${f(xm[1]-r5*0.38)}l${f(r5*0.76)} ${f(r5*0.76)}M${f(xm[0]+r5*0.38)} ${f(xm[1]-r5*0.38)}l${f(-r5*0.76)} ${f(r5*0.76)}" stroke="#ffffff" stroke-width="${f(Math.max(2.2,r5*0.18))}" stroke-linecap="round"/></g>`;
        obst.push([xm[0]-r5,xm[1]-r5,r5*2,r5*2]);
        // (v152) what it took out, each part's tag with what it costs to replace (red, minus), one after another, as the repair bill on the card
        //      counts them up: the compressor, the fan motor, the contactor and the capacitor (where it has them), the board
        if(!dWide){const fan=P(x0+W0*0.5,y0+W0*0.5,z1),zc=z0+(zPB+H0)*0.5,at={comp:[cmp,'compressor: burned out','l'],fan:[fan,'fan motor: burned out','l'],cont:[P(x1-1,y0+uX*0.36,zc-(H0-zPB)*0.08),'contactor: welded','r'],
            cap:[P(x1-1,y0+uX*0.66,zc+(H0-zPB)*0.16),'capacitor: blown','r'],dfb:[ctl,'defrost board: fried','r'],inv:[ctl,'inverter board: fried','r']};
          riskOf('surge',e.u).forEach((k,j)=>{const a=at[k];tags.push({i:cur,sub:'ounit',ax:a[0][0],ay:a[0][1],text:a[1],side:a[2],k:'fried',cost:neg(costOf(k)),od:SD_STEP*j})})}}
      else{// the protector catches it: in through its nipple, its light flares, and it goes to ground; the unit runs on
        const q=e.spd;if(q){const mid=q.z+q.h/2,c=P(q.x+q.w/2,q.y+q.d/2,mid),gx=q.x+q.w/2,gy=q.front==='y'?q.y+q.d+0.6:q.y+q.d/2,bot=P(gx,gy,q.z-0.5),gnd=P(gx,gy,q.z-9);
          const into=q.front==='y'&&db?[P(db[0]+db[3]-0.4,1.2,mid),P(q.x+q.w*0.45,1.2,mid)]:[P(q.x+1.2,q.y-0.85,mid),P(q.x+1.2,q.y+q.d*0.5,mid)];
          fx+=run(into,1.35,0.3,core,yel)+glow(c,Math.max(26,6*sc),'url(#osgY)',1.5,0.45)+glow(c,Math.max(30,7*sc),'url(#osgG)',1.7,1.4,'osok');
          // down to ground: a short green arrow (where it goes, not a wire) to the ground's mark, and what it means
          const gs=Math.max(5,1.15*sc),ah2=Math.max(5,1.1*sc);fx+=run([bot,gnd],1.75,0.7,'#eafff2',grn);
          fx+=`<g class="osin" style="${ad(2.05)}"><path d="M${q2(bot)}L${f(gnd[0])} ${f(gnd[1]-ah2)}" stroke="${grn}" stroke-width="${f(Math.max(1.6,0.28*sc))}" stroke-dasharray="${f(ah2*0.9)} ${f(ah2*0.6)}" fill="none"/><path d="M${f(gnd[0]-ah2*0.7)} ${f(gnd[1]-ah2*1.6)}L${q2(gnd)}L${f(gnd[0]+ah2*0.7)} ${f(gnd[1]-ah2*1.6)}" stroke="${grn}" stroke-width="${f(Math.max(1.8,0.32*sc))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
            +`<path d="M${f(gnd[0]-gs*1.5)} ${f(gnd[1]+gs*0.6)}h${f(gs*3)}M${f(gnd[0]-gs)} ${f(gnd[1]+gs*1.25)}h${f(gs*2)}M${f(gnd[0]-gs*0.45)} ${f(gnd[1]+gs*1.9)}h${f(gs*0.9)}M${q2(gnd)}v${f(gs*0.6)}" stroke="${grn}" stroke-width="${f(Math.max(1.8,0.32*sc))}" stroke-linecap="round" fill="none"/>`
            +`<text class="oslab" x="${f(gnd[0]+gs*2)}" y="${f(gnd[1]+gs*1.3)}" dominant-baseline="central" font-size="${f(Math.max(12,Math.min(15,0.85*sc)))}" fill="${grn}">to ground</text></g>`;
          obst.push([gnd[0]+gs*2-4,gnd[1]+gs*1.3-10,txtW('to ground',Math.max(12,Math.min(15,0.85*sc)),750)+8,20])}
        // the unit, safe: a shield over it
        const sh=P(x0+W0*0.5,y0+W0*0.5,z1+14),r4=Math.max(14,3*sc);fx+=`<g class="osshield" style="${ad(2.4)}"><path d="M${f(sh[0])} ${f(sh[1]-r4)}L${f(sh[0]+r4*0.85)} ${f(sh[1]-r4*0.6)}V${f(sh[1]+r4*0.1)}Q${f(sh[0]+r4*0.85)} ${f(sh[1]+r4*0.8)} ${f(sh[0])} ${f(sh[1]+r4*1.1)}Q${f(sh[0]-r4*0.85)} ${f(sh[1]+r4*0.8)} ${f(sh[0]-r4*0.85)} ${f(sh[1]+r4*0.1)}V${f(sh[1]-r4*0.6)}Z" fill="${grn}" stroke="#ffffff" stroke-width="2"/><path d="M${f(sh[0]-r4*0.38)} ${f(sh[1])}l${f(r4*0.28)} ${f(r4*0.3)}l${f(r4*0.5)} ${f(-r4*0.55)}" stroke="#ffffff" stroke-width="${f(Math.max(2,r4*0.16))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        obst.push([sh[0]-r4,sh[1]-r4,r4*2,r4*2.2])}
      }else fx+=coilFx(e,kind);
      // the card: what's happening, then what it did
      if(dcard){const C2=dcard,cx=14,cy=C2.y,card=(q,cls,del,more)=>{const yB=cy+C2.pad+C2.tf+7+q.b.length*(C2.bf+5),bh=q.bill?C2.bF+10+(q.bill.x?C2.bf+6:0):0;return `<g class="oscard ${cls}" style="${ad(del)}"><rect x="${cx}" y="${f(cy)}" width="${f(C2.w)}" height="${f(C2.hOf(q,more))}" rx="12"/><text class="ost" x="${cx+C2.pad}" y="${f(cy+C2.pad+C2.tf*0.82)}" font-size="${C2.tf}">${esc(q.t)}</text>`
          +q.b.map((l,k)=>`<text class="osb" x="${cx+C2.pad}" y="${f(cy+C2.pad+C2.tf+7+C2.bf*0.82+k*(C2.bf+5))}" font-size="${C2.bf}">${esc(l)}</text>`).join('')+(q.bill?osBill(q.bill,cx+C2.pad,yB+4+C2.bF*0.8,C2):'')
          +(more?`<text class="osh" x="${cx+C2.pad}" y="${f(yB+bh+C2.hf*0.82+3)}" font-size="${C2.hf}">${more}</text>`:'')+'</g>'};
        // (v152) the repair bill: "Repair bill, up to" and its amount counting up as the parts' tags come in (each total showing till the next);
        //        with a protector, $0 and what it saved
        const osBill=(b,x,y,C)=>{const lab=b.ok?'Repair bill':'Repair bill, up to',lw=txtW(lab,C.bf,600)+8,t0=2.55;
          if(b.ok)return `<text class="osbl osin" x="${f(x)}" y="${f(y)}" font-size="${C.bf}" style="${ad(2.6)}">${lab}<tspan class="osbv ok" dx="8" font-size="${C.bF}">$0</tspan><tspan class="osbs" dx="10" font-size="${C.bf}">saved up to ${usd(b.tot)}</tspan></text>`;
          return `<text class="osbl osin" x="${f(x)}" y="${f(y)}" font-size="${C.bf}" style="${ad(t0)}">${lab}</text>`+b.steps.map((v,j)=>{const last=j===b.steps.length-1,d=t0+0.25+SD_STEP*j;
            return `<text class="osbv ${last?'osin':'osstep'}" x="${f(x+lw)}" y="${f(y)}" font-size="${C.bF}" style="${last?ad(d):ad(d,SD_STEP)}">${neg(v)}</text>`}).join('')
            +(b.x?`<text class="osbx osin" x="${f(x)}" y="${f(y+C.bf+8)}" font-size="${C.bf}" style="${ad(t0+0.25+SD_STEP*b.steps.length)}">${esc(b.x)}</text>`:'')};
        fx2+=card(C2.A,'ostell',0)+card(C2.B,(kind==='with'||kind==='clean'?'good':'bad')+' osin',2.3,'Tap anywhere to go back');obst.push([cx,cy,C2.w,C2.h])}
      out+=`<g class="osfx ${kind}" aria-hidden="true">${fx}</g>`;fx2=`<g class="osfx ${kind}" aria-hidden="true">${fx2}</g>`}
    if(wcard){const C2=wcard,Wh=o.whole,cx=14,cy=C2.y,L2=C2.list,dl=t=>(t-Wh.Tn).toFixed(3)+'s',
        card=(q,cls,sty)=>`<g class="oscard${q.bad?' bad':''}${cls}"${sty}><rect x="${cx}" y="${f(cy)}" width="${f(C2.w)}" height="${f(C2.hOf(q))}" rx="12"/><text class="ost" x="${cx+C2.pad}" y="${f(cy+C2.pad+C2.tf*0.82)}" font-size="${C2.tf}">${esc(q.t)}</text>`
          +q.b.map((l,k)=>`<text class="osb" x="${cx+C2.pad}" y="${f(cy+C2.pad+C2.tf+7+C2.bf*0.82+k*(C2.bf+5))}" font-size="${C2.bf}">${esc(l)}</text>`).join('')+'</g>';
      fx2+=`<g class="owcards" aria-live="polite">`+(Wh.live?L2.map((q,k)=>{const t1=k<L2.length-1?L2[k+1].t0:null;return card(q,t1==null?' ocin':' ocw',` style="animation-delay:${t1==null?dl(q.t0):dl(q.t0)+','+dl(t1)}"`)}).join(''):card(L2[L2.length-1],'',''))+'</g>';
      obst.push([cx,cy,C2.w,C2.h])}
    if(gcard){const gx=W-64-gcard.w,gy=wcard?wcard.y:(o.top??56)+head.length*lh+6;fx2+=ougSVG(gcard,gx,gy);obst.push([gx,gy,gcard.w,gcard.h])}// (v160) the same place on either side, filled as it plays
    // the line set's way back to the coil: tap it to go to the system drawing
    if(!show&&!o.demo&&!o.whole){const p=runE==='cover'?P(E.lX+1.2,2,ZS-4):P(E.lX+1.2,1,E.uz0+16);tags.push({i:cur,sub:'@sys',ax:p[0],ay:p[1],text:att?'to the coil in the attic ›':'to the coil in the closet ›',side:'r',k:'link'})}
    // ---- the tags: beside what they name, sized for the zoom. A first layout here (in a column at either side, pushed apart so none
    //      overlap); once the drawing is on the page, outTagsPlace lays them out again clear of the parts
    const th=fsT+9,pad2=7,tw=(t,c)=>txtW(t,fsT,650)+pad2*2+(c?txtW(c,fsT*1.06,800)+7:0),vis=t=>t.ax>-20&&t.ax<W+20&&t.ay>mt-30&&t.ay<H-mb+30,placed=[];
    const sides={l:[],r:[],up:[]},inV=['ocon','ocap','ohs','owir','ocomp','osol','olps','ohps'].includes(sel)||(sel==='odry'&&outDrierIn(E.u)),INV=['ocon','ocap','ohs','owir','ocomp','osol','odry','olps','ohps'];tags.filter(t=>vis(t)&&(!inV||INV.includes(t.sub))&&(!o.whole||['ocomp','ofan','ocon'].includes(t.sub)||t.k==='attn'||t.k==='missing')).forEach(t=>{t.text=t.ns?t.text:t.k==='missing'?t.text+' · missing':t.k==='attn'?t.text+' · attention':t.text;t.on=t.i===cur&&t.sub===sel;(sides[t.side]||sides.r).push(t)});
    for(const sd of ['l','r']){const list=sides[sd].sort((a,b)=>a.ay-b.ay);let lastB=-1e9;
      list.forEach(t=>{const w0=tw(t.text,t.cost),dx=sd==='l'?-(28+w0):28;let x2=t.ax+dx;x2=Math.max(narrow?6:92,Math.min(W-w0-6,x2));let y2=Math.max(t.ay-th/2,lastB+5,mt-th);lastB=y2+th;placed.push({...t,x:x2,y:y2,w:w0})})}
    sides.up.forEach(t=>{const w0=tw(t.text,t.cost);placed.push({...t,x:t.ax-w0/2,y:t.ay-th-10,w:w0})});
    const hw=head.length?Math.max(...head.map(q=>txtW(q[0],q[3],q[2]))):0,E2={inV,fs:fsT,fs0:fs,obst,th,pad:pad2,W,H,L:narrow?6:92,R:W-(narrow?(inV?58:6):70),T:(o.top??56)-4,B:H-mb+12-(inV&&narrow&&mb<20?72:0),head:head.length?[10,(o.top??56)+2,hw+14,head.length*lh+6]:null};
    outBigSVG.tags={list:placed,env:E2};const tg=placed.map(t=>otagHTML(t,E2)).join('');
    const hd=head.map((q,k)=>`<text x="16" y="${f((o.top??56)+fs+k*lh)}" font-size="${q[3]}" font-weight="${q[2]}" fill="${q[1]}">${esc(q[0])}</text>`).join('');
    out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" class="${sel?'hassel':''}${zoom?' zoomed':''}${sel==='ofan'?' fanpick':''}${['ocomp','osol','olps','ohps'].includes(sel)||(sel==='odry'&&outDrierIn(E.u))?' comppick':''}${sel&&!['ofan','ounit','oclear'].includes(sel)?' airdim':''}${o.demo?' sdrun sd'+o.demo:''}${o.whole?' owhole'+o.whole.cls:''}"${o.demo?` style="--sdt:${(o.demoT||0).toFixed(3)}s"`:''} role="img" aria-label="${o.demo?(o.demo==='dirty'?'The outdoor unit with a dirty coil: the heat stays in, the pressure climbs and the compressor runs hot':o.demo==='clean'?'The outdoor unit\'s coil cleaned: the air passes through and the unit runs cooler':o.demo==='with'?'A power surge, with a surge protector: it sends the spike to ground and the unit runs on':'A power surge, with no surge protector: the spike runs into the unit and fries it'):o.whole?'The outdoor unit running: its service panel off and its corner cut away':'The outdoor unit beside the house'}"><defs>${defs}</defs><g class="oscam"${cam?` style="--ck:${cam.k.toFixed(5)};--ctx:${cam.tx.toFixed(2)}px;--cty:${cam.ty.toFixed(2)}px;animation-delay:${(1.05-dT).toFixed(3)}s"`:''}><g class="oscene">${out}</g></g>${o.demo||o.whole||o.closing?'':ofxSVG(tags,cur,sel)}<g class="otags${o.demo?(dWide?' osdim':' osback'):''}"${o.demo?` style="animation-delay:${((dWide?1:1.95)-dT).toFixed(3)}s"`:''}>${tg}</g><g class="ohead">${hd}</g>${fx2}</svg>`;
  }finally{Object.assign(ISO,keep)}
  return out}
