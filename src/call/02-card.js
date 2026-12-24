/* ---- in: the Paste button, the long-press box, a picture or text ---- */
const CALL_NONE='Nothing to paste. Take the screenshot, tap Copy, then come back and tap Paste.';
async function callPasteBtn(){if(CV.busy)return;CV.err='';CV.msg='';
  const C=navigator.clipboard;if(!C||typeof C.read!=='function'){if(C&&typeof C.readText==='function'){try{const t=await C.readText();if(t&&t.trim()){callText(t);return}}catch(e){}}
    CV.err='This browser can’t read the clipboard from the button. Long-press the box beside it and choose Paste.';callPaint();return}
  let items;try{items=await C.read()}catch(e){CV.err=e&&e.name==='NotAllowedError'?'Paste was cancelled, or this browser isn’t allowed to read the clipboard. Tap Paste, then the Paste bubble. Or long-press the box beside it and choose Paste.':e&&e.name==='DataError'?CALL_NONE:'The clipboard couldn’t be read. Long-press the box beside the button and choose Paste.';callPaint();return}
  try{for(const it of items||[]){const t=(it.types||[]).find(x=>/^image\//.test(x));if(t){callPic(await it.getType(t));return}}
    for(const it of items||[]){if((it.types||[]).includes('text/plain')){const t=await (await it.getType('text/plain')).text();if(t&&t.trim()){callText(t);return}}}}catch(e){}
  CV.err=CALL_NONE;callPaint()}
function callFromData(dt){if(!dt)return false;let f=null;try{f=[...(dt.files||[])].find(x=>/^image\//.test(x.type))||null;
    if(!f)for(const it of dt.items||[])if(it.kind==='file'&&/^image\//.test(it.type)){f=it.getAsFile();if(f)break}}catch(e){f=null}
  if(f){callPic(f);return true}const t=dt.getData?dt.getData('text/plain'):'';if(t&&t.trim()){callText(t);return true}return false}
function callText(t){CV.kind='text';const raw=String(t).split(/\r?\n/).map((s,i)=>({t:s,x0:0,x1:Math.max(10,s.length*8),y0:i*24,y1:i*24+16})).slice(0,400);callTake(raw,0)}
async function callPic(blob){if(CV.busy)return;if(!window.RCLabel||typeof RCLabel.lines!=='function'){CV.err='The reader isn’t here on this copy of the app. Type the fields.';callPaint();return}
  CV.kind='pic';CV.busy=true;CV.err='';CV.msg='';CV.ab=new AbortController();callPaint();let r=null;
  try{r=await RCLabel.lines(blob,{signal:CV.ab.signal})}
  catch(e){r=null;if(e&&e.code==='cancelled')CV.msg='Reading stopped. Nothing changed.';else CV.err=e&&e.code==='photo'?'That picture couldn’t be opened. Paste another, or type the fields.':'The reader couldn’t read that picture. Type the fields, or try again.'}
  finally{blob=null;CV.busy=false;CV.ab=null;try{if(!(LB&&LB.mode))RCLabel.stop()}catch(e){}}// the picture is gone, and the reader let go
  if(r)callTake(r.lines,r.ms);else callPaint()}
/* ---- out: Use, Clear and typing on the card. The job name follows the street while it's empty or still the street the card gave it ---- */
const callStreet=a=>jobNameClean(String(a||'').split(',')[0]);
function callCommit(vals,label){const patch={};CALL_K.forEach(k=>{if(k in vals)patch[k]=callClean(vals[k],k)});
  const a0=String(AppCore.houseGet('callA')||''),jn=AppCore.jobName(),s0=callStreet(a0);let jset=null;
  if('callA' in patch){const s1=callStreet(patch.callA);if(s1!==s0&&(!jn||jn===s0)){patch.jobName=s1;jset=s1}}
  const ch=AppCore.houseSet(label||'Call card',patch);if(ch){tick();render()}return {ch,jset}}
function callUse(){if(!CV.f)return;callLearn();const vals={};CALL_K.forEach(k=>{vals[k]=CV.f[k].v});const r=callCommit(vals);
  CV.st=false;CV.f=null;CV.L=[];CV.err='';CV.msg=r.ch?'Filled in.'+(r.jset!=null?(r.jset?` Job name: ${r.jset}.`:' Job name cleared.'):''):'Nothing changed.';callPaint()}
function callCancel(){CV.st=false;CV.f=null;CV.L=[];CV.err='';CV.msg='';callPaint()}
/* ---- the panel ---- */
function callOpen(){const v=$('callView');if(!v)return;if(v.hidden){CV.back=document.activeElement;v.hidden=false}CV.open=true;CV.msg='';CV.err='';callPaint();
  const b=v.querySelector('[data-cv="paste"]');if(b)try{b.focus({preventScroll:true})}catch(e){}}
function callClose(){if(CV.ab)try{CV.ab.abort()}catch(e){}CV.open=false;CV.st=false;CV.f=null;CV.L=[];CV.err='';CV.msg='';const v=$('callView');v.hidden=true;v.innerHTML='';const b=CV.back;CV.back=null;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
const CALL_HOW={guess:'',kept:'not on this screenshot: kept',none:'not found: tap a line, or type',same:'no change',pick:'your pick',typed:'typed',card:'on the card',offer:'kept what’s on the card'};
function callFieldHTML(k){const f=CV.f[k],sel=CV.sel===k,how=f.how==='guess'?callDesc(f.rule):CALL_HOW[f.how]||'';
  return `<div class="cvf${sel?' sel':''}" data-cvsel="${k}"><label for="cvi-${k}"><span>${CALL_FN[k]}</span><em>${esc(how)}</em></label>`
    +`<input id="cvi-${k}" data-cvin="${k}" type="text" value="${esc(f.v)}" maxlength="${CALL_MAX[k]}" autocomplete="off" autocapitalize="${k==='callR'?'sentences':'words'}" enterkeyhint="done" placeholder="tap a line, or type">`
    +(f.alt?`<p class="cvalt">New on this screenshot: <b>${esc(f.alt.v)}</b> <button type="button" data-cvalt="${k}">Use this</button></p>`:'')+`</div>`}
function callLinesHTML(){const tag={};CALL_K.forEach(k=>{const f=CV.f[k];if(f&&Array.isArray(f.src))f.src.forEach(i=>{if(!tag[i])tag[i]=k})});const TN={callN:'Name',callA:'Address',callR:'Reason'};
  return `<div class="cvlines" role="list">${CV.L.map(q=>{const k=tag[q.i];return `<button type="button" role="listitem" class="cvl${k?' k-'+k:q.an?' dim':''}" data-cvl="${q.i}">${k?`<span class="cvk">${TN[k]}</span>`:''}<span class="cvt">${esc(q.t)}</span></button>`}).join('')}</div>`}
function callPaint(){const v=$('callView');if(!v||v.hidden)return;const say=CV.err?`<p class="jobmsg bad" role="alert">${esc(CV.err)}</p>`:CV.msg?`<p class="jobmsg" role="status">${esc(CV.msg)}</p>`:'';
  const pasteRow=`<div class="cvpaste"><button type="button" class="cta" data-cv="paste"${CV.busy?' disabled':''}>Paste</button><div class="cvbox" contenteditable="true" inputmode="none" role="textbox" aria-label="Paste box: long-press here and choose Paste" data-cvbox></div></div>`;
  let b='';
  if(CV.busy)b=`<p class="cvread" role="status">Reading…</p><div class="jobrow"><button type="button" class="cta jobsec" data-cv="stop">Stop reading</button></div>`;
  else if(CV.st){b=`<p class="cvhint">${CV.scr?'':'<b>This doesn’t look like the ServiceTitan Job screen, so nothing was guessed.</b> '}Tap a field, then tap a line to use it there. Tap more lines to add them. Or type in the field. Nothing is filled in until you tap Use.</p>`
      +say+`<div class="cvgrid"><div class="cvflds">${CALL_K.map(callFieldHTML).join('')}<div class="jobrow"><button type="button" class="cta" data-cv="use">Use</button><button type="button" class="cta jobsec" data-cv="cancel">Cancel</button></div>`
      +`<p class="note">Use fills the card${AppCore.jobName()?'':' and the job name (the street)'}. The ${CV.kind==='pic'?'picture is already gone':'text isn’t kept'}.${CV.kind==='pic'&&CV.ms?` Read in ${(CV.ms/1000).toFixed(1)} s.`:''}</p>`
      +`<p class="cvagain">Another screenshot for this call? Copy it, then paste again.</p>${pasteRow}</div>`
      +`<div><h3 class="cvlh">Lines read</h3>${callLinesHTML()}</div></div>`}
  else{const val=k=>String(AppCore.houseGet(k)||''),any=CALL_K.some(k=>val(k));
    b=`<p class="cvhint">Screenshot the call in ServiceTitan, tap Copy, then tap Paste here. On the iPad, tap the Paste bubble that shows. Or long-press the box beside the button and choose Paste. You can also type.</p>`+pasteRow+say
      +CALL_K.map(k=>`<label class="cvc" for="cvc-${k}"><span>${CALL_FN[k]}</span><input id="cvc-${k}" data-cvc="${k}" type="text" value="${esc(val(k))}" maxlength="${CALL_MAX[k]}" autocomplete="off" autocapitalize="${k==='callR'?'sentences':'words'}" enterkeyhint="done"></label>`).join('')
      +`<p class="note">Kept with this house and cleared when a new house starts. Goes with Send. The customer sees the name and address small on the option sheet.${AppCore.jobName()?` Job name: ${esc(AppCore.jobName())}.`:''}</p>`
      +(any?`<div class="jobrow"><button type="button" class="cta jobsec" data-cv="clear">Clear the card</button></div>`:'')}
  v.innerHTML=`<div class="phmhd"><h2>Call</h2><button type="button" data-cv="close" aria-label="Close">✕</button></div><div class="phmb">${b}</div>`;
  v.classList.toggle('wide',!!CV.st)}
function callPick(i){const k=CV.sel,f=CV.f&&CV.f[k],q=CV.L[i];if(!f||!q)return;let src=CV.fresh===k&&Array.isArray(f.src)?f.src.slice():[];
  if(CV.fresh===k&&src.includes(i))src=src.filter(x=>x!==i);else if(CV.fresh===k)src.push(i);else src=[i];
  CV.fresh=k;src.sort((a,b)=>a-b);f.src=src;f.alt=null;f.rule='';f.v=src.length?callTidyVal(k,src.map(j=>callLineVal(CV.L[j]))):'';f.how=src.length?'pick':'none';callPaint()}
if($('callView')){const V=$('callView');
  V.addEventListener('click',e=>{const t=e.target;let b;
    if(b=t.closest('[data-cv]')){if(b.disabled)return;const a=b.dataset.cv;
      if(a==='paste')callPasteBtn();else if(a==='close')callClose();else if(a==='use')callUse();else if(a==='cancel')callCancel();else if(a==='stop'){if(CV.ab)CV.ab.abort()}
      else if(a==='clear'){const r=callCommit({callN:'',callA:'',callR:''},'Clear the call card');CV.msg=r.ch?'Cleared. Undo brings it back.':'';CV.err='';callPaint()}return}
    if(b=t.closest('[data-cvalt]')){const f=CV.f&&CV.f[b.dataset.cvalt];if(f&&f.alt){Object.assign(f,{v:f.alt.v,src:f.alt.src,rule:f.alt.rule,how:'guess',alt:null});callPaint()}return}
    if(b=t.closest('[data-cvl]')){callPick(+b.dataset.cvl);return}
    if(b=t.closest('[data-cvsel]')){const k=b.dataset.cvsel;if(CV.sel!==k){CV.sel=k;CV.fresh='';V.querySelectorAll('.cvf').forEach(x=>x.classList.toggle('sel',x.dataset.cvsel===k))}}});
  V.addEventListener('focusin',e=>{const k=e.target.dataset&&e.target.dataset.cvin;if(k&&CV.sel!==k){CV.sel=k;CV.fresh='';V.querySelectorAll('.cvf').forEach(x=>x.classList.toggle('sel',x.dataset.cvsel===k))}});
  V.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.cvin;if(k&&CV.f&&CV.f[k]){const f=CV.f[k];f.v=t.value;f.src=null;f.rule='';f.how='typed';f.alt=null;CV.fresh='';return}
    if(t.matches&&t.matches('[data-cvbox]')){const img=t.querySelector('img');const s=img?img.getAttribute('src')||'':'',tx=img?'':t.innerText;t.innerHTML='';
      if(s&&/^(blob:|data:image\/)/.test(s))fetch(s).then(r=>r.blob()).then(callPic).catch(()=>{CV.err='That picture couldn’t be opened. Paste another, or type the fields.';callPaint()});else if(tx&&tx.trim())callText(tx)}});
  V.addEventListener('paste',e=>{const t=e.target;if(!(t.closest&&t.closest('[data-cvbox]')))return;e.preventDefault();if(CV.busy)return;CV.err='';CV.msg='';if(!callFromData(e.clipboardData)){CV.err=CALL_NONE;callPaint()}});
  V.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.cvc;if(!k||CV.st)return;const r=callCommit({[k]:t.value});
    if(r.ch){CV.err='';CV.msg=r.jset!=null?(r.jset?`Job name: ${r.jset}.`:'Job name cleared.'):'';callPaint()}});
  V.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('input[data-cvc],input[data-cvin]')){e.preventDefault();e.target.blur()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!V.hidden){e.preventDefault();e.stopImmediatePropagation();callClose()}},true);
  document.querySelectorAll('[data-callr]').forEach(b=>b.addEventListener('click',callOpen));
}
/* an undo or a redo while the card is open: drawn again (unless he's typing in it). Hooked up once AppCore is there */
function callOnHistory(){if(CV.open&&!CV.st&&!CV.busy){const a=document.activeElement;if(!(a&&a.dataset&&a.dataset.cvc))callPaint()}}
if(window.__rc)window.__rc.call={CV,prep:callPrep,guess:callGuess,take:callTake,text:callText,pic:callPic,rules:callRules,open:callOpen,use:callUse,paste:callFromData};// for the checks
