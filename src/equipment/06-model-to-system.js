/* what the model says goes onto the system: the drawing and the other screens follow. A furnace's or air handler's blower size only sets the
   tonnage when the outdoor unit hasn't */
function applyInfo(o,w){if(!o)return;const out=w==='O',oT=(modelInfo(S.uModelO,'O')||{}).tons;
  if(o.brand){if(w==='C'){if(!S.uBrandC&&o.brand!==S.uBrand&&famOf(o.brand)!==famOf(S.uBrand))S.uBrandC=o.brand}else if(!S.uBrand)S.uBrand=o.brand;else if(out&&famOf(o.brand)!==famOf(S.uBrand))S.uBrandO=o.brand}
  if(w==='C'){if(o.kind==='coil'&&o.tons&&!oT)S.tons=o.tons;return}// (v187) the coil's card: its model sets the coil's brand and, while the outside unit's model hasn't, the size. Nothing else
  if(o.kind==='furnace'&&!out){S.bHeat='gas';if(o.eff){S.bEff=o.eff;S.gAfue=o.afue?(o.afue<85?80:o.afue<94?90:96):o.eff==='80'?80:(S.gAfue>=90?S.gAfue:96)}if(o.kbtu)S.gIn=o.kbtu*1000;if(o.width)S.bCabW=o.width;if(o.blower)S.bBlower=o.blower;if(o.tons&&!oT)S.tons=o.tons}
  else if(o.kind==='ah'&&!out){S.bHeat=S.sysType==='hp'||S.bHeat==='ahhp'?'ahhp':'ah';if(o.width)S.bCabW=o.width;if(o.blower)S.bBlower=o.blower;if(o.tons&&!oT)S.tons=o.tons}
  else if(o.kind==='coil'){if(o.tons&&!oT)S.tons=o.tons}
  else if(o.kind==='ac'||o.kind==='hp'){S.sysType=o.kind;if(o.kind==='hp'&&S.bHeat==='ah')S.bHeat='ahhp';if(o.kind==='ac'&&S.bHeat==='ahhp')S.bHeat='ah';if(o.tons)S.tons=o.tons;if(o.refr)S.refr=o.refr;if(o.stages)S.stages=o.stages}
  else if(o.generic&&out&&o.tons)S.tons=o.tons}
