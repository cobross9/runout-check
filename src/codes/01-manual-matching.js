/* ==================== Fault codes from the manuals (v169) ====================
   The Fault codes section shows the codes printed in the manuals for this job's units: the indoor and outdoor model numbers on the job and
   the model typed in Look up a model, and the thermostat's for a communicating system. A code is typed as the display shows it (it narrows
   as you type: letters, digits and leading zeros as typed, either name when a manual uses two, like EE0 / E0), or picked by its flashes on
   equipment whose manual uses flash codes. A code opens to the manual's own words for it, taken from the copy on this iPad by where the row
   sits on the page, the row itself cut from the page, a button that opens the page with the row marked, and Add to findings.
   RC_CODES (js/codes.js): the code tables read two ways, from each PDF's text and from a picture of each page by a separate helper, then
   checked (each code on the page it cites, the row count, one meaning per code and device). It holds only codes, pages, where each row and
   cell sits, and a hash of the row's words (to tell an edition apart), never the manuals' words: those come from the copy here.
   Manuals added here that aren't in it are read on the iPad (auto-found) and stay labelled so until confirmed. */
const FC={q:'',flash:'',open:'',scope:'job',docs:{},items:{},words:{},scan:[],scanning:false,mark:null,auto:[]};
const FC_DEV={i:'Indoor unit',o:'Outdoor unit',t:'Thermostat',u:'Device not given'};
// where the code shows: a thermostat's manual lists the codes the thermostat shows, each about a unit
const fcDevName=e=>e.man&&e.man.ts&&e.dev!=='t'&&e.dev!=='u'?'Thermostat, for the '+FC_DEV[e.dev].toLowerCase():FC_DEV[e.dev];
const FC_ROLE={meaning:'Meaning',cause:'Cause',action:'What to do',symptom:'Symptom',severity:'Severity',device:'Device',other:''};
const FC_WHY={words:'the PDF\'s text and the page picture read some words differently',rows:'the two readings counted a different number of rows in this table',
  dev:'the two readings named a different device',kind:'the two readings disagree on display or flash code',flash:'the two readings counted different flashes',
  nopic:'the page picture reading didn\'t find this row',code:'the code\'s letters on the page didn\'t match',box:'the row\'s area on the page also takes in other words',
  col:'a column couldn\'t be matched between the two readings',other:'a check failed'};
const fcLib=()=>(window.RC_CODES&&Array.isArray(window.RC_CODES.man))?window.RC_CODES.man:[];
const fcKey=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fcBox=b=>Array.isArray(b)&&b.length===4?b.map(v=>v/10000):null;
// symbol-font letters (U+F0xx) are the ASCII letter they stand for: some manuals print their display's characters in one
const fcNorm=s=>String(s||'').normalize('NFKC').replace(/[-]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xF000));
function fcFnv(s){let h=0x811c9dc5;for(const ch of new TextEncoder().encode(s)){h^=ch;h=Math.imul(h,0x01000193)>>>0}return ('0000000'+h.toString(16)).slice(-8)}
// a row's words, as a check value: its letters and digits word by word, sorted (so line order and spacing can't change it), hashed
const fcHash=t=>fcFnv(fcNorm(t).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join(' '));
// a manual's fingerprint: its page count and its first two pages' letters and digits, hashed (a scanned one, its size too)
async function fcFingerprint(doc,size){let s='';for(let p=1;p<=Math.min(2,doc.numPages);p++){const pg=await doc.getPage(p);const tc=await pg.getTextContent();
  s+=tc.items.map(it=>typeof it.str==='string'?fcNorm(it.str):'').join('');pg.cleanup()}
  s=s.replace(/[^A-Za-z0-9]/g,'');return doc.numPages+':'+fcFnv(s)+(s.length<50?':'+size:'')}
// the lines of a cell as one paragraph: a word broken over two lines joined back ("continu -" / "ous"), a hyphen kept where it is one ("R-" / "32")
// a cell's lines as the manual prints them: a line that starts a new item (a capital after a line that ends one, a bullet, a number)
// keeps its own line; a sentence carried onto the next line is joined back up, and a word broken with a hyphen too
const FC_JOINW=/(?:^|\s)(?:and|or|the|of|to|a|an|with|for|in|on|at|by|is|are|if|from|than|that|not|no)$/i;
const fcFlow=t=>String(t||'').split('\n').reduce((a,l)=>{l=l.trim();if(!l)return a;if(!a)return l;
  if(/\w\s-$/.test(a)&&/^[a-z]/.test(l))return a.replace(/\s-$/,'')+l;if(/\w-$/.test(a))return a+l;
  const item=/^[\u2022\u25cf\u25aa\u25e6\u2013\u2014*\-]\s?/.test(l)||/^\d{1,2}[.)]\s/.test(l)||(/^[A-Z]/.test(l)&&!/[,;:(\/&]$/.test(a)&&!FC_JOINW.test(a));
  return a+(item?'\n':' ')+l},'');
const fcLine=t=>fcFlow(t).replace(/\n/g,' ');

/* ---- which manuals are for this job ---- */
function fcModels(){const out=[],add=(v,w)=>{const k=fcKey(v);if(k.length>=3&&!out.some(x=>x.k===k))out.push({k,v:String(v).trim().toUpperCase(),w})};
  add(S.uModelI,'indoor');add(S.uModelC,'indoor');add(S.uModelO,'outdoor');const q=$('q');if(q&&q.value.trim())add(q.value,'look');return out}
