/* Client presentation: every tech panel steps away at once (the inspector, the static report, the layer pop-up, help, the parts
   tray), the drawing takes the whole screen and glides to fill it, and the air starts running; Tech Mode puts the air and the view back the
   way the tech had them (presentOn, with the airflow run, further down) */
function setShow(on,keep){on=!!on;const was=SHOW,ps=buildSel,pb=buildSub;SHOW=on;if(!SHOW)DUCTOK=false;if(SHOW&&(buildSel==='sys'||buildSel==='opt')){buildSel='';buildSub=''}$('bPick').hidden=true;if(SHOW&&!was)wkArm(keep,ps,pb);else if(!SHOW)wkDisarm();
  if(SHOW){closeHelp();closeFilt();setReport(false);const lh=$('bLockHint');if(lh)lh.hidden=true}document.body.dataset.mode=SHOW?'client':'tech';
  _spot.reframe=spotOn();renderBuild();if(on!==was&&typeof presentOn==='function')presentOn(on)}
function stepIssue(d){const iss=AppCore&&AppCore.scenario==='after'?AppCore.issuesBefore():issues();if(!iss.length)return;let i=iss.findIndex(x=>x.sel===buildSel&&(x.sub||'')===buildSub);i=i<0?(d>0?0:iss.length-1):(i+d+iss.length)%iss.length;selectTarget(iss[i].sel,iss[i].sub)}
function bTopSync(){const n=issues().length,b=$('bIssN');b.textContent=n||'';b.hidden=!n;syncCore()}
