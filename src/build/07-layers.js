/* ---- Layers: hide whole groups of parts on the drawing to show off the rest (all the ductwork to show the drain line, the drain to show the
   gas). Hidden groups are classes on the stage, so every redraw keeps them; the equipment always stays; picking a hidden part from ◎ or
   stepping to it brings its group back ---- */
const LAYERS=[['sup','Supply ducts','var(--accent)'],['ret','Return ducts','var(--ret)'],['drain','Drain & pan','#3a8fd8'],['gas','Gas line','#d6a21e'],['flue','Flue','#8d949b'],
  ['lines','Line set','#c87533'],['elec','Electrical','#5e6670'],['attic','Attic','#e2a9ae'],['labs','Labels','#a7abb0']];
let HIDE={},_filtBack=null;
const layList=()=>LAYERS.filter(([k])=>k==='gas'||k==='flue'?S.bHeat==='gas':k==='ret'?retFlex()>0:k==='attic'?S.bOrient!=='down':true);
const layOf=id=>!id?'':id.startsWith('run:')?'sup':id==='ret'?'ret':id==='attic'?'attic':id.startsWith('asm:')?({gas:'gas',drain:'drain',pan:'drain',vent:'flue',lineset:'lines',elec:'elec'})[id.slice(4)]||'':'';
function syncHide(){const st=$('bStage'),L=layList().map(l=>l[0]);LAYERS.forEach(([k])=>st.classList.toggle('hide-'+k,!!HIDE[k]&&L.includes(k)));
  const n=L.filter(k=>HIDE[k]).length,b=$('bFiltN');b.textContent=n?n+' off':'';b.hidden=!n;if(!$('bFiltPop').hidden)renderFilt();{const svg=$('bDraw').querySelector('svg');if(svg){badgeLabels(svg);tagsSolve(svg)}}}
function renderFilt(){const L=layList(),vis=L.filter(([k])=>!HIDE[k]&&k!=='labs'),solo=vis.length===1&&L.length>2?vis[0][0]:'';
  $('bFiltPop').innerHTML=`<div class="fh"><b>Show on the drawing</b>${L.some(([k])=>HIDE[k])?'<button type="button" data-fall>Show all</button>':''}</div><div class="fgrid">`
    +L.map(([k,n,c])=>`<div class="frow"><button type="button" class="ftog" data-f="${k}" aria-pressed="${!HIDE[k]}"><i style="background:${c}"></i>${n}</button>${k==='labs'?'':`<button type="button" class="fonly" data-only="${k}" aria-pressed="${solo===k}" aria-label="Only the ${n.toLowerCase()}">only</button>`}</div>`).join('')
    +'</div><p class="fnote">Tap to hide or show. "only" keeps just that with the equipment and zooms to it. The equipment always stays, and anything you pick from Point out comes back.</p>'}
const closeFilt=()=>{$('bFiltPop').hidden=true;$('bFilt').setAttribute('aria-expanded','false')};
function setHide(h){HIDE=h;syncHide();applyView()}
function unhideFor(id){const k=layOf(id);if(k&&HIDE[k]){const h={...HIDE};delete h[k];setHide(h)}}
/* after "only": zoom to that group, clear of the toolbar and what's along the bottom. A small one (the drain, the gas) is drawn in full detail
   first, so its whole extent is measured, and the view stops close enough in to keep that detail */
const LAYSEL={sup:'svg>g:not(#spotLayer) g[data-run],svg>g.boot[data-part="plenum"]',ret:'g[data-part="ret"] g[data-boot^="g"]',drain:'[data-asm="drain"],[data-asm="pan"]',gas:'[data-asm="gas"]',flue:'[data-asm="vent"]',lines:'[data-asm="lineset"]',elec:'[data-asm="elec"]',attic:'svg>g.atticp,svg>.attdeco'};
/* with only a small group showing, it stays drawn in full detail at any zoom */
const soloSmall=()=>{const vis=layList().map(l=>l[0]).filter(k=>k!=='labs'&&!HIDE[k]);return vis.length===1&&!['sup','ret','attic'].includes(vis[0])};
function frameLayer(k){const svg=$('bDraw').querySelector('svg');if(!svg)return;const small=!['sup','ret','attic'].includes(k);
  if(small&&!bDrawSVG.detail){bDrawSVG.detail=true;svg.innerHTML=bDrawSVG().replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');_drawGen++;markSel();markSpot();badgeLabels(svg);tagsSolve(svg)}
  const bbOf=list=>{let bb=[1e9,1e9,-1e9,-1e9];for(const e of list){if(e.closest('#spotLayer')||getComputedStyle(e).display==='none')continue;let b;try{b=e.getBBox()}catch(_){continue}if(!b.width&&!b.height)continue;bb=[Math.min(bb[0],b.x),Math.min(bb[1],b.y),Math.max(bb[2],b.x+b.width),Math.max(bb[3],b.y+b.height)]}return bb};
  let bb=bbOf(svg.querySelectorAll(LAYSEL[k]||'none'));if(!(bb[2]>bb[0]))bb=bbOf([...svg.children].filter(e=>e.tagName==='g'&&e.classList.contains('part')&&!e.classList.contains('atticp')));
  const r=drawBox();if(!(bb[2]>bb[0])||r.width<10)return;const si=safeIn(),pad=small?1.35:1.04,w=(bb[2]-bb[0])*pad+(small?24:0),h=(bb[3]-bb[1])*pad+(small?24:0);
  const sc=Math.min(Math.max(40,r.width-si.l-si.r)/w,Math.max(40,r.height-si.t-si.b)/h,small?6:5);viewTo({scale:sc,cx:(bb[0]+bb[2])/2-(si.l-si.r)/2/sc,cy:(bb[1]+bb[3])/2-(si.t-si.b)/2/sc},380)}
