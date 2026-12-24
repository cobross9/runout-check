/* Our Design, outside: everything marked put right, on a pad, a surge protector (and a hard start kit) where one was recommended, tied down where it has to be,
   the suction line's insulation protected, the unit off the house with a gutter over it when it was crowded */
function outFixed(o,iss){const n={...o,q:{}};if(iss.some(x=>x.sub==='ocap')){if(capEval(o).volt.length)n.cV=440;n.rH='';n.rF='';n.aH='';n.vH='';n.aF='';n.vF='';n.cAuto=''}if(n.pad==='ground')n.pad='concrete';if(n.surge==='rec'||n.surge==='spent')n.surge='yes';if(n.hs==='rec')n.hs='yes';if(n.wind)n.tie=1;
  if(iss.some(x=>x.sub==='olins')&&n.cov==='foam')n.cov='wrap';if(iss.some(x=>x.sub==='oclear')){if(n.wall<12)n.wall=12;n.gut=1}return n}
