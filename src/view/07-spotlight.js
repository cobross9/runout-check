/* ---------- pointing things out ----------
   Tap a small part and its whole assembly is pulled up: the rest of the drawing dims, a copy of the assembly pops up bigger over its real
   spot with its labels kept crisp, and the piece you pointed at is ringed and named. Show customer hides the editing controls and puts a
   plain-words caption under it; ◎ lists everything you can point out, issues first. */
let buildSub='',SHOW=false;const _spot={key:'',sub:'',k:1,mc:null,geo:null,prev:null,back:null,reframe:false,anim:0};const SVGNS='http://www.w3.org/2000/svg';
function spotOn(){return !!buildSel&&(buildSel.startsWith('asm:')||SHOW)}
function spotNodes(svg){let list;
  if(buildSel.startsWith('asm:'))list=[...svg.querySelectorAll(`[data-asm="${buildSel.slice(4)}"]`)];
  else if(buildSel.startsWith('run:')){const id=buildSel.slice(4);list=[...svg.querySelectorAll(`g[data-run="${id}"]:not(.runflag),g.boot[data-boot="${id}"]`)]}
  else list=[...svg.querySelectorAll(`g[data-pm="${buildSel}"],g[data-pmx="${buildSel}"]`)];
  list=list.filter(n=>!n.closest('#spotLayer'));return list.filter(n=>!list.some(m=>m!==n&&m.contains(n)))}
const spotBB=nodes=>{const bb=[Infinity,Infinity,-Infinity,-Infinity];nodes.forEach(n=>scanBB(n.outerHTML,bb));return bb};
/* build the spotlight layer on top of the drawing (after every redraw); returns true when this is a new spotlight that still needs framing */
function markSpot(){const svg=$('bDraw').querySelector('svg');if(!svg)return false;svg.classList.toggle('plook',plookOn());document.body.classList.toggle('plooking',plookOn());const old=svg.querySelector('#spotLayer');if(old)old.remove();svg.querySelectorAll('.spotsrc').forEach(n=>n.classList.remove('spotsrc'));
  const on=spotOn();svg.classList.toggle('spotlit',on);
  if(!on){if(_spot.key){_spot.back=_spot.prev;_spot.prev=null;_spot.key='';_spot.k=1;_spot.geo=null}return false}
  const nodes=spotNodes(svg);if(!nodes.length)return false;const bb=spotBB(nodes);if(!isFinite(bb[0]))return false;
  let fresh=false;if(buildSel!==_spot.key){if(!_spot.key)_spot.prev={scale:bZ.scale,cx:bZ.cx,cy:bZ.cy};_spot.key=buildSel;_spot.k=1;_spot.mc=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];fresh=true}else if(buildSub!==_spot.sub)fresh=true;
  _spot.sub=buildSub;if(!_spot.mc)_spot.mc=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];const geo={bb,sb:null};_spot.geo=geo;
  const L=document.createElementNS(SVGNS,'g');L.id='spotLayer';L.innerHTML='<rect class="spotdim" x="-100000" y="-100000" width="200000" height="200000"/>';
  // presenting: the part tapped glows softly in its health color (its own outline, grown a hair, blurred and flooded with the color; sized
  // to the zoom in setSpotK)
  if(SHOW){const hh=health(buildSel,buildSub);if(hh){L.classList.add('hl');L.dataset.health=hh.k;L.style.setProperty('--hl',HL_COL[hh.k]||'var(--accent)');
    L.insertAdjacentHTML('afterbegin','<defs><filter id="hlGlow" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="1" result="d"/><feGaussianBlur in="d" stdDeviation="4" result="b"/><feFlood class="hlflood" flood-opacity=".9"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>')}}
  const mag=document.createElementNS(SVGNS,'g');mag.setAttribute('class','spotmag'+(buildSub?' hassub':''));
  nodes.forEach(n=>{const c=n.cloneNode(true);c.removeAttribute('tabindex');c.removeAttribute('role');c.classList.remove('sel','runsel');c.querySelectorAll('.runsel').forEach(e=>e.classList.remove('runsel'));c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));mag.appendChild(c)});
  // the piece pointed at: full strength, its small label gives way to the big one
  const subSel=`[data-sub="${buildSub}"],[data-of="${buildSub}"]`;// insulation over a piece counts as that piece
  if(buildSub)mag.querySelectorAll(subSel).forEach(e=>{e.classList.add('subon');e.querySelectorAll('text').forEach(t=>t.remove())});
  const labs=document.createElementNS(SVGNS,'g');labs.setAttribute('class','spotlabs');
  mag.querySelectorAll('text').forEach(t=>{t.dataset.x=t.getAttribute('x');t.dataset.y=t.getAttribute('y');labs.appendChild(t)});
  if(buildSub&&COMP[buildSub]){const subs=[];nodes.forEach(n=>{if(n.matches(subSel))subs.push(n);else subs.push(...n.querySelectorAll(subSel))});
    const sb=spotBB(subs);if(isFinite(sb[0])){geo.sb=sb;geo.others=[];nodes.forEach(n=>n.querySelectorAll('[data-sub]').forEach(e=>{if(e.matches(subSel)||e.closest(subSel))return;e.querySelectorAll('path,circle').forEach(el=>{if(el.classList.contains('flag'))return;let b;if(el.tagName==='circle'){const cx=+el.getAttribute('cx'),cy=+el.getAttribute('cy'),r=+el.getAttribute('r');b=[cx-r,cy-r,cx+r,cy+r]}else b=scanBB(el.getAttribute('d')||'');if(isFinite(b[0]))geo.others.push(b)})}));/* the other pieces, so the name can stay off them */const st=cstat(buildSub),cls=st==='missing'?' miss':st==='attn'?' attn':'';
      const ring=document.createElementNS(SVGNS,'path');ring.setAttribute('class','spotring'+cls);labs.insertBefore(ring,labs.firstChild);
      const nm=document.createElementNS(SVGNS,'text');nm.setAttribute('class','spotname'+cls);nm.setAttribute('text-anchor','middle');nm.textContent=(SHOW?custName(buildSel,buildSub):COMP[buildSub].n)+(st==='missing'?' · missing':st==='attn'?' · needs attention':'');const bg=document.createElementNS(SVGNS,'rect');bg.setAttribute('class','spotnamebg'+cls);labs.appendChild(bg);labs.appendChild(nm)}}
  nodes.forEach(n=>n.classList.add('spotsrc'));L.appendChild(mag);L.appendChild(labs);svg.appendChild(L);setSpotK();return fresh}
