/* the record, its color, its size and kind, for any system (S, or one kept in S.units) */
function outRec(u=S){const o=outClean(u&&u.bOut);if(o.fin&&!FINISHES.some(f=>f[0]===o.fin))o.fin='';return o}
const outBrand=u=>(u&&(u.uBrandO||u.uBrand))||'',outHP=u=>!!u&&(u.sysType==='hp'||u.bHeat==='ahhp');
const outFin=u=>{const o=outRec(u);return o.fin||brandFinOf(outBrand(u))||'gray'};
/* about how big the cabinet is: the footprint and the height go up with the tons, a two-stage runs taller, a variable-speed taller and wider */
function outDims(u){const t=Number(u&&u.tons)||3,st=String(u&&u.stages||'u');let W=t<=2?26:t<=3.5?30:34,H=t<=1.5?27:t<=2?29:t<=2.5?31:t<=3?33:t<=3.5?37:t<=4?39:43;
  if(st==='2')H+=2;if(st==='v'){W=Math.max(W,34);H=Math.min(48,H+4)}return {W,H}}
const outKind=u=>(outHP(u)?'heat pump':'air conditioner');
Object.assign(TUBE,{capR:['#4a0f0d','#ff9a90','#d23a2f','#9e251d','#3d0c0a'],capB:['#0b2547','#9cc4ff','#2f6fd0','#1f4f9a','#0a1f3d']});Object.assign(TUBEFACE,{capR:'#e0564b',capB:'#4a86e0'});
/* the parts this system shows (the tie-downs only in the windstorm area), how each was found, and what's wrong with it */
const outComps=(u=S)=>OUT_ORDER.filter(c=>(c!=='otie'||outRec(u).wind)&&(c!=='olsup'||outRun(u)==='cover')&&(c!=='osol'||String(u&&u.stages)==='2'));
