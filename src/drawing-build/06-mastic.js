/* ===== duct mastic ("pookie"): the gray-black paste brushed thick over every joint the air passes through, a few inches wide, its edges ragged where
   the brush stopped, with brush marks and a wet shine. Faces looking +x, +y, +z shade like the boxes it's on ===== */
const MAST={f:['#2f2e33','#3b3a3f','#4d4c52'],edge:'#141316',lite:'#706f76',dark:'#1f1e22',wet:'#e4e2e8'};
/* the joint between two boxes [[x0,x1],[y0,y1],[z0,z1]] that meet along axis k (0: the horizontal line; 2: the upright stack); A ends at A[k][1], B starts
   at B[k][0] (the drawing's breathing room between them is bridged). The faces you see are the +x/+y/+z ones, so the paste shows on the seam's two
   faces across k, and on A's end face (which faces you) where A stands out past the opening. Returns quads {pts, f: the face's axis, rag: which of the
   four edges are brushed}: a = on A (after A's box), br = across the gap (before B's box, where B stands out past the seam and hides part of it),
   brB = across the gap where B's face carries straight on (after B's box, so B's edge and its foil tape don't show through), b = on B (after B's box). w = how far it spreads each way.
   A box's 4th entry {skip:[axes]} keeps the paste off those faces (a filter cabinet's door, a furnace's doors: they have to come off) */
function sealJoint(A,B,k,w=1.15){const [i,j]=k===0?[1,2]:[0,1],S=[0,1,2].map(a=>[Math.max(A[a][0],B[a][0]),Math.min(A[a][1],B[a][1])]),out={a:[],br:[],brB:[],b:[]};
  if(S[i][1]-S[i][0]<1||S[j][1]-S[j][0]<1)return out;
  const ka=A[k][1],kb=B[k][0],near=(u,v)=>Math.abs(u-v)<0.05,at=(kv,f,fv,g,gv)=>{const p=[0,0,0];p[k]=kv;p[f]=fv;p[g]=gv;return p},ok=(X,f)=>!(X[3]&&X[3].skip&&X[3].skip.includes(f));
  // the band on the seam's face looking +f, running across g: on A by the joint (round the corner where A carries on past the opening), across the gap, on B
  const band=(f,g)=>{const fv=S[f][1],g0=S[g][0],Q=(k0,k1,g1)=>[at(k0,f,fv,g,g0),at(k1,f,fv,g,g0),at(k1,f,fv,g,g1),at(k0,f,fv,g,g1)];
    if(near(A[f][1],fv)&&ok(A,f)){const ex=A[g][1]>S[g][1]+0.05;out.a.push({pts:Q(ka-w,ka,ex?Math.min(A[g][1],S[g][1]+w):S[g][1]),f,rag:[0,0,ex?1:0,1]})}
    if(kb-ka>0.01)(near(B[f][1],fv)?out.brB:out.br).push({pts:Q(ka,kb,S[g][1]),f,rag:[0,0,0,0]});
    if(near(B[f][1],fv)&&ok(B,f)){const ex=B[g][1]>S[g][1]+0.05;out.b.push({pts:Q(kb,kb+w,ex?Math.min(B[g][1],S[g][1]+w):S[g][1]),f,rag:[0,1,ex?1:0,0]})}};
  band(i,j);band(j,i);
  // A standing out past the opening: a strip on A's end face hugging the seam's edge, round the corner if A stands out both ways
  const end=(f,g)=>{if(A[f][1]<=S[f][1]+0.05)return;const f0=S[f][1],f1=Math.min(A[f][1],f0+w),wrap=A[g][1]>S[g][1]+0.05,g1=wrap?Math.min(A[g][1],S[g][1]+w):S[g][1],g0=S[g][0];
    out.a.push({pts:[at(ka,f,f0,g,g0),at(ka,f,f1,g,g0),at(ka,f,f1,g,g1),at(ka,f,f0,g,g1)],f:k,rag:[0,1,wrap?1:0,0]})};
  end(i,j);end(j,i);
  return out}
/* a smooth wobble that comes out the same every redraw (where the brush stopped), from a point and a step along the edge */
const mWob=(p,t)=>{const h=Math.sin(p[0]*12.9898+p[1]*78.233+p[2]*37.719)*43758.5453,ph=(h-Math.floor(h))*6.283;return 0.55*Math.sin(t*1.9+ph)+0.3*Math.sin(t*4.3+ph*2.7)+0.15*Math.sin(t*8.9+ph*5.1)};
/* the paste over sealJoint's quads: filled, the brushed edges wandering a little and a shade darker, and close up the brush strokes along the seam
   and a wet glint or two */