/* scale the copy about the assembly's center; labels, the ring and the name are placed in screen-steady sizes */
function setSpotK(){const svg=$('bDraw').querySelector('svg'),L=svg&&svg.querySelector('#spotLayer'),g=_spot.geo;if(!L||!g||!_spot.mc)return;const k=_spot.k,[mx,my]=_spot.mc,f=v=>v.toFixed(2),M=(x,y)=>[mx+(x-mx)*k,my+(y-my)*k];
  {const gl=L.querySelector('#hlGlow');if(gl){const u=1/((bZ.scale||1)*k);gl.querySelector('feMorphology').setAttribute('radius',(1.4*u).toFixed(3));gl.querySelector('feGaussianBlur').setAttribute('stdDeviation',(5.5*u).toFixed(3))}}// the glow: about 1½ px grown, 5½ px soft, whatever the zoom
  L.querySelector('.spotmag').setAttribute('transform',`translate(${f(mx)} ${f(my)}) scale(${k.toFixed(4)}) translate(${f(-mx)} ${f(-my)})`);
  L.querySelectorAll('.spotlabs text[data-x]').forEach(t=>{const p=M(+t.dataset.x,+t.dataset.y);t.setAttribute('x',f(p[0]));t.setAttribute('y',f(p[1]));if(t._sp)t._sp.setAttribute('transform',`translate(${f(p[0])} ${f(p[1])})`)});
  if(g.sb){const s=bZ.scale||1,pad=7/s,a=M(g.sb[0],g.sb[1]),b=M(g.sb[2],g.sb[3]),x0=a[0]-pad,y0=a[1]-pad,x1=b[0]+pad,y1=b[1]+pad,r=Math.min(10/s,(x1-x0)/3,(y1-y0)/3);
    const ring=L.querySelector('.spotring');if(ring)ring.setAttribute('d',`M${f(x0+r)} ${f(y0)}H${f(x1-r)}Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0+r)}V${f(y1-r)}Q${f(x1)} ${f(y1)} ${f(x1-r)} ${f(y1)}H${f(x0+r)}Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1-r)}V${f(y0+r)}Q${f(x0)} ${f(y0)} ${f(x0+r)} ${f(y0)}Z`);
    const nm=L.querySelector('.spotname');if(nm){const h=drawBox().height,vt=bZ.cy-h/2/s,above=y0-8/s;nm.setAttribute('x',f((x0+x1)/2));const yB=y1+20/s,place=y=>{nm.setAttribute('y',f(y));try{return nm.getBBox()}catch(e){return null}};
      // the name goes above the ring; if that covers another small piece of the assembly, above that piece, else below the ring, whichever covers least
      const lb=[...L.querySelectorAll('.spotlabs text[data-x]')].map(t=>{try{const r=t.getBBox();return [r.x,r.y,r.x+r.width,r.y+r.height]}catch(e){return null}}).filter(Boolean);
      const boxes=q=>(g.others||[]).map(b=>{const a=M(b[0],b[1]),c=M(b[2],b[3]);return [a[0],a[1],c[0],c[1]]}).filter(b=>(b[2]-b[0])*(b[3]-b[1])<=q.width*q.height*3).concat(lb);// and off the other labels
      const ov=q=>!q?0:boxes(q).reduce((t,b)=>t+Math.max(0,Math.min(q.x+q.width,b[2])-Math.max(q.x,b[0]))*Math.max(0,Math.min(q.y+q.height,b[3])-Math.max(q.y,b[1])),0);
      const hits=q=>boxes(q).filter(b=>Math.min(q.x+q.width,b[2])>Math.max(q.x,b[0])&&Math.min(q.y+q.height,b[3])>Math.max(q.y,b[1]));
      const climb=y0=>{let y=y0;for(let i=0;i<5;i++){if(y-16/s<vt+56/s||y0-y>64/s)return null;const q=place(y);if(!q)return null;const hb=hits(q);if(!hb.length)return y;y=Math.min(...hb.map(b=>b[1]))-6/s-(q.y+q.height-y)}return null};
      const roomUp=above-16/s>=vt+56/s;let yN=roomUp?climb(above):null;
      if(yN==null){const ob=ov(place(yB)),oa=roomUp?ov(place(above)):Infinity;yN=ob<=oa?yB:above}place(yN);
      const bg=L.querySelector('.spotnamebg');if(bg){try{const q=nm.getBBox(),px=7/s,py=3/s;bg.setAttribute('x',f(q.x-px));bg.setAttribute('y',f(q.y-py));bg.setAttribute('width',f(q.width+2*px));bg.setAttribute('height',f(q.height+2*py));bg.setAttribute('rx',f((q.height+2*py)/2))}catch(e){}}}}}
