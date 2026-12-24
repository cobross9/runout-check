/* ---- the picture: the drawing and the grid as anchored, drawn once into one canvas (#bPic) while nothing moves, and the thing a finger
   moves. Why: the browser paints a big moving SVG layer in tiles, on demand, and on an iPad those tiles can stop short of the screen or
   arrive late (the drawing cut off along a line, filling in once the finger lifts). A canvas is one texture: it moves whole, wherever it
   goes, nothing to paint. It is the drawing's own markup rendered as an image with the page's styles (the drawing's rules match through
   the same ids and classes, re-created as nested svgs; the labels written on afterwards in the page's own font), at up to 2x but never
   more than PIC_MAX pixels (the largest canvas a tablet still draws on the GPU), taken about half a second after the drawing last
   changed and never under a finger. It is good for as long as the anchor stands; a gesture that outruns it (drift past the overscan)
   hands over to the live drawing mid-way, as without one */
/* making the picture, and checking it before it is ever used. The drawing goes in as an SVG image, and what comes out must show
   the drawing: a 64x48 sample of the drawing's own area has to come out painted (its floor alone covers most of it). Safari can leave
   an SVG image unpainted when it is drawn into a canvas, so a blank result is drawn again a moment later, then made another way: the
   image sized to the canvas's own pixels (way 1), then in four tiles (way 2). The way that works is kept for the rest of the visit. A
   picture that never checks out is never shown: the live drawing moves itself, as without one, and after three views in a row like
   that no more are tried. Every attempt is logged; three taps on the version chip show the log (picDiag) */
const PIC={on:false,svg:null,vb:'',look:'',k:0,w:0,h:0,busy:false,t:0,css:'',bad:'',n:0,mode:0,fails:0,dead:false,log:[],forceFail:[],probe:'',lastG:null,lastB:null};
const PIC_MAX=14e6,PIC_DIM=4096,PIC_WAYS=['as is','sized to the canvas','in four tiles'];// the canvas: at most 14 M pixels, and 4096 a side
// what the drawing looks like beyond its markup: the stage's classes (layers hidden, the finish), the theme, Tech or Client
function picLook(){return $('bStage').className+'|'+(isDarkUI()?'dark':'light')+'|'+(document.body.dataset.mode||'')}
function picValid(){return !!PIC.svg&&PIC.svg===VX.svg&&PIC.vb===VX.vb&&PIC.look===picLook()&&PIC.k>0&&PIC.svg.isConnected&&PIC.lv===_labV}
function picSoon(ms){clearTimeout(PIC.t);PIC.t=setTimeout(picBuild,ms==null?900:ms)}
function picIdle(){return !(VX.on||VX.down||_vAnim||document.hidden||(AppCore&&AppCore.isDragging)||(typeof pdrag!=='undefined'&&pdrag.live)||activeScreen!=='build'||VIEW!=='sys'||$('bDraw').hidden)}
// the page's styles as the picture's own: the stylesheets' text, body-scoped selectors re-aimed at the picture's root (which carries the
// body's classes and data-), and last, the rules that only make sense on the page undone (the drawing's sizing, animations); every
// <text> is left out of the image (its plate stays) and written onto the picture by the page itself (picText)
// (v164) every stylesheet the page reads, in its order: the linked css/app.css as well as any <style>. Only <style> was read before, and
//      once the styles moved into css/app.css the picture had almost none: every part and label plate painted by a class came out black
//      the moment a finger moved the drawing. A sheet that can't be read (another site's: the web fonts) is left out; the picture writes no text
const picSheets=()=>[...document.styleSheets].map(ss=>{try{return [...ss.cssRules].map(r=>r.cssText).join('\n')}catch(e){return ss.ownerNode&&ss.ownerNode.localName==='style'?ss.ownerNode.textContent:''}}).join('\n');
function picCSS(W,H,GW,GH){if(!PIC.css){PIC.css=picSheets().replace(/(^|[\s,}])body(?=[.\[:\s>])/g,'$1:root');
    // (v165) without the page's own styles every part painted by a class comes out black: such a picture is never made (the drawing moves itself)
    if(!/\.ubadge\b/.test(PIC.css)||!/\.bstage\b/.test(PIC.css)){PIC.css='';throw new Error("the page's styles could not be read")}}
  return PIC.css+`\nsvg.bstage,svg#bDraw,#bDraw>svg{width:${W}px!important;height:${H}px!important;left:auto!important;top:auto!important}svg.bgrid{width:${GW}px!important;height:${GH}px!important;left:auto!important;top:auto!important}*{animation:none!important;transition:none!important}text{visibility:hidden!important}`}
