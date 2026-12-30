import {palmLight} from './rest.js'
import {ascendant,worn,trade,routeColors} from './adornment.js'
import {styles,fittedCoat,neckline,pauldrons,torsoLine} from './raiment.js'
import {aegis,warHammer,armillary} from './implements.js'
import {footwork,mantle,pattern,brooch} from './tailoring.js'
import {appearance} from './materials.js'
import {hairstyle} from './hair.js'
import {insignia,talismans,helm} from './insignia.js'
import {colors} from '../../config/armory.js'
const inlay=colors.map(c=>parseInt(c.slice(1),16))
import {cervical} from './skull.js'
import {visage,instructorHair} from './visage.js'
import {canvasMesh} from './mesh.js'
import {studioDevice,stopStudio} from './studio.js'
const {cos,sin,PI,min,max,abs}=Math
const black=0x191b32,steel=0x414971,cream=0xfff5dd,gold=0xf5c878,skin=0xffc49b,lip=0xb75c57
// Tunic, lining, hair, streaks, light, build at shoulders and waist.
const looks={
 blade:[0xe8ecff,0xb91d41,0xe4ddff,0xfffcfa,0x5de6ff,15,10],
 mage:[0x352361,0x9855bc,0x241d49,0x615087,0xe7a6ff,12,8],
 shade:[0x321732,0xcf1841,0x351932,0x8c214a,0xff7194,12,9],
 tech:[0x1b395c,0xf39024,0x763024,0xd85b25,0x36efff,18,12],
 saint:[0xe6efff,0x234a91,0xf2bc5d,0xffedb5,0xffd568,17,11],
 soul:[0x155051,0x54dabb,0xd5fcf3,0x91cfbd,0x7affda,12,8],
 0:[0x1c5487,0x71d3ec,0x123252,0x227e94,0x77edff,13,9],
 1:[0x733727,0xbf7842,0x492c2a,0xaa5941,0xffb862,20,14],
 2:[0xe3deff,0x59488a,0xc0c7e4,0xf6faff,0xaca4ff,16,10],
 3:[0x3a7359,0xa0e077,0x65362b,0xbe6c36,0xc2ff81,12,8]
}
const at=(a,b,t,z,r,w=r,c)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z,r,w,c]
function portrait(m,r,p,pal,low){
 const {loft,ball}=m,[cloth,accent,hair,shine,gem]=pal
 const [x,y]=r.neck,T=r.clock*.04,masc=['blade','tech',1,2].includes(p.job),a=r.gaze||0
 const ca=cos(a),sa=sin(a)
 const tilt=.13*sin(T*.7)+.035*r.drag,cc=cos(tilt),ss=sin(tilt)
 function pt(u,v,z,w,h=w,col){
  const q=(u*cc-z*ss)+1
  return [x+q*ca-v*sa,y+q*sa+v*ca,u*ss+z*cc,w,h,col]
 }
 const orb=(u,v,z,w,h,d,c,n=7)=>{
  const q=pt(u,v,z)
  ball(q[0],q[1],q[2],w,h,d,c,n)
 }
 loft([pt(-2,-39,0,1),pt(-1,-33,0,12,12),pt(0,-24,0,15,15),pt(1,-15,0,14.4,14.4),pt(4,-9,0,11,11),pt(9,-5,0,5,6),pt(9,-4,0,0)],skin,12,true)
 loft([pt(11,-22,0,1),pt(16,-14,0,2.1,2),pt(13,-13,0,1)],skin,6,true)
 const blink=abs(sin(T*.68+(p.job==='tech'?1:0)))<.043
 for(const s of [-1,1]){
  if(s<0&&Math.abs(cos(r.yaw))>.69)continue
  orb(0,-15,14*s,3.8,4.6,2.4,skin)
  if(!masc)orb(0,-10,15*s,1.3,3,1.4,gold)
  const Y=masc?-17:-16
  if(!blink){
   orb(12,Y,9.1*s,3.5,masc?2.6:3.55,3.2,0xfff9f0)
   orb(13.45,Y,10.45*s,2.14,masc?2.8:3.4,2.2,black)
   orb(14,Y+.75,11*s,1.6,masc?1.55:2.1,1.7,gem)
   orb(14.5,Y-.25,11.45*s,.95,1.77,.93,black)
   orb(15,Y-1,12*s,.6,.77,.7,cream,5)
  }
  const lid=blink?Y:Y-(masc?2:3)
  loft([pt(15,lid+1,6*s,.25),pt(12,lid-.4,11*s,1.05),pt(8,lid-1,15*s,.18)],black,5)
  loft([pt(15,Y-4,5*s,.22),pt(11,Y-6,10*s,1.06),pt(8,Y-6.2,13*s,.3)],masc?black:hair,5)
 }
 loft([pt(14.7,-10,-1,.3),pt(15,-10,1,.48),pt(14,-10.6,4,.2)],lip,4)
 loft([pt(-2,-43,0,0),pt(-3,-40,0,10,12),pt(-3,-34,0,16.8,17.4),pt(-3,-25,0,18,18),pt(-8,-17,0,11,14),pt(-10,-8,0,7,10),pt(-9,-5,0,0)],hair,12,true)
 const length=p.job==='shade'?54:p.job==='mage'?65:p.job==='soul'?51:masc?7:33
 const flow=r.flow,lag=sin(T*1.6)*2+r.drag*.28
 for(let i=0;i< (low?8:13);i++){
  const phi=i*2*PI/(low?8:13),u=cos(phi),z=sin(phi),front=u>.15
  const side=Math.abs(z),h=front?(-22+side*7+sin(i*17)*3):(-7-side*1.5+length*(.68+sin(i*9)*.26)*(1-.67*flow))
  const end=front?19*u-2.6:15*u-7-flow*length*.85+lag
  const top=pt(-2,-42,0,.9),mid=pt(15*u-2,-34,z*16,6.6,6),root=pt(16*u-2,-27,z*17,5.1,4.7)
  const tip=pt(end,h+(masc&&!front?-6:0),z*16,.7)
  if(masc&&!front){tip[0]-=4+2*sin(11*i);tip[1]-=2}
  if(front)tip[0]+=sin(T+i)*.76
  const lock=pt(15*u-5-flow*length*.22,-14+length*.21,z*16.5,7.2,5.6)
  if(!front&&!masc)loft([top,mid,root,lock,tip],i%3?hair:shine,8,true)
  else loft([top,mid,root,tip],i%4?hair:shine,low?5:8,true)
 }
 for(let i=0;i<6;i++){
  const z=(i-2.5)*5.5,d=i%3
  const peak=p.job==='blade'||p.job==='tech'
  loft([pt(-7,-40,0,3.4),pt(-3,-41-d*2,z*.7,6.6,6.4),pt(9,-36-d,z,6.6,5.2),pt(18-abs(z)*.29,-28,z,4.6,4.2),pt(18-abs(z)*.35+sin(T+i),-19-d*2.9,z-2,.55)],i%3?hair:shine,7,true)
  if(peak)loft([pt(-2,-30,z*.85,6.4),pt(-10,-36,z*.86,7.2,5.4),pt(-20-d*3,-36-d*2,z,.7)],i%2?hair:shine,6)
 }
 if(p.job==='tech'||p.job===1){
  for(let i=0;i<4;i++)loft([pt(10-i*7,-31,0,6),pt(7-i*8,-39,0,6),pt(-3-i*8,-49+2*i,0,.2)],i%2?hair:shine,5)
 }
 if(p.job==='soul'||p.job==='mage'||p.job===3){
  for(const s of [-1,1]){
   loft([pt(1,-26,15*s,2),pt(-4,-30,18*s,3),pt(-11,-43,16*s,.1)],gold,5)
   orb(-1,-24,18*s,3,4,2.6,gem)
  }
 }else if(p.job===0||p.job===2||p.job==='saint'){
  loft([pt(-2,-43,0,0),pt(-2,-39,0,16,17),pt(-1,-34,0,19,19),pt(-1,-32,0,19,19)],cloth,10,true)
  orb(8,-33,17,3.7,4.2,2,gold)
 }
 if(p.job===1)loft([pt(7,-13,0,8,13),pt(10,-6,0,8,10),pt(12,3,0,.3)],hair,7,true)
}
function equipment(m,r,p,pal,other,z,low){
 const {loft,ball}=m,[cloth,accent]=pal
 const tier=(p.signet>>12)&7,level=(p.signet>>15)&31
 const gem=tier>=2?inlay[tier]:routeColors[p.route]||pal[4]
 const arm=other?r.other:r.arm
 const [x,y]=r.stock&&!other?r.stock:arm[2],a=other?r.offAngle:r.a,dx=cos(a),dy=sin(a)
 if(r.stock&&!other)z=r.stock[2]
 const at=(d,k,w,h=w,color)=>[x+d*dx-k*dy,y+d*dy+k*dx,z,w,h,color]
 const rail=(j,list,c,n=6)=>loft(list.map(([d,w,h,color])=>at(d,j,w,h,color)),c,n)
 const metal=(nodes,tile=8,axis=.86)=>m.cloth(nodes,tile,10,false,axis,gold)
 const jewel=(d,k,size,c)=>{
  const [u,v]=at(d,k)
  m.crystal(u,v,z,size,c,r.clock)
 }
 if(!low&&!other&&level>0){
  // Engraved weapon pommel, up to three inlaid jewels at +1, +5 and +10.
  for(let i=0;i<1+(level>=5)+(level>=10);i++){
   const [u,v]=at(-4.2-i*4.25,0)
   ball(u,v,z+4.4,1.7,1.7,1.2,gold,6)
   ball(u,v,z+5.25,1.2,1.2,1.2,gem,6)
  }
 }
 if(p.job==='saint'&&other){
  aegis(m,r,x,y,z,p.route==='guard',gem,low)
  return
 }
 if(r.stock&&!other){
  const base=r.gripLift
  // Walnut grip, heel, guard and trigger. Place the knuckles on the
  // outside of the stock and wrap the front hand below the rail.
  metal([at(2.2,base-6,4.55,3.8),at(.16,base+1,3.4,3.39),at(-1.32,base+7.13,4.1,3.47),at(-1.36,base+8.11,3.82)],63)
  loft([at(-1.32,base+6.6,4.48),at(-1.62,base+8.17,4.25),at(-1.6,base+8.46,.7)],gold,8)
  loft([at(2.48,base+3.45,.67),at(7.7,base+3.21,.86),at(10.3,base+1.23,.81),at(11.45,base-4.52,.64)],gold,5)
  if(!low)loft([at(5.1,base-4.48,.93),at(6.23,base-.29,.68),at(5.18,base+1.77,.17)],gold,5)
 }
 if(p.route==='trapper'){
  // A recurved crossbow. Both limbs, nocked bolt and string follow the
  // weapon axis and release together at the authored contact frame.
  const t=p.cast?.t||0
  let pull=p.cast?min(1,max(0,(6-t)/5)):.74
  if(p.cast?.id==='ult_trapper'){
   // The string returns to the bow then is drawn for each of the four bolts.
   const last=t<14?0:t<22?14:t<30?22:t<46?30:46
   const next=last===0?14:last===14?22:last===22?30:last===30?46:68
   pull=last===46?min(.74,(t-last)*.116):min(1,(t-last)*.25,max(0,(next-t)*.82))
  }
  const back=21-16*pull
  metal([at(-29,4,1),at(-21,3,7,5),at(0,0,6,6),at(48,0,7,5),at(67,0,8,6),at(86,0,4,4),at(90,0,1)],4)
  rail(0,[[-9,3],[65,3.8,5],[92,2.1,2],[108,0]],steel)
  rail(-3.2,[[back,0],[back+3,1.3,4],[91,1.5,4],[107,0]],gem,6)
  for(const s of [-1,1]){
   const tip=39-6*pull
   metal([at(66,0,4),at(56,s*12,5.2,4.6),at(41,s*22,4,3.5),at(tip,s*31,2,2),at(tip+6,s*37,0)],8)
   loft([at(tip,s*31,.6),at(back,0,.7)],0x8beeff,4)
   jewel(56,s*12,2.85,gem)
  }
  jewel(62,0,8.35,gem)
  return
 }
 if(p.job==='tech'){
  rail(0,[[-34,0],[-30,10,7],[-18,9,8,gold],[-13,11,9,cloth],[16,12,10,accent],[25,10,8,black],[33,7,6,steel],[94,6,6,gold],[102,8,7,black],[110,7,7],[110,0]],black,8)
  metal([at(-33,0,1),at(-26,0,11,8),at(-20,0,10,9),at(-8,0,12,10),at(19,0,13,11),at(27,0,10,9)],3)
  metal([at(31,0,7,7),at(47,0,8,7.8),at(80,0,7.5,7.4),at(93,0,7.5,7.4)],29)
  if(!low)for(let i=0;i<5;i++)rail(0,[[36+11*i,7.9],[38+11*i,7.9]],i%2?steel:0xb5844e)
  rail(-10,[[8,.3],[22,4],[32,3],[37,0]],black)
  rail(7,[[24,0],[33,4],[81,3],[88,0]],cloth)
  rail(-4,[[35,0],[43,2.7,8],[98,1.4,7],[100,0]],gem)
  jewel(17,0,9,gold);m.crystal(x+dx*17,y+dy*17,z+10,5.75,gem,r.clock)
  // Vented barrel with an inset bore and an energized emitter.
  metal([at(96,0,7.8),at(101,0,9.3),at(106,0,9),at(109,0,8)],8)
  rail(0,[[108,8.35],[110,8.5],[110.7,6.6]],gold,12)
  rail(0,[[110.6,6.5],[111,6.1],[111,0]],0x090d20,12)
  rail(0,[[111.1,3.8],[111.3,2.9],[111.4,0]],gem,10)
  for(const s of [-1,1])rail(s*7,[[84,0],[88,1.3,4],[97,1.6,4],[102,0]],gem,6)
  return
 }
 const staff=r.mage,hammer=p.job==='saint'||p.job===1
 const len=typeof p.job==='number'?38:r.tip?Math.hypot(r.tip[0]-r.arm[2][0],r.tip[1]-r.arm[2][1]):78
 rail(0,[[staff?-39:-16,0],[staff?-35:-14,4,4,gold],[-10,3,3,black],[10,3,3,gold],[15,5,4],[16,0]],steel)
 if(staff&&!low){
  metal([at(-39,0,.3),at(-35,0,4.3),at(-30,0,4.55),at(-20,0,3.46),at(-8,0,3.64)],9)
  for(const j of [-35,-28,-18,-10])rail(0,[[j,4.09],[j+1.5,4.22]],gold,7)
  jewel(-35,0,3.6,gem)
 }
 if(p.job==='soul'){
  armillary(m,r,at,z,gem,low,true)
  return
 }
 if(staff||hammer){
  rail(0,[[9,3],[len-19,3,3,gold],[len-11,6,5],[len,0]],black)
  metal([at(12,0,3.35),at(len-24,0,3.6),at(len-18,0,4.2)],9)
  if(hammer)warHammer(m,r,at,len,z,gem,low,p.job===1)
  else armillary(m,r,at,z,gem,low,false)
 }else if(p.job==='shade'){
  // Curved fang dagger with a hooked guard.
  const curve=d=>-7*sin(PI*max(0,min(1,(d-12)/(len-12))))
  const edge=(d,k,w,h)=>at(d,k+curve(d),w,h)
  metal([edge(12,0,3,3),edge(20,0,6,3.4),edge(len*.55,0,6.4,3),edge(len*.8,0,4,2.2),edge(len,0,.15,.2)],76,1.51)
  loft([edge(16,1,1.6,3.8),edge(len*.55,1,1.8,3.5),edge(len*.85,0,.2)],gem,6)
  metal([at(12,-13,0),at(9,-7,2.6),at(12,0,5,5),at(10,7,2.6),at(16,12,0)],8)
  if(!low)loft([at(22,-5,.5),at(27,-11,1.8),at(33,-13,0)],gold,5)
  m.crystal(x+12*dx,y+12*dy,z+4.6,2.8,gem,r.clock)
  jewel(-15,0,2.6,gem)
 }else{
  const w=p.route==='heavy'?11:7
  loft([at(13,-17,0),at(10,-10,3),at(14,0,6),at(10,12,3),at(14,17,0)],gold,5)
  rail(0,[[12,3],[19,w+1,4,0x293867],[29,w,3,0x87c9e6],[len-17,w*.66,2,0xd1edff],[len,0]],gold,7)
  metal([at(17,0,w*.95,4),at(28,0,w*.985,3.7),at(len-18,0,w*.59,2.5),at(len-.4,0,.15,.2)],76,1.51)
  rail(0,[[17,2.4,4,0x28457b],[32,1.8,3.8,0x308fab],[len-18,1,2.8],[len-6,0]],gem,6)
  if(!low)for(const sign of [-1,1])rail(sign*w*.36,[[16,1.4,4],[25,1.1,3.5],[39,0]],0xefca82,5)
  for(const s of [-1,1])loft([at(12,0,3),at(17,8*s,3),at(23,11*s,1.4),at(32,13*s,0)],gold,5)
  metal([at(14,-21,0),at(13,-13,2.1),at(10,-6,4.4,4.2),at(15,0,7,6),at(10,6,4.4,4.2),at(13,13,2.1),at(14,21,0)],8)
  if(!low)for(const s of [-1,1])metal([at(19,s*5,2,4.3),at(26,s*6,2.35,3.9),at(42,s*4,1.1,3.3),at(56,s*2,.1)],8)
  m.crystal(x+16*dx,y+16*dy,z+5.2,3.45,gem,r.clock)
  ball(x+16*dx-.8,y+16*dy-1,z+7.5,1.3,1.3,.7,cream,7)
  if(!low)for(let i=0;i<3;i++)rail(0,[[33+7*i,.25,3.6],[35+7*i,1.4,3.8],[37+7*i,.25,3.5]],cream)
  rail(0,[[-17,0],[-13,4.5,4.5],[-10,1.9]],0xe2bc76)
  jewel(-14,0,2.8,gem)
  rail(-w*.54,[[17,0],[30,1,2.7],[len-14,.75],[len-5,0]],cream,4)
 }
}
export function drawModel(ctx,r,p,low,direct=false){
 if(p.studio){
  const device=studioDevice()
  if(device){
   try{
    const result=drawRig(ctx,r,p,p.inTown&&!p.preview&&!p.crowd?false:low,direct,device)
    p.renderer='webgl2'
    return result
   }catch{stopStudio()}
  }
  p.renderer='canvas'
 }
 return drawRig(ctx,r,p,low,direct,null)
}
function drawRig(ctx,r,p,low,direct,device){
 const m=canvasMesh(p.detail?p.pocket&&!device?4:3:p.preview&&(!p.compact||device)?2:!low,device),{loft,ball,cloth}=m,pal=looks[p.job], [coat,accent,,,gem]=pal
 const spec=appearance(p),dress=spec?.dress||0,light=dress===1,regalia=dress===2
 const [chest,waist,pelvis,armSize]=spec?.bodySize||[pal[5],pal[6],15,0]
 const job=p.job,theme=({blade:0,mage:1,soul:2,tech:3,shade:4,saint:5})[job]??[5,3,1,2][job]
 const cape=[11,13,14,15,12,11][theme],silk=[10,13,14,3,4,10][theme]
 const trim=theme===3?15:theme===4?4:theme===1?13:theme===2?14:8
 const hem=r.sweep??r.flow
 const civilian=typeof job==='number',slim=spec?spec.body===1:chest<=13,clock=r.clock,T=clock*.06,flow=r.flow
 const [X,Y]=r.hip,[nx,ny]=r.neck,N=low?8:p.detail&&p.pocket?10:p.pocket&&!device&&p.rotating?11:p.preview?16:12
 m.begin(r.yaw,spec?.dye,spec?r.flashLight:undefined)
 const pivot=cervical(r)
 const headPoint=(u,v)=>[pivot.x+u*cos(pivot.a)-v*sin(pivot.a),pivot.y+u*sin(pivot.a)+v*cos(pivot.a)]
 if(!p.detail)footwork(m,r,p,theme,spec,pelvis,slim,low,N)
 const chestAt=torsoLine(r)
 const W=waist+.85,D=chest+2,hipRadius=10.6+waist*.141
 const style=styles[theme]
 // The upper jacket has a fitted back, tucked waist and underarm volume.
 cloth([chestAt(-.29,7,10),chestAt(-.21,hipRadius,pelvis),chestAt(.04,hipRadius,pelvis),chestAt(.12,W,W+2)],spec?style[4]:7,N,true)
 const throat=slim?.936:1
 const skinTone=spec?.neckSkin||0xe3a07e
 cloth([[...headPoint(.63,-12.1),0,6.52*throat,5.97*throat],
  [...headPoint(.94,-9.6),0,5.79*throat,5.36*throat],
  [...headPoint(.45,-7.3),0,5.29*throat,5.18*throat],
  [pivot.x-.79,pivot.y-4,0,4.87*throat,4.77*throat],
  [pivot.x-.94,pivot.y-1.6,0,5.33*throat,5.36*throat],
  [nx-.76,ny+1.86,0,6.32*throat,6.82*throat],chestAt(.904,7.36,8.06),chestAt(.8,8,9)],m.softSkin(skinTone),N,true)
 const yoke=spec?fittedCoat(m,r,p,theme,spec,chestAt,low):null
 if(!spec)cloth([chestAt(-.055,hipRadius,pelvis),chestAt(.09,hipRadius,pelvis*.976),chestAt(.24,W,W+2),chestAt(.42,W+1.45,W+3.8),chestAt(.62,chest*.96,D),chestAt(.74,chest,D+.6),chestAt(.84,chest*.91,D+.9),chestAt(.92,chest*.72,D-.4),chestAt(.995,6,8)],theme,N,true,.05,coat)
 if(p.job==='tech'){
  cloth([[nx-18,ny+1,1,3,7],[nx-21,ny+6,1,8,13],[nx-22,ny+12,1,10,14],[X-18,Y-12,0,9,13],[X-16,Y-3,1,7,10],[X-16,Y,1,1]],3,N,true,.3,steel)
  for(const s of [-1,1]){
   const at=n=>[nx-20+(X-nx)*n,ny+12+(Y-ny-27)*n,s*12]
   loft([[...at(-.08),2.6],[...at(0),4,4,gold],[...at(.1),4.3,4,steel],[...at(.9),4,4,gold],[...at(1),4.3,4,black],[...at(1.05),2.2]],steel,8)
   loft([[...at(.12),1.2,4.2],[...at(.89),1.25,4.2]],gem,6)
  }
 }
 if(p.job==='mage'){
  for(const s of [-1,1])cloth([[nx-4,ny+5,9*s,3],[nx-8,ny+4,15*s,4.35],[nx-13,ny+2,17*s,3.04],[nx-18,ny-3,18*s,.15]],55,7,false,s)
 }
 // A panel is a strip of connected cross sections, hung from the spine
 // or belt. Wind and torsion reach the lower hem later than the attachment.
 const knight=p.job==='blade'||p.job==='saint'||p.job===2
 const wizard=r.mage||p.job===3||p.job===0
 const smith=p.job===1,stealth=p.job==='shade'
 mantle(m,r,p,theme,spec,pelvis,low)
 if(smith){
  // Curved leather apron following the chest and hips.
  const rows=[],hemLine=[]
  // Spine level, clearance in front of the torso and half width.
  const cut=[[.74,chest+2.2,9],[.6,chest+2.4,10],[.4,W+5,12],[.2,W+6,14],[0,18.5,15.5],[-.35,24,16.5],[-.7,28,17]]
  cut.forEach(([f,d,w],i)=>{
   const [cx,cy]=chestAt(f,0,0),row=[]
   for(let j=0;j<=6;j++){
    const v=j/6,k=v*2-1,pt=[cx+d-k*k*(f>0?8:6),cy,k*w]
    row.push([...pt,v,i/6])
    if(i===6)hemLine.push([...pt,.9])
   }
   rows.push(row)
  })
  m.panel(rows,57,0x6a3d2c)
  if(!low){
   loft(hemLine,gold,5)
   for(const s of [-1,1]){
    const [ax,ay]=chestAt(.74,0,0)
    loft([[ax+chest-5,ay,s*8,1.4],[nx+8,ny+3,s*11,1.4],[nx-6,ny+2,s*10,1.2]],0x4a2c22,5)
   }
  }
 }
 if(spec&&p.warden==null)hairstyle(m,r,spec,pivot,pal,low)
 if(p.route){insignia(m,r,p,low);ascendant(m,r,p,low)}
 if(spec)worn(m,r,p,theme,pivot,pelvis,(p.signet>>12&7)>=2?inlay[p.signet>>12&7]:gem,low)
 if(civilian&&p.citizen)trade(m,r,job,pelvis,low,p.dialogue)
 if(p.signet>>>20&255)talismans(m,r,p.signet>>>20&255,low)
 if(p.signet>>>28)brooch(m,r,p.signet>>>28,chestAt(.567,0,0),chest*.942,low)
 if(p.job===2){
  const color=pal[2],[hx,hy]=headPoint(-11,-23),L=78
  for(let i=0;i<3;i++){
   const h=[]
   for(let j=0;j<=7;j++){
    const u=j/7,lag=u*u
    h.push([hx-16*sin(u*2.2)-lag*((flow+hem)*L*.43+sin(T*1.5-u*6+i)*5.5+r.drag),
     hy+L*u*[.86,1.02,.93][i]-lag*flow*L*.44+u*4*sin(T*2-u*4+i),-5+i*5+(i-1)*u*3,
     (i===1?10:7)*(.35+sin(PI*u))*min(1,(1-u)*4),4])
   }
   cloth(h,instructorHair()||10,8,false,1.17,color)
  }
 }
 // Belts follow the pelvis, with a working clasp on the visible front.
 cloth([chestAt(-.073,15.51,pelvis+2.53),chestAt(-.024,15.15,pelvis+2.28),chestAt(.104,13.62,pelvis+.45)],spec?style[7]:theme===3?26:theme===4?31:theme===1?21:theme===2?22:15,N,true,.15)
 loft([chestAt(.091,13.97,pelvis+.87),chestAt(.112,13.78,pelvis+.55)],0xc99851,N,true)
 if(!low)loft([chestAt(-.058,15.58,pelvis+2.52),chestAt(-.07,15.72,pelvis+2.68)],0xe4b165,N,true)
 ball(X+15.2,Y-1,1.55,2.65,4.46,4.93,0xd19c56)
 m.crystal(X+17.1,Y-1,1.55,2.36,gem,r.clock)
 if(!low)for(const s of [-1,1]){
  loft([[X+14,Y-2,s*8,.62],[X+10,Y+2,s*14,.79],[X-2,Y+6,s*(pelvis+3.46),.62],[X-12,Y+2,s*13,.53]],gold,4)
  ball(X-2,Y+6.5,s*(pelvis+3.61),1.22,2.17,1.49,gem)
 }
 // Only scarf-wearers have loose ribbons. The anchor stays inside the collar.
 if(p.job==='blade'||stealth||p.job===0||p.job===3)for(let i=0;i<2;i++){
  const L=(p.citizen?30:47)+i*14+(flow*.26+hem*.74)*46,tail=[]
  for(let k=0;k<=9;k++){
   const u=k/9
   const swell=sin(T*2.03-u*7.52+i*1.73),flutter=sin(T*3.57-u*9.26+i)
   const step=sin(r.phase*4*PI-u*6+i)*flow
   tail.push([nx-6-u*L+u*(3.13*swell+4*step),ny+2+u*(52-(flow+hem)*23)+u*(9.74*swell+flutter*2.9+4.1*step)+r.drag*.67*u,i*10-8+(r.twist||0)*u*24+u*(r.hairTurn||0)*1.4+swell*3.11*u,
    k===9?0:4.7-i+sin(u*3)*2,1.7,k===7?gold:accent])
  }
  cloth(tail,spec?style[0]:theme===0||theme===4?31:14,8,false,1.3,accent)
 }
 // Padded undercollar covers the back of the neck across the whole turn.
 if(spec)neckline(m,r,p,theme,spec,pivot,low,gem,yoke)
 else{
 const collar=job==='blade'||stealth?31:smith?7:cape
 cloth([[nx-3,ny-12,0,5.75,7.4],[nx-3,ny-7,0,6.6,8.7],[nx-4,ny-3,0,7.2,9.1]],collar,N,true,.76,accent)
 cloth([[pivot.x-2,pivot.y-5.1,0,7.35,8.3],[nx-2,ny-4,0,9.55,11.7],[nx-1,ny+1,0,11.4,13],[nx+1,ny+4,0,12.4,14],[nx+5,ny+9,0,8.1,10],[nx+10,ny+12,0,4,5]],collar,N,true,.5,accent)
 if(!smith){
  ball(nx+12.7,ny+8,4,2.4,3.75,3.42,0xd4a15c)
  m.crystal(nx+14.5,ny+8,4,2.28,gem,r.clock)
  if(!low)ball(nx+15.75,ny+6.85,4.8,.53,.78,.62,cream,6)
 }
 }
 if((p.signet&128)&&!low){
  const [u,v]=chestAt(.68,0,0)
  for(const s of [-1,1])loft([[nx+6,ny+4,s*11,.62],[u+chest*.87,v-3,s*7,.67],[u+chest+1,v+4,0,.62]],gold,5)
  ball(u+chest+1,v+4,0,1.6,3,2.4,gem,7)
 }
 if(p.warden!=null)helm(m,r,p,pivot,low)
 else if(!visage(m,r,p,low))portrait(m,r,p,pal,low)
 for(const s of [-1,1]){
  const [root,b,d]=s===1?r.arm:r.other
  const shoulderZ=root[2],elbowZ=b[2],tip=d[2]
  const rad=armSize||(slim?5.3:smith?8:6.25),axis=s*.94
  const upper=(t,w,h=w)=>at(root,b,t,shoulderZ+(elbowZ-shoulderZ)*t,w,h)
  const lower=(t,w,h=w)=>at(b,d,t,elbowZ+(tip-elbowZ)*t,w,h)
  const z=shoulderZ,forearm=spec?[77,65,66,67,68,69][theme]:pattern(theme)[8]
  // Cap, sleeve, forearm and glove share the same elbow centre. The rear
  // bracer follows the grip through depth, including two-handed wind-ups.
  const wool=spec?style[1]:theme===3?26:theme===4?30:theme===0?7:silk
  const roll=Math.min(1,Math.max(0,1-Math.hypot(d[0]-root[0],d[1]-root[1])/57))
  const sleeve=[upper(-.06,rad*.58),upper(.13,rad+1.52),upper(.39,rad+1.16),upper(.67,rad+.48)]
  if(!low&&spec){
   // The elbow crease compresses as the grip bends towards the shoulder.
   const crease=.777+roll*.044
   sleeve.push(upper(crease,rad*(1.05+.138*roll)),upper(crease+.059,rad*.96),upper(.923,rad*(1.04+.07*roll)))
  }
  sleeve.push(upper(1,rad*.893),lower(.14,rad*.984),lower(.32,rad+.31),lower(.68,4.52),lower(1,3.8))
  cloth(sleeve,wool,N,false,axis,coat)
  const [u,v]=root,R=(rad+(light?1.18:civilian&&!smith?.6:knight?3.5:job==='tech'?2.65:1.55)+((p.signet&16)?.64:0))*(s<0&&job==='blade'?.86:1)
  const plate=spec?style[2]:knight?(theme===5?27:20):forearm
  if(spec)pauldrons(m,r,p,theme,s,R,root,b,upper,plate,low,N,gem)
  else{
  const cap=(dx,dy,w,h=w)=>[u+dx*R,v+dy*R,z,w*R,h*R]
  cloth([cap(-.16,-.98,.09),cap(-.17,-.87,.52,.56),cap(-.09,-.62,.87,.82),cap(-.025,-.29,1,1.02),cap(.04,.04,1.04,1.07),cap(.08,.27,1.02,1.05),cap(.08,.49,.79,.87)],plate,N,true,s*1.17,coat)
  if((knight||job==='tech')&&!civilian){
   cloth([upper(.08,R*.78,R*.89),upper(.25,R*.94,R*.98),upper(.43,R*.88,R*.94),upper(.55,R*.67,R*.77)],knight?8:26,N,false,axis)
   loft([upper(.39,R*.915,R*.96),upper(.435,R*.913,R*.95)],gold,N)
  }
  if(!low)loft([cap(.05,.13,1.046,1.083),cap(.07,.22,1.055,1.08)],0xd7ae68,N,true)
  if((p.signet&16)&&!light){
   cloth([[u-2,v-R*.62,z,1.6,R*.76],[u-7,v-R*.49,z,R*.74,R*.88],[u-12,v-R,z,1.7,2.1],[u-16,v-R*1.33,z,.1]],plate,8,false,axis)
  }
  if((knight||job==='tech')&&!civilian){
   const Z=z+s*(R+.4)
   if(!low)loft([[u-9,v-6,Z-s*4,.1],[u-5,v-1,Z-s*1.2,1.4],[u,v+2,Z,.6],[u+8,v-2,Z-s*2,.1]],gold,6)
   ball(u,v-.4,Z,2.55,3.5,1.3,gold)
   m.crystal(u,v-.4,Z+s*1.05,1.95,gem,r.clock)
  }
  }
  if(!light&&wizard){
   const f=theme===1?11:9
   cloth([upper(.18,rad+1),upper(.53,f*.81),upper(.79,f),[b[0]-4,b[1]+4,elbowZ,6.2],[b[0]-9-flow*6,b[1]+16+(r.toss||0)*.45,elbowZ,.1]],spec?style[6]:pattern(theme)[5],N,false,axis)
  }
  const gauntlet=slim?.93:1
  cloth([lower(.12,rad*.91),lower(.21,7.18*gauntlet),lower(.36,7*gauntlet),lower(.62,5.55*gauntlet),lower(.84,4.8*gauntlet),lower(.91,4.92*gauntlet)],forearm,N,false,axis)
  if(!low)for(const t of [.22,.82])loft([lower(t,(t<.5?7.34:5.1)*gauntlet),lower(t+.032,(t<.5?7.28:5.19)*gauntlet)],0xe4b165,8)
  const grip=s===1?(!civilian||r.tool):!civilian&&(job==='saint'||p.route==='twin'||job==='shade'&&p.route!=='trapper')
  if(grip&&!p.detail)equipment(m,r,p,pal,s<0,tip,low)
  const [hx,hy]=d,glove=civilian?skin:0x282337
  if(p.dialogue&&civilian&&s<0){
   const tilt=.75-.98*p.gesture
   const hand=(x,y,z,w,h=w)=>[hx+x*cos(tilt)-y*sin(tilt),hy+x*sin(tilt)+y*cos(tilt),tip+z,w,h]
   loft([hand(-4,0,0,3.8,4),hand(1,0,0,3.1,4.7),hand(5,-.4,0,2.4,4.1)],skin,10)
   for(let j=0;j<4;j++){
    const z=2.1*j-3.1,L=[12,13,12,10][j],bend=j*.68-1.6
    loft([hand(3,0,z,1.4),hand(7,bend,z,1.24),hand(L-1,bend*1.6-1.2,z*1.3,1),hand(L,bend*1.6-1.6,z*1.3,.52)],j%2?0xf0b089:skin,7)
   }
   loft([hand(-1,0,3,1.9),hand(3,-3,4,1.8),hand(6,-6,4,1.24),hand(6.6,-7,4,.65)],skin,7)
   continue
  }
  ball(hx,hy,tip,4.65,5.4,4.8,glove,8)
  if(low){ball(hx+3.45,hy-2.2,tip+s*3.9,1.9,2.95,1.7,glove,5);continue}
  const support=s<0&&r.support>.48,closed=grip||support
  const a=closed?(s>0||support?r.a:r.offAngle):Math.atan2(hy-b[1],hx-b[0])-PI*.5+(r.wrist||0)
  const open=!closed&&(r.mage||p.inTown)&&!p.stun
  const palm=(u,v,w,rad,h)=>[hx+cos(a)*u-sin(a)*v,hy+sin(a)*u+cos(a)*v,tip+s*w,rad,h||rad]
  if(!civilian){
   // The knuckle plate wraps the palm; all fingers now pivot with the wrist.
   cloth([palm(0,-4,2.9,1.9,1.6),palm(0,-2,3.9,4.25,1.3),palm(0,1.9,4,4.45,1.1),palm(0,3.4,4,2.9,.95)],forearm,8,false,axis)
   if(p.signet&32)m.crystal(hx,hy,tip+s*5.25,1.6,gem,r.clock)
  }
  for(let i=0;i<4;i++){
   const off=i*2.15-3.1,len=closed?4.25:open?6.6+sin(i)*1.62:5.2+sin(i)*1.12
   const curl=open?.72+.54*sin(T+i*.39)+(r.mage?.75*r.stance:0):3.1
   loft([palm(off,.8,4,1.19),palm(off,3.2,4.36,1.21),
    palm(off*(open?1.12:1),len,4.3-curl*.44,1.1),palm(off*(open?1.2:1),len+1.2,3.8-curl,.91),palm(off,len+.65,3.04-curl,.46)],civilian?skin:i%2?0x534969:0x39314d,6)
  }
  loft([palm(3.1,-2.4,2.2,2.05),palm(4.7,-.6,2.4,1.8),palm(open?6.1:4.7,2.9,1.5,1.54),palm(open?6.35:3.6,4.2,.7,.76)],glove,7)
 }
 palmLight(m,r,p,low)
 return m.end(ctx,p.frame,direct,p.echo)
}
