/* ---- what the ducts look like as found: how each run is hung, its jacket, whether it's still on its box ('ret' = all the return flex).
   DUCTOK draws every duct the way it should be, to show the customer the difference, without touching what was recorded ---- */
let DUCTOK=false;
const tightAtt=()=>lowHead((S.bAttic||{}).head)&&S.bOrient!=='down',// a downflow unit's ducts run under the floor, not through the attic
  ductRec=id=>({...DUCT_DEF,...(tightAtt()?{x:'both',q:'flat'}:{}),...((S.bDuct||{})[id]||{})}),ductCond=id=>DUCTOK?DUCT_DEF:ductRec(id);
/* where the unit is: horizontal in the attic, vertical (upflow) standing in the attic, or vertical in a closet (upflow or downflow) */
const vAttic=()=>S.bOrient==='up'&&S.bLoc==='attic',closetRet=()=>S.bOrient!=='horiz'&&!vAttic();// a closet's first return is its platform or return box
