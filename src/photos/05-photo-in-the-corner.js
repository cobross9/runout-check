/* ---- (v162) from the user: easily show the customer an actual picture of their system, "more importantly during the animations as well".
   Their photo of the part in focus over the drawing, picture in picture (#bPip, PIP): the part picked (on a line's card, that line's; with
   nothing picked, the unit the view shows: the outdoor unit, the furnace or air handler, the attic), the newest of its photos, ‹ › through
   the rest, a tap opens it full. It stays up through Up close, How it works, the whole unit running and every demo, and in the whole unit's
   cycle it follows the cards to the part each one tells of (the contactor chattering, the capacitor too weak, the compressor tripping) when
   there's a photo of it. Dragged, it settles in the nearest corner (kept on this device); – makes it a small tab (presenting and tech mode
   each remember their own; on a phone it starts as the tab). It steps clear of the screen's own controls, the caption, the sheet and the line's card, and the cycle's cards
   and gauges. Only with photos to show, in Your System (Our Design is the house put right), with the photo store there.
   Taking them: a camera on the drawing's tools (tech mode) opens the camera and files the photo under that same part ---- */
var PIP={k:'',i:0,top:'',min:{t:null,s:null},corner:'br',follow:'',sig:'',area:null,dragT:0};
try{const o=JSON.parse(localStorage.getItem('runout-pip')||'{}');if(o&&typeof o==='object'){if(['tl','tr','bl','br'].includes(o.corner))PIP.corner=o.corner;if(o.min&&typeof o.min==='object')PIP.min={t:typeof o.min.t==='boolean'?o.min.t:null,s:typeof o.min.s==='boolean'?o.min.s:null}}}catch(e){}
const pipSave=()=>{try{localStorage.setItem('runout-pip',JSON.stringify({corner:PIP.corner,min:PIP.min}))}catch(e){}};
// the part in focus: the line's on its card, the part picked, or the unit the view shows
function pipBase(){if(SHOW&&WK.on&&WK.i>=0&&WK.L[WK.i]&&WK.L[WK.i].it){const it=WK.L[WK.i].it;if(it.sel)return [it.sel,it.sub||'']}
  if(buildSel&&buildSel!=='sys'&&buildSel!=='opt')return [buildSel,buildSub||''];
  return VIEW==='out'?['out','ounit']:VIEW==='attic'?['attic','']:['unit','']}
// what it shows: in the whole unit's cycle, the part the card up now tells of (when there's a photo of it)
function pipKey(){if(PIP.follow&&OCTL&&OCTL.whole&&CDEMO&&phFor('out',PIP.follow).length)return ['out',PIP.follow];return pipBase()}
function pipName(sel,sub){if(!SHOW)return selName(sel,sub)||'Photo';const n=custName(sel,sub)||'';if(!n)return 'Your photo';if(/^Your /.test(n))return n;
  if(sel==='unit')return 'Your '+(brandName(S.uBrand)?n:n.toLowerCase());return 'Your '+n.charAt(0).toLowerCase()+n.slice(1)}
// the part each of the whole unit's cards tells of (ouStoryC tags them)
function ouCardPart(t,cs){const L=cs.labor[0]&&cs.labor[0][0];
  return /contactor chatters|pitted contacts/.test(t)?'ocon':/trips the breaker|^Nothing runs|trips off|compressor and the fan start/.test(t)?'ocomp'
    :/can’t get turning/.test(t)?(cs.capDead?'ocap':'ocomp'):/starts the hard way/.test(t)?(cs.capWeak?'ocap':'ohs'):/starts right up|Easy on it/.test(t)?'ohs'
    :/runs hot/.test(t)?({cap:'ocap',caph:'ocap',volt:'ocon',chat:'ocon',coil:'ounit',nofan:'ofan',fan:'ofan',comp:'ocomp'}[L]||'ocomp')
    :/Less heat leaves|Hot gas into the coil|coil gives off/.test(t)?'ounit':/Back to the house/.test(t)?'olins':''}
