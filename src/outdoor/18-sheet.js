/* ---- the outdoor unit's sheet, as a checklist (v132). What was one long form (every part's choices, quick picks and paragraphs at once,
   eleven screens of it on a phone) is now a short list you can read at a glance: the unit itself (what it is: its kind, size, stages,
   nameplate, color) and then its parts in four groups, each one line: an icon tinted by how it's doing, its name, and what's marked under it
   ("Concrete pad", "Not spinning · weak capacitor", "Missing"). Only the part you're on opens (the one picked: tapping its row picks it and
   the drawing goes to it; tapping it again lets it go), and inside it everything for that part is in the same order every time: what it
   does in a line, its choices, how it's doing (Good / Needs attention / Missing, each a labeled button), what's wrong (a tap each), the
   note the customer sees, and "More about it" for the full story and the code. Across the top, what's marked, a tap away. The controls
   keep their data attributes (data-out, data-stat, data-oq, data-note, data-otype, data-key, data-ostage, data-ofin, data-sdemo...), so
   every handler is the one it was ---- */
const OSEC=[['The unit',['odet','ounit','ofan']],['Inside the unit',['ocon','ocap','ohs','owir','ocomp','odry','olps']],['What it sits on',['opad','oclear']],['Power',['odisc','owhip','osurge','orcpt']],['Refrigerant lines',['olins','owall','ocaps']]];
const ORW_NAME={ounit:'Coil & cabinet',ofan:'Condenser fan motor',opad:'Pad',oclear:'Room around it',odisc:'Disconnect',owhip:'Whip',osurge:'Surge protector',orcpt:'Service outlet',olins:'Line set',owall:'Wall seal',ocaps:'Locking caps',ocon:'Contactor',ocap:'Capacitor',ohs:'Hard start kit',owir:'Wiring',ocomp:'Compressor',odry:'Filter drier',olps:'Pressure switches'};
const ORW_SUBS={opad:'opad otie',olins:'olins olsup',ocomp:'ocomp osol',olps:'olps ohps'};
// what each status button says, part by part (a part that can be missing says Installed for good)
const ORW_SAYS={olins:['Insulated','Needs attention','No insulation'],owall:['Sealed','Needs attention']};
const ORW_ONE={ounit:'The big coil that sheds your house\'s heat, and the cabinet around it.',olps:'Safety switches that shut the compressor off when the pressure goes too low or too high.'};
const ORW_IC={odet:'<rect x="3" y="4.5" width="14" height="12" rx="2.2"/><circle cx="10" cy="10.5" r="3.4"/><path d="M10 7.1v6.8M6.6 10.5h6.8"/>',
  ounit:'<rect x="3" y="3.5" width="14" height="13" rx="2"/><path d="M6.2 7.5h7.6M6.2 10h7.6M6.2 12.5h7.6"/>',
  ofan:'<circle cx="10" cy="10" r="1.7"/><path d="M10 8.3c-.4-2.6.4-4.6 2.3-4.8 1.7-.2 2.2 2 .3 3.6M11.5 10.8c2.4 1 3.7 2.8 2.8 4.4-.8 1.5-3 .9-3.3-1.5M8.4 10.9c-2.1 1.6-4.3 1.8-5.1.1-.7-1.6 1.1-3 3.4-2"/>',
  opad:'<path d="M2.8 11.6 10 8l7.2 3.6L10 15.2z"/><path d="M2.8 11.6v1.8L10 17l7.2-3.6v-1.8"/>',
  oclear:'<rect x="7.2" y="7.2" width="5.6" height="5.6" rx="1"/><path d="M10 2.6v2.6M10 14.8v2.6M2.6 10h2.6M14.8 10h2.6M8.6 4l1.4-1.4L11.4 4M8.6 16l1.4 1.4 1.4-1.4M4 8.6 2.6 10 4 11.4M16 8.6l1.4 1.4-1.4 1.4"/>',
  odisc:'<rect x="4.5" y="2.8" width="11" height="14.4" rx="1.8"/><path d="M4.2 2.8h11.6"/><rect x="7.6" y="6.4" width="4.8" height="5.4" rx=".8"/><path d="M10 14.2v.4"/>',
  owhip:'<path d="M5 3v3.2a3 3 0 0 0 3 3h4a3 3 0 0 1 3 3V17"/><path d="M3.4 3h3.2M13.4 17h3.2"/>',
  osurge:'<path d="M10 2.6 16 4.8v4.6c0 3.8-2.6 6.4-6 8-3.4-1.6-6-4.2-6-8V4.8z"/><path d="M10.9 6.2 8.7 10.3h2.6l-2 3.6"/>',
  orcpt:'<rect x="4" y="3" width="12" height="14" rx="3"/><path d="M8 7.6v2.2M12 7.6v2.2M8.8 13.8a1.2 1.2 0 0 1 2.4 0"/>',
  olins:'<path d="M4 17V9.5A5.5 5.5 0 0 1 9.5 4H17"/><path d="M8 17v-6.5A2.5 2.5 0 0 1 10.5 8H17"/>',
  owall:'<rect x="11.5" y="3" width="5.5" height="14" rx="1"/><path d="M3 8.8h8.5M3 11.6h8.5"/><circle cx="11.5" cy="10.2" r="2.6"/>',
  ocaps:'<rect x="5" y="9" width="10" height="8" rx="2"/><path d="M7.4 9V6.9a2.6 2.6 0 0 1 5.2 0V9M10 12.2v1.6"/>',
  ocon:'<rect x="4" y="3" width="12" height="14" rx="1.8"/><rect x="7.4" y="7.6" width="5.2" height="4.8" rx=".8"/><path d="M6.4 5.4h.1M13.5 5.4h.1M6.4 14.6h.1M13.5 14.6h.1"/>',
  ocap:'<rect x="5.5" y="6" width="9" height="11.5" rx="2"/><path d="M7.6 6V3.6M10 6V3M12.4 6V3.6M5.5 9.4h9"/>',
  ohs:'<rect x="3.6" y="6.4" width="7.8" height="11" rx="2"/><path d="M5.9 6.4V3.8M9.1 6.4V3.8M3.6 9.6h7.8"/><path d="M16.6 4.2 13.6 9.4h3.1l-2.5 5.2"/>',
  owir:'<path d="M2.8 7.2h4.4c2.4 0 2.4 5.6 4.8 5.6h5.2M2.8 12.8h4.4c2.4 0 2.4-5.6 4.8-5.6h5.2"/>',
  ocomp:'<path d="M5 8.4V15c0 1.7 10 1.7 10 0V8.4"/><path d="M5 8.4c0-4.4 10-4.4 10 0"/><path d="M15 11.6h2.6M10 4.1V2.4"/>',
  odry:'<rect x="5" y="7" width="10" height="6" rx="3"/><path d="M2.4 10H5M15 10h2.6M8.6 7v6M11.4 7v6"/>',
  olps:'<circle cx="10" cy="8.6" r="5"/><path d="M10 8.6l2.7-2.4M8.2 13.4v3.2h3.6v-3.2"/>'};
