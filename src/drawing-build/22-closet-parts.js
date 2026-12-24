/* plywood service platform: 4x8 sheets with their seams */
function plywood(x0,y0,L,D,solid){const pt=(x,y,z=-0.45)=>P(x,y,z).map(v=>v.toFixed(1)).join(' ');let s=solid?`<path d="M${pt(x0,y0+D)}L${pt(x0+L,y0+D)}L${pt(x0+L,y0+D,-1.2)}L${pt(x0,y0+D,-1.2)}ZM${pt(x0+L,y0)}L${pt(x0+L,y0+D)}L${pt(x0+L,y0+D,-1.2)}L${pt(x0+L,y0,-1.2)}Z" fill="var(--m-ply)" stroke="#000" stroke-opacity=".3" stroke-width=".8"/><path d="M${pt(x0,y0+D)}L${pt(x0+L,y0+D)}L${pt(x0+L,y0+D,-1.2)}L${pt(x0,y0+D,-1.2)}ZM${pt(x0+L,y0)}L${pt(x0+L,y0+D)}L${pt(x0+L,y0+D,-1.2)}L${pt(x0+L,y0,-1.2)}Z" fill="#000" fill-opacity=".18"/>`:'';s+=`<path d="M${pt(x0,y0)}L${pt(x0+L,y0)}L${pt(x0+L,y0+D)}L${pt(x0,y0+D)}Z" fill="var(--m-ply)" fill-opacity="${solid?1:.55}" stroke="#000" stroke-opacity=".2" stroke-width="1"/>`;
  let sm='';for(let x=x0+96;x<x0+L-6;x+=96)sm+=`M${pt(x,y0)}L${pt(x,y0+D)}`;for(let y=y0+48;y<y0+D-6;y+=48)sm+=`M${pt(x0,y)}L${pt(x0+L,y)}`;
  return s+(sm?`<path d="${sm}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1"/>`:'')}
/* rubber grommet on a face that looks +x */
function isoRingX(x,y,z,r,fill){const pts=[];for(let k=0;k<28;k++){const t=k/28*Math.PI*2;pts.push(P(x,y+r*Math.cos(t),z+r*Math.sin(t)))}return `<path d="M${pts.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('L')}Z" fill="${fill}" stroke="#000" stroke-opacity=".5" stroke-width="${(0.18*ISO.sc).toFixed(2)}"/>`}
/* brass ball valve on a vertical pipe: hex ends, body, stem out toward +x, yellow lever hanging down along the pipe (open) */
function ballValveZEls(x,y,z){const Y={top:MAT.yellow,tintTop:0.03,tint:'#4a3700'};
  return [[vdep([x,y,z-2.2]),isoCyl([x,y,z-2.8],[x,y,z-1.6],1.08,'brass',{hex:1})],[vdep([x,y,z]),isoCyl([x,y,z-1.7],[x,y,z+1.7],0.98,'brass',{noFace:1})],[vdep([x,y,z+2.2]),isoCyl([x,y,z+1.6],[x,y,z+2.8],1.08,'brass',{hex:1})],
    [vdep([x+1,y,z])+0.3,isoCyl([x+0.6,y,z],[x+1.45,y,z],0.55,'brass')+isoCyl([x+1.4,y,z],[x+1.85,y,z],0.5,'brass',{hex:1})],
    [vdep([x+2,y,z])+0.6,isoBox(x+0.95,y-0.42,z-4.85,0.9,0.84,0.3,Y)+isoBox(x+1.85,y-0.42,z-4.85,0.3,0.84,5.65,Y)+isoCyl([x+2.15,y,z],[x+2.4,y,z],0.32,'galv',{hex:1})]]}
