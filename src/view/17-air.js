/* ---- the airflow run: the air in every duct drawn from that duct's own airflow, on a canvas over the drawing, as a task of the one render loop ----
   For each duct the engine gives two numbers: V, the air's velocity (its CFM ÷ its area, in feet a minute), and h, its health: for a room's run
   or a wye branch, the CFM that reaches the room ÷ what the room wants (a run pulled off its box: 0); a trunk takes the worse of its two
   rooms; a return, what its size can carry ÷ what it carries, 1 while it's within its limit. These are the same numbers as each duct's tag
   (its status, st, is the tag's own test). From them:
   · speed: V as inches a second (three quarters of real, so the eye can follow) scaled by h, so a starved duct crawls even where a small duct
     makes the air fast, and a healthy one flows briskly and smoothly;
   · thickness: each streak's width and the colored band under the duct grow with h;
   · density and length: a starved duct carries a few short, scattered dots; a healthy one a full stream with long tails that read as paths;
   · color: one continuous ramp: gray-red when starved, red up to half of what the room wants (the tag's own line), amber from there, a
     vibrant green at what the room needs (90 %) and up;
     the opacity follows h too, a starved duct's air stutters and its band breathes.
   Every duct's air rides a spring (vis: its h and its width): when the numbers change (a flip between Your System and Our Design, a
   resized duct) the air doesn't jump; it swells or thins with a little overshoot and settles, and on a flip to Our Design a bright wave runs
   down every duct from the plenum. The ducts and particles are plain typed arrays, so a frame is arithmetic and a few canvas strokes; the
   band under the ducts is kept as a picture of the view last drawn and simply moved while the view moves.
   The canvas is capped at 1.5× pixel density. With reduced motion the dots hold still and nothing springs. While presenting, the part tapped
   keeps its air at full strength (with a glow of its own) and the rest steps back. */
const SIM={ducts:[],ver:-1,last:0,w:0,h:0,dpr:1,frames:0,ph:{},vis:{},col:null,colT:0,wash:null,washKey:'',washT:0,tags:[],tagKey:'',tagT:0,a:[0,0],b:[0,0],buf:new Float32Array(16),fresh:false,anim:false,wave:0,
  K:64,C:8.8};// the spring: stiffness and damping (about half critically damped: there in a third of a second, a little overshoot, settled in about one)
const simOn=()=>!!AppCore&&AppCore.isSimulating&&activeScreen==='build'&&VIEW==='sys'&&!document.hidden&&!(SHOW&&WK.on&&WK.i<0);
const hexRGB=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h).trim());if(!m)return [136,136,136];const n=parseInt(m[1],16);return [n>>16,(n>>8)&255,n&255]};
const mixRGB=(a,b,t)=>[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*t));
// the health ramp, as a lookup of 65 colors over h from 0 to 1.25 (rebuilt when the theme changes)
const RAMP_N=64,RAMP_MAX=1.25;
function simColors(now){if(SIM.col&&now-SIM.colT<1000)return SIM.col;const cs=getComputedStyle(document.documentElement),dk=isDarkUI(),g=k=>(cs.getPropertyValue(k)||'').trim()||'#888888';
  const good=hexRGB(g('--flow-good')),warn=hexRGB(g('--flow-warn')),bad=hexRGB(g('--flow-bad')),gray=dk?[122,127,136]:[150,153,160],
    vivid=dk?mixRGB(good,[178,255,206],0.28):mixRGB(good,[24,214,104],0.55),
    stops=[[0,mixRGB(bad,gray,0.62)],[0.25,mixRGB(bad,gray,0.46)],[0.44,mixRGB(bad,gray,0.22)],[0.5,bad],[0.58,warn],[0.75,warn],[0.84,mixRGB(warn,good,0.6)],[0.9,good],[1.05,vivid],[RAMP_MAX,vivid]];
  const at=h=>{for(let i=1;i<stops.length;i++)if(h<=stops[i][0]){const [h0,c0]=stops[i-1],[h1,c1]=stops[i];return mixRGB(c0,c1,(h-h0)/((h1-h0)||1))}return stops[stops.length-1][1]};
  const lut=[];for(let i=0;i<=RAMP_N;i++){const c=at(i/RAMP_N*RAMP_MAX);lut.push(`rgb(${c[0]},${c[1]},${c[2]})`)}
  const prev=SIM.col;SIM.col={lut,dark:dk,bad:`rgb(${bad.join(',')})`};SIM.colT=now;if(!prev||prev.dark!==dk)SIM.washKey='';return SIM.col}