const ORW_GLYPH={ok:'<path d="M5 10.4l3.3 3.3L15 7"/>',attn:'<path d="M10 5.2v5.6M10 14.3v.2"/>',missing:'<path d="M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6"/>'};
const oSvg=(d,cls='')=>`<svg class="${cls}" viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
let _oDet=false;const _oMore=new Set();
const oRank=s=>s==='missing'?3:s==='rec'?2:s==='attn'?1:0;
// how a row is doing: the worst of its parts (a surge protector to recommend is its own color)
function orwStat(c){if(c==='osurge'){const v=outRec().surge;return v==='rec'?'rec':v==='spent'?'attn':'ok'}if(c==='ohs')return outRec().hs==='rec'?'rec':'ok';
  return (ORW_SUBS[c]||c).split(' ').filter(x=>outComps().includes(x)).map(x=>cstat(x)).reduce((a,b)=>oRank(b)>oRank(a)?b:a,'ok')}
// what's marked, in a few words, under its name
function orwSum(c){const o=outRec(),st=cstat(c),q=(OQ[c]||[]).filter(x=>oqOf(c).includes(x[0])).map(x=>x[1]),n=noteOf(c),attn=()=>q.length?q.join(' · '):n||'Needs attention',cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
  const PAD={concrete:'Concrete pad',plastic:'Plastic pad',stand:'Raised stand',ground:'Right on the ground: no pad'},DISC={pull:'Pull-out',fused:'Fused',breaker:'Breaker'};
  if(c==='osurge')return {none:'None',yes:'Installed',spent:'Light out: used up',rec:'Recommended'}[o.surge]||'None';
  if(c==='ohs')return {none:'None',yes:'Installed',rec:'Recommended'}[o.hs]||'None';
  const picks=k=>{const qq=(OQ[k]||[]).filter(x=>oqOf(k).includes(x[0])).map(x=>x[1].toLowerCase());return qq.length?qq.join(', '):noteOf(k)||'needs attention'};
  if(c==='olps'){const tt=[['olps','Low'],['ohps','High']].filter(([k])=>cstat(k)!=='ok').map(([k,w])=>w+': '+picks(k));return tt.length?cap(tt.join(' · ')):'Both good'}
  let t=st==='attn'?attn():st==='missing'?(c==='olins'?'No insulation':c==='opad'?PAD.ground:'Missing'):
    ({opad:PAD[o.pad],oclear:`${o.wall}" from the house · ${o.gut?'gutter over it':'no gutter'}`,odisc:DISC[o.disc],orcpt:'Installed',ocaps:'Installed',owall:'Sealed',
      olins:(cfgLoc()!=='vc'?(outRun()==='cover'?'Up the wall in a cover':'Out of the wall')+' · ':'')+(o.cov==='wrap'?'painted or wrapped':'bare foam')})[c]||'Good';
  if(c==='opad'&&st==='attn')t=PAD[o.pad]+' · '+t;
  if(c==='odisc'&&st==='attn')t=DISC[o.disc]+' · '+t;
  if(c==='ocomp'){t=(outRotary(S)?'Rotary':'Scroll')+' · '+t;if(outComps().includes('osol')&&cstat('osol')!=='ok')t+=' · 2nd stage: '+picks('osol')}
  if(c==='odry'&&st==='ok')t=(outDrierIn(S)?'Built into the unit':'On the liquid line outside')+' · Good';
  if(c==='ocap'){const ev=capEval(o),z=capSize(o),oth=oqOf('ocap').filter(k=>k!=='weak'&&k!=='high').map(k=>OQ.ocap.find(x=>x[0]===k)[1].toLowerCase());
    if(z)t=z+' · '+(ev.out?['out of tolerance',...oth].join(', '):st==='ok'&&ev.tested?'tests good':t)}
  if(c==='opad'&&o.wind)t+=o.tie?' · tied down':' · not tied down';
  if(c==='olins'&&outRun()==='cover'){const s2=cstat('olsup');if(s2!=='ok')t+=' · cover '+(s2==='missing'?'missing':'needs attention')}
  return cap(t)}