// as the cycle plays (each frame of its gauges): the card up now, and its part
function pipFollow(w,t){const C=w&&w.cards;if(!C||!C.length)return;let p='';for(const q of C.slice().sort((a,b)=>a[0]-b[0])){if(q[0]>t+0.05)break;if(q[4]&&phFor('out',q[4]).length)p=q[4]}
  if(p&&p!==PIP.follow){PIP.follow=p;pipPaint()}}
function pipUnfollow(){if(PIP.follow){PIP.follow='';pipPaint()}}
function pipPaint(){try{const el=$('bPip'),cam=$('bCam');if(!el)return;const ok=PH.on&&!phAft()&&activeScreen==='build';
  // the camera (tech mode): files the photo under the part in focus
  if(cam){const on=ok&&!SHOW;if(cam.hidden===on)cam.hidden=!on;if(on){const [a,b]=pipBase(),k=a+'|'+b,inp=cam.querySelector('input'),nm=(selName(a,b)||'part').toLowerCase(),tip='Take a photo of the '+nm;
      if(inp&&inp.dataset.phadd!==k)inp.dataset.phadd=k;if(cam.dataset.tip!==tip){cam.dataset.tip=tip;cam.setAttribute('aria-label',tip)}}}
  const [sel,sub]=ok?pipKey():['',''],L=ok&&sel?phFor(sel,sub).slice().reverse():[];
  if(!L.length){if(!el.hidden){el.hidden=true;el.innerHTML=''}PIP.sig='';PIP.k='';return}
  const k=sel+'|'+sub,m=SHOW?'s':'t';
  if(k!==PIP.k){PIP.k=k;PIP.i=0;PIP.top=L[0].id}else if(L[0].id!==PIP.top){PIP.top=L[0].id;PIP.i=0;if(L[0].p)PIP.min[m]=false}// a photo just taken: it, big
  PIP.i=Math.max(0,Math.min(PIP.i,L.length-1));
  const r=L[PIP.i],mn=PIP.min[m]==null?innerWidth<600:PIP.min[m],nm=pipName(sel,sub),th=phSrc(r,false),sig=[k,r.id,PIP.i,L.length,mn,nm,th,SHOW].join('|');
  if(sig!==PIP.sig){PIP.sig=sig;el.classList.toggle('min',mn);
    el.innerHTML=mn?`<button type="button" class="pipt" data-pip="max" aria-label="${esc('Show the photo: '+nm)}">${PHIC.cam}<span>${esc(nm)}</span>${L.length>1?`<b>${L.length}</b>`:''}</button>`
      :`<div class="piph"><span class="pipn">${esc(nm)}</span><button type="button" class="pipx" data-pip="min" aria-label="Make the photo small">–</button></div>`
       +`<button type="button" class="pipi" data-phopen="${r.id}" data-phset="${esc(k)}" aria-label="${esc(nm+': open the photo')}" style="background-image:url('${th}')"><img src="${phSrc(r,true)}" alt="" decoding="async"></button>`
       +(L.length>1?`<div class="pipnav"><button type="button" data-pip="prev" aria-label="Newer photo"${PIP.i?'':' disabled'}>‹</button><span>${PIP.i+1} of ${L.length}</span><button type="button" data-pip="next" aria-label="Older photo"${PIP.i<L.length-1?'':' disabled'}>›</button></div>`:'')}
  if(el.hidden)el.hidden=false;pipPlace()}catch(e){console.error('photo inset',e)}}
