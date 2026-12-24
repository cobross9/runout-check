/* the tags laid out clear of the parts, once the drawing is on the page (v126): what the parts cover (the .og groups, not the clearance
   overlay) drawn into a grid of 4 px cells (occRaster), then each tag, the picked part's first, then top to bottom, takes the cheapest spot
   on rings round the part it names: 10 for every share of it over the parts, 40 for any over another tag or the heading, 0.25 a pixel
   outside the clear part of the box, half a point for every share of its leader over the parts, 1.2 for every leader it crosses, and
   0.012 a pixel of distance. A few milliseconds */
const OT_DIRS=[...Array(16)].map((_,k)=>{const a=k*Math.PI/8;return [Math.cos(a),Math.sin(a)]}),OT_R=[10,18,28,40,56,76,100,130,166,210];
function outTagsPlace(svg){const T=outBigSVG.tags;if(!svg||!T||!T.list.length)return;const E=T.env,th=E.th,t0=performance.now();
  const m=occRaster([...svg.querySelectorAll('.oscene .og')],[0,0,E.W,E.H],4,c=>!!(c.classList&&c.classList.contains('oroom')),false);
  // inside the unit (v134): the parts in there weigh more than the cabinet round them, so a tag sits on the cabinet or an empty wall, not on a part
  const mI=E.inV?occRaster([...svg.querySelectorAll('.oscene .og')].filter(g=>OUT_INSIDE.includes(g.dataset.os)),[0,0,E.W,E.H],4,null,false):null;
  const placed=(E.head?[E.head]:[]).concat(E.obst||[]),leads=[];
  // the drawing's tool rail sits over the drawing: a tag keeps out from under it (v136)
  {const tr=$('bTools'),sr=svg.getBoundingClientRect(),q=tr&&!tr.hidden?tr.getBoundingClientRect():null;if(q&&q.width>0&&q.height>0&&q.left<sr.right&&q.right>sr.left&&q.top<sr.bottom&&q.bottom>sr.top)placed.push([q.left-sr.left-4,q.top-sr.top-4,q.width+8,q.height+8])}
  const ov=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])+4-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])+3-Math.max(a[1],b[1]));
  const list=T.list.slice().sort((a,b)=>(b.on?1:0)-(a.on?1:0)||(b.side==='up'?1:0)-(a.side==='up'?1:0)||a.ay-b.ay);
  for(const t of list){if(t.side==='up'){placed.push([t.x,t.y,t.w,th]);continue}
    const area=t.w*th,end=(x,y)=>[Math.max(x,Math.min(t.ax,x+t.w)),Math.max(y,Math.min(t.ay,y+th))];
    const score=(x,y,rr)=>{const q=[x,y,t.w,th];let o=0;for(const p of placed){o+=ov(p,q);if(o>area*2)break}
      let c=10*occFrac(m,x+2,y+2,t.w-4,th-4)+(mI?16*occFrac(mI,x+2,y+2,t.w-4,th-4):0)+40*o/area+0.012*rr+(mI?2:0.25)*(Math.max(0,E.L-x)+Math.max(0,x+t.w-E.R)+Math.max(0,E.T-y)+Math.max(0,y+th-E.B));
      const [px,py]=end(x,y);let lo=0;for(const k of [0.35,0.6,0.85])lo+=occFrac(m,t.ax+(px-t.ax)*k-2,t.ay+(py-t.ay)*k-2,4,4);c+=0.5*lo;
      for(const L of leads)if(segX(t.ax,t.ay,px,py,L[0],L[1],L[2],L[3]))c+=1.2;return c};
    let best=[t.x,t.y],bc=score(t.x,t.y,Math.hypot(t.x+t.w/2-t.ax,t.y+th/2-t.ay));// the first layout's spot is a candidate too
    for(const rr of OT_R){if(bc<=0.012*rr)break;for(const [ux,uy] of OT_DIRS){const ex=Math.min(t.w/2/Math.max(1e-6,Math.abs(ux)),th/2/Math.max(1e-6,Math.abs(uy))),cx=t.ax+ux*(rr+ex),cy=t.ay+uy*(rr+ex),c=score(cx-t.w/2,cy-th/2,rr);if(c<bc){bc=c;best=[cx-t.w/2,cy-th/2]}}}
    t.x=best[0];t.y=best[1];placed.push([t.x,t.y,t.w,th]);const [px,py]=end(t.x,t.y);if(Math.hypot(px-t.ax,py-t.ay)>3)leads.push([t.ax,t.ay,px,py])}
  const g=svg.querySelector('.otags');if(g)g.innerHTML=T.list.map(t=>otagHTML(t,E)).join('');outTagsPlace.ms=Math.round(performance.now()-t0)}
