/* ---- (v176) the Scan button (in the rail and in the tab bar: index.html) and the line shown after Use. The button is a label over a
   file input, so the tap itself opens the camera (capture) or the photo picker; the photo then goes the way a card's photo goes. The
   line (#scanMsg) says what was filled in and on which card and, while the other card has no model, offers Scan the other unit: the
   same camera button, sent to that card. It goes at the next tap anywhere, when a scan starts, and when another system is opened ---- */
const LBIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 8h3.2l1.5-2.3h5.8L16.4 8h3.2a1.2 1.2 0 0 1 1.2 1.2v8.4a1.2 1.2 0 0 1-1.2 1.2H4.4a1.2 1.2 0 0 1-1.2-1.2V9.2A1.2 1.2 0 0 1 4.4 8Z"/><circle cx="12" cy="13.2" r="3.4"/></svg>';
let _scanAt=0;
function scanSay(o){const b=$('scanMsg');if(!b)return;if(!o){b.hidden=true;return}
  /* (v187) after Use: one button for each card still without a model (the coil's while it shows), each sent to its card */
  const left=o.w&&!SHOW&&lblOn()?['I','C','O'].filter(c=>c!==o.w&&!S['uModel'+c]&&(c!=='C'||coilShown())):[],
    nmOf=c=>c==='I'?(S.bHeat==='gas'?'Scan the furnace':'Scan the air handler'):c==='C'?'Scan the coil':'Scan the outside unit';
  b.innerHTML=`<p class="emw">${o.html}</p>`+(o.photo!=null?`<div class="eact"><label class="scanb" role="button" tabindex="0"><input type="file" accept="image/*" capture="environment" data-scanin="cam" data-scanw="${o.photo}" data-why="${o.why||''}" data-nolive hidden>${LBIC}<span>Take a photo</span></label></div>`:left.length?`<div class="eact">${left.map(c=>`<label class="scanb" role="button" tabindex="0"><input type="file" accept="image/*" capture="environment" data-scanin="cam" data-scanw="${c}" hidden>${LBIC}<span>${nmOf(c)}</span></label>`).join('')}</div>`:'');
  b.hidden=false;_scanAt=performance.now()}
document.querySelectorAll('[data-scan]').forEach(el=>{el.hidden=!lblOn()});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.matches||!el.matches('[data-scanin]'))return;const f=el.files&&el.files[0],w=el.dataset.scanw,why=el.dataset.why||'';el.value='';delete el.dataset.why;if(f)lblPick(f,/^[ICO]$/.test(w||'')?w:'',true,LVWHY[why]||'')});// (v178) a photo taken because the live camera couldn't run: the box screen says why
document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t&&t.matches&&t.matches('label.scanb,label.scanp')){e.preventDefault();t.click()}else if(e.key==='Escape')scanSay()});
document.addEventListener('pointerdown',e=>{const b=$('scanMsg');if(b&&!b.hidden&&performance.now()-_scanAt>400&&!b.contains(e.target))scanSay()},true);
if($('scanMsg'))$('scanMsg').addEventListener('click',e=>{if(!e.target.closest('label'))scanSay()});
