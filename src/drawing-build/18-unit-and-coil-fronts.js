/* a rounded rectangle on a face */
const frrect=(F,u0,v0,u1,v1,r)=>{const R=Math.max(0.02,Math.min(r,(u1-u0)/2,(v1-v0)/2)),pts=[];[[u1-R,v1-R,0],[u0+R,v1-R,1],[u0+R,v0+R,2],[u1-R,v0+R,3]].forEach(([cu,cv,k])=>{for(let i=0;i<=4;i++){const t=(k+i/4)*Math.PI/2;pts.push([cu+R*Math.cos(t),cv+R*Math.sin(t)])}});return fpath(F,pts)};
/* the service side of a furnace / air handler, the way current equipment looks: flush doors with rounded corners and a soft sheen, a recessed grip at the top of each
   door, no screws showing, an LED sight glass on the blower door, a dark nameplate band with the brand, and on an 80% furnace a stamped slot grille that lets combustion air
   in to the burners (a 90% is sealed, so its door is solid); heat-kit breakers behind a cutout on an air handler.
   The layout is drawn in the cabinet's own upright frame (x across, y up) and turned onto the face, so a unit lying on its side has everything turned with it, badge too.
   F maps (u, v) on the face; L x H face size; o.vert = standing (o.flipV = downflow: blower on top), else lying down with its top toward the supply end (o.flip mirrors).
   Light comes from the upper left of the face, so highlights and shadows are worked out on the face, after turning */
