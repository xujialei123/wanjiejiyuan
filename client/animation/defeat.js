// Defeat poses are presentation only. The server has already removed the
// monster; the client keeps its last painted layer for under a second.
const {sin,min,max,PI}=Math
export const defeatSpan=boss=>boss?1000:720
// u in [0,1]. Returns offsets in the monster's facing space.
export function defeatPose(family,u,drop=0){
 u=min(1,max(0,u))
 const fall=min(1,u/.55),ease=1-(1-fall)**3,land=u>.55?sin(min(1,(u-.55)/.2)*PI):0
 const alpha=u<.5?1:max(0,1-(u-.5)/.5)
 const pose={x:-26*ease,y:drop*(1-fall*fall),rot:0,sx:1,sy:1,alpha,flash:max(0,1-u*5)}
 if(family==='float'){
  pose.y+=-10*sin(PI*min(1,u*1.6));pose.rot=-u*2.4;pose.sx=pose.sy=1+.12*sin(PI*min(1,u*2))-.7*u*u
 }else if(family==='wing'){
  pose.y+=48*fall*fall;pose.rot=.5*ease;pose.sy=1-.2*fall
 }else if(family==='biped'){
  pose.rot=-1.38*fall*fall+.08*land;pose.y-=24*fall*fall
 }else if(family==='crawler'){
  pose.sx=1+.18*ease;pose.sy=1-.62*ease;pose.y-=4*land
 }else{
  pose.rot=-.22*ease;pose.sx=1+.1*ease;pose.sy=1-.5*ease;pose.y-=6*land
 }
 return pose
}
// Find monsters that were painted moments ago and are no longer alive.
// A change of room, or a monster leaving view in the open field, is not a kill.
export function collectFallen(tracks,mobs,time,scene,visible){
 const alive=new Set()
 for(const m of mobs)if(m.hp>0)alive.add('mob:'+m.id)
 const out=[]
 for(const [id,c] of tracks){
  if(!c.mob||alive.has(id))continue
  if(c.scene!==scene||time<c.seen){c.mob=null;continue}
  if(c.died==null){
   if(time-c.seen>400||!visible(c.mob)){c.mob=null;continue}
   c.died=time
  }
  if(time-c.died>=defeatSpan(c.mob.kind==='gate')){c.mob=null;c.died=null;continue}
  out.push(c)
 }
 return out
}
