/* Isometric projection: x to the right (along the airflow when horizontal), y into the attic (away), z up. */
const ISO={sc:1,ox:0,oy:0,zl:0,rt:null};
const P=(x,y,z)=>{const r=ISO.rt;if(r){const dx=x-r.x,dy=y-r.y;x=r.x+dx*r.c-dy*r.s;y=r.y+dx*r.s+dy*r.c}return [((x-y)*0.866)*ISO.sc+ISO.ox,((x+y)*0.5-z-ISO.zl)*ISO.sc+ISO.oy]};// ISO.zl: everything drawn while it's set goes up that far (the unit on its stand); ISO.rt: turned about an upright axis first (r.x,r.y; cos r.c, sin r.s)
const rtPt=(r,p)=>{if(!r)return p;const dx=p[0]-r.x,dy=p[1]-r.y;return [r.x+dx*r.c-dy*r.s,r.y+dx*r.s+dy*r.c,p[2]]};// a point in a turned frame, where it really is
const poly=(pts,fill,extra='')=>`<path d="M${pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${fill}" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" ${extra}/>`;
