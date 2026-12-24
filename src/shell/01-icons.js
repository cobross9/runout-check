/* ---------------- icons (own line drawings, stroke = currentColor) ---------------- */
const SV=(b)=>`<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const corr=(x0,x1,y,amp=3,step=4)=>{let d=`M${x0} ${y-7}`;for(let x=x0;x<x1;x+=step)d+=` l${step/2} ${-amp} l${step/2} ${amp}`;d+=` M${x0} ${y+7}`;for(let x=x0;x<x1;x+=step)d+=` l${step/2} ${amp} l${step/2} ${-amp}`;return d};
const ICON={
 flex:SV(`<path d="${corr(6,58,20)}"/>`),
 metal:SV(`<rect x="6" y="12" width="52" height="16" rx="8"/><path d="M14 12v16M50 12v16" stroke-opacity=".4"/>`),
 rect:SV(`<rect x="8" y="10" width="48" height="20"/><path d="M8 10l6-5h48l-6 5M56 10l6-5v20l-6 5"/>`),
 board:SV(`<rect x="8" y="9" width="48" height="22"/><rect x="12" y="13" width="40" height="14" stroke-dasharray="2 2"/>`),
 c0:SV(`<path d="${corr(4,60,20,2,5)}"/><path d="M4 33h56" stroke-opacity=".35"/>`),
 c15:SV(`<path d="${corr(4,60,20,3.5,4)}"/>`),
 c30:SV(`<path d="${corr(4,60,20,5,3)}"/>`),
 c45:SV(`<path d="M4 20c6-14 10 14 16 0s10 14 16 0 10 14 16 0 6 0 8 0" /><path d="M4 28c6-14 10 14 16 0s10 14 16 0 10 14 16 0 6 0 8 0"/>`),
 s0:SV(`<path d="M8 4v10M56 4v10"/><path d="M8 14h48M8 24h48"/>`),
 s1:SV(`<path d="M8 4v8M56 4v8"/><path d="M8 12q24 10 48 0M8 22q24 10 48 0"/>`),
 s2:SV(`<path d="M8 4v6M56 4v6"/><path d="M8 10q24 22 48 0M8 20q24 22 48 0"/>`),
 s3:SV(`<path d="M4 4v6M32 4v6M60 4v6"/><path d="M4 10q14 26 28 0t28 0M4 18q14 26 28 0t28 0"/>`),
 plenum:SV(`<rect x="6" y="6" width="26" height="28"/><path d="M32 14h26M32 26h26"/>`),
 wye:SV(`<path d="M4 14h20l16-10h18M4 26h20l16 10h18M24 14l10 6-10 6" /><path d="M34 20l6 0" stroke-opacity=".4"/>`),
 trunk:SV(`<rect x="4" y="22" width="56" height="14"/><path d="M26 22v-14M38 22v-14M26 8h12"/>`),
 jbox:SV(`<rect x="22" y="12" width="20" height="16"/><path d="M4 16h18M4 24h18M42 16h18M42 24h18M28 12v-8M36 12v-8M28 28v8M36 28v8"/>`),
 d0:SV(`<rect x="6" y="12" width="52" height="16" rx="8"/>`),
 d1:SV(`<rect x="6" y="12" width="52" height="16" rx="8"/><path d="M20 20h24" stroke-width="3"/><circle cx="32" cy="20" r="1.5"/>`),
 d2:SV(`<rect x="6" y="12" width="52" height="16" rx="8"/><path d="M24 13l16 14" stroke-width="3"/><circle cx="32" cy="20" r="1.5"/>`),
 d3:SV(`<rect x="6" y="12" width="52" height="16" rx="8"/><path d="M30 12.5l4 15" stroke-width="3"/><circle cx="32" cy="20" r="1.5"/>`),
 b1:SV(`<path d="M4 34h16a22 22 0 0 0 22-22V4M4 22h16a10 10 0 0 0 10-10V4"/>`),
 b2:SV(`<path d="M4 34h28a8 8 0 0 0 8-8V4M4 22h20a2 2 0 0 0 2-2V4"/>`),
 b45:SV(`<path d="M4 34h22l20-20V4M4 22h18l14-14V4"/>`),
 kink:SV(`<path d="${corr(4,26,20,3,4)}"/><path d="M26 13l6 8-6 6M38 13l-6 8 6 6"/><path d="${corr(38,60,20,3,4)}"/>`),
 ceil:SV(`<rect x="20" y="4" width="24" height="18"/><path d="M28 4v-2M36 4v-2"/><path d="M8 26h48M12 31h40M16 36h32"/>`),
 b90:SV(`<path d="M30 4v14a6 6 0 0 1-6 6H8M42 4v14a0 0 0 0 1 0 0"/><rect x="8" y="24" width="44" height="12"/><path d="M42 4v20"/>`),
 str:SV(`<path d="M4 14h22M4 26h22"/><rect x="26" y="8" width="32" height="24"/>`),
 end:SV(`<rect x="8" y="10" width="40" height="20"/><path d="M48 14h12M48 26h12"/><path d="M8 10l-4 6v20l4-6"/>`),
 dhung:SV(`<path d="M4 4h56" stroke-opacity=".4"/><path d="M4 16h56M4 30h56"/><path d="M15 4v27q0 3 3 3t3-3V4M43 4v27q0 3 3 3t3-3V4" stroke-width="2.4"/>`),
 dsag:SV(`<path d="M4 3h56" stroke-opacity=".4"/><path d="M4 10Q18 27 32 12T60 10M4 22Q18 39 32 24T60 22"/><path d="M29 3v22q0 3 3 3t3-3V3" stroke-width="2.4"/>`),
 dfloor:SV(`<path d="M2 37h60" stroke-opacity=".45"/><path d="M4 22h21q7 7 14 0h21M4 35h56"/><path d="M27 31l3-2 3 2 3-2" stroke-opacity=".55" stroke-width="1.4"/>`),
 dgood:SV(`<path d="M4 12h56M4 28h56"/><path d="M14 12v16M24 12v16M34 12v16M44 12v16M54 12v16" stroke-opacity=".25"/>`),
 dworn:SV(`<path d="M4 12h56M4 28h56"/><path d="M38 12v16M45 12v16" stroke-opacity=".55"/><path d="M11 15l3 4-1 4 2 3M23 13l-2 5 3 4M54 15l-2 4 2 3" stroke-width="1.4"/>`),
 dtorn:SV(`<path d="M4 12h56M4 28h56"/><path d="M21 15l5 2 4-2 5 2 5-1-2 5-6 1-5-2-5 1z" stroke-width="1.6"/><path d="M27 21l1 11 6-8" stroke-width="1.6"/>`),
 dgone:SV(`<path d="M4 12h56"/><path d="M4 28h7M20 28h5M38 28h5M52 28h8"/><path d="M11 28l2 8M15 28l-1 6M25 28q4 8 8 2t5-2M43 28l1 8M47 28l-2 7" stroke-width="1.6"/><path d="M17 16q4 6 10 2M40 15q5 5 9 1" stroke-opacity=".5"/>`),
 don:SV(`<path d="M4 8h24q12 0 12 12v8M4 18h18q6 0 6 6v4"/><path d="M22 28h24v8H22z"/>`),
 dccov:SV(`<path d="M8 5v30" stroke-width="3"/><path d="M8 11h52M8 29h52"/><path d="M15 10v20" stroke-width="2.6" stroke-opacity=".6"/><path d="M26 11v18M38 11v18M50 11v18" stroke-opacity=".25"/>`),
 dcbare:SV(`<path d="M8 5v30" stroke-width="3"/><path d="M8 15h16M8 25h16" stroke-dasharray="2.2 2.2"/><path d="M24 9v22M24 9h36M24 31h36"/><path d="M16 28c1 2 1.8 3 1.8 4.1a1.8 1.8 0 0 1-3.6 0c0-1.1.8-2.1 1.8-4.1z" stroke-width="1.4"/>`),
 dwcov:SV(`<path d="M4 15h20l10-9h26M4 29h20l10 9h26M24 15v14M34 6v32" stroke-width="2"/><path d="M28 13v18M30 11v22" stroke-opacity=".55" stroke-width="2.6"/>`),
 dwbare:SV(`<path d="M4 15h14M4 29h14M44 6h16M44 38h16" /><path d="M18 17l8 0 8-7h10M18 27h8l8 7h10" stroke-dasharray="2.2 2.4"/><path d="M27 33c1 2 2 3 2 4.2a2 2 0 0 1-4 0c0-1.2 1-2.2 2-4.2zM37 31c.8 1.6 1.6 2.5 1.6 3.4a1.6 1.6 0 0 1-3.2 0c0-.9.8-1.8 1.6-3.4z" stroke-width="1.4"/>`),
 dxok:SV(`<path d="M4 9h56M4 21h56"/><path d="M4 27h56M4 39h56" stroke-opacity=".55"/>`),
 dqround:SV(`<path d="M10 8h44M10 32h44"/><ellipse cx="10" cy="20" rx="5" ry="12"/><path d="M54 8a5 12 0 0 1 0 24"/>`),
 dqflat:SV(`<path d="M10 8h10q6 8 12 8t12-8h10M10 32h10q6-8 12-8t12 8h10"/><ellipse cx="10" cy="20" rx="5" ry="12"/><path d="M54 8a5 12 0 0 1 0 24"/><path d="M26 3v6M32 3v8M38 3v6" stroke-width="1.4" stroke-opacity=".7"/>`),
 dxcrimp:SV(`<path d="M4 10h18l8 7 4 0 8-7h18M4 30h18l8-7 4 0 8 7h18"/><path d="M30 15l4 2M30 25l4-2" stroke-width="1.4"/>`),
 dxtouch:SV(`<path d="M4 6h56M4 20h56"/><path d="M4 20h56M4 34h56" stroke-opacity=".6"/><path d="M31 23c1 2 2 3 2 4.4a2 2 0 0 1-4 0c0-1.4 1-2.4 2-4.4z" stroke-width="1.4"/>`),
 dxboth:SV(`<path d="M4 6h18l6 5 4 0 6-5h22M4 20h56"/><path d="M4 20h56M4 34h56" stroke-opacity=".6"/><path d="M45 23c1 2 2 3 2 4.4a2 2 0 0 1-4 0c0-1.4 1-2.4 2-4.4z" stroke-width="1.4"/>`),
 doff:SV(`<path d="M38 28h22v8H38z"/><path d="M43 28v-4h12v4"/><path d="M4 24h14M4 36h14"/><path d="M18 24c3 0 3 12 0 12"/><path d="M23 30h9m-3-3l3 3-3 3" stroke-opacity=".7"/>`),
};
document.querySelectorAll('[data-icon]').forEach(el=>{const i=ICON[el.dataset.icon];if(i)el.insertAdjacentHTML('afterbegin',i)});
$('probeDiagram').innerHTML=`<svg viewBox="0 0 320 124" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-label="Where to probe">
<rect x="110" y="20" width="100" height="80" rx="3"/><path d="M110 60h100" stroke-dasharray="3 3"/>
<text x="160" y="47" text-anchor="middle">blower</text><text x="160" y="90" text-anchor="middle">coil</text>
<path d="M30 60h80M210 60h80" stroke-width="2"/><path d="M30 44h80v32H30zM210 44h80v32h-80z" stroke-opacity=".5"/>
<text x="70" y="36" text-anchor="middle">return</text><text x="250" y="36" text-anchor="middle">supply plenum</text>
<circle class="pt" cx="92" cy="60" r="5" stroke="none"/><circle class="pt" cx="228" cy="60" r="5" stroke="none"/>
<text x="92" y="98" text-anchor="middle">probe here (−)</text><text x="228" y="98" text-anchor="middle">probe here (+)</text>
<path d="M40 60l-8-4v8z" fill="currentColor"/><path d="M280 60l8-4v8z" fill="currentColor"/>
<text x="160" y="116" text-anchor="middle">TESP = return + supply, both entered as positive numbers</text></svg>`;
try{if(!localStorage.getItem('runout-seen')){['howSys','howRun','howEq','howDiag'].forEach(id=>$(id).open=true);localStorage.setItem('runout-seen','1')}}catch(e){}

