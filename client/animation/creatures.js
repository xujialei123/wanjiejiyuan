// Distinct bodies for the sentinels, insects, the sky dragon and the
// regalia carried by guardians. Pure geometry: no DOM, so every part can be
// audited against the vertex buffer in Node.
import {spur,shell} from './wildlife.js'
const {sin,cos,PI,min,max,abs}=Math
const gold=0xe8b25c,ivory=0xfff0d2,ink=0x1c1630
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

// A closed hoop in 3D. `tilt` leans it, `squash` tips it towards the viewer.
export function hoop(m,x,y,z,r,w,col,tilt=0,squash=.3,n=20,from=0,to=2*PI){
 const pts=[],c=cos(tilt),s=sin(tilt)
 for(let i=0;i<=n;i++){
  const a=from+(to-from)*i/n,u=r*cos(a),v=r*squash*sin(a)
  pts.push([x+u*c-v*s,y+u*s+v*c,z+r*sin(a)*Math.sqrt(max(0,1-squash*squash)),w])
 }
 m.loft(pts,col,5)
}
function shard(m,x,y,z,a,l,w,tile){
 const c=cos(a),s=sin(a),at=(u,k)=>[x+c*l*u,y+s*l*u,z,w*k,w*k*.8]
 m.cloth([at(-.5,.1),at(-.18,1),at(.15,.9),at(.5,.1)],tile,6,false,1.1)
}
function tendril(m,x,y,z,len,w,tile,t,i,spread,lift=0,n=6){
 const pts=[]
 for(let j=0;j<=n;j++){
  const u=j/n
  pts.push([x+spread*u-u*u*14+u*7*sin(t*3.4-u*4+i*1.7),y+len*u-lift*u*u,z+u*5*cos(t*2.6-u*3+i),max(.15,w*(1-u*.97))])
 }
 m.cloth(pts,tile,6,false,.8)
 return pts[n]
}

