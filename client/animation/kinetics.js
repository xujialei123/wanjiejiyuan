const {abs,min,max,sin,PI}=Math
const bounded=(x,k)=>max(-k,min(k,x))
// Damped secondary motion in simulation ticks, integrated in half-tick
// steps. No weapon, planted foot or gameplay hit point is filtered here.
export function spring(node,target,dt,k,damping){
 if(!node)return {x:target,v:0}
 for(let left=min(dt,3);left>.0001;left-=.5){
  const step=min(left,.5)
  node.v+=((target-node.x)*k-node.v*damping)*step
  node.x+=node.v*step
 }
 return node
}
export function inertia(cache,rig,p,dt){
 const rise=rig.neck[1]
 const lift=dt>0?bounded((rise-(cache.rise??rise))/dt,7):0
 cache.rise=rise
 const cycle=rig.phase*2*PI
 const stride=cache.stride||0
 const land=sin(PI*min(1,(p.land||0)/9))
 const move=stride*sin(cycle*2-.5)
 const head=cache.nod=spring(cache.nod,bounded(lift*.012+.022*move-.06*land,.11),dt,.23,.55)
 rig.gaze+=bounded(head.x,.09)
 const hair=cache.lock=spring(cache.lock,bounded(-lift*1.6-1.6*move+4.4*land,9),dt,.102,.31)
 rig.toss=bounded(hair.x,10)
 const guard=rig.clip==='brace'?1:0
 const load=rig.stance*(p.inTown?1.84:1)+guard*2.85
 const open=cache.open=spring(cache.open,load+stride*1.53+abs(rig.v[9])*.23,dt,.18,.5)
 rig.flare=bounded(open.x,4.2)
}
// While dragging the turntable a small acceleration of the hems conveys the
// change in direction. Rotation is applied to the entire model in one pass.
export function turntable(cache,r,yaw,ms){
 const d=bounded(yaw-(cache.angle??yaw),.32)
 cache.angle=yaw
 const dt=min(3,ms*.06)
 const pull=cache.pull=spring(cache.pull,bounded(d/max(.2,dt)*23,7),dt,.19,.58)
 r.drag+=bounded(pull.x,7)
 r.toss+=.21*abs(pull.x)
 r.yaw=yaw
}
