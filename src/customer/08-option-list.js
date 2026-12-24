/* ==================== the option sheet (v145) ====================
   From the user: the app is his tool first, there to help him get his point across; the customer sees one thing from it, the option sheet he
   builds as he goes. His notes (the marks) stay his: only what he puts on the sheet reaches Client Presentation View. bOpt, one system's:
   {o:[{id,t,n,it:[...]}],lp}: options in three tiers (economy, mid-range, premium; as many of each as he wants), each a name and its line
   items with his prices, the total adding them up. A line item {id,k,n,p,sel,sub,kind,w,t1,t2,t3}: a repair from one of his notes (kind
   fix, k 'f:sel|sub': what we found, what it means for you, what we'll do, and where it is, in the walkthrough's plain words), one off the
   list (kind add, k 'a:key': where it goes, what it does, how it helps) or his own; every word his to change; sel/sub: the part it closes in
   on. lp: each line's price shows to the customer (off: the totals only). Client opens on it when it has a line; a line tapped is its own
   screen, the drawing closed in on the part beside its card */
const OPT_T=[['eco','Economy'],['mid','Mid-range'],['prem','Premium']],OPT_TN={eco:'Economy',mid:'Mid-range',prem:'Premium'},OPT_UI={tier:'eco',open:'',words:'',pick:'',del:'',focus:'',from:''};
// (v153) the sheet's checks, its dash for a line an option leaves out, and the star for the tech's pick
const OPCK='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.2 10.4l3.1 3.1 6.5-6.9"/></svg>',OPNO='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10h8"/></svg>',
  OPSTAR='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.9l5-.7z"/></svg>',
  OPCLOCK='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 6v4.3l2.8 1.8"/></svg>';// (v199) recommended before
/* the list: add-ons and the replacements asked for most, each with words ready for the customer (the tech's to change) */
const OPT_ADD=[
 {k:'surge',n:'Surge protector',sel:'out',sub:'osurge',w:'At the power shut-off on the wall beside your outdoor unit, on the line that feeds it.',t1:'It catches spikes from lightning or the power grid before they reach your outdoor unit.',t2:'A spike can damage the compressor and the electronics in your outdoor unit, the most expensive parts to replace. The surge protector takes the hit instead, and its light shows you it’s still working.'},
 {k:'hardstart',n:'Hard start kit',sel:'out',sub:'ohs',w:'In the control box of your outdoor unit, beside the capacitor.',t1:'It gives the compressor an extra push of power for the second it takes to start.',t2:'An easier start puts less strain on the compressor every time it turns on, so it lasts longer, and your lights don’t dim as much when it kicks on.'},
 {k:'cap',n:'New capacitor',sel:'out',sub:'ocap',w:'In the control box of your outdoor unit.',t1:'It gives the compressor and the fan the push they need to start, and keeps them running smoothly.',t2:'A healthy capacitor keeps the motors from running hot and drawing too much power, so the compressor lasts longer and your AC doesn’t quit on a hot day.'},
 {k:'contactor',n:'New contactor (on/off switch)',sel:'out',sub:'ocon',w:'In the control box of your outdoor unit.',t1:'It’s the switch that turns your outdoor unit on and off when your thermostat calls.',t2:'Clean new contacts pass full power to the compressor, so it runs cooler and your system starts every time.'},
 {k:'fanmotor',n:'New outdoor fan motor',sel:'out',sub:'ofan',w:'Under the grille on top of your outdoor unit.',t1:'It spins the fan that carries your home’s heat out of the outdoor unit.',t2:'A strong fan keeps the pressure and the heat down, so the compressor runs cooler and your house cools faster.'},
 {k:'coilclean',n:'Outdoor coil cleaning',sel:'out',sub:'ounit',w:'All the way around your outdoor unit.',t1:'A deep cleaning of the coil that gives off your home’s heat.',t2:'A clean coil lets the heat out easily, so your system runs less, costs less and the compressor runs cooler.'},
 {k:'float',n:'Float switch',sel:'asm:drain',sub:'float1',w:'On your AC’s drain line, at the indoor unit.',t1:'It watches the drain line, and if the water backs up it shuts the AC off.',t2:'A clogged drain stops the AC before it can overflow, instead of leaking through your ceiling.'},
 {k:'pan',n:'Drain pan with a float switch',sel:'asm:pan',sub:'auxpan',w:'Under your indoor unit in the attic.',t1:'A pan that catches the water if the drain or the coil ever overflows, with a switch that shuts the system off.',t2:'Water that escapes lands in the pan, not on your ceiling.'},
 {k:'drainclean',n:'Drain line cleaning',sel:'asm:drain',sub:'primary',w:'From your indoor unit to where it drains outside.',t1:'We flush the drain line clear and treat it so it stays that way.',t2:'The water keeps flowing out instead of backing up into the pan and your ceiling.'},
 {k:'purifier',n:'In-duct air purifier',sel:'plenum',sub:'',w:'In the supply duct right after your indoor unit, where all your air passes.',t1:'It treats the air on its way to your rooms, to cut down mold, germs and odors.',t2:'Cleaner air in every room, and it helps keep mold off the coil and out of the plenum, where the air is cool and damp.'},
 {k:'media',n:'Media air filter',sel:'filter',sub:'',w:'At your indoor unit, where the air comes back in.',t1:'A thicker filter that catches much finer dust than a standard one, and lasts longer between changes.',t2:'Less dust on the blower and the coil keeps your system moving the air it should, and there’s less dust in your home.'},
 {k:'seal',n:'Seal the duct joints',sel:'asm:seal',sub:'mastic',w:'At every joint in the ducts in your attic.',t1:'Mastic, a thick sealant, brushed over every joint so the air can’t leak out.',t2:'The air you pay to cool goes to your rooms instead of the attic, and hot, dusty attic air stays out.'},
 {k:'insul',n:'Attic insulation',sel:'attic',sub:'ins',w:'Over your attic floor.',t1:()=>`It brings the insulation on your attic floor up to R\u2011${atticRec().target}.`,t2:'It keeps the attic’s heat out of your rooms, so your AC runs less and your bills go down.'},
 {k:'lineins',n:'Line set insulation',sel:'out',sub:'olins',w:'On the big copper line between your indoor and outdoor units.',t1:'New insulation on the cold refrigerant line, protected from the sun.',t2:'The refrigerant comes back cold, so your system cools better and costs less to run.'},
 {k:'disc',n:'New power shut-off',sel:'out',sub:'odisc',w:'On the wall beside your outdoor unit.',t1:'A weatherproof switch that cuts the power to the outdoor unit.',t2:'The unit can be worked on safely, and the water stays away from the power.'},
 {k:'whip',n:'New power cable (whip)',sel:'out',sub:'owhip',w:'Between the power shut-off and your outdoor unit.',t1:'A new sealed, weatherproof cable carrying the power into the unit.',t2:'It keeps rain away from the wires, so nothing shorts out.'},
 {k:'pad',n:'New pad',sel:'out',sub:'opad',w:'Under your outdoor unit.',t1:'A new, level pad, up off the ground.',t2:'It keeps the unit level and dry, so the compressor’s oil comes back the way it should and the base doesn’t rust.'},
 {k:'cover',n:'Line set cover',sel:'out',sub:'olsup',w:'On the outside wall, over the lines into your house.',t1:'A metal cover over the refrigerant lines running up your wall.',t2:'It keeps the sun and the weather off the insulation, and protects the lines.'},
 {k:'caps',n:'Locking refrigerant caps',sel:'out',sub:'ocaps',w:'On the refrigerant valves at your outdoor unit.',t1:'Caps that only a technician’s key opens.',t2:'They seal the ports and keep anyone from opening the refrigerant, which is dangerous to breathe.'}];
