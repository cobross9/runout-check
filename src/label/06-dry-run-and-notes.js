/* what Use would hand to applyLabel, from what is on the screen now: the kind (the tech's pick, else what decided it), its card, and
   the brand: the model's, else the word read on the plate. A coil's card takes only a brand its own plate proves (its brand word, or
   its model as read with no character changed), else it stays the inside unit's */
function lblR(){const v=LB.v,rep=LB.rep,md=lbPend('model')?'':lblTxt(v.model),kn=md?RCLabel.know(md):null,nm=md?nomOf(md):null,T=lblType(md,kn,nm),kind=LB.t||T.k,w=lbCardOf(kind),unit=kind?LBU[kind]:'',out=w==='O';
  const bk=kn&&kn.brand?kn.brand:'',asRead=!!rep&&!!rep.model&&!rep.model.fixed&&lblTxt(rep.model.v)===md,
    cb=rep&&rep.brand?rep.brand:bk&&asRead&&!(kn.how==='prefix'&&(kn.plen||0)<4)?brandName(bk):'',
    bn=v.nobrand?'':w==='C'?cb:bk?brandName(bk):(rep&&rep.brand)||'';
  return {r:{unit,brand:bn,model:md,modelRead:rep&&rep.model?lblTxt(rep.model.v):lbNear('model')?lblTxt(lbNear('model').v):'',diff:lbSame(md)==='diff',serial:lbPend('serial')?'':lblTxt(v.serial).replace(/\s/g,'').slice(0,24),mfgDate:'',tons:null,btuIn:null,afue:null,refrigerant:out?v.refr:'',rla:out?v.rla:null,lra:out?v.lra:null,note:''},
    kn,kind,T,out,w,from:w==='C'?(rep&&rep.brand?'plate':'model'):bk?'model':'plate'}}
/* applyLabel run and taken straight back: exactly what Use would fill in, with nothing filled in. What changed is named, so the
   screen can say it before the tech taps Use. bk, bn: the brand the card will then have (its date code is what dates the serial) */
const LBK=[['the brand',['uBrand','uBrandX']],['the outside unit’s brand',['uBrandO']],['the coil’s brand',['uBrandC']],['the model',['uModelI','uModelC','uModelO']],['the serial',['uSerialI','uSerialC','uSerialO']],['the year',['uYearI','uYearC','uYearO']],['the outside unit’s type',['sysType']],['the inside unit’s type',['bHeat']],['the size',['tons']],['the refrigerant',['refr']],['the compressor’s staging',['stages']],['the furnace’s efficiency',['bEff','gAfue']],['the furnace’s input',['gIn']],['the cabinet width',['bCabW']],['the blower type',['bBlower']],['the RLA',['rla']],['the LRA',['lra']]];
function lblDry(r,w0,w){const snap={...S},o0=_lblOut,rp=lbReplaces(r,w);let D=null;
  try{applyLabel(r,w0);const sd=r.serial?serialDate(brandFor(w),S['uSerial'+w]):null,ch=new Set(Object.keys(S).concat(Object.keys(snap)).filter(k=>S[k]!==snap[k])),will=[],clr=[];LBK.forEach(([n,ks])=>{const c=ks.filter(k=>ch.delete(k));if(!c.length)return;(c.every(k=>!S[k])?clr:will).push(n.replace(/^the /,'the old '))});will.forEach((n,i)=>{will[i]=n.replace(/^the old /,'the ')});if(ch.size)will.push('other settings the model sets');// (v188) clr: what goes, left empty (the old unit's)
    if(w==='O'&&rp&&!PH.on&&lpFor().length)clr.push(lpFor().length>1?'the old nameplate photos':'the old nameplate photo');// (v189) the photo kept on this device for the unit that was there
    D={will,clr,sdy:sd?sd.y:0,year:S['uYear'+w]!==snap['uYear'+w]?S['uYear'+w]:0,tons:S.tons!==snap.tons?S.tons:0,bn:brandName(brandFor(w)),bk:brandFor(w)||'',bch:S.uBrand!==snap.uBrand||S.uBrandO!==snap.uBrandO||S.uBrandC!==snap.uBrandC||(S.uBrandX||'')!==(snap.uBrandX||'')}}
  catch(e){}finally{for(const k of Object.keys(S))if(!(k in snap))delete S[k];Object.assign(S,snap);_lblOut=o0}return D}
