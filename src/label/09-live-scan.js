/* ---- (v178) the live scanner. Scan opens the back camera inside the app, at the largest picture it offers, with a guide box sized for
   the model line and the serial line. Every 150 ms the picture inside the box is looked at, small: steady (little changed since the
   last look) and sharp (the edges of the print crisp against its own contrast). When it has been steady for three looks running and is
   sharp, that frame is read, only what is inside the box, by the same reader a photo goes through, with the job's brands as today.
   Then the next steady frame, and the next. A value counts as found only when two reads agree on it (letters and digits the same);
   what is found shows over the view. Both found, or Done, opens today's result screen with Use and Fix, built from the reads that
   agreed: their close-ups, their straightened picture, and the frame itself as the label's photo (kept on Use, as a photo is today).
   Nothing is filled in before Use. The camera stops the moment the view goes (Close, Done, both found, another screen, another
   system) and while the app is out of sight. Where it can't run (no camera, not allowed, not an https address), Scan takes a photo
   the way it did in v177, and the box screen says why in one line ---- */
const LV={gen:0,stream:null,track:null,tm:0,busy:false,ctl:null,n:0,prev:null,cand:null,found:{},last:null,keep:[],torch:false,canTorch:false,fail:0,no:'',look:null,reads:0};
const LVP={every:150,steadyN:3,motion:0.04,sharp:0.3,range:40,sampleW:640};
const LVWHY={https:'The live camera only runs on the app’s https address, so Scan took a photo instead.',none:'This browser can’t show a live camera, so Scan took a photo instead.',
  denied:'The camera isn’t allowed for this app, so Scan takes a photo instead.',nocam:'No camera was found, so Scan takes a photo instead.',busy:'The camera couldn’t start (another app may be using it), so Scan takes a photo instead.'};
const LVK=['model','serial','rla','lra','refr'];
/* why the live camera can't run here ('' when it can) */
function lvCan(){if(!window.isSecureContext)return 'https';if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return 'none';return LV.no||''}
function lvOpen(w,prac){if(!lblOn()||LB.mode||SHOW)return;
  Object.assign(JP,{q:0,tag:null,more:false,cmsg:''});Object.assign(LB,{mode:'live',pm:false,w:w||'',ask:true,practice:!!prac,t:'',more:false,same:'',file:null,src:null,rep:null,v:null,plan:null,fix:false,msg:'',step:'',box:null,back:document.activeElement});if(w)delete UPH[w];scanSay();
  Object.assign(LV,{said:'',cand:Object.fromEntries(LVK.concat('brand','nmodel','nserial').map(k=>[k,new Map()])),found:{},nf:{},mt:new Set(),wf:{},wp:{},last:null,keep:[],n:0,prev:null,busy:false,torch:false,canTorch:false,fail:0,look:null,reads:0,pk:[]});
  lblPaint();lvStart()}
async function lvStart(){const g=++LV.gen;let s=null;lvUi();
  try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:4096},height:{ideal:2160}}})}
  catch(e){if(g!==LV.gen||LB.mode!=='live')return;const n=e&&e.name,why=n==='NotAllowedError'||n==='SecurityError'||n==='PermissionDeniedError'?'denied':n==='NotFoundError'||n==='DevicesNotFoundError'||n==='OverconstrainedError'?'nocam':'busy';
    if(why!=='busy')LV.no=why;lvFallback(why);return}
  if(g!==LV.gen||LB.mode!=='live'){s.getTracks().forEach(t=>t.stop());return}
  LV.stream=s;LV.track=s.getVideoTracks()[0]||null;
  /* focus kept on what is in front of it; the light, where the device has one the browser can switch */
  try{const c=LV.track&&LV.track.getCapabilities?LV.track.getCapabilities():{};LV.canTorch=!!c.torch;if(Array.isArray(c.focusMode)&&c.focusMode.includes('continuous'))LV.track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{})}catch(e){}
  const vd=$('lblView').querySelector('video');if(vd){vd.srcObject=s;try{await vd.play()}catch(e){}}
  if(g!==LV.gen)return;clearInterval(LV.tm);LV.tm=setInterval(lvTick,LVP.every);lvUi()}
