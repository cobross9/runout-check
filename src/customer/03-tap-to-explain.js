/* ==================== Tap to explain: what each part does and how it's doing, in the homeowner's words ====================
   health(sel, sub) → {k, say, line}. k is the health color the chip, the glow around the part and its air all wear (good: green, ok: a
   lighter green, warn: amber, bad: red); say is the few words on the chip; line is one plain sentence. A duct's health is the airflow math:
   what reaches its room against what the room wants (the same test as its tag and its air), plus anything wrong with how it's hung; a
   return's is what it carries against what its size can; everything else is how it was found (missing, needs attention, fine) and, on Our
   Design, what the design did about it. No CFM, no static, no inches of water anywhere in it. */
const ONE={run:'Delivers cool or warm air to one of your rooms.',trunk:'Carries air out to a split that feeds two of your rooms.',branch:'Carries air from the split to one of your rooms.',
  ret:'Brings the air from your rooms back to the system to be cooled or heated again.',chase:'Brings the air from your rooms back to the system through a passage built into the wall.',
  filter:'Catches dust before it can reach the system.',unit:'The heart of the system: its blower moves all the air, and its burners heat it.',ah:'The heart of the system: its blower moves all the air past the cooling coil.',
  trans:'Joins the furnace to the cooling coil above it.',coil:'Cools the air and pulls the humidity out of it.',plenum:'The box that fills with air and feeds every duct.',
  attic:'Where your ducts live; how hot it gets up there shows up on your bills.',
  a_ins:'Keeps the attic\'s heat from coming down into your rooms.',a_vent:'Lets the attic breathe, so heat doesn\'t build up over your ceilings.',a_tight:'Your ducts, where a low roof leaves them little room.',
  a_roof:'Turns the sun\'s heat back before it bakes the attic.',a_eff:'How much heat the attic adds to what your system has to remove.',
  gas:'Brings gas to the furnace, with a way to shut it off.',vent:'Carries the furnace\'s exhaust safely out of the house.',drain:'Carries away the water your system pulls out of the air.',
  pan:'A backup that catches water if the main drain fails.',lineset:'Carries refrigerant between the indoor and outdoor units.',elec:'The power switch at the unit and the thermostat\'s signal.',
  seal:'Seals the duct joints, so you pay to cool your house and not your attic.',meter:'Feeds refrigerant into the cooling coil so it gets cold.',
  gasline:'Brings natural gas to the furnace.',shutoff:'Shuts the gas off right at the furnace, for service or an emergency.',trap:'Catches dirt in the gas line before it can reach the furnace.',
  flex:'The flexible gas hookup into the furnace.',flue:'Carries the furnace\'s exhaust up and out through the roof.',exhaust:'Carries the furnace\'s exhaust outside.',
  intake:'Brings in outside air for the burners.',primary:'Carries the water your system pulls out of the air to a drain.',ptrap:'Holds a little water so the drain flows out instead of backing up.',
  float1:'Turns the cooling off if the drain backs up.',float2:'Shuts the system off before water can reach your ceiling.',ftrap:'Drains the water a high-efficiency furnace makes while it heats.',
  auxpan:'Catches water under the system if the main drain fails.',panswitch:'Shuts the system off if water collects in the pan.',secline:'The cooling coil\'s backup drain, turned into the pan.',
  edrain:'Drips where you\'ll notice it if the main drain stops up.',lineset_c:'Copper lines that carry refrigerant to the outdoor unit and back.',disconnect:'A power switch at the unit, so it can be worked on safely.',
  tstat:'The wire that tells the system when to run.',dvalve:'Lets the drain be flushed out without water backing into the coil.',drainins:'Keeps the cold drain pipe from sweating onto your ceiling.',
  bulb:'Tells the expansion valve how much refrigerant to feed.',sensor:'Tells the control board how much refrigerant to feed.',mastic:'Seals the duct joints so cooled air stays in the ducts.',
  dist:'Splits the refrigerant evenly through the cooling coil.'};
const HSAY={duct:{good:'Healthy breathing room',ok:'Breathing fine',warn:'Short of breath',bad:'Restricted like a pinched straw'},
  ret:{good:'Breathing easy',warn:'Working hard to breathe',bad:'Choked, like breathing through a straw'}};
