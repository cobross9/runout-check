/* ---- silver foil jacket ----
   A thin metalized polyester film (fiberglass scrim inside) over the insulation, never pulled smooth: it's gathered into folds and crinkled
   all over, so it doesn't mirror the attic the way metal does. Its sheen is soft and broad (the crinkles scatter the light), brightest
   where the jacket turns toward the light and a little darker toward its edges. The folds, the lumpy edge and the glints on the folds come
   later. The tube is drawn in straight-ish stretches, each a single shape with a gradient across it from the real surface normals, so the
   sheen follows every bend. Tones come from FOILPAL (light and dark mode). */
const FOILQ=12,LK3=[0.25,0.45,0.86].map(v=>v/Math.hypot(0.25,0.45,0.86)),HV3=(()=>{const v=[LK3[0]+0.57735,LK3[1]+0.57735,LK3[2]+0.57735],l=Math.hypot(v[0],v[1],v[2]);return v.map(x=>x/l)})();
function foilShade(nx,ny,nz){const dif=nx*LK3[0]+ny*LK3[1]+nz*LK3[2],hv=nx*HV3[0]+ny*HV3[1]+nz*HV3[2],nv=(nx+ny+nz)*0.57735;
  const d=dif>0?dif:0,h=hv>0?hv:0,h2=h*h;
  let e=0.48+0.3*d+0.22*h2*h2*h+0.05*(nz>0?nz:0);// soft key light, a broad sheen, a little skylight on top
  e*=0.86+0.14*(nv>0?nv:0);// a touch darker toward the edges
  return e<0?0:e>1?1:e}
function hull2d(all){all=all.slice().sort((u,v)=>u[0]-v[0]||u[1]-v[1]);const cr=(o,u,v)=>(u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]),lo=[],hi=[];
  for(const p of all){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=all.length-1;i>=0;i--){const p=all[i];while(hi.length>1&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}return lo.slice(0,-1).concat(hi.slice(0,-1))}
const FOILPAL={light:['#080909','#1e1f20','#343537','#4a4b4f','#606165','#76777b','#8c8d91','#a2a3a7','#b8b9bd','#cecfd1','#e4e5e6','#fafbfb'].map(hex2rgb),
  dark:['#050606','#171819','#292a2c','#3b3c40','#4d4e52','#5f6064','#717276','#838488','#95969a','#a7a8aa','#b9babb','#cbcccc'].map(hex2rgb)};
/* an old jacket: the metalizing has gone dull and yellow under years of attic dust, so it reflects far less */
const WORNPAL={light:['#2a2925','#3a3833','#4a4842','#5b5851','#6b6860','#7b786f','#8b877e','#9a968c','#a8a499','#b5b1a6','#c1bdb2','#cbc7bc'].map(hex2rgb),
  dark:['#141412','#1e1d1a','#282723','#33312c','#3d3b35','#47453e','#524f47','#5c5950','#666259','#706c62','#79756a','#827e72'].map(hex2rgb)};
let foilPal=FOILPAL.light,foilCache=[],wornPal=WORNPAL.light,wornCache=[];
/* a short id made from the text itself (FNV-1a), so the same gradient gets the same id in every drawing */
const strId=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
const stopOf=(pal,cache,e)=>{const q=Math.round(Math.max(0,Math.min(1,e))*120);let c=cache[q];if(c)return c;const x=q/120*11,i=Math.min(10,Math.floor(x)),t=x-i,a=pal[i],b=pal[i+1];return cache[q]=`stop-color="${rgbHex([0,1,2].map(k=>a[k]+(b[k]-a[k])*t))}"`};
const foilStop=e=>stopOf(foilPal,foilCache,e),wornStop=e=>stopOf(wornPal,wornCache,e);
/* at(d): centerline point at distance d; d0…d1: the jacket; R: radius.
   o: {LOD, lite, seed, bands, rim, gradCache,
       jac: 'worn' | 'torn' | 'gone' (what's wrong with the jacket), pinch: [[d, depth, half-width]] (a strap or a crushed spot squeezing it),
       deco: [{d, back, front}] (svg drawn just behind / just in front of the jacket at d: straps), keep: [[d0, d1]] (stretches kept in one piece),
       avoid: [d] (keep the damage off these spots), floorZ (where bits that fall off land)}
   → {units:[[depth, svg],…], bb:[x0,y0,x1,y1], marks:{torn|gone|clump|tape|crack: 3D point on the damage, for labels}} */
/* the tubes that didn't move are the same picture: keyed on the sampled centerline and every setting, the drawing of a jacket is kept
   (bounded, most recent last) and handed back with its gradients registered again, so a drag or a sheet edit only redraws what changed */
const _tubeC=new Map(),TUBE_KEEP=240,TUBE_CHARS=4e6;let _tubeChars=0;
const tubeSize=r=>r.units.reduce((a,u)=>a+(typeof u[1]==='string'?u[1].length:0),0);
function tubeTrim(){while(_tubeC.size&&(_tubeC.size>TUBE_KEEP||_tubeChars>TUBE_CHARS)){const k=_tubeC.keys().next().value;_tubeChars-=_tubeC.get(k).n;_tubeC.delete(k)}}
function foilTube(at,d0,d1,R,o){
  const GR=o&&o.gradCache;if(!GR||bDrawSVG.nocache)return foilTubeRaw(at,d0,d1,R,o);
  const lite=!!o.lite,LOD=o.LOD&&!lite,ds=LOD?0.6:lite?1.6:1.0,K=Math.max(2,Math.round((d1-d0)/ds)),pts=[];
  for(let k=0;k<=K;k++){const q=at(d0+(d1-d0)*k/K);pts.push(Math.round(q[0]*100),Math.round(q[1]*100),Math.round(q[2]*100))}
  const {gradCache,...rest}=o,key=JSON.stringify([pts,d0,d1,R,rest,foilPal===FOILPAL.dark]);
  const hit=_tubeC.get(key);
  if(hit){for(const [k,id,def] of hit.g)if(!GR.map.has(k)){GR.map.set(k,id);GR.defs.push(def)}_tubeC.delete(key);_tubeC.set(key,hit);
    return {units:hit.r.units.map(u=>u.slice()),bb:hit.r.bb.slice(),marks:{...hit.r.marks}}}
  const g=[],rec={map:{get:k=>GR.map.get(k),has:k=>GR.map.has(k),set:(k,v)=>{GR.map.set(k,v);g.push([k,v,'']);return rec.map}},defs:{push:d=>{const l=g[g.length-1];if(l&&!l[2])l[2]=d;return GR.defs.push(d)}}};
  const r=foilTubeRaw(at,d0,d1,R,{...o,gradCache:rec});
  const n=tubeSize(r);_tubeC.set(key,{r:{units:r.units.map(u=>u.slice()),bb:r.bb.slice(),marks:{...r.marks}},g,n});_tubeChars+=n;tubeTrim();
  return r}
