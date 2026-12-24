/* the sheet follows what's picked: a part picked on the drawing (or from the marks across the top) brings its row up near the top; a row
   opened from the list stays where your finger was (its header kept in place, then the sheet moves only as far as it takes to show the
   rest of it). A row that's just opened eases in */
let _orAnchor=null,_orPrev='',_outOpen=null,_outLastT=0,_outCam=null;
function outSheetTo(){const k=buildSel==='out'&&!SHOW?buildSub:'',sh=$('bSheet'),P=$('bPanel');
  const op=P.querySelector('.orw.open:not(.odet)'),og=op?op.dataset.ogrp:'';if(op&&og!==_orPrev)op.classList.add('justopen');_orPrev=og;
  if(_orAnchor){const a=_orAnchor;_orAnchor=null;_outScroll=k;const row=P.querySelector(`.orw[data-ogrp="${a.g}"]`);if(!row)return;
    const s0=sh.getBoundingClientRect(),r=row.getBoundingClientRect();sh.scrollTop+=(r.top-s0.top)-a.top;
    const r2=row.getBoundingClientRect(),over=r2.bottom-(s0.bottom-10),by=over>0?Math.max(0,Math.min(over,r2.top-s0.top-6)):0;
    if(by>1){const sm=!matchMedia('(prefers-reduced-motion: reduce)').matches;try{sh.scrollTo({top:sh.scrollTop+by,behavior:sm?'smooth':'auto'})}catch(e){sh.scrollTop+=by}}return}
  if(k===_outScroll)return;_outScroll=k;if(!k)return;const g=P.querySelector(`[data-ogrp~="${k}"]`);if(!g)return;
  // only as far as it takes: a row already in view stays put; one above comes down to the top; one running off the bottom comes up, its header kept in view
  const s0=sh.getBoundingClientRect(),r=g.getBoundingClientRect(),top=r.top-s0.top-6;if(top<0){sh.scrollTop+=top;return}const over=r.bottom-(s0.bottom-10);if(over>0)sh.scrollTop+=Math.min(over,top)}
// the list's own taps: a row opens (its part picked, the drawing going to it) or, open, closes; a mark across the top opens its part; the
// unit's "what it is" and a part's "More about it" fold open in place
$('bPanel').addEventListener('click',e=>{if(buildSel!=='out')return;
  const d=e.target.closest('[data-odet]');if(d){_oDet=!_oDet;const row=d.closest('.orw');row.classList.toggle('open',_oDet);d.setAttribute('aria-expanded',String(_oDet));row.querySelector('.orb').hidden=!_oDet;if(_oDet)row.classList.add('justopen');return}
  const m=e.target.closest('[data-omore]');if(m){const c=m.dataset.omore,on=!_oMore.has(c);if(on)_oMore.add(c);else _oMore.delete(c);m.setAttribute('aria-expanded',String(on));m.firstChild.textContent=on?'Less':'More about it';const t=m.nextElementSibling;if(t)t.hidden=!on;return}
  const t=e.target.closest('[data-orow]');if(!t)return;const c=t.dataset.orow;
  if(t.classList.contains('ortog')){const row=t.closest('.orw'),subs=row.dataset.ogrp.split(' '),s0=$('bSheet').getBoundingClientRect();_orAnchor={g:row.dataset.ogrp,top:row.getBoundingClientRect().top-s0.top};const to=subs.includes(buildSub)?'':c;selectTarget('out',to);if(to==='ohs'&&!octlOn())octlOpen(S.unitIx|0,720);return}
  _outScroll='';selectTarget('out',c);outSheetTo();if(c==='ohs'&&!octlOn())octlOpen(S.unitIx|0,720)});
