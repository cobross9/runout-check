// (v152) his prices: each one kept as it's typed (not the house: no undo), the total under them following; a surge playing is drawn again
$('bPanel').addEventListener('input',e=>{const t=e.target.closest&&e.target.closest('[data-cost]');if(!t)return;if(costSet(t.dataset.cost,t.value)){const g=t.closest('[data-rkin]'),n=g&&g.querySelector('[data-rktot]');if(n)n.textContent=costNote(g.dataset.rkin)}});
$('bPanel').addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[data-cost]');if(t&&e.key==='Enter'){e.preventDefault();t.blur()}});
$('bPanel').addEventListener('focusout',e=>{const t=e.target.closest&&e.target.closest('[data-cost]');if(!t)return;const nx=e.relatedTarget;if(nx&&nx.closest&&nx.closest('[data-rkin]'))return;if(VIEW==='out')renderOut()});
// (v151) the capacitor's size and readings: each key typed goes in (the results and, a moment later, the drawing follow), the panel drawn
//      again once the focus leaves the fields (so going from one to the next keeps the keyboard up); "45/5" in HERM fills in both
let _capT=0,_capDirty=false;
function capSet(k,raw){const o=outRec();let v=String(raw).trim().replace(',','.');const extra={};
  if(k==='cH'){const m=v.match(/^(\d+(?:\.\d+)?)\s*[\/+&]\s*(\d+(?:\.\d+)?)$/);if(m){v=m[1];extra.cF=m[2];const fi=document.querySelector('#bPanel [data-cap="cF"]');if(fi&&document.activeElement!==fi)fi.value=m[2]}}
  const n=v===''?'':parseFloat(v);if(n!==''&&!Number.isFinite(n))return;
  S.bOut=outClean({...o,[k]:n,...extra});capSync();save();_capDirty=true;
  const r=document.querySelector('#bPanel [data-capres]');if(r)r.innerHTML=capResHTML(capEval(outRec()));
  {const dual=outRec().cF!=='',hl=document.querySelector('#bPanel [data-cap="rH"]');document.querySelectorAll('#bPanel [data-capf]').forEach(f=>f.hidden=!dual);if(hl&&hl.previousElementSibling)hl.previousElementSibling.textContent=dual?'C – HERM':'Reads';
    document.querySelectorAll('#bPanel [data-capdl]').forEach(sp=>{const [d1,d0]=sp.dataset.capdl.split('|');sp.textContent=dual?d1:d0})}
  clearTimeout(_capT);_capT=setTimeout(()=>{if(VIEW==='out')renderOut()},260)}
$('bPanel').addEventListener('input',e=>{const t=e.target.closest&&e.target.closest('[data-cap]');if(t)capSet(t.dataset.cap,t.value)});
$('bPanel').addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[data-cap]');if(t&&e.key==='Enter'){e.preventDefault();t.blur()}});
$('bPanel').addEventListener('focusout',e=>{const g=e.target.closest&&e.target.closest('[data-capin]');if(!g||!_capDirty)return;const nx=e.relatedTarget;if(nx&&g.contains(nx)&&nx.matches('[data-cap]'))return;
  _capDirty=false;clearTimeout(_capT);buildSub='ocap';render()});
$('bPanel').addEventListener('click',e=>{const b=e.target.closest('.chips[data-capo] button');if(!b)return;const k=b.closest('.chips').dataset.capo,v=Number(b.dataset.v),o=outRec();if(o[k]===v)return;
  S.bOut={...o,[k]:v};capSync();_capDirty=false;buildSub='ocap';tick();render()});
