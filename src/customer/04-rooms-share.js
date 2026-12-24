// how much of what the rooms need is reaching them (a room getting more than it needs doesn't make up for one getting less)
function roomsPct(){const F=ductFlows(DUCTOK),R=ductPieces().filter(p=>p.kind!=='trunk');if(!R.length||F.none)return null;let need=0,got=0;R.forEach(p=>{const t=roomTarget(p.id),q=F.q[p.id]||0;need+=t;got+=Math.min(q,t)});return need>0?got/need:null}
/* the drawer under a spotlight while presenting (Tap to explain): the health chip and the part's name, what it does in a line, how it's doing in
   a line, Your System / Our Design for a duct or anything put right, and Details for the full story (what was found and why it matters,
   the attic picture, the code). With nothing tapped: how much of the air the rooms need is reaching them, and what the colors mean. On Our
   Design the arrows step through what it fixes */
let _capDet=false,_capKey='';