// where it goes: its corner of what the stage leaves free (less the sheet or the line's card), stepped clear of what's in the way
function pipPlace(){const el=$('bPip');if(!el||el.hidden||el.classList.contains('drag'))return;const st=$('bStage').getBoundingClientRect();if(st.width<60||st.height<60)return;
  const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden',R=e=>e.getBoundingClientRect();
  let L=st.left+12,Rr=st.right-12,T=st.top+12,B=st.bottom-12;
  for(const s of [$('bSheet'),$('bWkCard')])if(vis(s)){const r=R(s);if(r.width>0&&r.left>st.left+st.width*0.35)Rr=Math.min(Rr,r.left-12)}
  {const tb=document.querySelector('.tabbar');if(vis(tb)){const r=R(tb);if(r.height>0)B=Math.min(B,r.top-12)}}// (a phone's tab bar)
  // its size: presenting, as big as the room beside the caption allows (a phone, small); tech mode, out of the drawing's way
  const narrow=Rr-L<620,mn=el.classList.contains('min'),cap=$('bCap'),cr=vis(cap)?R(cap):null,cc=PIP.corner,side=cr?(cc[1]==='r'?Rr-(cr.right+12):(cr.left-12)-L):0;
  if(!mn){let w0=narrow?160:SHOW?330:230;if(cr&&cc[0]==='b'&&side>=200)w0=Math.min(w0,side);else if(!narrow)w0=Math.min(w0,Math.max(200,(Rr-L)*0.26));el.style.width=Math.round(w0)+'px'}else el.style.width='';
  // (v163) in close, the signs of the wires coming in under the shelf: at a bottom corner it narrows to clear them (to 170 at the least);
  //        and they're in its way like the rest
  if(!mn&&cc[0]==='b'&&document.querySelector('#bOut svg.octl')){const w1=el.offsetWidth,h1=el.offsetHeight,sg=[...document.querySelectorAll('#bOut .ocin2')].filter(vis).map(R).filter(r=>r.bottom+8>B-h1&&r.top-8<B);
    if(sg.length){const lim=cc[1]==='r'?Rr-Math.max(...sg.map(r=>r.right+8)):Math.min(...sg.map(r=>r.left-8))-L;if(lim<w1&&lim>=170)el.style.width=Math.floor(lim)+'px'}}
  const w=el.offsetWidth,h=el.offsetHeight;PIP.area={L,Rr,T,B};
  const obs=[...document.querySelectorAll('#hud .brandchip,#hud .bsub,#hud .modesw,#hud button,#hud .histbar,#rail,#bTools,#bVRow,#scnSw,#bCap,#bLockHint,#bOut .octlb,#bOut .oscard,#bOut .owcards,#bOut .ougauge,#bPur .pdcard,#bOut .ocrd,#bOut .ocin2')]
    .filter(vis).map(R).filter(r=>r.width>0&&r.height>0&&r.right>st.left&&r.left<st.right&&r.bottom>st.top&&r.top<st.bottom);
  // from its corner, stepped clear of each thing in the way (up or down past it, or across, whichever is nearer and stays in the room);
  //      when its corner has no room, the other corners in turn, and failing all of them the one where it covers least
  const ov=(x,y)=>obs.reduce((a,o)=>a+Math.max(0,Math.min(x+w,o.right+8)-Math.max(x,o.left-8))*Math.max(0,Math.min(y+h,o.bottom+8)-Math.max(y,o.top-8)),0);
  const fit=c=>{let x=c[1]==='r'?Rr-w:L,y=c[0]==='b'?B-h:T;
    for(let n=0;n<10;n++){const hit=obs.find(o=>x<o.right+8&&x+w>o.left-8&&y<o.bottom+8&&y+h>o.top-8);if(!hit)break;
      const dy=c[0]==='b'?hit.top-8-(y+h):hit.bottom+8-y,dx=c[1]==='r'?hit.left-8-(x+w):hit.right+8-x,okY=y+dy>=T&&y+dy+h<=B,okX=x+dx>=L&&x+dx+w<=Rr;
      if(okY&&(!okX||Math.abs(dy)<=Math.abs(dx)))y+=dy;else if(okX)x+=dx;else break}
    x=Math.max(L,Math.min(Rr-w,x));y=Math.max(T,Math.min(B-h,y));return {x,y,o:ov(x,y)}};
  const c0=PIP.corner,order=[c0,(c0[0]==='b'?'t':'b')+c0[1],c0[0]+(c0[1]==='r'?'l':'r'),(c0[0]==='b'?'t':'b')+(c0[1]==='r'?'l':'r')];
  let best=null;for(const c of order){const f=fit(c);if(!best||f.o<best.o)best=f;if(!f.o)break}
  const x=best.x,y=best.y;
  const lx=Math.round(x-st.left)+'px',ty=Math.round(y-st.top)+'px';if(el.style.left!==lx)el.style.left=lx;if(el.style.top!==ty)el.style.top=ty}
