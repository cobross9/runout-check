/* (v151) the run capacitor's size and what it reads: each side with a size (HERM, and FAN on a dual one) and a reading, how far off it reads
   in percent, and whether that's past its tolerance. capSync puts Tests weak / Tests high among what's wrong (and Needs attention) when a
   reading is past it, and takes back only what it put there (cAuto) when the readings come back in or are cleared */
const capFmt=n=>String(Math.round(n*100)/100);
const capSize=o=>o.cH===''?'':capFmt(o.cH)+(o.cF!==''?' + '+capFmt(o.cF):'')+' µF';
const capPct=d=>(d<-0.049?'−':d>0.049?'+':'')+Math.abs(d).toFixed(1)+'%';
/* (v157) running: the µF worked out from the start wire's amps and the volts across the capacitor while it runs, µF = amps × 2652 ÷ volts
   (2652 = 10⁶ ÷ (2π × 60 Hz): the capacitor's reactance at 60 cycles), each side clamped on its own wire, HERM or FAN, never C (it carries
   both windings). The answer stands where a meter's reading would, so the same tolerance check marks it; and volts across it above its
   rating (a "not to exceed" rating) mark it Over its voltage rating */
const CAP_K=2652,capRun=(a,v)=>a!==''&&v!==''&&v>0?Math.round(CAP_K*a/v*10)/10:'';// to a tenth: the meters behind it aren't finer
function capEval(o){const tol=o.cTol,dual=o.cF!=='',run=o.cM===1,secs=[];
  const side=(k,nm,lbl,rated)=>({k,nm,lbl,rated,a:o['a'+k],v:o['v'+k],read:run?capRun(o['a'+k],o['v'+k]):o['r'+k]});
  secs.push(side('H',dual?'HERM':'',dual?'Compressor side':'The capacitor',o.cH));if(dual)secs.push(side('F','FAN','Fan side',o.cF));
  secs.forEach(x=>{if(x.read!==''&&x.rated!==''&&x.rated>0){x.d=(x.read-x.rated)/x.rated*100;x.out=Math.abs(x.d)>tol+1e-9}if(run&&x.v!==''&&x.v>o.cV)x.vOver=true});
  const t=secs.filter(x=>x.d!=null),bad=t.filter(x=>x.out).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)),volt=secs.filter(x=>x.vOver);
  return {o,tol,dual,run,secs,t,tested:t.length>0,out:bad.length>0,worst:bad[0]||null,low:bad.some(x=>x.d<0),high:bad.some(x=>x.d>0),volt,vmax:volt.length?Math.max(...volt.map(x=>x.v)):0}}
function capSync(){const ev=capEval(outRec()),o=ev.o,prev=o.cAuto?o.cAuto.split(','):[],base=String(o.q.ocap||'').split(',').filter(k=>k&&!prev.includes(k));
  const want=[...(ev.low?['weak']:[]),...(ev.high?['high']:[]),...(ev.volt.length?['volt']:[])],add=want.filter(k=>!base.includes(k)),q=[...base,...add],qq={...o.q};
  if(q.length)qq.ocap=q.join(',');else delete qq.ocap;S.bOut={...o,q:qq,cAuto:add.join(',')};
  const bs={...(S.bStat||{})};if(q.length)bs.ocap='attn';else if(prev.length&&bs.ocap==='attn'&&!noteOf('ocap'))delete bs.ocap;S.bStat=bs}
