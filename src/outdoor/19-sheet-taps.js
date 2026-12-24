// marking an outdoor part Good or Missing drops its quick picks (this runs before the marks' own handler)
$('bPanel').addEventListener('click',e=>{const sb=e.target.closest('.chips[data-stat] button');if(!sb)return;const id=sb.closest('.chips').dataset.stat;
  if(COMP[id]&&COMP[id].a==='out'&&sb.dataset.v!=='attn'){const o=outRec();if(o.q[id]){const q={...o.q};delete q[id];S.bOut={...o,q}}}
  if(id==='plenum'&&sb.dataset.v!=='attn'&&S.bPlenC&&(S.bPlenC.q||S.bPlenC.at||S.bPlenC.amt))S.bPlenC={q:'',at:'',amt:''};
  if((id==='unit'||id==='ounit')&&sb.dataset.v==='ok'&&S.bCodes&&S.bCodes[id]){const L={...S.bCodes};delete L[id];S.bCodes=L}});// (v155) the plenum marked Good: what was wrong with it goes too
// (v155) the plenum's condition: what's wrong, where the growth is, how much (one step to undo each); looking inside it
$('bPanel').addEventListener('click',e=>{const b=e.target.closest('.chips[data-pq] button');if(!b)return;const f=b.closest('.chips').dataset.pq,v=b.dataset.v,c=plenClean(S.bPlenC),was=pstat('plenum')==='attn';
  if(f==='amt'){if(c.amt===v)return;c.amt=v}
  else{const L0=was||f!=='q'?c[f].split(',').filter(Boolean):[],on=L0.includes(v);let n=on?L0.filter(x=>x!==v):[...L0,v];if(f==='at')n=v==='all'?(on?[]:['all']):n.filter(x=>x!=='all');
    c[f]=n.join(',');if(f==='q'&&!n.includes('growth')){c.at='';c.amt=''}}
  const go=()=>{S.bPlenC=c;const bs={...(S.bStat||{})};if(c.q||f!=='q')bs.plenum='attn';else if(!noteOf('plenum'))delete bs.plenum;S.bStat=bs};
  if(AppCore&&AppCore.named)AppCore.named('Plenum condition',go);else go();tick();render()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-plook]');if(b)plookSet(!PLOOK)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PLOOK&&activeScreen==='build'){e.stopImmediatePropagation();plookSet(false)}},true);
$('bPanel').addEventListener('click',e=>{
  const q=e.target.closest('.chips[data-oq] button');if(q){const c=q.closest('.chips').dataset.oq,k=q.dataset.v,o=outRec(),was=cstat(c)==='attn'?String(o.q[c]||'').split(',').filter(Boolean):[];
    const n=was.includes(k)?was.filter(x=>x!==k):[...was,k],qq={...o.q};if(n.length)qq[c]=n.join(',');else delete qq[c];S.bOut={...o,q:qq};
    const bs={...(S.bStat||{})};if(n.length)bs[c]='attn';else if(!noteOf(c))delete bs[c];S.bStat=bs;buildSub=c;tick();render();return}
  const ob=e.target.closest('.chips[data-out] button');if(ob){const k=ob.closest('.chips').dataset.out,o=outRec();let v=ob.dataset.v;if(['wall','gut','wind','tie'].includes(k))v=Number(v);if(o[k]===v)return;
    S.bOut={...o,[k]:v};const sub={pad:'opad',wind:'opad',tie:'otie',wall:'oclear',gut:'oclear',disc:'odisc',surge:'osurge',hs:'ohs',cov:'olins',run:v==='cover'?'olsup':'olins',comp:'ocomp',side:'ounit'}[k];if(sub&&buildSel==='out')buildSub=sub;tick();render();return}
  const ot=e.target.closest('[data-otype] button');if(ot){const v=ot.dataset.v;if((v==='hp')===outHP(S))return;S.sysType=v;if(v==='hp'&&S.bHeat==='ah')S.bHeat='ahhp';if(v==='ac'&&S.bHeat==='ahhp')S.bHeat='ah';tick();render();return}
  const os=e.target.closest('[data-ostage] button');if(os){if(String(S.stages)===os.dataset.v)return;S.stages=os.dataset.v;tick();render();return}
  const of=e.target.closest('[data-ofin] button');if(of){const o=outRec(),auto=brandFinOf(outBrand(S))||'gray',v=of.dataset.v;if(outFin(S)===v)return;S.bOut={...o,fin:v===auto?'':v};buildSub='ounit';tick();render();return}
  if(e.target.closest('[data-obrandfin]')){const b=outBrand(S);if(!b||b==='other')return;const f0=outFin(S),bf={...(S.brandFin||{})};if(f0==='gray')delete bf[b];else bf[b]=f0;S.brandFin=bf;S.bOut={...outRec(),fin:''};tick();render();return}
  if(e.target.closest('[data-goout]')){selectTarget('out','olins');return}});