/* frame the view on the spotlight and pop the copy up: about half the free space for the real thing, then the copy grows to fill most of it */
function spotGo(){if(!spotOn()||!_spot.geo)return;const svg=$('bDraw').querySelector('svg');if(!svg)return;const g=_spot.geo,bb=g.bb,r=drawBox();if(r.width<10||!bDrawSVG.base)return;
  const si=safeIn(),top=si.t,bot=si.b,aw=Math.max(90,r.width-si.l-si.r),ah=Math.max(90,r.height-top-bot),dx=si.l+aw/2-r.width/2;
  const bw=Math.max(6,bb[2]-bb[0]),bh=Math.max(6,bb[3]-bb[1]),fit=fitView(r,si).scale;let cx=(bb[0]+bb[2])/2,cy=(bb[1]+bb[3])/2;
  let s=Math.min(aw*0.46/bw,ah*0.46/bh,26);s=Math.max(s,Math.min(fit,aw*0.95/bw,ah*0.95/bh));
  // the labels that ride along (screen-size text at points that move with the copy), plus the big name over the piece pointed at
  const L=[],NM=[];svg.querySelectorAll('#spotLayer .spotlabs text[data-x]').forEach(t=>{const n=(t.textContent||'').length,a=t.getAttribute('text-anchor')||'start',w=n*6.7;L.push([+t.dataset.x,+t.dataset.y,a==='end'?-w:a==='middle'?-w/2:0,a==='end'?0:a==='middle'?w/2:w,-12,4])});
  const sb=g.sb;if(sb){const w=(svg.querySelector('#spotLayer .spotname')||{textContent:''}).textContent.length*8.8;NM.push([(sb[0]+sb[2])/2,sb[1],-w/2,w/2,-34,0])}
  const ext=(K,s,cx,cy,LL,B=bb)=>{let x0=(B[0]-cx)*K*s,x1=(B[2]-cx)*K*s,y0=(B[1]-cy)*K*s,y1=(B[3]-cy)*K*s;for(const [X,Y,l,rr,u,d] of LL){const px=(X-cx)*K*s,py=(Y-cy)*K*s;x0=Math.min(x0,px+l);x1=Math.max(x1,px+rr);y0=Math.min(y0,py+u);y1=Math.max(y1,py+d)}return [x0,x1,y0,y1]};
  const LL=L.concat(NM),fits=K=>{const e=ext(K,s,cx,cy,LL);return e[1]-e[0]<=aw*0.97&&e[3]-e[2]<=ah*0.95};
  let K=Math.max(1,Math.min(2.6,aw*0.92/(bw*s),ah*0.9/(bh*s)));if(!fits(K)){let lo=1,hi=K;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m}K=lo}
  let e=ext(K,s,cx,cy,LL),t={scale:s,cx:cx+(e[0]+e[1])/2/s-dx/s,cy:cy+(e[2]+e[3])/2/s-((top+ah/2)-r.height/2)/s};
  // a small piece in a big assembly (a trap at the bottom of a tall drop, a switch on a long drain, anything on a phone): frame on the piece
  // and let the rest of the assembly grow around it, so the piece ends up a good size on screen
  if(plookOn()&&bDrawSVG.pcut&&bDrawSVG.pcut.win){K=1.15;const v=pcutView(bDrawSVG.pcut,aw,ah,K);s=v.s;cx=v.cx;cy=v.cy;t={scale:s,cx:cx-dx/s,cy:cy-((top+ah/2)-r.height/2)/s}}// (v155) looking inside the plenum: the box itself, big
  else if(sb){const sz=Math.max(sb[2]-sb[0],sb[3]-sb[1],2),want=Math.min(170,0.36*Math.min(aw,ah));if(sz*s*K<want*0.7){
    K=2.2;s=Math.min(want/(sz*K),40);cx=(sb[0]+sb[2])/2;cy=(sb[1]+sb[3])/2;const en=ext(K,s,cx,cy,NM,sb);
    t={scale:s,cx:cx+(Math.max(en[0],-aw/2)+Math.min(en[1],aw/2))/2/s-dx/s,cy:cy+(en[2]+en[3])/2/s-((top+ah/2)-r.height/2)/s}}}
  const s0=bZ.scale||s,x0=bZ.cx,y0=bZ.cy,k0=_spot.k,m0=_spot.mc||[cx,cy],t0=performance.now(),D=reduceMotion()?0:440;
  const pop=u=>{const c1=1.25,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2)};// a little overshoot, like it's being lifted up
  animView(now=>{const u=D?Math.max(0,Math.min(1,(now-t0)/D)):1,ee=1-Math.pow(1-u,3);bZ.scale=s0+(t.scale-s0)*ee;bZ.cx=x0+(t.cx-x0)*ee;bZ.cy=y0+(t.cy-y0)*ee;_spot.mc=[m0[0]+(cx-m0[0])*ee,m0[1]+(cy-m0[1])*ee];_spot.k=k0+(K-k0)*pop(u);applyView();return u<1})}
