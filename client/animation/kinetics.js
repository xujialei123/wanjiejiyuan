import {skills} from '../../config/game.js'
import {armature} from './arms.js'
import {recordSwing} from './weaponlight.js'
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
 // Hair roots turn with the skull. Tips carry the direction change,
 // footfalls, landings and deceleration beyond the peak of body movement.
 const turnRate=dt>0?bounded((rig.yaw-(cache.hairAngle??rig.yaw))/dt,.82):0
 cache.hairAngle=rig.yaw
 const flick=cache.flick=spring(cache.flick,turnRate*7.9+rig.twist*4.6,dt,.106,.32)
 const follow=cache.flutter=spring(cache.flutter,
  (rig.flow-rig.sweep)*5.93+stride*sin(cycle+.14)*.49-move*.26+land*1.48,dt,.128,.32)
 rig.hairTurn=bounded(flick.x,4.84)
 rig.drift=bounded(follow.x,2.15)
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
 r.hairTurn=bounded((r.hairTurn||0)+pull.x*.49,5)
 r.hemYaw=bounded((r.hemYaw||0)+pull.x*.03,.5)
 r.yaw=yaw
}
// Different weights and lengths shift where each role carries its balance.
// q[0..2] drive pelvis, breathing ribcage and contact recoil respectively.
const weight={
 blade:[1,.92,1],mage:[.8,1.08,.54],soul:[.76,1.17,.63],
 tech:[1.14,.86,1.26],shade:[1.24,.7,.85],saint:[.91,1.06,1.18]
}
export function articulate(cache,r,p,dt){
 const [mass,breath,kick]=weight[p.job]||[.95,1,1]
 const phase=r.phase*2*PI,n=r.clock*.042
 const step=(p.citizen?p.speed:cache.stride)||0,rest=r.stance
 const active=p.cast&&p.hp&&!p.stun
 let reflected=0
 if(active)for(const hit of skills[p.cast.id]?.frames||[]){
  const age=p.cast.t-hit
  if(age>=-2&&age<10)reflected=max(reflected,age<0?1+age*.5:(1-age*.1)**2)
 }
 r.flashLight=reflected*(p.cast?.ultimate?1:.68)
 const foot=sin(phase-.54)*step,exhale=sin(n)*rest*breath
 const pitch=bounded(r.pitch,.9)
 const open=bounded(r.v[9]*.031,.33),load=bounded(r.v[0]*.013,.16)
 const turn=cache.arc=spring(cache.arc,open+foot*.12,dt,.3,.63)
 const belt=cache.belt=spring(cache.belt,.38*open+.12*foot+load*.34-.026*exhale,dt,.16,.53)
 const twist=bounded(turn.x,.44)
 r.hipYaw=bounded(belt.x,.29)
 r.chestYaw=bounded(-.64*open-.38*twist+.02*exhale,.41)
 r.hipTilt=bounded((r.feet[0][1]-r.feet[1][1])*.0036+.03*foot+r.sway[2]*.019,.155)
 r.spineZ=bounded(-r.sway[2]*.38+.96*foot+twist*2,2.1)
 r.legRoll=bounded(-.9*foot+1.6*load,1.55)
 const target=bounded(.32*r.twist+twist*.31+r.drag*.008+.053*foot,.38)
 const hem=cache.hem=spring(cache.hem,target,dt,.075,.29)
 r.hemYaw=bounded(hem.x,.37)
 const eyesFirst=cache.headLead=spring(cache.headLead,step*.062+.035*rest,dt,.18,.53)
 r.twist=bounded(r.twist-.17*twist+.021*exhale+.031*foot+eyesFirst.x,.204)
 // The eyes level out ahead of the chest while the free wrist and cape
 // continue moving after the contact. No IK endpoint is moved here.
 const catchUp=cache.level=spring(cache.level,pitch,dt,.23,.47)
 r.gaze+=bounded((pitch-catchUp.x)*.18-.07*pitch+.016*exhale,.084)
 r.sleeve=bounded(mass*(foot*.87+sin(n-.47)*rest*.48)+r.hemYaw*3,1.98)
 const sway=cache.hand=spring(cache.hand,active?kick*(r.drag*.011+load*.2):.072*foot+.048*exhale,dt,.14,.42)
 r.wrist=bounded(sway.x,.23)
 // Pose the neck toward the viewer while the shoulders retain their
 // three-quarter silhouette. This is fixed in skeleton space during drag.
 if(p.preview){
  const angle={blade:.34,mage:.23,soul:.24,tech:.31,shade:.29,saint:.29}[p.job]||0
  const ease=(r.stance||0)*(1-(p.lens||0))
  r.twist+=angle*ease
  r.gaze-=.035*ease
 }
 const shield=cache.guardLift=spring(cache.guardLift,p.brace||p.block||p.cast?.id==='aegis'?1:0,dt,.26,.57)
 r.guardLift=max(0,min(1,shield.x))
 armature(cache,r,p,dt)
 // A second grip is guided by its forearm. Keep the point trailing when
 // moving and let the offhand cut across the first blade in a twin strike.
 const twin=p.route==='twin',knife=p.job==='shade'&&p.route!=='trapper'
 if(twin||knife){
  const [,b,h]=r.other
  const fore=Math.atan2(h[1]-b[1],h[0]-b[0])
  const lowReady=p.inTown?(twin?.86:.33):(twin?-.86:-.48)
  const angle=p.brace?-1.42:active?fore-.36:lowReady+.3*foot-.43*step+r.wrist+.09*exhale
  const prior=cache.second?.x??angle
  const unwrapped=angle+2*PI*Math.round((prior-angle)/(2*PI))
  const aux=cache.second=spring(cache.second,unwrapped,dt,active?.45:.22,.64)
  r.offAngle=aux.x
 }else r.offAngle=r.a+1.9
 recordSwing(cache,r,p)
}
