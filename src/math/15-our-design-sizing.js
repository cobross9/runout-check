// the returns, for airflow Q: returns how many changes it made
function sizeReturns(Q){let n=0;
  for(let g=0;g<5;g++){const t=retFor(Q,true),flex=t.R.filter(p=>p.dia),ch=t.R.find(p=>p.chase);let did=false;
    if(flex.length){const need=Math.max(...flex.map(p=>t.q[p.id]||0)),cur=retSize();
      if(need>(RETMAX[cur]||0)){const d=RET_SIZES.find(x=>x>cur&&RETMAX[x]>=need);if(d){S.bRetD=d;did=true}else if(S.bRet<3){S.bRet++;did=true}else if(cur<20){S.bRetD=20;did=true}}}
    if(!did&&ch){const q=t.q[ch.id]||0;if(q>chaseMax(ch.ch)){if(S.bRet<3){S.bRet++;did=true}
      else{const k=CHASES.map(c=>c[0]).find(k=>{const m=k.split('x').map(Number);return m[0]*m[1]>ch.ch[0]*ch.ch[1]&&chaseMax(m)>=q});if(k){S.bChase=k;did=true}}}}
    if(!did)break;n++}
  return n}
function sizeHere(){if(!takeoffs().length&&!(S.bRet>0))return 0;
  if(S.bPsSrc==='meas')S.bPsSrc='est';// a design is worked out from its blower, not from a static reading taken on the system as found
  const L0=bDrawSVG.len,lens=measureLens();if(lens)bDrawSVG.len=lens;let steps=0;
  try{const tk=id=>takeoffs().find(x=>x.id===id),runMax=t=>t&&t.face==='end'?16:14,orig=Object.fromEntries(ductPieces().map(p=>[p.id,p.size]));
    const up=(v,max)=>{const n=SIZES.find(x=>x>v);return n&&n<=max?n:v},down=v=>{const l=SIZES.filter(x=>x<v);return l.length?l[l.length-1]:v};
    const setRun=(id,v)=>{const t=tk(id);if(!t||t.size===v)return false;const o={...(S.bSize||{})};if(S[SIZE_GRP[t.face]]===v)delete o[id];else o[id]=v;S.bSize=o;return true};
    // a trunk is the common wye for its two branches, never smaller than it was found
    const fitTrunk=id=>{const w=(S.bWye||{})[id],t=tk(id);if(!w||!t)return;const hi=Math.max(w.a,w.b),lo=Math.min(w.a,w.b),row=WYES.find(([T,X,Y])=>X>=hi&&Y>=lo);setRun(id,Math.min(runMax(t),Math.max(orig[id]||t.size,row?row[0]:hi+2)))};
    const sizeOf=p=>p.kind==='branch'?((S.bWye||{})[p.parent]||{})[p.id.slice(-1)]:(tk(p.id)||{}).size,maxOf=p=>p.kind==='branch'?DESIGN.legMax:runMax(tk(p.id));
    const resize=(p,v)=>{if(p.kind!=='branch')return setRun(p.id,v);const k=p.id.slice(-1),w={...S.bWye[p.parent]};if(w[k]===v)return false;w[k]=v;S.bWye={...S.bWye,[p.parent]:w};fitTrunk(p.parent);return true};
    const rooms=()=>{const F=ductFlows(true);return ductPieces().filter(p=>p.kind!=='trunk').map(p=>({p,r:(F.q[p.id]||0)/Math.max(1,roomTarget(p.id))}))};
    const lowest=R=>Math.min(...R.map(x=>x.r));
    // up: the room worst off (and any tied with it) a size at a time, until every room has what it wants, or the worst one can't
    // grow any more (growing the others then would only take air from it)
    const grow=()=>{for(let i=0;i<60;i++){const R=rooms(),lo=lowest(R);if(lo>=DESIGN.goal)return;let moved=0;
        for(const {p,r} of R)if(r<DESIGN.goal&&r<=lo+DESIGN.tie){const v=sizeOf(p),n=up(v,maxOf(p));if(n!==v&&resize(p,n)){moved++;steps++}}
        if(!moved)return}};
    // then back down: a duct the design made bigger gives back a size at a time, most to spare first, as long as no room drops under what the
    // design reached; so each duct ends up the smallest that does the job, and nothing goes below what was found
    const trim=()=>{let R=rooms(),floor=Math.min(DESIGN.goal,lowest(R))-1e-9;
      for(let i=0;i<30;i++){let did=false;const list=R.filter(x=>sizeOf(x.p)>orig[x.p.id]&&x.r>floor+0.04).sort((a,b)=>b.r-a.r).slice(0,5);
        for(const {p} of list){const v=sizeOf(p),d=down(v);if(d<orig[p.id])continue;resize(p,d);const R2=rooms();if(R2.every(x=>x.r>=floor)){R=R2;floor=Math.max(floor,Math.min(DESIGN.goal,lowest(R2))-1e-9);did=true;steps++;break}resize(p,v)}
        if(!did)return}};
    // still short with sizes run out: a run that floods its room (well past what it wants) comes down a size, even below what was found
    const unflood=()=>{let cut=0;for(const {p,r} of rooms()){const v=sizeOf(p),d=down(v);if(r>DESIGN.flood&&d<v&&r*Math.pow(d/v,2)>=1.05&&resize(p,d)){cut++;steps++}}return cut};
    // the equipment side eating the blower (the static budget's own test): the filter goes to a 5" media cabinet first, as the budget advises
    {const b=buildBudget();if(b.avail<0.10&&(S.bFilter==='grille1'||S.bFilter==='cab'&&S.bFiltD<4)){S.bFilter='cab';S.bFiltD=5;S.bFiltCond='clean';S.fdrop=0;steps++}}
    const Qr=(S.tons||3)*(S.cfmTon||400);steps+=sizeReturns(Qr);
    if(takeoffs().length){grow();
      for(let k=0;k<3&&lowest(rooms())<DESIGN.goal&&unflood();k++)grow();
      const n=sizeReturns(Math.max(Qr,ductFlows(true).Q));if(n){steps+=n;grow()}
      trim()}}
  finally{bDrawSVG.len=L0}
  return steps}