// the labels, written onto the picture by the page: an image of its own has no access to the page's fonts (a label set in the fallback
// face would jump at every gesture), so every <text> in the drawing is drawn here with the canvas, run by run (a text node at a time, so
// ligatures and kerning come out as the drawing's own), each run where the live drawing has it (getStartPositionOfChar, through the text's
// matrix into the drawing's units), in its computed font, size, fill, stroke and opacity. The context is scaled to the drawing's units
function picText(ctx,svg,W,k){const vb=svg.viewBox.baseVal,R=svg.getScreenCTM();if(!R||!vb||!vb.width)return;const f=W/vb.width,RI=R.inverse(),cache=new Map(),cs=e=>{let c=cache.get(e);if(!c){c=getComputedStyle(e);cache.set(e,c)}return c};
  ctx.setTransform(k*f,0,0,k*f,-vb.x*k*f,-vb.y*k*f);ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.lineJoin='round';
  for(const t of svg.querySelectorAll('text')){let n=0;try{n=t.getNumberOfChars()}catch(e){continue}if(!n)continue;const ts=cs(t);if(ts.visibility==='hidden'||ts.display==='none')continue;
    let op=1;for(let e=t;e&&e!==svg;e=e.parentNode){const o=parseFloat(cs(e).opacity);if(!isNaN(o))op*=o}if(op<=0.004)continue;
    let M;try{M=RI.multiply(t.getScreenCTM())}catch(e){continue}if(!M)continue;const text=t.textContent,oneToOne=text.length===n;let at=0;
    const run=(node,s,i0)=>{const st=cs(node);if(st.visibility==='hidden'||st.display==='none')return;let p;try{p=t.getStartPositionOfChar(Math.min(i0,n-1)).matrixTransform(M)}catch(e){return}
      const tf=st.textTransform;if(tf==='uppercase')s=s.toUpperCase();else if(tf==='lowercase')s=s.toLowerCase();if(!s.trim())return;
      ctx.font=`${st.fontStyle} ${st.fontWeight} ${parseFloat(st.fontSize)}px ${st.fontFamily}`;if('letterSpacing' in ctx)ctx.letterSpacing=st.letterSpacing==='normal'?'0px':st.letterSpacing;
      const fo=parseFloat(st.fillOpacity);ctx.globalAlpha=op*(isNaN(fo)?1:fo);
      if(st.stroke&&st.stroke!=='none'&&parseFloat(st.strokeWidth)>0){ctx.strokeStyle=st.stroke;ctx.lineWidth=parseFloat(st.strokeWidth);ctx.strokeText(s,p.x,p.y)}
      ctx.fillStyle=st.fill==='none'?'transparent':st.fill;if(st.fill!=='none')ctx.fillText(s,p.x,p.y)};
    const walk=node=>{for(const c of node.childNodes){if(c.nodeType===3){const s=c.nodeValue;if(oneToOne)run(node,s,at);else if(at===0)run(node,text,0);at+=s.length}else if(c.nodeType===1)walk(c)}};
    if(oneToOne)walk(t);else run(t,text,0)}// (a text whose characters the browser has collapsed is drawn as one run from its start)
  ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0)}
// (the drawing's markup is parsed as HTML, which forgives what XML will not: a label with an inch mark inside leaves stray attributes
// with names no XML name can have; those are dropped from the picture's document, nothing else is touched)
/* the drawing as strict XML, written out by hand. It was parsed as HTML, which forgives what XML does not, and each browser's own
   XMLSerializer writes out the leftovers its own way; an SVG image whose markup doesn't parse "loads" but draws nothing (Safari's did).
   Every element and attribute name is checked, every value escaped, characters XML can't hold dropped. over: attributes to set on the root */
