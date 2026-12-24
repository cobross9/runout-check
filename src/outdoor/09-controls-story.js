/* the cycle's story for what's marked: when each thing happens (E, seconds from the start) and the cards that tell it */
/* (v147) from the user: how a hard start kit helps, shown by starting the compressor without one and with one (the capacitor's demo buttons;
   the hard start line on the option sheet). Without: it can't get turning against the pressure left in the system, hums at locked-rotor
   current and trips off on its overload. With: the kit's start capacitor gives it a burst of extra push, it's turning in a split second,
   and the kit's relay takes it back out. The same cycle as How it works (its times, E, and its cards), the kit drawn on the plate */
// (v161) off its nameplate when they're typed in or read off the label (S.rla, S.lra: plateR, plate), running from the compressor amps
//      measured (S.camp), the starting amps measured (S.inrush: meas); otherwise its size's
const hsAmps=()=>{const t=Number(S.tons)||3,plateR=S.rla>0,rla=plateR?Math.round(S.rla*10)/10:Math.round(t*4.6),plate=S.lra>rla,lra=plate?Math.round(S.lra*10)/10:Math.round(rla*5.2/5)*5,
    run=S.camp>0&&S.camp<lra?Math.round(S.camp*10)/10:Math.round(rla*0.78),meas=S.inrush>0?Math.round(S.inrush*10)/10:0;return {rla,run,lra,plate,plateR,meas}};
