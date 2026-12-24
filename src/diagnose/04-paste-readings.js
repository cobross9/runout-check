/* text reading parser: label + number, any order */
const PARSE_RULES=[
 ['psuc',/((?:suction|vapor)\s*line\s*press(?:ure)?|vapor\s*press(?:ure)?|suction|low\s*side|low|ss|lp)[^0-9\-]{0,14}(\d{2,3})(?!\s*°|\s*f\b)/i],
 ['phead',/(head|high\s*side|discharge\s*(?:line\s*)?press(?:ure)?|high|hp|liquid\s*(?:line\s*)?press(?:ure)?)[^0-9\-]{0,14}(\d{3})(?!\s*°|\s*f\b)/i],
 ['odt',/(outdoor|od|oat|ambient|outside)[^0-9\-]{0,14}(\d{2,3})/i],
 ['rwb',/(wet\s*bulb|wb|iwb|rwb)[^0-9\-]{0,14}([4-8]\d)(?![\d.])/i],
 ['rat',/(return\s*air|rat|indoor\s*temp|return\s*temp|return\s*db|return(?!\s*(?:wb|wet)))[^0-9\-]{0,14}([5-9]\d)(?![\d.])/i],
 ['tsuc',/(suction\s*line|slt|suction\s*temp|vapor\s*line)[^0-9\-]{0,14}(\d{2,3})/i],
 ['tliq',/(liquid\s*line|llt|liquid\s*temp)[^0-9\-]{0,14}(\d{2,3})/i],
 ['tdis',/(discharge\s*line|discharge\s*temp|dlt)[^0-9\-]{0,14}(\d{2,3})/i],
 ['camp',/(comp(?:ressor)?\s*amps?|amps?)[^0-9\-]{0,14}(\d{1,2}(?:\.\d)?)/i],
 ['rla',/(rla(?:\s*amps?)?)[^0-9\-]{0,14}(\d{1,2}(?:\.\d)?)/i],
 ['lra',/(lra(?:\s*amps?)?|locked[\s-]*rotor(?:\s*amps?)?)[^0-9\-]{0,14}(\d{1,3}(?:\.\d)?)/i],
 ['inrush',/(in-?rush(?:\s*amps?)?|starting\s*amps?|start-?up\s*amps?)[^0-9\-]{0,14}(\d{1,3}(?:\.\d)?)/i],
 ['dt',/(delta\s*t|Δt|dt|temp\s*split|split)[^0-9\-]{0,14}(\d{1,2})/i],
 ['sup',/(supply\s*(?:static|plenum)?|plenum)[^0-9\-]{0,14}(0?\.\d{1,2})/i],
 ['ret',/(return\s*(?:static|plenum)?)[^0-9\-]{0,14}(0?\.\d{1,2})/i],
 ['fdrop',/(filter)[^0-9\-]{0,14}(0?\.\d{1,2})/i],
 ['cdrop',/(coil)[^0-9\-]{0,14}(0?\.\d{1,2})/i],
 ['rated',/(rated|max\s*static|esp)[^0-9\-]{0,14}(0?\.\d{1,2}|1\.0)/i],
 ['tons',/(\d(?:\.5)?)\s*-?\s*ton/i],
 ['bcfm',/(blower|table|total)\s*(?:cfm)?[^0-9\-]{0,10}(\d{3,4})\s*cfm/i],
];
function parseReadings(text,keys){const got=[];const shSc=[];let t=text.replace(/[\u201c\u201d]/g,'"');
  // (v202) every place a rule's words come before a number is found first; a number two rules want goes to the one whose words end nearest it
  // (the longer words, if they end together), and each box takes its first number that is its own. Words inside a longer word don't count,
  // and a pressure is never a line's temperature
  const H=[],own=k=>H.find(a=>a.k===k&&!H.some(b=>b.k!==k&&b.n0<a.n1&&a.n0<b.n1&&(b.e>a.e||b.e===a.e&&b.i<a.i)));
  PARSE_RULES.filter(r=>keys.includes(r[0])).concat([['sh',/(superheat|sh)[^0-9\-]{0,10}(\d{1,2}(?:\.\d)?)/i],['sc',/(subcool(?:ing)?|sc)[^0-9\-]{0,10}(\d{1,2}(?:\.\d)?)/i]]).forEach(([k,re])=>{const g=new RegExp(re.source,'gi');let m;
    while((m=g.exec(t))){g.lastIndex=m.index+1;const v=m[m.length-1],n0=m.index+m[0].lastIndexOf(v),lab=k==='tons'?'':m[1].trim();
      if(/[a-z]/i.test(t[m.index-1]||''))continue;if(/^t(suc|liq|dis)$/.test(k)&&/press|psi/i.test(m[0]))continue;
      H.push({k,v:parseFloat(v),n0,n1:n0+v.length,i:m.index,e:m.index+lab.length})}});
  const sh=own('sh'),sc=own('sc');
  {const m=t.match(/r[\s-]?(410a?|454b?|32|22|407c?)\b/i);if(m){const k=m[1].replace(/[abc]$/i,'');if(PTD[k]){S.refr=k;got.push('refrigerant='+PTD[k].name)}}}
  PARSE_RULES.forEach(([k,re])=>{if(!keys.includes(k))return;const m=own(k);if(m&&Number.isFinite(m.v)){S[k]=m.v;got.push(k+'='+m.v)}});
  if(keys.includes('tsuc')&&sh&&!got.some(g=>g.startsWith('tsuc='))&&S.psuc>=20){S.tsuc=Math.round(satT(S.psuc)+sh.v);got.push('superheat→line temp '+S.tsuc)}
  if(keys.includes('tliq')&&sc&&!got.some(g=>g.startsWith('tliq='))&&S.phead>=60){S.tliq=Math.round(satT(S.phead,'bubble')-sc.v);got.push('subcooling→line temp '+S.tliq)}
  if(got.some(g=>g.startsWith('sup=')))S.avail=Math.round(S.sup*100)/100;
  return got}
$('parseDiag').addEventListener('click',()=>{const g=parseReadings($('pasteDiag').value,['psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','inrush','dt']);$('pasteDiagStatus').textContent=g.length?'Filled: '+g.join(', '):'No readings recognized. Use words like suction, head, OD, return, SH, SC, amps, RLA.';render()});
$('parseSys').addEventListener('click',()=>{const g=parseReadings($('pasteSys').value,['sup','ret','fdrop','cdrop','rated','tons','bcfm']);$('pasteSysStatus').textContent=g.length?'Filled: '+g.join(', '):'No readings recognized. Use words like supply, return, filter, coil, rated, ton.';render()});
