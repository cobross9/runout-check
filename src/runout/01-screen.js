/* ---------------- Runout render ---------------- */
function renderRunout(){
  S.collar='plenum';$('fDia').classList.toggle('dim',S.mat==='rect');$('fRect').classList.toggle('dim',S.mat!=='rect');
  $('gFlex').classList.toggle('dim',S.mat!=='flex');$('gHang').classList.toggle('dim',S.mat!=='flex');
  $('gTrunk').classList.toggle('dim',S.path==='plenum');
  $('gWyes').classList.toggle('dim',S.path!=='wye');$('gLast').classList.toggle('dim',S.path!=='wye');
  $('gDown').classList.toggle('dim',S.path!=='trunk');
  ['tdia','tlen','tcfm'].forEach(id=>$(id).closest('.field').classList.toggle('dim',S.path==='trunk'));
  document.querySelector('.chips[data-key="tcond"]').closest('.group').classList.toggle('dim',S.path==='trunk');
  $('tdia').value=S.tdia;$('tcfmHint').textContent=S.tcfm>0?'All the runs it feeds added up.':'0 = assume 4× this run = '+(S.cfm*4)+' CFM.';
  $('lbBend1').textContent=S.mat==='flex'?'Gentle 90° (R/D 2+)':'Smooth 90° elbow';
  $('lbBend2').textContent=S.mat==='flex'?'Tight 90° (R/D 1)':'Adjustable 90° elbow';
  $('stretchNote').textContent=flexCondition().label;
  ['kinks','down','wyes','bend1','bend2','bend45'].forEach(k=>$(k).value=S[k]);
  ['cfm','len','cut','rw','rh','fr','avail','kink','boardf','reg','tlen','tcfm'].forEach(k=>{if(document.activeElement!==$(k))$(k).value=S[k]});
  $('dia').value=S.dia;

  const inst=solve(true),clean=solve(false),pct=inst.Q/S.cfm*100;
  $('rDeliv').textContent=fmt(inst.Q);$('rTarget').textContent=fmt(S.cfm)+' CFM';$('rClean').textContent=fmt(clean.Q)+' CFM';
  $('rAvail').textContent=fmt(S.avail,2)+'"';$('rVel').textContent=fmt(inst.Q/area())+' fpm';
  const pill=$('rPill');let cls='good',txt=fmt(pct)+'% of target';
  if(pct<70){cls='bad';txt='Starved · '+fmt(pct)+'%'}else if(pct<90){cls='warn';txt='Low · '+fmt(pct)+'%'}else if(pct>130){cls='warn';txt='Over · '+fmt(pct)+'%'}
  pill.className='pill '+cls;pill.textContent=txt;
  const scale=Math.max(S.cfm*1.5,inst.Q,clean.Q)||1;
  $('rBar').style.width=Math.min(100,inst.Q/scale*100)+'%';$('rMark').style.left=Math.min(99,S.cfm/scale*100)+'%';
  $('rZone').style.left=(S.cfm*0.9/scale*100)+'%';$('rZone').style.width=(S.cfm*0.4/scale*100)+'%';

  drawRun(inst);
  // numbers table
  const D=diamEq();
  const rows=[
    ['Equivalent diameter',fmt(D,1)+' in'],
    ['Clean '+(S.mat==='flex'?'flex':S.mat==='board'?'duct board':'metal')+' capacity at '+S.fr+' IWC/100',fmt(cfmAt(S.fr/matK(),D))+' CFM'],
    ['Velocity at target',fmt(S.cfm/area())+' fpm'],
    ['Straight length (span)',fmt(S.len)+' ft'],
    ...(inst.mult>1?[['Flex condition multiplier (Appendix 16)','×'+fmt(inst.mult,2)+' → '+fmt(inst.len)+' ft']]:[]),
    ...inst.f.parts.map(p=>['· '+p[0],p[1]+' ft']),
    ['Total equivalent length, as installed <button class="q" data-q="tel" aria-expanded="false" aria-label="what is TEL">?</button>',fmt(inst.tel)+' ft','total'],
    ['Total equivalent length, installed right',fmt(clean.tel)+' ft'],
    ['Material friction factor',fmt(inst.k,2)+'× metal'],
    ...(inst.tl.dp>0?[['Trunk: '+fmt(inst.tl.Qt)+' CFM in '+S.tdia+'" flex, TEL '+fmt(inst.tl.tel)+' ft at '+fmt(inst.tl.V)+' fpm','−'+fmt(inst.tl.dp,3)+' IWC']]:[]),
    ...(S.zdamp>0?[['Zone damper','−'+fmt(S.zdamp,2)+' IWC']]:[]),
    ['Static left for the run (after trunk, dampers, register)',fmt(inst.P,3)+' IWC'],
    ['Pressure needed for target, as installed',fmt(inst.dropAtTarget,3)+' IWC','total'],
    ['Pressure needed for target, installed right',fmt(clean.dropAtTarget,3)+' IWC'],
  ];
  $('nums').innerHTML=rows.map(r=>`<tr${r[2]?' class="total"':''}><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');

  const fixes=[],base=inst.Q,keep=JSON.parse(JSON.stringify(S));
  const tryFix=(label,mut)=>{Object.assign(S,keep,mut);const q=solve(true).Q;Object.assign(S,keep);if(q-base>2)fixes.push([label,q-base,q])};
  if(S.mat==='flex'&&flexCondition().pct>4)tryFix('Cut out the excess flex and pull it tight',{stretch:1,cut:0});
  if(S.mat==='flex'&&S.sag>0)tryFix('Hang it tight, ½" per foot or less',{sag:0});
  if(S.kinks>0)tryFix('Take out the kinks',{kinks:0});
  if(S.damper>0.03)tryFix('Open the damper',{damper:0.03});
  if(S.bend2>0)tryFix('Ease the tight bends to R/D 2',{bend1:S.bend1+S.bend2,bend2:0});
  if(S.path!=='plenum'&&S.path!=='trunk'&&S.tcond>1)tryFix('Pull the trunk tight and hang it',{tcond:1});
  if(S.path==='wye'&&S.wyeLeg==='branch')tryFix('Feed this room off the straight leg instead',{wyeLeg:'main'});
  if(S.path!=='plenum'&&S.path!=='trunk'){const sz=[8,10,12,14,16,18,20],i=sz.indexOf(Number(S.tdia));if(i>=0&&i<sz.length-1)tryFix('Upsize the trunk to '+sz[i+1]+'"',{tdia:sz[i+1]})}
  if(S.zdamp>=0.5)fixes.unshift(['Zone damper stuck closed: check the actuator and zone panel',NaN,NaN]);
  if(S.zdamp===0.10)tryFix('Open the zone damper fully',{zdamp:0.03});
  if(S.boot==='end')tryFix('Use a 90° boot instead of an end boot',{boot:'b90'});
  if(S.mat!=='rect'){const sz=[4,5,6,7,8,9,10,12,14,16],i=sz.indexOf(Number(S.dia));if(i>=0&&i<sz.length-1)tryFix('Upsize to '+sz[i+1]+'"',{dia:sz[i+1]})}
  if(S.mat==='flex')tryFix('Replace with metal round, same size',{mat:'metal',stretch:1,sag:0,cut:0});
  if(S.len>10)tryFix('Shorten the run by 10 ft',{len:S.len-10});
  if(S.avail<0.15)fixes.unshift(['Fix the system first: plenum static is only '+fmt(S.avail,2)+'"',NaN,NaN]);
  if(inst.tl.dp>S.avail*0.5)fixes.unshift([inst.tl.dp>=S.avail?'The trunk alone uses more than the whole plenum static; the trunk is the problem':'The trunk eats '+fmt(inst.tl.dp/S.avail*100)+'% of the plenum static before this run starts',NaN,NaN]);
  fixes.sort((a,b)=>(isNaN(b[1])?1e9:b[1])-(isNaN(a[1])?1e9:a[1]));
  $('summary').textContent=`Runout: ${S.mat==='rect'?S.rw+'x'+S.rh+' rect':S.dia+'" '+S.mat}, ${S.len} ft, target ${S.cfm} CFM, fed ${ {plenum:'off the plenum',wye:'through '+S.wyes+' wye(s), '+S.wyeLeg+' leg',sub:'off a subplenum',trunk:'off a metal trunk'}[S.path] }. Plenum ${fmt(S.avail,2)}"${inst.tl.dp>0?', trunk loss '+fmt(inst.tl.dp,2)+'"':''}. As installed: ${fmt(inst.Q)} CFM (${fmt(pct)}%). Installed right: ${fmt(clean.Q)} CFM. TEL ${fmt(inst.tel)} ft vs ${fmt(clean.tel)} ft.`+(fixes.length?'\nFixes: '+fixes.filter(f=>!isNaN(f[1])).map(f=>f[0]+' +'+fmt(f[1])).join('; '):'');
  $('fixes').innerHTML=fixes.length?fixes.map(f=>`<div class="fix"><span>${f[0]}</span><b>${isNaN(f[1])?'<small>see System</small>':'+'+fmt(f[1])+'<small>→ '+fmt(f[2])+' CFM</small>'}</b></div>`).join(''):'<p class="note">Nothing obvious on this run. Check the register, blower speed, and total external static.</p>';
}

