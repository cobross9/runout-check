// ---- the painters: each draws its effect at time t (seconds), u (its size, so it reads at any zoom), dk (dark), A (its alpha)
const FXCOL=dk=>({water:dk?'#74bdff':'#2a7fd0',air:dk?'#a8e6ff':'#5fb8de',exh:dk?'#b9bdc3':'#5d6167',gas:dk?'#e8dc8a':'#a99a3a',spark:'#ffd23f',hot:dk?'#ffb15c':'#e8771c',ice:dk?'#d9f3ff':'#4f9fd2',bad:dk?'#ff8a78':'#d0453a',amber:dk?'#ffcf6b':'#cf8f12',mold:dk?'#a8d86e':'#4b7a2a',dust:dk?'#e3c690':'#8a6936',deb:dk?'#cbb48c':'#5e4a2c'});
function fxDrop(c,x,y,r,col,a){if(a<=0)return;c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.moveTo(x,y-2.3*r);c.bezierCurveTo(x+r*.55,y-1.3*r,x+r,y-.45*r,x+r,y+.15*r);c.arc(x,y+.15*r,r,0,Math.PI);c.bezierCurveTo(x-r,y-.45*r,x-r*.55,y-1.3*r,x,y-2.3*r);c.fill();
  c.globalAlpha=a*.85;c.fillStyle='#fff';c.beginPath();c.arc(x-r*.35,y-r*.1,r*.26,0,6.2832);c.fill()}
function fxDrips(c,x,y,fall,n,sp,t,u,col,A,rate=.55){for(let j=0;j<n;j++){const p=(t*rate+j/n)%1,e=p*p,yy=y+fall*e,xx=x+(j-(n-1)/2)*sp,a=p<.12?p/.12:p>.86?(1-p)/.14:1;fxDrop(c,xx,yy,1.05*u*(p<.12?.45+.55*p/.12:1),col,A*a);
    if(p>.82){const q=(p-.82)/.18;c.globalAlpha=A*(1-q)*.7;c.strokeStyle=col;c.lineWidth=.45*u;c.beginPath();c.ellipse(xx,y+fall+.3*u,(1+3.2*q)*u,(.35+1*q)*u,0,0,6.2832);c.stroke()}}}
function fxPuffs(c,x,y,dx,dy,len,n,r0,col,A,t,rate,u,wob=0){const L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;c.fillStyle=col;for(let j=0;j<n;j++){const p=(t*rate+j/n)%1,w=wob?Math.sin(t*2.2+j*1.7)*wob*p:0;
  c.globalAlpha=A*.6*(1-p)*(p<.08?p/.08:1);c.beginPath();c.arc(x+ux*len*p-uy*w,y+uy*len*p+ux*w,(r0*(.6+1.5*p))*u,0,6.2832);c.fill()}}
function fxRing(c,x,y,u,col,A,t){for(let j=0;j<2;j++){const p=(t*.55+j*.5)%1;c.globalAlpha=A*.75*(1-p);c.strokeStyle=col;c.lineWidth=.55*u;c.beginPath();c.arc(x,y,(1.6+6*p)*u,0,6.2832);c.stroke()}}
function fxSpark(c,x,y,u,A,t,seed=0){for(let j=0;j<3;j++){const q=(t*1.6+j*.41+seed)%1;if(q>.18)continue;const b=q/.18,ox=((j*37+seed*13)%7-3)*.7*u,oy=((j*53+seed*7)%5-2)*.7*u;
  c.globalAlpha=A*(1-b);c.strokeStyle='#ffd23f';c.lineWidth=.4*u;c.beginPath();for(let r=0;r<7;r++){const an=r/7*6.2832+j,l0=.4*u,l1=(.9+2.6*b)*u;c.moveTo(x+ox+Math.cos(an)*l0,y+oy+Math.sin(an)*l0);c.lineTo(x+ox+Math.cos(an)*l1,y+oy+Math.sin(an)*l1)}c.stroke();
  c.fillStyle='#fff8d6';c.beginPath();c.arc(x+ox,y+oy,.75*u*(1-b),0,6.2832);c.fill()}}
