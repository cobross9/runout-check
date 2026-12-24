/* ---- related terms: the built-in groups and the user's own ---- */
function msTermsPaint(){const mine=lmTermsMine();
  $('msTermList').innerHTML=LM_TERMS.map(g=>`<div class="msterm"><span>${g.map(esc).join(' · ')}</span><small>built in</small></div>`).join('')
    +mine.map((g,i)=>`<div class="msterm"><span>${g.map(esc).join(' · ')}</span><button data-termdel="${i}">Remove</button></div>`).join('')}
$('msTermAdd').addEventListener('click',()=>{const g=[...new Set($('msTermIn').value.split(',').map(lmNorm).filter(Boolean))];
  if(g.length<2){$('msTermNote').textContent='Put at least two words or phrases, with commas between them.';return}
  const mine=lmTermsMine();mine.push(g.slice(0,12));try{localStorage.setItem('runout-terms',JSON.stringify(mine))}catch(e){}
  $('msTermIn').value='';$('msTermNote').textContent='Added. A search for any of them now finds them all.';msTermsPaint();if(MS.q)msRun()});
$('msTermList').addEventListener('click',e=>{const b=e.target.closest('[data-termdel]');if(!b)return;const mine=lmTermsMine();mine.splice(Number(b.dataset.termdel),1);
  try{localStorage.setItem('runout-terms',JSON.stringify(mine))}catch(x){}msTermsPaint();if(MS.q)msRun()});
msTermsPaint();

