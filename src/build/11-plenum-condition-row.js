// a part's own condition (the furnace's, a duct's, the attic's): Good or Needs attention, and the note
/* (v155) the supply plenum's condition, at the top of its sheet and open the first time it's up: Good or Needs attention, what's wrong
   (tap any that apply), and with microbial growth, where it's growing and how much; the note; then the way to look inside it */
function plenCondRow(){const st=pstat('plenum')==='attn'?'attn':'ok',q=pqOf(),at=patOf(),amt=pamtOf(),n=noteOf('plenum'),k='cond:plenum',kk=xKind();if(_xOpen[kk]===undefined)_xOpen[kk]=k;const open=_xOpen[kk]===k;
  const nm=x=>(PQ.find(p=>p[0]===x)||[0,''])[1],gs=q.includes('growth')?['Microbial growth'+(at.length?': '+at.map(patSay).join(', '):'')+' ('+(PAMT.find(p=>p[0]===amt)||PAMT[1])[1].toLowerCase()+')']:[];
  const sum=st==='ok'?'Good':[...gs,...q.filter(x=>x!=='growth').map(nm)].join(' · ')||n||'Needs attention';
  const chips=(f,opts,on)=>`<div class="chips mini2 oq" data-pq="${f}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${on.includes(v)}">${esc(t)}</button>`).join('')}</div>`;
  let body=`<p class="oone">How it looks inside and out. Mark microbial growth and where it is, and the drawing opens the plenum up to show it.</p><div class="statrow orow" data-row="plenum">${zseg('plenum',[['ok','Good'],['attn','Needs attention']],st,'Supply plenum condition')}`
    +`<span class="olab">What’s wrong <i>· tap any that apply</i></span>${chips('q',PQ,q)}`;
  if(q.includes('growth'))body+=`<span class="olab">Where it’s growing <i>· tap any that apply</i></span>${chips('at',patList(),at)}<span class="olab">How much</span><div class="chips oopt pqamt" data-pq="amt" style="--n:3">${PAMT.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${amt===v}">${t}</button>`).join('')}</div>`;
  if(st==='attn')body+=znote('plenum','Anything else? The customer sees this.');
  return zrow({name:'Condition',sum,st,open,tog:`data-xtog="${k}"`,tile:oSvg(ORW_GLYPH[st]),cls:'xcond pcond',body:body+'</div>'+plookBtn()})}
