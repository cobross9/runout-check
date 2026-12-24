/* ==================== Phase 2: the parts tray, the magnetic snapping engine, the airflow run ====================
   Nothing here does duct math. A part dropped from the tray becomes exactly the settings the sheets set (one more collar on a plenum face,
   a wye on a run, one more return, the unit's type, another system), so the engine draws it and works out its airflow, and AppCore.named
   makes each drop a single undo step in whichever scenario is on screen. Things already on the drawing move the way they always have:
   drag a ceiling box, a wye or a return grille and its flex re-routes behind it, still on its collar. The airflow run reads the engine's
   own answers: each duct's centerline from the drawing, its airflow from ductFlows(), and its health exactly the way its tag is colored. */
const FACES=['top','near','far','end'],FACE_N={top:'bTopN',near:'bNearN',far:'bFarN',end:'bEndN'},FACE_S={top:'bTopS',near:'bNearS',far:'bFarS',end:'bEndS'},
  FACE_NAME={top:'top of the plenum',near:'near side of the plenum',far:'far side of the plenum',end:'end cap'},HEAT_NAME={gas:'gas furnace',ah:'air handler',ahhp:'heat pump air handler'},
  aHeat=v=>(v==='ah'?'an ':'a ')+HEAT_NAME[v],aSize=n=>(/^(8|11|18)$/.test(String(n))?'an ':'a ')+n+'"';
const faceMax=f=>(NUMR[FACE_N[f]]||[0,4])[1],faceRoom=f=>(S[FACE_N[f]]||0)<faceMax(f),GRID=6,phoneUI=()=>matchMedia('(max-width:600px)').matches;
const retFull=()=>(S.bRet||0)>=(NUMR.bRet||[0,3])[1]?'Three returns is the most':'';
// the drawing's viewBox to the screen, for one moment of the view
function viewMap(){const r=drawBox(),cx=r.left+r.width/2,cy=r.top+r.height/2,s=bZ.scale,x0=bZ.cx,y0=bZ.cy;return p=>[cx+(p[0]-x0)*s,cy+(p[1]-y0)*s]}
function screenToVb(x,y){const r=drawBox();return [bZ.cx+(x-r.left-r.width/2)/bZ.scale,bZ.cy+(y-r.top-r.height/2)/bZ.scale]}
// a spot on the attic floor (where the boxes and grilles sit), on the 6" grid, and whether it's on the attic floor at all
function floorAt(x,y){const v=screenToVb(x,y),z=bDrawSVG.bootZ||0,w=unP(v[0],v[1],z),p=[Math.round(w[0]/GRID)*GRID,Math.round(w[1]/GRID)*GRID],d=bDrawSVG.deck;
  return {p,z,on:!d||(p[0]>=d[0]&&p[0]<=d[2]&&p[1]>=d[1]&&p[1]<=d[3])}}
// the face with room for one more collar closest to a spot on the floor, or with no spot the one with the most room
function autoFace(p){const ok=FACES.filter(faceRoom),fa=bDrawSVG.faceAt;if(!ok.length)return null;
  if(!p||!fa)return ok.slice().sort((a,b)=>(faceMax(b)-(S[FACE_N[b]]||0))-(faceMax(a)-(S[FACE_N[a]]||0)))[0];
  return ok.map(f=>{const c=fa(f,.5).c;return [f,Math.hypot(c[0]-p[0],c[1]-p[1])]}).sort((a,b)=>a[1]-b[1])[0][0]}
// one more run on a face: the new collar goes last on that face (setCollars carries every other run's size, spot and condition along)
function addRunOn(f,size,at){const k=FACE_N[f];setCollars({[k]:(S[k]||0)+1});const id=takeoffs().filter(t=>t.face===f).pop().id;
  if(size&&size!==S[FACE_S[f]])S.bSize={...(S.bSize||{}),[id]:size};if(at)S.bPos={...(S.bPos||{}),[id]:at};return id}

