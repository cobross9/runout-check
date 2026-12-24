const _pathC=new Map(),_pathR=new Map();// hung flex paths by geometry: the search for the gentlest arch is the same every time the ends and the roof are (_pathR: the same paths before the floor held them up)
function flexRun(s0,ax0,L0,o0,s1,ax1,L1,o1,rise,dia,label,kind='sup',bootId='',X={}){
  const DB=bootId?` data-boot="${bootId}"`:'',LOD=!!bDrawSVG.detail,ST=2.0,lite=!!bDrawSVG.lite,detail=LOD&&!lite;// straight run off each collar before the bend
  const R=flexOD(dia)/2,cd=X.cond||DUCT_DEF,hasF=X.floor!=null,fz=hasF?X.floor:0,zc=fz+R,how=hasF?cd.h:'hung';
  let hs=7;for(const ch of String(bootId)+dia)hs=(hs*31+ch.charCodeAt(0))%997;
  let rq=(hs*7919+12345)%2147483646+1;const rnd=()=>{rq=rq*16807%2147483647;return (rq-1)/2147483646};
  // pulled off its box: that end lies on the floor beside the box, its open end toward it
  const bootEnd=kind==='ret'?0:1,off=hasF&&cd.c==='off'&&!!X.boot;let E=null;
  if(off){const Bx=X.boot,O=bootEnd?s0:s1;let ux=O[0]-Bx[0],uy=O[1]-Bx[1];const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;
    const half=X.half||(kind==='ret'?Math.max(24,dia+6):Math.max(12,dia+4))/2,sd=(rnd()-0.5)*8;E=[Bx[0]+ux*(half+R+3)-uy*sd,Bx[1]+uy*(half+R+3)+ux*sd,zc];
    if(bootEnd){s1=E;ax1=[ux,uy,0];L1=0;o1=0}else{s0=E;ax0=[ux,uy,0];L0=0;o0=0}}
  const a0=vadd(s0,ax0,o0),t0=vadd(s0,ax0,L0+ST),t1=vadd(s1,ax1,L1+ST),a1=vadd(s1,ax1,o1);
  let B,sag=null,Bh=null;
  const ATTk=bDrawSVG.att?(bDrawSVG.att.key||'')+(bDrawSVG.att.low?'L':'')+(bDrawSVG.att.lift?'U':''):'',hpKey=JSON.stringify([t0,t1,ax0,ax1,rise,R,hasF?zc:null,ATTk]);
  const hungPath=()=>{if(Bh)return Bh;if(!bDrawSVG.nocache){const c=_pathC.get(hpKey);if(c){_pathC.delete(hpKey);_pathC.set(hpKey,c);return Bh=c.map(p=>p.slice())}}let B;{// control points stay on each collar's axis so the flex leaves and lands straight, with bends no tighter than about one jacket diameter:
    // flex can't bend tighter than about one duct diameter at its centerline (2 jacket radii), so try a few handle lengths on each end and keep
    // the path whose tightest bend is gentlest, staying close to the usual shape when it's already fine
    const Dst=Math.hypot(...[0,1,2].map(k=>t1[k]-t0[k])),lift=rise*0.75,hb=Math.max(2.6*R,0.3*Dst);let best=-1e9;
    const build=(h0,h1,kL=1)=>{const c1=vadd(t0,ax0,h0+(ax0[2]>0.5?lift*0.5*kL:0)),c2=vadd(t1,ax1,h1+(ax1[2]>0.5?lift*kL:0)),Q=[];
      for(let i=0;i<=48;i++){const t=i/48,m=1-t;Q.push([0,1,2].map(k=>m*m*m*t0[k]+3*m*m*t*c1[k]+3*m*t*t*c2[k]+t*t*t*t1[k]))}
      let mn=1e9;for(let i=1;i<48;i++){const a=Q[i-1],b=Q[i],c=Q[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],lu=Math.hypot(...u),lv=Math.hypot(...v);
        const cs=Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/(lu*lv||1))),ang=Math.acos(cs),r=ang>1e-6?0.5*(lu+lv)/ang:1e9;if(r<mn)mn=r}return [Q,mn]};
    // under a roof: keep the arch under it (less lift, shorter handles) rather than have it flattened against the deck afterward
    const ATTr=bDrawSVG.att&&(bDrawSVG.att.low||bDrawSVG.att.lift)?bDrawSVG.att:null,over=Q=>{if(!ATTr)return 0;let e=0;for(const p of Q)e=Math.max(e,p[2]-(ATTr.roof(p[0],p[1])-R-1.2));return e};
    for(const kL of ATTr?[1,0.6,0.3,0]:[1])for(const f0 of [1,0.7,1.4,0.5,2])for(const f1 of [1,0.7,1.4,0.5,2]){const [Q,mn]=build(hb*f0,hb*f1,kL),sc=Math.min(mn,2.2*R)-0.15*R*(Math.abs(Math.log(f0))+Math.abs(Math.log(f1)))-0.25*R*(1-kL)-2*over(Q);
      if(sc>best+1e-9){best=sc;B=Q}}
    _pathR.set(hpKey,B.map(p=>p.slice()));if(_pathR.size>400)_pathR.delete(_pathR.keys().next().value);
    if(hasF)for(const p of B)if(p[2]<zc)p[2]=zc}// never through the floor (an end lying on it)
    _pathC.set(hpKey,B.map(p=>p.slice()));if(_pathC.size>400)_pathC.delete(_pathC.keys().next().value);return Bh=B};
  const rawPath=()=>{hungPath();const r=_pathR.get(hpKey);return r?r.map(p=>p.slice()):null};
  if(how==='floor')B=floorPath(t0,ax0,t1,ax1,R,zc,rnd);
  else if(how==='sag'){sag=sagPath(t0,ax0,t1,ax1,R,zc,rnd);B=sag.B}
  else B=hungPath();
  // the duct's own length, as if it were hung right (sagging or lying on the floor doesn't make it longer): what the airflow math uses
  if(X.lk){const Q=hungPath();let l=Math.hypot(...[0,1,2].map(k=>t0[k]-a0[k]))+Math.hypot(...[0,1,2].map(k=>a1[k]-t1[k]));for(let i=1;i<Q.length;i++)l+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1],Q[i][2]-Q[i-1][2]);(bDrawSVG.len||(bDrawSVG.len={}))[X.lk]=l}
  // straight up out of a collar that faces up (a ceiling box, a top takeoff): where the path off it was held up off the floor (the jacket
  // can't go through it) or has no room to turn, it goes from straight up to flat at once, and the drawn duct folds back on itself at the
  // collar: a crease with a bulge either side. Drawn instead: straight up out of the collar, a quarter turn no tighter than flex allows,
  // eased into the path. The picture only: the length above, the one the airflow math uses, was measured on the path as it was
  // the floor, drawn honestly. The path above was held a full jacket radius off the floor wherever its centerline came closer, even where
  // the duct stands straight up out of a ceiling box (where the jacket can't touch the floor at all): it went from straight up to flat at
  // once, and the drawn duct folded back on itself at the collar, a crease with a bulge either side. Drawn instead: the path as it was
  // searched for (its bends no tighter than flex allows), lifted only where the jacket itself would go through the floor, allowing for
  // how steeply the duct runs there, and lifted smoothly. The picture only: the length above, the one the airflow math uses, was measured
  // on the path as it was. upA/upB: an end redrawn so (the duct-crossing step below leaves those bends alone, as it does a top collar's)
  let upA=false,upB=false;
  if(how==='hung'&&hasF&&!bDrawSVG.noUpTurn){const raw=rawPath();if(raw&&raw.length===B.length&&raw.length>4){const n=raw.length,Q=raw;
      for(let pass=0;pass<5;pass++){const def=new Float64Array(n);let any=false;
        for(let i=1;i<n-1;i++){const a=Q[i-1],c=Q[i+1],tz=(c[2]-a[2])/(Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])||1),need=fz+R*Math.sqrt(Math.max(0,1-tz*tz))+0.2;if(Q[i][2]<need-1e-6){def[i]=need-Q[i][2];any=true}}
        if(!any)break;const up=new Float64Array(n);for(let i=1;i<n-1;i++){let sum=0,w=0;for(let k=-4;k<=4;k++){const q=i+k;if(q<1||q>n-2)continue;const wt=5-Math.abs(k);sum+=def[q]*wt;w+=wt}up[i]=Math.max(def[i],sum/w)}
        for(let i=1;i<n-1;i++)Q[i][2]+=up[i]}
      const moved=i=>Math.abs(Q[i][2]-B[i][2])>0.05;for(let i=0;i<n*0.35;i++){if(moved(i))upA=true;if(moved(n-1-i))upB=true}
      if(upA||upB||Q.some((p,i)=>moved(i)))B=Q}}
  let smA=-1,smB=-1;// the stretch the roof pressed flat (indices into B)
  // smushed in a low attic (marked so, or left at that attic's default): the roof presses it down where it comes up under it. Marked round, it's left
  // round, even there: your mark wins. In an average attic or bigger the roof never touches the ducts
  {const ATT=bDrawSVG.att;if(ATT&&ATT.low&&cd.q==='flat'&&how!=='floor'&&B.length>2){B=B.map(p=>p.slice());const n=B.length,za=B[0][2],zb=B[n-1][2],span=R*3,E0=B[0].slice(),E1=B[n-1].slice();
    const cap=(x,y)=>ATT.roof(x,y)-R-1.2;
    const near=(i,e)=>Math.hypot(B[i][0]-e[0],B[i][1]-e[1])<span;let c0=false,c1=false;
    for(let i=1;i<n-1;i++){const p=B[i],lo=za+(zb-za)*i/(n-1),zm=Math.max(lo,cap(p[0],p[1]));if(p[2]>zm){p[2]=zm;if(smA<0)smA=i;smB=i;if(near(i,E0))c0=true;if(near(i,E1))c1=true}}
    for(let pass=0;pass<3;pass++)for(let i=1;i<n-1;i++){const m=(B[i-1][2]+2*B[i][2]+B[i+1][2])/4;if(m<B[i][2])B[i][2]=m}
    // off a collar that faces up (a top takeoff, or into the top of the return plenum) the roof can leave no room to turn: the duct would fold
    // back on itself at the collar. Bend it over smoothly instead, straight up out of the collar and into the path under the roof
    // (a quarter circle no tighter than the duct allows, then eased into the path; it may stand a little proud of where the roof is)
    const blend=rev=>{const id=i=>rev?n-1-i:i,e=B[id(0)];let j=1,top=-1e9;while(j<n-2&&Math.hypot(B[id(j)][0]-e[0],B[id(j)][1]-e[1])<span){top=Math.max(top,B[id(j)][2]);j++}if(j<3)return;
      const room=top-e[2];if(room>=R*1.3)return;const rb=Math.max(R*0.95,room);// room to turn under the roof; with none to spare it turns as tight as flex goes and stands proud of the roof line (it'd be crushed there)
      const P1=B[id(j)],P2=B[id(j+1)];let hx=P1[0]-e[0],hy=P1[1]-e[1];const hl=Math.hypot(hx,hy)||1;hx/=hl;hy/=hl;
      const na=Math.max(2,Math.round(j*0.45)),A=[];for(let i=1;i<=na;i++){const th=i/na*Math.PI/2;A.push([e[0]+hx*rb*(1-Math.cos(th)),e[1]+hy*rb*(1-Math.cos(th)),e[2]+rb*Math.sin(th)])}
      const Q=A[A.length-1],Lh=Math.hypot(P1[0]-Q[0],P1[1]-Q[1],P1[2]-Q[2]);let mj=[P2[0]-P1[0],P2[1]-P1[1],P2[2]-P1[2]];const ml=Math.hypot(...mj)||1;mj=mj.map(v=>v/ml*Lh);const m0=[hx*Lh,hy*Lh,0],nb=j-na;
      const H=[];for(let i=1;i<nb;i++){const t=i/nb,t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,c=-2*t3+3*t2,d=t3-t2;H.push([0,1,2].map(k=>a*Q[k]+b*m0[k]+c*P1[k]+d*mj[k]))}
      const pts=A.concat(H);for(let i=1;i<j;i++)B[id(i)]=pts[i-1]};
    if(c0&&ax0[2]>0.7)blend(false);if(c1&&ax1[2]>0.7)blend(true)}}
  // pulled on over a fitting: the jacket carries on past the collar, over the fitting, to where it meets the others
  // sink: a box buried in the insulation, so that end carries on down into it (jacket and all) instead of showing its collar
  const cov0=X.cover0||X.sink0||0,cov1=X.cover1||X.sink1||0,P3=[a0,...B,a1];if(cov1>0)P3.push(s1,vadd(s1,ax1,-cov1));if(cov0>0)P3.unshift(vadd(s0,ax0,-cov0),s0);
  const iB0=1+(cov0>0?2:0),iB1=P3.length-2-(cov1>0?2:0);// t0 and t1
  const cum=[0];for(let i=1;i<P3.length;i++)cum.push(cum[i-1]+Math.hypot(...[0,1,2].map(k=>P3[i][k]-P3[i-1][k])));let Lt=cum[cum.length-1];
  const at=d=>{let i=1;while(i<cum.length-1&&cum[i]<d)i++;const u=(d-cum[i-1])/((cum[i]-cum[i-1])||1);return P3[i-1].map((v,k)=>v+(P3[i][k]-v)*Math.max(0,Math.min(1,u)))};
  const contacts=[];{const REG=bDrawSVG.ductReg,ATT=bDrawSVG.att,touch=cd.x==='touch'||cd.x==='both',mode=touch?'touch':ATT&&ATT.low?'sep':'',key=String(X.lk||bootId).replace(/[ab]$/,'');
    // the bend straight up out of a top collar on the plenum is left alone: pushing it over or under a neighbor folds it at the collar
    const g0=(kind!=='ret'&&ax0[2]>0.7)||upA?R*4.3:R+2,g1=(kind==='ret'&&ax1[2]>0.7)||upB?R*4.3:R+2;
    if(REG&&!lite&&iB1-iB0>3){const n=P3.length,lift=new Float64Array(n),seed=[],e0=cum[iB0]+g0,e1=cum[iB1]-g1;
      for(let i=iB0+1;i<iB1;i++){if(cum[i]<e0||cum[i]>e1)continue;const p=P3[i];let best=null;
        for(const o of REG){if(o.key===key)continue;const reach=R+o.R+(mode==='touch'?9:2);if(p[0]<o.bb[0]-reach||p[0]>o.bb[2]+reach||p[1]<o.bb[1]-reach||p[1]>o.bb[3]+reach)continue;
          for(let k=0;k<o.pts.length-1;k++){const a=o.pts[k],b=o.pts[k+1],ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2]||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*ab[0]+(p[1]-a[1])*ab[1]+(p[2]-a[2])*ab[2])/l2)),q=[a[0]+ab[0]*t,a[1]+ab[1]*t,a[2]+ab[2]*t];
            const dh=Math.hypot(p[0]-q[0],p[1]-q[1]),dz=p[2]-q[2],need=R+o.R+(mode==='touch'?-0.5:mode==='sep'?1.8:0);if(dh>=need)continue;const vz=Math.sqrt(need*need-dh*dh);
            if(mode==='touch'?Math.abs(dz)>vz+9:Math.abs(dz)>=vz)continue;
            // over it or under it, whichever is the smaller move that fits between the insulation and the roof
            const up=vz-dz,dn=-vz-dz,zHi=ATT&&ATT.low?ATT.roof(p[0],p[1])-R-0.4:1e9,zLo=ATT?ATT.z0+ATT.rest+R+0.5:-1e9,okU=p[2]+up<=zHi+0.01,okD=p[2]+dn>=zLo-0.01;
            const want=okU&&okD?(Math.abs(up)<=Math.abs(dn)+(how==='hung'?R:0)?up:dn):okU?up:okD?dn:(zHi-p[2]>p[2]-zLo?zHi-p[2]:zLo-p[2]);if(!best||Math.abs(want)>Math.abs(best.want))best={want,q,oR:o.R}}}
        if(best)seed.push([i,how==='floor'?{...best,want:0}:best])}
      if(seed.length){let sg=R+4;for(const [i,b] of seed)sg=Math.max(sg,Math.sqrt(2.6*R*Math.abs(b.want)));// a bump h high over sg is no tighter than 1.3 R at its top
        const pos=new Float64Array(n),neg=new Float64Array(n);for(const [i,b] of seed)if(b.want)for(let k=iB0+1;k<iB1;k++){const v=b.want*Math.exp(-(((cum[k]-cum[i])/sg)**2));if(v>pos[k])pos[k]=v;if(v<neg[k])neg[k]=v}
        for(let k=iB0+1;k<iB1;k++)lift[k]=pos[k]+neg[k];
        const tp=k=>Math.min(1,Math.max(0,(cum[k]-cum[iB0]-g0+sg)/sg),Math.max(0,(cum[iB1]-g1+sg-cum[k])/sg));
        for(let k=iB0+1;k<iB1;k++)if(lift[k]){let z=P3[k][2]+lift[k]*tp(k);if(ATT){if(ATT.low)z=Math.min(z,Math.max(P3[k][2],ATT.roof(P3[k][0],P3[k][1])-R-0.4));z=Math.max(z,ATT.z0+ATT.rest+R+0.5)}P3[k][2]=z}
        // round off any corner the roof or the insulation put in it
        {const k0=iB0+2,k1=iB1-2;for(let pass=0;pass<4;pass++){let prev=P3[k0-1][2];for(let k=k0;k<=k1;k++){const z=(prev+2*P3[k][2]+P3[k+1][2])/4;prev=P3[k][2];if(lift[k]||lift[k-1]||lift[k+1])P3[k][2]=z}}}
        for(let k=1;k<n;k++)cum[k]=cum[k-1]+Math.hypot(P3[k][0]-P3[k-1][0],P3[k][1]-P3[k-1][1],P3[k][2]-P3[k-1][2]);Lt=cum[n-1];// lifting it over or under another duct makes it longer: its end is still at the box
        // sweat only where it's marked touching; ducts marked clear just get moved apart
        if(mode==='touch')for(const [i,b] of seed){const p=P3[i],q=b.q,d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<R+b.oR+1.2&&!contacts.some(c=>Math.hypot(c[0][0]-p[0],c[0][1]-p[1])<10)){const t=b.oR/(d||1);contacts.push([[q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,q[2]+(p[2]-q[2])*t],p.slice()])}}}
      let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;const pts=P3.slice(iB0,iB1+1).map(p=>{if(p[0]<bx0)bx0=p[0];if(p[0]>bx1)bx1=p[0];if(p[1]<by0)by0=p[1];if(p[1]>by1)by1=p[1];return p.slice()});REG.push({key,R,pts,bb:[bx0,by0,bx1,by1]})}}
  const RL=dia/2+0.12,col=kind==='ret'?'var(--ret)':'var(--accent)';
  const CORE=hex2rgb('#5d636a'),PINK=hex2rgb('#eaa7b0'),BND=hex2rgb('#1a1a1a');
  const core=n=>shadeFoil(CORE,n),plastic=B=>n=>shadeN(B,n);
  const looseA=off&&!bootEnd,looseB=off&&!!bootEnd;
  const e0=looseA?1.5:(L0-o0)+(X.bare0?2.6:0.35),e1=looseB?1.5:(L1-o1)+(X.bare1?2.6:0.35);// liner left showing past each collar tip (more when the jacket has slid back; hanging out of a loose end)
  const units=[],add=a=>{for(const u of a)units.push(u)},xp=[],F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2);// xp: points that widen the bounds
  // silver foil jacket over the insulation, cinched by a draw band near each end when you're close
  const j0=cov0?0.05:detail?e0+(looseA?0.7:1.05):e0,j1=cov1?Lt-0.05:detail?Lt-e1-(looseB?0.7:1.05):Lt-e1;
  // a draw band near each end when you're close; where the jacket is pulled on over a fitting, the duct zip tie that holds it on the collar
  const bands=[...(!cov0&&detail&&!looseA?[j0+0.45]:[]),...(!cov1&&detail&&!looseB?[j1-0.45]:[])],ties=[...(X.cover0?[cov0+L0*0.5]:[]),...(X.cover1?[Lt-cov1-L1*0.5]:[])];
  // ---- what holds it up ----
  const level=d=>{const q=at(Math.min(Lt,d+0.6)),r=at(Math.max(0,d-0.6)),l=Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])||1;return Math.abs(q[2]-r[2])/l<0.6&&(!hasF||at(d)[2]>zc+1.5)};
  const straps=[];// [d, how hard it pinches, narrow]
  if(how==='hung'){const a=cum[iB0]+1.2*R,b=cum[iB1]-1.2*R,span=cum[iB1]-cum[iB0];
    if(b-a>24){const n=Math.max(1,Math.ceil(span/44)-1);// ADC: supports no more than 4 ft apart; the collar and the box count as supports
      for(let k=1;k<=n;k++){const d=cum[iB0]+span*k/(n+1);let got=null;for(let s=0;s<=16&&got==null;s+=1.5)for(const sg of [1,-1]){const dd=d+sg*s;if(dd>a&&dd<b&&level(dd)){got=dd;break}}
        if(got!=null&&!straps.some(q=>Math.abs(q[0]-got)<14))straps.push([got,0.05,false])}}}
  if(sag)sag.sp.forEach(i=>straps.push([cum[iB0+i],0.22,true]));// too few, and narrow ones that bite into it
  // lying on the floor: where it rests, and a spot that's been stepped on
  let flo=null,crush=null;
  if(how==='floor'){let bestL=0,r0=-1;for(let i=1;i<P3.length;i++){const on=P3[i][2]<=zc+0.05;if(on&&r0<0)r0=i;if((!on||i===P3.length-1)&&r0>=0){const e=on?i:i-1,l=cum[e]-cum[r0];if(l>bestL){bestL=l;flo=[cum[r0],cum[e],r0,e]}r0=-1}}
    if(flo&&flo[1]-flo[0]>14)crush=flo[0]+(flo[1]-flo[0])*(0.35+rnd()*0.3)}
  const pin=straps.map(q=>[q[0],q[1],q[2]?0.7:1.0]);if(crush!=null)pin.push([crush,0.3,2.2]);
  const crimped=cd.x==='crimp'||cd.x==='both';let dCrimp=null;if(crimped&&iB1>iB0+2){dCrimp=kind==='ret'?Math.max(cum[iB0]+R,cum[iB1]-R*0.9):Math.min(cum[iB1]-R,cum[iB0]+R*0.9);pin.push([dCrimp,0.36,1.25])}// at the plenum: a supply's start, the return's end
  let flat=null;if(cd.q==='flat'&&iB1>iB0+2){const off=1+(cov0>0?2:0),sp=cum[iB1]-cum[iB0];let a,b;if(smA>=0){a=cum[Math.min(iB1,smA+off)];b=cum[Math.min(iB1,smB+off)]}
    else{// the stretch that lies most level, out along the run (clear of the bends at the collar and the box), favoring the middle
      let bi=-1,bs=1e9;for(let i=iB0+1;i<iB1;i++){const fr=(cum[i]-cum[iB0])/sp;if(fr<0.25||fr>0.75)continue;const p=P3[i-1],q=P3[i+1],l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])||1,sl=Math.abs(q[2]-p[2])/l+0.3*Math.abs(fr-0.5);if(sl<bs){bs=sl;bi=i}}
      if(bi<0)bi=(iB0+iB1)>>1;
      const h=Math.max(R*1.6,sp*0.16);a=cum[bi]-h;b=cum[bi]+h}
    const lo=cum[iB0]+R*1.6,hi=cum[iB1]-R*1.6;if(b-a<R*2.4){const m=(a+b)/2;a=m-R*1.2;b=m+R*1.2}a=Math.max(lo,a);b=Math.min(hi,b);if(b>a){flat=[[a,b,0.4]];
      for(const t of [0.22,0.5,0.78])pin.push([a+(b-a)*t,0.1,R*0.32])}}// pressed flat, it buckles in a few places along the way
  let zTop=-1e9;for(const p of P3)zTop=Math.max(zTop,p[2]);const zA0=zTop+R+9;
  if(X.lk){const c3=[0];for(let i=1;i<P3.length;i++)c3.push(c3[i-1]+Math.hypot(P3[i][0]-P3[i-1][0],P3[i][1]-P3[i-1][1],P3[i][2]-P3[i-1][2]));(bDrawSVG.paths||(bDrawSVG.paths={}))[X.lk]={kind,dia,pts:P3.map(p=>P(...p)),c3,p3:P3.map(p=>p.map(v=>Math.round(v*10)/10)),R}}// p3, R: the drawn centerline in 3D and the jacket's radius (the tests check its bends)
  const decos=straps.map(([d,pd,narrow])=>{const c=at(d),tg=v3.norm(v3.sub(at(Math.min(Lt,d+0.5)),at(Math.max(0,d-0.5)))),st=strapParts(c,tg,R*(1-pd)+0.05,underRoof(c,zA0+(rnd()-0.5)*3,R),narrow,xp);return st?{d,...st}:null}).filter(Boolean);
  const ft=foilTube(at,j0,j1,R,{LOD,lite,loose:how==='floor',seed:hs*7919+dia,bands,rim:col,gradCache:bDrawSVG.grad,jac:cd.j==='good'?'':cd.j,pinch:pin,flat,ties,deco:decos,keep:decos.map(x=>[x.d-R,x.d+R]),
    avoid:straps.map(q=>q[0]).concat(crush!=null?[crush]:[],dCrimp!=null?[dCrimp]:[]),floorZ:hasF&&how!=='floor'?fz:null});add(ft.units);const bb=ft.bb;
  // sweat where it touches another duct: wet jacket, beads of water, drips onto the insulation below
  if(contacts.length&&!lite){const ATT=bDrawSVG.att,f2=v=>v.toFixed(2),drop=(p,k)=>{const [x,y]=P(...p);return `<path d="M${f2(x)} ${f2(y)}c${f2(.45*k)} ${f2(.6*k)} ${f2(.62*k)} ${f2(.9*k)} ${f2(.62*k)} ${f2(1.15*k)}a${f2(.62*k)} ${f2(.62*k)} 0 0 1-${f2(1.24*k)} 0c0-${f2(.25*k)} ${f2(.17*k)}-${f2(.55*k)} ${f2(.62*k)}-${f2(1.15*k)}z" fill="#58a8e8" stroke="#1d5f99" stroke-opacity=".55" stroke-width=".08"/>`};
    for(const [pc] of contacts){const c=P(...pc),fl=ATT?ATT.z0+ATT.top+0.05:fz+0.05,w=P(pc[0],pc[1],fl);xp.push([c[0]-R,c[1]-R],[w[0]+3,w[1]+2]);
      units.push([vdep(pc)+R*1.2,`<g class="sweat"><ellipse cx="${f2(c[0])}" cy="${f2(c[1])}" rx="${f2(R*0.6)}" ry="${f2(R*0.38)}" fill="#2f6fa8" fill-opacity=".3"/><ellipse cx="${f2(w[0])}" cy="${f2(w[1])}" rx="${f2(R*0.55)}" ry="${f2(R*0.28)}" fill="#2f6fa8" fill-opacity=".28"/>${drop(vadd(pc,[0,0,1],-0.6),1)}${drop(vadd(vadd(pc,[1,0,0],1.4),[0,0,1],-1.1),0.8)}${drop(vadd(vadd(pc,[0,1,0],-1.2),[0,0,1],-0.9),0.7)}${drop([pc[0],pc[1],(pc[2]+fl)/2],0.75)}</g>`])}}
  {const ends=[P(...at(0)),P(...at(Lt))];for(const e of ends){const rr=RL*1.3;bb[0]=Math.min(bb[0],e[0]-rr);bb[1]=Math.min(bb[1],e[1]-rr);bb[2]=Math.max(bb[2],e[0]+rr);bb[3]=Math.max(bb[3],e[1]+rr)}}
  bands.forEach(b=>add(tubeUnits([at(b-0.2),at(b+0.2)],R*0.955,plastic(BND),{})));
  // each end: the dark metalized core on its wire helix with its draw band, then the pink fiberglass showing between core and jacket
  [[0,1,e0,looseA,cov0],[Lt,-1,e1,looseB,cov1]].forEach(([dA,sg,e,loose,hid])=>{if(hid)return;const D=d=>dA+sg*d;// pulled on over the fitting: the liner and its band are under the jacket
    if(loose){// pulled off its collar: the liner hangs out past the insulation, wire and all, and you can see into it
      add(tubeUnits([at(D(0)),at(D(e))],RL,core,detail?{ringEvery:0.5,ringKind:'wire'}:{}));
      if(detail)add(tubeUnits([at(D(e)),at(D(e+0.35)),at(D(e+0.7))],[RL+0.12,R*0.9,R*0.96],n2=>shadeMatte(PINK,n2),{ringEvery:0.22,ringKind:'fiber',ringCol:'#a8505e'}));
      const p=at(D(0)),out=v3.norm(v3.sub(p,at(D(0.5))));
      if(v3.dot(out,VW)>0.04){let u=v3.cross(out,[0,0,1]);if(Math.hypot(...u)<0.2)u=[1,0,0];u=v3.norm(u);const v=v3.cross(out,u),rg=k=>{const q=[];for(let i=0;i<20;i++){const a=i/20*6.2832;q.push(P(...v3.add(p,v3.add(v3.mul(u,Math.cos(a)*RL*k),v3.mul(v,Math.sin(a)*RL*k)))))}return 'M'+q.map(F).join('L')+'Z'};
        units.push([vdep(p)+60,`<path d="${rg(1)}" fill="#0c0c0d" stroke="#3a3d42" stroke-width=".18"/><path d="${rg(0.86)}" fill="none" stroke="#7d838a" stroke-opacity=".7" stroke-width=".09"/>`])}
      return}
    if(detail){add(tubeUnits([at(D(0)),at(D(0.3))],RL,core,{}));
      add(tubeUnits([at(D(0.3)),at(D(0.66))],RL+0.11,plastic(BND),{}));
      add(tubeUnits([at(D(0.66)),at(D(e))],RL,core,{ringEvery:0.5,ringKind:'wire'}));
      add(tubeUnits([at(D(e)),at(D(e+0.45)),at(D(e+1.1))],[RL+0.12,R*0.96,R*0.96],n2=>shadeMatte(PINK,n2),{ringEvery:0.22,ringKind:'fiber',ringCol:'#a8505e'}))}
    else add(tubeUnits([at(D(0)),at(D(e))],RL,core,{}))});
  // the air pouring out of a loose supply (or pulled into a loose return)
  if(off){const dE=bootEnd?Lt:0,p=at(dE),out=v3.norm(v3.sub(p,at(bootEnd?Lt-0.6:0.6)));let sd=v3.cross(out,[0,0,1]);if(Math.hypot(...sd)<0.2)sd=[1,0,0];sd=v3.norm(sd);let s='';
    for(let i=-1;i<=1;i++){const dir=v3.norm(v3.add(v3.add(out,v3.mul(sd,i*0.38)),[0,0,0.1])),q=[];for(let k=0;k<=10;k++){const t=k/10,w=Math.sin(t*Math.PI*2.2+i*1.3)*0.9*t;q.push(P(...v3.add(v3.add(v3.add(p,v3.mul(out,R*0.3)),v3.mul(dir,1.2+t*(16-Math.abs(i)*3))),v3.mul(sd,w))))}
      if(kind==='ret')q.reverse();xp.push(...q);const a=q[q.length-1],b=q[q.length-3],an=Math.atan2(a[1]-b[1],a[0]-b[0]);
      s+=`<path d="M${q.map(F).join('L')}" vector-effect="non-scaling-stroke"/><path d="M${F([a[0]-2*Math.cos(an-0.55),a[1]-2*Math.sin(an-0.55)])}L${F(a)}L${F([a[0]-2*Math.cos(an+0.55),a[1]-2*Math.sin(an+0.55)])}" vector-effect="non-scaling-stroke"/>`}
    units.push([vdep(p)+80,`<g fill="none" stroke="${col}" stroke-opacity=".9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</g>`])}
  // resting on the floor: a soft contact shadow under it
  if(flo){const band=w=>{const Lf=[],Rf=[];for(let i=flo[2];i<=flo[3];i++){const p=P3[i],q=P3[Math.min(P3.length-1,i+1)],r=P3[Math.max(0,i-1)];let tx=q[0]-r[0],ty=q[1]-r[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;Lf.push(P(p[0]-ty*w,p[1]+tx*w,fz+0.05));Rf.push(P(p[0]+ty*w,p[1]-tx*w,fz+0.05))}xp.push(...Lf,...Rf);return 'M'+Lf.concat(Rf.reverse()).map(F).join('L')+'Z'},dk=isDarkUI();
    units.push([-1e9,`<path d="${band(R*1.75)}" fill="#000" fill-opacity="${dk?'.16':'.07'}"/><path d="${band(R*1.25)}" fill="#000" fill-opacity="${dk?'.22':'.11'}"/>`])}
  // up close on the duct you picked: name what you're looking at (how it's hung, the jacket, the connection: one label each)
  let labs='';
  if(X.sel&&LOD&&!X.nolab){const L3=(p,t,anc)=>{labs+=lab(p,t,anc?` text-anchor="${anc}"`:'')},mk=ft.marks;
    const side=(c,dd,k)=>{const q=at(Math.min(Lt,dd+1)),r=at(Math.max(0,dd-1));let px=-(q[1]-r[1]),py=q[0]-r[0];const l=Math.hypot(px,py)||1;px/=l;py/=l;if((px-py)<0){px=-px;py=-py}return [c[0]+px*k,c[1]+py*k]};// off to the right of the duct on screen
    if(how==='hung'&&decos.length){const c=at(decos[0].d);L3([c[0]+1.5,c[1]+1.5,zA0-3],'strap')}
    if(sag&&sag.low>=0){const c=P3[iB0+sag.low];L3([c[0],c[1],c[2]-R-3.5],'sagging','middle')}
    if(flo){const dm=(flo[0]+flo[1])/2,s2=side(at(dm),dm,R*1.9+2);L3([s2[0],s2[1],fz],crush!=null?'lying on the floor, crushed':'lying on the attic floor')}
    if(off)L3([E[0],E[1],zc+R+3.5],kind==='ret'?'pulled off the grille box':'pulled off the box','middle');
    if(dCrimp!=null){const c=at(dCrimp);L3([c[0]+R+1,c[1]+R+1,c[2]+R+2],'crimped')}
    if(flat){const c=at((flat[0][0]+flat[0][1])/2);L3([c[0],c[1],c[2]+R*0.7+3],'smushed','middle')}
    if(contacts.length){const c=contacts[0][0];L3([c[0]+2,c[1]+2,c[2]-R-3],'touching: sweating')}
    if(mk.torn)L3(vadd(mk.torn,[0,0,1],3),'torn jacket');
    else if(mk.gone)L3(vadd(mk.gone,[0,0,1],3),'jacket falling apart');
    else if(cd.j==='worn'){const c=at(Lt*0.3);L3([c[0],c[1],c[2]+R+3],'old, brittle jacket','middle')}}
  for(const p of xp){if(p[0]<bb[0])bb[0]=p[0];if(p[0]>bb[2])bb[2]=p[0];if(p[1]<bb[1])bb[1]=p[1];if(p[1]>bb[3])bb[3]=p[1]}
  units.sort((p,q)=>p[0]-q[0]);let g=`<g data-bb="${bb.map(v=>v.toFixed(1)).join(' ')}"${DB}>`+units.map(u=>u[1]).join('')+'</g>';
  if(X.lk){const m=P(...at(Lt/2));(bDrawSVG.labAt||(bDrawSVG.labAt={}))[X.lk]=[m[0],m[1]-R*1.2247-4,labs?1:0]}
  if(label&&!labs){const m=P(...at(Lt/2));g+=`<text class="lab" x="${m[0].toFixed(1)}" y="${(m[1]-R*1.2247-4).toFixed(1)}" text-anchor="middle" style="font-size:8.5px;fill:${col};font-weight:700">${label}</text>`}
  return g+labs}
