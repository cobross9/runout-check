/* ---- the section ---- */
function fcRender(){const el=$('fcList');if(!el)return;FC.sig=JSON.stringify([fcModels().map(x=>x.k),FC.scope,FC.q,FC.flash,LM.list.map(m=>m.id+m.status+(m.fpr||'')),FC.auto.length]);
  const ms=fcModels(),mans=fcManuals(),E=fcEntries(),show=E.filter(fcMatch);
  $('fcScope').hidden=!ms.length;$('fcScope').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===FC.scope)));
  $('fcFor').innerHTML=!ms.length?'No model on this job yet, so every manual is searched. Add the units on the Build screen, or type a model in Look up a model.'
    :FC.scope==='all'?'Every manual':'For '+ms.map(x=>`<b>${esc(x.v)}</b> <span>${x.w==='indoor'?'indoor':x.w==='outdoor'?'outdoor':'looked up'}</span>`).join(' · ');
  // the flash picker: only when a manual in play uses flash codes
  // (a count the manual prints as a number; a steady or rapid light is found by typing its words)
  const fl=[];E.forEach(e=>{if(!(e.fl>0))return;const v=String(e.fl);if(!fl.some(x=>x.v===v))fl.push({v,n:e.fl,t:v})});
  fl.sort((a,b)=>a.n-b.n);if(FC.flash&&!fl.some(x=>x.v===FC.flash))FC.flash='';
  $('fcFlash').hidden=!fl.length;$('fcFlashChips').innerHTML=fl.map(x=>`<button type="button" data-v="${esc(x.v)}" aria-pressed="${FC.flash===x.v}">${esc(x.t)}</button>`).join('');
  // the manuals in play, with what's needed to see their words
  // while a code is typed or a flash count picked, the matches sit right under the box (the manuals list is back when it is cleared)
  $('fcMans').hidden=!!(String(FC.q||'').trim()||FC.flash);
  $('fcMans').innerHTML=(FC.scope==='all'||!ms.length)?'':mans.map(o=>{const mine=E.flatMap(e=>[e,...(e.also||[])]).filter(e=>(o.man?e.man===o.man:e.lm===o.lm)),n=mine.length,t=o.man?o.man.t:o.lm.title;
    const devs=o.man&&o.man.ts?'Thermostat':[...new Set(mine.map(e=>FC_DEV[e.dev]))].join(', ');let act='';
    if(o.lm)act=`<span class="fcon">On this iPad</span>`;else{const i=fcLibIndex(o.man);
      act=(i>=0&&manLibCanSave(fcSrcOf(i))?`<button type="button" class="mlsave" data-mlsave="${i}">Save to this iPad</button>`:'')+(o.man.src?`<a class="fcopen" href="${esc(o.man.src)}" target="_blank" rel="noopener">Open on the site</a>`:'')}
    return `<div class="fcman"><span class="fcmt"><b>${esc(t)}</b><span class="fcmeta">${esc(devs)} · ${n} code${n===1?'':'s'}${o.man?'':' · auto-found'}${o.lm?'':' · add it to this iPad to see its words'}</span>${o.man&&o.man.via&&o.why&&!fcCovers((o.man.fam||[]).slice(0,o.man.fo||0),o.why.k,o.why.w==='look')?`<span class="fcmeta">For ${esc(o.why.v)}: ${esc(o.man.via)}</span>`:''}</span>${act}</div>`}).join('');
  const q=FC.q.trim();
  $('fcNote').textContent=!E.length?(ms.length&&FC.scope!=='all'?'No code tables in the manuals for these models. Try All manuals, or add the unit\'s manual from Files.':'No code tables yet.')
    :q||FC.flash?`${show.length} of ${E.length} code${E.length===1?'':'s'}`:`${E.length} code${E.length===1?'':'s'}. Type the code on the display to narrow them.`;
  const exact=e=>[e.code,...e.al].some(c=>fcKey(c)===fcKey(q));
  const list=q?show.slice().sort((a,b)=>exact(b)-exact(a)):show;
  if(FC.open&&!list.some(e=>e.key===FC.open))FC.open='';
  el.innerHTML=list.slice(0,200).map(e=>{const st=fcStatus(e),on=FC.open===e.key,w=FC.words[e.key],first=fcFirst(w,e),sev=fcSev(w);
    return `<div class="fcrow${on?' on':''}" data-k="${esc(e.key)}"><button type="button" class="fchead" aria-expanded="${on}"><span class="fccode">${esc(e.code)}</span>`
      +`<span class="fcmid"><span class="fcwhat">${first?esc(first):`<span class="fcdim">${esc(e.lm?'Reading…':(e.man?e.man.t:'')+' · page '+e.p)}</span>`}</span>`
      +`<span class="fcsub">${e.al.length?`<span>also ${e.al.map(esc).join(', ')}</span>`:''}<span>${fcDevName(e)}</span>${e.pur==='status'?'<span>Status</span>':''}${sev?`<span class="fcsev">${esc(sev)}</span>`:''}</span></span>`
      +`<span class="fcst ${st}">${{verified:'Verified',check:'Check',auto:'Auto-found',confirmed:'Confirmed'}[st]}</span></button>`
      +(on?`<div class="fcbody" id="fcBody"></div>`:'')+`</div>`}).join('')+(list.length>200?`<p class="note">Showing the first 200. Type more of the code.</p>`:'');
  const open=FC.open&&list.find(e=>e.key===FC.open);if(open)fcBody(open);
  fcFill(list.slice(0,40))}
