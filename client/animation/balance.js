// Weight, follow-through and job-specific salutes. Coordinates are local to
// the rig, never fed back to authoritative range or damage calculations.
const {sin,cos,min,max,PI,sqrt}=Math
const smooth=x=>x*x*(3-2*x)
const poses={
 // hip shift, front/back foot, torso lean, weapon hand, wrist, free hand
 blade:[-3,17,-12,-1,6,52,146,11,51],
 tech:[-4,17,-16,3,14,34,11,37,32],
 mage:[3,11,-14,-2,36,38,-40,7,50],
 soul:[2,12,-16,1,29,30,-35,15,45],
 shade:[-3,17,-11,6,-5,51,134,19,39],
 saint:[-2,14,-16,1,14,44,21,30,27]
}
const salutes={
 blade:[-3,18,12,-49,14,49,-6],
 tech:[-3,23,17,-9,45,21,6],
 mage:[-6,43,22,-24,24,7,8],
 soul:[1,28,21,-41,33,-7,4],
 shade:[8,-14,31,173,27,-4,12],
 saint:[-3,19,15,-32,41,23,-7]
}
export function balance(p,clip,v,feet,sway,clock){
 if(clip!=='idle'||!p.inTown||p.citizen||p.dialogue||p.cast||!p.hp)return
 const spec=poses[p.job]
 if(!spec)return
 const [shift,lead,trail,pitch,mx,my,a,ox,oy]=spec
 const t=clock*(p.job==='shade'?.036:.024)+shift
 const breath=sin(t*1.53),step=sin(t)*.5+sin(t*.49)*.5
 const w=p.feeling?.accent||0
 const [lean,hx,hy,angle,px,py,turn]=salutes[p.job]
 const salute=p.salute?min(1,p.salute):0
 const blend=(a,b)=>a+(b-a)*salute
 v[0]=shift+2.6*step+sway[2]*.3
 v[2]=blend(pitch,lean)-step*1.45+breath*.63+w*1.6
 v[3]=blend(mx,hx)+1.4*step
 v[4]=blend(my,hy)+breath*1.32
 v[5]=blend(a,angle)+2.4*sin(t*1.53-.6)+1.65*step
 v[6]=blend(ox,px)-2.5*step
 v[7]=blend(oy,py)+1.5*sin(t*1.53+.8)
 v[9]=blend(-1.6,turn)+2.36*step
 feet[0]=[trail,-10,0];feet[1]=[lead,-10,0]
 // Support on a nearly straight leg and relax the other knee. The waist
 // moves over planted feet, rather than both knees bobbing on every breath.
 const dx=max(Math.abs(lead-v[0]-6),Math.abs(trail-v[0]+6))
 const len=p.job==='mage'||p.job==='soul'?90:88
 v[1]=len-3-sqrt((len-.18)**2-dx**2)+.18*(1+breath)+salute*.69
 sway[0]=sway[0]*.45+.7*step-.45*breath
 sway[1]=sway[1]*.45+.035*sin(t*.71)-salute*.054+w*.07
 sway[2]=step*1.46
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
export function performancePose(job,f){
 const up=min(1,max(0,f/(job==='blade'?.34:.27)))
 const rest=min(1,max(0,(1-f)/.31))
 return smooth(up)*smooth(rest)
}
