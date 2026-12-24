/* ===================== the attic: how much room there is, the insulation on its floor, how it breathes, what's on the underside of the roof ===================== */
const ATTIC_DEF={head:'avg',ins:'fg',inch:14,vent:{soffit:1,box:1},rb:'none',foam:'none',target:38,joist:'2x4',area:0};
const INSUL={
  fg:{n:'Blown fiberglass',s:'blown fiberglass',r:2.5,c:['#f6e8e7','#ead3d3','#cfa7aa'],cd:['#857375','#766567','#9c8486']},
  cell:{n:'Blown cellulose',s:'blown cellulose',r:3.5,c:['#d9d5cd','#c4beb3','#a39b8f'],cd:['#67645e','#5a5752','#79746b']},
  batt:{n:'Batts',s:'fiberglass batts',r:3.2,c:['#f3dca5','#e2c685','#c6a45e'],cd:['#776c4c','#685e41','#887b52']},
  rock:{n:'Rock wool',s:'rock wool',r:3.0,c:['#d8cdb5','#c2b499','#a4967b'],cd:['#686150','#5b5446','#78705d']},
  none:{n:'None',s:'no insulation',r:0,c:['#e2e2e2','#cfcfcf','#bdbdbd'],cd:['#4a4a4a','#404040','#5a5a5a']}};
const HEADRM={vlow:{n:'Very little room',t:'Attic with very little room',h:30,ft:'2½',w:'Belly-crawl only: the roof deck sits right down on the ducts.'},tight:{n:'Tight',t:'Tight attic',h:42,ft:'3½',w:'Crawl only: the roof comes down close over the ducts.'},avg:{n:'Average',t:'Average attic',h:66,ft:'5½',w:'Room to kneel and duck-walk.'},roomy:{n:'Roomy',t:'Roomy attic',h:96,ft:'8',w:'You can stand up under the peak.'},spacious:{n:'Spacious',t:'Spacious attic',h:132,ft:'11',w:'A steep roof: room to walk around up there.'}};
const lowHead=h=>h==='vlow'||h==='tight';// the only attics where the roof itself crimps and smushes the ducts; from average up the app leaves the ducts alone
/* the ceiling framing the insulation lies between: truss bottom chords (2×4, 24" apart) in most homes, 2×6 ceiling joists 16" apart in older
   stick-framed ones. When the insulation is shallower than they are tall, their tops show */
const JOISTS={'2x4':{n:'2×4 trusses',h:3.5,sp:24,ht:'3½'},'2x6':{n:'2×6 joists',h:5.5,sp:16,ht:'5½'}};
const joistOf=a=>JOISTS[a.joist]||JOISTS['2x4'],joistShow=a=>a.ins==='none'||a.inch<joistOf(a).h;
const VENTS=[['soffit','Soffit vents'],['ridge','Ridge vent'],['gable','Gable vents'],['turbine','Turbines'],['box','Box vents'],['power','Power fan']];
const RBAR={none:'None',deck:'Foil-faced decking',foil:'Stapled foil',paint:'Spray-on'};
const FOAMS={none:'No, vented attic',open:'Open-cell',closed:'Closed-cell'};
for(const [k,v] of Object.entries({head:HEADRM,ins:INSUL,rb:RBAR,foam:FOAMS,joist:JOISTS}))ATT_ENUMS[k]=Object.keys(v);// the tables are the truth; the list above only has to hold until here
const ATC={intake:'#2a9d8f',exhaust:'#c4553b',water:'#3a8fd8',target:'#c08a1e'};// the insulation target is gold like the ruler, so it isn't taken for airflow
function atticRec(){const a=S.bAttic||{};return {...ATTIC_DEF,...a,vent:{...(a.vent||ATTIC_DEF.vent)}}}
const insR=a=>a.ins==='none'?0:Math.round(INSUL[a.ins].r*a.inch);
const insFor=(a,R)=>Math.round(R/INSUL[a.ins==='none'?'fg':a.ins].r);// inches of this kind it takes to reach R
const closedAttic=a=>a.foam!=='none';
/* the same attic done right: insulation up to the target, air in at the soffits and out one way up high (no power fan), a sealed attic sealed */
function atticFixed(a){const b={...a,vent:{...a.vent}};
  if(closedAttic(b))b.vent={};
  else{if(b.ins==='none'){b.ins='fg';b.inch=0}b.inch=Math.max(b.inch,insFor(b,b.target));
    const ex=['ridge','box','turbine'].filter(k=>b.vent[k]),k=ex.length===1?ex[0]:'ridge';b.vent={soffit:1,[k]:1}}
  return b}
