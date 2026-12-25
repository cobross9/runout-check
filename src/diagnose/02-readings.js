function renderGas(){
  const el=$('gasOut');const out=[];
  const input=S.gSec>0?Number(S.gDial)*S.gHv*3600/S.gSec:null;
  if(input!=null){
    const pct=S.gIn>0?input/S.gIn*100:null, cls=pct==null?'good':Math.abs(pct-100)<=5?'good':Math.abs(pct-100)<=10?'warn':'bad';
    out.push(`<div class="cause ${cls}"><h3>Firing at ${fmt(input/1000,1)}k BTU/h${pct!=null?' · '+fmt(pct)+' % of nameplate':''}</h3><p>${S.gDial} ft³ × ${S.gHv} × 3600 ÷ ${S.gSec} s.${pct==null?' Enter the nameplate input to compare.':Math.abs(pct-100)<=5?' Within 5 %, manifold pressure is doing its job.':pct>100?' Over-fired: manifold pressure high (3.5" WC natural gas), wrong orifices, or a high-altitude kit missing. Over-firing cracks heat exchangers.':' Under-fired: low manifold pressure, undersized gas line, regulator, or other appliances were running during the clock.'}</p></div>`);
  }
  if(S.gRise>0){
    const lo=S.gRiseLo,hi=S.gRiseHi,cls=S.gRise<lo?'warn':S.gRise>hi?'bad':'good';
    const outBtu=(S.gIn>0?S.gIn:input)!=null&&(S.gIn>0?S.gIn:input)>0?(S.gIn>0?S.gIn:input)*Number(S.gAfue)/100:null;
    const cfm=outBtu?outBtu/(1.08*S.gRise):null;
    out.push(`<div class="cause ${cls}"><h3>Rise ${S.gRise} °F · nameplate ${lo}–${hi}${cfm?' · about '+fmt(cfm)+' CFM':''}</h3><p>${cfm?'CFM = output '+fmt(outBtu/1000,1)+'k ÷ (1.08 × '+S.gRise+'). ':''}${cls==='good'?'Rise is in range.':cls==='bad'?'Rise too high: not enough air. Filter, blower speed tap for heat, dirty blower wheel or coil, closed registers, undersized return. A high-limit trip is coming.':'Rise too low: too much air for the fire, or the furnace is under-fired. Drop the heat speed tap or check the clock result above.'}</p></div>`);
  }
  el.innerHTML=out.join('')||(S.gIn>0||S.gSec>0?'<p class="note">Enter seconds per turn, a temp rise, or both.</p>':'');
}
function renderCapTest(){
  const r=S.cRated,el=$('capOut');if(!(r>0)){el.innerHTML='';return}
  const live=S.cAmps>0&&S.cVolts>0?2652*S.cAmps/S.cVolts:null, meas=live!=null?live:(S.cMeas>0?S.cMeas:null);
  if(meas==null){el.innerHTML='<p class="note">Enter amps and volts (running) or a meter reading (off).</p>';return}
  const pct=meas/r*100, dev=pct-100, cls=Math.abs(dev)<=6?'good':Math.abs(dev)<=10?'warn':'bad';
  const verdict=cls==='good'?'Within ±6 % — capacitor is fine':cls==='warn'?'6–10 % off — weak, replace on this visit':'More than 10 % off — failed, replace';
  el.innerHTML=`<div class="cause ${cls}"><h3>${fmt(meas,1)} µF ${live!=null?'under load':'on the meter'} · ${fmt(pct)} % of ${fmt(r,1)} µF</h3><p>${verdict}.${live!=null?' 2652 × '+S.cAmps+' A ÷ '+S.cVolts+' V.':''}${dev>8?' Reading high under load usually means the clamp caught the common wire; clamp only the start wire.':''}</p></div>`;
}
function renderDiag(){
  ['psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','inrush','dt','cRated','cMeas','cAmps','cVolts','gIn','gSec','gHv','gRise','gRiseLo','gRiseHi'].forEach(k=>{if(document.activeElement!==$(k))$(k).value=S[k]??''});
  renderGas();
  $('modeGroup').style.display=S.sysType==='hp'?'':'none';
  const {heat,est,cst,sh,sc}=satNow(),lift=cst-est;
  {const r=PTD[refKey()];$('refrNote').textContent=r.name+': '+r.hint+'. '+(r.d?'Blend with glide — superheat uses the dew point, subcooling uses the bubble point'+(heat?'':', and the coil and condensing temperatures shown are the middle of the two')+'; the app does that for you.':'Near-azeotropic, one PT line.')+' Read the refrigerant off the outdoor unit data plate, never assume by age alone.'}
  if(!renderDiag.folded){renderDiag.folded=1;if(S.cRated>0)$('foldCap').open=true;if(S.gIn>0||S.gSec>0||S.gRise>0)$('foldGas').open=true}
  renderCapTest();
  // (v205) both pressures and the outdoor temperature start empty: until all three are in, the screen asks for them and gives no answer (the needles rest at 0)
  const ask=[S.psuc<20?'suction pressure':null,S.phead<60?'head pressure':null,S.odt==null?'outdoor temperature':null].filter(Boolean); // an empty pressure counts as under its least
  if(ask.length){const w=ask.join(', ').replace(/, ([^,]*)$/,' and $1').replace('suction pressure and head','suction and head'),P=ask.some(x=>/press/.test(x)),O=S.odt==null;
    $('dPattern').textContent='Enter '+(P?'pressures':'')+(P&&O?' and ':'')+(O?'outdoor temp':'');$('dPill').className='pill warn';$('dPill').textContent='Waiting';['dEst','dCst','dLift'].forEach(k=>{$(k).textContent='—'});
    $('dNums').innerHTML='';$('dDiag').innerHTML=`<p class="note">${w[0].toUpperCase()+w.slice(1)} ${ask.length>1?'are':'is'} needed first.</p>`;drawGauges(S.psuc,null,S.phead,null);$('shsc').innerHTML='';renderComm();renderPT();return}
  // In heating the outdoor coil evaporates and the indoor coil condenses, so the air references swap.
  const coa=heat?cst-S.rat:cst-S.odt, split=heat?S.odt-est:S.rat-est;
  const ap=(S.camp>0&&S.rla>0)?S.camp/S.rla*100:null;
  const wb=!heat&&S.rwb>0&&S.rwb<S.rat?S.rwb:null;
  // Piston target superheat (fixed-orifice chart approximation): (3·WB − 80 − OD)/2. Under 5 means it is too dry inside or hot outside to charge by superheat.
  const tshRaw=wb!=null?(3*wb-80-S.odt)/2:null, tsh=tshRaw==null?null:Math.min(40,Math.max(5,Math.round(tshRaw)));
  const shLoT=S.meter==='txv'?8:(tsh!=null?tsh-5:5), shHiT=S.meter==='txv'?14:(tsh!=null?tsh+5:25);
  // Target ΔT from return dry bulb / wet bulb (fit of the standard 400 cfm/ton chart): 12.2 + 0.66·DB − 0.70·WB
  const tdt=wb!=null?Math.min(26,Math.max(12,12.2+0.66*S.rat-0.7*wb)):null, dtLo=heat?20:tdt!=null?tdt-3:14, dtHi=heat?35:tdt!=null?tdt+3:20;
  $('dEst').textContent=fmt(est);$('dCst').textContent=fmt(cst);$('dLift').textContent=fmt(lift);
  /* (v205) What is normal in cooling, set so a good unit's normal pressures never read as a problem. It goes by the whole numbers on the screen, so the page and its answer can't disagree.
     Coil 33 to 57 °F. Condensing 6 to 30 °F over outdoor, or 14 to 30 with the coil more than 42 °F under the return air (cold): a low charge can run there, a good unit doesn't.
     Lift lifN or more: it climbs with the outdoor temperature. Amps apN to 100% of RLA: the low end climbs with the condensing temperature.
     A weak compressor shows as a coil over 48 with the head under 14 over outdoor. With the lift low there too (far) the pressures are enough by themselves. With the lift normal (near) many
     good units look the same, so another reading has to back it up: low amps, or high superheat together with high subcooling (pair). */
  const n0=v=>+fmt(v),lifN=Math.max(0,n0(50.6+.87*(S.odt-95))),apN=Math.max(0,n0(42+.8*(cst-100))),short=!heat&&n0(lift)<lifN,lowL=short&&n0(est)>48,far=lowL&&n0(coa)<14,near=!heat&&!short&&n0(est)>48&&n0(coa)<14,
    cold=!heat&&n0(split)>42,overLo=cold?14:6,coaLo=Math.max(overLo,Math.min(29,lifN+Math.min(est,57.49)-S.odt));// coaLo: the head it takes for a normal lift on this coil
  const expS=heat?[satP(S.odt-30,'dew'),satP(S.odt-18,'dew')]:[Math.ceil(satPM(32.5)),Math.floor(satPM(57.49))],expH=heat?[satP(S.rat+32,'bubble'),satP(S.rat+48,'bubble')]:[Math.ceil(satPM(S.odt+coaLo-.5)),Math.floor(satPM(S.odt+30.49))];
  const rows=heat
    ?[['Expected in heating at '+S.odt+' °F out / '+S.rat+' °F return',fmt(expS[0])+'–'+fmt(expS[1])+' / '+fmt(expH[0])+'–'+fmt(expH[1])+' psig'],['Outdoor coil saturation (18–30 below outdoor)',fmt(est)+' °F'],['Outdoor air minus evap sat (18–30 normal)',fmt(split)+' °F'],['Indoor condensing over return air (30–50 normal)',fmt(coa)+' °F'],['Lift, cond minus evap (70–100 normal)',fmt(lift)+' °F']]
    :[['Expected at '+S.odt+' °F out',fmt(expS[0])+'–'+fmt(expS[1])+' / '+fmt(expH[0])+'–'+fmt(expH[1])+' psig'],['Evaporator saturation (33–57 normal)',fmt(est)+' °F'],['Return air minus evap sat ('+fmt(S.rat-57)+'–'+fmt(S.rat-33)+' normal)',fmt(split)+' °F'],['Condensing over ambient ('+overLo+'–30 normal'+(cold?' with a coil this cold':'')+')',fmt(coa)+' °F'],['Lift, cond minus evap ('+lifN+' or more normal)',fmt(lift)+' °F']];
  if(tsh!=null&&S.meter==='piston')rows.push(['Target superheat at '+wb+' °F WB / '+S.odt+' °F out',(tshRaw<5?'<span class="tdw">under 5 — too dry/hot to charge by superheat; charge by weight</span>':fmt(tsh)+' °F (±5)')]);
  if(sh!=null)rows.push(['Superheat ('+(S.meter==='txv'?(heat?'':'target ')+'8–14':tsh!=null?(tshRaw<5?'chart target under 5':'target '+fmt(tsh)):'enter wet bulb for a target')+')',fmt(sh)+' °F']);
  if(tdt!=null)rows.push(['Target ΔT at '+S.rat+' °F DB / '+wb+' °F WB',fmt(tdt)+' °F (±3)']);
  if(sc!=null)rows.push(['Subcooling ('+(heat?'':'target ')+'8–14 on a TXV)',fmt(sc)+' °F']);
  if(ap!=null)rows.push(['Compressor amps vs RLA ('+(heat?'60–90%':apN+'–100% at '+S.phead+' psig head')+')',fmt(ap)+'%']);if(S.inrush>0)rows.push([S.lra>0?'Starting amps vs nameplate LRA':'Starting amps (inrush)',fmt(S.inrush,S.inrush<20?1:0)+' A'+(S.lra>0?' · '+fmt(S.inrush/S.lra*100)+'%':'')]);// (v161)
  if(S.tdis>0)rows.push(['Discharge line ('+(heat?'150–220':'225 or less')+')',fmt(S.tdis)+' °F']);
  if(S.dt>0)rows.push([(heat?'Temperature rise (':'Supply/return ΔT (')+fmt(dtLo)+'–'+fmt(dtHi)+')',fmt(S.dt)+' °F']);
  $('dNums').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  const hiS=heat?split<12:n0(est)>57||lowL,loS=heat?split>35:n0(est)<33,hiH=heat?coa>52:n0(coa)>30,loH=heat?coa<25:n0(coa)<overLo||short&&!lowL,shHi=sh!=null&&sh>shHiT+4,shLo=sh!=null&&sh<shLoT-3,scHi=sc!=null&&sc>16,scLo=sc!=null&&sc<5,apLo=ap!=null&&(heat?ap<60:n0(ap)<apN),apHi=ap!=null&&ap>100,disLo=S.tdis>0&&S.tdis<150,disHi=S.tdis>0&&S.tdis>225;
  const C=[];let pat='Normal',pill='good';
  const push=(sev,title,why,checks)=>C.push([sev,title,why,checks]);
  const leak=['Leak search: Schraders, flares, coil U-bends, line set','Weigh the charge in after the repair, never top off by pressure alone'];
  const drier=['Temperature drop across the filter drier (more than 3 °F = plugged)','TXV screen, stuck valve, lost bulb charge (warm bulb, valve closed)','Kinked or crushed liquid line, piston installed backward'];
  const motor=end=>push('warn','Compressor running hot or high amps',`${apHi?'Amps '+fmt(ap)+'% of RLA. ':''}${disHi?'Discharge '+fmt(S.tdis)+' °F. ':''}${end}`,['Supply voltage under load, loose lugs, bad contactor pole','Run capacitor out of tolerance','Low superheat with liquid return washing out oil, or very high superheat overheating the motor','Hard-start kit masking a failing compressor']);
  // (v204) In cooling, superheat and subcooling count even when the pressures look fine. These answers go by the whole numbers on the screen.
  const txv=S.meter==='txv',shN=sh==null?null:+fmt(sh),scN=sc==null?null:+fmt(sc),under=scN!=null&&scN<5,over=scN!=null&&scN>16;
  const nHi=!heat&&shN!=null&&(loS?shHi:shN>shHiT+4),nLo=!heat&&shN!=null&&(shN<shLoT-3||!txv&&shN<5),up=nHi&&!hiS&&(loS||!hiH);
  const lone=!heat&&txv&&loS&&sh==null&&under; // low suction, low subcooling, no suction line temperature
  const clamp='Liquid line reads colder than the outdoor air: check the clamp, and take the outdoor temperature in the shade at the condenser';
  const wrong=shN!=null&&shN<0?'Superheat below 0 can\'t be right: check the clamp, the gauge and the refrigerant picked':scN!=null&&scN<0?'Subcooling below 0 can\'t be right: check the clamp, the gauge and the refrigerant picked':S.tliq>0&&S.tliq<S.odt-2?clamp:null;
  const cool=txv&&S.odt<70?'Under 70 °F outside: check this unit\'s lowest outdoor temperature for charging':null;
  const warm=S.rat>80&&(txv||wb==null)?'House over 80 °F raises superheat by itself: let it cool, then read again':null; // with a wet bulb, a piston's target already follows the house
  const fault=wrong||cool||!txv&&wb==null?'warn':'bad'; // these three can fool superheat, so Low charge and Restriction are only a Check then
  const tgt=txv||tsh==null?'':tshRaw<5?' against a target under 5':' against a target of '+tsh,tgtLo=tshRaw<5?'':tgt;
  const notOver=under||loS||loH; // too much refrigerant would push both pressures and subcooling up, so low superheat is something else
  const unsure='Likely a starved coil: add the wet bulb to be sure.',coil='Superheat at the evaporator coil: 15 °F or less means the suction line added the rest',air='Filter, blower wheel, evaporator coil, blower speed tap',addS='Add suction line temperature';
  // The headline names what is off, pressures first. The compressor answer goes under these where it used to come ahead of them.
  const head=(...x)=>{const h=x.filter(Boolean).join(' · ');return h[0].toUpperCase()+h.slice(1)},offP=[loS?'low suction':lowL&&n0(est)<58?'low lift':hiS?'high suction':null,loH?'low head':null];
  const say=(sev,off,title,why,checks)=>{pill=sev;pat=head(...offP,off);
    push(sev,title,why,[wrong,...checks].filter(Boolean));if((apHi||disHi)&&!(loS&&(nHi||sh==null)))motor('Settle the answer above first, then look at voltage and the compressor itself.')};
  /* (v205) the compressor in cooling (the limits are above). Slow, a two-stage or inverter unit has low lift anyway, and a hot house brings the suction up, so with either picked or read it is a Check that says
     what to do first; in a hot house low amps still make it a Fault. High superheat with high subcooling at these pressures means the liquid line reads colder than the outdoor air, so one of the readings
     can't be right: by itself that pair is a Check too. The same two first lines go on Mixed pattern */
  const pair=near&&shN>18&&scN>14,comp=heat?hiS&&loH:far||near&&(apLo||pair),slow=!heat&&/^[2v]$/.test(String(S.stages)),hotH=!heat&&S.rat>80,
    again=[slow?'Run it at full speed, then read again':null,hotH?'House over 80 °F: let it cool, then read again':null];
  if(comp){ pat=heat?'High suction · low head':far?'Low lift':head(...offP,apLo?'low amps':null,pair?'high superheat · high subcooling':null);pill=heat||!slow&&(apLo||far&&!hotH)?'bad':'warn';
    push(pill,'Compressor is not doing full work',(near?`Evap sat ${fmt(est)} °F and condensing ${fmt(coa)} °F over ambient${hiS||loH?', with':' can be normal, but not with'} ${[apLo?`amps at ${fmt(ap)}% of RLA`:null,pair?`superheat at ${shN} °F and subcooling at ${scN} °F`:null].filter(Boolean).join(', ')}.`
        :`Evap sat ${fmt(est)} °F with only ${fmt(lift)} °F of lift${far?`; ${lifN} or more is normal at ${S.odt} °F outside`:''}.`)+` Refrigerant is moving but not being compressed hard enough. A TXV cannot cause or fix this.${apLo&&!near?' Amps at '+fmt(ap)+'% of RLA confirm it.':''}${heat&&disLo?' Discharge line is cool, which confirms it.':''}`,
      [...(heat?[]:[...again,pair?clamp:wrong]),String(S.stages)==='2'||S.stages==='u'?'Two-stage unit stuck in low stage: solenoid plug on the compressor, 24 V to it on a full call, Y2 wired, board set for the thermostat type':null,
       S.stages==='v'||S.stages==='u'?'Inverter limited to low speed: drive fault code, outdoor sensor, thermostat max-capacity setting':null,
       'Wrong or undersized replacement compressor: model on the compressor vs the unit data plate',
       'Internal relief stuck open after a high-head event: amps low, discharge cool, pressures equalize in seconds at shutdown',
       S.sysType==='hp'?'Reversing valve bypassing: more than 3–5 °F between the suction line from the coil and the line leaving the valve':null,
       'Capacity mismatch: condenser tonnage vs coil and blower setting',
       '3-phase scroll running backward (light commercial): loud, swap two legs'].filter(Boolean));
  } else if(loS&&shHi&&!scHi&&!(!heat&&txv&&scN>=8)){ pat='Low suction · high superheat';pill='bad';
    push('bad','Low charge',`Evap sat ${fmt(est)} °F, superheat ${sh!=null?fmt(sh):'—'} °F${sc!=null?', subcooling '+fmt(sc):''}. Starved coil with little liquid in the condenser.`,[!heat&&sc==null?'Add liquid line temperature: it tells a low charge from a restriction':null,...leak].filter(Boolean));
  } else if(loS&&shHi&&scHi){ pat='Low suction · high superheat · high subcooling';pill='bad';
    push('bad','Restriction',`Liquid is backing up behind something. Subcooling ${fmt(sc)} °F with superheat ${fmt(sh)} °F.`,drier);
  } else if(up&&scN==null){
    say('warn','high superheat','Superheat is high',`Superheat ${shN} °F${tgt}. It takes subcooling to tell a low charge from a restriction.`,[warm,cool,'Add liquid line temperature']);
  } else if(up&&txv&&!loS&&!under&&!over){
    say('warn','high superheat','Superheat is high',`Superheat ${shN} °F, subcooling ${scN} °F. A long or hot suction line can do this on a good system.`,[warm,cool,coil,'Over 15 °F there, look for a restriction: temperature drop across the filter drier (more than 3 °F = plugged), then the TXV','Subcooling against the number on the unit: well under it, look for a low charge']);
  } else if(up&&(txv?under:!over)){
    say(fault,txv?'high superheat · low subcooling':'high superheat','Low charge',txv?`Superheat ${shN} °F, subcooling ${scN} °F. Starved coil with little liquid in the condenser.`:`Superheat ${shN} °F${tgt}, subcooling ${scN} °F. ${tsh==null?unsure:tshRaw<5?'Starved coil. Charge this one by weight.':'Starved coil, and a piston is charged by superheat.'}`,[warm,cool,txv?'Subcooling against the number on the unit: close to it, look for a restriction instead':null,txv?coil:null,...leak]);
  } else if(up){
    say(fault,over?'high superheat · high subcooling':'high superheat','Restriction',over?`Liquid is backing up behind something. Subcooling ${scN} °F with superheat ${shN} °F.${!txv&&wb==null?' '+unsure:''}`:`Subcooling ${scN} °F with superheat ${shN} °F. Liquid in the condenser but a starved coil points to a restriction between them.`,[warm,cool,txv?'Subcooling against the number on the unit: well under it, look for a low charge instead':null,txv?coil:null,...drier]);
  } else if(loS&&(shLo||sh==null)&&!hiH&&!lone){ pat='Low suction · low superheat';pill='warn';
    if(heat)push('warn','Outdoor coil starved of air',`Outdoor coil sat ${fmt(est)} °F, ${fmt(split)} °F below the outdoor air. The outdoor coil is the evaporator in heating and it is not picking up heat.`,['Frost or ice on the outdoor coil: defrost board, defrost sensor/thermostat, time setting','Outdoor fan: capacitor, motor, blade','Dirty outdoor coil, snow or leaves against it','Never read a heat pump in heating during or right after a defrost cycle']);
    else push('warn','Low airflow across the coil',`Evap sat ${fmt(est)} °F with return-to-coil split of ${fmt(split)} °F. The coil is cold but not enough air is crossing it.`,['Filter, blower wheel, evaporator coil, blower speed tap','Coil iced: shut down and thaw before any refrigerant reading means anything','Closed registers, collapsed flex, undersized return','Then re-check with the Runout and System screens']);
  } else if(hiS&&shLo&&scHi){ pat=head(...offP,'low superheat · high subcooling');pill='warn';
    push('warn','Overcharged or TXV flooding',`Liquid is reaching the compressor. Subcooling ${fmt(sc)} °F, superheat ${fmt(sh)} °F.`,['Recover to the nameplate charge by weight','TXV bulb loose, uninsulated, or external equalizer not connected','Blower on too high a speed for the coil']);
  } else if(hiH&&scHi){ pat='High head · high subcooling';pill='bad';
    push('bad','Overcharge or non-condensables',`Condensing ${fmt(coa)} °F over ambient with ${fmt(sc)} °F subcooling.`,['Air in the system: with the unit off and equalized to ambient, pressure above the PT value for ambient temp = non-condensables','Overcharge: recover to nameplate weight','Was the system evacuated to 500 microns?']);
  } else if(hiH){ pat='High head';pill='bad';
    if(heat)push('bad','Indoor coil not rejecting heat',`Condensing ${fmt(coa)} °F over the return air${sc!=null?' with normal subcooling':''}. In heating the indoor coil is the condenser, so this is almost always indoor airflow.`,['Filter, blower speed tap, dirty indoor coil, closed registers','Heat pump blower should run on its cooling speed or higher in heat','Auxiliary heat staged on at the same time will also raise head','Restricted liquid line or check valve']);
    else push('bad','Condenser not rejecting heat',`Condensing ${fmt(coa)} °F over ambient${sc==null?'':under?' with low subcooling':' with normal subcooling'}.`,['Dirty condenser coil (wash from inside out)','Condenser fan: capacitor, motor, blade, rotation','Recirculated hot air: clearance, fence, second unit blowing into it','Restricted discharge or liquid line']);
  } else if(nLo&&over&&!loS&&!loH){
    if(txv)say('warn','low superheat · high subcooling','Overcharged or TXV flooding',`Liquid is reaching the compressor. Subcooling ${scN} °F, superheat ${shN} °F.`,[cool,'Subcooling over the number on the unit: recover to the nameplate charge by weight','TXV bulb loose, uninsulated, or external equalizer not connected']);
    else say('warn','low superheat · high subcooling','Overcharged',`Subcooling ${scN} °F, superheat ${shN} °F${tgtLo}. Too much refrigerant for the air across the coil.`,['Recover to the nameplate charge by weight','Then the piston: wrong size or not seated']);
  } else if(nLo){
    say('warn','low superheat','Superheat is low',txv?`Superheat ${shN} °F. Flooded coil: more refrigerant than the air across it can boil off. Near 0, liquid reaches the compressor.`:shN<5?`Superheat ${shN} °F${tgtLo}. Under 5 is too low on any piston: liquid can reach the compressor.`:notOver?`Superheat ${shN} °F${tgtLo}. Flooded coil: more refrigerant than the air across it can boil off.`:`Superheat ${shN} °F${tgtLo}: too much refrigerant for the air across the coil.`,
      ['Airflow first: filter, blower wheel, evaporator coil, blower speed tap',
       sc==null?'Add liquid line temperature':null,
       txv||notOver?null:tsh!=null&&tshRaw>=5?`Then too much refrigerant: recover until superheat is up to ${tsh} °F`:'Then too much refrigerant: recover to the nameplate charge by weight',
       txv?'Then the TXV: bulb loose or uninsulated, equalizer not connected, valve stuck open':'Then the piston: wrong size or not seated']);
  } else if(!heat&&txv&&!nHi&&under&&!hiS){
    say('warn','low subcooling','Subcooling is low',`Subcooling ${scN} °F. Compare it with the subcooling number on the unit first, each unit has its own. Well under it usually means a low charge.`,[sh==null?addS:null,loS?air:null,lone?'Coil iced: shut down and thaw before any refrigerant reading means anything':null,cool,...leak]);
  } else if(!heat&&txv&&!nHi&&over&&!loH){
    say('warn','high subcooling','Subcooling is high',`Subcooling ${scN} °F. Compare it with the subcooling number on the unit first, each unit has its own. ${loS?'With low suction too, check airflow and the filter drier before taking refrigerant out.':'Well over it usually means too much refrigerant.'}`,[sh==null?addS:null,loS?air:null,cool,drier[0],loS?null:'Recover to the nameplate charge by weight']);
  } else if(apHi||disHi){ pat='Compressor overloaded';pill='warn';motor('Pressures are close to normal, so look at voltage and the compressor itself.');
  } else if(loS||hiS||loH){ pat=head(...offP);pill='warn';
    push('warn','Mixed pattern',`Evap sat ${fmt(est)} °F, condensing ${fmt(coa)} °F over ambient. The pressures are off but superheat and subcooling don\'t point one way yet.`,[...again,sh==null?'Add suction line temperature':null,sc==null?'Add liquid line temperature':null,'Re-check after 15 minutes of steady run with the condenser clean and the filter in','Confirm outdoor temperature was taken in the shade at the condenser inlet'].filter(Boolean));
  } else { pat='Pressures in range';pill='good';
    push('good','Refrigerant side looks normal',`Evap ${fmt(est)} °F, condensing ${fmt(coa)} °F over ambient, lift ${fmt(lift)} °F.${S.dt>0&&S.dt<dtLo?' ΔT of '+S.dt+' °F is low for these pressures'+(wb!=null?' even after the humidity correction':'')+', so look at airflow and duct losses, not the charge.':S.dt>0&&S.dt>dtHi?' ΔT of '+S.dt+' °F is high, which usually means low airflow across the coil.':''}${!heat&&apLo?` Amps at ${fmt(ap)}% of RLA are low for this head pressure, ${slow?'as they can be at low speed':'so check the clamp and the RLA'}.`:''}`,[near&&ap==null?'If it isn\'t keeping up, add compressor amps and RLA':null,'If the complaint is comfort, go to the System and Runout screens','If it short-cycles, check thermostat location, pressure switches, float switch','Verify with superheat and subcooling if they were not entered'].filter(Boolean));
  }
  if(heat)push('warn','Heating-mode readings','Charge a heat pump in heating only by the manufacturer\'s heating chart (or weigh it in). Superheat and subcooling targets here are rough; the pressure pattern and the temperature rise are the useful part.');
  if(S.meter==='piston'&&wb==null&&!heat)push('warn','Add return wet bulb','On a piston, the right superheat depends on indoor wet bulb and outdoor temp. Without it the app can only use a wide 5–25 window.');
  if(sh==null||sc==null)push('warn','Add line temperatures','Suction and liquid line temperatures turn this from a pattern into a diagnosis. Clamp both at the condenser service valves.');
  if(ap==null&&comp)push('warn','Add compressor amps and RLA','Amps against RLA is the single reading that proves a compressor is or is not working.');
  drawGauges(S.psuc,expS,S.phead,expH);
  const hbar=(label,val,lo,hi,max)=>val==null?'':`<div class="hbar"><div class="t"><span>${label}</span><b>${fmt(val)} °F</b></div><div class="r"><i class="z" style="left:${lo/max*100}%;width:${(hi-lo)/max*100}%"></i><i class="m" style="left:${Math.min(99,Math.max(0,val/max*100))}%"></i></div></div>`;
  $('shsc').innerHTML=hbar('Superheat'+(S.meter==='txv'?' · target 8–14':tsh!=null?' · target '+fmt(tsh)+' ±5':' · piston: enter wet bulb'),sh,shLoT,shHiT,40)+hbar('Subcooling · target 8–14',sc,8,14,30)+(S.dt>0?hbar('ΔT · target '+fmt(dtLo)+'–'+fmt(dtHi),S.dt,dtLo,dtHi,30):'');
  $('dPattern').textContent=pat;$('dPill').className='pill '+pill;$('dPill').textContent={good:'Normal',warn:'Check',bad:'Fault'}[pill];
  $('dDiag').innerHTML=C.map(c=>`<div class="cause ${c[0]}"><h3>${c[1]}</h3><p>${c[2]}</p>${c[3]?'<ul>'+c[3].map(x=>'<li>'+x+'</li>').join('')+'</ul>':''}</div>`).join('');
  renderComm();renderPT();
}