// a part's status, its quick picks and its note (the old orow, with labeled buttons that say what they mean)
function oblock(c,o={}){const st=cstat(c),cm=canMiss(c)&&!o.noMiss,q=String(outRec().q[c]||'').split(',').filter(Boolean),Q=OQ[c]||[],says=ORW_SAYS[c]||[cm?'Installed':'Good','Needs attention','Missing'];
  const opts=[['ok',says[0]],['attn',says[1]]].concat(cm?[['missing',says[2]||'Missing']]:[]);
  return `<div class="statrow orow" data-row="${c}">${o.label?`<span class="olab">${o.label}</span>`:''}<div class="chips oseg n${opts.length}" data-stat="${c}" role="group" aria-label="${esc(o.aria||ORW_NAME[c]||COMP[c].n)}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${st===v}">${oSvg(ORW_GLYPH[v])}<span>${t}</span></button>`).join('')}</div>`
    +(Q.length&&st!=='missing'?`<span class="olab">What's wrong <i>· tap any that apply</i></span><div class="chips mini2 oq" data-oq="${c}">${Q.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${st==='attn'&&q.includes(k)}">${esc(t)}</button>`).join('')}</div>`:'')
    +(st!=='ok'?`<input type="text" class="note-in" data-note="${c}" maxlength="80" placeholder="Anything else? The customer sees this." value="${esc(noteOf(c))}">`:'')+(c==='ounit'?fcLogHTML('ounit'):'')+`</div>`}
