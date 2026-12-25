/* ---------------- routing & events ---------------- */
function route(){if(LB.mode==='live')lblClose();// (v178) the camera is never left on behind another screen
  let h=location.hash==='#runout'?'runout':location.hash==='#equipment'?'equipment':location.hash==='#diagnose'?'diagnose':location.hash==='#system'?'system':location.hash==='#build'?'build':null;
  if(!h){try{h=localStorage.getItem('runout-tab')}catch(e){}}
  if(!['system','build','runout','equipment','diagnose'].includes(h))h='build';
  if(h!=='build'&&SHOW){SHOW=false;wkDisarm();$('bPick').hidden=true;presentOn(false)}// presenting happens on the drawing
  activeScreen=h;if(h!=='equipment'&&EQ_UI.last){EQ_UI.last=null;eqMsg()}// (v171) the Add to option sheet message stays on its screen
  try{localStorage.setItem('runout-tab',h)}catch(e){}
  $('scrSystem').hidden=h!=='system';$('scrBuild').hidden=h!=='build';$('tabBuild').setAttribute('aria-current',h==='build'?'page':'false');$('scrRunout').hidden=h!=='runout';$('scrEquip').hidden=h!=='equipment';$('scrDiag').hidden=h!=='diagnose';$('tabDiag').setAttribute('aria-current',h==='diagnose'?'page':'false');
  document.querySelectorAll('.tabbar a').forEach(a=>a.setAttribute('aria-current',a.dataset.tab===h?'page':'false'));
  $('tabSystem').setAttribute('aria-current',h==='system'?'page':'false');$('tabRunout').setAttribute('aria-current',h==='runout'?'page':'false');$('tabEquip').setAttribute('aria-current',h==='equipment'?'page':'false');
  document.body.dataset.screen=h;if(h!=='build'){closeHelp();setReport(false)}syncCore();
  render();
}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{const svg=$('bDraw').querySelector('svg');if(svg)rebadge(svg)}).catch(()=>{});
const GLOSS={
 tel:['Total equivalent length (TEL)','Straight duct length plus every fitting turned into feet of straight duct that would lose the same pressure. Manual D sizes ducts off the TEL of the longest run, not its measured length. A plenum collar alone counts as 35 ft.'],
 fr:['Friction rate','Pressure lost per 100 ft of duct, in inches of water. Manual D: available static × 100 ÷ TEL. 0.08 is a common design point, but the real number depends on the blower and the longest run.'],
 asp:['Available static pressure (ASP)','What is left of the blower\'s rated external static after the components it was not tested with (coil, filter, registers, dampers) take their share. That is the pressure that moves air through ducts and fittings. Manual D wants 0.15–0.35".'],
 tesp:['Total external static (TESP)','Supply static plus return static, measured at the air handler. It is what the blower table is read against. It is not what pushes air through one runout; the supply plenum static is.'],
 sh:['Superheat','Degrees the suction vapor is above its boiling (saturation) temperature. Proves no liquid reaches the compressor. High = starved coil; low = flooded coil.'],
 clock:['Clocking the meter','Turn off every other gas appliance, run the furnace on high fire for 5 minutes, then time one full turn of the smallest test dial on the meter. BTU/h = dial size (ft³) × gas heating value × 3600 ÷ seconds. Compare to the nameplate input; more than 5 % off means manifold pressure or orifices. Output = input × AFUE, and CFM = output ÷ (1.08 × temperature rise), the same 1.08 from the study guide.'],
 bud:['Static budget','The blower is rated for one total external static (0.5" on most residential units). The filter, coil, heat kit, transition, plenum and return ducts each take a slice. What is left is all the supply ducts get, and Manual D sizes them to that number. If nothing is left, no duct fix will work until something on the equipment side changes.'],
 cap:['Capacitor under load','µF = 2652 × amps ÷ volts, with the amps clamped on the start wire only (HERM for the compressor, FAN for the fan motor) and the volts read across the capacitor terminals while running. Most run capacitors are rated ±6 %. A dual cap is two checks: HERM side and FAN side.'],
 wb:['Wet bulb','Return air temperature read with a wet sock or a psychrometer. Lower than dry bulb; the gap tells you the humidity. Piston superheat targets and the ΔT chart both key off it. In Houston a 78 °F return is often 65–67 °F wet bulb.'],
 sc:['Subcooling','Degrees the liquid leaving the condenser is below its condensing temperature. Proves solid liquid reaches the metering device. High = liquid backing up; low = short on liquid.'],
 lift:['Lift','Condensing temperature minus evaporating temperature: the work the compressor is doing. What is normal is in the Derived table for the readings on screen: in cooling it climbs with the outdoor temperature. Less than that with a warm coil usually means the compressor is not doing full work.'],
 bypass:['Bypass damper','On a zoned system, a barometric damper from supply to return that opens when one zone calls and the static rises. It keeps the blower in range but sends cold air back across the coil, so supply temps drop and coils can ice.'],
 comp:['Flex compression','Extra flex squeezed into a span. Manual D Table A16-2: 15% compression doubles the straight-length loss, 30% triples it, 45% is 5×. Cut flex to the span and pull it tight.'],
 sag:['Sag','Flex drooping between supports. ADC allows ½" per foot. Manual D A16-1 multiplies the straight length by 1.05–1.8 depending on sag and diameter; worse than 2" per foot counts as bends.'],
 stat:['Static pressure','Pressure the air pushes on the duct walls, in inches of water column. Positive on the supply side, negative on the return. Read with a manometer and a static tip.'],
 el:['Equivalent length (EL)','Feet of straight duct that would lose the same pressure as a fitting, from Manual D Appendix 3. A plenum collar is 35, a wye branch 25, a ceiling box 35, a tight flex bend up to 20.'],
};
document.addEventListener('click',e=>{const q=e.target.closest('.q');if(!q)return;if(q.closest('summary'))e.preventDefault();const key=q.dataset.q;const open=q.getAttribute('aria-expanded')==='true';document.querySelectorAll('.def').forEach(d=>d.remove());document.querySelectorAll('.q[aria-expanded="true"]').forEach(x=>x.setAttribute('aria-expanded','false'));if(open)return;q.setAttribute('aria-expanded','true');const host=q.closest('.field,.group,.rowline,h2,.readout,.tile,td,label')||q.parentElement;const g=GLOSS[key];if(!g)return;const d=document.createElement('div');d.className='def';d.innerHTML='<strong>'+g[0]+'.</strong> '+g[1];(host.tagName==='H2'||host.tagName==='TD'||host.classList.contains('tile')||host.classList.contains('readout')?host.parentElement:host).insertAdjacentElement(host.tagName==='H2'?'afterend':'beforeend',d)});
