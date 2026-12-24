// (v167) a decoded model's key figures, the numbers a job is sized by, set big with their unit and label small (the dark look; css
// shows them there and keeps them in the list in the light one, .kfig)
const EQ_FIG=['Capacity','Input','Cooling airflow'];
const eqFig=x=>EQ_FIG.includes(x[0])&&/^[\d½¼¾]/.test(String(x[1]));
function eqFigs(dec){const f=dec.filter(eqFig);return f.length?'<div class="figs">'+f.map(x=>{const m=String(x[1]).match(/^([\d.,½¼¾]+)\s*(.*)$/)||['',x[1],''];if(/^["'%°]$/.test(m[2])){m[1]+=m[2];m[2]=''}return `<div class="fig"><b>${m[1]}<small>${m[2]}</small></b><span>${x[0]}</span></div>`}).join('')+'</div>':''}
/* (v172) component specs for the model looked up, as the makers print them (js/specs.js, RC_SPECS): the capacitor, hard start,
   compressor, outdoor fan motor and blower motor of a Goodman / Amana model from its repair parts list (RP-...), for the exact model and
   revision the list names, and the compressor and motor ratings from Goodman's spec sheets (SS-...). Nothing is worked out and nothing
   is carried from one model to another: a revision with no list of its own says so and names the ones that are loaded, and a half-typed
   model lists the models it could be. Every line names the document it is from; where two documents differ, both show */
const SPX=()=>{const S=window.RC_SPECS;return S&&Array.isArray(S.P)&&Array.isArray(S.T)?S:null};
const SP_KIND=['Capacitor','Hard start','Compressor','Outdoor fan motor','Blower motor'],SP_ROW={c:2,f:3,b:4};
const SP_LIT='https://mobile.goodmanmfg.com/mobileapp/stellent/pdf/infoPdf/Lit/';
const spNz=s=>String(s).toUpperCase().replace(/[^A-Z0-9*]/g,''),spStem=m=>spNz(m).replace(/\*+$/,'');
// a spec sheet's model against what's typed: a * at its end stands for the letters it leaves off, one inside it for any one letter.
// 'x' the typed text names it (and may run on past it), 'p' the typed text is the start of it
function spFits(pat,q){const s=spStem(pat),n=Math.min(s.length,q.length);for(let i=0;i<n;i++)if(s[i]!=='*'&&s[i]!==q[i])return '';return q.length>=s.length?'x':'p'}
function spFind(q){const S=SPX(),R={parts:[],tabs:[],cand:[],near:[]};if(!S||q.length<5)return R;
  S.P.forEach((d,di)=>d[3].forEach((m,i)=>{const M=spNz(m);if(M===q)R.parts.push([di,i]);else if(M.startsWith(q))R.cand.push(m)}));
  const more=[];
  S.T.forEach((d,di)=>d[3].forEach((m,i)=>{const h=spFits(m,q);if(h==='x')R.tabs.push([di,i]);else if(h==='p')more.push(m)}));
  // more than one spec sheet model fits: the one that names the most of it (GR9S800403AU* over GR9S800403A*)
  if(R.tabs.length>1){const L=x=>spStem(S.T[x[0]][3][x[1]]).length,mx=Math.max(...R.tabs.map(L));R.tabs=R.tabs.filter(x=>L(x)===mx)}
  // a spec sheet model joins the models to pick from only where no parts list model already stands for it
  more.forEach(m=>{if(!R.cand.includes(m)&&!R.cand.some(c=>spFits(m,spNz(c))==='x'))R.cand.push(m)});
  R.cand.sort();
  // a whole model with no parts list of its own: the loaded ones that differ from it only in their last two characters
  if(!R.parts.length&&!R.cand.some(c=>!c.includes('*'))&&q.length>=10){const st=q.slice(0,-2);S.P.forEach(d=>d[3].forEach(m=>{const M=spNz(m);if(M.length===q.length&&M.startsWith(st))R.near.push(m)}));R.near.sort()}
  return R}
function spHTML(q){const S=SPX();if(!S)return '';const R=spFind(q),has=R.parts.length||R.tabs.length;
  if(!has&&!R.cand.length&&!R.near.length)return '';
  const chip=m=>`<button type="button" data-spq="${esc(spStem(m))}">${esc(m)}</button>`,pl=(n,a,b)=>n===1?a:b;
  let body='',head=`<code>${esc(q)}</code>`;
  if(has){const K=SP_KIND.map(()=>[]),src=[],want=new Set(),lists=[],seen={};
    R.parts.forEach(([di,i])=>{const d=S.P[di];head=`<code>${esc(d[3][i])}</code>`;lists.push(d[0]);
      // a part two lists give the same way shows once, with both lists named
      d[4].forEach(r=>{if(r[3]!==0&&!r[3].includes(i))return;const key=r.slice(0,3).join('|');if(seen[key])seen[key].docs.push(d[0]);else K[r[0]].push(seen[key]={r,docs:[d[0]]})});
      (d[5]==='o'?[2,3]:[4]).forEach(k=>want.add(k));
      src.push(`repair parts list <a href="${SP_LIT+encodeURIComponent(d[0])}.pdf" target="_blank" rel="noopener">${esc(d[0])}</a> (${esc(d[1])}${d[2]?', '+esc(d[2]):''}), for <code>${esc(d[3][i])}</code>`)});
    R.tabs.forEach(([di,i])=>{const d=S.T[di],by={};d[4].forEach(r=>{const k=SP_ROW[r[0][0]];(by[k]=by[k]||[]).push(esc(r[1])+': '+esc(r[2][i]))});
      Object.keys(by).forEach(k=>K[k].push(`<span class="spe">${by[k].join(' · ')}<small>${esc(d[0])}</small></span>`));
      src.push(`spec sheet <a href="${esc(d[2])}" target="_blank" rel="noopener">${esc(d[0])}</a>${d[1]?' ('+esc(d[1])+')':''}, for <code>${esc(d[3][i])}</code>`)});
    want.forEach(k=>{if(!K[k].length)K[k].push(`<span class="spe spnone">Not loaded for this model. Open ${esc(lists.join(' or '))} to read it.</span>`)});
    const ent=x=>typeof x==='string'?x:`<span class="spe">${esc(x.r[2])}<small><code>${esc(x.r[1])}</code> · ${esc(x.docs.join(' · '))}</small></span>`;
    body=`<div class="spk">${K.map((a,k)=>a.length?`<div class="spr"><b>${SP_KIND[k]}</b>${a.map(ent).join('')}</div>`:'').join('')}</div><p class="spsrc">As printed in ${src.join('; ')}.</p>`;
    const full=R.cand.filter(c=>!c.includes('*'));
    if(!R.parts.length&&full.length)body+=`<p class="spask">${pl(full.length,'A repair parts list is loaded for this model','Repair parts lists are loaded for these models')}. Tap ${pl(full.length,'it','the one on the nameplate')} for its parts:</p><div class="spch">${full.slice(0,24).map(chip).join('')}</div>`;
    else if(!R.parts.length&&R.near.length)body+=`<p class="spask">No repair parts list is loaded for <code>${esc(q)}</code>. ${pl(R.near.length,'One is','They are')} loaded for ${pl(R.near.length,'this model, which differs','these models, which differ')} from it only in the last two characters. A list's parts are for the model and revision it names:</p><div class="spch">${R.near.map(chip).join('')}</div>`}
  else if(R.cand.length){const N=24,n=R.cand.length;
    body=n>N?`<p class="spask">${n} models that start with <code>${esc(q)}</code> have component specs loaded. Keep typing the model number off the nameplate.</p>`
      :`<p class="spask">Component specs are loaded for ${pl(n,'this model','these models')}. Tap ${pl(n,'it','the one on the nameplate')}, or keep typing:</p><div class="spch">${R.cand.map(chip).join('')}</div>`;head=''}
  else body=`<p class="spask">No component specs are loaded for <code>${esc(q)}</code>. ${pl(R.near.length,'A repair parts list is','Repair parts lists are')} loaded for ${pl(R.near.length,'this model, which differs','these models, which differ')} from it only in the last two characters. A list's parts are for the model and revision it names:</p><div class="spch">${R.near.map(chip).join('')}</div>`;
  return `<div class="spec"><div class="ladh"><b>Component specs</b><span>${head}</span></div><div class="spb">${body}</div></div>`}
function renderEquip(){
  document.querySelector('.chips[data-key="brand"]').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===eqBrand)));
  $('brandNote').textContent=BRANDNOTE[eqBrand];
  const fams=EQ.filter(f=>f.b===eqBrand);
  const tiers=[...new Set(fams.map(f=>f.t))].sort((a,b)=>TIERORDER.indexOf(a)-TIERORDER.indexOf(b));
  const tiersKey=eqBrand;if($('tiers').dataset.key!==tiersKey){$('tiers').dataset.key=tiersKey;$('tiers').innerHTML=tiers.map(t=>{
    const rows=fams.filter(f=>f.t===t).sort((a,b)=>CATORDER.indexOf(a.c)-CATORDER.indexOf(b.c));
    return `<div class="tier"><h3>${t}<em>${rows.some(r=>r.v)?'some rows: verify':''}</em></h3>`+rows.map(r=>`<div class="cat"><b>${r.c}</b><span><code>${r.p.slice(0,4).join(' · ')}</code>${r.v?' <em style="color:var(--muted);font-size:11px">verify</em>':''}<br>${r.n}<br><span style="color:var(--muted)">${r.m}</span>${r.x?'<br><span style="color:var(--muted)">'+r.x+'</span>':''}</span></div>`).join('')+'</div>';
  }).join('')}
  // search
  const q=($('q').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  let hits=[];
  if(q.length>=2){
    // (v171) per family: the longest of its prefixes the typed text holds (full), else one the text is still on its way to (not full)
    hits=EQ.map(f=>{let full='',part='';for(const p of f.p){const pp=eqNz(p);if(q.startsWith(pp)){if(pp.length>eqNz(full).length)full=p}else if(!part&&pp.startsWith(q))part=p}
      const m=full||part;return m?{f,m,full:!!full,exact:!!full&&eqNz(full)===q,score:eqNz(m).length}:null}).filter(Boolean).sort((a,b)=>b.full-a.full||b.score-a.score);
  }
  const lennox=q.length>=6&&/^(ML|EL|SL)\d\d[KX][CPL]/.test(q)?decodeLennox(q):null;
  const other=!lennox?decodeOther(q):null;
  if(lennox)hits=hits.filter(h=>h.f.c!=='Furnace'&&h.f.c!=='Air handler');
  /* (v171) the unit on this job: the family typed exactly as one of its prefixes (four characters or more: the three-letter ones, ML1,
     are the start of other families' too), or the one left when no longer prefix can still come of what's typed. A shorter prefix that
     also fits is the less exact reading and goes; until it settles, the families it could be are listed, with no ladder */
  const sure=q.length>=4&&hits.find(h=>h.exact)||(hits.length&&hits.every(h=>h.full)?hits[0]:null);
  hits=(sure?[sure,...hits.filter(h=>h!==sure&&!h.full)]:hits).slice(0,6);
  const dec=lennox||other;
  const send=dec?decodeToState(dec):null;
  const lib=manLibFor(q),spec=spHTML(q);// (v172) component specs: under the unit on this job, above the ladder; on top when no family is settled
  $('hits').innerHTML=(dec?`<div class="hit"><h3><code>${$('q').value.toUpperCase()}</code> decoded</h3>${eqFigs(dec)}<div class="kv">${dec.map(x=>{const k=eqFig(x)?' class="kfig"':'';return `<b${k}>${x[0]}</b><span${k}>${x[1]}</span>`}).join('')}</div>${send&&send.label.length?`<button class="cta" id="sendDiag" style="margin:10px 0 0">Use on Diagnose: ${send.label.join(' · ')}</button>`:''}</div>`:'')+(sure?'':spec)+
    (hits.length?(sure?'':`<p class="note eqmore">${hits.length>1?'More than one family starts with that. Keep typing the model number to settle on one.':'That is the start of one family’s prefix. Keep typing the model number to confirm it.'}</p>`)+hits.map(h=>{const ms=manualsFor(h.m),f=h.f;const mans=ms.length?'<p style="margin-top:6px">'+ms.map(m=>`<button data-open="${m.docId}" style="font:inherit;font-weight:700;font-size:14px;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;text-align:left">📄 ${m.title}</button>`).join('<br>')+'</p>':'';
      if(h!==sure)return `<div class="hit hit2"><h3><code>${h.m}</code> · ${f.c} · ${EQ_BN[f.b]} ${f.t}${f.v?' <em class="vtag">verify</em>':''}</h3><p>${f.n}</p>${mans}</div>`;
      return `<div class="hit eqid"><h3><code>${h.m}</code> · ${f.c}${f.v?' <em class="vtag">verify</em>':''}</h3><p class="eqbr">${EQ_BF[f.b]}</p><div class="kv">${eqFacts(f,h.m).map(x=>`<b>${x[0]}</b><span>${x[1]}</span>`).join('')}</div>${mans}</div>`+spec+eqLadder(h)}).join(''):(q.length>=2?(manualsFor(q).length?'<div class="hit"><h3>Manuals</h3><p>'+manualsFor(q).map(m=>`<button data-open="${m.docId}" style="font:inherit;font-weight:700;font-size:14px;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;text-align:left">📄 ${m.title}</button>`).join('<br>')+'</p></div>':(lib.length||spec?'':'<p class="note">No family matches that prefix yet. Send the installer manual and it gets added.</p>')):''))+manLibHTML(lib);
  // (v169) fault codes: the codes printed in the manuals for this job's units (drawn only when what they depend on changed)
  try{fcRenderIf()}catch(e){}
  try{eqMsg()}catch(e){}// (v171) the Add to option sheet message: gone once its line is
}
function decodeToState(dec){
  const txt=dec.map(x=>x[0]+': '+x[1]).join(' | ');const o={},label=[];
  const rm=txt.match(/R-(410A|454B|32|22|407C)/);if(rm){o.refr=rm[1].replace(/[ABC]$/,'');label.push('R-'+rm[1])}
  if(/heat pump/i.test(txt)){o.sysType='hp';label.push('heat pump')}else if(/\b(AC|air conditioner)\b/i.test(txt)){o.sysType='ac';label.push('straight AC')}
  if(/variable|inverter|modulating/i.test(txt)&&!/furnace/i.test(txt)){o.stages='v';label.push('inverter')}else if(/two-stage|multi-speed/i.test(txt)&&!/furnace/i.test(txt)){o.stages='2';label.push('two-stage')}else if(/single-stage/i.test(txt)&&!/furnace/i.test(txt)){o.stages='1';label.push('single-stage')}
  const tm=txt.match(/(\d(?:\.5)?) ton\b/);if(tm){o.tons=Number(tm[1]);label.push(tm[1]+' ton')}
  const fm=txt.match(/Input: (\d+),000 BTU/);if(fm){o.gIn=Number(fm[1])*1000;label.push(fm[1]+'k furnace')}
  return {o,label};
}
function capTons(m){const c=m&&m[1];const map={18:1.5,24:2,30:2.5,36:3,42:3.5,48:4,60:5};return c&&map[Number(c)]?map[Number(c)]+' ton':null}
function decodeOther(q){
  let m;
  // Lennox furnace: SL P 99 UH 070 X V 36 B  /  ML 1 96 UH 070 X E 36 B  (tier, stages, AFUE, config, kBTU, [X], motor, blower tons, width)
  if((m=q.match(/^(ML|EL|SL)([12P])(80|93|95|96|97|99)(UH|DF|UC|DH|HO)(\d{3})[A-Z]?([EPV])(\d{2})([ABCD])?/))){
    const tier={ML:'Merit',EL:'Elite',SL:'Dave Lennox Signature'}[m[1]],st={1:'Single-stage',2:'Two-stage',P:'Precise Comfort modulating'}[m[2]];
    const cfg={UH:'Upflow / horizontal',DF:'Downflow',UC:'Upflow',DH:'Downflow / horizontal',HO:'Horizontal'}[m[4]],mot={E:'Power Saver constant-torque',P:'PSC',V:'Variable speed'}[m[6]];
    const width={A:'14½"',B:'17½"',C:'21"',D:'24½"'}[m[8]];
    return [['Brand','Lennox furnace'],['Tier',tier],['Heating',st+', '+m[3]+'% AFUE'],['Configuration',cfg],['Input',Number(m[5])+',000 BTU/hr'],['Blower',mot+(m[6]==='P'?' (airflow drops with static)':m[6]==='E'?' (airflow drops with static, gently)':' (holds CFM)')],['Cooling airflow',Number(m[7])/12+' ton blower'],['Cabinet',width||'—']];
  }
  // Lennox air handler: CBK45 UH V -036 -230  /  CBA27 UH E -036
  if((m=q.match(/^(CBK|CBA|CBX)(25|27|38|45|47|48|32|40)(UH|DF|UC|HO)?([EPV])?-?(018|024|030|036|042|048|060)?/))){
    const tier={25:'Merit (R-410A)',27:'Elite (R-410A)',38:'Signature (R-410A)',32:'Merit (R-410A)',40:'Elite (R-410A)',45:'Merit (R-454B)',47:'Elite (R-454B)',48:'Dave Lennox Signature (R-454B)'}[m[2]];
    const mot={E:'Power Saver constant-torque',P:'PSC',V:'Variable speed'}[m[4]]||'see motor letter after the config code';
    return [['Brand','Lennox air handler'],['Series',m[1]+m[2]+' · '+tier],['Configuration',{UH:'Upflow / horizontal',DF:'Downflow',UC:'Upflow',HO:'Horizontal'}[m[3]]||'—'],['Blower',mot],['Capacity',capTons([null,m[5]&&String(Number(m[5]))])||'—']];
  }
  if((m=q.match(/^(24|25|26|27)([A-Z]{3})(\d)\d?(?:[A-Z]?)(18|24|30|36|42|48|60)/))){
    const type={24:'AC, R-410A',25:'Heat pump, R-410A',26:'AC, R-454B',27:'Heat pump, R-454B'}[m[1]];
    const ser=m[2],d=m[3];
    const tier=/VNA/.test(ser)?'Infinity variable-speed':/ANB|ACB|TPA|TPB|HNB|HCB/.test(ser)?'Performance two-stage':/SCA|SPA|HPA|HCA|ACC|HCC|ABB|HBB/.test(ser)?(/SPA|HPA/.test(ser)?'Performance single-stage':'Comfort / base single-stage'):'Carrier/Bryant series '+ser;
    const stages=/VNA/.test(ser)?'Variable (inverter, communicating)':/ANB|ACB|TPA|TPB|HNB|HCB/.test(ser)||d==='7'?'TWO-STAGE: needs Y2 and the compressor solenoid plugged in, or it runs at ~67% forever':'Single-stage';
    return [['Brand','Carrier / Bryant'],['Type',type],['Series',ser+d+' · '+tier],['Compressor',stages],['Capacity',capTons(m.slice(3,5))||'—']];
  }
  if((m=q.match(/^([45])(TT|TW)([RXAV])(\d)(0?(18|24|30|36|42|48|60))/))){
    const ref=m[1]==='5'?'R-454B':'R-410A',type=m[2]==='TT'?'AC':'Heat pump',cab={R:'standard',X:'WeatherGuard top',A:'3-phase',V:'TruComfort variable-speed'}[m[3]],d=m[4];
    const stg=m[3]==='V'?'Variable (inverter, communicating only)':d==='7'?'Multi-speed':'Single-stage';
    const tier=m[3]==='V'?'Premier':d>='5'?'Priority':'Choice';
    return [['Brand','Trane / American Standard'],['Type',type+', '+ref],['Cabinet',cab],['Tier',tier],['Compressor',stg],['Capacity',capTons([null,m[6]])||'—']];
  }
  if((m=q.match(/^(GSX|GSZ|GLXS|GLZS|GLXT|GLZT|GXV|GZV|DX|DZ)([0-9A-Z]{1,3}?)(?:B|BN|BA|C|M|S|N)?(18|24|30|36|42|48|60|036|024|030|042|048|060|018)/))){
    const pre=m[1],type=/Z|GZV|DZ/.test(pre)?'Heat pump':'AC';
    const stg=/GXV|GZV/.test(pre)?'Variable (inverter, ComfortNet only)':/GLXT|GLZT/.test(pre)?'TWO-STAGE: needs Y2 or ComfortBridge, else low stage':'Single-stage';
    const ref=/^GL|^GXV|^GZV/.test(pre)?'R-32':'R-410A';
    return [['Brand','Goodman / Amana / Daikin'],['Type',type+', '+ref],['Series',pre+m[2]],['Compressor',stg],['Capacity',capTons([null,String(Number(m[3]))])||'—']];
  }
  return null;
}
function decodeLennox(q){
  const tier={ML:'Merit',EL:'Elite',SL:'Dave Lennox Signature'}[q.slice(0,2)];
  const seer=q.slice(2,4),ref={K:'R-454B',X:'R-410A'}[q[4]],type={C:'Air conditioner',P:'Heat pump',L:'Cold-climate heat pump'}[q[5]];
  const st={1:'Single-stage',2:'Two-stage',V:'Variable capacity'}[q[6]]||'—';
  const cap=q.match(/0(18|24|30|36|42|48|60)/);const tons=cap?(Number(cap[1])/12)+' ton':'—';
  return [['Tier',tier],['SEER2',seer],['Refrigerant',ref],['Type',type],['Stages',st],['Capacity',tons]];
}

