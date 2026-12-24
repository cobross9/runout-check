$('bCap').addEventListener('click',e=>{const dv=e.target.closest('[data-ductok] button');if(dv){setDuctOK(dv.dataset.v==='1');return}
  if(e.target.closest('#bCapDet')){_capDet=!_capDet;renderCap();if(VIEW==='attic')renderAttic();else if(VIEW==='out')renderOut();else spotGo();return}const mo=e.target.closest('#bCapMore');if(mo){const pw=$('bCap').querySelector('.capw'),o=pw.classList.toggle('open');mo.textContent=o?'Less':'More';if(VIEW==='attic')renderAttic();else if(VIEW==='out')renderOut();else spotGo();return}if(e.target.closest('#bCapX'))selectTarget('');else if(e.target.closest('#bCapPrev'))stepIssue(-1);else if(e.target.closest('#bOptGo'))wkGo(-1);else if(e.target.closest('#bCapNext')||e.target.closest('#bIssGo'))stepIssue(1)});
$('bPanel').addEventListener('click',e=>{const sb=e.target.closest('.chips[data-stat] button');
  if(sb){const id=sb.closest('.chips').dataset.stat,v=sb.dataset.v,o={...(S.bStat||{})};if(v==='ok')delete o[id];else o[id]=v;S.bStat=o;if(COMP[id])buildSub=id;tick();render();return}
  if(e.target.closest('#bShowSel')){setShow(true,true);return}
  const row=e.target.closest('.statrow[data-row] label');if(row&&buildSel.startsWith('asm:')){const c=row.closest('[data-row]').dataset.row;if(COMP[c]&&c!==buildSub){buildSub=c;renderBuild()}}});
$('bPanel').addEventListener('click',e=>{const b=e.target.closest('.chips[data-duct] button');if(b){const c=b.closest('.chips');setDuct(c.dataset.duct==='*'?ductPieces().map(t=>t.id):[c.dataset.duct],c.dataset.f,b.dataset.v);return}
  const t=e.target.closest('[data-ductok] button');if(t)setDuctOK(t.dataset.v==='1')});
$('bPanel').addEventListener('click',e=>{
  const nv=e.target.closest('[data-dnav]');if(nv){if(nv.dataset.dnav)selectTarget('run:'+nv.dataset.dnav);return}
  const sb=e.target.closest('.dstep button');if(sb){const w=sb.closest('.dstep');stepDuct(w.dataset.stepk,w.dataset.stepid,Number(sb.dataset.d));return}
  const rs=e.target.closest('[data-dreset]');if(rs){const k=rs.dataset.dreset==='len'?'bLen':'bCfm',o={...(S[k]||{})};delete o[rs.dataset.id];S[k]=o;tick();render();return}
  const go=e.target.closest('[data-wyego]');if(go){if('run:'+go.dataset.wyego!==buildSel)selectTarget('run:'+go.dataset.wyego);return}
  const ad=e.target.closest('[data-wyeadd]');if(ad){addWye(ad.dataset.wyeadd);return}
  const ws=e.target.closest('[data-wyeset] button');if(ws){setWye(ws.closest('[data-wyeset]').dataset.wyeset,ws.dataset.v.split(',').map(Number));return}
  const au=e.target.closest('[data-wyeauto]');if(au){const id=au.dataset.wyeauto;setWye(id,autoWye([roomTarget(id+'a'),roomTarget(id+'b')]));return}
  const hm=e.target.closest('[data-wyehome]');if(hm){const o={...(S.bPos||{})};delete o['w'+hm.dataset.wyehome.slice(1)];S.bPos=o;tick();render();return}
  const dl=e.target.closest('[data-wyedel]');if(dl){delWye(dl.dataset.wyedel);return}
  const dq=e.target.closest('[data-dq]');if(dq){const id=dq.dataset.id;if(dq.dataset.dq==='ok'){const o={...(S.bDuct||{})};if(tightAtt())o[id]={x:'ok',q:'round'};else delete o[id];S.bDuct=o}
    else{const r=ductRec(id),o={...(S.bDuct||{})},dflt=tightAtt()?{...DUCT_DEF,x:'both',q:'flat'}:DUCT_DEF;ductPieces().forEach(pc=>{const n={...(o[pc.id]||{})};['h','j','c','x','q'].forEach(f=>{if(r[f]===dflt[f])delete n[f];else n[f]=r[f]});if(Object.keys(n).length)o[pc.id]=n;else delete o[pc.id]});S.bDuct=o}
    DUCTOK=false;tick();render();return}
  const ck=e.target.closest('[data-check]');if(ck)checkRun(ck.dataset.check)});
