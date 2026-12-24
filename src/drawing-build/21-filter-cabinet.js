/* media filter cabinet door: panel, two thumb latches, airflow arrow decal */
/* a recessed finger pull cut into a face (it goes in, not out): the dark opening, the lit floor of the recess and its lip catching the light */
function frecess(F,u,v,w,h){if(w<1.5)return '';const r=h/2,u0=u-w/2+r,u1=u+w/2-r,sc=ISO.sc,cap=(a,b,c,rr)=>{const p=[];for(let i=0;i<=8;i++){const t=Math.PI/2+i/8*Math.PI;p.push([a+rr*Math.cos(t),c+rr*Math.sin(t)])}for(let i=0;i<=8;i++){const t=-Math.PI/2+i/8*Math.PI;p.push([b+rr*Math.cos(t),c+rr*Math.sin(t)])}return p};
  return `<path d="${fpath(F,cap(u0,u1,v,r))}" fill="#0e1c2b" fill-opacity=".88" stroke="#000" stroke-opacity=".5" stroke-width="${(0.12*sc).toFixed(2)}"/><path d="${fpath(F,cap(u0,u1,v-r*0.4,r*0.55))}" fill="#9cc0e6" fill-opacity=".5"/><path d="${fpath(F,[[u0,v-r-0.07],[u1,v-r-0.07]],false)}" stroke="#fff" stroke-opacity=".6" stroke-width="${(0.16*sc).toFixed(2)}" stroke-linecap="round" fill="none"/>`}
/* tap the filter cabinet and its door comes off and the filter slides out toward you: a pleated filter, white when clean, gray-brown with
   dirt when dirty (the filter's Condition). It stays out while the filter is picked; the drawing is built with it at however far out it is */
