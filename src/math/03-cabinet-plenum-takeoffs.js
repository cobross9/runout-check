/* Dimensions in inches. Cabinet width follows tonnage: 14.5" to 2 ton, 17.5" to 3.5, 21" to 4, 24.5" for 5; a gas furnace's input can make it wider
   (70–80k about 17.5", 90–100k 21", 110k and up 24.5"). */
function cabW(){if(S.bCabW>0)return S.bCabW;const t=S.tons||3,w=t<=2?14.5:t<=3.5?17.5:t<=4?21:24.5,g=S.bHeat==='gas'&&S.gIn>0?S.gIn/1000:0;return Math.max(w,!g?0:g<=60?14.5:g<=80?17.5:g<=100?21:24.5)}// a furnace's cabinet grows with its input too
const DEPTH=20; // duct-connection depth of the cabinet opening, and the plenum depth
/* stock supply plenums, by the brand of coil they're built to sit flush on: [part #, width, depth, length, insulation, knuckle].
   The width goes with the cabinet letter (A 14½", B 17½", C 21", D 24½") about the same across the industry; the depth and length
   differ brand to brand because the coils do. Ruud: the insulated supply air plenums Century A/C Supply stocks (the part numbers are theirs). */
const PLENUMS={ruud:[
  ['220270',13,20,36,'R6'],['220271',16.5,20,36,'R6'],['220271.48',16.5,20,48,'R6'],['220272',20,20,36,'R6'],['220272.48',20,20,48,'R6'],['220273',23.5,20,36,'R6'],['220273.48',23.5,20,48,'R6'],
  ['220275',13,17,36,'R8',1],['220264',18,17,36,'R8',1],['220265',21.5,17,36,'R8',1],['220265.48',21.5,17,48,'R8',1],['220266',25,17,36,'R8',1],['220266.48',25,17,48,'R8',1],
  ['220181',16,21,36,'R6'],['220182',24,21,36,'R6'],['220182.48',24,21,48,'R6'],['220187',30,21,36,'R6'],['220188',36,21,36,'R6'],['220189',42,21,36,'R6'],
  ['220181.R8K',16,21,36,'R8',1],['220182.R8K',24,21,36,'R8',1],['220187.R8K',30,21,36,'R8',1],['220188.R8K',36,21,36,'R8',1],['220189.R8K',42,21,36,'R8',1]]};
const cabLetter=w=>w<=15.5?'A':w<=19.25?'B':w<=22.75?'C':w<=26.5?'D':'';
const inch=v=>{const w=Math.floor(v),f=v-w;return f>0.4&&f<0.6?(w?w+'½':'½'):String(Math.round(v*100)/100)};
/* the plenum this system gets. Its width and depth are what make it fit flush on the coil; the length is just how far it runs, so it's left as set.
   By default it's matched to the cabinet letter from the stock sizes (Ruud's; other brands run close): R8 knuckle in an attic, where code wants R-8 on
   supply ducts (IECC R403.3.1), R6 elsewhere. A stock size picked by hand sticks while the cabinet letter stays the same; a depth set by hand is custom.
   piece = the stock piece to grab (the 48" one when the plenum runs past 36") */
const PLEN_REF='ruud';
function plenFit(){const l=PLENUMS[PLEN_REF],ltr=cabLetter(cabW()),L=S.bPlenL,same=(a,b)=>a[1]===b[1]&&a[2]===b[2]&&a[4]===b[4]&&!!a[5]===!!b[5],
    piece=p=>l.find(x=>same(x,p)&&x[3]===(L>36?48:36))||l.find(x=>same(x,p)&&x[3]===36)||p;
  if(S.bPlenStock==='custom')return {w:cabW(),d:S.bPlenH,l:L,mode:'custom'};
  const own=S.bPlenStock?l.find(x=>x[0]===S.bPlenStock&&cabLetter(x[1])===ltr):null;
  if(own)return {w:own[1],d:own[2],l:L,p:own,piece:piece(own),mode:'stock'};
  const att=S.bLoc==='attic',fam=l.filter(x=>cabLetter(x[1])===ltr&&(att?x[4]==='R8'&&x[2]===17:x[4]==='R6'&&x[2]===20)),p=fam[0];
  return p?{w:p[1],d:p[2],l:L,p,piece:piece(p),mode:'auto',att}:{w:cabW(),d:S.bPlenH,l:L,mode:'custom'}}
/* how tall the plenum stands when the system lies on its side: the stock width (the cabinet's width is vertical then), or the height set by hand */
const plenZ=()=>{const f=plenFit();return f.mode==='custom'?S.bPlenH:f.w};
const fitTxt=f=>`${inch(f.w)} × ${f.d} × ${f.l}"${f.p?' '+f.p[4]+(f.p[5]?' knuckle':''):''}`;
function takeoffs(){const t=[];const add=(face,n,sz)=>{for(let i=0;i<n;i++){const id='r'+t.length;t.push({face,size:(S.bSize&&S.bSize[id])||sz,pos:(i+1)/(n+1),id})}};add('top',S.bTopN,S.bTopS);add('near',S.bNearN,S.bNearS);add('far',S.bFarN,S.bFarS);add('end',S.bEndN,S.bEndS);return t}
function runCount(){return takeoffs().length}