const rampAt=(C,h)=>C.lut[Math.max(0,Math.min(RAMP_N,Math.round(h/RAMP_MAX*RAMP_N)))];
function simBuild(){const F=ductFlows(false),pcs=ductPieces(),st={},fl={},hh={},rank={good:0,warn:1,bad:2},out=[];
  pcs.forEach(pc=>{const off=ductRec(pc.id).c==='off',got=F.q[pc.id]||0,tg=roomTarget(pc.id),r=off?0:tg>0?got/tg:1;st[pc.id]=pc.kind==='trunk'?'':off||r<.5?'bad':r<.75?'warn':'good';hh[pc.id]=r;fl[pc.id]={q:off?((F.lb||{})[pc.id]||0):got,dia:pc.size}});
  pcs.forEach(pc=>{if(pc.kind!=='trunk')return;const L=[pc.id+'a',pc.id+'b'];st[pc.id]=L.map(k=>st[k]).filter(Boolean).sort((a,b)=>rank[b]-rank[a])[0]||'good';hh[pc.id]=ductRec(pc.id).c==='off'?0:Math.min(...L.map(k=>hh[k]))});
  retPieces(false).forEach(p=>{if(!p.dia&&!p.chase)return;const q=(F.rq||{})[p.id]||0,mx=p.chase?chaseMax(p.ch):RETMAX[p.dia];st[p.id]=p.open||(mx&&q>mx*1.15)?'bad':mx&&q>mx?'warn':'good';
    hh[p.id]=p.open?0.2:mx&&q>mx?Math.max(0.2,1-(q/mx-1)*2.2):1;fl[p.id]={q,dia:p.dia||(p.flex||{}).dia||14}});
  const fresh=SIM.fresh;SIM.fresh=false;
  for(const [id,pa] of Object.entries(bDrawSVG.paths||{})){const f=fl[id];if(!f||!pa.pts||pa.pts.length<2||!pa.c3)continue;const n=pa.pts.length,L=pa.c3[n-1];if(!(L>1))continue;
    const px=new Float32Array(n),py=new Float32Array(n),c3=new Float32Array(n);for(let i=0;i<n;i++){px[i]=pa.pts[i][0];py[i]=pa.pts[i][1];c3[i]=pa.c3[i]}
    const A=Math.PI*Math.pow(f.dia/24,2),V=A>0?f.q/A:0,m=Math.max(5,Math.min(64,Math.round(L/10))),h=Math.max(0,Math.min(RAMP_MAX,hh[id]==null?1:hh[id])),OD=flexOD(f.dia);let ph=SIM.ph[id];
    if(!ph||ph.n!==m){ph={n:m,u:new Float32Array(m),o:new Float32Array(m),k:new Float32Array(m),w:new Float32Array(m),hd:new Float32Array(2*m)};for(let i=0;i<m;i++){ph.u[i]=(i+Math.random()*.7)/m;ph.o[i]=Math.random()*2-1;ph.k[i]=.82+Math.random()*.36;ph.w[i]=Math.random()*6.283}SIM.ph[id]=ph}
    // its spring: kept across rebuilds by id, so a flip or a resize swells from what was showing; a duct new to the drawing starts where it
    // belongs, and when the air is first turned on every duct fills from a trickle
    let v=SIM.vis[id];if(!v)v=SIM.vis[id]={h:fresh?h*0.3:h,vh:0,od:OD,vod:0};else if(fresh){v.h=h*0.3;v.vh=0}
    out.push({id,n,px,py,c3,L,dia:f.dia,q:f.q,V,h,st:st[id]||'good',ret:id.charAt(0)==='g',R:OD/2,OD})}
  SIM.ducts=out;SIM.ver=bDrawSVG.ver;SIM.washKey='';SIM.tagKey='';SIM.anim=true;
  const leg=$('simLeg'),toRooms=Math.max(0,(F.total||0)-(F.lost||0)),c={good:0,warn:0,bad:0};out.forEach(d=>{if(!d.ret)c[d.st]++});
  leg.innerHTML=`<span class="st"><b>${Math.round(toRooms)}</b> of ${Math.round(F.Qr||0)} CFM reaching the rooms</span><span class="sk"><i></i>Strong</span><span class="sk w"><i></i>Weak</span><span class="sk b"><i></i>Starved</span>`;
  leg.dataset.counts=`${c.good},${c.warn},${c.bad}`;SIM.fxAir=fxAirKind()}
