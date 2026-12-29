import {appearance} from './materials.js'
import {hairstyle} from './hair.js'
import {insignia,talismans,helm} from './insignia.js'
import {colors} from '../../config/armory.js'
const inlay=colors.map(c=>parseInt(c.slice(1),16))
import {cervical} from './skull.js'
import {visage} from './visage.js'
import {canvasMesh} from './mesh.js'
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
  const tip=pt(end,h+(masc&&!front?-10:0),z*16,.14)
  if(masc&&!front){tip[0]-=9+4*sin(11*i);tip[1]-=5}
  if(front)tip[0]+=sin(T+i)*.76
  const lock=pt(15*u-5-flow*length*.22,-14+length*.21,z*16.5,6.6,5)
  if(!front&&!masc)loft([top,mid,root,lock,tip],i%3?hair:shine,6,true)
  else loft([top,mid,root,tip],i%4?hair:shine,low?4:6,true)
 }
 for(let i=0;i<6;i++){
  const z=(i-2.5)*5.5,d=i%3
  const peak=p.job==='blade'||p.job==='tech'
  loft([pt(-7,-40,0,3),pt(-3,-41-d*2,z*.7,6,6),pt(9,-36-d,z,6,4.7),pt(18-abs(z)*.29,-28,z,4,3.8),pt(18-abs(z)*.35+sin(T+i),-19-d*2.9,z-2,.1)],i%3?hair:shine,5,true)
  if(peak)loft([pt(-2,-30,z*.85,6),pt(-10,-36,z*.86,7,5),pt(-23-d*5,-39-d*4,z,.15)],i%2?hair:shine,5)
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
 const gem=tier>=2?inlay[tier]:pal[4]
 const arm=other?r.other:r.arm
 const [x,y]=arm[2],a=other?r.a+1.9:r.a,dx=cos(a),dy=sin(a)
 const at=(d,k,w,h=w,color)=>[x+d*dx-k*dy,y+d*dy+k*dx,z,w,h,color]
 const rail=(j,list,c,n=6)=>loft(list.map(([d,w,h,color])=>at(d,j,w,h,color)),c,n)
 const metal=(nodes,tile=8,axis=.86)=>m.cloth(nodes,tile,10,false,axis,gold)
 const jewel=(d,k,size,c)=>{
  const [u,v]=at(d,k)
  m.crystal(u,v,z,size,c,r.clock)
 }
 if(!other&&level>0){
  // Engraved weapon pommel, up to three inlaid jewels at +1, +5 and +10.
  for(let i=0;i<1+(level>=5)+(level>=10);i++){
   const [u,v]=at(-4.2-i*4.25,0)
   ball(u,v,z+4.4,1.7,1.7,1.2,gold,6)
   ball(u,v,z+5.25,1.2,1.2,1.2,gem,6)
  }
 }
 if(p.job==='saint'&&other){
  m.cloth([[x,y-34,z,.1],[x,y-27,z,15,7],[x,y-18,z,21,9],[x,y+4,z,17,8],[x,y+19,z,11,6],[x,y+34,z,.2]],5,12,true,-.48)
  for(const s of [-1,1])loft([[x,y-34,z,.3],[x+s*18,y-23,z,1.3],[x+s*16,y+7,z,1],[x,y+34,z,.2]],gold,6)
  if(p.route==='guard'){
   for(const s of [-1,1]){
    metal([[x,y-44,z,.1],[x+19*s,y-27,z,5,8],[x+23*s,y-17,z,5,7],[x+18*s,y+12,z,4,6],[x,y+43,z,.1]])
    loft([[x,y-39,z-4,.2],[x+s*21,y-20,z-6,1.1],[x+s*16,y+12,z-6,1.2],[x,y+42,z,.1]],gold,6)
   }
   metal([[x,y-29,z-7,.1],[x,y-16,z-10,4,2],[x,y-4,z-10,8,2],[x,y+22,z-6,.1]])
   m.crystal(x,y-7,z-12,5.25,gem,r.clock)
  }
  return
 }
 if(p.route==='trapper'){
  // A recurved crossbow. Both limbs, nocked bolt and string follow the
  // weapon axis and release together at the authored contact frame.
  const pull=p.cast?min(1,max(0,(6-p.cast.t)/5)):.74,back=21-16*pull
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
  metal([at(31,0,7,7),at(47,0,8,7.8),at(80,0,7.5,7.4),at(93,0,7.5,7.4)],9)
  for(let i=0;i<5;i++)rail(0,[[36+11*i,7.9],[38+11*i,7.9]],i%2?steel:0xb5844e)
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
  for(const s of [-1,1])loft([at(5,0,1.4),at(16,s*17,2.8),at(38,s*23,3.8),at(54,s*12,2.2),at(61,0,1)],gold,6)
  for(const side of [-1,1])metal([at(9,0,1),at(22,side*14,3.8),at(34,side*19,3),at(48,side*15,2),at(64,0,0)],14)
  jewel(31,0,10,gem);jewel(62,0,3.6,cream)
  for(const side of [-1,1]){
   const u=side*Math.cos(r.clock*.04),v=side*Math.sin(r.clock*.04)
   const [a,b]=at(31+u*13.4,v*13.4)
   m.crystal(a,b,z+u*4,2.05,gem,r.clock)
   metal([at(12,side*3,1),at(17,side*8,2.05),at(26,side*8,.1)],8)
  }
  return
 }
 if(staff||hammer){
  rail(0,[[9,3],[len-19,3,3,gold],[len-11,6,5],[len,0]],black)
  if(hammer){
   metal([at(len-8,-22,2),at(len-8,-20,13,11),at(len-8,-13,13,11),at(len-8,0,9,10),at(len-8,13,13,11),at(len-8,20,13,11),at(len-8,22,1)],5)
   for(const s of [-1,1])loft([at(len-8,s*14,13,12),at(len-8,s*17,13,12)],0xd3a255,8)
  }
  else for(const s of [-1,1])loft([at(len-15,0,2),at(len-4,s*12,3.7),at(len+6,s*13,1.9),at(len+14,s*7,0)],gold,5)
  metal([at(12,0,3.35),at(len-24,0,3.6),at(len-18,0,4.2)],9)
  for(const s of [-1,1])metal([at(len-26,0,1),at(len-11,s*5,3),at(len+1,s*16,1.6),at(len+18,s*8,0)],8)
  jewel(len,0,8,gem)
  if(staff)for(const side of [-1,1]){
   metal([at(len-11,side*1,.4),at(len-5,side*10,3.4),at(len+5,side*11,2.1),at(len+14,side*7,.1)],13)
   const [u,v]=at(len+6,side*12)
   m.crystal(u,v,z,2.38,gem,r.clock)
  }
 }else{
  const w=p.route==='heavy'?11:p.job==='shade'?5:7
  loft([at(13,-17,0),at(10,-10,3),at(14,0,6),at(10,12,3),at(14,17,0)],gold,5)
  rail(0,[[12,3],[19,w+1,4,0x293867],[29,w,3,0x87c9e6],[len-17,w*.66,2,0xd1edff],[len,0]],gold,7)
  rail(0,[[17,2.4,4,0x28457b],[32,1.8,3.8,0x308fab],[len-18,1,2.8],[len-6,0]],gem,6)
  for(const sign of [-1,1])rail(sign*w*.36,[[16,1.4,4],[25,1.1,3.5],[39,0]],0xefca82,5)
  for(const s of [-1,1])loft([at(12,0,3),at(17,8*s,3),at(23,11*s,1.4),at(32,13*s,0)],gold,5)
  metal([at(14,-21,0),at(13,-13,2.1),at(10,-6,4.4,4.2),at(15,0,7,6),at(10,6,4.4,4.2),at(13,13,2.1),at(14,21,0)],8)
  for(const s of [-1,1])metal([at(19,s*5,2,4.3),at(26,s*6,2.35,3.9),at(42,s*4,1.1,3.3),at(56,s*2,.1)],8)
  m.crystal(x+16*dx,y+16*dy,z+5.2,3.45,gem,r.clock)
  ball(x+16*dx-.8,y+16*dy-1,z+7.5,1.3,1.3,.7,cream,7)
  for(let i=0;i<3;i++)rail(0,[[33+7*i,.25,3.6],[35+7*i,1.4,3.8],[37+7*i,.25,3.5]],cream)
  rail(0,[[-17,0],[-13,4.5,4.5],[-10,1.9]],0xe2bc76)
  jewel(-14,0,2.8,gem)
  rail(-w*.54,[[17,0],[30,1,2.7],[len-14,.75],[len-5,0]],cream,4)
 }
}
export function drawModel(ctx,r,p,low,direct=false){
 const m=canvasMesh(p.preview&&!p.compact?2:!low),{loft,ball,cloth}=m,pal=looks[p.job], [coat,accent,,,gem]=pal
 const spec=appearance(p),dress=spec?.dress||0,light=dress===1,regalia=dress===2
 const [chest,waist,pelvis,armSize]=spec?.bodySize||[pal[5],pal[6],15,0]
 const job=p.job,theme=({blade:0,mage:1,soul:2,tech:3,shade:4,saint:5})[job]??[5,3,1,2][job]
 const cape=[11,13,14,15,12,11][theme],silk=[10,13,14,3,4,10][theme]
 const trim=theme===3?15:theme===4?4:theme===1?13:theme===2?14:8
 const hem=r.sweep??r.flow
 const civilian=typeof job==='number',slim=spec?spec.body===1:chest<=13,clock=r.clock,T=clock*.06,flow=r.flow
 const [X,Y]=r.hip,[nx,ny]=r.neck,N=low?8:p.preview?16:12
 m.begin(r.yaw,spec?.dye)
 const pivot=cervical(r)
 const headPoint=(u,v)=>[pivot.x+u*cos(pivot.a)-v*sin(pivot.a),pivot.y+u*sin(pivot.a)+v*cos(pivot.a)]
 for(const s of [-1,1]){
  const i=s===1?0:1,[a,b,d]=i?r.back:r.front,z=s*(pelvis*.56+1.65*r.stance)
  const boot=(r.feet[i][2]||0)*.017453
  const spread=s*(p.inTown?6:3)*(r.stance||0)+(r.sway[2]||0)*-.6
  const shoe=(u,v,w,h)=>[d[0]+u*cos(boot)-v*sin(boot),d[1]+u*sin(boot)+v*cos(boot),z+spread*(1+u*.061),w,h]
  // Continuous soft inner layer and overlapping greaves, separate heel and toe box.
  const width=(slim?9.1:10.3)*(spec?.width||1)
  cloth([at(a,b,-.06,z,6),at(a,b,.12,z,width,8.2),at(a,b,.31,z,width*.99,8.4),at(a,b,.52,z,width*.83,7.3),at(a,b,.82,z,6.2),[...b,z,5.9],at(b,d,.23,z,6.4),at(b,d,.5,z+spread*.27,5.1)],7,N,false,.7)
  cloth([at(a,b,.36,z,width*.99,8.5),at(a,b,.48,z,width*.92,7.6)],9,N,false,.9)
  cloth([at(a,b,.81,z,6.6),at(a,b,.94,z,7.6),[...b,z,7.3],at(b,d,.14,z,7.8),at(b,d,.39,z,7.2),at(b,d,.67,z+spread*.55,5.6),at(b,d,.85,z+spread*.9,5.1),at(b,d,1,z+spread,5.5)],9,N,false,.7)
  cloth([[b[0]+4,b[1]-9,z,.1],[b[0]+5.5,b[1]-4,z,3.8,5.7],[b[0]+6,b[1]+1,z,3.5,6.1],[b[0]+5.4,b[1]+6,z,2.1,4],[b[0]+5,b[1]+11,z,.4]],trim,N,true,.55)
  if(!low)for(const u of [.73,.87])loft([at(b,d,u,z+spread*u,5.65,5.55),at(b,d,u+.025,z+spread*u,5.75,5.7)],u===.73?0xc1975c:steel,8)
  cloth([shoe(-6,3,2.5,3),shoe(-5,1,6.9,5.4),shoe(0,0,8.8,5.8),shoe(5,2,6.3,5.8),shoe(10,4,4.3,5.5),shoe(16,5.3,3.25,4.4),shoe(19,5.8,1.3,1.4)],9,N,false,.85)
  loft([shoe(-6,7.8,2.2,5),shoe(1,8.2,1.85,5.3),shoe(8,8.4,1.65,5.7),shoe(17,8.2,1.6,5),shoe(19,6,1,2)],0x292034,8)
  if(!low)loft([shoe(10,2,.25,3),shoe(14,3,.6,5),shoe(19,5,.3,1)],0xc89b5c,6)
 }
 const chestAt=(v,w,h,c)=>{
  const q=at(r.hip,r.neck,v,r.sway[2]*(1-v),w,h,c)
  // Lumbar curve blends into the rib cage; keep both attachment points fixed.
  if(v>0&&v<1)q[0]-=sin(v*PI)*(.94+2.7*sin(r.pitch))+sin(v*PI*2)*.74
  return q
 }
 const W=waist+.85,D=chest+2,hipRadius=10.6+waist*.141
 // The upper jacket has a fitted back, tucked waist and underarm volume.
 cloth([chestAt(-.29,7,10),chestAt(-.21,hipRadius,pelvis),chestAt(.04,hipRadius,pelvis),chestAt(.12,W,W+2)],7,N,true)
 loft([chestAt(.8,8,9),[nx,ny+2,0,6.9,7.1],[pivot.x,pivot.y-3,0,6.2,6.1],[...headPoint(1.2,-7),0,6.45,6.2],[...headPoint(1,-13),0,8,7.6]],spec?.neckSkin||0xe3a07e,N,true)
 cloth([chestAt(-.055,hipRadius,pelvis),chestAt(.09,hipRadius,pelvis*.976),chestAt(.24,W,W+2),chestAt(.42,W+1.45,W+3.8),chestAt(.62,chest*.96,D),chestAt(.74,chest,D+.6),chestAt(.84,chest*.91,D+.9),chestAt(.92,chest*.72,D-.4),chestAt(.995,6,8)],theme,N,true,.05,coat)
 if(p.job==='tech'){
  cloth([[nx-18,ny+1,1,3,7],[nx-21,ny+6,1,8,13],[nx-22,ny+12,1,10,14],[X-18,Y-12,0,9,13],[X-16,Y-3,1,7,10],[X-16,Y,1,1]],3,N,true,.3,steel)
  for(const s of [-1,1]){
   const at=n=>[nx-20+(X-nx)*n,ny+12+(Y-ny-27)*n,s*12]
   loft([[...at(-.08),2.6],[...at(0),4,4,gold],[...at(.1),4.3,4,steel],[...at(.9),4,4,gold],[...at(1),4.3,4,black],[...at(1.05),2.2]],steel,8)
   loft([[...at(.12),1.2,4.2],[...at(.89),1.25,4.2]],gem,6)
  }
 }
 if(p.job==='soul'){
  for(const s of [-1,1])cloth([[nx-4,ny-19,13*s,2],[nx-11,ny-28,14*s,3],[nx-19,ny-34,18*s,0]],14,8,true,.8)
 }
 if(p.job==='mage'){
  for(const s of [-1,1])loft([[nx,ny+6,10*s,6],[nx-14,ny-3,19*s,5],[nx-23,ny-10,23*s,0]],accent,5,true)
 }
 if(p.job==='saint')for(const s of [-1,1])for(let i=0;i<3;i++){
  loft([[nx-4,ny+9,13*s,4],[nx-15,ny+3+i*5,18*s,5],[nx-34+i*2,ny-12+i*9,19*s,0]],i===1?gold:cream,5)
 }
 // A panel is a strip of connected cross sections, hung from the spine
 // or belt. Wind and torsion reach the lower hem later than the attachment.
 const knight=p.job==='blade'||p.job==='saint'||p.job===2
 const wizard=r.mage||p.job===3||p.job===0
 const smith=p.job===1,stealth=p.job==='shade'
 const velvet=0x291e3d,lining=p.job==='blade'?0x323457:stealth?0x64162d:accent
 function drape(side,rootX,rootY,z,length,spread,width,base,lining,phase){
  const sections=[],piping=[]
  for(let i=0;i<8;i++){
   const u=[0,.18,.39,.61,.77,.81,.91,1][i]
   const f=u*(.4+.6*u),wind=f*((flow+(hem-flow)*u)*length*.84+r.drag*1.15)
   const wave=sin(T*1.3-u*4.8+phase)+.44*flow*sin(T*2.7-u*6+phase)+(r.toss||0)*u*.18
   const x=rootX+u*spread-wind+wave*4.3*f+1.7*side*u
   const y=rootY+length*(u-(flow+hem)*.21*f)+f*(4*wave+3*sin(T-u*6+phase))
   const Z=side*(z+u*5.7+wave*u*2)+u*u*(r.twist||0)*35
   const rad=width*[.36,.62,.85,1,.96,.96,.73,.02][i]
   sections.push([x,y,Z,rad,2.4,i===4?gold:i>4?lining:base])
   if(!low||i%2===0)piping.push([x+rad*.67,y,Z+side*2.15,i===7?.1:i===3?.62:.35])
  }
  cloth(sections,phase===1.3?cape:phase===0?silk:theme===0?12:trim,N,true,side*1.23,base)
  if(!low||side>0)loft(piping,phase>1?0xaf824b:0xdeae67,4)
 }
 for(const s of [-1,1]){
  const skirt=light?(stealth?28:34):(wizard?75:stealth?42:knight?63:36)+(slim?5:0)
  drape(s,X-5,Y-4,pelvis-5,skirt+4*s,light?-13:-23,slim?16:14,coat,lining,0)
  drape(s,X+(slim?6:4),Y-5,pelvis-2,skirt*(s>0?.69:.53),slim?-2:-7,slim?10:9,coat,accent,2)
  if(regalia||!light&&(knight||wizard||stealth))drape(s,nx-10,ny+6,5,regalia?123:knight?113:stealth?87:99,-41,regalia?23:18,s>0?lining:velvet,coat,1.3)
  if(regalia)drape(s,nx-9,ny+9,13,91,-47,11,accent,coat,2.4)
  if(slim&&!light)drape(s,X+6,Y-3,pelvis-3,skirt*.42,3,7,lining,coat,.67)
 }
 if(smith&&!p.dialogue){
  loft([[nx+12,ny+14,0,2,12],[X+14,Y-2,0,4,14,gold],[X+15,Y+2,0,5,15,0x6a3d2c],[X+17,Y+33,0,3,17,gold],[X+17,Y+36,0,2,17]],0x522f2e,8,true)
 }
 if(spec&&p.warden==null)hairstyle(m,r,spec,pivot,pal,low)
 if(p.route)insignia(m,r,p,low)
 if(p.signet>>>20)talismans(m,r,p.signet>>>20,low)
 if(p.job===2){
  const color=pal[2],[hx,hy]=headPoint(-11,-23),L=78
  for(let i=0;i<3;i++){
   const h=[]
   for(let j=0;j<=7;j++){
    const u=j/7,lag=u*u
    h.push([hx-16*sin(u*2.2)-lag*((flow+hem)*L*.43+sin(T*1.5-u*6+i)*5.5+r.drag),
     hy+L*u*(.85+.08*i)-lag*flow*L*.44+u*4*sin(T*2-u*4+i),-5+i*4,
     (i===1?10:6)*(.35+sin(PI*u))*min(1,(1-u)*5),4])
   }
   cloth(h,stealth?6:job==='soul'?10:13,8,false,1.17,color)
  }
 }
 // Belts follow the pelvis, with a working clasp on the visible front.
 cloth([chestAt(-.073,13.2,pelvis+.5),chestAt(.007,13.4,pelvis+.7),chestAt(.10,12.9,pelvis+.3)],15,N,true,.15)
 loft([chestAt(.104,12.84,pelvis+.2),chestAt(.117,12.73,pelvis+.1)],0xb9884b,N,true)
 ball(X+13,Y-1,2,2,3.6,4.1,0xd19c56)
 ball(X+14.2,Y-1,2,1.3,2.3,2.6,0x3c2731)
 if(!low)for(const s of [-1,1]){
  loft([[X+10,Y-2,s*9,.65],[X+7,Y+4,s*14,.55],[X-2,Y+7,s*16,.65],[X-12,Y+3,s*12,.5]],gold,4)
  ball(X-3,Y+7,s*16,1.4,2.8,1.35,gem)
 }
 // Only scarf-wearers have loose ribbons. The anchor stays inside the collar.
 if(p.job==='blade'||stealth||p.job===0||p.job===3)for(let i=0;i<2;i++){
  const L=(p.citizen?30:47)+i*14+(flow*.26+hem*.74)*46,tail=[]
  for(let k=0;k<=9;k++){
   const u=k/9
   tail.push([nx-6-u*L,ny+2+u*(53-(flow+hem)*26)+u*9*sin(T*2.4-u*6+i)+r.drag*.67*u,i*10-8+(r.twist||0)*u*24,
    k===9?0:4.7-i+sin(u*3)*2,1.7,k===7?gold:accent])
  }
  cloth(tail,theme===0||theme===4?6:14,8,false,1.3,accent)
 }
 // Padded undercollar covers the back of the neck across the whole turn.
 const collar=job==='blade'||stealth?6:smith?7:cape
 cloth([[nx-3,ny-12,0,5.75,7.4],[nx-3,ny-7,0,6.6,8.7],[nx-4,ny-3,0,7.2,9.1]],collar,N,true,.76,accent)
 cloth([[pivot.x-2,pivot.y-5.5,0,7.4,8.3],[nx-2,ny-4,0,9.55,11.7],[nx-1,ny+1,0,11.4,13],[nx+1,ny+4,0,12.4,14],[nx+5,ny+9,0,8.1,10],[nx+10,ny+12,0,4,5]],collar,N,true,.5,accent)
 if(!smith){
  ball(nx+12.7,ny+8,4,2.4,3.75,3.42,0xd4a15c)
  m.crystal(nx+14.5,ny+8,4,2.28,gem,r.clock)
  if(!low)ball(nx+15.75,ny+6.85,4.8,.53,.78,.62,cream,6)
 }
 if((p.signet&128)&&!low){
  const [u,v]=chestAt(.68,0,0)
  for(const s of [-1,1])loft([[nx+6,ny+4,s*11,.62],[u+chest*.87,v-3,s*7,.67],[u+chest+1,v+4,0,.62]],gold,5)
  ball(u+chest+1,v+4,0,1.6,3,2.4,gem,7)
 }
 if(p.warden!=null)helm(m,r,p,pivot,low)
 else if(!visage(m,r,p,low))portrait(m,r,p,pal,low)
 for(const s of [-1,1]){
  const [,b,d]=s===1?r.arm:r.other,z=s*(chest+3.45+(r.flare||0))
  const rear=job==='blade'?-18-5*(r.stance||0):-16
  const tip=s===1?18+(r.mage?12*r.stance:0):rear+(18-rear)*(r.support||0)
  const root=s===1?r.arm[0]:r.other[0]
  const rad=armSize||(slim?5.3:smith?8:6.25),axis=s*.94
  // Sleeve, inner elbow and wrist taper independently around the same skeleton.
  cloth([[...root,z,rad+.3],at(root,b,.24,z,rad+1.5),at(root,b,.44,z,rad+.8),at(root,b,.67,z,rad),at(root,b,.88,z,rad*.81),[...b,z,rad*.79],at(b,d,.13,z,rad*.95),at(b,d,.38,z,rad+.25),at(b,d,.82,tip,3.9),[...d,tip,3.6]],theme===0?10:theme===3?7:silk,N,false,axis,coat)
  const [u,v]=root,R=rad+(light?1.2:knight?3.35:1.65)+((p.signet&16)?.65:0)
  cloth([[u-1,v-R*.93,z,1.8],[u-1.6,v-R*.79,z,R*.62,R*.67],[u-1,v-R*.46,z,R*.89,R*.89],[u,v,z,R,R],[u+.3,v+R*.36,z,R*1.03,R+.35],[u+.3,v+R*.58,z,R-.2,R-.2]],trim,N,true,axis,coat)
  loft([[u,v+R*.39,z,R+.76,R+.85],[u,v+R*.49,z,R+.79,R+.89]],0xd7ae68,N,true)
  if(p.signet&16){
   cloth([[u-2,v-R*.62,z,1.6,R*.76],[u-7,v-R*.49,z,R*.95,R*.92],[u-13,v-R,z,1.8,2.5],[u-19,v-R*1.38,z,.1]],8,8,false,axis)
  }
  if(knight||job==='tech'){
   const Z=z+s*(R+.4)
   loft([[u-9,v-6,Z-s*4,.1],[u-5,v-1,Z-s*1.2,1.4],[u,v+2,Z,.6],[u+8,v-2,Z-s*2,.1]],gold,6)
   ball(u,v-.4,Z,2.55,3.5,1.3,gold)
   ball(u,v-.4,Z+s*1.1,1.95,2.6,1,gem)
  }
  if(!light&&(wizard||stealth))cloth([[...root,z,rad+1],at(root,b,.53,z,8.4),at(root,b,.7,z,9.3),[b[0]-4,b[1]+4,z,6.2],[b[0]-9,b[1]+16,z,.1]],cape,N,false,axis)
  cloth([at(b,d,.15,z,5.65),at(b,d,.24,z,7.25),at(b,d,.38,z,6.9),at(b,d,.63,z*.4+tip*.6,5.4),at(b,d,.83,tip,4.6),at(b,d,.87,tip,4.9)],knight?8:9,N,false,axis)
  if(!low)for(const t of [.2,.78])loft([at(b,d,t,t<.5?z:tip,t<.5?7.3:5),at(b,d,t+.032,t<.5?z:tip,t<.5?7.5:5.1)],0xe4b165,8)
  const grip=s===1?(!civilian||r.tool):!civilian&&(job==='saint'||p.route==='twin'||job==='shade'&&p.route!=='trapper')
  if(grip)equipment(m,r,p,pal,s<0,tip,low)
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
  const a=closed?(s>0||support?r.a:r.a+1.9):Math.atan2(hy-b[1],hx-b[0])-PI*.5
  const open=!closed&&(r.mage||p.inTown)&&!p.stun
  const palm=(u,v,w,rad,h)=>[hx+cos(a)*u-sin(a)*v,hy+sin(a)*u+cos(a)*v,tip+s*w,rad,h||rad]
  if(!civilian){
   // The knuckle plate wraps the palm; all fingers now pivot with the wrist.
   cloth([palm(0,-4,2.9,1.9,1.6),palm(0,-2,3.9,4.25,1.3),palm(0,1.9,4,4.45,1.1),palm(0,3.4,4,2.9,.95)],knight?8:9,8,false,axis)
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
 return m.end(ctx,p.frame,direct)
}
