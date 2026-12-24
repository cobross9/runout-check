/* bounds of an svg string from its absolute M/L points, skipping flex groups (which carry their bounds in data-bb) */
const BBRE=/[ML](-?[\d.]+) (-?[\d.]+)/g;
/* the box round a piece of drawing, remembered per string: a piece drawn the same way (the cached tubes, most of the equipment between two
   edits) is scanned once */
const _bbC=new Map(),BB_CHARS=1.5e6;let _bbChars=0;
function scanBB(str,bb=[Infinity,Infinity,-Infinity,-Infinity]){let c=_bbC.get(str);
  if(c)_bbC.delete(str);else{c=scanBBRaw(str);_bbChars+=str.length;while(_bbC.size&&(_bbC.size>=96||_bbChars>BB_CHARS)){const k=_bbC.keys().next().value;_bbChars-=k.length;_bbC.delete(k)}}_bbC.set(str,c);
  if(c[0]<bb[0])bb[0]=c[0];if(c[1]<bb[1])bb[1]=c[1];if(c[2]>bb[2])bb[2]=c[2];if(c[3]>bb[3])bb[3]=c[3];return bb}
function scanBBRaw(str){const bb=[Infinity,Infinity,-Infinity,-Infinity];let i=0;
  const take=(x,y)=>{if(x<bb[0])bb[0]=x;if(y<bb[1])bb[1]=y;if(x>bb[2])bb[2]=x;if(y>bb[3])bb[3]=y};
  while(true){const j=str.indexOf('<g data-bb="',i),seg=j<0?(i?str.slice(i):str):str.slice(i,j);BBRE.lastIndex=0;let m;while((m=BBRE.exec(seg)))take(+m[1],+m[2]);
    if(j<0)break;const q=str.indexOf('"',j+12),v=str.slice(j+12,q).split(' ').map(Number);take(v[0],v[1]);take(v[2],v[3]);const e=str.indexOf('</g>',q);i=e<0?str.length:e+4}
  return bb}