// ---- Floating sentinels -------------------------------------------------
export function sentinel(m,d){
 const {k,t,wind,hit,light,low,run}=d
 const y=-80+7*sin(t*3.2)+8*wind,x=-10*wind+12*hit
 const open=wind+hit*.6,N=low?7:10,clock=t*60
 if(k==='lens'){
  const body=d.forge?90:80,core=d.forge?90:89,trim=d.forge?81:88
  // Split obelisk. The two halves part around the core before firing.
  const gap=6+9*open,n=low?7:10
  m.cloth([[x,y-62-gap,0,.2],[x,y-48-gap,0,8,8],[x,y-40-gap,0,12,12],[x,y-16-gap,0,19,18],[x,y-6-gap,0,17,16],[x,y-3-gap,0,6]],body,n,true,.7)
  m.cloth([[x,y+3+gap,0,6],[x,y+6+gap,0,17,16],[x,y+16+gap,0,19,18],[x,y+32+gap,0,12,11],[x,y+38+gap,0,9,9],[x,y+56+gap,0,.2]],body,n,true,.7)
  for(const s of [-1,1])m.cloth([[x,y+s*(9+gap),0,20.5,19.5],[x,y+s*(14+gap),0,20.5,19.5],[x,y+s*(17+gap),0,17,16]],trim,n,true,.9)
  m.crystal(x+4,y,6,11+3*open,light,clock)
  hoop(m,x,y-24-gap,0,33+6*open,1.9,gold,.22*sin(t*1.3),.3,low?12:20)
  hoop(m,x,y+24+gap,0,30+6*open,1.9,gold,-.22*sin(t*1.3),.3,low?12:20)
  for(let i=0;i<(low?3:4);i++){
   const a=t*1.6+i*PI/2,R=27+5*open
   shard(m,x+R*cos(a),y+5*sin(t*3+i),R*sin(a)*.72,PI/2+.3*cos(a),d.forge?28:24,6.2,core)
  }
  if(d.forge)for(const s of [-1,1])spur(m,x+s*12,y-30-gap,4,-PI/2+s*.7,26,6,81,-s*8)
  return
 }
 if(k==='orb'){
  // A miner's lantern: brass cage, glass belly and a swinging hook.
  const sw=sin(t*2.4)*4-run*8
  m.cloth([[x,y-44,0,1],[x,y-38,0,9],[x,y-28,0,24,22],[x,y-22,0,27,25],[x,y-20,0,12]],81,N,true,.8)
  m.cloth([[x+sw*.5,y+20,0,12],[x+sw*.5,y+22,0,25,23],[x+sw*.6,y+30,0,20,19],[x+sw*.7,y+40,0,5],[x+sw*.8,y+48,0,.3]],81,N,true,.8)
  shell(m,x+sw*.25,y,0,20,23,19,89,N)
  m.crystal(x+sw*.25+12,y,17,9+3*open,light,clock)
  for(let i=0;i<5;i++){
   const a=i*2*PI/5+t*.5,R=24+5*open,c=cos(a),s=sin(a)
   m.loft([[x+c*20,y-22,s*20,1.8],[x+sw*.25+c*R,y,s*R,2.2],[x+sw*.5+c*19,y+22,s*19,1.8]],gold,5)
  }
  hoop(m,x,y-50,0,8,1.6,gold,0,1,10)
  for(let i=0;i<3;i++){
   const a=t*1.8+i*2.094
   shard(m,x+40*cos(a),y+16*sin(a*2),30*sin(a),a,18,5,89)
  }
  if(!low)for(let i=0;i<4;i++)m.ball(x+sw-i*3,y+50+i*6,0,2.6-i*.5,2.6-i*.5,2.6-i*.5,i%2?gold:light,5)
  return
 }
 if(k==='wisp'){
  // Paper ghost lantern trailing flames.
  for(let i=0;i<(low?3:5);i++){
   const o=i-(low?1:2),pts=[]
   for(let j=0;j<=6;j++){
    const u=j/6
    pts.push([x-10-u*(58-abs(o)*6+run*14),y+o*6-u*u*34+o*u*10+u*7*sin(t*6-u*5+i),o*5-8,max(.15,(12-abs(o)*2)*(1-u))])
   }
   m.cloth(pts,i%2?92:83,6,false,1)
  }
  const R=25+1.5*sin(t*4)+3*open
  shell(m,x,y,0,R,R*1.1,R,92,N)
  for(const s of [-1,1])m.cloth([[x,y+s*24,0,16],[x,y+s*31,0,15],[x,y+s*33,0,3]],81,8,true)
  if(!low)for(const o of [-15,15])hoop(m,x,y+o,0,R*.9,1.2,0xc23a6a,0,.2,14)
  for(const s of [-1,1]){
   m.ball(x+R*.55+s*8,y-3,R*.9,5.5,7.5,3,0xffe9c4,7)
   m.ball(x+R*.55+s*8+1.5,y-2,R*.9+3,2.4,4,1.5,ink,6)
  }
  m.loft([[x+R*.4,y+11,R*.92,1],[x+R*.55,y+13,R*.95,2.5+open*2],[x+R*.72,y+10,R*.85,1]],0xffe9c4,5)
  tendril(m,x,y+31,0,26,4,92,t,0,0,open*8,4)
  for(let i=0;i<3;i++){
   const a=t*2.2+i*2.094
   m.crystal(x+42*cos(a),y+24*sin(a),20*sin(a),3.8,0xff8fc8,clock+i*20)
  }
  return
 }
 // eye: a single great eye with heavy lids and grasping tendrils.
 const R=26
 for(let i=0;i<(low?4:6);i++){
  const o=i/(low?3:5)-.5
  const tip=tendril(m,x-8+o*30,y+12,o*30-6,48+(i%2)*10,8,i%2?93:84,t,i,o*56-6,open*18)
  if(!low&&i%2)m.crystal(tip[0],tip[1]-3,tip[2],2.6,light,clock)
 }
 for(let i=0;i<5;i++){const a=-2.9+i*.62;spur(m,x-4+cos(a)*20,y+sin(a)*20,-8,a,24+(i%2)*8+wind*8,7,i%2?91:93,5)}
 shell(m,x-4,y,0,R+3,R+3,R,93,N)
 const blink=max(0,sin(t*2.1)-.96)*22*(1-wind),o=1-blink*.7,ex=x+8,ez=R*.75
 m.ball(ex,y,ez,24,20*o,10,0xf4eaff,N)
 m.ball(ex+5,y+1+2*wind,ez+8,11,12*o,5,0x8a2be2,N)
 m.crystal(ex+6,y+1+2*wind,ez+12,7.5*o+1.5*open,0xff4fd8,clock)
 m.loft([[ex+7,y-9*o,ez+21,.3],[ex+7,y+1,ez+22,2.8-wind,2],[ex+7,y+11*o,ez+21,.3]],ink,5)
 for(const s of [-1,1]){
  const lid=(21+5*open)*o
  m.cloth([[ex-27,y,ez+4,3],[ex-10,y+s*lid,ez+8,5,5],[ex+10,y+s*lid,ez+8,5,5],[ex+27,y,ez+4,2]],93,7,false,1)
 }
}

