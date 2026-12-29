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
 if(p.dash||p.dodge>34&&!p.cast)return p.job==='blade'?'dash':'blink'
 if(p.cast){
  if(p.cast.id==='stab')return 'thrust'
  if(p.cast.id==='slash')return p.cast.air?'aerial':['cut','reverse','thrust'][p.combo]
  return p.cast.id
 }
 return p.h?'jump':p.walk?'run':'idle'
}
export function pose(p,clock){
 const mage=p.job==='mage',idle=mage?focus:guard
 const phase=(p.travel||0)/148,cycle=phase*PI*2,run=sin(cycle),breathe=sin(clock*.052)
 let v=[...idle],clip=clipName(p),time=0
 if(clips[clip]){
  time=clip==='fall'?p.down||0:clip==='hurt'?13-p.stun:clip==='blink'||clip==='dash'?52-p.dodge:p.cast.t
  v=sample(clips[clip],time)
 }else if(clip==='run'){
  v=[0,6+4*sin(2*cycle),mage?18:28,-25+19*run,31+8*run,147-17*run,11-36*run,19+8*run,0,-5+6*run]
 }else if(clip==='jump'){
  const t=min(1,max(0,(14-p.vy)/27))
  v=[2,2,24-20*t,-29+52*t,29,-200+177*t,36-48*t,-15+49*t,0,3]
 }else{
  v[1]+=breathe*1.8;v[2]+=breathe*1.5;v[3]+=breathe*2;v[5]+=sin(clock*.052-.65)*4
  if(p.land){v[1]+=p.land*1.6;v[2]+=p.land*1.3}
 }
 let feet=[[-21-v[8],-10,0],[22+v[8],-10,0]]
 if(clip==='run')feet=[stride(phase),stride(phase+.5)]
 if(p.h>0&&p.hp){
  const u=min(1,p.h/40),t=max(-1,min(1,p.vy/13))
  feet=[blend(feet[0],[-35,-40-16*t,44],u),blend(feet[1],[31,-44-12*t,5],u)]
 }
 if(clip==='fall')feet=[[-49,-10,0],[21,-10,0]]
 return {v,feet,clip,time,clock,phase,flow:p.dash?1.38:p.h||p.walk?1:p.cast ? .65 : .08}
}
export function skeleton(p,raw){
 const {v,feet}=raw,[x,dy,lean,wx,wy,angle,ox,oy,,turn]=v
 const mage=p.job==='mage',pitch=lean*rad
 const hip=[x,-87+dy-(mage?3:0)],neck=add(hip,49*sin(pitch),-49*cos(pitch))
 const shoulder=add(neck,-6+turn,8),far=add(neck,7-turn*.4,7)
 const leg=(foot,i)=>solve(add(hip,i*6,1),foot,mage?42:40,40,-1)
 const arm=solve(shoulder,add(shoulder,wx,wy),27,29,1)
 const other=solve(far,add(far,ox,oy),26,28,1)
 const a=angle*rad,length=mage?61:p.route==='heavy'?112.52:p.route==='twin'?71.78:97
 const tip=add(arm[2],cos(a)*length,sin(a)*length)
 return {...raw,hip,neck,arm,other,front:leg(feet[0],-1),back:leg(feet[1],1),a,tip,pitch,mage}
}
// Blend only transitions. Active frames stay on the simulation clock.
export function animate(p,clock,cache){
 const next=pose(p,clock)
 if(cache.last&&cache.last.clip!==next.clip){
  cache.from=cache.last;cache.at=clock
  cache.duration=p.cast?2:p.stun?1:p.dash?2:4.5
 }
 if(cache.from){
  const t=min(1,max(0,(clock-cache.at+1)/cache.duration))
  const src=cache.from
  next.v=blend(src.v,next.v,t)
  next.feet=src.feet.map((f,i)=>blend(f,next.feet[i],t))
  next.flow=src.flow+(next.flow-src.flow)*t
  if(t===1)cache.from=null
 }
 cache.last=next
 return skeleton(p,next)
}
