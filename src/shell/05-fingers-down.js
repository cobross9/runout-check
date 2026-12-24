/* a render that waits for a tap in progress to finish, so the button under the finger isn't swapped out before its click lands */
/* fingers on the screen, by id (two fingers lifting out of order, or one let go outside the window, can't leave the app thinking a finger
   is still down); a deferred render waits for the last one to lift, and no more than a moment and a half either way */
const _ptrs=new Set();let _ptr=0;const ptrSync=()=>{_ptr=_ptrs.size?1:0};
document.addEventListener('pointerdown',e=>{_ptrs.add(e.pointerId);ptrSync()},true);
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{_ptrs.delete(e.pointerId);ptrSync()},true);
window.addEventListener('blur',()=>{_ptrs.clear();ptrSync()});document.addEventListener('visibilitychange',()=>{if(document.hidden){_ptrs.clear();ptrSync()}});
// the drag gate can never stick: once no pointer is down anywhere (or the page loses them), it opens, and a save held back is made
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,()=>{if(!_ptrs.size&&AppCore&&AppCore.isDragging&&!pdragLive())AppCore.isDragging=false});
window.addEventListener('blur',()=>{if(AppCore)AppCore.isDragging=false});document.addEventListener('visibilitychange',()=>{if(document.hidden&&AppCore)AppCore.isDragging=false});
function pdragLive(){return typeof pdrag!=='undefined'&&!!pdrag.card}
function later(fn){const t0=performance.now(),go=()=>{if(_ptr&&performance.now()-t0<1500){setTimeout(go,50);return}fn()};setTimeout(go,0)}
