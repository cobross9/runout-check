// the drawn length of every duct of the system in S, leaving what the last real drawing recorded (paths, labels, bounds) exactly as it was
function measureLens(){const keep={};for(const k of Object.keys(bDrawSVG))keep[k]=bDrawSVG[k];const zl=ISO.zl;let len=null;
  try{bDrawSVG();len=bDrawSVG.len||{}}catch(e){len=null}
  finally{for(const k of Object.keys(bDrawSVG))if(!(k in keep))delete bDrawSVG[k];Object.assign(bDrawSVG,keep);ISO.zl=zl}
  return len}