const HK=['good','ok','warn','bad'],hWorse=(a,b)=>HK.indexOf(a)>HK.indexOf(b)?a:b,HL_COL={good:'var(--flow-good)',ok:'color-mix(in srgb,var(--flow-good) 72%,var(--flow-warn))',warn:'var(--flow-warn)',bad:'var(--flow-bad)'};
// what part of the air it needs a room gets, in words (who: 'it' for a room, 'they' for a trunk's two)
function airSay(r,who){const n=who==='they'?'they need':'it needs';return r>=1.12?`more air than ${n}`:r>=0.97?`all the air ${n}`:r>=0.88?`nearly all the air ${n}`:r>=0.7?`about three-quarters of the air ${n}`:r>=0.6?`about two-thirds of the air ${n}`:r>=0.42?`about half the air ${n}`:r>=0.29?`about a third of the air ${n}`:r>=0.15?`about a quarter of the air ${n}`:`almost none of the air ${n}`}
const roomK=r=>r>=0.9?'good':r>=0.75?'ok':r>=0.5?'warn':'bad';
// how a duct was found, as the end of a sentence
const COND_SAY={h:{sag:'it\'s sagging between straps',floor:'it\'s lying on the attic floor'},j:{worn:'its jacket is old and brittle',torn:'its jacket is torn',gone:'its jacket is falling apart'},
  x:{crimp:'it\'s crimped',touch:'it\'s pressed against other ducts',both:'it\'s crimped and pressed against other ducts'},q:{flat:'it\'s smushed flat'}};
function condSay(id){const r=ductRec(id),o=[];if(r.x!=='ok')o.push(COND_SAY.x[r.x]);if(r.q==='flat')o.push(COND_SAY.q.flat);if(r.h!=='hung')o.push(COND_SAY.h[r.h]);if(r.j!=='good')o.push(COND_SAY.j[r.j]);if(r.w==='bare')o.push('bare metal is showing at its collar');return o.filter(Boolean)}
const joinSay=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// on Our Design: what the design did to it, from the house as found (beforeInfo)
const designBi=()=>!!AppCore&&AppCore.scenario==='after'?AppCore.beforeInfo():null;
function roomHealth(id){const F=ductFlows(DUCTOK),p=pieceOf(id);if(!p)return null;const bi=designBi(),was=bi&&bi.size?bi.size[id]:0,resized=!!was&&was!==p.size;
  if(p.kind==='trunk'){const legs=[id+'a',id+'b'].map(l=>(F.q[l]||0)/Math.max(1,roomTarget(l))),r=Math.min(...legs),off=!DUCTOK&&ductRec(id).c==='off';
    if(off)return {k:'bad',say:'Blowing into the attic',line:'It has come loose, so the air for both of its rooms is pouring into the attic.',r:0};
    let k=roomK(r),line=`Its two rooms get ${airSay(r,'they')}`;const c=ductBad(id)||ductTight(id)?condSay(id):[];if(c.length){k=hWorse(k,'warn');line+=`, but ${joinSay(c)}`}
    return {k,say:c.length&&k!=='bad'?'Needs attention':HSAY.duct[k],line:line+(resized?`, with a ${p.size}" trunk in place of the ${was}"`:'')+'.',r}}
  if(!DUCTOK&&ductRec(id).c==='off')return {k:'bad',say:'Blowing into the attic',line:'It has come loose from its box, so this room\'s air is pouring into the attic instead.',r:0};
  const r=(F.q[id]||0)/Math.max(1,roomTarget(id));let k=roomK(r),line=`This room gets ${airSay(r,'it')}`;
  const c=ductBad(id)||ductTight(id)?condSay(id):[];if(c.length){k=hWorse(k,'warn');line+=`, but ${joinSay(c)}`}
  if(resized)line+=`, with ${p.size>was?'a bigger':'a smaller'} ${p.size}" duct in place of the ${was}"`;
  return {k,say:c.length&&k!=='bad'?'Needs attention':HSAY.duct[k],line:line+'.',r}}
