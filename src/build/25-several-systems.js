/* ---- more than one system in a house: S always holds the one on screen (so everything else reads it as before); S.units keeps each
   system's own copy, refreshed on every save ---- */
function unitSnap(){const o={};UNITKEYS.forEach(k=>{o[k]=S[k]});return JSON.parse(JSON.stringify(o))}
function unitLoad(u){UNITKEYS.forEach(k=>{const v=u&&u[k]!==undefined?fixVal(k,u[k],S_INIT[k]):S_INIT[k];S[k]=v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v});fixEnums(S)}
/* a system just added: the defaults with no ducts at all (they're added by hand), in the same attic as the one before */
function freshUnit(att){const o={};UNITKEYS.forEach(k=>{const v=S_INIT[k];o[k]=v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v});Object.assign(o,{bTopN:0,bNearN:0,bFarN:0,bEndN:0,bRet:0,bUid:freshId('u')});if(att)o.bAttic=JSON.parse(JSON.stringify(att));return o}
function unitName(i){const u=i===S.unitIx?S:(S.units||[])[i]||{};return String(u.uName||'').replace(/[<>]/g,'').trim()||'System '+(i+1)}
/* the setup button's label: the system's name leads it for screen readers, but sits out of sight, since the systems row beside it already shows which one is open */
function setChip(){const el=$('bCfgN'),nm=S.units&&S.units.length>1?unitName(S.unitIx)+' · ':'',b=brandName(S.uBrand),k=nm+'|'+b+'|'+cfgName();if(el.dataset.k===k)return;el.dataset.k=k;
  el.innerHTML=(nm?`<span class="cfgu">${esc(nm)}</span>`:'')+esc((b?b+' · ':'')+cfgName())}
function abortReads(){if(LB.mode)lblClose();for(const w of ['I','C','O'])delete UPH[w];scanSay()}
function unitSwitched(){runUndoOff();DUCTOK=false;if(buildSel!=='sys')buildSel='';buildSub='';_spot.prev=_spot.back=null;_frame.key='';_frame.back=null;bZ.scale=0;_sysRefit=true;_uDel=_uNew=0;tick();render();$('bSheet').scrollTop=0}
function useUnit(i){if(i===S.unitIx||!S.units[i])return;abortReads();S.units[S.unitIx]=unitSnap();S.unitIx=i;unitLoad(S.units[i]);unitSwitched()}
function addUnit(){if(S.units.length>=6)return;abortReads();S.units[S.unitIx]=unitSnap();S.units.push(freshUnit(S.bAttic));S.unitIx=S.units.length-1;unitLoad(S.units[S.unitIx]);unitSwitched()}
function delUnit(){if(S.units.length<2)return;abortReads();S.units.splice(S.unitIx,1);S.unitIx=Math.max(0,S.unitIx-1);unitLoad(S.units[S.unitIx]);unitSwitched()}
/* (v201) a new house starts on Your System, whichever design is on screen: from Our Design, Your System comes up first (eqYours) and the
   new house starts there (before v201 it only emptied Our Design, and Your System kept the whole last house). As the change is recorded,
   AppCore lets the last house's Our Design go (commit) */
function newHouse(){eqYours();abortReads();S.units=[freshUnit(null)];S.unitIx=0;unitLoad(S.units[0]);S.bLockDucts=0;S.hid=phNewHid();S.jobName='';callBlank(S);unitSwitched()}// a new house: its photos start from none, and no job name (v194)
/* tap once to arm, again within 4 s to do it */
function armU(kind){const del=kind==='del',sel=del?'[data-udel]':'[data-unew]';if(del?_uDel:_uNew){_uDel=_uNew=0;clearTimeout(_uT);if(del)delUnit();else{eqYours();houseLeave('new',newHouse)}return}// (v197) the last house's photos offered first; (v201) from Our Design, Your System first, so the photos offered are its house's
  _uDel=del?1:0;_uNew=del?0:1;clearTimeout(_uT);const b=$('bPanel').querySelector(sel);if(b){b.classList.add('arm');b.textContent=del?'Tap again to remove '+unitName(S.unitIx):'Tap again to clear every system'}
  _uT=setTimeout(()=>{_uDel=_uNew=0;const x=$('bPanel').querySelector(sel);if(x){x.classList.remove('arm');x.textContent=del?'Remove this system':'Start a new house'}},4000)}