/* closet gas: the drop comes down from the attic beside the furnace — ball valve on the drop, then a tee: gas turns into the cabinet, sediment drops straight down into the capped leg */
function gasTrainUp(xc,yg,zIn,top){const xp=xc+6,rp=0.62,zc=zIn-1.75-3.5,zv=zIn+9;const els=[],gh=[];const noV=cstat('shutoff')==='missing',noT=cstat('trap')==='missing';
  const T=(arr,sub)=>{arr.forEach(e=>e[2]=sub);return arr};
  els.push([vdep([xc,yg,zIn])-2,isoRingX(xc,yg,zIn,1.05,'#1b1b1b'),'gasline']);
  els.push([vdep([(xc+xp)/2-0.8,yg,zIn]),isoNipple([xc-0.2,yg,zIn],[xp-(noT?0.95:1.55),yg,zIn],rp,'brass',false,true),'gasline']);
  const trapEls=[...teeEls([xp,yg,zIn],[0,0,1],[-1,0,0],'brass',0.92),[vdep([xp,yg,zc-0.6]),isoCapUnder(xp,yg,zc,'brass')],[vdep([xp,yg,(zc+zIn-1.55)/2]),isoNipple([xp,yg,zc-0.3],[xp,yg,zIn-1.55],rp,'brass')]];
  if(noT){els.push([vdep([xp,yg,zIn]),isoBall([xp,yg,zIn],0.98,'brass'),'gasline']);gh.push(['trap',sortEls(trapEls)])}else els.push(...T(trapEls,'trap'));// no drip leg: the drop just elbows into the cabinet
  const zA=zIn+(noT?0.95:1.55),valveEls=ballValveZEls(xp,yg,zv);
  if(noV){els.push([vdep([xp,yg,(zA+top)/2]),isoNipple([xp,yg,zA],[xp,yg,top],rp,'iron',true,false),'gasline']);gh.push(['shutoff',sortEls(valveEls)])}
  else els.push([vdep([xp,yg,(zA+zv)/2]),isoNipple([xp,yg,zA],[xp,yg,zv-2.6],rp,'iron'),'gasline'],...T(valveEls,'shutoff'),[vdep([xp,yg,zv+3]),isoNipple([xp,yg,zv+2.6],[xp,yg,top],rp,'iron',true,false),'gasline']);
  return elsOut(els,gh)+subLab('trap',lab([xp+2.6,yg,zc-1.4],'sediment trap'))+subLab('shutoff',lab([xp+3.4,yg,zv+3],'gas shut-off'))+subLab('gasline',lab([xp+2,yg,Math.min(top-4,zv+16)],'gas line'))}
/* service switch box screwed to the side (+x face) of a cabinet */
function serviceSwitchX(xf,y,z){let s=isoHose([[xf+1,y,z+3.8],[xf+1,y,z+16]],0.3,PAL.nm);
  s+=isoBoxM(xf,y-1.15,z,2,2.3,4,'galv');const F=FP('x',[xf+2,y-1.15,z]);
  s+=`<path d="${frect(F,0.22,0.3,2.08,3.7)}" fill="#d7dbdf" stroke="#000" stroke-opacity=".35" stroke-width=".14"/><path d="${frect(F,0.9,1.55,1.4,2.45)}" fill="#2a2a2a"/>`+isoHose([[xf+2.05,y,z+2],[xf+2.9,y,z+2.45]],0.17,PAL.wireW);
  s+=isoHose([[xf+1,y+1.15,z+0.6],[xf+1,y+3,z+0.6],[xf+1,y+3,z-2.4],[xf-0.2,y+3,z-2.4]],0.36,PAL.conduit,{spiral:true,bend:1.1});return s}
