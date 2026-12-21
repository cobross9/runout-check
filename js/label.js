/* ======================================================================================================================
   RUNOUT CHECK · the label reader (v177; v191: each model and serial strip says where its value sits, for a lesson; v192: near-misses; v193: a serial is never taken from the model's own line)

   Reads a unit's nameplate from a photo, on the device itself. The reading is done by the Tesseract kept in vendor/ (the same one
   that reads scanned manuals), so it is free, it works with no signal, and the photo never leaves the iPad or the phone.

   What happens to a photo, in order:
     load()   the photo is opened and, if it is huge, shrunk to what an iPad's canvas can hold
     read()   1. the box the tech dragged is cut out
              2. a first, small look: how tall the letters are, and whether the lines of print run across or up and down
              3. straightened: turned level by the slope of the print, and (a plate photographed from one side) its fanned-out
                 lines leveled; sized so the print is a good height to read
              4. cleaned: gray, the light evened out (glare, shadow), the contrast raised, the plate's ruled lines taken out
              5. read in full. If it reads poorly it is tried the other way up; print much larger than the rest is read again at
                 its own size
              6. the model and the serial are looked for: beside (or under) the words MODEL, M/N, SERIAL, S/N, anywhere a run of
                 characters fits one of the app's own model patterns or brand prefixes, and anywhere one fits the brand's serial
                 date code
              7. the likeliest spots are read again, closer: one line each, at two sizes. The readings of a spot are then settled:
                 the one the app knows first, then the one most readings agree on
              8. look-alike characters (0/O, 1/I, 5/S, 8/B) are swapped only when the swapped version is a model the app knows (or a
                 serial that fits its brand's date code) and the text as read is not. In a serial, only for a brand the plate itself
                 proves (its brand word, or a model the app knows as read): never for the brand on the job's card. The report says
                 whose date code was used and where that brand came from (serial.by, serial.from: plate, model or job)
              9. a weak result (no known model, or no serial) gets one more full reading with the strokes thickened
             10. RLA, LRA and the refrigerant are kept only when a clean value sits beside its own label
             11. (v192) a model line or a serial line where nothing passed: what was read there anyway, as a near-miss (rep.near),
                 never as known, with look-alike suggestions and the other readings of it. Only then are its close-ups read
   Nothing here touches the job: read() only reports. The app shows the report beside the cropped photo and the tech taps Use or Fix.

   The app hands over what it knows with setup(): its model patterns (modelInfo), the Brand families prefixes, the exact models of the
   component specs, and the serial date rules. The scoring script (tools/label-score.py) runs this same file through the app.
   ====================================================================================================================== */
(function(){
'use strict';
const P={
  srcMax:4096,srcArea:12e6,          // a photo is kept no larger than this (an iPad's canvas stops at about 16 million pixels)
  quickMax:1100,quickGood:60,lhMin:25,lhK:1.2, // the first look, small: how tall the letters are, which way the lines of print run
  textH:30,mainMax:2800,mainArea:5e6,maxScale:2, // the full reading: the print about this tall, the picture no larger than this
  bigK:1.7,                          // print this many times taller than that gets a second reading at its own size
  psm:'11',                          // how Tesseract lays the page out (11: scattered text, which is what a nameplate is)
  fan:1,fanQ:2.5,slopeQ:2,           // straightening: how sharply a slope has to stand out to be believed
  flat:1,blockK:1.6,                 // evening out the light: on, and how wide a patch it judges the paper's brightness over
  rules:1,ruleLen:6,ruleThin:0.3,ruleRun:2.5,bin:0, // the plate's ruled lines and boxes taken out: a rule is this many print-heights long, this thin
  stripH:46,stripH2:32,strips:2,stripPsm:'7',ctx:1, // the closer readings of the likeliest spots: one line each, at two sizes, the label left in for context
  shotGamma:2.2,                     // (v199) a screenshot's gray darkened this much before it's read (pale gray labels)
  bold:1,pgm:1                          // a weak result is read once more with every stroke this many pixels thicker (thin and dotted print)
                                     // pgm: Tesseract is handed the gray bytes themselves (see pgm() below), not the canvas
};
let K=null,W=null,WP=null,GEN=0,idleT=0,HOOK=null;

/* ---------------- the text reader (its own, so a manual being read is never disturbed); let go a minute and a half after its last use */
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('script'));document.head.appendChild(s)})}
function worker(){if(W)return Promise.resolve(W);
  if(!WP){const g=++GEN;WP=(async()=>{const base=new URL((K&&K.vendor)||'vendor/tesseract/',location.href).href;
    if(!window.Tesseract)await loadScript(base+'tesseract.min.js');
    let simd=false;try{simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){}
    const w=await window.Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+(simd?'tesseract-core-simd-lstm.js':'tesseract-core-lstm.js'),langPath:base.replace(/\/$/,''),workerBlobURL:false,gzip:true,cacheMethod:'none'});
    if(g!==GEN){try{w.terminate()}catch(e){}throw {code:'cancelled'}}
    return W=w})().catch(e=>{WP=null;throw e})}
  return WP}
function stop(){GEN++;const w=W;W=null;WP=null;clearTimeout(idleT);if(w)try{w.terminate()}catch(e){}}
function rest(){clearTimeout(idleT);idleT=setTimeout(stop,90e3)}
/* one reading: the words with where they sit, and each line's slope */
function simp(r){const Wd=[],L=[];((r&&r.data&&r.data.blocks)||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>{const bb=l.bbox||{},bl=l.baseline||{};
  L.push({x0:bb.x0|0,y0:bb.y0|0,x1:bb.x1|0,y1:bb.y1|0,bx0:bl.x0|0,by0:bl.y0|0,bx1:bl.x1|0,by1:bl.y1|0,hb:bl.has_baseline?1:0,c:Math.round(l.confidence||0),n:(l.words||[]).length});
  (l.words||[]).forEach(w=>{const t=String(w.text||'');if(!t.trim())return;const q=w.bbox||{};Wd.push({t,c:Math.round(w.confidence||0),x0:q.x0|0,y0:q.y0|0,x1:q.x1|0,y1:q.y1|0})})})));
  return {W:Wd,L}}
/* the picture as Tesseract is handed it: its gray, byte for byte, under a three-line PGM header. Handed the canvas itself, tesseract.js
   has the browser encode a PNG of it first (canvas.toBlob), and Chrome does that encoding only in the page's idle moments: with anything
   moving on the page each reading was measured waiting one to eight seconds for it. (The first 500 bytes never hold the value 18: the
   worker looks there for a photo's turn tag, which a run of gray could spell by chance.) */
function pgm(cv){const w=cv.width,h=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,hd='P5\n'+w+' '+h+'\n255\n',n=w*h,o=new Uint8Array(hd.length+n);
  for(let i=0;i<hd.length;i++)o[i]=hd.charCodeAt(i);for(let i=0,j=hd.length,k=0;i<n;i++,j++,k+=4)o[j]=(d[k]*77+d[k+1]*150+d[k+2]*29)>>8;
  for(let j=hd.length,e=Math.min(o.length,500);j<e;j++)if(o[j]===18)o[j]=19;return o}
async function ocr(cv,psm,wl,sig){const run=async()=>{const w=await worker();await w.setParameters({tessedit_pageseg_mode:String(psm),tessedit_char_whitelist:wl||''});
    return simp(await w.recognize(P.pgm?pgm(cv):cv,{},{text:false,blocks:true,hocr:false,tsv:false}))};
  if(sig&&sig.aborted)throw {code:'cancelled'};
  const job=HOOK?HOOK(cv,String(psm)+'|'+(wl||''),run):run();
  if(!sig)return job;
  return await new Promise((res,rej)=>{const ab=()=>{stop();rej({code:'cancelled'})};sig.addEventListener('abort',ab,{once:true});
    job.then(v=>{sig.removeEventListener('abort',ab);res(v)},e=>{sig.removeEventListener('abort',ab);rej(e)})})}

/* ---------------- the photo: opened once, then cut, turned, straightened and sized as each reading needs */
async function load(file){const url=URL.createObjectURL(file),img=new Image();
  try{img.src=url;await img.decode();const w0=img.naturalWidth,h0=img.naturalHeight;if(!w0||!h0)throw 0;
    const k=Math.min(1,P.srcMax/Math.max(w0,h0),Math.sqrt(P.srcArea/(w0*h0))),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*k));c.height=Math.max(1,Math.round(h0*k));
    const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);return c}
  catch(e){throw {code:'photo'}}finally{URL.revokeObjectURL(url);img.removeAttribute('src')}}
/* a view of the photo: the box, turned q degrees clockwise, the slope ang taken out, s times as large */
function view(src,box,q,ang,s){const x0=box[0]*src.width,y0=box[1]*src.height,cw=Math.max(8,(box[2]-box[0])*src.width),ch=Math.max(8,(box[3]-box[1])*src.height),rw=q%180?ch:cw,rh=q%180?cw:ch;
  return {src,cx:x0+cw/2,cy:y0+ch/2,cw,ch,rw,rh,q,ang,s,ow:Math.max(8,Math.round(rw*s)),oh:Math.max(8,Math.round(rh*s))}}
/* the view drawn (all of it, or the part rect of it k times larger), straight from the photo so nothing is enlarged twice */
function draw(T,rect,k){rect=rect||{x:0,y:0,w:T.ow,h:T.oh};k=k||1;const c=document.createElement('canvas');c.width=Math.max(4,Math.round(rect.w*k));c.height=Math.max(4,Math.round(rect.h*k));
  const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.setTransform(k,0,0,k,-rect.x*k,-rect.y*k);x.translate(T.ow/2,T.oh/2);x.rotate(T.q*Math.PI/180-T.ang);x.scale(T.s,T.s);x.drawImage(T.src,-T.cx,-T.cy);x.setTransform(1,0,0,1,0,0);return c}
/* cleaned for reading: gray; (a plate shot at an angle) every line of print made level; light print on a dark plate turned
   dark-on-light; the paper's brightness, judged patch by patch, divided out (that flattens glare and shadow) and the contrast stretched;
   the plate's ruled lines taken out. th: about how tall the print is, in pixels. Measured on the way, into out: how tall the letters
   really are (lh, from ln of them) and the slope of the print, as the picture stands (sl) and turned a quarter turn clockwise (sl90) */
function clean(c,th,fw,out){const w=c.width,h=c.height,x=c.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,w,h),d=im.data,n=w*h;let g=new Uint8Array(n);
  for(let i=0,j=0;i<n;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  if(fw)g=level(g,w,h,fw);
  if(P.flat)flatten(g,w,h,th||24);
  const u=P.rules?unrule(g,w,h,th||24):null;
  if(out){out.lh=u?u.lh:0;out.ln=u?u.n:0;const t2=(u&&u.n>=P.lhMin&&u.lh)||th||24;out.sl=slopes(g,w,h,t2);out.sl90=slopes(turn90(g,w,h),h,w,t2)}
  if(P.bin)for(let i=0;i<n;i++)g[i]=g[i]<P.bin?0:255;
  for(let i=0,j=0;i<n;i++,j+=4){d[j]=d[j+1]=d[j+2]=g[i];d[j+3]=255}
  x.putImageData(im,0,0);return c}
/* every stroke a pixel thicker all round */
function bolder(g,w,h){const o=new Uint8Array(g.length);for(let y=0;y<h;y++){const y0=y?y-1:y,y1=y<h-1?y+1:y;for(let x=0;x<w;x++){const x0=x?x-1:x,x1=x<w-1?x+1:x;let m=255;for(let yy=y0;yy<=y1;yy++){const b=yy*w;for(let xx=x0;xx<=x1;xx++){const v=g[b+xx];if(v<m)m=v}}o[y*w+x]=m}}return o}
/* a cleaned picture again, its strokes thickened */
function bolded(cv){const w=cv.width,h=cv.height,c=document.createElement('canvas');c.width=w;c.height=h;const im=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h),d=im.data,n=w*h;let g=new Uint8Array(n);
  for(let i=0;i<n;i++)g[i]=d[i*4];for(let b=0;b<P.bold;b++)g=bolder(g,w,h);for(let i=0,j=0;i<n;i++,j+=4)d[j]=d[j+1]=d[j+2]=g[i];c.getContext('2d').putImageData(im,0,0);return c}
