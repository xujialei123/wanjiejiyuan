import {restAct} from './rest.js'
// Weight, follow-through and job-specific salutes. Coordinates are local to
// the rig, never fed back to authoritative range or damage calculations.
const {sin,cos,min,max,PI,sqrt}=Math
const smooth=x=>x*x*(3-2*x)
const poses={
 // hip shift, front/back foot, torso lean, weapon hand, wrist, free hand
 blade:[-6,20,-14,-2.1,1,53,141,14,48],
 tech:[-4,23,-19,5.61,12,33,19,37,34],
 mage:[2.5,9,-19,-4.7,37,35,-28,14,50],
 soul:[4,13,-12,-.7,33,35,-24,23,39],
 shade:[-2,24,-22,6.4,-14,46,150,24,39],
 trapper:[-2,20,-13,4,11,26,10,37,29],
 saint:[-5,20,-15,-1.92,5,49,32,31,42]
}
// Distinctive gestures between breaths. Paths share the ordinary IK
// targets so movement or speech can interrupt a gesture at any frame.
const habits={
 blade:[-2, 5,-9,-18, 19,-21,-4],  // rest the free hand against the buckle
 mage: [-3, 5,-7,-4, 30,-30, 4],  // guide a mote with the free hand
 soul: [ 3, 7,-8, 10, 15,-29, 5],
 shade:[-3,-4,-6, 18,  9,-17,-5],  // roll the hilt in the palm
 tech: [ 2, 4,-6,-19,  0,  0, 5],
 trapper:[-2,10,-7,-13,0,0,-6],
 saint:[-2,-4,-7,-13,  4, -7, 4]
}
const salutes={
 blade:[-3,32,20,-42,14,49,-6],
 tech:[-3,23,17,-9,45,21,6],
 mage:[-6,42,29,-18,24,7,8],
 soul:[1,39,26,-23,33,-7,4],
 shade:[8,-14,31,173,27,-4,12],
 trapper:[-2,24,21,-8,44,21,5],
 saint:[-3,28.6,24.7,-22,41,29,-7]
}
export function balance(p,clip,v,feet,sway,clock){
 if(clip!=='idle'||!p.inTown||p.citizen||p.dialogue||p.cast||!p.hp)return
 const stance=p.route==='trapper'?'trapper':p.job
 const spec=poses[stance]
 if(!spec)return
 const [shift,lead,trail,pitch,mx,my,a,ox,oy]=spec
 const t=clock*(p.job==='shade'?.036:.024)+shift
 const breath=sin(t*1.53),step=sin(t)*.5+sin(t*.49)*.5
 const w=p.feeling?.accent||0
 const [lean,hx,hy,angle,px,py,turn]=salutes[stance]
 const lens=p.lens||0,salute=p.salute?min(1,p.salute)*(1-lens):0
 const blend=(a,b)=>a+(b-a)*salute
 v[0]=shift+2.6*step+sway[2]*.3
 v[2]=blend(pitch,lean)-step*1.45+breath*.63+w*1.6
 v[3]=blend(mx,hx)+1.4*step
 v[4]=blend(my,hy)+breath*1.32
 v[5]=blend(a,angle)+2.4*sin(t*1.53-.6)+1.65*step
 if(stance==='blade'){
  // Lift before pitching the blade through vertical. The hilt then travels
  // forward, with the point clearing the leading boot on the return as well.
  const wave=sin(PI*salute)
  v[3]+=wave*9.5
  // The long blade passes horizontally with the elbow tucked. Extend
  // again as the blade rises, without changing its angle or reach.
  if(p.route==='heavy')v[3]-=16.5*max(0,cos(v[5]*PI/180))**10
  v[4]-=sin(PI*min(1,salute/.64))*(p.route==='heavy'?14.8:8)
 }
 v[6]=blend(ox,px)-2.5*step
 v[7]=blend(oy,py)+1.5*sin(t*1.53+.8)
 v[9]=blend(p.job==='shade'?-3.8:-2.3,turn)+2.36*step
 const watch=sin(t*.72-.5)*sin(t*.38)
 const relaxed=1-salute
 v[6]+=relaxed*((p.job==='soul'?4:2)*watch+breath*.62)
 v[7]+=relaxed*(p.job==='mage'||p.job==='soul'?3.76:1.04)*sin(t*1.5-.81)
 v[9]+=relaxed*(p.job==='shade'?2.74:1.42)*watch
 sway[1]+=relaxed*watch*.084
 feet[0]=[trail,-10,0];feet[1]=[lead,-10,0]
 // Support on a nearly straight leg and relax the other knee. The waist
 // moves over planted feet, rather than both knees bobbing on every breath.
 const dx=max(Math.abs(lead-v[0]-6),Math.abs(trail-v[0]+6))
 const len=p.job==='mage'||p.job==='soul'?90:88
 v[1]=len-3-sqrt((len-.18)**2-dx**2)+.18*(1+breath)+salute*.69
 sway[0]=sway[0]*.45+.7*step-.45*breath
 sway[1]=sway[1]*.45+.035*sin(t*.71)-salute*.054+w*.07
 sway[2]=step*1.46
 restAct(p,clock,v,feet,sway,relaxed*(1-lens))
 const delay=(p.restAge??clock)%435-310
 if(delay>=0&&delay<115){
  const u=delay/115,e=sin(Math.PI*u)**2*(1-salute)*(1-lens)
  const hold=e*(1.12-.12*cos(u*PI*4)),late=e*sin(PI*u-.49)
  const [chest,hx,hy,roll,fx,fy,turn]=habits[stance]
  v[2]+=chest*e
  v[3]+=hx*hold;v[4]+=hy*hold;v[5]+=roll*late
  v[6]+=fx*late;v[7]+=fy*hold;v[9]+=turn*e
  sway[0]+=1.46*e
  sway[1]+=e*(p.job==='tech'?.15:p.job==='mage'?-.085:.066)+late*.032
 }
 if(stance==='trapper'){
  // Rest the bow on the support arm with the upper limb out of the
  // sightline. Leave the firing and aiming clips entirely independent.
  const roll=v[5]*PI/180
  const rest=35*cos(roll)-38*sin(roll)-10-10*salute
  const gap=max(0,5-Math.abs(v[4]-rest))
  v[4]=max(v[4],rest)+gap*gap/20
 }
 if(stance==='mage'){
  // Keep the high prongs below the jaw throughout the return swing.
  // Lower a steep wrist through a rounded stop, preserving staff length.
  const limit=Math.asin(max(-1,min(1,(10-v[4])/61)))*180/PI
  const gap=max(0,7-Math.abs(v[5]-limit))
  v[5]=max(v[5],limit)+gap*gap/28
 }
 if(lens){
  // Let the held item settle below the collar when inspecting the face.
  const staff=p.job==='mage'||p.job==='soul',gun=p.job==='tech'||p.route==='trapper'
  const hold=staff?16:gun?21:p.job==='saint'?31:142
  v[3]+=(8+step*1.25-v[3])*lens;v[4]+=(51+.7*breath-v[4])*lens
  v[5]+=(hold-v[5])*lens;v[6]+=(12-v[6])*lens;v[7]+=(49-v[7])*lens
  v[2]+=(.56*breath+.85*step-v[2])*lens
  sway[1]+=(.029*breath+w*.066-sway[1])*lens
 }
}
export function settle(cache,next,p,dt){
 const busy=!!(p.cast||p.stun||p.dash||p.h||!p.hp||p.brace)
 const wanted=p.walk&&!busy?1:0
 const prior=cache.stride??wanted
 const stride=cache.stride=prior+(wanted-prior)*(1-.69**dt)
 if(busy||p.dialogue||p.citizen)return
 const v=next.v
 if(p.walk){
  const cycle=next.phase*2*PI
  const rotation=sin(cycle-.35)*stride
  next.sway[2]-=rotation*1.7
  next.sway[0]+=cos(cycle-.52)*stride*.85
  next.sway[1]-=sin(cycle*2-.45)*.021*stride
  v[9]=max(-8.5,min(8.5,v[9]*.71+rotation*1.66))
  v[2]+=stride*(1-stride)*14
  if(p.stroll)v[5]+=sin(cycle-.76)*3
 }
 if(!p.walk&&stride>.01){
  // Let the shoulders arrive a little after the pelvis when stopping.
  v[2]+=sin(PI*stride)*4.3
  v[7]-=stride*2.7
 }
}
// The presenter is a single orbit camera. Apply only a small cue while
// talking, leaving the player's own drag and zoom intact.
export const facing={blade:1.057,mage:1.19,soul:1.16,tech:1.075,shade:1.123,saint:1.091}
const greetingOrbit={blade:-.109,saint:-.154,mage:-.112,soul:.064,tech:.117,shade:.134,trapper:-.213}
export function portraitAngle(p,yaw,now){
 return yaw+.032*sin(now*.0018)+.032*(p.feeling?.accent||0)+(greetingOrbit[p.route==='trapper'?'trapper':p.job]||0)*(p.salute||0)*(1-(p.lens||0))
}
export function performancePose(job,f){
 const up=min(1,max(0,f/(job==='blade'?.34:.27)))
 const rest=min(1,max(0,(1-f)/.31))
 return smooth(up)*smooth(rest)
}
