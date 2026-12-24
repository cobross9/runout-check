/* ---- taps: a part (or its tag) in the Outdoor view picks it, tapping it again lets go; another system's unit opens that system; the line set's
   way back to the coil goes to the system drawing ---- */
function outPick(el){const bt=el&&el.closest?el.closest('[data-octl]'):null;
  if(bt){const a=bt.dataset.octl;if(a==='amps'){ampOpen();return}if(a==='watch'){ouWatch();return}if(a==='unit'){clearTimeout(octlOpen.t);OCTL=null;cdemoStop(true);selectTarget('');return}if(a==='back')octlClose();else if(a==='play')cdemoPlay(CDEMO&&CDEMO.hs||'');else if(a==='stop')cdemoStop();else if(a==='open')octlOpen(S.unitIx|0);
    else if((a==='whole'||a==='ctl')&&octlOn()){OCTL.whole=a==='whole'&&!!CDEMO;if(!OCTL.whole)OCTL.t0=performance.now();OZ.k=1;OZ.px=0;OZ.py=0;renderOut()}return}
  const go=el&&el.closest?el.closest('[data-ogo]'):null;if(go&&octlOn()){octlGo(go.dataset.ogo);return}
  const t=el&&el.closest?el.closest('.otag,.og'):null;
  if(octlOn()){const c=t&&t.dataset.os;
    // the whole unit running: a part in the box goes back in close to it; any other part leaves the cycle for it
    if(OCTL.whole&&CDEMO){if(!c||c[0]==='@')return;if(OCTL_P.includes(c)){OCTL.whole=false;OZ.k=1;OZ.px=0;OZ.py=0;if(c!==buildSub)selectTarget('out',c);else renderOut()}else selectTarget('out',c);return}
    if(OCTL_P.includes(c)&&c!==buildSub)selectTarget('out',c);return}
  if(!t){if(buildSel)selectTarget('');return}const i=Number(t.dataset.ou)||0,sub=t.dataset.os||'ounit';
  if(sub==='@sys'){selectTarget('asm:lineset','lineset');return}
  if(Array.isArray(S.units)&&S.units.length>1&&i!==S.unitIx){useUnit(i);selectTarget('out','ounit');return}
  if(sub==='@panel'){selectTarget('out','ocon');octlOpen(i,720);return}
  if(OCTL_P.includes(sub)){selectTarget('out',sub);octlOpen(i);return}
  if(buildSel==='out'&&buildSub===sub){selectTarget('');return}selectTarget('out',sub)}
// a click (the mouse, or Enter on a part); a finger's tap is taken on pointerup (ozUp), and the click that may follow it is let go
$('bOut').addEventListener('click',e=>{if(OZ.tapT&&performance.now()-OZ.tapT<700){OZ.tapT=0;return}outPick(e.target)});
$('bOut').addEventListener('keydown',e=>{const g=(e.key==='Enter'||e.key===' ')&&e.target.closest('.og,[data-ogo]');if(g){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
