/* (v153) the air purifier, played on demand (its buttons on the plenum, and on a purifier's line): the supply plenum up close and cut
   open, the way the air goes through it. In from the blower (the furnace or the air handler), through the coil, into the plenum and out its
   collars (the ones on this system: up to four on its top, one on its end cap, its sides' as openings in the far wall) to the house. Mold
   spores, germs, odors and dust ride the air (SMIL motion along each one's path, so each follows the ducts' bends). Without a purifier
   they all get to the house, and mold grows on the coil, where it's cool and wet (dark spots coming up on the fins, spores coming off
   them). With one (a generic in-duct unit: its housing on the plenum's wall right after the coil, its cell through the wall into the air)
   its light comes on and most of what passes it is caught in a flash; a few get by: it cuts them down, it doesn't make the air sterile;
   the coil stays clean. A card tells it (the surge's way: what's happening, then what it does). Laid out along the air, turned to how the
   system stands: across left to right on a horizontal one, bottom to top on an upflow, top to bottom on a downflow; the words always
   upright. Drawn again from where it was if it's redrawn while it plays (T); reduced motion: still, the particles where they'd be.
   It holds its end until a tap anywhere, another part, a change to the system, or a minute */
let PDEMO=null;
const pdSig=()=>JSON.stringify([S.bOrient,S.bCoil,S.bHeat,S.bPlenL,S.bTopN,S.bEndN,S.bNearN,S.bFarN,S.unitIx|0]);
function purDemo(kind){if(!(kind==='with'||kind==='without'))return;if(VIEW!=='sys'||buildSel!=='plenum')return;if(PDEMO)clearTimeout(PDEMO.tm);if(SDEMO)surgeEnd();
  const rm=reduceMotion(),me={kind,t0:performance.now()-(rm?8000:0),key:'plenum|'+(S.unitIx|0),sig:pdSig(),tm:setTimeout(purEnd,60000)};PDEMO=me;renderPur();purSync()}
function purEnd(){if(!PDEMO)return;clearTimeout(PDEMO.tm);PDEMO=null;renderPur();purSync()}
function purSync(){document.querySelectorAll('[data-pdemo]').forEach(b=>b.setAttribute('aria-pressed',String(!!PDEMO&&PDEMO.kind===b.dataset.pdemo)));if(typeof wkDemoSync==='function')wkDemoSync()}
const purBtns=()=>{const ic='<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.6v10.8L15.4 10z"/></svg>',pr=k=>String(!!PDEMO&&PDEMO.kind===k);
  return `<div class="sdemo pdemo" role="group" aria-label="See the air"><span class="sdl">See the air</span><div class="sdb"><button type="button" data-pdemo="without" aria-pressed="${pr('without')}">${ic}Without a purifier</button><button type="button" data-pdemo="with" aria-pressed="${pr('with')}">${ic}With one</button></div></div>`};
const purOnSheet=()=>{try{return optData().o.some(o=>o.it.some(it=>it.k==='a:purifier'))}catch(e){return false}};
const purLine=it=>!!it&&it.sel==='plenum'&&(it.k==='a:purifier'||/purif/i.test(it.n||''));
function renderPur(){const el=$('bPur');if(!el)return;
  if(PDEMO&&(VIEW!=='sys'||buildSel!=='plenum'||activeScreen!=='build'||PDEMO.sig!==pdSig()||PDEMO.key!=='plenum|'+(S.unitIx|0))){clearTimeout(PDEMO.tm);PDEMO=null;setTimeout(purSync)}
  document.body.classList.toggle('pdon',!!PDEMO);// (the drawing's own controls over it step away while it plays)
  if(!PDEMO){if(!el.hidden){el.hidden=true;el.innerHTML=''}return}
  el.hidden=false;const r=el.getBoundingClientRect();if(r.width<40||r.height<40)return;
  const rl=$('rail'),rr=rl&&getComputedStyle(rl).display!=='none'&&getComputedStyle(rl).visibility!=='hidden'?rl.getBoundingClientRect():null,left=rr&&rr.width>0&&rr.right>r.left&&rr.left<r.left+120?Math.round(rr.right-r.left+12):14;
  const cap=$('bCap'),capR=SHOW&&!cap.hidden?cap.getBoundingClientRect():null,capH=capR?Math.max(capR.height,r.bottom-capR.top-6):0,bottomSheet=!SHOW&&$('bStage').classList.contains('open')&&innerWidth<760;
  const shOver=bottomSheet&&!$('bSheet').hidden?Math.max(0,r.bottom-$('bSheet').getBoundingClientRect().top):0;
  el.innerHTML=purSVG(r.width,r.height,{kind:PDEMO.kind,T:(performance.now()-PDEMO.t0)/1000,top:bigTop(el),left,bottom:SHOW?(capH?capH+18:16):bottomSheet?shOver+10:56,rm:reduceMotion()})}
