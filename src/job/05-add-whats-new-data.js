/* ==================== (v198) Add what's new: what the file has that this device doesn't, keeping what was done here ====================
   From the user: he gathers on his phone and finishes on his iPad, and Sends more than once. Add what's new (for a file of the house on
   screen; it took the place of Add photos only) brings in what the file has that this device doesn't and keeps what was done here.
   What it looks at, system by system (matched by their ids, bUid): gathered things (readings, scans, unit types, statuses, notes, fault
   codes, the outdoor unit's record and quick picks, equipment set on its card, the attic, plenum and filter condition, duct statuses, the
   Runout screen's single duct) and, as this device's by default, the setup and the names (AW_D). The drawing, Our Design and the option
   sheet (AW_B; the file's Our Design) are never touched. A system the file has and this device doesn't is added whole (six at most).
   The saved copy (runout-base:<house id>): the house record of the last file brought in by Replace or Add what's new, and its photos'
   tags; never a photo. With it each thing is three-way: the file unchanged since then keeps this device's; this device unchanged since
   then takes the file's; both changed goes on the list of differences. Without it (a house never brought in, or brought in before v198),
   this device at the starting value takes the file's, the file at the starting value keeps this device's, and anything else is listed.
   A file older than the saved copy lists every difference, this device's value picked. On the list the file's value is picked for
   gathered things, this device's for setup and names, and for a note changed on both, both joined (this device's first, then ' · ').
   Linked things are one line: a card's model, serial, year and brand with what the scan fills (unit type, tons, refrigerant, stages; the
   furnace's or air handler's heat, efficiency, input, blower and width), and the capacitor's size, readings, test and the marks they set.
   A status, condition or note for a duct this device doesn't have is left out and counted. Fault codes are added, never removed.
   Photos: added by id (ones deleted here come back; counted as not on this device); a tag changed in the file goes through the same three
   ways. All photos in the file count as sent (jpMarkOpened), as with Replace. The house change is one undo step ("Add what's new") in the
   top bar's Undo; right after, the panel's Undo Add what's new also takes back the photos and tags it brought, until anything else
   changes. The saved copy goes when the house's photos are all cleared (jpDel) */
const AW_LABEL='Add what’s new',AW_BASE='runout-base:',AW_MAXU=6;
const AW_D=new Set(['uName','avail','rated','bcfm','cfmTon','zones','bypass','zcall','bset','satemp','mode']);
const AW_B=new Set(['bRet','bRetType','bTrans','bTakeoffs','bDist','bRuns','bPlenL','bPlenH','bPlenStock','bRetL','bRetH','bFiltW','bFiltH','bFiltD','bCabSize','bPos','bSize','bRetD','bFlexR','bWye','bLen','bCfm','bLoc','bRetChase','bChaseHook','bChase','bChaseMat','bRetAt','bTopN','bTopS','bNearN','bNearS','bFarN','bFarS','bEndN','bEndS','bOpt','bUid']);
const AW_GRP={O:['uModelO','uSerialO','uYearO','uBrandO','sysType','tons','refr','stages'],I:['uModelI','uSerialI','uYearI','uBrand','uBrandX','bHeat','bEff','gAfue','gIn','bBlower','bCabW'],C:['uModelC','uSerialC','uYearC','uBrandC']};
const AW_GN={O:'Outdoor unit: model, serial, year, brand, type, tons, refrigerant, stages',I:'Furnace or air handler: model, serial, year, brand, heat, efficiency, input, blower, width',C:'Coil: model, serial, year, brand'};
const AW_CAP=['cH','cF','cTol','cV','rH','rF','cM','aH','vH','aF','vF','cAuto'],AW_IN=new Set(Object.values(AW_GRP).flat()),AW_MAPS=['bStat','bNote','bDuct'];
const AW_HOUSE=Object.keys(S_INIT).filter(k=>!UNITKEYS.includes(k)&&!/^brandFin/.test(k)&&!['units','unitIx','hid','jobName','bLockDucts',...CALL_K].includes(k));
const AW_LAB={cRated:'Capacitor check: rated µF',cMeas:'Capacitor check: measured µF',cAmps:'Capacitor check: amps',cVolts:'Capacitor check: volts',gIn:'Gas input',gSec:'Gas meter seconds',gAfue:'AFUE',gRise:'Temperature rise',gRiseLo:'Rated rise, low',gRiseHi:'Rated rise, high',
  psuc:'Suction pressure',phead:'Head pressure',odt:'Outdoor temperature',rat:'Return air temperature',tsuc:'Suction line temperature',tliq:'Liquid line temperature',tdis:'Discharge temperature',camp:'Compressor amps',rla:'RLA',lra:'LRA',inrush:'Inrush amps',
  sup:'Supply static',ret:'Return static',fdrop:'Filter drop',cdrop:'Coil drop',meter:'Metering device',mode:'Mode',uName:'System name',jobName:'Job name',callN:'Customer name',callA:'Address',callR:'Reason for the call',bOrient:'Furnace or air handler position',bFlow:'Which way the air leaves',bFilter:'Filter',bFiltCond:'Filter condition',
  bCoil:'Coil type',bSec:'Secondary drain protection',bMeter:'Metering device (drawing)',bDrainValve:'Drain valve',bVent:'Vent',bStand:'Stand',bAttic:'Attic',bPlenC:'Plenum condition',bPsSrc:'Static pressure: measured or estimated',uFinish:'Cabinet colour',
  fin:'Outdoor unit colour',pad:'Pad',wall:'Distance from the wall',gut:'Gutter',cov:'Suction line insulation',run:'How the line set runs',disc:'Disconnect',surge:'Surge protector',hs:'Hard start kit',wind:'Line set wind',tie:'Tie-downs',comp:'Compressor kind',side:'Sides'};
