/* ---- the return side: the returns carry everything the blower moves, split by how easily air comes through each one (its size, length and
   how it's run) at the return static the blower makes. A closet's platform or return box with its filter grille passes about full airflow
   at 0.04". A return that's come off pulls attic air instead ---- */
const RETMAX={10:250,12:400,14:600,16:900,18:1200,20:1500};// about the most a flex return that size should carry (the return sheet's rule)
function retSize(){const cfm=(S.tons||3)*(S.cfmTon||400);return S.bRetD>0?S.bRetD:Math.min(18,cfm/S.bRet>900?18:cfm/S.bRet>600?16:14)}
function retPieces(fix){const c=fix?DUCT_DEF:ductRec('ret'),fc0=FLOW_COND[c.h]||FLOW_COND.hung,fc=(c.x==='crimp'||c.x==='both'||c.q==='flat')?{...fc0,kinks:fc0.kinks+(c.x==='crimp'||c.x==='both'?1:0)+(c.q==='flat'?2:0)}:fc0,d=retSize(),out=[];
  for(let i=0;i<S.bRet;i++){if(closetRet()&&i===0){out.push({id:'g0',n:1,grille:1});continue}
    if(i===0&&chaseOn()){out.push({id:'g0',n:1,chase:1,ch:chaseDim(),hook:S.bChaseHook,flex:{dia:d,len:ductLen('g0'),...fc,k:S.bRetType==='hard'?1:1.76},open:S.bChaseHook==='duct'&&c.c==='off'});continue}
    out.push({id:'g'+i,n:i+1,dia:d,len:ductLen('g'+i),...fc,open:c.c==='off',k:S.bRetType==='hard'?1:1.76})}return out}
/* one return's airflow at return static Pr: its grille (about 0.03" at the airflow its duct is sized for, more or less with the square of the
   airflow), the grille box, the flex up and over (two gentle 90s) and into the return plenum. A closet's platform or box takes the full airflow at 0.04" */
/* a return chase's airflow at return static Pr: the grille down in the hall, the chase itself (a rough framed cavity, about 9 ft plus a turn at
   each end) and the hookup at the top: straight into the unit's return through an opening no bigger than the chase, a short ductboard
   extension, or a flex off the box with its own condition. Its duct off: it pulls attic air instead */
function chaseFlowAt(Pr,p){const [a,b]=p.ch,Ach=a*b/144,De=1.3*Math.pow(a*b,0.625)/Math.pow(a+b,0.25),c=1/Math.pow(3.12*Math.pow(De,1/0.38),2),kv=1/Math.pow(Ach*4005,2);
  if(p.open)return rflowAt(Pr,{...p.flex,open:true});
  let R=0.03/1e6+c*1.6*(9+30)/100;
  if(p.hook==='butt')R+=1.0*kv;else if(p.hook==='board')R+=0.6*kv+c*1.3*6/100;else{const t=0.1,qf=rflowAt(t,{...p.flex,open:true});R+=t/(qf*qf)+0.5*kv}
  return Math.sqrt(Math.max(0,Pr)/R)}
function rflowAt(Pr,p){if(p.grille)return (S.tons||3)*(S.cfmTon||400)*Math.sqrt(Math.max(0,Pr)/0.04);if(p.chase)return chaseFlowAt(Pr,p);
  const D=p.dia,A=Math.PI*D*D/576,mult=p.comp>4?compMult(p.comp,p.sag>0):sagMult(D,p.sag),len=Math.max(1,p.len)*mult,
    Qg=0.8*(RETMAX[D]||600*Math.pow(D/14,2.5)),g=p.open?0:0.03/(Qg*Qg),c=1/Math.pow(3.12*Math.pow(D,1/0.38),2);// friction = c·Q² per 100 ft (frClean)
  let Q=400;for(let i=0;i<8;i++){const r=velRow(Q/A);let el=35+FLEX_R2[r]*2;if(p.kinks)el+=(S.kink||40)*p.kinks;if(p.sag===3)el+=FLEX_R1[r]*Math.max(1,Math.round(p.len/10));if(!p.open)el+=BOOT.ceil;Q=Math.sqrt(Math.max(0,Pr)/(g+c*p.k*(len+el)/100))}
  return Q}
/* the return static it takes to bring airflow Q back through these returns, and what each one carries then */
function retFor(Q,fix){const R=retPieces(fix),at=Pr=>R.reduce((a,p)=>a+rflowAt(Pr,p),0);if(!R.length){const Qr=(S.tons||3)*(S.cfmTon||400);return {Pr:0.08*(Q/Qr)*(Q/Qr),R,q:{},none:true}}// none drawn yet: a typical return
  let lo=0.001,hi=3,Pr=hi;
  if(R.length&&at(hi)>=Q){for(let i=0;i<26;i++){const m=(lo+hi)/2;if(at(m)<Q)lo=m;else hi=m}Pr=(lo+hi)/2}
  const q={};R.forEach(p=>q[p.id]=rflowAt(Pr,p));return {Pr,R,q}}
