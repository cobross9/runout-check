/* ---------------- System render ---------------- */
function renderSystem(){
  ['sup','ret','fdrop','cdrop','rated','tons','bcfm','bset','satemp'].forEach(k=>{if(document.activeElement!==$(k))$(k).value=S[k]});
  $('gZone').classList.toggle('dim',S.zones<=1);
  const sup=S.sup,ret=S.ret,tesp=sup+ret,pctR=tesp/S.rated*100;
  $('sTesp').textContent=fmt(tesp,2);
  $('tRet').textContent=fmt(ret,2)+'"';$('tSup').textContent=fmt(sup,2)+'"';$('tPct').textContent=fmt(pctR)+'%';
  const fd=Math.min(S.fdrop,ret),cd=Math.min(S.cdrop,ret-fd),rd=Math.max(0,ret-fd-cd);
  const seg=(c,v)=>tesp>0?`<i class="${c}" style="width:${v/tesp*100}%"></i>`:'';
  $('sBar').innerHTML=seg('r',rd)+seg('f',fd)+seg('c',cd)+seg('s',sup);
  drawPmap(ret,fd,cd,sup);
  if(document.activeElement!==$('supR'))$('supR').value=S.sup;if(document.activeElement!==$('retR'))$('retR').value=S.ret;

  const causes=[];let status='good',label='In range';
  const flowTarget=S.tons*S.cfmTon;
  let flowNote='';
  if(S.bcfm>0){const per=S.bcfm/S.tons;flowNote=`Blower table says ${fmt(S.bcfm)} CFM = ${fmt(per)} CFM/ton (target ${S.cfmTon}). `;if(per<S.cfmTon*0.9)flowNote+='Low airflow confirmed.';else if(per>S.cfmTon*1.15)flowNote+='More than needed; check the speed tap or dehumidification setting.';else flowNote+='Airflow is in range.'}
  else flowNote=`Target airflow ${fmt(flowTarget)} CFM for ${S.tons} tons at ${S.cfmTon}/ton. Enter the blower-table CFM at ${fmt(tesp,2)}" to confirm.`;
  const asp=tesp-S.fdrop-S.cdrop-0.09; flowNote+=` Static left for ducts after components (Manual D ASP): ${fmt(Math.max(0,asp),2)}"; Manual D wants 0.15–0.35.`;
  $('sFlow').textContent=flowNote;

  if(tesp>S.rated*1.2){
    status='bad';label='High static';
    if(ret>sup*1.5)causes.push(['bad','Return side is choking the blower',`${fmt(ret/tesp*100)}% of the static is on the return. The blower is working hard but the air can't get in.`,['Filter: replace it; check the drop again (over 0.20" is too much)','Evaporator coil: pull the panel and look; a wet, matted coil is common','Return duct: undersized, crushed flex, collapsed board, or a closed return grille','Blower wheel: packed with dirt']]);
    else if(sup>ret*1.5)causes.push(['bad','Supply side is restricted',`${fmt(sup/tesp*100)}% of the static is on the supply. The blower can get air in but can't push it out.`,['Dampers closed at the plenum or in the trunk','Crushed or kinked trunk, undersized supply trunk','Too few supply runs for the tonnage','Plenum built too small or takeoffs too close together']]);
    else causes.push(['bad','Both sides restricted',`Static is split evenly but the total is ${fmt(pctR)}% of rated. The whole duct system is undersized for this blower, or a high-MERV filter plus a small coil are stacking up.`,['Filter and coil drops first','Measure the trunk and return sizes against the tonnage','Blower speed may be set too high for the ducts']]);
    if(S.fdrop>0.2)causes.push(['warn','Filter drop is '+fmt(S.fdrop,2)+'"','Over 0.20" is a restrictive filter. Replace it or move to a 4" media cabinet.']);
    if(S.cdrop>0.3)causes.push(['warn','Coil drop is '+fmt(S.cdrop,2)+'"','Over 0.30" dry means a dirty or undersized coil. Clean it and re-measure.']);
  } else if(tesp<0.2){
    status='bad';label='Low static';
    if(sup<0.1)causes.push(['bad','Supply pressure is escaping or not being made',`Only ${fmt(sup,2)}" in the plenum. Either the blower isn't moving air or the supply side is open.`,['Blower: speed tap, ECM setting, capacitor, amps, wheel direction','Attic: a runout blown off the plenum collar, a collapsed junction box, a split trunk','Plenum seams and takeoff collars leaking','Many short runs with no dampers dumping the pressure']]);
    else causes.push(['warn','Blower is moving less air than it should','Total static is low with a reasonable plenum reading. The blower is on a low speed or the return is very open.',['Check the blower speed tap or ECM profile','Confirm the filter is in place','Look for a return leak pulling attic air']]);
  } else {
    if(sup<0.15){status='warn';label='Weak supply';causes.push(['warn','Plenum static is on the low side',`${fmt(sup,2)}" in the plenum with ${fmt(tesp,2)}" total. Far runs will come up short even if the ducts are fine.`,['Return is taking most of the pressure: filter, coil, return size','Supply leaks in the attic','Close dampers on short runs to push pressure to the far ones']]);}
    else causes.push(['good','System static looks normal',`${fmt(tesp,2)}" total, ${fmt(sup,2)}" in the plenum. If one room is short, the problem is in that run. Use the Runout screen.`]);
    if(S.fdrop>0.2)causes.push(['warn','Filter drop is '+fmt(S.fdrop,2)+'"','Still restrictive. Replace it or go to a 4" media cabinet.']);
    if(pctR>100){status='warn';label='Over rated';causes.push(['warn','Above the blower\'s rated static',`${fmt(pctR)}% of rated. A PSC blower is losing airflow here; an ECM is holding CFM at the cost of watts and motor life.`]);}
    else if(pctR>70)causes.push(['warn','Past the Manual D design point',`Manual D sizes ducts at 70% of the blower\'s maximum static; this system is at ${fmt(pctR)}%. It runs, but there is little margin for a dirty filter or coil.`]);
  }
  if(S.zones>1){
    const zn=S.zones+'-zone system';
    if(S.zcall==='one'){
      causes.unshift(['warn','Readings taken with one zone calling',`On a ${zn} the whole blower is pushing into part of the ducts. Static is expected to climb; the bypass should be opening about now. For a baseline, open every zone (or call all of them) and read again.`]);
      if(S.bypass==='baro'&&tesp>S.bset+0.1)causes.push(['bad','Static is above the bypass setpoint',`${fmt(tesp,2)}" with the bypass set at ${fmt(S.bset,2)}". Either the bypass is undersized, stuck, or set too high. Check that the damper swings freely and that it is sized for the smallest zone's missing CFM.`]);
      if(S.bypass==='baro'&&tesp<S.bset-0.1&&sup<0.12)causes.push(['warn','Bypass may be dumping too much',`Static is low with one zone calling, which fits a bypass that opens too easily or is oversized. The calling zone gets less air than it should and the return air gets cold.`]);
    }
    if(S.bypass==='baro'){
      causes.push(['warn','Bypass side effects to check',`Bypassed air goes back across the coil already cold. With one zone calling: supply temp drops, suction pressure drops, and the coil can ice. ${S.satemp>0?(S.satemp<50?'Supply at '+S.satemp+' °F is too cold: raise the bypass setpoint, add a dump zone, or use blower CFM reduction instead.':'Supply at '+S.satemp+' °F is acceptable.'):'Measure supply air temp with the smallest zone calling alone.'}`,['Bypass damper swings free, weight or spring set to '+fmt(S.bset,2)+'"','Low-temp or freeze stat present and wired to the zone panel','Zone panel staging: single-stage compressor on a small zone is the usual icing case','Return air temp with one zone calling (bypass makes it cold)']]);
    } else if(S.bypass==='dump'){
      causes.push(['good','Dump zone instead of bypass','Excess air goes to a hallway or large room, so the coil sees real return air. Confirm the dump zone damper actually opens when a small zone calls alone.']);
    } else {
      causes.push(['warn','No bypass: airflow reduction only','Works only with an ECM blower and a zone panel that cuts CFM per zone, and only if the compressor can stage down. Verify the panel\'s capacity settings and the minimum CFM per zone.']);
    }
    causes.push(['warn','Room short in one zone only?','Check in this order before touching the ducts.',['Zone damper stuck closed or actuator failed: look for 24 V at the motor and watch it move','Damper set to a minimum-open position by design','Zone panel calling the wrong zone, or thermostat wires swapped','Then check that run on the Runout screen with the zone damper set to match']]);
  }
  $('sPill').className='pill '+status;$('sPill').textContent=label;
  $('sDiag').innerHTML=causes.map(c=>`<div class="cause ${c[0]}"><h3>${c[1]}</h3><p>${c[2]}</p>${c[3]?'<ul>'+c[3].map(x=>'<li>'+x+'</li>').join('')+'</ul>':''}</div>`).join('');
}

