/* ---- the outdoor unit's sheet: what it is and its color, then each part as found: Good / Missing / Needs attention, the quick picks for what's
   wrong, and the note the customer sees ---- */
function orow(c,o={}){const C=COMP[c],st=cstat(c),cm=canMiss(c)&&!o.noMiss,q=String(outRec().q[c]||'').split(',').filter(Boolean),Q=OQ[c]||[];
  return `<div class="statrow orow${c===buildSub?' on':''}" data-row="${c}"><div class="chips" data-stat="${c}"><button type="button" data-v="ok" aria-pressed="${st==='ok'}">${cm?'Installed':'Good'}</button>${cm?`<button type="button" data-v="missing" aria-pressed="${st==='missing'}">Missing</button>`:''}<button type="button" data-v="attn" aria-pressed="${st==='attn'}">Needs attention</button></div>`
    +(Q.length&&st!=='missing'?`<div class="chips mini2 oq" data-oq="${c}">${Q.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${st==='attn'&&q.includes(k)}">${esc(t)}</button>`).join('')}</div>`:'')
    +(st!=='ok'?`<input type="text" class="note-in" data-note="${c}" maxlength="80" placeholder="Anything else? The customer sees this." value="${esc(noteOf(c))}">`:'')+`</div>`}
const ogrp=(subs,label,body)=>`<div class="group ogrp" data-ogrp="${subs}"><label>${label}</label>${body}</div>`;
/* the surge protector's two buttons: play a power surge on the drawing without one, and with one */
const surgeBtns=()=>{const ic='<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.6v10.8L15.4 10z"/></svg>',pr=k=>String(!!SDEMO&&SDEMO.kind===k);
  return `<div class="sdemo" role="group" aria-label="Play a power surge"><span class="sdl">Play a power surge</span><div class="sdb"><button type="button" data-sdemo="without" aria-pressed="${pr('without')}">${ic}Without one</button><button type="button" data-sdemo="with" aria-pressed="${pr('with')}">${ic}With one</button></div></div>`};
// (v153) the coil's two buttons: the unit running with a dirty coil, and the coil cleaned
const coilBtns=()=>{const ic='<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.6v10.8L15.4 10z"/></svg>',pr=k=>String(!!SDEMO&&SDEMO.kind===k);
  return `<div class="sdemo ccdemo" role="group" aria-label="See the coil at work"><span class="sdl">See the coil at work</span><div class="sdb"><button type="button" data-sdemo="dirty" aria-pressed="${pr('dirty')}">${ic}Dirty</button><button type="button" data-sdemo="clean" aria-pressed="${pr('clean')}">${ic}Cleaned</button></div></div>`};
// a coil cleaning is on his sheet, or he's marked the coil dirty: the coil's demo on its caption and its line
const coilDirty=()=>oqOf('ounit').includes('dirty'),coilOnSheet=()=>{try{return optData().o.some(o=>o.it.some(it=>it.k==='a:coilclean'||it.sub==='ounit'&&/clean/i.test(it.n)))}catch(e){return false}};
const coilLine=it=>!!it&&it.sel==='out'&&it.sub==='ounit'&&(it.k==='a:coilclean'||/clean/i.test(it.n||'')||it.k==='f:out|ounit'&&coilDirty());
