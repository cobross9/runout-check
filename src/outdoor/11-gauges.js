// the gauges at a moment t of the cycle: the amps the unit pulls (compressor and fan), the compressor's heat (0 cold to 1, its overload),
//      the house's lights (1 full, dimmer as the unit's draw sags the house's voltage), the volts at the motors
function ouGauge(w,t){const cs=w.gc,s=w.s,A=cs.A,fanA=1.4,on=t>=s.runA&&t<s.runB,brk=cs.start==='short'&&t>=s.runA+0.25,
    stall=on&&!brk&&(cs.start==='stall'?t<cs.tripT:cs.start==='hard'&&t<cs.goT),tr=on&&isFinite(cs.tripT)&&t>=cs.tripT,go=cs.start==='hard'?cs.goT:s.runA+0.15,
    lab=cs.labor.length?Math.min(0.6,0.12+0.14*cs.labor.length):0;
  let comp=0;if(cs.start==='short'){if(on&&t<s.runA+0.25)comp=A.lra*1.8}
  else if(on&&!tr){if(stall)comp=A.lra*(0.97+0.03*Math.sin(t*19));else{const k=t-go;comp=k<0.35?A.lra+(A.run-A.lra)*Math.max(0,k)/0.35:A.run*(1+lab*Math.min(1,k/4))}}
  const fan=on&&!brk?(cs.fanOff?(cs.fhum?fanA*2.2:0):fanA*(cs.fanSlow?1.3:1)):0,chat=!w.still&&(cs.buzz||cs.sput)&&on&&!brk&&(t*2.2)%1<(cs.sput?0.45:0.13),amps=(comp+fan)*(chat?0.12:1);
  const h0=0.28,top=lab>0?(isFinite(cs.tripT)?1:0.62+0.4*lab):0.45;let heat=h0;
  if(t>=s.runA&&cs.start!=='short'){
    if(cs.start==='stall')heat=t<=cs.tripT?h0+(1-h0)*(t-s.runA)/(cs.tripT-s.runA):Math.max(0.62,1-0.05*(t-cs.tripT));
    else if(t<go)heat=h0+0.09*(t-s.runA);
    else{const hg=h0+0.09*Math.max(0,go-s.runA),end=isFinite(cs.tripT)?cs.tripT:go+5.5,tt=Math.min(t,end,s.runB);heat=hg+(top-hg)*Math.max(0,Math.min(1,(tt-go)/(end-go)));
      if(isFinite(cs.tripT)&&t>cs.tripT)heat=Math.max(0.62,1-0.05*(t-cs.tripT));else if(t>s.runB)heat=Math.max(h0,heat-0.04*(t-s.runB))}}
  heat=Math.max(0,Math.min(1,heat));
  const light=Math.max(0.5,1-0.45*Math.max(0,Math.min(1,(amps-(A.run+fanA)*1.15)/(A.lra-A.run))))*(chat?0.92:1),volts=!on||brk?0:Math.round((240-(amps>A.run*2?9:2)-(cs.pit?13:0))*(chat?0.35:1));
  return {amps,heat,light,volts,on:on&&!brk,stall,tr,chat,brk,fanA}}
// its words for each gauge: what it says and how it reads (g good, w a worry, b bad, m nothing to say)
function ougK(w,v){const A=w.gc.A,nA=A.run+v.fanA;
  return {pw:!v.on||v.amps<0.5?['off','m']:v.amps>A.rla*2.2?[(A.plate&&v.amps>=A.lra*0.9?'its LRA · ':'about ')+Math.round(v.amps/A.run)+'× normal','b']:v.amps>nA*1.12?['high','w']:['normal','g'],
    ht:v.tr?['tripped off','b']:!v.on?(v.heat>0.5?['cooling down','m']:['cool','m']):v.heat>0.86?['overheating','b']:v.heat>0.6?['running hot','w']:['normal','g'],
    lt:v.light<0.72?['dimming','b']:v.light<0.9?['dimming','w']:['steady','g'],vt:!v.on?(v.brk?['breaker tripped','b']:['off','m']):w.gc.buzz||w.gc.sput?['unsteady','b']:240-v.volts>=10?[(240-v.volts)+' V lost','w']:['normal','g']}}
