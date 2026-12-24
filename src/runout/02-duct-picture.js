/* ---------------- Runout schematic + static budget ---------------- */
function wavy(x0,x1,y,amp,step){let d=`M${x0} ${y}`;for(let x=x0;x<x1;x+=step)d+=` l${step/2} ${-amp} l${step/2} ${amp}`;return d}
function drawRun(inst){
  const W=360,H=96;let x=8;const parts=[],taps=[];const Y=50;
  taps.push(`<rect data-tap="path" x="0" y="10" width="${S.path==='plenum'?46:140}" height="86" fill="transparent" style="cursor:pointer"><title>tap: cycle path</title></rect>`);
  parts.push(`<rect x="${x}" y="22" width="30" height="56" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="${x+15}" y="90" text-anchor="middle">plenum</text>`);x+=30;
  const flex=S.mat==='flex';
  if(S.path==='wye'||S.path==='sub'){
    const tl=60;parts.push(`<path d="M${x} ${Y-8}h${tl}M${x} ${Y+8}h${tl}" stroke="currentColor" stroke-width="1.6" fill="none"/><text x="${x+tl/2}" y="${Y-12}" text-anchor="middle">${S.tdia}" trunk · ${fmt(inst.tl.Qt)} CFM</text>`);x+=tl;
    if(S.path==='wye'){for(let i=0;i<Math.min(S.wyes,3);i++){parts.push(`<path d="M${x} ${Y-8}h14l10-10M${x} ${Y+8}h14l10 10M${x+14} ${Y-8}v16" stroke="currentColor" stroke-width="1.4" fill="none"/>`);x+=26}
      parts.push(`<path d="M${x} ${Y-8}h10${S.wyeLeg==='branch'?'l16-14':'h16'}M${x} ${Y+8}h10${S.wyeLeg==='branch'?'l16 14':'h16'}" stroke="var(--accent)" stroke-width="1.8" fill="none"/>`);x+=26;}
    else{parts.push(`<rect x="${x}" y="${Y-16}" width="26" height="32" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M${x+6} ${Y-16}v-6M${x+16} ${Y-16}v-6M${x+6} ${Y+16}v6M${x+16} ${Y+16}v6" stroke="currentColor" stroke-width="1.2"/><text x="${x+13}" y="${Y+30}" text-anchor="middle">subplenum</text>`);x+=26}
  } else if(S.path==='trunk'){const tl=50;parts.push(`<rect x="${x}" y="${Y-14}" width="${tl}" height="28" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="${x+tl/2}" y="${Y-18}" text-anchor="middle">metal trunk</text>`);x+=tl}
  taps.push(`<rect data-tap="damper" x="${x}" y="${Y-14}" width="18" height="28" fill="transparent" style="cursor:pointer"><title>tap: cycle damper</title></rect>`);
  if(S.damper>0||S.zdamp>0){const ang=(S.damper>=0.3||S.zdamp>=0.5)?1.3:(S.damper>=0.1||S.zdamp>=0.1)?0.8:0.1;const c=5*Math.cos(ang),sn=5*Math.sin(ang);parts.push(`<circle cx="${x+8}" cy="${Y}" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M${(x+8-c).toFixed(1)} ${(Y-sn).toFixed(1)}L${(x+8+c).toFixed(1)} ${(Y+sn).toFixed(1)}" stroke="currentColor" stroke-width="2"/>`);x+=18}
  const endX=W-44;const runL=Math.max(40,endX-x);
  const fc=flexCondition();const amp=flex?(fc.pct>30?5:fc.pct>4?3.5:2):0,step=flex?(fc.pct>30?3:fc.pct>4?4:6):0;
  const sag=S.sag>=3?26:S.sag===2?16:S.sag===1?8:0;
  taps.push(`<rect data-tap="flex" x="${x}" y="${Y-40}" width="${runL}" height="80" fill="transparent" style="cursor:pointer"><title>tap: cycle flex condition</title></rect>`);
  if(flex){
    const mid=x+runL/2;
    const top=sag?`M${x} ${Y-7} Q${mid} ${Y-7+sag*2} ${x+runL} ${Y-7}`:wavy(x,x+runL,Y-7,amp,step);
    const bot=sag?`M${x} ${Y+7} Q${mid} ${Y+7+sag*2} ${x+runL} ${Y+7}`:wavy(x,x+runL,Y+7,amp,step);
    parts.push(`<path d="${top}" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="${bot}" stroke="currentColor" stroke-width="1.4" fill="none"/>`);
    if(sag)parts.push(`<path d="${wavy(x,x+runL,Y+sag,amp,step)}" stroke="currentColor" stroke-width="1" fill="none" opacity=".5"/>`);
    for(let k=0;k<S.kinks&&k<4;k++){const kx=x+runL*(k+1)/(Math.min(S.kinks,4)+1);parts.push(`<path d="M${kx-5} ${Y-10}l5 8-5 8M${kx+5} ${Y-10}l-5 8 5 8" stroke="var(--bad)" stroke-width="1.6" fill="none"/>`)}
  } else parts.push(`<rect x="${x}" y="${Y-7}" width="${runL}" height="14" fill="none" stroke="currentColor" stroke-width="1.6"/>`);
  const nb=S.bend1+S.bend2+S.bend45;
  parts.push(`<text x="${x+runL/2}" y="${Y-16}" text-anchor="middle">${S.mat==='rect'?S.rw+'x'+S.rh:S.dia+'"'} ${S.mat} · ${S.len} ft${nb?' · '+nb+' bend'+(nb>1?'s':''):''}</text>`);
  x=endX;
  taps.push(`<rect data-tap="boot" x="${x-4}" y="${Y-30}" width="40" height="64" fill="transparent" style="cursor:pointer"><title>tap: cycle boot</title></rect>`);
  parts.push(`<rect x="${x}" y="${Y-12}" width="28" height="24" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M${x+4} ${Y+12}v6h20v-6" stroke="currentColor" stroke-width="1.2" fill="none"/><text x="${x+14}" y="90" text-anchor="middle">boot</text>`);
  parts.push(`<text x="${x+14}" y="${Y-18}" text-anchor="middle" style="font-weight:700;fill:var(--accent)">${fmt(inst.Q)} CFM</text>`);
  $('schem').innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-label="run schematic">${parts.join('')}${taps.join('')}</svg><p class="note" style="margin:2px 0 0">Tap the start, the flex, the damper or the boot to cycle them.</p>`;
  const D=diamEq();const Q=inst.Q,fr=frClean(Q,D)*inst.k;
  const seg=[['Trunk',inst.tl.dp,'var(--ink2)'],['Zone damper',S.zdamp,'var(--muted)'],['Manual damper',S.damper,'var(--line2)'],['Fittings',fr*inst.f.el/100,'var(--accent2)'],['Straight duct',fr*inst.len/100,'var(--accent)'],['Register',S.reg,'var(--good)']];
  const used=seg.reduce((a,x)=>a+x[1],0);const tot=Math.max(S.avail,used)||1;
  $('budget').innerHTML=seg.filter(x=>x[1]>0).map(x=>`<i style="width:${x[1]/tot*100}%;background:${x[2]}" title="${x[0]}"></i>`).join('');
  $('budgetLegend').innerHTML=seg.filter(x=>x[1]>0).map(x=>`<span><i style="background:${x[2]}"></i>${x[0]}<b>${fmt(x[1],3)}"</b></span>`).join('')+`<span style="grid-column:1/-1;color:var(--ink2)">Plenum static ${fmt(S.avail,2)}" · ${fmt(Math.min(100,used/S.avail*100))}% used by this path</span>`;
  if(document.activeElement!==$('cfmR'))$('cfmR').value=S.cfm;if(document.activeElement!==$('lenR'))$('lenR').value=S.len;if(document.activeElement!==$('cutR'))$('cutR').value=S.cut;
}