/* ---- the magnetic snapping engine: what's under the part for each kind of part, nearest first ----
   open collars on the supply plenum (the spot the next collar on that face would take), a plain duct to split (a trunk and wye), the return,
   the unit; failing those, the attic floor on a 6" grid. The pull reaches 38 px on screen at any zoom (24 px off a duct's centerline). */
function snapFind(kind,v,x,y){
  const tr=$('bTray');if(!phoneUI()&&!tr.hidden){const r=tr.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return {t:'back'}}// back on the tray: put it back
  const el=document.elementFromPoint(x,y);if(!el||!(el.closest('#bDraw')||el===$('bStage')))return null;// over a bar: nowhere
  const toS=viewMap(),fa=bDrawSVG.faceAt,R=38,hits=[];
  if((kind==='flex'||kind==='trunk')&&fa)FACES.forEach(f=>{const n=S[FACE_N[f]]||0,full=n>=faceMax(f),pt=toS(P(...fa(f,full?.5:(n+1)/(n+2)).c)),d=Math.hypot(pt[0]-x,pt[1]-y);
    if(d<R)hits.push({t:'collar',face:f,d,pt,bad:full?`The ${FACE_NAME[f]} is full (${faceMax(f)} collars)`:'',label:kind==='trunk'?`Trunk and wye off the ${FACE_NAME[f]}`:`${v}" run off the ${FACE_NAME[f]}`})});
  if(kind==='trunk')for(const [id,pa] of Object.entries(bDrawSVG.paths||{})){if(!/^r\d+$/.test(id)||!pa.pts)continue;let best=1e9,bp=null,a=toS(pa.pts[0]);
    for(let i=1;i<pa.pts.length;i++){const b=toS(pa.pts[i]),dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/((dx*dx+dy*dy)||1))),px=a[0]+dx*t,py=a[1]+dy*t,d=Math.hypot(x-px,y-py);if(d<best){best=d;bp=[px,py]}a=b}
    if(best<24)hits.push({t:'run',id,d:best+6,pt:bp,bad:(S.bWye||{})[id]?'That duct already splits at a wye':'',label:`Split ${selName('run:'+id).replace(/ · .*$/,'').toLowerCase()} to two rooms`})}
  const box=(bb,pad)=>{if(!bb)return null;const a=toS([bb[0],bb[1]]),b=toS([bb[2],bb[3]]);return x>a[0]-pad&&x<b[0]+pad&&y>a[1]-pad&&y<b[1]+pad?[(a[0]+b[0])/2,(a[1]+b[1])/2]:null};
  // a return: where the returns already plug into the return plenum (the plenum end of each return duct); with none drawn, the return itself
  if(kind==='grille'){let any=false;for(const [id,pa] of Object.entries(bDrawSVG.paths||{})){if(!/^g\d+$/.test(id)||!pa.pts)continue;any=true;const pt=toS(pa.pts[pa.pts.length-1]),d=Math.hypot(pt[0]-x,pt[1]-y);if(d<R)hits.push({t:'ret',d,pt,bad:retFull(),label:'One more return into the return plenum'})}
    if(!any){const c=box((bDrawSVG.bounds||{}).ret,14);if(c)hits.push({t:'ret',d:0,pt:c,bad:retFull(),label:'One more return into the return plenum'})}}
  if(kind==='unit'){const c=box((bDrawSVG.bounds||{}).unit,10);if(c)hits.push({t:'unit',d:0,pt:c,bad:S.bHeat===v?`It's already ${aHeat(v)}`:'',label:`Make it ${aHeat(v)}`})}
  if(hits.length)return hits.sort((a,b)=>a.d-b.d)[0];
  const fl=floorAt(x,y),pt=toS(P(fl.p[0],fl.p[1],fl.z)),base={t:'floor',p:fl.p,pt};
  if(!fl.on)return {...base,bad:'That’s off the attic floor',label:''};
  if(kind==='flex'||kind==='trunk'){const f=autoFace(fl.p);return {...base,face:f,bad:f?'':'Every collar on the plenum is taken',label:f?(kind==='trunk'?`Trunk and wye to here, off the ${FACE_NAME[f]}`:`Ceiling box here, off the ${FACE_NAME[f]}`):''}}
  if(kind==='grille')return {...base,bad:retFull(),label:'Return grille here'};
  return {...base,bad:(S.units||[]).length>=6?'Six systems is the most':'',label:`Add a system: ${aHeat(v)}`}}

