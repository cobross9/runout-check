/* ==================== (v199) the call card: who the call is for, where, and why ====================
   From the user: step 1 of a call. The app is not a customer record (ServiceTitan is); the card is three fields for the call he's on:
   the customer's name, the address and the reason for the call (S.callN, callA, callR: the house's own, like the job name, in both
   scenarios). He can type any of them. His calls come in on ServiceTitan (sometimes Dispatch Field), which won't let him copy text, so
   he takes a screenshot, taps Copy, deletes it and pastes it here: Paste reads the clipboard (on the iPad a Paste bubble shows beside the
   button, and he taps it; Android's Chrome asks once to allow it), and the box beside it takes a long-press Paste on both. A picture is read
   on the device by the label reader's Tesseract (RCLabel.lines) and thrown away at once: never stored, never a lesson, never a photo;
   the reader is let go right after. Pasted text is taken as it is. He sees the lines read and a guess for each field, and nothing is
   filled until he taps Use. A second paste adds to what's there: an empty field takes the new guess, a different one is offered and
   what's there stays unless he picks the new one.
   Reading the ServiceTitan Job screen (his description, guesses he checks): the name is the line under LOCATION / BILL TO; the address
   the two lines under Address, ending before TAX ZONE and Calculate Distance and Drive Time; the reason Job summary, ' · ', Issue.
   Everything else is ignored. A screen without its labels (Dispatch Field, say) gets no guesses: he taps the lines himself.
   Learning: when he taps Use, the place each field's lines were found is counted, as a rule over the screen's own labels from a fixed
   list (CALL_A): "the first line under Address", "the text after Issue:". Only those rules are kept ('runout-call-rules'): never text
   read, never a picture, never a name. A rule used more often than the built-in one is tried first next time.
   The card goes with the house: cleared when a new house starts (with the job name), carried by Send, Replace and Add what's new (each
   field this device's by default, as the job name is). Use fills the job name with the street when the job name is empty or still the
   street the card gave it. Shown small on the customer's option sheet (wkGlance); nowhere else in Client view. Reached by Call at the top
   of the rail; on a phone (no rail, no room in the top bar) by the Call line at the top of the Job sheet */
const CV={open:false,st:false,f:null,sel:'callN',fresh:'',L:[],kind:'',busy:false,ab:null,err:'',msg:'',ms:0,back:null};
const CALL_F=[['callN','Customer name'],['callA','Address'],['callR','Reason for the call']],CALL_FN=Object.fromEntries(CALL_F);
const CALL_J={callN:' ',callA:', ',callR:' · '},CALL_RK='runout-call-rules',CALL_DEF={callN:'loc.b1',callA:'addr.b1+addr.b2',callR:'sum.r0+iss.r0'};
/* the ServiceTitan Job screen's own labels (p: as matched, lower case; d: as shown; c: a colon follows it; x: a short word, matched exactly) */
const CALL_A=[{id:'loc',p:'location bill to',d:'LOCATION / BILL TO'},{id:'ask',p:'ask atlas',d:'Ask Atlas'},{id:'contact',p:'contact details',d:'Contact details'},
  {id:'sched',p:'scheduled',d:'SCHEDULED',x:1},{id:'jobno',p:'job#',d:'JOB#',x:1},{id:'type',p:'type',d:'Type:',c:1,x:1},{id:'bu',p:'business unit',d:'Business Unit:',c:1},
  {id:'sum',p:'job summary',d:'Job summary:',c:1},{id:'iss',p:'issue',d:'Issue:',c:1,x:1},{id:'nsys',p:'no of system s',d:'No. of System(s):',c:1},{id:'age',p:'age',d:'Age:',c:1,x:1},
  {id:'spec',p:'special instruc',d:'Special Instruc:'},{id:'less',p:'less',d:'Less',x:2},{id:'arr',p:'arrival window',d:'Arrival Window'},{id:'starts',p:'starts',d:'STARTS',x:2},
  {id:'ends',p:'ends',d:'ENDS',x:2},{id:'addr',p:'address',d:'Address',x:2},{id:'tax',p:'tax zone',d:'TAX ZONE'},{id:'calc',p:'calculate distance and drive time',d:'Calculate Distance and Drive Time'},
  {id:'callrec',p:'call recording',d:'Call recording'},{id:'recest',p:'recommended estimates',d:'Recommended estimates'},{id:'pinned',p:'pinned notes',d:'Pinned notes'},
  {id:'review',p:'review',d:'Review',x:2},{id:'dash',p:'dashboard',d:'DASHBOARD',x:2}],CALL_AI=Object.fromEntries(CALL_A.map(a=>[a.id,a]));
