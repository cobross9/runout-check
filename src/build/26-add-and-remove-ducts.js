/* the collars, face by face. Each run's own marks (its size, spot, length, condition, wye, note) are keyed by its place in the list, so when
   a face gains or loses a collar the marks are moved along with the runs they belong to */
const COLF=['bTopN','bNearN','bFarN','bEndN'];
function setCollars(ch){const o={},nw={};COLF.forEach(f=>{o[f]=S[f]||0;nw[f]=ch[f]!=null?Math.max(0,ch[f]|0):o[f]});
  const ids=c=>{const m={};let n=0;COLF.forEach(f=>{for(let i=0;i<c[f];i++)m[f+i]='r'+(n++)});return m},A=ids(o),B=ids(nw),map={};for(const k in A)if(B[k])map[A[k]]=B[k];
  const re=/^r(\d+)([ab]?)$/;['bSize','bPos','bDuct','bWye','bLen','bCfm','bNote','bStat'].forEach(key=>{const src=S[key];if(!src||typeof src!=='object')return;const out={};for(const k in src){const m=k.match(re);if(!m){out[k]=src[k];continue}const t=map['r'+m[1]];if(t)out[t+m[2]]=src[k]}S[key]=out});
  COLF.forEach(f=>{S[f]=nw[f]})}
/* removing the duct you pick (the − on the System sheet takes off the last one added). A run's collar comes off the plenum and the runs after
   it on that face move up one, carrying everything marked on them (size, box position, condition, notes, wye, lengths, room airflow); a trunk
   takes its wye and both branches with it; a branch takes the wye off, and the run carries on to the other branch's box; a return comes off
   and the returns after it move up one. Each is one undo step, named (removeDuct) */
const RUNMAPS=['bSize','bPos','bDuct','bWye','bLen','bCfm','bNote','bStat'],RETMAPS=['bPos','bRetAt','bDuct','bStat','bNote','bLen','bCfm','bSize'];
function remapKeys(maps,re,fn){maps.forEach(key=>{const src=S[key];if(!src||typeof src!=='object')return;const out={};for(const k in src){const m=k.match(re);if(!m){out[k]=src[k];continue}const t=fn(m);if(t)out[t]=src[k]}S[key]=out})}
function delRun(id){const m=/^r(\d+)([ab]?)$/.exec(id);if(!m)return false;const base='r'+m[1],leg=m[2];
  if(leg){if(!(S.bWye||{})[base])return false;const pos=(S.bPos||{})[base+(leg==='a'?'b':'a')];remapKeys(RUNMAPS,/^(r\d+)([ab])$/,mm=>mm[1]===base?null:mm[0]);
    const w={...(S.bWye||{})};delete w[base];S.bWye=w;const bp={...(S.bPos||{})};delete bp['w'+m[1]];if(pos)bp[base]=pos;S.bPos=bp;return true}
  const T=takeoffs(),t=T.find(x=>x.id===base);if(!t)return false;const f=FACE_N[t.face],j=T.filter(x=>x.face===t.face).findIndex(x=>x.id===base);if(!f||j<0)return false;
  const o={};COLF.forEach(k=>{o[k]=S[k]||0});const nw={...o,[f]:Math.max(0,o[f]-1)},A={},Bn={};let n=0;COLF.forEach(k=>{for(let i=0;i<o[k];i++)A[k+i]='r'+(n++)});n=0;COLF.forEach(k=>{for(let i=0;i<nw[k];i++)Bn[k+i]='r'+(n++)});
  const map={};COLF.forEach(k=>{for(let i=0;i<o[k];i++){if(k===f&&i===j)continue;map[A[k+i]]=Bn[k+(k===f&&i>j?i-1:i)]}});
  remapKeys(RUNMAPS,/^r(\d+)([ab]?)$/,mm=>{const to=map['r'+mm[1]];return to?to+mm[2]:null});
  remapKeys(['bPos'],/^w(\d+)$/,mm=>{const to=map['r'+mm[1]];return to?'w'+to.slice(1):null});// a wye's own spot is kept under w and its run's number
  COLF.forEach(k=>{S[k]=nw[k]});return true}
function delRet(i){const mn=closetRet()||chaseOn()?1:0,n=S.bRet||0;if(n<=mn||!(i>=0&&i<n))return false;remapKeys(RETMAPS,/^g(\d+)$/,mm=>{const k=+mm[1];return k===i?null:'g'+(k>i?k-1:k)});S.bRet=n-1;return true}
function removeDuct(id){if(!AppCore)return;const run=/^r\d+[ab]?$/.test(id),p=run?pieceOf(id):null,nm=run?(p&&p.kind==='branch'?'branch':'duct')+' '+(p?p.n:''):'return '+(+id.slice(1)+1);let ok=false;
  AppCore.named(run?(p&&p.kind==='branch'?'Remove a branch':'Remove a duct'):'Remove a return',()=>{ok=run?delRun(id):delRet(+id.slice(1));if(ok){if(run){buildSel='';buildSub=''}render()}});
  if(ok){syncCore();toast(`Removed ${nm.trim()}. Undo puts it back.`)}}
/* + adds a supply run: the top of the plenum first (up to 4), then the sides in turn (up to 4 each), the end cap (2), then the top again (6).
   − takes off the last one added that way */
function ductStep(kind,d){if(kind==='sup'){const c={};COLF.forEach(f=>{c[f]=S[f]||0});
    if(d>0){if(c.bTopN<4)c.bTopN++;else if(Math.min(c.bNearN,c.bFarN)<4){if(c.bNearN<=c.bFarN)c.bNearN++;else c.bFarN++}else if(c.bEndN<2)c.bEndN++;else if(c.bTopN<6)c.bTopN++;else return}
    else{if(c.bEndN>0)c.bEndN--;else if(Math.max(c.bNearN,c.bFarN)>0){if(c.bFarN>=c.bNearN)c.bFarN--;else c.bNearN--}else if(c.bTopN>0)c.bTopN--;else return}
    setCollars(c)}
  else{const mn=closetRet()||chaseOn()?1:0,n=Math.max(mn,Math.min(3,(S.bRet||0)+d));if(n===S.bRet)return;S.bRet=n}
  tick();render()}
