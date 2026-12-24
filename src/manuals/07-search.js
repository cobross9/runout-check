/* ---- search ---- */
const MS={q:'',scope:'this',hits:[],cur:-1,terms:[],req:0,t:0,scrollTo:false,mark:0};
const lmNorm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const lmRx=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'[\\s\\-\u2010-\u2013]+');
function lmTermsMine(){try{const a=JSON.parse(localStorage.getItem('runout-terms')||'[]');return Array.isArray(a)?a.map(g=>Array.isArray(g)?g.map(lmNorm).filter(Boolean):[]).filter(g=>g.length>1):[]}catch(e){return []}}
function lmTerms(n){const out=new Set([n]);[...LM_TERMS,...lmTermsMine()].forEach(g=>{if(g.includes(n))g.forEach(t=>out.add(t))});return [...out].sort((a,b)=>b.length-a.length)}
// every place one of the terms starts a word (a number may run straight into a letter: 400CFM); the longest term wins where two start
// together. A term of three letters or fewer has to be the whole word (SH finds SH, not should); a longer one may start a longer word
function lmFind(s,terms){const out=[];if(!terms.length)return out;const rx=new RegExp(terms.map(lmRx).join('|'),'gi');let m;
  while((m=rx.exec(s))){const i=m.index,j=i+m[0].length,pc=s[i-1]||' ',c0=m[0][0];
    const okS=/[a-z]/i.test(c0)?!/[a-z]/i.test(pc):!/[a-z0-9]/i.test(pc),okE=m[0].length>3||!/[a-z]/i.test(s[j]||' ');
    if(okS&&okE)out.push([i,j]);else rx.lastIndex=i+1;
    if(!m[0].length)rx.lastIndex++}
  return out}
async function lmPages(id){if(LM.cache[id])return LM.cache[id];
  const rows=await lmTx(['pages'],'readonly',s=>s('pages').getAll(lmRange(id)));
  return LM.cache[id]=(rows||[]).map(r=>({p:r.p,s:r.s||'',ocr:!!r.ocr,words:r.words||null}))}
const lmTitle=id=>{const m=lmGet(id);return m?m.title:'Manual'};
const msOpenId=()=>PDF.manual&&PDF.manual.startsWith('L:')?PDF.manual.slice(2):null;
async function msRun(keep){const n=lmNorm($('msQ').value);MS.q=n;const my=++MS.req;const was=keep&&MS.hits[MS.cur];
  if(n.length<2){MS.hits=[];MS.cur=-1;MS.terms=[];msPaint();msRemark();return}
  const terms=lmTerms(n),cur=msOpenId();
  const ids=MS.scope==='all'?[cur,...LM.list.map(m=>m.id).filter(x=>x!==cur)].filter(Boolean):(cur?[cur]:[]);
  const hits=[];
  for(const id of ids){const pages=await lmPages(id);if(my!==MS.req)return;pages.forEach(pg=>lmFind(pg.s,terms).forEach((r,k)=>hits.push({id,p:pg.p,k,a:r[0],b:r[1],pg})))}
  if(my!==MS.req)return;MS.terms=terms;MS.hits=hits;MS.cur=was?hits.findIndex(h=>h.id===was.id&&h.p===was.p&&h.a===was.a):-1;msPaint(!!was);if(!was)msRemark()}
function msSnip(x){const s=x.pg.s,a=Math.max(0,x.a-46),b=Math.min(s.length,x.b+64),cl=t=>esc(t.replace(/\s+/g,' ').replace(/(\s?[.·_-]){4,}\s?/g,' … '));// (a contents page's dot leaders shown short)
  return (a>0?'…':'')+cl(s.slice(a,x.a))+'<mark>'+cl(s.slice(x.a,x.b))+'</mark>'+cl(s.slice(x.b,b))+(b<s.length?'…':'')}
