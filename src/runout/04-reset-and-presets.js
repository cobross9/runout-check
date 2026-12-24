/* Runout's own Undo (the Reset button once it's tapped). (v202) it keeps the numbers Reset changes and nothing else, in a copy only Reset
   writes, so work done since on other screens stays. The copy is let go, and the button says Reset again, when the run it belongs to is no
   longer the one on screen: a new house, an opened job, another design or system, or a preset, a saved run or a duct put in its place */
const RUN_RESET={cfm:100,mat:'flex',dia:6,rw:8,rh:8,len:25,stretch:1,sag:0,cut:0,kinks:0,collar:'plenum',path:'plenum',wyes:1,wyeLeg:'branch',tdia:12,tlen:20,tcfm:0,tcond:1,zdamp:0,down:2,damper:0.03,bend1:0,bend2:0,bend45:0,boot:'ceil',fr:0.08,kink:40,boardf:1.2,reg:0.03};
let RUNDO=null;// {v: the numbers, st: the plenum static before it was typed on Runout after the Reset, ty: what was typed}
function runUndoOff(){RUNDO=null;const b=$('resetRun');if(b){b.textContent='Reset';delete b.dataset.undo}}
// the static isn't Reset's to change, but typing it (or the friction rate, which sets it) on Runout is taken back with the rest, unless another screen has set it since
function runTyped(k,was){if(RUNDO&&(k==='avail'||k==='fr')){if(was!==RUNDO.ty)RUNDO.st=was;RUNDO.ty=S.avail}}
const PRESETS={
 bed:{cfm:100,mat:'flex',dia:6,len:25,stretch:1,sag:1,cut:0,kinks:0,path:'sub',tdia:12,tlen:20,tcfm:0,tcond:1,zdamp:0,damper:0.03,bend1:1,bend2:0,bend45:0,boot:'ceil'},
 living:{cfm:250,mat:'flex',dia:8,len:30,stretch:1,sag:1,cut:0,kinks:0,path:'wye',wyes:1,wyeLeg:'branch',tdia:14,tlen:15,tcfm:0,tcond:1,zdamp:0,damper:0,bend1:1,bend2:0,bend45:0,boot:'ceil'},
 far:{cfm:100,mat:'flex',dia:6,len:45,stretch:2,sag:2,cut:0,kinks:0,path:'wye',wyes:2,wyeLeg:'branch',tdia:12,tlen:30,tcfm:0,tcond:1.5,zdamp:0,damper:0.03,bend1:1,bend2:1,bend45:0,boot:'ceil'},
 upstairs:{cfm:150,mat:'flex',dia:7,len:35,stretch:1,sag:1,cut:0,kinks:0,path:'sub',tdia:14,tlen:25,tcfm:0,tcond:1,zdamp:0.03,damper:0.03,bend1:2,bend2:0,bend45:0,boot:'ceil'}
};
