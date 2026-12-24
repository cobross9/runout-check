/* the sheet for an assembly: what the piece you tapped is, then each piece with Installed / Missing / Needs attention and a note the customer sees */
/* ---- every other sheet as the same kind of list (v133). The outdoor sheet's way, everywhere: a sheet is a short list you can read at a
   glance, each thing on it one line (its name, and what it's set to or marked under it), opened only when you want to change it, one at a
   time. A part made of parts (the gas line, the drain, the pan...) lists its parts the way the outdoor unit does: each one picked by
   opening its row (the drawing shows it), marked with labeled buttons, its note, "More about it". A setting with two or three short
   choices sits right on its line, a tap away. What a sheet is mostly for stays out in the open (a duct's airflow, its size and length;
   the attic's picture). The other sheets are built as they were and laid out this way after (xRowify), so every control keeps its data
   attribute and every handler is the one it was ---- */
const _xOpen={};let _xAnchor=null,_xScroll='',_xPrevOpen='';const xKind=()=>buildSel.startsWith('run:')?'run':buildSel;
const firstSent=t=>{const m=String(t||'').match(/^.*?[.!?](\s|$)/);return (m?m[0]:String(t||'')).trim()};
// one row, built (the parts of a part, a part's own condition)
function zrow(o){return `<div class="orw xrw${o.tile?' xt':''} s-${o.st||'ok'}${o.open?' open':''}${o.cls?' '+o.cls:''}"${o.attrs?' '+o.attrs:''}><button type="button" class="ortog" ${o.tog} aria-expanded="${!!o.open}">`
  +(o.tile?`<span class="oico">${o.tile}</span>`:'')+`<span class="ort"><span class="orname">${o.name}</span>${o.sum?`<span class="orsum">${esc(o.sum)}</span>`:''}</span>${oSvg('<path d="M6 8l4 4 4-4"/>','ochev')}</button>`
  +`<div class="orb"${o.open?'':' hidden'}>${o.body}</div></div>`}
const zseg=(c,opts,st,aria)=>`<div class="chips oseg n${opts.length}" data-stat="${c}" role="group" aria-label="${esc(aria)}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${st===v}">${oSvg(ORW_GLYPH[v])}<span>${t}</span></button>`).join('')}</div>`;
const znote=(c,ph)=>`<input type="text" class="note-in" data-note="${c}" maxlength="80" placeholder="${ph||"What's wrong? The customer sees this."}" value="${esc(noteOf(c))}">`;
// a part of a part: picked when its row is open (tap it, or the part on the drawing)
function statRow(c){const C=COMP[c],st=cstat(c),cm=canMiss(c),n=noteOf(c),says=[['ok',cm?'Installed':'Good'],['attn','Needs attention']].concat(cm?[['missing','Missing']]:[]);
  const sum=(st==='ok'?says[0][1]:st==='missing'?'Missing':'Needs attention')+(st!=='ok'&&n?' · '+n:'');
  return zrow({name:esc(C.n),sum,st,open:c===buildSub,tog:`data-zrow="${c}"`,attrs:`data-arow="${c}"`,tile:oSvg(ORW_GLYPH[st]),
    body:`<p class="oone">${esc(ONE[c]||firstSent(C.w))}</p><div class="statrow orow" data-row="${c}">${zseg(c,says,st,C.n)}${st!=='ok'?znote(c):''}</div>`+omore('z:'+c,C.w,C.ref||'')+(c===buildSub?phBox(buildSel,c)+jpStrip(buildSel,c):'')})}
const secRow=()=>{const v=S.bSec||'line',st=v==='none'?'missing':'ok',T={line:'On the coil\'s secondary port',pan:'Clipped on the aux pan',none:'None (missing)'},C=COMP.float2||{w:''};
  return zrow({name:'Secondary safety switch',sum:T[v],st,open:buildSub==='float2',tog:'data-zrow="float2"',attrs:'data-arow="float2"',tile:oSvg(ORW_GLYPH[st]),
    body:(C.w?`<p class="oone">${esc(firstSent(C.w))}</p>`:'')+`<div class="statrow orow" data-row="float2"><span class="olab">Where it is</span><div class="chips oopt overt" data-key="bSec" style="--n:1"><button data-v="line">On the coil's secondary port</button><button data-v="pan">Clipped on the aux pan</button><button data-v="none">None (missing)</button></div></div>`+(C.w?omore('z:float2',C.w,C.ref||''):'')})};
