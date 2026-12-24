/* the common wye sizes, smallest first */
const WYES=[[8,6,6],[10,8,6],[10,8,8],[12,10,8],[12,10,10],[14,12,12]];
/* the smallest common wye whose legs each carry what their room wants and whose trunk carries both, at a normal flex friction rate
   (0.10" per 100 ft, the same yardstick as the run sheets); the bigger leg goes to the room that wants more */
function autoWye(need){const [nA,nB]=need;for(const [T,X,Y] of WYES){for(const [a,b] of [[X,Y],[Y,X]]){if(flexCap(a)>=0.9*nA&&flexCap(b)>=0.9*nB&&flexCap(T)>=0.9*(nA+nB))return [T,a,b]}}const l=WYES[WYES.length-1];return [l[0],l[1],l[2]]}
