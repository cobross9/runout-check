window.addEventListener('hashchange',route);
$('toRunout').addEventListener('click',()=>{S.avail=Math.round(S.sup*100)/100;activeScreen='runout';location.hash='#runout';render()});
document.querySelector('[data-presets]').addEventListener('click',e=>{const b=e.target.closest('[data-preset]');if(!b)return;runUndoOff();Object.assign(S,PRESETS[b.dataset.preset]);tick();render()});
document.querySelectorAll('.chips').forEach(c=>c.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=c.dataset.key;if(!(k in S))return;tick();S[k]=isNaN(b.dataset.v)?b.dataset.v:Number(b.dataset.v);if(k==='meter'){if(S.meter==='piston')S.bMeter='piston';else if(S.bMeter==='piston')S.bMeter='txv'}/* one system, one metering device (Diagnose's TXV / EEV covers both) */render()}));
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.step;S[k]=Math.max(0,Math.min(9,S[k]+Number(b.dataset.d)));render()}));
/* (v205) the number boxes: the app always works with what the box shows. Emptied, a box means what its 0 means (not measured, none), or that a reading that starts empty is empty again (RD3).
   A box that needs a number goes back to the one it had when the typing began, and shows it once you leave the box. A number under a box's least counts as emptied. Up to v204 an emptied box kept its last digit */
const BOX_MIN={cfm:10,len:1,rw:4,rh:4,fr:0.02,avail:0.02,rated:0.2,tons:1},
  BOX_NEED=new Set(['cfm','len','rw','rh','fr','avail','kink','boardf','reg','tlen','sup','ret','rated','tons','bset','rat','gHv','gRiseLo','gRiseHi']);
function boxPut(k,v,av){const st=S.avail;S[k]=v;if(k==='fr')S.avail=av??Math.round(v*200)/100;runTyped(k,st);if(k==='sup')S.avail=av??Math.round(v*100)/100;render()}
['cfm','len','cut','rw','rh','fr','avail','kink','boardf','reg','tlen','tcfm','sup','ret','fdrop','cdrop','rated','tons','bcfm','bset','satemp','psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','inrush','dt','cRated','cMeas','cAmps','cVolts','gIn','gSec','gHv','gRise','gRiseLo','gRiseHi'].forEach(k=>{const b=$(k);let was=null;// was: the number (and the plenum static) before this typing, and what the typing last put in
  b.addEventListener('input',()=>{const v=parseFloat(b.value);if(b.value===''&&b.validity&&b.validity.badInput)return;// half typed, like a lone minus sign
    if(!was||was.put!==S[k])was={v:S[k],av:S.avail};
    if(Number.isFinite(v)&&v>=(BOX_MIN[k]??0))boxPut(k,v);
    else if(!BOX_NEED.has(k))boxPut(k,RD3.includes(k)?null:0);
    else if(S[k]!==was.v||S.avail!==was.av&&(k==='fr'||k==='sup'))boxPut(k,was.v,was.av);
    was.put=S[k]});
  b.addEventListener('focus',()=>{was=null});b.addEventListener('blur',()=>{b.value=S[k]??''})});
[['cfmR','cfm'],['lenR','len'],['cutR','cut'],['supR','sup'],['retR','ret']].forEach(([r,k])=>$(r).addEventListener('input',()=>{S[k]=Number($(r).value);$(k).value=S[k];if(k==='sup')S.avail=Math.round(S.sup*100)/100;render()}));
$('ptR').addEventListener('input',()=>{renderPT()});
document.querySelectorAll('input[type=number]').forEach(i=>i.addEventListener('focus',()=>{try{i.select()}catch(e){}}));
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!(e.target instanceof HTMLInputElement)||e.target.type!=='number')return;e.preventDefault();
  const scr=e.target.closest('.screen')||document;const list=[...scr.querySelectorAll('input[type=number]')].filter(x=>x.offsetParent!==null);const i=list.indexOf(e.target);
  if(i>=0&&i<list.length-1)list[i+1].focus();else e.target.blur()});
