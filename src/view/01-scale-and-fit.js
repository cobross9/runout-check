/* tap = select (ignored after a drag); drag = pan; pinch or wheel = zoom */
/* View = scale (screen px per drawing unit) + center. The viewBox is always cut to the container's shape, so opening the
   sheet or rotating the phone crops the view instead of shrinking it. */
const bZ={scale:0,cx:0,cy:0};
const LOD_AT=2.6;
/* every glide of the view (zoom to a part, pan to it, the spotlight, a fling) goes through here, so a new one, or a finger on the drawing,
   cancels the one before it instead of fighting it for the camera. step(now) returns true while it has more frames to run */
let _vAnim=0;
function animView(step){cancelAnimationFrame(_vAnim);const run=now=>{let more=false;try{more=step(now)}catch(e){more=false}_vAnim=more?requestAnimationFrame(run):0};_vAnim=requestAnimationFrame(run)}
function stopView(){cancelAnimationFrame(_vAnim);_vAnim=0}
function zoomToPart(id){if(spotOn()){spotGo();return}const ri=id.startsWith('run:')&&bDrawSVG.runInfo&&bDrawSVG.runInfo[id.slice(4)];const bb=ri?ri.bb:bDrawSVG.bounds&&bDrawSVG.bounds[id];if(!bb)return;const r=drawBox(),si=safeIn();const w=bb[2]-bb[0]+30,h=bb[3]-bb[1]+30,sc=Math.min(Math.max(40,r.width-si.l-si.r)/w,Math.max(40,r.height-si.t-si.b)/h,8);const target={scale:sc,cx:(bb[0]+bb[2])/2-(si.l-si.r)/2/sc,cy:(bb[1]+bb[3])/2-(si.t-si.b)/2/sc};
  const s0=bZ.scale,x0=bZ.cx,y0=bZ.cy,t0=performance.now();animView(now=>{const t=Math.max(0,Math.min(1,(now-t0)/320)),e=1-Math.pow(1-t,3);bZ.scale=s0+(target.scale-s0)*e;bZ.cx=x0+(target.cx-x0)*e;bZ.cy=y0+(target.cy-y0)*e;applyView();return t<1})}
/* how far in from each edge of the drawing's box the floating bars reach (px), so a fit or a zoom frames the part nothing covers: the top
   bar, the screen rail, the tool rail, the bottom row, the caption, a phone's tab bar and bottom sheet. Each bar counts against the edge it
   hugs; together they never take more than 70 % of the height or 60 % of the width */
function safeIn(){const r=drawBox(),o={t:10,b:10,l:10,r:10};if(r.width<10||r.height<10)return o;
  for(const el of document.querySelectorAll('#hud .brandchip,#hud .scnchip,#hud .bsub,#hud .modesw,#hud .histbar,#rail,.tabbar,#bTools,#bStage .bvrow,#bStage .scnsw,#bStage .bhud>*,#bCap,#bSheet,#bTray,#bWkCard')){
    if(!el.getClientRects().length)continue;const e=el.getBoundingClientRect();if(e.width<2||e.height<2||e.right<=r.left||e.left>=r.right||e.bottom<=r.top||e.top>=r.bottom)continue;
    const c={t:e.bottom-r.top,b:r.bottom-e.top,l:e.right-r.left,r:r.right-e.left},k=['t','b','l','r'].reduce((a,x)=>c[x]<c[a]?x:a,'t');o[k]=Math.max(o[k],c[k]+10)}
  const cap=(a,z,lim)=>{const s=o[a]+o[z];if(s>lim){o[a]*=lim/s;o[z]*=lim/s}};cap('t','b',r.height*0.7);cap('l','r',r.width*0.6);return o}
/* the whole drawing framed in that clear part: the zoom it takes, and the centre that puts it in the middle of the clear part */
function fitView(r,si){const b=bDrawSVG.base;si=si||safeIn();const sc=Math.min(Math.max(40,r.width-si.l-si.r)/b[2],Math.max(40,r.height-si.t-si.b)/b[3])*0.96;
  return {scale:sc,cx:b[0]+b[2]/2-(si.l-si.r)/2/sc,cy:b[1]+b[3]/2-(si.t-si.b)/2/sc}}