/* a quarter turn clockwise */
function turn90(g,w,h){const o=new Uint8Array(w*h);for(let y2=0;y2<w;y2++){const b=y2*h;for(let x2=0;x2<h;x2++)o[b+x2]=g[(h-1-x2)*w+y2]}return o}
function flatten(g,w,h,th){const n=w*h;
  {const B=Math.max(12,Math.round((th||24)*P.blockK)),bw=Math.ceil(w/B),bh=Math.ceil(h/B),lo=new Float32Array(bw*bh),md=new Float32Array(bw*bh),hi=new Float32Array(bw*bh),H=new Uint32Array(256);
    const pct=()=>{for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){H.fill(0);let m=0;const y1=Math.min(h,(by+1)*B),x1=Math.min(w,(bx+1)*B);
      for(let y=by*B;y<y1;y++){const o=y*w;for(let xx=bx*B;xx<x1;xx++){H[g[o+xx]]++;m++}}
      let a=0,p10=-1,p50=-1,p90=-1;for(let v=0;v<256;v++){a+=H[v];if(p10<0&&a>=m*0.1)p10=v;if(p50<0&&a>=m*0.5)p50=v;if(p90<0&&a>=m*0.9){p90=v;break}}
      const i=by*bw+bx;lo[i]=p10;md[i]=p50;hi[i]=p90}};
    pct();let dk=0,lt=0;for(let i=0;i<lo.length;i++)if(hi[i]-lo[i]>40){dk+=md[i]-lo[i];lt+=hi[i]-md[i]}
    if(lt>dk*1.35){for(let i=0;i<n;i++)g[i]=255-g[i];pct()}
    // the paper level of each patch: the brightest of it and its neighbors (a patch under a big dark letter borrows theirs), then smoothed
    const mx=new Float32Array(bw*bh),bg=new Float32Array(bw*bh),nb=(src,dst,fn)=>{for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let v=fn===1?0:0,cnt=0;
      for(let yy=Math.max(0,by-1);yy<=Math.min(bh-1,by+1);yy++)for(let xx=Math.max(0,bx-1);xx<=Math.min(bw-1,bx+1);xx++){const s=src[yy*bw+xx];if(fn===1){if(s>v)v=s}else{v+=s;cnt++}}
      dst[by*bw+bx]=fn===1?v:v/cnt}};
    nb(hi,mx,1);nb(mx,bg,0);
    for(let y=0;y<h;y++){const fy=Math.max(0,Math.min(bh-1,(y+0.5)/B-0.5)),y0=Math.floor(fy),y1=Math.min(bh-1,y0+1),ty=fy-y0,o=y*w;
      for(let xx=0;xx<w;xx++){const fx=Math.max(0,Math.min(bw-1,(xx+0.5)/B-0.5)),x0=Math.floor(fx),x1=Math.min(bw-1,x0+1),tx=fx-x0;
        const b=(bg[y0*bw+x0]*(1-tx)+bg[y0*bw+x1]*tx)*(1-ty)+(bg[y1*bw+x0]*(1-tx)+bg[y1*bw+x1]*tx)*ty,v=g[o+xx]*255/Math.max(b,24);g[o+xx]=v>255?255:v}}
    const H2=new Uint32Array(256);for(let i=0;i<n;i++)H2[g[i]]++;let a=0,p2=0;for(let v=0;v<256;v++){a+=H2[v];if(a>=n*0.02){p2=v;break}}
    const top=236,k=255/Math.max(40,top-p2);for(let i=0;i<n;i++){const v=(g[i]-p2)*k;g[i]=v<0?0:v>255?255:v}}}
/* the plate's ruled lines, boxes and frame taken out, and with them the dark surround of the photo: Tesseract skips print that sits
   boxed in between rules, which is where a nameplate keeps its model and serial. Every dark shape is measured: one much longer than a
   letter and thin (a rule, straight or sloping), or much larger than a letter both ways (a frame, a grid, the background), is painted
   out. Letters, which are small, stay */
function unrule(g,w,h,th){const D=140,big=Math.max(40,th*P.ruleLen),thin=Math.max(3,th*P.ruleThin);
  /* first the rules that touch print (an underline run into the letters above it): along each row, a dark run much longer than any
     stroke of a letter, taken out wherever it is only a few pixels tall. Where a letter stands on it, that bit stays */
  {const L2=Math.max(30,Math.round(th*P.ruleRun)),tm=Math.round(thin),kill=new Uint8Array(w*h);
    for(let y=0;y<h;y++){const o=y*w;let x=0;while(x<w){if(g[o+x]<D){let x1=x+1;while(x1<w&&g[o+x1]<D)x1++;
        if(x1-x>=L2)for(let xx=x;xx<x1;xx++){let a=y,b=y;while(a>0&&y-a<=tm&&g[(a-1)*w+xx]<D)a--;while(b<h-1&&b-y<=tm&&g[(b+1)*w+xx]<D)b++;if(b-a+1<=tm)for(let yy=a;yy<=b;yy++)kill[yy*w+xx]=1}
        x=x1}else x++}}
    for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)if(kill[o+x]){g[o+x]=255;for(let yy=Math.max(0,y-2);yy<=Math.min(h-1,y+2);yy++)if(g[yy*w+x]>=D)g[yy*w+x]=255}}}
  let nr=0;for(let y=0;y<h;y++){const o=y*w;let on=false;for(let x=0;x<w;x++){const d=g[o+x]<D;if(d&&!on)nr++;on=d}}
  if(!nr)return {lh:0,n:0};const X0=new Int32Array(nr),X1=new Int32Array(nr),Y=new Int32Array(nr),par=new Int32Array(nr),rowAt=new Int32Array(h+1);
  const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
  let k=0;for(let y=0;y<h;y++){rowAt[y]=k;const o=y*w;let x=0;while(x<w){if(g[o+x]<D){let x1=x+1;while(x1<w&&g[o+x1]<D)x1++;X0[k]=x;X1[k]=x1;Y[k]=y;par[k]=k;k++;x=x1}else x++}
    if(y){let a=rowAt[y-1];const ae=rowAt[y];for(let b=rowAt[y];b<k;b++){while(a<ae&&X1[a]<X0[b])a++;for(let c=a;c<ae&&X0[c]<=X1[b];c++){const ra=find(c),rb=find(b);if(ra!==rb)par[ra]=rb}}}}
  rowAt[h]=k;
  const bx0=new Int32Array(nr).fill(1e9),bx1=new Int32Array(nr),by0=new Int32Array(nr).fill(1e9),by1=new Int32Array(nr),cnt=new Int32Array(nr);
  for(let i=0;i<nr;i++){const r=find(i);if(X0[i]<bx0[r])bx0[r]=X0[i];if(X1[i]>bx1[r])bx1[r]=X1[i];if(Y[i]<by0[r])by0[r]=Y[i];if(Y[i]>by1[r])by1[r]=Y[i];cnt[r]+=X1[i]-X0[i]}
  const out=new Uint8Array(nr),cH=new Int32Array(nr).fill(-1),cV=new Int32Array(nr).fill(-1),HL=[],VL=[];
  for(let r=0;r<nr;r++){if(par[r]!==r)continue;const Wd=bx1[r]-bx0[r],Hd=by1[r]-by0[r]+1;
    if(Wd>=big&&Hd>=big)out[r]=1;
    else if(Wd>=big){cH[r]=HL.length;HL.push({r,o:bx0[r],lo:new Int32Array(Wd).fill(1e9),hi:new Int32Array(Wd).fill(-1)})}
    else if(Hd>=big*0.7){cV[r]=VL.length;VL.push({r,o:by0[r],lo:new Int32Array(Hd).fill(1e9),hi:new Int32Array(Hd).fill(-1)})}}
  if(HL.length||VL.length)for(let i=0;i<nr;i++){const r=find(i);
    if(cH[r]>=0){const c=HL[cH[r]],y=Y[i];for(let x=X0[i]-c.o,e=X1[i]-c.o;x<e;x++){if(y<c.lo[x])c.lo[x]=y;if(y>c.hi[x])c.hi[x]=y}}
    else if(cV[r]>=0){const c=VL[cV[r]],j=Y[i]-c.o;if(X0[i]<c.lo[j])c.lo[j]=X0[i];if(X1[i]-1>c.hi[j])c.hi[j]=X1[i]-1}}
  /* a rule stands only a few pixels tall in most of its columns (however it slopes); a word whose letters touch stands a letter tall */
  const slim=c=>{const sp=[];for(let k=0;k<c.lo.length;k++)if(c.hi[k]>=0)sp.push(c.hi[k]-c.lo[k]+1);return sp.length>0&&median(sp)<=thin};
  HL.forEach(c=>{if(slim(c))out[c.r]=1});VL.forEach(c=>{if(slim(c))out[c.r]=1});
  for(let i=0;i<nr;i++){if(!out[find(i)])continue;const y=Y[i],a=Math.max(0,X0[i]-2),b=Math.min(w,X1[i]+2);
    for(let yy=Math.max(0,y-2);yy<=Math.min(h-1,y+2);yy++){const o=yy*w;for(let x=a;x<b;x++)if(yy===y&&x>=X0[i]&&x<X1[i]||g[o+x]>=D)g[o+x]=255}}
  /* what is left is print: how tall its letters stand */
  const hs=[];let ink=0;for(let r=0;r<nr;r++){if(par[r]!==r||out[r])continue;const Hd=by1[r]-by0[r]+1,Wd=bx1[r]-bx0[r];if(Hd>=6&&Wd>=2&&cnt[r]>=12&&Hd<big&&Wd<big*1.5){hs.push([Hd,cnt[r]]);ink+=cnt[r]}}
  hs.sort((a,b)=>a[0]-b[0]);return {lh:hs.length?hs[Math.floor(hs.length*0.7)][0]:0,n:hs.length}}

/* the slope of the print, from the picture itself. The dark pixels are slid along a trial slope and counted row by row: at the right
   slope the rows of print stack up sharply. First for the whole picture (m, good to about 35° either way; q says how sharply it stood
   out), then band by band around that: a plate photographed at an angle has lines that fan out, each with its own slope, and no single
   turn levels them all. fanFit() draws the one straight line through the bands' slopes; level() then slides every column up or down so
   that every line of print is level */
function slopes(g,w,h,th){const f=Math.max(1,Math.round(th/8)),W=Math.floor(w/f),H=Math.floor(h/f),B=64,st=32,none={m:0,q:0,bands:[]};if(W<60||H<30)return none;
  const px=[],py=[],rowAt=new Int32Array(H+1);
  for(let Y=0;Y<H;Y++){rowAt[Y]=px.length;for(let X=0;X<W;X++){let mn=255;for(let yy=0;yy<f;yy++){const o=(Y*f+yy)*w+X*f;for(let xx=0;xx<f;xx++){const v=g[o+xx];if(v<mn)mn=v}}if(mn<110){px.push(X);py.push(Y)}}}
  rowAt[H]=px.length;const N=px.length;if(N<200)return none;
  const xc=W/2,R=0.7,ext=Math.ceil((R+0.03)*xc)+2,GH=new Float32Array(H+2*ext);
  const whole=m=>{GH.fill(0);for(let i=0;i<N;i++)GH[(py[i]-m*(px[i]-xc)+ext)|0]++;let e=0;for(let i=1;i<GH.length;i++){const d=GH[i]-GH[i-1];e+=d*d}return e/(N*N)};
  let m0=0,g0=0;const all=[];for(let m=-R;m<=R+1e-9;m+=0.02){const sc=whole(m);all.push(sc);if(sc>g0){g0=sc;m0=m}}
  for(let m=m0-0.015;m<=m0+0.0151;m+=0.005){const sc=whole(m);if(sc>g0){g0=sc;m0=m}}
  const gq=g0/Math.max(1e-12,median(all)),hist=new Float32Array(B),res=[];
  const score=(yc,m)=>{hist.fill(0);let n=0;const e2=Math.ceil(Math.abs(m)*xc)+B/2,ya=Math.max(0,Math.floor(yc-e2)),yb=Math.min(H-1,Math.ceil(yc+e2));
    for(let i=rowAt[ya];i<rowAt[yb+1];i++){const p=py[i]-m*(px[i]-xc)-(yc-B/2);if(p>=0&&p<B){hist[p|0]++;n++}}
    if(n<150)return 0;let e=0;for(let i=1;i<B;i++){const dd=hist[i]-hist[i-1];e+=dd*dd}return e/(n*n)};
  for(let yc=B/2;yc<=H-B/2;yc+=st){let bm=m0,bs=0;const al=[];for(let m=m0-0.42;m<=m0+0.4201;m+=0.02){const sc=score(yc,m);al.push(sc);if(sc>bs){bs=sc;bm=m}}
    if(bs<=0)continue;for(let m=bm-0.015;m<=bm+0.0151;m+=0.005){const sc=score(yc,m);if(sc>bs){bs=sc;bm=m}}
    const md=median(al);res.push({y:(yc+0.5)*f,m:bm,q:md>0?bs/md:9})}
  return {m:m0,q:gq,bands:res}}
