// (v160) Watch it run: from the whole unit in the presentation, its cycle as it is (Your System) or put right (Our Design), told from the part
//      of the controls that most needs it (the capacitor, the contactor, the hard start kit, the wiring; the contactor when none does)
function ouWatch(){const sub=['ocap','ocon','ohs','owir'].find(c=>ostat(c)!=='ok')||'ocon';OZ.k=1;OZ.px=0;OZ.py=0;selectTarget('out',sub);if(!octlOn())octlOpen(S.unitIx|0);if(!octlOn())return;
  cdemoMk('');OCTL.whole=true;OCTL.all=true;renderOut();hsSync()}
/* the same cycle from the whole unit (v139): when it runs (runA to runB) and the contactor's plunger is in (inA to inB), and the cards that tell
   the refrigerant's side of it: the compressor and the fan starting, the hot gas pumped up into the coil, the coil giving off the heat (the
   gas turning to liquid), the liquid back to the house and the cool gas back to the compressor; what's marked changes it */
function ouStory(){const r=ocStory(),E=r.E,c=[[0,'The thermostat calls for cooling','Its 24 volts goes through the pressure switches to the contactor’s coil, in the control box.']];
  if(r.hs){const A=hsAmps();if(r.hard)c.push([E.run,'The compressor can’t get turning',`The fan starts, but the compressor only hums: stalled against the pressure in the system, pulling about ${A.lra} amps.`,'bad'],
      [E.trip,'It trips off','It overheats and shuts itself off on its overload. With nothing pumping the refrigerant, no heat leaves the house.','bad'],[E.endcall,'The thermostat is satisfied','The contactor opens and the fan stops.'],
      [15,'Without a hard start kit','It struggles like this every time it starts.','bad']);
    else c.push([E.run,'It starts right up','With the hard start kit’s extra push the compressor is turning in a split second, and the fan with it.'],[5.2,'Hot gas into the coil','The compressor squeezes the cool gas back from the house, making it hot, and pumps it into the coil.'],
      [7.8,'The coil gives off the heat','The fan pulls outside air through the coil. The hot gas gives up its heat and turns to liquid.'],[12.6,'The thermostat is satisfied','The contactor opens: the compressor and the fan stop.'],
      [15,'Easier on it every start','A quick start every time: less heat in the compressor’s windings and less wear on the contactor.']);
    return {...r,cards:c,runA:E.run,runB:E.runoff,inA:E.close,inB:E.open}}
  if(r.coil){c.push([1.8,'The coil is burnt open','The contactor never closes, so the compressor and the fan never start.','bad'],[4.8,'Nothing runs','No heat leaves the house. The fix is a new contactor.','bad']);
    return {...r,cards:c,runA:Infinity,runB:Infinity,inA:Infinity,inB:Infinity}}
  if(r.open){c.push([E.close,'The contacts are burnt open','The contactor pulls in, but its burnt contacts don’t touch: the compressor and the fan never start.','bad'],
      [6.6,'Nothing runs','No heat leaves the house. Careful: one leg is still live through the shunt, so the unit isn’t dead.','bad'],[E.endcall,'The thermostat is satisfied','The contactor lets go. Nothing ran.'],
      [11.4,'How you’d know','A meter across the contactor’s pole reads the full 240 volts while it’s pulled in. The fix is a new contactor.','bad']);
    return {...r,cards:c,runA:Infinity,runB:Infinity,inA:E.close,inB:E.open}}
  if(!r.ants&&!r.stuck){const cs=ouCase();if(cs.comp)return ouStoryC(r,cs)}// (v160)
  if(r.ants)c.push([E.run,'It sputters','Ants crushed between the contacts keep them from closing all the way: the compressor and the fan get power in fits.','bad'],[E.endcall,'The thermostat is satisfied','It all stops.']);
  else if(r.weak)c.push([E.run,'The compressor can’t start','The fan turns, slowly; the compressor hums but can’t get going. The weak capacitor can’t give it its push.','bad'],
    [E.trip,'It trips off','The compressor overheats and shuts itself off. With nothing pumping the refrigerant, no heat leaves the house.','bad'],[E.endcall,'The thermostat is satisfied','The contactor opens and the fan stops.'],[15,'That’s one cycle','A weak capacitor is a cheap part; a compressor that keeps tripping won’t last.']);
  else if(r.pit)c.push([E.run,'Starved of voltage','The pitted contacts lose some of the 240 volts as heat: the fan turns slowly and the compressor labors, pulling high amps and running hot.','bad'],
    [6.2,'Less heat leaves','The compressor still pumps, but weakly, and the slow fan pulls less air through the coil, so less of the house’s heat gets out.','bad'],
    [E.trip,'The compressor trips off','It overheats and shuts itself off on its overload; the fan keeps turning, slowly. With nothing pumping, no heat leaves the house.','bad'],
    [E.endcall,'The thermostat is satisfied','The contactor opens and the fan stops.'],[15,'That’s one cycle','Every start burns the contacts more, until they burn open and nothing runs. A new contactor now saves the compressor.']);
  else{c.push([E.run,'The compressor and the fan start','The contactor closes: 240 volts runs the compressor and the fan motor on top.'],
      [5.2,'Hot gas into the coil','The compressor squeezes the cool gas back from the house, making it hot, and pumps it into the coil.'],
      [7.8,'The coil gives off the heat','The fan pulls outside air through the coil. The hot gas gives up its heat and turns to liquid.'],
      [10.4,'Back to the house','The liquid goes back to the house in the small line; cool gas comes back in the big one.']);
    if(r.stuck)c.push([12.6,'It keeps running','The contacts are welded shut: the compressor and the fan run on after the thermostat is satisfied.','bad']);
    else c.push([12.6,'The thermostat is satisfied','The contactor opens: the compressor and the fan stop, and the refrigerant stops moving.'],[15,'That’s one cycle','The heat from inside the house went out the top of the unit.'])}
  return {...r,cards:c,runA:E.run,runB:r.stuck?Infinity:E.runoff,inA:E.close,inB:r.stuck?Infinity:E.open}}
