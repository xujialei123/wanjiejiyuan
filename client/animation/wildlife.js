// Body materials follow the motion of the skeleton, including the spine,
// knee, hock and toe joints. The fur on the outside of a limb travels a
// little farther than the hide at its root.
const {min,max,sin,cos,PI}=Math
export const skins={
 // back, chest, limb, claws, crest, gem
 boar:[82,82,82,91,82,81],scrap:[80,81,80,91,81,89],
 stag:[83,94,83,91,94,85],lion:[82,82,82,91,82,81],fox:[83,83,83,91,92,92],
 ember:[90,81,81,91,90,90],
 hound:[84,90,84,91,84,90],lizard:[93,80,93,91,93,89],mole:[80,93,80,91,86,89]
}
export function shell(m,x,y,z,rx,ry,rz,tile,n=8,axis=.95){
 const point=(u,s)=>[x,y+ry*u,z,s*rx,s*rz]
 m.cloth([point(-1,.02),point(-.79,.66),point(-.35,.96),point(.12,1),point(.79,.64),point(1,.02)],tile,n,true,axis)
}
export function spur(m,x,y,z,a,l,w,tile,fork=0,end=0){
 const c=cos(a),s=sin(a)
 const arc=(u,b)=>[x+c*l*u-s*fork*u*u,y+s*l*u+c*fork*u*u,z+u*end,b*w,w*b*.62]
 m.cloth([arc(0,.57),arc(.19,1),arc(.53,.68),arc(.83,.26),arc(1,.016)],tile,6,false,1.16)
}
export function paw(m,d,X,y,z,end,phase,foot,Y,tall,cat){
 const [back,,hide,claws]=skins[d.hide||d.k],front=end>0
 const s=Math.sign(z),plated=hide===80||hide===81
 const lift=max(0,sin(phase)),step=d.run
 const load=front?d.wind:.29*d.hit
 const hock=X-(front?6:-8)+step*8*cos(phase+.8)+end*4*load
 const knee=y*.61+(front?-2:-7)-step*9*lift+5*load
 const heel=foot-(front?5:8)-step*(1-lift)*4
 const heelY=Y-(tall?21:12)-6*step*lift
 const width=tall?6.1:cat?8.3:d.k==='mole'?12.5:d.k==='lizard'?9.6:10.8
 const thick=front?1:1.13,angle=s*.9
 const B=(x,y,r,v=r)=>[x,y,z,r,v]
 const n=d.low?6:9
 m.cloth([B(X,y-14,3),B(X-1,y-5,width*1.29*thick),B(X,y+5,width*thick),
  B(hock,knee-4,width*.88),B(hock,knee+2,width*.61),B(heel,heelY,4.4),B(foot,Y,4.8)],back,n,false,angle)
 m.cloth([B(hock,knee-5,width*.44),B(hock,knee-2,width*.89),B(hock,knee+5,width*.71),
  B(heel,heelY,5.76),B(foot,Y-3,4.8),B(foot+.43,Y+3,5.7)],hide,n,false,angle)
 m.cloth([B(foot-6,Y+2,.89),B(foot-3,Y+1,5.38,5.7),B(foot+2,Y+2,5.64,6.2),
  B(foot+6,Y+3,4.39,5.1),B(foot+10,Y+5,.21)],tall?81:hide,n,false,angle)
 if(!d.low&&s===1){
  if(plated){
   m.cloth([B(hock-2,knee-3,8.87,9.54),B(hock,knee+2,9.04,9.96),B(hock-1,knee+5,7.17,7.48)],81,9,false,1)
   m.crystal(hock+1,knee,z+9.4,2.15,d.light,d.t*60)
  }else{
   spur(m,hock+1,knee,z+3,front?2:2.46,tall?8:11,3.43,back,1.7,2)
  }
 }
 const dig=d.k==='mole'&&front
 if(!tall)for(const lane of d.low?[1]:dig?[-4,0,4]:[-2.6,2.6])spur(m,foot+5,Y+2,z+lane,-.12,dig?15:7.72,dig?3.2:2.03,claws,3.1)
}
export function hide(m,d,x,y){
 const [back,chest,,,crown]=skins[d.hide||d.k],{wind,hit,t,run}=d
 const engine=d.k==='scrap',fox=d.k==='fox',lion=d.k==='lion',stag=d.k==='stag'
 const sway=sin(t*3.7)*1.28+run*1.8*cos(t*9)
 const depth=({scrap:1.12,lion:1.12,stag:.85,fox:.85,boar:1.14,mole:1.16,lizard:.84})[d.k]||.96
 const n=d.low?7:11
 const p=(a,b,h,w=h)=>[a,y+b,0,h*depth,w*depth]
  // Boars and moles carry a heavy barrel; lizards stay long and even.
 const gut=({boar:1.35,mole:1.4,lizard:1.05,hound:.86})[d.k]||1,L=d.k==='lizard'?1.18:1
 m.cloth([p(-52*L,3,.2),p(-46*L,0,12),p(-37*L,-2,19,17),p(-27*L,-1,21,18),p(-18,0,18*gut,16*gut),
  p(-3,-5+sway,16*gut,15*gut),p(9,-5+sway,21,19),p(19,-6,24,22),p(28,-7,23,21),p(x,-7,18,16),p(x+11,-9,.5)],back,n,false,1.13)
 // Shoulder buries the neck joint, rising with a breath or an impending leap.
 const neck=stag?-35:-12
 m.cloth([p(3,-2,8),p(10,-3,18),p(21,-5,22,21),p(31,-7,20,19),p(x+6,neck+6,17,17),
  p(x+9,neck-2,15),p(x+18,neck-2,2)],chest,n,false,.98)
 const count=stag?4:fox?3:engine?4:6
 for(let i=0;i<count;i++){
  const u=i/(count-1),X=(engine?-37:-28)+u*(engine?67:57),Y=y-(11+12*u)*depth
  const h=wind*(7+3*i)+2*hit
  if(engine){
   m.cloth([[X-4,Y-12,0,1],[X-2,Y-9,0,11,13],[X,Y,0,13,21+u*4],[X-1,Y+10,0,12,22+u*5],
    [X-5,Y+19,0,8,18+u*3],[X-9,Y+25,0,1]],i%2&&d.k==='scrap'?81:back,n,true,.89)
   spur(m,X,Y-6,0,-2.25+.13*wind,(12+u*9+h*.47)*(d.forge?1.5:1),5.85,crown,3)
   if(!d.low){
    const z=23+u*4
    shell(m,X,Y+6,z-1,5.6,5.9,3.57,81,7)
    m.crystal(X+.39,Y+6,z+1.66,2.71,d.light,t*60+i)
   }
  }else{
   const bristle=lion?15:fox?7:d.k==='lizard'?15:d.k==='boar'?13:11
   if(d.k==='mole'){
    // Overlapping digging plates over the back.
    m.cloth([[X-3,Y-9,0,1],[X,Y-4,0,12,16],[X,Y+8,0,12,24],[X-4,Y+18,0,6,22],[X-6,Y+20,0,1]],i%2?81:80,n,true,.9)
    if(i%2&&!d.low)spur(m,X,Y-4,6,-1.9,14+h*.5,6,89)
   }else spur(m,X+3,Y,(i%2?3:-2),-2.34+.12*sin(4*t+i)+.18*wind,bristle+u*5+h*.4,d.k==='lizard'?7:5.4,crown,-2)
  }
 }
 if(!d.low&&engine){
  // Split flywheel. The piston follows the foreleg rather than the head.
  const X=x-6,Y=y-4
  shell(m,X,Y,24,14,15,4,80,10)
  for(let i=0;i<8;i++){
   const a=PI*.25*i+t*(.56+run*2.4)
   m.ball(X+cos(a)*9.4,Y+sin(a)*9.4,28,1.43,1.53,1.74,0xe2ac61,5)
  }
  shell(m,X,Y,29,7.6,8.23,2.62,81,9)
  m.crystal(X+1,Y,31,4+wind*2,d.light,t*60)
 }
 if(lion||stag||fox||d.k==='hound'){
  const layers=d.low?3:lion?9:6
  for(let i=0;i<layers;i++){
   const u=i/(layers-1),a=-2.82-1.88*u+wind*.27
   const w=sin(PI*u),length=(lion?35:stag?25:17)+w*5+2.9*sin(i*3+t*4)
   spur(m,x-3+sin(i)*5,y+(stag?-29:-17)+u*17,15+w*6,a,length,5.86+w*2.11,
    stag?i%3===1?83:94:back,(-4+6*w)*sin(t*2+i),2-w)
  }
 }
}
export function tail(m,d,y,i,many){
 const {k,wind,hit,t,run}=d,fox=k==='fox',cat=k==='hound'||fox,metal=k==='scrap'
 const lizard=k==='lizard'
 const lane=i-(many-1)*.5,spread=lane/max(1,(many-1)*.5)
 const length=fox?74+8*cos(i*3):metal?43:k==='stag'?25:k==='mole'||k==='boar'?22:lizard?79:69
 const N=d.low?5:8,nodes=[],tile=skins[d.hide||k][0]
 for(let j=0;j<=N;j++){
  const u=j/N,q=sin(PI*u),tip=sin(t*4.82-4*u+lane*.86),lift=4*run+13*wind
  const X=-42-length*u-(metal?3:9)*q+u*u*(8*tip+4*hit)+u*spread*7
  const Y=y-2-13*q-(metal?34:fox?43:lizard?6:23)*u*u-u*lift+u*(tip*10+spread*(d.boss?57:24))
  const Z=lane*(1.75+u*4)+u*8*sin(t*2.6-u*4+i)
  const width=fox?(6+10*q)*min(1,4*(1-u)):lizard?(12-10*u):metal?5.56-2*u:cat?7-4*u:5.1-3.18*u
  nodes.push([X,Y,Z,max(.12,width),max(.12,width*.87)])
 }
 m.cloth(nodes,tile,d.low?6:8,false,.94)
 const [X,Y,Z]=nodes[N]
 if(metal){
  m.cloth([nodes[N-2],[X+4,Y+6,Z,5],[X,Y,Z,7.75],[X-2,Y-10,Z,3.1],[X+2,Y-15,Z,.12]],81,7,false,1)
  m.crystal(X,Y,Z+5.5,2.83,d.light,t*60)
 }else if(fox||lizard){
  for(let j=d.low?0:2;j<N;j+=d.low?3:2){
   const [x,y,z,r]=nodes[j]
   spur(m,x,y-1,z+r*.42,-2.05,fox?16:9,r*.67,fox?83:93,4)
  }
  if(fox&&!d.low)m.crystal(X+3,Y+4,Z,2.12,d.light,t*60+i)
 }else if(k==='hound'){
  spur(m,X+6,Y+3,Z,-2.2+sin(t*9)*.2,24,8,90,6)
 }else if(k==='lion'){
  spur(m,X+8,Y+4,Z,-2.4,24,9,82,6)
 }
}
export function kiteWing(m,d,x,y,z,v){
 // One crystal fan behind the separate flight feathers, so the wing reads as a single sheet.
 const lift=v*41-d.wind*12,root=[x-4,y+2,z*.42]
 const edge=[[x-28,y-24-lift*.35,z*1.7],[x-60,y-32-lift*.7,z*2.55],[x-86,y-12-lift,z*2.95],[x-70,y+14-lift*.55,z*2.5],[x-44,y+22-lift*.25,z*1.9]]
 const rows=[]
 for(let i=0;i<=(d.low?2:4);i++){
  const u=i/(d.low?2:4),row=[]
  for(let j=0;j<=(d.low?4:8);j++){
   const f=j/(d.low?4:8),k=f*(edge.length-1),a=edge[Math.floor(k)],b=edge[Math.min(edge.length-1,Math.floor(k)+1)],q=k-Math.floor(k)
   const tip=[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q]
   row.push([root[0]+(tip[0]-root[0])*u,root[1]+(tip[1]-root[1])*u,root[2]+(tip[2]-root[2])*u,f,u])
  }
  rows.push(row)
 }
 m.panel(rows,d.forge?90:86)
}
export function wingFeather(m,d,x,y,z,i,v){
 const {k,wind,t}=d,u=i*12,side=Math.sign(z)
 const wasp=k==='wasp',bat=k==='bat'
 const tile=wasp?91:bat?92:d.forge?(i%2?82:90):i%2?87:86
 const X=x-(wasp?65:bat?79:76)-u*.4,Y=y-(bat?27:19)+u-v*(bat?49:41)+wind*12
 const A=[x-7,y,z*.36,3]
 const slim=k==='kite'&&!d.den
 const B=[x-23,y-22-u*.17-v*16,z*1.58,slim?3.4:5.47,slim?2.6:4.1]
 const C=[x-43-u*.48,y-20+u*.8-v*28,z*2.21,wasp?6:slim?5.4:9.87,slim?3.2:5.49]
 const D=[X+8,Y+4,z*2.54,bat?4.39:slim?3.1:5.13,slim?2.2:3.52],E=[X,Y,z*2.88,.27]
 m.cloth([A,B,C,D,E],tile,d.low?6:8,false,side*1.36)
 if(!d.low&&side===1){
  const vein=(a,w)=>[a[0]-.73,a[1]-1,a[2]+(a[4]||3.1)*.98,w]
  m.loft([vein(B,.66),vein(C,.88),vein(D,.31),E],bat?0xf48a75:wasp?0xe5ae54:d.forge?0xffb347:0x8de6ff,4)
  if(i===1)m.crystal(C[0],C[1],C[2]+5,2.41,d.light,t*60)
 }
}
export function pupil(m,d,X,y,r,wing){
 const {k,t,wind,hit,run,light}=d
 const shellMat=({wisp:92,eye:93,orb:81,lens:88,kite:88,bat:92,wasp:81})[k]
 const iris=({wisp:92,eye:93,orb:89,lens:89,kite:89,bat:90,wasp:81})[k]
 const n=d.low?7:10
 shell(m,X,y,0,r,r,r,shellMat,n)
 shell(m,X+r*.46,y,4,r*.71,r*.81,r*.893,wing?shellMat:80,n)
 const blink=max(0,sin(t*2.83+4.4)-.958)*21
 const opening=1-blink*.76*(1-wind)
 const pupilY=y+1.12*sin(t*3.3)+3.7*wind
 shell(m,X+r*.82,pupilY,7,r*.59,r*.62*opening,r*.706,iris,n)
 m.crystal(X+r*1.12,pupilY,9+r*.38,r*(.28+.075*wind)*opening,light,t*60)
 if(k==='eye')shell(m,X+r*1.33,pupilY,10+r*.41,2.47,7.26*opening,3.48,84,7)
 const plates=wing?2:3
 for(const sign of [-1,1])for(let i=0;i<plates;i++){
  const u=i/(plates-1),b=sin(u*PI)
  const dx=sign*(r*(.61+.24*u)+wind*4.82)
  const h=(wing?13:22)+8*u+7*wind
  const a=sign*(2.43+.16*u-.12*hit-.28*wind)
  spur(m,X+r*.64-r*u*.75,y+dx*.81,r*.51+b*2,a,h,wing?4.22:6.93,shellMat,3*sign,4.62)
 }
 if(wing&&!d.low){
  for(const s of [-1,1])spur(m,X+5,y-5,s*7,-1.64+.21*run,21,3.26,shellMat,-2,s*6.4)
 }
}