/* the words beside each value: where it was read, what the app knows of it, what was changed, what Use will do with it */
function lblNotes(){const rep=LB.rep,v=LB.v,fix=LB.fix,P=lblR(),r=P.r,kn=P.kn,D=(P.w&&lblDry(r,LB.w,P.w))||{will:[]},N={},card=lblCard,pl=n=>n===1?'1 look-alike character was':n+' look-alike characters were';
  /* (v187) what the unit is: the five choices always show (N.set: the ones offered first), and Use stays off until there is a kind */
  const T=P.T,k=P.kind,has=!!(r.model||r.serial),wl=us=>[...new Set(us.map(u=>LBWORD[u.k]||u.k))].join(', '),orl=a=>a.length>1?a.slice(0,-1).map(x=>LBTA[x]).join(', ')+' or '+LBTA[a[a.length-1]]:a.length?LBTA[a[0]]:'';
  LB.plan=P;N.same=!!k&&!!P.w&&lbSameAsk(r,P.w);N.pend=['model','serial'].filter(lbPend);N.use=!!k&&has&&!!P.w&&(!N.same||!!lbSame(r.model))&&!N.pend.length;// (v192) a near-miss not yet confirmed keeps Use off// (v190) N.same: the same-unit question shows
  const SAID={model:'the model',families:'the model’s Brand families prefix',breakdown:'the model’s checked breakdown',words:'the plate’s words',unverified:'the model’s unverified breakdown',pick:'your earlier pick',card:'the card you tapped'};
  let why='';
  if(LB.t)why=`You picked <b>${LBTN[LB.t]}</b>`+(T.k&&T.k!==LB.t?` (${SAID[T.src]} said ${LBTN[T.k].toLowerCase()})`:'')+'.';
  else if(T.src==='split')why=`${SAID[T.by].replace(/^./,c=>c.toUpperCase())} says this is <b>${LBTA[T.was]}</b>, but its breakdown says <b>${esc(T.nt)}</b>. A letter may be misread: check the model against the plate, then pick what this unit is:`;
  else if(T.src==='model')why=`The model says this is <b>${LBTA[k]}</b>.`;
  else if(T.src==='families')why=`The model matches a Brand families prefix for <b>${LBTA[k]}</b>.`;
  else if(T.src==='breakdown')why=`The model’s breakdown, checked against the maker’s chart, says this is <b>${LBTA[k]}</b>.`;
  else if(T.src==='words')why=`Words read on the plate (${esc(wl(T.used))}) say this is <b>${LBTA[k]}</b>.`;
  else if(T.src==='unverified')why=`Suggested: <b>${LBTA[k]}</b>, from the model’s unverified breakdown. Check it, or pick another.`;
  else if(T.src==='pick')why=`Suggested: <b>${LBTA[k]}</b>, from your earlier pick for models starting ${esc(lbLead(r.model))}. Change it if it’s wrong.`;
  else if(T.src==='card')why=`<b>${LBTN[k]}</b>, from the card you tapped.`;
  else if(T.pkg)why=`The plate shows a gas input and compressor amps (${esc(wl(T.used))}): a package unit, which isn’t one of these five. Nothing was decided: pick one only if it fits.`;
  else if(T.wset.length>1)why=`Words read on the plate (${esc(wl(T.used))}) say it’s ${orl(T.wset)}. Pick one:`;
  else why=has?(r.model?'Nothing in the model or on the plate says what this unit is.':'With no model, the app can’t tell what this unit is.')+' Pick one:':'';
  if(!LB.t&&T.wset.length>1&&T.src&&T.src!=='words')why+=` The plate’s words (${esc(wl(T.used))}) leave ${orl(T.wset)}.`;
  if(T.hint&&!LB.t&&k!=='ah')why+=' Volts, amps, a motor or a heater were read on this indoor plate, which points to an air handler (a coil has none). That was never measured on real plates, so it decides nothing.';
  N.dest=has?why+(k&&P.w?` It goes on <b>${lblCard(P.w,k)}</b>.`:''):'';
  /* the card already has a model: say Use will replace it */
  {const cur=P.w&&S['uModel'+P.w],nz=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,'');N.repl=N.use&&cur&&r.model&&nz(cur)!==nz(r.model)?`${lblCard(P.w,k).replace(/^./,c=>c.toUpperCase())} already has model <b>${esc(cur)}</b>: Use replaces it with this one. `:''}
  const same=k=>!!rep[k]&&v[k]===rep[k].v;
  /* (v174) the model: what was really checked of it, said plainly. A model of the component specs is checked whole. A pattern starts
     at the front and never reads to the end: the characters it covered are shown with what they decode to, and the ending it never
     looked at is shown apart, underlined (as in the value above the note), to be compared with the plate. A Brand families prefix
     checks nothing but itself. N.cut: the model as shown, cut where the checking stopped. (v175) A model the app doesn't know is
     cut before its first character: none of it was checked, so all of it is underlined. Underlined always means not checked */
  N.cut=['',''];
  const nearSaid=k=>{const n=lbNear(k);if(!n||lbPend(k))return '';return lblTxt(v[k])===lblTxt(n.v)?'You said it’s right as read. ':`Read as <b>${esc(n.v)}</b> (not checked): changed. `};// (v192)
  if(!r.model)N.model=lbPend('model')?'<b>Not checked: read it against the plate.</b> It sets nothing until you tap it’s right as read, or change it under Fix.':fix?'Type it here, or leave it empty.':'<b>No model found in this photo.</b> Nothing is filled in for it: type it on the card.';
  else{const md=r.model,nq=md.replace(/[^A-Z0-9]/g,'').length,n=!kn?0:kn.how==='exact'?nq:kn.how==='prefix'?Math.min(nq,kn.plen||0):Math.min(nq,modelSpan(md)),ct=N.cut=lblCut(md,n);
    const hd=`<b>${esc(ct[0].replace(/[\s\-\/]+$/,''))}</b>`,tl=`<u class="lbvun">${esc(ct[1])}</u>`,tx=kn&&kn.txt?esc(kn.txt):'',
      fx=same('model')&&rep.model.fixed?` Read as <b>${esc(rep.model.read)}</b>: ${pl(rep.model.fixed)} changed to make that match.`:'';
    N.model=nearSaid('model')+(!kn?'Not a model the app knows, so no character was changed. Check each one against the plate.'+(D.tons?` Its size digits read as ${tonTxt(D.tons)} ton: the size is set to that.`:'')
      :kn.how==='exact'?`The whole model matches one in the app’s component specs${tx?': '+tx:''}.${fx} The system’s sheet follows it, as when you type it.`
      :kn.how==='prefix'?`Only ${hd} was checked: it matches a Brand families prefix${tx?' ('+tx+')':''}.${fx} The rest, ${tl}, wasn’t checked: compare it with the plate.`
      :ct[1]?`${hd} matches the app’s pattern. It decodes to: ${tx}.${fx} The ending ${tl} wasn’t checked: compare it with the plate. The system’s sheet follows the checked part, as when you type it.`
      :`The app’s pattern covers the whole model. It decodes to: ${tx}.${fx} The system’s sheet follows it, as when you type it.`);
    /* (v179) the breakdown: what each part means, and which parts a maker's chart checked. The value above is underlined where none did */
    const nm=nomOf(md);if(nm){N.nom=nomHTML(nm);N.mark=nomMark(md,nm);
      if(!kn||kn.how!=='exact')N.model=nearSaid('model')+(tx&&kn?`The app’s pattern reads it as: ${tx}.`:kn?'':'The app’s patterns don’t know it.')+fx+(nm.lvl==='confirmed'?' Every part is checked against the maker’s chart, below.':' What each part means is below. The underlined parts weren’t checked against a maker’s chart: compare them with the plate.')+(kn?' The system’s sheet follows the app’s pattern, as when you type it.':'');
      N.nomline=nm.lvl==='unverified'?'Unverified breakdown: none of it comes from a maker’s chart.':nm.parts.some(r=>r.lv==='dr')?'Parts marked unverified don’t come from a maker’s chart.':'';
      if(nm.bad)N.nomline=(N.nomline?N.nomline+' ':'')+(nm.bad===1?'One part':nm.bad+' parts')+' holds a code the maker’s chart doesn’t list: check it on the plate.'}}
  /* (v174) the serial: a date code is a brand's, so the note names the brand, and says so when that brand is only the one on the job's
     card and nothing on this plate bears it out. The reader says whose date code it used (rep.serial.by, .from); the year is the app's
     own, by the brand the card will have after Use */
  if(!r.serial)N.serial=lbPend('serial')?'<b>Not checked: read it against the plate.</b> It sets nothing until you tap it’s right as read, or change it under Fix.':fix?'Type it here, or leave it empty.':'<b>No serial found in this photo.</b> Nothing is filled in for it: type it on the card.';
  else{const s=rep.serial||{},sm=same('serial'),sb=sm&&s.by?brandName(s.by):'';let said='';
    /* own: the brand the card will have is this label's own (its model's, else its brand word), not merely what the job's card said */
    const lbk=kn&&kn.brand?kn.brand:rep.brand?(matchBrand(rep.brand)||{}).k||'':'',own=!!lbk&&!!D.bk&&(lbk===D.bk||(!!famOf(lbk)&&famOf(lbk)===famOf(D.bk)));
    const dc=(b,from)=>{if(!b)return 'the brand’s date code';if(said===b)return 'that date code';said=b;return `${esc(b)}’s date code`+(from==='job'?' (the brand on the job’s card, not read on this plate)':'')};
    N.serial=((sm?(s.fixed?`Read as <b>${esc(s.read)}</b>: ${pl(s.fixed)} changed to fit ${dc(sb,s.from)}. `:'')
        +(s.how==='label'?'Read beside the SERIAL label.':s.how==='date code'?`No SERIAL label was read: this fits ${dc(sb,s.from)}.`:s.how==='under the model'?'No SERIAL label was read: this is the line under the model.':''):'')
      +(D.sdy?` Made <b>${D.sdy}</b> by ${dc(D.bn,own?'':'job')}.`:'')).trim();N.serial=nearSaid('serial')+N.serial}
  N.brand=D.bch&&r.brand?`The brand is set to <b>${esc(D.bn||r.brand)}</b> (${P.from==='model'?'from the model number':'read on the plate'}).`:'';N.brandOff=!!v.nobrand;
  if(P.out){const ra=numIn(v.rla,1,80),la=numIn(v.lra,5,400);
    if(rep.rla)N.rla=!String(v.rla||'').trim()||ra?'':'Not an RLA between 1 and 80: it won’t be filled in.';
    if(rep.lra)N.lra=!String(v.lra||'').trim()||(la&&la>(ra||S.rla))?'':'Not an LRA between 5 and 400 and above the RLA: it won’t be filled in.';
    if(rep.refr)N.refr=!String(v.refr||'').trim()||refrKey(v.refr)?'':'Not a refrigerant the app knows: it won’t be filled in.'}
  N.will=N.pend.length?`Tap the ${N.pend.length===2?'model and the serial':N.pend[0]} if ${N.pend.length===2?'they’re':'it’s'} right as read, or change ${N.pend.length===2?'them':'it'} under Fix, to turn Use on.`:has&&!k?'Pick what this unit is above to turn Use on.':N.same&&!lbSame(r.model)?'Pick <b>Same unit, corrected</b> or <b>A different unit</b> above to turn Use on.':!N.use?'':N.repl+(D.will.length?'<b>Use fills in:</b> '+esc(D.will.join(', '))+'.'+(D.year&&!r.serial?` The year (${D.year}) comes from the serial already on the card.`:''):'All of this is already on the card.')+(D.clr&&D.clr.length?' <b>It clears</b> '+esc(lbAnd(D.clr))+': they came from the unit that was on the card.':'');
  return N}
