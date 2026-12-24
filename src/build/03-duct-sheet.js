const stepHTML=(label,kind,id,val,unit,note,lo,hi)=>`<div class="dstepw"><label>${label}</label><div class="dstep" data-stepk="${kind}" data-stepid="${id}"><button type="button" data-d="-1" aria-label="${label}: less"${lo?' disabled':''}>−</button><output>${val}${unit}</output><button type="button" data-d="1" aria-label="${label}: more"${hi?' disabled':''}>+</button></div>${note?`<small>${note}</small>`:''}</div>`;
function dnavHTML(id){const L=ductPieces(),i=L.findIndex(p=>p.id===id),pv=L[i-1],nx=L[i+1];
  return `<div class="dnav"><button type="button" data-dnav="${pv?pv.id:''}"${pv?'':' disabled'} aria-label="Previous duct">‹<span>${pv?'Duct '+pv.n:''}</span></button><span class="dnavn">${i+1} of ${L.length}</span><button type="button" data-dnav="${nx?nx.id:''}"${nx?'':' disabled'} aria-label="Next duct"><span>${nx?'Duct '+nx.n:''}</span>›</button></div>`}
/* the wye at a glance: trunk and branches drawn to size, with the air each gets; tap one to go to it */
function wyeMap(id,cur){const w=S.bWye[id],t=takeoffs().find(x=>x.id===id),nm=(pieceOf(id)||{}).n,F=ductFlows(DUCTOK),sw=v=>(1.4+v*1.3).toFixed(1);
  const pc=(pid,d,lab,lx,ly,anc,size)=>{const on=cur===pid,bad=runStat(pid)!=='ok',q=F.q[pid];return `<g class="wyeb${on?' on':''}${bad?' bad':''}" data-wyego="${pid}" role="button" tabindex="0" aria-label="Duct ${lab}"><path class="hit" d="${d}"/><path class="duct" d="${d}" stroke-width="${sw(size)}"/><text x="${lx}" y="${ly}" text-anchor="${anc}">${lab}${q!=null?' · '+Math.round(q)+' cfm':''}${bad?' !':''}</text></g>`};
  return `<svg class="wyemap" viewBox="0 0 300 124" role="group" aria-label="The wye on duct ${nm}">`+pc(id,'M14 62H128',`${nm} · ${t.size}"`,14,88,'start',t.size)
    +pc(id+'a','M136 58C170 50 210 30 284 28',`${nm}A · ${w.a}"`,288,14,'end',w.a)+pc(id+'b','M136 66C170 74 210 94 284 96',`${nm}B · ${w.b}"`,288,119,'end',w.b)
    +`<circle class="wyej" cx="132" cy="62" r="${(2+Math.max(t.size,w.a,w.b)*0.75).toFixed(1)}"/></svg>`}
/* how much air it moves, against what the room wants */
function airHTML(id){const p=pieceOf(id),F=ductFlows(DUCTOK),G=ductFlows(true),q=F.q[id]||0,g=G.q[id]||0,fr=Math.round,off=!DUCTOK&&ductRec(id).c==='off';
  const src=`<div class="chips mini2" data-key="bPsSrc"><button type="button" data-v="est">Estimate it</button><button type="button" data-v="meas">Use my measured ${fmt(S.sup||0,2)}"</button></div>`;
  const how=`At ${fmt(F.Ps,2)}" plenum static, ${F.measured?'the supply static you measured':'estimated from the blower and the static budget'}.`;
  if(p.kind==='trunk')return `<div class="group dair"><label>Airflow through the trunk</label><div class="dairn"><b>${fr(q)}</b><span>CFM to both rooms${!DUCTOK&&g>q*1.06?`<br>done right: about ${fr(g)}`:''}</span></div><p class="note">${how}</p>${src}</div>`;
  const tg=roomTarget(id),r=q/Math.max(1,tg),cls=off||r<0.5?'bad':r<0.75?'warn':'good',w=Math.min(100,(off?0:q)/Math.max(1,tg)*80);
  return `<div class="group dair"><label>Airflow to this room</label><div class="dairn"><b class="${cls}">${off?0:fr(q)}</b><span>CFM${off?` · about ${fr(q)} is blowing into the attic`:''}${!DUCTOK&&g>q*1.06?`<br>done right: about ${fr(g)}`:''}</span></div>
    <div class="dbar" role="img" aria-label="${off?0:fr(q)} of the ${tg} CFM it wants"><i class="${cls}" style="width:${w.toFixed(1)}%"></i><em style="left:80%" title="what it wants"></em></div>
    <p class="note">It wants about ${tg} CFM (${(S.bCfm||{})[id]>0?'you set that':'an even share of '+fr(F.Qr)+' CFM'}). ${how}</p>${src}</div>`}
function stepsHTML(id){const p=pieceOf(id),lo=(S.bLen||{})[id]>0,co=(S.bCfm||{})[id]>0,L=Math.round(ductLen(id));
  return `<div class="group dsteps">`+stepHTML('Size',p.kind==='branch'?'bsize':'size',id,p.size,'"',`${flexCap(p.size)} CFM at 0.10"`,p.size<=SIZES[0],p.size>=SIZES[SIZES.length-1])
    +stepHTML('Length','len',id,L,' ft',lo?`<button type="button" class="dreset" data-dreset="len" data-id="${id}">use the drawing</button>`:'from the drawing',L<=2,L>=150)
    +(p.kind!=='trunk'?stepHTML('Room wants','cfm',id,roomTarget(id),'',co?`<button type="button" class="dreset" data-dreset="cfm" data-id="${id}">even share</button>`:'CFM, even share',false,false):'')+`</div>`}