function foilTubeRaw(at,d0,d1,R,o){
  const lite=!!o.lite,LOD=o.LOD&&!lite,f2=LOD?v=>Math.round(v*100)/100:v=>Math.round(v*10)/10,units=[],marks={};
  const ds=LOD?0.6:lite?1.6:1.0,maxLen=LOD?14:30,maxTurn=LOD?0.14:lite?0.45:0.3,NS=LOD?15:lite?7:9,NC=LOD?9:lite?5:7,thr=LOD?0.07:lite?0.12:0.035,tol=LOD?0.03:lite?0.08:0.05,grpLen=LOD?10:lite?40:20,GR=o.gradCache;
  let h=(Math.abs(o.seed|0)%2147483646)+1;const rnd=()=>{h=h*16807%2147483647;return (h-1)/2147483646};
  const K=Math.max(2,Math.round((d1-d0)/ds)),C=[],D=[];for(let k=0;k<=K;k++){D.push(d0+(d1-d0)*k/K);C.push(at(D[k]))}
  const {T,U,V}=tubeFrames(C);
  // smushed (o.flat: [[from, to, how flat]]): pressed from above, the section goes oval, flatter and a little wider, in the duct's own frame (the
  // press is across the duct from its top, whatever its slope; on a run that goes straight up it's a pinch from the side), easing in and out over
  // about a duct's width. FPW: the side of the section that faces up, FPL: across
  const fzK=new Float64Array(K+1).fill(1),fwK=new Float64Array(K+1).fill(1),FPW=[],FPL=[];
  for(let k=0;k<=K;k++){const t=T[k];let w=[-t[2]*t[0],-t[2]*t[1],1-t[2]*t[2]];const wl=Math.hypot(w[0],w[1],w[2]);w=wl>0.2?[w[0]/wl,w[1]/wl,w[2]/wl]:U[k];FPW.push(w);FPL.push([t[1]*w[2]-t[2]*w[1],t[2]*w[0]-t[0]*w[2],t[0]*w[1]-t[1]*w[0]])}
  if(o.flat&&o.flat.length)for(let k=0;k<=K;k++){let sq=1;for(const [a,b,f0] of o.flat){const fo=R*1.4,d=D[k],w=d<a?Math.max(0,1-(a-d)/fo):d>b?Math.max(0,1-(d-b)/fo):1,e=w*w*(3-2*w);sq=Math.min(sq,1-(1-f0)*e)}
    const lv=Math.sqrt(Math.max(0,1-T[k][2]*T[k][2])),q=1-(1-sq)*(0.4+0.6*lv);fzK[k]=q;fwK[k]=1+(1-q)*0.6}
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const sqz=(k,n)=>{if(fzK[k]>0.9999)return n;const w=FPW[k],l=FPL[k],a=dot(n,w)*fzK[k],b=dot(n,l)*fwK[k];return [w[0]*a+l[0]*b,w[1]*a+l[1]*b,w[2]*a+l[2]*b]};
  const unsq=(k,n)=>{const w=FPW[k],l=FPL[k],a=dot(n,w)/fzK[k],b=dot(n,l)/fwK[k];return [w[0]*a+l[0]*b,w[1]*a+l[1]*b,w[2]*a+l[2]*b]};// the oval's surface normal
  const ties=o.ties||[],bands=(o.bands||[]).concat(ties),pinch=o.pinch||[],jac=lite?'':(o.jac||''),old=o.jac==='worn'||o.jac==='gone',STOP=old?e=>wornStop(0.3+0.6*e):foilStop,dk=isDarkUI();
  const rad=k=>{let c=1;for(const b of bands){const w=(D[k]-b)/0.4;c-=0.06*Math.exp(-w*w)}for(const q of pinch){const w=(D[k]-q[0])/q[2];c-=q[1]*Math.exp(-w*w)}return R*c};
  const nrm=(k,th)=>{const cs=Math.cos(th),sn=Math.sin(th);return [U[k][0]*cs+V[k][0]*sn,U[k][1]*cs+V[k][1]*sn,U[k][2]*cs+V[k][2]*sn]};
  const phi=k=>{if(fzK[k]>0.9999)return Math.atan2(V[k][0]+V[k][1]+V[k][2],U[k][0]+U[k][1]+U[k][2]);const m=unsq(k,[1,1,1]);return Math.atan2(dot(V[k],m),dot(U[k],m))};// the side facing the viewer (for an oval, so its outline lands where the oval's edge really is)
  const scr=(k,th,r)=>{const n=sqz(k,nrm(k,th));return P(C[k][0]+n[0]*r,C[k][1]+n[1]*r,C[k][2]+n[2]*r)};
  // shading across the duct at every sample: NS stops from one silhouette edge to the other
  const PH=new Float64Array(K+1),SH=[];
  const prof=(k,n)=>{const ph=PH[k],u=U[k],v=V[k],e=new Float64Array(n),fw=fwK[k],fz=fzK[k];for(let s=0;s<n;s++){const th=ph+Math.PI/2-s*Math.PI/(n-1),cs=Math.cos(th),sn=Math.sin(th);let x=u[0]*cs+v[0]*sn,y=u[1]*cs+v[1]*sn,z=u[2]*cs+v[2]*sn;
    if(fz<0.9999){const m=unsq(k,[x,y,z]),l=Math.hypot(m[0],m[1],m[2])||1;x=m[0]/l;y=m[1]/l;z=m[2]/l}e[s]=foilShade(x,y,z)}return e};
  for(let k=0;k<=K;k++){PH[k]=phi(k);SH.push(prof(k,NC))}
  // ---- the folds. The thin foil is gathered over the insulation, so it folds around the duct every inch or two, never evenly, some folds
  // only part way round and none quite square to the duct; tighter on the inside of a bend, where a tie cinches it and either side of a strap.
  // Up close there's room for more of them; far out, fewer and softer, so they never turn into stripes. Their own random numbers, so zooming
  // in doesn't move the damage around. ----
  let fh=(Math.abs((o.seed|0)*7+13)%2147483646)+1;const frnd=()=>{fh=fh*16807%2147483647;return (fh-1)/2147483646};
  const FOLDS=[];
  const mkFold=(d,w,full)=>{const part=!full&&frnd()<0.32,a0=part?-1+frnd()*0.9:-1,a1=part?Math.min(1,a0+0.7+frnd()*0.9):1;
    return {d,w:Math.min(1.25,w*(0.55+frnd()*0.55)),a0,a1,m:0.07+frnd()*(LOD?0.22:0.35),f:1.3+frnd()*2.6,ph:frnd()*6.2832,t:(frnd()-0.5)*(LOD?0.45:0.7),dw:LOD?0.36:0.6}};
  const kap=d=>{const k=Math.max(1,Math.min(K-1,Math.round((d-d0)/ds))),ta=T[k-1],tb=T[k+1],v=[tb[0]-ta[0],tb[1]-ta[1],tb[2]-ta[2]];return [Math.hypot(v[0],v[1],v[2])/((D[k+1]-D[k-1])||1)*R,v,k]};
  if(!lite){const sp=(LOD?1.3:2.6)*(o.loose?0.8:1),spv=(LOD?2.1:2.0)*(o.loose?0.8:1),nearB=(d,r)=>bands.some(b=>Math.abs(d-b)<r);
    for(let d=d0+0.35+frnd()*sp;d<d1-0.35;d+=sp+frnd()*spv)if(!nearB(d,0.6)&&!pinch.some(q=>Math.abs(d-q[0])<q[2]*0.75))FOLDS.push(mkFold(d,(0.5+0.65*Math.min(1,kap(d)[0]/0.3))*(o.loose?1.2:1)));
    for(const b of ties)for(const sd of [-1,1])for(const x of [0.7,1.25,1.95]){const d=b+sd*(x+frnd()*0.2);if(d>d0+0.2&&d<d1-0.2)FOLDS.push(mkFold(d,0.9))}// gathered where a tie cinches it
    for(const q of pinch)if(q[1]>0.03)for(const sd of [-1,1]){const d=q[0]+sd*(q[2]*0.85+0.2+frnd()*0.25);if(d>d0+0.3&&d<d1-0.3)FOLDS.push(mkFold(d,1+q[1]*2,true))}// buckled either side of a strap or a stepped-on spot
    for(let d=d0+0.5;d<d1-0.5;){const [kr,v,k]=kap(d);
      if(kr>0.12&&!nearB(d,0.5)){// the inside of a bend bunches up: short folds across just that side
        const thIn=Math.atan2(v[0]*V[k][0]+v[1]*V[k][1]+v[2]*V[k][2],v[0]*U[k][0]+v[1]*U[k][1]+v[2]*U[k][2]);let dl=thIn-PH[k];dl-=6.2832*Math.round(dl/6.2832);
        const ac=dl/(Math.PI/2),a0=Math.max(-1,ac-0.72),a1=Math.min(1,ac+0.72);if(a1-a0>0.2){const Fd=mkFold(d,0.55+0.6*Math.min(1,kr/0.45),true);Fd.a0=a0;Fd.a1=a1;Fd.m*=0.5;FOLDS.push(Fd)}
        d+=(LOD?0.7:1.4)+frnd()*(LOD?0.45:0.7)}else d+=0.5}
    FOLDS.sort((u,v)=>u.d-v.d)}
  const foldLB=x=>{let lo=0,hi=FOLDS.length;while(lo<hi){const m=(lo+hi)>>1;if(FOLDS[m].d<x)lo=m+1;else hi=m}return lo};
  const fAt=(Fd,a)=>Fd.d+Fd.m*Math.sin(Fd.f*a+Fd.ph)+Fd.t*a;// where a fold crosses the jacket at a (-1 and 1: the two edges)
  // the edge dips a little at each fold that reaches it, so the outline is lumpy the way gathered foil is, not a clean pipe
  const dipK=LOD?0.055:0.035;
  const radS=(d,side)=>{let c=1;for(const b of bands){const w=(d-b)/0.4;c-=0.06*Math.exp(-w*w)}for(const q of pinch){const w=(d-q[0])/q[2];c-=q[1]*Math.exp(-w*w)}
    for(let i=foldLB(d-1.6);i<FOLDS.length&&FOLDS[i].d<d+1.6;i++){const Fd=FOLDS[i];if(side>0?Fd.a1<0.95:Fd.a0>-0.95)continue;const x=(d-fAt(Fd,side))/Fd.dw;if(x*x<9)c-=dipK*Fd.w*Math.min(1.2,Fd.w)*Math.exp(-x*x)}
    return R*c};
  // pieces break on a fold where they can, so the change in shading reads as the fold
  const ribK=new Uint8Array(K+1);for(const Fd of FOLDS)if(Fd.a1-Fd.a0>1.2)ribK[Math.max(1,Math.min(K-1,Math.round((Fd.d-d0)/ds)))]=1;
  // pieces: a new one starts when the shading has drifted, the duct has turned, or the piece is long
  const cuts=[0];{let c0=0;for(let k=1;k<=K;k++){const t=T[c0],tk=T[k];let drift=0,mean=0,ws=0;for(let s=0;s<NC;s++){const th=Math.PI*(s/(NC-1)-0.5),w=Math.cos(th)+0.15,d=Math.abs(SH[k][s]-SH[c0][s]);mean+=w*d;ws+=w;if(d*w>drift)drift=d*w}drift=0.5*drift+mean/ws;
    if(drift>thr||t[0]*tk[0]+t[1]*tk[1]+t[2]*tk[2]<Math.cos(maxTurn)||D[k]-D[c0]>maxLen){let c=Math.max(c0+1,k-1);if(!lite){let b=-1;for(let q=c;q>Math.max(c0,c-3);q--)if(ribK[q]){b=q;break}if(b<0&&c+1<K&&ribK[c+1]&&c+1<=k)b=c+1;if(b>c0)c=b}if(c>c0&&c<K){cuts.push(c);c0=c;k=Math.max(k,c)}}}if(cuts[cuts.length-1]!==K)cuts.push(K)}
  const cutSet=new Set(cuts.slice(1,-1));
  const SL1=[],SL2=[];for(let k=0;k<=K;k++){const r=rad(k);SL1.push(scr(k,PH[k]+Math.PI/2,r));SL2.push(scr(k,PH[k]-Math.PI/2,r))}
  // the two edges, with points between the samples so the dips at the folds show
  const hSil=lite?0:LOD?0.2:0.45,RS1=[],RS2=[],kI1=new Int32Array(K+1),kI2=new Int32Array(K+1);
  const silPt=(k,u,side,r)=>{const k2=Math.min(K,k+1),a=nrm(k,PH[k]+side*Math.PI/2),b=nrm(k2,PH[k2]+side*Math.PI/2),l=Math.hypot(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u)||1,sa=sqz(k,a),sb=sqz(k2,b),n=[sa[0]+(sb[0]-sa[0])*u,sa[1]+(sb[1]-sa[1])*u,sa[2]+(sb[2]-sa[2])*u];
    return P(C[k][0]+(C[k2][0]-C[k][0])*u+n[0]/l*r,C[k][1]+(C[k2][1]-C[k][1])*u+n[1]/l*r,C[k][2]+(C[k2][2]-C[k][2])*u+n[2]/l*r)};
  const dipNear=(dA,dB,side)=>{for(let i=foldLB(dA-1.6);i<FOLDS.length&&FOLDS[i].d<dB+1.6;i++){const Fd=FOLDS[i];if(side>0?Fd.a1<0.95:Fd.a0>-0.95)continue;const x=fAt(Fd,side);if(x>dA-Fd.dw*1.8&&x<dB+Fd.dw*1.8)return true}return false};
  for(const [RS,kI,side] of [[RS1,kI1,1],[RS2,kI2,-1]])for(let k=0;k<=K;k++){kI[k]=RS.length;RS.push(silPt(k,0,side,radS(D[k],side)));
    if(k<K&&hSil&&dipNear(D[k],D[k+1],side)){const m=Math.ceil((D[k+1]-D[k])/hSil)-1;for(let q=1;q<=m;q++){const u=q/(m+1);RS.push(silPt(k,u,side,radS(D[k]+(D[k+1]-D[k])*u,side)))}}}
  const cap=(k,dir)=>{const a=P(...C[Math.max(0,k-1)]),b=P(...C[Math.min(K,k+1)]),tx=(b[0]-a[0])*dir,ty=(b[1]-a[1])*dir,r1=radS(D[k],1),r2=radS(D[k],-1),half=sg=>{const q=[];for(let i=1;i<8;i++)q.push(scr(k,PH[k]+Math.PI/2+sg*i/8*Math.PI,r1+(r2-r1)*i/8));return q};
    const h1=half(1),h2=half(-1),c=P(...C[k]),sc=q=>(q[3][0]-c[0])*tx+(q[3][1]-c[1])*ty;return sc(h1)>sc(h2)?h1:h2};
  const arc=(k,a0,a1,off)=>{const c=[C[k][0]+T[k][0]*off,C[k][1]+T[k][1]*off,C[k][2]+T[k][2]*off],ph2=PH[k],r2=rad(k)*1.004,q=[];
    for(let i=0;i<=8;i++){const th=ph2+Math.PI/2-(a0+(a1-a0)*i/8)*Math.PI,n=sqz(k,nrm(k,th));q.push(P(c[0]+n[0]*r2,c[1]+n[1]*r2,c[2]+n[2]*r2))}
    return 'M'+q.map(p=>f2(p[0])+' '+f2(p[1])).join('L')};
  // ---- what's wrong with the jacket, laid out before the pieces are grouped so no group ends partway through it.
  // Positions on the jacket are (d, a): a runs across the side you can see, -1 and 1 at the two silhouette edges, 0 facing you. ----
  const kAt=d=>{const x=Math.max(0,Math.min(K-1e-6,(d-d0)/(d1-d0)*K)),k=Math.floor(x);return [k,x-k]};
  const surf=(d,a,s=1)=>{const [k,u]=kAt(d),p=scr(k,PH[k]+a*Math.PI/2,rad(k)*s),q=scr(k+1,PH[k+1]+a*Math.PI/2,rad(k+1)*s);return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]};
  const surf3=(d,a,s=1)=>{const [k]=kAt(d),n=sqz(k,nrm(k,PH[k]+a*Math.PI/2)),r=rad(k)*s;return [C[k][0]+n[0]*r,C[k][1]+n[1]*r,C[k][2]+n[2]*r]};
  const PS=q=>'M'+q.map(p=>f2(p[0])+' '+f2(p[1])).join('L')+'Z',PL=q=>'M'+q.map(p=>f2(p[0])+' '+f2(p[1])).join('L');
  const lowSide=d=>surf(d,1)[1]>=surf(d,-1)[1]?1:-1;// the silhouette edge that's lower on screen: what hangs, hangs from there
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;const xb=p=>{if(p[0]<bx0)bx0=p[0];if(p[0]>bx1)bx1=p[0];if(p[1]<by0)by0=p[1];if(p[1]>by1)by1=p[1]};
  const feats=[],avoid=o.avoid||[];
  const free=(dc,hw)=>dc-hw>d0+1.5&&dc+hw<d1-1.5&&!avoid.some(x=>Math.abs(x-dc)<hw+2.5)&&!feats.some(f=>dc+hw>f.lo-1&&dc-hw<f.hi+1);
  const spot=(hw,tries=14)=>{for(let i=0;i<tries;i++){const dc=d0+hw+2+rnd()*Math.max(0.1,d1-d0-2*hw-4);if(free(dc,hw))return dc}return null};
  const INS=dk?['#c07d87','#9a5865','#7d3f4c']:['#eba6b0','#cf7f8d','#b05d6c'],LINER='#141516';
  const ring=(dc,ac,Ld,Wa,n,jag)=>{const q=[];for(let i=0;i<n;i++){const f=i/n*6.2832,j1=1-jag/2+rnd()*jag,j2=1-jag/2+rnd()*jag;q.push([dc+Math.cos(f)*Ld*j1,Math.max(-1,Math.min(1,ac+Math.sin(f)*Wa*j2))])}return q};
  const fibers=(dc,ac,Ld,Wa,n,col)=>{let s='';for(let i=0;i<n;i++){const d=dc+(rnd()-0.5)*1.4*Ld,a=Math.max(-0.97,Math.min(0.97,ac+(rnd()-0.5)*1.4*Wa)),p=surf(d,a),an=rnd()*6.28,l=0.35+rnd()*0.75,b=(rnd()-0.5)*0.8;
      s+=`M${f2(p[0])} ${f2(p[1])}q${f2(Math.cos(an+b)*l*0.6)} ${f2(Math.sin(an+b)*l*0.6)} ${f2(Math.cos(an)*l)} ${f2(Math.sin(an)*l)}`}
    return s?`<path d="${s}" fill="none" stroke="${col}" stroke-opacity=".7" stroke-width=".1" stroke-linecap="round"/>`:''};
  // a hole in the jacket: fiberglass inside (shadowed under the edge toward the light), sometimes torn through to the black liner; the cut foil edge
  const hole=(dc,ac,Ld,Wa,o2={})=>{const q=ring(dc,ac,Ld,Wa,o2.n||18,o2.jag||0.45),S=q.map(p=>surf(p[0],p[1])),id='tc'+(_cg++);
    let s=`<clipPath id="${id}"><path d="${PS(S)}"/></clipPath><path d="${PS(S)}" fill="${INS[0]}"/><g clip-path="url(#${id})"><path d="${PS(S.map(p=>[p[0]+0.35,p[1]+0.5]))}" fill="none" stroke="${INS[1]}" stroke-width="${f2(Math.min(1.2,0.3+Ld*0.18))}" stroke-opacity=".6"/>`;
    if(LOD)s+=fibers(dc,ac,Ld,Wa,Math.round(6+Ld*3.5),INS[2]);
    if(o2.liner){const lc=dc+(rnd()-0.5)*Ld*0.5,la=ac+(rnd()-0.5)*Wa*0.5,lq=ring(lc,la,Ld*0.5,Wa*0.5,14,0.55),LS=lq.map(p=>surf(p[0],p[1])),id2='tc'+(_cg++);
      let wv='';for(let d=lc-Ld*0.6;d<lc+Ld*0.6;d+=0.55){const ln=[];for(let i=0;i<=6;i++)ln.push(surf(d+i*0.03,-1+i/3));wv+=PL(ln)}
      s+=`<clipPath id="${id2}"><path d="${PS(LS)}"/></clipPath><path d="${PS(LS)}" fill="${LINER}" stroke="${INS[2]}" stroke-width=".18" stroke-opacity=".7"/><path d="${wv}" clip-path="url(#${id2})" fill="none" stroke="#8a9097" stroke-opacity=".75" stroke-width=".09"/>`}
    s+=`</g><path d="${PS(S)}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".22" stroke-linejoin="round"/>`;
    if(LOD)s+=`<path d="${PS(S.map(p=>[p[0]-0.12,p[1]-0.16]))}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".1"/>`;
    return {s,S}};
  // the flap of jacket that tore loose, hanging from the bottom edge of the tear, with its shadow on the duct
  const flap=S=>{let lo=0;S.forEach((p,i)=>{if(p[1]>S[lo][1])lo=i});const n=S.length,span=Math.max(3,Math.round(n/3)),i0=lo-Math.floor(span/2),H=[];for(let i=0;i<=span;i++)H.push(S[((i0+i)%n+n)%n]);
    let y0=1e9,y1=-1e9;S.forEach(p=>{y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});const L=0.7+Math.min(4.5,(y1-y0)*(0.3+rnd()*0.3)),sw=(rnd()-0.5)*1.4;
    const F=H.map((p,i)=>{const t=i/span,m=Math.sin(Math.PI*t);return [p[0]+sw*m+(t-0.5)*0.5,p[1]+L*(0.3+0.7*m)]}).reverse(),all=H.concat(F);F.forEach(xb);
    return `<path d="${PS(all.map(p=>[p[0]+0.3,p[1]+0.35]))}" fill="#000" fill-opacity=".2"/><path d="${PS(all)}" fill="${dk?'#8d9095':'#d6d8db'}" stroke="#2c2f33" stroke-opacity=".55" stroke-width=".14" stroke-linejoin="round"/>`};
  // a strip of loose jacket hanging off the bottom: it narrows and sways as it hangs, ends ragged, and partway down often twists to show
  // its pale back
  const shred=(d,w,L)=>{const sd=lowSide(d),A0=surf(d-w/2,sd*0.9),A1=surf(d+w/2,sd*0.9),sw=(rnd()-0.5)*2.4,ax=A1[0]-A0[0],ay=A1[1]-A0[1],mx=(A0[0]+A1[0])/2,my=(A0[1]+A1[1])/2;
    const pt=(t,u)=>{const nw=1-0.55*t;return [mx+sw*t*t+(u-0.5)*ax*nw,my+L*t+(u-0.5)*ay*nw]},rag=[[0.97,0.1],[0.86+rnd()*0.08,0.35],[1,0.55+rnd()*0.15],[0.84+rnd()*0.1,0.8],[0.95,0.95]];
    const side=(u,t0,t1)=>{const q=[];for(let k=0;k<=3;k++)q.push(pt(t0+(t1-t0)*k/3,u));return q},tw=0.3+rnd()*0.35;
    const out=[...side(0,0,0.95),...rag.map(([t,u])=>pt(t,u)),...side(1,0.95,0)];out.forEach(xb);
    const c=dk?['#6a665d','#8e8f8c']:['#a7a298','#dedfdb'];
    let s=`<path d="${PS(out)}" fill="${c[0]}" stroke="#000" stroke-opacity=".35" stroke-width=".1" stroke-linejoin="round"/>`;
    if(rnd()<0.6)s+=`<path d="${PS([...side(0,tw,0.95),...rag.map(([t,u])=>pt(t,u)),...side(1,0.95,tw)])}" fill="${c[1]}" stroke="#000" stroke-opacity=".3" stroke-width=".08"/>`;
    return s};
  // a wad of fiberglass sagging out where the jacket's gone along the bottom
  const clump=(d,w,Hc)=>{const sd=lowSide(d),A0=surf(d-w,sd*0.96),A1=surf(d+w,sd*0.96),yb=Math.max(A0[1],A1[1]),j=()=>(rnd()-0.5)*0.8;
    const m1=[A0[0]+(A1[0]-A0[0])*0.28+j(),yb+Hc*(0.75+rnd()*0.3)],m2=[A0[0]+(A1[0]-A0[0])*0.72+j(),yb+Hc*(0.9+rnd()*0.35)];xb([m1[0]-1,m1[1]+0.5]);xb([m2[0]+1,m2[1]+0.8]);
    const pth=`M${f2(A0[0])} ${f2(A0[1])}C${f2(A0[0]-0.4)} ${f2(m1[1]-0.6)} ${f2(m1[0]-1)} ${f2(m1[1]+0.3)} ${f2(m1[0])} ${f2(m1[1])}S${f2(m2[0]-0.6)} ${f2(m2[1]+0.8)} ${f2(m2[0])} ${f2(m2[1])}S${f2(A1[0]+0.5)} ${f2(A1[1]+Hc*0.4)} ${f2(A1[0])} ${f2(A1[1])}Z`;
    let s=`<path d="${pth}" fill="${INS[0]}" stroke="${INS[2]}" stroke-opacity=".4" stroke-width=".14"/>`;
    if(LOD){let fb='';for(let i=0;i<9;i++){const x=A0[0]+(A1[0]-A0[0])*(0.15+rnd()*0.7),y=yb+Hc*(0.15+rnd()*0.6),an=rnd()*6.28,l=0.3+rnd()*0.6;fb+=`M${f2(x)} ${f2(y)}l${f2(Math.cos(an)*l)} ${f2(Math.sin(an)*l)}`}s+=`<path d="${fb}" fill="none" stroke="${INS[2]}" stroke-opacity=".6" stroke-width=".1" stroke-linecap="round"/>`}
    return s};
  // a band of old gray duct tape around the jacket, one corner lifting where the adhesive has let go
  const tape=(dc,w)=>{const N=10,A=[],B=[];for(let i=0;i<=N;i++){const a=-1+2*i/N;A.push(surf(dc-w/2,a,1.012));B.push(surf(dc+w/2,a,1.012))}
    const col=dk?'#6e7175':'#a9acae';let s=`<path d="${PS(A.concat(B.slice().reverse()))}" fill="${col}" fill-opacity=".94" stroke="#000" stroke-opacity=".3" stroke-width=".12"/>`;
    s+=`<path d="${PL(A.slice(0,4).concat(B.slice(0,4).reverse()))}" fill="#000" fill-opacity=".12"/>`;
    if(LOD){let wv='';for(let t=0.2;t<1;t+=0.2){const q=[];for(let i=0;i<=N;i++)q.push(surf(dc-w/2+w*t,-1+2*i/N,1.013));wv+=PL(q)}s+=`<path d="${wv}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width=".08"/>`}
    const c0=surf(dc+w/2,0.8,1.012),c1=surf(dc+w/2,0.4,1.012),c2=surf(dc+w*0.05,0.62,1.012),lf=[c2[0]+1.1,c2[1]-0.7];
    s+=`<path d="M${f2(c0[0])} ${f2(c0[1])}L${f2(lf[0])} ${f2(lf[1])}L${f2(c1[0])} ${f2(c1[1])}Z" fill="${dk?'#8a8d91':'#c6c8ca'}" stroke="#000" stroke-opacity=".32" stroke-width=".1"/>`;
    return s};
  // brittle jacket splitting along the helix
  const crack=(dc,ac)=>{let d=dc,a=ac;const q=[surf(d,a)],n=4+Math.floor(rnd()*4),da=(rnd()<0.5?1:-1)*0.14;for(let i=0;i<n;i++){d+=(rnd()-0.3)*0.35;a+=da*(0.6+rnd()*0.8);if(a<-0.95||a>0.95)break;q.push(surf(d,a))}
    const pth=PL(q);return `<path d="${pth}" fill="none" stroke="#1b1914" stroke-opacity=".6" stroke-width=".13" stroke-linejoin="round"/><path d="${pth}" transform="translate(.08 .1)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".07"/>`};
  // bits that fell off, lying on the floor under the duct
  const debris=d=>{if(o.floorZ==null)return;const c3=at(d),x=c3[0]+(rnd()-0.5)*R*1.8,y=c3[1]+(rnd()-0.5)*R*1.8,p=P(x,y,o.floorZ+0.2),rx=0.7+rnd()*1.2;xb([p[0]-rx,p[1]-rx]);xb([p[0]+rx,p[1]+rx]);
    units.push([x+y+o.floorZ,`<ellipse cx="${f2(p[0])}" cy="${f2(p[1])}" rx="${f2(rx)}" ry="${f2(rx*0.5)}" fill="${INS[0]}" fill-opacity=".85" stroke="${INS[2]}" stroke-opacity=".35" stroke-width=".1"/>`])};
  if(jac){const Lj=d1-d0;
    if(jac==='torn'){const n=Math.max(1,Math.min(3,Math.round(Lj/45)));let big=0;
      for(let i=0;i<n;i++){const Ld=2.2+rnd()*2.4,dc=spot(Ld+1);if(dc==null)continue;const ac=(rnd()-0.5)*0.8,Wa=0.24+rnd()*0.22,hl=hole(dc,ac,Ld,Wa);
        feats.push({d:dc,lo:dc-Ld-1.5,hi:dc+Ld+1.5,s:hl.s+(rnd()<0.85?flap(hl.S):'')});if(Ld>big){big=Ld;marks.torn=surf3(dc,ac)}}}
    if(jac==='gone'){const n=Math.max(2,Math.min(6,Math.round(Lj/17)));let big=0;
      for(let i=0;i<n;i++){const Ld=4+rnd()*5.5,dc=spot(Ld*1.5+1);if(dc==null)continue;const ac=(rnd()-0.5)*0.9,Wa=0.55+rnd()*0.45,hl=hole(dc,ac,Ld,Wa,{n:24,jag:0.65,liner:rnd()<0.8});let s=hl.s+(rnd()<0.55?flap(hl.S):'');
        // where the hole reaches the bottom edge the insulation sags out of it; strips of jacket hang off either side
        const sd=lowSide(dc);if(ac*sd+Wa>0.8){s+=clump(dc+(rnd()-0.5)*Ld*0.5,1.1+rnd()*1.3,1.6+rnd()*2.4);if(!marks.clump)marks.clump=surf3(dc,sd);debris(dc)}
        for(let m=0;m<2;m++)if(rnd()<0.8){const dd=dc+(m?1:-1)*Ld*(0.6+rnd()*0.5);s+=shred(dd,1.4+rnd()*1.3,3+rnd()*6);if(rnd()<0.5)debris(dd)}
        feats.push({d:dc,lo:dc-Ld*1.6-1,hi:dc+Ld*1.6+1,s});if(Ld>big){big=Ld;marks.gone=surf3(dc,ac)}}
      for(let i=0,m=Math.round(Lj/20);i<m;i++){const dc=spot(1.6,6);if(dc==null)continue;feats.push({d:dc,lo:dc-1.9,hi:dc+1.9,s:shred(dc,1.3+rnd()*1.2,2.5+rnd()*5)})}}
    if(old){const nt=jac==='worn'?Math.max(1,Math.min(2,Math.round(Lj/60))):(rnd()<0.5?1:0);
      for(let i=0;i<nt;i++){const w=2+rnd()*0.8,dc=spot(w/2+0.5);if(dc==null)continue;feats.push({d:dc,lo:dc-w/2-0.5,hi:dc+w/2+0.5,s:tape(dc,w)});if(!marks.tape)marks.tape=surf3(dc,0.3)}
      if(LOD){const nc=Math.round(Lj/(jac==='worn'?8:14));for(let i=0;i<nc;i++){const dc=spot(1.2,5);if(dc==null)continue;const ac=(rnd()-0.5)*1.4;feats.push({d:dc,lo:dc-1.2,hi:dc+1.2,s:crack(dc,ac)});if(!marks.crack)marks.crack=surf3(dc,ac)}}}}
  const keep=(o.keep||[]).concat(feats.map(f=>[f.lo,f.hi]),ties.map(d=>[d-1,d+1])),inKeep=d=>keep.some(r=>d>r[0]-0.3&&d<r[1]+0.3),decos=o.deco||[];
  // pieces are gathered into groups along the duct; each group paints what's behind it (a strap's far leg), its pieces (nearest last),
  // then its ribs, its edge, the damage on it and what's in front of it, in one go
  let j=0;while(j<cuts.length-1){const g0=j;while(j<cuts.length-1&&(j===g0||D[cuts[j+1]]-D[cuts[g0]]<=grpLen||inKeep(D[cuts[j]])))j++;const gEnd=j;
    const k0=cuts[g0],k1=cuts[gEnd],last=gEnd>=cuts.length-1,mine=x=>x>=D[k0]&&(x<D[k1]||last&&x<=D[k1]+1e-6);
    const pieces=[];for(let q=g0;q<gEnd;q++){const c0=cuts[q],c1=cuts[q+1],e1=c1;
      const ce=cap(e1,1),cs=cap(c0,-1),a1i=kI1[c0],b1i=kI1[e1],a2i=kI2[c0],b2i=kI2[e1],hull=RS1.slice(a1i,b1i+1);// the cap that faces along the duct joins the two edges at each end
      if(Math.hypot(ce[0][0]-RS1[b1i][0],ce[0][1]-RS1[b1i][1])<=Math.hypot(ce[0][0]-RS2[b2i][0],ce[0][1]-RS2[b2i][1]))hull.push(...ce);else hull.push(...ce.slice().reverse());
      hull.push(...RS2.slice(a2i,b2i+1).reverse());
      if(Math.hypot(cs[0][0]-RS2[a2i][0],cs[0][1]-RS2[a2i][1])<=Math.hypot(cs[0][0]-RS1[a1i][0],cs[0][1]-RS1[a1i][1]))hull.push(...cs);else hull.push(...cs.slice().reverse());
      for(const p of hull){if(p[0]<bx0)bx0=p[0];if(p[0]>bx1)bx1=p[0];if(p[1]<by0)by0=p[1];if(p[1]>by1)by1=p[1]}
      const m=(c0+c1)>>1,ph=PH[m],r=rad(m),A=scr(m,ph+Math.PI/2,r),B=scr(m,ph-Math.PI/2,r),dx=B[0]-A[0],dy=B[1]-A[1],L2=dx*dx+dy*dy||1,id='cg'+(_cg++);
      const fp=prof(m,NS),all=[];for(let s=0;s<NS;s++){const q2=scr(m,ph+Math.PI/2-s*Math.PI/(NS-1),r);all.push([Math.max(0,Math.min(1,((q2[0]-A[0])*dx+(q2[1]-A[1])*dy)/L2)),fp[s]])}
      all.sort((u,v)=>u[0]-v[0]);
      const keep2=new Uint8Array(NS);keep2[0]=keep2[NS-1]=1;const dp=(i0,i1)=>{let bi=-1,bd=tol;const a=all[i0],b=all[i1],w=b[0]-a[0]||1e-9;
        for(let i=i0+1;i<i1;i++){const e=a[1]+(b[1]-a[1])*(all[i][0]-a[0])/w,d=Math.abs(all[i][1]-e);if(d>bd){bd=d;bi=i}}if(bi>0){keep2[bi]=1;dp(i0,bi);dp(bi,i1)}};dp(0,NS-1);
      const st=all.filter((x,i)=>keep2[i]);
      const stops=st.map(([q2,e])=>`<stop offset="${Math.round(q2*200)/200}" ${STOP(Math.round(e*120)/120)}/>`).join('');let ref=GR&&GR.map.get(stops),defs='';
      if(GR&&!ref){ref='fs'+strId(stops);GR.map.set(stops,ref);GR.defs.push(`<linearGradient id="${ref}">${stops}</linearGradient>`)}
      const gl=`gradientUnits="userSpaceOnUse" x1="${f2(A[0])}" y1="${f2(A[1])}" x2="${f2(B[0])}" y2="${f2(B[1])}"`,hp=`M${hull.map(p=>f2(p[0])+' '+f2(p[1])).join('L')}Z`;
      defs=ref?`<linearGradient id="${id}" href="#${ref}" ${gl}/>`:`<linearGradient id="${id}" ${gl}>${stops}</linearGradient>`;
      let dust='';// an old jacket wears a coat of attic dust on everything that faces up
      if(old&&!lite){const dd=[];for(let s=0;s<NS;s+=LOD?2:1){const th=ph+Math.PI/2-s*Math.PI/(NS-1),n=nrm(m,th),q2=scr(m,th,r);let w=(n[2]-0.15)/0.6;w=w<0?0:w>1?1:w;dd.push([Math.max(0,Math.min(1,((q2[0]-A[0])*dx+(q2[1]-A[1])*dy)/L2)),w*w*(3-2*w)])}
        dd.sort((u,v)=>u[0]-v[0]);const dcol=dk?'#4a3f2c':'#8a7655',dst=dd.map(([q2,w])=>`<stop offset="${Math.round(q2*50)/50}" stop-color="${dcol}" stop-opacity="${(Math.round(w*10)*0.032).toFixed(3)}"/>`).join('');
        let dref=GR&&GR.map.get(dst);if(GR&&!dref){dref='fd'+strId(dst);GR.map.set(dst,dref);GR.defs.push(`<linearGradient id="${dref}">${dst}</linearGradient>`)}const did='cg'+(_cg++);
        dust=(dref?`<linearGradient id="${did}" href="#${dref}" ${gl}/>`:`<linearGradient id="${did}" ${gl}>${dst}</linearGradient>`)+`<path d="${hp}" fill="url(#${did})"/>`}
      pieces.push([C[m][0]+C[m][1]+C[m][2],`${defs}<path d="${hp}" fill="url(#${id})"/>${dust}`])}
    pieces.sort((u,v)=>u[0]-v[0]);let g=decos.filter(x=>mine(x.d)).map(x=>x.back||'').join('')+pieces.map(x=>x[1]).join('');
    // the folds on this stretch: a soft shadow on the side of each fold away from the light, the crease, and a bright edge on the side toward
    // the light (brighter where that side faces it). Up close, small crinkles between the folds and now and then a glint on one; an old jacket
    // is more crinkled and doesn't glint
    if(FOLDS.length){const B={sb:'',v1:'',v2:'',h1:'',h2:'',h3:'',mc:'',ml:'',gl:'',pw1:'',pw2:'',pk1:'',pk2:''},dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      // each puff of jacket between two folds catches the light a little differently
      {const fl2=[];for(let i=foldLB(D[k0]-1e-6);i<FOLDS.length&&FOLDS[i].d<=D[k1]+1e-6;i++){const Fd=FOLDS[i];if(mine(Fd.d)&&Fd.a0<-0.95&&Fd.a1>0.95)fl2.push(Fd)}
        for(let q=0;q+1<fl2.length;q++){const r=frnd();if(r>0.75)continue;const Fa=fl2[q],Fb=fl2[q+1],n=LOD?6:4,top=[],bot=[];
          for(let i=0;i<=n;i++){const a=-0.96+1.92*i/n;top.push(surf(fAt(Fa,a)+0.04,a,0.985));bot.push(surf(fAt(Fb,a)-0.04,a,0.985))}
          B[r<0.2?'pw2':r<0.42?'pw1':r<0.6?'pk1':'pk2']+=PS(top.concat(bot.reverse()))}}
      const sgAt=k=>dot3(T[k],HV3)>=0?1:-1,seg=(p,q)=>`M${f2(p[0])} ${f2(p[1])}L${f2(q[0])} ${f2(q[1])}`,dh=LOD?0.15:0.32,dsb=LOD?0.22:0.4,nPer=LOD?5:2.5;
      const pt=p=>f2(p[0])+' '+f2(p[1]),run={};
      const put=(ty,bk,p,q)=>{const r=run[ty];if(r&&r.b===bk&&r.q===p){r.s+='L'+pt(q);r.q=q;return}if(r)B[r.b]+=r.s;run[ty]=bk?{b:bk,s:'M'+pt(p)+'L'+pt(q),q}:null};
      const flush=()=>{for(const ty in run){const r=run[ty];if(r)B[r.b]+=r.s;run[ty]=null}};
      for(let i=foldLB(D[k0]-1e-6);i<FOLDS.length&&FOLDS[i].d<=D[k1]+1e-6;i++){const Fd=FOLDS[i];if(!mine(Fd.d))continue;
        const k=Math.max(0,Math.min(K,Math.round((Fd.d-d0)/ds))),t=T[k],sg=sgAt(k),n=Math.max(2,Math.round((Fd.a1-Fd.a0)*nPer)),sv=1-dipK*Fd.w*0.7,A=[],VV=[],HH=[],SS=[];
        for(let q=0;q<=n;q++){const a=Fd.a0+(Fd.a1-Fd.a0)*q/n,d=fAt(Fd,a);A.push([a,d]);VV.push(surf(d,a,sv));HH.push(surf(d-sg*dh,a));SS.push(surf(d+sg*dsb,a))}
        let best=0,bi=-1;
        for(let q=0;q<n;q++){const nn=nrm(k,PH[k]+(A[q][0]+A[q+1][0])*Math.PI/4);
          const fl=v3.norm([nn[0]+sg*0.7*t[0],nn[1]+sg*0.7*t[1],nn[2]+sg*0.7*t[2]]),fs=v3.norm([nn[0]-sg*0.7*t[0],nn[1]-sg*0.7*t[1],nn[2]-sg*0.7*t[2]]);
          const hv=Math.max(0,dot3(fl,HV3)),h2=hv*hv,Ih=Fd.w*(0.55*h2*h2+0.45*Math.max(0,dot3(fl,LK3))),Ds=Fd.w*(1-Math.max(0,dot3(fs,LK3))),lit=dot3(nn,LK3);
          put('v',lit<0.3?'v2':'v1',VV[q],VV[q+1]);
          put('h',Ih>0.14?(Ih<0.38?'h1':Ih<0.62?'h2':'h3'):null,HH[q],HH[q+1]);
          put('s',Ds>0.46&&Fd.w>0.5?'sb':null,SS[q],SS[q+1]);
          if(Ih>best){best=Ih;bi=q}}
        flush();
        if(LOD&&!old&&best>0.5&&frnd()<(Fd.a1-Fd.a0>1.6?0.5:0.22)){const [aA,dA]=A[bi],[aB,dB]=A[bi+1],u0=frnd()*0.4,u1=Math.min(1,u0+0.25+frnd()*0.35);
          B.gl+=seg(surf(dA+(dB-dA)*u0-sg*dh,aA+(aB-aA)*u0),surf(dA+(dB-dA)*u1-sg*dh,aA+(aB-aA)*u1))}}
      if(LOD&&!old){const Lg=D[k1]-D[k0],ns=Math.round(Lg*0.22);// glints where the sheen is: crumpled foil sparkles in spots
        for(let q=0;q<ns;q++){const d=D[k0]+frnd()*Lg;if(bands.some(b=>Math.abs(d-b)<0.5))continue;const k=Math.max(0,Math.min(K,Math.round((d-d0)/ds)));
          let dl=Math.atan2(dot3(HV3,V[k]),dot3(HV3,U[k]))-PH[k];dl-=6.2832*Math.round(dl/6.2832);const ah=Math.max(-0.85,Math.min(0.85,dl/(Math.PI/2)+(frnd()-0.5)*0.55)),da=(0.04+frnd()*0.07)*(frnd()<0.5?-1:1);
          B.gl+=seg(surf(d,ah),surf(d+(frnd()-0.5)*0.12,Math.max(-0.95,Math.min(0.95,ah+da))))}}
      if(LOD){const Lg=D[k1]-D[k0],nm=Math.round(Lg*(old?1.8:1.0)*(o.loose?1.3:1));
        for(let q=0;q<nm;q++){const d=D[k0]+frnd()*Lg;if(bands.some(b=>Math.abs(d-b)<0.5))continue;
          const k=Math.max(0,Math.min(K,Math.round((d-d0)/ds))),sg=sgAt(k),a=-0.86+frnd()*1.72,diag=frnd()<0.2,sa=frnd()<0.5?-1:1;
          const da=diag?(0.07+frnd()*0.12)*sa:(0.18+frnd()*0.3)*sa,dd=diag?(0.2+frnd()*0.3)*(frnd()<0.5?-1:1):(frnd()-0.5)*0.22,a2=Math.max(-0.97,Math.min(0.97,a+da)),am=(a+a2)/2+(frnd()-0.5)*0.05,dm=d+dd/2+(frnd()-0.5)*0.1;
          const p1=surf(d,a),p2=surf(dm,am),p3=surf(d+dd,a2);B.mc+=`M${f2(p1[0])} ${f2(p1[1])}L${f2(p2[0])} ${f2(p2[1])}L${f2(p3[0])} ${f2(p3[1])}`;
          if(dot3(nrm(k,PH[k]+am*Math.PI/2),LK3)>0.3){const of=-sg*0.07,r1=surf(d+of,a),r2=surf(dm+of,am),r3=surf(d+dd+of,a2);B.ml+=`M${f2(r1[0])} ${f2(r1[1])}L${f2(r2[0])} ${f2(r2[1])}L${f2(r3[0])} ${f2(r3[1])}`}}}
      const hm=old?0.45:1,vm=old?1.2:1,st=(s,c,op,w,x='')=>s?`<path d="${s}" fill="none" stroke="${c}" stroke-opacity="${op.toFixed(2)}" stroke-width="${w}"${x}/>`:'',fi=(s,c,op)=>s?`<path d="${s}" fill="${c}" fill-opacity="${op}"/>`:'';
      g+=fi(B.pw1,'#fff',LOD?'.06':'.05')+fi(B.pw2,'#fff',LOD?'.12':'.09')+fi(B.pk1,'#000',LOD?'.04':'.035')+fi(B.pk2,'#000',LOD?'.08':'.06')
        +st(B.sb,'#000',LOD?0.09:0.08,LOD?0.34:0.6)+st(B.v1,'#000',(LOD?0.15:0.12)*vm,LOD?0.1:0.2)+st(B.v2,'#000',(LOD?0.27:0.2)*vm,LOD?0.1:0.2)
        +st(B.mc,'#000',old?0.22:0.14,0.08,' stroke-linejoin="round"')+st(B.h1,'#fff',(LOD?0.16:0.14)*hm,LOD?0.26:0.4,' stroke-linecap="round"')+st(B.h2,'#fff',(LOD?0.34:0.3)*hm,LOD?0.15:0.26)+st(B.h3,'#fff',(LOD?0.72:0.55)*hm,LOD?0.1:0.2)
        +st(B.ml,'#fff',old?0.14:0.32,0.14,' stroke-linejoin="round" stroke-linecap="round"')+st(B.gl,'#fff',0.85,0.17,' stroke-linecap="round"')}
    if(o.rim){const ke=Math.min(K,k1+(gEnd<cuts.length-1?1:0)),s1=RS1.slice(kI1[k0],kI1[ke]+1),s2=RS2.slice(kI2[k0],kI2[ke]+1);
      g+=`<path d="M${s1.map(p=>f2(p[0])+' '+f2(p[1])).join('L')}M${s2.map(p=>f2(p[0])+' '+f2(p[1])).join('L')}" fill="none" stroke="${o.rim}" stroke-opacity=".9" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`}
    // a duct zip tie around the jacket where it's pulled on over a fitting: a black band with its locking head
    for(const d of ties){if(!mine(d))continue;const k=Math.max(1,Math.min(K-1,Math.round((d-d0)/ds))),band=arc(k,0,1,0);g+=`<path d="${band}" fill="none" stroke="#141414" stroke-width="${LOD?0.55:0.8}" stroke-linecap="round"/>`;
      if(LOD){g+=`<path d="${arc(k,0.04,0.96,0.12)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".1"/><path d="${arc(k,0.16,0.27,0)}" fill="none" stroke="#141414" stroke-width="1.15" stroke-linecap="butt"/>`}}
    g+=feats.filter(f=>mine(f.d)).map(f=>f.s).join('')+decos.filter(x=>mine(x.d)).map(x=>x.front||'').join('');
    const cm=C[(k0+k1)>>1];units.push([cm[0]+cm[1]+cm[2],g])}
  return {units,bb:[bx0,by0,bx1,by1],marks}}
