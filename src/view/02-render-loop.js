/* ==================== the render loop: one requestAnimationFrame for everything that moves ====================
   Touch and pointer handlers only write down where the finger is. This loop, once per screen refresh, turns the newest positions into
   the view, the dragged part, the carried card and the air; nothing is painted between refreshes, and a slow frame shows the latest
   position instead of working through stale ones. A task is a function run every frame until it returns false. */
const RL={raf:0,tasks:new Set(),add(t){RL.tasks.add(t);if(!RL.raf)RL.raf=requestAnimationFrame(RL.tick)},
  tick(now){RL.raf=0;for(const t of Array.from(RL.tasks)){let more=false;try{more=t(now)}catch(e){console.error('render loop',e)}if(!more)RL.tasks.delete(t)}if(RL.tasks.size)RL.raf=requestAnimationFrame(RL.tick)}};
/* the view while a finger is on it: the drawing and the floor grid are GPU layers that move as one (translate3d + scale against the view
   last drawn for real); nothing inside them is touched, so the thousand-odd shapes aren't rasterized again until the gesture settles,
   when applyView() draws the real view once. The labels ride along, scaling with the drawing for that moment. */
/* The anchor (VX.s0, cx0, cy0) is the view the drawing is actually drawn at; the layer transform carries the difference to the live
   view (bZ). The drawing is drawn OV of its box past every edge (the CSS --ov), so a pan is only ever a translate of what's already
   drawn: it stays a translate after the finger lifts, too, and nothing is drawn again. The drawing is drawn for real (a new anchor)
   only when the scale changes, or when the view has drifted past the overscan, which viewWatch catches even mid-gesture so a long pan
   draws again before it runs into blank.
   What moves under the finger is the picture (PIC, below) whenever one is ready: a bitmap of the drawing and the grid as anchored, on
   one canvas. The live drawing and grid wait under it, hidden, and come back where the picture stopped. Without a picture (one not
   taken yet) the live drawing and grid move as GPU layers themselves (translate3d), as before. At rest the offset is a plain 2-D
   translate, so the drawing is painted by the page like everything else, never kept as a layer of its own */
const OV=0.6;
const VX={on:false,s0:0,cx0:0,cy0:0,t:0,down:false,svg:null,vb:'',w:0,h:0,g:null};// s0,cx0,cy0: the anchor (the view the drawing was last drawn at); svg,vb,w,h: the drawing it was set on, its viewBox and the box's size then
// the drawing's box, in page coordinates, as laid out: unmoved by any transform that happens to be on it
function drawBox(){const d=$('bDraw'),sr=$('bStage').getBoundingClientRect(),l=sr.left+d.offsetLeft,t=sr.top+d.offsetTop,w=d.offsetWidth,h=d.offsetHeight;return {left:l,top:t,width:w,height:h,right:l+w,bottom:t+h}}
// the layer transform for the live view against the anchor (none at all when they coincide): on the picture while it is up, else on the
// drawing and the grid; a GPU layer (translate3d) only while the view moves, a plain translate once it rests
function layerXform(){const d=$('bDraw'),g=$('bGrid');if(!d||!VX.s0)return;const k=bZ.scale/VX.s0,tx=bZ.scale*(VX.cx0-bZ.cx),ty=bZ.scale*(VX.cy0-bZ.cy);
  const T=Math.abs(tx)<0.005&&Math.abs(ty)<0.005&&Math.abs(k-1)<1e-7?'':VX.on?`translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${k.toFixed(5)})`:`translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(5)})`;
  if(PIC.on){const pc=$('bPic');if(pc.style.transform!==T)pc.style.transform=T;return}
  if(d.style.transform!==T)d.style.transform=T;if(g&&g.style.transform!==T)g.style.transform=T}
