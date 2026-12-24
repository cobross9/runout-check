/* ---- tagging: the systems (only with more than one), then the parts: the ones tagged lately first, then the rest in the order of the
   Point out list; eight at first, More… for all of them ---- */
function jpPartsNow(){const L=[],add=(sel,sub,n)=>L.push({sel,sub,n:String(n||'')});
  partList().forEach(p=>add(p,'',selName(p,'')));ASM_ORDER.forEach(a=>asmComps(a).forEach(c=>add('asm:'+a,c,COMP[c].n)));
  ductPieces().forEach(t=>add('run:'+t.id,'','Duct '+t.n+' · '+t.size+'"'));
  add('attic','','The whole attic');add('attic','ins','Insulation');add('attic','vent','Ventilation');add('attic','roof',roofName());if(tightAtt())add('attic','tight','Ducts in a tight attic');
  outComps().forEach(c=>add('out',c,COMP[c].n));return L.filter(x=>x.n)}
/* another system's parts: its own copy loaded for a moment, then the one on screen put back as it was */
function jpParts(u){const ix=(S.units||[]).findIndex((x,i)=>(i===S.unitIx?S.bUid:x&&x.bUid)===u);if(ix<0||ix===S.unitIx)return jpPartsNow();
  const keep={};UNITKEYS.forEach(k=>{keep[k]=S[k]});try{unitLoad(S.units[ix]);return jpPartsNow()}catch(e){return []}finally{UNITKEYS.forEach(k=>{S[k]=keep[k]})}}
const jpRecent=()=>{try{const a=JSON.parse(localStorage.getItem(JP_RT)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,8):[]}catch(e){return []}};
function jpRecentAdd(k){const a=[k,...jpRecent().filter(x=>x!==k)].slice(0,8);try{localStorage.setItem(JP_RT,JSON.stringify(a))}catch(e){}}
function jpOrder(L){const R=jpRecent(),key=x=>x.sel+'|'+x.sub,first=R.map(k=>L.find(x=>key(x)===k)).filter(Boolean);return first.concat(L.filter(x=>!R.includes(key(x))))}
const jpSysName=u=>{const i=(S.units||[]).findIndex((x,j)=>(j===S.unitIx?S.bUid:x&&x.bUid)===u);return i<0?'Another system':unitName(i)};
/* the chips: sys (the system picked), cur (the photo's tag now), more (all of them). data-jpt: u:<uid> | p:<n> | more | skip */
function jpChips(sys,cur,more,skip){const U=S.units||[],multi=U.length>1,L=jpOrder(jpParts(sys)),show=more?L:L.slice(0,8);JP.tl=L;
  let h=multi?`<div class="jpchips" role="group" aria-label="Which system">${U.map((x,i)=>{const id=i===S.unitIx?S.bUid:x.bUid;return `<button type="button" data-jpt="u:${esc(id)}" aria-pressed="${id===sys}">${esc(unitName(i))}</button>`}).join('')}</div>`:'';
  h+=`<div class="jpchips" role="group" aria-label="Which part">${show.map(x=>`<button type="button" data-jpt="p:${L.indexOf(x)}" aria-pressed="${!!cur&&cur.u===sys&&cur.sel===x.sel&&cur.sub===x.sub}">${esc(x.n)}</button>`).join('')}`
    +(!more&&L.length>show.length?`<button type="button" data-jpt="more">More…</button>`:'')+(skip?`<button type="button" class="skip" data-jpt="skip">Skip</button>`:'')+`</div>`;return h}
function jpTagPaint(){if(LB.mode!=='live')return;const el=$('lblView').querySelector('[data-jptag]');if(!el)return;const T=JP.tag,r=T&&JP.L.find(x=>x.id===T.id);
  if(!T||!r||!LB.pm){el.hidden=true;el.innerHTML='';return}
  el.innerHTML=`<p>Tag it? <span>optional · one tap</span></p>`+jpChips(T.u,r.sel?r:null,JP.more,true);el.hidden=false}
async function jpSetTag(id,u,x){const r=JP.L.find(q=>q.id===id);if(!r)return false;const o={...r,u,sel:x.sel,sub:x.sub,tn:x.n};
  try{await jpTx(['p'],'readwrite',s=>{s.p.put(o)})}catch(e){return false}Object.assign(r,{u,sel:x.sel,sub:x.sub,tn:x.n});jpRecentAdd(x.sel+'|'+x.sub);return true}
function jpTagTap(a,T,after){if(a==='more'){JP.more=true;after();return}if(a==='skip'){JP.tag=null;after();return}
  if(a.startsWith('u:')){T.u=a.slice(2);after();return}
  if(a.startsWith('p:')){const x=(JP.tl||[])[+a.slice(2)];if(!x)return;jpSetTag(T.id,T.u,x).then(ok=>{if(LB.mode==='live'&&JP.tag===T){JP.tag=null;JP.cmsg=ok?'':'The tag couldn’t be saved. Try again.';jpCamUi();if(ok){const c=$('lblView').querySelector('[data-jpcnt]');if(c)c.textContent='Tagged: '+(S.units.length>1?jpSysName(T.u)+' · ':'')+x.n}}after();render()})}}
$('lblView').addEventListener('click',e=>{const b=e.target.closest('[data-jpt]');if(!b||LB.mode!=='live')return;e.stopPropagation();const T=JP.tag;if(!T)return;jpTagTap(b.dataset.jpt,T,jpTagPaint)});
