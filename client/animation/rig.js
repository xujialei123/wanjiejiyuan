import {inertia,articulate} from './kinetics.js'
import {balance,settle} from './balance.js'
import {gait,plant} from './gait.js'
import {locomotion,momentum} from './motion.js'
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
 return [-28.24+56.24*u*u*(3-2*u)-14.6*sin(u*PI*2),-10-38*sin(PI*u)**1.65,46*sin(u*PI*1.45)*sin(PI*u)**.6]
}
function stroll(phase){
 const t=phase%1
 if(t<.56)return [25.2-90*t,-10,0]
 const u=(t-.56)/.44
 return [-25.2+50.4*u*u*(3-2*u),-10-15*sin(PI*u)**1.5,23*sin(PI*u*1.6)*sin(PI*u)]
}
export function clipName(p){
 if(!p.hp)return 'fall'
 if(p.stun)return 'hurt'
 if(p.dash||p.dodge>34&&!p.cast)return ['blade','shade','tech','saint'].includes(p.job)?'dash':'blink'
 if(p.cast){
  const id=p.cast.id
  if(id==='laser')return 'beam'
  if(id==='ambush')return 'pursue'
  if(id==='quarrel')return 'draw'
  if(id==='claw')return 'talons'
  if(p.cast.ultimate&&Object.hasOwn(clips,id))return id
  if(p.cast.ultimate&&p.job==='saint')return 'ascent'
  if(p.cast.ultimate&&p.job==='soul')return 'rite'
  if(p.cast.ultimate&&skills[id]?.frames.length===7)return 'cascade'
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
 const ranged=p.job==='tech'||p.route==='trapper'
 const mage=p.job==='mage'||p.job==='soul',idle=ranged?[0,6,9,25,24,7,48,20,9,3]:
  p.job==='shade'?[0,12,23,-25,40,141,42,19,13,-4]:p.job==='saint'?[0,5,4,8,41,-48,42,16,6,-3]:mage?focus:guard
 const phase=(p.travel||0)/(p.stroll?90:148),cycle=phase*PI*2,run=sin(cycle),breathe=sin(clock*.052)
 let v=[...idle],clip=clipName(p),time=0
 if(clips[clip]){
  time=clip==='fall'?p.down||0:clip==='hurt'?13-p.stun:clip==='blink'||clip==='dash'?52-p.dodge:p.cast.t
  const track=clips[clip],duration=track.at(-1)[0],spec=skills[p.cast?.id]
  if(spec&&duration!==spec.end&&clip!=='fall'&&clip!=='hurt'&&clip!=='dash'&&clip!=='blink'){
   const f=spec.frames[0],anchor=({invoke:14,sweep:8,smite:10,dance:6,deploy:10,ambush:5,rise:10})[clip]??f
   time=time<f?time*anchor/f:anchor+(time-f)*(duration-anchor)/(spec.end-f)
  }
  v=sample(track,time)
  if(spec&&p.hp&&!p.stun&&time>duration-6){
   const amount=min(1,(time-duration+6)/6)
   const finish=idle.slice()
   finish[5]+=360*Math.round((v[5]-finish[5])/360)
   v=blend(v,finish,amount*amount)
  }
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
 if(ranged&&(clip==='run'||clip==='jump')){v[3]=16;v[4]=27;v[5]=12+run*5;v[6]=47;v[7]=30}
 if(p.brace){v=[-6,16,14,30,4,-72,43,9,12,-7];clip='brace'}
 if(p.block&&!p.cast){v[1]+=9;v[2]+=12;v[6]=52;v[7]=4}
 if(p.job==='shade'&&!ranged&&clip==='run')v[2]+=15
 if(p.job==='saint'&&clip==='run')v[5]=155+14*run
 locomotion(p,v,cycle,breathe,clip,clock)
 if(p.inTown&&clip==='idle'){
  const soft=sin(clock*.034),lift=sin(clock*.053)
  v[0]=1.7*soft;v[1]=-.22*lift;v[2]=1.7+1.03*soft
  v[8]=-9;v[9]=-3+1.4*soft
  if(ranged){v[3]=17+2*lift;v[4]=31+2*lift;v[5]=17+2*soft}
  else{
   v[3]=mage?39+2*soft:7+2*soft;v[4]=mage?29+1.8*lift:51+lift
   v[5]=(mage?-44:p.job==='shade'?137:p.job==='saint'?36:148)+2*soft
   v[6]=11-3*soft;v[7]=49-1.6*lift
   if(p.job==='shade'){v[2]+=5;v[3]-=10;v[6]+=9;v[7]-=11}
   if(p.job==='saint'){v[3]+=7;v[4]-=6;v[5]-=12;v[6]+=13;v[7]-=16}
   if(p.job==='blade'){
    v[0]=-1.8+soft;v[1]=1.85+lift*.38;v[2]=-2.5+1.6*soft
    v[3]=9+2*lift;v[4]=51+lift;v[5]=143+sin(clock*.027)*3
    v[6]=15+soft;v[7]=49-lift;v[8]=-9;v[9]=-3+soft
   }
  }
 }
 if(p.inTown&&clip==='run'&&!p.stroll){
  v[1]-=4;v[2]*=.74
  if(p.job==='blade'){v[3]=-18+12*run;v[4]=38+6*run;v[5]=158-14*run;v[6]=11-39*run;v[7]=30+14*run}
 }
 if(p.citizen){
  const u=p.step,s=sin(u),w=p.speed,t=clock*.045+p.job,beat=(clock/86)%1
  const hammer=p.job===1&&!p.away
  const hit=hammer?max(0,1-Math.abs(beat-.58)*6):0
  const wave=p.away||p.greet
  const lift=hammer?-1.35+1.94*min(1,max(0,(beat-.37)*5.5))-max(0,beat-.6)*4.85:0
  const hand=hammer?[26+17*cos(lift),-18+29*sin(lift),57*lift+19]:wave?[34+sin(t*3)*9,-27+sin(t*2)*4,-55]:[26+6*sin(t),22+sin(t*1.7)*7,-26]
  v=blend([1.4*sin(t),.1+.2*sin(t)+hit*8,-2+15*hit,...(wave||hammer?hand:[6+3*sin(t),52+sin(t),10]),10,51,0,3*sin(t)],
   [0,3+1.4*cos(2*u),4+1.5*s,4-23*s,48-4*s,5,7+23*s,48+4*s,0,6*s],w)
 }
 if(p.dialogue){
  const t=clock*.052
  const q=p.gesture||0,nod=p.nod||0
  const hands=[[32+12*q,28-23*q],[17+12*q,40-18*q],[31+6*q,19-12*q],[24+21*q,27-11*q]]
  const [ox,oy]=hands[p.job]||[10,50]
  v=[.7*sin(t),1+.45*cos(t),1.3+.6*sin(t)+nod*3,11+2*cos(t),49+2*sin(t),18,ox+2*sin(t),oy+2*cos(t*.85),-7,1.8*sin(t)+q*3]
 }
 let feet=[[-21-v[8],-10,0],[22+v[8],-10,0]]
 if(clip==='run'){
  if(p.stroll){
   feet=[stroll(phase),stroll(phase+.5)]
   v=[1+run,3+1.5*sin(2*cycle),4+1.5*cos(cycle),p.job==='tech'?14:-3+21*run,47+4*cos(cycle),p.job==='tech'?16:139-18*run,8-25*run,48+3*run,0,6*run]
  }else feet=[stride(phase),stride(phase+.5)]
 }
 if(p.citizen){
  const f=(p.step/(2*PI)+100)%1
  feet=[0,1].map(i=>blend([i?15:-15,-10,0],stroll(f+.5*i),p.speed))
 }
 if(p.cast&&!p.h&&p.hp){
  // Plant the leading foot on contact. Lift the trailing heel as the hips
  // pass it, then draw the rear leg in during recovery.
  const load=Math.min(1,Math.max(0,-v[0]/12)),drive=Math.min(1,Math.max(0,v[0]/15))
  feet[0]=[-21-v[8]+14*drive,-10-5*drive,drive*27]
  feet[1]=[22+v[8]+8*drive,-10-9*load,-17*load]
 }
 if(p.walk&&p.cast&&!p.h&&!p.stun){
  const u=min(.97,max(.4,1-Math.abs(v[0])/24))
  feet=feet.map((f,i)=>blend(f,stride(phase+.5*i),u))
 }
 if(clip==='dash'){
  const a=sin(PI*min(1,time/18))
  feet=[[-33-22*a,-11-18*a,13+39*a],[30+16*a,-10-5*a,-10*a]]
 }
 if(p.land&&!p.h&&p.hp&&clip!=='idle'){
  const spring=sin(PI*p.land/9);v[1]+=11*spring;v[2]+=9*spring
 }
 const sway=gait(p,clip,phase,clock,v,feet)||[0,0,0]
 balance(p,clip,v,feet,sway,clock)
 if(!p.citizen&&p.hp&&!p.stun&&!p.h&&!p.dash){
  if(clip==='run'){
   // Shoulder counter-rotation follows the pelvis. Delay the wrist through reversal.
   const drive=p.stroll?.42:1,swing=sin(cycle-.32)*drive
   const lag=sin(cycle-.82)*drive,load=sin(2*cycle-.46)*drive
   sway[2]+=swing*1.75
   sway[0]+=lag*1.25
   sway[1]-=load*.032
   v[9]+=3.6*swing
   v[2]+=1.85*load
   v[4]+=(lag-swing)*(ranged?1.45:4.2)
   v[7]-=lag*3.5
   v[5]+=lag*(ranged?1.8:5.4)
  }else if(p.cast&&skills[p.cast.id]){
   // Three overlapping bone tracks, anchored to the nearest damage frame.
   const {frames,end}=skills[p.cast.id],t=p.cast.t
   let wind=0,drive=0,settle=0
   for(const f of frames){
    const lead=min(10,f),tail=min(12,end-f),d=t-f
    if(lead&&d<0&&d>-lead)wind=max(wind,sin(PI*(1+d/lead))**2)
    if(d>=-3&&d<=4)drive=max(drive,sin(PI*(3+d)/7)**2)
    if(tail&&d>0&&d<tail)settle=max(settle,sin(PI*d/tail)**2)
   }
   const effort=(drive-.81*wind)*(mage?.68:ranged?-.56:1)*min(1,t/3,(end-t)/3)
   v[0]+=3.3*effort
   v[1]+=2.7*wind+1.5*settle
   v[2]+=4.9*effort-1.25*settle
   v[9]+=5*effort-2*settle
   sway[0]-=1.6*drive
   sway[1]-=.053*effort
   sway[2]-=1.74*effort
   if(!ranged){v[6]-=5*effort;v[7]+=3*settle}
  }
 }
 if(clip==='run'&&p.hp){
  const reach=mage?89:87
  for(const [i,f] of feet.entries()){
   const dx=f[0]-v[0]+(i? -6:6)
   v[1]=max(v[1],f[1]+92+(mage?3:0)-sqrt(max(1,reach**2-dx**2)))
  }
 }
 if(p.h>0&&p.hp){
  const u=min(1,p.h/40),t=max(-1,min(1,p.vy/13))
  feet=[blend(feet[0],[-35,-40-16*t,44],u),blend(feet[1],[31,-44-12*t,5],u)]
  if(clip==='plunge')feet=[[-46,-32,42],[34,-16,-11]]
  if(clip==='aerial')feet=[[-49,-47,58],[27,-61,18]]
 }
 if(clip==='fall')feet=[[-49,-10,0],[21,-10,0]]
 if((p.citizen||p.inTown)&&p.hp&&!p.h&&!p.cast){
  // Feet lock to the street. Lower the pelvis only enough to reach the planted ankle.
  for(const [i,f] of feet.entries())if(f[1]>=-10.1){
   const dx=f[0]-v[0]+(i?-6:6)
   v[1]=max(v[1],f[1]+95+(mage?2:0)-sqrt(max(1,(mage?89.85:87.85)**2-dx**2)))
  }
 }
 const lift=clip==='idle'?1.1*breathe:0
 return {v,feet,sway,clip,time,clock,phase,lift,flow:p.dash?1.38:p.h||p.walk?1:p.cast ? .65 : .08}
}
export function skeleton(p,raw){
 const {v,feet}=raw,[x,dy,lean,wx,wy,angle,ox,oy,,turn]=v
 const mage=p.job==='mage'||p.job==='soul',pitch=lean*rad
 const legRise=typeof p.job==='string'?7:0
 const hip=[x,-96+dy-(mage?2:0)-legRise],neck=add(hip,(55+raw.lift)*sin(pitch),-(55+raw.lift)*cos(pitch))
 const shoulderReach=min(1,Math.hypot(wx,wy)/56),lateral=max(-1,min(1,wx/40))
 const up=min(1,max(0,-wy/46)),otherUp=min(1,max(0,-oy/46))
 const shoulder=add(neck,-3.15+turn*.81+lateral*shoulderReach*3.1,10.25+raw.sway[0]-up*4.9)
 const far=add(neck,3.8-turn*.58+max(-3,min(3,ox*.061)),10-raw.sway[0]-otherUp*4.5)
 const ratio=({blade:.503,shade:.495,mage:.501,soul:.498,saint:.508,tech:.511})[p.job]
 const reach=(mage?90:88)+legRise
 const femur=ratio?reach*ratio:(mage?46:44)+legRise*.49
 const leg=(foot,i)=>solve(add(hip,i*6,1),foot,femur,reach-femur,-1)
 const a=angle*rad,length=p.job==='tech'||p.route==='trapper'?108:p.job==='shade'?57:p.job==='saint'?79:mage?61:p.route==='heavy'?112.52:p.route==='twin'?71.78:97
 // A long sword also needs clearance during interrupted salutes, slow steps
 // and the change to a resting grip. Ease into the limit over eight units.
 let grip=wy
 if(p.inTown&&p.job==='blade'&&!p.cast&&!p.stun&&p.hp&&['idle','run'].includes(raw.clip)){
  const limit=-6.1-shoulder[1]-sin(a)*length
  const gap=max(0,8-Math.abs(wy-limit))
  grip=min(wy,limit)-gap*gap/32
 }
 const arm=solve(shoulder,add(shoulder,wx,grip),28,28,1)
 const both=p.job==='blade'&&p.route!=='twin'&&(['crush','plunge','art_heavy'].includes(raw.clip)||raw.clip==='eclipse'&&raw.time>28&&raw.time<44)
 const brace=(p.job==='tech'||p.route==='trapper')&&!['deploy','fall','hurt','dash'].includes(raw.clip)
 const other=solve(far,add(far,ox,oy),26,28,1)
 const tip=add(arm[2],cos(a)*length,sin(a)*length)
 return {...raw,job:p.job,hip,neck,arm,other,front:leg(feet[0],-1),back:leg(feet[1],1),a,tip,pitch,mage,both,brace}
}
// Blend only transitions. Active frames stay on the simulation clock.
export function animate(p,clock,cache){
 const next=pose(p,clock),elapsed=max(0,clock-(cache.time??clock-1)),dt=min(3,elapsed)
 if(cache.last&&(cache.last.clip!==next.clip||p.cast&&next.time<cache.last.time)){
  cache.from=cache.last;cache.at=clock;cache.lead=min(1,dt)
  cache.duration=p.cast?min(!p.inTown&&cache.last.clip==='idle'?2.36:4,(skills[p.cast.id]?.frames[0]??6)*.57):p.stun?1:p.dash?2:next.clip==='idle'&&cache.last.clip==='run'?9:6
 }
 if(cache.from){
  const t=min(1,max(0,(clock-cache.at+cache.lead)/cache.duration))
  const src=cache.from
  const start=src.v.slice()
  // Keep the shortest wrist arc on state changes, preserving authored turns.
  start[5]+=360*Math.round((next.v[5]-start[5])/360)
  next.v=blend(start,next.v,t*t*(3-2*t))
  next.sway=blend(src.sway,next.sway,t*t*(3-2*t))
  const settleTime=t*t*(3-2*t)
  next.feet=src.feet.map((f,i)=>{
   const end=next.feet[i],q=blend(f,end,settleTime)
   if(src.clip==='run'&&next.clip==='idle'&&!p.h){
    // Step the loose foot back into stance. Avoid skating backwards
    // through the planted foot at the end of a run.
    const distance=Math.abs(end[0]-f[0]),lift=sin(PI*t)*min(1,distance/22)
    q[1]-=lift*(f[1]<-11?3:6)
    q[2]+=lift*(end[0]<f[0]?10:-4)
   }
   return q
  })
  next.lift=src.lift+(next.lift-src.lift)*settleTime
  next.flow=src.flow+(next.flow-src.flow)*t
  if(t===1)cache.from=null
 }
 cache.time=clock
 cache.wind=(cache.wind??next.flow)+(next.flow-(cache.wind??next.flow))*(1-.76**dt)
 next.flow=cache.wind
 momentum(cache,next,p,dt)
 settle(cache,next,p,dt)
 if(p.zone!=null){
  const aim=p.az||0
  cache.depth=(cache.depth??aim)+(aim-(cache.depth??aim))*(1-.63**dt)
  const d=cache.depth
  if(p.walk&&!p.h&&!p.cast){
   next.feet=next.feet.map(([x,y,a],i)=>[x*(1-.51*Math.abs(d))+(i?6:-6)*d,y+x*.21*d,a])
   next.v[2]*=1-.28*Math.abs(d)
   next.v[1]+=1.7*sin(next.phase*PI*4)
  }
  if(p.cast){next.v[4]+=d*14;next.v[5]+=d*32}
 }
 const resting=p.citizen||p.inTown
 const turn=cache.side??p.face
 const nextSide=turn+(p.face-turn)*(1-(p.cast||p.dash?.24:p.citizen?.79:.71)**min(5,elapsed))
 cache.side=nextSide
 const restAngle=p.citizen&&!p.walk?.69:p.citizen?.36:resting&&!p.walk?.825:
  p.walk?(p.stroll?.458:.44):p.cast?.369:.538
 cache.angleBase=restAngle+(cache.angleBase==null?0:(cache.angleBase-restAngle)*.68**dt)
 const target=cache.angleBase+(cache.depth||0)*.86+sin(clock*.033)*.045+min(.24,max(-.19,next.v[9]*.009))
 const yaw=PI/2-(PI/2-target)*nextSide
 plant(p,next,yaw,nextSide,cache.stride)
 cache.last=next
 const rig=skeleton(p,next)
 const rest=next.clip==='idle'?1:0
 cache.stance=(cache.stance??rest)+(rest-(cache.stance??rest))*(1-.65**dt)
 rig.stance=cache.stance
 const weight=1-(cache.stride||0)*.58
 const look=next.sway[1]+rig.pitch*(p.cast?.32:.21)-.034+sin(clock*.039)*.018*weight
 // Smooth head inertia separately from the shoulder arc but keep its root on the spine.
 cache.gaze=(cache.gaze??look)+(look-(cache.gaze??look))*(1-.63**dt)
 rig.gaze=cache.gaze
 const lean=next.v[2]
 cache.drag=(cache.drag??lean)+(lean-(cache.drag??lean))*(1-.79**dt)
 rig.drag=min(15,max(-15,(lean-cache.drag)*.43))
 rig.gaze-=rig.drag*.006
 // Keep the dominant hand on the same anatomical side through reversals.
 rig.yaw=yaw
 const follow=cache.follow??nextSide
 rig.follow=cache.follow=follow+(nextSide-follow)*(1-.74**dt)
 rig.twist=max(-.125,min(.125,(nextSide-cache.follow)*.18-(next.v[9]||0)*.004))
 const sweep=cache.sweep??next.flow
 rig.sweep=cache.sweep=sweep+(next.flow-sweep)*(1-.84**dt)
 inertia(cache,rig,p,dt)
 articulate(cache,rig,p,dt)
 rig.tool=p.citizen&&p.job===1&&!p.away&&!p.walk
 return rig
}
