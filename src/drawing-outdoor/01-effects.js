/* (v158) the outdoor unit as found, presenting: each thing marked on it shows what it does, at its part (where its tag's leader starts):
   heat off a dirty coil or a struggling fan, a motor or compressor humming against a weak capacitor, sparks at burnt contacts or bare
   wiring, refrigerant seeping from an open port, a cold line beading with sweat, a ring where there's nothing to watch run. Drawn in the
   outdoor drawing, under its tags, CSS only (held still with reduced motion); Our Design puts each right, so nothing shows. How it works
   and the whole unit running keep their own stories (ocStory, ouStory) */
const OFXK={ounit:{dirty:'heat',fins:'heat'},ofan:{stop:'ring',hum:'hum',slow:'heat',noise:'hum',blade:'hum',wires:'spark',cap:'hum',pit:'hum'},
  ocon:{pit:'spark',open:'ring',stuck:'hum',buzz:'hum',ants:'spark',coil:'ring',bulge:'hum',leak:'hum'},ocap:{bulge:'hum',leak:'hum',weak:'hum',high:'hum',volt:'hum',size:'hum',term:'spark',burnt:'spark',loose:'spark'},
  owir:{burnt:'spark',loose:'spark',chewed:'spark'},ocomp:{hum:'hum',trip:'heat',ground:'spark',noise:'hum',term:'spark',leak:'gas'},odry:{restrict:'frost',leak:'gas'},
  oclear:{wall:'heat',plant:'heat',deck:'heat',roof:'heat',dryer:'heat'},owhip:{bare:'spark',crack:'spark',out:'spark'},olins:{miss:'sweat',torn:'sweat',sun:'sweat',bare:'sweat',tape:'sweat'},ocaps:{miss:'gas',plain:'gas',one:'gas'}};
const OFXW={'ounit.dirty':'The dirty coil can’t shed the heat, so the compressor runs hot and your power bill climbs.','ounit.fins':'With its fins flattened, the coil can’t shed the heat, so the compressor runs hot.',
  'ofan.stop':'The fan doesn’t turn, so the heat can’t leave and the compressor overheats.','ofan.hum':'The fan motor hums and struggles to turn.','ofan.slow':'The fan turns too slowly, so the heat builds up in the coil.',
  'ofan.noise':'The fan shakes and rattles as it turns.','ofan.blade':'The bent blade wobbles and shakes the motor apart.','ofan.wires':'Its wiring can short and spark.',
  'ocon.pit':'The burnt contacts spark and lose voltage as heat every time it starts.','ocon.open':'The contacts don’t touch, so nothing runs.','ocon.stuck':'The contacts are welded shut: it keeps running when it should stop.',
  'ocon.buzz':'It chatters, hammering its contacts.','ocon.ants':'Ants caught between the contacts make it spark and sputter.','ocon.coil':'Its coil is burnt open: it never closes, and nothing runs.',
  'ocap.weak':'The weak capacitor can’t give the compressor its push: it hums, strains and runs hot.','ocap.term':'Its terminals can arc and spark.',
  'owir.burnt':'The burnt wiring can short and spark.','owir.loose':'Loose wiring arcs and heats up.','owir.chewed':'Chewed wiring can short and spark.',
  'ocomp.hum':'The compressor hums and struggles to start.','ocomp.trip':'The compressor overheats and shuts itself off.','ocomp.noise':'The compressor shakes and grinds.','ocomp.leak':'Refrigerant seeps out.',
  'odry.restrict':'The clogged drier chokes the refrigerant and frosts over.','odry.leak':'Refrigerant seeps out.','oclear.heat':'Hemmed in, it breathes its own hot air back in and runs hot.',
  'owhip.spark':'The damaged power cable can short and spark.','olins.sweat':'The bare cold line sweats and soaks up heat on its way to the house.','ocaps.gas':'With its caps missing, refrigerant can seep out of the ports.',
  hum:'It strains and runs harder than it should.',spark:'It can short and spark here.',heat:'It runs hot.',gas:'Refrigerant can seep out here.',frost:'It frosts over.',sweat:'It sweats.',ring:'Your technician will show you what’s wrong here.'};
// the effect for a part marked on the outdoor unit: the first of its marks that has one, else a ring
function ofxOf(sub){if(ostat(sub)!=='attn'&&ostat(sub)!=='missing')return null;const q=ostat(sub)==='attn'?oqOf(sub):[],T=OFXK[sub]||{};for(const k of q)if(T[k])return {k:T[k],q:k};
  if(sub==='ocap'&&capEval(outRec()).out)return {k:'hum',q:'weak'};return {k:'ring',q:''}}
