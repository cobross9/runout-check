/* sheet-metal starting collar out of a plenum face with the flex strapped over it; axis points out of the face. Returns collar and run in painter's order. */
/* a return duct's ends: the jacket pulled over the collar at the unit unless it's marked bare, and down over the grille box's collar unless the duct is off it */
const retJk=()=>{const d=ductCond('ret');return {col:d.w==='bare'?{bare1:true}:{cover1:0.01},end:d.c==='off'?{}:{cover0:0.01}}};
function collarRun(c,axis,r,run,damper,jr){const tip=vadd(c,axis,4.5);let col=isoCyl(c,vadd(c,axis,0.18),r+0.9,'galvT',{noFace:vdep(axis)<0})+masticAt(c,axis,r+3.3,r+0.05)+isoCyl(c,tip,r,'galvT',{noFace:1})+isoCyl(vadd(c,axis,3.1),vadd(c,axis,3.35),r+0.16,'galvT',{noFace:vdep(axis)<0});
  let dm='';if(damper){const up=axis[2]?[0,1,0]:[0,0,1],m=vadd(vadd(c,axis,1.05),up,jr||r);const side=axis[0]?[0,1,0]:[1,0,0];// with the jacket over the collar, the damper's handle comes out through it
    dm+=isoBoxM(...vadd(vadd(m,axis.map(Math.abs),-0.7),side,-0.5),...(axis[0]?[1.4,1,0.2]:axis[1]?[1,1.4,0.2]:[1,0.2,1.4]),'galv')
      +isoHose([vadd(vadd(m,up,0.32),axis,-1.4),vadd(vadd(m,up,0.32),axis,1.4)],0.22,['#111','#3a3a3a','#1a1a1a','#8a8a8a'])+isoBall(vadd(m,up,0.55),0.36,'galv')}
  return jr?col+run+masticSleeve(c,axis,jr+0.12,1.55)+dm:col+dm+run}
/* ceiling box: galvanized supply boot (or return filter-grille box) on the ceiling drywall, round collar on top for the flex */
function isoBoot(x,y,z,size,kind='sup',dia=6){const sup=kind!=='ret';const bx=sup?Math.max(12,dia+4):Math.max(24,dia+6),h=sup?6:8,r=dia/2;
  let s=isoBoxM(x-bx/2,y-bx/2,z,bx,bx,h,'galv');
  if(!sup){const F=FP('top',[x-bx/2,y-bx/2,z+h]);s+=`<path d="${fpath(F,[[1,1],[bx-1,1],[bx-1,bx-1],[1,bx-1]])}" fill="none" stroke="var(--ret)" stroke-opacity=".6" stroke-width="${(0.5*ISO.sc).toFixed(2)}"/>`}
  else{const F=FP('top',[x-bx/2,y-bx/2,z+h]);s+=`<path d="${fpath(F,[[0.8,0.8],[bx-0.8,0.8],[bx-0.8,bx-0.8],[0.8,bx-0.8]])}" fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="${(0.4*ISO.sc).toFixed(2)}"/>`}
  s+=isoCyl([x,y,z+h-0.05],[x,y,z+h+0.15],r+0.8,'galvT')+masticAt([x,y,z+h],[0,0,1],Math.min(r+2.9,bx/2+0.2),r+0.05)+isoCyl([x,y,z+h],[x,y,z+h+2.5],r,'galvT',{bore:0.9});
  return s}
