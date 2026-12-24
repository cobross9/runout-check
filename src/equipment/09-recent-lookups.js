let RECENT=[];try{RECENT=JSON.parse(localStorage.getItem('runout-recent')||'[]')||[]}catch(e){}if(!Array.isArray(RECENT))RECENT=[];RECENT=RECENT.filter(r=>typeof r==='string').slice(0,5);
function renderRecent(){$('recentQ').innerHTML=RECENT.filter(r=>typeof r==='string').map(r=>`<button data-q="${esc(r)}" style="font-family:var(--mono)">${esc(r)}</button>`).join('')}
let recentTimer=null;
$('q').addEventListener('input',()=>{renderEquip();clearTimeout(recentTimer);recentTimer=setTimeout(()=>{const v=$('q').value.trim().toUpperCase();if(v.length>=4){RECENT=[v,...RECENT.filter(x=>x!==v&&!v.startsWith(x))].slice(0,5);try{localStorage.setItem('runout-recent',JSON.stringify(RECENT))}catch(e){}renderRecent()}},1200)});
$('recentQ').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){$('q').value=b.dataset.q;renderEquip()}});
renderRecent();
document.querySelector('.chips[data-key="brand"]').addEventListener('click',e=>{const b=e.target.closest('button');if(b){eqBrand=b.dataset.v;renderEquip()}});

