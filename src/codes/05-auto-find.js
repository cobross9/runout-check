/* ---- the codes in a manual added here: found on the iPad (auto-found), kept in the codes store ---- */
const FC_HEAD=/(fault|error|alarm|alert|diagnostic|status|trouble\s*shooting|led|display|flash|blink|service)\s*(code|codes)\b|\bcode\s*(description|meaning|definition)|\b(flash|blink)\s*(code|codes|rate|sequence|pattern)\b|\bled\s+(status|flash|indicat|code)|\b(7|seven)[- ]segment/i;
const FC_TOK=/(?<![\w-])(E\s?\d{1,3}|[A-Z]{1,2}\d{1,3}[A-Za-z]?|\d+\s+(?:flash|flashes|blink|blinks))(?![\w-])/g;
const FC_FL=/\b\d{1,2}\s*(flash|flashes|blink|blinks)\b|\b(rapid|slow|fast)\s+(flash|blink)|\bsteady\s+(on|off)\b|\bflashing\b/gi;
// (a column's heading word, or a word of a sentence, is not a code)
const FC_NOTCODE=/^(codes?|fault|error|alarm|alert|status|led|display|flash(es)?|meaning|description|action|cause|notes?|item|type|step|table|page|yes|no|see|and|or|the|for|to|of|if|is|in|on\s+the)$/i;
const FC_CODE=/^(?:[A-Z]{1,3}\s?\d{1,4}[A-Za-z]?|\d{1,4}|[A-Z]{1,3}[a-z]?[A-Z]?|\d+\s*(?:flash(?:es)?|blinks?)|(?:rapid|slow|fast)\s+(?:flash|blink)(?:ing)?|steady\s+(?:on|off)|led\s+(?:on|off)|on|off)$/i;
function fcParse(ps){const words=ps.filter(a=>String(a[0]).trim());if(words.length<6)return [];
  const lh=words.map(a=>a[4]-a[2]).sort((a,b)=>a-b)[Math.floor(words.length/2)]||.012;
  // the code column: code-like pieces, each first on its line, lined up on the left
  const firstOnLine=words.filter(a=>!words.some(b=>b!==a&&Math.abs((b[2]+b[4])/2-(a[2]+a[4])/2)<lh*.5&&b[3]<=a[1]+.001&&a[1]-b[3]<.25));
  const cands=firstOnLine.filter(a=>{const s=String(a[0]).trim();return FC_CODE.test(s)&&!FC_NOTCODE.test(s)});if(cands.length<3)return [];
  const groups=[];cands.forEach(a=>{const g=groups.find(g=>Math.abs(g.x-a[1])<.012);if(g)g.it.push(a);else groups.push({x:a[1],it:[a]})});
  const col=groups.sort((a,b)=>b.it.length-a.it.length)[0];if(!col||col.it.length<3)return [];
  const codes=col.it.sort((a,b)=>a[2]-b[2]);
  // the header: the line just above the first code, split into columns where the gaps are
  // the heading line: the nearest line above the first code with a heading word in it (Code, Description, Action…), else the line just above
  const top=codes[0][2],above=words.filter(a=>a[4]<=top+.001&&top-a[4]<lh*12).sort((a,b)=>b[2]-a[2]);
  const hw=above.find(a=>/\b(codes?|description|meaning|action|status|fault|cause|remedy|condition|indication)\b/i.test(String(a[0])));
  const near=above.filter(a=>top-a[4]<lh*4),hy=hw?hw[2]:near.length?near[0][2]:null,head=hy==null?[]:words.filter(a=>a[2]>hy-lh*1.5&&a[2]<hy+lh*.6&&a[4]<=top+.001).sort((a,b)=>a[1]-b[1]);
  const colsX=[];head.forEach(a=>{const c=colsX[colsX.length-1];if(c&&a[1]-c.x1<.02){c.x1=Math.max(c.x1,a[3]);c.it.push(a)}else colsX.push({x0:a[1],x1:a[3],it:[a]})});
  const bottomOf=i=>{if(i+1<codes.length)return codes[i+1][2]-lh*.2;const after=words.filter(a=>a[2]>codes[i][4]).sort((a,b)=>a[2]-b[2]);let y=codes[i][4];
    for(const a of after){if(a[2]-y>lh*2.5)break;if(a[1]<col.x-.03)break;y=Math.max(y,a[4])}return y+.001};
  const bb=it=>[Math.min(...it.map(a=>a[1])),Math.min(...it.map(a=>a[2])),Math.max(...it.map(a=>a[3])),Math.max(...it.map(a=>a[4]))];
  const out=[];
  codes.forEach((c,i)=>{const y0=c[2]-lh*.2,y1=bottomOf(i),band=words.filter(a=>a!==c&&(a[2]+a[4])/2>=y0&&(a[2]+a[4])/2<=y1&&a[1]>=c[1]-.005);
    if(!band.length)return;const cells=[];
    if(colsX.length>1){const bounds=colsX.map((k,j)=>[j?(colsX[j-1].x1+k.x0)/2:-1,j<colsX.length-1?(k.x1+colsX[j+1].x0)/2:2]);
      bounds.forEach((bd,j)=>{const it=band.filter(a=>(a[1]+a[3])/2>=bd[0]&&(a[1]+a[3])/2<bd[1]);if(it.length){const bx=bb(it);
        cells.push({h:colsX[j].it.map(a=>String(a[0]).trim()).join(' '),r:'',t:fcText(it,bx,.0001)})}})}
    else cells.push({h:'',r:'',t:fcText(band,bb(band),.0001)});
    out.push({c:String(c[0]).trim(),b:bb([c,...band]),cells,kind:/flash|blink|steady|^(led\s+)?on$|^(led\s+)?off$/i.test(String(c[0]))?'f':'d',fl:(String(c[0]).match(/^(\d+)\s*(flash|blink)/i)||[])[1]|0})});
  return out}