function fxWave(c,x0,y0,x1,y1,amp,ph,col,lw,A,dash,off){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,m=Math.max(8,Math.round(L/1.2));c.globalAlpha=A;c.strokeStyle=col;c.lineWidth=lw;if(dash){c.setLineDash(dash);c.lineDashOffset=off||0}
  c.beginPath();for(let i=0;i<=m;i++){const f=i/m,w=Math.sin(f*L/3.2+ph)*amp;const X=x0+dx*f+nx*w,Y=y0+dy*f+ny*w;if(i)c.lineTo(X,Y);else c.moveTo(X,Y)}c.stroke();if(dash)c.setLineDash([])}
function fxChev(c,x,y,ang,u,col,A,t){const p=(Math.sin(t*3.4)+1)/2,d=(3.4-1.5*p)*u,s=1.5*u,ca=Math.cos(ang+Math.PI/2),sa=Math.sin(ang+Math.PI/2),ta=Math.cos(ang),tb=Math.sin(ang);c.globalAlpha=A*(.65+.35*p);c.strokeStyle=col;c.lineWidth=.7*u;c.lineCap='round';
  for(const sg of [-1,1]){const bx=x+ca*d*sg,by=y+sa*d*sg;c.beginPath();c.moveTo(bx+ta*s+ca*s*sg,by+tb*s+sa*s*sg);c.lineTo(bx,by);c.lineTo(bx-ta*s+ca*s*sg,by-tb*s+sa*s*sg);c.stroke()}
  c.globalAlpha=A*.35*(1-p);c.beginPath();c.arc(x,y,(2.2+1.2*p)*u,0,6.2832);c.stroke()}
function fxBeads(c,a,b,n,u,col,A,t){for(let j=0;j<n;j++){const f=(j+.5)/n,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,p=(t*.38+j*.37)%1;
  if(p<.6){const r=.95*u*Math.sqrt(p/.6);c.globalAlpha=A*.9;c.fillStyle=col;c.beginPath();c.arc(x,y+.6*u,r,0,6.2832);c.fill()}else{const q=(p-.6)/.4;fxDrop(c,x,y+.6*u+5*u*q*q,.85*u,col,A*(1-q))}}}
function fxSpecks(c,x,y,dx,dy,len,n,col,A,t,u,rate=.5){const L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;c.fillStyle=col;for(let j=0;j<n;j++){const p=(t*rate+j/n)%1,w=Math.sin(t*3+j*2.3)*1.6*u;c.globalAlpha=A*(p<.1?p/.1:1-.6*p);
  c.beginPath();c.arc(x+ux*len*p-uy*w,y+uy*len*p+ux*w,.6*u,0,6.2832);c.fill()}}
function fxFrost(c,b,u,col,A,t){const [x0,y0,x1,y1]=b,w=x1-x0,h=y1-y0;c.globalAlpha=A*.13;c.fillStyle=col;c.fillRect(x0,y0,w,h);c.strokeStyle=col;c.lineWidth=.32*u;
  for(let j=0;j<12;j++){const x=x0+w*((j*0.618+.1)%1),y=y0+h*((j*0.382+.23)%1),a=A*(.25+.75*Math.max(0,Math.sin(t*1.2+j*1.9))),r=1.05*u;c.globalAlpha=a;c.beginPath();for(let q=0;q<3;q++){const an=q*Math.PI/3;c.moveTo(x-Math.cos(an)*r,y-Math.sin(an)*r);c.lineTo(x+Math.cos(an)*r,y+Math.sin(an)*r)}c.stroke()}}
