import {skills} from '../../config/game.js'
import {clips,sample,guard,focus} from './clips.js'
const {cos,sin,PI,hypot,atan2,min,max,sqrt}=Math
export const rad=PI/180
export const add=([x,y],a,b)=>[x+a,y+b]
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function solve(start,target,a,b,side){
 const x=target[0]-start[0],y=target[1]-start[1],theta=atan2(y,x)
 const d=max(Math.abs(a-b)+.02,min(hypot(x,y),a+b-.02))
 const u=(d*d+a*a-b*b)/(2*d),v=side*sqrt(max(0,a*a-u*u))
 return [start,add(start,u*cos(theta)-v*sin(theta),u*sin(theta)+v*cos(theta)),add(start,d*cos(theta),d*sin(theta))]
}
function stride(phase){
 const t=phase%1
 if(t<.38)return [28-148*t,-10,0]
 const u=(t-.38)/.62
 return [-28+56*u*u*(3-2*u)-21*sin(u*PI*2),-10-44*sin(PI*u)**1.4,55*sin(u*PI*1.35)]
}
export function clipName(p){
 if(!p.hp)return 'fall'
 if(p.stun)return 'hurt'
 if(p.dash||p.dodge>34&&!p.cast)return ['blade','shade','tech','saint'].includes(p.job)?'dash':'blink'
 if(p.cast){
  const id=p.cast.id
  if(p.cast.ultimate&&p.job==='tech')return 'volley'
  if(id==='judgment')return 'verdict'
  if(id==='eagle')return 'weave'
  if(id==='fox'||id==='pack')return 'invoke'
  if(id==='execute')return 'detonate'
  if(id==='shot'&&p.combo===2)return 'brace'
  if(id==='hammer'&&p.combo===1)return 'scythe'
  if(id==='fang'&&p.combo===1)return 'rend'
  if((id==='sigil'||id==='spark')&&p.combo===1)return 'sweep'
  if(p.cast.id==='stab')return 'thrust'
  if(p.cast.id==='slash')return p.cast.air?'aerial':['cut','reverse','thrust'][p.combo]
  return skills[p.cast.id]?.clip||p.cast.id
 }
 return p.h?'jump':p.walk?'run':'idle'
}
export function pose(p,clock){
 const mage=p.job==='mage'||p.job==='soul',idle=p.job==='tech'?[0,6,9,25,24,7,48,20,9,3]:
  p.job==='shade'?[0,12,23,-25,40,141,42,19,13,-4]:p.job==='saint'?[0,5,4,8,41,-48,42,16,6,-3]:mage?focus:guard
 const phase=(p.travel||0)/148,cycle=phase*PI*2,run=sin(cycle),breathe=sin(clock*.052)
 let v=[...idle],clip=clipName(p),time=0
 if(clips[clip]){
  time=clip==='fall'?p.down||0:clip==='hurt'?13-p.stun:clip==='blink'||clip==='dash'?52-p.dodge:p.cast.t
  v=sample(clips[clip],time)
  if(p.cast&&skills[p.cast.id]?.charge&&p.cast.t===skills[p.cast.id].hold){
   const u=(p.cast.charge||0)/skills[p.cast.id].charge
   v[0]-=5*u;v[1]+=6*u+sin(clock*.35);v[2]-=5*u;v[5]+=sin(clock*.72)*u*3
  }
  if(p.cast&&skills[p.cast.id]&&p.hp&&!p.stun){
   const spec=skills[p.cast.id],t=p.cast.t
   const impact=spec.frames.reduce((n,f)=>max(n,t>f&&t<f+8?sin(PI*(t-f)/8):0),0)
   v[1]+=impact*3;v[2]+=impact*(p.job==='tech'?-6:4)
   v[7]+=sin(t*.38)*3;v[9]+=sin(t*.27)*2
  }
 }else if(clip==='run'){
  const swing=sin(cycle-.45)
  v=[2*run,7+4*sin(2*cycle),mage?16+3*run:29+4*run,-30+18*swing,28+9*run,
   mage?119-24*swing:154-16*swing,12-38*swing,15+12*run,0,-5+8*swing]
 }else if(clip==='jump'){
  const t=min(1,max(0,(14-p.vy)/27))
  v=[2,2,24-20*t,-29+52*t,29,-200+177*t,36-48*t,-15+49*t,0,3]
 }else{
  v[1]+=breathe*1.8;v[2]+=breathe*1.5;v[3]+=breathe*2;v[5]+=sin(clock*.052-.65)*4
  if(p.land){v[1]+=p.land*1.6;v[2]+=p.land*1.3}
 }
 if(p.job==='tech'&&(clip==='run'||clip==='jump')){v[3]=16;v[4]=27;v[5]=12+run*5;v[6]=47;v[7]=30}
 if(p.block&&!p.cast){v[1]+=9;v[2]+=12;v[6]=52;v[7]=4}
 if(p.job==='shade'&&clip==='run')v[2]+=15
 if(p.job==='saint'&&clip==='run')v[5]=155+14*run
 let feet=[[-21-v[8],-10,0],[22+v[8],-10,0]]
 if(clip==='run')feet=[stride(phase),stride(phase+.5)]
 if(p.cast&&!p.h&&p.hp){
  // Plant the leading foot on contact. Lift the trailing heel as the hips
  // pass it, then draw the rear leg in during recovery.
  const load=Math.min(1,Math.max(0,-v[0]/12)),drive=Math.min(1,Math.max(0,v[0]/15))
  feet[0]=[-21-v[8]+14*drive,-10-5*drive,drive*27]
  feet[1]=[22+v[8]+8*drive,-10-9*load,-17*load]
 }
 if(p.walk&&p.cast&&!p.h&&!p.stun){
  const u=min(.85,max(.12,1-Math.abs(v[0])/19))
  feet=feet.map((f,i)=>blend(f,stride(phase+.5*i),u))
 }
 if(clip==='dash'){feet=[[-50,-24,48],[43,-12,-12]]}
 if(p.h>0&&p.hp){
  const u=min(1,p.h/40),t=max(-1,min(1,p.vy/13))
  feet=[blend(feet[0],[-35,-40-16*t,44],u),blend(feet[1],[31,-44-12*t,5],u)]
  if(clip==='plunge')feet=[[-46,-32,42],[34,-16,-11]]
  if(clip==='aerial')feet=[[-49,-47,58],[27,-61,18]]
 }
 if(clip==='fall')feet=[[-49,-10,0],[21,-10,0]]
 return {v,feet,clip,time,clock,phase,flow:p.dash?1.38:p.h||p.walk?1:p.cast ? .65 : .08}
}
export function skeleton(p,raw){
 const {v,feet}=raw,[x,dy,lean,wx,wy,angle,ox,oy,,turn]=v
 const mage=p.job==='mage'||p.job==='soul',pitch=lean*rad
 const hip=[x,-87+dy-(mage?3:0)],neck=add(hip,49*sin(pitch),-49*cos(pitch))
 const shoulder=add(neck,-6+turn,8),far=add(neck,7-turn*.4,7)
 const leg=(foot,i)=>solve(add(hip,i*6,1),foot,mage?42:40,40,-1)
 const arm=solve(shoulder,add(shoulder,wx,wy),27,29,1)
 const both=!mage&&p.route!=='twin'&&(['crush','plunge'].includes(raw.clip)||raw.clip==='eclipse'&&raw.time>32&&raw.time<46)
 const other=solve(far,both?add(arm[2],-12*cos(angle*rad),-12*sin(angle*rad)):add(far,ox,oy),26,28,1)
 const a=angle*rad,length=p.job==='tech'?108:p.job==='shade'?57:p.job==='saint'?79:mage?61:p.route==='heavy'?112.52:p.route==='twin'?71.78:97
 const tip=add(arm[2],cos(a)*length,sin(a)*length)
 return {...raw,job:p.job,hip,neck,arm,other,front:leg(feet[0],-1),back:leg(feet[1],1),a,tip,pitch,mage}
}
// Blend only transitions. Active frames stay on the simulation clock.
export function animate(p,clock,cache){
 const next=pose(p,clock)
 if(cache.last&&(cache.last.clip!==next.clip||p.cast&&next.time<cache.last.time)){
  cache.from=cache.last;cache.at=clock
  cache.duration=p.cast?min(4,(skills[p.cast.id]?.frames[0]??6)*.57):p.stun?1:p.dash?2:6
 }
 if(cache.from){
  const t=min(1,max(0,(clock-cache.at+1)/cache.duration))
  const src=cache.from
  const start=src.v.slice()
  // Keep the shortest wrist arc on state changes, preserving authored turns.
  start[5]+=360*Math.round((next.v[5]-start[5])/360)
  next.v=blend(start,next.v,t*t*(3-2*t))
  next.feet=src.feet.map((f,i)=>blend(f,next.feet[i],t))
  next.flow=src.flow+(next.flow-src.flow)*t
  if(t===1)cache.from=null
 }
 const dt=min(3,max(0,clock-(cache.time??clock-1)))
 cache.time=clock
 cache.wind=(cache.wind??next.flow)+(next.flow-(cache.wind??next.flow))*(1-.76**dt)
 next.flow=cache.wind
 cache.last=next
 const rig=skeleton(p,next)
 const look=rig.pitch*.22-.05+sin(clock*.064)*.022
 cache.gaze=(cache.gaze??look)+(look-(cache.gaze??look))*(1-.63**dt)
 rig.gaze=cache.gaze
 return rig
}