const atticView=()=>DUCTOK?atticFixed(atticRec()):atticRec();
function insCheck(a){if(closedAttic(a))return {kind:'ok',s:'the roof deck is foamed',w:'With spray foam on the underside of the roof, the attic is inside the insulation, so the floor insulation matters much less.'};
  const R=insR(a),T=a.target;
  if(a.ins==='none'||a.inch<1){const why=`Nothing slows the attic heat coming down through the ceiling: it's bare drywall between the joists. R-${T} takes about ${insFor(a,T)}" of blown fiberglass.`;return {kind:'attn',s:'no insulation on the attic floor',w:why,why}}
  const s=`${a.inch}" of ${INSUL[a.ins].s}, about R-${R}`,S2=s.charAt(0).toUpperCase()+s.slice(1);
  if(R<T*0.8){const why=`${joistShow(a)?`It doesn't even cover the ${joistOf(a).ht}" joists, so you can see their tops. `:''}Getting to R-${T} takes about ${insFor(a,T)}" of it. A Houston attic can pass 130°F in summer, and thin insulation lets that heat down through the ceiling into the rooms.`;return {kind:'attn',s,w:`${S2}. ${why}`,why}}
  return {kind:'ok',s,w:`${S2}, at or near the R-${T} target.`}}
function ventCheck(a){const v=a.vent,on=k=>!!v[k],ex=['ridge','turbine','box','power'].filter(on),any=on('soffit')||on('gable')||ex.length;
  if(closedAttic(a))return any?{kind:'attn',s:'vents left open in a sealed attic',w:'This attic is sealed with spray foam, so it shouldn\'t breathe to the outside. Any vent left open lets hot, humid air in and defeats the foam.'}:{kind:'ok',s:'sealed with foam, no vents',w:'Sealed with spray foam on the roof deck, the attic stays close to house temperature: the ducts don\'t sweat and lose far less.'};
  if(!any)return {kind:'attn',s:'no attic ventilation',w:'Nothing lets the attic breathe, so heat and moisture build up: the ducts sit in hotter air and the roof deck can rot.'};
  if(!on('soffit')&&ex.length)return {kind:'attn',s:'exhaust vents with no soffit intake',w:'The vents up high pull air out, but nothing lets air in low at the soffits, so they pull it from the house through the ceiling instead: cooled air you paid for.'};
  if(!on('soffit'))return {kind:'attn',s:'gable vents only',w:'Gable vents only move air across the top of the attic; the hot air along the roof deck and down at the eaves barely moves.'};
  if(!ex.length&&!on('gable'))return {kind:'attn',s:'soffit vents with nothing up high',w:'Air can come in at the soffits but has no way out at the top, so the hottest air stays trapped against the roof.'};
  if(on('ridge')&&(on('gable')||on('turbine')||on('box')||on('power')))return {kind:'attn',s:'ridge vent mixed with other vents',w:'A ridge vent works by pulling air up from the soffits. With other vents up high it pulls from those instead and short-circuits, so the lower attic doesn\'t get vented.'};
  if(on('power'))return {kind:'attn',s:'power attic fan',w:'A power fan can pull cooled air out of the house through ceiling leaks, and in a house with a gas furnace or water heater it can pull exhaust back down the flue.'};
  return {kind:'ok',s:'air in at the soffits, out up high',w:'Air comes in low at the soffits and out up high, carrying the heat out along the roof deck.'}}