function msNotePaint(){const H=MS.hits,n=MS.q;if(n.length<2){$('msNote').textContent='';return}
  const pages=new Set(H.map(h=>h.id+':'+h.p)).size,extra=MS.terms.filter(t=>t!==n);
  const reading=(MS.scope==='all'?LM.list:LM.list.filter(m=>m.id===msOpenId())).filter(m=>m.status!=='ready'&&m.status!=='failed');
  $('msNote').innerHTML=(H.length?`${H.length} match${H.length===1?'':'es'} on ${pages} page${pages===1?'':'s'}`:'No matches')
    +(extra.length?` · also finds ${extra.map(t=>'<b>'+esc(t)+'</b>').join(', ')}`:'')
    +(reading.length?` · still reading ${reading.length===1&&MS.scope!=='all'?'this manual':reading.length+' manual'+(reading.length===1?'':'s')}, so more may turn up`:'')}
function msPaint(keep){const H=MS.hits;msNotePaint();
  let h='',last=null;const cap=Math.min(H.length,300);
  for(let i=0;i<cap;i++){const x=H[i];if(MS.scope==='all'&&x.id!==last){last=x.id;h+=`<h4 class="msman">${esc(lmTitle(x.id))}</h4>`}
    h+=`<button class="mshit${i===MS.cur?' on':''}" data-mshit="${i}"><b>p.${x.p}</b><span>${msSnip(x)}</span></button>`}
  if(H.length>cap)h+=`<p class="note">Showing the first ${cap}. Add a word to narrow it down.</p>`;
  $('msHits').innerHTML=h;$('msHits').hidden=!h;if(!keep)$('msHits').scrollTop=0;/* a new search starts at its first result */$('msNav').hidden=!H.length;msNavPaint()}
function msNavPaint(){const H=MS.hits,x=H[MS.cur];$('msPos').textContent=x?`${MS.cur+1} of ${H.length} · p.${x.p}`:`${H.length} match${H.length===1?'':'es'}`;
  $('msWhere').textContent=x?lmTitle(x.id):''}// which manual the match is in, beside the count: the title is scrolled away by then
async function msGo(i){const H=MS.hits;if(!H.length)return;i=(i%H.length+H.length)%H.length;MS.cur=i;const x=H[i];
  document.querySelectorAll('.mshit.on').forEach(b=>b.classList.remove('on'));const b=document.querySelector(`[data-mshit="${i}"]`);if(b){b.classList.add('on');b.scrollIntoView({block:'nearest'})}
  msNavPaint();MS.scrollTo=true;
  const nav=$('msNav'),r=nav.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.45)nav.scrollIntoView({behavior:_mqStill&&_mqStill.matches?'auto':'smooth',block:'start'});
  if(PDF.manual!=='L:'+x.id)await openManual('L:'+x.id,{keep:true,page:x.p});
  else if(PDF.page===x.p&&!PDF.rendering&&$('pdfMarks').childElementCount)msLight();
  else goPage(x.p)}
function msLight(){const cur=MS.hits[MS.cur],box=$('pdfMarks');let first=null;
  box.querySelectorAll('.msmark').forEach(d=>{const on=!!cur&&Number(d.dataset.k)===cur.k;d.classList.toggle('on',on);if(on&&!first)first=d});
  if(first&&MS.scrollTo){MS.scrollTo=false;const wrap=$('pdfWrap'),t=first.offsetTop,l=first.offsetLeft;
    if(t<wrap.scrollTop+20||t>wrap.scrollTop+wrap.clientHeight-40)wrap.scrollTop=Math.max(0,t-wrap.clientHeight/3);
    if(l<wrap.scrollLeft||l>wrap.scrollLeft+wrap.clientWidth-40)wrap.scrollLeft=Math.max(0,l-wrap.clientWidth/4)}}
