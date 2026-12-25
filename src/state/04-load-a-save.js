function fixEnums(o){for(const k in ENUMS)if(k in o&&!ENUMS[k].includes(String(o[k])))o[k]=S_INIT[k];if('bOut' in o)o.bOut=outClean(o.bOut);if('bPlenC' in o)o.bPlenC=plenClean(o.bPlenC);
  for(const k in NUMR)if(k in o&&fin(o[k])){const [a,b,int]=NUMR[k],v=Math.min(b,Math.max(a,o[k]));o[k]=int?Math.round(v):v}
  for(const k in MAPSHAPE){const m=o[k];if(!isObj(m))continue;for(const id of Object.keys(m))if(NOKEY.has(id)||!MAPSHAPE[k](m[id]))delete m[id]}
  const a=o.bAttic;if(isObj(a)){for(const k in ATT_ENUMS)if(k in a&&!ATT_ENUMS[k].includes(String(a[k])))delete a[k];if('vent' in a&&!isObj(a.vent))delete a.vent;for(const k of ['inch','target','area'])if(k in a&&!fin(a[k]))delete a[k]}return o}
const ATT_ENUMS={head:['vlow','tight','avg','roomy','spacious'],ins:['fg','cell','batt','rock','none'],rb:['none','deck','foil','paint'],foam:['none','open','closed'],joist:['2x4','2x6']};// the attic's choices (the tables they label come further down)
/* loading a save: start from the defaults and take only what checks out (below), then bring older saves forward. A function, so the AFTER
   scenario's copy (AppCore) goes through exactly the same steps as the house as found */
// a save (or a system in one) that says nothing about its ducts was made when a house started with six runs and a return: it opens with them
const OLD_DUCTS={bTopN:4,bNearN:1,bFarN:1,bEndN:0,bRet:1},ductless=o=>isObj(o)&&Object.keys(o).length>0&&!['bTopN','bNearN','bFarN','bEndN','bRet'].some(k=>k in o);
/* (v205) up to v204 a system started at 160 and 300 psig, 95 °F outside and 78 °F return, and saved them as if they had been measured. In a house an older version saved, a system with exactly those four and
   no other reading taken on Diagnose had none, so it comes in empty. A number off a plate (RLA, LRA, the gas input, a capacitor's rated µF) is no reading: the label reader and a model number fill some in.
   RD_MARK is on every house this version has loaded: from there on, whatever is in the boxes was put there. It goes by the name hang, a setting from long ago that every older version throws away as it loads
   a house, so a house an older version saved last never carries it */
