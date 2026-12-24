// ---- the rest, laid out after they're built: each group with a name becomes a row
const xTxt=b=>[...b.childNodes].filter(n=>n.nodeType===3||!/^(SMALL|I|SVG|svg)$/.test(n.nodeName)).map(n=>n.textContent).join('').replace(/\s+/g,' ').trim();
const xOn=c=>[...c.querySelectorAll('button[aria-pressed="true"]')].map(xTxt).filter(Boolean).join(' · ');
function xSum(g){
  // (v188) a unit's card: what's on it (model, serial, year)
  if(g.classList.contains('ucard'))return {t:[...g.querySelectorAll('input[data-ufld]')].map(i=>i.value.trim()).filter(Boolean).join(' · ')};
  // a duct's condition: what isn't the first (good) choice, or all good
  if(g.classList.contains('dcond')){const bad=[];g.querySelectorAll('.chips').forEach(c=>{const bs=[...c.querySelectorAll('button')],on=bs.find(b=>b.getAttribute('aria-pressed')==='true');if(on&&bs.indexOf(on)>0)bad.push(xTxt(on))});return {t:bad.length?bad.join(' · '):'All good',st:bad.length?'attn':'ok'}}
  if(g.classList.contains('dwye')){const l=g.querySelector(':scope>label').textContent,m=l.split(' · ');return {t:m[1]?m.slice(1).join(' · '):'None'}}
  const er=[...g.querySelectorAll('.effrow')];if(er.length)return {t:er.map(r=>(r.querySelector('.efflab')||{}).textContent+' '+(r.querySelector('.effpct')||{}).textContent).join(' · ')+' of what it can cool'};
  // collars: how many, what size
  const N=g.querySelector('.chips[data-key^="b"][data-key$="N"]'),Z=g.querySelector('.chips[data-key^="b"][data-key$="S"]');
  if(N&&Z&&/^b(Top|Near|Far|End)N$/.test(N.dataset.key)){const n=xOn(N),z=xOn(Z);return {t:!n||n==='0'?'None':`${n} × ${z}`}}
  const parts=[];g.querySelectorAll('.chips,.dstep,.ustep,select,input:not([type=file]),.ucard').forEach(el=>{
    if(el.matches('.ustep')){parts.push(((el.querySelector(':scope>span')||{}).textContent||'')+' '+((el.querySelector('b')||{}).textContent||''));return}
    if(el.closest('.ucard')&&!el.classList.contains('ucard'))return;
    if(el.classList.contains('ucard')){const v=[...el.querySelectorAll('input[data-ufld]')].map(i=>i.value.trim()).filter(Boolean);parts.push(v.join(' · '));return}
    if(el.matches('.chips')){if(el.closest('.dstep'))return;const v=xOn(el);parts.push(v&&el.dataset.key==='tons'&&/^[\d½]+$/.test(v)?v+' ton':v);return}
    if(el.matches('.dstep')){const l=(el.querySelector(':scope>span')||{}).textContent||'',v=(el.querySelector('b')||{}).textContent||'';parts.push((l&&!/^(Size|Length)$/.test(l)?l+' ':'')+v);return}
    if(el.matches('select')){const o=el.options[el.selectedIndex];parts.push(o&&o.value?o.textContent:'');return}
    if(el.matches('input')&&!el.matches('[data-note]'))parts.push(el.value.trim())});
  return {t:parts.filter(Boolean).join(' · ')}}
// a choice of one with few short choices is laid out as even buttons in a tray; with many, as chips
function xTray(c){if(c.matches('[data-attic-vent],.pic,.mini,.oopt,.oseg,[data-presets-f],[data-plenstock],[data-usample]'))return;const bs=[...c.querySelectorAll(':scope>button')],mx=Math.max(0,...bs.map(b=>xTxt(b).length));
  if(bs.length&&((bs.length<=4&&mx<=17)||(bs.length<=7&&mx<=4))){c.classList.add('oopt');c.style.setProperty('--n',bs.length)}}
