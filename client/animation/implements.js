// Local weapon axes come from the hand, never from camera yaw. A curved
// surface has two sides at all viewing angles and shares the body depth pass.
const {sin,cos,PI}=Math
const brass=0xedbd6c,ivory=0xffecc8,dark=0x293259
export function aegis(m,r,x,y,z,guard,gem,low){
 const block=r.guardLift||0
 const c=cos(.66-.53*block+.066*sin(r.clock*.037)),s=sin(.66-.53*block+.066*sin(r.clock*.037))
 const a=-.1+.043*sin(r.clock*.04)+.19*block-.07*r.pitch
 const ct=cos(a),st=sin(a)
 const scale=guard?1.17:1
 const at=(u,v,d,w,h=w)=>{
  const X=(9+d)*scale,dx=X*ct-v*st
  return [x+c*dx+s*u*scale,y+X*st+ct*v*scale,z+s*dx-c*u*scale,w,h]
 }
 const rows=[[0,-34],[12,-28],[18,-25],[21,-16],[19,0],[16,12],[10,23],[0,35]]
 const cols=low?4:10
 for(const sign of [-1,1]){
  const panel=rows.map(([w,v],i)=>Array.from({length:cols+1},(_,j)=>{
   const u=2*j/cols-1,bulge=(1-u*u)*w*.36
   return [...at(w*u,v,bulge+sign*1.52).slice(0,3),j/cols,i/(rows.length-1)]
  }))
  m.panel(panel,sign===1?27:5)
 }
 for(const side of [-1,1]){
  m.cloth(rows.map(([w,v])=>at(w*side,v,0,w?2.36:.77,2.4)),8,low?5:9,false,side*.73,brass)
  if(!low){
   m.loft(rows.map(([w,v])=>at((w-1.6)*side,v,3.3,w?.68:.27)),brass,5)
   for(let j=0;j<(guard?3:2);j++){
    const u=side*(15-j*.9),v=-16+j*6
    m.cloth([at(1,v+11,8.9,1),at(u*.6,v+7,8.8,2.3,1.98),at(u,v+1,6.4,1.9,1.49),
     at((guard?24:19)*side,v-9,3.4,.11)],j===0?8:27,7,false,.34,ivory)
   }
  }
  if(guard)m.cloth([at(side,-30,3,.6),at(side*8,-29,3.7,3),at(side*15,-31,2,2.26),at(side*20,-41,1,.1)],8,7)
 }
 // Rear brace, sun crest and a fluted centre ridge.
 m.loft([at(0,-14,2,1.9),[x,y-8,z,2],[x,y+8,z,2],at(0,15,2,1.9)],dark,6)
 m.cloth([at(0,-33,1,.07),at(0,-19,8.5,2.7),at(0,-6,9,6.5),at(0,3,9,3.5),at(0,23,5.4,1.65),at(0,34,2,.1)],8,8)
 const [u,v,w]=at(0,-6,14)
 m.crystal(u,v,w,guard?5.15:4.7,gem,r.clock)
 if(!low)for(const d of [-22,13,20]){
  const [u,v,w]=at(0,d,d===-22?9.8:d===13?10:8)
  m.crystal(u,v,w,1.52,ivory,r.clock)
 }
}
// A double-sided, bevelled striker with a separate die and flared crown.
export function warHammer(m,r,at,len,z,gem,low,smith){
 const x=len-7,outer=smith?15:21
 const pt=(d,k,h,w,q=w)=>{const a=at(x+d,k,w,q);a[2]=z+h;return a}
 const ring=(d,w,dy)=>m.loft([pt(0,d,0,w,w*.95),pt(0,d+dy,0,w,w*.95)],brass,low?6:10)
 m.cloth([pt(0,-outer,0,.2),pt(0,-outer+.1,0,13,11),pt(0,-13,0,12,10),pt(0,0,0,10,9),
  pt(0,13,0,12,10),pt(0,outer-.1,0,13,11),pt(0,outer,0,.2)],smith?26:23,low?6:12,false,.87)
 for(const s of [-1,1]){
  ring(s*(outer-3.1),13.56,s*1.4)
  if(smith)continue
  if(!low)ring(s*11,12.4,s*1.2)
  m.cloth([pt(0,0,8*s,.2),pt(0,0,10*s,7.8,6),pt(.05,0,11*s,6.6,6),pt(.12,0,12*s,4.1)],8,8)
  m.crystal(...pt(0,0,12*s,1).slice(0,3),4.21,gem,r.clock)
  if(!low)for(const side of [-1,1]){
   m.loft([pt(-7,12*side,9*s,.15),pt(-5,9*side,10*s,1.2),pt(0,4*side,11*s,.91),pt(7,11*side,8*s,.18)],brass,6)
  }
 }
 if(!smith)m.cloth([pt(7,0,0,5),pt(11,0,0,5.7),pt(15,0,0,3.21),pt(19,0,0,.25)],8,8)
}
export function armillary(m,r,at,z,gem,low,soul){
 const center=soul?33:61,L=soul?26.4:15.5,R=soul?20.5:14
 const tint=soul?14:13,sub=soul?0x92f6cd:0xdfa1ff
 const pulse=r.clock*.042,drive=r.clip==='idle'?0:.95
 const core=soul?7.95:6.76
 const pos=(d,k,h,w,q=w)=>{
  const a=at(center+d,k,w,q);a[2]=z+h
  return a
 }
 const orb=(d,k,h,w,c)=>m.crystal(...pos(d,k,h,0).slice(0,3),w,c,r.clock)
 const slices=low?6:13
 for(const side of [-1,1]){
  const rim=[],edging=[]
  for(let i=0;i<=slices;i++){
   const u=i/slices,t=PI*(soul?1:.86)*u
   const d=-L*cos(t),k=R*sin(t)*side,h=sin(t*2)*2.1*side
   const w=.34+(1-u**4)*(1.54+1.38*sin(t*2.7)**2)
   rim.push(pos(d,k,h,w,w*1.06))
   if(!low)edging.push(pos(d,k*1.055,h+1.81,.68))
  }
  m.cloth(rim,8,low?5:8,false,side*.31,brass)
  if(!low){
   m.loft(edging,brass,5)
   for(let j=0;j<2;j++){
    const b=(j?.11:-.71)*L,k=(j?.89:.66)*R*side
    m.cloth([pos(b-6,k*.68,0,.14),pos(b-1,k*.91,1,2.98,2.17),pos(b+4,k*1.13,0,2.43,2),
     pos(b+10,k*1.27,-1,.12)],tint,7,false,.64)
    orb(b+1,k,2.2,1.63,j?sub:ivory)
   }
  }
  const theta=pulse*.85+drive
  const dx=side*cos(theta)*(core+4.3),dy=side*sin(theta)*(core+3.45)
  if(!low){
   const tail=[]
   for(let j=0;j<=6;j++){
    const u=j/6,T=theta-.98*(1-u)
    tail.push(pos(side*cos(T)*(core+4.3),side*sin(T)*(core+3.45),side*sin(T)*5.82,.15+.58*u))
   }
   m.loft(tail,sub,4)
  }
  orb(dx,dy,side*sin(theta)*5.82,1.81,sub)
 }
 if(soul){
  m.cloth([pos(22,0,0,.12),pos(25.6,0,0,4.3),pos(29.3,0,0,2.92),pos(33.7,0,0,.14)],8,8)
  orb(27,0,3,2.3,ivory)
 }
 orb(0,0,0,core+.4*sin(pulse),gem)
}
