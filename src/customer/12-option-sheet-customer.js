/* ---- the option sheet the customer sees ---- */
/* (v153) from the user: the option sheet made to look like today's: modern good / better / best sheets (and pricing tables) put each
   option side by side as its own card, the tier on it, the total big at the top, then a checklist of what's in it, with what a lower
   option leaves out still listed (muted, a dash for its check) on the same line across every card, so the customer sees at a glance what
   each step up adds; the one the tech recommends is marked, quietly (D.rec, set in Tech Mode: "Our pick"). Every line any option has is
   a row, in the order they first come (the lower tiers first); a line on twice in one option is two rows. The rows line up across a row
   of cards (the cards are a subgrid of the sheet's rows), and the cards wrap on a narrow screen and stack on a phone */
function optRowsAll(os){const rows=[],at=new Map(),cells=os.map(o=>{const seen={},m=new Map();for(const it of o.it){const b=it.k&&it.k!=='own'?it.k:'own:'+String(it.n||'').trim().toLowerCase(),c=seen[b]=(seen[b]||0)+1,k=b+'#'+c;
    m.set(k,it);if(!at.has(k)){at.set(k,rows.length);rows.push({k,n:it.n||'Line item'})}}return m});return {rows,cells}}
function wkGlance(){const el=$('bWk'),D=optData(),L=WK.L,who=callWho(),key=JSON.stringify(D)+'|'+(S.unitIx|0)+'|'+optSys()+'|'+who;if(WK.gk===key&&el.firstChild)return;WK.gk=key;
  const at=new Map();L.forEach((s,k)=>at.set(s.o.id+':'+s.it.id,k));const os=[];for(const [t] of OPT_T)for(const o of D.o)if(o.t===t&&o.it.length)os.push(o);
  const {rows,cells}=optRowsAll(os),R=rows.length+3,anyNo=cells.some(m=>m.size<rows.length);// (the last row: on a phone, what it leaves out in one line)
  const card=(o,j)=>{const m=cells[j],rec=D.rec===o.id,n=o.it.length;
    return `<article class="opcard ot-${o.t}${rec?' oprec':''}" style="grid-row:span ${R}" aria-label="${esc(OPT_TN[o.t]+': '+optName(o)+(rec?', our recommendation':''))}">`
      +`<div class="opct">${rec?`<span class="oprib">${OPSTAR}Our recommendation</span>`:''}<span class="opchip t-${o.t}">${OPT_TN[o.t]}</span></div>`
      +`<div class="opch"><h3>${esc(optName(o))}</h3><b>${money(optTotal(o))}</b><small>${n} item${n===1?'':'s'}</small>${o.byOn&&o.by?`<span class="opby">${OPCLOCK}Recommended before ${esc(o.by)}</span>`:''}</div>`
      +rows.map(r=>{const it=m.get(r.k);return it?`<button type="button" class="opit" data-wkgo="${at.get(o.id+':'+it.id)}"><i class="opck" aria-hidden="true">${OPCK}</i><span>${esc(it.n||'Line item')}</span>${D.lp&&it.p?`<em>${money(it.p)}</em>`:''}${WKIC.chev}</button>`
        :`<div class="opno"><i class="opck" aria-hidden="true">${OPNO}</i><span>${esc(r.n)}<span class="sr"> (not in this option)</span></span></div>`}).join('')
      +(m.size<rows.length?`<p class="opnot" aria-hidden="true"><b>Not in this option:</b> ${rows.filter(r=>!m.has(r.k)).map(r=>esc(r.n)).join(', ')}</p>`:'')+`</article>`};
  el.innerHTML=`<div class="wkin"><div class="wkhead"><div><p class="wkeye wksys">${esc(optSys())}</p><h2>Your options</h2><p class="wksub">What we recommend for your system. Tap any line to see where it goes and how it helps.</p>${who?`<p class="wkwho">${esc(who)}</p>`:''}</div></div>`
    +`<div class="opgrid" style="--n:${Math.min(os.length,4)}">${os.map(card).join('')}</div>`
    +`<div class="wkfoot">${anyNo?`<span class="opkey" aria-hidden="true"><i class="opck">${OPCK}</i>Included<i class="opck no">${OPNO}</i>Not in that option</span>`:''}<button type="button" class="wkexp" data-wk="end">See the whole system</button></div></div>`}
