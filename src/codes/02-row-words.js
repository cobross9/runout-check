/* ---- the words of a row, from the copy on this iPad ---- */
async function fcDoc(id){if(FC.docs[id])return FC.docs[id];const ks=Object.keys(FC.docs);if(ks.length>=2){const k=ks[0];FC.docs[k].then(d=>{try{d.destroy()}catch(e){}}).catch(()=>{});delete FC.docs[k]}
  FC.docs[id]=(async()=>{const lib=await pdfLib();return lib.getDocument({data:new Uint8Array(await lmBytes(id))}).promise})();FC.docs[id].catch(()=>{delete FC.docs[id]});return FC.docs[id]}
// a page's pieces as [text, x0, y0, x1, y1] (fractions of the page): the PDF's own text, or the words read off a scanned page here
async function fcPieces(id,p){const k=id+':'+p;if(FC.items[k])return FC.items[k];
  const pg=(await lmPages(id)).find(x=>x.p===p);let out;
  if(pg&&pg.ocr&&Array.isArray(pg.words))out=pg.words.map(w=>[fcNorm(pg.s.slice(w[4],w[5])),w[0],w[1],w[2],w[3]]);
  else{const lib=await pdfLib(),doc=await fcDoc(id),page=await doc.getPage(p),vp=page.getViewport({scale:1}),tc=await page.getTextContent(),U=lib.Util;
    // each piece's box from the way its text runs (the same rule the tables were checked with): along the baseline for its width, from .24
    // of its size below the baseline to .88 above; d is its direction (0 left to right, 1 up the page, 2 down it, 3 upside down)
    out=tc.items.filter(it=>typeof it.str==='string').map(it=>{const tx=U.transform(vp.transform,it.transform),fh=Math.hypot(tx[2],tx[3]),w=it.width;
      const bs=Math.hypot(tx[0],tx[1])||1,dx=tx[0]/bs,dy=tx[1]/bs,ux=fh?tx[2]/fh:0,uy=fh?tx[3]/fh:-1,d=Math.abs(dx)>=Math.abs(dy)?(dx>=0?0:3):(dy<0?1:2);
      if(d===0)return [fcNorm(it.str),tx[4]/vp.width,(tx[5]-fh*.88)/vp.height,(tx[4]+w)/vp.width,(tx[5]+fh*.24)/vp.height,0];
      const cs=[[0,-.24],[0,.88],[w,-.24],[w,.88]].map(([s,u])=>[tx[4]+dx*s+ux*u*fh,tx[5]+dy*s+uy*u*fh]),xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]);
      return [fcNorm(it.str),Math.min(...xs)/vp.width,Math.min(...ys)/vp.height,Math.max(...xs)/vp.width,Math.max(...ys)/vp.height,d]});page.cleanup()}
  const ks=Object.keys(FC.items);if(ks.length>40)delete FC.items[ks[0]];FC.items[k]=out;return out}
// the pieces whose middle is inside a box, in reading order: lines top to bottom, left to right on a line (the line breaks kept)
// (text printed sideways is read the way it runs: its lines turned to run left to right first)
const fcDir=sel=>{const n=[0,0,0,0];sel.forEach(a=>n[a[5]|0]+=String(a[0]).length);return n.indexOf(Math.max(...n))};
const fcTurn=(a,d)=>d===1?[a[0],-a[4],a[1],-a[2],a[3]]:d===2?[a[0],a[2],-a[3],a[4],-a[1]]:d===3?[a[0],-a[3],-a[4],-a[1],-a[2]]:a;
function fcText(ps,b,pad=.0015){if(!b)return '';const [x0,y0,x1,y1]=[b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad];
  let sel=ps.filter(a=>String(a[0]).trim()&&(a[1]+a[3])/2>=x0&&(a[1]+a[3])/2<=x1&&(a[2]+a[4])/2>=y0&&(a[2]+a[4])/2<=y1);const dd=fcDir(sel);
  sel=sel.map(a=>fcTurn(a,dd)).sort((a,b2)=>((a[2]+a[4])/2-(b2[2]+b2[4])/2)||a[1]-b2[1]);
  const lines=[];sel.forEach(a=>{const mid=(a[2]+a[4])/2,h=Math.max(a[4]-a[2],.004),L=lines[lines.length-1];if(L&&Math.abs(L.mid-mid)<h*.5)L.it.push(a);else lines.push({mid,it:[a]})});
  return lines.map(L=>L.it.sort((a,b2)=>a[1]-b2[1]).map(a=>String(a[0]).trim()).join(' ')).join('\n')}
// a row's words from the copy here: each column's header and cell, and whether they are the words that were checked
async function fcWords(e){if(FC.words[e.key])return FC.words[e.key];if(!e.lm)return null;
  let res;
  if(e.a)res={cells:(e.a.cells||[]).map(c=>({h:c.h||'',r:c.r||'',t:c.t||''})),same:true};
  else{const ps=await fcPieces(e.lm.id,e.p),hps=e.t.hp?await fcPieces(e.lm.id,e.t.hp):ps,roles=(e.t.cols||[]).map(c=>c.r);
    const cells=(e.r.cells||[]).map((b,ci)=>({h:fcText(hps,fcBox((e.t.cols[ci]||{}).h)),r:roles[ci]||'',t:fcText(ps,fcBox(b))}));
    const codeCol=roles.indexOf('code'),all=cells.map(c=>c.t);if(codeCol<0)all.unshift(e.code);
    res={cells:cells.filter((c,ci)=>ci!==codeCol),same:fcHash(all.join(' '))===e.r.h,scan:!!e.t.o}}
  FC.words[e.key]=res;return res}
// the one-line preview: the first words after the code (a cell that starts with its own code, "Code 41 - Blower Motor Fault", shows from
// "Blower"); the full words underneath stay as printed
function fcNoCode(s,e){const t=String(s||'');let x=t;
  if(e){const ks=[e.code,...(e.al||[])].filter(Boolean).map(k=>String(k).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length);
    if(ks.length)x=x.replace(new RegExp('^\\s*(?:(?:code|alert|error|fault)\\s*)?(?:'+ks.join('|')+')(?![A-Za-z0-9])','i'),'')}
  return x.replace(/^[\s\-\u2013\u2014:\u00b7\u2022=]+/,'')||t}
const fcFirst=(w,e)=>{const c=w&&w.cells.find(c=>c.t&&c.r!=='severity'&&c.r!=='code');return c?fcNoCode(fcLine(c.t),e):''};
const fcSev=w=>{const c=w&&w.cells.find(c=>c.r==='severity'&&c.t);return c?fcLine(c.t):''};

