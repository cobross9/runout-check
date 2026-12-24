/* (v158) presenting, Your System as found: what each thing found does while the air runs, drawn with the air on its canvas (SIM) so the
   drawing itself never repaints for it: water spilling, dripping onto the ceiling or beading on a cold line; cooled air leaking out of a
   joint or pouring into the attic; exhaust or gas; sparks; frost; attic heat; the air choked; spores or dust carried to every room in the
   air itself (SIM.fxAir). Our Design puts each right, so it runs right: nothing marked, nothing drawn. One entry per finding in
   bDrawSVG.fx, {key (sel|sub), k (the effect), where (drawing units), say (what the customer is watching, for the caption)}; gathered
   while the drawing is built (fxAdd), where each finding's pin goes, then the attic's (fxAttic) */
const FXC={ptrap:{miss:'spill'},primary:{attn:'spill'},float1:{miss:'risk'},float2:{miss:'risk'},ftrap:{attn:'spill'},dvalve:{attn:'drip'},drainins:{miss:'sweat',attn:'sweat'},
  auxpan:{miss:'ceil'},panswitch:{miss:'risk'},secline:{attn:'ceil'},edrain:{miss:'ceil',attn:'ceil'},shutoff:{miss:'ring'},trap:{miss:'debris'},flex:{attn:'gas'},gasline:{attn:'gas'},
  flue:{attn:'exhaust'},exhaust:{attn:'exhaust'},intake:{attn:'choke'},disconnect:{miss:'ring'},tstat:{attn:'spark'},meter:{attn:'frost'},bulb:{attn:'frost'},sensor:{attn:'frost'},dist:{attn:'frost'},
  lineset:{attn:'sweat'},mastic:{miss:'leak',attn:'leak'}};
// what the customer is watching, in plain words: by the part, then by the effect when the tech's note named it
const FXSAY={ptrap:'With no trap, the blower’s pull holds the water in the pan until it spills over.',primary:'The drain can’t carry the water off, so it backs up into the pan.',
  float1:'If the drain backs up, nothing shuts the system off: the water just keeps coming.',float2:'If the drain backs up, nothing shuts the system off: the water just keeps coming.',
  panswitch:'If water collects in the pan, nothing shuts the system off before it overflows.',ftrap:'The furnace’s drain trap isn’t holding, so the water backs up.',dvalve:'Water is getting past the drain’s valve.',
  drainins:'The cold, bare drain line sweats, and the drips land on whatever is under it.',auxpan:'With no pan under the coil, a leak or an overflow drips straight onto your ceiling.',
  secline:'The backup drain can’t carry an overflow off, so it ends up on your ceiling.',edrain:'With no way for the pan to drain, an overflow ends up on your ceiling.',
  shutoff:'There’s no valve right at the furnace to shut the gas off in a hurry.',trap:'The dirt in the gas line rides straight into the furnace’s gas valve.',flex:'An old gas connector like this one can crack and leak gas.',gasline:'The gas line can leak.',
  flue:'Exhaust, carbon monoxide and all, can leak out of the flue into your attic.',exhaust:'Exhaust can leak out of the vent pipe.',intake:'The furnace can’t breathe right, so it burns poorly.',
  disconnect:'There’s no switch at the unit to shut its power off for service.',tstat:'The damaged thermostat wire can short: the system turns on and off on its own.',
  meter:'The coil isn’t fed right, so it frosts over in spots and cools poorly.',bulb:'The coil isn’t fed right, so it frosts over in spots and cools poorly.',sensor:'The coil isn’t fed right, so it frosts over in spots and cools poorly.',dist:'The coil isn’t fed right, so it frosts over in spots and cools poorly.',
  lineset:'The cold line soaks up the attic’s heat and sweats.',mastic:'Cooled air leaks out of every joint into the attic before it gets to your rooms.',
  'plenum.growth':'Spores from the growth ride the air into every room.','plenum.dust':'The dust inside rides the air into your rooms.','plenum.wet':'The water standing in the plenum feeds growth and drips.',
  'plenum.sweat':'The plenum sweats, and the drips land on your ceiling.','plenum.seams':'Cooled air leaks out of its seams into the attic.','plenum.collar':'Cooled air leaks out around the ducts.','plenum.crush':'Cooled air leaks out where the board is crushed or torn.',
  'filter.miss':'With no filter, dust goes straight in, coats the coil and rides the air to your rooms.','filter.attn':'The clogged filter chokes the air: less of it gets to your rooms, and the system works harder.',
  'run.off':'It’s come off its box, so the cooled air pours into the attic instead of the room.','run.choke':'The pinch chokes the air, so the room gets less.','run.touch':'Where ducts touch, they sweat and drip.',
  'run.jacket':'Attic heat soaks through the damaged jacket, and the duct sweats.','run.bare':'The bare metal at the collar sweats and drips.','run.sag':'Every dip slows the air, so the room at the end gets less.',
  'ret.choke':'The return can’t bring back enough air, so the system is starved for it.',
  'attic.ins':'Attic heat soaks down through the thin insulation into your rooms.','attic.vent':'With too little ventilation, the heat is trapped up there and bakes the ducts.','attic.tight':'Pressed against the roof, the ducts are pinched and baking.',
  spores:'Spores ride the air into your rooms.',frost:'It frosts over and cools poorly.',choke:'The air is choked here.',drip:'Water leaks here.',spill:'Water backs up and spills here.',spark:'It can short and spark here.',
  exhaust:'Exhaust can leak out here.',hum:'It shakes and works harder than it should.',heat:'It runs hot.',gas:'Gas can leak here.',leak:'Cooled air leaks out here.',ring:'Your technician will show you what’s wrong here.'};