/* ---- a line on its own screen: its card beside the drawing (under it on a phone) ---- */
function optRows(it){const R=it.kind==='fix'?[['What we found',it.t1,'look',''],['What it means for you',it.t2,'warn','m'],['What we’ll do',it.t3,'fix','d']]:[['Where it goes',it.w,'pin',''],['What it does',it.t1,'bolt','b'],['How it helps your system',it.t2,'shield','d']];return R.filter(r=>r[1]&&r[1].trim())}
function wkCard(){const el=$('bWkCard'),L=WK.L,k=WK.i,s=L[k];if(!s)return;const o=s.o,it=s.it,D=optReal(),nx=s.ii+1<s.n?L[k+1]:null,sc=AppCore?AppCore.scenario:'',key=[k,JSON.stringify(it),optName(o),o.t,s.n,WK.fx?1:0,sc,D.lp,PH.ver,D.rec===o.id?1:0].join('|');if(el.dataset.k===key)return;const fresh=(el.dataset.k||'').split('|')[0]!==String(k);el.dataset.k=key;
  const rows=optRows(it),fx=(WK.fx||optCanFix(it))&&AppCore?`<div class="wkfx" role="group" aria-label="Show it now or with this done"><button type="button" data-wkfx="0" aria-pressed="${!WK.fx}">${it.kind==='fix'?'As found':'Now'}</button><button type="button" data-wkfx="1" aria-pressed="${WK.fx}">${it.kind==='fix'?'Fixed':'With it'}</button></div>`:'',
    see=(it.k==='a:hardstart'||it.sub==='ohs')&&optSelOK(it.sel,it.sub)?'hs':it.sel==='out'&&OCTL_P.includes(it.sub)&&optSelOK(it.sel,it.sub)?'ctl':it.sub==='osurge'?'surge':coilLine(it)&&optSelOK(it.sel,it.sub)?'coil':purLine(it)&&optSelOK(it.sel,it.sub)?'pur':it.sel==='plenum'&&it.kind==='fix'&&plookAvail()?'plook':'',first=k-s.ii;
  el.innerHTML=`<div class="wkct2"><button type="button" class="wkbk" data-wk="all">${WKIC.back}Your options</button><span class="wkpos"><span class="otier t-${o.t}">${OPT_TN[o.t]}</span>${D.rec===o.id?`<i class="wkrec" role="img" aria-label="Our recommendation">${OPSTAR}</i>`:''}<span class="wkon">${esc(optName(o))} · ${s.ii+1} of ${s.n}</span></span></div>`
    +`<div class="wkcb"><div class="wkt"><h2>${esc(it.n||'Line item')}</h2>${D.lp&&it.p?`<b class="wkpr">${money(it.p)}</b>`:''}</div>${it.kind==='fix'&&it.w?`<p class="wkwh">${WKIC.pin}${esc(it.w)}</p>`:''}${see==='surge'?surgeBtns():see==='hs'?hsBtns():see==='coil'?coilBtns():see==='pur'?purBtns():see==='plook'?plookBtn():''}`
    +(rows.length?`<div class="wkrows">${rows.map(r=>`<div class="wkrow"><span class="wkri ${r[3]}">${WKIC[r[2]]}</span><div><b>${r[0]}</b><p>${esc(r[1])}</p></div></div>`).join('')}</div>`:`<p class="wkwh">Your technician will go over this one with you.</p>`)+(it.sel==='out'&&it.sub==='ocap'?capReadHTML():'')+(it.sel==='out'?riskFor(it.sub,it):'')+phShow(it.sel,it.sub)
    +`${fx}${s.n>1&&s.n<=10?`<div class="wkdots" aria-label="Lines in this option">${o.it.map((g,j)=>`<button type="button" class="wkd${j===s.ii?' on':''}" data-wkgo="${first+j}" aria-label="${esc(g.n||'Line item')}"${j===s.ii?' aria-current="step"':''}></button>`).join('')}</div>`:''}</div>`
    +`<div class="wkcn">${see==='ctl'?`<button type="button" class="wksee" data-wk="why">${WKIC.play}See it work</button>`:''}<button type="button" class="wknx" data-wk="${nx?'next':'all'}">${nx?`<span>Next: ${esc(nx.it.n||'Line item')}</span>`:'<span class="wkbl">Back to your options</span><span class="wkbs">Your options</span>'}${WKIC.chev}</button></div>`;
  if(fresh){const b=el.querySelector('.wkcb');if(b)b.scrollTop=0}}
/* taps and keys */
function wkAct(e){const g=e.target.closest('[data-wkgo]');if(g){wkGo(+g.dataset.wkgo);return}const fx=e.target.closest('[data-wkfx]');if(fx){wkFix(fx.dataset.wkfx==='1');return}
  const b=e.target.closest('[data-wk]');if(!b)return;const a=b.dataset.wk;
  if(a==='end')wkEnd();else if(a==='all')wkGo(-1);else if(a==='next')wkGo(WK.i+1);
  else if(a==='why'){const s=WK.L[WK.i];if(!s||!(s.it.sel==='out'&&OCTL_P.includes(s.it.sub)))return;if(!octlOn())octlOpen(S.unitIx|0);if(octlOn()){if(OCTL)OCTL.whole=false;cdemoPlay()}}}
$('bWk').addEventListener('click',wkAct);$('bWkCard').addEventListener('click',wkAct);
window.addEventListener('resize',()=>{if(buildSel==='opt'&&!SHOW)optFit()});
$('bStage').addEventListener('scroll',e=>{const t=e.currentTarget;if(t.scrollTop||t.scrollLeft){t.scrollTop=0;t.scrollLeft=0}});// (v145) the stage itself never scrolls (focus in its sheet could nudge it where overflow:clip isn't known)
