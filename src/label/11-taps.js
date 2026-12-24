/* Scan (the rail, the tab bar, Scan the other unit) opens the live view; where it can't run, the tap goes on to the camera's photo as
   in v177, marked with why */
document.addEventListener('click',e=>{const lb=e.target.closest&&e.target.closest('label.scanb');if(!lb)return;const inp=lb.querySelector('input[data-scanin="cam"]');if(!inp||inp.hasAttribute('data-nolive')||!lblOn()||SHOW||LB.mode)return;
  const why=lvCan();if(why){inp.dataset.why=why;return}delete inp.dataset.why;e.preventDefault();const w=inp.dataset.scanw;lvOpen(/^[ICO]$/.test(w||'')?w:'')},true);
/* A tap that lands within a third of a second of the buttons changing was aimed at what stood there before (a second tap on Read it
   would land on Stop, one on Fix on New box, one on Delete on its own "tap again"): it is let go. Close is always Close */
function lblAct(a){const v=$('lblView');
  if(a==='x'){lblClose();return}
  if(performance.now()-(LB.at||0)<350)return;
  if(a==='whole'&&LB.mode==='crop'){LB.box=[0,0,1,1];lblBox();return}
  if(a==='read'){lblRead();return}
  if(LB.mode==='live'&&/^(mscan|mphoto|shoot|pdone|plight|jplast)$/.test(a)){jpCamAct(a);return}// (v195) Photo mode
  if(a==='done'&&LB.mode==='live'){lvDone();return}
  if(a==='light'&&LB.mode==='live'){lvLight();return}
  if(a==='stop'){if(LB.ctl)LB.ctl.abort();return}
  if(a==='use'){lblUse();return}
  if(a==='prac'&&LB.mode==='live'){lvPrac();return}// (v191) practice scan: lessons only
  if(a==='save'&&LB.mode==='result'&&LB.practice){lblPracSave();return}
  if(a==='again'&&LB.practice&&(LB.mode==='result'||LB.mode==='crop')){lvAgain('');return}
  if(a==='fix'&&LB.mode==='result'){LB.fix=true;lblPaint();return}
  if(/^(ok|sug|alt):/.test(a)&&LB.mode==='result'){lbAltTap(a);return}// (v192) right as read, a suggestion, another reading
  if(a.startsWith('t:')&&LB.mode==='result'&&isKind(a.slice(2))){LB.t=a.slice(2);lblPaint();return}// (v187) what the unit is: its card, and what Use then fills
  if(a==='tmore'&&LB.mode==='result'){LB.more=true;lblPaint();return}
  if((a==='same:same'||a==='same:diff')&&LB.mode==='result'){LB.same=a.slice(5);LB.sameFor=lbNz(LB.plan&&LB.plan.r.model);lblLive();return}// (v190) same unit, or another: Use, and what it clears, follow
  if(a==='rebox'&&LB.mode==='result'){lblFree(LB.rep);LB.rep=null;LB.v=null;LB.plan=null;LB.fix=false;LB.ok={};LB.t='';LB.more=false;LB.same='';LB.msg='';LB.mode='crop';lblPaint();return}
  if(LB.mode!=='photo')return;const L=lpFor(),r=L[LB.ph.i];
  if(a==='prev'||a==='next'){LB.ph.i+=a==='next'?1:-1;LB.arm=false;lblPaint();return}
  if(a==='del'&&r&&!SHOW){if(!LB.arm){LB.arm=true;lblPaint();clearTimeout(LB.armT);LB.armT=setTimeout(()=>{if(LB.mode==='photo'&&LB.arm){LB.arm=false;lblPaint()}},4000);return}
    LB.arm=false;lpDel(r.id).then(()=>{if(LB.mode==='photo')lblPaint();render();if(AMV)ampPaint(true)})}}
