/* what comes out of storage is only trusted as far as it matches the defaults: a number where a number goes (a numeric string is read as one),
   a string where a string goes, a plain object where one goes, and the few prototype-shaped keys never copied. Anything else falls back to the
   default, so a save from another version, a half-written one, or a hand-edited one can't take the app down */
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),NOKEY=new Set(['__proto__','constructor','prototype']);
/* (v205) the three readings that start empty: a number, or null until it's entered (0 °F outside is a real reading). The refrigerant part isn't answered, copied or counted before all three are in */
const RD3=['psuc','phead','odt'],rdIn=u=>RD3.every(k=>u[k]!=null);
function fixVal(k,v,d){const e=RD3.includes(k);if(d==null&&!e)return v;if(e||typeof d==='number'){const n=typeof v==='number'?v:typeof v==='string'&&v.trim()!==''?Number(v):typeof v==='boolean'?+v:NaN;return Number.isFinite(n)?n:e?null:d}
  if(typeof d==='string')return typeof v==='string'?v.slice(0,400):typeof v==='number'||typeof v==='boolean'?String(v):d;
  if(typeof d==='boolean')return !!v;if(Array.isArray(d))return Array.isArray(v)?v:d.slice();if(isObj(d))return isObj(v)?v:JSON.parse(JSON.stringify(d));return v}
function fixInto(t,o,defs){if(!isObj(o))return t;for(const k of Object.keys(o)){if(NOKEY.has(k))continue;t[k]=fixVal(k,o[k],defs[k])}return t}
/* the choices a setting can hold; a value from outside that list (another version's, or a mangled one) goes back to the default */
const ENUMS={mat:['flex','metal','rect','board'],path:['plenum','wye','sub','trunk'],wyeLeg:['branch','main'],boot:['ceil','b90','str','end'],bypass:['baro','dump','none'],zcall:['all','one'],
  refr:['410','454','32','22','407'],sysType:['ac','hp'],stages:['1','2','v','u'],meter:['txv','piston'],mode:['cool','heat'],bOrient:['up','horiz','down'],bHeat:['gas','ah','ahhp'],bFilter:['none','grille1','cab'],
  bFiltCond:['clean','dirty'],bRetType:['flex','platform','hard'],bCoil:['casedA','uncasedA','N','slab'],bDist:['spider','trunk','wye','sub'],bBlower:['psc','ecm','vs'],bFlow:['left','right'],bCabSize:['16x25','20x25','24x25'],
  bFlexR:['6','8'],bEff:['80','90'],bSec:['line','pan','none'],bMeter:['piston','txv','eev'],bVent:['gap','side'],bPsSrc:['est','meas'],bLoc:['attic','closet'],bChaseHook:['butt','duct','board'],bChase:['3.5x14','6x14','8x20','10x24','14x24'],bChaseMat:['metal','board']};
/* each system's outdoor unit as found (the Outdoor view): what it sits on, how far it is from the house, the gutter over it, how the suction
   line's insulation is covered outside, the disconnect, a surge protector, a hard start kit (v148), the coastal tie-downs, its own color when it isn't its brand's, and
   the quick picks of what's wrong with each part (q: part → picks). Anything else falls back to the default */