function retHealth(){const F=ductFlows(DUCTOK),R=retPieces(DUCTOK);if(!R.length)return {k:'warn',say:'Not drawn yet',line:'No return has been added to this system yet.'};
  const bi=designBi(),b=bi&&bi.ret;if(R.some(p=>p.open))return {k:'bad',say:'Pulling in attic air',line:'It has come loose, so the system pulls hot, dusty attic air instead of air from your rooms.'};
  let x=0;R.forEach(p=>{if(p.grille)return;const q=(F.rq||{})[p.id]||0,mx=p.chase?chaseMax(p.ch):RETMAX[p.dia];if(mx)x=Math.max(x,q/mx)});
  let k=x>1.15?'bad':x>1?'warn':'good',line=x>1.15?'It\'s too small for the system, so the system strains to pull its air back':x>1?'It\'s carrying a little more air than its size should':'It has room to bring back all the air the system moves';
  const c=ductBad('ret')||ductTight('ret')?condSay('ret'):[];if(c.length){k=hWorse(k,'warn');line+=`, but ${joinSay(c)}`}
  if(b){const d=retSize(),n=S.bRet|0,more=n>b.n,big=d>b.d&&!chaseOn();if(more||big)line+=more&&big?`: we add ${n-b.n===1?'a return':(n-b.n)+' returns'} and go to ${d}" ducts`:more?`: we add ${n-b.n===1?'a second return':'more returns'} beside it`:`: we go to a bigger ${d}" duct, from ${b.d}"`}
  return {k,say:c.length&&k!=='bad'?'Needs attention':HSAY.ret[k],line:line+'.'}}
function partHealth(it,was){if(was)return {k:'good',say:was.kind==='missing'?'Installed':'Fixed',line:was.kind==='missing'?'Our design puts it in.':'Our design takes care of it.'};
  if(it.kind==='missing')return {k:'bad',say:'Missing',line:'It should be here, and it isn\'t.'};
  if(it.kind==='attn')return {k:'warn',say:'Needs attention',line:it.note?`Your technician noted: “${it.note}”`:it.capOut?'':'Your technician flagged it to be looked at.'};
  return {k:'good',say:'Working as it should',line:''}}