/* slope = a + b × height: the straight line most of the bands agree on (a flat plate seen from one side fans out exactly so). Every
   pair of bands proposes a line, the one the most bands sit on wins, and it is then fitted to those. A band that locked onto something
   else (the edge of the sticker, a seam in the cabinet) is left out. Null when fewer than half the bands agree */
function fanFit(bands){const pts=(bands||[]).filter(b=>b.q>=P.fanQ),tol=0.03;if(pts.length<3)return null;let best=null;
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dy=pts[j].y-pts[i].y;if(dy<=0)continue;const b=(pts[j].m-pts[i].m)/dy,a=pts[i].m-b*pts[i].y;
    let sc=0;for(const p of pts)if(Math.abs(p.m-(a+b*p.y))<tol)sc+=Math.min(p.q,8);if(!best||sc>best.sc)best={a,b,sc}}
  if(!best)return null;const inl=pts.filter(p=>Math.abs(p.m-(best.a+best.b*p.y))<tol);if(inl.length<3||inl.length<pts.length*0.5)return null;
  let sw=0,sx=0,sy=0,sxx=0,sxy=0;for(const p of inl){const wt=Math.min(p.q,8);sw+=wt;sx+=wt*p.y;sy+=wt*p.m;sxx+=wt*p.y*p.y;sxy+=wt*p.y*p.m}
  const den=sw*sxx-sx*sx;if(Math.abs(den)<1e-9)return {a:best.a,b:best.b,n:inl.length};const b=(sw*sxy-sx*sy)/den;return {a:(sy-b*sx)/sw,b,n:inl.length}}
/* fw: [[height, slope], ...] down the picture; between two heights the slope runs evenly from one to the other */
function level(g,w,h,fw){const out=new Uint8Array(w*h),xc=w/2;let k=0;
  for(let y=0;y<h;y++){while(k<fw.length-2&&y>fw[k+1][0])k++;const A=fw[k],Bq=fw[Math.min(fw.length-1,k+1)],t=Bq[0]>A[0]?Math.max(0,Math.min(1,(y-A[0])/(Bq[0]-A[0]))):0,m=A[1]+(Bq[1]-A[1])*t,o=y*w;
    for(let x=0;x<w;x++){const sy=y+m*(x-xc);if(sy<0||sy>h-1){out[o+x]=255;continue}const y0=sy|0,tt=sy-y0,i=y0*w+x;out[o+x]=tt>0&&y0<h-1?g[i]*(1-tt)+g[i+w]*tt:g[i]}}
  return out}
/* a part of the cleaned picture, k times larger */
function crop(cv,r,k){const c=document.createElement('canvas');c.width=Math.max(4,Math.round(r.w*k));c.height=Math.max(4,Math.round(r.h*k));const x=c.getContext('2d',{willReadFrequently:true});
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(cv,r.x,r.y,r.w,r.h,0,0,c.width,c.height);return c}

/* ---------------- words */
const up=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[‐-―−]/g,'-');
const an=s=>up(s).replace(/[^A-Z0-9]/g,'');
function toks(R){const out=[];for(const w of R.W){const t=up(w.t).trim(),a=t.replace(/[^A-Z0-9]/g,''),h=w.y1-w.y0;if(!a||h<4||w.x1-w.x0<2)continue;
    out.push({t,a,c:w.c,x0:w.x0,y0:w.y0,x1:w.x1,y1:w.y1,h,cx:(w.x0+w.x1)/2,cy:(w.y0+w.y1)/2})}return out}
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let p=[];for(let j=0;j<=n;j++)p[j]=j;
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const median=a=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1]};
/* how much of a reading is real words: the measure that tells which way up the label is */
const goodness=tk=>tk.reduce((s,w)=>s+(w.c>=60&&w.a.length>=3&&/^[A-Z0-9][A-Z0-9\-\/.:,]*$/.test(w.t)?w.a.length*w.c/100:0),0);
/* ---------------- what the app knows */
/* is this run of characters a model the app knows? An exact model of the component specs; else one of the app's model patterns; else a
   Brand families prefix */
const okModel=q=>!!q&&q.length>=6&&q.length<=26&&/\d/.test(q)&&/[A-Z]/.test(q);
function kPattern(q){let o=null;try{o=K.modelInfo(q)}catch(e){}return o?{how:'pattern',rank:2,brand:o.brand||'',kind:o.kind||'',txt:o.txt||''}:null}
function kExact(q){if(!K.exact||!K.exact(q))return null;const o=kPattern(q);return {how:'exact',rank:3,brand:o?o.brand:'',kind:o?o.kind:'',txt:o?o.txt:''}}
function kPrefix(q){let best=null;for(const p of (K.prefixes||[]))if(p.p.length>=3&&q.length>=p.p.length+2&&q.startsWith(p.p)&&(!best||p.p.length>best.p.length))best=p;
  return best?{how:'prefix',rank:1,brand:best.b||'',kind:best.kind||'',txt:best.n||'',plen:best.p.length}:null}
const LOOK={'0':'O','O':'0','1':'I','I':'1','5':'S','S':'5','8':'B','B':'8'};
/* (v192) the pairs a suggestion may use: those, and 7/T, 2/Z, C/G, which the misreads of the test photos showed. Only for "Did you
   mean": never in the silent swap above */
const LOOK2=Object.assign({'7':'T','T':'7','2':'Z','Z':'2','C':'G','G':'C'},LOOK);
/* the look-alike rule: the text as read stands when ok() takes it; otherwise the version with the fewest look-alike swaps that ok()
   takes, and only when there is exactly one such version. Never a swap that isn't needed to make a known pattern */
function fixBy(q,ok){if(ok(q))return {q,n:0};const pos=[];for(let i=0;i<q.length;i++)if(LOOK[q[i]])pos.push(i);if(!pos.length||pos.length>14)return null;
  const N=1<<pos.length;let best='',bn=5,tie=false;
  for(let m=1;m<N;m++){let n=0,x=m;while(x){n+=x&1;x>>=1}if(n>bn||n>4)continue;const a=q.split('');for(let j=0;j<pos.length;j++)if(m>>j&1)a[pos[j]]=LOOK[a[pos[j]]];const v=a.join('');
    if(ok(v)){if(n<bn){best=v;bn=n;tie=false}else if(v!==best)tie=true}}
  return best&&!tie?{q:best,n:bn}:null}
/* a model as read, judged. In order: an exact model of the component specs as it stands, or after the look-alike rule; one of the
   app's model patterns as it stands, or after the rule; a Brand families prefix as it stands, or (four characters or more) after the rule */
function judge(q){if(!K||!okModel(q))return {q,n:0,kn:null};let k,f;const sw=(q.match(/[A-Z]/g)||[]).length>=3;
  if((k=kExact(q)))return {q,n:0,kn:k};
  if(sw&&K.exact&&(f=fixBy(q,v=>!!kExact(v)))&&f.n)return {q:f.q,n:f.n,kn:kExact(f.q)};
  if((k=kPattern(q)))return {q,n:0,kn:k};
  if(sw&&(f=fixBy(q,v=>!!kPattern(v)))&&f.n)return {q:f.q,n:f.n,kn:kPattern(f.q)};
  if((k=kPrefix(q)))return {q,n:0,kn:k};
  if(sw&&(f=fixBy(q,v=>{const p=kPrefix(v);return !!p&&p.plen>=4}))&&f.n)return {q:f.q,n:f.n,kn:kPrefix(f.q)};
  return {q,n:0,kn:null}}
const modelShape=q=>q.length>=5&&q.length<=24&&(q.match(/[A-Z]/g)||[]).length>=3&&(q.match(/\d/g)||[]).length>=2;
const serialShape=q=>{const d=(q.match(/\d/g)||[]).length;return q.length>=7&&q.length<=20&&d>=4&&d>=q.length-d+2};
const serialRule=(q,brands)=>{if(!K||!K.serialYear)return 0;for(const b of brands){let y=null;try{y=K.serialYear(b,q)}catch(e){}if(y&&y.y)return y.y}return 0};

/* ---------------- (v192) suggestions for a near-miss: never applied, only offered */
/* every version of q with one swap, or two, of the suggestion pairs: [text, the positions changed] */
function swaps(q,max){const pos=[],out=[];for(let i=0;i<q.length;i++)if(LOOK2[q[i]])pos.push(i);if(pos.length>24)return out;
  const go=(from,ch)=>{if(ch.length){const a=q.split('');ch.forEach(i=>{a[i]=LOOK2[a[i]]});out.push([a.join(''),ch.slice()])}if(ch.length>=max)return;
    for(let j=from;j<pos.length;j++){ch.push(pos[j]);go(j+1,ch);ch.pop()}};go(0,[]);return out}
/* how many characters from the front the app really checks of a model it knows: all of an exact model; of a pattern, what the app's
   pattern covers (K.span); of a Brand families prefix, the prefix (four characters or more) */
function chkLen(v,k){if(!k)return 0;if(k.how==='exact')return v.length;if(k.how==='prefix')return k.plen>=4?k.plen:0;let n=0;try{n=K.span?K.span(v)||0:0}catch(e){}return Math.min(v.length,n)}
/* a model one or two look-alikes from what was read, in any reading: known as changed (exact, a pattern, a prefix), with every change
   inside the part the app checks. More than three: none */
function sugModel(rd){if(!K)return [];const M=new Map();
  for(const r of rd){const q=an(r.d);if(!okModel(q)||kExact(q)||kPattern(q)||kPrefix(q))continue;
    for(const [v,ch] of swaps(q,2)){const k=kExact(v)||kPattern(v)||kPrefix(v),n=chkLen(v,k);if(!n||ch.some(i=>i>=n))continue;
      const e=M.get(v);if(e&&e.n<=ch.length)continue;M.set(v,{v:putFix(r.d,v),q:v,n:ch.length,ch:ch.slice().sort((a,b)=>a-b),how:k.how,chk:n,brand:k.brand||'',kind:k.kind||'',txt:k.txt||''})}}
  const L=[...M.values()];return L.length>3?[]:L.sort((a,b)=>a.n-b.n||(b.how==='exact')-(a.how==='exact'))}
/* a serial one or two look-alikes from what was read that fits the date code of a brand the plate proves, every change needed to fit */
function sugSerial(rd,sure){if(!sure||!sure.length)return [];const M=new Map(),fits=v=>serialShape(v)&&!!serialRule(v,sure);
  for(const r of rd){const q=an(r.d);if(!q||fits(q))continue;
    for(const [v,ch] of swaps(q,2)){if(!fits(v))continue;if(ch.some(i=>{const a=v.split('');a[i]=q[i];return fits(a.join(''))}))continue;
      const e=M.get(v);if(e&&e.n<=ch.length)continue;M.set(v,{v:putFix(r.d,v),q:v,n:ch.length,ch:ch.slice().sort((a,b)=>a-b),how:'date code',chk:v.length})}}
  const L=[...M.values()];return L.length>3?[]:L.sort((a,b)=>a.n-b.n)}