const OUG_L={pw:'Power it pulls',ht:'Compressor heat',lt:'The lights in the house',vt:'Voltage at the motors'};
const ouHeatOp=h=>Math.max(0,Math.min(1,(h-0.42)/0.38))*0.95;
// the gauges' panel: drawn at its moment (ougSet fills it), then kept up to the moment as the cycle plays (ougTick)
function ougSVG(G,x,y){const f=n=>n.toFixed(1),pad=12,bw=G.w-pad*2;let s=`<g class="ougauge" data-ox="${f(x)}" data-oy="${f(y)}" data-w="${f(G.w)}" role="group" aria-label="How it’s running"><rect class="ougbg" x="${f(x)}" y="${f(y)}" width="${f(G.w)}" height="${f(G.h)}" rx="12"/>`
    +`<text class="ougt" x="${f(x+pad)}" y="${f(y+23)}">How it’s running</text>`;
  G.rows.forEach((k,j)=>{const ry=y+34+j*G.rh,cy=ry+10;
    s+=`<g class="ougr" data-g="${k}">`+(k==='lt'?`<g class="ougbulb"><circle class="ougglow" cx="${f(x+pad+7)}" cy="${f(ry+28)}" r="9"/><circle class="ougbub" cx="${f(x+pad+7)}" cy="${f(ry+27)}" r="5.2"/><rect class="ougbas" x="${f(x+pad+4.4)}" y="${f(ry+32.4)}" width="5.2" height="3.4" rx="1"/></g>`:'')
      +`<text class="ougl" x="${f(x+pad)}" y="${f(ry+13)}">${OUG_L[k]}</text><text class="ougv" x="${f(x+pad+(k==='lt'?20:0))}" y="${f(ry+34)}"></text>`
      +`<g class="ougc"><rect x="${f(x+G.w-pad-60)}" y="${f(cy+7)}" width="60" height="20" rx="10"/><text x="${f(x+G.w-pad-52)}" y="${f(cy+21)}"></text></g>`
      +(k==='pw'||k==='ht'?`<rect class="ougb" x="${f(x+pad)}" y="${f(ry+41)}" width="${f(bw)}" height="5" rx="2.5"/><rect class="ougf" x="${f(x+pad)}" y="${f(ry+41)}" width="0" height="5" rx="2.5"/>`
        +(k==='pw'?`<rect class="ougn" x="${f(x+pad+bw*G.nf-1)}" y="${f(ry+38.5)}" width="2" height="10" rx="1"/><rect class="ougn lra" x="${f(x+pad+bw/1.15-1)}" y="${f(ry+38.5)}" width="2" height="10" rx="1"/>`:`<rect class="ougn" x="${f(x+pad+bw-1)}" y="${f(ry+38.5)}" width="2" height="10" rx="1"/>`):'')+'</g>'});
  return s+'</g>'}
function ougSet(svg,w,t){const g=svg.querySelector('.ougauge');if(!g)return;const v=ouGauge(w,t),K=ougK(w,v),x=+g.dataset.ox,wd=+g.dataset.w,pad=12,bw=wd-pad*2,A=w.gc.A;
  const row=(k,val,ch,frac)=>{const r=g.querySelector(`[data-g="${k}"]`);if(!r)return;if(r.dataset.k!==ch[1])r.dataset.k=ch[1];const tv=r.querySelector('.ougv');if(tv&&tv.textContent!==val)tv.textContent=val;
    const ct=r.querySelector('.ougc text'),cr=r.querySelector('.ougc rect');if(ct&&ct.textContent!==ch[0]){ct.textContent=ch[0];const cw=txtW(ch[0],12,700)+18;cr.setAttribute('x',(x+wd-pad-cw).toFixed(1));cr.setAttribute('width',cw.toFixed(1));ct.setAttribute('x',(x+wd-pad-cw+9).toFixed(1))}
    const fl=r.querySelector('.ougf');if(fl&&frac!=null)fl.setAttribute('width',(Math.max(0,Math.min(1,frac))*bw).toFixed(1))};
  row('pw',Math.round(v.amps)+' A',K.pw,v.amps/(A.lra*1.15));row('ht',v.tr?'Its overload tripped':!v.on?(v.heat>0.5?'Still hot':'Cool'):v.heat>0.86?'Too hot':v.heat>0.6?'Hot':'Warm',K.ht,v.heat);
  row('lt',v.light<0.9?'Dim':'Full',K.lt,null);row('vt',v.on?v.volts+' V':'—',K.vt,null);
  const gl=g.querySelector('.ougglow');if(gl)gl.setAttribute('opacity',(0.12+0.78*Math.max(0,(v.light-0.5)/0.5)).toFixed(2));
  const bu=g.querySelector('.ougbub');if(bu)bu.setAttribute('opacity',(0.45+0.55*Math.max(0,(v.light-0.5)/0.5)).toFixed(2));
  const hg=svg.querySelector('.ouheat');if(hg)hg.setAttribute('opacity',ouHeatOp(v.heat).toFixed(2))}
// as it plays, every frame: the gauges and the compressor's glow kept to the cycle's clock (stops when the whole unit's gone or the cycle's over)
let OUG=null;
function ougTick(){const me=OUG;if(!me)return;const svg=document.querySelector('#bOut svg.owhole');if(!svg||!CDEMO||CDEMO.t0!==me.t0){OUG=null;return}
  const t=Math.min(me.end,(performance.now()-CDEMO.t0)/1000);ougSet(svg,me.w,t);pipFollow(me.w,t);if(t<me.end&&!CDEMO.done)requestAnimationFrame(()=>{if(OUG===me)ougTick()});else OUG=null}