const XNAME=/^[A-Za-z_][\w.-]*$/,XBAD=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
function picXML(root,over){const parts=[],at=v=>String(v).replace(XBAD,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),tx=v=>v.replace(XBAD,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const walk=n=>{if(n.nodeType===3){parts.push(tx(n.nodeValue));return}if(n.nodeType!==1)return;const tag=n.localName;if(!XNAME.test(tag))return;parts.push('<'+tag);const top=n===root;
    if(top)parts.push(' xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"');
    for(const a of n.attributes){let name=a.name;if(name==='xmlns'||name.startsWith('xmlns:'))continue;if(a.namespaceURI==='http://www.w3.org/1999/xlink')name='xlink:'+a.localName;else if(a.namespaceURI==='http://www.w3.org/XML/1998/namespace')name='xml:'+a.localName;else if(!XNAME.test(name))continue;
      if(top&&over&&name in over)continue;parts.push(' '+name+'="'+at(a.value)+'"')}
    if(top&&over)for(const k in over)parts.push(' '+k+'="'+at(over[k])+'"');
    if(!n.firstChild){parts.push('/>');return}parts.push('>');for(let c=n.firstChild;c;c=c.nextSibling)walk(c);parts.push('</'+tag+'>')};
  walk(root);return parts.join('')}
function picMarkup(svg,r,sr,W,H){const b=document.body,theme=isDarkUI()?'dark':'light',ser=n=>picXML(n);
  const data=['data-mode','data-screen'].map(a=>b.hasAttribute(a)?` ${a}="${esc(b.getAttribute(a))}"`:'').join('');
  const g=$('bGrid'),GW=(sr.width*(1+2*OV)).toFixed(1),GH=(sr.height*(1+2*OV)).toFixed(1);let grid='';if(g&&getComputedStyle(g).display!=='none'){const gx=(sr.left-OV*sr.width)-(r.left-OV*r.width),gy=(sr.top-OV*sr.height)-(r.top-OV*r.height);
    grid=picXML(g,{x:gx.toFixed(1),y:gy.toFixed(1),width:GW,height:GH})}
  const inner=`<style><![CDATA[${picCSS(W,H,GW,GH).replace(/\]\]>/g,']] >')}]]></style><svg class="${esc($('bStage').className)}" width="${W}" height="${H}">${grid}<svg class="bld" id="bDraw" width="${W}" height="${H}">${ser(svg)}</svg></svg>`;
  // the root: W x H as is (way 0), or a size of its own looking at part or all of it through a viewBox (ways 1 and 2)
  return (rw,rh,rvb)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${rw}" height="${rh}"${rvb?` viewBox="${rvb}" preserveAspectRatio="none"`:''} class="${esc(b.className)}" data-theme="${theme}"${data}>${inner}</svg>`}
const picWait=ms=>new Promise(r=>setTimeout(r,ms));
// one SVG image, loaded and decoded
const picLoad=doc=>new Promise((res,rej)=>{const url=URL.createObjectURL(new Blob([doc],{type:'image/svg+xml;charset=utf-8'})),img=new Image();
  img.onload=async()=>{try{if(img.decode)await img.decode()}catch(e){}res({img,url})};img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('the image did not load'))};img.src=url});
// the share of the drawing's own area (its bounds, inside the picture) that came out painted, from a 64x48 sample of the canvas:
// 1 when the drawing isn't in the picture enough to judge, -1 when the canvas can't be read back
function picPainted(pc,vb){const b=bDrawSVG.base,v=String(vb).split(' ').map(Number);if(!b||!(v[2]>0)||!(v[3]>0))return 1;
  const fx=pc.width/v[2],fy=pc.height/v[3],x0=Math.max(0,(b[0]-v[0])*fx),y0=Math.max(0,(b[1]-v[1])*fy),x1=Math.min(pc.width,(b[0]+b[2]-v[0])*fx),y1=Math.min(pc.height,(b[1]+b[3]-v[1])*fy);
  if(x1-x0<pc.width*0.05||y1-y0<pc.height*0.05)return 1;
  try{const t=document.createElement('canvas');t.width=64;t.height=48;const x=t.getContext('2d');x.drawImage(pc,x0,y0,x1-x0,y1-y0,0,0,64,48);const d=x.getImageData(0,0,64,48).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n/3072}catch(e){return -1}}
// is the markup readable as XML here (this browser's own parser: the one its images use)
function picParse(doc){try{const x=new DOMParser().parseFromString(doc,'image/svg+xml'),e=x.querySelector('parsererror');return e?'no: '+e.textContent.replace(/\s+/g,' ').trim().slice(0,240):'yes'}catch(e){return 'error: '+(e&&e.message||e)}}
// does a plain SVG image draw into a canvas here at all (once a visit)
async function picProbe(){if(PIC.probe)return PIC.probe;PIC.probe='...';try{const {img,url}=await picLoad('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48" fill="#e5484d"/></svg>');
    const t=document.createElement('canvas');t.width=64;t.height=48;const x=t.getContext('2d');x.drawImage(img,0,0,64,48);URL.revokeObjectURL(url);const d=x.getImageData(0,0,64,48).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;PIC.probe=n>1500?'yes':'no ('+n+' of 3072 pixels)'}
  catch(e){PIC.probe='error: '+(e&&e.message||e)}picNote(-1,0,'a plain test image draws here: '+PIC.probe,0,'64x48');return PIC.probe}