// ---- Wings --------------------------------------------------------------
export function membrane(m,d,x,y,z,v){
 const {wind,low}=d,s=Math.sign(z),lift=v*26-wind*12+(s<0?14:0)
 const root=[x+4,y-8,z*.4],elbow=[x-8,y-36-lift*.5,z*1.3],wrist=[x-26,y-52-lift,z*1.9]
 const tips=[[x-92,y-58-lift*1.2,z*2.6],[x-90,y-22-lift*.9,z*2.5],[x-70,y+6-lift*.6,z*2.2],[x-44,y+18-lift*.3,z*1.6]]
 const edge=[[x-22,y+6,z*.6],...tips.slice().reverse()]
 const rows=[],cols=low?2:3
 // Columns run along each finger; scallops pull the trailing edge inwards.
 for(let i=0;i<=4;i++){
  const u=i/4,row=[]
  for(let f=0;f<5;f++)for(let c=0;c<(f<4?cols:1);c++){
   const q=c/cols,a=mix(edge[f],edge[f+1]||edge[f],q)
   const hub=mix(root,wrist,min(1,(f+q)/2.5))
   const e=mix(a,hub,c?.25:0),p=mix(hub,e,.04+u*.96)
   row.push([p[0],p[1],p[2],(f+q)/4,u])
  }
  rows.push(row)
 }
 m.panel(rows,95)
 m.cloth([[...root,4.5],[...elbow,4],[...wrist,3.6],[...tips[0],.3]],84,6)
 for(let i=1;i<4;i++)m.loft([[...wrist,1.8],[...mix(wrist,tips[i],.5),1.3],[...tips[i],.3]],0x3a1426,4)
 spur(m,wrist[0],wrist[1],wrist[2],-1.2,13,3,91,3)
}
export function flyerBody(m,d,x,y){
 const {k,t,wind,hit,light,low}=d,N=low?7:10
 if(k==='wasp'){
  // Segmented abdomen curls under the thorax to aim the stinger.
  const curl=wind*.9+hit*.5,pts=[]
  for(let i=0;i<=8;i++){
   const u=i/8,a=PI-.25-curl*u*1.3,r=i===8?1:6+11*sin(PI*min(1,u*1.05+.08))*(i%2?.9:1)
   const px=i?pts[i-1][0]+cos(a)*6.5:x-8,py=i?pts[i-1][1]+sin(a)*6.5:y
   pts.push([px,py,0,r])
  }
  m.cloth(pts,82,N,false,1)
  if(!low)for(const i of [2,4,6]){const [a,b,,r]=pts[i];m.loft([[a+1.5,b,0,r*1.06],[a-1.5,b+.5,0,r*1.06]],0x3a2416,8)}
  const e=pts[8],f=pts[7]
  m.loft([[e[0],e[1],0,3.5],[e[0]+(e[0]-f[0])*2.6,e[1]+(e[1]-f[1])*2.6,0,.2]],ivory,5)
  shell(m,x,y,0,13,12,12,81,8)
  return
 }
 if(k==='bat'){
  m.cloth([[x-30,y+14,0,1],[x-22,y+8,0,9],[x-8,y+2,0,14,13],[x+8,y-2,0,14,13],[x+18,y,0,4]],84,N,false,1)
  for(const s of [-1,1]){
   m.cloth([[x-20,y+12,s*7,4],[x-28,y+24,s*9,3],[x-24+hit*10,y+32,s*9,2]],84,6)
   spur(m,x-24+hit*10,y+31,s*9,1.2,9,2.6,91,3)
  }
  return
 }
 // kite: crystal raptor with a fanned tail.
 const body=d.forge?90:88,plume=d.forge?82:86
 m.cloth([[x-36,y+8,0,2],[x-24,y+4,0,12,11],[x-8,y+1,0,18,16],[x+8,y-1,0,17,15],[x+20,y-2,0,11,10],[x+26,y-1,0,3]],body,N,false,.86)
 for(let i=0;i<3;i++)spur(m,x-28,y+6,(i-1)*6,PI-.45+i*.3+sin(t*5+i)*.08,40-abs(i-1)*8,6,i===1?plume:d.forge?90:87,4)
 if(!d.forge){
  // Faceted crystal head with a hooked beak.
  m.cloth([[x+8,y-4,0,8],[x+18,y-8,0,13,12],[x+30,y-6,0,10,9],[x+36,y-3,0,5]],88,8,false,1)
  m.loft([[x+32,y-5,2,6],[x+42,y-3,2,4],[x+48,y+4,2,.3]],gold,6)
  for(const s of [-1,1]){
   m.crystal(x+26,y-8,s*10,3.4,light,t*60)
   spur(m,x+16,y-16,s*5,-2.5+s*.2,26,5,86,4)
  }
 }else{
  for(let i=0;i<3;i++)spur(m,x+14-i*10,y-14,0,-2.2+sin(t*8+i)*.15,22-i*3,6,82,5)
 }
 if(!low)m.crystal(x+6,y+4,13,4,light,t*60)
}

