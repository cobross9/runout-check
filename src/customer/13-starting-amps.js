/* ---- (v161) from the user: "as I'm explaining to the customer I can show them a picture of their nameplate, a picture of the recorded inrush
   amps, and a small animation of the before and after", the bad that can come of not having a hard start kit and the good of having one.
   Starting amps (#ampView, AMV) is that screen, over everything (‹ Back or Escape closes it; a photo tapped opens over it): ① their
   nameplate's photo with its LRA (locked-rotor amps: what the compressor pulls the instant it's switched on, before it's turning) and RLA;
   ② the meter's photo with the starting (inrush) amps he read, against that LRA; ③ the same start both ways side by side, each a chart of
   the compressor's amps against the nameplate's LRA drawn in as it happens (the meter's reading marked a tenth of a second in, what an
   inrush reading averages over, on the side that's theirs today), the lights in the house, the compressor, the heat in its windings and
   the time it spends at high amps, and under each what it means and what it costs. Kept to what a kit really does (HVAC School;
   Nu-Calgon): it doesn't lower the jolt (its peak can even run a little higher), it gets the compressor turning in a fraction of the time,
   so less time at locked-rotor amps, a shorter dip in the lights, and a start where it would stall and trip off on its overload. Without
   the numbers typed in (the hard start kit's row, or Diagnose) or read off the label, it uses its size's and says so. Tech mode can add
   each photo right on its tile. Reduced motion: drawn at its end, still. The loop stops after a few times round (↻ plays it again) ---- */
const AMS={lead:0.35,win:3,x0:-0.25,hold:2.4,loops:6};
// each way: P, how long it sits at its peak, locked; D, how long it takes to come down to running; pk, the peak against the nameplate's LRA
const AMK={without:{P:1.5,D:0.35,pk:1,wob:1},with:{P:0.15,D:0.3,pk:1.1,wob:0}};
let AMV=null;
function amIcon(k){return {bolt:'<svg class="sdi" viewBox="0 0 20 20" aria-hidden="true"><path d="M11.6 2.4 4.6 11.3h4.7l-1.4 6.3 7.3-9.1H10.4z"/></svg>',
  x:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.4" fill="currentColor" opacity=".15"/><path d="M7.1 7.1l5.8 5.8M12.9 7.1l-5.8 5.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  ok:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.4" fill="currentColor" opacity=".15"/><path d="M6.1 10.3l2.7 2.7 5.1-5.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}[k]||''}
const amRm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const amN=v=>{const n=Math.round(v*10)/10;return Number.isInteger(n)?String(n):n.toFixed(1)},amS=v=>(Math.max(0,v)).toFixed(1)+' s';
// the compressor's amps ct seconds after it's switched on, each way: its peak while it's locked (P), then a smooth fall to running (D)
function amAt(k,ct,A){const m=AMK[k],L=A.lra*m.pk;if(ct<0)return 0;if(ct<m.P)return L*(m.wob?0.975+0.025*Math.sin(ct*21):1);const u=(ct-m.P)/m.D;return u<1?L+(A.run-L)*u*u*(3-2*u):A.run}
// the lights in the house: down as its draw sags the house's voltage (1 full, 0.5 at their dimmest)
const amLt=(a,A)=>1-0.5*Math.max(0,Math.min(1,(a-A.run*1.3)/Math.max(1,A.lra-A.run*1.3)));
// across the window: the trace, and as it goes the heat in its windings from the start (∫ of I² over running's), the time at high amps
//      (60% of its LRA and up) and the time the lights are down
function amSer(k,A){const n=300,dt=AMS.win/n,P=[],H=[],T=[],D=[];let h=0,tl=0,dm=0,prev=0;
  for(let j=0;j<=n;j++){const ct=AMS.x0+j*dt,a=amAt(k,ct,A);if(j){const m=(a+prev)/2;h+=Math.max(0,m*m-A.run*A.run)*dt;if(m>=A.lra*0.6)tl+=dt;if(amLt(m,A)<0.86)dm+=dt}P.push([ct,a]);H.push(h);T.push(tl);D.push(dm);prev=a}
  return {P,H,T,D,n,dt}}
