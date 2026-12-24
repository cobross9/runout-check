/* a return chase: built into the house, from the grille down in the hall up through the wall into a box on the attic floor (sheet metal or
   ductboard). The system butts up to that box, takes a duct off it, or reaches it with a ductboard extension when it's too thin for a collar */
const CHASES=[['3.5x14','3½×14 stud bay'],['6x14','6×14'],['8x20','8×20'],['10x24','10×24'],['14x24','14×24']],CHASE_HOOK={butt:'Butted up to it',duct:'Duct from the chase',board:'Ductboard extension'};
const chaseOn=()=>!!S.bRetChase&&!closetRet(),chaseDim=()=>{const m=String(S.bChase||'10x24').split('x').map(Number);return [m[0]||8,m[1]||20]};
const chaseMax=ch=>Math.round(ch[0]*ch[1]/144*700/50)*50;// about the most it should carry: 700 fpm through it
const retFlex=()=>{const n=closetRet()?Math.max(0,S.bRet-1):S.bRet;return chaseOn()&&S.bChaseHook!=='duct'?n-1:n};// return flex runs drawn