/* ---------------- finding the fields in a reading */
const FILL=/^(NO|NOS|NUM|NUMBER|NUMERO|N|DE|DU|MODELE|SERIE|NDE|ID|MODELEN|NDESERIE)$/;
const LABELW=/^(VOLTS?|VOLTAGE|PHASE|HERTZ|HZ|AMPS?|MFG|MFR|MFD|DATE|TYPE|SERIAL|MODEL|PRODUCT|UNIT|FACTORY|CHARGE|REFRIGERANT|DESIGN|PRESSURE|INPUT|OUTPUT|BTU|BTUH|CODE|PART|ITEM|MAX|MIN|TEST|HIGH|LOW|FAN|MOTOR|COMPRESSOR|OUTDOOR|INDOOR|USE|FOR|ONLY|WITH|AND|THE)$/;
function anchorOf(w,nx){const a=w.a,r=w.t.replace(/[.:,;]+$/,'');
  if(/\d/.test(a)&&!/^[S5][\/|][NM]$/.test(r))return null;
  if(/^MODEL[A-Z]{0,10}$/.test(a)||a==='MODELE')return ['M',3];
  if(a==='MOD'&&nx&&/^NO/.test(nx.a))return ['M',3];
  if(/^M\/N$/.test(r))return ['M',3];
  if(/^SERIAL[A-Z]{0,10}$/.test(a)||a==='SERIE')return ['S',3];
  if(/^S\/N$/.test(r))return ['S',3];
  if(/^PROD(UCT)?[A-Z]{0,6}$/.test(a))return ['P',2];
  if(a.length>=4&&a.length<=6&&lev(a,'MODEL')<=1)return ['M',2];
  if(a.length>=5&&a.length<=7&&lev(a,'SERIAL')<=1)return ['S',2];
  if(/^[MW][\/|!IL][NH]$/.test(r)||a==='MN'||a==='WN')return ['M',1];
  if(/^[S5][\/|!IL][NM]$/.test(r)||a==='SN')return ['S',1];
  return null}