function fxHum(c,x,y,u,col,A,t){c.strokeStyle=col;c.lineWidth=.45*u;for(let j=0;j<3;j++){const p=(t*2.4+j/3)%1,r=(2+2.5*p)*u;c.globalAlpha=A*.8*(1-p);for(const sg of [-1,1]){c.beginPath();c.arc(x,y,r,sg<0?Math.PI*.78:-Math.PI*.22,sg<0?Math.PI*1.22:Math.PI*.22);c.stroke()}}}
const FXP={
  drip(c,f,t,u,K,A){fxDrips(c,f.at[0],f.at[1]+.8*u,9*u,2,1.4*u,t,u,K.water,A)},
  spill(c,f,t,u,K,A){fxDrips(c,f.at[0],f.at[1]+.6*u,10*u,4,1.2*u,t,u,K.water,A,.75);c.globalAlpha=A*(.28+.08*Math.sin(t*2));c.fillStyle=K.water;c.beginPath();c.ellipse(f.at[0],f.at[1]+10.8*u,5.5*u,1.6*u,0,0,6.2832);c.fill()},
  ceil(c,f,t,u,K,A){fxDrips(c,f.at[0],f.at[1]+.8*u,18*u,3,2.2*u,t,u,K.water,A,.5);const g=.75+.25*Math.sin(t*.9);c.globalAlpha=A*.3;c.fillStyle=K.water;c.beginPath();c.ellipse(f.at[0],f.at[1]+19*u,6.5*u*g,2*u*g,0,0,6.2832);c.fill()},
  risk(c,f,t,u,K,A){fxRing(c,f.at[0],f.at[1],u,K.amber,A,t)},ring(c,f,t,u,K,A){fxRing(c,f.at[0],f.at[1],u,K.amber,A,t)},
  sweat(c,f,t,u,K,A){const s=f.seg||(f.bb?[[f.bb[0],(f.bb[1]+f.bb[3])/2],[f.bb[2],(f.bb[1]+f.bb[3])/2]]:[[f.at[0]-6*u,f.at[1]],[f.at[0]+6*u,f.at[1]]]);fxBeads(c,s[0],s[1],Math.max(3,Math.min(7,Math.round(Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1])/(6*u)))),u,K.water,A,t)},
  leak(c,f,t,u,K,A){const pts=f.bbs&&f.bbs.length?f.bbs.map(b=>fxBox(b).c):[f.at];pts.slice(0,10).forEach((p,j)=>{const an=-Math.PI/2+((j*67)%90-45)*Math.PI/180;fxPuffs(c,p[0],p[1],Math.cos(an),Math.sin(an),8*u,3,.9,K.air,A,t+j*.23,.75,u,1)})},
  pour(c,f,t,u,K,A){const d=f.dir||[0,1];fxPuffs(c,f.at[0],f.at[1],d[0],d[1]+.6*Math.hypot(d[0],d[1]),18*u,8,1.35,K.air,Math.min(1,A*1.5),t,1.05,u,2.6);fxPuffs(c,f.at[0],f.at[1],d[0]*.6,d[1]*.6+1.1*Math.hypot(d[0],d[1]),12*u,5,1.1,K.air,A,t+.3,.8,u,1.8)},
  exhaust(c,f,t,u,K,A){fxPuffs(c,f.at[0],f.at[1],0,-1,15*u,4,1.2,K.exh,A,t,.42,u,2.4)},
  gas(c,f,t,u,K,A){for(let j=0;j<3;j++){const p=(t*.5+j/3)%1;fxWave(c,f.at[0]+(j-1)*1.6*u,f.at[1]-p*9*u,f.at[0]+(j-1)*1.6*u,f.at[1]-p*9*u-5*u,.7*u,t*4+j,K.gas,.4*u,A*.8*(1-p))}},
  spark(c,f,t,u,K,A){fxSpark(c,f.at[0],f.at[1],u,A,t,f.key.length%5*.17)},
  frost(c,f,t,u,K,A){fxFrost(c,f.bb||[f.at[0]-6*u,f.at[1]-4*u,f.at[0]+6*u,f.at[1]+4*u],u,K.ice,A,t)},
  choke(c,f,t,u,K,A){fxChev(c,f.at[0],f.at[1],f.ang||0,u,K.bad,A,t)},
  hum(c,f,t,u,K,A){fxHum(c,f.at[0],f.at[1],u,K.amber,A,t)},
  heat(c,f,t,u,K,A){for(let j=0;j<3;j++){const x=f.at[0]+(j-1)*3*u;fxWave(c,x,f.at[1]-1*u,x,f.at[1]-11*u,.8*u,t*5+j*2,K.hot,.5*u,A*.75,[2.2*u,1.6*u],-t*14*u)}},
  jacket(c,f,t,u,K,A){const s=f.seg;if(!s)return;for(let j=0;j<2;j++){const o=(j?-1:1)*1.6*u;fxWave(c,s[0][0],s[0][1]-6*u+o,s[1][0],s[1][1]-6*u+o,.7*u,t*4+j,K.hot,.45*u,A*.7,[2*u,1.6*u],-t*10*u)}fxBeads(c,s[0],s[1],4,u,K.water,A,t)},
  spores(c,f,t,u,K,A){const d=f.dir||[0,-1];fxSpecks(c,f.at[0],f.at[1],d[0],d[1],10*u,9,K.mold,A,t,u);c.globalAlpha=A*(.22+.1*Math.sin(t*1.6));c.fillStyle=K.mold;c.beginPath();c.arc(f.at[0],f.at[1],2.6*u,0,6.2832);c.fill()},
  dust(c,f,t,u,K,A){const d=f.dir||[1,0];fxSpecks(c,f.at[0]-d[0]*8*u,f.at[1]-d[1]*8*u,d[0],d[1],14*u,10,K.dust,A,t,u,.7)},
  debris(c,f,t,u,K,A){const a=f.at,b=f.to||[a[0]+12*u,a[1]];fxSpecks(c,a[0],a[1],b[0]-a[0],b[1]-a[1],Math.min(Math.hypot(b[0]-a[0],b[1]-a[1]),26*u),6,K.deb,A,t,u,.6)},
  heatdown(c,f,t,u,K,A){(f.segs||[]).forEach(([a,b],j)=>{const g=.7+.3*Math.sin(t*1.4+j);c.globalAlpha=A*.2*g;c.fillStyle=K.hot;c.beginPath();c.ellipse(b[0],b[1],7*u,2.4*u,0,0,6.2832);c.fill();
    for(let q=0;q<3;q++){const x=b[0]+(q-1)*2.6*u;fxWave(c,x,b[1]-13*u,x,b[1]-.5*u,.75*u,t*4+j+q,K.hot,.5*u,A*.8,[2.2*u,1.7*u],-t*12*u)}})},
  heattrap(c,f,t,u,K,A){(f.segs||[]).forEach(([a,b],j)=>{fxWave(c,a[0]-5*u,a[1]+1.5*u,a[0]+5*u,a[1]+1.5*u,.8*u,t*4+j,K.hot,.5*u,A*.75,[2.4*u,1.8*u],-t*9*u);fxWave(c,a[0]-4*u,a[1]+4.5*u,a[0]+4*u,a[1]+4.5*u,.7*u,t*4.6+j+1,K.hot,.45*u,A*.55,[2.4*u,1.8*u],t*9*u)})}};
// drawn each frame with the air, in the drawing's units: the finding pulled up at full strength (lifted with the spotlight), the rest
// stepped back with the rest of the drawing; reduced motion: one still frame
function fxPaint(ctx,now,s,C,still){const L=bDrawSVG.fx;if(!L||!L.length)return;fxPaint.n=(fxPaint.n||0)+1;const t=still?0.37:now/1000,u=Math.min(2.6,Math.max(0.95,3.9/s)),K=FXCOL(C.dark),sp=!!(buildSel&&spotOn()),key=buildSel+'|'+buildSub,T=sp&&_spot&&_spot.mc&&_spot.k>1.001?_spot:null;
  ctx.globalCompositeOperation='source-over';ctx.lineCap='round';ctx.lineJoin='round';
  for(const f of L){const on=!sp||f.key===key,A=on?1:.18;const p=FXP[f.k];if(!p)continue;ctx.save();if(on&&sp&&T){const [mx,my]=T.mc;ctx.translate(mx,my);ctx.scale(T.k,T.k);ctx.translate(-mx,-my)}
    try{p(ctx,f,t,u/(on&&T?T.k:1)*(on&&T?1.25:1),K,A)}finally{ctx.restore()}}
  ctx.globalAlpha=1}