/* the camera off, now. all: the view is going, so the reads kept so far go too */
function lvStop(all){LV.gen++;clearInterval(LV.tm);LV.tm=0;const c=LV.ctl;LV.ctl=null;LV.busy=false;if(c)c.abort();
  const s=LV.stream;LV.stream=null;LV.track=null;LV.torch=false;if(s)s.getTracks().forEach(t=>{try{t.stop()}catch(e){}});
  const vd=$('lblView')&&$('lblView').querySelector('video');if(vd){try{vd.pause()}catch(e){}vd.srcObject=null}
  LV.prev=null;LV.n=0;if(all){LV.keep.concat(LV.last||[]).forEach(lvDrop);LV.keep=[];LV.last=null}}
const lvDrop=R=>{if(!R||R.gone)return;R.gone=true;lblFree(R.rep);if(R.F)R.F.width=R.F.height=0};
/* the camera couldn't be had: today's photo flow, with the reason. A browser that still counts the tap opens the camera at once */
function lvFallback(why){const w=LB.w;lblClose();scanSay({html:esc(LVWHY[why]),photo:w,why});
  const i=$('scanMsg').querySelector('input[data-scanin]');try{if(i&&navigator.userActivation&&navigator.userActivation.isActive)i.click()}catch(e){}}
/* the guide box, in the camera's own pixels (the picture fills the view and is cut at its edges, so the box is mapped through that) */
function lvRegion(vd){const bx=$('lblView').querySelector('[data-lvbox]');if(!bx||!vd.videoWidth)return null;const R=vd.getBoundingClientRect(),B=bx.getBoundingClientRect(),vw=vd.videoWidth,vh=vd.videoHeight,k=Math.max(R.width/vw,R.height/vh),ox=R.left+(R.width-vw*k)/2,oy=R.top+(R.height-vh*k)/2;
  const x0=Math.max(0,(B.left-ox)/k),y0=Math.max(0,(B.top-oy)/k),x1=Math.min(vw,(B.right-ox)/k),y1=Math.min(vh,(B.bottom-oy)/k);return x1-x0>=40&&y1-y0>=16?{x:x0,y:y0,w:x1-x0,h:y1-y0,vw,vh}:null}
/* one small look at the box: its contrast (range), how crisp its sharpest edges are against that contrast (sharp), and how much it
   changed since the last look (motion). Small and fixed in size, so it costs next to nothing beside a read */
function lvLook(vd,g){const sw=Math.max(32,Math.round(Math.min(LVP.sampleW,g.w))),sh=Math.max(12,Math.round(g.h*sw/g.w)),c=LV.sc||(LV.sc=document.createElement('canvas'));if(c.width!==sw||c.height!==sh){c.width=sw;c.height=sh}
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(vd,g.x,g.y,g.w,g.h,0,0,sw,sh);const d=x.getImageData(0,0,sw,sh).data,n=sw*sh,gy=new Uint8Array(n),H=new Uint32Array(256);
  for(let i=0,j=0;i<n;i++,j+=4){const v=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;gy[i]=v;H[v]++}
  let a=0,lo=0,hi=255;for(let v=0;v<256;v++){a+=H[v];if(a>=n*0.02){lo=v;break}}a=0;for(let v=255;v>=0;v--){a+=H[v];if(a>=n*0.02){hi=v;break}}const range=Math.max(1,hi-lo);
  const G=new Uint32Array(511);let m=0;for(let y=0;y<sh-1;y++){const o=y*sw;for(let xx=0;xx<sw-1;xx++){const i=o+xx;G[Math.abs(gy[i+1]-gy[i])+Math.abs(gy[i+sw]-gy[i])]++;m++}}
  a=0;let p=0;for(let v=510;v>=0;v--){a+=G[v];if(a>=m*0.005){p=v;break}}
  const B=Math.max(4,Math.round(sw/40)),bw=Math.max(1,Math.floor(sw/B)),bh=Math.max(1,Math.floor(sh/B)),bl=new Float32Array(bw*bh);
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let t=0;for(let y=by*B;y<(by+1)*B;y++){const o=y*sw;for(let xx=bx*B;xx<(bx+1)*B;xx++)t+=gy[o+xx]}bl[by*bw+bx]=t/(B*B)}
  const pv=LV.prev;let motion=1;if(pv&&pv.length===bl.length){let t=0;for(let i=0;i<bl.length;i++)t+=Math.abs(bl[i]-pv[i]);motion=t/bl.length/range}LV.prev=bl;
  return {range,sharp:p/range,motion}}
