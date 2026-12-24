/* a pipe nipple between two fittings, with a little thread showing where it screws in (ta/tb = which ends) */
function isoNipple(a,b,r,mat,ta=true,tb=true){const d=[0,1,2].map(i=>b[i]-a[i]),L=Math.hypot(...d),k=0.42/L;const a2=a.map((v,i)=>v+d[i]*k),b2=b.map((v,i)=>v-d[i]*k);
  return isoCyl(a,b,r,mat,{noFace:1})+(ta?isoCyl(a,a2,r*0.97,mat,{noFace:1,threads:1,dope:1}):'')+(tb?isoCyl(b2,b,r*0.97,mat,{noFace:1,threads:1,dope:1}):'')}
/* malleable tee with the run along x and the branch straight down (the drip leg), beads on every opening */
function isoTeeDown(x,y,z,mat){const rf=0.92,rb=1.06,h=1.75,bl=0.4;
  return isoCyl([x,y,z-h],[x,y,z-h+bl],rb,mat)+isoCyl([x,y,z-h+bl-0.04],[x,y,z],rf,mat,{noFace:1})
    +isoCyl([x-h,y,z],[x-h+bl,y,z],rb,mat)+isoCyl([x-h+bl-0.04,y,z],[x+h-bl+0.04,y,z],rf,mat,{noFace:1})+isoCyl([x+h-bl,y,z],[x+h,y,z],rb,mat)}
/* pipe cap screwed on the bottom of the drip leg (open end up) */
function isoCapUnder(x,y,zTop,mat){return isoCyl([x,y,zTop-1.2],[x,y,zTop-0.38],0.92,mat,{noFace:1})+isoCyl([x,y,zTop-0.4],[x,y,zTop],1.06,mat)}
/* brass gas ball valve on a run along x: hex female ends, round body, stem with packing nut, yellow lever open (in line with the pipe) */
function isoBallValve(x,y,z){const Y={top:MAT.yellow,tintTop:0.03,tint:'#4a3700'};
  return isoCyl([x-2.8,y,z],[x-1.6,y,z],1.08,'brass',{hex:1})+isoCyl([x-1.7,y,z],[x+1.7,y,z],0.98,'brass',{noFace:1})+isoCyl([x+1.6,y,z],[x+2.8,y,z],1.08,'brass',{hex:1})
    +isoCyl([x,y,z+0.6],[x,y,z+1.45],0.55,'brass')+isoCyl([x,y,z+1.4],[x,y,z+1.85],0.5,'brass',{hex:1})
    +isoBox(x+4.5,y-0.42,z+0.95,0.3,0.84,0.9,Y)+isoBox(x-0.8,y-0.42,z+1.85,5.6,0.84,0.3,Y)+isoCyl([x,y,z+2.15],[x,y,z+2.4],0.32,'galv',{hex:1})}
/* yellow corrugated gas connector along a 3D curve (cubic through c0..c3), r = outside radius */
function isoGasFlex(c0,c1,c2,c3,r){const Q=[];for(let i=0;i<=56;i++){const t=i/56,m=1-t,w=[m*m*m,3*m*m*t,3*m*t*t,t*t*t];Q.push([0,1,2].map(j=>w[0]*c0[j]+w[1]*c1[j]+w[2]*c2[j]+w[3]*c3[j]))}return gasHose(Q,r)}// shade under, corrugations, light on the crests: gasHose
/* rubber grommet where the gas pipe goes through the cabinet side (a ring on the face that faces +y) */
function isoRingY(x,y,z,r,fill){const pts=[];for(let k=0;k<28;k++){const t=k/28*Math.PI*2;pts.push(P(x+r*Math.cos(t),y,z+r*Math.sin(t)))}return `<path d="M${pts.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('L')}Z" fill="${fill}" stroke="#000" stroke-opacity=".5" stroke-width="${(0.18*ISO.sc).toFixed(2)}"/>`}
/* gas piping in front of a horizontal furnace, as piped in the field: a nipple out of the cabinet with the flex connector on it, the flex curls down
   into a brass tee whose bottom outlet is the sediment trap (a capped drip leg: gas keeps going along the run, sediment drops straight down into the leg),
   then black iron to the ball valve and the supply. x = where the gas enters the cabinet, yF = cabinet face, W = cabinet height */