function masticSvg(qs){if(!qs||!qs.length)return '';const f2=v=>v.toFixed(2),sc=ISO.sc,lod=!!bDrawSVG.detail&&!bDrawSVG.lite,pth=a=>'M'+a.map(p=>P(...p).map(f2).join(' ')).join('L'),lp=(a,b,t)=>a.map((v,m)=>v+(b[m]-v)*t);let s='';
  for(const q of qs){const C=q.pts,ctr=[0,1,2].map(a=>(C[0][a]+C[1][a]+C[2][a]+C[3][a])/4),poly=[],rags=[];
    for(let e=0;e<4;e++){const a=C[e],b=C[(e+1)%4];if(!q.rag[e]){poly.push(a);continue}
      const d=[0,1,2].map(m=>b[m]-a[m]),L=Math.hypot(...d),u=d.map(v=>v/L),tc=[0,1,2].map(m=>ctr[m]-a[m]),dt=tc[0]*u[0]+tc[1]*u[1]+tc[2]*u[2],inw=[0,1,2].map(m=>tc[m]-u[m]*dt),il=Math.hypot(...inw)||1,o=inw.map(v=>-v/il);
      const n=Math.max(3,Math.round(L/0.4)),r=[];for(let t=0;t<=n;t++){const fr=t/n,amp=0.34*Math.pow(Math.sin(Math.PI*fr),0.35),wv=mWob(a,t*0.7)*amp;r.push([0,1,2].map(m=>a[m]+u[m]*L*fr+o[m]*wv))}
      poly.push(...r.slice(0,-1));rags.push(r)}
    s+=`<path d="${pth(poly)}Z" fill="${MAST.f[q.f]}"/>`;
    rags.forEach(r=>{s+=`<path d="${pth(r)}" fill="none" stroke="${MAST.edge}" stroke-opacity=".55" stroke-width="${f2(0.12*sc)}" stroke-linejoin="round"/>`});
    if(lod){const ac=[0,1,2].map(m=>C[1][m]-C[0][m]),al=Math.hypot(...ac)||1,an=ac.map(v=>v/al);
      [[0.26,MAST.lite,0.38],[0.5,MAST.dark,0.5],[0.74,MAST.lite,0.3]].forEach(([fr,col,op],z)=>{const a=lp(C[0],C[1],fr),b=lp(C[3],C[2],fr),pts=[];
        for(let t=0;t<=6;t++){const p=lp(a,b,t/6),wv=mWob(a,t*1.3+z)*0.1*al;pts.push(p.map((v,m)=>v+an[m]*wv))}
        s+=`<path d="${pth(pts)}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${f2(0.1*sc)}" stroke-linecap="round" stroke-linejoin="round"/>`});
      [[0.38,0.3],[0.62,0.72]].forEach(([fa,fb])=>{const a=lp(lp(C[0],C[1],fa),lp(C[3],C[2],fa),fb),b=lp(lp(C[0],C[1],fa),lp(C[3],C[2],fa),Math.min(1,fb+0.07));
        s+=`<path d="${pth([a,b])}" fill="none" stroke="${MAST.wet}" stroke-opacity=".5" stroke-width="${f2(0.09*sc)}" stroke-linecap="round"/>`})}}
  return s}
/* mastic round a collar where it comes off its box: a ragged ring of paste on the face from the collar (r0) out to about r1 (the flex's jacket hides the
   inner part); only on a face you can see */
function masticRing(c,axis,r1,r0){if(vdep(axis)<=0)return '';const f2=v=>v.toFixed(2),[u,v]=axis[2]?[[1,0,0],[0,1,0]]:axis[1]?[[1,0,0],[0,0,1]]:[[0,1,0],[0,0,1]],fi=axis[2]?2:axis[1]?1:0,pts=[],inn=[];
  const on=(R,a)=>P(...[0,1,2].map(m=>c[m]+axis[m]*0.2+u[m]*R*Math.cos(a)+v[m]*R*Math.sin(a))),d=a=>'M'+a.map(p=>p.map(f2).join(' ')).join('L')+'Z';
  for(let t=0;t<44;t++){const a=t/44*Math.PI*2;pts.push(on(r1+0.34*mWob(c,a*2.2),a));inn.push(on(r0,-a))}
  let s=`<path d="${d(pts)}${d(inn)}" fill="${MAST.f[fi]}" fill-rule="evenodd"/><path d="${d(pts)}" fill="none" stroke="${MAST.edge}" stroke-opacity=".5" stroke-width="${f2(0.12*ISO.sc)}" stroke-linejoin="round"/>`;
  if(bDrawSVG.detail&&!bDrawSVG.lite)[[0.7,1.0],[3.6,0.8]].forEach(([a0,da])=>{const R=r1-0.55,q=[0,1,2,3].map(t=>{const a=a0+da*t/3;return P(...[0,1,2].map(m=>c[m]+axis[m]*0.2+u[m]*R*Math.cos(a)+v[m]*R*Math.sin(a)))});
    s+=`<path d="M${q.map(p=>p.map(f2).join(' ')).join('L')}" fill="none" stroke="${MAST.wet}" stroke-opacity=".45" stroke-width="${f2(0.09*ISO.sc)}" stroke-linecap="round"/>`});
  return s}