// what the customer reads: each side tested, how far off it is, and a bar with the allowed band and where the reading falls on it; running,
// that it was measured running, and the volts when they're over its rating
function capReadHTML(){const ev=capEval(outRec()),vo=ev.volt.length>0;if(!ev.tested&&!vo)return '';const sc=Math.max(15,Math.min(60,Math.max(ev.tol*2.5,...ev.t.map(x=>Math.abs(x.d)*1.2)))),pos=d=>(50+Math.max(-sc,Math.min(sc,d))/sc*50).toFixed(1);
  const rows=ev.t.map(x=>`<div class="crrow ${x.out?'out':'ok'}"><span class="crk">${esc(x.lbl)}${x.nm&&!SHOW?` <i>${x.nm}</i>`:''}</span><span class="crv">${capFmt(x.read)} µF <i>of ${capFmt(x.rated)}</i></span><span class="crp">${capPct(x.d)}</span>`
    +`<span class="crg" aria-hidden="true"><i class="band" style="left:${pos(-ev.tol)}%;right:${(100-pos(ev.tol)).toFixed(1)}%"></i><i class="zero"></i><i class="mk${Math.abs(x.d)>sc?' edge':''}" style="left:${pos(x.d)}%"></i></span>`
    +`<span class="crs">${x.out?`${Math.abs(x.d).toFixed(1)}% ${x.d<0?'low':'high'}: out of tolerance`:'Within tolerance'}</span></div>`).join('');
  const hd=ev.out?'Out of tolerance':vo?'Over its voltage':'Capacitor test',sub=(ev.tested?`Rated ${esc(capSize(ev.o))} · allowed ±${ev.tol}%`:`Rated ${ev.o.cV} volts`)+(ev.run?' · measured running':'');
  return `<div class="cread${ev.out||vo?' out':''}" role="group" aria-label="Capacitor test"><div class="crhd"><b>${hd}</b><span>${sub}</span></div>${rows}`
    +(ev.tested?`<p class="crnote">${ev.out?`A capacitor more than ${ev.tol}% off its rating can’t give the motors the push they were built for.`:`${ev.t.length>1?'Both sides test':'It tests'} within ${ev.tol}% of ${ev.t.length>1?'their':'its'} rating.`}</p>`:'')
    +(vo?`<p class="crnote crvolt">Running, it gets <b>${Math.round(ev.vmax)} volts</b>, more than the ${ev.o.cV} it’s rated for${ev.o.cV<440?': it needs one rated 440':''}.</p>`:'')+`</div>`}
// the walkthrough's words for it, when the readings are what's wrong (volt: when it's the volts across it)
function capSay(ev,volt){const lead='The capacitor, the part that gives the compressor and the fan their push to start, was ';
  if(volt)return ev.volt.length?`${lead}checked while your unit ran: it gets ${Math.round(ev.vmax)} volts, more than the ${ev.o.cV} it’s rated for.`:'';
  const p=ev.t.filter(x=>x.out).map(x=>`${ev.dual?(x.k==='H'?'the compressor side':'the fan side'):'it'} reads ${capFmt(x.read)} µF where it should read ${capFmt(x.rated)} µF, ${Math.abs(x.d).toFixed(1)}% ${x.d<0?'low':'high'}`);
  return p.length?`${lead}measured${ev.run?' while your unit ran':''}: ${p.join(', and ')}. It’s only allowed to be ${ev.tol}% off.`:''}
// the tech's: what each side reads (running, works out to) against its size, as he types; running, the sum it did and what to watch for
function capResHTML(ev){const o=ev.o;
  if(!ev.run){if(o.cH==='')return `<p class="note">Put in its size to see how far off it reads.</p>`;if(!ev.tested)return `<p class="note">Rated ${esc(capSize(o))} · ±${ev.tol}%. Put in what it reads.</p>`;
    return ev.t.map(x=>`<div class="cres ${x.out?'out':'ok'}"><b>${x.nm||'Reads'}</b><span>${capFmt(x.read)} of ${capFmt(x.rated)} µF</span><span class="crp">${capPct(x.d)}</span><span class="crs">${x.out?'Out of tolerance':'In tolerance'}</span></div>`).join('')
      +(ev.out?`<p class="note">${cstat('ocap')==='attn'?`Marked Needs attention (${[ev.low?'tests weak':'',ev.high?'tests high':''].filter(Boolean).join(', ')}): the customer sees it in red.`:'Out of tolerance, but marked Good: the customer still sees the readings in red.'}</p>`:'')}
  const has=ev.secs.filter(x=>x.read!=='');
  if(!has.length)return `<p class="note">With it running, clamp ${ev.dual?'the HERM wire alone and read the volts from C to HERM, then the FAN wire alone and C to FAN':'the wire on HERM alone and read the volts across the capacitor'}. Not the C wire: it carries both windings.</p>`;
  const row=x=>{const f=`${capFmt(x.a)} A × ${CAP_K} ÷ ${capFmt(x.v)} V`;return x.d!=null
    ?`<div class="cres ${x.out?'out':'ok'}"><b>${x.nm||'Running'}</b><span>${capFmt(x.read)} of ${capFmt(x.rated)} µF</span><span class="crp">${capPct(x.d)}</span><span class="crs">${x.out?'Out of tolerance':'In tolerance'}</span><i class="crf">${f}</i></div>`
    :`<div class="cres nosz"><b>${x.nm||'Running'}</b><span>${capFmt(x.read)} µF</span><i class="crf">${f}</i></div>`};
  const n=[];if(o.cH==='')n.push('Put in its size to see how far off that is.');
  has.forEach(x=>{const w=x.k==='F'?'FAN':ev.dual?'HERM':'start',who=x.nm||'It';
    if(x.vOver)n.push(`<b>${capFmt(x.v)} V across ${x.nm||'it'}</b> running is over its ${o.cV} V rating${o.cV<440?': it needs a 440 V capacitor':''}.`);
    if(x.out&&x.d>0)n.push(`${who} reads high. Running, that usually means the clamp caught more than the ${w} wire: clamp that wire alone.`);
    if(x.out&&Math.abs(x.d)<=10&&ev.tol<10)n.push(`${who} is only just past ±${ev.tol}%: amps and volts each carry a little meter error. Check it on the meter, power off, before you quote it.`);
    if(x.a!==''&&x.a>0&&x.a<2&&Math.abs(x.a*10-Math.round(x.a*10))<1e-6)n.push(`Read the ${w} wire to 0.01 A if your clamp can: at ${capFmt(x.a)} A, rounding to a tenth can be ±${Math.round(5/x.a)}% on its own.`)});
  const v=[ev.low?'tests weak':'',ev.high?'tests high':'',ev.volt.length?'over its voltage rating':''].filter(Boolean).join(', ');
  return has.map(row).join('')+n.map(t=>`<p class="note">${t}</p>`).join('')
    +(ev.out||ev.volt.length?`<p class="note">${cstat('ocap')==='attn'?`Marked Needs attention (${v}): the customer sees it in red.`:'Out of its rating, but marked Good: the customer still sees the numbers in red.'}</p>`:'')}
