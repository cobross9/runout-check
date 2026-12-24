/* a power surge played on the drawing (the surge protector's buttons). It plays once (about 2.5 s to its last frame) and holds that frame
   (the unit fried, or the protector having taken it) until the next tap anywhere, another part picked, a change to the unit, or a minute.
   A redraw while it plays picks it up where it was (its delays less the time gone: demoT) */
let SDEMO=null;const SD_CUT=1.9;function sdCoil(k){return k==='dirty'||k==='clean'}// (v153) dirty / clean: the coil's demo, played the same way
const sdSig=()=>JSON.stringify([S.bOut,S.bStat,S.unitIx|0,S.uBrand,S.tons,S.sysType,S.stages]);
const SD_STEP=0.32;// (v152) between one part's cost tag and the next, and the bill's count
function surgeDemo(kind){if(VIEW!=='out'||buildSel!=='out')return;if(SDEMO){clearTimeout(SDEMO.tm);clearTimeout(SDEMO.cut)}OZ.k=1;OZ.px=0;OZ.py=0;
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,me={kind,t0:performance.now()-(rm?4000:0),key:buildSub+'|'+(S.unitIx|0),sig:sdSig(),tm:setTimeout(surgeEnd,60000)};
  me.cut=rm||sdCoil(kind)?0:setTimeout(()=>{if(SDEMO===me&&VIEW==='out')renderOut()},SD_CUT*1000+30);SDEMO=me;renderOut();sdemoSync()}// (with reduced motion, straight to its last frame)
function surgeEnd(){if(!SDEMO)return;clearTimeout(SDEMO.tm);clearTimeout(SDEMO.cut);SDEMO=null;OZ.k=1;OZ.px=0;OZ.py=0;if(VIEW==='out')renderOut();sdemoSync()}
function sdemoSync(){document.querySelectorAll('[data-sdemo]').forEach(b=>b.setAttribute('aria-pressed',String(!!SDEMO&&SDEMO.kind===b.dataset.sdemo)));if(typeof wkDemoSync==='function')wkDemoSync()}
