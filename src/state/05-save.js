/* AppCore (further down) owns the state; save() stores the scenario on screen under its key and lets AppCore record the change */
let AppCore=null,houseOpt=()=>S.bOpt;// houseOpt: Your System's option sheet for the system on screen (AppCore gives it its answer)
// one door to storage: a value already on disk isn't written again (save() and AppCore's own store would otherwise write the same house twice)
const _ls={};function putLS(k,v){if(_ls[k]===v&&localStorage.getItem(k)===v)return false;localStorage.setItem(k,v);_ls[k]=v;return true}
const save=()=>{if(AppCore&&AppCore.isDragging){AppCore.saveLater();return}// a finger is on the glass: nothing is written until it lifts, then once
  try{if(Array.isArray(S.units)&&S.units.length)S.units[S.unitIx]=unitSnap();putLS(AppCore&&AppCore.scenario==='after'?'runout-check-after':'runout-check',JSON.stringify(S))}catch(e){}if(AppCore)AppCore.commit()};
const fmt=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'—';

