/* ◎: everything on this system you can point out, issues first */
/* clearing every point-out at once (the Missing / Needs attention marks, the duct conditions, and their notes): tap, tap again to confirm, then Undo for a few seconds.
   What comes from how the system is set up (no filter, a dirty filter, no secondary switch) stays: that's changed on the part itself. */
const _clr={arm:0,undo:null,t:0};
const clearable=x=>{if(x.sel==='attic')return x.sub==='tight'||!x.sub&&!!(S.bStat||{}).attic;const id=x.sub||(x.sel.startsWith('run:')?x.sel.slice(4):x.sel);return !!(S.bStat||{})[id]||isDuctSel(x.sel)&&ductBad(id)};
function clrRow(iss){if(SHOW)return '';
  if(_clr.undo){const left=iss.filter(x=>!clearable(x));return `<div class="pickclr"><span>Point-outs cleared.</span><button type="button" id="bClrUndo">Undo</button></div>`+(left.length?`<p class="picknote">Still listed because that's how the system is set up; change it on the part: ${left.map(x=>esc(selName(x.sel,x.sub))).join(' · ')}</p>`:'')}
  const n=iss.filter(clearable).length;if(!n)return '';
  return `<div class="pickclr"><button type="button" id="bClrMarks"${_clr.arm?' class="arm"':''}>${_clr.arm?(n===1?'Tap again to clear it':`Tap again to clear all ${n}`):`Clear all point-outs (${n})`}</button></div>`}