function gasTrain(x,yF,W,k=1){const zL=6.6,zv=Math.max(zL+3.6,W*0.66),yP=yF+8,xT=x-16*k,xV=xT-11*k,xE=xV-12*k,rp=0.62,zc=zL-1.75-3.5;// k=1: supply runs toward -x; k=-1: toward +x
  const c0=[x,yF+4.7,zv],c1=[x,yF+9.6,zv-1.4],c3=[xT+4.9*k,yP,zL],c2=[xT+11.4*k,yP,zL-0.6];
  const cab=isoRingY(x,yF,zv,1.05,'#1b1b1b')+isoNipple([x,yF-0.2,zv],[x,yF+3.4,zv],rp,'iron',false,true)+isoCyl([x,yF+3.3,zv],[x,yF+4.7,zv],0.86,'galv',{hex:1});// out of the cabinet, flare nut
  // hard pipe from the supply to the connector's flare adapter, broken by whichever fittings are really there; a missing valve or trap is drawn faint where it belongs
  const noV=cstat('shutoff')==='missing',noT=cstat('trap')==='missing',A=[xE,yP,zL],Bn=[xT+3.6*k,yP,zL],aV=[xV-2.6*k,yP,zL],bV=[xV+2.6*k,yP,zL],aT=[xT-1.55*k,yP,zL],bT=[xT+1.55*k,yP,zL];
  const valve=isoBallValve(xV,yP,zL),trap=isoCapUnder(xT,yP,zc,'brass')+isoNipple([xT,yP,zc-0.3],[xT,yP,zL-1.55],rp,'brass')+isoTeeDown(xT,yP,zL,'brass');// drip leg: cap, 3½" nipple, tee
  const supply=isoNipple(A,noV?(noT?Bn:aT):aV,rp,'iron',false,true),toTee=noV?'':isoNipple(bV,noT?Bn:aT,rp,'iron'),toNut=noT?'':isoNipple(bT,Bn,rp,'brass');
  const nut=isoCyl([xT+3.5*k,yP,zL],[xT+4.9*k,yP,zL],0.86,'galv',{hex:1}),flex=isoGasFlex(c0,c1,c2,c3,0.55);
  // painter's order: whatever sits further toward +x is closer to the eye, so it goes on last
  const pcs=[['gasline',supply],['shutoff',valve,1],['gasline',toTee],['trap',trap,1],['gasline',toNut],['flex',nut+flex]];
  const g=pieceOut([['gasline',cab],...(k>0?pcs:pcs.reverse())]);
  const m=[0,1,2].map(j=>0.125*c0[j]+0.375*c1[j]+0.375*c2[j]+0.125*c3[j]);
  return g+subLab('flex',lab([m[0],m[1]+1,m[2]-3.4],'gas flex',' text-anchor="middle"'))+subLab('trap',lab([xT-2.4,yP,zL-3.6],'sediment trap',' text-anchor="end"'))+subLab('shutoff',lab([xV,yP,zL+4.6],'gas shut-off',' text-anchor="middle"'))+subLab('gasline',lab([xE-1*k,yP,zL-0.6],'gas line',k>0?' text-anchor="end"':''))}
/* galvanized heater feet: two sheet-metal tents 30" long across the cabinet's depth, one in from each end. The cabinet sits on their ridges (z=0), their
   flanges lie on the deck (zb); you can see into the open end of each */
function heaterFeet(x0,L,D,zb){const y0=-(30-D)/2,y1=y0+30,F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2),sw=(0.1*ISO.sc).toFixed(2),
    q=(a,fill,ex='')=>`<path d="M${a.map(p=>F(P(...p))).join('L')}Z" fill="${fill}" stroke="#000" stroke-opacity=".35" stroke-width="${sw}"${ex}/>`;
  const foot=xc=>{const bw=2.6,tw=0.7,fw=1.5,zf=zb+0.06;
    return q([[xc-bw-fw,y0,zf],[xc-bw,y0,zf],[xc-bw,y1,zf],[xc-bw-fw,y1,zf]],'var(--m-galv-t)')+q([[xc-tw,y0,0],[xc+tw,y0,0],[xc+tw,y1,0],[xc-tw,y1,0]],'var(--m-galv-t)')
      +q([[xc+tw,y0,0],[xc+tw,y1,0],[xc+bw,y1,zf],[xc+bw,y0,zf]],'var(--m-galv-s)')+q([[xc+bw,y0,zf],[xc+bw+fw,y0,zf],[xc+bw+fw,y1,zf],[xc+bw,y1,zf]],'var(--m-galv-t)')
      +q([[xc-bw,y1,zf],[xc-tw,y1,0],[xc+tw,y1,0],[xc+bw,y1,zf]],'#000',' fill-opacity=".38"')
      +`<path d="M${[[xc-bw-fw,y1,zf],[xc-bw,y1,zf],[xc-tw,y1,0],[xc+tw,y1,0],[xc+bw,y1,zf],[xc+bw+fw,y1,zf]].map(p=>F(P(...p))).join('L')}" fill="none" stroke="#7d858c" stroke-width="${(0.32*ISO.sc).toFixed(2)}" stroke-linejoin="round"/>`};
  return foot(x0+4)+foot(x0+L-4)}