function lvTick(){if(LB.mode!=='live'||LB.pm||document.hidden)return;const vd=$('lblView').querySelector('video');if(!vd||!vd.videoWidth)return;const g=lvRegion(vd);if(!g)return;
  let L=null;try{L=lvLook(vd,g)}catch(e){return}LV.look=L;LV.n=L.motion<LVP.motion?LV.n+1:0;
  /* sharp: past the floor, and near the sharpest of the last two seconds (a camera still finding its focus waits for the peak). On
     the test photos a real, steady camera picture measured 0.26 to 1.25, and the same pictures blurred by one pixel 0.18 to 0.5: no one
     number tells them apart, so the floor stays low and the peak does the rest */
  const now=performance.now();LV.pk=(LV.pk||[]).filter(q=>now-q[0]<2000);LV.pk.push([now,L.sharp]);L.ok=L.sharp>=Math.max(LVP.sharp,0.8*Math.max(...LV.pk.map(q=>q[1])));
  const ok=LV.n>=LVP.steadyN&&L.ok&&L.range>=LVP.range;
  if(ok&&!LV.busy&&LV.fail<3)lvRead(vd,g);else lvUi()}
function lvBrands(){if(LB.practice)return [];return [...new Set((LB.w?[brandFor(LB.w)]:[]).concat(brandFor('I'),brandFor('O'),brandFor('C')).filter(Boolean))]}// the job's brands, the tapped card's first
/* that frame, read: the whole frame is taken (it becomes the label's photo if this read is used), and only the box is read */
async function lvRead(vd,g){LV.busy=true;const pm=!!LB.practice,gen=LV.gen,ctl=LV.ctl=new AbortController(),F=document.createElement('canvas');F.width=g.vw;F.height=g.vh;
  const box=[g.x/g.vw,g.y/g.vh,(g.x+g.w)/g.vw,(g.y+g.h)/g.vh];let rep=null;
  try{F.getContext('2d').drawImage(vd,0,0,g.vw,g.vh);lvUi();rep=await RCLabel.read(F,box,{signal:ctl.signal,brands:lvBrands(),words:'live'})}catch(e){if(gen===LV.gen&&!(e&&e.code==='cancelled'))LV.fail++}
  if(LV.ctl===ctl)LV.ctl=null;if(gen!==LV.gen||LB.mode!=='live'){lblFree(rep);F.width=F.height=0;return}
  LV.busy=false;if(rep&&pm!==!!LB.practice){lblFree(rep);rep=null}// (v191) read before the practice switch was tapped: it doesn't count
  if(!rep){F.width=F.height=0;lvUi();return}LV.fail=0;LV.reads++;
  /* (v187) the plate's words: a word counts when two frames saw it (or two readings of one frame) */
  if(rep.words)for(const [k,n] of Object.entries(rep.words.hits||{})){LV.wf[k]=(LV.wf[k]||0)+1;LV.wp[k]=Math.max(LV.wp[k]||0,n)}
  /* a value is found when a second read agrees with an earlier one; this read is then the one it is shown from */
  const R={rep,F,box,use:0},key=v=>String(v==null?'':v).toUpperCase().replace(/[^A-Z0-9]/g,'');
  /* (v193) a serial is never the same text as a model this scan read (found, a near-miss, or one read only once): it is not
     counted, and one already found as the serial is taken back */
  for(const f of [rep.model,rep.near&&rep.near.model]){const q=f?key(f.v):'';if(q)LV.mt.add(q)}
  for(const k of LVK){const f=rep[k],q=f?key(f.v):'';if(!q||LV.found[k])continue;if(k==='serial'&&LV.mt.has(q))continue;const n=(LV.cand[k].get(q)||0)+1;LV.cand[k].set(q,n);if(n>=2){LV.found[k]={R,f};R.use++}}
  /* (v192) a near-miss: kept the same way, two reads agreeing on it, and shown only when the value itself was never found */
  for(const k of ['serial']){const fs=LV.found[k],ns=LV.nf[k];if(fs&&LV.mt.has(key(fs.f.v))){delete LV.found[k];fs.R.use--}if(ns&&LV.mt.has(key(ns.f.v))){delete LV.nf[k];ns.R.use--}}
  for(const k of ['model','serial']){const f=rep.near&&rep.near[k],q=f?key(f.v):'';if(!q||LV.found[k]||LV.nf[k])continue;if(k==='serial'&&LV.mt.has(q))continue;const c=LV.cand['n'+k],n=(c.get(q)||0)+1;c.set(q,n);if(n>=2){LV.nf[k]={R,f};R.use++}}
  if(rep.brand){const n=(LV.cand.brand.get(rep.brand)||0)+1;LV.cand.brand.set(rep.brand,n);if(n>=2&&!LV.found.brand)LV.found.brand=rep.brand}
  if(R.use)LV.keep.push(R);if(LV.last&&!LV.last.use)lvDrop(LV.last);LV.last=R;// the last read is kept for its picture until a newer one, in case nothing agrees
  lvUi();if((LV.found.model||LV.nf.model)&&(LV.found.serial||LV.nf.serial))lvDone()}// (v192) a near-miss two reads agree on settles its line too: the result screen asks for it
