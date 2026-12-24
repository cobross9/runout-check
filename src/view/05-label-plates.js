/* ---- label tags: every label on the drawing sits on a small rounded plate with a hairline edge, so it reads over the equipment and the
   insulation behind it instead of bleeding into them. The plate is sized in em off the label's own measured text, so it grows and shrinks
   with the label as the drawing zooms (the labels stay one size on screen) and is measured once per drawing. A duct's tag leads with a dot
   in its color: amber supply, blue return.
   Part labels are lifted into one layer over the drawing so no later part can cut a tag in half. Each lifted label keeps its place in the
   drawing's structure: it rides in shallow copies of the groups it sat in (same transforms, classes and data hooks, minus ids and focus), so
   tapping it picks its part, the Layers switches hide it with its group, and a selected or dimmed part takes its label along. The layer sits
   under the duct tags and flags and under the spotlight's dimming. Labels hidden when the pass runs (a layer off, the attic view up) are
   tagged when they come back ---- */
const TAG={px:.5,h:1.62,mid:-.34,dot:.68},LIFT_STRIP=['id','tabindex','role','aria-label','aria-describedby','aria-pressed','aria-expanded','focusable'];
function labLayer(svg){let L=svg.querySelector(':scope>g.labtop');if(L)return L;L=document.createElementNS(SVGNS,'g');L.setAttribute('class','labtop');L.setAttribute('aria-hidden','true');
  const ref=[...svg.children].find(n=>n.id==='spotLayer'||n.classList.contains('runlab')||n.classList.contains('runflag')||n.hasAttribute('data-pflag'));svg.insertBefore(L,ref||null);return L}
function liftChain(t,svg){const ch=[];let n=t.parentNode;while(n&&n!==svg){if(n.nodeName!=='g'||n.id==='spotLayer'||n.classList.contains('labtop')||n.classList.contains('runlab')||n.classList.contains('runflag')||n.classList.contains('spotlabs'))return null;ch.push(n);n=n.parentNode}return n===svg?ch:null}
function badgeLabels(svg){if(!svg||!svg.isConnected)return;const list=svg.querySelectorAll('text.lab:not(.hasbg)');if(!list.length)return;const M=[];
  for(const t of list){if(t.classList.contains('spotname'))continue;let bb,p0,fs;try{bb=t.getBBox();if(!(bb.width>0))continue;p0=t.getStartPositionOfChar(0);fs=parseFloat(getComputedStyle(t).fontSize)}catch(e){continue}
    if(fs>0)M.push([t,bb,p0,fs,liftChain(t,svg)])}
  if(!M.length)return;const f=v=>v.toFixed(3)+'em',copies=new Map();let top=null;
  for(const [t,bb,p0,fs,ch] of M){let g=t.parentNode;if(!g)continue;const inW=!ch&&!!(g.classList&&g.classList.contains('lsh')),own=inW?g.parentNode:g;
    const ax=parseFloat(t.getAttribute('x'))||0,ay=parseFloat(t.getAttribute('y'))||0,run=!!(own&&own.classList&&own.classList.contains('runlab')),fl=t.classList.contains('flaglab'),
      sp=!!t.closest('.spotlabs'),cy=(p0.y-ay)/fs+TAG.mid,pn=t.classList.contains('cpin'),pw=Math.max(bb.width/fs+1.3*TAG.px,TAG.h),x0=pn?(bb.x-ax)/fs+(bb.width/fs-pw)/2:(bb.x-ax)/fs-TAG.px-(run?TAG.dot:0),w=pn?pw:bb.width/fs+2*TAG.px+(run?TAG.dot:0),tr=`translate(${ax} ${ay})`,r=document.createElementNS(SVGNS,'rect');
    r.setAttribute('class','lbg'+(run?' run':'')+(fl?(t.classList.contains('miss')?' flag miss':' flag attn'):'')+(sp?' sp':'')+(pn?' cpin':''));r.setAttribute('transform',tr);
    r.setAttribute('x',f(x0));r.setAttribute('y',f(cy-TAG.h/2));r.setAttribute('width',f(w));r.setAttribute('height',f(TAG.h));r.setAttribute('rx',f(pn?TAG.h/2:TAG.h*0.3));
    if(inW){g.style.transform='';g.querySelectorAll(':scope>.lld,:scope>.lldot').forEach(n=>n.remove())}
    const tg={ax,ay,x0,w,y0:cy-TAG.h/2,h:TAG.h,run,fix:fl||(!ch&&!inW&&!run)||!!(ch&&ch.some(n=>n.hasAttribute('transform'))),dx:0,dy:0,w8:inW?g:null,ld:null,lp:null};
    if(ch){// lift: rebuild the groups it sat in, outermost first, sharing copies between labels of one group
      let host=top||(top=labLayer(svg));for(let i=ch.length-1;i>=0;i--){let c=copies.get(ch[i]);if(!c){c=ch[i].cloneNode(false);LIFT_STRIP.forEach(k=>c.removeAttribute(k));c.classList.add('labw');host.appendChild(c);copies.set(ch[i],c)}host=c}
      if(!tg.fix){const w8=document.createElementNS(SVGNS,'g');w8.setAttribute('class','lsh');host.appendChild(w8);host=w8;tg.w8=w8}
      host.appendChild(t);g=host}
    else if(run&&!inW&&!fl){// a duct's tag stays in its own group (a tap on it opens the duct) and moves in a shift group of its own there
      const w8=document.createElementNS(SVGNS,'g');w8.setAttribute('class','lsh');g.insertBefore(w8,t);w8.appendChild(t);g=w8;tg.w8=w8}
    g.insertBefore(r,t);
    if(run){const c=document.createElementNS(SVGNS,'circle');c.setAttribute('class','ldot'+(own.dataset.pmx==='ret'?' ret':''));c.setAttribute('transform',tr);c.setAttribute('cx',f(x0+TAG.px+0.22));c.setAttribute('cy',f(cy));c.setAttribute('r','.23em');g.insertBefore(c,t)}
    if(sp)t._sp=r;else t._tg=tg;t.classList.add('hasbg')}}
