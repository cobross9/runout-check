const flagFor=(sub,kind,bb)=>SHOW?(fxSub(sub,kind,bb),pinAt((bb[0]+bb[2])/2,bb[1]-0.6,pinN('asm:'+COMP[sub].a,sub),kind)):flagRect(bb,kind)+flagLab(bb,kind,kind==='miss'?'no '+COMP[sub].s:COMP[sub].s+': '+(noteOf(sub)||'needs attention'));
/* wrap a piece with its sub-part; gh = this svg is the piece as it should be, drawn faint when it's missing */
const wrapSub=(sub,svg,gh)=>!svg?'':cstat(sub)==='missing'&&gh?`<g data-sub="${sub}" class="ghost"><g class="gbody">${svg}</g></g>`:`<g data-sub="${sub}">${svg}</g>`;
function flagsOnly(map){let s='';for(const sub in map){const st=cstat(sub);if(st==='ok'||!COMP[sub])continue;const bb=scanBB(SHOW&&sub==='mastic'?map[sub][0]:map[sub].join(''));/* (v156) presenting, the sealing's pin on its first joint */if(!isFinite(bb[0]))continue;if(SHOW&&sub==='mastic')fxSub(sub,st==='missing'?'miss':'attn',bb,map[sub].slice(0,10).map(p=>scanBB(p)).filter(b=>isFinite(b[0])));/* (v158) every joint leaks */s+=`<g data-sub="${sub}" data-asm="${COMP[sub].a}">${flagFor(sub,st==='missing'?'miss':'attn',bb)}</g>`}return s}
/* pieces [sub, svg, ghost?] in painter's order → wrapped, the faint missing ones on top, then one flag per flagged sub */
function pieceOut(pieces){let s='',g='';const map={};for(const [sub,svg,gh] of pieces){if(!svg)continue;(map[sub]=map[sub]||[]).push(svg);if(gh&&cstat(sub)==='missing')g+=wrapSub(sub,svg,1);else s+=wrapSub(sub,svg,0)}return s+g+flagsOnly(map)}
/* depth-sorted fittings tagged [depth, svg, sub, asm?] plus faint missing pieces → same */
function elsOut(els,ghosts=[]){const map={};els.forEach(e=>{if(e[2])(map[e[2]]=map[e[2]]||[]).push(e[1]);if(e[5])(map[e[5]]=map[e[5]]||[]).push(e[1])});let s=sortEls(els);ghosts.forEach(([sub,svg])=>{s+=wrapSub(sub,svg,1);(map[sub]=map[sub]||[]).push(svg)});return s+flagsOnly(map)}
/* a piece's normal label steps aside when its flag label shows */
const subLab=(sub,html)=>html&&cstat(sub)==='ok'?`<g data-sub="${sub}">${html}</g>`:'';
const asmG=(a,svg,sub)=>svg?`<g data-asm="${a}"${sub?` data-sub="${sub}"`:''}>${svg}</g>`:'';
/* tubeEls / foamEls tag every piece with its leg (from 0) or inner corner (from 1): tag each piece a or b by that */
function tagRun(run,n,segA,cornerA,a,b){run.forEach(e=>{const m=e[4]||{};if(m.leg!=null)e[2]=segA(m.leg)?a:b;else if(m.corner!=null)e[2]=cornerA(m.corner)?a:b});return run}
