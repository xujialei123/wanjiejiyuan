// The same three-dimensional grips feed the mesh and the weapon light.
// Keep a small window of actual wrist transforms. Re-solving a dozen
// unblended poses per actor misses changes in reach, depth and offhand IK.
const {cos,sin,PI,min,max,hypot}=Math
export function recordSwing(cache,r,p){
 if(!p.cast||!p.hp||p.stun||p.dash||r.mage||p.job==='tech'||p.route==='trapper'){
  cache.swing=null
  return
 }
 const {id,t}=p.cast
 let q=cache.swing
 if(!q||q.id!==id||q.combo!==p.combo||q.clip!==r.clip||t<q.t||t-q.t>5){
  q=cache.swing={id,t,combo:p.combo,clip:r.clip,points:[]}
 }
 q.t=t
 const list=q.points,previous=list.at(-1)
 if(previous&&previous.t===t)list.pop()
 // Near-identical replays, high refresh rates and hit stop can all
 // advance the game clock more slowly than the display.
 const last=list.at(-1)
 if(last&&Math.floor(t*5)===Math.floor(last.t*5)&&list.length>1)list.pop()
 list.push({t,a:r.a,b:r.offAngle,main:r.arm[2],other:r.other[2]})
 while(list.length>22||list.length>2&&list[1].t<t-4.1)list.shift()
 r.swing=list.slice()
}
export function socket(r,distance,other=false){
 const [x,y,z]=other?r.other[2]:r.stock||r.arm[2],a=other?r.offAngle:r.a
 const c=cos(r.yaw),s=sin(r.yaw),dx=cos(a)*c,dy=sin(a)
 return {x:x*c-z*s+distance*dx,y:y+distance*dy,dx,dy}
}
// Interpolate angle and grip independently. The point of the weapon
// travels on an arc through a turn, never on a chord through the wrist.
export function sweepPath(r,other,window,steps){
 const list=r.swing
 if(!list||list.length<2)return []
 const end=list.at(-1).t,start=max(list[0].t,end-window)
 const cs=cos(r.yaw),sn=sin(r.yaw),hand=other?'other':'main',angle=other?'b':'a'
 const length=hypot(r.tip[0]-r.arm[2][0],r.tip[1]-r.arm[2][1])
 const points=[]
 let index=1
 for(let i=0;i<=steps;i++){
  const u=i/steps,t=i===steps?end:start+u*(end-start)
  while(index<list.length-1&&list[index].t<t)index++
  const prev=list[index-1],next=list[index]
  const f=(t-prev.t)/(next.t-prev.t)
  const from=prev[hand],to=next[hand]
  const x=(from[0]+(to[0]-from[0])*f)*cs-(from[2]+(to[2]-from[2])*f)*sn
  const y=from[1]+(to[1]-from[1])*f
  const diff=next[angle]-prev[angle]
  const a=prev[angle]+(diff-2*PI*Math.round(diff/(2*PI)))*f
  points.push({x,y,X:x+length*cos(a)*cs,Y:y+length*sin(a),fade:sin(PI*u*.91)*min(1,(end-start)*.68)})
 }
 return points
}