// the first line of each code in view, from the copies here (a page is read once)
let _fcFill=0;async function fcFill(list){const my=++_fcFill;for(const e of list){if(my!==_fcFill)return;if(!e.lm||FC.words[e.key])continue;
  try{await fcWords(e)}catch(x){FC.words[e.key]={cells:[],same:false,err:1}}
  const row=document.querySelector(`.fcrow[data-k="${CSS.escape(e.key)}"]`);if(!row)continue;const w=FC.words[e.key],f=fcFirst(w,e),s=fcSev(w);
  row.querySelector('.fcwhat').textContent=f||'Open it to see the row';if(s&&!row.querySelector('.fcsev')){const x=document.createElement('span');x.className='fcsev';x.textContent=s;row.querySelector('.fcsub').appendChild(x)}}}
// an open code: the manual's words, the row cut from the page, and what to do with it
async function fcBody(e){const el=$('fcBody');if(!el)return;const title=e.man?e.man.t:e.lm.title;
  if(!e.lm){const i=fcLibIndex(e.man),can=i>=0&&manLibCanSave(fcSrcOf(i));
    el.innerHTML=`<p class="fcsrc">${esc(title)} · page ${e.p}${e.ap?` · its flowchart on page ${e.ap}`:''}</p><p class="note">That manual isn't on this iPad, so its words for ${esc(e.code)} can't show here. ${can?'Save it to this iPad, or open it on the site and go to page '+e.p+'.':'Open it on the site and go to page '+e.p+', or download it and add it from Files to see the words here.'}</p>`
      +`<div class="fcbtns">${can?`<button type="button" class="mlsave" data-mlsave="${i}">Save to this iPad</button>`:''}${e.man&&e.man.src?`<a class="fcopen msbtn" href="${esc(e.man.src)}" target="_blank" rel="noopener">Open on the site</a>`:''}</div>`;return}
  const blocks=[e,...(e.others||[])],alsoT=[...new Set((e.also||[]).map(x=>x.man?x.man.t:''))].filter(Boolean);
  el.innerHTML=(alsoT.length?`<p class="fcsrc">The same words for ${esc(e.code)} are in ${alsoT.map(esc).join('; ')}</p>`:'')+blocks.map((b,j)=>`<div class="fcblk" data-j="${j}"><p class="fcsrc">${j?'Also on page '+b.p:esc(title)+' · page '+b.p}${b.ap?` · its flowchart on page ${b.ap}`:''}</p><div class="fccells"><p class="note">Reading the manual…</p></div>`
    +`<div class="fcimgw"><canvas class="fcimg" aria-label="The row for ${esc(e.code)} on page ${b.p} of the manual"></canvas></div><p class="note fcstate"></p></div>`).join('')+`<div class="fcbtns"></div>`;
  for(let j=0;j<blocks.length;j++){const b=blocks[j],blk=el.querySelector(`.fcblk[data-j="${j}"]`);let w=null;try{w=await fcWords(b)}catch(x){}
    if($('fcBody')!==el||FC.open!==e.key)return;
    const cells=w?w.cells.filter(c=>c.t):[];
    blk.querySelector('.fccells').innerHTML=cells.length?cells.map(c=>{const h=fcFlow(c.h)||FC_ROLE[c.r]||'';return `<div class="fccell">${h?`<span class="fch">${esc(h)}</span>`:''}<p>${esc(fcFlow(c.t))}</p></div>`}).join('')
      :'<p class="note">No words could be read from this copy. The row below is the manual itself.</p>';
    const st=fcStatus(b),two=(b.y||[]).filter(x=>/^two:/.test(x)).map(x=>x.slice(4)),why=(b.y||[]).filter(x=>!/^two:/.test(x)).map(x=>FC_WHY[x]||FC_WHY.other);
    if(two.length)why.push('the manual gives this code another meaning on page '+two.join(', '));
    const say=b.a?(st==='confirmed'?'Confirmed by you against the row picture.':'Auto-found on this iPad'+(why.length?' ('+why.join('; ')+')':'')+'. Compare it with the row picture, then confirm it.')
      :w&&!w.same&&!w.scan?'This copy reads differently from the one that was checked (another edition?), so go by the row picture.'
      :st==='verified'?'Verified: the PDF\'s text and a picture of the page, read separately, agree word for word.'+(w&&w.scan?' The page is a scan, so its words here were read by the iPad: go by the row picture.':'')
      :st==='confirmed'?'Confirmed by you against the row picture.':'Not verified: '+(why.join('; ')||'the two readings differ')+'. Compare with the row picture.';
    blk.querySelector('.fcstate').textContent=say;
    if(j===0){const dev=e.dev;el.querySelector('.fcbtns').innerHTML=`<button type="button" class="msbtn" data-fcopen>Open page ${e.p}</button>`
      +(dev!=='u'?`<button type="button" class="cta fcadd" data-fcadd="${dev}">Add to findings</button>`:`<span class="fcpick"><span>Shown on</span>${['i','o','t'].map(d=>`<button type="button" class="msbtn" data-fcdev="${d}">${FC_DEV[d]}</button>`).join('')}</span>`)
      +(st==='auto'||st==='check'?`<button type="button" class="msbtn" data-fcok>Confirm</button>`:'')}
    try{await fcCrop(b,blk.querySelector('.fcimg'))}catch(x){blk.querySelector('.fcimgw').innerHTML='<p class="note">The row picture could not be drawn.</p>'}}}
