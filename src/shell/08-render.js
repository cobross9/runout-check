function syncChips(){document.querySelectorAll('.chips').forEach(c=>{const k=c.dataset.key;if(!(k in S))return;c.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(isNaN(b.dataset.v)?b.dataset.v===S[k]:Math.abs(Number(b.dataset.v)-Number(S[k]))<1e-9)))})}
let activeScreen='system';
if(window.matchMedia){const mq=matchMedia('(prefers-color-scheme: dark)');const f=()=>{if(activeScreen==='build')renderBuild()};mq.addEventListener?mq.addEventListener('change',f):mq.addListener&&mq.addListener(f)}
function renderNow(){
  syncChips();
  if(activeScreen==='system')renderSystem();
  else if(activeScreen==='build')renderBuild();
  else if(activeScreen==='runout')renderRunout();
  else if(activeScreen==='equipment')renderEquip();
  else renderDiag();
  renderUbars();save();
}
/* a render that throws (a drawing hitting a state no one foresaw) doesn't take the screen down: the view state is cleared — nothing selected, no
   spotlight, the drawing's own view — and it draws once more, with the customer's data untouched. The error still reaches the console */
let _rendRec=false;
function guarded(fn){try{fn()}catch(e){console.error('render failed',e);if(_rendRec)return;_rendRec=true;
  try{buildSel='';buildSub='';SHOW=false;VIEW='sys';_spot.key='';_spot.geo=null;_spot.back=null;_spot.prev=null;_spot.reframe=false;bZ.scale=0;stopView();fn()}catch(e2){console.error('render failed again',e2)}finally{_rendRec=false}}}
function render(){guarded(renderNow);jpAfter()}