// dragged by its title (or the tab): it follows the finger and settles in the nearest corner; a tap on the tab opens it again
{const el=$('bPip');let d=null;
  el.addEventListener('dragstart',e=>e.preventDefault());// (its photo never starts the browser's own drag)
  el.addEventListener('pointerdown',e=>{const h=e.target.closest('.piph,.pipt');if(!h||e.target.closest('.pipx'))return;e.stopPropagation();if(e.pointerType==='mouse')e.preventDefault();const r=el.getBoundingClientRect();d={id:e.pointerId,x0:e.clientX,y0:e.clientY,l:r.left,t:r.top,moved:false};try{el.setPointerCapture(e.pointerId)}catch(_){}});
  el.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x0,dy=e.clientY-d.y0;if(!d.moved&&Math.hypot(dx,dy)<7)return;d.moved=true;el.classList.add('drag');
    const st=$('bStage').getBoundingClientRect();el.style.left=Math.round(d.l+dx-st.left)+'px';el.style.top=Math.round(d.t+dy-st.top)+'px'});
  const end=e=>{if(!d||e.pointerId!==d.id)return;const moved=d.moved;d=null;el.classList.remove('drag');if(!moved)return;PIP.dragT=performance.now();
    const A=PIP.area,r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;if(A)PIP.corner=(cy<(A.T+A.B)/2?'t':'b')+(cx<(A.L+A.Rr)/2?'l':'r');pipSave();pipPlace()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-pip]');if(!b)return;e.stopPropagation();if(performance.now()-PIP.dragT<400)return;const a=b.dataset.pip,m=SHOW?'s':'t';
    if(a==='min'||a==='max'){PIP.min[m]=a==='min';pipSave()}else if(a==='prev')PIP.i--;else if(a==='next')PIP.i++;PIP.sig='';pipPaint();
    const f=el.querySelector(a==='min'?'.pipt':a==='max'?'.pipx':`[data-pip="${a}"]:not([disabled])`)||el.querySelector('.pipi');if(f&&document.activeElement!==f&&b.matches(':focus-visible'))try{f.focus({preventScroll:true})}catch(_){}});
  // the camera: the part in focus as it's tapped
  $('bCam').addEventListener('click',()=>{const inp=$('bCam').querySelector('input');if(inp)inp.dataset.phadd=pipBase().join('|')},true);
  window.addEventListener('resize',()=>requestAnimationFrame(pipPlace));
  // (v163) placed again once the close-up has finished zooming in (measured mid-zoom, what's in its way was still moving)
  document.addEventListener('animationend',e=>{if(e.animationName==='octlin')requestAnimationFrame(pipPlace)},true);
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>requestAnimationFrame(pipPlace));['bCap','bSheet','bStage'].forEach(i=>{const n=$(i);if(n)ro.observe(n)})}}
if(window.__rc)window.__rc.pip={st:()=>({...PIP,min:{...PIP.min}}),key:()=>pipKey(),base:()=>pipBase(),paint:pipPaint,place:pipPlace,follow:(p)=>{PIP.follow=p||'';pipPaint()}};
