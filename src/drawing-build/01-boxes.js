// a box from (x0,y0,z0) with size L (x), D (y), H (z); visible faces: top, +x, +y
function isoBox(x0,y0,z0,L,D,H,opt={}){
  const a=P(x0,y0,z0+H),b=P(x0+L,y0,z0+H),c=P(x0+L,y0+D,z0+H),d=P(x0,y0+D,z0+H);
  const e=P(x0+L,y0,z0),f=P(x0+L,y0+D,z0),g=P(x0,y0+D,z0);
  const base=opt.top||'var(--panel)';const tint=opt.tint||'currentColor';const dash=opt.dash?'stroke-dasharray="3 3"':'';
  const face=(pts,op)=>poly(pts,base,dash+' class="face"')+`<path d="M${pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${tint}" fill-opacity="${op}" stroke="none"/>`;
  return face([a,b,c,d],opt.tintTop??0.04)+face([b,e,f,c],0.22)+face([d,c,f,g],0.11);
}
function isoCircle(face,cx,cy,cz,r,fill='var(--panel2)'){const pts=[];for(let k=0;k<24;k++){const t=k/24*Math.PI*2;pts.push(face==='top'?P(cx+r*Math.cos(t),cy+r*Math.sin(t),cz):face==='x'?P(cx,cy+r*Math.cos(t),cz+r*Math.sin(t)):P(cx+r*Math.cos(t),cy,cz+r*Math.sin(t)))}return poly(pts,fill)}
/* a tapered transition between two rectangles in 3D: rect = [p0,p1,p2,p3] corners in the same winding; faces = which side faces to draw */
function isoTaper(ra,rb,faces,opt={}){const base=opt.top||'var(--panel)';let out='';faces.forEach(([i,op])=>{const j=(i+1)%4;const pts=[P(...ra[i]),P(...ra[j]),P(...rb[j]),P(...rb[i])];out+=poly(pts,base,'class="face"')+`<path d="M${pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="currentColor" fill-opacity="${op}" stroke="none"/>`});return out}
/* a pipe drawn through 3D points (drain, gas line) */
/* materials: fixed colors so parts read the same in light and dark */
const MAT={pvc:'#e4e6ea',pvcEdge:'#6b7380',iron:'#3f4247',brass:'#b8923a',yellow:'#f2b53a',galv:'#aab3bd',tan:'#b5a16a',red:'#d2342c',black:'#222'};
function isoPipe(pts3,w,col,op=.8,dash=''){const d='M'+pts3.map(q=>P(...q).map(v=>v.toFixed(1)).join(' ')).join('L');const edge=col===MAT.pvc?MAT.pvcEdge:'#111';return `<path d="${d}" fill="none" stroke="${edge}" stroke-opacity=".7" stroke-width="${(w+1.4).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round" ${dash}/>`}
const lab=(pt3,text,extra='')=>{const [x,y]=P(...pt3);return `<text class="lab" x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="font-size:7.5px" ${extra}>${text}</text>`};
