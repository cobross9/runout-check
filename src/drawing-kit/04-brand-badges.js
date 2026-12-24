/* the brand on the cabinet's front, painted on the face it sits on */
function fbadge(F,u,v,txt,maxW,o={}){const t=String(txt).toUpperCase().replace(/\s+/g,' ').trim().slice(0,24);if(!t)return '';const sp=t.indexOf(' '),L=t.length>10&&sp>0?[t.slice(0,sp),t.slice(sp+1)]:[t];
  const fs=Math.min(o.fs?o.fs[L.length-1]:L.length>1?2.1:2.6,maxW/(Math.max(4,...L.map(x=>x.length))*0.8));if(fs<0.9)return '';const p=F(u,v),a=F(u+1,v),c=F(u,v-1),f=x=>x.toFixed(3),lh=fs*1.15;
  return `<text class="ubadge" transform="matrix(${f(a[0]-p[0])} ${f(a[1]-p[1])} ${f(c[0]-p[0])} ${f(c[1]-p[1])} ${f(p[0])} ${f(p[1])})" text-anchor="middle" dominant-baseline="central" style="--bfs:${fs.toFixed(2)}px;font-size:${fs.toFixed(2)}px${o.fill?';fill:'+o.fill+';fill-opacity:.94':''}">${L.map((x,i)=>`<tspan x="0" y="${f((i-(L.length-1)/2)*lh)}">${esc(x)}</tspan>`).join('')}</text>`}
/* (v164) each maker's badge, drawn the way it looks on their equipment (from their own product photos): M maps (u, v) on a face (v up) to the
   page, (u, v) is the badge's middle, k scales it (1 = an outdoor unit's). Returns '' for a brand with no badge drawn yet */
function ftext(M,u,v,txt,fs,o={}){const p=M(u,v),a=M(u+1,v),c=M(u,v-1),f=x=>x.toFixed(3);
  return `<text class="ubadge" transform="matrix(${f(a[0]-p[0])} ${f(a[1]-p[1])} ${f(c[0]-p[0])} ${f(c[1]-p[1])} ${f(p[0])} ${f(p[1])})" text-anchor="${o.anchor||'middle'}" dominant-baseline="central" style="--bfs:${fs.toFixed(2)}px;font-size:${fs.toFixed(2)}px;letter-spacing:${o.ls==null?0:o.ls}em;fill:${o.fill};fill-opacity:1;font-weight:${o.w||800}${o.it?';font-style:italic':''}${o.ff?';font-family:'+o.ff:''}">${esc(txt)}</text>`}
const mPath=(M,q)=>'M'+q.map(([u,v])=>{const s=M(u,v);return s[0].toFixed(2)+' '+s[1].toFixed(2)}).join('L')+'Z';
const ellQ=(u,v,a,b,n=36)=>{const q=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2;q.push([u+a*Math.cos(t),v+b*Math.sin(t)])}return q};
const rrQ=(u,v,w,h,r)=>{const q=[],R=Math.min(r,w/2,h/2);[[u+w/2-R,v-h/2+R,-Math.PI/2],[u+w/2-R,v+h/2-R,0],[u-w/2+R,v+h/2-R,Math.PI/2],[u-w/2+R,v-h/2+R,Math.PI]].forEach(([a,b,t0])=>{for(let k=0;k<=5;k++){const t=t0+k/5*Math.PI/2;q.push([a+R*Math.cos(t),b+R*Math.sin(t)])}});return q};
function brandBadge(M,u,v,b,k=1,o={}){const sw=x=>Math.max(.3,x*k*ISO.sc).toFixed(2),sq=!!o.sq;
  if(b==='lennox')return `<path class="obadge" d="${mPath(M,ellQ(u,v,3.6*k,1.3*k))}" fill="#ffffff" stroke="#c8102e" stroke-width="${sw(.24)}"/>`
    +`<path d="${mPath(M,ellQ(u,v,3.2*k,1.02*k))}" fill="none" stroke="#c8102e" stroke-opacity=".7" stroke-width="${sw(.06)}"/>`+ftext(M,u,v,'LENNOX',1.05*k,{fill:'#c8102e',it:1,w:900,ls:.06});
  if(b==='carrier')return `<path class="obadge" d="${mPath(M,ellQ(u,v,2.9*k,1.15*k))}" fill="#1d4f9f" stroke="#d4d7db" stroke-width="${sw(.2)}"/>`
    +`<path d="${mPath(M,ellQ(u,v,2.62*k,0.92*k))}" fill="none" stroke="#8fb0e0" stroke-opacity=".8" stroke-width="${sw(.05)}"/>`+ftext(M,u,v,'Carrier',1.0*k,{fill:'#ffffff',it:1,w:700,ff:'Georgia, "Times New Roman", serif'});
  if(b==='trane'){if(sq)return `<path class="obadge" d="${mPath(M,rrQ(u,v,2.3*k,2.1*k,.45*k))}" fill="#2b2d30" stroke="#47494c" stroke-width="${sw(.08)}"/>`
      +`<path d="${mPath(M,ellQ(u-0.55*k,v,.36*k,.36*k,24))}" fill="#e2352b"/>`+ftext(M,u+0.28*k,v,'TRANE',.42*k,{fill:'#e2352b',w:900,it:1});
    return `<path class="obadge" d="${mPath(M,rrQ(u,v,6.4*k,1.35*k,.67*k))}" fill="#2b2d30" stroke="#47494c" stroke-width="${sw(.08)}"/>`
      +`<path d="${mPath(M,ellQ(u-1.75*k,v,.5*k,.5*k,24))}" fill="#e2352b"/>`+ftext(M,u-1.05*k,v,'TRANE',.62*k,{fill:'#e2352b',w:900,it:1,anchor:'start'})}
  if(b==='goodman')return `<path class="obadge" d="${mPath(M,rrQ(u,v,5.6*k,1.55*k,.45*k))}" fill="#d71f27"/>`
    +`<path d="${mPath(M,rrQ(u,v,5.2*k,1.18*k,.32*k))}" fill="none" stroke="#ffffff" stroke-width="${sw(.09)}"/>`+ftext(M,u,v,'Goodman',.9*k,{fill:'#ffffff',w:800});
  if(b==='amana')return `<path class="obadge" d="${mPath(M,rrQ(u,v,6.2*k,1.75*k,.3*k))}" fill="#121212" stroke="#3a3a3a" stroke-width="${sw(.06)}"/>`
    +ftext(M,u,v-0.18*k,'Amana',1.05*k,{fill:'#d8232a',w:900,it:1})+ftext(M,u+0.4*k,v+0.52*k,'Heating & Air Conditioning',.28*k,{fill:'#ffffff',w:600,it:1});
  if(b==='ruud')return `<path class="obadge" d="${mPath(M,ellQ(u,v,1.9*k,1.9*k,40))}" fill="#262626" stroke="#a7adb3" stroke-width="${sw(.24)}"/>`
    +`<path d="${mPath(M,rrQ(u,v,3.0*k,1.2*k,.16*k))}" fill="#c8102e"/><path d="${mPath(M,rrQ(u,v,3.0*k,.8*k,.1*k))}" fill="#d6d9dc"/>`+ftext(M,u,v,'RUUD',.72*k,{fill:'#111111',w:900});
  return ''}
const badgeTxt=()=>brandName(S.uBrand);
