import {curves} from './curves.js'
// Time comes from distance for steps and the visual clock for breathing.
// Source coordinates are centimetres and degrees, converted in tools/retarget.py.
const {min,max,sin,PI}=Math
function read(track,f){
 const t=(f-Math.floor(f))*track.length,i=Math.floor(t),u=t-i
 const n=track.length,a=track[i],b=track[(i+1)%n],p=track[(i+n-1)%n],q=track[(i+2)%n]
 // Monotone Hermite interpolation respects the extrema at knee and
 // wrist reversals. Wrapped neighbours also remove the seam at toe-off.
 return a.map((v,k)=>{
  const left=v-p[k],s=b[k]-v,right=q[k]-b[k]
  const m0=left*s<=0?0:2*s*left/(left+s)
  const m1=s*right<=0?0:2*s*right/(s+right)
  return v+u*(m0+u*(3*s-2*m0-m1+u*(m0+m1-2*s)))
 })
}
const mix=(a,b,f)=>a+(b-a)*f
export function gait(p,clip,phase,clock,v,feet){
 if(p.citizen||p.block||p.h||p.dash||p.stun||!p.hp)return
 const magic=p.job==='mage'||p.job==='soul',gun=p.job==='tech',rogue=p.job==='shade'
 if(clip==='idle'){
  const track=p.inTown?curves.relax:magic?curves.magic:curves.guarded
  const f=clock/(p.inTown?213:144)
  const q=read(track,f),base=track[0]
  const move=i=>q[i]-base[i],shift=sin(f*PI*1.04)
  v[0]+=shift*1.5+move(0)*.46
  v[1]-=move(1)*.86
  v[2]+=move(2)*.79-shift*1.5
  v[3]+=move(3)*.84;v[4]+=move(4)
  v[6]+=move(5);v[7]+=move(6)
  v[9]+=shift*3+move(7)
  return [move(8)+shift*.8,move(9)*.01,-shift*1.8]
 }
 if(clip!=='run')return
 const walk=p.stroll,track=walk?curves.walk:p.inTown||magic?curves.jog:curves.run
 const jog=track===curves.jog
 // R foot contact begins at the front of the stride. Preserve planted
 // horizontal displacement; ease into imported ankle lift during swing.
 const contact=walk?.56:.38
 function time(f){
  const u=f-Math.floor(f),start=walk?.5:jog?.54:.58,end=walk?1:jog?.725:.77
  return u<contact?mix(start,end,u/contact):mix(end,start+1,(u-contact)/(1-contact))
 }
 const q=read(track,time(phase))
 for(const [i,foot] of feet.entries()){
  const f=(phase+i*.5)%1
  if(f<=contact)continue
  const h=i?read(track,time(phase+.5)):q
  const weight=sin(PI*(f-contact)/(1-contact))
  foot[0]=mix(foot[0],h[11]*(walk?.84:.68),.41*weight)
  foot[1]=mix(foot[1],-max(10,h[10]),weight*(jog?.47:.69))
  foot[2]=mix(foot[2],min(100,h[12])*.75,weight*(jog?.59:.72))
 }
 v[1]=mix(v[1],(walk?93:94)-q[1],jog?.39:.64)
 v[2]=mix(v[2],q[2]-(walk?4:magic?7:gun?12:rogue?-5:5),.64)
 const weapon=gun?.085:rogue?.28:magic?.33:walk?.87:.65
 v[3]=mix(v[3],q[3]+(walk?0:-15),weapon)
 v[4]=mix(v[4],q[4]+(walk?0:8),weapon)
 if(!gun){
  v[6]=mix(v[6],q[5]+(walk?1:17),.79)
  v[7]=mix(v[7],q[6]-(walk?0:10),.74)
  v[5]+=q[3]*(magic?.19:.4)
 }
 v[9]=mix(v[9],q[7],.89)
 if(!walk){
  const t=phase*2*PI,step=sin(t-.86),swing=sin(t-.53),lift=sin(2*t+.09)
  const carry=gun||p.route==='trapper',guard=p.job==='saint'
  const angle=carry?18:guard?17:rogue?31:magic?13.8:22.1
  // A runner loads the supporting thigh as the opposite shoulder opens.
  // A loaded firearm stays against the chest, a staff trails the wrist.
  v[0]=v[0]*.71+.98*step
  v[1]=mix(v[1],8.17+(carry?2.76:guard?3.21:3.75)*lift,.47)
  v[2]=mix(v[2],angle+1.24*step-1.07*lift,magic?.58:.71)
  if(carry){
   v[4]=mix(v[4],22.3+3.2*lift, .41)
   v[5]=mix(v[5],8.81+4.5*sin(t-.94),.64)
  }else{
   v[3]=mix(v[3],(magic?-13:guard?-18:rogue?-29:-17)+(guard?13:rogue?15:23)*step,.39)
   v[4]=mix(v[4],(magic?36:guard?32:rogue?23:32)+12*swing-3.3*lift,.53)
   v[5]+=(rogue?4:magic?5.5:guard?6:7.2)*sin(t-1.8)
   v[6]=mix(v[6],(magic?21:guard?33:24)-(guard?14:24)*step,.47)
   v[7]=mix(v[7],(guard?17:magic?24:14)+(guard?5:13)*step-3*lift,.52)
  }
  v[9]=mix(v[9],9.43*step,.32)
 }
 return [q[8]*.46,(q[9]-track[0][9])*.012,q[0]*.85]
}
// Keep the pressure point still in the screen projection during stance.
// A free foot lifts heel-first, then recovers toes up for the next plant.
// The gameplay capsule, speed and strike judgement never use these values.
export function plant(p,r,yaw,side,stride){
 if(r.clip!=='run'||p.citizen||p.h||p.cast||!stride)return
 const walk=p.stroll,contact=walk?.56:.38
 const cs=Math.cos(yaw),sn=sin(yaw),c=Math.abs(cs)
 const straight=min(1,max(0,(c-.67)/.17))*stride*(p.zone!=null?1-min(1,Math.abs(p.az||0)*4):1)
 const reference=walk?.458:.44
 const roll=walk?11:14.6
 for(let i=0;i<2;i++){
  const f=r.feet[i],u=(r.phase+i*.5)%1
  const z=(i?-1:1)*8.49
  const w=u<contact?1:1-.91*sin(PI*(u-contact)/(1-contact))**2
  const correction=(f[0]*(1-c)+(sn*(z-.32*r.sway[2])-sin(reference)*z)*(side<0?-1:1))/max(.68,c)
  f[0]+=straight*w*max(-8,min(8,correction))
  const angle=roll*max(0,1-Math.abs(u-contact)/.095)**2
      -(walk?6.9:7.4)*max(0,1-min(u,1-u)/.09)**2
  const pressure=angle*stride
  f[2]+=pressure
  if(pressure>0){
   const a=pressure*PI/180
   // Pivot on the front pad. The heel leaves the floor before the toe.
   f[0]+=(1-Math.cos(a))*16.7+sin(a)*8.3
   f[1]-=sin(a)*16.7-(1-Math.cos(a))*8.3
  }else if(pressure<0){
   f[1]-=Math.abs(pressure)*.071
  }
  const dx=f[0]-r.v[0]+(i?-6:6),mage=p.job==='mage'||p.job==='soul'
  const limit=f[1]+102+(mage?2:0)-Math.sqrt(max(1,(mage?96.73:94.73)**2-dx*dx))
  r.v[1]=max(r.v[1],limit)
 }
}