// where the cycle is, for the whole unit's drawing: what's running (the svg's classes) and its cards (all of them while it plays, the last
//      held once it's over, one standing for it all with reduced motion)
function ouWhole(){const s=ouStory(),E=s.E,still=matchMedia('(prefers-reduced-motion: reduce)').matches,Tn=still?E.end+1:Math.max(0,(performance.now()-CDEMO.t0)/1000),done=!still&&(!!CDEMO.done||Tn>=E.end),live=!still&&!done;
  if(s.cs)return {...ouWholeC(s,still,Tn,done,live),gc:s.cs};// (v160) everything marked on it at once
  const run=!s.coil&&!s.open&&(still?!s.ants:Tn>=s.runA&&Tn<s.runB),pin=!s.coil&&(still?!s.ants:Tn>=s.inA&&Tn<s.inB),low=s.pit&&!s.weak;
  const tr=run&&(s.weak||low||s.hard)&&!still&&E.trip&&Tn>=E.trip;
  const cls=(run?' urun':'')+(s.hard?' uhard':'')+(s.weak?' uweak':'')+(low?' ulow':'')+(s.ants?' usput':'')+(tr?' utrip':'')+(live&&run&&Tn-s.runA<0.4?' ustart':'')+(live&&!run&&Tn>=s.runB&&Tn-s.runB<1.6?' ustop':'')+(pin?' uin':'');
  const cards=still&&s.hs?[[0,s.hard?'Without a hard start kit':'With a hard start kit',s.hard?'The fan runs, but the compressor only hums, stalled against the pressure in the system, then trips off.':'The kit’s extra push starts the compressor in a split second; it pumps the refrigerant and the house’s heat goes out the top.',s.hard?'bad':'']]:still?[[0,s.coil?'The coil is burnt open':s.open?'The contacts are burnt open':s.ants?'Ants are in the way':s.weak?'The compressor can’t start':low?'Starved of voltage':'How it works',s.coil?'The contactor never closes, so the compressor and the fan never start.':s.open?'The contactor pulls in, but its burnt contacts don’t touch: the compressor and the fan never start. One leg is still live through the shunt.':s.ants?'Ants in the contacts: the compressor and the fan get power in fits.':s.weak?'The compressor hums but can’t get going, and trips off; the fan turns slowly.':low?'Pitted contacts lose some of the 240 volts as heat: the fan turns slowly and the compressor labors, runs hot and trips off.':'The compressor pumps the refrigerant, hot, into the coil; the fan pulls air through it, and the gas gives up its heat and turns to liquid on its way back to the house.',s.coil||s.open||s.ants||s.weak||low?'bad':'']]:s.cards;
  const ts={comp:!run?'off':s.hard?(tr?'tripped off':'humming'):s.ants?'sputtering':s.weak?(tr?'tripped off':'humming'):low?(tr?'tripped off':'running hot'):'running',fan:!run?'off':s.ants?'sputtering':s.weak||low?'running slow':'running',con:s.ants&&run?'can’t close':s.open&&pin?'closed · no contact':pin?'closed':'open'};
  return {Tn,live,done,still,run,cls,cards,ts,s,gc:ouGCase(s),t:still?(s.weak||s.hard?5:7.2):Tn,hurt:!!(s.coil||s.open||s.ants||s.weak||low||s.hard)}}// (hurt, v142: the motors' tags amber while what's marked keeps them from running right)