let _optN=0;const optId=()=>'o'+Date.now().toString(36)+(++_optN).toString(36);
const optNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.]/g,''));return Number.isFinite(n)&&n>0?Math.round(n*100)/100:0};
const money=v=>{const n=+v||0;return n?'$'+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}):'—'};
const optTotal=o=>Math.round(o.it.reduce((a,it)=>a+(+it.p||0),0)*100)/100;
/* the sheet as stored, made sound (an id on everything, words as text, prices as numbers); written back in place, so it's the same object */
function optData(){let d=S.bOpt;if(!isObj(d))d=S.bOpt={o:[],lp:1};if(!Array.isArray(d.o))d.o=[];
  d.o=d.o.filter(o=>isObj(o)&&OPT_TN[o.t]);for(const o of d.o){if(typeof o.id!=='string'||!o.id)o.id=optId();o.n=typeof o.n==='string'?o.n.slice(0,60):'';o.byOn=o.byOn?1:0;o.by=typeof o.by==='string'?o.by.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,30):'';if(!Array.isArray(o.it))o.it=[];o.it=o.it.filter(isObj);
    for(const it of o.it){if(typeof it.id!=='string'||!it.id)it.id=optId();for(const f of ['k','n','sel','sub','w','t1','t2','t3'])it[f]=typeof it[f]==='string'?it[f].slice(0,f==='n'?80:700):'';it.kind=it.kind==='fix'?'fix':'add';it.p=optNum(it.p)}}
  d.lp=d.lp===0||d.lp===false?0:1;d.rec=typeof d.rec==='string'&&d.o.some(o=>o.id===d.rec)?d.rec:'';return d}// (v153) rec: the option he recommends ('' none)
// (v202) the option sheet that counts, made sound like optData, whichever design is on screen
const optReal=()=>{const h=optHouse(),k=S.bOpt;if(h===k||!isObj(h))return optData();S.bOpt=h;try{return optData()}finally{S.bOpt=k}};
const optHas=()=>optData().o.some(o=>o.it.length>0);
const optDefName=o=>{const D=optReal(),same=D.o.filter(x=>x.t===o.t),i=same.indexOf(o);return OPT_TN[o.t]+' '+((i<0?same.findIndex(x=>x.id===o.id):i)+1)};// (v202) by its id too: after As found or Fixed the sheet is read afresh, and the card's option is the one from before
const optName=o=>o.n.trim()||optDefName(o);