/* the wye on this run: add one (sized for you), or pick its sizes and go to its branches */
function wyeHTML(id){const w=(S.bWye||{})[id],t=takeoffs().find(x=>x.id===id);if(!t)return '';
  if(!w)return `<div class="group dwye"><label>Wye</label><p class="note" style="margin:0 0 4px">Split this run to two rooms. The wye is sized for you from the common sizes, so each room can get its share; change it after if you need to.</p><button type="button" class="cta dwyeadd" data-wyeadd="${id}">＋ Add a wye on this run</button></div>`;
  const cur=[t.size,w.a,w.b].join(','),nA=roomTarget(id+'a'),nB=roomTarget(id+'b'),bal=flexCap(t.size)>=0.9*(nA+nB)&&flexCap(w.a)>=0.9*nA&&flexCap(w.b)>=0.9*nB;
  return `<div class="group dwye"><label>Wye · ${t.size} × ${w.a} × ${w.b}</label>
    <div class="chips dwyes" data-wyeset="${id}">${WYES.map(x=>`<button type="button" data-v="${x.join(',')}" aria-pressed="${x.join(',')===cur||[x[0],x[2],x[1]].join(',')===cur}">${x.join(' × ')}</button>`).join('')}</div>
    <div class="dsteps">${stepHTML('Branch A','bsize',id+'a',w.a,'"','',w.a<=SIZES[0],w.a>=SIZES[SIZES.length-1])}${stepHTML('Branch B','bsize',id+'b',w.b,'"','',w.b<=SIZES[0],w.b>=SIZES[SIZES.length-1])}</div>
    <p class="note">At a normal flex friction rate (0.10" per 100 ft) the ${t.size}" trunk carries about ${flexCap(t.size)} CFM, branch A (${w.a}") about ${flexCap(w.a)} and branch B (${w.b}") about ${flexCap(w.b)}. The rooms want about ${nA} and ${nB}: ${bal?'this wye is big enough.':'it\'s on the small side; <b>Size it for me</b> picks the common wye that fits.'}</p>
    <div class="drow"><button type="button" class="bzoom" data-wyeauto="${id}">Size it for me</button>${(S.bPos||{})['w'+id.slice(1)]?`<button type="button" class="bzoom" data-wyehome="${id}">Put the wye back</button>`:''}<button type="button" class="bzoom dwyedel" data-wyedel="${id}">Remove the wye</button></div>
    <p class="note">Drag the wye or either ceiling box on the drawing to where it really is; the lengths follow.</p></div>`}
function runPanel(id){const p=pieceOf(id);if(!p)return '<h3>Supply duct</h3><p class="note">That duct is gone; tap another one.</p>';
  const base=p.parent||id,t=takeoffs().find(x=>x.id===base),faceName={top:'top of the plenum',near:'near side of the plenum',far:'far side of the plenum',end:'end cap'}[t.face];
  const grp={top:'bTopS',near:'bNearS',far:'bFarS',end:'bEndS'}[t.face],def=S[grp],own=!!(S.bSize&&S.bSize[base]),leg=id.slice(-1).toUpperCase();
  const what=p.kind==='branch'?`Branch ${leg} off the wye on duct ${pieceOf(base).n} (${t.size}" trunk), to its own ceiling box.`:p.kind==='trunk'?`Comes off the ${faceName} and runs to a wye that splits it to two rooms.`:`Comes off the ${faceName}. ${t.size}" is the inside of the liner; with R-${S.bFlexR} the jacket is about ${flexOD(t.size)}" across.`;
  let h=`<h3>Supply duct ${p.n} · ${p.size}" ${p.kind==='branch'?'branch':p.kind==='trunk'?'trunk':'flex'}</h3>${dnavHTML(id)}<p class="note" style="margin:0 0 2px">${what}</p>`;
  if(p.kind!=='run')h+=wyeMap(base,id);
  h+=airHTML(id)+stepsHTML(id)+ductCondHTML(id);
  if(p.kind!=='branch')h+=wyeHTML(base);
  h+=`<div class="group"><label>Flex insulation (every run)</label><div class="chips" data-key="bFlexR"><button data-v="8">R-8 · today's standard</button><button data-v="6">R-6 · older homes</button></div></div>`;
  if(p.kind!=='branch')h+=`<p class="note">${own?`The other collars on the ${faceName} are ${def}". This run keeps its own size even if you change those.`:`Same size as the other collars on the ${faceName}. Changing it here changes only this run.`}</p>`;
  if(p.kind!=='trunk'&&(S.bPos||{})[id])h+=`<button class="cta" id="bRunPos" type="button" style="margin:4px 0 0;background:var(--chip);color:var(--ink)">Put this ceiling box back where the app placed it</button>`;
  if(p.kind!=='branch'&&own)h+=`<button class="cta" id="bRunReset" type="button" style="margin:4px 0 0;background:var(--chip);color:var(--ink)">Match the other collars (${def}")</button>`;
  h+=(p.kind==='trunk'?['a','b'].map(k=>base+k):[id]).map(k=>`<button class="cta" data-check="${k}" type="button" style="margin:8px 0 0">Check duct ${pieceOf(k).n} on the Runout screen →</button>`).join('');
  h+=`<button class="cta ddel" data-delduct="${id}" type="button">${p.kind==='trunk'?'Remove this duct, its wye and both branches':p.kind==='branch'?'Remove this branch (the wye comes off)':'Remove this duct'}</button>`;
  return h}
