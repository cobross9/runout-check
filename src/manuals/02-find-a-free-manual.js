// (v166) the free manuals for what was typed: a family the model number starts with (GSXN403610 → GSXN4), a family it shares its first seven
//      characters with (SL280UH090V36B → SL280UHV, the capacity sits in the middle of a Lennox number), a family that starts with what was
//      typed, or the brand or family text holding it. Best first
function manLibFor(q){const v=(q||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(v.length<3)return [];const cp=(x,y)=>{let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i};
  const out=[];MAN_LIB.forEach((m,i)=>{const tk=String(m[2]).match(/[A-Z0-9]{3,}/g)||[],key=(m[2]+m[0]).toUpperCase().replace(/[^A-Z0-9]/g,'');let s=0;
    tk.forEach(t=>{if(t.length>=4&&v.startsWith(t))s=Math.max(s,100+t.length);else if(cp(t,v)>=7)s=Math.max(s,50+cp(t,v));else if(t.startsWith(v))s=Math.max(s,30)});
    if(!s&&key.includes(v))s=10;if(s)out.push({s,i,b:m[0],t:m[1],f:m[2],d:m[3],u:m[4].replace(/^~(\d+):/,(x,n)=>MAN_LIB_P[+n]||''),n:m[5]})});
  return out.sort((a,b)=>b.s-a.s||a.i-b.i)}
// (v168) the free manuals whose site lets the app fetch the PDF itself, checked one by one on 2026-12-17 (87 of the 299: every Lennox one,
//      and the Trane, American Standard and Ruud ones on trane.com's own library and on Gemaire). Those can be kept on the iPad in one tap,
//      read for search like one added from Files. The other sites refuse a page fetching their files, so theirs open on the site only
const manLibCanSave=u=>/^https:\/\/(s7d9\.scene7\.com|resource\.gemaire\.com|www\.budgetheating\.com|resource\.bakerdist\.com)\//.test(u)||u.startsWith('https://www.trane.com/content/dam/');
function lmBySrc(u){try{return LM.list.find(m=>m.src===u)||null}catch(e){return null}}// (LM is set up further down)
function manLibHTML(lib){if(!lib.length)return '';const N=8,sh=lib.slice(0,N),any=sh.some(m=>manLibCanSave(m.u));
  return `<div class="hit"><h3>Free installer manuals</h3><p class="note" style="margin:0 0 4px">They open from the maker's or a distributor's site, so they need the internet. Files run 1 to 60 MB.${any?' Save to this iPad keeps one here, searchable and offline.':''}</p>`
    +sh.map(m=>{const have=manLibCanSave(m.u)?lmBySrc(m.u):null;
      const keep=have?`<button class="mlsave on" data-open="L:${esc(have.id)}">On this iPad</button>`:manLibCanSave(m.u)?`<button class="mlsave" data-mlsave="${m.i}">Save to this iPad</button>`:'';
      return `<div class="mlib"><span><b>${esc(m.f)}</b><br><span class="mlib-d">${esc(m.b)} · ${esc(m.t)} · ${esc(m.d)}${m.n?' · '+esc(m.n):''}</span></span>${keep}<a href="${esc(m.u)}" target="_blank" rel="noopener">Open</a></div>`}).join('')
    +(lib.length>N?`<p class="note" style="margin:6px 0 0">${lib.length-N} more. Type more of the model number to narrow it down.</p>`:'')+'</div>'}
function manualsFor(prefix){const q=(prefix||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return LMAN.filter(m=>(m.fams||[]).some(f=>{const ff=f.toUpperCase().replace(/[^A-Z0-9]/g,'');return ff&&(q.startsWith(ff)||ff.startsWith(q))}))}