function viewTo(t,ms){if(!t||!t.scale)return;const s0=bZ.scale,x0=bZ.cx,y0=bZ.cy,t0=performance.now();if(!s0){Object.assign(bZ,t);applyView();return}
  animView(now=>{const u=Math.max(0,Math.min(1,(now-t0)/ms)),e=1-Math.pow(1-u,3);bZ.scale=s0+(t.scale-s0)*e;bZ.cx=x0+(t.cx-x0)*e;bZ.cy=y0+(t.cy-y0)*e;applyView();return u<1})}
/* editing a duct: the view glides to it (with its wye and branches), and goes back where it was when the sheet closes */
const _frame={key:'',back:null};
function frameDuct(sel){const id=sel.slice(4),ri=bDrawSVG.runInfo||{},base=id.replace(/[ab]$/,''),fam=hasWye(base)?[base,base+'a',base+'b']:[id],bb=[1e9,1e9,-1e9,-1e9];
  fam.forEach(k=>{const b=ri[k]&&ri[k].bb;if(b){bb[0]=Math.min(bb[0],b[0]);bb[1]=Math.min(bb[1],b[1]);bb[2]=Math.max(bb[2],b[2]);bb[3]=Math.max(bb[3],b[3])}});if(!(bb[2]>bb[0]))return;
  const r=drawBox(),B=bDrawSVG.base;if(r.width<10||!B)return;const si=safeIn(),fit=fitView(r,si).scale;
  const sc=Math.max(fit,Math.min((r.width-si.l-si.r-16)/(bb[2]-bb[0]),(r.height-si.t-si.b-16)/(bb[3]-bb[1]),5));viewTo({scale:sc,cx:(bb[0]+bb[2])/2-(si.l-si.r)/2/sc,cy:(bb[1]+bb[3])/2-(si.t-si.b)/2/sc},360)}
function selectTarget(id,sub=''){if(SHOW&&WK.on&&!wkSel(id,sub))return;$('bPick').hidden=true;id=id||'';sub=id?(sub||''):'';if(id&&!keepOK(id))DUCTOK=false;unhideFor(id);if(id==='attic')VIEW='attic';else if(id==='out')VIEW='out';else if(id&&id!=='opt'&&VIEW!=='sys')VIEW='sys';if(id===buildSel&&sub===buildSub&&id)return;buildSel=id;buildSub=sub;if(id)tick();renderBuild()}
