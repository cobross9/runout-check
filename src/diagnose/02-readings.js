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
  ['psuc','phead','odt','rat','rwb','tsuc','tliq','tdis','camp','rla','lra','inrush','dt','cRated','cMeas','cAmps','cVolts','gIn','gSec','gHv','gRise','gRiseLo','gRiseHi'].forEach(k=>{if(document.activeElement!==$(k))$(k).value=S[k]});
  renderGas();
  $('modeGroup').style.display=S.sysType==='hp'?'':'none';
  {const r=PTD[refKey()];$('refrNote').textContent=r.name+': '+r.hint+'. '+(r.d?'Blend with glide — superheat uses the dew point, subcooling uses the bubble point; the app does that for you.':'Near-azeotropic, one PT line.')+' Read the refrigerant off the outdoor unit data plate, never assume by age alone.'}
  if(!renderDiag.folded){renderDiag.folded=1;if(S.cRated>0)$('foldCap').open=true;if(S.gIn>0||S.gSec>0||S.gRise>0)$('foldGas').open=true}
  const heat=S.sysType==='hp'&&S.mode==='heat';
  renderCapTest();
  if(S.psuc<20||S.phead<60){$('dPattern').textContent='Enter pressures';$('dPill').className='pill warn';$('dPill').textContent='Waiting';$('dEst').textContent='—';$('dCst').textContent='—';$('dLift').textContent='—';$('dNums').innerHTML='';$('dDiag').innerHTML='<p class="note">Suction and head pressure are needed first.</p>';$('gauges').innerHTML='';$('shsc').innerHTML='';renderComm();renderPT();return}
  const est=satT(S.psuc,'dew'),cst=satT(S.phead,'bubble'),lift=cst-est;
  // In heating the outdoor coil evaporates and the indoor coil condenses, so the air references swap.
  const coa=heat?cst-S.rat:cst-S.odt, split=heat?S.odt-est:S.rat-est;
  const sh=S.tsuc>0?S.tsuc-est:null,sc=S.tliq>0?cst-S.tliq:null,ap=(S.camp>0&&S.rla>0)?S.camp/S.rla*100:null;
  const wb=!heat&&S.rwb>0&&S.rwb<S.rat?S.rwb:null;
  // Piston target superheat (fixed-orifice chart approximation): (3·WB − 80 − OD)/2. Under 5 means conditions are too humid-cold to charge by superheat.
  const tshRaw=wb!=null?(3*wb-80-S.odt)/2:null, tsh=tshRaw==null?null:Math.min(40,Math.max(5,Math.round(tshRaw)));
  const shLoT=S.meter==='txv'?8:(tsh!=null?tsh-5:5), shHiT=S.meter==='txv'?14:(tsh!=null?tsh+5:25);
  // Target ΔT from return dry bulb / wet bulb (fit of the standard 400 cfm/ton chart): 12.2 + 0.66·DB − 0.70·WB
  const tdt=wb!=null?Math.min(26,Math.max(12,12.2+0.66*S.rat-0.7*wb)):null, dtLo=heat?20:tdt!=null?tdt-3:14, dtHi=heat?35:tdt!=null?tdt+3:20;
  $('dEst').textContent=fmt(est);$('dCst').textContent=fmt(cst);$('dLift').textContent=fmt(lift);
  const expS=heat?[satP(S.odt-30,'dew'),satP(S.odt-18,'dew')]:[satP(S.rat-40,'dew'),satP(S.rat-33,'dew')],expH=heat?[satP(S.rat+32,'bubble'),satP(S.rat+48,'bubble')]:[satP(S.odt+15,'bubble'),satP(S.odt+30,'bubble')];
  const rows=heat
    ?[['Expected in heating at '+S.odt+' °F out / '+S.rat+' °F return',fmt(expS[0])+'–'+fmt(expS[1])+' / '+fmt(expH[0])+'–'+fmt(expH[1])+' psig'],['Outdoor coil saturation (18–30 below outdoor)',fmt(est)+' °F'],['Outdoor air minus evap sat (18–30 normal)',fmt(split)+' °F'],['Indoor condensing over return air (30–50 normal)',fmt(coa)+' °F'],['Lift, cond minus evap (70–100 normal)',fmt(lift)+' °F']]
    :[['Expected at '+S.odt+' °F out / '+S.rat+' °F return',fmt(expS[0])+'–'+fmt(expS[1])+' / '+fmt(expH[0])+'–'+fmt(expH[1])+' psig'],['Evaporator saturation (35–45 normal)',fmt(est)+' °F'],['Return air minus evap sat (30–40 normal)',fmt(split)+' °F'],['Condensing over ambient (15–30 normal)',fmt(coa)+' °F'],['Lift, cond minus evap (60–80 normal)',fmt(lift)+' °F']];
  if(tsh!=null&&S.meter==='piston')rows.push(['Target superheat at '+wb+' °F WB / '+S.odt+' °F out',(tshRaw<5?'under 5 — too humid/cool to charge by superheat; charge by weight':fmt(tsh)+' °F (±5)')]);
  if(sh!=null)rows.push(['Superheat ('+(S.meter==='txv'?'8–14':tsh!=null?(tshRaw<5?'chart target under 5':'target '+fmt(tsh)):'enter wet bulb for a target')+')',fmt(sh)+' °F']);
  if(tdt!=null)rows.push(['Target ΔT at '+S.rat+' °F DB / '+wb+' °F WB',fmt(tdt)+' °F (±3)']);
  if(sc!=null)rows.push(['Subcooling (8–14 on a TXV)',fmt(sc)+' °F']);
  if(ap!=null)rows.push(['Compressor amps vs RLA (60–90%)',fmt(ap)+'%']);if(S.inrush>0)rows.push([S.lra>0?'Starting amps vs nameplate LRA':'Starting amps (inrush)',fmt(S.inrush,S.inrush<20?1:0)+' A'+(S.lra>0?' · '+fmt(S.inrush/S.lra*100)+'%':'')]);// (v161)
  if(S.tdis>0)rows.push(['Discharge line (150–220)',fmt(S.tdis)+' °F']);
  if(S.dt>0)rows.push([(heat?'Temperature rise (':'Supply/return ΔT (')+fmt(dtLo)+'–'+fmt(dtHi)+')',fmt(S.dt)+' °F']);
  $('dNums').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  const hiS=heat?split<12:est>48,loS=heat?split>35:est<33,hiH=heat?coa>52:coa>30,loH=heat?coa<25:coa<14,shHi=sh!=null&&sh>shHiT+4,shLo=sh!=null&&sh<shLoT-3,scHi=sc!=null&&sc>16,scLo=sc!=null&&sc<5,apLo=ap!=null&&ap<60,apHi=ap!=null&&ap>100,disLo=S.tdis>0&&S.tdis<150,disHi=S.tdis>0&&S.tdis>225;
  const C=[];let pat='Normal',pill='good';
  const push=(sev,title,why,checks)=>C.push([sev,title,why,checks]);
  if(hiS&&loH){ pat='High suction · low head';pill='bad';
    push('bad','Compressor is not doing full work',`Evap sat ${fmt(est)} °F with only ${fmt(lift)} °F of lift. Refrigerant is moving but not being compressed hard enough. A TXV cannot cause or fix this.${apLo?' Amps at '+fmt(ap)+'% of RLA confirm it.':''}${disLo?' Discharge line is cool, which confirms it.':''}`,
      [String(S.stages)==='2'||S.stages==='u'?'Two-stage unit stuck in low stage: solenoid plug on the compressor, 24 V to it on a full call, Y2 wired, board set for the thermostat type':null,
       S.stages==='v'||S.stages==='u'?'Inverter limited to low speed: drive fault code, outdoor sensor, thermostat max-capacity setting':null,
       'Wrong or undersized replacement compressor: model on the compressor vs the unit data plate',
       'Internal relief stuck open after a high-head event: amps low, discharge cool, pressures equalize in seconds at shutdown',
       S.sysType==='hp'?'Reversing valve bypassing: more than 3–5 °F between the suction line from the coil and the line leaving the valve':null,
       'Capacity mismatch: condenser tonnage vs coil and blower setting',
       '3-phase scroll running backward (light commercial): loud, swap two legs'].filter(Boolean));
  } else if(loS&&shHi&&!scHi){ pat='Low suction · high superheat';pill='bad';
    push('bad','Low charge',`Evap sat ${fmt(est)} °F, superheat ${sh!=null?fmt(sh):'—'} °F${sc!=null?', subcooling '+fmt(sc):''}. Starved coil with little liquid in the condenser.`,['Leak search: Schraders, flares, coil U-bends, line set','Weigh the charge in after the repair, never top off by pressure alone']);
  } else if(loS&&shHi&&scHi){ pat='Low suction · high superheat · high subcooling';pill='bad';
    push('bad','Restriction',`Liquid is backing up behind something. Subcooling ${fmt(sc)} °F with superheat ${fmt(sh)} °F.`,['Temperature drop across the filter drier (more than 3 °F = plugged)','TXV screen, stuck valve, lost bulb charge (warm bulb, valve closed)','Kinked or crushed liquid line, piston installed backward']);
  } else if(loS&&(shLo||sh==null)&&!hiH){ pat='Low suction · low superheat';pill='warn';
    if(heat)push('warn','Outdoor coil starved of air',`Outdoor coil sat ${fmt(est)} °F, ${fmt(split)} °F below the outdoor air. The outdoor coil is the evaporator in heating and it is not picking up heat.`,['Frost or ice on the outdoor coil: defrost board, defrost sensor/thermostat, time setting','Outdoor fan: capacitor, motor, blade','Dirty outdoor coil, snow or leaves against it','Never read a heat pump in heating during or right after a defrost cycle']);
    else push('warn','Low airflow across the coil',`Evap sat ${fmt(est)} °F with return-to-coil split of ${fmt(split)} °F. The coil is cold but not enough air is crossing it.`,['Filter, blower wheel, evaporator coil, blower speed tap','Coil iced: shut down and thaw before any refrigerant reading means anything','Closed registers, collapsed flex, undersized return','Then re-check with the Runout and System screens']);
  } else if(hiS&&shLo&&scHi){ pat='High suction · low superheat · high subcooling';pill='warn';
    push('warn','Overcharged or TXV flooding',`Liquid is reaching the compressor. Subcooling ${fmt(sc)} °F, superheat ${fmt(sh)} °F.`,['Recover to the nameplate charge by weight','TXV bulb loose, uninsulated, or external equalizer not connected','Blower on too high a speed for the coil']);
  } else if(hiH&&scHi){ pat='High head · high subcooling';pill='bad';
    push('bad','Overcharge or non-condensables',`Condensing ${fmt(coa)} °F over ambient with ${fmt(sc)} °F subcooling.`,['Air in the system: with the unit off and equalized to ambient, pressure above the PT value for ambient temp = non-condensables','Overcharge: recover to nameplate weight','Was the system evacuated to 500 microns?']);
  } else if(hiH){ pat='High head';pill='bad';
    if(heat)push('bad','Indoor coil not rejecting heat',`Condensing ${fmt(coa)} °F over the return air${sc!=null?' with normal subcooling':''}. In heating the indoor coil is the condenser, so this is almost always indoor airflow.`,['Filter, blower speed tap, dirty indoor coil, closed registers','Heat pump blower should run on its cooling speed or higher in heat','Auxiliary heat staged on at the same time will also raise head','Restricted liquid line or check valve']);
    else push('bad','Condenser not rejecting heat',`Condensing ${fmt(coa)} °F over ambient${sc!=null?' with normal subcooling':''}.`,['Dirty condenser coil (wash from inside out)','Condenser fan: capacitor, motor, blade, rotation','Recirculated hot air: clearance, fence, second unit blowing into it','Restricted discharge or liquid line']);
  } else if(apHi||disHi){ pat='Compressor overloaded';pill='warn';
    push('warn','Compressor running hot or high amps',`${apHi?'Amps '+fmt(ap)+'% of RLA. ':''}${disHi?'Discharge '+fmt(S.tdis)+' °F. ':''}Pressures are close to normal, so look at voltage and the compressor itself.`,['Supply voltage under load, loose lugs, bad contactor pole','Run capacitor out of tolerance','Low superheat with liquid return washing out oil, or very high superheat overheating the motor','Hard-start kit masking a failing compressor']);
  } else if(loS||hiS||loH){ pat=[loS?'Low suction':hiS?'High suction':null,loH?'Low head':null].filter(Boolean).join(' · ');pill='warn';
    push('warn','Mixed pattern',`Evap sat ${fmt(est)} °F, condensing ${fmt(coa)} °F over ambient. The pressures are off but superheat and subcooling don\'t point one way yet.`,[sh==null?'Add suction line temperature':null,sc==null?'Add liquid line temperature':null,'Re-check after 15 minutes of steady run with the condenser clean and the filter in','Confirm outdoor temperature was taken in the shade at the condenser inlet'].filter(Boolean));
  } else { pat='Pressures in range';pill='good';
    push('good','Refrigerant side looks normal',`Evap ${fmt(est)} °F, condensing ${fmt(coa)} °F over ambient, lift ${fmt(lift)} °F.${S.dt>0&&S.dt<dtLo?' ΔT of '+S.dt+' °F is low for these pressures'+(wb!=null?' even after the humidity correction':'')+', so look at airflow and duct losses, not the charge.':S.dt>0&&S.dt>dtHi?' ΔT of '+S.dt+' °F is high, which usually means low airflow across the coil.':''}`,['If the complaint is comfort, go to the System and Runout screens','If it short-cycles, check thermostat location, pressure switches, float switch','Verify with superheat and subcooling if they were not entered']);
  }
  if(heat)push('warn','Heating-mode readings','Charge a heat pump in heating only by the manufacturer\'s heating chart (or weigh it in). Superheat and subcooling targets here are rough; the pressure pattern and the temperature rise are the useful part.');
  if(S.meter==='piston'&&wb==null&&!heat)push('warn','Add return wet bulb','On a piston, the right superheat depends on indoor wet bulb and outdoor temp. Without it the app can only use a wide 5–25 window.');
  if(sh==null||sc==null)push('warn','Add line temperatures','Suction and liquid line temperatures turn this from a pattern into a diagnosis. Clamp both at the condenser service valves.');
  if(ap==null&&(hiS&&loH))push('warn','Add compressor amps and RLA','Amps against RLA is the single reading that proves a compressor is or is not working.');
  drawGauges(S.psuc,expS,S.phead,expH);
  const hbar=(label,val,lo,hi,max)=>val==null?'':`<div class="hbar"><div class="t"><span>${label}</span><b>${fmt(val)} °F</b></div><div class="r"><i class="z" style="left:${lo/max*100}%;width:${(hi-lo)/max*100}%"></i><i class="m" style="left:${Math.min(99,Math.max(0,val/max*100))}%"></i></div></div>`;
  $('shsc').innerHTML=hbar('Superheat'+(S.meter==='txv'?' · target 8–14':tsh!=null?' · target '+fmt(tsh)+' ±5':' · piston: enter wet bulb'),sh,shLoT,shHiT,40)+hbar('Subcooling · target 8–14',sc,8,14,30)+(S.dt>0?hbar('ΔT · target '+fmt(dtLo)+'–'+fmt(dtHi),S.dt,dtLo,dtHi,30):'');
  $('dPattern').textContent=pat;$('dPill').className='pill '+pill;$('dPill').textContent={good:'Normal',warn:'Check',bad:'Fault'}[pill];
  $('dDiag').innerHTML=C.map(c=>`<div class="cause ${c[0]}"><h3>${c[1]}</h3><p>${c[2]}</p>${c[3]?'<ul>'+c[3].map(x=>'<li>'+x+'</li>').join('')+'</ul>':''}</div>`).join('');
  renderComm();renderPT();
}
