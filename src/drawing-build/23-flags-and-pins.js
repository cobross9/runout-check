/* ---- on the drawing: a missing piece is drawn faint where it belongs inside a red dashed outline; one that needs attention gets an amber one ---- */
function flagRect(bb,kind){const p=1.1,x0=bb[0]-p,y0=bb[1]-p,x1=bb[2]+p,y1=bb[3]+p,r=Math.max(0.1,Math.min(1.6,(x1-x0)/4,(y1-y0)/4)),f=v=>v.toFixed(1);
  return `<path class="flag ${kind}" d="M${f(x0+r)} ${f(y0)}H${f(x1-r)}Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0+r)}V${f(y1-r)}Q${f(x1)} ${f(y1)} ${f(x1-r)} ${f(y1)}H${f(x0+r)}Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1-r)}V${f(y0+r)}Q${f(x0)} ${f(y0)} ${f(x0+r)} ${f(y0)}Z"/>`}
const flagLab=(bb,kind,text)=>`<text class="lab flaglab ${kind}" x="${(bb[0]-1.1).toFixed(1)}" y="${(bb[1]-2.4).toFixed(1)}">${kind==='miss'?'✕ ':'! '}${esc(text)}</text>`;
/* (v156) presenting, each thing found is a pin: a round badge with its number in the list of what we found (the caption's "Issue 1 of 3",
   the ◎ list's), red for missing, amber for needing attention, sitting on the part; badgeLabels draws its disc. Tapped, it opens that one.
   bDrawSVG.iss: the list the numbers come from (as the caption counts: Our Design counts the fixes) */
function pinN(sel,sub){const L=bDrawSVG.iss||[],i=L.findIndex(x=>x.sel===sel&&(x.sub||'')===(sub||''));return i<0?'!':String(i+1)}
// the plenum's: on its end cap, the end away from the coil (its top and its sides are where the ducts crowd); standing up, high on its front
function pinPlen(){const pc=bDrawSVG.pcut,G=pc&&pc.G;if(!G)return null;const {x0,y0,z0,L,D,H}=G;
  if(!G.horiz)return P(x0+L/2,y0+D,G.down?z0+H*0.25:z0+H*0.78);
  const c=bDrawSVG.bounds&&(bDrawSVG.bounds.coil||bDrawSVG.bounds.unit),a=P(x0,y0+D*0.5,z0+H*0.5),b=P(x0+L,y0+D*0.5,z0+H*0.5);if(!c)return b;
  const k=[(c[0]+c[2])/2,(c[1]+c[3])/2],d=q=>Math.hypot(q[0]-k[0],q[1]-k[1]);return d(a)>d(b)?a:b}
function pinAt(x,y,n,kind,cls=''){return `<text class="lab flaglab ${kind} cpin ckeep${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle">${esc(n)}</text>`}
