/* the line under each label's fields: the year and age, and what the model says */
/* (v179) the model broken into its parts, from js/nomen.js. A part matched to a maker's chart is checked: plain, with a tick. One that only
   the draft covers is marked unverified and stays underlined, like any part nothing checked; a code a charted position doesn't list is
   flagged as a possible misread. Each chart the breakdown used opens at its page: in the app when the manual is kept on this iPad,
   else on the maker's or distributor's site. Nothing here changes what Use fills in */
const NOMLV={ok:'checked against the maker’s chart',dr:'unverified: from the draft, not a maker’s chart',nr:'between the standard sizes: the nearest one',bad:'possible misread',ml:'on the maker’s model list, not its chart',un:'not checked'};
function nomOf(md){try{return typeof NOM==='object'&&md?NOM.decode(md):null}catch(e){return null}}
function nomLibRow(id){const s=NOM.SRC[id];if(!s)return null;const i=MAN_LIB.findIndex(m=>m[0]===s[0]&&m[2]===s[1]&&m[3]===s[2]);if(i<0)return null;
  return {i,u:String(MAN_LIB[i][4]).replace(/^~(\d+):/,(x,n)=>MAN_LIB_P[+n]||''),p:s[3],d:s[0]+' '+s[1]+' '+s[2].replace(/^Service manual, /,'service manual ').replace(/^Installation, /,'installation ')}}
function nomHTML(d,o){o=o||{};if(!d)return '';const un=d.parts.filter(r=>r.lv!=='ok').length+(d.tail?1:0);
  const li=d.parts.map(r=>`<li class="nm-${r.lv}"><code${r.lv==='ok'?'':' class="lbvun"'}>${esc(r.s)}</code><span><b>${esc(r.n)}</b>${r.m?': '+esc(r.m):''}${r.lv==='ok'?'':` <em>${r.lv==='dr'?'unverified':r.lv==='bad'?'possible misread':r.lv==='nr'?'nearest size':r.lv==='ml'?'on the model list':'not checked'}</em>`}</span></li>`).join('')
    +(d.tail?`<li class="nm-un"><code class="lbvun">${esc(d.tail)}</code><span><b>The rest</b> <em>not covered</em></span></li>`:'');
  const src=d.src.map(x=>{const r=nomLibRow(x.id);return r?`<button type="button" class="nmsrc" data-nomsrc="${esc(x.id)}">${esc(r.d)} · p. ${r.p}</button>`:''}).join('');
  return `<div class="nom"><p class="nmh"><b>${esc(d.t)}</b> · ${d.lvl==='confirmed'?'every part checked against the maker’s chart':d.lvl==='partly'?'part of it checked against the maker’s chart':'no part checked against a maker’s chart'}</p><ol class="nmp">${li}</ol>`
    +(src?`<p class="nmsrcs">From ${src}</p>`:'')+(o.short?'':'')+`</div>`}
async function nomSrcOpen(id){const r=nomLibRow(id);if(!r)return;let have=null;try{have=lmBySrc(r.u)}catch(e){}
  if(have&&have.id){if(LB.mode)lblClose();location.hash='#equipment';setTimeout(()=>openManual('L:'+have.id,{page:r.p}),60);return}
  window.open(r.u+'#page='+r.p,'_blank','noopener')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-nomsrc]');if(b){e.preventDefault();nomSrcOpen(b.dataset.nomsrc)}});
/* (v179) the families scanned on this device, with how much of each is checked: later sessions confirm the ones used most first.
   localStorage runout-nomseen: {family: {b brand, l level, n times, t last day, m last model}} */
const NOMSEEN='runout-nomseen';
function nomSeen(){try{const o=JSON.parse(localStorage.getItem(NOMSEEN)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return {}}}
function nomRecord(md){const q=String(md||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(q.length<5)return;const d=nomOf(q),kn=(()=>{try{return RCLabel.know(q)}catch(e){return null}})();
  const fam=d?d.fam:q.slice(0,Math.min(q.length,Math.max(5,modelSpan(q)||0,6))),o=nomSeen(),k=(d?d.b:(kn&&kn.brand)||'')+'|'+fam,r=o[k]||{n:0};
  o[k]={b:d?d.b:(kn&&kn.brand)||'',f:fam,l:d?d.lvl:'undecoded',n:(r.n||0)+1,t:new Date().toISOString().slice(0,10),m:q};
  const ks=Object.keys(o);if(ks.length>300)ks.sort((a,b)=>(o[a].t<o[b].t?-1:1)).slice(0,ks.length-300).forEach(x=>delete o[x]);
  try{localStorage.setItem(NOMSEEN,JSON.stringify(o))}catch(e){}nomSeenPaint()}
function nomSeenPaint(){const el=$('nomSeen');if(!el)return;const o=nomSeen(),L=Object.values(o).sort((a,b)=>b.n-a.n||(a.t<b.t?1:-1));
  const LV={confirmed:'Confirmed',partly:'Partly confirmed',unverified:'Unverified',undecoded:'Not decoded'};
  el.innerHTML=L.length?`<table class="nmseen"><thead><tr><th>Family</th><th>Brand</th><th>Level</th><th>Scans</th><th>Last</th></tr></thead><tbody>${L.map(r=>`<tr><td><code>${esc(r.f)}</code></td><td>${esc(r.b?brandName(r.b):'')}</td><td class="nmseen-${esc(r.l)}">${LV[r.l]||esc(r.l)}</td><td>${r.n}</td><td>${esc(r.t)}</td></tr>`).join('')}</tbody></table>`
    :'<p class="note">No labels scanned on this device yet. Each model you scan is listed here by family, with how much of its breakdown is checked against a maker’s chart.</p>'}
nomSeenPaint();
function uinfoTxt(w){const md=S['uModel'+w]||'',sr=S['uSerial'+w]||'',y=S['uYear'+w]||0,o=md?modelInfo(md,w):null,sd=sr?serialDate(brandFor(w),sr):null,p=[];
  if(y)p.push(`<b>Made ${y}</b> · ${ageTxt(y)}${sd&&sd.y===y?' (from the serial)':''}${w==='O'&&y<2010?' · built before 2010: check for R-22':''}`);
  else if(sr&&!sd)p.push(brandFor(w)?(famOf(brandFor(w))&&!['york','icp'].includes(famOf(brandFor(w)))?'Couldn\'t read a year from that serial: type the year, or the age.':'The serial doesn\'t give the year for this brand: type the year, or the age.'):'Pick the brand and the serial gives the year.');
  if(o)p.push(esc(o.txt));else if(md)p.push('Model not recognized: set what it is and its size below.');
  if(!p.length)p.push(lblOn()?'Read the label with a photo, or type the model and serial.':'Type the model and serial off the label: the year comes from the serial.');
  return p.join('<br>')}