const _fs={on:false,d:0,done:false,raf:0,go:false};
const fslideOn=()=>buildSel==='filter'&&S.bFilter==='cab'&&VIEW==='sys';
function fslideSVG(d){const g=bDrawSVG.filt;if(!g)return '';const dirty=S.bFiltCond==='dirty',sc=ISO.sc,f2=v=>v.toFixed(2),Pt=p=>P(...p).map(f2).join(' ');
  const poly=(pts,fill,op,st)=>`<path d="M${pts.map(Pt).join('L')}Z" fill="${fill}"${op!=null&&op<1?` fill-opacity="${op}"`:''}${st===false?'':` stroke="#000" stroke-opacity=".38" stroke-width="${f2(0.1*sc)}" stroke-linejoin="round"`}/>`;
  const line=(pts,col,w,op=1)=>`<path d="M${pts.map(Pt).join('L')}" fill="none" stroke="${col}" stroke-width="${f2(w*sc)}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dr=g.door;let s=poly([[dr[0],g.yF,dr[2]],[dr[1],g.yF,dr[2]],[dr[1],g.yF,dr[3]],[dr[0],g.yF,dr[3]]],'#14181c',0.92);// the door's off: the dark opening
  if(d<0.25)return s;
  const V=g.vert,y0=g.yF,y1=g.yF+d,X0=g.x0,X1=g.x0+(V?g.w:g.t),Z0=g.z0,Z1=g.z0+(V?g.t:g.w);
  const CB=dirty?['#c3a273','#a6875a','#8b6f47']:['#e0c18c','#c9a873','#ad8c59'],MD=dirty?['#a0988a','#7c7466','#5a5346']:['#fbfaf6','#e1dfd6','#c4c2b8'];
  const pitch=g.t>=4?0.95:0.55,fb=Math.min(0.75,d/2),B=V?X1-X0:Z1-Z0;
  // the pleated face (the air goes through it): a along the slide from the door, b across it
  const M=(a,b)=>V?[X0+b,y0+a,Z1]:[X1,y0+a,Z0+b];
  s+=poly([M(0,0),M(d,0),M(d,B),M(0,B)],MD[0]);
  const aE=d-fb;let k=0;for(let a=aE;a>0.02;a-=pitch,k++){const a1=Math.max(0,a-pitch/2),a2=Math.max(0,a-pitch);
    s+=poly([M(a1,fb),M(a,fb),M(a,B-fb),M(a1,B-fb)],MD[1],1,false);if(a2>0)s+=line([M(a2,fb),M(a2,B-fb)],MD[2],0.07);
    if(dirty){let r=(k*7919+31)%997;for(let j=0;j<3;j++){r=(r*16807)%2147483647;const bb=fb+0.6+(r%1000)/1000*(B-2*fb-1.2),aa=a-((r>>4)%100)/100*pitch,q=0.16;if(aa>0.1)s+=poly([M(aa-q,bb),M(aa,bb-q*1.6),M(aa+q,bb),M(aa,bb+q*1.6)],'#2e2820',0.45,false)}}}
  s+=poly([M(0,0),M(d,0),M(d,fb),M(0,fb)],CB[1])+poly([M(0,B-fb),M(d,B-fb),M(d,B),M(0,B)],CB[1])+poly([M(aE,fb),M(d,fb),M(d,B-fb),M(aE,B-fb)],CB[1]);// the frame around it
  if(dirty)s+=poly([M(0,fb),M(aE,fb),M(aE,B-fb),M(0,B-fb)],'#3b342a',0.12,false);
  // the frame's edge, the pleats' zigzag showing along it, and the outer end with the airflow arrow
  const zig=[];if(V){for(let a=aE,i=0;a>0;a-=pitch/2,i++)zig.push([X1,y0+a,i%2?Z0+0.35:Z1-0.35]);s+=poly([[X1,y0,Z0],[X1,y1,Z0],[X1,y1,Z1],[X1,y0,Z1]],CB[2]);if(zig.length>1)s+=line(zig,'#5c4628',0.08,0.7)}
  else{for(let a=aE,i=0;a>0;a-=pitch/2,i++)zig.push([i%2?X0+0.35:X1-0.35,y0+a,Z1]);s+=poly([[X0,y0,Z1],[X1,y0,Z1],[X1,y1,Z1],[X0,y1,Z1]],CB[0]);if(zig.length>1)s+=line(zig,'#5c4628',0.08,0.7)}
  s+=poly([[X0,y1,Z0],[X1,y1,Z0],[X1,y1,Z1],[X0,y1,Z1]],V?CB[0]:CB[2]);
  {const F=FP('y',[X0,y1,Z0]),W=X1-X0,H=Z1-Z0,a=g.air;if(V&&H>=3)s+=`<path d="${fpath(F,[[W/2-0.3,H/2-a*1.1],[W/2-0.3,H/2+a*0.2],[W/2-0.75,H/2+a*0.2],[W/2,H/2+a*1.1],[W/2+0.75,H/2+a*0.2],[W/2+0.3,H/2+a*0.2],[W/2+0.3,H/2-a*1.1]])}" fill="#3a2c18" fill-opacity=".75"/>`;
    else if(!V&&W>=3)s+=`<path d="${fpath(F,[[W/2-a*1.1,H/2-0.3],[W/2+a*0.2,H/2-0.3],[W/2+a*0.2,H/2-0.75],[W/2+a*1.1,H/2],[W/2+a*0.2,H/2+0.75],[W/2+a*0.2,H/2+0.3],[W/2-a*1.1,H/2+0.3]])}" fill="#3a2c18" fill-opacity=".75"/>`}
  return s}
function fslideTick(){const g=bDrawSVG.filt;if(!g)return;const full=g.out;cancelAnimationFrame(_fs.raf);
  // in Show customer the drawing behind the spotlight already has it all the way out (so the spotlight frames it), and the spotlight's copy slides
  const put=()=>{$('bDraw').querySelectorAll(SHOW?'#spotLayer [data-fs]':'[data-fs]').forEach(el=>{el.innerHTML=fslideSVG(_fs.d)})};
  const reduce=reduceMotion();
  if(reduce){_fs.d=full;_fs.done=true;put();return}
  const t0=performance.now()+(SHOW?260:150),step=now=>{if(!_fs.on||!bDrawSVG.filt)return;const u=Math.max(0,Math.min(1,(now-t0)/650)),e=1-Math.pow(1-u,3);_fs.d=e*bDrawSVG.filt.out;put();if(u<1)_fs.raf=requestAnimationFrame(step);else _fs.done=true};_fs.raf=requestAnimationFrame(step)}
function filterFront(F,L,H,flip,lod,vert){let s=fpanel(F,0.4,0.6,L-0.4,H-0.6,{});
  if(lod&&vert){[[L*0.15,H/2],[L*0.85,H/2]].forEach(([u,v])=>s+=`<path d="${frect(F,u-0.6,v-0.9,u+0.6,v+0.9)}" fill="#2b2f33"/><path d="${frect(F,u-0.38,v-0.22,u+0.38,v+0.22)}" fill="#a3aab1"/>`);const u=L/2,a=flip?-1:1,vc=H/2-0.55,v0=vc-a*1.45,v1=vc+a*1.45;if(H>=5)s+=`<path d="${fpath(F,[[u-0.35,v0],[u-0.35,v1-a*0.9],[u-0.95,v1-a*0.9],[u,v1],[u+0.95,v1-a*0.9],[u+0.35,v1-a*0.9],[u+0.35,v0]])}" fill="#2b2f33" fill-opacity=".8"/>`}
  else if(lod){[[L/2,H*0.18]].forEach(([u,v])=>s+=`<path d="${frect(F,u-0.9,v-0.6,u+0.9,v+0.6)}" fill="#2b2f33"/><path d="${frect(F,u-0.22,v-0.38,u+0.22,v+0.38)}" fill="#a3aab1"/>`);
    const v=H*0.5,a=flip?-1:1,u0=L/2-a*2.2,u1=L/2+a*2.2;s+=`<path d="${fpath(F,[[u0,v-0.35],[u1-a*1,v-0.35],[u1-a*1,v-0.95],[u1,v],[u1-a*1,v+0.95],[u1-a*1,v+0.35],[u0,v+0.35]])}" fill="#2b2f33" fill-opacity=".8"/>`}
  s+=vert?frecess(F,L/2,H-1.55,Math.min(5.5,L*0.3),1.05):frecess(F,L/2,H-2.3,Math.min(4.2,L-2.4),1.15);
  return s}
