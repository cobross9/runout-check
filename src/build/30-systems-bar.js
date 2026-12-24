/* the systems, switched from the System and Diagnose screens too */
function renderUbars(){const U=S.units||[],h=`<span class="ulab">${U.length>1?'Systems':'System'}</span><div class="useg" role="group" aria-label="${U.length>1?'Systems':'System'}">`+U.map((u,i)=>`<button type="button" data-unit="${i}" aria-pressed="${i===S.unitIx}">${esc(unitName(i))}</button>`).join('')+'</div>'+(U.length<6?'<button type="button" class="uadd" data-uadd title="Add a system" aria-label="Add a system"><svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4.6v10.8M4.6 10h10.8"/></svg><span class="lg">Add a system</span></button>':'');
  document.querySelectorAll('[data-ubar]').forEach(el=>{el.hidden=false;if(el.innerHTML!==h)el.innerHTML=h})}
/* a system added from the Build screen opens its sheet, ready to set up */
document.addEventListener('click',e=>{const b=e.target.closest('[data-ubar] [data-unit]');if(b){useUnit(Number(b.dataset.unit));return}
  if(e.target.closest('[data-ubar] [data-uadd]')){if(activeScreen==='build'&&!SHOW){if(VIEW!=='sys')VIEW='sys';buildSel='sys';buildSub=''}addUnit()}});
