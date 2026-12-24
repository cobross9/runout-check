/* − / + on a duct: its size (a run's own collar size, a branch's leg), its length in feet, what its room wants */
function stepDuct(k,id,d){if(k==='ainch'){const a=atticRec();a.inch=Math.max(1,Math.min(24,a.inch+d));S.bAttic=a;tick();render();return}if(k==='aarea'){const a=atticRec();a.area=Math.max(400,Math.min(6000,Math.round((attArea(a)+d*100)/50)*50));S.bAttic=a;tick();render();return}const nx=(v,L)=>{let i=L.indexOf(v);if(i<0){i=L.findIndex(x=>x>v);if(i<0)i=L.length;if(d>0)i--}return L[Math.max(0,Math.min(L.length-1,i+d))]};
  if(k==='size'){const t=takeoffs().find(x=>x.id===id);if(!t)return;const v=nx(t.size,SIZES),grp={top:'bTopS',near:'bNearS',far:'bFarS',end:'bEndS'}[t.face],o={...(S.bSize||{})};if(S[grp]===v)delete o[id];else o[id]=v;S.bSize=o}
  else if(k==='bsize'){const base=id.slice(0,-1),leg=id.slice(-1),w={...(S.bWye||{})[base]};if(!w[leg])return;w[leg]=nx(w[leg],SIZES);S.bWye={...S.bWye,[base]:w}}
  else if(k==='len')S.bLen={...(S.bLen||{}),[id]:Math.max(2,Math.min(150,Math.round(ductLen(id))+d))};
  else if(k==='cfm')S.bCfm={...(S.bCfm||{}),[id]:Math.max(20,Math.min(800,r5(roomTarget(id))+d*10))};
  tick();render()}
/* a wye on run id: sized from the common wyes so each of its two rooms can get its share; the trunk (the run's collar) follows the wye */
function addWye(id){const share=r5((S.tons||3)*(S.cfmTon||400)/(roomCount()+1));setWye(id,autoWye([(S.bCfm||{})[id+'a']||share,(S.bCfm||{})[id+'b']||share]));_frame.key=''}
function setWye(id,w){const t=takeoffs().find(x=>x.id===id);if(!t)return;const [T,A,B]=w,grp={top:'bTopS',near:'bNearS',far:'bFarS',end:'bEndS'}[t.face],o={...(S.bSize||{})},old=(S.bWye||{})[id];
  const was=old?old.was:(S.bSize||{})[id]||0;if(S[grp]===T)delete o[id];else o[id]=T;S.bSize=o;S.bWye={...(S.bWye||{}),[id]:{a:A,b:B,was}};tick();render()}
function delWye(id){const n=id.slice(1),wy={...(S.bWye||{})},was=(wy[id]||{}).was;delete wy[id];S.bWye=wy;{const o={...(S.bSize||{})};if(was)o[id]=was;else delete o[id];S.bSize=o}// the run goes back to its size from before the wye
  const clr=(k,keys)=>{const o={...(S[k]||{})};keys.forEach(x=>delete o[x]);S[k]=o};clr('bPos',['w'+n,id+'a',id+'b']);clr('bLen',[id+'a',id+'b']);clr('bCfm',[id+'a',id+'b']);clr('bStat',[id+'a',id+'b']);clr('bNote',[id+'a',id+'b']);clr('bDuct',[id+'a',id+'b']);
  if(S.bDuct[id]){const r={...S.bDuct[id]};delete r.w;S.bDuct={...S.bDuct,[id]:r};if(!Object.keys(r).length){const o={...S.bDuct};delete o[id];S.bDuct=o}}
  if(buildSel==='run:'+id+'a'||buildSel==='run:'+id+'b')buildSel='run:'+id;_frame.key='';tick();render()}
/* check one duct on the Runout screen, as it is in the drawing: its size, length, how it's hung, the static it sees; a branch as the branch leg of its wye */
function checkRun(id){const p=pieceOf(id);if(!p)return;runUndoOff();const F=ductFlows(false),dc=ductRec(id);
  Object.assign(S,{mat:'flex',dia:p.size,len:Math.round(ductLen(id)),cut:0,stretch:dc.h==='floor'?2:1,sag:dc.h==='sag'?3:0,kinks:dc.h==='floor'?1:0,cfm:roomTarget(id),boot:'ceil',bend1:p.kind==='branch'?1:p.face==='top'?2:1,bend2:0,bend45:0,zdamp:0,reg:0.03});
  if(p.kind==='branch'){const t=takeoffs().find(x=>x.id===p.parent),c=ductRec(p.parent);Object.assign(S,{path:'wye',wyes:1,wyeLeg:'branch',tdia:t.size,tlen:Math.round(ductLen(p.parent)),tcond:TCOND[c.h]||1,tcfm:Math.round(F.q[p.parent]||0),damper:0})}
  else Object.assign(S,{path:'plenum',damper:0.03});
  S.avail=Math.round(Math.max(0.05,F.Ps)*100)/100;activeScreen='runout';location.hash='#runout';render();window.scrollTo({top:0,behavior:'smooth'})}
function setDuct(ids,f,v){const o={...(S.bDuct||{})},def=f==='x'&&tightAtt()?'both':f==='q'&&tightAtt()?'flat':DUCT_DEF[f];ids.forEach(id=>{const r={...(o[id]||{})};if(v===def)delete r[f];else r[f]=v;if(Object.keys(r).length)o[id]=r;else delete o[id]});S.bDuct=o;DUCTOK=false;tick();render()}
function setDuctOK(v){goScenario(v?'after':'before')}