// what's theirs: the numbers, which side they're on today (found), and on Our Design what the design does
function amCase(){const A=hsAmps(),o=outRec(),aft=!!AppCore&&AppCore.scenario==='after',bi=aft?AppCore.beforeInfo()||{}:null,recB=!!bi&&(bi.issues||[]).some(x=>x.sel==='out'&&x.sub==='ohs');
  const found=o.hs==='yes'&&!recB?'with':'without';return {A,found,aft,ours:aft&&o.hs==='yes'&&found==='without',kit:o.hs}}
// what the meter's reading says against the LRA
function amMeas(A){if(!A.meas)return '';const p=Math.round(A.meas/A.lra*100);
  return `${p}% of its LRA: `+(p>=110?'above its nameplate’s locked-rotor amps':p>=90?'a tenth of a second in, it still hadn’t got up to speed':p>=70?'close to its locked-rotor amps as it started':'well under its locked-rotor amps as it started')}
// ---- the screen
function ampHTML(){const C=amCase(),A=C.A,ev=amEv(C),ymx=Math.max(A.lra*AMK.with.pk*1.12,(A.meas||0)*1.14),n=/data-amms/.test(ev)?3:2;
  return `<div class="amin"><div class="amtop"><button type="button" class="amback" data-amx>‹ Back</button><div class="amtt"><h2>Starting amps</h2><p>What your compressor pulls the moment it starts, and what a hard start kit changes</p></div></div>`
    +`<div class="amg"><div class="amev">${ev}</div><div class="amch"><h3><span class="amn">${n}</span>Every time it starts</h3><button type="button" class="amrep" data-amrep>↻ Play it again</button></div>`
    +amPanel('without',C,ymx,0)+amPanel('with',C,ymx,1)+'</div></div>'}
// ① the nameplate and ② what the meter read: each photo (its newest; tapped, it opens), or without one a drawing of what it says
function amEv(C){const A=C.A,ph=PH.on,tech=!SHOW,np=ph?phFor('out','oplate'):[],mp=ph?phFor('out','oinrush'):[],add=tech&&ph;
  let h=`<section class="amcd amnp" data-amnp><h3><span class="amn">1</span>Your unit’s nameplate</h3>`
    +(!ph&&lpFor().length?lpAm(lpFor(),A.plate?`LRA ${A.lra} A`:''):amPhoto('oplate',np,A.plate?amPlate(A):'',add,'Add the nameplate',A.plate?`LRA ${A.lra} A`:'',''))// (v173) the label's photo kept on this device stands in where the job's photos aren't there
    +`<dl class="amks"><div class="amk lra"><dt>LRA</dt><dd><b>${A.plate?'':'about '}${A.lra} A</b><span>Locked-rotor amps: what the compressor pulls the instant it’s switched on, before it’s turning${A.plate?'':'. Typical for its size; its nameplate has its own'}</span></dd></div>`
    +`<div class="amk"><dt>RLA</dt><dd><b>${A.plateR?'':'about '}${amN(A.rla)} A</b><span>Rated load amps: what it’s rated to pull running</span></dd></div></dl>`
    +(tech&&!A.plate?`<p class="amnote">Type the LRA off the nameplate in the hard start kit’s row (or read the label from the system’s sheet) and it’s used here.</p>`:'')+'</section>';
  if(A.meas||mp.length||tech){h+=`<section class="amcd amms" data-amms><h3><span class="amn">2</span>What we measured</h3>`
    +amPhoto('oinrush',mp,A.meas?amMeter(A):'',add,'Add the meter’s reading',A.meas?`${amN(A.meas)} A as it started`:'','ms')
    +(A.meas?`<dl class="amks"><div class="amk ms"><dt>Start</dt><dd><b>${amN(A.meas)} A</b><span>${esc(amMeas(A))}</span></dd></div>`
      +(S.camp>0?`<div class="amk"><dt>Run</dt><dd><b>${amN(S.camp)} A</b><span>Once it was turning</span></dd></div>`:'')+'</dl>'
      :mp.length?'<p class="amnote">The meter’s reading as it started.</p>':'<p class="amnote">Clamp the compressor’s common, set the meter to inrush, and type what it reads as it starts in the hard start kit’s row.</p>')+'</section>'}
  return h}