// ---- Mantis and mushroom ------------------------------------------------
export function reaper(m,d,head){
 const {t,run,wind,hit,light,low}=d,N=low?6:9
 const y=-50+8*wind+2*sin(t*4),x=10*hit-6*wind
 for(const s of [-1,1])for(let i=0;i<2;i++){
  const v=sin(t*9+i*PI+s)*run,X=i*44-34
  const knee=[X+v*6,y-16+v*5,s*22],foot=[X+(i?16:-16)+v*14,-1-12*max(0,v),s*30]
  m.cloth([[X*.3,y,0,7],[...knee,6]],85,7)
  m.cloth([[...knee,6.4],[...mix(knee,foot,.5),4.4],[...foot,.5]],94,7)
 }
 m.cloth([[x-70,y-14,0,.5],[x-56,y-10,0,11,10],[x-36,y-4,0,16,14],[x-14,y,0,12,11],[x+4,y-2,0,7]],85,N,false,.9)
 for(const s of [-1,1])spur(m,x-6,y-10,s*8,PI+.12-wind*.4+sin(t*6)*.05,62,11,94,-6,s*6)
 const hx=x+22-8*wind,hy=y-50+6*wind
 m.cloth([[x-4,y,0,9],[x+8,y-18,0,8],[x+14,y-36,0,7],[hx,hy+6,0,6]],85,N,false,1)
 for(const s of [-1,1]){
  // Folded forelegs: elbow low, wrist raised, scythe tucked back.
  const A=(s<0?-.2:0)+sin(t*3+s)*.06-wind*1.3+hit*.2
  const sh=[x+14,y-32,s*8],el=[sh[0]+28*cos(A+.75),sh[1]+28*sin(A+.75),s*18]
  const B=A-.75+hit*.9,wr=[el[0]+30*cos(B),el[1]+30*sin(B),s*20]
  m.cloth([[...sh,4],[...el,5]],85,6)
  m.cloth([[...el,6],[...mix(el,wr,.5),6.5],[...wr,4]],85,7)
  const C=B+2.5-hit*1.9-wind*.6
  spur(m,wr[0],wr[1],wr[2],C,46,8,91,-14)
  if(!low)m.crystal(wr[0],wr[1],wr[2]+4,2.6,light,t*60)
 }
 if(!head(hx+2,hy+16))shell(m,hx,hy,0,12,11,12,85,8)
}
export function toadstool(m,d){
 const {t,run,wind,hit,light,low}=d,N=low?8:12
 const hop=abs(sin(t*8))*run*10,squash=wind*.18-hit*.12+sin(t*3)*.03
 const y=-hop,H=62*(1-squash),W=1+squash*.8
 for(const s of [-1,1]){
  const v=sin(t*8+s*1.6)*run
  m.cloth([[s*8+v*8,y-12,s*12,7],[s*10+v*10,y-5-max(0,v)*6,s*13,8,8],[s*14+v*10,y-2-max(0,v)*6,s*13,3]],91,7)
  spur(m,s*4,y-H*.55,s*18,.6-s*.2-wind*1.6+sin(t*4+s)*.2,24,6,94,6,s*8)
 }
 m.cloth([[0,y-H-4,0,10],[0,y-H*.8,0,15*W],[0,y-H*.45,0,21*W,20*W],[0,y-12,0,20*W,19*W],[0,y-6,0,8]],91,N,true,.6)
 for(const s of [-1,1]){
  m.ball(17*W,y-H*.55,s*8+6,4,6*(1-wind*.5),4,ink,6)
  m.crystal(20*W,y-H*.57,s*8+8,2.3,light,t*60)
 }
 const cy=y-H,R=44*W
 const dome=1-squash
 m.loft([[0,cy-50*dome,0,1],[0,cy-47*dome,0,R*.35],[0,cy-38*dome,0,R*.64],[0,cy-24*dome,0,R*.86],[0,cy-10,0,R],[0,cy-2,0,R*.97],[0,cy+2,0,R*.5]],0xb8283c,N,true)
 m.cloth([[0,cy-51*dome,0,1],[0,cy-48*dome,0,R*.37],[0,cy-39*dome,0,R*.66],[0,cy-25*dome,0,R*.875],[0,cy-11,0,R*1.01]],95,N,true,.6)
 m.cloth([[0,cy-12,0,R*1.01],[0,cy-6,0,R*1.03],[0,cy-1,0,R*.98]],92,N,true)
 m.cloth([[0,cy+1,0,R*.9],[0,cy+6,0,R*.5],[0,cy+8,0,10]],83,N,true)
 for(let i=0;i<(low?3:6);i++){
  const a=i*1.05+.3,h=i%2?36:21,r=R*(i%2?.66:.9)
  m.ball(cos(a)*r,cy-h*dome,sin(a)*r,7,5.5,7,ivory,7)
 }
 for(let i=0;i<3;i++)spur(m,-6+i*6,cy-46*dome,0,-2.3+i*.7,16,5,94,3)
 if(wind>.1||hit>.1)for(let i=0;i<5;i++){
  const a=t*3+i*1.26
  m.crystal(cos(a)*(40+20*hit),cy-10-30*wind+sin(a)*10,sin(a)*30,3.5,light,t*60+i)
 }
}