/* Done, or both found: today's result screen, from the reads that agreed. Nothing agreed: the result screen says nothing was found,
   with New box on the last frame read (or the frame now, when nothing was read yet) */
function lvDone(){if(LB.mode!=='live'||LB.pm)return;const fd=LV.found,nf=LV.nf||{},main=LVK.map(k=>fd[k]).concat(nf.model,nf.serial).find(Boolean),base=main?main.R:LV.last,vd=$('lblView').querySelector('video');// (v195) not while the switch is on Photo: what was found waits for Scan
  let F=null,box=null;if(!base&&vd&&vd.videoWidth){const g=lvRegion(vd);F=document.createElement('canvas');F.width=vd.videoWidth;F.height=vd.videoHeight;try{F.getContext('2d').drawImage(vd,0,0,F.width,F.height)}catch(e){F.width=F.height=0;F=null}box=g?[g.x/g.vw,g.y/g.vh,(g.x+g.w)/g.vw,(g.y+g.h)/g.vh]:[0.05,0.05,0.95,0.95]}
  const keep=LV.keep.concat(LV.last&&!LV.last.use?[LV.last]:[]);LV.keep=[];LV.last=null;lvStop(true);
  if(!base&&!F){lblClose();return}
  const rep={model:null,serial:null,rla:null,lra:null,refr:null,view:base?base.rep.view:null,brand:fd.brand||'',turn:base?base.rep.turn:0,ms:0,log:[],words:{hits:Object.fromEntries(Object.keys(LV.wf||{}).map(k=>[k,Math.max(LV.wf[k],LV.wp[k]||0)])),n:LV.reads},near:{model:null,serial:null}};LVK.forEach(k=>{if(fd[k])rep[k]=fd[k].f});['model','serial'].forEach(k=>{if(!fd[k]&&nf[k])rep.near[k]=nf[k].f});
  /* what the result screen shows stays; the rest of those reads (their other close-ups, their other frames) goes */
  const used=new Set([rep.view].concat(LVK.map(k=>rep[k]&&rep[k].strip),['model','serial'].map(k=>rep.near[k]&&rep.near[k].strip)).filter(Boolean)),z=c=>{if(c&&c.getContext&&!used.has(c))c.width=c.height=0};
  keep.forEach(R=>{z(R.rep.view);LVK.forEach(k=>{if(R.rep[k])z(R.rep[k].strip)});if(R.rep.near)['model','serial'].forEach(k=>{if(R.rep.near[k])z(R.rep.near[k].strip)});if(R!==base&&R.F)R.F.width=R.F.height=0});
  LB.src=base?base.F:F;LB.box=base?base.box:box;LB.rep=rep;LB.fix=false;
  LB.ok={};LB.v={model:(lbF(rep,'model')||{}).v||'',serial:(lbF(rep,'serial')||{}).v||'',rla:rep.rla?String(rep.rla.v):'',lra:rep.lra?String(rep.lra.v):'',refr:rep.refr?rep.refr.v:'',nobrand:false};LB.mode='result';lblPaint();
  const src=LB.src;try{src.toBlob(b=>{if(b&&LB.src===src)LB.file=new File([b],'label.jpg',{type:'image/jpeg'})},'image/jpeg',0.92)}catch(e){}}// the frame, as the photo Use keeps for an outside unit
async function lvLight(){const t=LV.track;if(!t||!LV.canTorch)return;const on=!LV.torch;try{await t.applyConstraints({advanced:[{torch:on}]});LV.torch=on}catch(e){}lvUi()}
