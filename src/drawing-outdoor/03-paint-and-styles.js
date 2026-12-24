/* the cabinet's paint as [sides, top], by the same finishes as the furnaces' */
const OUT_PAINT={gray:['#e2e4e2','#d0d3d1'],white:['#f3f4f4','#b4b9be'],beige:['#ded2bb','#6a5f4f'],dbeige:['#b6a58b','#3b342a'],charcoal:['#61666c','#26292d'],dblue:['#3b5579','#1d2a3c'],taupe:['#a49a8f','#38332e'],green2:['#9fb195','#435345'],lgray:['#8f8e89','#9a9994'],cgray:['#8b8a86','#8b8a86'],tgray:['#4a4f4c','#3d403d'],ggray:['#505254','#55575a'],agray:['#8f9194','#47494c'],rgray:['#8e8a86','#928e8a']};// (v164) each maker's: sides, top// lgray (v164): Lennox's warm gray, the top the same as the sides, from the user's photos

/* ---- the picture: the back wall of the house (brick, the slab, the eave), the yard, and each system's unit on its pad, with its disconnect,
   whip, outlet and line set. Inches, the same projection as the system drawing (P), fitted to the box; with a part picked, the view closes in
   on it. Each part is its own tap target (.og, data-os = the part, data-ou = which system) ---- */
let _outSize=null,_outScroll='';const outSvc=W=>{const w=Math.max(8.5,W*0.29);return [w,w]};/* the service panel's front and side widths (the cut under it: w-0.6 in from the corner) */const _twc={c:null,m:new Map()};
function txtW(t,fs,w){const k=w+'|'+fs+'|'+t;let v=_twc.m.get(k);if(v!=null)return v;try{if(!_twc.c)_twc.c=document.createElement('canvas').getContext('2d');_twc.c.font=`${w} ${fs}px ${getComputedStyle(document.body).fontFamily}`;v=_twc.c.measureText(t).width}catch(e){v=t.length*fs*0.56}if(_twc.m.size>400)_twc.m.clear();_twc.m.set(k,v);return v}
/* (v164) how each maker builds its outdoor unit's sides, from their own product photos: cols = louvers in columns with a rib between (cw: a
   column's width), plain rounded corner posts (solid) or posts slotted across (slots); fine = fine louvers straight across the whole
   side, round the corners; bands = bands of fine upright slats with a flat rail between, round the corners; ribs = upright ribs with a narrow
   opening between, round the corners. spk: the fan guard's spokes; guard 'bars': a grille of straight bars instead of rings */
const OSTY={lennox:{lv:'cols',cw:2.9,post:'solid'},trane:{lv:'cols',cw:2.7,post:'solid'},ruud:{lv:'cols',cw:2.9,post:'slots'},carrier:{lv:'bands',post:'wrap'},goodman:{lv:'fine',post:'wrap',spk:5},amana:{lv:'ribs',post:'wrap',guard:'bars'},_:{lv:'cols',cw:4.6,post:'solid'}},oSty=u=>OSTY[outBrand(u)]||OSTY._;