const CALL_CORE=['loc','addr','sum','iss','tax','calc','sched','jobno','bu','type','arr'];
const callWho=()=>[S.callN,S.callA].map(v=>String(v||'').trim()).filter(Boolean).join(' · ');
const callNz=s=>String(s||'').toLowerCase().replace(/[^a-z0-9#]+/g,' ').trim();
function callLev(a,b){const m=a.length,n=b.length;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[n]}
/* is this line one of the screen's labels? {a, rest: what follows its colon on the same line} */
function callAnchor(t){const z=callNz(t),w=z.split(' ');if(!z)return null;
  for(const a of CALL_A){const pw=a.p.split(' '),head=w.slice(0,pw.length).join(' ');
    if(a.x===2){if(z===a.p||z.length<=a.p.length+1&&callLev(z,a.p)<=(a.p.length>5?1:0))return {a,rest:''};continue}
    if(a.x){if(head!==a.p)continue}else if(callLev(head,a.p)>Math.max(1,Math.round(a.p.length*0.15)))continue;
    if(a.c){const i=t.indexOf(':');if(a.x&&(i<0||i>a.p.length+3))continue;return {a,rest:i>=0?t.slice(i+1).trim():''}}
    return {a,rest:''}}
  return null}
/* lines as read: in reading order (row by row, left to right), the junk (a stray mark, a pin icon read alone) left out */
function callPrep(raw){const L=raw.map(q=>({t:String(q.t||'').replace(/\s+/g,' ').trim(),x0:+q.x0||0,y0:+q.y0||0,x1:+q.x1||0,y1:+q.y1||0,ws:Array.isArray(q.ws)?q.ws.filter(w=>Array.isArray(w)&&w.length===3).map(w=>[+w[0]||0,+w[1]||0,String(w[2]||'')]):null})).filter(q=>q.t);
  L.forEach(q=>{q.h=Math.max(4,q.y1-q.y0);q.cy=(q.y0+q.y1)/2});L.sort((a,b)=>a.cy-b.cy);const rows=[];
  L.forEach(q=>{const r=rows[rows.length-1];if(r&&Math.abs(q.cy-r.cy)<0.5*Math.max(q.h,r.h)){r.L.push(q);r.cy=r.L.reduce((a,x)=>a+x.cy,0)/r.L.length;r.h=Math.max(r.h,q.h)}else rows.push({cy:q.cy,h:q.h,L:[q]})});// a row's middle: all of its pieces'
  const out=[];rows.forEach(r=>{const R=[];r.L.sort((a,b)=>a.x0-b.x0).forEach(q=>{const p=R[R.length-1],h=p?Math.max(p.h,q.h):0;
      if(p&&q.x0-p.x1<1.6*h&&(p.t.match(/[A-Za-z0-9]/g)||[]).length>=2){p.t+=(q.x0-p.x1<0.2*h?'':' ')+q.t;p.ws=p.ws&&q.ws?p.ws.concat(q.ws):null;p.x1=Math.max(p.x1,q.x1);p.y0=Math.min(p.y0,q.y0);p.y1=Math.max(p.y1,q.y1);p.h=Math.max(4,p.y1-p.y0);p.cy=(p.y0+p.y1)/2}// a line read in two pieces (a letter below the line, the pin beside the address)
      else R.push({...q})});R.forEach(q=>{if((q.t.match(/[A-Za-z0-9]/g)||[]).length>=2)out.push(q)})});
  // the address's pin: a mark of a letter or two, hanging left of its line, where the line below starts under the line's second word
  out.forEach(q=>{const W=q.ws;if(!W||W.length<2||W[0][2].length>2||/^[A-Za-z]{2}$/.test(W[0][2]))return;
    const B=out.find(b=>b!==q&&b.y0>q.y1-0.2*q.h&&b.y0-q.y1<1.2*q.h&&Math.abs(b.x0-W[1][0])<0.6*q.h);if(!B||B.x0-W[0][1]<0.15*q.h)return;
    q.ws=W.slice(1);q.t=q.ws.map(w=>w[2]).join(' ');q.x0=W[1][0]});
  out.forEach((q,i)=>{q.i=i;q.an=callAnchor(q.t)});return out}
/* the lines under label line A, in its column, until another label or a wide gap: o is 1 for the first */
function callBelow(L,A,o){const hA=A.h,C=L.filter(q=>q!==A&&q.y0>=A.y1-0.3*hA&&q.x0>=A.x0-1.5*hA&&q.x0<=A.x0+5*hA).sort((a,b)=>a.y0-b.y0);let prev=A.y1,n=0,lastCy=-1e9;
  for(const q of C){if(q.y0-prev>3.5*Math.max(hA,q.h))return null;if(q.an)return null;if(Math.abs(q.cy-lastCy)<0.5*q.h)continue;n++;lastCy=q.cy;if(n===o)return q;prev=q.y1}return null}
/* the value beside label line A: after its colon, else the line to its right on the same row; then the lines it wraps onto */
function callBeside(L,A){let V=null,txt='';if(A.an&&A.an.rest){V=A;txt=A.an.rest}else{V=L.filter(q=>!q.an&&q.x0>A.x1&&Math.abs(q.cy-A.cy)<0.6*A.h).sort((a,b)=>a.x0-b.x0)[0]||null;txt=V?V.t:''}
  if(!V||!txt)return null;const idx=[V.i];let prev=V;
  for(const q of L.filter(q=>q.y0>V.y0+0.5*V.h).sort((a,b)=>a.y0-b.y0)){if(q.an||q.y0-prev.y1>0.9*V.h)break;if(q.x0<V.x0-V.h||q.x0>V.x0+15*V.h)continue;txt+=' '+q.t;idx.push(q.i);prev=q;if(idx.length>=3)break}
  return {idx,t:txt}}
/* one rule: parts like 'addr.b1' (the first line under Address) or 'iss.r0' (the text after Issue:) */
const callRuleOk=r=>typeof r==='string'&&r.length<80&&r.split('+').every(p=>{const m=p.match(/^([a-z]+)\.(r0|b[1-6])$/);return m&&CALL_AI[m[1]]});
function callRun(L,k,rule){const parts=[];
  for(const p of rule.split('+')){const [id,w]=p.split('.'),A=L.find(q=>q.an&&q.an.a.id===id);if(!A)continue;
    if(w==='r0'){const v=callBeside(L,A);if(v)parts.push(v)}else{const q=callBelow(L,A,+w.slice(1));if(q)parts.push({idx:[q.i],t:q.t})}}
  if(!parts.length)return null;const v=callTidyVal(k,parts.map(p=>p.t));return v?{v,src:parts.flatMap(p=>p.idx),rule}:null}
/* a field's words from lines: a label at the start of a line left off, the address's pin and anything run in from beside it cut */
function callLineVal(q){return q.an&&q.an.rest?q.an.rest:q.t}
function callCap(s,addr){if(/[a-z]/.test(s))return s;let t=s.toLowerCase().replace(/(^|[\s\-'’(\/.])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  if(addr)t=t.replace(/,\s*([A-Za-z]{2})(?=\s+\d{5}|\s*$)/,(m,a)=>', '+a.toUpperCase()).replace(/\b(Ne|Nw|Se|Sw)\b/g,m=>m.toUpperCase()).replace(/\bPo Box\b/g,'PO Box');return t}
function callTidyVal(k,T){T=T.map(t=>String(t||'').replace(/\s+/g,' ').trim()).filter(Boolean);
  if(k!=='callR')T=T.map(t=>t.replace(/\s*\b(tax\s*zone|calculate distance|ask atlas|contact details)\b.*$/i,'').replace(/^\S{0,2}[^A-Za-z0-9\s,.#'’\-]\S{0,2}\s+/,'').replace(/^[^A-Za-z0-9]+/,'').replace(/^[A-Za-z]\s+(?=\d)/,'').trim()).filter(Boolean);
  if(k==='callN')T=T.map(t=>callCap(t,false));if(k==='callA')T=T.map(t=>callCap(t,true));
  return callClean(T.join(CALL_J[k]),k)}
/* the rules he has confirmed, counted. Only rules over CALL_A's labels: no text, no picture, no name */
function callRules(){let o={};try{o=JSON.parse(localStorage.getItem(CALL_RK)||'{}')||{}}catch(e){o={}}const R={};
  CALL_K.forEach(k=>{R[k]={};const m=isObj(o[k])?o[k]:{};Object.keys(m).forEach(r=>{if(callRuleOk(r)&&+m[r]>0)R[k][r]=Math.min(999,+m[r]|0)})});return R}
function callRuleOf(L,idx){const parts=[];
  for(const i of idx){const q=L[i];if(!q)continue;let p='';
    if(q.an&&q.an.rest)p=q.an.a.id+'.r0';
    else{const left=L.filter(a=>a.an&&a.x1<q.x0&&Math.abs(a.cy-q.cy)<0.6*a.h).sort((a,b)=>b.x1-a.x1)[0];
      if(left&&(!left.an.rest))p=left.an.a.id+'.r0';
      else{const ups=L.filter(a=>a.an&&a.y1<=q.y0+0.3*a.h&&q.x0>=a.x0-1.5*a.h&&q.x0<=a.x0+5*a.h).sort((a,b)=>b.y0-a.y0);
        for(const A of ups){for(let o=1;o<=6;o++)if(callBelow(L,A,o)===q){p=A.an.a.id+'.b'+o;break}if(p)break}}}
    if(p&&!parts.includes(p))parts.push(p)}
  return parts.length?parts.join('+'):''}
function callLearn(){if(!CV.f||!CV.L.length)return;const R=callRules();let ch=false;
  CALL_K.forEach(k=>{const f=CV.f[k];if(!f||!Array.isArray(f.src)||!f.src.length||!f.v)return;const r=callRuleOf(CV.L,f.src);if(!r||!callRuleOk(r))return;
    R[k][r]=(R[k][r]||0)+1;ch=true;const ks=Object.keys(R[k]).sort((a,b)=>R[k][b]-R[k][a]);ks.slice(12).forEach(x=>delete R[k][x])});
  if(ch)try{localStorage.setItem(CALL_RK,JSON.stringify(R))}catch(e){}}
/* the best guess for each field: the rules he's confirmed most, the built-in one counted as 1.5 (so a rule of his own wins once he has
   used it twice), the first one that finds something */
function callGuess(L){const R=callRules(),G={};
  CALL_K.forEach(k=>{const m={...R[k]},d=CALL_DEF[k];m[d]=Math.max(1.5,(m[d]||0)+0.5);const order=Object.keys(m).sort((a,b)=>m[b]-m[a]);G[k]=null;
    for(const r of order){const g=callRun(L,k,r);if(g){G[k]=g;break}}});return G}
function callDesc(rule){const P=String(rule||'').split('+').map(p=>p.split('.')).filter(([id])=>CALL_AI[id]),out=[];
  for(const [id,w] of P){const a=CALL_AI[id],d=`“${a.d}”`;if(w==='r0'){out.push('after '+d);continue}if(out.some(s=>s.endsWith(d)&&s.includes('under')))continue;
    const n=P.filter(q=>q[0]===id&&q[1]!=='r0').map(q=>+q[1].slice(1)).sort((x,y)=>x-y);
    out.push(n.length>1&&n.every((v,i)=>v===i+1)?`the ${n.length} lines under ${d}`:n.length===1&&n[0]===1?'under '+d:`line${n.length>1?'s':''} ${n.join(', ')} under ${d}`)}
  return out.join(', ')}
/* a picture or text has been read: the lines, and each field's guess put beside what's there */
function callTake(raw,ms){const L=callPrep(raw);if(!L.length){CV.err='No writing was found in that '+(CV.kind==='text'?'text':'picture')+'. Paste another, or type the fields.';callPaint();return}
  const st=new Set(L.filter(q=>q.an&&CALL_CORE.includes(q.an.a.id)).map(q=>q.an.a.id)).size>=3;
  if(!CV.st){CV.f={};CALL_K.forEach(k=>{const v=String(AppCore.houseGet(k)||'');CV.f[k]={v,src:null,how:v?'card':'none',alt:null}})}
  CV.L=L;CV.st=true;CV.ms=ms||0;CV.scr=st;CV.fresh='';CV.err='';CV.msg='';
  const G=st?callGuess(L):{};let first='';
  CALL_K.forEach(k=>{const f=CV.f[k],g=G[k];f.alt=null;
    if(!g){f.how=f.v?'kept':'none';f.src=null;if(!f.v&&!first)first=k;return}
    if(!f.v){f.v=g.v;f.src=g.src;f.rule=g.rule;f.how='guess';return}
    if(callNz(f.v)===callNz(g.v)){f.how='same';f.src=g.src;f.rule=g.rule;return}
    f.how='offer';f.alt=g});
  CV.sel=first||(CV.f[CV.sel]?CV.sel:'callN');callPaint()}
