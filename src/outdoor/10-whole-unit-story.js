/* ---- (v160) from the user: looking at the whole unit, the customer still couldn't see what a weak capacitor, no hard start kit or a
   noisy contactor does to it. The whole unit's cycle told from everything marked on it at once (ouCase), not only the one thing it knew
   on its own before (a bulged capacitor, pitted contacts): how it starts (start: 'ok'; 'kit', the hard start kit's push; 'hard', stalled
   a second or two at locked-rotor amps before it turns; 'stall', it can't get turning and trips; 'short', it trips the breaker), what
   makes it run hot and pull high amps (labor), the contactor chattering or sparking, the fan, and when it trips (tripT). Its cards tell
   it (ouStoryC); gauges beside it show it as it happens (ouGauge: the power it pulls, the compressor's heat, the house's lights, the
   voltage at the motors), sparks at the contactor, the compressor glowing as it heats, a ring as it trips. Our Design plays the same
   cycle, put right. comp: it's more than the one thing the cycle already told on its own, so the cycle is told from this ---- */
function ouCase(){const o=outRec(),q=c=>ostat(c)==='attn'?oqOf(c):[],kq=q('ocon'),cq=q('ocap'),mq=q('ocomp'),fq=q('ofan'),uq=q('ounit'),ce=capEval(o),
    sH=ce.secs.find(x=>x.k==='H'),sF=ce.secs.find(x=>x.k==='F'),lowH=!!(sH&&sH.out&&sH.d<0),lowF=!!(sF&&sF.out&&sF.d<0),single=o.cH!==''&&o.cF==='';
  // the capacitor: dead (bulged, leaking, or tested far low on the compressor's side) can't start it; weak (or its terminals burnt) gives it
  //      too little push; the wrong size runs it hot
  const capDead=cq.includes('bulge')||cq.includes('leak')||cq.includes('weak')&&lowH&&sH.d<=-40,
    capWeak=!capDead&&(cq.includes('weak')&&(!ce.tested||lowH)||cq.includes('term')),capHigh=!capDead&&!capWeak&&(cq.includes('high')||cq.includes('size')),
    pit=kq.includes('pit')&&!kq.includes('open'),buzz=kq.includes('buzz'),noKit=o.hs==='rec',kit=o.hs==='yes',
    hum=mq.includes('hum'),ctrip=mq.includes('trip'),ground=mq.includes('ground'),fhum=fq.includes('hum'),fanOff=fhum||fq.includes('stop'),
    fanOwn=fq.includes('slow')||fq.includes('cap')||cq.includes('weak')&&lowF,fanSlow=!fanOff&&(fanOwn||capDead&&!single||pit),dirty=uq.includes('dirty')||uq.includes('fins');
  const start=ground?'short':capDead||hum?'stall':capWeak||noKit?'hard':kit?'kit':'ok',labor=[];
  if(capWeak)labor.push(['cap',cq.includes('weak')?'its weak capacitor gives it too little push':'its capacitor’s burnt terminals give it too little push']);
  if(capHigh)labor.push(['caph','its capacitor is the wrong size for it']);
  if(pit)labor.push(['volt','the pitted contacts starve it of voltage']);
  if(buzz)labor.push(['chat','the chattering contactor feeds it power in stutters']);
  if(dirty)labor.push(['coil','the dirty coil holds the heat in']);
  if(fanOff)labor.push(['nofan','the fan isn’t turning, so no air goes through the coil']);else if(fanOwn)labor.push(['fan','the fan’s slow, so too little air goes through the coil']);
  if(ctrip&&!labor.length)labor.push(['comp','it overheats as it runs']);
  const run=2.6,goT=start==='hard'?run+1.3+(capWeak&&noKit?0.7:0):start==='stall'||start==='short'?Infinity:run+0.18,
    tripT=start==='stall'?7.6:start==='short'?Infinity:fanOff?9.6:ctrip?10:pit?10.2:Infinity;
  const extra=[capWeak,capHigh,buzz,noKit,kit,hum,ctrip,ground,fanOff,fanOwn,dirty].filter(Boolean).length;
  return {start,labor,goT,tripT,capDead,capWeak,capHigh,pit,buzz,noKit,kit,hum,ctrip,ground,fanOff,fhum,fanSlow,dirty,comp:extra>0||capDead&&pit,A:hsAmps()}}