// a model number is covered by a family the way Look up a model matches one: the model starts with it, or shares its first 7, or is it;
// a model being typed (4 or more), by the family starting with it
const fcCp=(x,y)=>{let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i};
const fcCovers=(fams,k,typed)=>(fams||[]).some(f=>{const t=fcKey(f);if(t.length<3)return false;return t===k||(t.length>=4&&k.startsWith(t))||fcCp(t,k)>=7||(typed&&k.length>=4&&t.startsWith(k))});
// the copy of a checked manual on this iPad: the same file (its fingerprint), whether it came from the button or from Files
function fcLocalFor(man){return LM.list.find(m=>m.status==='ready'&&m.fpr&&m.fpr===man.fpr)||null}
const fcSrcOf=i=>String(MAN_LIB[i][4]).replace(/^~(\d+):/,(x,n)=>MAN_LIB_P[+n]||'');
function fcLibIndex(man){if(!man||!man.src)return -1;return MAN_LIB.findIndex((m,i)=>fcSrcOf(i)===man.src)}
// the manuals in play: the checked ones covering the job's models, and the ones added here, by their own prefixes
function fcManuals(){const ms=fcModels(),all=FC.scope==='all'||!ms.length,out=[];
  fcLib().forEach(man=>{const hit=all?null:ms.find(x=>fcCovers(man.fam,x.k,x.w==='look'));if(all||hit)out.push({man,lm:fcLocalFor(man),why:hit})});
  LM.list.forEach(m=>{if(m.status!=='ready'||out.some(o=>o.lm===m))return;if(m.fpr&&fcLib().some(man=>man.fpr===m.fpr))return;
    const hit=all?null:ms.find(x=>fcCovers(m.fams,x.k,x.w==='look'));if((all||hit)&&FC.auto.some(a=>a.m===m.id))out.push({man:null,lm:m,why:hit})});
  return out}
// every code of those manuals: a code a manual prints in two tables for the same device (a long troubleshooting table and the short list
// on the wiring diagram, say) is one line, the fuller table first
function fcEntries(){const raw=[];
  fcManuals().forEach(o=>{if(o.man){(o.man.tabs||[]).forEach(t=>(t.rows||[]).forEach(r=>raw.push({key:o.man.k+'|'+t.p+'|'+r.c+'|'+r.h,man:o.man,lm:o.lm,t,r,
      code:String(r.c),al:(r.a||[]).map(String),p:t.p,ap:r.ap||0,dev:t.dev||'u',kind:t.kind||'d',pur:t.pur||'fault',fl:r.f||0,st:r.s==='v'?'verified':'check',y:r.y||[]})))}
    else FC.auto.filter(a=>a.m===o.lm.id).forEach(a=>raw.push({key:'L:'+a.m+'|'+a.p+'|'+a.i,man:null,lm:o.lm,a,code:String(a.c),al:[],p:a.p,dev:a.dev||'u',kind:a.kind||'d',pur:'fault',fl:a.fl||0,st:a.st==='ok'?'confirmed':'auto',y:a.why||[]}))});
  const ok=fcOk();raw.forEach(e=>{if(e.dev==='u'&&ok['d:'+e.key])e.dev=ok['d:'+e.key]});
  const by=new Map(),out=[];
  raw.forEach(e=>{const g=(e.man?e.man.k:'L:'+e.lm.id)+'|'+e.dev+'|'+fcKey(e.code);if(e.dev==='u'||!by.has(g)){const x={...e,others:[]};by.set(e.dev==='u'?g+'|'+e.key:g,x);out.push(x)}else by.get(g).others.push(e)});
  out.forEach(e=>{if(!e.others.length||!e.t)return;const all=[{...e,others:[]},...e.others].sort((a,b)=>(b.t?b.t.cols.length:0)-(a.t?a.t.cols.length:0)||a.p-b.p);
    Object.assign(e,all[0],{others:all.slice(1)})});
  // the same code with the same words (the same hash) for the same device in several manuals: one line, the copy on this iPad (or the
  // verified one) first, the other manuals named in it
  const sameW=new Map(),fin=[];
  out.forEach(e=>{e.also=[];if(!e.man||!e.r){fin.push(e);return}const g=e.dev+'|'+fcKey(e.code)+'|'+[e,...e.others].map(x=>x.r?x.r.h:'').join(',');
    if(e.dev!=='u'&&sameW.has(g))sameW.get(g).also.push(e);else{sameW.set(g,e);fin.push(e)}});
  fin.sort((a,b)=>(a.pur==='status')-(b.pur==='status'));
  return fin.map(e=>{if(!e.also.length)return e;const all=[e,...e.also],pick=all.find(x=>x.lm&&x.st==='verified')||all.find(x=>x.lm)||all.find(x=>x.st==='verified')||e;
    return {...pick,also:all.filter(x=>x!==pick).map(x=>({...x,also:[]}))}})}
const fcOk=()=>{try{return JSON.parse(localStorage.getItem('runout-fc-ok')||'{}')||{}}catch(e){return {}}};
function fcStatus(e){if(e.st==='check'&&fcOk()[e.key])return 'confirmed';return e.st}
// typed: the code (or its other name) starts with what's typed, as typed but for case and spaces
function fcMatch(e){const q=fcKey(FC.q);if(FC.flash){if(String(e.fl||'')!==FC.flash)return false}
  if(!q)return true;return [e.code,...e.al].some(c=>fcKey(c).startsWith(q))}

