/* ---- Tech Mode: the sheet the tech builds ---- */
const OPT_WL={fix:[['w','Where it is'],['t1','What we found'],['t2','What it means for you'],['t3','What we’ll do']],add:[['w','Where it goes'],['t1','What it does'],['t2','How it helps your system']]};
function optPanel(){const D=optData(),O=D.o,tier=OPT_UI.tier,N=optNotes(),multi=(S.units||[]).length>1,n=O.reduce((a,o)=>a+o.it.length,0);
  if(OPT_UI.open&&!O.some(o=>o.id===OPT_UI.open&&o.t===tier))OPT_UI.open='';if(!OPT_UI.open){const f=O.find(o=>o.t===tier);if(f)OPT_UI.open=f.id}
  const on=new Map();O.forEach(o=>o.it.forEach(it=>{if(it.k.startsWith('f:')){const a=on.get(it.k)||[];if(!a.includes(optName(o)))a.push(optName(o));on.set(it.k,a)}}));
  let h=`<h3>Option sheet${multi?' · '+esc(unitName(S.unitIx)):''}</h3><p class="note">What you recommend, for the customer to choose from. Your notes stay yours: only what you put here shows in Client Presentation View.</p>`;
  h+=`<button type="button" class="oshow" data-opshow${n?'':' disabled'}>Show the customer${WKIC.chev}</button>${n?'':'<p class="note">Add a line item to an option first.</p>'}`;
  h+=`<section class="opsec"><div class="oplab"><span>Your notes from this visit</span><small>Only you see these</small></div>`;
  h+=N.length?`<div class="onotes">${N.map((q,j)=>{const k='f:'+q.x.sel+'|'+(q.x.sub||''),u=on.get(k);return `<div class="onote u-${q.f.urg}"><i aria-hidden="true"></i><div><b>${esc(q.f.nm)}</b><span>${esc(optTech(q.x))}${u?` · <em>on ${esc(u.join(', '))}</em>`:''}</span></div><button type="button" class="oadd" data-opaddf="${j}" aria-label="Put ${esc(q.f.nm)} on an option">+ Option</button></div>`}).join('')}</div>`
    :`<p class="note">Nothing marked yet. Mark parts on the drawing as you go; they show up here, ready to put on an option.</p>`;
  h+=`</section><section class="opsec"><div class="oplab"><span>Options</span></div><div class="chips otabs" data-optabs role="group" aria-label="Tier">${OPT_T.map(([k,t])=>`<button type="button" data-optier="${k}" aria-pressed="${k===tier}">${t} · ${O.filter(o=>o.t===k).length}</button>`).join('')}</div>`;
  for(const o of O.filter(o=>o.t===tier)){
    if(o.id!==OPT_UI.open){h+=`<button type="button" class="oprow" data-opopen="${o.id}"><span>${esc(optName(o))}${D.rec===o.id?`<i class="orecs" aria-label="our pick">${OPSTAR}</i>`:''}</span><span>${o.it.length} item${o.it.length===1?'':'s'} · <b>${money(optTotal(o))}</b></span></button>`;continue}
    h+=`<div class="ocard" data-oid="${o.id}"><div class="ocardh"><input class="note-in oname" data-opname="${o.id}" value="${esc(o.n)}" placeholder="${esc(optDefName(o))}" maxlength="60" aria-label="Option name" autocomplete="off"><span class="otier t-${o.t}">${OPT_TN[o.t]}</span></div>`;
    if(!o.it.length)h+=`<p class="note">No line items yet: add one below, or tap + Option on one of your notes.</p>`;
    for(const it of o.it){const ref=o.id+':'+it.id,wo=OPT_UI.words===ref,pn=optPartName(it);
      h+=`<div class="oitem"><div class="oirow"><textarea class="note-in oiname" data-opiname="${ref}" rows="1" placeholder="Line item" maxlength="80" aria-label="Line item" autocomplete="off">${esc(it.n)}</textarea>`
        +`<label class="oprice"><span aria-hidden="true">$</span><input data-opprice="${ref}" value="${it.p?String(it.p):''}" placeholder="0" inputmode="decimal" autocomplete="off" aria-label="Price for ${esc(it.n||'this line item')}"></label>`
        +`<button type="button" class="oix" data-opidel="${ref}" aria-label="Remove ${esc(it.n||'this line item')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`
        +`<div class="oimeta"><button type="button" class="owords" data-opwords="${ref}" aria-expanded="${wo}">${wo?'Done with the words':'What the customer reads'}</button>${pn?`<span>Shows ${esc(pn)}</span>`:''}</div>`;
      if(wo)h+=`<div class="owed">${OPT_WL[it.kind].map(([f,l])=>`<label>${l}<textarea data-optext="${ref}:${f}" rows="${f==='w'?2:3}" maxlength="700">${esc(it[f])}</textarea></label>`).join('')}</div>`;
      h+=`</div>`}
    if(OPT_UI.pick===o.id){h+=`<div class="opick" role="group" aria-label="Add a line item"><div class="opickh"><b>Add a line item</b><button type="button" class="oix" data-oppick="" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`;
      if(N.length)h+=`<span class="opl">From your notes</span>${N.map((q,j)=>`<button type="button" class="opi" data-opf="${j}"><b>${esc(optFixName(q.x,q.f))}</b><span>${esc(q.f.nm)} · ${esc(optTech(q.x))}</span></button>`).join('')}`;
      h+=`<span class="opl">Add-ons and replacements</span>${OPT_ADD.map(a=>`<button type="button" class="opi" data-opa="${a.k}"><b>${esc(a.n)}</b></button>`).join('')}<span class="opl">Anything else</span><button type="button" class="opi" data-opc><b>Your own line item</b><span>A name, your price, your words</span></button></div>`}
    else h+=`<button type="button" class="oaddi" data-oppick="${o.id}">+ Add a line item</button>`;
    h+=`<div class="ototal"><span>Total</span><b data-optotal="${o.id}">${money(optTotal(o))}</b></div>`;
    if(o.t!=='prem'&&o.it.length)h+=`<button type="button" class="onext" data-opnext="${o.id}">${o.t==='eco'?'Build a mid-range option from this':'Build a premium option from this'}${WKIC.chev}</button>`;
    h+=`<button type="button" class="orec" data-oprec="${o.id}" aria-pressed="${D.rec===o.id}">${OPSTAR}<span>${D.rec===o.id?'Our pick: marked for the customer':'Mark as our pick'}</span></button>`;// (v153)
    h+=`<div class="oby"><button type="button" class="orec" data-opby="${o.id}" aria-pressed="${!!o.byOn}">${OPCLOCK}<span>Recommended before</span></button>`+(o.byOn?`<input class="note-in obyin" data-opbyt="${o.id}" value="${esc(o.by)}" placeholder="Month and year" maxlength="30" autocapitalize="words" enterkeyhint="done" aria-label="Recommended before: month and year">`:'')+`</div>`
      +(o.byOn&&!o.by?`<p class="note obynote">Type a month and year. Until then nothing shows on the sheet.</p>`:'');// (v199)
    h+=`<div class="oact"><label class="omove">Tier <select data-opmove="${o.id}" aria-label="Move this option to another tier">${OPT_T.map(([k,t])=>`<option value="${k}"${k===o.t?' selected':''}>${t}</option>`).join('')}</select></label>`
      +`<button type="button" class="ubtn${OPT_UI.del===o.id?' arm':''}" data-opdel="${o.id}">${OPT_UI.del===o.id?'Tap again to remove it':'Remove this option'}</button></div></div>`}
  {const B=optBases(tier),an=tier==='eco'?'an economy':tier==='mid'?'a mid-range':'a premium';
    if(OPT_UI.from===tier&&B.length)h+=`<div class="opick ofrom" role="group" aria-label="Start the new option from"><div class="opickh"><b>Start ${an} option from</b><button type="button" class="oix" data-opfromx aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`
      +B.map(o=>`<button type="button" class="opi" data-opfrom="${o.id}"><b>${esc(optName(o))}</b><span>${OPT_TN[o.t]} · ${o.it.length} line${o.it.length===1?'':'s'} · ${money(optTotal(o))}: its lines copied in, ready to add to</span></button>`).join('')
      +`<button type="button" class="opi" data-opfrom=""><b>Start empty</b><span>Pick every line yourself</span></button></div></section>`;
    else h+=`<button type="button" class="onew" data-opnew>+ Add ${an} option</button></section>`}
  h+=`<section class="opsec"><label class="otg"><input type="checkbox" data-oplp${D.lp?' checked':''}> Show each line’s price to the customer</label><p class="note">Off: the customer sees each option’s total only.</p></section>`;
  return h}