function picNote(way,pass,what,ms,size){PIC.log.push({at:new Date(),way,pass,what,ms:Math.round(ms),size});if(PIC.log.length>40)PIC.log.shift()}
async function picBuild(){clearTimeout(PIC.t);if(PIC.busy||PIC.dead)return;const d=$('bDraw'),pc=$('bPic'),svg=d&&d.querySelector('svg');if(!svg||!pc||!VX.vb||svg!==VX.svg)return;if(!picIdle()){picSoon(600);return}
  if(picValid()||PIC.bad===VX.vb)return;const r=drawBox(),sr=$('bStage').getBoundingClientRect();if(r.width<10||r.height<10)return;if(PIC.on)picOff();
  const W=Math.round(r.width*(1+2*OV)),H=Math.round(r.height*(1+2*OV)),dpr=devicePixelRatio||1,k=Math.min(dpr,2,Math.sqrt(PIC_MAX/(W*H)),PIC_DIM/W,PIC_DIM/H),cw=Math.round(W*k),ch=Math.round(H*k),size=cw+'x'+ch,vb=VX.vb,look=picLook();
  PIC.busy=true;PIC.svg=null;const lv=_labV,urls=[],stale=()=>vb!==VX.vb||svg!==VX.svg||!svg.isConnected||look!==picLook()||lv!==_labV||!picIdle();let told=false;
  const tB=performance.now();try{const wrap=picMarkup(svg,r,sr,W,H),tMark=Math.round(performance.now()-tB);
    if(pc.width!==cw||pc.height!==ch){pc.width=cw;pc.height=ch}pc.style.width=W+'px';pc.style.height=H+'px';pc.style.left=(d.offsetLeft-OV*r.width)+'px';pc.style.top=(d.offsetTop-OV*r.height)+'px';pc.style.transformOrigin=((0.5+OV)*r.width)+'px '+((0.5+OV)*r.height)+'px';
    const x=pc.getContext('2d');if(!x)throw new Error('no canvas to draw on');
    for(const m of [PIC.mode,...[0,1,2].filter(w=>w!==PIC.mode)]){
      const parts=m===2?[0,1,2,3].map(i=>({tx:(i%2)*W/2,ty:(i>>1)*H/2,tw:W/2,th:H/2})):[{tx:0,ty:0,tw:W,th:H}],t0=performance.now();let got=[];
      try{got=await Promise.all(parts.map(q=>picLoad(m===0?wrap(W,H,''):wrap((q.tw*k/dpr).toFixed(2),(q.th*k/dpr).toFixed(2),`${q.tx} ${q.ty} ${q.tw} ${q.th}`))))}catch(e){picNote(m,1,'the image did not load',performance.now()-t0,size);continue}
      got.forEach(o=>urls.push(o.url));if(stale())throw 'stale';
      for(let pass=1;pass<=2;pass++){if(pass===2){await picWait(160);if(stale())throw 'stale'}const t1=performance.now();
        x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cw,ch);x.setTransform(k,0,0,k,0,0);if(!PIC.forceFail.includes(m))parts.forEach((q,i)=>x.drawImage(got[i].img,q.tx,q.ty,q.tw,q.th));const tDraw=performance.now()-t1;
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await picWait(120);if(stale())throw 'stale';// the paint happens off the page's own thread: let it finish before reading back
        const t3=performance.now(),f=picPainted(pc,vb),tCheck=performance.now()-t3,ok=f>=0.03;picNote(m,pass,(f<0?'the canvas could not be read back':(ok?'ok':'blank')+' ('+Math.round(f*100)+'% painted)')+' - draw '+Math.round(tDraw)+' ms, check '+Math.round(tCheck)+' ms',performance.now()-(pass===1?t0:t1),size);
        if(!ok&&!told){told=true;const doc=wrap(W,H,''),t2=performance.now(),pr=picParse(doc);picNote(-1,0,'the markup ('+Math.round(doc.length/1024)+' KB) reads as XML here: '+pr,performance.now()-t2,size);await picProbe();if(stale())throw 'stale'}
        if(ok){const t4=performance.now();picText(x,svg,W,k);PIC.svg=svg;PIC.vb=vb;PIC.look=look;PIC.k=k;PIC.lv=lv;PIC.w=W;PIC.h=H;PIC.n++;PIC.mode=m;PIC.fails=0;PIC.lastB={labels:Math.round(performance.now()-t4),markup:tMark,total:Math.round(performance.now()-tB)};return}
        if(f<0)break}}
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cw,ch);PIC.bad=vb;if(++PIC.fails>=3){PIC.dead=true;pc.width=pc.height=1;try{if(matchMedia('(pointer: coarse)').matches)picLayers(true)}catch(e){}picNote(-1,0,'no way worked three views in a row: the drawing moves itself from now on',0,size)}}
  catch(e){if(e==='stale')picSoon(200);else{PIC.bad=vb;picNote(-1,0,'error: '+(e&&e.message||e),0,size)}}
  finally{PIC.busy=false;urls.forEach(u=>URL.revokeObjectURL(u))}}
