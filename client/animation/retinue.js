// Smaller biped rig for enemy ranks. Limbs bend around a knee or elbow
// pole, while the hands remain on the string, shield, or weapon haft.
import {spur} from './wildlife.js'
import {crest} from './visage.js'
import {crownPiece} from './creatures.js'
const {min,max,sin,cos,hypot,sqrt,PI}=Math
const gold=0xe6b567,ivory=0xffecd6
// Coat, cloak, harness, pauldrons, shaft, greave. Individual masks are
// attached above the collar after the chest has completed its rotation.
const kits={
 archer:[51,57,63,81,81,63],ranger:[50,56,94,85,85,66],duelist:[52,55,75,92,76,68],
 shield:[95,58,95,80,95,80],witch:[49,55,60,93,71,65],wraith:[49,55,73,93,71,65],
 knight:[95,58,95,92,90,80],paladin:[48,59,80,88,76,64],
 engine:[80,88,81,88,81,80],smith:[95,57,80,90,81,80]
}
// World bosses dress apart from the dungeon guardian sharing their frame.
const thrones={1:[51,57,81,90,90,80],5:[80,57,81,81,91,80],7:[55,55,73,89,89,65],3:[95,58,90,90,90,80]}
function hinge(a,b,left,right,pole){
 const x=b[0]-a[0],y=b[1]-a[1],d=hypot(x,y)||1
 const l=min(left+right-.1,max(d,Math.abs(left-right)+.12))
 const radius=(l*l+left*left-right*right)/(2*l)
 const normal=sqrt(max(0,left*left-radius*radius))*pole
 return [a[0]+(x*radius-y*normal)/d,a[1]+(y*radius+x*normal)/d,(a[2]+b[2])*.5]
}
const line=(a,b,t,r,w=r)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),r,w]
const at=(a,dx,dy,dz,w,h=w)=>[a[0]+dx,a[1]+dy,a[2]+dz,w,h]
export function retainer(m,d){
 const {k,t,run,wind,hit,light,boss,low}=d
 const bow=k==='archer'||k==='ranger',mage=k==='witch'||k==='wraith',engine=k==='engine'||k==='smith'
 const sword=k==='duelist',guard=k==='shield'||k==='knight'||k==='paladin'
 const [coat,cape,belt,armor,tool,boots]=thrones[d.world]||kits[k]||kits.knight
 const scale=(engine?1.31:guard?1.12:mage?.91:.96)*(boss?1.12:1),N=low?7:12
 const stride=t*(sword?11:bow?9:engine?6:7.81),pace=sin(stride)*run
 const y=(mage?-74+4*sin(t*2.2):-60)+wind*10+(d.stagger||0)*8+run*3.26*cos(2*stride)+sin(t*3.1)*1.44
 const x=11*hit-7*wind+pace*2,hip=[x,y,0]
 const ry=8*wind-3.2*hit+1.9*sin(3.2*t+.3)
 const rx=19*hit-(mage?12:8)*wind-(d.hurt||0)*12+(d.stagger||0)*22+3.1*run+1.46*pace
 const X=x+5+rx,Y=y-44+ry
 const neck=[X,Y,0],width=scale*15,breath=sin(t*3.1)*.36
 if(boss)crownPiece(m,d,X-4,Y+4)
 if(mage){
  // Casters drift above the floor inside a long, tattered robe.
  const sway=-10*run-8*hit+5*sin(t*2.6)
  m.cloth([at(hip,0,-6,0,12,14),at(hip,sway*.2,14,0,15,18),at(hip,sway*.6,36,0,19,22),at(hip,sway,54,0,22,25),at(hip,sway,58,0,8)],cape,N,true,.9)
  for(let i=0;i<(low?3:5);i++){
   const o=(i/((low?3:5)-1)-.5)*2
   spur(m,x+sway+o*16,y+50,o*12+6,1.75+o*.2+sin(t*4+i)*.15,20+(i%2)*8,7,i%2?coat:cape,5)
  }
 }else for(const s of [-1,1]){
  const a=stride+PI*(s===1?1:0)
  const lift=run*16*max(0,sin(a))+(d.air||0)*(s>0?18:8)
  const u=hip[0]+s*(17-9*run+wind*5)+run*25*cos(a)+hit*(s===1?9:-2)
  const start=at(hip,s*5,1,s*7.62,1),foot=[u,-7-lift,s*11.7]
  const knee=hinge(start,foot,30.67,31,-1)
  m.cloth([line(start,knee,-.08,6.2),line(start,knee,.09,9.1*scale),line(start,knee,.51,8.2*scale),
   line(start,knee,.86,6.5),line(start,knee,1,6.4),line(knee,foot,.4,7.1),line(knee,foot,1,5.3)],boots===63?63:60,N,false,s*.89)
  m.cloth([line(start,knee,.77,3.6),line(start,knee,.9,7.6),at(knee,1.14,0,0,7.8),
   line(knee,foot,.35,7.3),line(knee,foot,.81,5.6),line(knee,foot,1,5.2)],boots,N,false,s*.91)
  m.cloth([at(foot,-9,3.4,0,2.4),at(foot,-6,2.2,0,5.2,5.4),at(foot,-1,1,0,6.3,5.8),at(foot,6,1.2,0,6.2,5.4),at(foot,14,3.2,0,4.6,4.8),at(foot,20,4.2,0,.4)],boots,N,false,s*1.16)
  if(!low)m.loft([line(start,knee,.871,7.01),line(start,knee,.912,7.13)],gold,7)
 }
 if(bow){
  // Quiver slung across the back.
  m.cloth([[X-4,Y+34,-8,6],[X-14,Y+12,-10,7],[X-22,Y-4,-11,8]],63,7)
  for(let i=0;i<3;i++){
   m.loft([[X-22,Y-4,-11+i*3-3,1],[X-30+i*4,Y-18,-11+i*4-4,1]],ivory,4)
   spur(m,X-28+i*3,Y-14,-11+i*4-4,-2,10,3,armor)
  }
 }
 // A billowing lined cloak is attached across both shoulder blades.
 const folds=[],edge=[]
 for(let i=0;i<=5;i++){
  const u=i*.2,row=[]
  for(let j=0;j<=6;j++){
   const v=j/6,a=v*2-1,wave=sin(t*5-u*6+v*4)
   const X0=X-7-(X-x+11)*u-(14+31*run+21*hit)*u*u+3*wave*u
   const Y0=Y+2+u*((mage?91:76)-u*(17*run+12*hit))+6*u*u*wave+5*sin(3*PI*v)*u
   const Z0=(13+u*(mage?23:13))*a+7*sin(t*4.5-u*5)*u
   row.push([X0+4*cos(j*2.8)*u,Y0,Z0,v,u])
   if(i===5)edge.push([X0+4*cos(j*2.8)*u,Y0,Z0,.74])
  }
  folds.push(row)
 }
 m.panel(folds,cape)
 if(!low)m.loft(edge,gold,5)
 // Hip armor and breastplate are two overlapping tapered sections.
 m.cloth([at(hip,-8,24,0,16,19),at(hip,-2,14,0,16,18),at(hip,0,7,0,14,16),at(hip,0,-4,0,11,13)],cape,N,true,.83)
 m.cloth([line(hip,neck,-.11,12,13),line(hip,neck,.12,11*scale,13),line(hip,neck,.4,width*.88,width),
  line(hip,neck,.67,width+breath,width*1.26),line(hip,neck,.89,width*.81,width*1.23),
  line(hip,neck,.98,7.6,11.6),line(hip,neck,1.16,6,7.3)],coat,N,true,1.19)
 m.cloth([line(hip,neck,-.055,14,17),line(hip,neck,.02,14.2,16.7),line(hip,neck,.127,13.5,15.8)],belt,N,true,.42)
 m.cloth([at(neck,-1,-7,0,9,10),at(neck,-1,0,0,12.62,13.6),at(neck,1,6,0,14.2,17),
  at(neck,2,12,0,14,16.71)],cape,N,true,.82)
 m.crystal(X+width,Y+13,7,4.15+wind*1.25,light,t*60)
 if(boss||mage){
  for(const s of [-1,1])for(let i=0;i<(low?2:4);i++){
   const a=-2.8+i*.21+wind*.43+sin(t*3+i)*.11
   spur(m,X-7,Y+8,s*16,a,(guard?61:engine?38:44)-i*5,6.1,i%2?armor:tool,-6,s*6)
  }
 }
 for(const s of [-1,1]){
  const z=(width+2.81)*s,target=bow?s*5:z
  const p=[X-3.16*s+4.28*pace*s,Y+6.6+1.52*s*sin(t*3),z]
  const aim=mage?34:sword?62:51
  const u=X+23+12*hit-(sword?31:16)*wind
  let px=bow?(s===1?X+53:X+37-25*wind):s===1?u:X+34+8*wind
  let py=bow?Y+7.94:Y+34-(s===1?aim*wind:0)+13*hit+s*4*pace-(s<0&&guard?8:0)
  if(d.stagger){px=X+14+s*6;py=Y+50}
  else if(mage&&s<0){px=X+30+12*wind;py=Y+28-32*wind+4*sin(t*3)}
  else if(sword&&s<0){px=X+8-10*hit;py=Y+40}
  const hand=[px,py,target],elbow=hinge(p,hand,28,28.5,1)
  m.cloth([at(p,0,-2,0,3),line(p,elbow,.2,7.1*scale),line(p,elbow,.7,6.1),line(p,elbow,1,5.55),
   line(elbow,hand,.36,6.57),line(elbow,hand,.91,4.25),line(elbow,hand,1,4.03)],coat,N,false,s*.96)
  m.cloth([line(elbow,hand,.19,6.89),line(elbow,hand,.3,7.21),line(elbow,hand,.7,5.1),line(elbow,hand,.89,5.16)],boots,7,false,1.26)
  m.cloth([at(p,-1,-10*scale,0,.32),at(p,0,-7*scale,0,8*scale),at(p,0,-.36,0,11*scale,12.5*scale),
   at(p,1,5*scale,0,10.4*scale,11.2*scale),at(p,-.18,8*scale,0,7.7*scale)],armor,N,true,1.32)
  if(!low){
   m.crystal(p[0]+1,p[1]+1,z+s*11*scale,2.93,light,t*60)
   m.loft([line(elbow,hand,.21,7.32),line(elbow,hand,.26,7.39)],gold,7)
  }
  m.ball(px,py,target,5.61,5.3,5.82,0x37314c,7)
  if(bow&&s===1){
   const pull=X+36-25*wind
   for(const dir of [-1,1]){
    const limb=(a,b,w)=>[px+a,py+b*dir,target,w]
    m.cloth([limb(0,0,2.7),limb(5,14,4.13),limb(4,24,3.43),limb(-6,36,2.24),limb(-13,45,.63)],tool,7,false,.55)
    m.loft([limb(-13,45,.61),[pull,py,target,.59]],ivory,4)
    spur(m,px+7,py+14*dir,target,dir*.88,13,2.78,armor,-dir*3)
   }
   if(wind>.03){
    m.loft([[pull,py,target,1.14],[pull+55,py,target,1.13]],ivory,5)
    spur(m,pull+51,py,target,0,14,4,tool)
   }
  }else if(!bow&&s===1){
   const a=(engine?-.35:mage?-1.62:-1.23)-wind*(mage?.57:1.47)+hit*(sword?2.16:1.79)
   const at=(l,r,w=r)=>[px+l*cos(a),py+l*sin(a),target,r,w]
   m.cloth([at(-13,1.25),at(-12,3.1),at(12,2.24),at(48,2.51),at(63,3),at(66,.2)],81,7,false,.32)
   if(mage){
    m.crystal(...at(59,8.32).slice(0,3),8.32+wind*3,light,t*60)
    for(let i=0;i<5;i++){
     const angle=.68*t+i*PI*.4,center=at(59,1)
     spur(m,center[0]+8*cos(angle),center[1]+8*sin(angle),target,angle+.77,13,3.19,armor,4)
    }
   }else if(engine){
    const [a0,b0]=at(48,1)
    m.cloth([[a0,b0-22,target,.32],[a0,b0-17,target,15],[a0,b0,target,22],
     [a0,b0+17,target,15],[a0,b0+22,target,.31]],armor,10,true,.9)
    for(let i=0;i<8;i++){
     const q=i*PI/4+t*(k==='engine'?5.92:.75)
     spur(m,a0+cos(q)*15,b0+sin(q)*15,target,q,18,6.9,i%2?81:armor)
    }
    m.crystal(a0,b0,target+20,9.25,light,t*60)
   }else{
    const W=boss?1.5:sword?.75:1
    m.cloth([at(9,5,3),at(10,13*W,4),at(13,6*W,4),at(20,7*W,4),at(63,4*W,2),at(boss?89:76,.12)],tool,8,false,1.45)
    if(boss&&!low)m.loft([at(20,1.2,4.6),at(60,1,3),at(80,.2)],light,4)
    m.crystal(...at(13,1).slice(0,3),4.37,light,t*60)
   }
  }else if(mage){
   // A focus orb floats over the free palm.
   m.crystal(px+6,py-12,target,6+4*wind,light,t*60)
   if(!low)for(let i=0;i<3;i++){const q=t*3+i*2.09;spur(m,px+6+cos(q)*10,py-12+sin(q)*10,target,q+1.5,9,2.6,armor,3)}
  }else if(sword){
   // Scabbard at the hip; the blade leaves it on the draw.
   m.cloth([[x+14,y-4,target,3.6],[x-20,y+10,target,3.4],[x-52,y+24,target,2.6],[x-55,y+25,target,.5]],60,6)
   m.loft([[x+12,y-3,target,4.3],[x+16,y-5,target,4.3]],gold,6)
   for(let i=0;i<(low?1:3);i++){const q=t*2+i*2.1;spur(m,X+cos(q)*40,Y+30+sin(q*1.3)*30,sin(q)*20,q,9,4,92,3)}
  }else if(engine){
   m.cloth([at(hand,-8,0,0,6),at(hand,0,0,0,11),at(hand,10,0,0,10),at(hand,14,0,0,3)],armor,8)
  }else if(guard){
   const shield=(a,b,w,h=w)=>[px+a+wind*6,py-6+b,target,w,h]
   m.cloth([shield(15,-39,.19),shield(16,-28,9,26),shield(15,-8,11,28),shield(17,17,8.77,21),shield(20,42,.32)],armor,10,true,.6)
   m.cloth([shield(17,-35,.12),shield(21,-27,7,19),shield(23,-6,6,21),shield(24,21,5,14),shield(22,38,.24)],coat,8,true,.77)
   m.crystal(px+28,py-9,target+6,6.82,light,t*60)
  }
 }
 if(d.mask!=null&&crest(m,d.mask,X+2,Y+2,boss?54:47,.113*wind-.13*hit+.046*sin(t*3),4))return
 m.ball(X,Y-16,0,17,18,18,armor===80?0x393850:0x604063,9)
 m.crystal(X+13,Y-14,9,4.8,light,t*60)
}
