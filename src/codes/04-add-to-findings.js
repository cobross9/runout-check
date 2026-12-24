/* ---- Add to findings: the code on the unit's line in the Build checklist (the indoor unit's for a thermostat's) ---- */
function fcAdd(e,dev){const w=FC.words[e.key],part=dev==='o'?'ounit':'unit',title=e.man?e.man.t:e.lm.title;
  // what the code means, in the manual's words: its meaning column, or the symptom, or the first column after the code; never cut short
  const mc=w&&(['meaning','symptom','cause'].map(r=>w.cells.find(c=>c.r===r&&c.t)).find(Boolean)),words=mc?fcNoCode(fcFlow(mc.t),e):fcFirst(w,e);// (one line per item, as the manual prints them)
  const L={...(S.bCodes||{})},arr=(Array.isArray(L[part])?L[part]:[]).filter(x=>!(x.c===e.code&&x.p===e.p&&x.m===title));
  // a code a thermostat shows about a unit: logged as the thermostat's, on the line of the unit it is about
  const ts=!!(e.man&&e.man.ts&&(dev==='i'||dev==='o'));
  arr.push({c:e.code,d:ts?'t':dev,...(ts?{f:dev}:{}),w:words.length>400?'':words,m:title.slice(0,160),p:e.p});L[part]=arr.slice(-12);
  S.bCodes=L;const st={...(S.bStat||{})};if(st[part]!=='attn'&&st[part]!=='missing')st[part]='attn';S.bStat=st;save();tick();try{render()}catch(x){}return part}

