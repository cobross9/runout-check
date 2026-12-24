/* the sheet's own controls (its [data-cfg] and [data-key] chips go through the handlers the other sheets use) */
$('bPanel').addEventListener('click',e=>{if(e.target.closest('[data-opensys]')){selectTarget('sys');return}if(buildSel!=='sys'&&buildSel!=='unit')return;const t=e.target;
  const ut=t.closest('[data-unit]');if(ut){useUnit(Number(ut.dataset.unit));return}
  if(t.closest('[data-uadd]')){addUnit();return}
  const uk=t.closest('.chips[data-ukey] button');if(uk){setUkey(uk.closest('.chips').dataset.ukey,uk.dataset.v);return}
  const ds=t.closest('[data-dstep]');if(ds){if(!ds.disabled)ductStep(ds.dataset.dstep,Number(ds.dataset.d));return}
  if(t.closest('[data-udel]')){armU('del');return}if(t.closest('[data-unew]')){armU('new');return}
  const sm=t.closest('[data-usample] button');if(sm){presetGo(sm.dataset.b,true);return}
  if(t.closest('[data-ubrandfin]')){const b=S.uBrand;if(!b||b==='other')return;const f=finNow(),o={...(S.brandFin||{})};if(f==='gray')delete o[b];else o[b]=f;S.brandFin=o;S.uFinish='';tick();render();return}});
function ufldInput(el){const k=el.dataset.ufld,v=el.value;
  if(k==='uName'||k==='uBrandX')S[k]=v.replace(/[<>]/g,'').slice(0,24);
  else if(/^u(Model|Serial)[ICO]$/.test(k))S[k]=v.toUpperCase().replace(/[^A-Z0-9\-\/ ]/g,'').trim().slice(0,32);
  else if(/^uYear[ICO]$/.test(k))S[k]=parseYear(v);
  if(/^u(Model|Serial|Year)[ICO]$/.test(k)){const inf=$('bPanel').querySelector(`[data-uinfo="${k.slice(-1)}"]`);if(inf)inf.innerHTML=uinfoTxt(k.slice(-1));const un=$('bPanel').querySelector(`[data-unom="${k.slice(-1)}"]`);if(un&&/Model/.test(k))un.innerHTML=nomHTML(nomOf(S[k]))}
  setChip();save()}
function ufldChange(el){const k=el.dataset.ufld;
  if(k==='uBrandO'||k==='uBrandC'){S[k]=el.value===S.uBrand?'':el.value;fillYears()}
  else{ufldInput(el);const w=k.slice(-1);
    if(/^uModel[ICO]$/.test(k)){const o=modelInfo(S[k],w);if(o)applyInfo(o,w)}
    else if(/^uSerial[ICO]$/.test(k)){const d=serialDate(brandFor(w),S[k]);if(d)S['uYear'+w]=d.y}}
  later(render)}
$('bPanel').addEventListener('input',e=>{const el=e.target;if(el.matches&&el.matches('input[data-ufld]'))ufldInput(el)});
$('bPanel').addEventListener('change',e=>{const el=e.target;if(!el.matches)return;if(el.matches('[data-uphoto]')){const f=el.files&&el.files[0],w=el.dataset.uphoto;el.value='';if(f)lblPick(f,w);return}if(el.matches('[data-ufld]'))ufldChange(el)});
$('bPanel').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('input[data-ufld]')){e.preventDefault();e.target.blur()}});