function capIn(){const o=outRec(),ev=capEval(o),fw=` data-capf${ev.dual?'':' hidden'}`,num=(k,ph,lbl,aria,ex='',u='µF',dl='')=>`<label class="cfld"${ex}><span${dl?` data-capdl="${dl}"`:''}>${lbl}</span><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-cap="${k}" value="${o[k]===''?'':capFmt(o[k])}" placeholder="${ph}" aria-label="${aria}"><em>${u}</em></label>`;
  return `<div class="capin" data-capin><span class="olab">Its size <i>· off its label</i></span><div class="cgrid">${num('cH','—','HERM','Its size: HERM, in microfarads')}${num('cF','—','FAN','Its size: FAN, in microfarads (blank for a single capacitor)')}</div>`
    +`<div class="cgrid2"><div class="chips oopt" data-capo="cTol" style="--n:3" role="group" aria-label="Tolerance">${CAP_TOL.map(v=>`<button type="button" data-v="${v}" aria-pressed="${o.cTol===v}">±${v}%</button>`).join('')}</div>`
    +`<div class="chips oopt" data-capo="cV" style="--n:2" role="group" aria-label="Voltage">${CAP_V.map(v=>`<button type="button" data-v="${v}" aria-pressed="${o.cV===v}">${v} V</button>`).join('')}</div></div>`
    +`<span class="olab">How you tested it</span><div class="chips oopt cmeth" data-capo="cM" style="--n:2" role="group" aria-label="How you tested it">${[[0,'Meter · power off'],[1,'Running · amps & volts']].map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${o.cM===v}">${t}</button>`).join('')}</div>`
    +(ev.run?`<span class="olab">Running <i>· amps on the start wire alone, volts across the capacitor</i></span><div class="cgrid">${num('aH','—',ev.dual?'HERM wire':'Start wire','Running: amps on the '+(ev.dual?'HERM':'start')+' wire','','A','HERM wire|Start wire')}${num('vH','—',ev.dual?'C – HERM':'Across it','Running: volts across the capacitor'+(ev.dual?', C to HERM':''),'','V','C – HERM|Across it')}${num('aF','—','FAN wire','Running: amps on the FAN wire',fw,'A')}${num('vF','—','C – FAN','Running: volts from C to FAN',fw,'V')}</div>`
      :`<span class="olab">What it reads <i>· your meter</i></span><div class="cgrid">${num('rH','—',ev.dual?'C – HERM':'Reads','What it reads'+(ev.dual?': C to HERM':'')+', in microfarads')}${num('rF','—','C – FAN','What it reads: C to FAN, in microfarads',fw)}</div>`)
    +`<div class="capres" data-capres aria-live="polite">${capResHTML(ev)}</div></div>`}