/* ---- dropping a part: the settings the sheets would set, as one named step; then the new piece settles in with a spring ---- */
function dropPart(kind,tg,v){if(!AppCore)return false;let born=[],msg='';
  if(kind==='flex'){const f=tg.t==='collar'||tg.t==='floor'?tg.face:autoFace(null);if(!f){toast('Every collar on the plenum is taken');return false}
    const size=+v||S[FACE_S[f]];let id='';AppCore.named(`Add ${aSize(size)} run`,()=>{id=addRunOn(f,size,tg.t==='floor'?tg.p:null);render()});born=[`[data-boot="${id}"]`];msg=`Added ${aSize(size)} run off the ${FACE_NAME[f]}`}
  else if(kind==='trunk'){if(tg.t==='run'){const id=tg.id;if((S.bWye||{})[id])return false;AppCore.named('Add a wye',()=>{addWye(id)});born=[`[data-boot="w${id.slice(1)}"]`,`[data-boot="${id}a"]`,`[data-boot="${id}b"]`];msg=`${selName('run:'+id).replace(/ · .*$/,'')} now splits to two rooms`}
    else{const f=tg.face||autoFace(tg.p||null);if(!f){toast('Every collar on the plenum is taken');return false}let id='';
      AppCore.named('Add a trunk and wye',()=>{id=addRunOn(f,0,null);addWye(id);if(tg.t==='floor')S.bPos={...(S.bPos||{}),['w'+id.slice(1)]:tg.p};render()});
      born=[`[data-boot="w${id.slice(1)}"]`,`[data-boot="${id}a"]`,`[data-boot="${id}b"]`];msg=`Added a trunk and wye off the ${FACE_NAME[f]}`}}
  else if(kind==='grille'){if(retFull()){toast(retFull());return false}let gid='';AppCore.named('Add a return',()=>{S.bRet=(S.bRet||0)+1;gid='g'+(S.bRet-1);if(tg.t==='floor')S.bPos={...(S.bPos||{}),[gid]:tg.p};render()});born=[`[data-boot="${gid}"]`];msg='Added a return'}
  else if(kind==='unit'){if(tg.t==='floor'){if((S.units||[]).length>=6){toast('Six systems is the most');return false}AppCore.named('Add a system',()=>{addUnit();S.bHeat=v;bZ.scale=0;render()});msg=`Added ${unitName(S.unitIx)}: ${aHeat(v)}`}
    else{if(S.bHeat===v){toast(`It's already ${aHeat(v)}`);return false}AppCore.named(`Make it ${aHeat(v)}`,()=>{S.bHeat=v;bZ.scale=0;render()});msg=`Now ${aHeat(v)}`}born=['g.part[data-part="unit"]']}
  syncCore();toast(msg);
  requestAnimationFrame(()=>born.forEach(sel=>{const el=$('bDraw').querySelector(sel);if(!el)return;el.classList.remove('born');void el.getBoundingClientRect();el.classList.add('born');el.addEventListener('animationend',()=>el.classList.remove('born'),{once:true})}));
  return true}