// three taps on the version chip: what the picture has been doing on this device, to screenshot when something looks wrong
function picDiag(){let el=$('picDiag');if(el){el.remove();return}const v=document.querySelector('.brandchip .ver'),bx=drawBox(),sc=window.screen||{};
  const state=PIC.dead?'off on this device (no way worked)':picValid()?'ready':PIC.busy?'being made':PIC.bad&&PIC.bad===VX.vb?'none for this view (it failed its check)':'not made yet',
    L=PIC.log.slice(-16).map(l=>`${l.at.toTimeString().slice(0,8)}  ${l.way<0?'--':'way '+l.way+' pass '+l.pass}  ${l.what}  ${l.ms} ms  ${l.size}`);
  el=document.createElement('div');el.id='picDiag';el.className='picdiag';el.setAttribute('role','dialog');el.setAttribute('aria-label','Picture check');
  el.textContent=[`Runout Check ${v?v.textContent:''} - moving picture check`,navigator.userAgent,`pixel ratio ${devicePixelRatio||1} - screen ${sc.width}x${sc.height} - drawing box ${Math.round(bx.width)}x${Math.round(bx.height)}`,
    `picture: ${state} - way ${PIC.mode} (${PIC_WAYS[PIC.mode]}) - made ${PIC.n} - views failed in a row ${PIC.fails}`,`drawing on its own layer: ${($('bDraw').style.willChange||'')==='transform'?'yes':'no'} - plain test image draws: ${PIC.probe||'not tried'}`,
    PIC.lastG?`last gesture: ${PIC.lastG.n} frames in ${PIC.lastG.ms} ms (${PIC.lastG.fps} fps) - worst gap ${PIC.lastG.worst} ms - ${PIC.lastG.over} frames over 34 ms - picture moved: ${PIC.lastG.pic?'yes':'no'} - first frames after lifting: ${PIC.lastG.rel} ms`:'last gesture: none yet',
    PIC.lastB?`last picture made: ${PIC.lastB.total} ms in all - markup ${PIC.lastB.markup} ms - labels ${PIC.lastB.labels} ms`:'last picture made: none yet','',...(L.length?L:['(nothing tried yet)']),'','Tap to close.'].join('\n');
  el.addEventListener('click',()=>el.remove());document.body.appendChild(el)}
// on a touch screen the drawing and the grid stay on GPU layers of their own: a gesture moves layers already painted instead of making
// new ones the browser paints from scratch as it starts (Safari shows those half-painted), and hidden under the picture they keep their
// paint, so when the finger lifts they are there at once instead of the whole drawing being painted again
function picLayers(on){for(const el of [$('bDraw'),$('bGrid')])if(el)el.style.willChange=on?'transform':''}
// the picture up (a gesture starting), the live drawing and grid hidden under it; and down again, the drawing and grid back where it stopped
function picOn(){if(PIC.on||!picValid()||PIC.busy)return;const pc=$('bPic'),d=$('bDraw'),g=$('bGrid');PIC.on=true;layerXform();pc.hidden=false;d.style.opacity='0';if(g)g.style.opacity='0'}
function picOff(){if(!PIC.on)return;PIC.on=false;layerXform();const pc=$('bPic'),d=$('bDraw'),g=$('bGrid');d.style.opacity='';if(g)g.style.opacity='';pc.hidden=true;pc.style.transform=''}
