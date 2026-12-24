/* (v155) the supply plenum's condition in the customer's words: each thing he marked a story [how soon, title, what we found, what it
   means for you, what we'll do, how it's said as one more thing found]; the growth's says how much and where */
function plenStory(k){const at=patOf(),amt=pamtOf(),wh=joinSay(at.map(patSay));
  switch(k){
    case 'growth':return ['soon','There’s microbial growth inside your supply plenum',`We found ${amt==='light'?'a few spots of microbial growth':amt==='heavy'?'heavy microbial growth':'patches of microbial growth'} inside your supply plenum, the box your air leaves from${wh?': '+wh:''}.`,
      'It’s growth like mold or mildew, and it thrives where the air is cool and damp. All the air your system sends to your rooms passes over it first, so spores and musty smells can ride along into every room.',
      amt==='light'?'Clean the inside and treat it so it doesn’t come back.':'Replace the plenum with a new one, sealed tight, so the growth is gone.','microbial growth inside it'];
    case 'dust':return ['watch','Dust has built up inside your supply plenum','Dust and debris have built up inside your supply plenum, the box your air leaves from.','The air to your rooms passes over it on its way, and dust holds the moisture that mold and mildew feed on.','Clean out the plenum.','dust built up inside it'];
    case 'wet':return ['soon','Your supply plenum is wet inside','We found water inside your supply plenum, and the board it’s made of is wet.','Wet board stops insulating, sags and leaks air, and it’s where mold and mildew start. The water is coming from somewhere: the coil, its drain or sweating.','Find and stop the water, and replace the wet board.','water inside it'];
    case 'sweat':return ['soon','Your supply plenum is sweating','The outside of your supply plenum is wet with condensation.','The cold air inside meets the hot, humid attic air outside. The water soaks the board and can drip onto your ceiling, and the cooling that makes it is cooling you paid for, lost to the attic.','Seal it and insulate it so it stops sweating.','sweating on the outside'];
    case 'seams':return ['soon','The seams on your supply plenum are coming apart','The tape on your supply plenum’s seams is loose or coming off.','Cooled air leaks out into the attic and hot attic air gets in, so your rooms get less of what you pay to cool.','Seal the seams with mastic so they stay shut.','seams coming loose'];
    case 'collar':return ['soon','Air is leaking where your ducts connect','Air is leaking where the ducts to your rooms connect to your supply plenum.','Cooled air leaks into the attic instead of reaching your rooms, and the humid attic air can make the plenum sweat.','Seal the collars to the plenum with mastic.','leaks where the ducts connect'];
    case 'crush':return ['watch','Your supply plenum is damaged','The board your supply plenum is made of is crushed or torn.','It can leak air, and a crushed spot can choke the air to the ducts nearby.','Repair or replace the damaged board.','damaged board']}
  return null}
// the caption's line: what's there, in a few words
function plenLine(){const q=pqOf();if(!q.length)return '';const at=patOf(),amt=pamtOf(),g=q.includes('growth')?`${amt==='light'?'A few spots of microbial growth':amt==='heavy'?'Heavy microbial growth':'Patches of microbial growth'} inside it${at.length?': '+joinSay(at.map(patSay)):''}.`:'';
  const rest=q.filter(k=>k!=='growth').map(k=>plenStory(k)[5]);return (g+(rest.length?(g?' Also ':'')+(g?joinSay(rest):joinSay(rest).replace(/^./,c=>c.toUpperCase()))+'.':'')).trim()}
// on the drawing's flag, and in the findings
const plenShort=()=>{const q=pqOf();return q.length?(PQ.find(p=>p[0]===q[0])[1].toLowerCase()+(q.length>1?' and more':'')):'needs attention'};
const plenBits=()=>pqOf().map(k=>k==='growth'?'microbial growth'+(patOf().length?' '+joinSay(patOf().map(patSay)):'')+', '+(PAMT.find(p=>p[0]===pamtOf())||PAMT[1])[1].toLowerCase():PQ.find(p=>p[0]===k)[1].toLowerCase());
const plenTop=()=>pqOf().slice().sort((a,b)=>WK_ORD.indexOf(plenStory(a)[0])-WK_ORD.indexOf(plenStory(b)[0]))[0]||'';// the most pressing thing he marked
