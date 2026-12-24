const outRun=(u=S)=>{const o=u||S,atticU=o.bOrient==='horiz'||(o.bOrient==='up'&&o.bLoc==='attic');return outRec(o).run==='cover'&&atticU?'cover':'wall'};// replaced and run up the outside to the attic, or out of the wall
function ostat(c,u=S){const o=outRec(u);if(c==='opad'&&o.pad==='ground')return 'missing';if(c==='osurge')return o.surge==='rec'?'missing':o.surge==='spent'?'attn':'ok';if(c==='ohs')return o.hs==='rec'?'missing':'ok';if(c==='otie')return o.wind&&!o.tie?'missing':'ok';
  const v=(u&&u.bStat||{})[c];return v==='missing'?(COMP[c].k.includes('m')?'missing':'ok'):v==='attn'?'attn':'ok'}
const oqOf=(c,u=S)=>ostat(c,u)==='attn'?String(outRec(u).q[c]||'').split(',').filter(k=>(OQ[c]||[]).some(x=>x[0]===k)):[];
const oqTxt=(c,u=S)=>oqOf(c,u).map(k=>{const t=OQ[c].find(x=>x[0]===k)[1];return /^[A-Z][a-z]/.test(t)?t.charAt(0).toLowerCase()+t.slice(1):t});// (v145: only the first letter, so units keep theirs: low µF)
/* (v159) how loud the outdoor unit calls while it's presented as found (outBigSVG, after a picture the user sent): 'bad' when something
   on it needs fixing now, 'warn' when something needs fixing soon, '' when it's all right or has only something to keep an eye on (and a
   recommendation raises nothing). The current system only: its findings' words are read from S */
function outAlert(u=S){if(u!==S)return '';let k='';for(const x of outIssues(u)){if(x.rec)continue;const w=wkFind(x),g=w&&w.urg;if(g==='now')return 'bad';if(g==='soon')k='warn'}return k}
function outIssues(u=S){return outComps(u).map(c=>[c,ostat(c,u)]).filter(x=>x[1]!=='ok').map(([c,k])=>COMP[c].rec?{sel:'out',sub:c,kind:k,rec:1}:{sel:'out',sub:c,kind:k})}