/* (v147) from the user: an option built up from another, so the lines already picked aren't picked again: the options a new one can start
   from (any with lines, in a lower tier or its own; the tier just under it first), and the copy (its own lines, new ids) */
function optBases(t){const D=optData(),ix=k=>OPT_T.findIndex(q=>q[0]===k),ti=ix(t);if(t==='eco')return [];
  return D.o.filter(o=>o.it.length&&ix(o.t)<=ti).sort((a,b)=>{const ra=ix(a.t)===ti?99:ti-ix(a.t),rb=ix(b.t)===ti?99:ti-ix(b.t);return ra-rb||D.o.indexOf(a)-D.o.indexOf(b)})}
function optCopyTo(src,t){const D=optData(),o={id:optId(),t,n:'',it:src?src.it.map(it=>({...it,id:optId()})):[]};optDo('Add an option',()=>D.o.push(o));
  OPT_UI.tier=t;OPT_UI.open=o.id;OPT_UI.pick=o.id;OPT_UI.from='';OPT_UI.words='';OPT_UI.del='';tick();optRepaint();
  if(src)toast(`${optName(o)} starts with ${optName(src)}’s ${src.it.length} line${src.it.length===1?'':'s'}: add what’s more`);return o}
/* the sheet drawn again in place (the drawing doesn't change), the place in it kept; and the top bar's count */
// a line's name box as tall as its name (it wraps rather than running off the end)
function optFit(t){const L=t?[t]:$('bPanel').querySelectorAll('textarea.oiname');for(const e of L){e.style.height='auto';if(e.scrollHeight)e.style.height=e.scrollHeight+2+'px'}}
function optRepaint(){const p=$('bPanel'),sh=$('bSheet');if(buildSel!=='opt'||SHOW||!p)return;const y=sh.scrollTop;p.innerHTML=`<div class="bset">${optPanel()}</div>`;optFit();sh.scrollTop=y;optChip();
  if(OPT_UI.focus){const f=p.querySelector(OPT_UI.focus);OPT_UI.focus='';if(f){f.focus({preventScroll:true});const r=f.getBoundingClientRect(),s=sh.getBoundingClientRect();if(r.bottom>s.bottom-12||r.top<s.top+12)sh.scrollTop+=Math.round(r.top+r.height/2-(s.top+s.height/2))}}}// (only the sheet scrolls: scrollIntoView would scroll the stage under it too)
