function unitWord(){const w={gas:'Furnace',ah:'Air handler',ahhp:'Heat pump air handler'}[S.bHeat]||'Furnace',b=brandName(S.uBrand);return b?b+' '+w.toLowerCase():w}
const unitAge=()=>S.uYearI?', made '+S.uYearI+' ('+ageTxt(S.uYearI)+')':'';
/* the system sheet's first lines: which system, and what's on its labels */
function equipLines(){const L=[];if(S.units&&S.units.length>1){const nm=String(S.uName||'').replace(/[<>]/g,'').trim(),of=(S.unitIx+1)+' of '+S.units.length;L.push(nm?nm+' (system '+of+')':'System '+of)}
  const one=w=>{const md=S['uModel'+w],sr=S['uSerial'+w],y=S['uYear'+w],b=brandName(brandFor(w));if(!md&&!sr&&!y&&!(w==='I'&&b))return '';return [b,md].filter(Boolean).join(' ')+(sr?', serial '+sr:'')+(y?', made '+y+' ('+ageTxt(y)+')':'')};
  const i=one('I'),c=one('C'),o=one('O');if(i)L.push((S.bHeat==='gas'?'Furnace':'Air handler')+': '+i);if(c)L.push('Evaporator coil: '+c);if(o)L.push((S.sysType==='hp'?'Heat pump':'Condenser')+' (outside): '+o);return L.length?L.join('\n')+'\n':''}
