/* ---- the screen: the photo with the box to drag; the reading, with Stop; what was read beside the cropped photo, with Use and Fix; and
   the kept photo, opened from the card ---- */
function lblFree(rep){const z=c=>{if(c&&c.getContext)c.width=c.height=0};if(rep){z(rep.view);['model','serial','rla','lra','refr'].forEach(k=>{if(rep[k])z(rep[k].strip)});if(rep.near)['model','serial'].forEach(k=>{if(rep.near[k])z(rep.near[k].strip)})}}
function lblClose(){lvStop(true);const c=LB.ctl;LB.ctl=null;if(c)c.abort();lblFree(LB.rep);if(LB.src)LB.src.width=LB.src.height=0;const v=$('lblView');v.hidden=true;v.innerHTML='';window.removeEventListener('resize',lblFit);document.documentElement.classList.remove('lbv-on');
  const b=LB.back;Object.assign(LB,{mode:'',w:'',ask:false,t:'',more:false,same:'',ok:{},src:null,file:null,rep:null,v:null,plan:null,fix:false,msg:'',step:'',back:null,drag:null,ph:null,arm:false,practice:false,pm:false});JP.tag=null;JP.q=0;if(b&&b.isConnected&&b.focus)try{b.focus({preventScroll:true})}catch(e){}}
/* (v176) ask: the photo came from the Scan button, not from a card's own button. w is then '' (no card was tapped), or the card that
   Scan the other unit asked for */
async function lblPick(file,w,ask,msg){w=w||'';if(!file||!lblOn()||LB.mode||(ask&&SHOW))return;Object.assign(LB,{mode:'load',w,ask:!!ask,practice:false,t:'',more:false,same:'',file,src:null,rep:null,v:null,plan:null,fix:false,msg:msg||'',step:'',box:[0.05,0.05,0.95,0.95],back:document.activeElement});if(w)delete UPH[w];scanSay();lblPaint();
  try{const c=await RCLabel.load(file);if(LB.mode!=='load'||LB.file!==file){c.width=c.height=0;return}LB.src=c;LB.mode='crop';lblPaint()}
  catch(e){if(LB.file!==file)return;lblClose();const m='That photo type can\'t be opened here. Try a JPEG, or a screenshot of it.';if(ask)scanSay({html:esc(m)});else{UPH[w]={err:1,msg:m};render()}}}
/* the photo fitted to the stage, and the box over it (kept as fractions of the photo, so a turned iPad keeps it) */
function lblFit(){const v=$('lblView'),st=v.querySelector('[data-lbstage]'),ft=v.querySelector('[data-lbfit]');if(!st||!ft||!LB.src)return;
  const k=Math.min(st.clientWidth/LB.src.width,st.clientHeight/LB.src.height),w=Math.max(40,Math.floor(LB.src.width*k)),h=Math.max(40,Math.floor(LB.src.height*k));ft.style.width=w+'px';ft.style.height=h+'px';
  const c=ft.querySelector('canvas'),d=Math.min(window.devicePixelRatio||1,2),cw=Math.round(w*d),ch=Math.round(h*d);if(c&&(c.width!==cw||c.height!==ch)){c.width=cw;c.height=ch;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(LB.src,0,0,cw,ch)}lblBox()}
function lblBox(){const b=LB.box,el=$('lblView').querySelector('[data-lbbox]');if(!el||!b)return;el.style.left=b[0]*100+'%';el.style.top=b[1]*100+'%';el.style.width=(b[2]-b[0])*100+'%';el.style.height=(b[3]-b[1])*100+'%'}
