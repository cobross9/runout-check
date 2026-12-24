/* ==================== Feel (v167) ====================
   Appearance and feel only: nothing here changes a value, a screen or a step. */
// a press shows the moment a finger lands: Safari applies :active on a touch screen only where a touch is listened for
document.addEventListener('touchstart',()=>{},{passive:true});
// a section opens and closes in place: its height eases from where it is to where it will be, instead of snapping. The page's own
// handlers run first (a ? inside a heading still stops the toggle); a second tap mid-way turns it around from where it stands
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('summary'),d=s&&s.parentElement;
  if(!d||d.tagName!=='DETAILS'||d.querySelector(':scope>summary')!==s||e.defaultPrevented||!d.animate||(_mqStill&&_mqStill.matches))return;
  e.preventDefault();const h0=d.getBoundingClientRect().height,want=!(d._sd?d._want:d.open);
  if(d._sd){const o=d._sd;d._sd=null;o.cancel()}
  d.open=want;const h1=d.getBoundingClientRect().height;d.open=true;d.style.overflow='hidden';
  const a=d.animate({height:[h0+'px',h1+'px']},{duration:want?300:220,easing:'cubic-bezier(.22,1,.36,1)'});d._sd=a;d._want=want;
  a.onfinish=()=>{if(d._sd!==a)return;d._sd=null;d.style.overflow='';if(!want)d.open=false}});
// what's picked flows on: a value carried to another screen (Use on Diagnose, the static sent on to Runout, a run's Check) or filled in
// from text is ringed in yellow where it lands
const FLOW_GO='#sendDiag,#toRunout,#bToRunout,[data-check],#parseSys,#parseDiag';
const flowVal=el=>el.tagName==='BUTTON'?el.getAttribute('aria-pressed'):el.value;
document.addEventListener('click',e=>{if(!(e.target.closest&&e.target.closest(FLOW_GO)))return;const before=new Map();
  document.querySelectorAll('.screen input:not([type=hidden]):not([type=range]),.screen select,.screen .chips button[aria-pressed]').forEach(el=>before.set(el,flowVal(el)));
  setTimeout(()=>requestAnimationFrame(()=>{const scr=document.querySelector('.screen:not([hidden])');if(!scr)return;
    before.forEach((v,el)=>{if(!el.isConnected||!scr.contains(el)||!el.getClientRects().length)return;const now=flowVal(el);if(now===v||(el.tagName==='BUTTON'&&now!=='true'))return;
      el.classList.remove('landed');void el.offsetWidth;el.classList.add('landed');el.addEventListener('animationend',()=>el.classList.remove('landed'),{once:true})})}),0)},true);