function optChip(){const b=$('bOptB');if(!b)return;const n=optData().o.length,c=$('bOptC');b.setAttribute('aria-expanded',String(buildSel==='opt'&&!SHOW));if(c){c.textContent=n?String(n):'';c.hidden=!n}}
let _optT=0;const optSave=now=>{clearTimeout(_optT);if(now)save();else _optT=setTimeout(save,450)};
// a step of its own in the history (a line added or removed, an option made, moved or removed), never run together with the typing around it
function optDo(label,fn){clearTimeout(_optT);if(AppCore&&AppCore.named)AppCore.named(label,fn);else{fn();save()}}
const optFind=ref=>{const [oid,iid]=String(ref).split(':'),o=optData().o.find(q=>q.id===oid);return {o,it:o&&iid?o.it.find(q=>q.id===iid):null}};
/* a line item onto the open option of this tier (a new option when there's none), its price box ready for the price */
function optPut(it,oid){if(!it)return;const D=optData();let o=oid?D.o.find(q=>q.id===oid):D.o.find(q=>q.id===OPT_UI.open&&q.t===OPT_UI.tier);
  optDo('Add a line item',()=>{if(!o){o={id:optId(),t:OPT_UI.tier,n:'',it:[]};D.o.push(o)}o.it.push(it)});OPT_UI.tier=o.t;OPT_UI.open=o.id;OPT_UI.pick='';OPT_UI.del='';OPT_UI.focus=it.n?`[data-opprice="${o.id}:${it.id}"]`:`[data-opiname="${o.id}:${it.id}"]`;
  tick();optRepaint();toast(`Added to ${optName(o)}`)}
