/* ---- (v173) reading a label from a photo, on the device. The tech takes or picks a photo and drags a box around the label; the reader
   (js/label.js, with the Tesseract in vendor/) straightens the crop, raises its contrast and reads it right here: free, offline, nothing
   sent anywhere. The read fills nothing in: what it found shows beside the cropped photo, and the tech taps Use, or Fix first. After
   that applyLabel does what it always did: the right card, the decode, the year, the amps.
   (v176) Two ways in, one flow. Read the label on a unit's card: that card was tapped. The Scan button, on every screen (the end of the
   rail on an iPad, of the tab bar on a phone): no card was tapped, so the model says which card the label goes on, and when it doesn't
   the result screen asks, with Use off until the tech picks. After Use the tech is back where they were, with one line saying what was
   filled in and on which card, and Scan the other unit while that card has no model. The box stays: measured on the test photos, a
   photo read whole scores clearly worse than one read inside a box drawn around the label ---- */
function lblOn(){return !!(window.RCLabel&&RCLabel.ready)}
const lblCard=(w,k)=>w==='O'?'the outside unit’s card':w==='C'?'the coil’s card':k==='furnace'?'the furnace’s card':k==='ah'?'the air handler’s card':'the inside unit’s card';
const lblTxt=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9\-\/ ]/g,'').trim().slice(0,32);
/* (v174) a model as shown, cut after its first n letters and digits: what was checked, and the rest (a dash between the two stays with the first) */
const lblCut=(t,n)=>{t=String(t||'');let i=0,c=0;for(;i<t.length&&c<n;i++)if(/[A-Z0-9]/.test(t[i]))c++;while(i<t.length&&!/[A-Z0-9]/.test(t[i]))i++;return [t.slice(0,i),t.slice(i)]};
/* ---- (v192) a near-miss (js/label.js rep.near): what was read on a model line or a serial line where nothing passed the checks. It
   shows underlined, as not checked, and counts as nothing (no type, brand, size, year or breakdown, and Use stays off) until the tech
   taps it to say it's right as read (LB.ok) or changes it under Fix: then the app takes only what the confirmed text itself supports.
   A suggestion (Did you mean) or another reading goes in the box only on the tech's tap ---- */
const lbNear=k=>LB.rep&&!LB.rep[k]&&LB.rep.near&&LB.rep.near[k]||null;
const lbPend=k=>{const n=lbNear(k);return !!n&&!(LB.ok&&LB.ok[k])&&!!LB.v&&lblTxt(LB.v[k])===lblTxt(n.v)};
const lbF=(rep,k)=>rep?rep[k]||(rep.near&&(k==='model'||k==='serial')?rep.near[k]:null)||null:null;
/* the suggestions under a value: a near-miss's, or (a model that passed as one the app doesn't know) the reader's for it */
const lbSugs=k=>{const n=lbNear(k),rep=LB.rep;return n?n.sug||[]:k==='model'&&rep&&rep.model&&!rep.model.known?rep.model.sug||[]:[]};
/* a suggestion as shown: the changed characters marked, the part the app doesn't check underlined */
function lbSugHTML(g){let j=0,o='';const ch=new Set(g.ch||[]);for(const c of String(g.v)){if(/[A-Z0-9]/.test(c)){const t=esc(c),m=ch.has(j)?`<mark class="lbvch">${t}</mark>`:t;o+=j>=g.chk?`<u class="lbvun">${m}</u>`:m;j++}else o+=esc(c)}return o}
function lbSugWhy(k,g){const a=lblCut(g.v,g.chk)[0].replace(/[\s\-\/]+$/,''),rest=g.chk<String(g.v).replace(/[^A-Z0-9]/g,'').length,n=g.n===1?'1 look-alike character':g.n+' look-alike characters';
  if(k==='serial')return `${n} changed (marked). It then fits the date code of the brand this plate shows.`;
  return `${n} changed (marked). `+(g.how==='exact'?'Checked: the whole model, against the app’s component specs.':g.how==='prefix'?`Checked: only <b>${esc(a)}</b>, a Brand families prefix${g.txt?' ('+esc(g.txt)+')':''}.`:`Checked: <b>${esc(a)}</b>, by the app’s pattern${g.txt?' ('+esc(g.txt)+')':''}.`)+(rest?' The rest, underlined, stays as read: compare it with the plate.':'')}
/* under a value: Right as read (a near-miss not yet confirmed), Did you mean (a near-miss, or a model passed as not known), Other readings (any value read more than one way) */
function lbAltHTML(k){const rep=LB.rep,f=lbF(rep,k);if(!f)return '';const n=lbNear(k),cur=lblTxt(LB.v[k]),pend=lbPend(k);let h='';
  if(pend&&!LB.fix)h+=`<button type="button" class="lbvok" data-lbv="ok:${k}">It’s right as read</button>`;
  const sg=lbSugs(k);if(sg.length)h+=`<div class="lbvdym"><p class="lbvdq">Did you mean${sg.length>1?' one of these':''}?</p>`+sg.map((g,i)=>`<button type="button" class="lbvsug" data-lbv="sug:${k}:${i}" aria-pressed="${cur===lblTxt(g.v)}"><b class="lbvv">${lbSugHTML(g)}</b><span class="lbvwhy">${lbSugWhy(k,g)}</span></button>`).join('')+'</div>';
  const al=f.alts||[];if(al.length)h+=`<div class="lbvalt"><span>Other readings</span>`+al.map((g,i)=>`<button type="button" data-lbv="alt:${k}:${i}" aria-pressed="${cur===lblTxt(g.v)}">${esc(g.v)}</button>`).join('')+'</div>';
  return h}
/* a tap: Right as read, a suggestion, another reading. A suggestion or a reading goes in the box, under Fix, for Use or Save lesson */
function lbAltTap(a){const [w,k,i]=a.split(':'),f=lbF(LB.rep,k);if(!f||!LB.v)return;
  if(w==='ok'){if(!lbNear(k))return;LB.ok=Object.assign({},LB.ok,{[k]:true})}
  else{const g=(w==='sug'?lbSugs(k):f.alts)||[],x=g[+i];if(!x)return;LB.v[k]=x.v;LB.fix=true}
  lblPaint()}
const LBU={ac:'condenser',hp:'heat pump',furnace:'furnace',ah:'air handler',coil:'coil'},LBA={ac:'an air conditioner',hp:'a heat pump',furnace:'a furnace',ah:'an air handler',coil:'a coil'};