// its cards: the same cycle's times as the controls' (E), each thing marked telling its part as it happens, and what it costs at the end
function ouStoryC(r,cs){const E=r.E,A=cs.A,bad='bad',up=t=>t.charAt(0).toUpperCase()+t.slice(1),hot=cs.labor.length>0,trip=isFinite(cs.tripT),
    hiA=Math.round(A.run*(1+Math.min(0.6,0.12+0.14*cs.labor.length))),c=[[0,'The thermostat calls for cooling','Its 24 volts goes through the pressure switches to the contactor’s coil, in the control box.']];
  // the contactor's part: as it closes when the start itself is fine; when the start is the story, told once the start's been told
  const k1=cs.buzz?['The contactor chatters','Its coil can’t hold the contacts steady: they hammer and spark, and the motors get their power in stutters.']:cs.pit?['The pitted contacts spark','They close, but their burnt faces only touch in spots: some of the 240 volts is lost across them as heat.']:null,
    early=cs.start==='ok'||cs.start==='kit';
  if(k1&&early)c.push([E.close,k1[0],k1[1],bad]);
  if(cs.start==='short')c.push([E.run,'It trips the breaker','The compressor is shorted to ground. The moment the contactor closes, a rush of current trips the breaker, and nothing runs.',bad],
    [6.4,'Nothing runs','No heat leaves the house. A compressor shorted to ground can’t be fixed; it has to be replaced.',bad]);
  else if(cs.start==='stall'){c.push([E.run,'The compressor can’t get turning',`${cs.capDead?'Its capacitor is too weak to give it its push':'It hums but can’t get going'}. Stalled, it pulls about ${A.lra} amps${hsLra(A)}, around ${hsX(A)} times its running current, and the lights in the house can dim.`,bad]);
    if(k1)c.push([5.1,k1[0],k1[1],bad]);
    c.push([cs.tripT,'It trips off','Stalled, it overheats in seconds and shuts itself off on its overload. No heat leaves the house; once it cools, it tries again, the same way.',bad])}
  else{
    if(cs.start==='hard')c.push([E.run,'It starts the hard way',`${cs.capWeak&&cs.noKit?'With a weak capacitor and no hard start kit':cs.capWeak?'With its capacitor weak':'Without a hard start kit'}, it sits stalled for a second or two, pulling about ${A.lra} amps${hsLra(A)}, around ${hsX(A)} times its running current, before it gets turning. That’s when the lights dim.`,bad]);
    else if(cs.start==='kit')c.push([k1?4.4:E.run,'It starts right up','With the hard start kit’s extra push the compressor is turning in a split second, and the fan with it.']);
    else if(!k1)c.push([E.run,'The compressor and the fan start','The contactor closes: 240 volts runs the compressor and the fan motor on top.']);
    if(k1&&!early)c.push([5.2,k1[0],k1[1],bad]);
    const lastT=()=>c[c.length-1][0];
    if(hot){const rs=cs.labor.map(x=>x[1]),why=rs.length>2?rs.slice(0,2).join('; ')+'; and more':rs.join('; ');let tH=Math.max(lastT()+2.6,cs.goT+1.2);if(trip&&tH>cs.tripT-1.8)tH=Math.max(lastT()+1.6,cs.tripT-2.4);
      c.push([tH,'It runs hot',`${up(why)}. It pulls about ${hiA} amps instead of ${A.run}, and heat is what wears out a compressor’s windings.`,bad]);
      if(trip)c.push([cs.tripT,'It trips off',`${cs.fanOff?'With no air through the coil the pressure climbs and it overheats':'Overheated'}: it shuts itself off on its overload. No heat leaves the house until it cools and tries again.`,bad]);
      else if(tH+2.4<E.endcall)c.push([Math.max(tH+2.6,8.6),'Less heat leaves the house','Working this hard, it still moves less heat out: the house cools slower and the bills go up.',bad])}
    else c.push([5.2,'Hot gas into the coil','The compressor squeezes the cool gas back from the house, making it hot, and pumps it into the coil.'],
      [7.8,'The coil gives off the heat','The fan pulls outside air through the coil. The hot gas gives up its heat and turns to liquid.'],
      [10.4,'Back to the house','The liquid goes back to the house in the small line; cool gas comes back in the big one.'])}
  c.push([E.endcall,'The thermostat is satisfied',cs.start==='short'?'The contactor opens. Nothing ran.':trip?'The contactor opens and the fan stops.':'The contactor opens: the compressor and the fan stop.']);
  const fx=[];if(cs.capDead||cs.capWeak||cs.capHigh)fx.push(['a new capacitor',fixPrice('ocap','cap')]);if(cs.noKit)fx.push(['a hard start kit',fixPrice('ohs','hs')]);
  if(cs.pit||cs.buzz)fx.push(['a new contactor',fixPrice('ocon','con')]);if(cs.dirty)fx.push(['a coil cleaning',fixPrice('ounit','coil')]);
  const fl=fx.map(([n,p])=>`${n} is ${usd(p)}`),fxT=fl.length&&lpOff()?'A':fl.length?up(fl.length>2?fl.slice(0,-1).join(', ')+', and '+fl[fl.length-1]:fl.join(' and '))+'; a':'A';
  if(cs.start==='short')c.push([15,'That’s one cycle','Nothing ran, and no heat left the house.',bad]);
  else if(cs.start!=='ok'&&cs.start!=='kit'||hot||cs.buzz)c.push([15,'Every time it comes on',`It goes through this every time it starts, a few times an hour, and every hard start and hot hour wears it down. ${fxT} new compressor runs about ${usd(costOf('comp'))}.`,bad]);
  else if(cs.start==='kit')c.push([15,'Easy on it every start','A quick start every time: less heat in the compressor’s windings and less wear on the contactor.']);
  else c.push([15,'That’s one cycle','The heat from inside the house went out the top of the unit.']);
  c.forEach(q=>{q[4]=ouCardPart(q[1],cs)});// (v162) the part each tells of, for its photo
  return {...r,cards:c,cs,runA:E.run,runB:cs.start==='short'?E.run+0.3:E.runoff,inA:E.close,inB:E.open}}