function amPhoto(sub,L,draw,add,lab,chip,cc){const r=L[L.length-1],k=esc('out|'+sub);
  const addB=add?`<label class="phadd amadd"><input type="file" accept="image/*" data-phadd="${k}" hidden>${PHIC.cam}<span>${r?'Add another':esc(lab)}</span></label>`:'';
  if(r)return `<div class="amph"><button type="button" class="amphb" data-phopen="${r.id}" data-phset="${k}" aria-label="${esc(selName('out',sub)+', open the photo')}" style="background-image:url('${phSrc(r,false)}')"><img src="${phSrc(r,true)}" alt="" decoding="async"></button>`
    +(chip?`<span class="amchip${cc?' '+cc:''}">${esc(chip)}</span>`:'')+(L.length>1?`<span class="amphn">${L.length} photos</span>`:'')+addB+'</div>';
  if(draw)return `<div class="amph ph0">${draw}${addB}</div>`;
  return add?`<div class="amph none"><span>${esc(lab)}</span>${addB}</div>`:''}
// a nameplate drawn (no photo yet, the numbers typed off it): a plain metal plate, its compressor's line marked
function amPlate(A){const row=(y,w)=>`<rect x="34" y="${y}" width="${w}" height="7" rx="3.5" class="ampr"/>`;
  return `<svg viewBox="0 0 320 240" role="img" aria-label="${esc(`From your unit’s nameplate: compressor RLA ${amN(A.rla)}, LRA ${A.lra}`)}"><defs><linearGradient id="amplg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="amp0"/><stop offset=".55" class="amp1"/><stop offset="1" class="amp2"/></linearGradient></defs>`
    +`<rect x="14" y="14" width="292" height="212" rx="10" fill="url(#amplg)" class="ampb"/>`+[[26,26],[294,26],[26,214],[294,214]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.2" class="amps"/>`).join('')
    +row(38,150)+row(54,210)+row(70,120)+`<text x="34" y="104" class="ampt">COMPRESSOR</text>`
    +`<rect x="28" y="114" width="264" height="34" rx="6" class="amphl"/><text x="40" y="137" class="ampv">RLA ${amN(A.rla)}</text><text x="288" y="137" class="ampv b" text-anchor="end">LRA ${A.lra}</text>`
    +row(164,180)+row(180,140)+row(196,200)+'</svg>'}
// the meter's reading drawn (no photo of it): its display, the inrush setting
function amMeter(A){return `<svg viewBox="0 0 320 200" role="img" aria-label="${esc(`The meter read ${amN(A.meas)} amps as it started`)}"><rect x="40" y="16" width="240" height="168" rx="22" class="ammb"/><rect x="60" y="36" width="200" height="104" rx="10" class="amlcd"/>`
    +`<text x="236" y="114" text-anchor="end" class="amdg">${amN(A.meas)}</text><text x="244" y="114" class="amdu">A</text><text x="74" y="58" class="amdi">INRUSH</text>`
    +`<circle cx="160" cy="160" r="11" class="ammk"/></svg>`}
// ③ each way: when it's at high amps (the clock), its chart, the lights, the compressor and its windings' heat, and what it means
function amPanel(k,C,ymx,i){const A=C.A,w=k==='without',tag=C.found===k?(C.aft?'As found':'Yours today'):!w&&C.ours?'Our design':'',ser=AMV.ser[k],end=ser.n,tl=ser.T[end];
  const comp=usd(costOf('comp')),kit=usd(fixPrice('ohs','hs')),li=(c,t)=>`<li class="${c}">${amIcon(c==='b'?'x':'ok')}<span>${t}</span></li>`;
  const L=w?[li('b',`It sits at about <b>${A.lra} A</b>${A.plate?', its LRA,':''} for a second or two before it gets turning`),li('b','All that time, its windings heat up: far more heat, every start'),li('b','The lights in the house dim as it starts'),
      li('b','Sometimes it can’t get turning at all: it hums until its overload trips it off, and there’s no cooling until it resets'),li('b','It starts a few times an hour, and every hard start adds wear')]
    :[li('g',`It still takes a big jolt, but it’s turning in <b>under half a second</b>, then down to about ${amN(A.run)} A`),li('g','A fraction of the time at locked-rotor amps, so far less heat in its windings'),li('g','Just a flicker of the lights'),
      li('g','It gets going even when starting is hard: an older compressor, low voltage, or a restart before the pressures even out')];
  return `<section class="ampn ${w?'k0':'k1'}" data-amk="${k}" aria-label="${w?'Without a hard start kit':'With a hard start kit'}"><div class="amhd"><div><h4>${w?'Without a hard start kit':'With a hard start kit'}</h4>${tag?`<span class="amtag">${tag}</span>`:''}</div>`
    +`<div class="amtm" aria-label="${esc(amS(tl)+' at high amps')}"><b data-amtm>${amS(tl)}</b><span>at high amps</span></div></div>`
    +amChart(k,C,ymx,i)
    +`<div class="amfx" aria-hidden="true"><div class="amt" data-amt="lt"><svg viewBox="0 0 32 32"><circle class="amglow" cx="16" cy="13" r="13"/><path class="ambulb" d="M16 4.6a8 8 0 0 0-4.7 14.5c.8.6 1.2 1.5 1.2 2.4v1.3h7v-1.3c0-.9.4-1.8 1.2-2.4A8 8 0 0 0 16 4.6z"/><path class="ambase" d="M12.8 25.6h6.4M13.6 28.2h4.8"/></svg><span><i>Lights</i><b data-amv="lt">steady</b></span></div>`
    +`<div class="amt" data-amt="cp"><svg viewBox="0 0 32 32"><g class="amcg"><path class="amcomp" d="M9 12a7 7 0 0 1 14 0v7.5a7 7 0 0 1-14 0z"/><path class="amseam" d="M9 15.8h14"/><path class="amtube" d="M23 10.4h3.3V7"/></g><path class="ambase2" d="M6.6 28.4h18.8"/><g class="amspin"><path d="M29.6 22.8a3.9 3.9 0 1 1-1.2-3"/><path d="M28.7 17.6v2.6h-2.6"/></g></svg><span><i>Compressor</i><b data-amv="cp">off</b></span></div>`
    +`<div class="amt amht"><span><i>Heat in its windings</i><span class="ambar"><em data-amv="ht"></em></span></span></div></div>`
    +`<ul class="amls">${L.join('')}</ul><div class="amft"><span>${w?'A new compressor':'A hard start kit'}</span>${w?`<b>about ${comp}</b>`:lpOff()?'':`<b>${kit}</b>`}</div></section>`}
function amChart(k,C,ymx,i){const A=C.A,f=n=>n.toFixed(1),p0=10,p1=430,y0=36,y1=200,X=ct=>p0+(p1-p0)*(ct-AMS.x0)/AMS.win,Y=a=>y1-(y1-y0)*Math.min(1.02,a/ymx),w=k==='without';
  const P=AMV.ser[k].P,line='M'+P.map(([c,a])=>f(X(c))+' '+f(Y(a))).join('L'),area=line+`L${f(X(P[P.length-1][0]))} ${y1}L${f(X(P[0][0]))} ${y1}Z`,yl=Y(A.lra),yr=Y(A.run),m=AMK[k];
  const lab=w?`Without a hard start kit: it sits at about ${A.lra} amps, its locked-rotor amps, for about ${amN(m.P)} seconds before it gets turning, then runs at about ${amN(A.run)} amps`
    :`With a hard start kit: a jolt of about ${Math.round(A.lra*m.pk)} amps for a fraction of a second, then about ${amN(A.run)} amps, running`;
  let s=`<svg class="amsvg" viewBox="0 0 440 238" role="img" aria-label="${esc(lab)}" data-p0="${p0}" data-p1="${p1}" data-y0="${y0}" data-y1="${y1}" data-ymx="${f(ymx)}">`
    +`<rect class="ampl" x="${p0}" y="${y0-18}" width="${p1-p0}" height="${y1-y0+18}" rx="8"/><clipPath id="amcl${i}"><rect class="amclr" x="${p0-6}" y="0" width="0" height="238"/></clipPath>`
    +`<path class="amlra" d="M${p0} ${f(yl)}H${p1}"/><text class="amlrat" x="${p1-7}" y="${f(yl-7)}" text-anchor="end">${A.plate?`<tspan class="b">LRA ${A.lra} A</tspan><tspan dx="6">your nameplate</tspan>`:`<tspan class="b">LRA about ${A.lra} A</tspan><tspan dx="6">for its size</tspan>`}</text>`
    +[0,1,2].map(t=>`<path class="amtk" d="M${f(X(t))} ${y1}v5"/><text class="amax" x="${f(X(t))}" y="${y1+19}" text-anchor="middle">${t?t+' s':'switched on'}</text>`).join('')
    +`<g clip-path="url(#amcl${i})"><path class="amar" d="${area}"/><path class="amtr" d="${line}"/></g>`
    +`<text class="amrt" x="${p1-7}" y="${f(yr-9)}" text-anchor="end">running ${amN(A.run)} A</text>`;
  if(A.meas&&C.found===k){const mx=X(0.1),my=Y(A.meas),lo=A.meas>=A.lra*0.8;
    s+=`<g class="amme"><circle cx="${f(mx)}" cy="${f(my)}" r="5.5"/><text x="${f(mx+9)}" y="${f(lo?my+20:my-10)}">measured ${amN(A.meas)} A</text></g>`}
  return s+`<circle class="amdot" r="5.5" cx="${p0}" cy="${y1}" opacity="0"/><text class="amdv" x="${p0}" y="${y1}" opacity="0"></text></svg>`}
// ---- drawn at a moment: ct, seconds after it's switched on (the window's end and held: done, its last frame)
function amFrame(ct,held){const V=AMV;if(!V||!V.els)return;const A=V.C.A,put=(el,v)=>{if(!el)return;if(el.textContent!==v[0])el.textContent=v[0];if(el.className!==v[1])el.className=v[1]};
  for(const k of ['without','with']){const E=V.els[k];if(!E)continue;const S0=V.ser[k],j=Math.max(0,Math.min(S0.n,Math.round((ct-AMS.x0)/S0.dt))),a=amAt(k,ct,A),g=E.g,w=k==='without';
    const x=g.p0+(g.p1-g.p0)*Math.max(0,Math.min(1,(ct-AMS.x0)/AMS.win)),y=g.y1-(g.y1-g.y0)*Math.min(1.02,a/g.ymx),on=ct>=0&&!held;
    if(E.clip)E.clip.setAttribute('width',Math.max(0,x-g.p0+6).toFixed(1));
    if(E.dot){E.dot.setAttribute('cx',x.toFixed(1));E.dot.setAttribute('cy',y.toFixed(1));E.dot.setAttribute('opacity',on?'1':'0')}
    if(E.dv){const t=Math.round(a)+' A',left=x>g.p0+(g.p1-g.p0)*0.6;if(E.dv.textContent!==t)E.dv.textContent=t;E.dv.setAttribute('x',(left?x-10:x+10).toFixed(1));E.dv.setAttribute('text-anchor',left?'end':'start');
      E.dv.setAttribute('y',Math.max(g.y0-3,y-10).toFixed(1));E.dv.setAttribute('opacity',on&&a>A.run*1.6?'1':'0')}
    const lt=ct<0?1:amLt(a,A),hi=ct>=0&&a>=A.lra*0.6,dimT=S0.D[j];
    if(E.glow)E.glow.setAttribute('opacity',(0.12+0.78*Math.max(0,(lt-0.5)/0.5)).toFixed(2));
    put(E.lt,ct<0?['steady','g']:lt<0.86?['dimming','b']:dimT>0.8?['dim '+amS(dimT),'b']:dimT>0.04?['a flicker','g']:['steady','g']);
    put(E.cp,ct<0?['off','m']:hi?(w?['stalled','b']:['starting','w']):['running','g']);
    if(E.cpT){E.cpT.classList.toggle('st',hi&&w);E.cpT.classList.toggle('rn',ct>=0&&!hi)}
    if(E.ht)E.ht.style.width=(Math.min(1,S0.H[j]/V.hmax)*94).toFixed(1)+'%';
    if(E.tm){const t=amS(S0.T[j]);if(E.tm.textContent!==t)E.tm.textContent=t}
    if(E.me)E.me.classList.toggle('on',ct>=0.1)}}
function amTick(){const V=AMV;if(!V||V.raf==null)return;const L=AMS.lead+AMS.win+AMS.hold,el=(performance.now()-V.t0)/1000,lp=Math.floor(el/L),tau=el-lp*L;
  if(lp>=AMS.loops){V.raf=null;amFrame(AMS.x0+AMS.win,true);return}
  amFrame(AMS.x0+Math.min(AMS.win,Math.max(0,tau-AMS.lead)),tau>=AMS.lead+AMS.win);V.raf=requestAnimationFrame(amTick)}
function amRestart(){const V=AMV;if(!V)return;if(V.raf)cancelAnimationFrame(V.raf);V.raf=null;V.t0=performance.now();if(amRm()){amFrame(AMS.x0+AMS.win,true);return}amFrame(AMS.x0,false);V.raf=requestAnimationFrame(amTick)}
// built (or, ev, only its photos and numbers again: a photo added or gone up), its pieces kept for each frame
function ampPaint(ev){const V=AMV,v=$('ampView');if(!V||!v)return;
  if(ev){const e=v.querySelector('.amev');if(e){V.C=amCase();e.innerHTML=amEv(V.C)}return}
  V.C=amCase();V.ser={without:amSer('without',V.C.A),with:amSer('with',V.C.A)};V.hmax=Math.max(1,V.ser.without.H[V.ser.without.n],V.ser.with.H[V.ser.with.n]);
  v.innerHTML=ampHTML();V.els={};
  v.querySelectorAll('[data-amk]').forEach(p=>{const s=p.querySelector('svg.amsvg'),d=s.dataset;
    V.els[p.dataset.amk]={g:{p0:+d.p0,p1:+d.p1,y0:+d.y0,y1:+d.y1,ymx:+d.ymx},clip:s.querySelector('.amclr'),dot:s.querySelector('.amdot'),dv:s.querySelector('.amdv'),me:s.querySelector('.amme'),
      glow:p.querySelector('.amglow'),lt:p.querySelector('[data-amv="lt"]'),cp:p.querySelector('[data-amv="cp"]'),cpT:p.querySelector('[data-amt="cp"]'),ht:p.querySelector('[data-amv="ht"]'),tm:p.querySelector('[data-amtm]')}})}
function ampOpen(){const v=$('ampView');if(!v)return;if(AMV){amRestart();return}
  AMV={t0:performance.now(),raf:null,back:document.activeElement,C:null,ser:null,els:null,pz:false};v.hidden=false;v.scrollTop=0;document.body.classList.add('amon');ampPaint();amRestart();
  v.tabIndex=-1;setTimeout(()=>{if(AMV)try{v.focus({preventScroll:true})}catch(e){}},30)}
function ampClose(){const v=$('ampView');if(!AMV)return;if(AMV.raf)cancelAnimationFrame(AMV.raf);const b=AMV.back;AMV=null;if(v){v.hidden=true;v.innerHTML=''}document.body.classList.remove('amon');
  if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
// the hard start kit's row in tech mode: its photos (the customer sees them), its numbers, and the button that shows it
function amSlot(sub,lab){const L=phFor('out',sub),r=L[L.length-1],k=esc('out|'+sub);
  return `<div class="amslot" data-amslot="${k}" data-amlab="${esc(lab)}"><span class="amsl">${esc(lab)}</span>${r?`<div class="amsth">${phThumb(r,k,true)}${L.length>1?`<span class="amsn">+${L.length-1} more</span>`:''}</div>`:''}<label class="phadd"><input type="file" accept="image/*" data-phadd="${k}" hidden>${PHIC.cam}<span>${r?'Add another':'Add a photo'}</span></label></div>`}
function ampRow(){const A=hsAmps(),ph=PH.on&&!phAft(),fld=(k,lab,v,hint)=>`<label class="cfld amf"><span>${lab}</span><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-amp="${k}" value="${v>0?amN(v):''}" placeholder="${hint}" aria-label="${esc(lab)}, amps"><em>A</em></label>`;
  return `<div class="amrow"><span class="olab">Starting amps <i>· the customer sees these</i></span>${ph?`<div class="amslots">${amSlot('oplate','The nameplate')}${amSlot('oinrush','The meter, as it started')}</div>`:''}`
    +`<div class="cgrid amg3">${fld('rla','RLA',S.rla,'plate')}${fld('lra','LRA',S.lra,'plate')}${fld('inrush','Inrush',S.inrush,'meter')}</div>`
    +`<p class="note" data-amnote>${amRowNote(A)}</p><button type="button" class="ambtn" data-amps>${amIcon('bolt')}Show the customer: Starting amps</button>${ph?phNote():''}</div>`}
function amRowNote(A){return (A.plate?`LRA ${A.lra} A off the nameplate`:`No LRA yet: about ${A.lra} A from its size`)+(A.meas?`; the meter read ${amN(A.meas)} A as it started (${Math.round(A.meas/A.lra*100)}% of its LRA).`:'. Inrush: the meter on the compressor’s common, set to inrush, as it starts.')}
// a photo added, gone up or deleted: the row's slots and its note again (the numbers being typed are left alone)
function amSlotsRedraw(){document.querySelectorAll('[data-amslot]').forEach(el=>{const [a,b]=phKey(el.dataset.amslot);if(a!=='out')return;const t=document.createElement('div');t.innerHTML=amSlot(b,el.dataset.amlab||'');
    const n=t.firstElementChild;if(n&&el.outerHTML!==n.outerHTML)el.replaceWith(n)});
  document.querySelectorAll('.amrow>.phnote').forEach(el=>{const t=document.createElement('div');t.innerHTML=phNote();const n=t.firstElementChild;if(n&&el.outerHTML!==n.outerHTML)el.replaceWith(n)})}
// its own keys while it's up: Escape closes it (a photo open over it closes first); the app's shortcuts don't reach underneath
window.addEventListener('keydown',e=>{if(!AMV)return;const pv=$('phView');if(pv&&!pv.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();ampClose()}else if(e.key!=='Tab')e.stopImmediatePropagation()},true);
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;if(t.closest('[data-amps]')){e.preventDefault();ampOpen();return}
  if(!AMV)return;if(t.closest('[data-amx]')){ampClose();return}if(t.closest('[data-amrep]'))amRestart()});