// the point a true (3D) distance s along a duct, on its drawn centerline, into o
function simAt(d,s,o){const c=d.c3,n=d.n;if(s<=0){o[0]=d.px[0];o[1]=d.py[0];return}if(s>=c[n-1]){o[0]=d.px[n-1];o[1]=d.py[n-1];return}let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m}
  const t=(s-c[lo])/((c[hi]-c[lo])||1);o[0]=d.px[lo]+(d.px[hi]-d.px[lo])*t;o[1]=d.py[lo]+(d.py[hi]-d.py[lo])*t}
// a duct's band (the glow under its air, part of the duct): as wide and as green as its numbers say. It changes with the duct itself, as the
// drawing does; the air on top of it is what springs
function simBand(x,d,C,s,am){const hn=Math.max(0,Math.min(1.1,d.h)),col=rampAt(C,d.h);x.beginPath();x.moveTo(d.px[0],d.py[0]);for(let i=1;i<d.n;i++)x.lineTo(d.px[i],d.py[i]);
  x.strokeStyle=col;x.globalAlpha=((C.dark?.13:.1)+(C.dark?.14:.11)*hn)*am;x.lineWidth=d.OD*(0.34+0.6*hn/1.1);x.stroke();x.globalAlpha=((C.dark?.3:.24)+.16*hn)*am;x.lineWidth=Math.max(.9/s,d.OD*(0.05+0.09*hn));x.stroke()}
