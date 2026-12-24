/* (v152) what it can cost the customer to wait: the tech's price list (what each part costs them to replace, parts and labor, and what
   the fixes cost), kept on this device for every house (localStorage runout-costs; not the house, not its history). The defaults are
   from 2026 price guides (Fixr, This Old House, HVAC.com: compressor $800–$3,000+, fan motor $200–$800, capacitor $100–$400, contactor
   $100–$450, circuit / defrost board $200–$800; a surge protector put in, a few hundred); the inverter board's is a rough guess. He sets
   his own. riskOf: what a recommendation guards, by what's in this unit (a surge: the compressor and the fan motor, the contactor and the
   capacitor where there are ones, the defrost board on a heat pump, the inverter board on a variable-speed one) */
const COST_DEF={comp:2400,fan:550,cont:275,cap:250,dfb:550,inv:1500,spd:350,hsk:450,ccl:175},COST_LS='runout-costs';// (v153) ccl: an outdoor coil cleaning (Angi: $75–$200)
const COST_NM={comp:'Compressor',fan:'Fan motor',cont:'Contactor',cap:'Capacitor',dfb:'Defrost board',inv:'Inverter board',spd:'Surge protector',hsk:'Hard start kit',ccl:'Coil cleaning'};
let COSTS=(()=>{try{const o=JSON.parse(localStorage.getItem(COST_LS)||'{}'),r={};for(const k in COST_DEF){const v=Number(o&&o[k]);if(o&&o[k]!==''&&o[k]!=null&&Number.isFinite(v)&&v>=0&&v<=100000)r[k]=Math.round(v)}return r}catch(e){return {}}})();
const costOf=k=>k in COSTS?COSTS[k]:COST_DEF[k],usd=n=>'$'+Math.round(n).toLocaleString('en-US'),neg=n=>'−'+usd(n);
function costSet(k,v){if(!(k in COST_DEF))return false;const t=String(v==null?'':v).replace(/[$,\s]/g,'');if(t===''){delete COSTS[k]}else{const n=Math.round(Number(t));if(!Number.isFinite(n)||n<0||n>100000)return false;COSTS[k]=n}
  try{localStorage.setItem(COST_LS,JSON.stringify(COSTS))}catch(e){}return true}
function riskOf(kind,u=S){const v=u&&u.stages==='v',hp=outHP(u);
  return kind==='surge'?['comp','fan',...(v?[]:['cont','cap']),...(v?['inv']:hp?['dfb']:[])]:kind==='hs'?['comp']:kind==='cap'?['comp','fan']:kind==='con'?['comp']:kind==='coil'?['comp']:[]}
const riskSum=L=>L.reduce((a,k)=>a+costOf(k),0);
const RISK_FIXK={surge:'spd',hs:'hsk',cap:'cap',con:'cont',coil:'ccl'},RISK_FIX={surge:'A surge protector',hs:'A hard start kit',cap:'A new capacitor',con:'A new contactor',coil:'A coil cleaning'};
// (v153) a dirty coil also costs power: the DOE puts it at up to 30% more for the compressor
const RISK_X={coil:'And up to 30% more on the power bill'},RISK_IN={surge:['What a surge can cost them','protector'],hs:['What hard starts can cost them','kit'],coil:['What a dirty coil can cost them','cleaning']};
const RISK_T={surge:['If a surge hits without one','What a surge can take out'],hs:['If it keeps starting hard','What hard starts wear out'],cap:['If it isn’t replaced','What a failing capacitor wears out'],con:['If it isn’t replaced','What a failing contactor wears out'],coil:['If the coil isn’t cleaned','What a dirty coil wears out']};
// the fix's price: the tech's on the options sheet, if he's put one in (the lowest), else his price list's
// (v202) both read the technician's real option sheet, never the copy inside Our Design. lpOff: "Show each line's price" isn't ticked, so the
//      fix's price isn't said anywhere the customer reads (the card's block, the films' words, Starting amps)
const optHouse=()=>AppCore&&AppCore.scenario==='after'?houseOpt():S.bOpt,lpOff=()=>{const b=optHouse();return isObj(b)&&(b.lp===0||b.lp===false)};
function fixPrice(sub,kind){let best=0;const B=optHouse();const ok=kind==='coil'?it=>it.k==='a:coilclean'||it.sub==='ounit'&&/clean/i.test(it.n||''):it=>it.sub===sub;// (the coil: its cleaning, not another repair on the unit)
  try{for(const o of (isObj(B)&&Array.isArray(B.o)?B.o:[]))for(const it of (o.it||[]))if(it&&ok(it)&&+it.p>0&&(!best||+it.p<best))best=+it.p}catch(e){}return best||costOf(RISK_FIXK[kind])}