/* furnace vent leaving the side of an upflow / downflow cabinet: out, elbow, straight up to the roof */
function ventSide(x0,y,z0,top,e90){if(!e90)return pieceOut([['flue',sortEls(tubeEls([[x0,y,z0],[x0+5.5,y,z0],[x0+5.5,y,z0+3]],2.4,'galvT'))+isoStack(x0+5.5,y,z0+3,top-z0-3,2.4,'galvT',[[6,0.55,2.62],[(top-z0)*0.55,0.55,2.62]],{bore:0.72})]]);
  const one=(yy,zz,tt)=>sortEls(tubeEls([[x0,yy,zz],[x0+4.5,yy,zz],[x0+4.5,yy,zz+2.3]],1.75,'pvc',{hub:2.05,hl:2.2,primer:1,primerA:1}))+isoStack(x0+4.5,yy,zz+2.3,tt-zz-2.3,1.75,'pvc',[[0,0.01,1.75],[14,2.4,2.08]],{primer:1,bore:0.84});
  return pieceOut([['exhaust',one(y,z0,top)],['intake',one(y+5.2,z0-3.5,top-5)]])}
/* return filter grille: white stamped frame, louvered fins, two latches on the hinged frame */
function returnGrille(F,u0,v0,u1,v1,lod){const fw=1.1;let s=`<path d="${frect(F,u0,v0,u1,v1)}" fill="#f2f3f4" stroke="#000" stroke-opacity=".35" stroke-width=".25"/><path d="${frect(F,u0+fw,v0+fw,u1-fw,v1-fw)}" fill="#2a2f35"/>`;
  const n=Math.max(4,Math.round((v1-v0-2*fw)/1.05));for(let i=0;i<n;i++){const v=v0+fw+(v1-v0-2*fw)*(i+0.5)/n;s+=`<path d="${frect(F,u0+fw,v-0.4,u1-fw,v+0.28)}" fill="#e4e7ea"/><path d="${fpath(F,[[u0+fw,v+0.28],[u1-fw,v+0.28]],false)}" stroke="#fff" stroke-width=".14" fill="none"/>`}
  if(lod)[[u0+(u1-u0)*0.25,v1-fw/2],[u0+(u1-u0)*0.75,v1-fw/2]].forEach(([u,v])=>s+=`<path d="${frect(F,u-0.6,v-0.32,u+0.6,v+0.32)}" fill="#c4c9ce" stroke="#000" stroke-opacity=".4" stroke-width=".1"/>`);
  return s}
const bbOf=str=>scanBB(str);
/* condensing (90 %+) furnace: its own condensate trap, a molded plastic body on the cabinet with the rubber hose from the collector box
   into its top and a 3/4" PVC male adapter on its outlet. face 'y' = on the front (sticks out +y), 'x' = on the right side (sticks out +x).
   (x, y) = where it sits on that face, z0 = its bottom. Returns {svg, out (where the drain pipe starts), dir} */
function furnaceTrap(x,y,z0,face){const Wd=2.6,Dp=1.7,H=3.4,fy=face==='y';
  const cx=fy?x:x+Dp/2,cy=fy?y+Dp/2:y,a=fy?Wd/2:Dp/2,b=fy?Dp/2:Wd/2,dir=fy?[0,1,0]:[1,0,0],side=fy?[1,0,0]:[0,1,0];
  const o=[cx+dir[0]*Dp/2,cy+dir[1]*Dp/2,z0+0.9];// outlet on the outer face, low
  let s=moldPrism(cx,cy,a,b,0.45,z0,z0+H,'#e4e6e9');
  // clean-out cap on top and the hose from the cabinet into it
  s+=isoCyl([cx,cy,z0+H],[cx,cy,z0+H+0.45],0.62,'gray');
  const h0=vadd([fy?x:x,fy?y:y,z0+H+3.4],side,-0.9),h1=vadd(h0,dir,Dp/2),h2=[h1[0],h1[1],z0+H+0.2];
  s+=isoHose([h0,h1,h2],0.28,['#000','#3a3d40','#1d1f21','#7d8186'],{bend:0.9});
  s+=isoCyl(o,vadd(o,dir,0.9),0.92,'pvc',{hex:1});
  return {svg:s,out:vadd(o,dir,0.9),dir}}