// the tech's note, when a part is marked with nothing more specific: what it names picks the effect
function fxNote(t){t=String(t||'').toLowerCase();if(!t)return '';
  return /mold|mildew|growth|microb|fung/.test(t)?'spores':/\bice\b|iced|frozen|froze|frost/.test(t)?'frost':/clog|plug|restrict|block|dirty|dirt|dust/.test(t)?'choke':/leak|drip|water|wet|overflow|back(ed|s)? up|rust/.test(t)?'drip':
    /spark|burn|melt|short|arc/.test(t)?'spark':/carbon monoxide|\bco\b|exhaust|crack/.test(t)?'exhaust':/noise|noisy|loud|rattl|vibrat|bearing|\bhum/.test(t)?'hum':/\bhot\b|overheat|heat/.test(t)?'heat':/\bgas\b/.test(t)?'gas':''}
const fxBox=b=>({c:[(b[0]+b[2])/2,(b[1]+b[3])/2],top:[(b[0]+b[2])/2,b[1]],bot:[(b[0]+b[2])/2,b[3]],w:b[2]-b[0],h:b[3]-b[1],bb:b});
function fxAdd(sel,sub,e){if(!SHOW||!bDrawSVG.fxq)return;const key=sel+'|'+(sub||'');if(bDrawSVG.fxq.some(f=>f.key===key))return;bDrawSVG.fxq.push({key,...e})}
// a part of a part (the drain, the gas, the vent ...): by what it is and how it's marked, where its pin is
function fxSub(sub,kind,bb,bbs){const a=COMP[sub]?COMP[sub].a:'';if(!a)return;let k=(FXC[sub]||{})[kind]||fxNote(noteOf(sub))||'ring';const g=fxBox(bb);
  fxAdd('asm:'+a,sub,{k,at:k==='exhaust'||k==='gas'?g.top:k==='spill'||k==='drip'||k==='ceil'?g.bot:g.c,bb,bbs:bbs||null,len:Math.max(g.w,g.h),say:FXSAY[sub]||FXSAY[k]||FXSAY.ring,
    to:sub==='trap'&&bDrawSVG.bounds&&bDrawSVG.bounds.unit?fxBox(bDrawSVG.bounds.unit).c:null})}
// a whole part: the plenum by what's wrong in it, the filter by missing or dirty, the return as a duct, the rest by the tech's note
function fxPart(p,kind,bb,it){const g=fxBox(bb),tip=it&&it.tip||g.top;
  if(p==='plenum'){const q=pqOf(),at=pinPlen()||g.c,cut=bDrawSVG.pcut;
    const k=q.includes('growth')?'spores':q.includes('dust')?'dust':q.includes('wet')?'drip':q.includes('sweat')?'sweat':q.some(x=>['seams','collar','crush'].includes(x))?'leak':fxNote(noteOf('plenum'))||'ring';
    const pk=q.includes('growth')?'growth':q.includes('dust')?'dust':q.includes('wet')?'wet':q.includes('sweat')?'sweat':q.find(x=>['seams','collar','crush'].includes(x))||'';
    const cb=cut&&cut.bb?fxBox(cut.bb):g;
    return fxAdd('plenum','',{k,at:k==='drip'||k==='sweat'?cb.bot:at,bb:cut&&cut.bb||bb,len:cb.w,say:FXSAY['plenum.'+pk]||FXSAY[k]||FXSAY.ring,dir:[0,-1]})}
  if(p==='filter'){const F=bDrawSVG.filt;const d=F&&F.vert?[0,F.air>0?1:-1]:[F&&F.air<0?-1:1,0];return fxAdd('filter','',{k:kind==='miss'?'dust':'choke',at:g.c,bb,len:Math.max(g.w,g.h),say:FXSAY['filter.'+kind],dir:d,ang:Math.atan2(d[1],d[0])})}
  if(p==='ret'){const id=Object.keys(bDrawSVG.paths||{}).find(x=>x.charAt(0)==='g');if(ductBad('ret')&&id)return fxDuct('ret','',id);return fxAdd('ret','',{k:'choke',at:g.c,bb,len:g.w,say:FXSAY['ret.choke']})}
  const k=fxNote(noteOf(p))||(p==='trans'?'leak':'ring');fxAdd(p,'',{k,at:k==='exhaust'||k==='heat'?tip:g.c,bb,len:Math.max(g.w,g.h),say:FXSAY[k]||FXSAY.ring,dir:[0,-1]})}
