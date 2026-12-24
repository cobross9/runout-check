/* ---- how much air each supply duct moves: the Runout screen's Manual D math (solve()) with each duct's own size, length and condition,
   at the plenum static where this blower and this whole duct system balance (or the supply static measured on the System screen) ---- */
const FLOW_COND={hung:{comp:0,sag:0,kinks:0},sag:{comp:0,sag:3,kinks:0},floor:{comp:15,sag:0,kinks:1}};// lying on the floor: loose and snaking (15%), one crushed spot
const TCOND={hung:1,sag:1.5,floor:2.2};// the Runout screen's trunk-condition multipliers
const r5=v=>Math.round(v/5)*5;
/* one duct's airflow at plenum static Ps. p: {dia, len ft, comp %, sag 0–3, kinks, bends (gentle 90s), open: no box or register (air pouring out
   a loose end), wye: {tdia, tlen, tcond, tQ} when it's a branch off a wye fed by that trunk} */
function flowAt(Ps,p){const D=p.dia,k=1.76,A=Math.PI*D*D/576,mult=p.comp>4?compMult(p.comp,p.sag>0):sagMult(D,p.sag),len=Math.max(1,p.len)*mult;
  const tl=p.wye?frClean(Math.max(1,p.wye.tQ),p.wye.tdia)*k*(p.wye.tlen*p.wye.tcond+40)/100+0.03:0;// upstream: the trunk (plenum collar 35, the wye passed 5) and its damper
  const P=Math.max(0.005,Ps-tl-(p.wye?0:0.03)-(p.open?0:0.03));// this duct's damper at the plenum, its register
  let Q=100;for(let i=0;i<8;i++){const r=velRow(Q/A);let el=p.wye?25:35;el+=FLEX_R2[r]*(p.bends||0);if(p.kinks)el+=(S.kink||40)*p.kinks;if(p.sag===3)el+=FLEX_R1[r]*Math.max(1,Math.round(p.len/10));if(!p.open)el+=BOOT.ceil;Q=cfmAt(P*100/((len+el)*k),D)}
  return Q}
/* its length in feet: what you set, or what's drawn (the drawing is to scale, in inches) */
function ductLen(id){const o=(S.bLen||{})[id];if(o>0)return o;const l=(bDrawSVG.len||{})[id];return l?Math.max(2,Math.round(l/6)/2):12}
/* what a room wants: what you set, or an even share of the system's airflow */
function roomTarget(id){const o=(S.bCfm||{})[id];if(o>0)return o;return r5((S.tons||3)*(S.cfmTon||400)/Math.max(1,roomCount()))}
/* every duct at once. fix: all of them done right. Returns {q: id → CFM reaching that room (a trunk: through it), Q: total out of the plenum,
   lost: CFM pouring into the attic, Ps: plenum static, Qr: what the system wants, measured} */
const _flowC=[{k:''},{k:''}];
function ductFlows(fix){const C=_flowC[fix?1:0];if(AppCore&&AppCore.isDragging&&C.v)return C.v;// under a finger the last answer stands; the drop solves again
  const b=buildBudget(),L=bDrawSVG.len||{};
  const key=JSON.stringify([S.bDuct,S.bWye,S.bLen,S.bSize,S.bTopN,S.bTopS,S.bNearN,S.bNearS,S.bFarN,S.bFarS,S.bEndN,S.bEndS,S.tons,S.cfmTon,S.bBlower,S.bPsSrc,S.sup,S.kink,S.bRet,S.bRetD,S.bRetType,S.bLoc,S.bRetChase,S.bChaseHook,S.bChase,S.bOrient,(S.bAttic||{}).head,b.fixed,b.rated,Object.keys(L).sort().map(k=>k+':'+Math.round(L[k]/6))]);
  if(C.k===key)return C.v;C.k=key;return C.v=solveDucts(fix,b)}
