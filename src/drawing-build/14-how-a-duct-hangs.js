/* a smooth path through waypoints (Hermite; each tangent follows its neighbors and is no longer than the shorter span, so it never
   overshoots). tA / tB: the direction at the first / last point */
function smoothPath(W,tA,tB){const n=W.length,out=[W[0]],wi=[0],dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const tan=i=>{if(i===0)return v3.mul(tA,dist(W[0],W[1]));if(i===n-1)return v3.mul(tB,dist(W[n-2],W[n-1]));
    const d0=dist(W[i-1],W[i]),d1=dist(W[i],W[i+1]),u0=v3.mul(v3.sub(W[i],W[i-1]),1/(d0||1)),u1=v3.mul(v3.sub(W[i+1],W[i]),1/(d1||1));return v3.mul(v3.norm(v3.add(u0,u1)),Math.min(d0,d1))};
  for(let i=0;i<n-1;i++){const p=W[i],q=W[i+1],m0=tan(i),m1=tan(i+1),N=Math.max(2,Math.ceil(dist(p,q)/1.2));
    for(let k=1;k<=N;k++){const t=k/N,t2=t*t,t3=t2*t,h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;out.push([0,1,2].map(j=>h00*p[j]+h10*m0[j]+h01*q[j]+h11*m1[j]))}wi.push(out.length-1)}
  out.wi=wi;return out}
/* lying on the attic floor: off each fitting and down onto the floor, along it (never quite straight, the way loose flex lies), and up
   over the other fitting. zc: the centerline height of a duct resting on the floor */
function floorPath(t0,ax0,t1,ax1,R,zc,rnd){
  const hdir=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1;return [x/l,y/l,0]};
  const leave=(t,ax,O)=>{const w=[];// from a fitting down to the floor, in order away from it
    if(ax[2]>0.5){const dh=hdir(t,O),fall=Math.max(0,t[2]+1.1*R-zc);w.push(vadd(t,[0,0,1],0.8*R),vadd(vadd(t,dh,1.3*R),[0,0,1],1.15*R),vadd(vadd(t,dh,2.4*R),[0,0,1],0.5*R));const f=vadd(t,dh,2.4*R+Math.max(1.4*R,fall*0.7));f[2]=zc;w.push(f)}
    else{const hx=Math.hypot(ax[0],ax[1])||1,h=[ax[0]/hx,ax[1]/hx,0],dz=t[2]-zc,p1=vadd(t,h,1.0*R);p1[2]=t[2]-Math.max(0,dz)*0.15;w.push(p1);const f=vadd(t,h,1.0*R+Math.max(1.4*R,dz*1.1));f[2]=zc;w.push(f)}
    return w};
  const A=leave(t0,ax0,t1),Bw=leave(t1,ax1,t0).reverse(),dir=hdir(t0,t1);let f0=A[A.length-1],f1=Bw[0];
  if((f1[0]-f0[0])*dir[0]+(f1[1]-f0[1])*dir[1]<R){A.pop();Bw.shift();const m=vmid(f0,f1);m[2]=zc;A.push(m);f0=f1=m}// fittings close together: meet in the middle
  const mid=[],len=Math.hypot(f1[0]-f0[0],f1[1]-f0[1]);
  if(len>20){const n=Math.floor(len/14),dh=hdir(f0,f1),pr=[-dh[1],dh[0]],ph=rnd()*6.28,amp=Math.min(6,0.09*len),fr=1.6+rnd()*1.2;
    for(let i=1;i<=n;i++){const u=i/(n+1),o=amp*Math.sin(ph+u*Math.PI*fr)*Math.sin(Math.PI*u);mid.push([f0[0]+(f1[0]-f0[0])*u+pr[0]*o,f0[1]+(f1[1]-f0[1])*u+pr[1]*o,zc])}}
  const out=smoothPath([t0,...A,...mid,...Bw,t1],ax0,v3.mul(ax1,-1));for(const p of out)if(p[2]<zc)p[2]=zc;return out}
/* sagging: hung from too few straps (a long run gets one in the middle, a short one none), so it hangs in deep U's between what holds it
   up: the collar, the strap, the box. Returns the path, where the strap is (index into it) and the bottom of the first U */
function sagPath(t0,ax0,t1,ax1,R,zc,rnd){
  const hd=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1;return [x/l,y/l,0]},dir=hd(t0,t1);
  const off=(t,ax,tw)=>{if(ax[2]>0.5)return [vadd(t,[0,0,1],0.8*R),vadd(vadd(t,tw,1.3*R),[0,0,1],1.15*R)];const hx=Math.hypot(ax[0],ax[1])||1;return [vadd(t,[ax[0]/hx,ax[1]/hx,0],1.1*R)]};// the first bit off a fitting
  const A=off(t0,ax0,dir),Bw=off(t1,ax1,v3.mul(dir,-1)).reverse(),pa=A[A.length-1],pb=Bw[0],Hm=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);
  const zS=Math.max(t0[2],t1[2])+8+rnd()*4,zLow=zc+1+rnd()*2,at=(u,z)=>[pa[0]+(pb[0]-pa[0])*u,pa[1]+(pb[1]-pa[1])*u,z],mid=[];let si=-1;
  if(Hm>64){mid.push(at(0.25,zLow),at(0.5,zS),at(0.75,zLow+0.5));si=1}else if(Hm>3*R)mid.push(at(0.5,zLow));
  const W=[t0,...A,...mid,...Bw,t1],out=smoothPath(W,ax0,v3.mul(ax1,-1));for(const p of out)if(p[2]<zc)p[2]=zc;
  const w0=1+A.length;return {B:out,sp:si>=0?[out.wi[w0+si]]:[],low:mid.length?out.wi[w0]:-1}}
