$('bShow').addEventListener('click',()=>setMode('client'));
$('bView').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)setView(b.dataset.view)});
$('bFilt').addEventListener('click',()=>{const p=$('bFiltPop'),open=p.hidden;if(open){renderFilt();$('bPick').hidden=true;$('bCfg').setAttribute('aria-expanded','false');closeHelp()}p.hidden=!open;$('bFilt').setAttribute('aria-expanded',String(open))});
$('bCfg').addEventListener('click',()=>{closeFilt();$('bPick').hidden=true;if(SHOW)return;selectTarget(buildSel==='sys'?'':'sys')});
$('bOptB').addEventListener('click',()=>{closeFilt();$('bPick').hidden=true;if(SHOW)return;if(buildSel==='opt'){selectTarget('');return}
  // (v145) built on Your System, where the notes are: from Our Design, back to it first
  if(AppCore&&AppCore.scenario==='after'){tick();crossfade(()=>{if(AppCore.setScenario('before'))AppCore.quiet(()=>{})});syncCore();flipFx('before')}selectTarget('opt')});
$('bFiltPop').addEventListener('click',e=>{const h={...HIDE},L=layList().map(l=>l[0]);
  const t=e.target.closest('[data-f]');if(t){const k=t.dataset.f;if(h[k])delete h[k];else h[k]=1;tick();setHide(h);return}
  const o=e.target.closest('[data-only]');if(o){const k=o.dataset.only,vis=L.filter(x=>!h[x]&&x!=='labs'),n={};if(h.labs)n.labs=1;
    if(vis.length===1&&vis[0]===k){setHide(n);closeFilt();if(_filtBack){viewTo(_filtBack,380);_filtBack=null}return}// tapping it again: everything back
    L.forEach(x=>{if(x!==k&&x!=='labs')n[x]=1});tick();if(!_filtBack)_filtBack={scale:bZ.scale,cx:bZ.cx,cy:bZ.cy};setHide(n);closeFilt();requestAnimationFrame(()=>frameLayer(k));return}
  if(e.target.closest('[data-fall]')){tick();setHide({});if(_filtBack){viewTo(_filtBack,380);_filtBack=null}}});
document.addEventListener('pointerdown',e=>{const p=$('bFiltPop');if(!p.hidden&&!e.target.closest('#bFiltPop')&&!e.target.closest('#bFilt'))closeFilt()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('bFiltPop').hidden){closeFilt();$('bFilt').focus()}});
$('bLay').addEventListener('click',e=>{const b=e.target.closest('[data-lay]');if(!b)return;const k=b.dataset.lay;ALAY[k]=ALAY[k]?0:1;syncView();renderAttic()});
$('bAtt').addEventListener('click',e=>{const g=e.target.closest('.ag');if(!g){if(buildSel)selectTarget('');return}const at=g.dataset.at;
  if(at==='ducts'){setView('sys');return}if(buildSel==='attic'&&buildSub===at){selectTarget('');return}selectTarget('attic',at)});
$('bAtt').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('.ag')){e.preventDefault();e.target.closest('.ag').dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
if(window.ResizeObserver)new ResizeObserver(()=>{if(VIEW!=='out')return;const r=$('bOut').getBoundingClientRect();if(!_outSize||Math.abs(r.width-_outSize[0])>2||Math.abs(r.height-_outSize[1])>2)requestAnimationFrame(renderOut)}).observe($('bOut'));
if(window.ResizeObserver)new ResizeObserver(()=>{if(VIEW!=='attic')return;const r=$('bAtt').getBoundingClientRect();if(!_attSize||Math.abs(r.width-_attSize[0])>2||Math.abs(r.height-_attSize[1])>2)requestAnimationFrame(renderAttic)}).observe($('bAtt'));
$('bPoint').addEventListener('click',()=>{const p=$('bPick');if(p.hidden){_clr.arm=0;renderPick();closeHelp();closeFilt();p.hidden=false}else p.hidden=true});
