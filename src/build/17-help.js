/* ---- help: what used to be a paragraph under the drawing, now a panel off the toolbar's ? (or the ? key), in short sections ---- */
function closeHelp(){const p=$('bHelpPop');if(!p||p.hidden)return;p.hidden=true;$('bHelp').setAttribute('aria-expanded','false')}
function toggleHelp(force){const p=$('bHelpPop'),open=force==null?p.hidden:!!force;if(open===!p.hidden)return;
  if(open){closeFilt();$('bCfg').setAttribute('aria-expanded','false');$('bPick').hidden=true}p.hidden=!open;$('bHelp').setAttribute('aria-expanded',String(open));if(open){const f=p.querySelector('details[open] summary')||p.querySelector('summary');if(f)try{f.focus({preventScroll:true})}catch(e){}}}
$('bHelp').addEventListener('click',()=>toggleHelp());
$('bHelpPop').addEventListener('click',e=>{if(e.target.closest('[data-hclose]')){toggleHelp(false);$('bHelp').focus()}});
document.addEventListener('pointerdown',e=>{if(!$('bHelpPop').hidden&&!e.target.closest('#bHelpPop')&&!e.target.closest('#bHelp'))closeHelp()});
document.addEventListener('keydown',e=>{if(e.key!=='?'||activeScreen!=='build'||e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;if(SHOW)return;e.preventDefault();toggleHelp()});
