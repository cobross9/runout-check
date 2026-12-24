/* presenting, ◎ is the customer's list: what we found, numbered like its pin on the drawing (Our Design: what we'll fix, each taken care
   of), then the system's main parts by the names the customer knows them by; no assemblies' pieces, no duct sizes, nothing to mark */
function renderPickC(){const aft=!!AppCore&&AppCore.scenario==='after',iss=aft?(AppCore.beforeInfo()||{}).issues||[]:issues(),rec=x=>x.sel==='out'&&!!COMP[x.sub]&&!!COMP[x.sub].rec;
  const row=(sel,sub,name,lead,tag)=>`<button type="button" data-psel="${sel}" data-psub="${sub}"${sel===buildSel&&sub===buildSub?' aria-current="true"':''}>${lead}<span>${esc(name)}</span>${tag}</button>`;
  let h=`<div class="pickh"><b>Take a closer look</b><span>Tap one to see it up close.</span></div>`;
  if(iss.length)h+=`<h4>${aft?'What we’ll fix':'What we found'}</h4>`+iss.map((x,k)=>row(x.sel,x.sub||'',custName(x.sel,x.sub||''),`<i class="pnum${aft?' good':x.kind==='missing'&&!rec(x)?' miss':''}">${k+1}</i>`,
    aft?'<em class="good">Taken care of</em>':x.kind==='missing'?(rec(x)?'<em class="warn">Recommended</em>':'<em class="bad">Missing</em>'):'<em class="warn">Needs attention</em>')).join('');
  const L=[...partList().filter(p=>p!=='trans').map(p=>[p,'']),...['gas','vent','drain','pan','lineset'].filter(a=>asmComps(a).length).map(a=>['asm:'+a,'']),['attic',''],['out','ounit']];
  h+='<h4>Your system</h4>'+L.map(([sl,sb])=>row(sl,sb,custName(sl,sb),'<i class="dot"></i>','')).join('');
  $('bPick').innerHTML=h}
function renderPick(){if(SHOW){renderPickC();return}const iss=issues(),dot=k=>`<i class="dot ${k==='missing'?'miss':k==='attn'?'attn':''}"></i>`,groups=[];
  if(iss.length)groups.push(['Issues found',iss.map(x=>[x.sel,x.sub,selName(x.sel,x.sub),x.kind])]);
  groups.push(['Equipment',partList().map(p=>[p,'',selName(p,''),pstat(p)])]);
  ASM_ORDER.forEach(a=>{const cs=asmComps(a);if(cs.length)groups.push([ASM[a].n,cs.map(c=>['asm:'+a,c,COMP[c].n,cstat(c)])])});
  const T=ductPieces();if(T.length)groups.push(['Supply ducts',T.map(t=>['run:'+t.id,'','Duct '+t.n+' · '+t.size+'"'+(t.kind==='trunk'?' to a wye':''),runStat(t.id)==='attn'||ductTight(t.id)?'attn':'ok'])]);
  {const a=atticRec();groups.push(['Attic',[['attic','','The whole attic',astat()],['attic','ins','Insulation',insCheck(a).kind],['attic','vent','Ventilation',ventCheck(a).kind],['attic','roof',roofName(),'ok'],['attic','eff','What it costs the system','ok'],...(tightAtt()?[['attic','tight','Ducts in a tight attic',tightDucts().length?'attn':'ok']]:[])]])}
  groups.push(['Outdoor unit',outComps().map(c=>['out',c,COMP[c].n,ostat(c)])]);
  const isRec=(sel,sub)=>sel==='out'&&!!COMP[sub]&&!!COMP[sub].rec,grp=([h,list])=>`<h4>${h}</h4>`+list.map(([sel,sub,name,k])=>`<button type="button" data-psel="${sel}" data-psub="${sub}"${sel===buildSel&&sub===buildSub?' aria-current="true"':''}>${dot(k==='missing'&&isRec(sel,sub)?'attn':k)}<span>${esc(name)}</span>${k==='missing'?(isRec(sel,sub)?'<em class="warn">recommended</em>':'<em class="bad">missing</em>'):k==='attn'?'<em class="warn">attention</em>':''}</button>`).join('');
  const first=iss.length?grp(groups.shift()):'';// the issues, then the button that clears them, then everything else
  $('bPick').innerHTML=`<div class="pickh"><b>Point out</b><span>Pick a part to pull it up${SHOW?'':' and mark it'}.</span></div>`+first+clrRow(iss)+groups.map(grp).join('')}