// a choice of one (data-out), laid out as even buttons
const oopt=(k,label,opts,cur,cols)=>`<span class="olab">${label}</span><div class="chips oopt" data-out="${k}" style="--n:${cols||opts.length}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${t}</button>`).join('')}</div>`;
// "More about it": the full story and the code, folded away
const omore=(c,txt,ref)=>{const on=_oMore.has(c);return `<button type="button" class="omore" data-omore="${c}" aria-expanded="${on}">${on?'Less':'More about it'}${oSvg('<path d="M6 8l4 4 4-4"/>','ochev')}</button><p class="note omoret"${on?'':' hidden'}>${txt}${ref?` <span class="ref">${ref}</span>`:''}</p>`};
function orwBody(c){const o=outRec(),one=`<p class="oone">${esc(ORW_ONE[c]||ONE[c]||'')}</p>`,M=x=>COMP[x].w,R=x=>COMP[x].ref||'';
  switch(c){
    case 'ounit':return one+oblock('ounit')+coilBtns()+costIn('coil')+omore(c,M('ounit'));
    case 'ofan':return one+oblock('ofan',{noMiss:1})+omore(c,M('ofan'));
    case 'opad':return one+oopt('pad','What it sits on',[['concrete','Concrete pad'],['plastic','Plastic pad'],['stand','Raised stand'],['ground','On the ground']],o.pad,2)
      +(o.pad==='ground'?`<p class="owarn">With no pad, it sits in the dirt and the water.</p>`:oblock('opad',{noMiss:1,label:'How it\'s doing'}))
      +oopt('wind','Coastal windstorm area',[['0','No'],['1','Yes: tie it down']],o.wind)+(o.wind?oopt('tie','Tied down?',[['1','Tied down'],['0','Not tied down']],o.tie):'')
      +omore(c,M('opad')+(o.wind?' '+M('otie'):''),R('opad')+(o.wind?'; '+R('otie'):''));
    case 'oclear':return one+oopt('wall','How far it sits from the house',OUT_WALL.map(v=>[v,v+'"']),o.wall)+oopt('gut','Gutter over it',[['1','Yes'],['0','No gutter']],o.gut)
      +oblock('oclear',{noMiss:1,label:'How it\'s doing'})+omore(c,M('oclear'),R('oclear'));
    case 'odisc':return one+oblock('odisc')+(cstat('odisc')!=='missing'?oopt('disc','What kind',[['pull','Pull-out'],['fused','Fused'],['breaker','Breaker']],o.disc):'')+omore(c,M('odisc'),R('odisc'));
    case 'owhip':return one+oblock('owhip',{noMiss:1})+omore(c,M('owhip'));
    case 'osurge':return one+oopt('surge','At the disconnect',[['none','None'],['yes','Installed'],['spent','Light out: used up'],['rec','Recommend one']],o.surge,2)+surgeBtns()+costIn('surge')+omore(c,M('osurge'));
    case 'ohs':return one+oopt('hs','In the control box',[['none','None'],['yes','Installed'],['rec','Recommend one']],o.hs,3)+hsBtns()+ampRow()+costIn('hs')+omore(c,M('ohs'));
    case 'orcpt':return one+oblock('orcpt')+omore(c,M('orcpt'),R('orcpt'));
    case 'olins':return one+(cfgLoc()!=='vc'?oopt('run','How it runs',[['wall','Comes out of the wall'],['cover','Replaced: up the wall in a cover']],o.run):'')
      +oopt('cov','Its insulation is',[['foam','Bare foam'],['wrap','Painted or wrapped']],o.cov)+oblock('olins',{label:'The insulation',aria:'Line set insulation'})
      +(outRun()==='cover'?`<div class="osub">${oblock('olsup',{label:'Line set cover'})}</div>`:'')+omore(c,M('olins')+(outRun()==='cover'?' '+M('olsup'):''),R('olins'));
    case 'owall':return one+oblock('owall',{noMiss:1})+omore(c,M('owall')+` ${cfgLoc()==='vc'?'These go through the wall to the closet.':outRun()==='cover'?'These go up into the attic at the eave.':'They come out of the wall here and run up inside it to the attic.'}`);
    case 'ocaps':return one+oblock('ocaps')+omore(c,M('ocaps'),R('ocaps'));
    case 'ocap':return one+capIn()+oblock(c,{noMiss:1,label:'How it’s doing'})+omore(c,M(c));
    case 'ocon':case 'owir':return one+oblock(c,{noMiss:1})+omore(c,M(c));
    case 'ocomp':{const two=outComps().includes('osol');return one+(String(S.stages)==='v'?oopt('comp','What kind',[['scroll','Scroll'],['rotary','Rotary']],o.comp):'')+oblock('ocomp',{noMiss:1})
      +(two?`<div class="osub">${oblock('osol',{label:'Second-stage solenoid',aria:'Second-stage solenoid'})}</div>`:'')+omore(c,M('ocomp')+(two?' '+M('osol'):''))}
    case 'odry':return one+`<p class="note">${outDrierIn(S)?'Built into the unit, by the liquid valve.':'On the liquid line outside, by the unit.'}</p>`+oblock('odry')+omore(c,M('odry'));
    case 'olps':return one+oblock('olps',{label:'Low-pressure switch',aria:'Low-pressure switch'})+oblock('ohps',{label:'High-pressure switch',aria:'High-pressure switch'})+omore(c,M('olps')+' '+M('ohps'))}
  return ''}
function orw(c){const subs=ORW_SUBS[c]||c,open=buildSel==='out'&&subs.split(' ').includes(buildSub),st=orwStat(c),name=ORW_NAME[c];
  return `<div class="orw s-${st}${open?' open':''}" data-ogrp="${subs}"><button type="button" class="ortog" data-orow="${c}" aria-expanded="${open}" aria-controls="orb-${c}">`
    +`<span class="oico">${oSvg(ORW_IC[c])}</span><span class="ort"><span class="orname">${name}</span><span class="orsum">${esc(orwSum(c))}</span></span>${oSvg('<path d="M6 8l4 4 4-4"/>','ochev')}</button>`
    +`<div class="orb" id="orb-${c}"${open?'':' hidden'}>${orwBody(c)}${open?phBox('out',subs.split(' ').includes(buildSub)?buildSub:c):''}${subs.split(' ').map(s=>jpStrip('out',s)).join('')}</div></div>`}
// the unit itself: what it is (its kind, size, stages, nameplate and color), folded to one line until it's opened
function odetRow(){const hp=outHP(S),b=outBrand(S),bf=brandFinOf(b),bn=brandName(b),f0=outFin(S),fc=(FINISHES.find(x=>x[0]===f0)||FINISHES[0])[2],yr=S.uYearO||0,mdl=S.uModelO||'';
  const kind=hp?'heat pump':'air conditioner',name=b&&b!=='other'?`${bn} ${kind}`:kind.charAt(0).toUpperCase()+kind.slice(1),stg={1:'single-stage',2:'two-stage',v:'variable-speed'}[String(S.stages)]||'single-stage';
  const sum=[mdl,`${tonTxt(Number(S.tons)||3)} ton`,stg,yr?`${yr}`:'',finName(f0)].filter(Boolean).join(' · ');
  return `<div class="orw odet${_oDet?' open':''}" data-odetrow><button type="button" class="ortog" data-odet aria-expanded="${_oDet}" aria-controls="orb-odet">`
    +`<span class="oico osw${['charcoal','dblue'].includes(f0)?' dksw':''}" style="--sw:${fc}">${oSvg(ORW_IC.odet)}</span><span class="ort"><span class="orname">${esc(name)}</span><span class="orsum">${esc(sum.charAt(0).toUpperCase()+sum.slice(1))}</span></span>${oSvg('<path d="M6 8l4 4 4-4"/>','ochev')}</button>`
    +`<div class="orb" id="orb-odet"${_oDet?'':' hidden'}>`
    +`<span class="olab">What it is</span><div class="chips oopt" data-otype style="--n:2"><button type="button" data-v="ac" aria-pressed="${!hp}">Air conditioner</button><button type="button" data-v="hp" aria-pressed="${hp}">Heat pump</button></div>`
    +`<span class="olab">Size <i>· tons</i></span><div class="chips oopt" data-key="tons" style="--n:7">${[1.5,2,2.5,3,3.5,4,5].map(t=>`<button type="button" data-v="${t}" aria-label="${tonTxt(t)} ton">${tonTxt(t)}</button>`).join('')}</div>`
    +`<span class="olab">Compressor</span><div class="chips oopt" data-ostage style="--n:3">${[['1','Single-stage'],['2','Two-stage'],['v','Variable-speed']].map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${String(S.stages||'1')===v}">${t}</button>`).join('')}</div>`
    +`<span class="olab">Sides</span><div class="chips oopt" data-out="side" style="--n:2">${[['louver','Louvered panels'],['wire','Wire grille']].map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${outRec(S).side===v}">${t}</button>`).join('')}</div>`
    +ucard('O',{bare:1})
    +`<span class="olab">Cabinet color <i>· ${esc(finName(f0))}${bf?`, ${esc(bn)}'s color`:''}</i></span><div class="chips oswatch" data-ofin>${FINISHES.map(([v,t,c])=>`<button type="button" data-v="${v}" aria-pressed="${f0===v}" aria-label="${t}" title="${t}"><i style="background:${c}"></i></button>`).join('')}</div>`
    +(b&&b!=='other'&&f0!==(bf||'gray')?`<p class="note"><button type="button" class="dreset" data-obrandfin>Make ${finName(f0)} the ${esc(bn)} color</button> (its furnaces too)</p>`:'')
    +`</div></div>`}
function outPanel(){const multi=S.units&&S.units.length>1,iss=outComps().filter(c=>cstat(c)!=='ok');
  let h=`<h3>Outdoor unit${multi?' · '+esc(unitName(S.unitIx)):''}</h3>`;
  // what's marked, across the top: a tap opens it
  h+=`<div class="osum">${iss.length?iss.map(c=>{const k=c==='osurge'&&outRec().surge==='rec'||c==='ohs'&&outRec().hs==='rec'?'rec':cstat(c);return `<button type="button" class="osch k-${k}" data-orow="${c}">${oSvg(ORW_GLYPH[k==='rec'?'attn':k])}${esc(({otie:'Tie-downs',olsup:'Line set cover',olins:'Line insulation',olps:'Low-pressure switch',ohps:'High-pressure switch',osol:'Second-stage solenoid'})[c]||ORW_NAME[c]||COMP[c].n)}</button>`}).join(''):`<span class="osch k-ok">${oSvg(ORW_GLYPH.ok)}Nothing marked outside</span>`}</div>`;
  for(const [t,cs] of OSEC)h+=`<div class="osec">${t}</div>`+cs.map(c=>c==='odet'?odetRow():orw(c)).join('');
  return h+showBtn()}
