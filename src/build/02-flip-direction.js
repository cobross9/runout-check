/* switch discharge side; boxes the user dragged are mirrored with the equipment so the layout flips as a whole */
function flipFlow(v){if(S.bFlow===v)return;const T=bDrawSVG.total;if(S.bOrient==='horiz'&&T){const np={};Object.entries(S.bPos||{}).forEach(([k,p])=>np[k]=[Math.round(T-p[0]),p[1]]);S.bPos=np}S.bFlow=v;bZ.scale=0;tick();render()}
