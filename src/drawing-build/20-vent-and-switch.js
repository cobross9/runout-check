/* a straight vertical pipe with bands/couplings (z0 up `len`), drawn bottom to top so every ring sits right */
function isoStack(x,y,z0,len,r,mat,rings,o={}){const rs=rings.slice().sort((a,b)=>a[0]-b[0]);let s='',z=z0;
  rs.forEach(([h,l,rr])=>{const a=z0+h;if(a>z+0.01)s+=isoCyl([x,y,z],[x,y,a],r,mat,{noFace:1});s+=isoCyl([x,y,a],[x,y,a+l],rr,mat,{});if(o.primer){s+=isoCyl([x,y,a-0.6],[x,y,a],r*1.03,mat,{tint:'#7b3cae',op:.4})}z=a+l;if(o.primer&&z<z0+len-0.6)s+=isoCyl([x,y,z],[x,y,z+0.6],r*1.03,mat,{tint:'#7b3cae',op:.4})});
  s+=isoCyl([x,y,z],[x,y,z0+len],r,mat,{bore:o.bore||0.8});return s}
/* furnace vent: 80% = double-wall B-vent with its joint bands; 90% = white PVC exhaust and combustion-air pipes with glued couplings */
function ventStack(x,y,z0,len,eff90,k=1){if(!eff90)return pieceOut([['flue',isoStack(x,y,z0,len,2.4,'galvT',[[0.6,0.55,2.62],[len*0.45,0.55,2.62]],{bore:0.72})]]);
  const a=isoStack(x,y,z0,len,1.75,'pvc',[[11,2.4,2.08],[27,2.4,2.08]],{primer:1,bore:0.84}),b=isoStack(x+5.2*k,y,z0,len-6,1.75,'pvc',[[9,2.4,2.08],[24,2.4,2.08]],{primer:1,bore:0.84});
  return pieceOut(k>0?[['exhaust',a],['intake',b]]:[['intake',b],['exhaust',a]])}
/* furnace service switch: steel handy box with a toggle cover on the cabinet top, flexible metal conduit into the cabinet, NM cable up to the rafters */
function serviceSwitch(x,y,z,top){let s=isoHose([[x,y+1,z+3.8],[x,y+1,top!=null?Math.max(z+8,Math.min(z+24,top)):z+24]],0.3,PAL.nm);
  s+=isoBoxM(x-1.15,y,z,2.3,2,4,'galv');const F=FP('y',[x-1.15,y+2,z]);
  s+=`<path d="${frect(F,0.22,0.3,2.08,3.7)}" fill="#d7dbdf" stroke="#000" stroke-opacity=".35" stroke-width=".14"/><path d="${frect(F,0.9,1.55,1.4,2.45)}" fill="#2a2a2a"/>`+isoHose([[x,y+2.05,z+2],[x,y+2.9,z+2.45]],0.17,PAL.wireW);
  s+=isoHose([[x+1.15,y+1,z+0.9],[x+3.6,y+1,z+0.9],[x+3.6,y+1,z-0.2]],0.36,PAL.conduit,{spiral:true,bend:1.1});return s}
