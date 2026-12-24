/* a note the tech can put on an option: what he marked, in his words (the pick, the note), and a line item's name for it */
function optTech(x){const s=x.sub||'',nt=noteOf(x.sel==='out'?s:x.sel.startsWith('asm:')?s:x.sel.startsWith('run:')?x.sel.slice(4):x.sel);let t='';
  try{if(x.sel==='out'){const q=oqTxt(s);t=q.length?q.join(', '):x.kind==='missing'?(x.rec?'recommended':'missing'):'needs attention'}else if(x.sel.startsWith('run:')||x.sel==='ret'&&ductBad('ret'))t=ductFound(x.sel==='ret'?'ret':x.sel.slice(4)).join(', ');
    else if(x.sel==='attic')t=x.sub?atticCap(x.sub).found:'needs attention';else t=x.kind==='missing'?'missing':x.sel==='filter'?'dirty':'needs attention'}catch(e){t=x.kind==='missing'?'missing':'needs attention'}
  return t+(nt?' · “'+nt+'”':'')}
function optFixName(x,f){const s=x.sub||'',sel=x.sel,miss=x.kind==='missing';
  if(sel==='out'){const keys=x.kind==='attn'?oqOf(s):[],has=k=>keys.includes(k);
    const N={ocap:'New capacitor',ocon:'New contactor (on/off switch)',owir:'Wiring repair',ofan:has('blade')?'New fan blade':has('cap')?'New fan capacitor':has('wires')&&keys.length===1?'Fan motor wiring repair':'New outdoor fan motor',
      ounit:has('dirty')?'Outdoor coil cleaning':has('fins')?'Straighten the coil fins':'Outdoor unit repair',ocomp:has('ground')?'New compressor':has('term')?'Compressor terminal repair':has('leak')?'Refrigerant leak repair':'Compressor repair',
      osol:'High-stage repair',odry:miss?'Add a filter drier':has('leak')?'Refrigerant leak repair':'New filter drier',olps:'Pressure switch repair',ohps:'Pressure switch repair',opad:miss?'Set the unit on a pad':'Pad repair',
      oclear:'Clear the space around the unit',otie:'Hurricane tie-downs',odisc:miss?'Add a power shut-off':has('big')?'Right-size the breaker':'New power shut-off',owhip:'New power cable (whip)',
      orcpt:miss?'Add a service outlet':has('gfci')?'Add GFCI protection':'Outlet repair',osurge:miss?'Surge protector':'New surge protector',ohs:'Hard start kit',olins:'New line set insulation',olsup:miss?'Line set cover':'Line set cover repair',
      owall:'Seal where the lines go in',ocaps:'Locking refrigerant caps'};return N[s]||(f.nm+' repair')}
  if(sel==='plenum'&&x.kind==='attn'&&pqOf().length){const k=plenTop();return {growth:pamtOf()==='light'?'Clean and treat the plenum':'Replace the supply plenum',dust:'Clean the supply plenum',wet:'Replace the wet plenum board',sweat:'Seal and insulate the plenum',seams:'Seal the plenum seams',collar:'Seal the plenum collars',crush:'Repair the supply plenum'}[k]||'Supply plenum repair'}
  if(sel.startsWith('run:')||sel==='ret'){const r=sel==='ret',T={off:r?'Reattach the return duct':'Reattach a duct',crimp:r?'Re-run the return duct':'Re-run a crimped duct',smush:r?'Re-run the return duct':'Re-run a flattened duct',floor:r?'Hang the return duct':'Hang a duct off the floor',
      sag:r?'Hang the return duct':'Hang a sagging duct',gone:r?'New return duct':'Replace a duct',torn:r?'New return duct':'Replace a duct',worn:r?'New return duct':'Replace a duct',touch:'Separate the touching ducts',bare:'Seal a duct connection'};return T[f.top]||(r?'Return duct repair':'Duct repair')}
  if(sel==='attic')return s==='ins'?'Attic insulation':s==='vent'?'Attic ventilation':s==='tight'?'Re-run the crowded ducts':'Attic repair';
  if(sel==='filter')return miss?'Add an air filter':'New air filter';
  if(sel.startsWith('asm:')){const M={float1:'Add a float switch',float2:'Add a float switch',panswitch:'Add a pan float switch',ptrap:'Add a drain trap',auxpan:'Add a drain pan',edrain:'Add an emergency drain line',disconnect:'Add a power shut-off',shutoff:'Add a gas shut-off valve',trap:'Add a gas sediment trap',drainins:'Insulate the drain line',mastic:'Seal the duct joints'};
    if(miss&&M[s])return M[s];if(s==='mastic')return 'Seal the duct joints';return (WKN[s]||(COMP[s]||{}).n||'Part')+' repair'}
  return (f.nm||'Part')+' repair'}
/* a line item from one of the tech's notes (the walkthrough's plain words for it), from the list, or his own */
// (the tech's own typed note stays his: it's left out of what the customer reads; he can put anything in those words himself)
const optNoNote=t=>String(t||'').replace(/\s*Your technician noted: “[^”]*”\.?/g,'').trim();
function optFromNote(x){const f=wkFind(x);if(!f)return null;const t1=optNoNote(f.found)||`We found a problem with ${f.nm?'your '+wkLow(f.nm):'it'}.`;
  return {id:optId(),k:'f:'+x.sel+'|'+(x.sub||''),n:optFixName(x,f),p:0,sel:x.sel,sub:x.sub||'',kind:'fix',w:f.where||'',t1,t2:optNoNote(f.means),t3:optNoNote(f.fix)}}
function optFromList(k){const a=OPT_ADD.find(q=>q.k===k);if(!a)return null;const v=q=>typeof q==='function'?q():q||'';return {id:optId(),k:'a:'+k,n:a.n,p:0,sel:a.sel,sub:a.sub,kind:'add',w:v(a.w),t1:v(a.t1),t2:v(a.t2),t3:''}}
const optOwn=()=>({id:optId(),k:'own',n:'',p:0,sel:'',sub:'',kind:'add',w:'',t1:'',t2:'',t3:''});
/* the tech's notes, the most urgent first */
function optNotes(){let L=[];try{L=issues()}catch(e){L=[]}return L.map(x=>{let f=null;try{f=wkFind(x)}catch(e){f=null}return f?{x,f}:null}).filter(Boolean).sort((a,b)=>WK_ORD.indexOf(a.f.urg)-WK_ORD.indexOf(b.f.urg))}
/* where a line item shows on the drawing, if that part is there to show */
function optSelOK(sel,sub){if(!sel)return false;try{if(sel==='out')return !sub||!!COMP[sub]&&COMP[sub].a==='out';if(sel.startsWith('asm:'))return asmComps(sel.slice(4)).includes(sub);if(sel.startsWith('run:'))return !!pieceOf(sel.slice(4));
  if(sel==='attic')return true;return partList().includes(sel)}catch(e){return false}}
function optPartName(it){if(!optSelOK(it.sel,it.sub))return '';try{return it.sel==='attic'?'the attic':selName(it.sel,it.sub)||''}catch(e){return ''}}
