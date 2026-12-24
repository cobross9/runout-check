/* ---- metal piping drawn as real round pipe: shaded cylinders, hex wrench flats, beaded fittings, exposed threads ---- */
const TUBE={capl:['#a3a9ad','#ffffff','#eef0ef','#ced2d3','#90969a'],capld:['#7e858a','#e2e5e6','#cdd1d2','#adb2b5','#70777c'],capb:['#07090b','#3b424a','#20252b','#14181c','#060708'],capr:['#5e150f','#e1574a','#c3352a','#962920','#541310'],iron:['#121315','#858a92','#45494f','#282a2e','#0f1012'],brass:['#6a501d','#f7e09a','#c99f40','#8c6a25','#574118'],galv:['#5a6168','#f6f8fa','#b8c0c8','#858d96','#4c5258'],motor:['#0c0d0f','#767d85','#3a3f45','#202327','#0a0b0c']};
const TUBEFACE={iron:'#5c6067',brass:'#e0bd68',galv:'#d0d7de',motor:'#41464c'};
let _cg=0;
/* a straight pipe or fitting between two 3D points on one axis, r = outside radius in inches.
   o.hex = hex flats, o.noFace = skip the end you can see, o.threads = cut threads (o.dope = thread sealant on them) */
function isoCyl(a,b,r,mat,o={}){
  let A=P(...a),B=P(...b);const vis=(b[0]-a[0])+(b[1]-a[1])+(b[2]-a[2])>0?'b':'a';let visB=vis==='b';// the end facing the viewer (+x,+y,+z) is the one you see
  const dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1e-6;let u=[dx/L,dy/L],n=[-u[1],u[0]];
  if(n[1]<-1e-6||(Math.abs(n[1])<=1e-6&&n[0]<0)){[A,B]=[B,A];u=[-u[0],-u[1]];n=[-n[0],-n[1]];visB=!visB}// keep the lit side up
  const R=r*1.2247*ISO.sc,e=R*0.5774,ang=(Math.atan2(u[1],u[0])*180/Math.PI).toFixed(1),f=v=>v.toFixed(2);
  const q=(Q,du,dn)=>`${f(Q[0]+u[0]*du+n[0]*dn)} ${f(Q[1]+u[1]*du+n[1]*dn)}`;
  const body=o.hex?`M${q(A,0,-R)}L${q(B,0,-R)}L${q(B,.866*e,-R/2)}L${q(B,.866*e,R/2)}L${q(B,0,R)}L${q(A,0,R)}L${q(A,-.866*e,R/2)}L${q(A,-.866*e,-R/2)}Z`
    :`M${q(A,0,-R)}L${q(B,0,-R)}A${f(e)} ${f(R)} ${ang} 0 ${o.band?0:1} ${q(B,0,R)}L${q(A,0,R)}A${f(e)} ${f(R)} ${ang} 0 1 ${q(A,0,-R)}Z`;// (o.band: a band round it, both edges its front arcs)
  if(o.tint)return `<path d="${body}" fill="${o.tint}" fill-opacity="${o.op??.5}"/>`;
  const c=TUBE[mat],id='cg'+(_cg++),sw=(0.18*ISO.sc).toFixed(2),ln=`stroke="#0b0b0b" stroke-opacity=".6" stroke-width="${sw}" stroke-linejoin="round"`;
  const st=o.hex?[[0,c[1]],[.25,c[1]],[.25,c[2]],[.75,c[2]],[.75,c[3]],[1,c[3]]]:[[0,c[0]],[.17,c[1]],[.44,c[2]],[.82,c[3]],[1,c[4]]];
  let g=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(A[0]-n[0]*R)}" y1="${f(A[1]-n[1]*R)}" x2="${f(A[0]+n[0]*R)}" y2="${f(A[1]+n[1]*R)}">${st.map(([k,col])=>`<stop offset="${k}" stop-color="${col}"/>`).join('')}</linearGradient>`;
  g+=o.noEnds?`<path d="${body}" fill="url(#${id})"/><path d="M${q(A,0,-R)}L${q(B,0,-R)}M${q(A,0,R)}L${q(B,0,R)}" fill="none" ${ln}/>`:`<path d="${body}" fill="url(#${id})" ${ln}/>`;
  if(o.seam)g+=`<path d="M${q(A,0,-R*0.48)}L${q(B,0,-R*0.48)}" fill="none" stroke="#9a9ea3" stroke-opacity=".3" stroke-width="${f(0.05*ISO.sc)}"/>`;// glued seam along a foam sleeve
  if(o.threads){const t=`d="M${q(A,0,0)}L${q(B,0,0)}" fill="none" stroke-width="${f(2*R*0.94)}"`;g+=(o.dope?`<path ${t} stroke="#e8d27a" stroke-opacity=".45"/>`:'')+`<path ${t} stroke="#000" stroke-opacity=".42" stroke-dasharray="${f(.09*ISO.sc)} ${f(.11*ISO.sc)}"/>`}
  if(!o.noFace&&(!o.faceOnly||o.faceOnly===vis)){const C=visB?B:A;
    g+=o.hex?`<path d="M${[30,90,150,210,270,330].map(t=>q(C,e*Math.cos(t*Math.PI/180),R*Math.sin(t*Math.PI/180))).join('L')}Z" fill="${TUBEFACE[mat]}" ${ln}/>`
      :`<path d="M${q(C,0,-R)}A${f(e)} ${f(R)} ${ang} 0 1 ${q(C,0,R)}A${f(e)} ${f(R)} ${ang} 0 1 ${q(C,0,-R)}Z" fill="${TUBEFACE[mat]}" ${ln}/>`;
    if(o.bore){const k=o.bore;g+=`<path d="M${q(C,0,-R*k)}A${f(e*k)} ${f(R*k)} ${ang} 0 1 ${q(C,0,R*k)}A${f(e*k)} ${f(R*k)} ${ang} 0 1 ${q(C,0,-R*k)}Z" fill="${o.boreFill||'#15181b'}"/>`}}
  return g}
