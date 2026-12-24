/* ---- System setup: what the system is, named the way it's said in the field (Horizontal gas · left, Vertical electric · attic, Vertical gas ·
   closet), and changed in one place: where it sits, what it is, which way the air goes, and the return (grilles, or a built-in chase and how
   it's hooked up). Changing it keeps everything marked; only the boxes' spots reset when the drawing turns from horizontal to vertical ---- */
const HEATN={gas:'gas',ah:'electric',ahhp:'heat pump'};
const cfgLoc=()=>S.bOrient==='horiz'?'h':vAttic()?'va':'vc';
function cfgName(){const h=HEATN[S.bHeat]||'gas';if(S.bOrient==='horiz')return `Horizontal ${h} · ${S.bFlow==='right'?'left':'right'}`;return `Vertical ${h} · ${vAttic()?'attic':'closet'}`}
/* the long form, for the sheet and the part's label */
function cfgLong(){const u={gas:'gas furnace',ah:'electric air handler (heat strips)',ahhp:'heat pump air handler'}[S.bHeat]||'gas furnace';
  if(S.bOrient==='horiz')return `Horizontal ${u} in the attic, ${S.bFlow==='right'?'horizontal left (return on the right, air out the left)':'horizontal right (return on the left, air out the right)'}`;
  return `Vertical (upflow) ${u} ${vAttic()?'standing in the attic':'in a closet'}`}
/* lock the ducts: a drag on a box, a grille or a duct pans the drawing instead of moving it */
let _lockT=0;function lockHint(){const h=$('bLockHint');h.textContent=S.bLockDucts?'Ducts are locked. Tap the lock to move them.':'Ducts unlocked: drag a box or a grille to move it.';h.hidden=false;clearTimeout(_lockT);_lockT=setTimeout(()=>{h.hidden=true},1800)}
function syncLock(){const on=!!S.bLockDucts,b=$('bLock');b.setAttribute('aria-pressed',String(on));b.title=on?'The ducts are locked: tap to move them again':'Lock the ducts so a drag can\'t move them';$('bLockT').textContent=on?'Locked':'Lock ducts';$('bStage').classList.toggle('locked',on)}
$('bLock').addEventListener('click',()=>{tick();S.bLockDucts=S.bLockDucts?0:1;syncLock();save();lockHint()});
function setCfg(k,v){const h0=S.bOrient==='horiz',loc0=cfgLoc(),cl0=closetRet();
  if(k==='loc'){if(v==='h'){S.bOrient='horiz';S.bLoc='attic'}else if(v==='va'){S.bOrient='up';S.bLoc='attic'}else{if(S.bOrient==='horiz')S.bOrient='up';S.bLoc='closet'}}
  else if(k==='heat'){S.bHeat=v;if(v==='ahhp')S.sysType='hp';else if(v==='ah'&&S.sysType==='hp')S.sysType='ac'}
  else if(k==='chase')S.bRetChase=v==='1'?1:0;else if(k==='hook')S.bChaseHook=v;else if(k==='plat')S.bRetType=v==='platform'?'platform':'flex';
  cfgAfter(loc0,h0,cl0)}
/* after the setup changes: a closet's platform or return box comes and goes with the closet (it's one of the returns), a chase is a return,
   and turning the drawing between horizontal and vertical puts the boxes back where the app places them */
function cfgAfter(loc0,h0,cl0){const loc=cfgLoc(),cl=closetRet();
  if(loc!=='vc'&&S.bRetType==='platform')S.bRetType='flex';if(loc==='vc'&&loc0!=='vc')S.bRetType='platform';
  if(cl&&!cl0)S.bRet=Math.min(3,(S.bRet||0)+1);else if(!cl&&cl0)S.bRet=Math.max(0,(S.bRet||0)-1);if(chaseOn()&&!(S.bRet>0))S.bRet=1;
  const relayout=loc!==loc0;if((S.bOrient==='horiz')!==h0)S.bPos={};if(relayout){if(buildSel!=='sys'){buildSel='';buildSub=''}_spot.prev=_spot.back=null;bZ.scale=0;_sysRefit=true}
  tick();render()}