const AW_STAT={ok:'Good',attn:'Needs attention',missing:'Missing'};
/* the saved copy */
const awBaseRaw=h=>{try{return localStorage.getItem(AW_BASE+h)}catch(e){return null}};
function awBaseGet(h){const r=awBaseRaw(h);if(!r)return null;try{const o=JSON.parse(r),H=rdOld(isObj(o)&&typeof o.house==='string'?JSON.parse(o.house):null);// (v205) the old starting numbers count as empty here too
  return isObj(H)&&H.hid===h?{made:typeof o.made==='string'?o.made:'',at:+o.at||0,H,tags:isObj(o.tags)?o.tags:{},size:r.length}:null}catch(e){return null}}
function awBasePut(h,P){const tags={};P.photos.forEach(p=>{if(p.k==='job')tags[p.id]=[p.u,p.sel,p.sub,p.tn]});
  try{localStorage.setItem(AW_BASE+h,JSON.stringify({v:1,at:Date.now(),made:P.made||'',house:P.bj,tags}));return true}catch(e){return false}}
function awBaseSet(h,raw){try{if(raw==null)localStorage.removeItem(AW_BASE+h);else localStorage.setItem(AW_BASE+h,raw)}catch(e){}}
/* the saved copy goes back and forth with the top bar's Undo and Redo of Add what's new: each step that changed the house keeps the copy
   it replaced (in memory, as the history is; a Replace or Put back, which start the history over, clear it) */
const AW_HIST={u:[],r:[]};
function awHistStep(dir){const from=dir<0?AW_HIST.u:AW_HIST.r,to=dir<0?AW_HIST.r:AW_HIST.u,e=from.pop();if(!e)return;to.push({h:e.h,raw:awBaseRaw(e.h)});awBaseSet(e.h,e.raw)}
/* blank is blank: '' and missing are the same */
const awN=v=>v===undefined||v===null||v===''?null:v,awK=v=>JSON.stringify(Array.isArray(v)?v.map(awN):awN(v)),awEq=(a,b)=>awK(a)===awK(b);
const awClone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
/* each system as one object (the one on screen read from the top of the record, where it lives) */
function awUnits(o){const top={};UNITKEYS.forEach(k=>{if(k in o)top[k]=o[k]});
  if(Array.isArray(o.units)&&o.units.length){const U=awClone(o.units),i=Math.max(0,Math.min(U.length-1,o.unitIx|0));U[i]=awClone(top);return U}return [awClone(top)]}
const awDuctKey=k=>/^(r\d+[ab]?|ret)$/.test(k);
function awDucts(u){const n=['bTopN','bNearN','bFarN','bEndN'].reduce((a,k)=>a+(+u[k]||0),0),s=new Set(['ret']),W=isObj(u.bWye)?u.bWye:{};
  for(let i=0;i<n;i++){s.add('r'+i);if(W['r'+i]){s.add('r'+i+'a');s.add('r'+i+'b')}}return s}
/* one system's things: key -> {v, cls 'G' gathered | 'D' this device's, st its starting value, cat 'rd' reading | 'sc' scan | 'x'} */
function awItems(u){const M=new Map(),put=(k,v,cls,st,cat)=>M.set(k,{v:awClone(v),cls,st,cat});
  UNITKEYS.forEach(k=>{if(AW_B.has(k)||AW_IN.has(k)||AW_MAPS.includes(k)||k==='bCodes'||k==='bOut')return;put('f:'+k,u[k],AW_D.has(k)?'D':'G',S_INIT[k],JOB_RD.includes(k)?'rd':'x')});
  for(const g in AW_GRP)put('g:'+g,AW_GRP[g].map(k=>u[k]),'G',AW_GRP[g].map(k=>S_INIT[k]),'sc');
  const o=isObj(u.bOut)?u.bOut:OUT_DEF,q=isObj(o.q)?o.q:{},st=isObj(u.bStat)?u.bStat:{};
  Object.keys(OUT_DEF).forEach(k=>{if(k!=='q'&&!AW_CAP.includes(k))put('o:'+k,o[k],'G',OUT_DEF[k],'x')});
  put('g:cap',AW_CAP.map(k=>o[k]).concat([q.ocap,st.ocap]),'G',AW_CAP.map(k=>OUT_DEF[k]).concat([null,null]),'rd');
  Object.keys(q).forEach(k=>{if(k!=='ocap')put('q:'+k,q[k],'G',null,'x')});
  AW_MAPS.forEach(m=>{const L=isObj(u[m])?u[m]:{};Object.keys(L).forEach(k=>{if(!(m==='bStat'&&k==='ocap'))put(m+':'+k,L[k],'G',null,'x')})});
  return M}
