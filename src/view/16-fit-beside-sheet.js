/* fit the whole system into what the sheet leaves showing: left of it on a tablet, above it on a phone */
function fitSys(){const r=drawBox(),B=bDrawSVG.base,sh=$('bSheet');if(r.width<10||!B||sh.hidden)return;const s=sh.getBoundingClientRect();
  const si=safeIn();let x0=si.l,x1=r.width-si.r,y0=si.t,y1=r.height-si.b;if(s.left>r.left+r.width*0.3)x1=Math.min(x1,s.left-r.left-8);else y1=Math.min(y1,s.top-r.top-8);
  const w=x1-x0,h=y1-y0;if(w<60||h<60)return;const sc=Math.min(w/B[2],h/B[3])*0.94;
  viewTo({scale:sc,cx:B[0]+B[2]/2+(r.width/2-(x0+x1)/2)/sc,cy:B[1]+B[3]/2+(r.height/2-(y0+y1)/2)/sc},300)}
