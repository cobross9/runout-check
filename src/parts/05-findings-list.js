/* everything marked missing or needing attention, in walk-through order */
function issues(){const out=[];
  ASM_ORDER.forEach(a=>asmComps(a).forEach(c=>{const s=cstat(c);if(s!=='ok')out.push({sel:'asm:'+a,sub:c,kind:s})}));
  partList().forEach(p=>{const s=pstat(p);if(s!=='ok')out.push({sel:p,sub:'',kind:s})});
  ductPieces().forEach(t=>{if(runStat(t.id)==='attn')out.push({sel:'run:'+t.id,sub:'',kind:'attn'})});
  return out.concat(atticIssues(),outIssues())}
function findingsText(){const f=issues();if(!f.length)return '';return '\nFindings: '+f.map(x=>{if(x.sel==='out'){const nt=[...oqTxt(x.sub),...(x.sub==='ounit'?fcFindTxt('ounit'):[]),noteOf(x.sub)].filter(Boolean);return (x.sub==='ounit'?'Outdoor unit':'Outdoor unit: '+selName(x.sel,x.sub).toLowerCase())+(x.rec?' recommended':x.kind==='missing'?' missing':' needs attention')+(nt.length?' ('+nt.join(', ')+')':'')}if(x.sel==='attic'){const c=atticCap(x.sub),nt=x.sub?'':noteOf('attic');return selName(x.sel,x.sub)+' needs attention ('+(x.sub?c.found:nt||'see the attic')+')'}
    const id=x.sub||(x.sel.startsWith('run:')?x.sel.slice(4):x.sel),nt=noteOf(id),bits=[...(isDuctSel(x.sel)&&ductBad(id)?(id==='ret'?ductFound(id,0,1).map(t=>'return duct '+t):ductFound(id,0,1)):[]),...(x.sel==='plenum'?plenBits():[]),...(id==='unit'?fcFindTxt('unit'):[]),...(nt?[nt]:[])];return selName(x.sel,x.sub)+' '+(x.kind==='missing'?'missing':'needs attention')+(bits.length?' ('+bits.join(', ')+')':'')}).join('; ')}
