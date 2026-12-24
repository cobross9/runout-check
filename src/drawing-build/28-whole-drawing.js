function bDrawSVG(){bDrawSVG.filt=null;bDrawSVG.pcut=null;ISO.zl=0;bDrawSVG.fxq=SHOW?[]:null;bDrawSVG.iss=SHOW?(AppCore&&AppCore.scenario==='after'?(AppCore.beforeInfo()||{}).issues||[]:issues()):null;
  {const dk=isDarkUI(),pal=dk?FOILPAL.dark:FOILPAL.light;if(pal!==foilPal){foilPal=pal;foilCache=[];wornPal=dk?WORNPAL.dark:WORNPAL.light;wornCache=[]}}bDrawSVG.grad={map:new Map(),defs:[],n:0};bDrawSVG.len={};bDrawSVG.labAt={};bDrawSVG.ductReg=[];bDrawSVG.att=null;bDrawSVG.paths={};bDrawSVG.faceAt=null;bDrawSVG.deck=null;bDrawSVG.ver=(bDrawSVG.ver||0)+1;
  const LOD=!!bDrawSVG.detail;// close-up details appear once zoomed in
  const W=cabW(),D=DEPTH,horiz=S.bOrient==='horiz',down=S.bOrient==='down';const right=horiz&&S.bFlow==='right';
  const items=[];
  const part=(id,order,svg,hitPts,label,tip)=>items.push({id,order,svg,hitPts,label,tip});
  const deco=(order,svg)=>items.push({id:'',order,svg});
  const cfm=(S.tons||3)*(S.cfmTon||400);
  const isAH=S.bHeat!=='gas';// an air handler has its coil inside the same cabinet: coil section first (draw-through), blower and heat kit after it
  const chT=Math.max(chaseDim()[0]+6,8),retL=horiz&&chaseOn()&&S.bChaseHook==='butt'?(S.bRet>1?Math.max(chT,S.bRetL):chT):S.bRetL,filtL=S.bFilter==='cab'?S.bFiltD+2:3,furnL=isAH?(S.bHeat==='ahhp'?30:28):33,transL=S.bTrans&&!isAH?(S.bCoil==='slab'?12:6):0,coilL=isAH?(S.bCoil==='slab'?14:22):S.bCoil==='slab'?10:(S.bCoil==='casedA'||S.bCoil==='uncasedA'?24:22),plenL=S.bPlenL;
  const T=takeoffs();const retDia=S.bRetD>0?S.bRetD:Math.min(18,cfm/S.bRet>900?18:cfm/S.bRet>600?16:14);bDrawSVG.runInfo={};
  if(horiz){
    const seq=isAH?[['ret',retL],['filt',filtL],['coil',coilL],['unit',furnL],['trans',0],['plenum',plenL]]:[['ret',retL],['filt',filtL],['unit',furnL],['trans',transL],['coil',coilL],['plenum',plenL]];
    let x=0;const pos={};seq.forEach(([k,l])=>{pos[k]=[x,l];x+=l+(l&&!(isAH&&k==='coil')?2:0)});const total=x;
    const X=(x0,l)=>right?[total-x0-l,l]:[x0,l];const Dd=D;bDrawSVG.total=total;const zU=Math.max(0,Number(S.bStand)||0);// up on a stand: the unit, coil and plenums ride zU above the platform
    // the joints the air passes through, sealed with mastic: the return (through its filter cabinet, when there is one) to the unit, the unit to the transition
    // and the coil, the coil to the supply plenum. Boxes in the room's own heights, as each part draws itself; mirrored, the line meets the other way round
    const SP=(()=>{const bx={},sb=S.bCoil==='slab',[rX,rL]=X(...pos.ret),[fX,fL]=X(...pos.filt),[uX,uL]=X(...pos.unit),[tX,tL]=X(...pos.trans),[cX,cL]=X(...pos.coil),[pX,pL]=X(...pos.plenum);
      const cab=S.bFilter==='cab',big=sb&&!isAH,cas=!isAH&&!big,cD=big?Dd+6:cas?Dd-4:Dd+2,cH=big?W+6:W,cy0=big?(Dd+2-cD)/2:0,cz0=big?-1.5:0,oD=Dd-4,tcD=sb?Dd+6:oD,tcH=sb?W+6:W,ty0=sb?(Dd+2-tcD)/2:0,tz0=sb?-1.5:0;
      if(!(chaseOn()&&S.bChaseHook==='butt'))bx.ret=[[rX,rX+rL],[0,Dd],[zU,zU+S.bRetH]];
      bx.filt=cab?[[fX,fX+fL],[(Dd-S.bFiltH)/2,(Dd+S.bFiltH)/2],[zU,zU+S.bFiltW],{skip:[1]}]:[[fX,fX+fL],[0,Dd],[zU,zU+S.bRetH]];// no cabinet: its spot is just the return carrying on to the unit
      bx.unit=[[uX,uX+uL],[0,Dd+2],[zU,zU+W]];bx.coil=[[cX,cX+cL],[cy0,cy0+cD],[zU+cz0,zU+cz0+cH]];bx.plen=[[pX,pX+pL],[0,cas?cD:Dd],[zU,zU+plenZ()]];
      if(tL){bx.transU=[[tX,tX+tL],[0,oD],[zU,zU+W]];bx.transC=[[tX,tX+tL],[ty0,ty0+tcD],[zU+tz0,zU+tz0+tcH]]}
      const seq=[...(cab?[['ret','filt']]:[]),isAH?['filt','coil']:['filt','unit'],...(isAH?[['unit','plen']]:tL?[['unit','transU'],['transC','coil'],['coil','plen']]:[['unit','coil'],['coil','plen']])];
      return sealPlan(bx,seq.map(([a,b])=>right?[b,a]:[a,b]),0)})();
    // attic deck: a big plane the whole system sits on
    const deckX0=-90,deckL=total+180,deckY0=-112,deckD=220,aX0=deckX0+deckL/2-200,aX1=deckX0+deckL/2+200;// the attic floor runs out to the eaves, 200" either side of the peak
    // plywood service platform the equipment sits on
    {let p0=-10,p1=total+10;if(chaseOn()&&S.bChaseHook!=='duct'){const rl0=pos.ret[1],bx=S.bChaseHook==='butt'?(right?total-rl0:rl0):(right?total:0);if(right)p1=bx;else p0=bx}deco(-1e6+3.3,plywood(p0,-14,p1-p0,Dd+50,1))}
    // the attic: the gable end cut through the roof, the insulation on the floor at its depth (the platform sunk in it), the roof peak over it all
    const AT=atticView(),aH=(HEADRM[AT.head]||HEADRM.avg).h,yRg=Dd/2,insTop=AT.ins==='none'?0:AT.inch,fzIns=Math.max(insTop-2,joistOf(AT).h);// a duct on the floor sinks into the insulation, but not past the joist tops
    const zF=-1.2-Math.max(insTop,joistOf(AT).h),zS=zF+insTop,deep=h=>zS>zF+h+1;// zS: the insulation's top; deep(h): a box h tall is buried under it// the attic floor (the ceiling below): the platform rests on top of the insulation, or on the joists when it's thinner than they are
    const xRg=deckX0+deckL/2,xE0=aX0,xE1=aX1,aHF=aH-zF;// from the attic floor up to the peak: the headroom is over the platform
    {const sA=aHF/(xRg-xE0),sB=aHF/(xE1-xRg);bDrawSVG.att={z0:zF,top:insTop,rest:fzIns,tight:lowHead(AT.head),low:lowHead(AT.head),lift:zU>0,key:[zF,xRg,xE0,xE1,sA,sB].map(v=>Math.round(v*1000)).join(','),roof:(x,y)=>zF+(x<=xRg?Math.max(0,(x-xE0)*sA):Math.max(0,(xE1-x)*sB))}}
    deco(-1e6+2.5,`<g class="part atticp" data-part="attic">${atticGableSVG('y',deckY0,xE0,xE1,xRg,aHF,zF,AT,LOD)}</g>`);
    deco(-1e6+3,`<g class="attdeco">${atticFloorSVG(aX0,deckY0,aX1-aX0,deckD,zF,null,AT,{top:1})}</g>`);
    deco(-1e6+3.1,`<g class="attdeco">${atticJoistsSVG(aX0,deckY0,aX1-aX0,deckD,zF,null,AT,{LOD})}</g>`);
    deco(-1e6+3.2,`<g class="part atticp" data-part="attic">${atticFloorSVG(aX0,deckY0,aX1-aX0,deckD,zF,null,AT,{ruler:LOD?[total+44,Dd+64]:null,label:LOD?[total+70,deckY0+deckD,zF-6]:null})}</g>`);
    deco(-1e6+3.4,`<g class="attdeco">${atticRidge(xRg,deckY0,deckY0+deckD,aHF,zF)}</g>`);
    // overflow pan under the unit and coil
    let lipOrder=0;
    {const [ux]=X(...pos.unit);const [cx,cl]=X(...pos.coil);const condensing=S.bHeat==='gas'&&String(S.bEff)==='90';
      // auxiliary pan: sized to the coil with about 4" of extra room each way for splash and blow-off; a condensing furnace makes its own condensate, so its pan runs under the furnace too
      // the pan is a galvanized tray: 6" past the coil each way (8" for a slab), 2½" lip; the near lip is drawn after the coil so it shows in front
      const ext=S.bCoil==='slab'?8:6,extY=6;
      // keep the pan between its neighbors: it can reach under the transition/unit gap and the plenum gap, but never through them
      const prevEnd0=transL?pos.trans[0]+pos.trans[1]:pos.unit[0]+pos.unit[1],nextStart0=pos.plenum[0];const lo0=isAH?pos.coil[0]-4:Math.max(pos.coil[0]-ext,prevEnd0+0.5),hi0=isAH?Math.min(pos.unit[0]+pos.unit[1]+4,nextStart0-1.5):Math.min(pos.coil[0]+pos.coil[1]+ext,nextStart0-1.5);
      const [lo,hiL]=right?[total-hi0,hi0-lo0]:[lo0,hi0-lo0];const hi=lo+hiL;
      const pxA=condensing?Math.min(ux,lo)-4:lo,pxB=condensing?Math.max(ux+pos.unit[1],hi):hi;const px0=pxA,px1=pxB;const panD=Dd+2+extY*2;const panY=-extY+1;const lip=2.5;
      const noPan=cstat('auxpan')==='missing';
      const pan=isoBoxM(px0,panY,-2,px1-px0,panD,lip,'galv')
        +isoPlane(px0+1,panY+1,-2+lip-1.2,px1-px0-2,panD-2,'var(--m-galv-s)',0.6);// the floor of the tray, seen inside the lip
      const ps=LOD&&S.bSec==='pan'&&!noPan?panSwitch(px1,panY+panD-4.4,-2+lip-1.2,-2+lip,cstat('panswitch')!=='ok'):null;
      let lipF=isoBoxM(px0,panY+panD-1.2,-2,px1-px0,1.2,lip,'galv'),lipE=isoBoxM(px1-1.2,panY,-2,1.2,panD,lip,'galv'),edPort='',edPipe='',edLab='';
      if(LOD){lipF+=isoCyl([px0,panY+panD-0.6,-2+lip],[px1,panY+panD-0.6,-2+lip],0.34,'galvT');lipE+=isoCyl([px1-0.6,panY,-2+lip],[px1-0.6,panY+panD-1.2,-2+lip],0.34,'galvT',{noFace:1});// rolled hem on the lips
        const cp=!!bDrawSVG.cornerPan,ox=cp?px1-4:(px0+px1)/2,oy=panY+panD;// the drain fitting in the middle of the pan's side (from the user: that's where it goes; cornerPan: v105's spot by the corner, for the parity test's byte-for-byte drawing)
        if(!noPan){edPort=isoCyl([ox,oy-0.3,-1],[ox,oy+0.8,-1],0.92,'pvc',{hex:1});edPipe=sortEls(tubeEls([[ox,oy+0.8,-1],[ox,oy+22,-1],[ox,oy+22,-4.5]],0.62,'pvc',{hub:0.86,primer:1,primerA:1}));edLab=subLab('edrain',lab(cp?[ox+2,oy+24,-2]:[ox+1.5,oy+23,-4.5],'emergency drain'))}}
      // a missing pan is drawn faint where it belongs; with no pan there is no emergency drain or pan switch either
      const pw=s=>wrapSub('auxpan',s,1),fl=flagsOnly({auxpan:[pan,lipF,lipE],panswitch:ps?[ps.inner,ps.outer]:[],edrain:edPipe?[edPort,edPipe]:[]});
      lipOrder=(right?px0:px1)+0.6;deco(-1e5,`<g data-part="coil" class="part">${asmG('pan',pw(pan))}</g>`);
      deco(right?px1+0.5:lipOrder-0.05,`<g data-part="coil" class="part">${asmG('pan',(ps?wrapSub('panswitch',ps.inner,1):'')+pw(lipE)+(ps?wrapSub('panswitch',ps.outer,1):''))}</g>`);
      deco(lipOrder,`<g data-part="coil" class="part">${asmG('pan',pw(lipF)+wrapSub('edrain',edPort)+wrapSub('edrain',edPipe,1)+fl+edLab)}</g>`)}
    // ---- return side: grille box on the ceiling, flex up into the ductboard return plenum ----
    const [rx,rl]=X(...pos.ret);let rsvg='',rcol='',rback='';// rback: flex into the back of the plenum, drawn behind it
    const chOn=chaseOn(),hook=S.bChaseHook,[cA,cB]=chaseDim(),cbw=Math.max(cA+6,flexOD(retDia)+4),cbd=Math.max(cB+6,flexOD(retDia)+4),zCT=zS+10,chLabs=[];// the chase's box, when its duct comes off the top
    // where each return lands on the return plenum: set on the return's sheet (the top, the back, the front or the far end; by the unit, the middle or the far
    // end), or worked out from where its grille is: a grille behind the unit comes into the back instead of arching over the furnace, one out past the plenum's
    // end comes into the end, and a low roof sends it into the back the way it's done in a tight attic. Two on the same face are spaced apart
    const inX=right?rx:rx+rl,outX=right?rx+rl:rx,odir=right?1:-1,mg=Math.min(rl/2,flexOD(retDia)/2+1.5),czS=Math.max(S.bRetH/2,flexOD(retDia)/2-1),endOK=!(chOn&&hook!=='duct'),usedA={},faceN={};
    const alongOf=p=>p==='unit'?inX+odir*mg:p==='far'?outX-odir*mg:rx+rl/2,roomAt=(gx,gy,c,sz)=>{const A=bDrawSVG.att;return A&&A.low?Math.min(A.roof((gx+c[0])/2,(gy+c[1])/2),A.roof(c[0],c[1]))-flexOD(retDia)/2-3-Math.max(c[2],sz):99};
    for(let i=0;i<S.bRet;i++){if(i===0&&chOn&&hook!=='duct')continue;const chD=i===0&&chOn,ov=S.bPos['g'+i];const gx=ov?ov[0]:rx+rl/2+(right?1:-1)*(46+i*8),gy=ov?ov[1]:-52-i*40;
      const at=(S.bRetAt||{})['g'+i]||{},sz0=chD?zCT+2.2:deep(8)?zS:zF+8;let f=at.f||'auto',a=at.p?alongOf(at.p):null;if(f==='end'&&!endOK)f='top';
      // Auto: a grille at least a duct's width out past the end comes into the end, one that far behind comes into the back (one behind the unit always
      // does, rather than arch over the furnace), and the rest come into the top unless the roof is too low for the arch; along the face, as near the grille as it fits
      // a face already holding as many collars as fit on it sends the next return to the next face in line
      const gap=flexOD(retDia),clampA=v=>Math.max(rx+mg,Math.min(rx+rl-mg,v)),capF=x=>Math.max(1,Math.floor(((x==='end'?Dd:rl)-2)/(gap+2)));
      if(f==='auto'){const past=right?gx-outX:outX-gx,unitSide=right?gx<inX-2:gx>inX+2,E=endOK?['end']:[];
        let pref=endOK&&past>=gap&&Math.abs(gy-Dd/2)<past*1.2?['end','top','back']:gy<0&&(unitSide||-gy>=gap)?['back','top',...E]:['top','back',...E];
        if(roomAt(gx,gy,[clampA(gx),Dd/2,S.bRetH+zU],sz0)<4)pref=[...pref.filter(x=>x!=='top'),'top'];
        f=pref.find(x=>(faceN[x]||0)<capF(x))||pref[0];if(f==='back')a=clampA(gx)}
      faceN[f]=(faceN[f]||0)+1;
      if(a==null)a=f==='top'&&S.bRet>1&&rl/(S.bRet+1)>retDia*0.6?rx+rl*(i+1)/(S.bRet+1):at.p?alongOf(at.p):clampA(gx);
      {const u=usedA[f]||(usedA[f]=[]),step=flexOD(retDia)+2,lo=rx+mg,hi=rx+rl-mg;let k=0;while(k<4&&u.some(v=>Math.abs(v-a)<step-0.5)){a=a+(a+step<=hi?step:-step);a=Math.max(lo,Math.min(hi,a));k++}u.push(a)}
      let cc,cax;if(f==='top'){cc=[a,Dd/2,S.bRetH+zU];cax=[0,0,1]}else if(f==='back'){cc=[a,0,czS+zU];cax=[0,-1,0]}else if(f==='front'){cc=[a,Dd,czS+zU];cax=[0,1,0]}
      else{const n=usedA.end.length,yo=n>1?(n%2?1:-1)*Math.min(Dd/2-flexOD(retDia)/2,(flexOD(retDia)+2)/2):0;cc=[outX,Dd/2+yo,czS+zU];cax=[odir,0,0]}
      rsvg+=`<g class="boot part" data-boot="g${i}" data-part="ret">${chD?chaseBox(gx-cbw/2,gy-cbd/2,cbw,cbd,zF,zCT,AT,{lab:LOD,collar:retDia,labs:chLabs}):deep(8)?buriedRing(gx,gy,flexOD(retDia)/2,zS,AT,!DUCTOK&&ductRec('ret').c==='off'):isoBoot(gx,gy,zF,24,'ret',retDia)+bootSkirt(gx,gy,Math.max(24,retDia+6),8,zF,AT,retDia)}</g>`;
      const sunkR=!chD&&deep(8)&&ductCond('ret').c!=='off',sz=sz0,rise=cax[2]>0?Math.max(4,Math.min(18,roomAt(gx,gy,cc,sz))):Math.max(4,Math.min(10,cc[2]-sz+6));
      const fx2=collarRun(cc,cax,retDia/2,flexRun([gx,gy,sz],[0,0,1],sunkR?0:2.5,sunkR?0.3:0.4,cc,cax,4.5,1.8,rise,retDia,'','ret','g'+i,{floor:zF+fzIns,cond:ductCond('ret'),boot:[gx,gy,zF],sel:buildSel==='ret',lk:'g'+i,nolab:i>0,...(sunkR?{sink0:2}:retJk().end),...retJk().col}),false,ductCond('ret').w==='bare'?0:flexOD(retDia)/2)+(sunkR?`<g data-boot="g${i}">${nearRim(gx,gy,flexOD(retDia)/2,zS,AT)}</g>`:'');if(cax[1]<0||cax[0]<0)rback+=fx2;else rcol+=fx2;if(deep(8)&&!chD){const L=bDrawSVG.len||{};if(L['g'+i]!=null)L['g'+i]+=zS-zF-8}}
    // butted up: the chase's box takes the return plenum's place and the unit opens straight into it (the other returns, if any, land on it).
    // ductboard extension: the return plenum is a ductboard box reaching over to the chase's box at its far end (behind it on the left, in front on the right)
    let chF='',chB='',rbox;const chButt=chOn&&hook==='butt',chBoard=chOn&&hook==='board';
    if(chButt){const ty=Math.max(cB+6,Dd),by0=(Dd-ty)/2,zT=zU+Math.max(S.bRetH,12);rbox=chaseBox(rx,by0,rl,ty,zF,zT,AT,{lab:LOD,labs:chLabs,out:right?1:-1});const lp=P(rx+rl/2,Dd/2,zT);bDrawSVG.labAt.g0=[lp[0],lp[1]-5,0]}
    else{rbox=isoBoxM(rx,0,zU,rl,Dd,S.bRetH,'foil',{dash:S.bRetType==='platform'&&!chOn,tint:'var(--ret)',tintOp:0.1,tape:S.bRetType!=='platform'||chOn});if(chBoard&&LOD)chLabs.push(lab([rx+rl/2,Dd,zU+S.bRetH*0.45],'ductboard extension',' text-anchor="middle"'));
      if(chBoard){const out=right?rx+rl:rx,dir=right?1:-1,tx=Math.max(cA+6,8),ty=Math.max(cB+6,Dd+4),bx0=dir>0?out:out-tx,by0=(Dd-ty)/2,zT=zU+Math.max(S.bRetH,12),box=chaseBox(bx0,by0,tx,ty,zF,zT,AT,{lab:LOD,labs:chLabs,out:dir});
        if(dir<0)chB=box;else chF=box;const lp=P(bx0+tx/2,by0+ty/2,zT);bDrawSVG.labAt.g0=[lp[0],lp[1]-5,0]}}
    let rS={back:'',front:''};if(zU>0&&!chButt){const xs=outX-odir*2.5,zt=zU+S.bRetH;rS=hangStrap(xs,0,Dd,zU,Math.min(zt+28,Math.max(zt+1,bDrawSVG.att.roof(xs,Dd/2)-4)))}
    rsvg+=chB+rback+rS.back+SP.pre('ret')+rbox+SP.on('ret')+rS.front+chF+rcol;if(chLabs.length)deco(1e6+1,`<g data-part="ret"${hook==='duct'?'><g data-boot="g0"':''}>${chLabs.join('')}</g>${hook==='duct'?'</g>':''}`);
    part('ret',rx+0.1,rsvg,[],[P(rx+rl/2,Dd,zU-4),chButt?`Built-in return chase (${cA}×${cB}"), the unit butted right up to its box — house air comes up the chase from the hall`:chBoard?`Ductboard extension over to the built-in return chase (${cA}×${cB}") — house air comes up the chase from the hall`:chOn?`Return plenum, with a duct from the built-in return chase (${cA}×${cB}")`:'Return plenum, '+Math.round(rl)+'×'+Math.round(Dd)+'×'+Math.round(S.bRetH)+'" — house air comes back here'],P(rx+rl/2,Dd/2,S.bRetH+zU));
    {const [fx,fl]=X(...pos.filt);
      if(S.bFilter==='cab'){const cd=S.bFiltH,ch=S.bFiltW,fy=(Dd-cd)/2;bDrawSVG.filt={vert:false,x0:fx+1,z0:zU+0.5,t:S.bFiltD,w:ch-1,yF:fy+cd,door:[fx+0.4,fx+fl-0.4,zU+0.6,zU+ch-0.6],out:Math.min(cd*0.62,18),air:right?-1:1};part('filter',fx,SP.pre('filt')+isoBoxM(fx,fy,zU,fl,cd,ch,'blue')+SP.on('filt')+filterFront(FP('y',[fx,fy+cd,zU]),fl,ch,right,LOD),[],[P(fx+fl/2,Dd,zU-4),'Filter cabinet, '+S.bFiltW+'×'+S.bFiltH+'×'+S.bFiltD+'"'+(S.bFiltCond==='dirty'?' — dirty':'')+' — '+(S.bFiltD>=4?'media filter at the unit':'1" filter at the unit')],P(fx+fl/2,Dd/2,zU+ch))}
      else part('filter',fx,SP.pre('filt')+isoBox(fx,0,zU,fl,Dd,S.bRetH,{dash:true,top:'transparent',tintTop:0,tint:'var(--ret)'})+SP.on('filt'),[],[P(fx+fl/2,Dd,zU-4),(S.bFilter==='grille1'?'1" filters at the return grilles':'No filter')+' — tap to add a cabinet here'],P(fx+fl/2,Dd/2,zU+S.bRetH))}
    // ---- unit: painted cabinet, service doors, vent, service switch ----
    // from here through the coil everything rides up on the stand: drawn at its own heights with ISO.zl lifting it, so in this stretch the platform is at -zU
    ISO.zl=zU;const roofL=(x,y)=>bDrawSVG.att.roof(x,y)-zU;
    const [ux,ul]=X(...pos.unit);const fr=v=>right?1-v:v;const gas=S.bHeat==='gas',e90=String(S.bEff)==='90';
    let usvg=SP.pre('unit')+isoBoxM(ux,0,0,ul,Dd+2,W,'paint')+SP.on('unit');const uf=unitFront(FP('y',[ux,Dd+2,0]),ul,W,{kind:S.bHeat,eff90:e90,lod:LOD,flip:right,ahSec:isAH,badge:badgeTxt(),brand:S.uBrand});usvg+=uf.s;
    // the vent: out the outlet end in the strip of the furnace that stands out past the coil (the usual spot), or up out of the side. Out the end, it stands
    // in front of the coil, so it goes on after the coil (hVent); a slab coil covers the whole end, so then it's the side
    let hVent='';
    if(gas){const k=right?-1:1,xe=right?ux:ux+ul,gap=S.bVent!=='side'&&S.bCoil!=='slab';let vs,vx,vy,xb;
      if(gap){vy=Dd-1;// a short run out of the end, an elbow, then up
        if(!e90){vx=xe+k*5;const zv=W-3.4;vs=pieceOut([['flue',sortEls(tubeEls([[xe,vy,zv],[vx,vy,zv],[vx,vy,zv+3]],2.4,'galvT'))+isoStack(vx,vy,zv+3,W+37-zv,2.4,'galvT',[[6,0.55,2.62],[(W+40-zv)*0.5,0.55,2.62]],{bore:0.72})]])}
        else{vx=xe+k*3.6;xb=xe+k*7.4;const za=W-2.6,one=(x,zz,tt)=>sortEls(tubeEls([[xe,vy,zz],[x,vy,zz],[x,vy,zz+1.8]],1.19,'pvc',{hub:1.4,hl:1.6,primer:1,primerA:1}))+isoStack(x,vy,zz+1.8,tt-zz-1.8,1.19,'pvc',[[10,1.8,1.42],[26,1.8,1.42]],{primer:1,bore:0.82});
          vs=pieceOut([['exhaust',one(vx,za,W+40)],['intake',one(xb,za-3.6,W+34)]])}}
      else{vx=xe-k*(e90?9:6);vy=Dd*0.78;xb=vx+5.2*k;vs=ventStack(vx,vy,W,40,e90,k)}// lying down, the side is the top: near the outlet end, where the inducer is
      const b=P(vx,vy,W+40);
      if(e90&&LOD)vs+=subLab('exhaust',lab([vx-2.4*k,vy,W+33],'exhaust',k>0?' text-anchor="end"':''))+subLab('intake',lab([xb+2.4*k,vy,W+27],'combustion air in',k>0?'':' text-anchor="end"'));
      else if(e90?cstat('exhaust')==='ok'&&cstat('intake')==='ok':cstat('flue')==='ok')vs+=`<text class="lab" x="${(b[0]+(e90?11:6)).toFixed(1)}" y="${(b[1]+3).toFixed(1)}" style="font-size:8.5px">${e90?'PVC vent':'flue'}</text>`;
      if(gap)hVent=asmG('vent',vs);else usvg+=asmG('vent',vs)}
    const swx=ux+ul*fr(0.1);usvg+=asmG('elec',pieceOut([['disconnect',serviceSwitch(swx,2.5,W,roofL(swx,3.5)-1),1]]));
    if(LOD){const tx=ux+ul*fr(0.3),ty=Dd*0.72;usvg+=asmG('elec',pieceOut([['tstat',isoCyl([tx,ty,W-0.1],[tx,ty,W+0.35],0.55,'black')+isoHose([[tx,ty,W+0.2],[tx,ty,W+7],[tx,ty+5,W+7],[tx,ty+5,Math.max(W+10,Math.min(W+26,roofL(tx,ty+5)-1))]],0.24,PAL.tstat,{bend:3})]]))}// thermostat wire up to the rafters
    let fTrap=null;if(LOD&&gas&&e90){const xf=ux+ul*(right?0.36:0.515);fTrap=furnaceTrap(xf,Dd+2,2.5,'y');usvg+=asmG('drain',pieceOut([['ftrap',fTrap.svg]]));fTrap.lab=subLab('ftrap',lab([xf+1.3,Dd+2,6.2],'furnace trap'))}
    let gasSvg='',gasUnd='';if(LOD){if(gas&&!zU)gasSvg=asmG('gas',gasTrain(right?ux+2.3:ux+ul-2.3,Dd+2,W,right?-1:1));
      else if(gas){ISO.zl=0;const gt=gasTrainUnder(right?ux+9:ux+ul-9,Dd-1.5,zU,Dd+2,right?-1:1);ISO.zl=zU;gasSvg=asmG('gas',gt.front);gasUnd=asmG('gas',gt.under)}// drawn in the room's own heights
      usvg+=lab([ux+uf.lA[0],Dd+2,uf.lA[1]],'blower',' text-anchor="middle"')+lab([ux+uf.lB[0],Dd+2,uf.lB[1]],gas?'burners':'heat strips',' text-anchor="middle"')+asmG('elec',subLab('disconnect',lab([swx+(right?-3:3),2.5,W+7],'disconnect',right?' text-anchor="end"':'')))}
    part('unit',ux,usvg,[],[P(ux+ul/2,Dd+2,-4),unitWord()+', '+W+'" cabinet'+unitAge()+', '+(S.bFlow==='left'?'horizontal right (discharges right)':'horizontal left (discharges left)')+' — the blower lives here'],P(ux+ul/2,(Dd+2)/2,W));
    if(gasSvg)part('unit',Math.max(ux+0.01,lipOrder+0.1),gasSvg,[],null);// gas piping sits in front of the pan lip, so it goes on after it
    // the heater feet under the cabinet (an air handler's span its coil section too), and the gas pipe where it runs in under the front edge: both go on
    // ahead of the cabinet that sits on them
    if(zU>0){const [c0,c1]=X(...pos.coil),sx0=isAH?Math.min(ux,c0):ux,sL=isAH?Math.max(ux+ul,c0+c1)-sx0:ul;part('unit',sx0-0.2,heaterFeet(sx0,sL,Dd+2,-zU)+gasUnd,[],null)}
    if(transL){const [tx,tl]=X(...pos.trans);
      // unit outlet rectangle (at the unit end) and coil inlet rectangle (at the coil end), corners: bottom-far, top-far, top-near, bottom-near
      const slb=S.bCoil==='slab',oy0=0,oD=Dd-4,tcD=slb?Dd+6:oD,tcH=slb?W+6:W,ty0=slb?(Dd+2-tcD)/2:oy0,tz0=slb?-1.5:0;// from the furnace's air opening (not its whole end)
      const xu=right?tx+tl:tx,xc=right?tx:tx+tl;
      const ra=[[xu,oy0,0],[xu,oy0,W],[xu,oy0+oD,W],[xu,oy0+oD,0]],rb=[[xc,ty0,tz0],[xc,ty0,tz0+tcH],[xc,ty0+tcD,tz0+tcH],[xc,ty0+tcD,tz0]];
      let ts=SP.pre('transU')+SP.pre('transC')+isoTaper(ra,rb,[[1,0.04],[2,0.12]],{top:'var(--m-galv-t)'});
      if(LOD){// sheet-metal screws along both joints
        let sc='';for(let k=1;k<6;k++){const z=W*k/6,zc=tz0+tcH*k/6;[[xu,oy0+oD,z],[xc,ty0+tcD,zc]].forEach(q=>{const [x,y]=P(...q);sc+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".38" fill="#8d959d" stroke="#30353a" stroke-width=".12"/>`})}ts+=sc}
      part('trans',tx,ts+SP.on('transU')+SP.on('transC'),[],[P(tx+tl/2,Dd+1,-4),'Transition, '+W+'×'+Math.round(oD)+' unit outlet to '+Math.round(tcH)+'×'+Math.round(tcD)+' coil'],P(tx+tl/2,Dd/2,W))}
    // ---- coil: cased cabinet, access panel with a window onto the coil, drains with their trap and switches, line set ----
    // coil cross-section: a cased A / N coil is as wide as the furnace but shallower (about 21" on a 28" furnace), set flush with its back over the air
    // opening, so the front of the furnace stands out past it; a slab coil cabinet is bigger both ways
    const big=S.bCoil==='slab'&&!isAH,cas=!isAH&&!big,cD=big?Dd+6:cas?Dd-4:Dd+2,cH=big?W+6:W,cy0=big?(Dd+2-cD)/2:0,cz0=big?-1.5:0;// a cased coil: the furnace's width but shallower, flush with its back over the air opening
    const [cx,cl]=X(...pos.coil);const dy=cy0+cD,dx=cx+cl*0.3;const lu=(right?[3.4,1.3]:[cl-3.4,cl-1.3]),lv=cH-3.6;
    let csvg=SP.pre('coil')+isoBoxM(cx,cy0,cz0,cl,cD,cH,'paint')+SP.on('coil')+coilFront(FP('y',[cx,dy,cz0]),cl,cH,S.bCoil,{lod:LOD,flip:right,gap:5,lines:[[lu[0],lv,0.95],[lu[1],lv,0.3]],inner:LOD&&!bDrawSVG.lite?(sl,w,id)=>meterDev([cx,dy,cz0],w,sl,right,lv,id,right?2.2:5.6):null});
    if(zU>0&&!isAH){const xs=cx+cl*0.45,zt=cz0+cH,st=hangStrap(xs,cy0,cy0+cD,cz0,Math.min(zt+28,Math.max(zt+1,roofL(xs,cy0+cD/2)-4)));csvg=st.back+csvg+st.front}// up on a stand the coil hangs from a strap to the attic wood, clear of the drains and the line set
    {let cdet='';const pr={hub:0.86,primer:1};const adapter=p=>[vdep(p),isoCyl(p,vadd(p,[0,1,0],0.9),0.92,'pvc',{hex:1})];
      const T=(arr,sub,asm)=>{arr.forEach(e=>{e[2]=sub;if(asm)e[3]=asm});return arr};
      const insOn=cstat('drainins')!=='missing';
      if(!LOD){cdet+=asmG('drain',(insOn?isoTubeRun([[dx,dy+0.6,3],[dx,dy+16,3],[dx,dy+16,-1-zU]],1.15,'foam'):isoTubeRun([[dx,dy,3],[dx,dy+16,3],[dx,dy+16,-1-zU]],0.62,'pvc',{hub:0.86}))+lab([dx+2,dy+18,0],'drain'),'primary')}
      else{const els=[],gh=[],fo=[],noTrap=cstat('ptrap')==='missing',noSw=cstat('float1')==='missing';
        // a stretch of pipe with its insulated spans: Armaflex over the pipe, or drawn faint where it belongs when it's missing; by() names each piece
        // fx: foamEls' soft ends, and fx.hide = pipe hidden past the foam (under the trap's sleeve)
        const run=(pts,o,ints,by,fx={})=>{const pipe=tubeEls(pts,0.62,'pvc',{...o,skip:insOn?(fx.hide||ints):[]}),foam=foamEls(pts,ints,1.15,fx);pipe.forEach(e=>{e[2]=by(e[4]||{})});
          if(insOn){foam.forEach(e=>{e[2]='drainins';e[5]=by(e[4]||{})});els.push(...pipe,...foam)}else{els.push(...pipe);fo.push(...foam)}};
        const tail=p=>zU>0?[p,[p[0],dy+50,p[2]],[p[0],dy+50,0.6-zU],[p[0],dy+62,0.6-zU]]:[p,[p[0],dy+60,p[2]]];// up on a stand the line runs out, then down to the platform
        const pri=()=>'primary',e1=noSw?0:0.35;// the foam stops short of the switch, or runs on when there isn't one
        // the open tee is the vent / cleanout (left bare); under it, on a short nipple, the one-piece molded trap, and its outlet carries the line on level.
        // The trap is insulated: one sleeve of foam from right under the tee, around the U, to where it butts the line's foam at the outlet (only the trap's
        // inlet socket is drawn under it, holding its place); with no insulation the whole trap shows, the sleeve faint over it. A missing trap is drawn faint
        // where it belongs and the line runs straight
        const V=S.bDrainValve?3:0,tY=dy+6+V;// a ball valve at the coil pushes the trap out 3"
        const vent=[...teeEls([dx,tY,3],[0,0,1],[0,-1,0],'pvc',0.86,{plain:1,h:1.15}),...tubeEls([[dx,tY,4.15],[dx,tY,7.4]],0.62,'pvc',{...pr,primerA:1,openB:true})];
        const pt=pTrap([dx,tY,1.35],[0,1,0]),zO=pt.zO,trap=[...vent,...tubeEls([[dx,tY,1.85],[dx,tY,1.35]],0.62,'pvc',{...pr,primerA:1,primerB:1}),...pt.els];
        els.push(T([adapter([dx,dy,3])],'primary')[0]);let y0=dy+0.9;// where the pipe out of the coil (or out of the valve) starts
        if(V){run([[dx,dy+0.9,3],[dx,dy+1.9,3]],{...pr,primerA:1,primerB:1},[],pri);els.push(...T(pvcValveEls([dx,dy+3.35,3],[0,1,0]),'dvalve'));y0=dy+4.8}
        if(!noTrap){const l=tY-1.15-y0;run([[dx,y0,3],[dx,tY-1.15,3]],{...pr,primerA:1,primerB:1},[[0.35,l-0.35]],pri);els.push(...T(insOn?[...vent,pt.els[1]]:trap,'ptrap'));
          const sleeve=[pt.dIn+0.1,isoBend([[dx,tY,1.85],...pt.spine.slice(1)],1.15,'foam',{faceA:1,bore:0.55,boreFill:'#eceef1'})];
          if(insOn){sleeve[2]='drainins';sleeve[5]='ptrap';els.push(sleeve)}else fo.push(sleeve);
          const op=[pt.out,[dx,dy+32.4,zO]];run(op,{...pr,primerA:1,primerB:1},[[0,plen(op)-e1]],pri,{softA:1})}
        else{const sp=[[dx,y0,3],[dx,dy+18,3],[dx,dy+18,zO],[dx,dy+32.4,zO]];run(sp,{...pr,primerA:1,primerB:1},[[0.35,plen(sp)-e1]],pri);gh.push(['ptrap',sortEls(trap)])}
        const sw=ss1Els([dx,dy+34,zO],[0,1,0]);
        if(noSw){run([[dx,dy+32.4,zO],[dx,dy+35.6,zO]],{...pr,primerA:1,primerB:1},[[0,3.2]],pri);gh.push(['float1',sortEls(sw)])}else els.push(...T(sw,'float1'));
        if(fTrap){// a condensing furnace's drain tees into the primary downstream of the coil's trap and switch
          const yJ=dy+46,o=fTrap.out,sg=Math.sign(o[0]-dx)||-1,l1=yJ-1.15-(dy+35.6);
          run([[dx,dy+35.6,zO],[dx,yJ-1.15,zO]],{...pr,primerA:1,primerB:1},[[e1,l1-0.35]],pri);els.push(...T(teeEls([dx,yJ,zO],[0,1,0],[sg,0,0],'pvc',0.86,{plain:1,h:1.15}),'primary'));
          {const tp=tail([dx,yJ+1.15,zO]);run(tp,{...pr,primerA:1,openB:true},[[0.35,plen(tp)-1.6]],pri)}
          els.push(...T(tubeEls([[o[0],yJ,zO],[dx+sg*1.15,yJ,zO]],0.62,'pvc',{...pr,primerB:1}),'ftrap'));
          deco(lipOrder+0.05,`<g data-part="unit" class="part">${asmG('drain',isoTubeRun([o,[o[0],yJ,o[2]],[o[0],yJ,zO]],0.62,'pvc',{...pr,primerA:1}),'ftrap')}</g>`);
          deco(9e5,`<g data-part="unit" class="part">${asmG('drain',subLab('ftrap',lab([(o[0]+dx)/2,yJ+1,3.2],'furnace drain',' text-anchor="middle"'))+fTrap.lab,'ftrap')}</g>`)}
        else{const tp=tail([dx,dy+35.6,zO]);run(tp,{...pr,primerA:1,openB:true},[[e1,plen(tp)-1.6]],pri)}
        if(fo.length){fo.forEach(e=>{e[2]=undefined});gh.push(['drainins',sortEls(fo)])}// no insulation: show where it belongs
        const sx=dx+7,ss2=[adapter([sx,dy,5.5]),...ss2Els([sx,dy+0.9,5.5],[sx,dy+5,5.5])];
        if(S.bSec==='line')els.push(...T(ss2,'float2'));
        else if(S.bSec==='pan')els.push(...T([adapter([sx,dy,5.5]),...tubeEls([[sx,dy+0.9,5.5],[sx,dy+5,5.5],[sx,dy+5,0.5-zU]],0.62,'pvc',{...pr,primerA:1})],'secline','pan'));
        else{els.push(T([[vdep([sx,dy,5.5]),isoCyl([sx,dy,5.5],[sx,dy+0.7,5.5],0.62,'pvc',{hex:1})]],'float2')[0]);gh.push(['float2',sortEls(ss2)])}// no secondary protection: show where the switch belongs
        cdet+=asmG('drain',elsOut(els,gh)+subLab('float1',lab([dx+6,dy+30,9.5],'primary safety switch'))+(S.bSec==='line'?subLab('float2',lab([sx+4,dy+7,11],'secondary safety switch')):'')+subLab('ptrap',lab([dx+2.2,tY+1.2,pt.bot-1.2],'P-trap'))+subLab('primary',lab([dx+2,dy+62,zU>0?3.6-zU:3],'primary drain'))+(V?subLab('dvalve',lab([dx-1.3,dy+3.35,5.7],'drain valve',' text-anchor="end"')):'')+(insOn?subLab('drainins',lab([dx+2.2,dy+42,-1.8],'drain insulation')):''));
        csvg+=lab([cx+cl*0.5,dy,cz0+cH+4],'evaporator',' text-anchor="middle"')}
      // line set: insulated suction and bare liquid line out of the coil, up toward the outdoor unit
      {const z=cz0+lv,top=Math.max(z+6,Math.min(cz0+cH+20,roofL(cx+cl/2,dy+3.4)-2));let ls='';[[lu[0],0.95,PAL.foam],[lu[1],0.3,PAL.copper]].sort((a,b)=>a[0]-b[0]).forEach(([u,r,pal])=>{const x=cx+u;ls+=isoHose([[x,dy,z],[x,dy+3.4,z],[x,dy+3.4,top]],r,pal,{bend:2})});
        cdet+=asmG('lineset',pieceOut([['lineset',ls]])+(LOD?subLab('lineset',lab([cx+(lu[0]+lu[1])/2,dy+3.4,top+2.5],'line set to outdoor unit',' text-anchor="middle"')):''))}
      deco(Math.max(lipOrder,cx)+0.2,`<g data-part="coil" class="part">${cdet}</g>`)}
    if(hVent)part('unit',right?ux-0.3:Math.max(lipOrder,cx)+0.25,hVent,[],null);
    part('coil',cx,csvg,[],[P(cx+cl/2,Dd,-4),(isAH?{casedA:'A-coil',N:'N-coil',slab:'Slab coil'}[S.bCoil]+' inside the air handler':BLAB.bCoil[S.bCoil])+' — where the air gets cooled'],P(cx+cl/2,Dd/2,W));
    ISO.zl=0;// back to the room's own heights
    // ---- supply plenum: ductboard with taped seams, starting collars with dampers, flex runs, ceiling boxes ----
    const [px,pl]=X(...pos.plenum);const ph=plenZ(),pD=cas?cD:Dd;const dir=right?-1:1;// the plenum is built to the coil
    let back='',front='',boots=[];
    // sort every run into the side its boot lands on, then space the boots out evenly so nothing stacks
    const groups={near:[],far:[],end:[]};
    T.forEach((t,i)=>{const side=t.face==='far'?'far':t.face==='near'?'near':t.face==='end'?'end':(i%2?'near':'far');groups[side].push(t)});
    const slot=(k,n,x0,x1)=>n<=1?(x0+x1)/2:x0+(x1-x0)*k/(n-1);
    const mx=v=>right?2*px+pl-v:v;// the default spread follows the discharge side
    groups.far.forEach((t,k)=>{t.B=[mx(slot(k,groups.far.length,px-30,px+pl+50)),-62-(k%2)*18,zF+8.5]});
    groups.near.forEach((t,k)=>{t.B=[mx(slot(k,groups.near.length,px+pl*0.45,px+pl+70)),Dd+50+(k%2)*22,zF+8.5]});
    groups.end.forEach((t,k)=>{const ex=right?px:px+pl;t.B=[ex+dir*(50+k*10),Dd/2+(k%2?34:-34),zF+8.5]});
    let damperLab=false;const wyes=[];
    bDrawSVG.deck=[aX0,deckY0,aX1,deckY0+deckD];// the attic floor as drawn: where a box or a grille can go
    bDrawSVG.faceAt=(f,pos)=>{const along=px+pl*pos;return f==='far'?{c:[along,0,zU+ph/2],ax:[0,-1,0]}:f==='top'?{c:[along,pD/2,zU+ph],ax:[0,0,1]}:f==='near'?{c:[along,pD,zU+ph/2],ax:[0,1,0]}:{c:[right?px:px+pl,pD/2,zU+ph/2],ax:[dir,0,0]}};
    T.forEach(t=>{const r=t.size/2;const along=px+pl*t.pos;const ov=S.bPos[t.id];if(ov)t.B=[ov[0],ov[1],zF+8.5];const B=t.B;let c,ax;
      if(t.face==='far'){c=[along,0,zU+ph/2];ax=[0,-1,0]}else if(t.face==='top'){c=[along,pD/2,zU+ph];ax=[0,0,1]}else if(t.face==='near'){c=[along,pD,zU+ph/2];ax=[0,1,0]}else{c=[right?px:px+pl,pD/2,zU+ph/2];ax=[dir,0,0]}
      const RR=supplyRun(t,c,ax,B,{fz:zF+fzIns,bz:zF,ez:deep(6)?zS:null,atr:AT,rise:{far:22,top:26,near:20,end:18}[t.face],ctr:[total/2,Dd/2],damp:LOD,others:T.filter(x=>x!==t).map(x=>S.bPos[x.id]||x.B),keep:[-10,-14,total+10,Dd+36],deck:[deckX0,deckY0,deckX0+deckL,deckY0+deckD]}),svg=RR.svg;if(RR.wye)wyes.push(RR.wye);
      if(vdep(ax)<0)back+=svg;else{front+=svg;if(LOD&&!damperLab&&t.face!=='end'&&!plookOn()){damperLab=true;const m=vadd(c,ax,2.3);front+='<g class="suplab">'+lab(t.face==='top'?[m[0]+r+1.5,m[1]+2,m[2]+3]:[m[0]+r+1.5,m[1],m[2]+r+3],'damper')+'</g>'}}
      RR.boots.forEach(bt=>boots.push({...bt,o:bt.b[0]+bt.b[1]}))});
    bDrawSVG.bootZ=zF;bDrawSVG.bootMap={};boots.forEach(bt=>bDrawSVG.bootMap[bt.id]=bt.b);bDrawSVG.zMap={};wyes.forEach(w=>{bDrawSVG.bootMap[w.id]=w.pos;bDrawSVG.zMap[w.id]=w.z});for(let i=0;i<S.bRet;i++){const ov=S.bPos['g'+i];bDrawSVG.bootMap['g'+i]=ov?ov:[rx+rl/2+(right?1:-1)*(46+i*8),-52-i*40]}
    boots.forEach(bt=>deco(bt.o-200,`<g class="boot part" data-boot="${bt.id}" data-part="plenum">${deep(6)?buriedRing(bt.b[0],bt.b[1],flexOD(bt.dia)/2,zS,AT,!DUCTOK&&ductRec(bt.id).c==='off'):isoBoot(bt.b[0],bt.b[1],zF,12,'sup',bt.dia)+bootSkirt(bt.b[0],bt.b[1],Math.max(12,bt.dia+4),6,zF,AT,bt.dia)}</g>`));
    part('plenum',px-0.5,back,[],null);
    let pS={back:'',front:''};if(zU>0){const xs=right?px+2.5:px+pl-2.5,zt=zU+ph;pS=hangStrap(xs,0,pD,zU,Math.min(zt+28,Math.max(zt+1,bDrawSVG.att.roof(xs,pD/2)-4)))}
    const PC=plenCut({x0:px,y0:0,z0:zU,L:pl,D:pD,H:ph,horiz:true,right,down:false,LOD,T});bDrawSVG.pcut=PC;// (v155) its condition, and the cut that shows its inside
    part('plenum',px,pS.back+SP.pre('plen')+isoBoxM(px,0,zU,pl,pD,ph,'foil',{tint:'var(--accent)',tintOp:0.07,tape:1})+SP.on('plen')+PC.svg+PC.tags+pS.front+front,[],[P(px+pl/2,Dd,zU-4),'Supply plenum, '+fitTxt(plenFit())+' — the ducts to each room start here'],P(px+pl/2,pD/2,zU+ph));
    deco(9e5+0.4,SP.flag());// missing: one flag round the sealed joints
    // airflow arrow along the front edge of the deck
    const [a1x,a1y]=P(right?total:0,Dd+92,-1),[a2x,a2y]=P(right?0:total,Dd+92,-1);const ang=Math.atan2(a2y-a1y,a2x-a1x);const ah=`M${a2x} ${a2y}L${a2x-9*Math.cos(ang-0.5)} ${a2y-9*Math.sin(ang-0.5)}L${a2x-9*Math.cos(ang+0.5)} ${a2y-9*Math.sin(ang+0.5)}Z`;
    deco(-9e4,`<path class="arrowline" d="M${a1x} ${a1y}L${a2x} ${a2y}"/><path class="arrow" d="${ah}"/><text class="lab" x="${(a1x+a2x)/2}" y="${(a1y+a2y)/2+12}" text-anchor="middle" style="fill:var(--accent);font-weight:700">air flow</text>`);
  } else {
    const L=W,Dd=D+8,vat=!down&&S.bLoc==='attic';let z=0;const H={ret:S.bRetH,filt:filtL,unit:isAH?(S.bHeat==='ahhp'?28:26):33,trans:transL,coil:isAH?(S.bCoil==='slab'?14:22):(S.bCoil==='slab'?10:24),plenum:S.bPlenL};
    const order=isAH?(down?['plenum','trans','unit','coil','filt','ret']:['ret','filt','coil','unit','trans','plenum']):down?['plenum','coil','trans','unit','filt','ret']:['ret','filt','unit','trans','coil','plenum'];const zs={};
    const tight=isAH?(down?'unit':'coil'):'';order.forEach(k=>{zs[k]=z;z+=H[k]+(H[k]&&k!==tight?1:0)});
    // vertical in the attic: the stack stands on a platform over the insulation like a horizontal unit, the roof raised to clear it; the ducts drop to the attic floor
    const AT=atticView(),aH=(HEADRM[AT.head]||HEADRM.avg).h,insTop=AT.ins==='none'||down?0:AT.inch,jh=joistOf(AT).h,fzIns=Math.max(insTop-2,jh);bDrawSVG.att=null;
    const zF=vat?-1.2-Math.max(insTop,jh):0,zS=zF+insTop,deep=h=>vat&&zS>zF+h+1;
    const ceilZ=vat?zF:down?-1:Math.max(84,zs.plenum+6);// ceiling the plenum punches through (in the attic: the attic floor)
    const xRg=vat?L/2:(-70+L+110)/2,xE0=xRg-200,xE1=xRg+200,deckX0=-90,deckL=L+180,deckY0=-112,deckD=220;
    const chOn=vat&&chaseOn(),hook=S.bChaseHook,[cA,cB]=chaseDim(),chButt=chOn&&hook==='butt',chBoard=chOn&&hook==='board',bdX=26,zCT=zS+10;
    if(vat){const aHF=Math.max(aH-zF,z-zF+24),sA=aHF/(xRg-xE0),sB=aHF/(xE1-xRg);bDrawSVG.att={z0:zF,top:insTop,rest:fzIns,tight:lowHead(AT.head),low:lowHead(AT.head),key:[zF,xRg,xE0,xE1,sA,sB].map(v=>Math.round(v*1000)).join(','),roof:(x,y)=>zF+(x<=xRg?Math.max(0,(x-xE0)*sA):Math.max(0,(xE1-x)*sB))};
      deco(-1e6+2.5,`<g class="part atticp" data-part="attic">${atticGableSVG('y',deckY0,xE0,xE1,xRg,aHF,zF,AT,LOD,null,aHF+zF>aH+1?aHF+zF:0)}</g>`);
      deco(-1e6+3,`<g class="attdeco">${atticFloorSVG(xE0,deckY0,xE1-xE0,deckD,zF,null,AT,{top:1})}</g>`);
      deco(-1e6+3.1,`<g class="attdeco">${atticJoistsSVG(xE0,deckY0,xE1-xE0,deckD,zF,null,AT,{LOD})}</g>`);
      deco(-1e6+3.2,`<g class="part atticp" data-part="attic">${atticFloorSVG(xE0,deckY0,xE1-xE0,deckD,zF,null,AT,{ruler:LOD?[L+44,Dd+64]:null,label:LOD?[L+70,deckY0+deckD,zF-6]:null})}</g>`);
      // the platform: under the stack and out front for service; standing on the chase's box, only the service side; with a ductboard extension, under that too
      deco(-1e6+3.3,chButt?plywood(-12,Dd+4,L+40,32,1):plywood(chBoard?-bdX:-12,-12,(chBoard?bdX:12)+L+28,Dd+46,1));
      deco(-1e6+3.4,`<g class="attdeco">${atticRidge(xRg,deckY0,deckY0+deckD,aHF,zF)}</g>`)}
    else{
    // closet floor + ceiling planes
    deco(-1e6,isoPlane(-40,-40,-0.5,L+80,Dd+80,'var(--bg2)',0.6));
    const aHF=aH+Math.max(insTop,joistOf(AT).h);
    if(!down){const sA=aHF/(xRg-xE0),sB=aHF/(xE1-xRg);bDrawSVG.att={z0:ceilZ,top:insTop,rest:Math.max(insTop-2,joistOf(AT).h),tight:lowHead(AT.head),low:lowHead(AT.head),key:[ceilZ,xRg,xE0,xE1,sA,sB].map(v=>Math.round(v*1000)).join(','),roof:(x,y)=>ceilZ+(x<=xRg?Math.max(0,(x-xE0)*sA):Math.max(0,(xE1-x)*sB))};
      deco(-1e5-0.5,`<g class="part atticp" data-part="attic">${atticGableSVG('y',-80,xE0,xE1,xRg,aHF,ceilZ,AT,LOD,[-70,L+110])}</g>`);
      deco(-1e5+0.1,`<g class="attdeco">${atticFloorSVG(-70,-80,L+180,78,ceilZ,null,AT,{top:1})+atticFloorSVG(L+8,-2,100,Dd+70,ceilZ,null,AT,{top:1})}</g>`);
      deco(-1e5+0.15,`<g class="attdeco">${atticJoistsSVG(-70,-80,L+180,78,ceilZ,null,AT,{LOD,jy:-80})+atticJoistsSVG(L+8,-2,100,Dd+70,ceilZ,null,AT,{LOD,jy:-80})}</g>`);
      deco(-1e5+0.2,`<g class="part atticp" data-part="attic">${atticFloorSVG(-70,-80,L+180,78,ceilZ,null,AT,{near:[-70,L+8],jy:-80})+atticFloorSVG(L+8,-2,100,Dd+70,ceilZ,null,AT,{ruler:LOD?[L+92,Dd+56]:null,jy:-80})}</g>`);
      deco(-1e5+0.3,`<g class="attdeco">${atticRidge(xRg,-80,Dd+68,aHF,ceilZ)}</g>`)}
    if(!down)deco(-1e5,'<g class="attdeco">'+isoPlane(-70,-80,ceilZ,L+180,78,'var(--bg2)',0.7)+isoPlane(L+8,-2,ceilZ,100,Dd+70,'var(--bg2)',0.7)+(()=>{const a=P(-70,-2,ceilZ),b=P(L+8,-2,ceilZ),c=P(L+8,Dd+68,ceilZ);return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${c[0].toFixed(1)} ${c[1].toFixed(1)}" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 3"/><text class="lab" x="${(a[0]-4).toFixed(1)}" y="${(a[1]-4).toFixed(1)}" text-anchor="end" style="font-size:8.5px">ceiling, cut away</text>`})()+'</g>');
    }
    const rz=zs.ret;let rsvg;const plat=S.bRetType==='platform'&&!vat;const gas=S.bHeat==='gas',e90=String(S.bEff)==='90';
    // the joints the air passes through, sealed with mastic, up the stack: the return (through its filter cabinet, when there is one) to the unit, the unit
    // to the transition and the coil, the coil to the plenum. Boxes as each part draws itself
    const SP=down?{on:()=>'',pre:()=>'',flag:()=>''}:(()=>{const bx={},cab=S.bFilter==='cab',vb=S.bCoil==='slab'&&!isAH,vc=!isAH&&!vb,cL=vb?L+8:L,cD=vb?Dd+8:vc?Dd-7:Dd,cx0=(L-cL)/2,cy0=vb?(Dd-cD)/2:0,Z=k=>[zs[k],zs[k]+H[k]];
      if(!chButt)bx.ret=plat?[[-4,L+4],[-4,Dd+4],Z('ret')]:[[0,L],[0,Dd],Z('ret')];
      bx.filt=cab?[[(L-S.bFiltW)/2,(L+S.bFiltW)/2],[(Dd-S.bFiltH)/2,(Dd+S.bFiltH)/2],Z('filt'),{skip:[1]}]:[[0,L],[0,Dd],Z('filt')];// no cabinet: its spot is just the return carrying on
      bx.unit=[[0,L],[0,Dd],Z('unit'),{skip:[1]}];bx.coil=[[cx0,cx0+cL],[cy0,cy0+cD],Z('coil')];bx.plen=[[0,L],[vc?cy0:0,(vc?cy0:0)+(vc?cD:Dd)],Z('plenum')];
      if(transL){const sb=S.bCoil==='slab',tL=sb?L+8:L,tD=sb?Dd+8:Dd-7,tx0=(L-tL)/2,ty0=sb?(Dd-tD)/2:0;bx.transU=[[0,L],[0,Dd-7],Z('trans')];bx.transC=[[tx0,tx0+tL],[ty0,ty0+tD],Z('trans')]}
      const seq=[...(cab?[['ret','filt']]:[]),isAH?['filt','coil']:['filt','unit'],...(isAH?[['unit','plen']]:transL?[['unit','transU'],['transC','coil'],['coil','plen']]:[['unit','coil'],['coil','plen']])];
      return sealPlan(bx,seq,2)})();
    const vGap=gas&&S.bVent!=='side'&&S.bCoil!=='slab'&&!down,vgX=e90?2.3:2.6,vgR=vGap?vgX+(e90?1.19:2.4):-99;// the vent up off the furnace's top in front of the coil: its x and its right edge
    const VDEF=i=>[[-36,Dd+44],[-56,Dd*0.4],[-58,-34]][i]||[-58-i*12,Dd*0.4+i*24];// where a return's grille starts out in the attic: front left, left, back left
    if(vat){// the return box under the unit, with flex coming up out of the ceiling grilles into its sides (or the chase's box itself, the unit standing on it)
      const bx0=chButt?-4:0,by0=chButt?-4:0,bxL=chButt?L+8:L,byD=chButt?Dd+8:Dd,cz=rz+H.ret/2,cap=n=>Math.max(1,Math.floor(n/(flexOD(retDia)+2)));
      const F={px:{ax:[1,0,0],len:byD,c:t=>[bx0+bxL,by0+byD*t,cz]},nx:{ax:[-1,0,0],len:byD,c:t=>[bx0,by0+byD*t,cz]},py:{ax:[0,1,0],len:bxL,c:t=>[bx0+bxL*t,by0+byD,cz]},ny:{ax:[0,-1,0],len:bxL,c:t=>[bx0+bxL*t,by0,cz]}};
      const W2=[],cnt={px:0,nx:0,py:0,ny:0};if(chBoard)cnt.nx=99;// the extension takes the left side
      for(let i=0;i<S.bRet;i++){if(i===0&&chOn&&hook!=='duct')continue;const ov=S.bPos['g'+i],[gx,gy]=ov||VDEF(i);
        const ex=gx>bx0+bxL?gx-bx0-bxL:gx<bx0?bx0-gx:0,ey=gy>by0+byD?gy-by0-byD:gy<by0?by0-gy:0,fx=gx>bx0+bxL/2?'px':'nx',fy=gy>by0+byD/2?'py':'ny';
        const pk={front:'py',back:'ny',left:'nx',right:'px'}[((S.bRetAt||{})['g'+i]||{}).f];
        let f=ey>=ex?fy:fx;const alt=f===fy?fx:fy;if(pk&&!(chBoard&&pk==='nx'))f=pk;else if(cnt[f]>=cap(F[f].len))f=cnt[alt]<cap(F[alt].len)?alt:Object.keys(cnt).filter(k=>!(chBoard&&k==='nx')).sort((u,v)=>cnt[u]/cap(F[u].len)-cnt[v]/cap(F[v].len))[0];cnt[f]++;W2.push({i,gx,gy,f})}
      let rboot='',rback='',rcol='';const cbw=Math.max(cA+6,flexOD(retDia)+4),cbd=Math.max(cB+6,flexOD(retDia)+4),chLabs=[];
      for(const w of W2){const {i,gx,gy,f}=w,on=W2.filter(u=>u.f===f).sort((u,v)=>(F[f].ax[0]?u.gy-v.gy:u.gx-v.gx)),k=on.indexOf(w),cc=F[f].c((k+1)/(on.length+1)),cax=F[f].ax,chD=i===0&&chOn;
        rboot+=`<g class="boot part" data-boot="g${i}" data-part="ret">${chD?chaseBox(gx-cbw/2,gy-cbd/2,cbw,cbd,zF,zCT,AT,{lab:LOD,collar:retDia,labs:chLabs}):deep(8)?buriedRing(gx,gy,flexOD(retDia)/2,zS,AT,!DUCTOK&&ductRec('ret').c==='off'):isoBoot(gx,gy,zF,24,'ret',retDia)+bootSkirt(gx,gy,Math.max(24,retDia+6),8,zF,AT,retDia)}</g>`;
        const sunkR=!chD&&deep(8)&&ductCond('ret').c!=='off',sz=chD?zCT+2.2:deep(8)?zS:zF+8,rise=Math.max(4,Math.min(14,cc[2]-sz+2));
        const fx2=collarRun(cc,cax,retDia/2,flexRun([gx,gy,sz],[0,0,1],sunkR?0:2.5,sunkR?0.3:0.4,cc,cax,4.5,1.8,rise,retDia,'','ret','g'+i,{floor:zF+fzIns,cond:ductCond('ret'),boot:[gx,gy,zF],sel:buildSel==='ret',lk:'g'+i,nolab:w!==W2[0],...(sunkR?{sink0:2}:retJk().end),...retJk().col}),false,ductCond('ret').w==='bare'?0:flexOD(retDia)/2)+(sunkR?`<g data-boot="g${i}">${nearRim(gx,gy,flexOD(retDia)/2,zS,AT)}</g>`:'');
        if(vdep(cax)<0)rback+=fx2;else rcol+=fx2;if(deep(8)&&!chD){const Ln=bDrawSVG.len||{};if(Ln['g'+i]!=null)Ln['g'+i]+=zS-zF-8}}
      let box;
      if(chButt){box=chaseBox(bx0,by0,bxL,byD,zF,rz+H.ret,AT,{lab:LOD,labs:chLabs,out:-1});const lp=P(L/2,byD+by0,(Math.max(zS,zF)+rz+H.ret)/2);bDrawSVG.labAt.g0=[lp[0],lp[1],0]}
      else{box=isoBoxM(0,0,rz,L,Dd,H.ret,'foil',{tint:'var(--ret)',tintOp:0.1,tape:1});
        if(chBoard){const tx=Math.max(cA+6,8),ty=Math.max(cB+6,Dd+4),cx0=-bdX-tx,cy0=(Dd-ty)/2,zT=Math.max(rz+H.ret,12);
          box=chaseBox(cx0,cy0,tx,ty,zF,zT,AT,{lab:LOD,labs:chLabs,out:-1})+isoBoxM(-bdX,0,rz,bdX,Dd,H.ret,'foil',{tint:'var(--ret)',tintOp:0.05,tape:1})+box;if(LOD)chLabs.push(lab([-bdX/2,Dd,rz+H.ret*0.45],'ductboard extension',' text-anchor="middle"'));
          const lp=P(cx0+tx/2,cy0+ty/2,zT);bDrawSVG.labAt.g0=[lp[0],lp[1]-5,0]}}
      rsvg=rboot+rback+box+SP.on('ret')+rcol;if(chLabs.length)deco(1e6+1,`<g data-part="ret"${hook==='duct'?'><g data-boot="g0"':''}>${chLabs.join('')}</g>${hook==='duct'?'</g>':''}`);
      part('ret',rz,rsvg,[],[P(L/2,Dd,rz-4),chButt?`Built-in return chase (${cA}×${cB}"), the unit standing right on its box — house air comes up the chase from the hall`:chBoard?`Return box with a ductboard extension over to the built-in return chase (${cA}×${cB}")`:chOn?`Return box, with a duct from the built-in return chase (${cA}×${cB}")`:'Return box, '+Math.round(S.bRetH)+'" tall — the returns come up out of the ceiling into it'],P(L/2,Dd/2,rz+H.ret))}
    else{
    if(plat)rsvg=isoBoxM(-4,-4,rz,L+8,Dd+8,H.ret,'site',{tint:'var(--ret)',tintOp:0.05});else rsvg=isoBoxM(0,0,rz,L,Dd,H.ret,'foil',{tint:'var(--ret)',tintOp:0.1,tape:1});rsvg+=SP.on('ret');
    // return filter grille on the front of the platform / return box
    {const yf=Dd+(plat?4:0);rsvg+=returnGrille(FP('y',[0,yf,rz]),L*0.12,2.6,L*0.88,H.ret-2.6,LOD);const lp=P(L/2,Dd+6,rz-6);bDrawSVG.labAt.g0=[lp[0],lp[1]+10,0];rsvg+=`<text class="lab" x="${lp[0].toFixed(1)}" y="${lp[1].toFixed(1)}" text-anchor="middle" style="font-size:8.5px;fill:var(--ret);font-weight:700">filter grille</text>`}
    {let cb='';const e=plat?4:0;for(let i=1;i<S.bRet;i++){const ov=S.bPos['g'+i];const gx=ov?ov[0]:L+40+i*10,gy=ov?ov[1]:Dd/2+i*20,f=((S.bRetAt||{})['g'+i]||{}).f;
      const [c,ax]=f==='left'?[[-e,Dd/2,rz+H.ret/2],[-1,0,0]]:f==='back'?[[L/2,-e,rz+H.ret/2],[0,-1,0]]:[[L+e,Dd/2,rz+H.ret/2],[1,0,0]];
      const g=`<g class="boot part" data-boot="g${i}" data-part="ret">${isoBoot(gx,gy,0,24,'ret',retDia)}</g>`+collarRun(c,ax,retDia/2,flexRun([gx,gy,8],[0,0,1],2.5,0.4,c,ax,4.5,1.8,10,retDia,'','ret','g'+i,{floor:0,cond:ductCond('ret'),boot:[gx,gy,0],sel:buildSel==='ret',lk:'g'+i,nolab:i>1,...retJk().end,...retJk().col}),false,ductCond('ret').w==='bare'?0:flexOD(retDia)/2);
      if(ax[0]<0||ax[1]<0)cb+=g;else rsvg+=g}rsvg=cb+rsvg}
    part('ret',rz,rsvg,[],[P(L/2,Dd,rz-4),(plat?'Platform return':'Return box')+', '+Math.round(S.bRetH)+'" tall — house air comes back here'],P(L/2,Dd/2,rz+H.ret));
    }
    // emergency pan on the floor under the whole stack (second-floor closets), with its switch and drain
    if(LOD&&S.bSec==='pan'&&!down&&!chButt){const x0=-8,y0=-8,pw=L+16,pd=Dd+16,lip=2.5;
      const floor=isoBoxM(x0,y0,-0.5,pw,pd,lip,'galv')+isoPlane(x0+1,y0+1,1,pw-2,pd-2,'var(--m-galv-s)',0.6);
      deco(-0.5,`<g data-part="coil" class="part">${asmG('pan',wrapSub('auxpan',floor))}</g>`);
      const ox=bDrawSVG.cornerPan?x0+pw-5:x0+pw/2,oy=y0+pd,ps=panSwitch(x0+pw,y0+pd*0.35,1,-0.5+lip,cstat('panswitch')!=='ok');
      const lipA=isoBoxM(x0,y0+pd-1.2,-0.5,pw,1.2,lip,'galv'),lipB=isoBoxM(x0+pw-1.2,y0,-0.5,1.2,pd,lip,'galv')+isoCyl([x0,y0+pd-0.6,2],[x0+pw,y0+pd-0.6,2],0.34,'galvT')+isoCyl([x0+pw-0.6,y0,2],[x0+pw-0.6,y0+pd-1.2,2],0.34,'galvT',{noFace:1});
      const port=isoCyl([ox,oy-0.3,0.6],[ox,oy+0.8,0.6],0.92,'pvc',{hex:1}),pipe=sortEls(tubeEls([[ox,oy+0.8,0.6],[ox,oy+16,0.6]],0.62,'pvc',{hub:0.86,primer:1,primerA:1,openB:true}));
      const lf=wrapSub('auxpan',lipA)+wrapSub('panswitch',ps.inner,1)+wrapSub('auxpan',lipB)+wrapSub('panswitch',ps.outer,1)+wrapSub('edrain',port)+wrapSub('edrain',pipe,1)
        +flagsOnly({auxpan:[floor,lipA,lipB],panswitch:[ps.inner,ps.outer],edrain:[port,pipe]})+subLab('edrain',lab([ox-2,oy+17,1],'emergency drain',' text-anchor="end"'))+subLab('auxpan',lab([x0,y0+pd+3,-3],'aux pan '+pw+'×'+pd+'"'));
      deco(rz+0.05,`<g data-part="coil" class="part">${asmG('pan',lf)}</g>`)}
    if(S.bFilter==='cab'){const cw=S.bFiltW,cd=S.bFiltH,fx0=(L-cw)/2,fy0=(Dd-cd)/2;bDrawSVG.filt={vert:true,x0:fx0+0.5,z0:zs.filt+1,t:S.bFiltD,w:cw-1,yF:fy0+cd,door:[fx0+0.4,fx0+cw-0.4,zs.filt+0.6,zs.filt+H.filt-0.6],out:Math.min(cd*0.62,18),air:down?-1:1};part('filter',zs.filt,SP.pre('filt')+isoBoxM(fx0,fy0,zs.filt,cw,cd,H.filt,'blue')+SP.on('filt')+filterFront(FP('y',[fx0,fy0+cd,zs.filt]),cw,H.filt,down,LOD,true),[],[P(L/2,Dd,zs.filt-3),'Filter cabinet, '+S.bFiltW+'×'+S.bFiltH+'×'+S.bFiltD+'"'+(S.bFiltCond==='dirty'?' — dirty':'')+' — '+(S.bFiltD>=4?'media filter at the unit':'1" filter at the unit')],P(L/2,Dd/2,zs.filt+H.filt))}
    else part('filter',zs.filt,SP.pre('filt')+isoBox(0,0,zs.filt,L,Dd,H.filt,{dash:true,top:'transparent',tintTop:0,tint:'var(--ret)'})+SP.on('filt'),[],[P(L/2,Dd,zs.filt-3),(S.bFilter==='grille1'?'1" filters at the return grilles':'No filter')+' — tap to add a cabinet here'],P(L/2,Dd/2,zs.filt+H.filt));
    // ---- unit: painted cabinet, stacked doors, service switch on the side ----
    let usvg=SP.pre('unit')+isoBoxM(0,0,zs.unit,L,Dd,H.unit,'paint')+SP.on('unit');const uf=unitFront(FP('y',[0,Dd,zs.unit]),L,H.unit,{kind:S.bHeat,eff90:e90,lod:LOD,vert:true,flipV:down,ahSec:isAH,badge:badgeTxt(),brand:S.uBrand});usvg+=uf.s;
    usvg+=asmG('elec',pieceOut([['disconnect',serviceSwitchX(L,Dd*0.42,zs.unit+(down?H.unit-12:5)),1]]));
    if(LOD&&!down){const ty=Dd*0.2,tz=zs.unit+H.unit*0.3;usvg+=asmG('elec',pieceOut([['tstat',isoRingX(L,ty,tz,0.55,'#111')+isoHose([[L,ty,tz],[L+1.6,ty,tz],[L+1.6,ty,vat?0.4:ceilZ]],0.24,PAL.tstat,{bend:1.4})]]))}
    if(LOD)usvg+=lab([uf.lA[0],Dd,zs.unit+uf.lA[1]],'blower',' text-anchor="middle"')+lab([uf.lB[0],Dd,zs.unit+uf.lB[1]],gas?'burners':'heat strips',' text-anchor="middle"')+asmG('elec',subLab('disconnect',lab([L+3,Dd*0.42,zs.unit+(down?H.unit-12:5)+7],'disconnect')));
    let fTrap=null;if(LOD&&gas&&e90){const tz=zs.unit+H.unit*(down?0.62:0.3),ty=Dd*(down?0.85:0.66);fTrap=furnaceTrap(L,ty,tz,'x');usvg+=asmG('drain',pieceOut([['ftrap',fTrap.svg]]));fTrap.lab=subLab('ftrap',lab([L+0.4,ty-2.2,tz-0.6],'furnace trap',' text-anchor="end"'))}
    part('unit',zs.unit+0.01*zs.unit,usvg,[],[P(L/2,Dd,zs.unit+H.unit/2),unitWord()+', '+W+'" cabinet'+unitAge()+', '+(S.bOrient==='down'?'downflow in a closet':vAttic()?'vertical in the attic':'vertical in a closet')+' — the blower lives here'],P(L/2,Dd/2,zs.unit+H.unit));
    if(gas){const ventOk=e90?cstat('exhaust')==='ok'&&cstat('intake')==='ok':cstat('flue')==='ok',vLab=p=>ventOk?`<text class="lab" x="${(p[0]+7).toFixed(1)}" y="${(p[1]+3).toFixed(1)}" style="font-size:8.5px">${e90?'PVC vent':'flue'}</text>`:'';
      if(vGap){// straight up off the strip of the furnace's top that stands out past the coil, at the left so the drains and the line set keep the right;
        // it stands in front of the coil and the plenum, so it goes on after them. 90%: exhaust behind, combustion air in front
        const z0=zs.unit+H.unit,top=y=>vat?bDrawSVG.att.roof(vgX,y)+12:ceilZ+26;let vs,vb;
        if(!e90){const y=Dd-3.4,t=top(y);vs=pieceOut([['flue',isoStack(vgX,y,z0,t-z0,2.4,'galvT',[[0.6,0.55,2.62],[(t-z0)*0.45,0.55,2.62]],{bore:0.72})]]);vb=P(vgX,y,t)}
        else{const one=(y,t)=>isoStack(vgX,y,z0,t-z0,1.19,'pvc',[[0.6,0.6,1.42],[16,1.8,1.42]],{primer:1,bore:0.82}),ya=Dd-5,yb=Dd-1.6,tb=top(yb)-5;vs=pieceOut([['exhaust',one(ya,top(ya))],['intake',one(yb,tb)]]);vb=P(vgX,yb,tb)}
        part('unit',1e5+3.2,asmG('vent',vs+vLab(vb)),[],null)}
      else{const zV=zs.unit+H.unit*(down?0.36:0.88),vt=down?z+14:vat?bDrawSVG.att.roof(L+5.5,1.5)+12:ceilZ+26;part('unit',zs.unit+0.5,asmG('vent',ventSide(L,1.5,zV,vt,e90)+vLab(P(L+5.5,1.5,vt))),[],null)}
      if(LOD)part('unit',1e5+3.5,asmG('gas',gasTrainUp(L,Dd*0.55,zs.unit+H.unit*(down?0.3:0.7),down?z+6:vat?Math.min(zs.unit+H.unit+30,bDrawSVG.att.roof(L+6,Dd*0.55)-4):ceilZ)),[],null)}
    if(transL){const slb=S.bCoil==='slab',oy0=0,oD=Dd-7,tcL=slb?L+8:L,tcD=slb?Dd+8:oD,tx0=(L-tcL)/2,ty0=slb?(Dd-tcD)/2:oy0;const z0=zs.trans,z1=zs.trans+H.trans;
      const R4=(x0,y0,w,d,z)=>[[x0,y0,z],[x0+w,y0,z],[x0+w,y0+d,z],[x0,y0+d,z]],ra=down?R4(tx0,ty0,tcL,tcD,z0):R4(0,oy0,L,oD,z0),rb=down?R4(0,oy0,L,oD,z1):R4(tx0,ty0,tcL,tcD,z1);// furnace opening to coil (downflow: the coil's below)
      part('trans',zs.trans,SP.pre('transU')+SP.pre('transC')+isoTaper(ra,rb,[[1,0.2],[2,0.1]],{top:'var(--m-galv-t)'})+SP.on('transU')+SP.on('transC'),[],[P(L/2,Dd,zs.trans+H.trans/2),'Transition, '+L+'×'+Math.round(oD)+' unit outlet to '+Math.round(tcL)+'×'+Math.round(tcD)+' coil'],P(L/2,Dd/2,z1))}
    // ---- coil: cased cabinet, window onto the coil, drains, line set ----
    const vbig=S.bCoil==='slab'&&!isAH,vcas=!isAH&&!vbig,vcL=vbig?L+8:L,vcD=vbig?Dd+8:vcas?Dd-7:Dd,vx0=(L-vcL)/2,vy0=vbig?(Dd-vcD)/2:0;const dyv=vy0+vcD;const lvz=H.coil-3.6,lu=vcL-2.4;
    const xr=Math.max(L,vx0+vcL),xp=Math.max(xr,plat?L+4:0);// right side of the stack (and of the platform)
    let csvg=SP.pre('coil')+isoBoxM(vx0,vy0,zs.coil,vcL,vcD,H.coil,'paint')+SP.on('coil')+coilFront(FP('y',[vx0,dyv,zs.coil]),vcL,H.coil,S.bCoil,{lod:LOD,gap:5,vert:true,lines:[[lu,lvz,0.95],[lu,lvz-3,0.3]],inner:LOD&&!bDrawSVG.lite?(sl,w,id)=>meterDev([vx0,dyv,zs.coil],w,sl,false,lvz,id,2.6):null});
    if(LOD){// drains leave the coil, turn and run to the side of the cabinet before they drop, so nothing hangs in front of the filter, the grille or the service doors
      const V=S.bDrainValve?3:0,dx=Math.max(vx0+vcL*0.3,vgR+1),dy=dyv,dz=zs.coil+3,sx=dx+7,pr={hub:0.86,primer:1},yr=dy+4.4+V,xt=dx+5+(V?2:0),xs1=dx+11.5,xT=Math.max(xr+4.6,xs1+2.2),xd=xT+8.2;const adapter=p=>[vdep(p),isoCyl(p,vadd(p,[0,1,0],0.9),0.92,'pvc',{hex:1})];
      const T=(arr,sub,asm)=>{arr.forEach(e=>{e[2]=sub;if(asm)e[3]=asm});return arr},gh=[],fo=[],noTrap=cstat('ptrap')==='missing',noSw=cstat('float1')==='missing',insOn=cstat('drainins')!=='missing';
      const els=[T([adapter([dx,dy,dz])],'primary')[0],...(V?[...T(tubeEls([[dx,dy+0.9,dz],[dx,dy+1.9,dz]],0.62,'pvc',{...pr,primerA:1,primerB:1}),'primary'),...T(pvcValveEls([dx,dy+3.35,dz],[0,1,0]),'dvalve')]:[])];
      // a stretch of drain with its insulated spans (Houston wants the first 15 ft of the primary inside the house insulated): Armaflex over the pipe, or drawn faint where it belongs
      const run=(pts,o,ints,by,fx={})=>{const pipe=tubeEls(pts,0.62,'pvc',{...o,skip:insOn?(fx.hide||ints):[]}),foam=foamEls(pts,ints,1.15,fx);pipe.forEach(e=>{e[2]=by(e[4]||{})});
        if(insOn){foam.forEach(e=>{e[2]='drainins';e[5]=by(e[4]||{})});els.push(...pipe,...foam)}else{els.push(...pipe);fo.push(...foam)}},pri=()=>'primary',span=(pts,a,b)=>[[a,plen(pts)-b]];// fx: as on the attic drain
      {const p1=[[dx,V?dy+4.8:dy+0.9,dz],[dx,yr,dz],[xt-1.15,yr,dz]];run(p1,{...pr,primerA:1,primerB:1},span(p1,0.35,0.35),pri)}
      els.push(...T(teeEls([xt,yr,dz],[1,0,0],[0,0,1],'pvc',0.86,{plain:1,h:1.15}),'primary'),...T(tubeEls([[xt,yr,dz+1.15],[xt,yr,dz+4.4]],0.62,'pvc',{...pr,primerA:1,openB:true}),'primary'));
      {const p2=[[xt+1.15,yr,dz],[xs1-1.6,yr,dz]];run(p2,{...pr,primerA:1,primerB:1},span(p2,0.35,noSw?0:0.35),pri)}
      const sw=ss1Els([xs1,yr,dz],[1,0,0]);
      if(noSw){run([[xs1-1.6,yr,dz],[xs1+1.6,yr,dz]],{...pr,primerA:1,primerB:1},[[0,3.2]],pri);gh.push(['float1',sortEls(sw)])}else els.push(...T(sw,'float1'));
      // past the switch the line turns down into the one-piece molded trap, and the trap's outlet carries it on level to the drop. The line's foam runs on round
      // the elbow to just under it, where the trap's own sleeve takes over (only the trap's inlet socket is drawn under it); with no insulation the whole trap
      // shows, the sleeve faint over it. A missing trap is drawn faint where it belongs and the line runs straight to the drop
      const tTop=dz-1.65,pt=pTrap([xT,yr,tTop],[1,0,0]),zL=noTrap?dz:pt.zO;// zL: the height the line reaches the drop at
      const tail=fTrap&&down?[[xd-1.15,yr,zL]]:[[xd,yr,zL],[xd,yr,fTrap?fTrap.out[2]+1.15:0.62],...(fTrap?[]:[[xd,yr+16,0.62]])],to={...pr,primerA:1,primerB:!!fTrap,openB:!fTrap};
      const tEnd=fTrap?0.35:1.6,elb=[[xs1+1.6,yr,dz],[xT,yr,dz],[xT,yr,tTop]];
      if(!noTrap){const s0=noSw?0:0.35;run(elb,{...pr,primerA:1,primerB:1},[[s0,plen(elb)-(dz-tTop)+0.5]],pri,{softB:1,hide:[[s0,plen(elb)]]});els.push(...T(insOn?[pt.els[1]]:pt.els,'ptrap'));
        const sleeve=[pt.dIn+0.1,isoBend([[xT,yr,dz-0.5],...pt.spine.slice(1)],1.15,'foam')];if(insOn){sleeve[2]='drainins';sleeve[5]='ptrap';els.push(sleeve)}else fo.push(sleeve);
        const pts=[pt.out,...tail];run(pts,to,span(pts,0,tEnd),pri,{softA:1})}
      else{const pts=[[xs1+1.6,yr,dz],...tail];run(pts,to,span(pts,noSw?0:0.35,tEnd),pri);gh.push(['ptrap',sortEls([...tubeEls([[xT-1.15,yr,dz],...elb.slice(1)],0.62,'pvc',{...pr,primerB:1}),...pt.els])])}// the elbow down and the trap, faint
      if(fTrap){// the furnace's drain tees into the primary drop: from the side below the coil (upflow), or into the top of the drop (downflow, furnace above)
        const o=fTrap.out,zt=o[2];let fdEls;
        if(down){els.push(...T(teeEls([xd,yr,zL],[0,0,1],[-1,0,0],'pvc',0.86,{plain:1,h:1.15}),'primary'));{const pd=[[xd,yr,zL-1.15],[xd,yr,0.62],[xd,yr+16,0.62]];run(pd,{...pr,primerA:1,openB:true},span(pd,0.35,1.6),pri)}
          fdEls=tubeEls([o,[xd,o[1],zt],[xd,yr,zt],[xd,yr,zL+1.15]],0.62,'pvc',{...pr,primerA:1,primerB:1})}
        else{els.push(...T(teeEls([xd,yr,zt],[0,0,1],[0,-1,0],'pvc',0.86,{plain:1,h:1.15}),'primary'));{const pd=[[xd,yr,zt-1.15],[xd,yr,0.62],[xd,yr+16,0.62]];run(pd,{...pr,primerA:1,openB:true},span(pd,0.35,1.6),pri)}
          fdEls=tubeEls([o,[xd,o[1],zt],[xd,yr-1.15,zt]],0.62,'pvc',{...pr,primerA:1,primerB:1})}
        // it runs outside the cabinet's side, so it goes on after the furnace (downflow: the furnace sits above the coil, so after the gas piping too)
        part('unit',down?1e5+3.55:zs.unit+0.01*zs.unit+0.3,asmG('drain',wrapSub('ftrap',sortEls(fdEls))+subLab('ftrap',lab([xd+2,(o[1]+yr)/2,zt+3],'furnace drain'))+fTrap.lab),[],null)}
      if(fo.length){fo.forEach(e=>{e[2]=undefined});gh.push(['drainins',sortEls(fo)])}// no insulation: show where it belongs
      const ss2=[adapter([sx,dy,dz+2.5]),...ss2Els([sx,dy+0.9,dz+2.5],[sx,dy+5,dz+2.5])];
      if(S.bSec==='line')els.push(...T(ss2,'float2'));
      else if(S.bSec==='pan'){const xd=xp+2.2;els.push(...T([adapter([sx,dy,dz+2.5]),...tubeEls([[sx,dy+0.9,dz+2.5],[sx,dy+2.4,dz+2.5],[xd,dy+2.4,dz+2.5],[xd,dy+2.4,1.2]],0.62,'pvc',{...pr,primerA:1})],'secline','pan'))}
      else{els.push(T([[vdep([sx,dy,dz+2.5]),isoCyl([sx,dy,dz+2.5],[sx,dy+0.7,dz+2.5],0.62,'pvc',{hex:1})]],'float2')[0]);gh.push(['float2',sortEls(ss2)])}
      csvg+=asmG('drain',elsOut(els,gh)+subLab('float1',lab([xs1+1,yr,dz+7],'primary safety switch',' text-anchor="middle"'))+subLab('ptrap',lab([xT+1.6,yr,pt.bot-1.6],'P-trap',' text-anchor="middle"'))+subLab('primary',lab([xd+2,yr+17,1.5],'primary drain'))+(V?subLab('dvalve',lab([dx-1.3,dy+3.35,dz+2.7],'drain valve',' text-anchor="end"')):'')+(S.bSec==='line'?subLab('float2',lab([sx+4,dy+7,dz+11],'secondary safety switch')):''))
        +lab([vx0+vcL*0.5,dyv,zs.coil+H.coil+3],'evaporator',' text-anchor="middle"')}
    part('coil',zs.coil,csvg,[],[P(L/2,Dd,zs.coil+H.coil/2),(isAH?{casedA:'A-coil',N:'N-coil',slab:'Slab coil'}[S.bCoil]+' inside the air handler':BLAB.bCoil[S.bCoil])+' — where the air gets cooled'],P(L/2,Dd/2,zs.coil+H.coil));
    // line set: out of the coil and over to the side of the cabinet, clear of the service panels. With the coil above the outdoor unit or level with it, the
    // suction line has to rise above the top of the coil before it heads down to the outdoor unit, so liquid can't drain to the compressor between cycles
    // (Lennox piping guidelines). Closet upflow: straight up to the attic. Downflow: an inverted loop beside the coil, then down and out along the floor.
    // Vertical in the attic: the loop, then down the side to the attic floor and away along it, behind the drain and off the service side
    {let ls='';const zl=zs.coil+lvz,x0=vx0+lu,top=ceilZ+16,zTop=zs.coil+H.coil+3.5,loop=down||vat;let suc,liq,endLab;
      if(vat){// over the top, back between the flue and the gas pipe and down outside the pan, then away along the floor behind the drain
        const xE=xr+46,xD=xr+10,yD=Math.min(8,Dd*0.3);suc=[[x0,dyv,zl],[x0,dyv+3.4,zl],[xr+3.2,dyv+3.4,zl],[xr+3.2,dyv+3.4,zTop],[xD,dyv+3.4,zTop],[xD,yD,zTop],[xD,yD,1.4],[xE,yD,1.4]];
        liq=[[x0,dyv,zl-3],[x0,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,zTop+2.4],[xD+2.6,dyv+5.8,zTop+2.4],[xD+2.6,yD+2.4,zTop+2.4],[xD+2.6,yD+2.4,1.2],[xE,yD+2.4,1.2]];endLab=lab([xE+2,yD+1,3.5],'line set to outdoor unit')}
      else if(down){suc=[[x0,dyv,zl],[x0,dyv+3.4,zl],[xr+3.2,dyv+3.4,zl],[xr+3.2,dyv+3.4,zTop],[xr+3.2,dyv+9,zTop],[xr+3.2,dyv+9,1.4],[xr+3.2,dyv+34,1.4]];
        liq=[[x0,dyv,zl-3],[x0,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,zTop+2.4],[xr+5.8,dyv+11.4,zTop+2.4],[xr+5.8,dyv+11.4,1.2],[xr+5.8,dyv+34,1.2]];endLab=lab([xr+4.5,dyv+36,3],'line set to outdoor unit')}
      else{suc=[[x0,dyv,zl],[x0,dyv+3.4,zl],[xr+3.2,dyv+3.4,zl],[xr+3.2,dyv+3.4,top]];liq=[[x0,dyv,zl-3],[x0,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,zl-3],[xr+5.8,dyv+5.8,top]];endLab=lab([xr+4.5,dyv+4.6,top+2.5],'line set to outdoor unit',' text-anchor="middle"')}
      ls=pieceOut([['lineset',isoHose(suc,0.95,PAL.foam,{bend:2.2})+isoHose(liq,0.3,PAL.copper,{bend:1.6})]]);
      if(LOD)ls+=subLab('lineset',endLab+(loop?lab([xr+7.5,vat?dyv+3.4:dyv+7,zTop+4.6],'rises over the coil first'):''));deco(1e5+3.6,`<g data-part="coil" class="part">${asmG('lineset',ls)}</g>`)}
    // ---- supply plenum: ductboard, starting collars with dampers, flex up to the ceiling boxes ----
    const pz=zs.plenum,pl=H.plenum,pY0=vcas?vy0:0,pD=vcas?vcD:Dd;let back='',front='';const boots=[],wyes=[];// the plenum is built to the coil
    const groups={far:[],side:[],near:[]};// in the attic a takeoff on top drops to a box out front or off to the side, never down behind the stack
    T.forEach((t,i)=>{(vat?(t.face==='far'?groups.far:t.face==='near'||(t.face==='top'&&i%2===0)?groups.near:groups.side):(t.face==='far'||(t.face==='top'&&i%2===0)?groups.far:groups.side)).push(t)});
    const slot=(k,n,x0,x1)=>n<=1?(x0+x1)/2:x0+(x1-x0)*k/(n-1);
    groups.far.forEach((t,k)=>{t.B=[slot(k,groups.far.length,vat?-20:-50,L+60),-46-(k%2)*18,ceilZ+8.5]});
    groups.near.forEach((t,k)=>{t.B=[slot(k,groups.near.length,L+34,L+82),Dd+30+(k%2)*18,ceilZ+8.5]});// out front and to the right, clear of the return coming in from the left
    groups.side.forEach((t,k)=>{t.B=[L+62+(k%2)*24,slot(k,groups.side.length,-30,vat?Dd-6:Dd+16),ceilZ+8.5]});
    bDrawSVG.deck=vat?[xE0,deckY0,xE1,deckY0+deckD]:[-70,-80,L+108,Dd+68];
    bDrawSVG.faceAt=(f,pos)=>{const up=pz+pl*(down?1-pos:pos);return f==='far'?{c:[L/2,pY0,up],ax:[0,-1,0]}:f==='top'?{c:[L*pos,pY0+pD/2,down?pz:pz+pl],ax:[0,0,down?-1:1]}:f==='near'?{c:[vGap?(vgR+L)/2:L/2,pY0+pD,up],ax:[0,1,0]}:{c:[L,pY0+pD/2,up],ax:[1,0,0]}};
    T.forEach((t,i)=>{const r=t.size/2;const up=pz+pl*(down?1-t.pos:t.pos);const ov=S.bPos[t.id];if(ov)t.B=[ov[0],ov[1],ceilZ+8.5];const B=t.B;let c,ax;
      if(t.face==='far'){c=[L/2,pY0,up];ax=[0,-1,0]}else if(t.face==='top'){c=[L*t.pos,pY0+pD/2,down?pz:pz+pl];ax=[0,0,down?-1:1]}else if(t.face==='near'){c=[vGap?(vgR+L)/2:L/2,pY0+pD,up];ax=[0,1,0]}else{c=[L,pY0+pD/2,up];ax=[1,0,0]}
      const RR=supplyRun(t,c,ax,B,vat?{fz:zF+fzIns,bz:zF,ez:deep(6)?zS:null,atr:AT,rise:{far:6,top:12,near:6,end:6}[t.face],ctr:[L/2,Dd/2],damp:LOD,others:T.filter(x=>x!==t).map(x=>S.bPos[x.id]||x.B),keep:[-12,-12,L+28,Dd+34],deck:[deckX0,deckY0,deckX0+deckL,deckY0+deckD]}:{fz:down?null:ceilZ+Math.max(insTop-2,joistOf(AT).h),bz:ceilZ,rise:{far:16,top:22,near:16,end:14}[t.face],ctr:[L/2,Dd/2],damp:false,others:T.filter(x=>x!==t).map(x=>S.bPos[x.id]||x.B),keep:[-6,-6,L+6,Dd+6],deck:[-70,-80,L+108,Dd+68]}),svg=RR.svg;if(RR.wye)wyes.push(RR.wye);
      if(vdep(ax)<0||(vat&&ax[2]>0&&B[0]+B[1]<L/2+Dd/2))back+=svg;else front+=svg;
      RR.boots.forEach(bt=>boots.push({...bt,o:vat?-700+(bt.b[0]+bt.b[1])*0.01:1e5+1}))});
    if(!down)boots.forEach(bt=>deco(bt.o,`<g class="boot part" data-boot="${bt.id}" data-part="plenum">${deep(6)?buriedRing(bt.b[0],bt.b[1],flexOD(bt.dia)/2,zS,AT,!DUCTOK&&ductRec(bt.id).c==='off'):isoBoot(bt.b[0],bt.b[1],ceilZ,12,'sup',bt.dia)+bootSkirt(bt.b[0],bt.b[1],Math.max(12,bt.dia+4),6,ceilZ,AT,bt.dia)}</g>`));
    bDrawSVG.bootZ=ceilZ;bDrawSVG.bootMap={};boots.forEach(bt=>bDrawSVG.bootMap[bt.id]=bt.b);bDrawSVG.zMap={};wyes.forEach(w=>{bDrawSVG.bootMap[w.id]=w.pos;bDrawSVG.zMap[w.id]=w.z});for(let i=vat?0:1;i<S.bRet;i++){const ov=S.bPos['g'+i];bDrawSVG.bootMap['g'+i]=ov?ov:vat?VDEF(i):[L+40+i*10,Dd/2+i*20]}
    part('plenum',vat?-400:pz-0.5,back,[],null);
    const PC=plenCut({x0:0,y0:pY0,z0:pz,L,D:pD,H:pl,horiz:false,right:false,down,LOD,T,nu:vGap?(vgR+L)/2:L/2,fu:L/2});bDrawSVG.pcut=PC;// (v155)
    part('plenum',down?pz-0.4:1e5+3,SP.pre('plen')+isoBoxM(0,pY0,pz,L,pD,pl,'foil',{tint:'var(--accent)',tintOp:0.07,tape:1})+SP.on('plen')+PC.svg+PC.tags+(down?'':front),[],[P(L/2,pY0+pD,pz+pl/2),'Supply plenum, '+fitTxt(plenFit())+' — the ducts to each room start here'],P(L/2,pY0+pD/2,pz+pl));
    if(down&&front)part('plenum',1e5+3,front,[],null);
    deco(9e5+0.4,SP.flag());
    const [a1x,a1y]=P(-30,Dd+14,down?z:0),[a2x,a2y]=P(-30,Dd+14,down?0:z);const ang=Math.atan2(a2y-a1y,a2x-a1x);const ah=`M${a2x} ${a2y}L${a2x-9*Math.cos(ang-0.5)} ${a2y-9*Math.sin(ang-0.5)}L${a2x-9*Math.cos(ang+0.5)} ${a2y-9*Math.sin(ang+0.5)}Z`;deco(-9e4,`<path class="arrowline" d="M${a1x} ${a1y}L${a2x} ${a2y}"/><path class="arrow" d="${ah}"/><text class="lab" x="${a1x-6}" y="${(a1y+a2y)/2}" text-anchor="end" style="fill:var(--accent);font-weight:700">air flow</text>`);
  }
  // each supply duct's size, and the air it moves, over its middle (warm colors where a room gets well under what it wants); then each return's.
  // A label that would land on one already placed moves up or down a line
  {const F=ductFlows(DUCTOK),L=[];
    ductPieces().forEach(pc=>{const at=bDrawSVG.labAt[pc.id];if(!at||at[2])return;const q=F.q[pc.id]||0,off=!DUCTOK&&ductRec(pc.id).c==='off',tg=roomTarget(pc.id),r=q/tg;
      let cl=pc.kind==='trunk'?'':off||r<0.5?' bad':r<0.75?' warn':'',c=off?'into the attic':Math.round(q)+' cfm';
      if(SHOW){if(pc.kind==='trunk'||!off&&r>=0.75)return;c=off?'Disconnected':r<0.5?'Starved':'Weak'}// (v156) presenting: only a room short of air is named on its duct, in the legend's word; no size, no CFM
      L.push({at,n:SHOW?c.length:(pc.size+'" ').length+c.length,g:`data-run="${pc.id}"`,col:'var(--accent)',t:SHOW?`<tspan class="cfm${cl}">${c}</tspan>`:`${pc.size}"<tspan class="cfm${cl}" dx=".32em">${c}</tspan>`})});
    const RP=retPieces(DUCTOK),named=RP.some(p=>(bDrawSVG.labAt[p.id]||[])[2]);// up close with its condition named on the drawing, the returns' airflow is in the caption instead
    RP.forEach(p=>{const at=bDrawSVG.labAt[p.id];if(!at||at[2]||named&&!p.grille)return;const q=(F.rq||{})[p.id]||0,mx=p.chase?chaseMax(p.ch):RETMAX[p.dia],cl=p.open||(mx&&q>mx*1.15)?' bad':mx&&q>mx?' warn':'';
      let c=p.grille?Math.round(q)+' cfm back':p.open?'pulling attic air':Math.round(q)+' cfm',h=p.grille?'':p.chase?'chase':`return ${p.dia}"`;
      if(SHOW){if(!p.open&&!cl||p.grille&&RP.some(q=>!q.grille))return;c=p.open?'pulling attic air':cl===' bad'?'too small':'working hard';h='Return'}// (v156) presenting: the return named only when it's in trouble, once
      L.push({at,n:(h?h.length+1:0)+c.length,g:'data-pmx="ret"',col:'var(--ret)',t:h?`${h}<tspan class="cfm${cl}" dx=".32em">${c}</tspan>`:`<tspan class="cfm${cl}">${c}</tspan>`})});
    const put=[];L.forEach(l=>{const w=l.n*4.7+3,x=l.at[0];let y=l.at[1];
      for(const dy of [0,-10.5,10.5,-21,21]){const yy=l.at[1]+dy;if(!put.some(o=>Math.abs(o.x-x)<(o.w+w)/2&&Math.abs(o.y-yy)<10)){y=yy;break}}
      put.push({x,y,w});items.push({id:'',order:9e5,svg:`<g ${l.g} class="runlab"><text class="lab${SHOW?' ckeep':''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="font-size:8.5px;fill:${l.col};font-weight:700">${l.t}</text></g>`})})}
  items.sort((a,b)=>a.order-b.order);
  // bounds per part (flex groups carry their own), and the whole drawing is the union of the parts
  bDrawSVG.bounds={};items.filter(it=>it.id&&it.svg).forEach(it=>{bDrawSVG.bounds[it.id]=scanBB(it.svg,bDrawSVG.bounds[it.id])});
  let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;Object.values(bDrawSVG.bounds).forEach(b=>{if(b[0]<minx)minx=b[0];if(b[1]<miny)miny=b[1];if(b[2]>maxx)maxx=b[2];if(b[3]>maxy)maxy=b[3]});
  // findings on a whole part (no filter, dirty filter, anything marked as needing attention) ride along with the part; a flagged duct gets its own outline
  partList().forEach(p=>{const st=pstat(p),bb=bDrawSVG.bounds[p],it=items.find(x=>x.id===p&&x.label);if(st==='ok'||!bb||!it)return;const kind=st==='missing'?'miss':'attn',nt=noteOf(p),dOnly=p==='ret'&&(S.bStat||{}).ret!=='attn';
    if(dOnly&&DUCTOK)return;// showing the ducts done right: no flag for what's being fixed
    const txt=p==='filter'?(kind==='miss'?'no filter':nt?'filter: '+nt:'dirty filter'):selName(p,'').toLowerCase()+': '+(nt||(p==='plenum'&&pqOf().length?plenShort():p==='ret'&&ductBad('ret')?'duct '+ductFound('ret',1,1).join(', '):'needs attention')),fl=SHOW?pinAt(...(p==='plenum'&&pinPlen()?pinPlen():(it.tip||[(bb[0]+bb[2])/2,bb[1]]).map((v,k)=>k?v-1:v)),pinN(p,''),kind,' pinp'):flagRect(bb,kind)+flagLab(bb,kind,txt);
    if(SHOW)fxPart(p,kind,bb,it);// (v158) what it does, as it runs
    it.svg+=`<g data-pflag="${p}" class="pflag-in">${fl}</g>`;items.push({id:'',order:9e5+1,svg:`<g data-pflag="${p}"${SHOW?` data-pin="${p}|"`:''}>${fl}</g>`})});// the copy inside the part shows only when the part is pulled up; the other sits on top of everything
  // (v156) presenting with nothing pulled up: the big parts named in plain words, placed clear of the drawing like any label (a tap opens the part)
  if(SHOW&&!buildSel)partList().forEach(p=>{if(p==='trans')return;const it=items.find(x=>x.id===p&&x.label);if(!it)return;const pt=it.tip||it.label[0];
    items.push({id:'',order:9e5+3,svg:`<g class="clabw" data-pin="${p}|"><text class="lab clab ckeep" x="${pt[0].toFixed(1)}" y="${pt[1].toFixed(1)}" text-anchor="middle">${esc(custName(p,''))}</text></g>`})});
  ductPieces().forEach(pc=>{const ri=bDrawSVG.runInfo[pc.id],mk=(S.bStat||{})[pc.id]==='attn',t={id:pc.id};if(!ri||!(mk||ductBad(pc.id)&&!DUCTOK))return;
    const txt='duct '+pc.n+': '+(noteOf(pc.id)||(ductBad(pc.id)?ductFound(pc.id,1,1).join(', '):'needs attention'));// named under its ceiling box, where the runs are spread out
    if(SHOW){fxDuct('run:'+t.id,'',t.id);items.push({id:'',order:9e5+2,svg:`<g data-run="${t.id}" class="runflag" data-pin="run:${t.id}|">${pinAt(ri.tip[0],ri.tip[1]-1,pinN('run:'+t.id,''),'attn')}</g>`});return}// (v156) presenting: its pin on its ceiling box
    items.push({id:'',order:9e5+2,svg:`<g data-run="${t.id}" class="runflag">${flagRect(ri.bb,'attn')}<text class="lab flaglab attn" x="${ri.foot[0].toFixed(1)}" y="${(ri.foot[1]+1.2).toFixed(1)}" dy="1em" text-anchor="middle">! ${esc(txt)}</text></g>`})});
  if(SHOW){fxAttic();for(const f of bDrawSVG.fxq){if(f.k==='frost'&&f.key.startsWith('asm:meter')&&bDrawSVG.bounds.coil)f.bb=bDrawSVG.bounds.coil;if(f.k==='debris'&&!f.to&&bDrawSVG.bounds.unit)f.to=fxBox(bDrawSVG.bounds.unit).c}}
  bDrawSVG.fx=SHOW?bDrawSVG.fxq:null;// (v158) presenting: what each finding does, as the air runs
  let overlay='';const selIt=items.find(it=>it.id===buildSel&&it.label);const ri=buildSel.startsWith('run:')&&bDrawSVG.runInfo[buildSel.slice(4)];bDrawSVG.selTip=selIt?(selIt.tip||selIt.label[0]):ri?ri.tip:null;
  bDrawSVG.key=items.filter(it=>it.id&&it.label).map(it=>({id:it.id,text:it.label[1]}));
  const lift=($('bDraw').querySelector('svg')||{}).dataset?.lift;
  let body=items.map(it=>it.id?`<g class="part${buildSel===it.id?' sel':''}" data-part="${it.id}" data-pm="${it.id}" tabindex="0" role="button" aria-label="${it.label?it.label[1]:it.id}">${it.svg}</g>`:it.svg).join('')+overlay;
  if(lift)body=body.split(`data-boot="${lift}"`).join(`data-boot="${lift}" class="lifted"`);
  const pad=24;const vb=`${(minx-pad).toFixed(0)} ${(miny-pad).toFixed(0)} ${(maxx-minx+2*pad).toFixed(0)} ${(maxy-miny+2*pad).toFixed(0)}`;
  bDrawSVG.base=[minx-pad,miny-pad,maxx-minx+2*pad,maxy-miny+2*pad];
  const fg=bDrawSVG.filt&&_fs.on?`<g class="part sel fslide" data-part="filter" data-pmx="filter" data-fs="1">${fslideSVG(SHOW||_fs.done?bDrawSVG.filt.out:_fs.d)}</g>`:'';
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="System drawing"><defs>${bDrawSVG.grad.defs.join('')}</defs>${body}${fg}</svg>`;
}
