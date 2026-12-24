// (v147) the hard start kit's demo: up close on the capacitor, the compressor started without the kit or with it
const hsBtns=()=>{const ic='<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.6v10.8L15.4 10z"/></svg>',pr=k=>String(!!CDEMO&&CDEMO.hs===k);
  return `<div class="sdemo hsdemo" role="group" aria-label="Start the compressor"><span class="sdl">Start the compressor</span><div class="sdb"><button type="button" data-hsdemo="without" aria-pressed="${pr('without')}">${ic}Without a hard start kit</button><button type="button" data-hsdemo="with" aria-pressed="${pr('with')}">${ic}With one</button>${SHOW?`<button type="button" class="amgo" data-amps>${amIcon('bolt')}Starting amps</button>`:''}</div></div>`};
function hsSync(){document.querySelectorAll('[data-hsdemo]').forEach(b=>b.setAttribute('aria-pressed',String(!!CDEMO&&CDEMO.hs===b.dataset.hsdemo)));wkDemoSync()}
// (v147) a line's demo playing on a phone: its card steps down to its top (the title and the demo's buttons) so the drawing has the room
function wkDemoSync(){const st=$('bStage');if(!st)return;const on=SHOW&&WK.on&&WK.i>=0&&(!!CDEMO||!!SDEMO||!!PDEMO);if(st.classList.contains('wkdemo')===on)return;st.classList.toggle('wkdemo',on);if(VIEW==='out')requestAnimationFrame(()=>renderOut());else if(PDEMO)requestAnimationFrame(()=>renderPur())}
function hsDemo(kind){const i=S.unitIx|0;if(!(VIEW==='out'&&buildSel==='out'&&OCTL_P.includes(buildSub))){if(SHOW&&WK.on)return;selectTarget('out','ohs')}
  if(!octlOn())octlOpen(i);if(!octlOn())return;OCTL.whole=false;OZ.k=1;OZ.px=0;OZ.py=0;cdemoPlay(kind)}
const onote=(c,extra='')=>`<p class="note">${COMP[c].w}${extra}${COMP[c].ref?` <span class="ref">${COMP[c].ref}</span>`:''}</p>`;
