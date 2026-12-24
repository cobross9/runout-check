/* ---- what the attic does to the system on a hot afternoon (95°F out, 75°F in the house, 55°F off the coil): how hot the attic gets, the heat
   coming through the ceiling, the heat the ducts and plenum pick up crossing it, the cooled air lost into it and attic air pulled in, against
   what the system can do. Rough numbers, to show the size of it ---- */
const ATT_OUT=95,ATT_IN=75,ATT_SUP=55,btu=n=>(Math.round(n/100)*100).toLocaleString('en-US');
const attArea=a=>a.area>0?a.area:Math.round((S.tons||3)*550/50)*50;// about 550 sq ft a ton when it isn't set
function atticTemp(a){if(closedAttic(a))return {air:80,duct:80};
  const v=a.vent,any=['soffit','ridge','gable','turbine','box','power'].some(k=>v[k]),vk=ventCheck(a).kind;
  const air=ATT_OUT+33+(!any?8:vk==='ok'?-5:3)-(a.rb==='deck'||a.rb==='foil'?10:a.rb==='paint'?6:0);
  return {air:Math.round(air),duct:air+(a.rb==='none'?14:a.rb==='paint'?8:4)}}// what a duct sees: the air, plus the hot roof deck shining on it
const ceilAt=(a,R,t)=>attArea(a)*Math.max(0,t-ATT_IN)/(R+2);// R: the insulation; 2 for the drywall and the air films
function atticLoad(fix){const a=fix?atticFixed(atticRec()):atticRec(),t=atticTemp(a),cap=(S.tons||3)*12000,F=ductFlows(!!fix);
  const ceil=ceilAt(a,a.ins==='none'?0:insR(a),t.air);let duct=0;
  if(S.bOrient!=='down'){const Rn=(Number(S.bFlexR)||6)+.7,Rof=c=>c.j==='gone'?1.5:c.j==='torn'?Rn*.6:c.j==='worn'?Rn*.85:Rn;
    for(const p of ductPieces()){const q=F.q[p.id]||0;if(q<=0)continue;const UA=Math.PI*flexOD(p.size)/12*ductLen(p.id)/Rof(fix?DUCT_DEF:ductRec(p.id)),mc=1.08*q;duct+=mc*(t.duct-ATT_SUP)*(1-Math.exp(-UA/mc))}
    const cr=fix?DUCT_DEF:ductRec('ret');for(const p of retPieces(!!fix)){if(p.grille)continue;if(p.chase){const [a,b]=p.ch;duct+=(2*(a+b+16)/12*1.8+(a+8)*(b+8)/144)/(S.bChaseMat==='board'?4.2:1.2)*(t.duct-ATT_IN);if(p.hook==='duct')duct+=Math.PI*flexOD(p.flex.dia)/12*p.flex.len/Rof(cr)*(t.duct-ATT_IN);continue}duct+=Math.PI*flexOD(p.dia)/12*p.len/Rof(cr)*(t.duct-ATT_IN)}
    if(S.bOrient==='horiz'||vAttic())duct+=(f=>2*(f.w*f.d+f.w*f.l+f.d*f.l))(plenFit())/144/4.2*(t.duct-ATT_SUP)}// the supply plenum (lined sheet metal) is up there too
  const lost=1.08*(F.lost||0)*(ATT_IN-ATT_SUP),pull=1.08*(F.rlost||0)*(t.air-ATT_IN),total=ceil+duct+lost+pull;
  return {a,t,cap,ceil,duct,lost,pull,total,pct:Math.round(total/cap*100),warm:duct/(1.08*Math.max(50,F.Q||0))}}

