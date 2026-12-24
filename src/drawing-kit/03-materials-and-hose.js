/* ===== field-detail kit: real materials, pipe fittings, doors, ducts ===== */
Object.assign(TUBE,{pvc:['#7d848c','#ffffff','#e9ebee','#c3c9cf','#8a9199'],copper:['#5a2a10','#ffd0a8','#cc7a45','#8c4a22','#4a2310'],
  galvT:['var(--g0)','var(--g1)','var(--g2)','var(--g3)','var(--g4)'],gray:['#2e3236','#b3b9bf','#7a8086','#53585d','#25282b'],black:['#000','#5a5a5a','#262626','#141414','#000']});
Object.assign(TUBEFACE,{pvc:'#f3f4f6',copper:'#dc9563',galvT:'var(--g5)',gray:'#8e949a',black:'#3a3a3a'});
/* Armaflex: black closed-cell rubber foam, a soft satin skin; the cut end is a little lighter */
Object.assign(TUBE,{foam:['#050505','#5c5f63','#2c2d30','#18191b','#050505']});Object.assign(TUBEFACE,{foam:'#34363a'});
const PAL={copper:['#5e2d10','#cd7d48','#97511f','#ffd4b0'],foam:['#000','#2c2c2c','#141414','#707070'],wireW:['#6e6e6e','#f1f1f1','#c4c4c4','#fff'],wireBk:['#000','#2b2b2b','#111','#808080'],wireR:['#4f0b07','#d2342c','#98201a','#ff9a92'],conduit:['#30353a','#aeb5bc','#7d848b','#f0f3f5'],nm:['#7a7462','#f2efe4','#cfc9b6','#fff'],tstat:['#3d240f','#9a6532','#6e4421','#d9a878']};
/* a sphere: elbow knuckles and bends */
function isoBall(c,r,mat){const [X,Y]=P(...c),R=r*1.2247*ISO.sc,t=TUBE[mat],id='cg'+(_cg++),f=v=>v.toFixed(2);
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(X-0.38*R)}" cy="${f(Y-0.42*R)}" r="${f(1.5*R)}"><stop offset="0" stop-color="${t[1]}"/><stop offset=".42" stop-color="${t[2]}"/><stop offset=".8" stop-color="${t[3]}"/><stop offset="1" stop-color="${t[4]}"/></radialGradient><circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="url(#${id})" stroke="#0b0b0b" stroke-opacity=".6" stroke-width="${(0.18*ISO.sc).toFixed(2)}"/>`}
const vdep=q=>q[0]+q[1]+q[2],vadd=(p,v,t)=>p.map((q,k)=>q+v[k]*t),vmid=(p,q)=>p.map((v,k)=>(v+q[k])/2),vdir=(p,q)=>{const d=[0,1,2].map(k=>q[k]-p[k]),L=Math.hypot(...d)||1;return d.map(v=>v/L)};
/* a bendable tube (copper, insulated suction, wire, conduit) through 3D corner points with smooth bends; pal = [edge, base, shade, light] */
function isoHose(pts,r,pal,o={}){const out=[pts[0]],n=pts.length;
  for(let j=1;j<n-1;j++){const c=pts[j],d1=vdir(pts[j-1],c),d2=vdir(c,pts[j+1]);const Rb=Math.min(o.bend||r*3,Math.hypot(...[0,1,2].map(k=>c[k]-pts[j-1][k]))/2,Math.hypot(...[0,1,2].map(k=>pts[j+1][k]-c[k]))/2);
    const O=vadd(vadd(c,d1,-Rb),d2,Rb);for(let k=0;k<=8;k++){const th=k/8*Math.PI/2;out.push(O.map((v,i)=>v-d2[i]*Rb*Math.cos(th)+d1[i]*Rb*Math.sin(th)))}}
  out.push(pts[n-1]);
  const f=v=>v.toFixed(2),d='M'+out.map(p=>P(...p).map(f).join(' ')).join('L'),W=2*r*1.2247*ISO.sc,b=`d="${d}" fill="none" stroke-linejoin="round"`;
  return `<path ${b} stroke="${pal[0]}" stroke-width="${f(W+(o.ew??0.3)*ISO.sc)}" stroke-linecap="round"/><path ${b} stroke="${pal[1]}" stroke-width="${f(W)}" stroke-linecap="round"/>`
   +`<path ${b} stroke="${pal[2]}" stroke-width="${f(W*0.38)}" transform="translate(${f(W*0.1)} ${f(W*0.22)})"/>`
   +`<path ${b} stroke="${pal[3]}" stroke-opacity=".85" stroke-width="${f(W*0.17)}" transform="translate(${f(-W*0.09)} ${f(-W*0.22)})"/>`
   +(o.spiral?`<path ${b} stroke="#000" stroke-opacity="${o.spo??'.35'}" stroke-width="${f(W)}" stroke-dasharray="${f(.14*ISO.sc)} ${f(.22*ISO.sc)}"/>`:'')}
