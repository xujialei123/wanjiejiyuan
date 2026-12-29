import {clearRay,same} from '../config/atlas.js'
// Root motion can stop short of a live foe. Measure along the cast axis so
// diagonal field movement and the side-scrolling lane use the same rule.
function projected(p,m,skill,ax,az){
 if(!m.hp||!same(p,m)||Math.abs(m.h-p.h)>=(skill.height||101))return Infinity
 const x=m.x-p.x,z=m.z-p.z
 if(Math.abs(x*az-z*ax)>skill.depth+(p.zone==null?0:12))return Infinity
 const d=x*ax+z*az
 if(d< -4||d>skill.advance+58||!clearRay(p,m))return Infinity
 return d
}
export function approach(game,p,skill){
 const ax=p.zone==null?p.face:p.ax,az=p.zone==null?0:p.az
 let advance=skill.advance
 for(const m of game.contacts||game.mobs){
  const d=projected(p,m,skill,ax,az)
  if(d===Infinity||game.wild&&!game.attackable(p,m))continue
  advance=Math.min(advance,Math.max(0,d-(m.kind==='gate'?46:31)))
 }
 return advance
}
// Only pivot after a successful crossing. Corners, walls, a vanished target
// and an empty lane do not cause an involuntary about-face.
export function crossed(game,p,skill){
 const ax=p.zone==null?-p.face:-p.ax,az=p.zone==null?0:-p.az
 for(const m of game.contacts||game.mobs){
  const d=projected(p,m,skill,ax,az)
  if(d>5&&d<skill.advance&&(!game.wild||game.attackable(p,m)))return true
 }
 return false
}
export function behind(p,m){
 if(m.zone!=null&&m.facingX!=null){
  const dx=p.x-m.x,dz=p.z-m.z
  return dx*m.facingX+dz*m.facingZ< -Math.max(5,.25*Math.hypot(dx,dz))
 }
 return (p.x-m.x)*m.face< -5
}
