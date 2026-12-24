/* depth-sort fittings; pieces tagged with a sub-part (e[2], and e[3] for another assembly) are grouped so they can be tapped and pointed out */
const sortEls=els=>{els.sort((p,q)=>p[0]-q[0]);let out='',cur='',buf='';const flush=()=>{if(!buf)return;if(cur){const [sb,as,of]=cur.split('|');out+=`<g data-sub="${sb}"${as?` data-asm="${as}"`:''}${of?` data-of="${of}"`:''}>${buf}</g>`}else out+=buf;buf=''};
  for(const e of els){const k=e[2]?e[2]+'|'+(e[3]||'')+'|'+(e[5]||''):'';if(k!==cur){flush();cur=k}buf+=e[1]}flush();return out};// e[5]: insulation also counts as the piece it covers
const isoTubeRun=(pts,r,mat,o)=>sortEls(tubeEls(pts,r,mat,o));
/* a tee fitting anywhere: run along `ax`, branch toward `bd`; beaded like malleable iron, or plain hubs for PVC (o.plain) */
function teeEls(c,ax,bd,mat,rf,o={}){const h=o.h||1.75,bl=o.plain?0:0.4,rb=rf*1.13,els=[];const at=(v,t)=>vadd(c,v,t);
  els.push([vdep(c),isoCyl(at(ax,-h+bl),at(ax,h-bl),rf,mat,{noFace:!!bl})]);
  if(bl){els.push([vdep(at(ax,-h+bl/2)),isoCyl(at(ax,-h),at(ax,-h+bl),rb,mat)]);els.push([vdep(at(ax,h-bl/2)),isoCyl(at(ax,h-bl),at(ax,h),rb,mat)])}
  els.push([vdep(at(bd,(h-bl)/2)),isoCyl(c,at(bd,h-bl),rf,mat,{noFace:!!bl})]);
  if(bl)els.push([vdep(at(bd,h-bl/2)),isoCyl(at(bd,h-bl),at(bd,h),rb,mat)]);
  return els}
/* Safe-T-Switch SS1 style: white PVC tee in the drain with the float chamber standing up, gray switch cap, lead wire */
function ss1Els(c,ax){const els=teeEls(c,ax,[0,0,1],'pvc',0.95,{plain:1,h:1.6});const top=[c[0],c[1],c[2]+1.6];
  els.push([vdep(top)+0.2,isoCyl([c[0],c[1],c[2]+1.4],[c[0],c[1],c[2]+3.3],0.82,'pvc')]);
  els.push([vdep(top)+1.9,isoCyl([c[0],c[1],c[2]+3.1],[c[0],c[1],c[2]+4.1],1.08,'gray')]);
  els.push([vdep(top)+2.8,isoHose([[c[0],c[1],c[2]+4.0],[c[0],c[1],c[2]+5.6],[c[0]+5,c[1]+2,c[2]+5.6]],0.16,PAL.wireBk,{bend:1.1})]);
  return els}
/* Safe-T-Switch SS2 style on the coil's secondary port: white PVC elbow with the float housing up top and its lead */
function ss2Els(a,c){const els=tubeEls([a,c,[c[0],c[1],c[2]+2.4]],0.62,'pvc',{hub:0.9,primer:1,primerA:1});
  els.push([vdep(c)+2.6,isoCyl([c[0],c[1],c[2]+2.2],[c[0],c[1],c[2]+3.3],1.08,'gray')]);
  els.push([vdep(c)+3.5,isoHose([[c[0],c[1],c[2]+3.2],[c[0],c[1],c[2]+4.6],[c[0]+5,c[1]+2,c[2]+4.6]],0.16,PAL.wireBk,{bend:1.1})]);
  return els}