$('bPanel').addEventListener('click',e=>{if(buildSel!=='opt'||SHOW)return;const t=e.target,c=s=>t.closest(s),D=optData();let b;
  if(c('[data-opshow]')){setShow(true);return}
  if(b=c('[data-optier]')){OPT_UI.tier=b.dataset.optier;OPT_UI.open='';OPT_UI.pick='';OPT_UI.words='';OPT_UI.del='';OPT_UI.from='';tick();optRepaint();return}
  if(c('[data-opfromx]')){OPT_UI.from='';tick();optRepaint();return}
  if(b=c('[data-opfrom]')){const id=b.dataset.opfrom;optCopyTo(id?D.o.find(q=>q.id===id):null,OPT_UI.tier);return}
  if(b=c('[data-opnext]')){const src=D.o.find(q=>q.id===b.dataset.opnext);if(src&&src.t!=='prem')optCopyTo(src,src.t==='eco'?'mid':'prem');return}
  if(b=c('[data-opopen]')){OPT_UI.open=b.dataset.opopen;OPT_UI.pick='';OPT_UI.words='';OPT_UI.del='';tick();optRepaint();return}
  if(c('[data-opnew]')){if(optBases(OPT_UI.tier).length){OPT_UI.from=OPT_UI.tier;OPT_UI.pick='';OPT_UI.del='';tick();optRepaint();return}const o={id:optId(),t:OPT_UI.tier,n:'',it:[]};optDo('Add an option',()=>D.o.push(o));OPT_UI.open=o.id;OPT_UI.pick=o.id;OPT_UI.words='';OPT_UI.del='';tick();optRepaint();return}
  if(b=c('[data-opaddf]')){const q=optNotes()[+b.dataset.opaddf];if(q)optPut(optFromNote(q.x));return}
  if(b=c('[data-oppick]')){OPT_UI.pick=OPT_UI.pick===b.dataset.oppick?'':b.dataset.oppick;OPT_UI.del='';tick();optRepaint();return}
  if(b=c('[data-opf]')){const q=optNotes()[+b.dataset.opf];if(q)optPut(optFromNote(q.x),OPT_UI.pick);return}
  if(b=c('[data-opa]')){optPut(optFromList(b.dataset.opa),OPT_UI.pick);return}
  if(c('[data-opc]')){optPut(optOwn(),OPT_UI.pick);return}
  if(b=c('[data-opidel]')){const {o,it}=optFind(b.dataset.opidel);if(o&&it){optDo('Remove a line item',()=>{o.it=o.it.filter(q=>q!==it)});if(OPT_UI.words===b.dataset.opidel)OPT_UI.words='';tick();optRepaint()}return}
  if(b=c('[data-opwords]')){OPT_UI.words=OPT_UI.words===b.dataset.opwords?'':b.dataset.opwords;tick();optRepaint();return}
  if(b=c('[data-opby]')){const {o}=optFind(b.dataset.opby);if(o){const on=!o.byOn;optDo(on?'Recommended before':'Take off recommended before',()=>{o.byOn=on?1:0});tick();optRepaint();if(on){const i=$('bPanel').querySelector(`[data-opbyt="${o.id}"]`);if(i&&!o.by)try{i.focus({preventScroll:true})}catch(e){}}}return}// (v199)
  if(b=c('[data-oprec]')){const id=b.dataset.oprec,on=D.rec!==id;optDo(on?'Mark our pick':'Unmark our pick',()=>{optData().rec=on?id:''});tick();optRepaint();return}// (v153)
  if(b=c('[data-opdel]')){const id=b.dataset.opdel;if(OPT_UI.del!==id){OPT_UI.del=id;optRepaint();clearTimeout(optPanel._t);optPanel._t=setTimeout(()=>{if(OPT_UI.del===id){OPT_UI.del='';optRepaint()}},4000);return}
    optDo('Remove an option',()=>{D.o=D.o.filter(q=>q.id!==id)});OPT_UI.del='';OPT_UI.open='';OPT_UI.pick='';tick();optRepaint();return}});
$('bPanel').addEventListener('input',e=>{if(buildSel!=='opt'||SHOW)return;const t=e.target,d=t.dataset||{};let r;
  if(d.opname){const {o}=optFind(d.opname);if(o){o.n=t.value.replace(/[<>]/g,'').slice(0,60);optSave()}return}
  if(d.opbyt){const {o}=optFind(d.opbyt);if(o){o.by=t.value.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trimStart().slice(0,30);optSave()}return}// (v199)
  if(d.opiname){r=optFind(d.opiname);if(r.it){if(/\n/.test(t.value))t.value=t.value.replace(/\s*\n\s*/g,' ');r.it.n=t.value.replace(/[<>]/g,'').slice(0,80);optFit(t);optSave()}return}
  if(d.opprice){r=optFind(d.opprice);if(r.it){r.it.p=optNum(t.value);const tot=$('bPanel').querySelector(`[data-optotal="${r.o.id}"]`);if(tot)tot.textContent=money(optTotal(r.o));optSave()}return}
  if(d.optext){const [oid,iid,f]=d.optext.split(':');r=optFind(oid+':'+iid);if(r.it&&OPT_WL[r.it.kind].some(q=>q[0]===f)){r.it[f]=t.value.replace(/[<>]/g,'').slice(0,700);optSave()}return}});
$('bPanel').addEventListener('change',e=>{if(buildSel!=='opt'||SHOW)return;const t=e.target,d=t.dataset||{};
  if(d.opmove){const {o}=optFind(d.opmove);if(o&&OPT_TN[t.value]&&o.t!==t.value){optDo('Move an option',()=>{o.t=t.value});OPT_UI.tier=o.t;OPT_UI.open=o.id;tick();optRepaint()}return}
  if('oplp' in d){const v=t.checked?1:0;optDo(v?'Show line prices':'Hide line prices',()=>{optData().lp=v});return}
  if(d.opprice){const r=optFind(d.opprice);if(r.it)t.value=r.it.p?String(r.it.p):''}
  if(d.opbyt){optSave(true);optRepaint();return}if(d.opname||d.opiname||d.opprice||d.optext)optSave(true)});
$('bPanel').addEventListener('keydown',e=>{if(buildSel!=='opt'||e.key!=='Enter')return;const t=e.target;if(t.matches&&t.matches('input[data-opname],textarea[data-opiname],input[data-opprice],input[data-opbyt]')){e.preventDefault();t.blur()}});
