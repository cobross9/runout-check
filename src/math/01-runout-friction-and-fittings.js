/* ---------------- ACCA data ---------------- */
const ELtrunk=[35,45,55,65,70,80];
const JBOX={400:20,500:30,600:40,700:60,800:75,900:95};
const FLEX_R1={400:5,500:5,600:10,700:15,800:15,900:20};
const FLEX_R2={400:5,500:5,600:5,700:5,800:10,900:10};
const BOOT={ceil:35,b90:30,str:20,end:50};
const METAL={e90smooth:15,e90adj:20,e45:15};
const velRow=v=>[400,500,600,700,800,900].reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const diamEq=()=>S.mat==='rect'?1.30*Math.pow(S.rw*S.rh,0.625)/Math.pow(S.rw+S.rh,0.25):S.dia;
const area=()=>S.mat==='rect'?S.rw*S.rh/144:Math.PI*Math.pow(S.dia/24,2);
const matK=()=>S.mat==='flex'?1.76:S.mat==='board'?S.boardf:1;
const frClean=(Q,D)=>Math.pow(Q/(3.12*Math.pow(D,1/0.38)),2);
const cfmAt=(fr,D)=>3.12*Math.sqrt(fr)*Math.pow(D,1/0.38);
/* Manual D Appendix 16. A16-2: compression multiplier (negligible sag / with sag). A16-1: sag multiplier by diameter, negligible compression. */
const A162=[[0,1.0,1.1],[15,2.0,2.2],[30,3.4,3.7],[45,5.2,5.7]];
function compMult(pct,sag){ if(pct<=4)return sag?1.1:1.0; const col=sag?2:1; for(let i=1;i<A162.length;i++){ if(pct<=A162[i][0]){const a=A162[i-1],b=A162[i];return a[col]+(b[col]-a[col])*(pct-a[0])/(b[0]-a[0])} } return A162[3][col] }
function sagMult(D,level){ if(level<=0)return 1; if(level===1)return D<=16?1.05:D<=22?1.20:1.40; return D<=14?1.33:D<=16?1.40:D<=20?1.60:1.80 }
function flexCondition(){
  if(S.mat!=='flex')return {mult:1,pct:0,label:''};
  let pct=null; if(S.cut>S.len&&S.len>0)pct=(S.cut-S.len)/S.len*100;
  const chipPct={1:0,2:15,3.4:30,5.2:45}[S.stretch]||0;
  const usePct=pct==null?chipPct:pct;
  let mult,label;
  if(usePct>4){mult=compMult(usePct,S.sag>0);label=`${usePct.toFixed(0)}% compression${S.sag>0?' with sag':''}: ×${mult.toFixed(2)} on the straight length (A16-2)`}
  else {mult=sagMult(diamEq(),S.sag);label=S.sag===3?`Sag ×${mult.toFixed(2)} on the straight length, plus one tight bend per 10 ft counted as a fitting (A16-6)`:S.sag>0?`Sag ×${mult.toFixed(2)} on the straight length (A16-1)`:'Cut to fit, hung tight: Manual D default.'}
  return {mult,pct:usePct,label};
}

function fittingsEL(Q,installed){
  const V=Q/area(),r=velRow(V);let el=0;const parts=[];
  const add=(n,v)=>{el+=v;parts.push([n,v])};
  if(S.path==='plenum')add('Collar on plenum (1A)',35);
  else if(S.path==='wye'){ add(S.wyeLeg==='branch'?'Branch leg of the wye (9J)':'Straight leg of the wye (9J)',S.wyeLeg==='branch'?25:5); }
  else if(S.path==='sub'){ add(`Subplenum exit (11, ${r} fpm)`,JBOX[r]); }
  else add(`Collar on metal trunk (2A, ${S.down}${S.down>=5?'+':''} downstream)`,ELtrunk[Math.min(S.down,5)]);
  const fx=S.mat==='flex';
  if(S.bend1)add(`${S.bend1} × gentle 90° (${fx?'11, R/D 2':'8A smooth'})`,(fx?FLEX_R2[r]:METAL.e90smooth)*S.bend1);
  if(S.bend2)add(`${S.bend2} × tight 90° (${fx?'11, R/D 1':'8A 4-piece'})`,(fx?FLEX_R1[r]:METAL.e90adj)*S.bend2);
  if(S.bend45)add(`${S.bend45} × 45° (${fx?'11, ×45/90':'8A'})`,(fx?Math.round(FLEX_R1[r]/2):METAL.e45)*S.bend45);
  if(installed&&S.kinks)add(`${S.kinks} × kink (estimate)`,S.kink*S.kinks);
  if(installed&&fx&&S.sag===3){const n=Math.max(1,Math.round(S.len/10));add(`${n} × drooping bend (11, R/D 1, one per 10 ft)`,FLEX_R1[r]*n)}
  add(`Boot (4${{ceil:'W/4X',b90:'A',str:'M',end:'Q'}[S.boot]})`,BOOT[S.boot]);
  return {el,parts,V};
}
/* Upstream trunk: pressure lost between the plenum and this run's takeoff. Flex trunk, Manual D fittings: plenum collar 1A, wye main leg 9J = 5 ft each. */
function trunkLoss(installed){
  if(S.path==='plenum'||S.path==='trunk')return {dp:0,parts:[]};
  const Qt=S.tcfm>0?S.tcfm:S.cfm*4, D=S.tdia, k=1.76;
  const parts=[['Plenum collar to trunk (1A)',35]];
  if(S.path==='wye'&&S.wyes>0)parts.push([`${S.wyes} × wye passed straight (9J main)`,5*S.wyes]);
  const mult=installed?S.tcond:1;
  const el=parts.reduce((a,p)=>a+p[1],0);
  const tel=S.tlen*mult+el;
  const dp=frClean(Qt,D)*k*tel/100;
  return {dp,parts,tel,Qt,mult,V:Qt/(Math.PI*Math.pow(D/24,2))};
}
function solve(installed){
  const D=diamEq(),k=matK();
  const fc=installed?flexCondition():{mult:1};
  const len=S.len*fc.mult;
  const tl=trunkLoss(installed);
  const P=Math.max(0.005,S.avail-tl.dp-S.zdamp-S.damper-S.reg);
  let Q=S.cfm,f;
  for(let i=0;i<8;i++){f=fittingsEL(Q,installed);Q=cfmAt(P*100/((len+f.el)*k),D)}
  f=fittingsEL(Q,installed);const tel=len+f.el;
  return {Q,tel,f,k,len,mult:fc.mult,tl,P,dropAtTarget:frClean(S.cfm,D)*k*tel/100};
}