// the bands, drawn once per view (the view last drawn for real, while a finger moves it) and kept
// (drawn OV of the stage past every edge, like the drawing itself, so a pan reveals bands, not blank)
function simWash(V,C,k){const key=[SIM.ver,V.s.toFixed(4),V.cx.toFixed(1),V.cy.toFixed(1),V.ox|0,V.oy|0,SIM.w|0,SIM.h|0,k,C.dark].join('|');if(key===SIM.washKey&&SIM.wash)return SIM.wash;
  let cv=SIM.wash;if(!cv){cv=document.createElement('canvas');SIM.wash=cv}const mx=OV*SIM.w,my=OV*SIM.h,w=Math.max(1,Math.round((SIM.w+2*mx)*k)),h=Math.max(1,Math.round((SIM.h+2*my)*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.setTransform(V.s*k,0,0,V.s*k,(V.ox+mx-V.cx*V.s)*k,(V.oy+my-V.cy*V.s)*k);x.lineCap='round';x.lineJoin='round';
  for(const d of SIM.ducts)simBand(x,d,C,V.s,1);
  SIM.washKey=key;return cv}
// where the label tags are, in drawing units (read from the page only when the drawing or its tags changed, never while a finger moves it)
// (with a part lit while presenting, only the lit part's own labels: the dimmed ones under the veil don't cut holes in its air)
function simTags(V){const lit=!!document.querySelector('#bDraw svg #spotLayer'),key=SIM.ver+'|'+(_tgS||0)+'|'+lit,now=performance.now();if(SIM.tagKey&&(VX.on||key===SIM.tagKey&&now-SIM.tagT<700))return SIM.tags;
  const sr=$('bStage').getBoundingClientRect(),out=[];document.querySelectorAll(lit?'#bDraw svg #spotLayer rect.lbg,#bDraw svg #spotLayer .spotnamebg':'#bDraw svg rect.lbg').forEach(e=>{const q=e.getBoundingClientRect();if(q.width<1)return;out.push([(q.left-sr.left-V.ox-2)/V.s+V.cx,(q.top-sr.top-V.oy-2)/V.s+V.cy,(q.width+4)/V.s,(q.height+4)/V.s])});
  SIM.tags=out;SIM.tagKey=key;SIM.tagT=now;return out}
/* a duct's look at health h (the airflow mapping, in one place): speed in inches a second (its velocity, three quarters of real, scaled by
   how much of what it should carry it does), the streaks' tail and width (drawing units, at view scale s), how many of its particles run,
   their opacity and their color */
function simLook(d,h,s,C){const hv=Math.max(0,Math.min(RAMP_MAX,h)),hn=Math.min(1,hv),ph=SIM.ph[d.id];
  return {hv,hn,weak:hv<0.5,speed:Math.max(28,Math.min(170,d.V/5*.75))*(0.2+0.8*Math.pow(hn,1.35)),tail:Math.max(1.2,d.R*(0.5+3.4*Math.pow(hn,1.6))),
    width:Math.max(0.8/s,Math.min(d.R*(0.05+0.42*Math.pow(hn,1.2)),7/s)),count:Math.max(2,Math.round((ph?ph.n:8)*(0.25+0.75*hn))),alpha:0.4+0.58*Math.pow(hn,1.2),color:rampAt(C,hv),seg:hn>0.75?4:hn>0.45?3:1}}
SIM.look=(id,h)=>{const d=SIM.ducts.find(x=>x.id===id);if(!d)return null;const v=SIM.vis[d.id];return simLook(d,h!=null?h:v?v.h:d.h,bZ.scale||1,simColors(performance.now()))};
// presenting with a part tapped: which ducts keep their air at full strength (the duct tapped, every return for the return); null: all of them
function simFocus(){if(!SHOW||!buildSel||!spotOn())return null;if(buildSel.startsWith('run:'))return new Set([buildSel.slice(4)]);if(buildSel==='ret')return new Set(SIM.ducts.filter(d=>d.ret).map(d=>d.id));return new Set()}
function simTask(now){const cv=$('bSim');if(!simOn()){cv.hidden=true;SIM.last=0;return false}cv.hidden=false;
  const st=$('bStage'),sw=st.clientWidth,sh=st.clientHeight,dpr=Math.min(1.5,window.devicePixelRatio||1);
  if(SIM.w!==sw||SIM.h!==sh||SIM.dpr!==dpr){SIM.w=sw;SIM.h=sh;SIM.dpr=dpr;cv.width=Math.max(1,Math.round(sw*dpr));cv.height=Math.max(1,Math.round(sh*dpr));SIM.washKey=''}
  if(SIM.ver!==bDrawSVG.ver)simBuild();
  const dt=SIM.last?Math.min(.05,(now-SIM.last)/1000):0;SIM.last=now;SIM.frames++;
  const d0=$('bDraw'),ox=d0.offsetLeft+d0.offsetWidth/2,oy=d0.offsetTop+d0.offsetHeight/2,s=bZ.scale||1,cx=bZ.cx,cy=bZ.cy,k=dpr,C=simColors(now),still=reduceMotion(),ctx=cv.getContext('2d');
  // the springs
  let moving=false;for(const d of SIM.ducts){const v=SIM.vis[d.id];if(!v)continue;if(still||!dt){if(still){v.h=d.h;v.od=d.OD;v.vh=v.vod=0}continue}
    v.vh+=(SIM.K*(d.h-v.h)-SIM.C*v.vh)*dt;v.h+=v.vh*dt;v.vod+=(SIM.K*(d.OD-v.od)-SIM.C*v.vod)*dt;v.od+=v.vod*dt;
    if(Math.abs(d.h-v.h)>0.003||Math.abs(v.vh)>0.01||Math.abs(d.OD-v.od)>0.02||Math.abs(v.vod)>0.05)moving=true;else{v.h=d.h;v.od=d.OD;v.vh=v.vod=0}}
  SIM.anim=moving;
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.clearRect(0,0,cv.width,cv.height);
  const foc=simFocus(),dimOf=d=>foc&&!foc.has(d.id)?.26:1;
  // the bands: the kept picture of the view last drawn (moved while a finger moves the view)
  {const base=VX.on?{s:VX.s0,cx:VX.cx0,cy:VX.cy0,ox,oy}:{s,cx,cy,ox,oy},wash=simWash(base,C,k),kk=s/base.s;
    ctx.setTransform(kk,0,0,kk,(ox*(1-kk)+s*(base.cx-cx))*k,(oy*(1-kk)+s*(base.cy-cy))*k);ctx.globalAlpha=foc?.45:1;ctx.drawImage(wash,-OV*SIM.w*k,-OV*SIM.h*k);ctx.globalAlpha=1}
  ctx.setTransform(s*k,0,0,s*k,(ox-cx*s)*k,(oy-cy*s)*k);ctx.lineCap='round';ctx.lineJoin='round';const a=SIM.a,b=SIM.b;
  // the part tapped: a glow of its own along its air
  if(foc&&foc.size)for(const d of SIM.ducts){if(!foc.has(d.id))continue;const v=SIM.vis[d.id];ctx.beginPath();ctx.moveTo(d.px[0],d.py[0]);for(let i=1;i<d.n;i++)ctx.lineTo(d.px[i],d.py[i]);ctx.strokeStyle=rampAt(C,v.h);ctx.globalAlpha=.22;ctx.lineWidth=v.od*1.3;ctx.stroke()}
  for(const d of SIM.ducts){const ph=SIM.ph[d.id],v=SIM.vis[d.id];if(!ph||!v)continue;const lk=simLook(d,v.h,s,C),hv=lk.hv,hn=lk.hn,weak=lk.weak,dim=foc&&foc.has(d.id)?1.25:dimOf(d);
    if(d.h<0.5&&!still){ctx.beginPath();ctx.moveTo(d.px[0],d.py[0]);for(let i=1;i<d.n;i++)ctx.lineTo(d.px[i],d.py[i]);ctx.strokeStyle=C.bad;ctx.globalAlpha=(.05+.07*(1-Math.min(hv,0.5)/0.5))*(1+Math.sin(now*.004))*dim;ctx.lineWidth=v.od*.9;ctx.stroke()}// a starved duct breathes
    const vel=lk.speed,tl=lk.tail,lw=lk.width,seg=lk.seg,st=tl/seg,U=ph.u,O=ph.o,K=ph.k,Wp=ph.w,H=ph.hd,n=lk.count,R=d.R,c=d.c3,px=d.px,py=d.py,N=d.n,L=d.L,B=SIM.buf;let hn2=0;
    if(C.dark)ctx.globalCompositeOperation='lighter';ctx.strokeStyle=lk.color;ctx.globalAlpha=Math.min(1,lk.alpha*dim*(C.dark?.92:1));ctx.lineWidth=lw;ctx.beginPath();
    for(let i=0;i<n;i++){let sp=vel*K[i];if(weak)sp*=.4+.6*Math.max(0,Math.sin(now*.005+Wp[i]));if(!still)U[i]=(U[i]+sp*dt/d.L)%1;
      // each streak follows the duct's curve from its tail to its head, set off to one side of the centerline: one search for the head,
      // then a walk back along the centerline for the tail's points
      const s1=U[i]*L;let lo=0,hi=N-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s1)lo=m;else hi=m}
      let t=(s1-c[lo])/((c[lo+1]-c[lo])||1);const ax=px[lo]+(px[lo+1]-px[lo])*t,ay=py[lo]+(py[lo+1]-py[lo])*t;let j=lo,m2=0;
      for(let q=1;q<=seg;q++){const sq=s1-st*q;if(sq<=0){B[m2++]=px[0];B[m2++]=py[0];break}while(j>0&&c[j]>sq)j--;t=(sq-c[j])/((c[j+1]-c[j])||1);B[m2++]=px[j]+(px[j+1]-px[j])*t;B[m2++]=py[j]+(py[j+1]-py[j])*t}
      const nx=B[1]-ay,ny=ax-B[0],nl=Math.hypot(nx,ny);if(nl<1e-6)continue;const off=O[i]*R*(0.3+0.16*hn),hx=nx/nl*off,hy=ny/nl*off;
      ctx.moveTo(B[m2-2]+hx,B[m2-1]+hy);for(let q=m2-4;q>=0;q-=2)ctx.lineTo(B[q]+hx,B[q+1]+hy);ctx.lineTo(ax+hx,ay+hy);H[hn2++]=ax+hx;H[hn2++]=ay+hy}
    ctx.stroke();ctx.lineWidth=lw*(weak?1.8:1.3);ctx.beginPath();for(let i=0;i<hn2;i+=2){ctx.moveTo(H[i],H[i+1]);ctx.lineTo(H[i]+.01,H[i+1])}ctx.stroke();ctx.globalCompositeOperation='source-over';if(SIM.fxAir&&!d.ret&&hn2)simSpecks(ctx,H,hn2,lw,dim,C)}
  // the wave down every duct on a flip to Our Design
  if(SIM.wave&&!still&&now>=SIM.wave){const t=(now-SIM.wave)/1100;if(t>=1)SIM.wave=0;else{const e=1-Math.pow(1-t,2);ctx.globalCompositeOperation=C.dark?'lighter':'source-over';
    for(const d of SIM.ducts){if(d.ret)continue;const v=SIM.vis[d.id],head=e*d.L*1.15,len=Math.min(d.L*.35,60),t0=Math.max(0,head-len),t1=Math.min(d.L,head);if(t1<=t0)continue;
      ctx.beginPath();for(let j=0;j<=8;j++){simAt(d,t0+(t1-t0)*j/8,a);if(j)ctx.lineTo(a[0],a[1]);else ctx.moveTo(a[0],a[1])}ctx.strokeStyle=rampAt(C,Math.max(1,v.h));ctx.globalAlpha=.5*(1-t)*dimOf(d);ctx.lineWidth=v.od*.62;ctx.stroke()}
    ctx.globalCompositeOperation='source-over'}}
  if(SHOW&&bDrawSVG.fx&&bDrawSVG.fx.length){ctx.setTransform(s*k,0,0,s*k,(ox-cx*s)*k,(oy-cy*s)*k);fxPaint(ctx,now,s,C,still)}// (v158) what each finding does
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;for(const t of simTags({s,cx,cy,ox,oy}))ctx.clearRect(((t[0]-cx)*s+ox)*k,((t[1]-cy)*s+oy)*k,t[2]*s*k,t[3]*s*k);
  return true}
function simKick(){if(simOn())RL.add(simTask);else{const cv=$('bSim');if(cv)cv.hidden=true;SIM.last=0}}
AppCore.on('sim',v=>{$('bOut').classList.toggle('run',v);const b=$('bRun'),t=v?'Stop the air':'Run the air';b.setAttribute('aria-pressed',String(v));b.dataset.tip=t;b.setAttribute('aria-label',t);$('simLeg').hidden=!v;document.body.classList.toggle('simulating',v);
  if(v){SIM.ver=-1;SIM.fresh=true}else{const cv=$('bSim');cv.getContext('2d').clearRect(0,0,cv.width,cv.height)}simKick()});
