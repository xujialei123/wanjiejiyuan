import {hunts} from '../../config/hunt.js'
// Class gear is bound to the spine and hip in the same depth pass as the
// rest of the model. The two handheld evolutions live on the weapon bone.
const {sin,cos,min,PI}=Math
const brass=0xe5b565,steel=0x49527d,ice=0x97f4ff
// A swinging, enamelled seal for each equipped den prize. Its stem is
// pinned to the same belt as the clasp and is never a separate HUD sprite.
export function talismans(m,r,flags,low){
 const [x,y]=r.hip,T=r.clock*.043
 for(let k=0;k<hunts.length;k++)if(flags&(1<<k)){
  const side=k%2?-1:1,base=x+7,depth=16*side
  const dx=-r.sweep*12-1.6*r.drag+2*sin(T+side),drop=17+r.toss*.18
  const u=base+dx,v=y+drop,z=depth+side*2
  m.loft([[base,y-4,depth,.58],[base+.3*dx,y+8,z,.85],[u,v,z,.73]],brass,5)
  if(!low)m.cloth([[u,v-7,z,.3],[u,v-4,z,3.8,2],[u,v,z,5.7,2.4],[u,v+6,z,3,1.5],[u+dx*.2,v+12,z,.1]],8,8,true)
  m.crystal(u,v,z+side*2.7,3.85,hunts[k].color,r.clock)
 }
}
// The steel shell, eye slit and crest share the same cervical pivot, also
// during a vault or a stagger. The three silhouettes read at field scale.
export function helm(m,r,p,pivot,low){
 const {cloth,loft,crystal}=m,{x,y,a,twist}=pivot
 const ca=cos(a),sa=sin(a),cc=cos(twist),ss=sin(twist)
 const at=(u,v,z,w,h=w)=>{
  const X=u*cc-z*ss
  return [x+X*ca-v*sa,y+X*sa+v*ca,u*ss+z*cc,w,h]
 }
 const jewel=(u,v,z,rad)=>{
  const [X,Y,Z]=at(u,v,z,rad)
  crystal(X,Y,Z,rad,color,r.clock)
 }
 const oracle=p.warden===3,moon=p.warden===5
 const color=hunts[p.warden].color,N=low?7:12,tile=oracle?8:moon?13:11
 cloth([at(-2,-43,0,.4),at(-2,-39,0,13,14),at(-1,-30,0,17,18),at(0,-22,0,17,17),
  at(1,-11,0,14,14),at(4,-3,0,9,10),at(7,0,0,.7)],9,N,true,.76)
 cloth([at(-2,-47,0,.1),at(-3,-43,0,11,13),at(-2,-37,0,16,17),
  at(-1,-29,0,19,19),at(1,-24,0,19.5,19)],tile,N,true,.81)
 for(const s of [-1,1]){
  const pt=(u,v,z,w,h)=>at(u,v,z*s,w,h)
  cloth([pt(19,-22,1,.4),pt(17,-24,8,2.4),pt(9,-26,16,2.5),pt(-5,-28,18,1)],8,7)
  loft([pt(18,-18,2,.4),pt(15,-19,10,1.66),pt(9,-21,15,1.42),pt(3,-22,17,.1)],color,6)
  cloth([pt(11,-16,11,1),pt(9,-13,13,4,3),pt(4,-9,13,5,4),pt(6,-1,12,.1)],tile,7)
  if(oracle){
   for(let j=0;j<3;j++){
    const u=7-j*10,z=16-j,v=-54-j*5
    cloth([pt(u,-26,z,2),pt(u+2,-35,z+2,5,2.8),pt(u-2,v+6,z+3,3.8,2),pt(u-3,v,z+3,.1)],8,7)
   }
   const sw=r.drag*.45+2*sin(.066*r.clock+s)
   loft([pt(-8,-27,18,1),pt(-10+sw,-6,20,.8),pt(-12+sw,2,20,.6)],brass,5)
   jewel(-12+sw,2,s*20,3.2)
  }else if(moon){
   const q=[]
   for(let i=0;i<=12;i++){
    const b=-1.24+2.86*i/12
    q.push(pt(-18-17*cos(b),-35+26*sin(b),s>0?15:19,.2+4.4*sin(PI*i/12)))
   }
   cloth(q,8,8)
   cloth([pt(-5,-28,14,3),pt(-16,-28,19,5),pt(-24,-34,22,4),pt(-31,-41,22,.1)],13,8)
  }else{
   cloth([pt(-3,-25,14,5),pt(-10,-29,20,7),pt(-17,-34,22,6),
    pt(-20,-45,24,4),pt(-17,-52,25,2.7),pt(-9,-60,26,.1)],8,9)
   loft([pt(-12,-27,22,.4),pt(-19,-34,26,2),pt(-21,-47,26,.1)],color,5)
  }
  jewel(-4,-24,19*s,3.75)
 }
 cloth([at(2,-50,0,.15),at(9,-40,0,3.7,4.4),at(17,-31,0,3,5),at(20,-25,0,2.8,4),
  at(18,-17,0,2.3,1.6),at(17,-6,0,1.1,2),at(11,-1,0,.16)],8,7)
 jewel(20,-30,0,3.5)
}
export function insignia(m,r,p,low){
 const id=p.route
 if(!id||id==='guard'||id==='trapper')return
 const {loft,cloth,crystal}=m
 const [x,y]=r.neck,T=r.clock*.046,c=cos(r.pitch),s=sin(r.pitch)
 const at=(u,v,z,w,h=w)=>[x+u*c-v*s,y+u*s+v*c,z,w,h]
 const core=(u,v,z,w,tint)=>{const a=at(u,v,z,w);crystal(a[0],a[1],z,w,tint,r.clock)}
 const edge=(a,tile=8)=>cloth(a,tile,low?5:8,false,.92)
 const flare=min(1,(r.flare||0)*.24)
 const wave=sin(T)*1.8+(r.toss||0)*.22
 if(id==='heavy'){
  // Overlapping plates on the leading shoulder, with a lion's fang.
  const [u,v]=r.arm[0],Z=21+(r.flare||0)
  for(let i=0;i<(low?2:3);i++){
   const h=v-15+i*6,X=u+i*2,z=Z+3-i
   edge([[X-16,h-8,z,.3],[X-11,h-3,z,3.8,4.2],[X-4,h,z,6,6],[X+5,h+2,z,5,7],[X+13,h+4,z,1.3,1]],i===1?9:8)
   if(!low)loft([[X-15,h-8,z+1,.2],[X-4,h+1,z+6,.9],[X+5,h+3,z+7,.8],[X+13,h+4,z+.9,.1]],brass,5)
  }
  crystal(u+1,v-5,Z+8,3.8,0xff6038,r.clock)
 }else if(id==='twin'){
  // Matched scabbards cross the belt. The braided cords trail while running.
  const [u,v]=r.hip
  for(const a of [-1,1]){
   const z=a*12
   edge([[u+6,v-8,z,1],[u+2,v-5,z,4.4],[u-15,v+4,z,3.8],[u-40,v+14+a*6,z,3.2],[u-58,v+19+a*9,z,1]],9)
   loft([[u-53,v+18+a*8,z,3.5],[u-59,v+20+a*9,z,2.4],[u-61,v+21+a*9,z,.1]],brass,6)
   edge([[u-19,v+4,z,2.5],[u-29,v+11,z,3.4],[u-39,v+22,z,3],[u-44-wave-r.drag,v+43+a*8-r.flow*19,z,0]],6)
  }
 }else if(id==='ruin'){
  // Three alternating shards lift when the spell begins.
  for(let i=0;i<3;i++){
   const a=T*.48+2*PI*i/3
   const u=-34+8*cos(a),z=25*sin(a),v=9+11*cos(a)-flare*5+wave
   const w=4.2+sin(a)
   const color=[0xff5d3d,ice,0xffbb4e][i]
   edge([at(u-3,v-17,z,.1),at(u-2,v-8,z,w),at(u,v,z,w*1.35),at(u+3,v+13,z,.16)],13)
   loft([at(u-6,v-8,z+2,.2),at(u-4,v,z+3,1.9),at(u,v+12,z+2,.1)],color,5)
   core(u,v-1,z+4,3,color)
  }
 }else if(id==='orbit'){
  // A tilted brass orrery. Its tiny planets use the same local orbit.
  const angle=.29*sin(T*.36),cs=cos(angle),sn=sin(angle)
  const point=(a,w)=>at(-26+15*cos(a)*cs,13+30*sin(a)+wave,30*cos(a)-18*sin(a)*sn,w)
  const ring=[],n=low?14:28
  for(let i=0;i<=n;i++)ring.push(point(i*2*PI/n,1.3))
  loft(ring,brass,6)
  for(let i=0;i<3;i++){
   const [u,v,z]=point(i*PI*2/3+T*.64,0)
   crystal(u,v,z,i===0?4.7:3.1,i===0?0xffdcff:0x9ca5ff,r.clock)
  }
 }else if(id==='flock'){
  const u=-38-8*r.flow,v=wave-3,z=16*sin(T*.8)
  for(const a of [-1,1]){
   const lift=sin(T*3.1)*7+a*2
   edge([at(u,v,z,2),at(u-4,v-4,z+a*8,4.2,2.1),at(u-10,v-7+lift,z+a*17,2,1.5),at(u-13,v-14+lift,z+a*23,0)],14)
  }
  core(u,v,z,5.55,0x71ffde)
  if(!low)for(let i=0;i<3;i++)core(u-3-i*2,v+9+i*5+sin(T+i),z,1.8-i*.44,ice)
 }else if(id==='union'){
  // A forked spirit antler rises from each shoulder clasp.
  for(const a of [-1,1]){
   const z=a*(17+3*flare)
   edge([at(-4,12,z,4.5),at(-15,8,z+4*a,4),at(-22,-7,z+5*a,3.3),at(-23,-21,z+6*a,1.8),at(-17,-31,z+8*a,0)],8)
   loft([at(-20,-2,z+4*a,2.8),at(-32,-12,z+5*a,2),at(-32,-22,z+6*a,0)],brass,6)
   core(-16,5,z+8*a,3.4,0x38ffbd)
  }
 }else if(id==='legion'){
  for(const a of [-1,1]){
   const z=a*17,u=-29-6*flare
   edge([at(-19,22,z,1.3),at(-25,13,z,6),at(u,2,z,5),at(u-6,-12,z,3.1),at(u-9,-22,z,.1)],3)
   loft([at(u-6,-13,z+2*a,1.4),at(u-3,-3,z+4*a,1.3),at(-27,10,z+4*a,.45)],ice,5)
   const v=-7+wave*a
   edge([at(-52,v,z,.2),at(-49,v,z,4,4),at(-43,v,z,6,6),at(-36,v,z,4,4),at(-35,v,z,.1)],9)
   core(-37,v,z+2*a,3.45,0x57f8ff)
   if(!low){
    const t=T*4*a
    loft([at(-43-12*cos(t),v-5,z-11*sin(t),1),at(-43,v-5,z,1.25),at(-43+12*cos(t),v-5,z+11*sin(t),1)],steel,5)
   }
  }
 }else if(id==='cannon'){
  // Offset, sprung exhausts and independently illuminated vents.
  for(const a of [-1,1]){
   const u=-33+a*3,z=10*a,v=5+flare*3
   edge([at(-20,36,z,1),at(-25,28,z,6.7),at(u,v,z,6.4),at(u-3,v-6,z,7),at(u-5,v-9,z,4.6)],9)
   loft([at(u-4,v-7,z,7.3),at(u-5,v-9,z,7.3),at(u-5.5,v-10,z,5.5)],brass,8)
   core(u-5,v-10,z,4.3,0xff883a)
   if(!low)for(let i=0;i<3;i++)loft([at(u+i*2,v+1+i*4,z+6*a,1.2),at(u+6+i*2,v+i*4,z+4*a,.4)],0xffa757,5)
  }
 }else if(id==='nightblade'){
  const [u,v]=r.hip
  for(const a of [-1,1]){
   const z=16*a
   edge([[u+1,v-2,z,2],[u-13,v+6,z,4],[u-23,v+10,z,5],[u-35,v+11,z,3],[u-45,v+7,z,.15]],4)
   loft([[u-10,v+6,z+a*4,1.6],[u-25,v+10,z+a*5,.8],[u-44,v+7,z,.16]],0xff5f9a,4)
   crystal(u-7,v+2,z+a*4,2.75,0xfb3d74,r.clock)
  }
  const flap=-20-(r.drag||0)*1.1-r.flow*26
  edge([at(-6,1,1,4,4),at(-21,6,1,5,4),at(flap-22,5+wave,3,4,3),at(flap-39,15+wave*2,8,0)],6)
 }else if(id==='priest'){
  for(const a of [-1,1]){
   const v=4+3*sin(T*.67)
   for(let i=0;i<(low?3:5);i++){
    const u=-48+i*4,v0=v-15+i*10,z=a*(25-i)
    edge([at(-7,15+i*3,8*a,1.1),at(-15,9+i*5,13*a,4),at(-25,v0+6,19*a,5,2.5),at(u,v0,z,2,1.1),at(u-5,v0-6,z+3*a,.1)],i%2?10:8)
   }
   core(-18,10,19*a,3.2,0xffcc66)
  }
 }
}
