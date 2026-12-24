/* (v155) the supply plenum's condition as found (bPlenC, one system's): what's wrong (q), where the growth is (at), how much of it (amt).
   It counts only while the plenum's marked Needs attention (marking it Good clears it). PQ_IN: what's inside it, that the cut in the
   drawing shows. Where: the places on the inside, named for how the plenum sits (standing up, its far end is the top or the bottom) */
const PQ=[['growth','Microbial growth'],['dust','Dust and debris inside'],['wet','Water or wet board'],['sweat','Sweating outside'],['seams','Seams or tape coming loose'],['collar','Leaking at the collars'],['crush','Crushed or torn board']],
  PQ_IN=['growth','dust','wet'],PAMT=[['light','Light'],['mod','Moderate'],['heavy','Heavy']],PAT_K=['coil','bottom','walls','top','collars','end','all'];
let PLOOK=null;// looking inside the plenum: {key: which system, show: in Client Presentation View or not, prev: the view to go back to, go: frame it}
function plenClean(c){const o={q:'',at:'',amt:''};if(!c||typeof c!=='object'||Array.isArray(c))return o;
  const ok=(v,re)=>typeof v==='string'?v.split(',').filter((k,i,a)=>re.test(k)&&a.indexOf(k)===i).join(','):'';
  o.q=ok(c.q,/^(growth|dust|wet|sweat|seams|collar|crush)$/);o.at=ok(c.at,/^(coil|bottom|walls|top|collars|end|all)$/);o.amt=/^(light|mod|heavy)$/.test(c.amt)?c.amt:'';return o}
function patList(){const o=S.bOrient;return o==='horiz'?[['coil','Right after the coil'],['bottom','On the bottom'],['walls','On the side walls'],['top','Up top'],['collars','Around the collars'],['end','At the end cap'],['all','All over']]
  :[['coil',o==='down'?'Right under the coil':'Right above the coil'],['walls','On the walls'],['end',o==='down'?'Down at the end cap':'Up at the top'],['collars','Around the collars'],['all','All over']]}
function patSay(k){const o=S.bOrient;return ({coil:o==='horiz'?'right after the coil':o==='down'?'right under the coil':'right above the coil',bottom:'on the bottom',walls:o==='horiz'?'on the side walls':'on the walls',
  top:'along the top',collars:'around the duct collars',end:o==='horiz'?'at the far end':o==='down'?'down at the far end':'up at the top',all:'all over the inside'})[k]||''}
function pqOf(){if(pstat('plenum')!=='attn')return [];const q=plenClean(S.bPlenC).q.split(',');return PQ.map(x=>x[0]).filter(k=>q.includes(k))}
function patOf(){if(!pqOf().includes('growth'))return [];const a=plenClean(S.bPlenC).at.split(','),L=patList().map(x=>x[0]);return a.includes('all')?['all']:L.filter(k=>a.includes(k))}
function pamtOf(){return pqOf().includes('growth')?plenClean(S.bPlenC).amt||'mod':''}
function plenInside(){return pqOf().filter(k=>PQ_IN.includes(k))}
function plookOn(){return !!PLOOK&&buildSel==='plenum'}
