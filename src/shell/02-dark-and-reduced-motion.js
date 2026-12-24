const mqOnce=q=>{try{return window.matchMedia?matchMedia(q):null}catch(e){return null}};const _mqDark=mqOnce('(prefers-color-scheme: dark)'),_mqStill=mqOnce('(prefers-reduced-motion: reduce)');
const reduceMotion=()=>!!(_mqStill&&_mqStill.matches);
function isDarkUI(){const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&!!_mqDark&&_mqDark.matches)}
