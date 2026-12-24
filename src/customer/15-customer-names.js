/* (v156) presenting: what the customer calls each thing (the caption's title, the spotlight's name, the ◎ list, the big parts named on the
   drawing): the walkthrough's short names (WKN), never the tech's. Cooling coil, not Evaporator; Drain trap, not P-trap; Duct to a room */
const CASM={gas:'Gas line',vent:'Furnace vent',drain:'Drain line',pan:'Drain pan',lineset:'Refrigerant lines',elec:'Power and thermostat wire',seal:'Duct sealing',meter:'Coil feed'},CSUB={trap:'Gas line dirt trap'};
function custName(sel,sub){if(!sel)return '';
  if(sel.startsWith('asm:'))return sub?CSUB[sub]||WKN[sub]||selName(sel,sub):CASM[sel.slice(4)]||selName(sel,'');
  if(sel==='out')return !sub||sub==='ounit'?'Outdoor unit':WKN[sub]||selName(sel,sub);
  if(sel.startsWith('run:')){const p=pieceOf(sel.slice(4));return p&&p.kind==='trunk'?'Duct to two rooms':'Duct to a room'}
  if(sel==='ret')return chaseOn()?'Return':'Return duct';if(sel==='unit')return unitWord();if(sel==='attic')return sub?selName(sel,sub):'Your attic';
  return WKN[sel]||selName(sel,sub)}
