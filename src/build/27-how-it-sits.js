/* how it sits, the way it's said in the field */
const FINISHES=[['gray','Light gray','#e4e5e3'],['white','White','#ffffff'],['beige','Beige','#e2d7c1'],['dbeige','Dark beige','#b6a58b'],['charcoal','Charcoal','#5c6167'],['dblue','Dark blue','#3b5579'],['taupe','Taupe metallic','linear-gradient(135deg,#c9c1b7,#8f857a 60%,#a49a8f)'],['green2','Sage two-tone','linear-gradient(135deg,#9fb195 50%,#435345 50%)'],['lgray','Lennox gray','linear-gradient(135deg,#aeb0af 50%,#8f8e89 50%)'],['cgray','Carrier gray','linear-gradient(135deg,#c1b8ab 50%,#8b8a86 50%)'],['tgray','Tarpaulin gray','linear-gradient(135deg,#3f444b 50%,#4a4f4c 50%)'],['ggray','Architectural gray','linear-gradient(135deg,#616264 50%,#505254 50%)'],['agray','Amana gray','linear-gradient(135deg,#5e6265 50%,#8f9194 50%)'],['rgray','Ruud gray','linear-gradient(135deg,#999492 50%,#8e8a86 50%)']];
/* the cabinet's color: this system's own pick, else the color set for its brand, else light gray */
const brandFinOf=b=>b&&b!=='other'?(S.brandFin||{})[b]||'':'',finNow=()=>S.uFinish||brandFinOf(S.uBrand)||'gray',finName=f=>((FINISHES.find(x=>x[0]===f)||[])[1]||'light gray').toLowerCase();
const HOWS=[['hl','Horizontal left'],['hr','Horizontal right'],['va','Vertical · attic'],['vc','Upflow · closet']];
const HOWNOTE={hl:'Lying on its side in the attic, the air coming out the left end as you face the service doors.',hr:'Lying on its side in the attic, the air coming out the right end as you face the service doors.',va:'Standing up in the attic: the return comes in at the bottom and the air goes out the top.',vc:'Standing in a closet: the return comes in at the bottom and the air goes out the top.'};
const howNow=()=>S.bOrient==='horiz'?(S.bFlow==='right'?'hl':'hr'):vAttic()?'va':'vc';
function setHow(v){if(v===howNow())return;if((v==='hl'||v==='hr')&&S.bOrient==='horiz'){flipFlow(v==='hl'?'right':'left');return}
  const loc0=cfgLoc(),h0=S.bOrient==='horiz',cl0=closetRet();
  if(v==='hl'||v==='hr'){S.bOrient='horiz';S.bLoc='attic';S.bFlow=v==='hl'?'right':'left'}else if(v==='va'){S.bOrient='up';S.bLoc='attic'}else{S.bOrient='up';S.bLoc='closet'}
  cfgAfter(loc0,h0,cl0)}
function fillYears(){['I','C','O'].forEach(w=>{if(S['uSerial'+w]&&!S['uYear'+w]){const d=serialDate(brandFor(w),S['uSerial'+w]);if(d)S['uYear'+w]=d.y}})}
function setUkey(k,v){if(k==='brand'){S.uBrand=S.uBrand===v?'':v;if(S.uBrandO===S.uBrand)S.uBrandO='';if(S.uBrandC===S.uBrand)S.uBrandC='';fillYears()}
  else if(k==='eff'){S.bEff=v;S.gAfue=v==='80'?80:(S.gAfue>=90?S.gAfue:96)}
  else if(k==='finish'){const auto=brandFinOf(S.uBrand)||'gray';S.uFinish=FINISHES.some(f=>f[0]===v)&&v!==auto?v:''}
  else if(k==='how'){setHow(v);return}
  tick();render()}
