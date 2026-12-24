/* the flip between Your System and Our Design: as the old drawing dissolves into the new one, every duct's air swells or thins on its spring
   from what was showing to what the new numbers say (a little overshoot, then settled), and on Our Design a bright wave runs down each duct
   from the plenum: the system visibly takes its first full breath */
function flipFx(name){if(name==='after')SIM.wave=performance.now()+120}
/* presenting: the air starts (and Tech Mode stops it again if it was off), and the drawing glides to fill the screen the bars leave it,
   then back to where the tech had it */
const PRES={air:null,view:null};
function presentOn(on){if(!AppCore)return;
  if(on){PRES.air=AppCore.isSimulating;PRES.view=bZ.scale?{scale:bZ.scale,cx:bZ.cx,cy:bZ.cy}:null;if(!AppCore.isSimulating)AppCore.isSimulating=true;
    // presenting straight from a part: closing its drawer goes to the whole system filling the screen, not back to the tech's close-up
    if(spotOn()&&_spot.key){const r=drawBox();if(r.width>10&&bDrawSVG.base)_spot.prev=fitView(r)}
    setTimeout(()=>{if(!SHOW||WK.on||buildSel||activeScreen!=='build'||VIEW!=='sys'||VX.down)return;const r=drawBox();if(r.width<10||!bDrawSVG.base)return;viewTo(fitView(r),380)},140)}
  else{if(PRES.air===false)AppCore.isSimulating=false;PRES.air=null;const v=PRES.view;PRES.view=null;if(v&&!buildSel&&activeScreen==='build'&&VIEW==='sys')setTimeout(()=>{if(!SHOW&&!VX.down)viewTo(v,340)},60)}}
$('bRun').addEventListener('click',()=>{tick();AppCore.isSimulating=!AppCore.isSimulating});
document.addEventListener('visibilitychange',simKick);
