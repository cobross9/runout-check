/* looking inside (PLOOK): the drawing closes in on the plenum (in Client Presentation View, its spotlight on the box itself), the ducts on
   it fade back so the cut shows, and what's in there is named. On its sheet, its caption and its line on the option sheet, whenever there's
   something inside to see (in Our Design, what was there as found: the same cut, clean). It closes with its button, Esc, or the plenum let go */
const PLK_IC='<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="M10 4.2C5.6 4.2 2.6 7.6 1.4 10c1.2 2.4 4.2 5.8 8.6 5.8s7.4-3.4 8.6-5.8C17.4 7.6 14.4 4.2 10 4.2zm0 2.1c-3 0-5.3 2.1-6.4 3.7 1.1 1.6 3.4 3.7 6.4 3.7s5.3-2.1 6.4-3.7C15.3 8.4 13 6.3 10 6.3z"/><circle cx="10" cy="10" r="2.6"/></svg>';
function plookAvail(){if(VIEW!=='sys'||buildSel!=='plenum'||!bDrawSVG.pcut||!bDrawSVG.pcut.win)return false;if(PLOOK)return true;
  if(plenInside().length)return true;return !!AppCore&&AppCore.scenario==='after'&&((AppCore.beforeInfo()||{}).pin||[]).length>0}
const plookBtn=()=>plookAvail()?`<div class="sdemo plk" role="group" aria-label="Inside the supply plenum"><span class="sdl">Inside the plenum</span><div class="sdb"><button type="button" data-plook aria-pressed="${!!PLOOK}">${PLK_IC}Look inside</button></div></div>`:'';
function plookSet(on){on=!!on;if(on===!!PLOOK)return;if(on&&!plookAvail())return;
  if(on)PLOOK={key:'plenum|'+(S.unitIx|0),show:SHOW,prev:SHOW?null:{scale:bZ.scale,cx:bZ.cx,cy:bZ.cy},go:!SHOW};
  else{const p=PLOOK;PLOOK=null;document.body.classList.remove('plooking');if(p&&p.prev&&!SHOW&&p.show===SHOW)setTimeout(()=>viewTo(p.prev,360),40)}
  if(SHOW)_spot.reframe=true;render();document.querySelectorAll('[data-plook]').forEach(b=>b.setAttribute('aria-pressed',String(!!PLOOK)))}
// let go when the plenum is (another part tapped, another view or system, the mode switched); back to where it was when nothing's picked
function plookCheck(){if(!PLOOK)return;if(VIEW!=='sys'||buildSel!=='plenum'||PLOOK.show!==SHOW||PLOOK.key!=='plenum|'+(S.unitIx|0)){const p=PLOOK;PLOOK=null;document.body.classList.remove('plooking');if(p.prev&&!SHOW&&!buildSel)setTimeout(()=>viewTo(p.prev,360),40)}}
// Tech Mode: the box about 60% of the room the bars leave
// the view: close round the cut, with the names beside it on screen too (they keep their size whatever the zoom), the whole of it centered
// in the room the bars leave (aw × ah); k: the spotlight's lift. Returns {s, cx, cy}: the scale, and where it centers in the drawing
function pcutView(pc,aw,ah,k){const B=pc.bb,W0=pc.wbb||B,Wb=(pc.fpts||[]).reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],W0),ww=Wb[2]-Wb[0],wh=Wb[3]-Wb[1];
  const xa=pc.xa==null?Wb[0]-ww:pc.xa,x1=Wb[2]+ww*0.3,tp=pc.tagc?pc.tagc*7.2+34:0,h=Math.max(wh*1.75,(B[3]-B[1])*0.5),w=Math.max(x1-xa,(B[2]-B[0])*0.45);
  const s=Math.max(0.5,Math.min(ah*0.88/(h*k),(aw*0.94-tp)/(w*k),60));return {s,cx:(xa+x1)/2-tp/(2*k*s),cy:(Wb[1]+Wb[3])/2}}
function plookFrame(){const pc=bDrawSVG.pcut;if(!plookOn()||!pc||!pc.win)return;const r=drawBox(),si=safeIn();if(r.width<10)return;
  const v=pcutView(pc,Math.max(60,r.width-si.l-si.r),Math.max(60,r.height-si.t-si.b),1);viewTo({scale:v.s,cx:v.cx-(si.l-si.r)/2/v.s,cy:v.cy-(si.t-si.b)/2/v.s},380)}