function awSet(u,key,v){const i=key.indexOf(':'),t=key.slice(0,i),k=key.slice(i+1),mapPut=(m,kk,x)=>{const L={...(isObj(u[m])?u[m]:{})};if(awN(x)==null)delete L[kk];else L[kk]=awClone(x);u[m]=L};
  if(t==='f'){u[k]=awClone(v);return}
  if(t==='g'&&k==='cap'){const o={...(isObj(u.bOut)?u.bOut:awClone(OUT_DEF))};AW_CAP.forEach((kk,j)=>{o[kk]=v[j]==null?OUT_DEF[kk]:v[j]});const q={...(isObj(o.q)?o.q:{})};if(awN(v[12])==null)delete q.ocap;else q.ocap=v[12];o.q=q;u.bOut=o;mapPut('bStat','ocap',v[13]);return}
  if(t==='g'){AW_GRP[k].forEach((kk,j)=>{u[kk]=v[j]==null?awClone(S_INIT[kk]):awClone(v[j])});return}
  if(t==='o'){u.bOut={...(isObj(u.bOut)?u.bOut:awClone(OUT_DEF)),[k]:awClone(v)};return}
  if(t==='q'){const o={...(isObj(u.bOut)?u.bOut:awClone(OUT_DEF))},q={...(isObj(o.q)?o.q:{})};if(awN(v)==null)delete q[k];else q[k]=awClone(v);o.q=q;u.bOut=o;return}
  if(AW_MAPS.includes(t))mapPut(t,k,v)}
/* the words for a thing and its value */
function awFieldName(k){if(AW_LAB[k])return AW_LAB[k];try{const l=document.querySelector(`label[for="${k}"]`);const t=l&&l.firstChild&&l.firstChild.nodeType===3?l.firstChild.textContent.replace(/[,:]\s*$/,'').trim():'';if(t)return t}catch(e){}return k}
const awPartName=k=>k==='ret'?'Return duct':/^r\d+[ab]?$/.test(k)?'Duct '+(parseInt(k.slice(1),10)+1)+(/[ab]$/.test(k)?k.slice(-1).toUpperCase():''):(COMP[k]&&COMP[k].n)||k;
function awLabel(key){const i=key.indexOf(':'),t=key.slice(0,i),k=key.slice(i+1);
  if(t==='f'||t==='h')return awFieldName(k);if(t==='g')return k==='cap'?'Capacitor: size, readings, test and its marks':AW_GN[k];if(t==='o')return 'Outdoor unit: '+awFieldName(k).replace(/^./,c=>c.toLowerCase());
  if(t==='q')return awPartName(k)+': what’s wrong';if(t==='bStat')return awPartName(k)+': status';if(t==='bNote')return awPartName(k)+': note';if(t==='bDuct')return awPartName(k)+': condition';if(t==='p')return 'Photo tag';return key}
function awCapSay(v){const o={};AW_CAP.forEach((k,i)=>{o[k]=awN(v[i])});const two=(a,b)=>a==null&&b==null?'':(a==null?'–':a)+(b==null?'':'/'+b),sz=two(o.cH,o.cF),rd=two(o.rH,o.rF),run=two(o.aH,o.aF),vt=two(o.vH,o.vF),q=awN(v[12]);
  const s=[sz?`${sz} µF ±${o.cTol}% ${o.cV} V`:'no size',rd?'read '+rd+' µF':'',run?'running '+run+' A at '+(vt||'–')+' V':'',q?'marked '+String(q).split(',').join(', '):''].filter(Boolean);return s.join(' · ')}
function awSay(key,v){const t=key.slice(0,key.indexOf(':'));if(key.endsWith('g:cap')||key==='g:cap')return awCapSay(v);if(Array.isArray(v)){const s=v.map(awN).filter(x=>x!=null&&typeof x!=='object').map(String);return s.length?s.join(' · '):'blank'}
  v=awN(v);if(v==null)return 'blank';if(t==='bStat'&&AW_STAT[v])return AW_STAT[v];if(t==='q')return String(v).split(',').join(', ');
  if(isObj(v)){const s=Object.entries(v).filter(([,x])=>awN(x)!=null&&typeof x!=='object').map(([a,x])=>a+' '+x);return s.length?s.join(', '):'blank'}
  if(typeof v==='boolean')return v?'yes':'no';return String(v)}
const awSysName=(u,i)=>String((u&&u.uName)||'').replace(/[<>]/g,'').trim()||'System '+(i+1);