async function fcCrop(e,cv){const b=e.a?e.a.b:fcBox(e.r.b);if(!b||!cv)return;const doc=await fcDoc(e.lm.id),page=await doc.getPage(e.p),v1=page.getViewport({scale:1});
  // which way the row's words run: a row printed sideways is turned so they read left to right
  let dd=0;try{if(!(e.lm&&(await lmPages(e.lm.id)).find(x=>x.p===e.p&&x.ocr))){const ps=await fcPieces(e.lm.id,e.p);
    dd=fcDir(ps.filter(a=>String(a[0]).trim()&&(a[1]+a[3])/2>=b[0]&&(a[1]+a[3])/2<=b[2]&&(a[2]+a[4])/2>=b[1]&&(a[2]+a[4])/2<=b[3]))}}catch(x){}
  const sw=dd===1||dd===2;
  // a little room around the row, never so much that a thin row (a status list's) takes in the rows beside it
  const pad=.006,px=sw?Math.min(pad,Math.max(.0004,(b[2]-b[0])*.08)):pad,py=sw?pad:Math.min(pad,Math.max(.0004,(b[3]-b[1])*.08));
  const x0=Math.max(0,b[0]-px),y0=Math.max(0,b[1]-py),x1=Math.min(1,b[2]+px),y1=Math.min(1,b[3]+py),along=sw?(y1-y0)*v1.height:(x1-x0)*v1.width;
  const cw=(cv.parentElement&&cv.parentElement.clientWidth)||600,dpr=Math.min(2,window.devicePixelRatio||1),sc=Math.min(5,Math.max(1,cw*dpr/along)),vp=page.getViewport({scale:sc});
  const W=Math.max(1,Math.round((x1-x0)*vp.width)),H=Math.max(1,Math.round((y1-y0)*vp.height)),W2=sw?H:W,H2=sw?W:H;
  const t=document.createElement('canvas');t.width=W;t.height=H;const g=t.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
  await page.render({canvasContext:g,viewport:vp,transform:[1,0,0,1,-x0*vp.width,-y0*vp.height]}).promise;page.cleanup();
  cv.width=W2;cv.height=H2;cv.style.width=Math.min(cw,W2/dpr)+'px';const g2=cv.getContext('2d');
  if(!dd)g2.drawImage(t,0,0);else{g2.translate(W2/2,H2/2);g2.rotate(dd===1?Math.PI/2:dd===2?-Math.PI/2:Math.PI);g2.drawImage(t,-W/2,-H/2)}}