/* ---- carrying a part: lift it off its card, ride it over the drawing (above your finger on a touch screen), let it snap ---- */
const pdrag={card:null,kind:'',v:'',id:0,x0:0,y0:0,live:false,tg:null,key:'',touch:false,at:null};
function ghostTo(p){const g=$('bGhost');g.style.setProperty('--gx',p[0]+'px');g.style.setProperty('--gy',p[1]+'px')}
function liftPart(){clearTimeout(sendHome.t);clearTimeout(liftPart.bad);const g=$('bGhost'),c=pdrag.card;g.className='bghost';setMoving(true);g.dataset.var=c.dataset.var||'';g.innerHTML='<span class="gin">'+c.querySelector('.twell').innerHTML+'</span>';g.hidden=false;c.classList.add('lifted');$('bTray').classList.add('dragging');tick()}
function showSnap(tg,ax,ay){const g=$('bGhost'),sn=$('bSnap'),mag=!!tg&&tg.t!=='floor'&&tg.t!=='back';
  g.classList.toggle('snap',mag);ghostTo(mag?tg.pt:[ax,ay]);
  if(!tg||tg.t==='back'){sn.hidden=true;pdrag.key='';return}
  const key=tg.t+(tg.face||'')+(tg.id||'')+(tg.bad?'!':''),fresh=key!==pdrag.key;if(fresh&&mag&&!tg.bad)tick();pdrag.key=key;
  const sr=$('bStage').getBoundingClientRect();sn.className='bsnap'+(tg.t==='floor'?' floor free':'')+(tg.bad?' bad':'')+(tg.pt[0]>sr.right-330?' flip':'');
  sn.style.setProperty('--sx',(tg.pt[0]-sr.left)+'px');sn.style.setProperty('--sy',(tg.pt[1]-sr.top)+'px');sn.querySelector('span').textContent=tg.bad||tg.label;
  if(sn.hidden||fresh&&mag){const i=sn.querySelector('i');i.style.animation='none';void i.offsetWidth;i.style.animation=''}sn.hidden=false}
function sendHome(c){const g=$('bGhost'),r=c.querySelector('.twell').getBoundingClientRect();g.classList.remove('snap','drop');g.classList.add('home');ghostTo([r.left+r.width/2,r.top+r.height/2]);clearTimeout(sendHome.t);sendHome.t=setTimeout(()=>{g.hidden=true;g.className='bghost'},540)}
function endCarry(){$('bSnap').hidden=true;$('bTray').classList.remove('dragging');if(!VX.on)setMoving(false);document.querySelectorAll('.tcard.lifted').forEach(c=>c.classList.remove('lifted'))}
$('bTray').addEventListener('pointerdown',e=>{const c=e.target.closest('.tcard');if(!c||e.target.closest('.tchips')||e.button>0||pdrag.card)return;e.preventDefault();if(AppCore)AppCore.isDragging=true;
  Object.assign(pdrag,{card:c,kind:c.dataset.part,v:c.dataset.var||c.dataset.size||'',id:e.pointerId,x0:e.clientX,y0:e.clientY,live:false,tg:null,key:'',touch:e.pointerType==='touch'||e.pointerType==='pen'});
  try{c.setPointerCapture(e.pointerId)}catch(_){}c.focus({preventScroll:true})});
// the carried part: the finger is recorded here, the snap search and the move happen in the render loop, once per frame
const trayTask=()=>{if(!pdrag.card||!pdrag.live||!pdrag.at)return false;const [ax,ay]=pdrag.at;pdrag.at=null;const tg=snapFind(pdrag.kind,pdrag.v,ax,ay);pdrag.tg=tg;showSnap(tg,ax,ay);return false};
$('bTray').addEventListener('pointermove',e=>{if(!pdrag.card||e.pointerId!==pdrag.id)return;if(!pdrag.live){if(Math.hypot(e.clientX-pdrag.x0,e.clientY-pdrag.y0)<7)return;pdrag.live=true;liftPart()}
  pdrag.at=[e.clientX,e.clientY-(pdrag.touch?46:0)];RL.add(trayTask)});