const hsX=A=>['','','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][Math.max(2,Math.min(12,Math.round(A.lra/Math.max(1,A.run))))],hsLra=A=>A.plate?' (the LRA on its nameplate)':'';
function hsStory(kind){const without=kind==='without',A=hsAmps();
  const E={call:0.45,coil:1.3,close:1.9,pow:2.1,run:2.6,kick:2.1,kickoff:3.2,trip:without?7.6:0,endcall:12.6,coiloff:12.75,open:12.95,powoff:12.95,runoff:13.15,xoff:14.6,end:15.4};
  const cards=[[0,'The thermostat calls for cooling','It sends 24 volts through the pressure switches to the contactor’s coil.']];
  if(without)cards.push([1.6,'The contactor closes','240 volts goes to the compressor and the fan, and the run capacitor gives each motor its push.'],[3.4,'The compressor can’t get turning',`It has to start against the pressure left in the system. An older compressor, or one starting again too soon, doesn’t get enough push: it hums, stalled, pulling about ${A.lra} amps${hsLra(A)}, around ${hsX(A)} times its running current.`],
    [7.6,'It trips off','Stalled, it heats up in seconds and shuts itself off on its overload. It cools and tries again, and every hard start wears its windings and the contactor.'],
    [11.4,'Without a hard start kit',`A compressor that struggles like this every time it comes on is headed for an early failure, and a new one runs about ${usd(costOf('comp'))}.`]);
  else cards.push([1.6,'The contactor closes, and the kit kicks in','240 volts goes to the compressor and the fan. For a split second the hard start kit’s start capacitor adds a big burst of extra push to the compressor’s start winding, on top of the run capacitor’s.'],
    [4.6,'It’s turning',`The compressor is up to speed almost at once, and the kit’s relay takes it back out. The run capacitor keeps it running, at about ${A.run} amps.`],
    [8.4,'Easier on it every start',`Less time stalled at high current means less heat in its windings, less wear on the contactor and less dimming of the lights. It can add years to an older compressor${lpOff()?', and a new one runs':`: a kit is ${usd(fixPrice('ohs','hs'))}, a new compressor`} about ${usd(costOf('comp'))}.`]);
  return {E,cards,hs:kind,hard:without,coil:false,open:false,ants:false,stuck:false,pit:false,buzz:false,weak:false,cterm:false}}
function ocStory(hsK){const hs=hsK!==undefined?hsK:(CDEMO&&CDEMO.hs)||'';if(hs)return hsStory(hs);
  const kq=ostat('ocon')==='attn'?oqOf('ocon'):[],cq=ostat('ocap')==='attn'?oqOf('ocap'):[];
  const coil=kq.includes('coil'),open=!coil&&kq.includes('open'),ants=!coil&&!open&&kq.includes('ants'),stuck=kq.includes('stuck'),pit=!open&&kq.includes('pit'),buzz=kq.includes('buzz'),weak=cq.includes('bulge')||cq.includes('leak')||cq.includes('weak')&&(()=>{const h=capEval(outRec()).secs.find(x=>x.k==='H');return !!(h&&h.out&&h.d<=-40)})(),cterm=cq.includes('term'),soft=!weak&&cq.includes('weak');
  const E={call:0.45,x:0.7,coil:1.3},cards=[[0,'The thermostat calls for cooling','It sends 24 volts through the pressure switches (safeties that open if the pressure gets too high or too low) to the contactor’s coil.']],r={E,cards,coil,open,ants,stuck,pit,buzz,weak,cterm,soft};
  if(coil){cards.push([1.8,'The coil is burnt open','The 24 volts gets there, but a burnt coil can’t become a magnet, so the contacts never close.'],[4.8,'Nothing runs','No power gets to the compressor or the fan. The fix is a new contactor.']);
    Object.assign(E,{endcall:7.6,xoff:8.2,end:8.8});return r}
  Object.assign(E,{close:1.9,pow:2.1,run:2.6});
  cards.push([1.6,'The coil becomes a magnet','It pulls the contacts down onto each other: that’s the click you hear when it comes on.']);
  // (v142) contacts burnt open: it pulls in, but no current gets through
  if(open){cards.push([3.6,'The contacts are burnt open','The coil pulls the bridge in, but its contacts are burnt away: they don’t touch, so no current gets through to the compressor or the fan.'],
      [6.6,'Nothing runs','It clicks in and nothing starts. Careful: the other leg runs straight through the shunt, so the compressor’s and the fan’s wires are still live.'],
      [10,'The thermostat is satisfied','The coil lets go and the bridge springs back out. Nothing ran.'],
      [11.4,'How you’d know','With it pulled in, a meter across the pole (L1 to T1) reads the full 240 volts instead of almost nothing. The fix is a new contactor.']);
    Object.assign(E,{endcall:10,open:10.25,powoff:10.25,xoff:13,end:14.6});return r}
  if(ants){cards.push([3.8,'Ants are in the way','Ants crawl in after the warmth and get crushed between the contacts, so they can’t close all the way: the power sputters, or doesn’t get through at all.']);
    Object.assign(E,{endcall:9.2,open:9.45,powoff:9.45,runoff:9.6,xoff:10.4,end:11});return r}
  // (v142) pitted contacts: they close, but some of the voltage is lost across them, so the motors are starved, run hot, and the compressor
  //      trips on its overload
  const low=pit&&!weak,tripC=[low?'The compressor trips off':'',low?'Starved and overheating, it shuts itself off on its overload; the fan keeps turning, slowly. It tries again once it cools, and the contacts burn worse every start.':''];
  cards.push([3.6,pit?'The contacts are pitted':'The power goes through',pit?'They close, but their burnt faces only touch in spots: some of the 240 volts is lost across them as heat (a voltage drop), so less reaches the motors.':'240 volts from the disconnect flows through the closed contacts to the compressor and the fan. The other leg runs straight through the shunt, so it’s always live.'],
    [6.2,weak||soft?'The capacitor is weak':low?'The motors are starved':'The capacitor gives each motor its push',weak?'It has lost most of what it stores, so it can’t give the compressor its push: the compressor hums, overheats, and trips off.':soft?'It’s lost some of what it stores, so the motors get less push: the compressor starts hard, pulls more amps and runs hot.':low?'With less voltage, the compressor and the fan pull more amps and run hot: the fan turns slowly and the compressor labors.':'It stores energy and feeds it to each motor’s second winding, a beat behind the main power, so they start turning and keep running smoothly.'],
    [10.4,buzz?'It chatters':low?tripC[0]:'Running',buzz?'The coil can’t hold steady (low 24 volts, or a weak coil): it buzzes and hammers the contacts.':low?tripC[1]:'As long as the thermostat calls, the coil holds the contacts closed.']);
  if(buzz&&low)cards.push([11.4,tripC[0],tripC[1]]);
  Object.assign(E,{endcall:12.6,coiloff:12.75,trip:weak?7.6:low?10.2:0});
  if(stuck){cards.push([12.6,'The contacts are welded shut','The 24 volts stops and the coil lets go, but the contacts stay stuck together: the outdoor unit keeps running when it should stop.']);Object.assign(E,{xoff:15.6,end:16.2});return r}
  Object.assign(E,{open:12.95,powoff:12.95,runoff:13.15,xoff:14.6,end:15.4});
  cards.push([12.6,'The thermostat is satisfied','The 24 volts stops, the coil lets go, a spring snaps the contacts open, and it all stops.'],[15,'That’s one cycle',pit?'A meter across the pole (L1 to T1) while it runs should read almost nothing; pitted contacts read several volts and get hot. A new contactor now saves the compressor.':'It happens every time the air conditioner comes on.']);
  return r}
