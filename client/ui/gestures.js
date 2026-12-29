// Suppress the browser's double-tap gesture without turning off accessible
// text selection in form fields or pinch-to-zoom on the scrollable menus.
export function guardGestures(){
 const editable=e=>e.target.closest?.('input,textarea,[contenteditable=true]')
 let previous=null
 document.addEventListener('dblclick',e=>{if(!editable(e))e.preventDefault()},{capture:true})
 document.addEventListener('touchstart',e=>{
  if(e.touches.length>1)previous=null
 },{passive:true,capture:true})
 document.addEventListener('touchend',e=>{
  if(e.touches.length||e.changedTouches.length!==1||editable(e)){previous=null;return}
  const {clientX:x,clientY:y}=e.changedTouches[0],time=performance.now()
  const double=previous&&time-previous.time<340&&Math.hypot(previous.x-x,previous.y-y)<42
  previous={x,y,time}
  // Gameplay actions use pointerdown/up. The compatibility click is redundant.
  if(e.target.closest?.('#stick,[data-move],#field')||double&&!e.target.closest?.('button,a,label')){
   if(e.cancelable)e.preventDefault()
  }
 },{passive:false,capture:true})
 document.addEventListener('gesturestart',e=>{
  if(document.querySelector('[data-scene=fight]'))e.preventDefault()
 },{passive:false})
}