async function fcScanManual(m){if(!m||m.status!=='ready')return;
  const doc=await fcDoc(m.id);if(!m.fpr){m.fpr=await fcFingerprint(doc,m.size);await lmPut(m).catch(()=>{})}
  if(fcLib().some(man=>man.fpr===m.fpr)){// a checked manual: its codes come from RC_CODES (any found here before it was checked go)
    if(FC.auto.some(a=>a.m===m.id)){await lmTx(['codes'],'readwrite',s=>{s('codes').delete(lmRange(m.id))}).catch(()=>{});FC.auto=FC.auto.filter(a=>a.m!==m.id)}
    if(m.codesV!==1){m.codesV=1;await lmPut(m).catch(()=>{})}return}
  if(m.codesV===1)return;
  const pages=(await lmPages(m.id)).filter(pg=>{const s=pg.s||'';return (FC_HEAD.test(s)&&((s.match(FC_TOK)||[]).length>=3||(s.match(FC_FL)||[]).length>=2))||(s.match(FC_FL)||[]).length>=4});
  const recs=[];
  for(const pg of pages){let ps;try{ps=await fcPieces(m.id,pg.p)}catch(e){continue}const rows=fcParse(ps),seen={};
    rows.forEach((r,i)=>{const why=[],t=r.cells.map(c=>c.t).join(' '),k=r.c.replace(/\s+/g,'');// (h and H are two codes on a display)
      if(!fcNorm(pg.s||'').replace(/\s+/g,'').includes(r.c.replace(/\s+/g,'')))why.push('code');// every code must be on the page it cites
      if(seen[k]!=null&&seen[k]!==t)why.push('two:'+pg.p);seen[k]=t;// one meaning per code on a page
      recs.push({m:m.id,p:pg.p,i,c:r.c,b:r.b,cells:r.cells,kind:r.kind,fl:r.fl,dev:'u',st:'auto',why})})}
  await lmTx(['codes'],'readwrite',s=>{s('codes').delete(lmRange(m.id));recs.forEach(r=>s('codes').put(r))});
  m.codesV=1;await lmPut(m).catch(()=>{});FC.auto=FC.auto.filter(a=>a.m!==m.id).concat(recs)}
async function fcLoadAuto(){try{FC.auto=await lmTx(['codes'],'readonly',s=>s('codes').getAll())||[]}catch(e){FC.auto=[]}}
// after a manual is read: its fingerprint, then its codes (one manual at a time, in the background)
function fcQueue(id){if(!FC.scan.includes(id))FC.scan.push(id);fcPump()}
async function fcPump(){if(FC.scanning)return;FC.scanning=true;
  try{while(FC.scan.length){const id=FC.scan.shift(),m=lmGet(id);if(!m)continue;try{await fcScanManual(m)}catch(e){}}}finally{FC.scanning=false}
  try{fcRender()}catch(e){}}
function fcForget(id){FC.auto=FC.auto.filter(a=>a.m!==id);Object.keys(FC.words).forEach(k=>{if(k.startsWith('L:'+id+'|'))delete FC.words[k]});
  if(FC.docs[id]){FC.docs[id].then(d=>{try{d.destroy()}catch(e){}}).catch(()=>{});delete FC.docs[id]}Object.keys(FC.items).forEach(k=>{if(k.startsWith(id+':'))delete FC.items[k]})}

