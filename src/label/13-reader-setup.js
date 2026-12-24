/* (v173) the label reader on the device (js/label.js): what the app knows about models and serials is handed to it once. The model
   patterns (a model the patterns only guess a size from doesn't count as known), the Brand families prefixes, the exact models of the
   component specs, the serial date rules */
if(window.RCLabel)RCLabel.setup({vendor:'vendor/tesseract/',
  modelInfo:q=>{const o=modelInfo(q,'I');return o&&!o.generic?o:null},
  span:q=>modelSpan(q),// (v192) how far a pattern checks a model: a suggestion changes nothing past it
  prefixes:EQ.flatMap(f=>f.p.map(p=>({p:eqNz(p),b:f.b,kind:{AC:'ac','Heat pump':'hp',Furnace:'furnace','Air handler':'ah',Coil:'coil'}[f.c]||'',n:f.n}))),
  exact:(()=>{let set=null;return q=>{if(!set){set=new Set();try{const X=SPX();if(X)X.P.forEach(d=>d[3].forEach(m=>set.add(spNz(m))))}catch(e){}}return set.has(q)}})(),
  serialYear:(b,s)=>serialDate(b,s),
  brandKey:t=>{const m=matchBrand(t);return m&&m.k!=='other'?m.k:''}});
