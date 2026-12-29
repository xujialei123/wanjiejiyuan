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
function equipment(m,r,p,pal,other=false){
 const {loft,ball}=m,[cloth,accent,,,gem]=pal
 const arm=other?r.other:r.arm
 const [x,y]=arm[2],z=other?-16:18,a=other?r.a+1.9:r.a,dx=cos(a),dy=sin(a)
 const at=(d,k,w,h=w,color)=>[x+d*dx-k*dy,y+d*dy+k*dx,z,w,h,color]
 const rail=(j,list,c,n=6)=>loft(list.map(([d,w,h,color])=>at(d,j,w,h,color)),c,n)
 const jewel=(d,k,size,c)=>ball(...at(d,k).slice(0,3),size,size,size,c,6)
 if(p.job==='saint'&&other){
  loft([[x,y-33,z,0],[x,y-24,z,20,8],[x,y+8,z,15,7],[x,y+33,z,0]],gold,7,true)
  ball(x,y-4,z+6,13,21,6,cloth)
  ball(x,y-5,z+10,6,13,5,accent);return
 }
 if(p.job==='tech'||p.route==='trapper'){
  rail(0,[[-34,0],[-30,10,7],[-18,9,8,gold],[-13,11,9,cloth],[16,12,10,accent],[25,10,8,black],[33,7,6,steel],[94,6,6,gold],[102,8,7,black],[110,7,7],[110,0]],black,8)
  rail(-10,[[8,.3],[22,4],[32,3],[37,0]],black)
  rail(7,[[24,0],[33,4],[81,3],[88,0]],cloth)
  rail(-4,[[35,0],[43,2.7,8],[98,1.4,7],[100,0]],gem)
  jewel(17,0,12,gold);ball(x+dx*17,y+dy*17,z+10,6,6,4,gem)
  return
 }
 const staff=r.mage,hammer=p.job==='saint'||p.job===1
 const len=typeof p.job==='number'?38:r.tip?Math.hypot(r.tip[0]-r.arm[2][0],r.tip[1]-r.arm[2][1]):78
 rail(0,[[staff?-39:-16,0],[staff?-35:-14,4,4,gold],[-10,3,3,black],[10,3,3,gold],[15,5,4],[16,0]],steel)
 if(p.job==='soul'){
  for(const s of [-1,1])loft([at(5,0,1.4),at(16,s*17,2.8),at(38,s*23,3.8),at(54,s*12,2.2),at(61,0,1)],gold,6)
  jewel(31,0,12,gem);jewel(62,0,4,cream)
  return
 }
 if(staff||hammer){
  rail(0,[[9,3],[len-19,3,3,gold],[len-11,6,5],[len,0]],black)
  if(hammer)loft([at(len-8,-22,0),at(len-8,-22,12,10,gold),at(len-8,-17,12,10,steel),at(len-8,17,12,10,gold),at(len-8,22,12,10),at(len-8,22,0)],black,8)
  else for(const s of [-1,1])loft([at(len-15,0,2),at(len-4,s*12,3.7),at(len+6,s*13,1.9),at(len+14,s*7,0)],gold,5)
  jewel(len,0,8,gem)
 }else{
  const w=p.route==='heavy'?11:p.job==='shade'?5:7
  loft([at(13,-17,0),at(10,-10,3),at(14,0,6),at(10,12,3),at(14,17,0)],gold,5)
  rail(0,[[12,3],[19,w+2,4,black],[29,w,3,gem],[len-17,w*.66,2],[len,0]],gold,5)
  for(const s of [-1,1])loft([at(12,0,3),at(17,8*s,3),at(23,11*s,1.4),at(32,13*s,0)],gold,5)
  jewel(16,0,4.5,gem)
  rail(-w*.54,[[17,0],[30,2,2],[len-14,1.7],[len-5,0]],cream,4)
 }
}
export function drawModel(ctx,r,p,low){
 const m=canvasMesh(p.preview?2:!low),{loft,ball}=m,pal=looks[p.job], [coat,accent,,,gem,chest,waist]=pal
 const civilian=typeof p.job==='number',slim=chest<=13,clock=r.clock,T=clock*.06,flow=r.flow
 const [X,Y]=r.hip,[nx,ny]=r.neck
 m.begin(r.yaw)
 for(const s of [-1,1]){
  const i=s===1?0:1,[a,b,d]=i?r.back:r.front,z=s*7
  const boot=r.feet[i][2]*.017453
  const shoe=(u,v,w,h)=>[d[0]+u*cos(boot)-v*sin(boot),d[1]+u*sin(boot)+v*cos(boot),z,w,h]
  loft([at(a,b,-.04,z,6),at(a,b,.16,z,10,8),at(a,b,.42,z,9,7),at(a,b,.76,z,6,6,gold),at(a,b,.81,z,6,6,black),[...b,z,5.7,5.4,steel],at(b,d,.23,z,7,6,black),at(b,d,.74,z,4.5,4.4,gold),at(b,d,.81,z,5,5,black),at(b,d,1.05,z,5)],slim?0x382746:0x23233e,8)
  loft([at(b,d,-.12,z,6,6,gold),at(b,d,-.09,z,7,7),at(b,d,.11,z,7.3,7.3,steel),at(b,d,.26,z,7.1,6.6),at(b,d,.68,z,4.7,5,gold),at(b,d,.72,z,5,5)],black,7)
  loft([[b[0]+5,b[1]-8,z,1],[b[0]+5,b[1]-1,z,4.5,6,gold],[b[0]+6,b[1]+3,z,3,5,steel],[d[0]+5,d[1]-5,z,.4]],slim?black:coat,6)
  loft([shoe(-6,4,1,1),shoe(-4,3,6,5),shoe(3,3,7,6),shoe(14,6,4,5),shoe(18,7,1,1)],black,7)
  loft([shoe(-6,9,1,5),shoe(16,9,1,5)],gold,4)
 }
 const chestAt=(v,w,h,c)=>at(r.hip,r.neck,v,0,w,h,c)
 loft([chestAt(-.23,9,13),chestAt(0,12,14,gold),chestAt(.09,12,14,black),chestAt(.22,waist,waist+1,coat),chestAt(.49,chest*.85,chest+1,coat),chestAt(.71,chest,chest+3,coat),chestAt(.84,chest*.86,chest+2),chestAt(.91,10,15),chestAt(1,6,6,skin),chestAt(1.24,5,5)],black,10)
 for(const s of [-1,1]){
  const root=chestAt(.84,0,0)
  loft([[root[0]+6,root[1],13*s,2.5],[nx*.5+X*.5+11,ny*.5+Y*.5,s*4,2.4],[X+8,Y-8,1,1]],gold,5)
 }
 ball(nx*.47+X*.53+12,Y*.47+ny*.53,0,4.3,6.7,4.5,gem)
 if(p.job==='tech'){
  loft([[nx-20,ny-7,1,1],[nx-22,ny+3,1,10,14,gold],[nx-22,ny+8,1,10,14,black],[X-17,Y-5,0,10,11,accent],[X-16,Y,1,0]],steel,6,true)
  ball(X-20,Y-22,12,4,12,4,gem)
 }
 if(p.job==='soul'){
  for(const s of [-1,1])loft([[nx-4,ny-28,13*s,4],[nx-8,ny-42,14*s,4],[nx-8,ny-54,18*s,0]],gold,6,true)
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
   const f=u*(.4+.6*u),wind=f*(flow*length*.84+r.drag*1.25)
   const wave=sin(T*(1.3+flow)-u*4.8+phase)
   const x=rootX+u*spread-wind+wave*5*f
   const y=rootY+length*(u-flow*.41*f)+f*(5*wave+4*sin(T-u*6+phase))
   const Z=side*(z+u*4+wave*u*2)
   const rad=width*[.36,.62,.85,1,.96,.96,.73,.02][i]
   sections.push([x,y,Z,rad,2.4,i===4?gold:i>4?lining:base])
   if(!low||i%2===0)piping.push([x+rad*.67,y,Z+side*2.15,i===7?.1:i===3?1.6:.84])
  }
  loft(sections,base,6,true)
  if(!low||side>0)loft(piping,phase>1?lining:gold,4)
 }
 for(const s of [-1,1]){
  const skirt=wizard?75:stealth?42:knight?63:36
  drape(s,X-5,Y-4,10,skirt+4*s,-23,14,coat,lining,0)
  drape(s,X+4,Y-5,13,skirt*(s>0?.69:.53),-7,9,coat,accent,2)
  if(knight||wizard||stealth) drape(s,nx-10,ny+6,5,knight?113:stealth?87:99,-41,18,s>0?lining:velvet,coat,1.3)
 }
 if(smith){
  loft([[nx+12,ny+14,0,2,12],[X+14,Y-2,0,4,14,gold],[X+15,Y+2,0,5,15,0x6a3d2c],[X+17,Y+33,0,3,17,gold],[X+17,Y+36,0,2,17]],0x522f2e,8,true)
 }
 if(p.job==='shade'||p.job==='soul'||p.job===2||p.job==='mage'){
  const color=p.job==='soul'?0xc2c4b5:pal[2],edge=p.job==='soul'?cream:pal[3]
  const L=p.job==='mage'?76:p.job===2?78:stealth?87:45
  for(let i=0;i<3;i++){
   const h=[]
   for(let j=0;j<=7;j++){
    const u=j/7,lag=u*u
    h.push([nx-12-16*sin(u*2.2)-lag*(flow*L*.87+sin(T*1.5-u*6+i)*7+r.drag),
     ny-24+L*u*(.85+.08*i)-lag*flow*L*.44+u*4*sin(T*2-u*4+i),-5+i*4,
     (i===1?10:6)*(.35+sin(PI*u))*min(1,(1-u)*5),4])
   }
   loft(h,i===2?edge:color,6)
  }
 }
 // Layered surcoat, waist sash, gilded buckle and raised lapels.
 loft([chestAt(-.095,13,15),chestAt(-.04,14,16,gold),chestAt(.008,14,16,black),chestAt(.12,13,15,gold),chestAt(.15,12,14)],black,10,true)
 ball(X+13,Y-2,3,3,5,5,gold)
 ball(X+15,Y-2,4,2,3,3,gem)
 for(const s of [-1,1]){
  const a=chestAt(.85,1,1),b=chestAt(.59,1,1)
  loft([[a[0]+4,a[1]-8,s*14,2],[a[0]+11,a[1]+1,s*11,4.4,3],[b[0]+chest*.79,b[1]+3,s*6,2.8,2,gold],[X+11,Y-8,s*3,.3]],knight?cream:accent,6)
  loft([[X+10,Y-2,s*9,1],[X+5,Y+6,s*14,1.4],[X-5,Y+9,s*17,1],[X-14,Y+5,s*13,.6]],gold,4)
  if(!low)ball(X-3,Y+9,s*17,2,3,2,gem)
 }
 // Only scarf-wearers have loose ribbons. The anchor stays inside the collar.
 if(p.job==='blade'||stealth||p.job===0||p.job===3)for(let i=0;i<2;i++){
  const L=(p.citizen?30:47)+i*14+flow*46,tail=[]
  for(let k=0;k<=9;k++){
   const u=k/9
   tail.push([nx-6-u*L,ny+2+u*(52-flow*52)+u*10*sin(T*2.4-u*6+i)+r.drag*.67*u,i*10-8,
    k===9?0:4.7-i+sin(u*3)*2,1.7,k===7?gold:accent])
  }
  loft(tail,accent,6)
 }
 const collar=p.job==='blade'||stealth?accent:smith?black:coat
 loft([[nx,ny-7,0,7,9],[nx-1,ny-3,0,11,15,gold],[nx,ny-1,0,12,16,collar],[nx+1,ny+5,0,13,16],[nx+5,ny+10,0,8,11]],collar,10,true)
 if(!smith){
  ball(nx+13,ny+7,2,4.3,6,6,gold)
  ball(nx+16,ny+7,3,2.6,4.1,4,gem)
 }
 if(!visage(m,r,p))portrait(m,r,p,pal,low)
 for(const s of [-1,1]){
  const [a,b,d]=s===1?r.arm:r.other,z=s*(chest+2),tip=s===1?18:p.job==='tech'?12:-16
  const turn=r.v[9]||0,root=[nx+turn*s*.76-4*s,ny+10]
  const rad=slim?5.8:smith?9:7.1
  loft([[...root,z,rad*.92],at(root,b,.24,z,rad+2,rad+1,gold),at(root,b,.33,z,rad+.5,rad,coat),at(root,b,.72,z,rad*.79),[...b,z+s*2,5,5,black],at(b,d,.29,z,6.1,6,gold),at(b,d,.36,z,6.3,6,steel),at(b,d,.76,z*.35+tip*.65,4.5,5,gold),at(b,d,.86,tip,4.7,4.3,black),[...d,tip,3.6]],coat,7)
  ball(root[0],root[1],z,rad+1,rad,rad,coat)
  if(!civilian){
   loft([[root[0]-7,root[1]-13,z,0],[root[0]-1,root[1]-6,z,rad+3,rad,coat],[root[0],root[1]+2,z,rad+4,rad+2,gold],[root[0],root[1]+4,z,rad+4,rad+2]],gold,7,true)
  }
  if(knight||p.job==='tech'){
   for(let k=0;k<2;k++){
    const bx=root[0]-k*4,by=root[1]+2-k*6,Z=z+s*(rad+1+k)
    loft([[bx-15,by-9,Z,.1],[bx-7,by-4,Z,4,3],[bx+1,by-1,Z,5.3,3,gold],[bx+7,by+2,Z,2,2],[bx+9,by+4,Z,0]],k?coat:steel,6)
   }
  }
  ball(root[0],root[1],z+s*(rad+4),4.6,5.2,2,gold)
  ball(root[0],root[1],z+s*(rad+5),2.6,3.7,2,gem)
  if(wizard||stealth)loft([[...root,z,rad+2],at(root,b,.52,z,9,9,gold),at(root,b,.6,z,10,9,accent),at(root,b,.78,z,11,9),[b[0]-6,b[1]+9,z,5,7],[b[0]-9,b[1]+19,z,.1]],coat,7)
  loft([at(b,d,.22,z,5.4,5.5,gold),at(b,d,.3,z,6.8,6.1),at(b,d,.59,z*.49+tip*.51,6,6,black),at(b,d,.71,tip,5.7,5.7,gold),at(b,d,.78,tip,5.6,5)],knight?coat:steel,7)
  ball(d[0],d[1],tip,5.4,6.2,5,civilian?skin:black)
  if(!civilian)ball(d[0]+2,d[1]-2,tip+2,3,2,3,skin)
  if(s===1?(!civilian||r.tool):!civilian&&(p.job==='saint'||p.route==='twin'||p.job==='shade'&&p.route!=='trapper'))equipment(m,r,p,pal,s<0)
 }
 m.end(ctx)
}