const RD_MARK='v205',RD_OLD={psuc:160,phead:300,odt:95,rat:78},RD_TAKEN=['rwb','tsuc','tliq','tdis','camp','inrush','dt','cMeas','cAmps','cVolts','gSec','gRise'];
const rdStart=u=>{if(isObj(u)&&Object.keys(RD_OLD).every(k=>u[k]===RD_OLD[k])&&!RD_TAKEN.some(k=>u[k]>0))RD3.forEach(k=>{u[k]=null});return u};
function rdOld(h){if(isObj(h)&&h.hang!==RD_MARK){rdStart(h);if(Array.isArray(h.units))h.units.forEach(rdStart)}return h}
function loadSaved(saved){for(const k of Object.keys(S))delete S[k];Object.assign(S,JSON.parse(JSON.stringify(S_INIT)));if(!isObj(saved))saved={};
const base=ductless(saved)?{...S_INIT,...OLD_DUCTS}:S_INIT;if(base!==S_INIT)Object.assign(S,OLD_DUCTS);
fixInto(S,saved,base);fixEnums(S);if(Array.isArray(S.units))S.units=S.units.filter(isObj).map(u=>fixEnums(fixInto(ductless(u)?{...OLD_DUCTS}:{},u,ductless(u)?{...S_INIT,...OLD_DUCTS}:S_INIT)));
if(![1,2,3.4,5.2].includes(S.stretch))S.stretch=1;if(S.sag==null)S.sag=0;if(S.cut==null)S.cut=0;if(saved.path==null){S.path=saved.collar==='jbox'?'sub':saved.collar==='trunk'?'trunk':'plenum'}if(S.cfmTon==null)S.cfmTon=350;if(S.zones==null){S.zones=1;S.bypass='baro';S.zcall='all';S.bset=0.40;S.satemp=0}
if(S.refr==null)Object.assign(S,{refr:'410',sysType:'ac',stages:'u',meter:'txv',psuc:null,phead:null,odt:null,rat:78,rwb:0,tsuc:0,tliq:0,tdis:0,camp:0,rla:0,lra:0,inrush:0,dt:0});if(S.rwb==null)S.rwb=0;if(S.mode==null)Object.assign(S,{mode:'cool',cRated:0,cMeas:0,cAmps:0,cVolts:0});if(S.gIn==null)Object.assign(S,{gIn:0,gDial:1,gSec:0,gHv:1030,gAfue:80,gRise:0,gRiseLo:35,gRiseHi:65});if(S.bCabSize==null)S.bCabSize='20x25';if(S.bFiltD==null)S.bFiltD=5;if(!S.bPos||typeof S.bPos!=='object')S.bPos={};if(!S.bSize||typeof S.bSize!=='object')S.bSize={};if(S.bRetD==null)S.bRetD=0;if(S.bFlexR==null)S.bFlexR='8';if(S.bEff==null)S.bEff='80';if(S.bSec==null)S.bSec='pan';if(saved.bMeter==null)S.bMeter=S.meter==='piston'?'piston':'txv';if(S.bDrainValve==null)S.bDrainValve=0;if(!S.bStat||typeof S.bStat!=='object')S.bStat={};if(!S.bNote||typeof S.bNote!=='object')S.bNote={};if(!S.bDuct||typeof S.bDuct!=='object')S.bDuct={};['bWye','bLen','bCfm'].forEach(k=>{if(!S[k]||typeof S[k]!=='object')S[k]={}});if(S.bPsSrc==null)S.bPsSrc='est';if(!S.bAttic||typeof S.bAttic!=='object')S.bAttic={head:'avg',ins:'fg',inch:14,vent:{soffit:1,box:1},rb:'none',foam:'none',target:38,joist:'2x4'};if(S.bLoc==null)S.bLoc=S.bOrient==='horiz'?'attic':'closet';if(S.bRetChase==null)S.bRetChase=0;if(!S.bChaseHook)S.bChaseHook='butt';if(!S.bChase)S.bChase='10x24';if(!S.bChaseMat)S.bChaseMat='metal';if(!S.bRetAt||typeof S.bRetAt!=='object')S.bRetAt={};if(S.bDuctV!==2){if(S.bDuct&&(S.bAttic||{}).head==='tight')for(const k in S.bDuct){const r=S.bDuct[k];if(r&&r.x==='ok'&&r.q==null)r.q='round'}S.bDuctV=2}if(S.bLockDucts==null)S.bLockDucts=0;if(S.bCoil==='uncasedA')S.bCoil='casedA';if(/^cab[145]$/.test(S.bFilter)){S.bFiltD=Number(S.bFilter.slice(3));S.bFilter='cab';if(S.bFiltD>1){S.bFiltW=S.bCabSize==='16x25'?16:S.bCabSize==='24x25'?24:20;S.bFiltH=25}}if(S.bFlow==null)Object.assign(S,{bFlow:'left',bCabW:0,bPlenL:36,bPlenH:20,bRetL:24,bRetH:20,bFiltW:20,bFiltH:25,bTopN:4,bTopS:6,bNearN:1,bNearS:7,bFarN:1,bFarS:7,bEndN:0,bEndS:8});if(S.bOrient==null)Object.assign(S,{bOrient:'horiz',bHeat:'gas',bFilter:'grille1',bFiltCond:'clean',bRet:1,bRetType:'flex',bTrans:1,bCoil:'casedA',bTakeoffs:6,bDist:'spider',bRuns:8,bBlower:'psc'});delete S.hang;
if((S.brandFinV||0)<3){const bf={...(S.brandFin||{})};if((S.brandFinV||0)<2)bf.goodman='dblue';[['carrier','taupe'],['trane','green2'],['amana','dblue']].forEach(([b,f])=>{if(!bf[b])bf[b]=f});S.brandFin=bf;S.brandFinV=3}
if((S.brandFinV||0)<4){const bf={...(S.brandFin||{})};['rheem','ruud'].forEach(b=>{if(!bf[b])bf[b]='charcoal'});S.brandFin=bf;S.brandFinV=4}// Rheem and Ruud: the warm dark gray of their factory touch-up paint
if((S.brandFinV||0)<5){const bf={...(S.brandFin||{})};if(!bf.lennox||bf.lennox==='dbeige')bf.lennox='lgray';S.brandFin=bf;S.brandFinV=5}// (v164) Lennox gray, from the user's photos
if((S.brandFinV||0)<6){const bf={...(S.brandFin||{})};[['goodman','dblue','ggray'],['carrier','taupe','cgray'],['trane','green2','tgray'],['amana','dblue','agray'],['ruud','charcoal','rgray']].forEach(([b,o0,n])=>{if(!bf[b]||bf[b]===o0)bf[b]=n});S.brandFin=bf;S.brandFinV=6}// (v164) each maker's own colors, from their photos
{const feet=u=>{if(u&&u.bStand!=null&&![0,6,9].includes(Number(u.bStand)))u.bStand=9};feet(S);if(Array.isArray(S.units))S.units.forEach(feet)}// heater feet come 6" or 9"
{const noDown=u=>{if(u&&u.bOrient==='down'){u.bOrient='up';u.bLoc='closet'}};noDown(S);if(Array.isArray(S.units))S.units.forEach(noDown)}// no downflows: a saved one comes back as an upflow in the closet
if(Array.isArray(S.units))S.units=S.units.filter(isObj).slice(0,6);if(!Array.isArray(S.units)||!S.units.length){S.units=[unitSnap()];S.unitIx=0}S.unitIx=Math.max(0,Math.min(S.units.length-1,S.unitIx|0));
if(saved.hang!==RD_MARK)rdOld(S);S.hang=RD_MARK;
S.jobName=jobNameClean(S.jobName);callTidy(S);}// (v199) the call card: three plain lines// (v194) the job's own name, typed by the tech
// (v194) a job name: plain words on one line, no markup, at most 60 characters
/* (v199) the call card's three fields: plain words, no markup; the reason may run longer */
const CALL_K=['callN','callA','callR'],CALL_MAX={callN:80,callA:160,callR:300};
function callClean(v,k){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,CALL_MAX[k]||80):''}
function callTidy(o){CALL_K.forEach(k=>{o[k]=callClean(o[k],k)})}
function callBlank(o){CALL_K.forEach(k=>{o[k]=''})}
function jobNameClean(v){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,60):''}
loadSaved(saved);
// v149: the house has its own id (hid) and each system its own (bUid), so a photo stays with its house and its system even when another
// system is removed or put back. An older save gets them here, before the history starts, so every state it holds has them; the first
// render's save writes them down
const freshId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// (v194) a function, so a job opened from a file goes through the same steps
function houseIds(){if(!S.hid)S.hid=freshId('h');if(!S.bUid)S.bUid=freshId('u');const seen=new Set([S.bUid]);
  if(Array.isArray(S.units))S.units.forEach((u,i)=>{if(!u)return;if(i===S.unitIx)u.bUid=S.bUid;else{if(!u.bUid||seen.has(u.bUid))u.bUid=freshId('u');seen.add(u.bUid)}})}
houseIds();
// v154: a purifier's line still in the old words says what it does for the plenum too (words he's changed stay his)
{const OLD='Cleaner air in every room, and a cleaner coil and ducts that keep working the way they should.',NEW='Cleaner air in every room, and it helps keep mold off the coil and out of the plenum, where the air is cool and damp.';
  const fix=u=>{try{if(u&&u.bOpt&&Array.isArray(u.bOpt.o))for(const o of u.bOpt.o)for(const it of (o&&o.it||[]))if(it&&it.k==='a:purifier'&&it.t2===OLD)it.t2=NEW}catch(e){}};fix(S);if(Array.isArray(S.units))S.units.forEach(fix)}