function solveDucts(fix,b){const Qr=(S.tons||3)*(S.cfmTon||400),R=id=>fix?DUCT_DEF:ductRec(id),FC=c=>{const f=FLOW_COND[c.h]||FLOW_COND.hung,k=(c.x==='crimp'||c.x==='both'?1:0)+(c.q==='flat'?2:0);return k?{...f,kinks:f.kinks+k}:f};
  if(!takeoffs().length){const t=retFor(Qr,fix);return {total:0,q:{},lost:0,lb:{},Pr:t.Pr,rq:t.q,rlost:0,Ps:0,Q:0,Qr,measured:false,none:true}}// no supply runs drawn yet
  const items=takeoffs().map(t=>{const w=(S.bWye||{})[t.id],c=R(t.id);
    if(!w)return {id:t.id,p:{dia:t.size,len:ductLen(t.id),...FC(c),bends:t.face==='top'?2:1,open:c.c==='off'}};// up and over off the top, or one bend down into the box
    const leg=k=>{const cl=R(t.id+k);return {id:t.id+k,p:{dia:w[k],len:ductLen(t.id+k),...FC(cl),bends:1,open:cl.c==='off'}}};
    return {id:t.id,w:1,off:c.c==='off',T:{dia:t.size,len:ductLen(t.id),tcond:TCOND[c.h]||1,fc:FC(c),bends:t.face==='top'?1:0},A:leg('a'),B:leg('b')}});
  const at=Ps=>{let total=0,lost=0;const q={},lb={};
    for(const it of items){
      if(!it.w){const f=flowAt(Ps,it.p);total+=f;q[it.id]=it.p.open?0:f;if(it.p.open){lost+=f;lb[it.id]=f}continue}
      if(it.off){const f=flowAt(Ps,{dia:it.T.dia,len:it.T.len,...it.T.fc,bends:it.T.bends,open:true});total+=f;lost+=f;lb[it.id]=f;q[it.id]=f;q[it.A.id]=q[it.B.id]=0;continue}
      let tQ=150,fa=0,fb=0;for(let i=0;i<8;i++){const wy={tdia:it.T.dia,tlen:it.T.len,tcond:it.T.tcond,tQ};fa=flowAt(Ps,{...it.A.p,wye:wy});fb=flowAt(Ps,{...it.B.p,wye:wy});tQ=0.5*tQ+0.5*(fa+fb)}
      total+=fa+fb;q[it.id]=fa+fb;q[it.A.id]=it.A.p.open?0:fa;q[it.B.id]=it.B.p.open?0:fb;lost+=(it.A.p.open?fa:0)+(it.B.p.open?fb:0);if(it.A.p.open)lb[it.A.id]=fa;if(it.B.p.open)lb[it.B.id]=fb}
    return {total,q,lost,lb}};
  const retDrop=(b.rows.find(x=>x.id==='ret')||{drop:0}).drop,fx=b.fixed-retDrop,back=Q=>{const t=retFor(Q,fix);return {Pr:t.Pr,rq:t.q,rlost:t.R.filter(p=>p.open).reduce((a,p)=>a+t.q[p.id],0)}};
  if(S.bPsSrc==='meas'&&S.sup>0){const r=at(S.sup);return {...r,...back(r.total),Ps:S.sup,Q:r.total,Qr,measured:true}}// the supply static measured on the System screen, when you say to use it
  // where the blower and the system meet: the blower makes less pressure the more air it moves (a PSC more so than a constant-torque ECM;
  // a variable-speed holds its airflow to about 0.9"), and the system needs the fixed losses (they grow with the square of the airflow) plus
  // whatever plenum static pushes that much air through these ducts
  const PsFor=Q=>{let lo=0.005,hi=3;if(at(hi).total<Q)return hi;for(let i=0;i<24;i++){const m=(lo+hi)/2;if(at(m).total<Q)lo=m;else hi=m}return (lo+hi)/2};
  const rated=b.rated,blower=Q=>{const x=Q/Qr;if(S.bBlower==='vs')return x<1?0.9+6*(1-x):0.9-4*(x-1);const qm=S.bBlower==='ecm'?1.18:1.35;return rated/(1-1/(qm*qm))*(1-x*x/(qm*qm))};
  let lo=0.15*Qr,hi=1.5*Qr;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(blower(m)>fx*(m/Qr)*(m/Qr)+retFor(m,fix).Pr+PsFor(m))lo=m;else hi=m}
  const Ps=PsFor((lo+hi)/2),r=at(Ps);return {...r,...back(r.total),Ps,Q:r.total,Qr,measured:false}}