// the matches on the page showing: a soft mark on each, the one you're on stronger and brought into view
function msRemark(){if(PDF.doc&&!PDF.rendering)renderPdfPage()}
async function lmMarks(page,vp){const box=$('pdfMarks'),c=$('pdfCanvas'),my=++MS.mark;box.innerHTML='';box.style.width=c.style.width;box.style.height=c.style.height;
  const id=msOpenId(),pn=page.pageNumber;if(!id||MS.q.length<2||!MS.terms.length)return;
  const rects=[];const pg=(await lmPages(id)).find(x=>x.p===pn);if(my!==MS.mark)return;
  if(pg&&pg.ocr&&pg.words){
    lmFind(pg.s,MS.terms).forEach((r,k)=>pg.words.forEach(w=>{if(w[5]<=r[0]||w[4]>=r[1])return;const f0=(Math.max(r[0],w[4])-w[4])/(w[5]-w[4]),f1=(Math.min(r[1],w[5])-w[4])/(w[5]-w[4]);
      const x0=w[0]*vp.width,x1=w[2]*vp.width;rects.push({k,x:x0+(x1-x0)*f0,y:w[1]*vp.height,w:(x1-x0)*(f1-f0),h:(w[3]-w[1])*vp.height})}));
  }else{const tc=await page.getTextContent();if(my!==MS.mark)return;const {s,map}=lmText(tc.items),U=PDF.lib.Util;
    lmFind(s,MS.terms).forEach((r,k)=>map.forEach(([st,en,i])=>{if(en<=r[0]||st>=r[1])return;const it=tc.items[i],tx=U.transform(vp.transform,it.transform),fh=Math.hypot(tx[2],tx[3]),w=it.width*vp.scale;
      const f0=(Math.max(r[0],st)-st)/(en-st),f1=(Math.min(r[1],en)-st)/(en-st);rects.push({k,x:tx[4]+w*f0,y:tx[5]-fh*.88,w:w*(f1-f0),h:fh*1.12})}))}
  // the words of one match on one line make one mark (a scanned page gives a box per word)
  for(let i=rects.length-1;i>0;i--){const a=rects[i-1],b=rects[i];if(a.k===b.k&&Math.abs(a.y-b.y)<Math.max(a.h,b.h)*.5&&b.x-(a.x+a.w)<Math.max(a.h,b.h)*1.2&&b.x>=a.x){
    const y=Math.min(a.y,b.y);a.h=Math.max(a.y+a.h,b.y+b.h)-y;a.y=y;a.w=b.x+b.w-a.x;rects.splice(i,1)}}
  rects.forEach(r=>{const d=document.createElement('i');d.className='msmark';d.dataset.k=r.k;d.style.cssText=`left:${(r.x-1.5).toFixed(1)}px;top:${(r.y-1.5).toFixed(1)}px;width:${(r.w+3).toFixed(1)}px;height:${(r.h+3).toFixed(1)}px`;box.appendChild(d)});
  const cur=MS.hits[MS.cur];if(cur&&cur.id===id&&cur.p===pn)msLight();else MS.scrollTo=false}
// opening a manual: the search shows for the ones on this iPad, empty and on this manual unless a match is being followed
function msViewer(keep){$('msBar').hidden=false;if(keep)return;
  $('msQ').value='';MS.q='';MS.hits=[];MS.cur=-1;MS.terms=[];MS.scope='this';msScopePaint();msPaint()}
function msScopePaint(){$('msScope').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MS.scope)));$('msQ').placeholder=MS.scope==='all'?'Search all manuals':'Search this manual'}
$('msQ').addEventListener('input',()=>{clearTimeout(MS.t);MS.t=setTimeout(msRun,220)});
$('msQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(MS.t);msRun().then(()=>{if(MS.hits.length){$('msQ').blur();msGo(0)}})}});
$('msScope').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b)return;MS.scope=b.dataset.v;msScopePaint();msRun()});
$('msHits').addEventListener('click',e=>{const b=e.target.closest('[data-mshit]');if(b)msGo(Number(b.dataset.mshit))});
$('msPrev').addEventListener('click',()=>msGo(MS.cur<0?MS.hits.length-1:MS.cur-1));
$('msNext').addEventListener('click',()=>msGo(MS.cur+1));

