import {attacks} from '/config/foes.js'
import {hunts} from '/config/hunt.js'
import {crest} from './visage.js'
import {humanoid,champion} from './warden.js'
import {canvasMesh} from './mesh.js'
import {glow,star,seal} from './astral.js'
const {cos,sin,PI,min,max}=Math
const black=0x1e1a34,metal=0x3e4563,bone=0xffefcf,brass=0xe6a348
// Fighting silhouettes share a motion family. Individual horns, antennae,
// muzzle, shields and weapons follow their parent joints through the wind-up.
const types=['boar','archer','wasp','mole','spider','orb','mantis','cap','ranger','fox','wisp','duelist','eye','lizard','witch','bat','shield','hound']
const kings=['lion','engine','stag','fox','wraith','knight','paladin','smith']
const masks={archer:22,ranger:22,witch:23,duelist:23,shield:7,boar:9,lizard:11,hound:10,scrap:9,fox:5}
const schemes=[
 [0x66383a,0xd78b47,0xffdb91,'gold'],[0x243b62,0x528ace,0x76faff,'ice'],[0x145453,0x6dad50,0xb6ff81,'jade'],
 [0x69284e,0xe475ad,0xffd2ea,'mage'],[0x30264b,0x7758b7,0xf2a4ff,'void'],[0x401636,0xbe293e,0xff6852,'blood'],
 [0x30345a,0x8879cf,0x6defff,'blade'],[0x502028,0xd95327,0xffb03e,'fire']
]
const animal=new Set(['boar','lizard','mole','fox','stag','hound','scrap','lion'])
const flight=new Set(['wasp','bat','kite','wisp','eye','orb','lens'])
function claw(m,x,y,z,a,len,width,col){
 const u=cos(a),v=sin(a)
 m.loft([[x,y,z,1],[x+len*.28*u,y+len*.28*v,z,width],[x+len*.63*u,y+len*.63*v,z,width*.72],[x+len*u+v*5,y+len*v-u*5,z,.1]],col,5)
}
function quadruped(m,d){
 const {loft,ball}=m,{k,t,run,wind,hit,dark,plate,light,boss}=d
 const tall=k==='stag',cat=k==='fox'||k==='hound',machine=k==='scrap'
 const stride=t*(k==='mole'?6:k==='hound'?11:k==='fox'?9:8),h=tall?81:cat?52:k==='lion'?66:45
 const y=-h+4*run*sin(2*stride)+12*wind-5*hit+2*sin(t*3)
 const x=34+19*hit-12*wind+run*4*cos(stride)
 for(const s of [-1,1])for(const end of [-1,1]){
  const X=end*32,phase=stride+(s===end?0:PI)+end*.5
  const foot=X+end*4+run*18*cos(phase)-wind*9*end,Y=-8-run*21*max(0,sin(phase))
  const z=s*15
  if(d.den){
   const H=X-end*7,K=y*.58+3*run*cos(phase)
   m.cloth([[X,y-8,z,4],[X,y+1,z,cat?10:14],[H-1,K-7,z,9],[H,K,z,7],
    [foot-5,Y-15,z,5],[foot,Y,z,6],[foot+5,Y+3,z,7],[foot+11,Y+6,z,1]],cat?4:9,10,false,.84)
   m.cloth([[H-2,K-5,z,3],[H,K-1,z,9,10],[H,K+4,z,8],[foot-5,Y-9,z,5.7],[foot,Y-5,z,6]],cat?9:8,8)
   m.crystal(H+1,K,z+s*8,2.4,light,t*60)
   if(!d.low)for(const dz of [-5,5])claw(m,foot,Y+4,z+dz,0,13,2.6,bone)
  }else loft([[X,y-5,z,7],[X,y+4,z,cat?9:15],[X-end*7,y*.58+3*run*cos(phase),z,8,7,plate],[foot-5,Y-15,z,5,6,black],[foot,Y,z,6],[foot+4,Y+5,z,8],[foot+7,Y+7,z,1]],dark,6)
  claw(m,foot,Y+4,z,0,13,3,bone)
 }
 if(d.den){
  // The saddle flexes with the spine. Basalt shards split open on wind-up.
  m.cloth([[-54,y+4,0,.4],[-44,y,0,15,12],[-32,y,0,23,22],[-7,y-4,0,20],
   [9,y-7,0,23,22],[22,y-6,0,28,25],[x+5,y-7,0,19],[x+13,y,0,.2]],cat?4:9,12,false,.94)
  for(let i=0;i<5;i++){
   const u=-37+i*14,v=y-15-i*1.6,z=i<3?18:22
   const h=(cat?12:19)+i*2+(i%2?7:0)+wind*(i%2?5:13)
   m.cloth([[u-6,v-13,0,1],[u-3,v-8,0,7,z*.72],[u,v-1,0,10,z+2],
    [u-6,v+11,0,9,z+3],[u-9,v+18,0,5,z]],cat?4:i%2?9:8,9,true,.68)
   for(const s of [-1,1]){
    const Z=z*s,Q=s*(9+i)
    m.cloth([[u+3,v,Q,5],[u-1,v-8,Q,7],[u-7,v-h*.72,Q,4],[u-16,v-h,Q,.08]],cat?8:9,6)
    m.loft([[u,v-4,Q+s*5,1.3],[u-8,v-h*.72,Q+4*s,1.7],[u-16,v-h,Q,.18]],light,5)
    m.crystal(u,v+3,Z+s*2,2.6+1.4*wind,light,t*60+i)
   }
  }
 }else{
 loft([[-56,y+3,0,0],[-38,y,0,21,17],[-12,y-3,0,17,17],[16,y-7,0,26,23],[x,y-8,0,22,18],[x+9,y,0,2]],dark,10)
 for(let i=0;i<5;i++){
  const u=i/5,dx=-36+i*15
  claw(m,dx,y-14-u*6,0,-2.36+.14*i,19+12*u,7,i%2?plate:brass)
  ball(dx,y-15-u*5,0,14,10,19,plate)
 }
 }
 const many=k==='fox'?(boss?9:3):1
 for(let i=0;i<many;i++){
  const f=i-(many-1)*.5,w=cos(t*3.1+i)*10,dy=f*13-23
  if(d.den){
   const points=[]
   for(let j=0;j<=8;j++){
    const u=j/8
    points.push([-41-65*u,y-10*u-37*u*u+u*13*sin(t*4-3*u)-u*wind*21,9*sin(t*3-4*u),8-4*u])
   }
   m.cloth(points,cat?4:9,8)
   const [U,V,Z]=points.at(-1)
   m.cloth([[U+3,V+5,Z,4],[U,V,Z,7],[U-4,V-8,Z,9],[U-2,V-16,Z,5],[U+4,V-28,Z,.15]],8,8)
   m.crystal(U-4,V-10,Z+8,5,light,t*60)
  }else loft([[-42,y,0,7],[-59,y-4+f*3,f*5,6],[-80,y+dy*.57+w,f*8,cat?11:6],[-95,y+dy+w,f*8,cat?10:4,7,cat?bone:light],[-102+f*4,y+dy-23+w,f*8,.1]],i%2?plate:dark,7)
 }
 for(let i=0;i<(k==='hound'?3:1);i++){
  const z=i===0?0:i===1?22:-22,ux=x+12-i*5,uy=y-(tall?43:15)+13*wind+9*hit+(i?10:0)+(d.den&&cat?[-12,6,-3][i]+sin(t*3+i*1.5)*4:0)
  loft([[x-12,y,0,18],[ux-11,uy+6,z,13],[ux,uy,z,11]],dark,7)
  if(d.den&&!cat){
   m.cloth([[x-17,y,0,15],[x+1,y-5,0,25],[ux-3,uy+6,0,17],[ux+8,uy+3,0,7]],14,10)
   for(const s of [-1,1])m.crystal(x,uy+10,s*23,5,light,t*60)
  }
  if(d.mask!=null&&crest(m,d.mask,ux+6-z*.31,uy+(tall?31:23),tall?103:k==='lion'?80:k==='hound'?48:k==='fox'&&boss?75:59,.21*wind-.18*hit+sin(t*3+i)*.04,z*.89+7))continue
  ball(ux,uy,z,22,20,19,plate,9)
  for(const s of [-1,1]){
   const Z=z+12*s
   claw(m,ux-7,uy-7,Z,cat?-1.77:-2.2,cat?28:20,8,dark)
   if(tall){
    const sw=sin(t*3)*3
    loft([[ux-5,uy-11,Z,6],[ux-24,uy-30,Z*2,4],[ux-38+sw,uy-51,Z*2,3],[ux-45+sw,uy-75,Z*2,.1]],brass,5)
    for(let n=0;n<3;n++)claw(m,ux-21-n*9,uy-28-n*11,Z*2,-1.45+n*.15,30,3.8,n===2?light:brass)
   }
   ball(ux+9,uy-1,Z*1.01,8,6,6,black)
   ball(ux+13,uy-1,Z*1.01,4.7,2.4,5,light)
   if(!cat&&!tall)claw(m,ux+15,uy+14,Z,-.84,28,5,bone)
  }
  loft([[ux+6,uy+6,z,11,15],[ux+23,uy+8,z,9,10,black],[ux+30,uy+6,z,6,9],[ux+33,uy+5,z,1]],machine?brass:dark,8)
  const open=5+11*wind+5*hit
  loft([[ux+4,uy+12,z,6,12],[ux+24,uy+11+open,z,4,9],[ux+29,uy+10+open,z,1]],plate,6)
  claw(m,ux+19,uy+9,z+8,1.3,9,2.6,bone)
 }
}
function airborne(m,d){
 const {loft,ball}=m,{k,t,run,wind,hit,dark,plate,light}=d
 const y=-77+9*sin(t*4)+13*wind,x=-14*wind+13*hit
 const wing=k==='wasp'||k==='bat'||k==='kite'
 if(wing){
  for(const s of [-1,1]){
   const v=sin(t*(k==='wasp'?24:11)+s*.12),z=18*s
   for(let i=0;i<4;i++){
    const u=i*12
    if(d.den){
     const u=i*13,X=x-82-u*.48,Y=y-35+u*1.28-v*49+16*wind
     const Q=y-30-u*.18-v*14
     m.cloth([[x-7,y,z*.38,5],[x-24,Q,z*1.35,9,7],[x-45-u*.5,Q+u*.36-v*7,z*2.1,11,6],
      [X+17,Y-6-v*4,z*2.6,7,4],[X,Y,z*2.84,.12,.1]],i%2?4:9,8,false,1)
     m.cloth([[x-6,y-2,z*.38,2],[x-26,Q-5,z*1.35+s*5,4.6],[x-45-u*.5,Q+u*.36-v*7-7,z*2.1+s*4,2.5],[X,Y,z*2.84,.1]],i===0?8:4,6)
     if(!d.low)m.crystal(x-40-u*.5,Q+u*.36-v*7,z*2.1+s*7,3,light,t*60+i)
    }else loft([[x-7,y,z*.4,5],[x-24,y-16-u*.22-v*13,z*1.5,10,7],[x-43-u*.4,y-15+u-v*23,z*2,9,6,plate],[x-66-u*.45,y-12+u-v*42,z*2.7,.3]],i%2?dark:plate,5)
   }
   claw(m,x+11,y-4,z,-1.35,27,3,brass)
   for(let j=0;j<2;j++)claw(m,x+j*13-10,y+8,z,1.3+sin(t*4+j)*.5,23,3,black)
  }
  if(d.den){
   m.cloth([[x-72,y+12,0,.2],[x-47,y+4,0,9],[x-33,y,0,12,11],[x-12,y,0,18,16],[x+21,y,0,11],[x+23,y,0,1]],9,10)
   for(let i=0;i<3;i++){
    const X=x-25+i*12
    m.cloth([[X-16,y-36,0,.1],[X-7,y-18,0,6,11],[X,y-6,0,8,18],[X-3,y+6,0,6,17],[X,y+19,0,.2]],i===1?8:4,8,true)
    m.crystal(X,y-4,18,3.3,light,t*62)
   }
   for(const s of [-1,1]){
    const z=14*s
    m.cloth([[x+19,y-5,z,8],[x+16,y-17,z,9],[x+7,y-26,z,4],[x+2,y-41,z,.1]],8,8)
    m.cloth([[x+18,y+4,z,6],[x+26,y+11,z,5],[x+31,y+23,z,.1]],9,8)
   }
   m.cloth([[x+18,y-21,0,.1],[x+18,y-13,0,16,19],[x+26,y-3,0,17,16],[x+34,y+8,0,10,9],[x+35,y+18,0,.2]],4,9,true)
   m.crystal(x+32,y-4,11,6,light,t*60)
   return
  }
  loft([[x-56,y-7,0,0],[x-37,y,0,11,10,plate],[x-26,y,0,16,13,dark],[x-13,y,0,14,13,brass],[x-5,y,0,14,12,dark],[x+22,y,0,1]],black,8)
 }else{
  for(let i=0;i<6;i++){
   const a=t*(1.9+wind)+i*PI/3,dx=36*cos(a),dy=32*sin(a)
   claw(m,x+dx,y+dy,21*sin(a*2),a+.38,21,7,i%2?plate:brass)
  }
  if(k==='wisp')for(let j=0;j<4;j++)claw(m,x-j*8,y,0,-1.84+.4*sin(t*5+j),57+j*5,10,j%2?light:plate)
  if(k==='orb')for(let j=0;j<4;j++)claw(m,x-15,y,15*cos(j),.98+j*.33,57+sin(t*3+j)*9,5,brass)
  claw(m,x,y+13,0,PI/2,36,9,plate)
 }
 const X=x+(wing?16:0),r=wing?16:27
 ball(X,y,0,r,r,r,dark,9)
 ball(X+r*.58,y,4,r*.61,r*.71,r*.88,plate,9)
 ball(X+r*.84,y,6,r*.47,r*.48,r*.66,black)
 ball(X+r*1.03,y,8,r*.27,r*(.31+.12*wind),r*.42,light)
 if(k==='eye')ball(X+r*1.23,y,8,4,9,5,black)
}
// The silk queen plants four pairs of legs. The leaf reaper uses three
// pairs for walking and two articulated scythes to lead its attack.
function carapace(m,d){
 const {cloth,loft,crystal}=m,{k,t,run,wind,hit,light,low}=d
 const mantis=k==='mantis',v=mantis?14:13,legs=mantis?3:4
 const x=7*hit,y=-56+11*wind+2.7*sin(t*4)
 for(const s of [-1,1]){
  for(let i=0;i<legs;i++){
   const j=i-(legs-1)*.5,w=sin(t*9+i*2.15+s)*run,X=j*(mantis?42:36),z=s*(21+9*cos(j))
   const upper=X*.91+w*8,H=y-21+9*w+6*sin(3*t+s+i)-wind*12
   const fx=X*1.36+w*20,fy=-1-16*max(0,w)
   cloth([[X*.36,y,0,6],[X*.57,y-6,z*.74,5],[upper,H,z,4.2],[upper+1,H+2,z,7,6],
    [X*1.16+w*9,H*.52,z*1.23,4.2],[fx,fy-13,z*1.4,2.7],[fx-4,fy,z*1.4,.15]],9,7)
   cloth([[upper-3,H+7,z,1],[upper,H-2,z,7],[upper,H-7,z,6],[upper-3,H-16,z,.1]],v,8)
   cloth([[upper,H+4,z,6],[X*1.16+w*9,H*.52,z*1.23,5.6],[fx,fy-13,z*1.4,.2]],i%2?v:8,6)
   crystal(upper,H,z+s*6,2.8,light,t*60+i)
  }
 }
 cloth([[-59,y-10,0,.2],[-50,y-12,0,12,12],[-34,y-12,0,26,24],
  [-18,y-10,0,30,26],[-4,y-8,0,20,19],[15,y-4,0,13,16],[29,y,0,6]],v,12,false,.9)
 for(let i=0;i<4;i++){
  const X=-44+11*i,r=21+5*sin(i)
  cloth([[X+7,y-42,0,.2],[X,y-34,0,8,r*.83],[X-2,y-22,0,8,r+3],[X-4,y-7,0,6,r+4],[X-9,y+7,0,.2]],i%2?9:v,9,true)
  for(const s of [-1,1]){
   const Z=s*(r+3)
   loft([[X+5,y-33,Z*.65,.1],[X,y-23,Z,1.3],[X-6,y-5,Z,1],[X-12,y+4,Z*.84,.1]],brass,5)
   crystal(X-1,y-18,Z+2*s,3+wind*1.3,light,t*62+i)
  }
 }
 const u=32+x-9*wind,b=y-(mantis?32:8)-4*sin(t*4)-11*wind
 cloth([[7,y-4,0,15],[19,y-6,0,16],[u-5,b+9,0,11],[u,b,0,17],[u+2,b-9,0,13],[u,b-17,0,.2]],9,10,true)
 for(const s of [-1,1]){
  const z=13*s
  cloth([[u-6,b-4,z,5],[u-4,b-11,z,8],[u-10,b-18,z,4],[u-17,b-28,z,.2]],v,8)
  crystal(u+9,b-4,z,6,light,60*t)
  if(!low)crystal(u+13,b-7,z*.55,3.8,light,60*t)
  cloth([[u+11,b+3,z*.68,4],[u+17,b+6,z,4.5],[u+19+6*wind,b+15,z,2.4],[u+16+6*wind,b+24,z,.1]],8,8)
  if(mantis){
   const a=-1.24-1.42*wind+1.25*hit+s*.17+.13*sin(t*4+s)
   const X=u-12+43*cos(a),Y=b+22+43*sin(a),Z=z*2
   cloth([[u-16,b+22,z,5],[X-13*cos(a),Y-13*sin(a),Z,7],[X,Y,Z,4]],9,8)
   const curve=[],edge=[]
   for(let j=0;j<=9;j++){
    const f=j/9,A=a+1.48+f*.79-.6*hit,V=X+f*72*cos(A),W=Y+f*72*sin(A),r=2+7*sin(f*PI)
    curve.push([V,W,Z,j===9?.1:r,4]);edge.push([V-r*sin(A),W+r*cos(A),Z+s*2,j===9?.1:1.55])
   }
   cloth(curve,v,9);loft(edge,light,5);crystal(X,Y,Z+s*4,4,light,t*60)
  }else{
   const a=sin(4*t)*3
   cloth([[u-7,b-8,z,4],[u-10,b-19,z,6],[u-14,b-35,z,3],[u-22+a,b-48,z,.1]],8,8)
   for(let j=0;j<3;j++){
    const X=-27-j*9
    cloth([[X,y-24,z,7],[X,y-40,z,5],[X-j*7,y-53+j*6,z,3],[X-j*11,y-67+j*11+a,z,.1]],j===1?8:13,7)
   }
  }
 }
 crystal(u+7,b-15,0,4.5,light,t*60)
}
function stalker(m,d){
 const {loft,ball}=m,{k,t,run,wind,hit,dark,plate,light}=d
 const y=-51+wind*12+sin(t*4)*4
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const v=sin(t*8+i*2+s)*run,X=i*33-51,z=s*19
  loft([[X*.36,y,0,7],[X*.84,y-21+v*11,z,6,6,plate],[X*1.15+v*9,-19,z,4,4,black],[X*1.25+v*15,-2-13*max(0,v),z,.35]],dark,5)
 }
 ball(-14,y-6,0,33,26,25,plate,10)
 ball(15,y,0,24,17,18,dark,8)
 if(k==='cap')loft([[-3,y-59,0,0],[-3,y-51,0,24,23],[-3,y-19,0,42,42,creamColor],[-3,y-13,0,37,35],[-2,y-14,0,0]],0xd84333,12,true)
 for(const s of [-1,1]){
  ball(31,y-4,s*9,6,5,5,light)
  claw(m,27,y+4,s*9,.7+wind,20,4,bone)
  if(k==='mantis'){
   const A=-1.52-1.6*wind+2*hit
   claw(m,0,y,s*19,A,67,7,dark)
   claw(m,64*cos(A),y+64*sin(A),s*19,A+2.42,61,9,light)
  }
 }
}
const creamColor=0xffdcaf
function sentinel(m,d){
 const {loft,ball}=m,{k,t,run,wind,hit,dark,plate,light,boss}=d
 const bow=k==='archer'||k==='ranger',mage=k==='witch'||k==='wraith'
 const y=-54+wind*11+run*5*cos(t*16),x=11*hit-6*wind
 for(const s of [-1,1]){
  const a=t*8+PI*(s===1?1:0),foot=x+16*s+run*20*cos(a),rise=run*20*max(0,sin(a))
  loft([[x,y,7*s,10],[x+8+10*s+run*16*cos(a),y*.48-rise,10*s,8,8,plate],[foot,-13-rise,10*s,7,7,black],[foot+4,-5-rise,10*s,10],[foot+7,-1-rise,10*s,.1]],dark,7)
  for(let i=0;i<3;i++)loft([[x,y-39,s*10,8],[x-20,y-25,s*16,13],[x-28-run*17,y+14,s*17,12],[x-47-run*20,y+37-12*i+sin(t*4+i)*7,s*22,.1]],i%2?plate:dark,5,true)
 }
 const Y=y-42+2.7*sin(t*3),X=x+6+hit*19
 if(boss)for(const side of [-1,1])for(let i=0;i<4;i++){
  const a=-2.7+i*.24+wind*.31+sin(t*3+i)*.07
  const size=k==='paladin'||k==='knight'?65:32
  claw(m,X-7,Y+5,side*18,a,size-i*6,7,i%2?plate:brass)
 }
 loft([[x,y+8,0,14,14],[x,y,0,12,16,brass],[x,y-5,0,13,15,dark],[X,Y+8,0,18,24,plate],[X,Y-3,0,15,21],[X,Y-7,0,7]],dark,9,true)
 ball(X+13,Y+10,1,7,9,9,brass);ball(X+17,Y+10,2,6,7,6,light)
 for(const s of [-1,1]){
  const z=21*s,bowHand=bow&&s===1
  const u=x+23+10*hit-24*wind,px=bow?(s===1?x+62:x+38-33*wind):s===1?u:x+28
  const py=bow?Y+1:Y+32-(s===1?57*wind:0)+19*hit
  const Z=bow?s*5:z
  loft([[X,Y,z,11],[X+1,Y+18,z,9,8,plate],[px,py,Z,7,8,black],[px+3,py,Z,3]],dark,7)
  ball(X,Y,z,14,12,12,plate);claw(m,X-6,Y,z,-2.19,23,6,brass)
  if(bowHand){
   loft([[px-15,py-39,Z,0],[px+4,py-20,Z,4],[px,py,Z,3],[px+4,py+20,Z,4],[px-15,py+39,Z,.2]],brass,6)
   loft([[px-15,py-39,Z,.7],[x+36-33*wind,py,Z,.7],[px-15,py+39,Z,.7]],bone,4)
  }else if(!bow&&s===1){
   const a=(k==='engine'?-.3:mage?-1.5:-1.17)-wind*(mage?.7:1.35)+hit*(k==='duelist'?2.31:1.79)
   claw(m,px,py,Z,a,mage?59:74,5,brass)
   if(mage)ball(px+56*cos(a),py+56*sin(a),Z,9,9,9,light)
   else if(k==='engine'||k==='smith'){
    const h=px+47*cos(a),v=py+47*sin(a)
    ball(h,v,Z,24,21,21,metal)
    for(let i=0;i<8;i++){
     const a=i*PI/4+t*(k==='engine'?6:.4)
     claw(m,h+cos(a)*13,v+sin(a)*13,Z,a,21,6,i%2?light:brass)
    }
    ball(h,v,Z+20,10,10,4,light)
   }
   else claw(m,px+17*cos(a),py+17*sin(a),Z,a,65,boss?14:8,light)
  }else if(k==='shield'||k==='knight'){
   ball(px+16,py-12,Z,13,37,29,brass);ball(px+21,py-12,Z,12,30,24,plate)
  }
 }
 if(d.mask!=null&&crest(m,d.mask,X+2,Y+2,boss?58:44,.13*wind-.1*hit+.04*sin(t*3),3))return
 ball(X,Y-20,0,18,20,19,dark,9)
 for(const s of [-1,1]){
  claw(m,X-2,Y-26,15*s,-2.07,27,6,brass)
  ball(X+12,Y-21,10*s,7,3,5,light)
 }
 loft([[X+5,Y-43,0,0],[X+8,Y-31,0,15,20],[X+12,Y-26,0,11,16],[X+18,Y-24,0,.1]],plate,7,true)
 if(boss)claw(m,X-5,Y-34,0,-2.65,60,8,light)
}
export function beast(c,p,cache,time,low){
 const boss=p.kind==='gate',theme=p.skin??(p.forge?7:6)
 const k=types[p.breed]||(boss?p.world===0?'soarer':p.crown===8?'paladin':kings[theme]||'knight':p.kind==='wing'?'kite':p.kind==='shell'?'scrap':'lens')
 const scheme=schemes[theme]||schemes[6]
 const [dark,plate,light,key]=scheme
 const skill=attacks[p.warn?.id??p.move],u=p.warn?1-p.warn.t/p.warn.total:0
 const wind=Math.sin(Math.min(1,u*1.28)*PI*.5)*(1-Math.max(0,u-.84)*5.6),hit=(p.recoil||0)/15
 const leap=skill?Math.sin(PI*u)*skill.arc:0
 const speed=wave=>p.ice?0:wave
 const den=hunts[p.warden],champ=humanoid(p.warden)
 const scale=champ ? .91 : boss?(animal.has(k)?1.46:1.55):p.elite?1.18:1
 c.save();c.scale(p.face*scale,scale)
 if(skill&&(p.warn||hit)){
  const a=skill.fx
  c.translate(0,-leap)
  if((a==='twirl'||a==='guard')&&!den)c.rotate(u*u*PI*2)
  else c.rotate((hit-wind)*(a==='swoop'?.43:a==='draw'?.23:a==='bind'?-.14:.09))
 }
 if(p.break)c.rotate(-.27)
 if(p.flash>0){c.translate(-p.flash*1.6,-p.flash);c.rotate(-p.flash*.032)}
 if(p.ice)c.filter='brightness(1.25) hue-rotate(133deg)'
 if(p.elite||boss){
  glow(c,0,-72,106,108,p.phase===2?'blood':key,.58)
  if(!low)seal(c,0,-4,69,den?den.attack[8]:key,time*.0007,.22)
 }
 if(p.warn){
  glow(c,35,-86,42+wind*52,58,'fire',wind)
  star(c,33,-99,6+wind*14,'fire',time*.006)
 }
 if(den){
  const tint=den.attack[8],phase=time*.0015
  const pos=champ?-121:-70
  if(!low)seal(c,-8,pos,champ?77:53+wind*13,tint,phase,.32)
  for(let n=0;n<3;n++){
   const a=phase+2*PI*n/3
   star(c,-8+cos(a)*(champ?78:54+wind*12),pos+sin(a)*(champ?78:54+wind*12),5+wind*4,tint,a)
  }
 }
 const stamp=k+theme+p.elite+p.phase+p.crown+p.world+p.warden
 if(!cache.cv||cache.stamp!==stamp||time-cache.at>=(p.warn||hit?26:low?69:42)){
  if(!cache.cv){
   const cv=document.createElement('canvas');cv.width=430;cv.height=328
   cache.cv=cv;cache.ctx=cv.getContext('2d',{willReadFrequently:true});cache.ctx.translate(205,302)
  }
  const dt=min(.08,(time-(cache.at||time))/1000)
  cache.t=(cache.t??(Number(p.id?.slice(1))||0)*.9)+speed(dt)
  cache.run=(cache.run||0)+((p.jog?1:0)-(cache.run||0))*min(1,dt*15)
  cache.stamp=stamp;cache.at=time
  cache.ctx.clearRect(-205,-302,430,328)
  if(champ)cache.box=champion(cache,p,low,u,hit,dt)
  else cache.box=carve(cache,p,k,boss,den,theme,dark,plate,light,wind,hit,low,u)
 }
 const rect=cache.box
 if(rect)c.drawImage(cache.cv,rect[0],rect[1],rect[2],rect[3],rect[0]-205,rect[1]-302,rect[2],rect[3])
 else c.drawImage(cache.cv,-205,-302)
 c.restore()
}
function carve(cache,p,k,boss,den,theme,dark,plate,light,wind,hit,low,u){
  const m=canvasMesh(!!(boss||den)&&!low)
  const mask=boss?(p.crown??(theme<6?theme+2:theme-6)):masks[k]
  const tempo=[1.11,.86,1.35,.76,1.2,.92,1.34,.68,1.03,1.2,1.26,1.11,.78,.85,.77,1.12,.8,1.29][p.breed]||1
  const d={k,boss,den,low,mask,dark,plate,light:den?den.color:p.phase===2?0xff6532:light,wind,hit,t:cache.t*tempo,run:cache.run}
  m.begin(.29+sin(cache.t*1.6)*.06+wind*.22+(den?.zone===4&&p.warn&&attacks[p.warn.id]?.fx==='twirl'?u*u*(3-2*u)*2*PI:0),den?[1,4,5,5,3,2,2,2][den.zone]:0)
  if(k==='soarer'){
   const y=-101+12*sin(cache.t*2)+wind*9
   m.loft([[-137,y-24,0,2],[-84,y,0,18],[-39,y,0,31],[10,y,0,48],[58,y,0,25],[69,y,0,0]],dark,10)
   for(let j=0;j<7;j++){
    claw(m,-34+j*9,y,23,-2.36+sin(cache.t*3)*.51+j*.23,104-j*6,11,j%2?light:plate)
    claw(m,-55+j*6,y+9,19,2.77-sin(cache.t*2)*.24-j*.12,87-j*5,8,j%2?brass:plate)
   }
   crest(m,11,45,y+41,94,.12*wind,17)
  }else if(animal.has(k))quadruped(m,d)
  else if(flight.has(k))airborne(m,d)
  else if(den)carapace(m,d)
  else if(['mantis','cap','spider'].includes(k))stalker(m,d)
  else sentinel(m,d)
  return m.end(cache.ctx,null,true)
}
