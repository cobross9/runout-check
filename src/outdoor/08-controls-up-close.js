/* ---- the controls up close (v137). Tap the service panel and, once it has slid off, the drawing goes in close and straight on: the plate
   at an angle across the corner with the contactor and the run capacitor on it, the wiring, the shelf with the whip up through it, the
   cabinet round the opening. Drawn flat (an elevation; inches on the plate: u along it to the right, v up from the shelf), as real as the
   parts look: the contactor a single-pole definite-purpose one (its zinc mounting plate, its black body, L1, L2 the line side at the bottom
   and T1, T2 the load side at the top, each a tinned strap with a saddle clamp under a combination screw and two quick-connect tabs, the
   cover over the switched pole, the shunt down the right, the coil's two terminals one out each side); the capacitor's aluminum can, its
   label, its three terminals on top (HERM, C, FAN) with their spade tabs, its strap. What's marked shows. "How it works" (CDEMO) plays
   one cycle with a card telling it: the thermostat's 24 volts to the coil; beside the contactor, a cut-away of it from the side (the coil
   on its iron core, the armature, the actuator with the contact bridge, the fixed contacts, the springs), the coil pulling the bridge down
   onto the contacts (and the actuator in, out front); the power through to the compressor and the fan; the capacitor feeding each motor
   its push; then the call ends and it all lets go. What's wrong changes the story (ocStory): a burnt coil never pulls in,
   ants keep the contacts apart, pitted contacts arc and starve the motors (v142: the compressor runs hot and trips), burnt-open ones pull
   in and pass nothing, welded ones never let go, a chattering coil buzzes, a weak capacitor leaves the compressor humming until it trips. All CSS, each piece delayed from when the cycle started (less the time gone if it's drawn again
   while it plays); with reduced motion it's drawn running, still, with one card */
let OCTL=null,CDEMO=null;const OCTL_P=['ocon','ocap','ohs','owir'];
const octlOn=()=>!!OCTL&&VIEW==='out'&&buildSel==='out'&&OCTL_P.includes(buildSub)&&OCTL.u===(S.unitIx|0);
function octlOpen(i,wait){clearTimeout(octlOpen.t);const go=()=>{if(VIEW==='out'&&buildSel==='out'&&OCTL_P.includes(buildSub)&&(S.unitIx|0)===i){OCTL={u:i,t0:performance.now()};cdemoStop(true);renderOut()}};
  if(wait&&!matchMedia('(prefers-reduced-motion: reduce)').matches)octlOpen.t=setTimeout(go,wait);else go()}
function octlClose(){clearTimeout(octlOpen.t);OCTL=null;cdemoStop(true);if(VIEW==='out')renderOut()}
// a sign that goes somewhere (v139): out of the controls, to that part where it is in the unit
function octlGo(sub){clearTimeout(octlOpen.t);OCTL=null;cdemoStop(true);selectTarget('out',sub)}
// the cycle: its last frame held at the end; while the whole unit is the view (OCTL.whole), drawn again as it starts, trips and stops
function cdemoMk(hs){PIP.follow='';if(CDEMO){clearTimeout(CDEMO.tm);(CDEMO.wt||[]).forEach(clearTimeout)}const me={t0:performance.now(),sig:sdSig(),hs:hs==='with'||hs==='without'?hs:''},E=ocStory(me.hs).E,end=E.end;
  me.tm=setTimeout(()=>{if(CDEMO===me){me.done=true;if(octlOn())renderOut()}},(end+0.35)*1000);
  // (v160) and the whole unit as found: drawn again too as the compressor gets turning after a hard start, as it trips, as the breaker goes
  let cs=null;if(!me.hs){const r=ocStory('');if(!r.coil&&!r.open&&!r.ants&&!r.stuck){const c=ouCase();if(c.comp)cs=c}}
  me.wt=[E.close,E.run,E.trip,E.open,E.runoff,...(cs?[cs.goT,cs.tripT,cs.start==='short'?E.run+0.3:0]:[])].filter(t=>t>0&&isFinite(t)).map(t=>setTimeout(()=>{if(CDEMO===me&&OCTL&&OCTL.whole&&octlOn())renderOut()},t*1000+30));
  CDEMO=me;return me}
function cdemoPlay(hs){if(!octlOn())return;cdemoMk(hs);renderOut();hsSync()}
function cdemoStop(quiet){PIP.follow='';if(CDEMO){clearTimeout(CDEMO.tm);(CDEMO.wt||[]).forEach(clearTimeout)}CDEMO=null;if(OCTL)OCTL.whole=false;if(!quiet&&octlOn())renderOut();hsSync()}
