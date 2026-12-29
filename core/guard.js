// F is edge-triggered. A normal guard consumes the stance on the first
// frontal hit. Floors, rear attacks and unblockable hazards bypass it.
export const duration=28,windowFrames=8,guardDelay=68
export function brace(p){
 if(p.guardCD||p.h||p.vy||p.dash||p.stun||p.block||p.cast?.ultimate)return false
 if(p.cast){
  if(!p.cast.hit||p.mp<6)return false
  p.mp-=6;p.cast=null
 }
 p.buffer=null;p.walk=false;p.brace=duration;p.guardCD=guardDelay
 return true
}
export function intercept(g,p,attacker,damage){
 if(!p.brace||p.h||p.stun)return damage
 const dx=attacker.x-p.x,dz=attacker.z-p.z
 const forward=p.zone!=null?dx*p.ax+dz*p.az:dx*p.face
 if(forward<0||p.zone!=null&&forward<Math.hypot(dx,dz)*.34)return damage
 const perfect=p.brace>duration-windowFrames
 p.brace=0
 if(!perfect){
  const reduced=Math.ceil(damage*.3)
  g.emit('守势',p,damage-reduced,p.id)
  return reduced
 }
 p.safe=14;p.riposte=72;p.reversal=72;p.mark=attacker.x
 p.star=Math.min(100,p.star+25);p.mp=Math.min(100,p.mp+15)
 p.guardCD=32;p.parryCount=(p.parryCount||0)+1
 if(p.route==='guard')p.ward=Math.min(160,p.ward+30)
 g.emit('盾反',p,0,p.id)
 return 0
}
