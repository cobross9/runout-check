/* ---------------- System pressure map ---------------- */
function drawPmap(ret,fd,cd,sup){
  const W=360,H=118,Y=58;const segs=[['return duct',ret-fd-cd],['filter',fd],['coil',cd],['supply',sup]].filter(x=>x[1]>0);
  const worst=segs.reduce((a,x)=>x[1]>a[1]?x:a,['',0])[0];
  const col=n=>n===worst&&segs.length>1?'var(--bad)':'currentColor';
  const parts=[];
  parts.push(`<path d="M10 ${Y-10}h70M10 ${Y+10}h70" stroke="${col('return duct')}" stroke-width="1.6" fill="none"/><path class="flow" d="M14 ${Y}h66" stroke="var(--accent)" stroke-width="2" fill="none"/>`);
  parts.push(`<text x="38" y="${Y-16}" text-anchor="middle">return</text><text x="38" y="${Y+26}" text-anchor="middle" style="font-weight:700">−${fmt(ret,2)}"</text>`);
  parts.push(`<rect x="84" y="${Y-18}" width="10" height="36" fill="none" stroke="${col('filter')}" stroke-width="1.6" stroke-dasharray="2 2"/><text x="89" y="${Y-30}" text-anchor="middle">filter</text>${fd>0?`<text x="89" y="${Y+38}" text-anchor="middle">−${fmt(fd,2)}</text>`:''}`);
  parts.push(`<rect x="100" y="14" width="150" height="88" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/>`);
  parts.push(`<circle cx="140" cy="${Y}" r="20" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M140 ${Y}l0-14M140 ${Y}l12 7M140 ${Y}l-12 7" stroke="currentColor" stroke-width="1.6"/><text x="140" y="${Y+34}" text-anchor="middle">blower</text>`);
  parts.push(`<path d="M190 ${Y-26}l16 52M198 ${Y-26}l16 52M206 ${Y-26}l16 52" stroke="${col('coil')}" stroke-width="1.6" fill="none"/><text x="206" y="${Y+34}" text-anchor="middle">coil</text>${cd>0?`<text x="206" y="${Y-30}" text-anchor="middle">−${fmt(cd,2)}</text>`:''}`);
  parts.push(`<path class="flow" d="M94 ${Y}h22M162 ${Y}h24M224 ${Y}h22" stroke="var(--accent)" stroke-width="2" fill="none"/>`);
  parts.push(`<path d="M250 ${Y-10}h100M250 ${Y+10}h100" stroke="${col('supply')}" stroke-width="1.6" fill="none"/><path class="flow" d="M252 ${Y}h96" stroke="var(--accent)" stroke-width="2" fill="none"/>`);
  parts.push(`<text x="300" y="${Y-16}" text-anchor="middle">supply plenum</text><text x="300" y="${Y+26}" text-anchor="middle" style="font-weight:700">+${fmt(sup,2)}"</text>`);
  parts.push(`<text x="180" y="112" text-anchor="middle">TESP ${fmt(ret+sup,2)}" · biggest drop: ${worst||'—'}</text>`);
  $('pmap').innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-label="pressure map">${parts.join('')}</svg>`;
}