function xRowify(){if(buildSel==='out'||buildSel==='opt'||SHOW)return;const set=$('bPanel').querySelector('.bset');if(!set)return;const sk=buildSel,kk=xKind();let last=null,i=0;
  for(const g of [...set.children]){
    // a note right after a row goes into it
    if(g.matches('p.note')&&last&&!g.querySelector('[data-opensys]')){const b=last.querySelector(':scope>.orb');
      if(b)b.appendChild(g);else if(g.textContent.length<110)last.appendChild(g);else{let f=last.querySelector(':scope>.xmoret');const mk='x:'+(last.dataset.xk||'');
        if(!f){const on=_oMore.has(mk);last.insertAdjacentHTML('beforeend',`<button type="button" class="omore xmore" data-xmore="${esc(mk)}" aria-expanded="${on}">${on?'Less':'More about it'}${oSvg('<path d="M6 8l4 4 4-4"/>','ochev')}</button><div class="xmoret"${on?'':' hidden'}></div>`);f=last.querySelector(':scope>.xmoret')}f.appendChild(g)}continue}
    if(g.classList.contains('orw')){last=g;continue}
    last=null;
    const uc=g.classList.contains('ucard');
    if(!uc&&(!g.classList.contains('group')||g.classList.contains('dair')||g.classList.contains('dsteps')||g.querySelector(':scope>.dview')))continue;
    const lab=uc?g.querySelector('.uch b'):g.querySelector(':scope>label');if(!lab)continue;if(!g.querySelector('button,input,select'))continue;
    const hint=lab.querySelector('.uhint'),full=[...lab.childNodes].filter(n=>!(n.classList&&n.classList.contains('uhint'))&&!(n.nodeName==='BUTTON')).map(n=>n.textContent).join('').replace(/\s+/g,' ').trim(),name=full.replace(/\s*·.*$/,''),
      hintTxt=((hint?hint.textContent:'')||(full.includes('·')?full.slice(full.indexOf('·')):'')).replace(/^\s*·\s*/,'').trim();
    const key=g.classList.contains('dcond')?'dcond':g.classList.contains('dwye')?'dwye':(()=>{const c=g.querySelector('[data-key],[data-cfg],[data-ukey],[data-attic],[data-attic-vent],[data-plenstock],[data-retat],[data-duct],[data-ufld],[data-dstep],[data-presets-f],[data-usample]');if(c)for(const a of c.attributes)if(a.name.startsWith('data-'))return a.name.slice(5)+':'+(a.value||'');return 'n:'+name})();
    const sel=g.dataset.agrp&&sk==='attic'&&VIEW==='attic'?g.dataset.agrp:g.dataset.row&&sk.startsWith('asm:')?g.dataset.row:'';
    const open=sel?buildSub===sel:_xOpen[kk]===key;
    g.querySelectorAll('.chips').forEach(xTray);
    // two or three short choices and nothing else: right on its line
    const cs=g.querySelectorAll('.chips');
    if(!uc&&cs.length===1&&cs[0].classList.contains('oopt')&&cs[0].children.length<=3&&!g.querySelector('input,select,.dstep,.group,.cta')&&[...cs[0].children].reduce((a,b)=>a+xTxt(b).length,0)<=18){
      const row=document.createElement('div');row.className='xinh';const t=document.createElement('span');t.className='ort';t.innerHTML=`<span class="orname">${esc(name)}</span>`+(hintTxt?`<span class="orsum">${esc(hintTxt)}</span>`:'');
      lab.remove();row.append(t,cs[0]);g.prepend(row);g.classList.add('orw','xrw','xin');g.dataset.xk=key;last=g;continue}
    const {t:sum,st}=xSum(g);
    const body=document.createElement('div');body.className='orb';body.id='xb'+(i++);if(!open)body.hidden=true;
    if(hintTxt&&!uc){const h=document.createElement('p');h.className='oone';h.textContent=hintTxt.replace(/^./,m=>m.toUpperCase());body.appendChild(h)}
    if(uc){lab.remove();body.appendChild(g.cloneNode(false));const card=body.firstChild;while(g.firstChild)card.appendChild(g.firstChild);card.classList.add('xcard')}
    else{lab.remove();while(g.firstChild)body.appendChild(g.firstChild)}
    const tog=document.createElement('button');tog.type='button';tog.className='ortog';tog.dataset.xtog=sel?'@'+sel:key;tog.setAttribute('aria-expanded',String(open));tog.setAttribute('aria-controls',body.id);
    tog.innerHTML=`<span class="ort"><span class="orname">${esc(name)}</span><span class="orsum${sum||hintTxt||uc?'':' xnone'}">${esc(sum||(uc?'Add the model and serial':hintTxt?hintTxt.replace(/^./,m=>m.toUpperCase()):'Not set'))}</span></span>`+oSvg('<path d="M6 8l4 4 4-4"/>','ochev');
    if(uc){const w=document.createElement('div');w.className='orw xrw xuc';g.replaceWith(w);w.append(tog,body);if(open)w.classList.add('open');last=w;continue}
    g.classList.add('orw','xrw','s-'+(st||'ok'));if(open)g.classList.add('open');g.append(tog,body);last=g}}
