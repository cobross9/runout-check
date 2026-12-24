/* in a tight attic, crimped and touching is how the attic leaves the ducts: one attic finding for all of them, not one per duct */
const ductTight=id=>tightAtt()&&(id!=='ret'||retFlex()>0)&&(ductRec(id).x!=='ok'||ductRec(id).q==='flat'),tightDucts=()=>tightAtt()?[...ductPieces().map(p=>p.id),'ret'].filter(ductTight):[];
/* every supply duct in walk order: each run off the plenum, and right after a run with a wye (its trunk), the wye's two branches */
function ductPieces(){const out=[];takeoffs().forEach((t,i)=>{const w=(S.bWye||{})[t.id];out.push({id:t.id,n:String(i+1),size:t.size,kind:w?'trunk':'run',face:t.face});
  if(w)['a','b'].forEach(k=>out.push({id:t.id+k,n:(i+1)+k.toUpperCase(),size:w[k],kind:'branch',parent:t.id,face:t.face}))});return out}
const pieceOf=id=>ductPieces().find(p=>p.id===id),hasWye=id=>!!(S.bWye||{})[id]&&takeoffs().some(t=>t.id===id),roomCount=()=>ductPieces().filter(p=>p.kind!=='trunk').length;
function ductBad(id){if(id==='ret'&&!retFlex())return false;const r=ductRec(id);return r.h!=='hung'||r.j!=='good'||r.c!=='on'||((r.x!=='ok'||r.q==='flat')&&!tightAtt())||r.w==='bare'}
const isDuctSel=sel=>!!sel&&(sel.startsWith('run:')||sel==='ret'),keepOK=sel=>isDuctSel(sel)||sel==='attic';// Done right stays on going between the ducts and the attic
const runStat=id=>(S.bStat||{})[id]==='attn'||ductBad(id)?'attn':'ok';
const DUCT_TXT={h:{sag:'sagging between straps',floor:'lying on the attic floor'},j:{worn:'old, brittle jacket',torn:'torn jacket',gone:'jacket and insulation falling apart'},c:{off:'pulled off its box'},x:{crimp:'crimped',touch:'touching other ducts',both:'crimped and touching other ducts'},q:{flat:'smushed flat'}},
  DUCT_SHORT={h:{sag:'sagging',floor:'on the floor'},j:{worn:'worn jacket',torn:'torn jacket',gone:'falling apart'},c:{off:'off its box'},x:{crimp:'crimped',touch:'touching',both:'crimped, touching'},q:{flat:'smushed'}};
const ductFound=(id,short,noTight)=>{const r=ductRec(id),T=short?DUCT_SHORT:DUCT_TXT,o=[],wy=hasWye(id);if(r.c!=='on')o.push(wy?(short?'off the wye':'pulled off the wye'):T.c[r.c]);if(r.x!=='ok'&&!(noTight&&tightAtt()))o.push(T.x[r.x]);if(r.q==='flat'&&!(noTight&&tightAtt()))o.push(T.q.flat);if(r.h!=='hung')o.push(T.h[r.h]);if(r.j!=='good')o.push(T.j[r.j]);if(r.w==='bare')o.push(wy?(short?'bare wye':'bare metal showing at the wye'):(short?'bare collar':id==='ret'?'bare collar at the unit':'bare collar at the plenum'));return o};
/* what each one means for the customer, in plain words (the worst two are shown) */
const DUCT_WHY={sup:{off:'It has come off its ceiling box, so this room\'s air is blowing into the attic instead. The room barely gets any, and the system runs longer to make up for it.',
    floor:'It\'s lying on the attic floor, where it gets stepped on and crushed, and in a humid Houston attic a cold duct resting on the ceiling can sweat into the insulation and drywall. A crushed spot chokes the air to the room.',
    sag:'There are too few straps, so it droops between them. Every dip and pinch slows the air, so the room at the end gets less of it.',
    gone:'The jacket and insulation are falling off, leaving the thin inner liner bare in a 130° attic. The air heats up before it reaches the room, the bare duct sweats and can drip on the ceiling, and old liner cracks and leaks.',
    torn:'The outer jacket is ripped open. It\'s the vapor barrier: humid attic air gets into the insulation, the duct sweats, and wet insulation stops insulating and can stain the ceiling below.',
    worn:'The jacket is old and brittle and starting to crack. It\'s the vapor barrier that keeps the insulation dry; once it splits, the duct sweats and loses its cooling on the way to the room.'},
  ret:{off:'The return has come off its grille box, so the system is pulling hot, dusty attic air straight in instead of air from the house.',
    floor:'The return is lying on the attic floor, where it gets stepped on and crushed, and that starves the system of air.',
    sag:'The return droops between too few straps, and the dips choke the air coming back to the system.',
    gone:'The jacket and insulation are falling off the return, so it soaks up attic heat, and old liner cracks and pulls dusty attic air into the system.',
    torn:'The return\'s jacket is ripped open, so attic heat soaks into the air coming back to the system and the duct can sweat.',
    worn:'The return\'s jacket is old and brittle and starting to crack, letting attic heat and moisture into the insulation.'}};
DUCT_WHY.sup.crimp='It\'s crimped where there wasn\'t room to bend it right. A crimp chokes the air like a kink in a garden hose, so the room at the end gets less.';
DUCT_WHY.sup.touch='It\'s pressed against other ducts with no insulation between them. Where they touch the insulation is squeezed flat, so the jacket gets cold enough to sweat in the humid attic, and the water drips onto the insulation and the ceiling.';
DUCT_WHY.ret.crimp='The return is crimped where there wasn\'t room to bend it, and that starves the system of air.';
DUCT_WHY.sup.smush='It\'s smushed flat, so the air squeezes through a fraction of the duct and the room at the end gets less.';
DUCT_WHY.ret.smush='The return is smushed flat, so the system pulls its air through a fraction of the duct and runs starved for air.';
DUCT_WHY.ret.touch='The return is pressed against other ducts with no insulation between them, so it sweats where they touch.';
DUCT_WHY.sup.offWye='It has come off the wye, so the air for both rooms on that wye is blowing into the attic instead.';
DUCT_WHY.sup.bareCol='The duct\'s insulation and jacket are supposed to be pulled over the metal collar at the plenum and banded, so no metal shows. Here the collar is bare, so in the humid attic it sweats and can drip on the ceiling, and it warms the air going out.';
DUCT_WHY.ret.bareCol='The duct\'s insulation and jacket are supposed to be pulled over the metal collar at the unit and banded, so no metal shows. Here the collar is bare, so in the humid attic it sweats and drips.';
DUCT_WHY.sup.bare='The ducts\' own jackets are supposed to be pulled up over the metal wye and zip-tied so no metal shows. Here bare metal is showing, so in the humid attic it sweats and drips on the ceiling, and it heats the air going through.';
function ductWhy(id){const r=ductRec(id),W=DUCT_WHY[id==='ret'?'ret':'sup'],o=[],wy=hasWye(id);if(r.c!=='on')o.push(wy?W.offWye:W.off);if(r.x==='crimp'||r.x==='both')o.push(W.crimp);if(r.q==='flat')o.push(W.smush);if(r.x==='touch'||r.x==='both')o.push(W.touch);if(r.h!=='hung')o.push(W[r.h]);if(r.j!=='good')o.push(W[r.j]);if(r.w==='bare')o.push(wy?W.bare:W.bareCol);return o.slice(0,2).join(' ')}