document.addEventListener('visibilitychange',()=>{const V=AMV;if(!V)return;if(document.hidden){if(V.raf){cancelAnimationFrame(V.raf);V.raf=null;V.pz=true}}else if(V.pz){V.pz=false;amRestart()}});
// typed: kept at once and the note follows; nothing redraws the row under the keyboard (tapping the next number keeps it up)
$('bPanel').addEventListener('input',e=>{const el=e.target;if(!el.matches||!el.matches('input[data-amp]'))return;const k=el.dataset.amp,mx=k==='rla'?80:400,v=parseFloat(String(el.value).replace(/[^0-9.]/g,''));
  S[k]=Number.isFinite(v)&&v>0&&v<=mx?Math.round(v*10)/10:0;const n=el.closest('.amrow'),p=n&&n.querySelector('[data-amnote]');if(p)p.innerHTML=amRowNote(hsAmps());save()});
$('bPanel').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('input[data-amp]')){e.preventDefault();e.target.blur()}});
if(window.__rc)window.__rc.amp={open:ampOpen,close:ampClose,st:()=>AMV&&{on:true,raf:AMV.raf!=null,C:AMV.C,t0:AMV.t0},frame:(ct,h)=>amFrame(ct,h),age:s=>{if(AMV)AMV.t0-=s*1000},at:(k,ct)=>amAt(k,ct,hsAmps()),ser:k=>amSer(k,hsAmps()),A:()=>hsAmps(),row:ampRow};