// after a sheet's drawn: a row just opened eases in; one opened by a tap is held where it was; one picked elsewhere comes into view
function xScrollTo(row,hold){const sh=$('bSheet'),s0=sh.getBoundingClientRect();if(hold!=null)sh.scrollTop+=(row.getBoundingClientRect().top-s0.top)-hold;
  const r=row.getBoundingClientRect(),top=r.top-s0.top-6;if(top<0&&hold==null){sh.scrollTop+=top;return}const over=r.bottom-(s0.bottom-10);if(over>0){const by=Math.max(0,Math.min(over,top));if(by>1){const sm=hold!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches;try{sh.scrollTo({top:sh.scrollTop+by,behavior:sm?'smooth':'auto'})}catch(e){sh.scrollTop+=by}}}}
function xAfter(){if(buildSel==='out'||SHOW||$('bSheet').hidden)return;const P=$('bPanel');
  const op=[...P.querySelectorAll('.xrw.open')].map(r=>(r.querySelector('.ortog')||{}).dataset);const ok=op.map(d=>d&&(d.xtog||d.zrow)).join('|');
  if(ok!==_xPrevOpen){P.querySelectorAll('.xrw.open').forEach(r=>{const d=r.querySelector('.ortog').dataset,k=d.xtog||d.zrow;if(!('|'+_xPrevOpen+'|').includes('|'+k+'|'))r.classList.add('justopen')})}_xPrevOpen=ok;
  if(_xAnchor){const a=_xAnchor;_xAnchor=null;_xScroll=buildSel+'|'+buildSub;const t=P.querySelector(a.q);if(t)xScrollTo(t.closest('.orw'),a.top);return}
  const k=buildSel+'|'+buildSub;if(k===_xScroll)return;_xScroll=k;if(!buildSub)return;const r=P.querySelector(`[data-arow="${buildSub}"],.orw[data-agrp="${buildSub}"],.orw[data-row="${buildSub}"]`);if(r)xScrollTo(r)}
$('bPanel').addEventListener('click',e=>{if(buildSel==='out')return;const sh=$('bSheet');
  const z=e.target.closest('[data-zrow]');if(z){const c=z.dataset.zrow,row=z.closest('.orw');_xAnchor={q:`[data-zrow="${c}"]`,top:row.getBoundingClientRect().top-sh.getBoundingClientRect().top};selectTarget(buildSel,buildSub===c?'':c);return}
  const xm=e.target.closest('[data-xmore]');if(xm){const k=xm.dataset.xmore,on=!_oMore.has(k);if(on)_oMore.add(k);else _oMore.delete(k);xm.setAttribute('aria-expanded',String(on));xm.firstChild.textContent=on?'Less':'More about it';const t=xm.nextElementSibling;if(t)t.hidden=!on;return}
  const x=e.target.closest('[data-xtog]');if(!x)return;const k=x.dataset.xtog,row=x.closest('.orw'),hold=row.getBoundingClientRect().top-sh.getBoundingClientRect().top;
  if(k[0]==='@'){const s=k.slice(1);_xAnchor={q:`[data-xtog="${k}"]`,top:hold};selectTarget(buildSel,buildSub===s?'':s);return}
  // in place: this one opens and the other settings close, held where it was, then the sheet glides to show it
  const on=_xOpen[xKind()]!==k;_xOpen[xKind()]=on?k:'';
  $('bPanel').querySelectorAll('.xrw.open').forEach(r=>{const t=r.querySelector('.ortog');if(r===row||!t||t.dataset.zrow||(t.dataset.xtog||'')[0]==='@')return;r.classList.remove('open','justopen');t.setAttribute('aria-expanded','false');const b=r.querySelector(':scope>.orb');if(b)b.hidden=true});
  row.classList.toggle('open',on);x.setAttribute('aria-expanded',String(on));const b=row.querySelector(':scope>.orb');if(b)b.hidden=!on;if(on){row.classList.remove('justopen');void row.offsetWidth;row.classList.add('justopen')}
  xScrollTo(row,hold)});
const showBtn=()=>`<button class="cta" id="bShowSel" type="button" style="margin:10px 0 0">Show this to the customer</button>`;