// a duct: off its box (the air pours into the attic), pinched (choked), touching (sweating), its jacket gone (attic heat, sweating), a bare collar
function fxDuct(sel,sub,id,force){const pa=(bDrawSVG.paths||{})[id],r=ductRec(id==='ret'||String(id).charAt(0)==='g'?'ret':id);if(!pa||!pa.pts||pa.pts.length<2)return fxAdd(sel,sub,{k:'ring',at:(bDrawSVG.runInfo[id]||{}).tip||[0,0],say:FXSAY.ring});
  const P2=pa.pts,n=P2.length,mid=P2[Math.floor(n/2)],a=P2[Math.max(0,Math.floor(n/2)-1)],b=P2[Math.min(n-1,Math.floor(n/2)+1)],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),end=P2[n-1],e0=P2[Math.max(0,n-3)],first=P2[0];
  const k=force||(r.c==='off'?'pour':r.x==='crimp'||r.x==='both'||r.q==='flat'||r.h==='floor'?'choke':r.x==='touch'?'sweat':r.j!=='good'?'jacket':r.h==='sag'?'choke':r.w==='bare'?'sweat':fxNote(noteOf(id))||'ring');
  const sk=r.c==='off'?'off':k==='choke'?(r.h==='sag'&&r.x==='ok'&&r.q!=='flat'?'sag':'choke'):r.x==='touch'?'touch':r.j!=='good'?'jacket':r.w==='bare'?'bare':'';
  const seg=k==='sweat'&&r.w==='bare'&&r.x!=='touch'?[first,P2[Math.min(n-1,2)]]:[P2[Math.max(0,Math.floor(n*0.35))],P2[Math.min(n-1,Math.floor(n*0.65))]];
  fxAdd(sel,sub,{k:k==='jacket'?'jacket':k,at:k==='pour'?end:mid,ang,dir:k==='pour'?[end[0]-e0[0],end[1]-e0[1]]:null,seg,say:force?FXSAY['attic.tight']:FXSAY['run.'+sk]||FXSAY[k]||FXSAY.ring})}
// the attic's: heat soaking down through thin insulation into the rooms (on open floor, clear of the equipment and the ducts), heat trapped
// under the roof, ducts pressed into it
function fxAttic(){if(!SHOW)return;const A=bDrawSVG.att,D=bDrawSVG.deck,B=bDrawSVG.bounds||{},boxes=Object.values(B).filter(b=>b&&isFinite(b[0])),paths=Object.values(bDrawSVG.paths||{}).map(p=>p.pts||[]);
  const clear=q=>!boxes.some(b=>q[0]>b[0]-12&&q[0]<b[2]+12&&q[1]>b[1]-12&&q[1]<b[3]+12)&&!paths.some(P2=>P2.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<16));
  for(const x of atticIssues()){if(x.sub==='tight'){tightDucts().slice(0,4).forEach((id,j)=>fxDuct('attic',j?'tight#'+j:'tight',id,'choke'));continue}
    if(!A||!D||(x.sub!=='ins'&&x.sub!=='vent'))continue;const [x0,y0,x1,y1]=D,seg=[];
    if(x.sub==='ins'){const cand=[];for(const fy of [0.3,0.55,0.8])for(let i=0;i<9;i++){const cx=x0+(x1-x0)*(0.08+0.84*i/8),cy=y0+(y1-y0)*fy,q=P(cx,cy,A.z0+1);if(clear(q))cand.push(q)}
      cand.sort((a,b)=>a[0]-b[0]);const pick=cand.length<=4?cand:[0,1,2,3].map(i=>cand[Math.round(i*(cand.length-1)/3)]);pick.forEach(q=>seg.push([[q[0],q[1]-14],q]))}
    else{const ym=(y0+y1)/2;for(const t of [0.2,0.45,0.7,0.9]){const cx=x0+(x1-x0)*t,zr=A.roof(cx,ym);if(!(zr>A.z0+8))continue;const a=P(cx,ym,zr-3);seg.push([a,a])}}
    if(seg.length)fxAdd('attic',x.sub,{k:x.sub==='vent'?'heattrap':'heatdown',segs:seg,at:seg[0][0],say:FXSAY['attic.'+x.sub]})}}
// the air itself: spores (growth in the plenum) or dust (dust in it, or no filter) carried down every supply duct
function fxAirKind(){if(!SHOW||(AppCore&&AppCore.scenario==='after'))return '';const q=pstat('plenum')==='attn'?pqOf():[];return q.includes('growth')?'mold':q.includes('dust')||pstat('filter')==='missing'?'dust':''}
function simSpecks(ctx,H,n,lw,dim,C){const m=SIM.fxAir==='mold';ctx.fillStyle=m?(C.dark?'#a8d86e':'#4b7a2a'):(C.dark?'#e3c690':'#8a6936');ctx.globalAlpha=Math.min(1,.92*dim);const r=Math.max(.55,lw*.85);
  for(let i=0;i<n;i+=4){ctx.beginPath();ctx.arc(H[i]+lw*1.7,H[i+1]-lw,r,0,6.2832);ctx.fill()}}