/* a hanger strap: 1½" black woven strap in a saddle under the duct, both ends up to the framing (a piece of the truss shown, the rest cut
   away). c: the duct's center where it's strapped, tg: its direction there, rr: its radius, zA: height of the framing, narrow: a skinny
   strap that bites in. Points it covers go into xp. Returns {back, front}: the far leg and the wood go behind the duct, the saddle and the
   near leg in front; null where the duct runs too steep to strap */
const underRoof=(c,z,R)=>{const A=bDrawSVG.att;if(!A)return z;return Math.max(c[2]+R+2.5,Math.min(z,A.roof(c[0],c[1])-1.5))};
function strapParts(c,tg,rr,zA,narrow,xp=[]){const lite=!!bDrawSVG.lite,detail=!!bDrawSVG.detail&&!lite,GR=bDrawSVG.grad,F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2);
  let s=v3.cross(tg,[0,0,1]);if(Math.hypot(...s)<0.35)return null;s=v3.norm(s);
  if(GR&&!GR.wood){GR.wood=1;const dkw=isDarkUI(),wg=(id,c)=>`<linearGradient id="${id}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".3" stop-color="${c}"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
    GR.defs.push(wg('wdTop',dkw?'#9c7f57':'#dcbc8c')+wg('wdSide',dkw?'#7f6545':'#c09763')+wg('wdGrain',dkw?'#5c4630':'#9a7447'))}
  const SC=isDarkUI()?[64,67,72]:[33,35,39],sCol=n=>{const d=Math.max(0,0.199*n[0]+0.497*n[1]+0.845*n[2]);return rgbHex(SC.map(v=>v*(0.75+0.9*d)))};
  const up=v3.norm(v3.cross(s,tg)),hw=v3.mul(tg,(narrow?0.85:1.5)/2),near=v3.dot(s,VW)>0?s:v3.mul(s,-1),far=v3.mul(near,-1),top=[c[0],c[1],zA];
  const quad=(p0,p1,n)=>{const a=P(...v3.sub(p0,hw)),b=P(...v3.add(p0,hw)),c2=P(...v3.add(p1,hw)),d2=P(...v3.sub(p1,hw));xp.push(a,b,c2,d2);return `<path d="M${F(a)}L${F(b)}L${F(c2)}L${F(d2)}Z" fill="${sCol(n)}"/>`};
  let back=quad(v3.add(c,v3.mul(far,rr)),v3.add(top,v3.mul(far,0.45)),near),front='';
  if(!lite){const Ls=13,x0=top[0]-0.75,y0=top[1]-Ls/2,z0=top[2],z1=z0+3.5,pp=a=>'M'+a.map(p=>F(P(...p))).join('L')+'Z';
    back+=`<path d="${pp([[x0+1.5,y0,z0],[x0+1.5,y0,z1],[x0+1.5,y0+Ls,z1],[x0+1.5,y0+Ls,z0]])}" fill="url(#wdSide)"/><path d="${pp([[x0,y0,z1],[x0+1.5,y0,z1],[x0+1.5,y0+Ls,z1],[x0,y0+Ls,z1]])}" fill="url(#wdTop)"/>`;
    if(detail){let gr='';for(const f of [0.3,0.55,0.8]){const a=P(x0+1.5,y0,z0+3.5*f),b=P(x0+1.5,y0+Ls,z0+3.5*f+0.2);gr+=`M${F(a)}L${F(b)}`}back+=`<path d="${gr}" fill="none" stroke="url(#wdGrain)" stroke-width=".1"/>`}
    xp.push(P(x0,y0,z1),P(x0+1.5,y0+Ls,z0))}
  const sv=[];for(let i=0;i<=12;i++){const th=i/12*Math.PI;sv.push(v3.add(v3.mul(near,Math.cos(th)),v3.mul(up,-Math.sin(th))))}// the saddle, from the near side down under
  for(let i=0;i<12;i++){const n=v3.norm(v3.add(sv[i],sv[i+1]));if(v3.dot(n,VW)<=0)break;front+=quad(v3.add(c,v3.mul(sv[i],rr)),v3.add(c,v3.mul(sv[i+1],rr)),n)}
  front+=quad(v3.add(c,v3.mul(near,rr)),v3.add(top,v3.mul(near,0.45)),near);
  if(detail){const a=P(...v3.add(v3.add(c,v3.mul(near,rr)),hw)),b=P(...v3.add(v3.add(top,v3.mul(near,0.45)),hw));front+=`<path d="M${F(a)}L${F(b)}" stroke="#fff" stroke-opacity=".14" stroke-width=".1"/>`}
  return {back,front}}
/* insulated flex duct, built like the real thing: black polyester inner liner on a steel wire helix, a fiberglass blanket, and a silver
   metalized jacket (the vapor barrier). The liner slides over each collar and is cinched with a draw band; the insulation and jacket are
   pulled up to the fitting and banded. Up close the layers show at each connection.
   s = collar base on the fitting face, ax = collar axis out of the fitting, L = collar length, o = where the liner starts on the collar.
   X: {floor: z of the attic floor, cond: {h: hung|sag|floor, j: good|worn|torn|gone, c: on|off}, boot: [x,y,z] the ceiling box it lands on, sel: it's the one picked,
       lk: name its length is kept under, half: half the size of what it's pulled off of, cover0/cover1: the jacket goes on over the fitting at
       that end this far past the collar (a wye), bare0/bare1: the jacket has slid back off that collar} */