const OUT_DEF={fin:'',pad:'concrete',wall:12,gut:1,cov:'foam',run:'wall',disc:'pull',surge:'none',hs:'none',wind:0,tie:0,comp:'scroll',side:'louver',cH:'',cF:'',cTol:6,cV:440,rH:'',rF:'',cM:0,aH:'',vH:'',aF:'',vF:'',cAuto:'',q:{}},CAP_TOL=[5,6,10],CAP_V=[370,440],OUT_EN={pad:['concrete','plastic','stand','ground'],cov:['foam','wrap','hide'],run:['wall','cover'],disc:['pull','fused','breaker'],surge:['none','yes','spent','rec'],hs:['none','yes','rec'],comp:['scroll','rotary'],side:['louver','wire']},OUT_WALL=[6,12,18,24];
function outClean(b){const o={...OUT_DEF,...(isObj(b)?b:{})};for(const k in OUT_EN)if(!OUT_EN[k].includes(String(o[k])))o[k]=OUT_DEF[k];if(o.cov==='hide'){o.cov='foam';o.run='cover'}o.wall=OUT_WALL.includes(Number(o.wall))?Number(o.wall):OUT_DEF.wall;
  ['gut','wind','tie'].forEach(k=>{o[k]=Number(o[k])?1:0});o.fin=typeof o.fin==='string'&&/^[a-z0-9]{0,12}$/.test(o.fin)?o.fin:'';
  // (v151) the run capacitor: its size (µF, '' when it isn't in), its tolerance and voltage, the readings ('' when not read; 0 is a reading)
  {const cn=(v,lo,hi)=>{if(v===''||v==null)return '';const n=typeof v==='number'?v:parseFloat(String(v).replace(',','.'));return Number.isFinite(n)&&n>=lo&&n<=hi?Math.round(n*100)/100:''};
    o.cH=cn(o.cH,0.5,150);o.cF=cn(o.cF,0.5,30);o.rH=cn(o.rH,0,200);o.rF=cn(o.rF,0,60);o.cTol=CAP_TOL.includes(Number(o.cTol))?Number(o.cTol):6;o.cV=CAP_V.includes(Number(o.cV))?Number(o.cV):440;
    o.cM=Number(o.cM)===1?1:0;o.aH=cn(o.aH,0,60);o.aF=cn(o.aF,0,20);o.vH=cn(o.vH,0,700);o.vF=cn(o.vF,0,700);// (v157) how it was tested (1: running), the running amps and volts
    o.cAuto=typeof o.cAuto==='string'?o.cAuto.split(',').filter(k=>k==='weak'||k==='high'||k==='volt').join(','):''}
  const q={};if(isObj(b)&&isObj(b.q))for(const k of Object.keys(b.q))if(!NOKEY.has(k)&&/^o[a-z]{2,6}$/.test(k)&&typeof b.q[k]==='string')q[k]=b.q[k].slice(0,120);o.q=q;
  for(const k of Object.keys(o))if(!(k in OUT_DEF))delete o[k];return o}
const fin=v=>typeof v==='number'&&Number.isFinite(v);
/* the per-duct and per-part records: each entry has to be the shape the drawing expects, or it's dropped (a dropped entry is just that duct back at its default) */
const MAPSHAPE={bPos:v=>Array.isArray(v)&&v.length===2&&fin(v[0])&&fin(v[1]),bSize:v=>fin(v)&&v>0,bLen:v=>fin(v)&&v>0,bCfm:v=>fin(v)&&v>=0,bWye:v=>isObj(v)&&fin(v.a)&&fin(v.b)&&v.a>0&&v.b>0,
  bStat:v=>typeof v==='string',bNote:v=>typeof v==='string',bCodes:v=>Array.isArray(v)&&v.length<=12&&v.every(x=>isObj(x)&&typeof x.c==='string'&&typeof x.w==='string'&&typeof x.m==='string'&&['i','o','t'].includes(x.d)&&fin(x.p)),bDuct:v=>isObj(v),bRetAt:v=>isObj(v),brandFin:v=>typeof v==='string'};
/* the counts and sizes the drawing loops over or builds from: a saved number outside what the controls offer is pulled back inside, so a
   mangled value can't ask for a billion collars or a mile-long plenum and hang the page */
const NUMR={bRet:[0,3,1],bTopN:[0,6,1],bNearN:[0,4,1],bFarN:[0,4,1],bEndN:[0,2,1],bTopS:[4,14],bNearS:[4,14],bFarS:[4,14],bEndS:[4,16],bCabW:[0,30],bPlenL:[12,60],bPlenH:[10,36],
  bRetL:[12,48],bRetH:[10,40],bRetD:[0,24],bFiltW:[8,36],bFiltH:[8,36],bFiltD:[1,6],bRuns:[0,16,1],bTakeoffs:[0,16,1]};