function partsUp(e){if(!pdrag.card||e.pointerId!==pdrag.id)return;if(pdrag.at)trayTask();const c=pdrag.card,live=pdrag.live,tg=pdrag.tg;pdrag.card=null;try{c.releasePointerCapture(e.pointerId)}catch(_){}if(AppCore)AppCore.isDragging=false;
  if(!live){if(e.type==='pointerup')toast('Drag it onto the drawing');return}
  endCarry();const g=$('bGhost');
  if(e.type==='pointercancel'||!tg||tg.t==='back'){sendHome(c);return}
  if(tg.bad){toast(tg.bad);g.classList.add('bad');clearTimeout(liftPart.bad);liftPart.bad=setTimeout(()=>sendHome(c),400);return}
  g.classList.remove('snap');g.classList.add('drop');ghostTo(tg.pt);clearTimeout(sendHome.t);sendHome.t=setTimeout(()=>{g.hidden=true;g.className='bghost'},380);
  dropPart(pdrag.kind,tg,pdrag.v)}
$('bTray').addEventListener('pointerup',partsUp);$('bTray').addEventListener('pointercancel',partsUp);
$('bTray').addEventListener('lostpointercapture',e=>{if(pdrag.card&&e.pointerId===pdrag.id&&pdrag.live)partsUp({type:'pointercancel',pointerId:e.pointerId})});
// the card's own choices (kind of unit, size of run), and the keyboard: Enter puts the part in the best place it can find
$('bTray').addEventListener('click',e=>{const b=e.target.closest('.tchips button');if(b){const c=b.closest('.tcard');b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(c.dataset.part==='unit')c.dataset.var=b.dataset.v;else c.dataset.size=b.dataset.v;return}if(e.target.closest('[data-tclose]'))setTray(false)});
$('bTray').addEventListener('keydown',e=>{const c=e.target.closest('.tcard');if(!c||e.target!==c||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();const k=c.dataset.part,v=c.dataset.var||c.dataset.size||'';
  let tg={t:'auto'};if(k==='trunk'){const id=buildSel.startsWith('run:')?buildSel.slice(4):'';if(/^r\d+$/.test(id)&&!(S.bWye||{})[id])tg={t:'run',id}}if(k==='unit')tg={t:'unit'};dropPart(k,tg,v)});
// the tray takes the screen rail's place, and the drawing slides over to stay in view beside it
function setTray(open){const t=$('bTray');if(!t)return;open=!!open&&!SHOW&&activeScreen==='build'&&VIEW==='sys';if(open===!t.hidden)return;
  if(!open&&pdrag.card){endCarry();$('bGhost').hidden=true;pdrag.card=null}
  t.hidden=!open;document.body.classList.toggle('parts',open);$('bParts').setAttribute('aria-expanded',String(open));
  const w=open?t.getBoundingClientRect().width:(setTray.w||0);setTray.w=w;
  if(bZ.scale&&w&&!phoneUI())viewTo({scale:bZ.scale,cx:bZ.cx+(open?-1:1)*w/2/bZ.scale,cy:bZ.cy},320);
  if(open){closeHelp();closeFilt();$('bPick').hidden=true;setReport(false);const f=t.querySelector('.tcard');if(f&&!matchMedia('(pointer:coarse)').matches)f.focus({preventScroll:true})}else if(document.activeElement&&t.contains(document.activeElement))$('bParts').focus({preventScroll:true})}
$('bParts').addEventListener('click',()=>setTray(true));
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||activeScreen!=='build')return;
  if(pdrag.card&&pdrag.live){e.stopImmediatePropagation();const c=pdrag.card;pdrag.card=null;endCarry();sendHome(c);return}
  if(!$('bTray').hidden&&$('bReport').hidden&&$('bHelpPop').hidden&&$('bPick').hidden){e.stopImmediatePropagation();setTray(false)}},true);