function health(sel,sub){if(!sel)return null;const bi=designBi(),was=bi?bi.issues.find(x=>x.sel===sel&&(x.sub||'')===(sub||'')):null;
  if(sel.startsWith('run:'))return roomHealth(sel.slice(4));
  if(sel==='ret')return retHealth();
  if(sel==='filter'){if(bi&&bi.filt&&!/^cab:[456]$/.test(bi.filt)&&S.bFilter==='cab'&&S.bFiltD>=4&&S.bFiltCond!=='dirty')return {k:'good',say:'Upgraded',line:`A thick ${S.bFiltD}" media filter: cleaner air, and the system breathes easier.`};
    if(S.bFilter==='none')return {k:'bad',say:'Missing',line:'There\'s no filter, so dust goes straight into the system.'};
    if(S.bFiltCond==='dirty')return {k:'bad',say:'Clogged',line:'It\'s dirty, so the system struggles to pull air through it.'};
    return was?{k:'good',say:was.kind==='missing'?'Installed':'Fixed',line:'Our design takes care of it.'}:{k:'good',say:'Clean',line:'It\'s clean and lets the air through.'}}
  if(sel==='unit'&&!was&&pstat('unit')==='ok'){const F=ductFlows(DUCTOK);if(F.none||!F.Qr)return {k:'good',say:'Working as it should',line:''};const x=F.Q/F.Qr;
    const k=x>=0.9?'good':x>=0.75?'ok':x>=0.6?'warn':'bad';return {k,say:k==='good'?'Moving the air it should':k==='ok'?'Moving most of its air':k==='warn'?'Short of air':'Starved for air',line:`Its blower moves ${x>=0.97?'all the air':x>=0.88?'nearly all the air':x>=0.7?'about three-quarters of the air':x>=0.42?'about half the air':'less than half the air'} it's built to move.`}}
  if(sel==='attic'){const a=atticRec(),k0=sub==='ins'?insCheck(a).kind:sub==='vent'?ventCheck(a).kind:sub==='tight'?(tightDucts().length?'attn':'ok'):sub==='roof'||sub==='eff'?'ok':astat();
    if(was||bi&&!sub&&k0==='ok'&&bi.issues.some(x=>x.sel==='attic'))return {k:'good',say:'Fixed',line:'Our design brings it up to where it should be.'};
    if(k0==='ok')return {k:'good',say:'In good shape',line:''};
    const AW={ins:'too little insulation',vent:'not enough ventilation',tight:'a roof that crowds the ducts','':'something your technician flagged'},all=!sub?atticIssues().map(x=>AW[x.sub||'']).filter(Boolean):[];
    const f=sub==='ins'?insCheck(a).s:sub==='vent'?ventCheck(a).s:sub==='tight'?'the roof crowds the ducts, crimping and squeezing them':all.length?'it has '+joinSay(all):'';
    return {k:'warn',say:sub==='ins'?'Not enough insulation':sub==='vent'?'Can\'t breathe':sub==='tight'?'Ducts squeezed':'Needs attention',line:f?f.charAt(0).toUpperCase()+f.slice(1)+'.':'Your technician flagged it to be looked at.'}}
  if(sel==='out'){const c=COMP[sub]&&COMP[sub].a==='out'?sub:'ounit';if(c==='osurge'){const o=outRec();if(was)return {k:'good',say:'Installed',line:'Our design adds a surge protector at the unit.'};
      if(o.surge==='rec')return {k:'warn',say:'Recommended',line:'A surge protector would guard the compressor and the control board from power spikes.'};
      if(o.surge==='spent')return {k:'warn',say:'Used up',line:'Its green light is out: it has taken all the surges it can, and it has to be replaced to protect the unit again.'};
      return o.surge==='yes'?{k:'good',say:'Protected',line:'A surge protector guards the unit\'s compressor and electronics.'}:{k:'ok',say:'None yet',line:'There\'s no surge protector at the unit.'}}
    if(c==='ohs'){const o=outRec();if(was)return {k:'good',say:'Installed',line:'Our design adds a hard start kit: the compressor gets an extra push every time it starts.'};
      if(o.hs==='rec')return {k:'warn',say:'Recommended',line:'A hard start kit would give the compressor an extra push to get started, easier on it every time it turns on.'};
      return o.hs==='yes'?{k:'good',say:'Installed',line:'A hard start kit gives the compressor an extra push every time it starts.'}:{k:'ok',say:'None',line:'There\'s no hard start kit in the control box.'}}}
  if(sel.startsWith('asm:')&&!sub){const cs=asmComps(sel.slice(4)).map(c=>[c,cstat(c)]),miss=cs.filter(x=>x[1]==='missing'),attn=cs.filter(x=>x[1]==='attn'),fixedHere=bi&&bi.issues.some(x=>x.sel===sel);
    if(!miss.length&&!attn.length)return fixedHere?{k:'good',say:'Fixed',line:'Our design takes care of everything here.'}:{k:'good',say:'Working as it should',line:''};
    return miss.length?{k:'bad',say:'Missing parts',line:`Missing: ${joinSay(miss.map(x=>COMP[x[0]].s))}.`}:{k:'warn',say:'Needs attention',line:`${joinSay(attn.map(x=>COMP[x[0]].s)).replace(/^./,c=>c.toUpperCase())} ${attn.length>1?'need':'needs'} attention.`}}
  if(sel==='plenum'&&!was&&pqOf().length)return {k:'warn',say:'Needs attention',line:plenLine()};// (v155)
  return partHealth(selInfo(sel,sub),was)}
function oneLine(sel,sub){if(sel==='out')return !sub||sub==='ounit'?(outHP(S)?'Moves heat out of your house in summer, and into it in winter.':'Lets the heat pulled out of your house go outside.'):ONE[sub]||'';if(sel.startsWith('run:')){const p=pieceOf(sel.slice(4));return p?ONE[p.kind]:ONE.run}if(sel==='ret')return chaseOn()?ONE.chase:ONE.ret;
  if(sel==='attic')return ONE['a_'+sub]||ONE.attic;if(sel.startsWith('asm:'))return sub?(sub==='lineset'?ONE.lineset_c:ONE[sub]||''):ONE[sel.slice(4)]||'';if(sel==='unit')return S.bHeat==='gas'?ONE.unit:ONE.ah;return ONE[sel]||''}