function fields(TK){
  TK.forEach((w,i)=>{w.i=i});
  /* what sits on the same row as w, to its right (or, left: to its left), nearest first */
  const band=(A,left,lim)=>{const out=[];let cur=A;lim=lim||12;
    while(out.length<lim){let best=null,bg=1e9;
      for(const w of TK){if(w===cur||w===A||out.indexOf(w)>=0)continue;const g=left?cur.x0-w.x1:w.x0-cur.x1,hm=Math.min(cur.h,w.h),hM=Math.max(cur.h,w.h);
        if(g<-0.3*hM||g>=bg)continue;if(Math.min(cur.y1,w.y1)-Math.max(cur.y0,w.y0)<0.5*hm||Math.abs(w.cy-cur.cy)>0.6*hM)continue;bg=g;best=w}
      if(!best||bg>Math.max(cur.h,best.h)*14)break;out.push(best);cur=best}
    return out};
  const next=w=>band(w,false,1)[0]||null;
  TK.forEach(w=>{w.an=anchorOf(w,next(w))});
  /* a word the reading got wrong, with NO. right after it (MODEL NO. read as WOOED NO.): a weak label; what follows it has to be a model
     the app knows */
  TK.forEach(w=>{if(w.an||!/^[A-Z]{3,7}$/.test(w.a)||LABELW.test(w.a)||FILL.test(w.a))return;const nx=next(w);if(nx&&nx.a==='NO'&&nx.c>=60&&nx.x0-w.x1<Math.max(w.h,nx.h)*1.2)w.an=['P',1]});
  const isFill=w=>FILL.test(w.a)&&!/\d/.test(w.a);
  /* the value that starts at row[from]: it and whatever runs on from it */
  const take=(row,from)=>{const out=[];let prev=null;
    for(let i=from;i<row.length&&out.length<5;i++){const w=row[i];
      if(prev){const gap=w.x0-prev.x1,h=Math.max(prev.h,w.h);if(gap>h*1.6||w.an)break;if(!/\d/.test(w.a)&&(gap>h*0.5||w.a.length>4||LABELW.test(w.a)))break}
      out.push(w);prev=w}
    return out};
  /* the value beside a label. A stray mark read as a character or two can sit between the label and its value, so the next two words
     along are tried as well */
  const rightVals=A=>{const row=band(A),out=[];let i=0;while(i<row.length&&isFill(row[i]))i++;
    for(let n=0;i<row.length&&n<3;i++,n++){const w=row[i];if(w.an)break;
      if(/\d/.test(w.a)){out.push(take(row,i));if(w.c>=50&&w.a.length>=4)break;continue}
      const nx=row[i+1];if(nx&&w.a.length<=5&&!LABELW.test(w.a)&&/\d/.test(nx.a)&&nx.x0-w.x1<Math.max(w.h,nx.h)*0.6){out.push(take(row,i));break}
      if(w.c>=60&&w.a.length>=3)break}
    return out};
  /* under the label (dir 1) or over it (dir -1): the nearest run with digits in it, then all of that run */
  const offVal=(A,dir)=>{let best=null;for(const w of TK){if(w===A||w.an||!/\d/.test(w.a)||w.a.length<4)continue;const dy=dir>0?w.y0-A.y1:A.y0-w.y1,H=Math.max(A.h,w.h);
      if(dy<-0.3*H||dy>3.2*H)continue;if(w.x1<A.x0-1.5*A.h||w.x0>A.x1+5*A.h)continue;
      const sc=dy+Math.max(0,w.x0-A.x1,A.x0-w.x1)*0.5+Math.abs(w.x0-A.x0)*0.15;if(!best||sc<best.sc)best={w,sc}}
    if(!best)return null;let first=best.w;
    for(;;){const l=band(first,true,1)[0];if(!l||l.an||isFill(l)||first.x0-l.x1>Math.max(first.h,l.h)*0.6||LABELW.test(l.a))break;first=l}
    return take([first].concat(band(first)),0)};
  const disp=g=>{let s='';g.forEach((w,i)=>{const t=w.t.replace(/[^A-Z0-9\-\/]/g,'');if(i){const gap=w.x0-g[i-1].x1,h=Math.max(w.h,g[i-1].h);s+=gap>h*0.45?' ':''}s+=t});
    return s.replace(/-{2,}/g,'-').replace(/\s+/g,' ').replace(/^[\-\/ ]+|[\-\/ ]+$/g,'')};
  const mk=(g,anc,rel,ak)=>{const x0=Math.min(...g.map(w=>w.x0)),y0=Math.min(...g.map(w=>w.y0)),x1=Math.max(...g.map(w=>w.x1)),y1=Math.max(...g.map(w=>w.y1)),d=disp(g);
    return {g,d,q:an(d),conf:g.reduce((s,w)=>s+w.c,0)/g.length,h:median(g.map(w=>w.h)),box:{x:x0,y:y0,w:x1-x0,h:y1-y0},anc,rel,ak}};
  const M=[],S=[],NM=[];
  /* (v193) the model's own line: the words after a model label on its row, up to the next label. A serial is never taken from them
     (a SERIAL label with nothing readable beside it otherwise reaches up to the model's value above it). A serial printed after its
     own label on the same row as the model starts after that label, so it is not one of them */
  const ML=new Set();for(const A of TK){if(!A.an||A.an[0]!=='M')continue;for(const w of band(A)){if(w.an)break;ML.add(w)}}
  for(const A of TK){if(!A.an)continue;const [k,wt]=A.an,to=k==='S'?S:M;
    /* (v192) for a near-miss only: on a model label's row, the value from the first word after the label (and NO., #), even one with
       no digit in it, which rightVals skips (the front of a model read with its digits as letters) */
    if(k==='M'){const row=band(A);let i=0;while(i<row.length&&isFill(row[i]))i++;const w=row[i];
      if(w&&!w.an&&!LABELW.test(w.a)&&w.x0-A.x1<Math.max(A.h,w.h)*3){const g=[w];
        /* and the words that run on from it with digits in them, a model's space allowed (up to three letters wide); a word of
           letters alone, a label or another field's label ends it */
        for(let j=i+1;j<row.length&&g.length<5;j++){const x=row[j],pv=g[g.length-1];if(x.an||LABELW.test(x.a)||!/\d/.test(x.a)||x.x0-pv.x1>Math.max(x.h,pv.h)*3)break;g.push(x)}
        NM.push(mk(g,wt,'right','M'))}}
    const rs=rightVals(A).filter(r=>r.length);rs.forEach(r=>to.push(mk(r,wt,'right',k)));
    const b=offVal(A,1);if(b&&b.length&&!rs.some(r=>r[0]===b[0]))to.push(mk(b,wt,'below',k));
    if(!rs.length&&!(b&&b.length)){const u=offVal(A,-1);if(u&&u.length)to.push(mk(u,wt,'above',k))}}
  /* anywhere on the plate: one word, or two or three that run together, that the app knows as a model */
  for(const w of TK){if(w.an||w.a.length<3)continue;const row=band(w,false,2),runs=[[w]];
    if(row[0]&&!row[0].an&&row[0].x0-w.x1<Math.max(w.h,row[0].h)*1.3){runs.push([w,row[0]]);if(row[1]&&!row[1].an&&row[1].x0-row[0].x1<Math.max(row[1].h,row[0].h)*1.3)runs.push([w,row[0],row[1]])}
    for(const g of runs){const c=mk(g,0,'','');if(!okModel(c.q))continue;const j=judge(c.q);if(j.kn&&(c.conf>=50||(c.conf>=30&&j.kn.how!=='prefix'&&c.q.length>=9))&&!/\//.test(c.d)&&(j.n?j.n<=2&&j.kn.how!=='prefix'&&(c.q.match(/[A-Z]/g)||[]).length>=4:j.kn.how!=='prefix'||j.kn.plen>=4)){c.j=j;M.push(c)}}}
  /* and any long run of letters and digits mixed, label or no label: kept as the model only if a reading of it is a model the app knows */
  for(const w of TK){if(w.an||w.a.length<10||w.a.length>20||w.c<30||(w.a.match(/\d/g)||[]).length<3||(w.a.match(/[A-Z]/g)||[]).length<3)continue;const c=mk([w],0,'','');c.shape=true;M.push(c)}
  return {M,S:S.filter(c=>!c.g.some(w=>ML.has(w))),NM,band}}
const REL={right:1,below:0.85,above:0.55,'':0},ANC=[0,22,45,60];
/* how likely a run of characters is the model: where it sits (beside a MODEL label), whether the app knows it, how surely it was read.
   A model the app doesn't know is only taken from beside a clear label */
function modelScore(anc,rel,ak,conf,j,q,loose){if(!j.kn&&anc<2)return -1;if(!j.kn&&!(loose?q.length>=4&&/\d/.test(q):modelShape(q)))return -1;
  return ANC[anc]*REL[rel]+conf*0.25-(ak==='P'?15:0)+(j.kn?(j.kn.how==='exact'?80:j.kn.how==='pattern'?70:40+Math.min(j.kn.plen||0,6)*2)-j.n*6:0)}
/* and the serial: beside a SERIAL label, fitting its brand's date code (f), right under the model, printed more than once on the plate
   (rep), how surely read */
function serialScore(anc,rel,under,conf,f,q,rep,mq){if(!serialShape(q)||q===mq)return -1;if(!anc&&!f&&!under)return -1;
  return ANC[anc]*REL[rel]+(under?18:0)+conf*0.25+(f?40-f.n*6:0)+Math.min(2,Math.max(0,rep-1))*20+(q.length>=9&&q.length<=12?8:0)-(mq&&(mq.includes(q)||q.includes(mq))?30:0)}

/* ---------------- RLA, LRA and the refrigerant: only a clean value beside its own label */
function extras(TK,band){const num=w=>{if(!w||w.c<80)return 0;const m=w.t.replace(/[,;:]+$/,'').match(/^(\d{1,3}(?:\.\d{1,2})?)(?:\/(\d{1,3}(?:\.\d{1,2})?))?$/);if(!m)return 0;if(m[2]&&m[2]!==m[1])return 0;return parseFloat(m[1])};
  const near=(A,left)=>{const w=band(A,left,1)[0];if(!w)return null;const gap=left?A.x0-w.x1:w.x0-A.x1;return gap<=Math.max(A.h,w.h)*4?w:null};
  const uniq=k=>{const L=TK.filter(w=>w.a===k&&w.c>=70);return L.length===1?L[0]:null},side=A=>{const r=near(A,false),l=near(A,true),rn=num(r),ln=num(l);return rn&&!ln?{v:rn,w:r,A}:ln&&!rn?{v:ln,w:l,A}:null};
  const RA=uniq('RLA'),LA=uniq('LRA');let rla=null,lra=null;
  if(RA&&LA&&near(RA,false)&&near(RA,false)===near(LA,true)){// RLA and LRA on one row with one thing between them: the numbers follow their labels, or come before them
    const a=near(RA,true),b=near(RA,false),c=near(LA,false);
    if(num(b)&&num(c)&&!num(a)){rla={v:num(b),w:b,A:RA};lra={v:num(c),w:c,A:LA}}else if(num(a)&&num(b)&&!num(c)){rla={v:num(a),w:a,A:RA};lra={v:num(b),w:b,A:LA}}}
  else{if(RA)rla=side(RA);if(LA)lra=side(LA)}
  if(rla&&!(rla.v>=1&&rla.v<=80))rla=null;if(lra&&!(lra.v>=5&&lra.v<=400))lra=null;if(rla&&lra&&(lra.v<=rla.v||rla.w===lra.w))rla=lra=null;
  /* the refrigerant: R-410A, R-454B, R-22, R-32, R-407C as one word or two that touch (R- 454B), or the number alone right after the
     word REFRIGERANT; kept only when the plate names exactly one */
  const found=new Map(),RX=/^(R|HCFC|HFC)(410A|454B|407C|22|32)$/,ok=v=>RX.test(v);
  const see=(q,ws,bare)=>{if(ws.some(w=>w.c<70))return;const f=bare?(/^(410A|454B|407C)$/.test(q)?{q:'R'+q,n:0}:fixBy('R'+q,ok)):fixBy(q,ok);if(!f)return;const m=f.q.match(RX),key=m[2];if(!found.has(key))found.set(key,ws)};
  for(const w of TK){const nx=band(w,false,1)[0];
    if(/^(R|HCFC|HFC)/.test(w.a)&&w.a.length<=8)see(w.a,[w]);
    if(nx&&/^(R|HCFC|HFC)$/.test(w.a)&&nx.x0-w.x1<Math.max(w.h,nx.h)*1.2)see(w.a+nx.a,[w,nx]);
    if(nx&&/^REFRIGERANT$/.test(w.a)&&nx.a.length<=5)see(nx.a,[nx],true)}
  const refr=found.size===1?{v:'R-'+[...found.keys()][0],ws:[...found.values()][0]}:null;
  return {rla,lra,refr}}

/* ---------------- (v187) what kind of unit the plate says it is, from its own words. Each rule is a phrase looked for along one row of
   print; plateWords counts how many readings saw each. plateType turns the ones two readings agree on into the kinds that fit:
   furnace, ah (air handler), coil (evaporator coil), ac (AC condenser), hp (heat pump). Measured on the test photos before it was
   relied on (tools/label-score.py --types) */
const WR=[// key, phrase, what it says
  ['FURNACE',/\bFURNACE\b/,'furnace'],['GASFIRED',/\bGAS ?-? ?FIRED\b/,'furnace'],['MANIFOLD',/\bMANIFOLD\b/,'furnace'],['GASINPUT',/\bINPUT\b.*\bBTU|\bBTU.*\bINPUT\b/,'furnace'],
  ['AIRHANDLER',/\bAIR ?-? ?HANDL(ER|ING)\b/,'ah'],['FANCOIL',/\b(FAN|BLOWER) ?-? ?COIL\b/,'ah'],
  ['EVAPORATOR',/\bEVAP(ORATOR)?\b/,'coil'],['INDOORCOIL',/\b(INDOOR|CASED|UNCASED|A) ?-? ?COIL\b/,'coil'],['COIL',{test:l=>/(^|[^A-Z])COILS?\b/.test(l.replace(/\b(FAN|BLOWER|OUTDOOR|CONDENSER|CONDENSING|HEATER|INDOOR|CASED|UNCASED|A) ?-? ?COILS?\b/g,''))},'coil'],// COIL on its own: not a fan coil's, an outdoor coil's, a heater's
  ['INDOOR',/\bINDOOR (SECTION|UNIT)\b/,'indoor'],
  ['CONDENSING',/\bCONDENSING UNIT\b/,'ac'],['AIRCOND',/\bAIR ?-? ?CONDITIONER\b/,'aircond'],['HEATPUMP',/\bHEAT ?-? ?PUMP\b/,'hp'],['OUTDOOR',/\bOUTDOOR UNIT\b/,'out'],
  ['RLA',/\b(RLA|LRA)\b/,'amps'],
  ['ELEC',/\b(MOTOR|FLA|KW|HEATERS?|VOLTS?|VOLTAGE|AMPS?|AMPERES)\b/,'elec']];
function plateWords(passes){const hits={};
  for(const tk of passes){const rs=[];tk.filter(w=>w.c>=40).sort((a,b)=>a.cy-b.cy).forEach(w=>{const r=rs[rs.length-1];if(r&&Math.abs(w.cy-r.cy)<Math.max(w.h,r.h)*0.55){r.ws.push(w);r.cy=(r.cy*(r.ws.length-1)+w.cy)/r.ws.length;r.h=Math.max(r.h,w.h)}else rs.push({cy:w.cy,h:w.h,ws:[w]})});
    const L=rs.map(r=>r.ws.sort((a,b)=>a.x0-b.x0).map(w=>w.t.replace(/[^A-Z0-9\- ]/g,'')).join(' ').replace(/\s+/g,' ').trim()),seen=new Set();
    for(const [k,re] of WR)if(L.some(l=>re.test(l)))seen.add(k);seen.forEach(k=>{hits[k]=(hits[k]||0)+1})}
  return {hits,n:passes.length}}
const ALLK=['furnace','ah','coil','ac','hp'];
/* hits: how many readings (or frames) saw each word; agree: how many make it count. Returns the kinds that fit, the words that said so
   (each with what it said), and package when the plate has a gas input and compressor amps both */
function plateType(hits,agree){agree=agree||2;const on=k=>(hits&&hits[k]||0)>=agree,used=[],sets=[];const say=(k,set,why)=>{used.push({k,set,why});sets.push(set)};
  const gas=['FURNACE','GASFIRED','MANIFOLD','GASINPUT'].filter(on),amps=on('RLA'),indoorW=['AIRHANDLER','FANCOIL','EVAPORATOR','INDOORCOIL','COIL','INDOOR'].filter(on);
  if(gas.length&&amps)return {set:ALLK.slice(),used:[{k:gas[0],set:['furnace'],why:'a gas furnace’s'},{k:'RLA',set:['ac','hp'],why:'a compressor’s'}],pkg:true};
  for(const [k,,what] of WR){if(!on(k))continue;
    if(what==='furnace'||what==='ah'||what==='coil')say(k,[what]);
    else if(what==='indoor')say(k,['ah','coil']);
    else if(what==='ac')say(k,['ac']);
    else if(what==='hp'){if(!indoorW.length&&!gas.length)say(k,['hp'])}
    else if(what==='aircond'){if(amps){say(k,['ac']);used.push({k:'RLA',set:['ac']})}}
    else if(what==='out'||(what==='amps'&&!on('AIRCOND')))say(k,['ac','hp'])}
  if(!sets.length)return {set:[],used:[]};
  let set=sets.reduce((a,b)=>a.filter(x=>b.includes(x)));if(!set.length)set=ALLK.filter(x=>sets.some(s=>s.includes(x)));
  /* volts, amps, a motor or a heater kit on an indoor plate point to an air handler, since a coil has none. Not one test photo was an
     indoor plate, so this was never measured: it is only said (hint), and decides nothing */
  const hint=on('ELEC')&&set.length===2&&set.includes('ah')&&set.includes('coil')?'ah':'';
  return {set,used,hint}}

/* ---------------- one photo, read */
const BRW=[['LENNOX','Lennox'],['CARRIER','Carrier'],['TRANE','Trane'],['GOODMAN','Goodman'],['AMANA','Amana'],['RHEEM','Rheem'],['RUUD','Ruud'],['BRYANT','Bryant'],['PAYNE','Payne'],['YORK','York'],['DAIKIN','Daikin'],['HEIL','Heil'],['TEMPSTAR','Tempstar']];
function plateBrand(TK){for(let i=0;i<TK.length;i++){const w=TK[i];if(w.a==='AMERICAN'&&w.c>=70&&TK.some(v=>v.a==='STANDARD'&&Math.abs(v.cy-w.cy)<w.h&&v.x0>w.x1&&v.x0-w.x1<w.h*2))return 'American Standard'}
  for(const [k,n] of BRW)if(TK.some(w=>(w.c>=75&&w.a===k)||(k.length>=6&&w.c>=55&&w.a.length>=5&&lev(w.a,k)<=1)))return n;return ''}
const putFix=(d,q1)=>{let j=0,o='';for(const ch of d)o+=/[A-Z0-9]/.test(ch)?(q1[j++]||ch):ch;return o};
/* when the readings of one spot differ and nothing else decides: the closer looks, then the full reading, then the large-print one */
const TRUST={a:4,b:4,main:3,bold:3,half:2};
async function read(src,box,o){o=o||{};const sig=o.signal,step=o.onStep||(()=>{}),t0=performance.now(),log=[];
  const chk=()=>{if(sig&&sig.aborted)throw {code:'cancelled'}};
  box=[Math.max(0,Math.min(box[0],box[2])),Math.max(0,Math.min(box[1],box[3])),Math.min(1,Math.max(box[0],box[2])),Math.min(1,Math.max(box[1],box[3]))];
  clearTimeout(idleT);
  try{
    /* a first, small look at the picture: how tall its letters are, and which way its lines of print run (across, or up and down) */
    step('Straightening it and raising the contrast…');
    const B=view(src,box,0,0,1),side=Math.max(B.cw,B.ch),k0=Math.min(1,P.quickMax/side),m0={};
    {const c=clean(draw(view(src,box,0,0,k0)),24,null,m0);c.width=c.height=0}
    const W0=Math.max(8,Math.round(B.cw*k0)),H0=Math.max(8,Math.round(B.ch*k0)),ax=S=>S?(S.bands.length>=3?median(S.bands.map(b=>b.q)):S.q):0,A0=ax(m0.sl),A90=ax(m0.sl90),lh=m0.ln>=P.lhMin?m0.lh:0;
    const order=A0>=A90*1.3?[0,180]:A90>=A0*1.3?[90,270]:[0,90,270,180];
    log.push('letters about '+Math.round(lh/k0)+' px tall in the photo ('+m0.ln+' measured); lines of print stand out ×'+A0.toFixed(1)+' across, ×'+A90.toFixed(1)+' up and down');
    /* one reading of it a given way up: turned level by the slope the picture shows, its fanned-out lines leveled, the print brought to a
       good height (by the letters, or as told), cleaned, read */
    const fitS=(q,rw,rh,sc)=>Math.max(Math.min(sc,P.maxScale,P.mainMax/Math.max(rw,rh),Math.sqrt(P.mainArea/(rw*rh))),Math.min(1,240/Math.max(rw,rh)));
    const attempt=async(q,sc)=>{const S=q%180?m0.sl90:m0.sl,Hq=q%180?W0:H0,rw=q%180?B.ch:B.cw,rh=q%180?B.cw:B.ch;
      const bands=S?S.bands.map(b=>q>=180?{y:Hq-b.y,m:b.m,q:b.q}:b).sort((a,b)=>a.y-b.y):[],fit=P.fan?fanFit(bands):null,ang=P.fan&&S?(fit?Math.atan(fit.a+fit.b*Hq/2):S.q>=P.slopeQ?Math.atan(S.m):0):0;
      const s=fitS(q,rw,rh,sc||(lh?P.textH/(lh*P.lhK/k0):2200/Math.max(rw,rh))),T=view(src,box,q,ang,s),rr=s/k0;let fw=null;
      if(fit){fw=[0,0.25,0.5,0.75,1].map(t=>{const y=t*Hq;return [T.oh/2+(y-Hq/2)*rr*Math.cos(ang),Math.tan(Math.atan(fit.a+fit.b*y)-ang)]});if(Math.max(...fw.map(v=>Math.abs(v[1])))<0.012)fw=null}
      const cv=clean(draw(T),P.textH,fw),tk=toks(await ocr(cv,P.psm,'',sig));chk();const A={q,T,cv,tk,g:goodness(tk),ang,s,rw,rh};AT.push(A);
      log.push('turn '+q+' ×'+s.toFixed(2)+': '+Math.round(A.g)+', slope '+(ang*180/Math.PI).toFixed(1)+'°'+(fw?', lines fan out '+(Math.atan(fw[0][1])*180/Math.PI).toFixed(1)+'° to '+(Math.atan(fw[4][1])*180/Math.PI).toFixed(1)+'°: leveled':''));return A};
    const AT=[],drop=A=>{A.cv.width=A.cv.height=0};// AT: every whole-plate reading made, for the plate's words (v187)
    /* which way up: the way the lines run says which two to try; the first that reads well is it */
    step('Reading the print…');
    let L=null;for(const q of order){const A=await attempt(q);if(!L||A.g>L.g){if(L)drop(L);L=A}else drop(A);if(L.g>=P.quickGood&&L.g>=1.2*L.tk.filter(w=>w.a.length>=3).length)break}
    /* next to nothing read: the print is probably far larger than the letters measured; again at half the size, and at half that */
    for(let i=0;i<2&&L.g<30;i++){const s2=fitS(L.q,L.rw,L.rh,L.s*0.5);if(s2>=L.s*0.8)break;const A=await attempt(L.q,s2);if(A.g>L.g){drop(L);L=A}else{drop(A);break}}
    /* the print came out much too tall or too small: once more at the right size */
    {const a=L.tk.filter(w=>w.c>=60&&w.a.length>=3).map(w=>w.h).sort((x,y)=>x-y),med=a.length>=8?a[a.length>>1]:0;
      if(med&&(med>P.textH*1.6||med<P.textH*0.62)){const s2=fitS(L.q,L.rw,L.rh,L.s*P.textH/med);if(Math.abs(s2-L.s)>L.s*0.2){const A=await attempt(L.q,s2);if(A.g>=L.g*0.9){drop(L);L=A}else drop(A)}}}
    const cv=L.cv,T=L.T,TK=L.tk,ang=L.ang,F=fields(TK);let TK2=[],F2={M:[],S:[],NM:[]},zBig=0;
    /* large print on the plate (a plate often gives its model and serial print two or three times the rest): read again at its size */
    {const big=TK.filter(w=>w.a.length>=4&&w.h>=P.textH*P.bigK).map(w=>w.h).sort((a,b)=>a-b),z=big.length>=2?P.textH*1.1/big[Math.floor(big.length*0.25)]:0;
      if(z&&Math.max(cv.width,cv.height)*z>=240){const hv=crop(cv,{x:0,y:0,w:cv.width,h:cv.height},z),R2=await ocr(hv,P.psm,'',sig);chk();hv.width=hv.height=0;
        zBig=z;TK2=toks(R2);TK2.forEach(w=>{w.x0/=z;w.y0/=z;w.x1/=z;w.y1/=z;w.h/=z;w.cx/=z;w.cy/=z});F2=fields(TK2);log.push('large print ('+big.length+' words): read again ×'+z.toFixed(2))}}
    TK.forEach(w=>{w.src='main'});TK2.forEach(w=>{w.src='half'});F.M.concat(F.S,F.NM).forEach(c=>{c.src='main'});F2.M.concat(F2.S,F2.NM||[]).forEach(c=>{c.src='half'});
    const rows=(tk,tag)=>{if(!o.debug)return;const rs=[];tk.slice().sort((a,b)=>a.cy-b.cy).forEach(w=>{const r=rs[rs.length-1];if(r&&Math.abs(w.cy-r.cy)<Math.max(w.h,r.h)*0.55){r.ws.push(w);r.cy=(r.cy*(r.ws.length-1)+w.cy)/r.ws.length;r.h=Math.max(r.h,w.h)}else rs.push({cy:w.cy,h:w.h,ws:[w]})});
        rs.forEach(r=>log.push('   '+tag+' y'+Math.round(r.cy)+' h'+Math.round(median(r.ws.map(w=>w.h)))+': '+r.ws.sort((a,b)=>a.x0-b.x0).map(w=>w.t+'~'+w.c).join('  ')))};rows(TK,'row');rows(TK2,'large-print row');
    log.push('words '+TK.length+(TK2.length?' and '+TK2.length:'')+', labels: '+(TK.concat(TK2).filter(w=>w.an).map(w=>w.t+'='+w.an[0]+w.an[1]).join(' ')||'none'));
    /* every spot a value may sit at, with each reading of it */
    const nearS=(a,c)=>Math.abs(a.box.x-c.box.x)<1.2*Math.max(a.h,c.h)&&Math.abs(a.box.y+a.box.h/2-c.box.y-c.box.h/2)<0.6*Math.max(a.h,c.h);
    const gather=list=>{const out=[];for(const c of list){let a=out.find(v=>nearS(v,c));
        if(!a){a={box:{x:c.box.x,y:c.box.y,w:c.box.w,h:c.box.h},h:c.h,anc:0,rel:'',ak:'',under:false,shape:false,rd:[],cv:null,g:null,pre:-1};out.push(a)}
        else a.box.w=Math.max(a.box.x+a.box.w,c.box.x+c.box.w)-a.box.x;
        if(ANC[c.anc]*REL[c.rel]>ANC[a.anc]*REL[a.rel]){a.anc=c.anc;a.rel=c.rel;a.ak=c.ak}if(c.under)a.under=true;if(c.shape)a.shape=true;
        if(c.q&&!a.rd.some(r=>r.src===c.src&&r.q===c.q))a.rd.push({d:c.d,q:c.q,conf:c.conf,src:c.src})}
      return out};
    /* the line of print a spot sits on: from the middle of it, up and down until the ink stops (the gap between two lines) or runs
       right across (a rule). That keeps the lines above and below out of the closer look */
    const lineOf=c=>{const x0=Math.max(0,Math.floor(c.box.x)),x1=Math.min(T.ow,Math.ceil(c.box.x+c.box.w)),ext=Math.round(c.h*0.75),y0=Math.max(0,Math.floor(c.box.y-ext)),y1=Math.min(T.oh,Math.ceil(c.box.y+c.box.h+ext)),w=x1-x0,h=y1-y0;
      if(w<8||h<8)return null;const d=cv.getContext('2d',{willReadFrequently:true}).getImageData(x0,y0,w,h).data,ink=new Uint8Array(h),lo=Math.max(2,w*0.012);
      for(let y=0;y<h;y++){let n=0;for(let x=0,j=y*w*4;x<w;x++,j+=4)if(d[j]<128)n++;ink[y]=n>=lo&&n<w*0.7?1:0}
      let m=Math.round(c.box.y+c.box.h/2-y0);if(!ink[m]){let f=-1;for(let k=1;k<c.box.h*0.3&&f<0;k++){if(ink[m-k])f=m-k;else if(ink[m+k])f=m+k}if(f<0)return null;m=f}
      let a=m,b=m;while(a>0&&ink[a-1])a--;while(b<h-1&&ink[b+1])b++;return b-a+1>=8&&b-a+1<=c.h*1.8?{y:y0+a,h:b-a+1}:null};
    /* that line alone, cut out and enlarged. Where to cut is read off the line itself: left and right of the spot as far as the print
       runs on, stopping at the first blank stretch (a word space to the left, a wider one to the right). A character the first reading
       missed at either end is then inside the cut, and no character is cut through */
    const stripCv=(c,H)=>{const ln=lineOf(c)||{y:Math.max(0,Math.round(c.box.y)),h:Math.max(8,Math.round(c.box.h))},h=c.h,xa=Math.max(0,Math.floor(c.box.x-2.5*h)),xb=Math.min(T.ow,Math.ceil(c.box.x+c.box.w+8*h)),w=Math.max(1,xb-xa),lh2=Math.max(1,Math.min(ln.h,T.oh-ln.y));
      const d=cv.getContext('2d',{willReadFrequently:true}).getImageData(xa,ln.y,w,lh2).data,ink=new Uint8Array(w);
      for(let x=0;x<w;x++){let n=0;for(let y=0;y<lh2;y++)if(d[(y*w+x)*4]<128)n++;ink[x]=n>=2?1:0}
      const L0=Math.max(0,Math.min(w-1,Math.round(c.box.x-xa))),R0=Math.max(L0,Math.min(w-1,Math.round(c.box.x+c.box.w-xa)));let l=L0,rt=R0,g=0;
      for(let x=L0-1;x>=0;x--){if(ink[x]){g=0;l=x}else if(++g>=h*0.35)break}
      g=0;for(let x=R0+1;x<w;x++){if(ink[x]){g=0;rt=x}else if(++g>=h*0.9)break}
      const m=ln.h*0.28,pad=h*0.3,from=xa+l-pad,r={x:Math.max(0,P.ctx?from-10*h:from),y:Math.max(0,ln.y-m)};r.w=Math.min(T.ow,xa+rt+pad)-r.x;r.h=Math.min(T.oh,ln.y+ln.h+m)-r.y;
      const k=Math.max(0.5,Math.min(3.5,H/Math.max(8,ln.h))),sc=crop(cv,r,k),x=sc.getContext('2d');
      x.fillStyle='#fff';const top=Math.max(0,(ln.y-r.y)*k-3),bot=(ln.y+ln.h-r.y)*k+3;x.fillRect(0,0,sc.width,top);x.fillRect(0,bot,sc.width,Math.max(0,sc.height-bot));return {sc,r,k,from}};
    /* a closer reading of a spot (a, and b a size smaller): what that cut reads is one more reading of the spot */
    const SC=new Map(),SM=new Map(),skey=(c,v)=>v+':'+Math.round(c.box.x/3)+':'+Math.round(c.box.y/3)+':'+Math.round(c.box.w/3);// SM (v191): where the value sits in each strip read
    const closer=async(c,v)=>{const key=skey(c,v);if(SC.has(key)){const rd=SC.get(key);if(rd&&!c.rd.some(x=>x.src===v&&x.q===rd.q))c.rd.push(rd);return}
      const {sc,r,k,from}=stripCv(c,v==='a'?P.stripH:P.stripH2),R2=await ocr(sc,P.stripPsm,'',sig);chk();
      const g=toks(R2).map(w=>{w.x0=r.x+w.x0/k;w.x1=r.x+w.x1/k;return w}).filter(w=>(w.x0+w.x1)/2>=from).sort((a,b)=>a.x0-b.x0).slice(0,6),h=c.h;
      let d='';g.forEach((w,n)=>{const t=w.t.replace(/[^A-Z0-9\-\/]/g,'');if(n)d+=w.x0-g[n-1].x1>h*0.45?' ':'';d+=t});
      d=d.replace(/-{2,}/g,'-').replace(/\s+/g,' ').replace(/^[\-\/ ]+|[\-\/ ]+$/g,'');
      /* (v191) for a lesson: in the strip's own pixels, where the words read past the label start and end, and what they read */
      if(v==='a'){const m={a:Math.max(0,((g.length?g[0].x0:from)-r.x)*k),b:Math.min(sc.width,g.length?(g[g.length-1].x1-r.x)*k:sc.width),d};SM.set(key,m);if(!c.cv){c.cv=sc;c.cvm=m}else sc.width=sc.height=0}else sc.width=sc.height=0;const q=an(d),cf=g.length?g.reduce((a,w)=>a+w.c,0)/g.length:0;
      log.push('  closer look ('+v+') at "'+(c.g?c.g.d:'?')+'": '+(q?'"'+d+'" ('+Math.round(cf)+')':'nothing'));const rd=q?{d,q,conf:cf,src:v}:null;SC.set(key,rd);if(rd&&!c.rd.some(x=>x.src===v&&x.q===q))c.rd.push(rd)};
    /* the readings of one spot, settled: the one the app knows (a known model, a serial that fits its brand's date code) first; then the
       one more readings agree on; then, of three or more that all differ, the one nearest the others; then the reading trusted most */
    const settle=(c,key)=>{const G=new Map();
      for(const r of c.rd){const k=key(r.q);if(!k)continue;let g=G.get(k.q);if(!g){g={q:k.q,kn:k.kn||null,f:!!k.f,n:k.n,kv:k.kv,pf:k.pf||0,src:new Set(),conf:0,trust:0,d:r.d,ds:-1,far:0};G.set(k.q,g)}
        g.src.add(r.src);if(k.n<g.n){g.n=k.n;g.kv=k.kv}if(r.conf>g.conf)g.conf=r.conf;g.trust=Math.max(g.trust,TRUST[r.src]||0);
        const ds=(r.d.match(/[-\/]/g)||[]).length*2+(TRUST[r.src]||0)*0.1;if(ds>g.ds){g.ds=ds;g.d=r.d}}
      let A=[...G.values()];const cl=g=>g.src.has('a')||g.src.has('b');
      /* a closer look is cut where the line goes blank, so it sees the whole run: when it reads the same characters as a full reading
         plus a few more at one end, the full reading had stopped short, and its vote goes to the longer one */
      for(const y of A){if(!cl(y))continue;for(const x of A){if(x===y||x.gone||cl(x)||x.kv>y.kv||y.q.length<=x.q.length||y.q.length>x.q.length+5)continue;if(y.q.startsWith(x.q)||y.q.endsWith(x.q)){x.src.forEach(v=>y.src.add(v));x.gone=true}}}
      A=A.filter(g=>!g.gone);if(A.length>=3)A.forEach(g=>{g.far=A.reduce((t,v)=>t+(v===g?0:lev(g.q,v.q)),0)});
      return A.sort((a,b)=>b.kv-a.kv||b.src.size-a.src.size||b.pf-a.pf||a.far-b.far||b.trust-a.trust||b.conf-a.conf)[0]||null};
    const twice=async(c,again)=>{await closer(c,'a');c.g=again(c);if(!c.g||c.g.src.size<2){await closer(c,'b');c.g=again(c)}};
    const tell=(C,f)=>C.slice(0,6).map(c=>(c.g?c.g.d:'?')+' ['+Math.round(c.pre)+(c.anc?' '+c.ak+c.anc+c.rel:'')+(c.under?' under':'')+f(c)+(c.g?' ×'+c.g.src.size:'')+']').join(' | ')||'none';
    step('Checking the model and the serial…');
    /* the model and the serial, from the readings made so far (each: its words, and what the search for fields found in them) */
    const evaluate=async RD=>{const all=[].concat(...RD.map(r=>r.tk)),bandOf=w=>{const r=RD.find(v=>v.src===w.src);return r&&r.F.band?r.F.band:()=>[]};
      /* the model */
      let model=null,MS=[];
      {const keyM=q=>{const j=judge(q);return {q:j.q,kn:j.kn,n:j.n,kv:j.kn?j.kn.rank*10-j.n:-5}},again=c=>settle(c,keyM);
        const sc=(c,loose)=>{const g=c.g;if(!g)return -1;const v=modelScore(c.anc,c.rel,c.ak,g.conf,g,g.q,loose);return v<0?-1:v+(g.src.size-1)*8};
        MS=gather([].concat(...RD.map(r=>r.F.M)));MS.forEach(c=>{c.g=again(c);c.pre=sc(c,c.anc>=2);if(c.pre<0&&c.shape&&c.g&&c.g.conf>=30)c.pre=1+c.g.conf*0.005});
        const C=MS.filter(c=>c.pre>=0).sort((a,b)=>b.pre-a.pre);log.push('model candidates: '+tell(C,c=>c.g&&c.g.kn?' '+c.g.kn.how:''));
        let n=0,extra=0,known=false;
        for(const c of C){const lone=c.pre<2;      // a long run with no label: looked at closer only while no model the app knows has turned up
          if(lone?(known||extra>=2):n>=P.strips)continue;
          if(lone)extra++;else n++;await twice(c,again);if(c.g&&c.g.kn)known=true}
        for(const c of C){const v=sc(c,false);if(v>=0&&(!model||v>model.sc))model={sc:v,c,g:c.g}}
        if(o.debug)C.slice(0,4).forEach(c=>log.push('  M spot readings: '+c.rd.map(r=>r.src+':'+r.q).join(' ')))}
      /* the serial. A date code is a brand's, and two kinds of brand are in play (v174):
           proved by the plate   the brand word read on it, or the brand of a model the app knows exactly as it was read, with no
                                 character changed (by a Brand families prefix: one of four characters or more). Only a proved brand
                                 may change a look-alike character in a serial.
           a lead                the brands on the job's cards, and a model's brand that isn't proof. A lead never changes a
                                 character: it only picks out, and dates, a serial that fits its date code exactly as it was read.
                                 Nor does it choose between two readings of one spot: that would be deciding a character.
         So a serial that was read right is never bent to fit the brand on the card the tech happened to tap */
      let pb='';for(const r of RD)if(!pb)pb=plateBrand(r.tk);const BR=[];
      const addB=(b,from,sure)=>{if(!b)return;const e=BR.find(v=>v.b===b);if(!e)BR.push({b,from,sure});else if(sure&&!e.sure){e.sure=true;e.from=from}};
      if(pb&&K&&K.brandKey)addB(K.brandKey(pb),'plate',true);
      if(model&&model.g.kn&&model.g.kn.brand){const kn=model.g.kn;addB(kn.brand,'model',!model.g.n&&(kn.how!=='prefix'||kn.plen>=4))}
      (o.brands||[]).forEach(b=>addB(b,'job',false));
      const sure=BR.filter(v=>v.sure).map(v=>v.b),lead=BR.filter(v=>!v.sure).map(v=>v.b);
      const sfix=v=>(sure.length?fixBy(v,x=>!!serialRule(x,sure)):null)||(lead.length&&serialRule(v,lead)?{q:v,n:0,lead:1}:null),mq=model?model.g.q:'';
      /* whose date code a serial fits as it stands, and where that brand came from: a proved brand before a lead */
      const whose=q=>{for(const s of [true,false])for(const v of BR){if(v.sure!==s)continue;const y=serialRule(q,[v.b]);if(y)return {b:v.b,from:v.from,y}}return null};
      let serial=null;
      {const list=[].concat(...RD.map(r=>r.F.S));
        const one=(w,x)=>Object.assign({d:w.t.replace(/[^A-Z0-9\-\/]/g,'').replace(/^[\-\/]+|[\-\/]+$/g,''),q:w.a,conf:w.c,h:w.h,box:{x:w.x0,y:w.y0,w:w.x1-w.x0,h:w.y1-w.y0},anc:0,rel:'',ak:'',src:w.src},x||{});
        /* anywhere on the plate: one word of nine to twelve characters that fits the brand's date code */
        if(BR.length)for(const w of all){if(w.an||w.a.length<9||w.a.length>12||!serialShape(w.a)||!sfix(w.a))continue;list.push(one(w))}
        /* the same, among what was read at the spots tried for the model (on some plates the serial is what sits under a MODEL label) */
        if(BR.length)for(const c of MS){if(model&&c===model.c)continue;for(const r of c.rd){if(r.q.length<9||r.q.length>12||!serialShape(r.q)||!sfix(r.q))continue;list.push({d:r.d,q:r.q,conf:r.conf,h:c.h,box:{x:c.box.x,y:c.box.y,w:c.box.w,h:c.box.h},anc:0,rel:'',ak:'',src:r.src})}}
        /* and the line right under the model, starting where it starts, in the same print: where a plate with no SERIAL label keeps it */
        if(model){const m=model.c;for(const w of all){if(w.an||!serialShape(w.a)||/\//.test(w.t))continue;const dy=w.y0-(m.box.y+m.box.h);
            if(!(dy>-0.3*m.h&&dy<1.8*m.h&&Math.abs(w.x0-m.box.x)<2*m.h&&w.h>m.h*0.65&&w.h<m.h*1.5))continue;list.push(one(w,{under:true}));
            const nx=bandOf(w)(w,false,1)[0];
            if(nx&&!nx.an&&nx.x0-w.x1<Math.max(w.h,nx.h)*0.8&&/\d/.test(nx.a)){const c=one(w,{under:true});c.d+=nx.t.replace(/[^A-Z0-9\-\/]/g,'');c.q=an(c.d);c.conf=(w.c+nx.c)/2;c.box.w=nx.x1-w.x0;list.push(c)}}}
        const keyS=q=>{if(!serialShape(q)||q===mq)return null;const f=sfix(q),v=f?f.q:q;if(v===mq)return null;return {q:v,f:!!f,n:f?f.n:0,kv:f&&!f.lead?10-f.n:0,pf:v.length>=9&&v.length<=14?1:0}},again=c=>settle(c,keyS);
        const sc=c=>{const g=c.g;if(!g)return -1;const v=serialScore(c.anc,c.rel,c.under,g.conf,g.f?g:null,g.q,RD[0].tk.filter(w=>w.a===g.q).length,mq);return v<0?-1:v+(g.src.size-1)*8};
        const SS=gather(list);SS.forEach(c=>{c.g=again(c);c.pre=sc(c);if(c.pre<0&&!c.g&&c.anc>=2&&c.rel==='right')c.pre=0.5});
        const C=SS.filter(c=>c.pre>=0).sort((a,b)=>b.pre-a.pre);log.push('serial candidates: '+tell(C,c=>c.g&&c.g.f?' fits':''));
        let n=0;for(const c of C){if(n>=P.strips)break;n++;await twice(c,again)}
        for(const c of C){const v=sc(c);if(v>=0&&(!serial||v>serial.sc))serial={sc:v,c,g:c.g}}
        if(o.debug)C.slice(0,4).forEach(c=>log.push('  S spot readings: '+c.rd.map(r=>r.src+':'+r.q).join(' ')))}
      return {model,serial,pb,whose,sure,MS}};
    const RD=[{src:'main',tk:TK,F}];if(TK2.length)RD.push({src:'half',tk:TK2,F:F2});
    let E=await evaluate(RD);
    /* a weak result (no model the app knows, or no serial at all): the print is read once more with every stroke thickened, which is
       what thin and dotted print needs (at the size of the large print, when the plate has large print), and the search is made again
       over all the readings together */
    if(P.bold&&(!E.model||!E.model.g.kn||!E.serial)){step('Reading it once more, the print thickened…');
      const sm=zBig?crop(cv,{x:0,y:0,w:cv.width,h:cv.height},zBig):null,bc=bolded(sm||cv),TK3=toks(await ocr(bc,P.psm,'',sig));chk();bc.width=bc.height=0;if(sm){sm.width=sm.height=0;TK3.forEach(w=>{w.x0/=zBig;w.y0/=zBig;w.x1/=zBig;w.y1/=zBig;w.h/=zBig;w.cx/=zBig;w.cy/=zBig})}
      const F3=fields(TK3);TK3.forEach(w=>{w.src='bold'});F3.M.concat(F3.S,F3.NM).forEach(c=>{c.src='bold'});
      rows(TK3,'thickened row');log.push('read again with the print thickened: words '+TK3.length);RD.push({src:'bold',tk:TK3,F:F3});E=await evaluate(RD)}
    const model=E.model,serial=E.serial,pb=E.pb,wh=serial?E.whose(serial.g.q):null;
    /* (v187) the plate's own words, from every whole-plate reading made at the way up that was kept (the other ways up read nonsense),
       the large-print one and the thickened one. A word counts when two of them agree on it. Only one reading made, and the model
       doesn't say what the unit is: the print is read once more, thickened, for its words alone (it touches nothing found above). The
       live scanner skips that: its frames agree with each other instead */
    const WP=AT.filter(A=>A.q===L.q).map(A=>A.tk);if(TK2.length)WP.push(TK2);{const b=RD.find(r=>r.src==='bold');if(b)WP.push(b.tk)}
    if(o.words!=='live'&&P.bold&&WP.length<2&&!(model&&model.g.kn&&model.g.kn.kind)){step('Reading the plate’s words once more…');
      const bc=bolded(cv),TW=toks(await ocr(bc,P.psm,'',sig));chk();bc.width=bc.height=0;WP.push(TW)}
    const words=plateWords(WP);log.push('plate words: '+(Object.entries(words.hits).map(([k,n])=>k+'×'+n).join(' ')||'none')+' in '+WP.length+' readings');
    /* the rest, and the report */
    const X=extras(TK,F.band),cut=(ws)=>{if(!ws||!ws.length)return null;const x0=Math.min(...ws.map(w=>w.x0)),y0=Math.min(...ws.map(w=>w.y0)),x1=Math.max(...ws.map(w=>w.x1)),y1=Math.max(...ws.map(w=>w.y1)),h=median(ws.map(w=>w.h)),r={x:Math.max(0,x0-h),y:Math.max(0,y0-h*0.5)};r.w=Math.min(T.ow,x1+h)-r.x;r.h=Math.min(T.oh,y1+h*0.5)-r.y;return crop(cv,r,Math.max(0.6,Math.min(3,P.stripH/Math.max(8,h))))};
    const stripOf=c=>c.cv||(c.cvm=SM.get(skey(c,'a'))||null,c.cv=stripCv(c,P.stripH).sc),cutOf=c=>c.cvm?{a:Math.round(c.cvm.a),b:Math.round(c.cvm.b),read:c.cvm.d}:null,fixed=g=>{const a=an(g.d);let n=0;for(let i=0;i<a.length;i++)if(a[i]!==g.q[i])n++;return n};
    /* (v192) the near-misses: a model line or a serial line where nothing passed the checks, read anyway. Its close-ups are read only
       here, when nothing passed, so a scan where something did is no slower. Shown as not checked, never known: the app sets nothing
       from it until the tech says it is right as read, or changes it */
    const t1=performance.now(),near={model:null,serial:null};
    /* the other readings of a spot: the distinct ones besides the pick (and besides any that settle into the pick), noise left out */
    const altsOf=(c,g,key,ok)=>{const m=new Map();for(const r of c.rd){const q=an(r.d);if(!q||q===g.q||q===an(g.d)||!ok(q))continue;const k=key(q);if(k&&k.q===g.q)continue;
        const e=m.get(q)||{d:r.d,n:0,conf:0};e.n++;if(r.conf>e.conf)e.conf=r.conf;if((r.d.match(/[-\/]/g)||[]).length>(e.d.match(/[-\/]/g)||[]).length)e.d=r.d;m.set(q,e)}
      return [...m.values()].sort((a,b)=>b.n-a.n||b.conf-a.conf).slice(0,3).map(e=>({v:e.d,conf:Math.round(e.conf)}))};
    /* a reading counts only when it has the shape and was read at 30 or more (a reading at 1 is never the pick) */
    /* and a reading that ran on into the next field (VOLTS 208/230 after the model) is cut where a word of letters alone starts */
    const trimN=d=>{const ws=String(d).split(' ');let n=1;while(n<ws.length&&!/^[A-Z]{3,}$/.test(ws[n].replace(/[^A-Z0-9]/g,''))&&!LABELW.test(ws[n].replace(/[^A-Z0-9]/g,'')))n++;return ws.slice(0,n).join(' ')};
    const rdN=(c,tag)=>{const out=[];for(const r of c.rd){if(r.conf<30||tag==='serial'&&/\//.test(r.d))continue;const d=trimN(r.d),q=an(d);if(q&&!out.some(x=>x.src===r.src&&x.q===q))out.push({d,q,conf:r.conf,src:r.src})}return out};
    const nearOf=async(pool,ok,sug,tag)=>{const key=q=>ok(q)?{q,kn:null,n:0,kv:0}:null,again=c=>settle({rd:rdN(c,tag)},key),w8=c=>c.g?ANC[c.anc]*REL[c.rel]+c.g.conf*0.25+c.g.src.size*8:-1;
      const SP=gather(pool);SP.forEach(c=>{c.g=again(c)});if(o.debug)SP.forEach(c=>log.push('  near '+tag+' spot ['+c.ak+c.anc+c.rel+']: '+c.rd.map(r=>r.src+':'+r.q+'~'+Math.round(r.conf)).join(' ')));
      const C=SP.filter(c=>c.g).sort((a,b)=>w8(b)-w8(a)).slice(0,P.strips);
      for(const c of C)await twice(c,again);let b=null;for(const c of C)if(c.g&&(!b||w8(c)>w8(b)))b=c;if(!b)return null;const g=b.g;
      const R={rd:rdN(b,tag)};return {v:g.d,read:g.d,conf:Math.round(g.conf),seen:g.src.size,strip:stripOf(b),cut:cutOf(b),alts:altsOf(R,g,key,ok),sug:sug(R.rd.filter(r=>ok(r.q)))}};
    if(!model){const sq=serial?serial.g.q:'',ok=q=>modelShape(q)&&(q.match(/\d/g)||[]).length>=q.length*0.3&&q!==sq&&!(sq&&q.includes(sq));// a third of it digits at least: a line of words beside a stray WN is not a model
      /* the pool: the values beside a model label in each reading, and every reading already made at a spot by a model label (its
         close-ups included) */
      const had=[].concat(...E.MS.filter(c=>c.anc>=1&&c.ak==='M').map(c=>c.rd.map(r=>({d:r.d,q:r.q,conf:r.conf,src:r.src,h:c.h,box:{x:c.box.x,y:c.box.y,w:c.box.w,h:c.box.h},anc:c.anc,rel:c.rel,ak:c.ak}))));
      near.model=await nearOf([].concat(...RD.map(r=>r.F.NM.concat(r.F.M.filter(c=>c.ak==='M'&&c.anc>=1))),had),ok,sugModel,'model')}
    if(!serial){const mq=model?model.g.q:'',nq=near.model?an(near.model.v):'',ok=q=>q.length>=7&&q.length<=20&&(q.match(/\d/g)||[]).length>=4&&q!==mq&&q!==nq;
      /* not a value with a slash in it (208/230: the volts line under an empty SERIAL label) */
      near.serial=await nearOf([].concat(...RD.map(r=>r.F.S.filter(c=>c.anc>=1&&!/\//.test(c.d)))),ok,rd=>sugSerial(rd,E.sure),'serial')}
    const nearMs=Math.round(performance.now()-t1);
    if(!model||!serial)log.push('near-miss: model '+(near.model?'"'+near.model.v+'" ('+near.model.sug.length+' suggested, '+near.model.alts.length+' other)':'none')+' · serial '+(near.serial?'"'+near.serial.v+'" ('+near.serial.sug.length+' suggested, '+near.serial.alts.length+' other)':'none')+' · '+nearMs+' ms');
    const keyM2=q=>{const j=judge(q);return {q:j.q}},keyS2=q=>{const f=serialShape(q)?(E.sure.length?fixBy(q,x=>!!serialRule(x,E.sure)):null):null;return {q:f?f.q:q}};
    const out={ms:Math.round(performance.now()-t0),nearMs,near,turn:L.q,slope:ang*180/Math.PI,view:cv,brand:pb,log,words,
      model:model?(g=>({v:putFix(g.d,g.q),read:g.d,fixed:fixed(g),known:g.kn?g.kn.how:'',brand:g.kn?g.kn.brand:'',kind:g.kn?g.kn.kind:'',txt:g.kn?g.kn.txt:'',conf:Math.round(g.conf),seen:g.src.size,strip:stripOf(model.c),cut:cutOf(model.c),alts:altsOf(model.c,model.g,keyM2,q=>modelShape(q)||okModel(q)),
        /* (v192) a model passed but not known (beside a clear MODEL label): Did you mean, by the same rules as a near-miss */
        sug:g.kn?[]:sugModel(model.c.rd.filter(r=>{const q=an(r.d);return modelShape(q)||okModel(q)}))}))(model.g):null,
      serial:serial?(g=>({v:putFix(g.d,g.q),read:g.d,fixed:fixed(g),year:wh?wh.y:0,by:wh?wh.b:'',from:wh?wh.from:'',conf:Math.round(g.conf),seen:g.src.size,how:serial.c.anc?'label':g.f?'date code':'under the model',strip:stripOf(serial.c),cut:cutOf(serial.c),alts:altsOf(serial.c,serial.g,keyS2,serialShape)}))(serial.g):null,
      rla:X.rla?{v:X.rla.v,strip:cut([X.rla.A,X.rla.w])}:null,lra:X.lra?{v:X.lra.v,strip:cut([X.lra.A,X.lra.w])}:null,refr:X.refr?{v:X.refr.v,strip:cut(X.refr.ws)}:null};
    log.push('model: '+(out.model?out.model.v+(out.model.fixed?' (read as '+out.model.read+')':'')+' '+(out.model.known||'not known'):'none')+' · serial: '+(out.serial?out.serial.v+(out.serial.fixed?' (read as '+out.serial.read+')':'')+' by '+out.serial.how+(out.serial.by?', date code of '+out.serial.by+' (a brand from the '+({plate:'plate’s brand word',model:'model',job:'job’s card'}[out.serial.from])+')':''):'none')+' · '+out.ms+' ms');
    return out}
  finally{rest()}}
/* ---------------- (v199) a screenshot's lines, for the call card. Not a nameplate: the whole picture is read once, as print on a screen
   is (no box, no straightening, no plate clean-up, no second readings). Each line of print comes back with where it sits, split in two
   where a wide gap shows two columns side by side. Nothing is kept: the picture's canvases are emptied before this returns, and the
   app lets the reader go right after. Never a lesson, never a photo */
async function lines(file,o){o=o||{};const sig=o.signal,t0=performance.now();let src=null,cv=null;
  try{src=await load(file);const w0=src.width,h0=src.height,k=Math.max(1,Math.min(2,1400/Math.max(w0,h0)));// a small picture made larger, so its print is tall enough to read
    cv=document.createElement('canvas');cv.width=Math.round(w0*k);cv.height=Math.round(h0*k);const x=cv.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(src,0,0,cv.width,cv.height);
    src.width=src.height=0;src=null;
    {const im=x.getImageData(0,0,cv.width,cv.height),d=im.data,G=new Uint8Array(256);for(let i=0;i<256;i++)G[i]=Math.round(255*Math.pow(i/255,P.shotGamma));// pale gray labels made dark: white stays white
      for(let i=0;i<d.length;i+=4){const g=G[(d[i]*77+d[i+1]*150+d[i+2]*29)>>8];d[i]=d[i+1]=d[i+2]=g}x.putImageData(im,0,0)}
    const run=async()=>{const w=await worker();await w.setParameters({tessedit_pageseg_mode:'3',tessedit_char_whitelist:''});
      return (await w.recognize(P.pgm?pgm(cv):cv,{},{text:false,blocks:true,hocr:false,tsv:false})).data};
    if(sig&&sig.aborted)throw {code:'cancelled'};
    const data=!sig?await run():await new Promise((res,rej)=>{const ab=()=>{stop();rej({code:'cancelled'})};sig.addEventListener('abort',ab,{once:true});
      run().then(v=>{sig.removeEventListener('abort',ab);res(v)},e=>{sig.removeEventListener('abort',ab);rej(e)})});
    const out=[];
    ((data&&data.blocks)||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>{
      const ws=(l.words||[]).map(w=>({t:String(w.text||'').trim(),c:w.confidence||0,b:w.bbox||{}})).filter(w=>w.t).sort((a,b)=>a.b.x0-b.b.x0);if(!ws.length)return;
      const hs=ws.map(w=>w.b.y1-w.b.y0).sort((a,b)=>a-b),h=Math.max(4,hs[hs.length>>1]);let seg=[];
      const flush=()=>{if(!seg.length)return;const q={t:seg.map(w=>w.t).join(' '),x0:Math.min(...seg.map(w=>w.b.x0))/k,y0:Math.min(...seg.map(w=>w.b.y0))/k,x1:Math.max(...seg.map(w=>w.b.x1))/k,y1:Math.max(...seg.map(w=>w.b.y1))/k,c:Math.round(seg.reduce((a,w)=>a+w.c,0)/seg.length),ws:seg.map(w=>[w.b.x0/k,w.b.x1/k,w.t])};out.push(q);seg=[]};
      ws.forEach((w,i)=>{if(i&&w.b.x0-ws[i-1].b.x1>Math.max(1.8*h,24*k))flush();seg.push(w)});flush()})));
    return {lines:out,w:w0,h:h0,ms:Math.round(performance.now()-t0)}}
  finally{if(src)src.width=src.height=0;if(cv)cv.width=cv.height=0}}
/* a model exactly as it stands (typed by the tech, say): what the app knows of it, with no look-alike swap */
function know(q){q=an(q);return K&&okModel(q)?(kExact(q)||kPattern(q)||kPrefix(q)):null}
function setup(k){K=k||null;API.ready=!!K}
const API={P,setup,load,read,lines,stop,know,plateType,WR,LOOK2,ready:false,hook:f=>{HOOK=f||null},_:{view,draw,clean,toks,fields,judge,fixBy,ocr,goodness,slopes,fanFit,swaps,sugModel,sugSerial}};
window.RCLabel=API;
})();
