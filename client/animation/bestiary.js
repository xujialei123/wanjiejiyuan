import {defeatPose,defeatSpan} from './defeat.js'
import {sampleEnemy} from './budget.js'
import {retainer} from './retinue.js'
import {hide,paw,pupil,tail,wingFeather,kiteWing,spur,skins} from './wildlife.js'
import {sentinel,membrane,flyerBody,reaper,toadstool,leviathan,crownPiece,eliteMark} from './creatures.js'
import {attacks} from '/config/foes.js'
import {hunts} from '/config/hunt.js'
import {crest} from './visage.js'
import {humanoid,champion} from './warden.js'
import {canvasMesh} from './mesh.js'
import {glow,star,seal,shards} from './astral.js'
const {cos,sin,PI,min,max}=Math
const black=0x1e1a34,metal=0x3e4563,bone=0xffefcf,brass=0xe6a348
// Fighting silhouettes share a motion family. Individual horns, antennae,
// muzzle, shields and weapons follow their parent joints through the wind-up.
const types=['boar','archer','wasp','mole','spider','orb','mantis','cap','ranger','fox','wisp','duelist','eye','lizard','witch','bat','shield','hound']
const kings=['lion','engine','stag','fox','wraith','knight','paladin','smith']
const masks={boar:24,archer:25,wasp:26,mole:27,spider:28,mantis:29,ranger:30,duelist:31,witch:32,lizard:33,bat:34,shield:35,hound:10,scrap:9,fox:5}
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
 const stride=t*(k==='mole'?6:k==='hound'?11:k==='fox'?9:8),h=tall?81:cat?52:k==='lion'?63:k==='lizard'?38:k==='mole'?42:47
 const y=-h+4*run*sin(2*stride)+12*wind-5*hit+2*sin(t*3)
 const x=34+19*hit-12*wind+run*4*cos(stride)
 if(boss)crownPiece(m,d,x-30,y-(tall?62:44))
 for(const s of [-1,1])for(const end of [-1,1]){
  const X=end*32,phase=stride+(s===end?0:PI)+end*.5
  const foot=X+end*4+run*18*cos(phase)-wind*9*end+(d.air||0)*end*14,Y=-8-run*21*max(0,sin(phase))-(d.air||0)*(10+6*sin(t*14+end+s))
  const z=s*15
  if(d.den){
   const H=X-end*7,K=y*.58+3*run*cos(phase)
   m.cloth([[X,y-8,z,4],[X,y+1,z,cat?10:14],[H-1,K-7,z,9],[H,K,z,7],
    [foot-5,Y-15,z,5],[foot,Y,z,6],[foot+5,Y+3,z,7],[foot+11,Y+6,z,1]],cat?4:9,10,false,.84)
   m.cloth([[H-2,K-5,z,3],[H,K-1,z,9,10],[H,K+4,z,8],[foot-5,Y-9,z,5.7],[foot,Y-5,z,6]],cat?9:8,8)
   m.crystal(H+1,K,z+s*8,2.4,light,t*60)
   if(!d.low)for(const dz of [-5,5])claw(m,foot,Y+4,z+dz,0,13,2.6,bone)
   claw(m,foot,Y+4,z,0,13,3,bone)
  }else paw(m,d,X,y,z,end,phase,foot,Y,tall,cat)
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
 }else hide(m,d,x,y)
 const many=k==='fox'?(boss?9:3):1
 for(let i=0;i<many;i++){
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
  }else tail(m,d,y,i,many)
 }
 for(let i=0;i<(k==='hound'?3:1);i++){
  const z=i===0?0:i===1?22:-22,ux=x+12-i*5,uy=y-(tall?43:15)+13*wind+9*hit+(i?10:0)+(d.den&&cat?[-12,6,-3][i]+sin(t*3+i*1.5)*4:0)
  m.cloth([[x-12,y,0,18],[ux-11,uy+6,z,13],[ux,uy,z,11]],skins[d.hide||k][1],7,false,.86,dark)
  if(d.den&&!cat){
   m.cloth([[x-17,y,0,15],[x+1,y-5,0,25],[ux-3,uy+6,0,17],[ux+8,uy+3,0,7]],14,10)
   for(const s of [-1,1])m.crystal(x,uy+10,s*23,5,light,t*60)
  }
  if(d.mask!=null&&crest(m,d.mask,ux+6-z*.31,uy+(tall?31:23),tall?103:k==='lion'?79:k==='hound'?48:k==='fox'&&boss?75:k==='fox'?62:k==='mole'?58:k==='lizard'?53:k==='boar'?60:66,.21*wind-.18*hit+sin(t*3+i)*.04,z*.89+7))continue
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
   if(k==='kite'&&!d.den)kiteWing(m,d,x,y,z,v)
   for(let i=0;i<4;i++){
    if(d.den){
     const u=i*13,X=x-82-u*.48,Y=y-35+u*1.28-v*49+16*wind
     const Q=y-30-u*.18-v*14
     m.cloth([[x-7,y,z*.38,5],[x-24,Q,z*1.35,9,7],[x-45-u*.5,Q+u*.36-v*7,z*2.1,11,6],
      [X+17,Y-6-v*4,z*2.6,7,4],[X,Y,z*2.84,.12,.1]],i%2?4:9,8,false,1)
     m.cloth([[x-6,y-2,z*.38,2],[x-26,Q-5,z*1.35+s*5,4.6],[x-45-u*.5,Q+u*.36-v*7-7,z*2.1+s*4,2.5],[X,Y,z*2.84,.1]],i===0?8:4,6)
     if(!d.low)m.crystal(x-40-u*.5,Q+u*.36-v*7,z*2.1+s*7,3,light,t*60+i)
    }else if(k==='bat'){if(!i)membrane(m,d,x,y,z,v)}
    else wingFeather(m,d,x,y,z,i,v)
   }
   if(k!=='bat')for(let j=0;j<2;j++){
    const a=1.42+sin(t*4+j)*.53+.32*wind
    spur(m,x+j*13-10,y+8,z,a,21,3.7,k==='wasp'||d.forge?81:80,-5.5,2)
   }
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
  flyerBody(m,d,x,y)
 }else return sentinel(m,d)
 if(d.mask==null)return
 if(crest(m,d.mask,x+19,y+20,k==='bat'||k==='kite'?48:42,-.16*hit+.08*sin(t*4),8))return
 pupil(m,d,x+16,y,16,true)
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
   cloth([[X*.36,y,0,8],[X*.57,y-6,z*.74,6.6],[upper,H,z,5.8],[upper+1,H+2,z,8.4,7.2],
    [X*1.16+w*9,H*.52,z*1.23,5.8],[fx,fy-13,z*1.4,3.6],[fx-4,fy,z*1.4,.2]],9,8)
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
  const mat=93
  m.cloth([[X*.36,y,0,7],[X*.84,y-21+v*11,z,6,6],[X*1.15+v*9,-19,z,4,4],[X*1.25+v*15,-2-13*max(0,v),z,.35]],mat,6,false,.93)
  if(s>0&&!d.low)m.crystal(X*.84,y-21+v*11,z+6,2.33,light,t*60+i)
 }
 const coat=93
 m.cloth([[-54,y-10,0,.1],[-42,y-8,0,20],[-26,y-11,0,30,28],[-8,y-8,0,32,30],[6,y-5,0,27,26],[18,y,0,15]],coat,10,false,.83)
 m.cloth([[3,y,0,10],[14,y,0,18,19],[22,y-2,0,16.3,18],[33,y+1,0,12],[39,y+6,0,1]],80,9,false,1.24)
 for(let i=0;i<(d.low?3:5);i++){
  const u=i*11-36
  spur(m,u,y-23,(i%2)*8-4,-1.83,20+sin(i)*7+wind*8,7,i%2?89:coat,-6)
  if(!d.low)m.crystal(u,y-3,24-2.4*Math.abs(i-2),2.58,light,t*60+i)
 }
 for(const s of [-1,1]){
  if(!d.mask){
   m.crystal(31,y-4,s*9,5.18,light,t*60)
   claw(m,27,y+4,s*9,.7+wind,20,4,bone)
  }
 }
 if(d.mask!=null)crest(m,d.mask,28,y+16,46,.14*wind-.13*hit+.039*sin(t*4),15)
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
  if(!(a==='twirl'||a==='guard'))c.rotate((hit-wind)*(a==='swoop'?.43:a==='draw'?.23:a==='bind'?-.14:.09))
 }
 if(p.break)c.rotate(champ?-.27:-.1+.03*sin(time*.012))
 if(p.flash>0){c.translate(-p.flash*1.6,-p.flash);c.rotate(-p.flash*.032);c.scale(1-p.flash*.008,1+p.flash*.01)}
 if(p.h>0&&!champ)c.rotate(-min(.35,p.h*.006))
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
 const stamp=k+theme+p.elite+p.phase+p.crown+p.world+p.warden+!!p.break+!!p.forge
 cache.seen=time;cache.mob=p;cache.died=null;cache.form=[k,scale,key]
 const notice=p.warn?.id
 if(!cache.cv||cache.stamp!==stamp||p.flash>0&&!cache.hurt||sampleEnemy(cache,time,p.id,low,notice,hit,boss||champ)){
  cache.warning=notice;cache.impact=hit;cache.hurt=p.flash>0
  if(!cache.cv){
   const cv=document.createElement('canvas');cv.width=430;cv.height=328
   cache.cv=cv;cache.ctx=cv.getContext('2d',{willReadFrequently:true});cache.ctx.translate(205,302)
  }
  const dt=min(.08,(time-(cache.at||time))/1000)
  cache.t=(cache.t??(Number(p.id?.slice(1))||0)*.9)+speed(dt)
  cache.run=(cache.run||0)+((p.jog?1:0)-(cache.run||0))*min(1,dt*15)
  cache.stamp=stamp;cache.at=time
  const prev=cache.box
  if(prev)cache.ctx.clearRect(prev[0]-205,prev[1]-302,prev[2],prev[3])
  else cache.ctx.clearRect(-205,-302,430,328)
  if(champ)cache.box=champion(cache,p,low,u,hit,dt)
  else cache.box=carve(cache,p,k,boss,den,theme,dark,plate,light,wind,hit,low,u)
 }
 const rect=cache.box
 if(rect)c.drawImage(cache.cv,rect[0],rect[1],rect[2],rect[3],rect[0]-205,rect[1]-302,rect[2],rect[3])
 else c.drawImage(cache.cv,-205,-302)
 c.restore()
}
function carve(cache,p,k,boss,den,theme,dark,plate,light,wind,hit,low,u){
  const m=canvasMesh(!!(boss||den)&&!low),fx=attacks[p.warn?.id]?.fx
  const mask=boss?(p.crown??(theme<6?theme+2:theme-6)):masks[k]
  const tempo=[1.11,.86,1.35,.76,1.2,.92,1.34,.68,1.03,1.2,1.26,1.11,.78,.85,.77,1.12,.8,1.29][p.breed]||1
  const forge=!!p.forge&&!boss,stagger=p.break?1:0,hurt=min(1,(p.flash||0)/7)
 const d={k,boss,den,low,mask:forge&&k==='kite'?34:mask,dark,plate,light:den?den.color:p.phase===2?0xff6532:light,
  wind:max(wind,stagger*.75),hit,t:cache.t*tempo,run:cache.run,forge,hide:forge&&k==='scrap'?'ember':null,
  rage:boss&&p.phase===2,world:p.world,stagger,hurt,air:p.h>0?min(1,p.h/30):0}
  // Spins turn the body about its own axis instead of flipping the sprite.
  const spin=p.warn&&(den?den.zone===4&&fx==='twirl':fx==='twirl'||fx==='guard')?u*u*(3-2*u)*2*PI:0
  m.begin(.29+sin(cache.t*1.6)*.06+wind*.22+spin,den?[1,4,5,5,3,2,2,2][den.zone]:0)
  if(k==='soarer'){
  leviathan(m,d,(x,y)=>crest(m,11,x,y,90,.12*wind-.1*hit,17))
 }else if(animal.has(k))quadruped(m,d)
  else if(flight.has(k))airborne(m,d)
  else if(den)carapace(m,d)
 else if(k==='mantis')reaper(m,d,(x,y)=>crest(m,mask,x,y,44,.14*wind-.13*hit+.039*sin(d.t*4),15))
 else if(k==='cap')toadstool(m,d)
 else if(k==='spider')stalker(m,d)
 else retainer(m,d)
 if(p.elite&&!den&&!boss)eliteMark(m,d,animal.has(k)?-6:0,animal.has(k)?-92:k==='spider'?-92:k==='cap'?-112:k==='mantis'?-140:flight.has(k)?(k==='lens'||k==='orb'?-150:-122):-156)
  return m.end(cache.ctx,null,true)
}
// Reuse the last painted layer: no extra rasterisation while a pack falls.
export function fallen(c,p,cache,time,low){
 if(!cache.cv||!cache.form)return
 cache.died??=time
 const [k,scale,key]=cache.form,boss=p.kind==='gate'
 const u=min(1,max(0,(time-cache.died)/defeatSpan(boss)))
 const champ=humanoid(p.warden)
 const family=champ?'biped':k==='soarer'||k==='wasp'||k==='bat'||k==='kite'?'wing':flight.has(k)?'float':animal.has(k)?'beast':k==='spider'||k==='mantis'||k==='cap'?'crawler':'biped'
 const q=defeatPose(family,u,-(p.h||0)/scale)
 c.save();c.scale(p.face*scale,scale)
 const base=c.globalAlpha
 c.globalAlpha=base*q.alpha
 c.fillStyle='#06102688';c.beginPath();c.ellipse(q.x*.6,0,(boss?98:54)/scale,12/scale,0,0,7);c.fill()
 c.save();c.translate(q.x,q.y)
 if(family==='float'){c.translate(0,-80);c.rotate(q.rot);c.scale(q.sx,q.sy);c.translate(0,80)}
 else{c.rotate(q.rot);c.scale(q.sx,q.sy)}
 if(q.flash>0&&!low)c.filter='brightness('+(1+q.flash*1.4).toFixed(2)+')'
 const rect=cache.box
 if(rect)c.drawImage(cache.cv,rect[0],rect[1],rect[2],rect[3],rect[0]-205,rect[1]-302,rect[2],rect[3])
 else c.drawImage(cache.cv,-205,-302)
 c.restore()
 c.globalAlpha=base
 if(!low){
  c.save();c.translate(q.x,-50)
  glow(c,0,0,70,70,key,.7*(1-u))
  shards(c,u,key,cache.t||0,boss?16:8,boss?1.1:.7)
  c.restore()
 }
 c.restore()
}
