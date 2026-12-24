/* ==================== FORMULAS: the engine's math, frozen ====================
   The duct calculations exactly as the engine runs them, gathered in one immutable record. Each entry holds the engine's own function (not a
   copy, so the record and the engine can't drift apart), the equation it implements in plain terms, and the tables it reads, which are frozen
   in place here so nothing can change them while the app runs. checkFormulas() runs a fixed set of cases at startup and compares them with the
   values this engine shipped with: a mismatch means the math was changed, and it names the case. */
function deepFreeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k of Object.keys(o))deepFreeze(o[k])}return o}
const FORMULAS=deepFreeze({
  engine:'v105',
  units:'airflow CFM · diameters and sides in inches · lengths in feet · pressure in inches of water column (in. w.c.) · velocity in feet per minute (fpm)',
  airflow:{
    frictionRate:{fn:frClean,eq:'f = ( Q ÷ (3.12 · D^(1/0.38)) )²   in. w.c. per 100 ft of clean round metal duct'},
    cfmAtFriction:{fn:cfmAt,eq:'Q = 3.12 · √f · D^(1/0.38)   the same curve, solved for airflow'},
    materialFactor:{eq:'k multiplies the friction: flex 1.76 · ductboard 1.2 (set on the Runout screen) · metal 1.0',flex:1.76,board:1.2,metal:1},
    supplyRun:{fn:flowAt,eq:'8 passes of Q = cfmAt( P·100 ÷ ((L·m + EL)·1.76), D ),  P = plenum static − trunk − 0.03 damper − 0.03 register;  EL = 35 collar (25 off a wye) + bends + kinks + 35 ceiling box;  m = the compression or sag multiplier'},
    returnRun:{fn:rflowAt,eq:'Q = √( Pr ÷ (g + c·k·(L·m + EL)/100) ),  c = 1 ÷ (3.12·D^(1/0.38))²,  grille g = 0.03 ÷ (0.8 · that size\'s most)²;  a closet platform or box takes 0.04" at the system\'s airflow'},
    returnChase:{fn:chaseFlowAt,eq:'a built-in chase: friction at its equivalent diameter over about 39 ft, plus its hookup in velocity heads, VP = (Q ÷ (A·4005))²'},
    returnStatic:{fn:retFor,eq:'the return static Pr, bisected 26 times, at which the returns together carry the system\'s airflow'},
    runoutScreen:{fn:solve,eq:'8 passes of Q = cfmAt( P·100 ÷ ((L·m + EL)·k), De ),  P = available static − trunk − zone damper − damper − register'}},
  dimensions:{
    roundArea:{fn:D=>Math.PI*Math.pow(D/24,2),eq:'A = π · (D ÷ 24)²   ft²'},
    rectArea:{fn:(a,b)=>a*b/144,eq:'A = a · b ÷ 144   ft²'},
    rectEquivalent:{fn:(a,b)=>1.30*Math.pow(a*b,0.625)/Math.pow(a+b,0.25),eq:'De = 1.30 · (a·b)^0.625 ÷ (a+b)^0.25'},
    flexCapacity:{fn:flexCap,eq:'flex CFM at 0.10" per 100 ft = 0.744 · D^2.632, to the nearest 5'},
    wyeSizing:{fn:autoWye,eq:'the first common wye whose branches carry 90% of each room\'s airflow and whose trunk carries 90% of both',table:WYES},
    returnSize:{eq:'each flex return: 18" when it carries over 900 CFM, 16" over 600, else 14" (unless a size is set)'},
    cabinetWidth:{eq:'14½" to 2 ton, 17½" to 3½, 21" to 4, 24½" for 5; a furnace\'s input can make it wider: 70–80k 17½", 90–100k 21", 110k and up 24½"'}},
  velocity:{
    fpm:{fn:(Q,A)=>Q/A,eq:'V = Q ÷ A'},
    fittingColumn:{fn:velRow,eq:'fitting tables are read at the nearest of 400, 500 … 900 fpm'},
    limits:{supplyPlenum:900,returnPlenumFace:700,returnChase:700,filterOneInch:300,filterMedia4in:500,returnFlexMaxCfm:RETMAX}},
  pressure:{
    drop:{fn:(Q,D,k,tel)=>frClean(Q,D)*k*tel/100,eq:'ΔP = f · k · TEL ÷ 100,  TEL = straight length × condition multiplier + every fitting as feet of straight duct'},
    flexCompression:{fn:compMult,eq:'Manual D A16-2, interpolated by percent compression (negligible sag / with sag)',table:A162},
    flexSag:{fn:sagMult,eq:'Manual D A16-1 by diameter: slight 1.05 / 1.20 / 1.40, heavy 1.33 to 1.80'},
    fittings:{trunkCollars:ELtrunk,junctionBox:JBOX,flexBendTight:FLEX_R1,flexBendGentle:FLEX_R2,boots:BOOT,metalElbows:METAL},
    budget:{fn:buildBudget,eq:'rated external static − (return + filter + heat kit + transition + wet coil + plenum) = what\'s left for the supply ducts',
      filter:{grille1in:0.12,cabinetByDepth:{1:0.12,2:0.11,4:0.09,5:0.07},dirtyFactor:2},coilWet:{casedA:0.22,uncasedA:0.22,N:0.20,slab:0.18},heatKit:0.03,transition:0.02,plenum:0.03,
      supplyNeeds:{spider:0.18,trunk:0.20,wye:0.22,sub:0.22}}}});
