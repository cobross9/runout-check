/* a 2x4 run along y (the attic wood a strap nails to): its +x side and its top, in the same wood as the duct hangers' blocks */
function woodY(x0,y0,z0,Ls){const GR=bDrawSVG.grad,F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2),pp=a=>'M'+a.map(p=>F(P(...p))).join('L')+'Z',z1=z0+3.5;
  if(GR&&!GR.wood){GR.wood=1;const dkw=isDarkUI(),wg=(id,c)=>`<linearGradient id="${id}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".3" stop-color="${c}"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
    GR.defs.push(wg('wdTop',dkw?'#9c7f57':'#dcbc8c')+wg('wdSide',dkw?'#7f6545':'#c09763')+wg('wdGrain',dkw?'#5c4630':'#9a7447'))}
  return `<path d="${pp([[x0+1.5,y0,z0],[x0+1.5,y0,z1],[x0+1.5,y0+Ls,z1],[x0+1.5,y0+Ls,z0]])}" fill="url(#wdSide)"/><path d="${pp([[x0,y0,z1],[x0+1.5,y0,z1],[x0+1.5,y0+Ls,z1],[x0,y0+Ls,z1]])}" fill="url(#wdTop)"/>`}
/* galvanized hanger strap (plumber's tape) slung under a box and nailed up to attic wood: a leg up its front and one up its back, from its bottom (zb) to the
   wood at zA. back: the far leg and the wood, drawn before the box; front: the near leg, after it */
function hangStrap(xs,y0,y1,zb,zA){const w=0.75,F=p=>p[0].toFixed(2)+' '+p[1].toFixed(2),leg=y=>{const a=P(xs-w,y,zb),b=P(xs+w,y,zb),c=P(xs+w,y,zA),d=P(xs-w,y,zA);
    let h='';if(bDrawSVG.detail&&!bDrawSVG.lite)for(let z=zb+1;z<zA-0.4;z+=1.5){const q=P(xs,y,z);h+=`<circle cx="${q[0].toFixed(2)}" cy="${q[1].toFixed(2)}" r="${(0.2*ISO.sc).toFixed(2)}" fill="#000" fill-opacity=".45"/>`}
    return `<path d="M${F(a)}L${F(b)}L${F(c)}L${F(d)}Z" fill="var(--m-galv-f)" stroke="#000" stroke-opacity=".45" stroke-width="${(0.12*ISO.sc).toFixed(2)}"/>`+h};
  return {back:leg(y0-0.06)+woodY(xs-0.75,y0-2.5,zA,y1-y0+5),front:leg(y1+0.06)}}
/* a flat plane on the deck (attic floor / ceiling) */
function isoPlane(x0,y0,z,L,D,fill,op,extra=''){const a=P(x0,y0,z),b=P(x0+L,y0,z),c=P(x0+L,y0+D,z),d=P(x0,y0+D,z);return `<path d="M${[a,b,c,d].map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${fill}" fill-opacity="${op}" stroke="currentColor" stroke-opacity=".35" stroke-width="1" ${extra}/>`}