const masticAt=(c,axis,r1,r0)=>asmG('seal',wrapSub('mastic',masticRing(c,axis,r1,r0),1));
/* the paste on the duct itself where it comes onto its collar: a band round the jacket (radius R) from the face out about h, its edge ragged; only the
   half facing you, since the duct carries on past it. Goes on after the duct, under the damper's handle */
function masticSleeve(c,axis,R,h){const f2=v=>v.toFixed(2),[u,v]=axis[2]?[[1,0,0],[0,1,0]]:axis[1]?[[1,0,0],[0,0,1]]:[[0,1,0],[0,0,1]],phi=Math.atan2(v[0]+v[1]+v[2],u[0]+u[1]+u[2]),n=30,top=[],bot=[];
  const rim=(a,d)=>P(...[0,1,2].map(m=>c[m]+axis[m]*d+(u[m]*Math.cos(a)+v[m]*Math.sin(a))*R));
  for(let t=0;t<=n;t++){const a=phi-Math.PI/2+Math.PI*t/n;top.push(rim(a,h+0.3*mWob(c,a*2.3+1.7)));bot.push(rim(a,0.16))}
  const d=a=>a.map(p=>p.map(f2).join(' ')).join('L'),A0=rim(phi-Math.PI/2,h/2),A1=rim(phi+Math.PI/2,h/2),id='cg'+(_cg++),lod=bDrawSVG.detail&&!bDrawSVG.lite;
  // shaded round the duct like the jacket under it: darker at the sides, lighter toward the light
  let s=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f2(A0[0])}" y1="${f2(A0[1])}" x2="${f2(A1[0])}" y2="${f2(A1[1])}"><stop offset="0" stop-color="${MAST.dark}"/><stop offset=".3" stop-color="${MAST.f[2]}"/><stop offset=".62" stop-color="${MAST.f[1]}"/><stop offset="1" stop-color="${MAST.dark}"/></linearGradient>`
    +`<path d="M${d(top)}L${d(bot.slice().reverse())}Z" fill="url(#${id})"/><path d="M${d(top)}" fill="none" stroke="${MAST.edge}" stroke-opacity=".55" stroke-width="${f2(0.12*ISO.sc)}" stroke-linejoin="round"/>`;
  if(lod)[[0.3,0.55,MAST.lite,.35],[0.42,0.3,MAST.wet,.45],[0.62,0.72,MAST.lite,.3]].forEach(([t0,hh,col,op])=>{const q=[0,1,2,3].map(k=>rim(phi-Math.PI/2+Math.PI*(t0+k*0.05),h*hh));
    s+=`<path d="M${d(q)}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${f2(0.09*ISO.sc)}" stroke-linecap="round"/>`});
  return asmG('seal',wrapSub('mastic',s,1))}
/* every joint of the line sealed: boxes by id, the pairs that meet (in the order they're drawn: the first of each pair is the one drawn before), axis k.
   Returns what goes on each box after its own shape (on), what goes just before it (pre: the band across the gap), and one flag for the lot */
function sealPlan(boxes,pairs,k){const out={},all=[],add=(id,key,qs)=>{const s=masticSvg(qs);if(!s)return;const w=wrapSub('mastic',s,1),o=out[id]||(out[id]={on:'',pre:''});o[key]+=w;all.push(s)};
  for(const [a,b] of pairs){const A=boxes[a],B=boxes[b];if(!A||!B)continue;const j=sealJoint(A,B,k);add(a,'on',j.a);add(b,'pre',j.br);add(b,'on',[...j.b,...j.brB])}
  const g=key=>id=>out[id]&&out[id][key]?asmG('seal',out[id][key]):'';
  return {on:g('on'),pre:g('pre'),flag:()=>all.length?flagsOnly({mastic:all}):''}}