function unitFront(F,L,H,o){const lod=o.lod,sc=ISO.sc,W=o.vert?L:H,T=o.vert?H:L,m=0.8,sw=k=>(k*sc).toFixed(2),f1=n=>n.toFixed(1);
  const G=o.vert?(x,y)=>[x,y]:o.flip?(x,y)=>[L-y,x]:(x,y)=>[y,H-x],Fu=(x,y)=>F(...G(x,y));
  const R=(x0,y0,x1,y1)=>{const p=G(x0,y0),q=G(x1,y1);return [Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]};
  const lit=(u0,v0,u1,v1,r,op)=>`<path d="${fpath(F,[[u0,v0+r],[u0,v1-r],[u0+r*0.3,v1-r*0.3],[u0+r,v1],[u1-r,v1]],false)}" fill="none" stroke="#fff" stroke-opacity="${op}" stroke-width="${sw(0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shade=(u0,v0,u1,v1,r,op)=>`<path d="${fpath(F,[[u0+r,v0],[u1-r,v0],[u1-r*0.3,v0+r*0.3],[u1,v0+r],[u1,v1-r]],false)}" fill="none" stroke="#000" stroke-opacity="${op}" stroke-width="${sw(0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // a flush door: dark hairline gap all round, soft sheen, lit on its upper-left edges
  const door=(x0,y0,x1,y1)=>{const [u0,v0,u1,v1]=R(x0,y0,x1,y1),id='ud'+(_cg++),a=F(u0,v1),b=F(u1,v0);
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".55" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>`
      +`<path d="${frrect(F,u0,v0,u1,v1,0.6)}" fill="var(--m-door,none)"/><path d="${frrect(F,u0,v0,u1,v1,0.6)}" fill="url(#${id})" stroke="#000" stroke-opacity=".52" stroke-width="${sw(0.15)}"/>`+lit(u0+0.24,v0+0.24,u1-0.24,v1-0.24,0.45,'var(--m-dl,.62)')+shade(u0+0.22,v0+0.22,u1-0.22,v1-0.22,0.45,'.13')};
  // a pressed (raised) panel in a door
  const emboss=(x0,y0,x1,y1)=>{if(x1-x0<3||y1-y0<3)return '';const [u0,v0,u1,v1]=R(x0,y0,x1,y1);return lit(u0,v0,u1,v1,0.6,'var(--m-dl2,.5)')+shade(u0,v0,u1,v1,0.6,'.16')};
  // a recessed grip: the upper wall of the pocket in shadow, the lower lip catching the light
  const grip=(x,y,len)=>{const [u0,v0,u1,v1]=R(x-len/2,y-0.45,x+len/2,y+0.45),hz=u1-u0>v1-v0,r=Math.min(u1-u0,v1-v0)/2;
    return `<path d="${frrect(F,u0,v0,u1,v1,r)}" fill="#000" fill-opacity=".4"/>`+(hz
      ?`<path d="${frrect(F,u0+0.15,(v0+v1)/2,u1-0.15,v1-0.07,r*0.8)}" fill="#000" fill-opacity=".3"/><path d="${fpath(F,[[u0+r,v0-0.13],[u1-r,v0-0.13]],false)}" stroke="#fff" stroke-opacity=".72" stroke-width="${sw(0.14)}" stroke-linecap="round" fill="none"/>`
      :`<path d="${frrect(F,u0+0.07,v0+0.15,(u0+u1)/2,v1-0.15,r*0.8)}" fill="#000" fill-opacity=".3"/><path d="${fpath(F,[[u1+0.13,v0+r],[u1+0.13,v1-r]],false)}" stroke="#fff" stroke-opacity=".72" stroke-width="${sw(0.14)}" stroke-linecap="round" fill="none"/>`)};
  // LED sight glass: smoked window onto the control board, its status light glowing green
  const led=(x,y)=>{const [u0,v0,u1,v1]=R(x-1.05,y-0.6,x+1.05,y+0.6),[lu,lv]=G(x-0.42,y);
    return `<path d="${frrect(F,u0,v0,u1,v1,0.3)}" fill="#0e1216" stroke="#000" stroke-opacity=".55" stroke-width="${sw(0.1)}"/>`+lit(u0+0.14,v0+0.14,u1-0.14,v1-0.14,0.2,'.26')
      +(lod?fring(F,lu,lv,0.42,'#3ddc6a','fill-opacity=".24"'):'')+fring(F,lu,lv,0.19,'#62f292')};
  // the dark nameplate band, the brand in light letters, turned with the cabinet
  const bName=String(o.badge||'').toUpperCase().replace(/\s+/g,' ').trim().slice(0,24),two=bName.length>10&&bName.indexOf(' ')>0,bh=two?3.4:2.7;
  const plate=(cx,cy,w)=>{const [u0,v0,u1,v1]=R(cx-w/2,cy-bh/2,cx+w/2,cy+bh/2);
    return `<path d="${frrect(F,u0,v0,u1,v1,0.45)}" fill="#1a1e23" fill-opacity=".88" stroke="#000" stroke-opacity=".35" stroke-width="${sw(0.1)}"/>`+lit(u0+0.15,v0+0.15,u1-0.15,v1-0.15,0.35,'.2')
      +(o.brand==='lennox'?lnxOval(cx,cy,w):bName?fbadge(Fu,cx,cy,bName,w-1.6,{fill:'#eef0f2',fs:[1.55,1.05]}):'')};
  // (v164) a Lennox's plate carries its oval, as on the user's photo: white, a red ring round it, the name in red italic capitals
  const lnxOval=(cx,cy,w)=>{const a=Math.min(w/2-0.8,4.2),b=Math.min(bh/2-0.3,1.15),el=(p,q)=>{const r=[];for(let k=0;k<36;k++){const t=k/36*Math.PI*2;r.push([cx+p*Math.cos(t),cy+q*Math.sin(t)])}return r.map(([x,y])=>G(x,y))};
    return `<path d="${fpath(F,el(a,b))}" fill="#ffffff" stroke="#c8102e" stroke-width="${sw(0.2)}"/>`+fbadge(Fu,cx,cy,'Lennox',a*1.5,{fill:'#c8102e',fs:[0.95]}).replace('class="ubadge"','class="ubadge" font-style="italic"')};
  // stamped slot grille: rows of short slots in a shallow pressed recess
  const grille=(x0,y0,x1,y1,rows)=>{const sl=2.4,gp=0.55,n=Math.max(2,Math.floor((x1-x0+gp)/(sl+gp))),xs=(x0+x1)/2-(n*sl+(n-1)*gp)/2,dy=(y1-y0)/rows,[a0,b0,a1,b1]=R(x0-0.4,y0-0.25,x1+0.4,y1+0.25);
    let g=`<path d="${frrect(F,a0,b0,a1,b1,0.5)}" fill="#000" fill-opacity=".05" stroke="#000" stroke-opacity=".16" stroke-width="${sw(0.1)}"/>`;
    for(let j=0;j<rows;j++){const y=y0+dy*(j+0.5);for(let i=0;i<n;i++){const xa=xs+i*(sl+gp),[u0,v0,u1,v1]=R(xa,y-0.19,xa+sl,y+0.19),hz=u1-u0>v1-v0,r=Math.min(u1-u0,v1-v0)/2;
      g+=`<path d="${frrect(F,u0,v0,u1,v1,r)}" fill="#000" fill-opacity=".52"/>`;
      if(lod)g+=`<path d="${hz?fpath(F,[[u0+r,v0-0.1],[u1-r,v0-0.1]],false):fpath(F,[[u1+0.1,v0+r],[u1+0.1,v1-r]],false)}" stroke="#fff" stroke-opacity=".55" stroke-width="${sw(0.11)}" stroke-linecap="round" fill="none"/>`}}
    return g};
  // (v164) a Lennox door's vents, from the user's photos (an SL280 lying in an attic): a field of small rectangular holes punched straight
  //      through, about ¾" by ½", about 1.15" apart across the door and 1.5" apart along it, no recess round them
  const perf=(x0,y0,x1,y1,rows)=>{const hl=0.75,px=1.15,hw=0.5,py=1.5,n=Math.max(3,Math.floor((x1-x0-hl)/px)+1),xs=(x0+x1)/2-((n-1)*px+hl)/2,ys=(y0+y1)/2-((rows-1)*py+hw)/2;let d='',l='';
    for(let j=0;j<rows;j++){const y=ys+j*py;for(let i=0;i<n;i++){const xa=xs+i*px,[u0,v0,u1,v1]=R(xa,y,xa+hl,y+hw);d+=fpath(F,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],true);
      if(lod)l+=fpath(F,[[u0,v0-0.08],[u1,v0-0.08]],false)}}
    return `<path d="${d}" fill="#000" fill-opacity=".62"/>`+(l?`<path d="${l}" stroke="#fff" stroke-opacity=".45" stroke-width="${sw(0.09)}" fill="none"/>`:'')};
  // heat kit breakers behind a cutout in the door
  const breakers=(x,y)=>{const [u0,v0,u1,v1]=R(x-2.1,y-1.5,x+2.1,y+1.5);let g=`<path d="${frrect(F,u0,v0,u1,v1,0.35)}" fill="#171b1f" stroke="#000" stroke-opacity=".55" stroke-width="${sw(0.13)}"/>`;
    [-0.9,0.9].forEach(dx=>{const [a0,b0,a1,b1]=R(x+dx-0.55,y-1.05,x+dx+0.55,y+1.05),[c0,e0,c1,e1]=R(x+dx-0.28,y+0.05,x+dx+0.28,y+0.75);g+=`<path d="${frrect(F,a0,b0,a1,b1,0.12)}" fill="#3a3f45"/><path d="${frrect(F,c0,e0,c1,e1,0.08)}" fill="#0b0b0b"/>`});
    return g};
  const dw=W-2*m,gl=Math.min(5,dw*0.34),cx=W/2,BR=['lennox','carrier','trane','goodman','amana','ruud'].includes(o.brand)?o.brand:'';
  // (v164) small parts from the makers' photos: a round hole in a door, a black oval slot, a latch, a quarter-turn latch, a round port
  const hole=(x,y,r=0.32)=>{const [u,v]=G(x,y);return fring(F,u,v,r,'#0d0f11','fill-opacity=".85"')+fring(F,u,v,r*1.35,'none',`stroke="#000" stroke-opacity=".25" stroke-width="${sw(0.08)}"`)};
  const oslot=(x,y)=>{const q=ellQ(x,y,1.3,0.42,28).map(([a,b])=>G(a,b));return `<path d="${fpath(F,q)}" fill="#1b1d20" stroke="#000" stroke-opacity=".4" stroke-width="${sw(0.08)}"/>`};
  const knob=(x,y)=>{const [u,v]=G(x,y);return fring(F,u,v,0.42,'#000','fill-opacity=".22"')+fring(F,u,v,0.3,'#fff','fill-opacity=".35"')};
  const qlatch=(x,y)=>{const [u0,v0,u1,v1]=R(x-0.3,y-0.6,x+0.3,y+0.6);return `<path d="${frrect(F,u0,v0,u1,v1,0.25)}" fill="#000" fill-opacity=".18" stroke="#000" stroke-opacity=".3" stroke-width="${sw(0.08)}"/>`};
  // (Carrier) hooded louvers: each a slot with a little hood over it, in columns
  const hood=(x0,y0,x1,y1,n,rows)=>{const gp=0.7,w=(x1-x0-(n-1)*gp)/n,py=(y1-y0)/rows;let g='',l='';
    for(let j=0;j<rows;j++){const y=y0+j*py+py*0.3;for(let i=0;i<n;i++){const xa=x0+i*(w+gp),q=[];for(let k=0;k<=10;k++){const t=k/10;q.push(G(xa+w*t,y+0.42+0.16*Math.sin(Math.PI*t)))}
      for(let k=10;k>=0;k--){const t=k/10;q.push(G(xa+w*t,y))}g+=fpath(F,q);if(lod)l+=fpath(F,q.slice(0,11),false)}}
    return `<path d="${g}" fill="#000" fill-opacity=".45"/>`+(l?`<path d="${l}" stroke="#fff" stroke-opacity=".6" stroke-width="${sw(0.1)}" fill="none"/>`:'')};
  // (Trane) a tall column of horizontal slots
  const tcol=(x0,x1,y0,y1)=>{let g='';for(let y=y0;y+0.3<y1;y+=0.85){const [u0,v0,u1,v1]=R(x0,y,x1,y+0.3);g+=`<path d="${frrect(F,u0,v0,u1,v1,0.12)}" fill="#000" fill-opacity=".6"/>`}return g};
  const bdg=(x,y,k=0.8,sq)=>brandBadge(Fu,x,y,BR,k,{sq});
  if(o.ahSec&&BR){// (v164) an air handler the way each maker builds it: two panels, the upper (the blower's) the bigger, the heat kit's breakers
    //      behind a cover where that maker puts them, the badge where they put it; no status light window on any of them
    const gp2=0.18,down=o.vert&&o.flipV,tT=T-(o.vert?m:1),sY=T*0.42,Y=y=>down?T-y:y,rY=(x0,y0,x1,y1)=>down?[x0,T-y1,x1,T-y0]:[x0,y0,x1,y1],u0=sY+gp2,u1=tT,l1=sY-gp2;
    let s=door(...rY(m,m,W-m,l1))+door(...rY(m,u0,W-m,u1));const at={lennox:[[W-m-3.2,u1-3],[cx,u0+1.9]],carrier:[[m+3.2,u1-3],[W-m-4.2,u1-2.6]],trane:[[cx,u1-3.4],[cx,u1-7.4]],goodman:[[m+3.4,u1-2.8],[cx,u1-6.2]],amana:[[m+3.4,u1-2.8],[cx,u1-6.6]],ruud:[[cx,u1-3.4],[cx,(m+l1)/2+1.2]]}[BR];
    const [[bx,by],[gx,gy]]=at;s+=breakers(bx,Y(by))+bdg(gx,Y(gy),0.82);if(BR==='goodman'||BR==='amana')s+=hole(W-m-2.6,Y(u1-2.8),0.9);
    const hb=G(bx,Y(by)),lp=G(cx,Y(T*0.27));return {s,lA:o.vert?G(cx,down?T*0.66:T*0.14):[lp[0],lp[1]-2.6],lB:o.vert?G(bx,Y(by)-2.9):[hb[0],hb[1]-4]}}
  if(o.ahSec){const down=o.vert&&o.flipV,d=[m,m,W-m,T-(o.vert?m:1)],hy=down?T*0.3:T*0.72,py=down?T*0.55:T*0.47,ly=down?T*0.76:T*0.27;
    // breakers at the blower's discharge end (the top, or the bottom on a downflow), the nameplate and the sight glass toward the blower
    let s=door(...d)+(lod?emboss(d[0]+1.5,down?d[1]+1.5:py+bh/2+1,d[2]-1.5,down?py-bh/2-1:d[3]-2.6):'')+grip(cx,d[3]-1.2,gl)+breakers(cx,hy)+plate(cx,py,dw-3.2)+led(cx,ly);
    const hb=G(cx,hy),lp=G(cx,ly);return {s,lA:o.vert?G(cx,down?T*0.66:T*0.14):[lp[0],lp[1]-2.6],lB:o.vert?G(cx,hy-2.9):[hb[0],hb[1]-4]}}
  // furnace: the blower door at the return end (the bottom standing upflow, and lying down), the burner door toward the supply end; a downflow is the other way up
  const sp=T*0.45,gp=0.35,top=o.vert?m:4.6;let dA,dB;
  if(o.vert&&o.flipV){dA=[m,T-sp+gp/2,W-m,T-m];dB=[m,m,W-m,T-sp-gp/2]}
  else{dA=[m,m,W-m,sp-gp/2];dB=[m,sp+gp/2,W-m,T-top]}
  const cA=[(dA[0]+dA[2])/2,(dA[1]+dA[3])/2],cB=[(dB[0]+dB[2])/2,(dB[1]+dB[3])/2];
  let s=door(...dA)+door(...dB),pc;
  let lb;
  let light=true,grips=true,emb=true,badge='';// (v164) each maker's doors, from their own product photos
  if(BR==='carrier'){grips=false;emb=false;// one quarter-turn latch at each top corner of the burner door
    if(!o.eff90){const x0=dB[0]+1.8,x1=dB[2]-1.8,y1=dB[3]-1.9,rows=Math.max(4,Math.min(10,Math.floor((dB[3]-dB[1])*0.55/0.95))),y0=y1-rows*0.95;s+=hood(x0,y0,x1,y1,4,rows);light=false;
      pc=Math.max(dB[1]+1.8,(dB[1]+y0)/2+0.6);lb=[cB[0],(y0+y1)/2]}else{pc=dB[3]-3.4;lb=[cB[0],(dB[1]+pc)/2]}
    s+=qlatch(dB[0]+1.1,dB[3]-1.1)+qlatch(dB[2]-1.1,dB[3]-1.1);badge=bdg(cB[0],pc,0.85)}
  else if(BR==='trane'){grips=false;emb=false;
    if(!o.eff90){const cwid=2.1,y0=dB[1]+1.2,y1=dB[3]-1.4;s+=tcol(dB[0]+1.3,dB[0]+1.3+cwid,y0,y1)+tcol(dB[2]-1.3-cwid,dB[2]-1.3,y0,y1);
      {const xa=dB[0]+1.3+cwid+0.7,xb=dB[2]-1.3-cwid-0.7,q=[[xa,y0],[xb,y0],[xb,y1-1.6]];for(let k=0;k<=12;k++){const t=k/12;q.push([xb+(xa-xb)*t,y1-1.6+1.2*Math.sin(Math.PI*t)])}q.push([xa,y0]);
        s+=`<path d="${fpath(F,q.map(p=>G(...p)))}" fill="#000" fill-opacity=".08" stroke="#000" stroke-opacity=".35" stroke-width="${sw(0.12)}"/>`}// the recessed middle panel, its top arched
      pc=y0+(y1-y0)*0.3;lb=[cB[0],(pc+y1)/2]}else{pc=dB[3]-3.4;lb=[cB[0],(dB[1]+pc)/2]}
    badge=bdg(cB[0],pc,0.9,true)}
  else if(BR==='goodman'||(BR==='amana'&&!o.eff90)){grips=false;light=false;emb=!!o.eff90&&BR==='goodman';// flat doors, a small round hole in each, the badge at the top of the blower door
    pc=dA[3]-2.4;s+=hole(cB[0],dB[1]+2.2)+hole(cA[0],pc-2.6);lb=[cB[0],(dB[1]+dB[3])/2];badge=bdg(cA[0],pc,0.85)}
  else if(BR==='amana'){grips=false;light=false;// embossed doors, a crease across a corner of each, a round hole in each, the badge low on the burner door
    const cr=(d,a)=>{const p=a?[[d[2]-1.2,d[1]+4],[d[2]-4,d[1]+1.2]]:[[d[0]+1.2,d[3]-3.2],[d[0]+3.2,d[3]-1.2]];return `<path d="${fpath(F,p.map(q=>G(...q)),false)}" stroke="#fff" stroke-opacity=".3" stroke-width="${sw(0.14)}" fill="none"/>`};
    pc=dB[1]+(dB[3]-dB[1])*0.36;s+=cr(dA,1)+cr(dB,0)+cr(dB,1)+hole(cB[0],dB[3]-2.6)+hole(cA[0],(dA[1]+dA[3])/2);lb=[cB[0],(pc+dB[3])/2];badge=bdg(cB[0],pc,0.85)}
  else if(BR==='ruud'){grips=false;light=false;// raised door outlines, a black oval slot on each door by the seam, four latch knobs at the seam, the round badge high on the burner door
    pc=dB[3]-4.2;s+=oslot(cB[0],dB[1]+1.8)+oslot(cA[0],dA[3]-1.8)+knob(dB[0]+1.1,dB[1]+1.1)+knob(dB[2]-1.1,dB[1]+1.1)+knob(dA[0]+1.1,dA[3]-1.1)+knob(dA[2]-1.1,dA[3]-1.1);
    if(lod)s+=emboss(dB[0]+1.4,dB[1]+1.4,dB[2]-1.4,dB[3]-1.4);lb=[cB[0],(dB[1]+pc)/2];badge=bdg(cB[0],pc,0.85)}
  else if(!o.eff90&&BR==='lennox'){// (v164) as on the user's photos: a field of holes on each door, the blower door's toward the burner door, the burner door's toward its far end
    const pr=(a,b)=>Math.max(2,Math.min(5,Math.floor((b-a-0.5)/1.5)+1)),fB1=dB[3]-2.4,fB0=Math.max(dB[1]+bh+2.6,fB1-7.4),fA1=dA[3]-2.4,fA0=Math.max(dA[1]+1.5,fA1-7.4);
    s+=perf(dB[0]+1.4,fB0,dB[2]-1.4,fB1,pr(fB0,fB1))+perf(dA[0]+1.4,fA0,dA[2]-1.4,fA1,pr(fA0,fA1));pc=(dB[1]+fB0)/2;lb=[cB[0],(fB0+fB1)/2]}
  else if(!o.eff90&&!BR){const g1=[dB[0]+1.6,dB[3]-4.9,dB[2]-1.6,dB[3]-2.4],g2=[dB[0]+1.6,dB[1]+1.2,dB[2]-1.6,dB[1]+3.7],room=g1[1]-g2[3]-0.5;s+=grille(...g1,3)+grille(...g2,3);
    if(room>bh+4.5){pc=g1[1]-1.15-bh/2;lb=[cB[0],(pc-bh/2+g2[3]+0.25)/2-0.4]}else{pc=(g1[1]+g2[3])/2;lb=[cB[0],(g2[1]+g2[3])/2]}}
  else if(!BR||BR==='lennox'){pc=dB[3]-2.9-bh/2;const e0=dB[1]+1.5,e1=pc-bh/2-1.2;if(lod)s+=emboss(dB[0]+1.5,e0,dB[2]-1.5,e1);lb=[cB[0],(e0+e1)/2-0.4]}
  if(lod&&emb&&BR!=='ruud')s+=emboss(dA[0]+1.5,dA[1]+1.5,dA[2]-1.5,dA[3]-2.5);
  s+=(grips?grip(cA[0],dA[3]-1.2,gl)+grip(cB[0],dB[3]-1.2,gl):'')+(BR==='lennox'||!light?'':led(dA[2]-2.4,dA[3]-1.2))+(badge||plate(cB[0],pc,dw-3.2));// (v164) from the user: a Lennox furnace has no green light window
  return {s,lA:G(cA[0],cA[1]-1),lB:G(...lb)}}
/* evaporator coil cabinet face: access panel with screws, and a cut-away window that shows the coil end-on — slab(s) in their real shape with the copper hairpin bends on the tube sheet */
function coilFront(F,L,H,type,o){const lod=o.lod;let s=fpanel(F,0.8,0.8,L-0.8,H-0.8,{screws:lod?[[1.7,1.7],[1.7,H-1.7],[L-1.7,1.7],[L-1.7,H-1.7]]:[]});
  const g0=o.gap||2,wb=H<14?6.4:7.6,wt=H<14?H-1.2:H-1.8,w=o.flip?[g0,wb,L-2,wt]:[2,wb,L-g0,wt];const id='cg'+(_cg++);
  s+=`<clipPath id="${id}"><path d="${frect(F,...w)}"/></clipPath><path d="${frect(F,...w)}" fill="var(--m-win)"/>`;
  const W2=w[2]-w[0],H2=w[3]-w[1],N=(a,b)=>[w[0]+(o.flip?1-a:a)*W2,w[1]+b*H2];
  const sl=o.vert?(type==='slab'?[[N(0.03,0.25),N(0.97,0.75)]]:type==='N'?[[N(0.1,0.04),N(0.1,0.96)],[N(0.1,0.96),N(0.9,0.04)],[N(0.9,0.04),N(0.9,0.96)]]:[[N(0.04,0.04),N(0.5,0.96)],[N(0.5,0.96),N(0.96,0.04)]])
    :type==='slab'?[[N(0.28,0.02),N(0.72,0.98)]]:type==='N'?[[N(0.05,0.86),N(0.95,0.86)],[N(0.95,0.86),N(0.05,0.14)],[N(0.05,0.14),N(0.95,0.14)]]:[[N(0.08,0.02),N(0.92,0.5)],[N(0.92,0.5),N(0.08,0.98)]];
  const t=type==='slab'?Math.min(2.6,(o.vert?H2:W2)*0.42):Math.min(2.3,(o.vert?W2:H2)*0.24);let g='',cu='';
  sl.forEach(([p,q])=>{const du=q[0]-p[0],dv=q[1]-p[1],len=Math.hypot(du,dv),ux=du/len,uy=dv/len,nx=-uy*t/2,ny=ux*t/2;
    g+=`<path d="${fpath(F,[[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny],[p[0]-nx,p[1]-ny]])}" fill="#b7bec5" stroke="#2a2f35" stroke-width=".22" stroke-linejoin="round"/>`;
    if(lod){const step=1.2,nb=Math.floor(len/step);for(let i=0;i<nb;i++){const m=(i+0.5)*step,row=i%2?0.5:-0.5;const c=[p[0]+ux*m+nx*row,p[1]+uy*m+ny*row];cu+=fpath(F,[[c[0]-ux*0.42,c[1]-uy*0.42],[c[0]+ux*0.42,c[1]+uy*0.42]],false)}}});
  if(cu)g+=`<path d="${cu}" fill="none" stroke="#7a3d17" stroke-width=".72" stroke-linecap="round"/><path d="${cu}" fill="none" stroke="#c97a44" stroke-width=".5" stroke-linecap="round"/><path d="${cu}" fill="none" stroke="#ffd0a6" stroke-opacity=".8" stroke-width=".16" stroke-linecap="round" transform="translate(-.07 -.12)"/>`;
  s+=`<g clip-path="url(#${id})">${g}</g>`+(o.inner?o.inner(sl,w,id):'')+`<path d="${frect(F,...w)}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width=".3"/>`;// o.inner: what else shows through the window (the metering device)
  (o.lines||[]).forEach(([u,v,r])=>s+=fring(F,u,v,r+0.4,'#141414'));
  return s}