function OFX_SAY(sub){const e=ofxOf(sub);if(!e)return '';if(sub==='ohs'&&e.k==='ring'){const A=hsAmps();return `Every time it starts, it can sit at about ${A.lra} amps${A.plate?', the LRA on its nameplate,':''} for a second or two.`}/* (v161) */return OFXW[sub+'.'+e.q]||OFXW[sub+'.'+e.k]||(sub==='ocap'&&e.k==='hum'?OFXW['ocap.weak']:'')||OFXW[e.k]||OFXW.ring}
function ofxSVG(tags,cur,sel){if(!SHOW||(AppCore&&AppCore.scenario==='after'))return '';const f=v=>v.toFixed(1);let s='';const seen=new Set();
  for(const t of tags){if(t.i!==cur||!t.sub||t.sub.charAt(0)==='@'||seen.has(t.sub))continue;const e=ofxOf(t.sub);if(!e)continue;seen.add(t.sub);const top=e.k==='heat'&&['ounit','oclear'].includes(t.sub)?tags.find(q=>q.i===cur&&q.sub==='ofan'):null,x=top?top.ax:t.ax,y=top?top.ay-6:t.ay,on=sel&&t.sub===sel?' on':sel?' off':'';let g='';
    if(e.k==='heat')g=[-7,0,7].map((d,j)=>`<path class="ofxw" style="animation-delay:${(-j*.45).toFixed(2)}s" d="M${f(x+d)} ${f(y-4)}c-3 -5 3 -9 0 -14c-3 -5 3 -9 0 -14"/>`).join('');
    else if(e.k==='hum')g=[0,1,2].map(j=>`<path class="ofxh" style="animation-delay:${(-j*.4).toFixed(2)}s" d="M${f(x-9)} ${f(y-6)}a9 9 0 0 0 0 12M${f(x+9)} ${f(y-6)}a9 9 0 0 1 0 12"/>`).join('');
    else if(e.k==='spark')g=[0,1,2].map(j=>{const ox=[0,-6,5][j],oy=[0,4,-5][j];return `<g class="ofxs" style="animation-delay:${(-j*.53).toFixed(2)}s;transform-origin:${f(x+ox)}px ${f(y+oy)}px"><path d="M${f(x+ox)} ${f(y+oy-6)}v12M${f(x+ox-6)} ${f(y+oy)}h12M${f(x+ox-4.2)} ${f(y+oy-4.2)}l8.4 8.4M${f(x+ox+4.2)} ${f(y+oy-4.2)}l-8.4 8.4"/><circle cx="${f(x+ox)}" cy="${f(y+oy)}" r="2"/></g>`}).join('');
    else if(e.k==='gas')g=[0,1,2].map(j=>`<path class="ofxg" style="animation-delay:${(-j*.7).toFixed(2)}s" d="M${f(x+(j-1)*5)} ${f(y-2)}c-2.5 -3 2.5 -6 0 -9c-2.5 -3 2.5 -6 0 -9"/>`).join('');
    else if(e.k==='frost')g=`<circle class="ofxi" cx="${f(x)}" cy="${f(y)}" r="9"/>`+[[0,0],[-5,-3],[5,-2],[-2,5],[4,4]].map(([a,b],j)=>`<path class="ofxc" style="animation-delay:${(-j*.5).toFixed(2)}s" d="M${f(x+a-2.6)} ${f(y+b)}h5.2M${f(x+a-1.3)} ${f(y+b-2.25)}l2.6 4.5M${f(x+a+1.3)} ${f(y+b-2.25)}l-2.6 4.5"/>`).join('');
    else if(e.k==='sweat')g=[-8,-2,4,10].map((d,j)=>`<g class="ofxd" style="animation-delay:${(-j*.62).toFixed(2)}s"><path d="M${f(x+d)} ${f(y+1)}c1.4 2 2.2 3.1 2.2 4.1a2.2 2.2 0 0 1 -4.4 0c0 -1 .8 -2.1 2.2 -4.1z"/></g>`).join('');
    else g=[0,1].map(j=>`<circle class="ofxr" style="animation-delay:${(-j*.9).toFixed(2)}s;transform-origin:${f(x)}px ${f(y)}px" cx="${f(x)}" cy="${f(y)}" r="6"/>`).join('');
    s+=`<g class="ofx ${e.k}${on}" data-ofx="${t.sub}">${g}</g>`}
  return s?`<g class="ofxl" aria-hidden="true">${s}</g>`:''}
