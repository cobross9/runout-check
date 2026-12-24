const DUCT_RIGHT='This is how it should look: held up off the attic floor by wide straps no more than 4 feet apart, pulled snug so it runs straight and round, without sagging, crimping or getting smushed, kept clear of the other ducts so it doesn\'t sweat, the jacket whole and sealed, and both ends fastened tight to their fittings.';
/* which pieces this system has, per assembly */
function asmComps(a){const gas=S.bHeat==='gas',e90=gas&&String(S.bEff)==='90',horiz=S.bOrient==='horiz',down=S.bOrient==='down';
  switch(a){
   case 'gas':return gas?(horiz?['gasline','shutoff','trap','flex']:['gasline','shutoff','trap']):[];
   case 'vent':return gas?(e90?['exhaust','intake']:['flue']):[];
   case 'drain':return ['primary',...(S.bDrainValve?['dvalve']:[]),'drainins','ptrap','float1',...(S.bSec!=='pan'?['float2']:[]),...(e90?['ftrap']:[])];
   case 'pan':{if(horiz){const np=cstat('auxpan')==='missing';return ['auxpan',...(S.bSec==='pan'&&!np?['panswitch','secline']:[]),...(np?[]:['edrain'])]}return S.bSec==='pan'&&!down?['auxpan','panswitch','secline','edrain']:[]}
   case 'lineset':return ['lineset'];
   case 'meter':{const t=mType();return ['meter',...(t==='txv'?['bulb']:t==='eev'?['sensor']:[]),'dist']}
   case 'elec':return down?['disconnect']:['disconnect','tstat'];
   case 'seal':return ['mastic'];
  }return []}
const ASM_ORDER=['gas','vent','drain','pan','elec','meter','lineset','seal'];
/* can it be marked missing on this system (the floor pan in a closet comes with its switch, so it's attention only) */
function canMiss(c){const C=COMP[c];return !!C&&C.k.includes('m')&&c!=='float2'&&!(c==='auxpan'&&S.bOrient!=='horiz')}
/* ok | missing | attn. No secondary protection at all counts as a missing secondary switch. */
function cstat(c){if(typeof c==='string'&&c[0]==='o'&&COMP[c]&&COMP[c].a==='out')return ostat(c);if(c==='float2'&&S.bSec==='none')return 'missing';const v=(S.bStat||{})[c];return v==='missing'?(canMiss(c)?'missing':'ok'):v==='attn'?'attn':'ok'}
function partList(){return ['ret','filter','unit',...(S.bTrans&&S.bHeat==='gas'?['trans']:[]),'coil','plenum']}
function pstat(p){if(p==='filter')return S.bFilter==='none'?'missing':S.bFiltCond==='dirty'?'attn':'ok';return (S.bStat||{})[p]==='attn'||(p==='ret'&&ductBad('ret'))?'attn':'ok'}
function selName(sel,sub){if(!sel)return '';if(sel.startsWith('asm:')){const a=sel.slice(4);return sub&&COMP[sub]?COMP[sub].n:(ASM[a]||{n:a}).n}
  if(sel.startsWith('run:')){const p=pieceOf(sel.slice(4));return p?'Supply duct '+p.n+' · '+p.size+'"':'Supply duct'}
  if(sel==='attic')return sub==='roof'?roofName():sub&&ATSUB[sub]?ATSUB[sub]:'Attic';
  if(sel==='out')return sub&&COMP[sub]&&COMP[sub].a==='out'?COMP[sub].n:sub==='oplate'?'The nameplate':sub==='oinrush'?'Starting amps on the meter':'Outdoor unit';
  if(sel==='unit')return unitWord();if(sel==='ret'&&chaseOn())return 'Return chase';return (PART[sel]||{n:sel}).n}
function selInfo(sel,sub){if(sel==='out'){const c=COMP[sub]&&COMP[sub].a==='out'?sub:'ounit',C=COMP[c],k=ostat(c),yr=S.uYearO||0,capOut=c==='ocap'&&(e=>e.out||e.volt.length>0)(capEval(outRec())),
      nt=[...(capOut?oqOf(c).filter(q=>q!=='weak'&&q!=='high'&&q!=='volt').map(q=>OQ.ocap.find(x=>x[0]===q)[1].toLowerCase()):oqTxt(c)),noteOf(c)].filter(Boolean).join('; ');// (v151: the readings' own marks are in the test block, with the numbers)
    return {name:C.n,what:C.w+(c==='ounit'&&yr?` This one was made in ${yr}, ${ageTxt(yr)}${yr<2010?': built before 2010, so check whether it runs on R-22':''}.`:''),kind:k,note:k==='ok'?'':nt,ref:C.ref,canMiss:canMiss(c),out:c,rec:!!C.rec,capOut}}
  if(sel.startsWith('asm:')){const a=sel.slice(4);if(sub&&COMP[sub]){const C=COMP[sub];return {name:C.n,what:C.w,kind:cstat(sub),note:noteOf(sub),ref:C.ref,canMiss:canMiss(sub)||sub==='float2'}}return {name:ASM[a].n,what:ASM[a].w,kind:'ok'}}
  if(sel.startsWith('run:')){const id=sel.slice(4),p=pieceOf(id)||{};return {name:selName(sel),what:p.kind==='branch'?'Flex from a wye to one room\'s vent.':p.kind==='trunk'?'The trunk from the plenum to a wye, where it splits to two rooms.':PART.run.w,kind:runStat(id)==='attn'||ductTight(id)?'attn':'ok',note:noteOf(id),duct:ductBad(id)||ductTight(id)?id:''}}
  if(sel==='attic'){const a=atticRec(),k=sub==='ins'?insCheck(a).kind:sub==='vent'?ventCheck(a).kind:sub==='tight'?(tightDucts().length?'attn':'ok'):sub==='roof'||sub==='eff'?'ok':astat();return {name:selName(sel,sub),what:PART.attic.w,kind:k,note:sub?'':noteOf('attic'),attic:sub||'all'}}
  return {name:selName(sel),what:sel==='ret'&&chaseOn()?`The house air comes back through the grille in the hall, up a chase built into the wall, into a box in the attic and on into the system${S.bChaseHook==='butt'?', which is butted right up to it':S.bChaseHook==='board'?' through a ductboard extension':' through a duct'}. If the chase is too small for the system, the system is starved for air and can't heat or cool right.`:(PART[sel==='unit'&&S.bHeat!=='gas'?'ah':sel]||{w:''}).w+(sel==='unit'&&S.uYearI?' This one was made in '+S.uYearI+', '+ageTxt(S.uYearI)+'.':''),kind:sel==='ret'&&ductTight('ret')?'attn':pstat(sel),note:noteOf(sel),canMiss:sel==='filter',duct:sel==='ret'&&(ductBad('ret')||ductTight('ret'))?'ret':''}}