// with reduced motion: the one moment that tells it, its card
function ouStill(cs){const A=cs.A;
  if(cs.start==='short')return {t:3.6,title:'It trips the breaker',body:'The compressor is shorted to ground: the moment it’s switched on, the breaker trips and nothing runs.',bad:1};
  if(cs.start==='stall')return {t:5,title:'The compressor can’t start',body:`It hums, stalled, pulling about ${A.lra} amps${hsLra(A)}, around ${hsX(A)} times its running current, until it overheats and trips off.`,bad:1};
  if(cs.start==='hard')return {t:3.2,title:'It starts the hard way',body:`It sits stalled for a second or two at about ${A.lra} amps before it gets turning: the lights dim, and its windings heat up every start.`,bad:1};
  if(cs.labor.length)return {t:7.2,title:'It runs hot',body:cs.labor.map(x=>x[1]).slice(0,2).join('; ').replace(/^./,m=>m.toUpperCase())+': it pulls more amps than it should and heats up.',bad:1};
  if(cs.start==='kit')return {t:7.2,title:'It starts right up',body:'The hard start kit’s extra push starts the compressor in a split second; it pumps the refrigerant and the house’s heat goes out the top.'};
  return {t:7.2,title:'How it works',body:'The compressor pumps the refrigerant, hot, into the coil; the fan pulls air through it, and the gas gives up its heat and turns to liquid on its way back to the house.'}}
// the whole unit as found, from it: what's running (the svg's classes), its cards, its tags' words
function ouWholeC(s,still,Tn,done,live){const cs=s.cs,pick=still?ouStill(cs):null,t=still?pick.t:Tn,brk=cs.start==='short'&&t>=s.runA+0.25;
  const run=t>=s.runA&&t<s.runB,pin=t>=s.inA&&t<s.inB,stall=run&&(cs.start==='stall'?t<cs.tripT:cs.start==='hard'&&t<cs.goT),tr=run&&isFinite(cs.tripT)&&t>=cs.tripT,hot=cs.labor.length>0&&run&&!stall&&!tr;
  const cls=(run?' urun':'')+(stall?' ustall':'')+(tr?' utrip':'')+(hot?' uhot':'')+(cs.buzz&&pin?' uchat':'')+(cs.fanSlow?' ufslow':'')+(cs.fanOff?' ufoff':'')
    +(live&&run&&Tn-s.runA<0.4?' ustart':'')+(live&&!run&&Tn>=s.runB&&Tn-s.runB<1.6?' ustop':'')+(pin?' uin':'');
  const cards=still?[[0,pick.title,pick.body,pick.bad?'bad':'']]:s.cards;
  const ts={comp:brk?'shorted · breaker tripped':!run?'off':tr?'tripped off':stall?'humming':hot?'running hot':'running',fan:brk||!run?'off':cs.fanOff?(cs.fhum?'humming':'not turning'):cs.fanSlow?'running slow':'running',
    con:pin?(cs.buzz?'chattering':cs.pit?'closed · sparking':'closed'):'open'};
  return {Tn,live,done,still,run,cls,cards,ts,hurt:cs.start!=='ok'&&cs.start!=='kit'||cs.labor.length>0||cs.buzz,hf:!!(cs.fanSlow||cs.fanOff),cs,s,t}}
// for the gauges, any whole-unit cycle as a case like ouCase's (the hard start kit's demo, and the cycles told on their own before)
function ouGCase(s){if(s.cs)return s.cs;const A=hsAmps(),E=s.E,base={labor:[],capDead:false,capWeak:false,capHigh:false,pit:false,buzz:false,noKit:false,kit:false,hum:false,ctrip:false,ground:false,fanOff:false,fhum:false,fanSlow:false,dirty:false,A};
  if(s.hs)return {...base,start:s.hard?'stall':'kit',goT:s.hard?Infinity:E.run+0.12,tripT:s.hard?E.trip:Infinity};
  if(s.weak)return {...base,start:'stall',capDead:true,fanSlow:true,goT:Infinity,tripT:E.trip||7.6};
  if(s.pit&&!s.weak)return {...base,start:'ok',pit:true,fanSlow:true,labor:[['volt','']],goT:E.run+0.18,tripT:E.trip||10.2,buzz:!!s.buzz};
  return {...base,start:'ok',goT:E.run+0.18,tripT:Infinity,sput:!!s.ants,buzz:!!s.buzz}}