// which block a part's caption gets: the surge protector till there's a working one in, the hard start kit when he recommends one, the
// capacitor and the contactor when they need attention (never on Our Design: there it's taken care of)
function riskFor(sub,it){if(AppCore&&AppCore.scenario==='after')return '';const o=outRec();// (v153) it: the line on the customer's card, if it's one (a coil cleaning shows the coil's block)
  const k=sub==='osurge'&&o.surge!=='yes'?'surge':sub==='ohs'&&o.hs==='rec'?'hs':sub==='ocap'&&(ostat('ocap')==='attn'||capEval(o).out||capEval(o).volt.length>0)?'cap':sub==='ocon'&&ostat('ocon')==='attn'?'con':sub==='ounit'&&(it?coilLine(it):coilDirty())?'coil':'';return k?riskHTML(k,sub):''}
function riskHTML(kind,sub){const L=riskOf(kind);if(!L.length)return '';const tot=riskSum(L),fx=fixPrice(sub,kind),[h,sb]=RISK_T[kind];
  return `<div class="crisk" role="group" aria-label="${esc(h)}"><div class="crkhd"><b>${esc(h)}</b><span>${esc(sb)}</span></div>${L.length>1?`<ul>${L.map(k=>`<li><span>${esc(COST_NM[k])}</span><b>${neg(costOf(k))}</b></li>`).join('')}</ul>`:''}`
    +`<div class="crktot"><span>${L.length>1?'Up to':esc(COST_NM[L[0]])}</span><b>${neg(tot)}</b></div>`+(RISK_X[kind]?`<p class="crkx">${esc(RISK_X[kind])}</p>`:'')+(lpOff()?(tot>fx?`<p class="crkfix">${RISK_FIX[kind]} guards ${L.length>1?'up to ':''}${usd(tot)} of parts</p>`:''):fx?`<p class="crkfix">${RISK_FIX[kind]}: <b>${usd(fx)}</b>${tot>fx?` · it guards ${L.length>1?'up to ':''}${usd(tot)} of parts`:''}</p>`:'')+`</div>`}
// the tech's: his prices for what the surge (or hard starts) can take out, and for the fix; they're kept as he types
function costIn(kind){const L=riskOf(kind),fk=RISK_FIXK[kind],tot=riskSum(L),fld=k=>`<label class="cfld cfmo"><span>${esc(COST_NM[k])}</span><em>$</em><input type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" data-cost="${k}" value="${costOf(k)}" placeholder="${COST_DEF[k]}" aria-label="${esc(COST_NM[k])}: what it costs, in dollars"></label>`;
  return `<div class="rkin" data-rkin="${kind}"><span class="olab">${RISK_IN[kind][0]} <i>· your prices</i></span><div class="cgrid">${L.map(fld).join('')}${fld(fk)}</div>`
    +`<p class="note" data-rktot>${costNote(kind)}</p></div>`}
const costNote=kind=>{const L=riskOf(kind),tot=riskSum(L);return `${L.length>1?'Up to ':''}${usd(tot)} in repairs${kind==='coil'?' (and up to 30% more power)':''}, against ${usd(costOf(RISK_FIXK[kind]))} for the ${RISK_IN[kind][1]}. Your prices stay on this device, for every house.`};