/* the gas connector's yellow corrugated hose along any 3D path */
function gasHose(Q,r){const pts=Q.map(q=>P(...q)),f=v=>v.toFixed(2),s=ISO.sc,d='M'+pts.map(p=>p.map(f).join(' ')).join('L'),D=2*r*1.2247*s,base=`d="${d}" fill="none" stroke-linejoin="round"`;
  return `<path ${base} stroke="#4a3602" stroke-width="${f(D+0.38*s)}" stroke-linecap="round"/><path ${base} stroke="#eebf14" stroke-width="${f(D)}" stroke-linecap="round"/>`
    +`<path ${base} stroke="#b08405" stroke-opacity=".8" stroke-width="${f(D*0.38)}" transform="translate(${f(D*0.1)} ${f(D*0.23)})"/>`
    +`<path ${base} stroke="#5e4503" stroke-opacity=".5" stroke-width="${f(D)}" stroke-dasharray="${f(.11*s)} ${f(.17*s)}"/>`
    +`<path ${base} stroke="#fff4bd" stroke-opacity=".9" stroke-width="${f(D*0.2)}" stroke-dasharray="${f(.17*s)} ${f(.11*s)}" transform="translate(${f(-D*0.1)} ${f(-D*0.22)})"/>`}
/* on heater feet: the gas line, shut-off and drip tee out in front as usual, then the flex over to a black pipe out front, and that pipe runs in under the
   cabinet's front edge and up into its bottom at (xg,yIn,zB). The flex never goes into the furnace (the furnace's vibration would wear it through where it
   passes the cabinet), so it lands on pipe first. Returns what's in front of the cabinet and what's under it (drawn before the cabinet, so its front edge
   hides what's behind it) */
function gasTrainUnder(xg,yIn,zB,yF,k){const zL=6.6,yP=yF+8,xT=xg-11*k,xV=xT-11*k,xE=xV-12*k,rp=0.62,zc=zL-1.75-3.5,fit={hub:0.86,hl:1.1};
  const noV=cstat('shutoff')==='missing',noT=cstat('trap')==='missing',A=[xE,yP,zL],Bn=[xT+3.6*k,yP,zL],aV=[xV-2.6*k,yP,zL],bV=[xV+2.6*k,yP,zL],aT=[xT-1.55*k,yP,zL],bT=[xT+1.55*k,yP,zL];
  const valve=isoBallValve(xV,yP,zL),trap=isoCapUnder(xT,yP,zc,'brass')+isoNipple([xT,yP,zc-0.3],[xT,yP,zL-1.55],rp,'brass')+isoTeeDown(xT,yP,zL,'brass');
  const supply=isoNipple(A,noV?(noT?Bn:aT):aV,rp,'iron',false,true),toTee=noV?'':isoNipple(bV,noT?Bn:aT,rp,'iron'),toNut=noT?'':isoNipple(bT,Bn,rp,'brass');
  // the pipe the flex lands on: a flare adapter on its front end, out past the cabinet; low feet send it down so it clears the cabinet's edge
  const zR=zB-zL>=2.2?Math.min(zL,zB-2.4):Math.max(1.6,zB-3),yS=yF+3.4,yA=yS+1.4;
  const c3=[xT+4.9*k,yP,zL],c2=[xT+7.9*k,yP,zL],c1=[xg,yA+3,zR],c0=[xg,yA,zR],mid=[0,1,2].map(j=>0.125*c0[j]+0.375*c1[j]+0.375*c2[j]+0.125*c3[j]);
  const flex=isoCyl([xT+3.5*k,yP,zL],[xT+4.9*k,yP,zL],0.86,'galv',{hex:1})+isoGasFlex(c0,c1,c2,c3,0.55)+isoCyl([xg,yS,zR],[xg,yA,zR],0.86,'galv',{hex:1});
  const pipeF=isoNipple([xg,yS+0.1,zR],[xg,yF,zR],rp,'iron',true,false),pipeU=sortEls(tubeEls([[xg,yF,zR],[xg,yIn,zR],[xg,yIn,zB+0.4]],rp,'iron',fit));
  const pcs=[['gasline',supply],['shutoff',valve,1],['gasline',toTee],['trap',trap,1],['gasline',toNut],['flex',flex]];
  return {front:pieceOut([['gasline',pipeF],...(k>0?pcs:pcs.reverse())])+subLab('flex',lab([mid[0],mid[1]+1,mid[2]-3.4],'gas flex',' text-anchor="middle"'))+subLab('trap',lab([xT-2.4,yP,zL-3.6],'sediment trap',' text-anchor="end"'))
    +subLab('shutoff',lab([xV,yP,zL+4.6],'gas shut-off',' text-anchor="middle"'))+subLab('gasline',lab([xE-1*k,yP,zL-0.6],'gas line',k>0?' text-anchor="end"':'')),under:wrapSub('gasline',pipeU,0)}}