(()=>{const v=$('lblView');if(!v)return;
  const at=e=>{const ft=v.querySelector('[data-lbfit]');if(!ft)return null;const R=ft.getBoundingClientRect();return R.width&&R.height?{R,x:(e.clientX-R.left)/R.width,y:(e.clientY-R.top)/R.height}:null};
  /* a button. For a finger it is the lift that counts, not the click that follows it: a browser drops the click of a tap made right
     after a fast drag (it takes the tap as stopping the flick), and the box here is drawn with a drag. The lift is marked as handled,
     so that no click follows it. That matters: by the time a click came this screen could be gone, and the click would land on the app
     under it (measured at phone size before this: the click of a tap on Use landed on the System tab). Should a browser send the click
     anyway, it is swallowed wherever it lands. A mouse or a key still comes as a click */
  let tb=null,ate=null;
  v.addEventListener('touchstart',e=>{const t=e.changedTouches[0],b=t&&e.touches.length===1&&e.target.closest?e.target.closest('[data-lbv]'):null;tb=b&&!b.disabled?{a:b.dataset.lbv,x:t.clientX,y:t.clientY}:null},{passive:true});
  v.addEventListener('touchcancel',()=>{tb=null},{passive:true});
  v.addEventListener('touchend',e=>{const s=tb,t=e.changedTouches[0];tb=null;if(!s||!t||e.touches.length||!e.cancelable||LB.drag||Math.abs(t.clientX-s.x)>12||Math.abs(t.clientY-s.y)>12)return;
    const el=document.elementFromPoint(t.clientX,t.clientY),b=el&&el.closest('[data-lbv]');if(!b||b.disabled||b.dataset.lbv!==s.a||!v.contains(b))return;
    e.preventDefault();ate={x:t.clientX,y:t.clientY,t:performance.now()};lblAct(s.a)},{passive:false});
  window.addEventListener('click',e=>{const a=ate;ate=null;if(a&&performance.now()-a.t<700&&Math.abs(e.clientX-a.x)<30&&Math.abs(e.clientY-a.y)<30){e.preventDefault();e.stopImmediatePropagation()}},true);
  v.addEventListener('click',e=>{const b=e.target.closest('[data-lbv]');if(b&&!b.disabled)lblAct(b.dataset.lbv)});
  v.addEventListener('input',e=>{const el=e.target;if(!el.matches||LB.mode!=='result'||!LB.v)return;if(el.matches('[data-lbin]')){LB.v[el.dataset.lbin]=el.value;lblLive()}else if(el.matches('[data-lbbrand]')){LB.v.nobrand=!el.checked;lblLive()}});
  v.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('[data-lbin]')){e.preventDefault();e.target.blur()}});
  /* the box: a drag across the photo draws a new one, corner to corner; a drag that starts on a corner pulls that corner. But a new
     box often starts on the old one's corner too (a second try at it; or the first try, when the label fills the photo): so a drag
     from a corner that has gone most of the way across the box is taken as a new box from where the finger went down. Of the two,
     it is the one that leaves the larger box, with some give so it doesn't flip back and forth at the middle */
  v.addEventListener('pointerdown',e=>{if(LB.mode!=='crop'||LB.drag||!e.target.closest('[data-lbstage]')||(e.pointerType==='mouse'&&e.button!==0))return;const p=at(e);if(!p)return;e.preventDefault();
    const b=LB.box,R=p.R,px=p.x*R.width,py=p.y*R.height;let k='';for(const [n,cx,cy] of [['nw',b[0],b[1]],['ne',b[2],b[1]],['sw',b[0],b[3]],['se',b[2],b[3]]])if(Math.abs(px-cx*R.width)<=30&&Math.abs(py-cy*R.height)<=30){k=n;break}
    if(!k)k='new';LB.drag={k,id:e.pointerId,x:p.x,y:p.y,b:b.slice()};try{v.setPointerCapture(e.pointerId)}catch(err){}});
  v.addEventListener('pointermove',e=>{const d=LB.drag;if(!d||e.pointerId!==d.id)return;const p=at(e);if(!p)return;e.preventDefault();const c=t=>Math.max(0,Math.min(1,t)),x=c(p.x),y=c(p.y),b0=d.b,mx=44/p.R.width,my=30/p.R.height;let b;
    if(d.k==='new'){const ax=c(d.x),ay=c(d.y);if(Math.abs(x-ax)*p.R.width<8&&Math.abs(y-ay)*p.R.height<8)return;b=[Math.min(ax,x),Math.min(ay,y),Math.max(ax,x),Math.max(ay,y)]}
    else{b=b0.slice();if(d.k[1]==='w')b[0]=Math.min(x,b0[2]-mx);else b[2]=Math.max(x,b0[0]+mx);if(d.k[0]==='n')b[1]=Math.min(y,b0[3]-my);else b[3]=Math.max(y,b0[1]+my);
      const ax=c(d.x),ay=c(d.y),nb=[Math.min(ax,x),Math.min(ay,y),Math.max(ax,x),Math.max(ay,y)],pb=b0.slice(),ar=q=>Math.max(0,q[2]-q[0])*Math.max(0,q[3]-q[1]);
      if(d.k[1]==='w')pb[0]=x;else pb[2]=x;if(d.k[0]==='n')pb[1]=y;else pb[3]=y;
      d.nw=nb[2]-nb[0]>=mx&&nb[3]-nb[1]>=my&&ar(nb)>ar(pb)*(d.nw?0.8:1.25);if(d.nw)b=nb}
    LB.box=b;lblBox()});
  const end=e=>{const d=LB.drag;if(!d||e.pointerId!==d.id)return;LB.drag=null;try{v.releasePointerCapture(e.pointerId)}catch(err){}const p=at(e),b=LB.box;
    if(p&&((b[2]-b[0])*p.R.width<44||(b[3]-b[1])*p.R.height<30)){LB.box=d.b;lblBox()}};// a tap, or a box too small to hold a line of print: the box stays as it was
  v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end);
  document.addEventListener('keydown',e=>{if(v.hidden||e.key!=='Escape')return;e.preventDefault();e.stopImmediatePropagation();if(LB.mode==='busy'){if(LB.ctl)LB.ctl.abort()}else lblClose()},true);
  document.addEventListener('click',e=>{const o=e.target.closest&&e.target.closest('[data-lpopen]');if(!o||LB.mode)return;const L=lpFor();if(!L.length)return;const i=L.findIndex(r=>r.id===o.dataset.lpopen);Object.assign(LB,{mode:'photo',back:document.activeElement,ph:{i:i<0?L.length-1:i},arm:false});lblPaint()});
  lpStart()})();