// ---- Sky dragon ---------------------------------------------------------
export function leviathan(m,d,head){
 const {t,wind,hit,light,low,rage}=d,N=low?7:11,S=low?10:16
 const y=-112+8*sin(t*1.8)+10*wind,x=34+16*hit-14*wind
 const spine=[]
 for(let i=0;i<=S;i++){
  const u=i/S
  const r=u<.12?15+u*40:max(1.5,24*sin(PI*min(1,.28+u*.72))*(1-u*.55))
  spine.push([x-u*190+u*u*10,y-6+sin(u*5.2-t*2.4)*(4+u*20)+u*u*(10-30*wind),sin(u*4-t*1.8)*u*22,r,r*.9])
 }
 const back=spine.slice().reverse()
 // Wings behind and in front of the body.
 for(const s of [-1,1]){
  const [bx,by]=spine[3],v=sin(t*2.6+s*.4)*26
  for(let i=0;i<(low?4:6);i++){
   const a=-2.75+i*.2-v*.012-wind*.2
   spur(m,bx-6,by-12,s*14,a,92-i*9,11,i%2?86:88,-14,s*(30-i*3))
  }
 }
 m.cloth(back,85,N,false,1)
 m.cloth(back.slice(2).map(([a,b,c,r])=>[a+2,b+r*.45,c+3,r*.62,r*.8]),91,8,false,.6)
 for(let i=2;i<S-1;i+=low?3:2){
  const [a,b,c,r]=spine[i]
  spur(m,a,b-r*.7,c,-2.2,10+r*.8+wind*6,4+r*.2,86,4)
 }
 const e=spine[S]
 for(const s of [-1,1])spur(m,e[0]+6,e[1],e[2],PI+s*.6,30,8,86,s*8)
 for(const i of [4,Math.floor(S*.62)])for(const s of [-1,1]){
  const [a,b,c,r]=spine[i],sw=sin(t*3+i+s)*5+hit*12
  m.cloth([[a,b+r*.5,c+s*r*.7,7],[a-8+sw*.5,b+r+10,c+s*(r+4),5],[a+2+sw,b+r+20,c+s*(r+4),4]],85,6)
  spur(m,a+2+sw,b+r+20,c+s*(r+4),.9,11,3.5,91,3)
 }
 // The star it carries on its back, inside a broken ring.
 const [sx,sy]=spine[6],cy=sy-44
 hoop(m,sx,cy,-6,24,1.8,gold,t*.3,1,16,0,5.2)
 m.crystal(sx,cy,0,9+(rage?3:0)+wind*3,light,t*60)
 for(let i=0;i<4;i++){const a=t+i*PI/2;m.crystal(sx+cos(a)*24,cy+sin(a)*24,4,2.4,0xfff0b0,t*60)}
 const [hx,hy]=spine[0]
 if(!head(hx+8,hy+40))shell(m,hx+14,hy,0,30,24,22,85,9)
}

