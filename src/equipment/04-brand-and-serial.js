/* ---------------- The customer's system: what's there, picked in one sheet (the button above the drawing). The brand, each unit's
   model, serial and year off its label (typed, or read from a photo), what it is, how it sits, its size and the return; the drawing follows
   every pick. Ducts are never added for you: the steppers add supply runs and returns one at a time. A house can have several systems: each
   keeps its own drawing, labels and readings, and the tabs switch between them ---------------- */
const YEAR_NOW=new Date().getFullYear();
const BRANDS=[['lennox','Lennox'],['carrier','Carrier'],['trane','Trane'],['amstd','American Standard'],['goodman','Goodman'],['amana','Amana'],['rheem','Rheem'],['ruud','Ruud'],['bryant','Bryant'],['payne','Payne'],['york','York'],['daikin','Daikin'],['heil','Heil'],['tempstar','Tempstar'],['other','Other']];
/* brands that share serial and model formats */
const BFAM={carrier:'carrier',bryant:'carrier',payne:'carrier',trane:'trane',amstd:'trane',goodman:'goodman',amana:'goodman',daikin:'goodman',rheem:'rheem',ruud:'rheem',lennox:'lennox',york:'york',heil:'icp',tempstar:'icp'};
function famOf(k){if(BFAM[k])return BFAM[k];if(k!=='other')return '';const x=String(S.uBrandX||'').toLowerCase();return /day ?(&|and)? ?night/.test(x)?'carrier':/coleman|luxaire/.test(x)?'york':/comfortmaker|arcoaire|keeprite/.test(x)?'icp':/ducane|armstrong|aire ?ease|concord/.test(x)?'lennox':''}
const BRAND_SHOW=['lennox','carrier','trane','goodman','amana','ruud'],brandsShown=()=>BRANDS.filter(b=>BRAND_SHOW.includes(b[0]));
function brandName(k){if(!k)return '';if(k==='other')return String(S.uBrandX||'').replace(/[<>]/g,'').trim().slice(0,24);const b=BRANDS.find(x=>x[0]===k);return b?b[1]:''}
const brandFor=w=>w==='O'&&S.uBrandO?S.uBrandO:w==='C'&&S.uBrandC?S.uBrandC:S.uBrand;// (v187) C: the evaporator coil's card, its own brand, else the inside unit's
/* a brand as printed on a label: one of ours, or Other with its name */
function matchBrand(t){const s=String(t||'').toLowerCase().replace(/[^a-z& ]/g,' ').replace(/\s+/g,' ').trim();if(!s)return null;
  const L=[['american standard','amstd'],['lennox','lennox'],['carrier','carrier'],['trane','trane'],['goodman','goodman'],['amana','amana'],['rheem','rheem'],['ruud','ruud'],['bryant','bryant'],['payne','payne'],['york','york'],['daikin','daikin'],['heil','heil'],['tempstar','tempstar']];
  for(const [n,k] of L)if(s.includes(n))return {k};return {k:'other',x:String(t).replace(/[<>]/g,'').trim().slice(0,24)}}
const tonTxt=t=>({1.5:'1½',2.5:'2½',3.5:'3½'}[t]||String(t));
const widTxt=w=>({14.5:'14½"',17.5:'17½"',21:'21"',24.5:'24½"'}[w]||w+'"');
const ageTxt=y=>{const a=YEAR_NOW-y;return a<=0?'new this year':a===1?'about a year old':'about '+a+' years old'};
const REFN={410:'R-410A',454:'R-454B',32:'R-32',22:'R-22',407:'R-407C'};
function refrKey(t){const s=String(t||'').toUpperCase();return /454/.test(s)?'454':/410/.test(s)?'410':/407/.test(s)?'407':/R-?32\b/.test(s)?'32':/R-?22\b/.test(s)?'22':''}
function parseYear(v){const d=String(v||'').replace(/\D/g,''),n=parseInt(d,10);if(!Number.isFinite(n))return 0;if(n>=1950&&n<=YEAR_NOW)return n;if(d.length<=2&&n<=60)return YEAR_NOW-n;return 0}
/* the year a unit was made, from its serial. Lennox: plant, then the year (digits 3–4). Trane / American Standard: the year first (two digits
   since 2010, one digit 2002–2009). Carrier / Bryant / Payne: week then year. Goodman / Amana / Daikin: year then month. Rheem / Ruud: a letter,
   then week and year. York and the Heil / Tempstar family aren't read */
function serialDate(b,sr){const s=String(sr||'').toUpperCase().replace(/[^A-Z0-9]/g,''),f=famOf(b),yy=n=>n<=(YEAR_NOW%100)+1?2000+n:1900+n,wk=n=>n>=1&&n<=53,mo=n=>n>=1&&n<=12;let m;
  if(s.length<6||!f)return null;
  if(f==='lennox'){m=s.match(/^\d{2}(\d{2})[A-HJ-M]/);return m?{y:yy(+m[1])}:null}
  if(f==='trane'){if(s.length>=10&&(m=s.match(/^(\d{2})(\d{2})\d/))&&+m[1]>=10&&2000+(+m[1])<=YEAR_NOW&&wk(+m[2]))return {y:2000+(+m[1])};if(s.length===9&&(m=s.match(/^([2-9])(\d{2})\d/))&&wk(+m[2]))return {y:2000+(+m[1])};return null}
  if(f==='carrier'){m=s.match(/^(\d{2})(\d{2})[A-Z]\d/);return m&&wk(+m[1])?{y:yy(+m[2])}:null}
  if(f==='goodman'){m=s.match(/^(\d{2})(\d{2})\d{4}/);return m&&mo(+m[2])?{y:yy(+m[1])}:null}
  if(f==='rheem'){m=s.match(/^[A-Z](\d{2})(\d{2})\d/);return m&&wk(+m[1])?{y:yy(+m[2])}:null}
  return null}
