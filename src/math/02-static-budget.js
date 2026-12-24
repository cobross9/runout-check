function buildBudget(){
  const r=[];const meas=k=>S[k]>0;
  const filt=(S.bFilter==='none'?0:S.bFilter==='grille1'?0.12:({1:0.12,2:0.11,4:0.09,5:0.07}[S.bFiltD]||0.09))*(S.bFiltCond==='dirty'?2:1);
  {const rr=retFor((S.tons||3)*(S.cfmTon||400),false);r.push({id:'ret',name:chaseOn()?'Return chase'+(S.bRet>1?' and returns':''):'Return grille'+(S.bRet>1?'s':'')+' and duct',drop:rr.Pr,note:rr.none?'No return drawn yet · a typical 0.08" is used':chaseOn()?`built-in chase ${chaseDim()[0]}×${chaseDim()[1]}", ${CHASE_HOOK[S.bChaseHook].toLowerCase()}${S.bRet>1?`, plus ${S.bRet-1} more`:''} · from its size and hookup`:S.bRet+' return'+(S.bRet>1?'s':'')+', '+BLAB.bRetType[S.bRetType]+' · from '+(S.bRet>1?'their':'its')+' size, length and condition'})}
  r.push({id:'filter',name:'Filter',drop:meas('fdrop')?S.fdrop:filt,note:(S.bFilter==='cab'?S.bFiltW+'×'+S.bFiltH+'×'+S.bFiltD+' cabinet':BLAB.bFilter[S.bFilter])+(S.bFilter==='none'?'':', '+S.bFiltCond)+(meas('fdrop')?' · measured':' · typical'),measured:meas('fdrop')});
  if(S.bHeat!=='gas')r.push({id:'unit',name:'Electric heat kit',drop:0.03,note:'strip heat in the airstream'});
  if(S.bTrans&&S.bHeat==='gas')r.push({id:'trans',name:'Transition',drop:0.02,note:'furnace outlet to coil'});
  if(S.bHeat==='gas')r.push({id:'coil',name:'Evaporator, wet',drop:meas('cdrop')?S.cdrop:{casedA:0.22,uncasedA:0.22,N:0.20,slab:0.18}[S.bCoil],note:BLAB.bCoil[S.bCoil]+(meas('cdrop')?' · measured':' · typical'),measured:meas('cdrop')});
  else r.push({id:'coil',name:'Evaporator',drop:0,note:({casedA:'A-coil',uncasedA:'A-coil',N:'N-coil',slab:'Slab coil'}[S.bCoil]||'Coil')+' inside the air handler; the rated static already includes it'});
  {const f=plenFit();r.push({id:'plenum',name:'Supply plenum and takeoffs',drop:0.03,note:runCount()+' collars on a '+fitTxt(f)+' plenum'+(f.piece?' (Century #'+f.piece[0]+')':'')})}
  const fixed=r.reduce((a,x)=>a+x.drop,0);
  const rated=S.rated||0.5;const avail=rated-fixed;
  const need={spider:0.18,trunk:0.20,wye:0.22,sub:0.22}[S.bDist];
  return {rows:r,fixed,rated,avail,need};
}