// ---- Regalia ------------------------------------------------------------
// Each guardian owns one silhouette piece behind the shoulders.
const regalia={
 lion:[82,79,'mane'],engine:[89,81,'drill'],stag:[94,91,'bough'],fox:[83,92,'orbs'],
 wraith:[93,79,'halo'],knight:[95,90,'eclipse'],paladin:[88,76,'gate'],smith:[90,81,'furnace']
}
// World bosses reuse a body plan but carry their own crown piece.
const thrones=[null,[90,79,'sun'],[94,83,'bloom'],[95,90,'eclipse'],[85,91,'venom'],[81,91,'tomb'],[88,76,'moon'],[93,89,'rift']]
export function crownPiece(m,d,x,y){
 const {t,wind,low,rage,light}=d,clock=t*60
 const spec=(d.world!=null&&thrones[d.world])||regalia[d.k]
 if(!spec)return
 const [a,b,kind]=spec,n=low?5:8,pulse=sin(t*2.5)*2,R=34+wind*8+(rage?6:0)
 const cy=y-14+pulse,cx=x-26
 const fan=(count,from,span,len,w,tile,alt,r0=R*.6,bend=0)=>{
  for(let i=0;i<count;i++){
   const q=from+span*(count>1?i/(count-1):.5)
   spur(m,cx+cos(q)*r0,cy+sin(q)*r0,-14,q,len*(i%2?.78:1)+wind*8,w,i%2?alt:tile,bend)
  }
 }
 if(kind==='mane'||kind==='venom'){
  // A blazing ruff rooted in the shoulders.
  for(let i=0;i<n+2;i++){
   const q=-3.1+1.9*i/(n+1)+sin(t*5+i)*.05
   spur(m,x+62+cos(q)*16,y+22+sin(q)*16,-6,q,(i%2?40:54)+wind*10,11,i%2?b:a,-8)
  }
  for(let i=0;i<3;i++)m.crystal(x+10+i*14,y-6-i*14+pulse,0,4.5,kind==='venom'?0x9dff5a:light,clock+i*9)
 }else if(kind==='drill'||kind==='furnace'||kind==='sun'){
  const teeth=low?8:12
  hoop(m,cx-8,cy,-16,R*.8,4,kind==='furnace'?0xd8642a:gold,0,1,low?14:22)
  for(let i=0;i<teeth;i++){const q=t*(kind==='sun'?.6:1.4)+i*2*PI/teeth;spur(m,cx-8+cos(q)*R*.8,cy+sin(q)*R*.8,-16,q,kind==='sun'?22:13,6,i%2?a:b)}
  m.crystal(cx-8,cy,-12,kind==='sun'?13:9,kind==='sun'?0xffc040:light,clock)
  if(kind==='furnace')for(const s of [-1,1]){
   m.cloth([[x-14,y+30,s*12,7],[x-24,y-6,s*14,7],[x-28,y-26,s*14,9],[x-28,y-28,s*14,5]],81,8)
   spur(m,x-28,y-28,s*14,-1.8+sin(t*9+s)*.15,20+wind*10,7,90,4)
  }
 }else if(kind==='bough'||kind==='bloom'){
  for(let i=0;i<n;i++){const q=t*.7+i*2*PI/n;spur(m,cx-10+cos(q)*R,cy+sin(q)*R*.9,-14,q+1.2,22,8,i%2?a:b,8)}
  if(kind==='bloom')for(let i=0;i<6;i++){const q=i*PI/3-t*.5;spur(m,cx-10,cy,-14,q,30+wind*8,11,83,6)}
  m.crystal(cx-10,cy,-8,8,light,clock)
 }else if(kind==='orbs'||kind==='moon'){
  if(kind==='moon'){
   const arc=[]
   for(let i=0;i<=14;i++){const u=i/14,q=1.2+u*3.9;arc.push([cx-6+cos(q)*R*1.2,cy+sin(q)*R*1.2,-16,max(.3,9*sin(PI*u)),3])}
   m.cloth(arc,76,7,false,1)
  }
  for(let i=0;i<5;i++){
   const q=-3+i*.6+sin(t+i)*.1,ox=cx+cos(q)*R*1.25,oy=cy-8+sin(q)*R*1.1
   m.crystal(ox,oy,-6,5.5+wind*2,kind==='moon'?0xbfe4ff:i%2?0xff7ab8:0x8fd8ff,clock+i*13)
   if(!low)spur(m,ox,oy-2,-8,-1.7+sin(t*6+i)*.2,14,5,a,4)
  }
 }else if(kind==='tomb'){
  for(let i=0;i<5;i++){
   const q=-3.3+i*.85,ox=cx-6+cos(q)*R*1.2,oy=cy+sin(q)*R+sin(t*2+i)*4
   m.cloth([[ox,oy-18,-16,2],[ox,oy-14,-16,8,4],[ox,oy+14,-16,8,4],[ox,oy+16,-16,2]],i%2?81:80,6,true,.8)
   m.crystal(ox,oy,-10,3.2,light,clock)
  }
 }else if(kind==='gate'){
  for(let i=0;i<(low?4:6);i++){
   const q=-3.2+i*(3.2/((low?4:6)-1)),r0=R*.7+wind*10
   shard(m,cx+cos(q)*r0*1.3,cy+sin(q)*r0*1.3,-16,q,46,6,i%2?b:a)
  }
  hoop(m,cx,cy,-18,R*.75,2.2,gold,t*.4,1,18,.3,5.9)
 }else{
  // halo, eclipse, rift
  if(kind==='eclipse'){
   m.ball(cx-6,cy,-20,R*.7,R*.7,3,0x120a18,12)
   hoop(m,cx-6,cy,-18,R*.72,2.6,0xff4a3a,0,1,low?14:22)
  }else hoop(m,cx-6,cy,-18,R*.8,2,kind==='rift'?0xc08cff:gold,0,1,low?14:22,t,t+5.4)
  for(let i=0;i<n;i++){
   const q=t*.5+i*2*PI/n
   if(kind==='rift')shard(m,cx-6+cos(q)*R*1.1,cy+sin(q)*R*1.1,-16,q+.5,28,6,i%2?a:b)
   else spur(m,cx-6+cos(q)*R*.8,cy+sin(q)*R*.8,-17,q,18+wind*8,5,i%2?a:b)
  }
 }
 if(rage)for(let i=0;i<(low?3:5);i++){
  const u=(t*.9+i*.37)%1
  m.crystal(x-40+i*16+sin(t*4+i)*5,y+30-u*80,18,max(.5,4*(1-u)),0xff6a30,clock+i*7)
 }
}
// Elites wear a small gilded crest so rank reads without the nameplate.
export function eliteMark(m,d,x,y){
 const {t,light,low}=d
 for(let i=-1;i<=1;i++)spur(m,x+i*7,y+sin(t*3)*2,0,-PI/2+i*.45,i?13:19,4.5,79)
 if(!low)m.crystal(x,y-4+sin(t*3)*2,5,3.4,light,t*60)
}
