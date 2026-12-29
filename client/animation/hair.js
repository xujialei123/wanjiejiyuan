import {hairMap} from './visage.js'
import {combs,fringe} from './hairpins.js'
const {cos,sin,min,PI}=Math
const gold=0xf2c375
// Roots use exactly the same neck transform as the skull. The first joints
// turn with the head, further sections inherit less rotation and more inertia.
export function hairstyle(m,r,spec,pivot,pal,low){
 const {loft,cloth,ball}=m
 const {id,hair,body}=spec
 const t=r.clock*.054,ct=cos(pivot.twist),st=sin(pivot.twist)
 const C=cos(pivot.a),S=sin(pivot.a)
 function root(x,y,z){
  const size=pivot.size||1
  x*=size*.944;y=(y+5)*size*.957-5;z*=size*.955
  const u=x*ct-z*st
  return [pivot.x+u*C-y*S,pivot.y+u*S+y*C,z*ct+x*st]
 }
 const map=hairMap(spec),base=spec.hairColor||pal[2],gem=pal[4]
 const small=low?5:8
 const role=id%6
 combs(m,r,spec,root,gem,low)
 if(!low&&map)fringe(m,r,spec,root,map,base)
 const toss=(r.toss||0),left=(r.flow*.38+(r.sweep??r.flow)*.62)
 // The undercut overlaps the collar at the occiput and gets shorter
 // towards the temples. The ear and the near sideburn share the skull.
 if(map){
  const n=low?3:7
  for(let i=0;i<n;i++){
   const k=i/(n-1)*2-1,q=Math.abs(k),d=sin(9.4*k+t)*.56
   const reach=role===3?-.8:role===0?.45:0
   const h=-8.05+q*1.82+reach+d
   const strip=[[...root(-10,-19,8.7*k),3.64,3.54],[...root(-10.6,-14,8.8*k),3.46,3.71],
    [...root(-9.45,-11,8.36*k),2.71,2.95],[...root(-8.1-d,-8.92+q*1.07,8.06*k),1.61,1.98],
    [...root(-9.45-d,h,7.53*k),.12,.15]]
   cloth(strip,map,low?4:6,false,1.45-k*.56,base)
  }
  if(!low)for(const s of [-1,1]){
   const ear=(x,y,z,w,h=w)=>[...root(x-1.11,y-.09,s*(z-1.31)),w,h]
   cloth([ear(1.7,-18.48,12.87,.39),ear(1.75,-17.29,13.42,2.22,1.48),
    ear(2.42,-14.51,13.51,2.02,1.37),ear(2.74,-11.92,12.7,1.18,.92),ear(2.88,-11.5,12.26,.15)],m.softSkin(spec.neckSkin),8,true)
   const warm=spec.tone>1?0x9d543a:0xdf8f74
   loft([ear(2.91,-14.1,14.71,.19),ear(2.13,-15.74,15.08,.46),ear(1.4,-16.69,14.77,.21)],warm,5)
   loft([ear(3.55,-13.21,14.13,.14),ear(3.01,-13.72,14.81,.55),ear(2.51,-14.72,15,.35)],warm,5)
   if(!body&&role===0){
    const v=root(1.44,-11.75,s*12.12)
    ball(...v,.87,.82,1,gold,6)
    m.crystal(...root(1.62,-12.15,s*12.99),.63,0xe63c47,r.clock)
   }
  }
 }
 // The two visible sides have slightly different contours. Keep the end of
 // each side lock out of the eyes when turning the head during a salute.
 if(!low)for(const s of [-1,1]){
  const long=body||id===7||id===8
  const w=sin(t+s)*.71+r.drag*.08-toss*.17
  const strand=[[...root(2.6,-29,s*9.5),2.7,1.8],[...root(7.44,-23,s*12.98),3.37,2.14],
    [...root(8.56,-18.51,s*12.76),1.86,1.49],[...root(7.79+w*.55,-15.22,s*12.18),1.42,1.16],
    [...root(8.46+w-(long?1.3:2.34),long?-7+s*1.1:-11.64,s*11.41),.12,.13]]
  cloth(strand,map,small,false,s*.6,base)
  if(body||id===10){
   const [x,y,z]=root(2.27,-11.83,s*12.46),dx=sin(t*1.6+s)*.58+r.drag*.13
   ball(x,y,z,1.06,1.12,1,gold,7)
   loft([[x,y,z,.26],[x+dx*.6,y+2.86,z+s*.47,.35],[x+dx,y+3.86,z+s*.55,.72]],gold,6)
   m.crystal(x+dx,y+4.14,z+s*.49,1.05,gem,r.clock)
   loft([[x+dx,y+4.58,z+s*.49,.72],[x+dx*1.38,y+6.32,z+s*.51,.11]],gem,7)
  }
 }
 if(!hair){
  // Short, feathered cuts have a few swept locks at the crown as well.
  if(![1,2,4,6].includes(id)){
   if(low||id===3||id===9)return
   // Narrow overlapping wisps lie against the scalp and split at the
   // nape. Stagger them around the head to avoid a band across the crown.
   for(let i=0;i<9;i++){
    const f=i/8*2-1,w=Math.abs(f),z=f*12.7
    const peak=-34.55+9.04*w*w+.7*sin(i*3.75),flip=sin(t*.72+i)*.45+r.drag*.07
    const long=2.84*Math.max(0,sin(i*12.9))
    const a=[[...root(5,peak+5,z*.8),2.9,3.8],[...root(.7,peak+1.39,z*.91),2.36,3.31],
     [...root(-5,peak+.45+1.16*sin(i*8.15),z),1.64,2.36],[...root(-11,peak+2.55+flip,z*1.04),1.21,1.98],
     [...root(-16.9-long,peak+5.4-3.21*cos(5.2*i)+flip,z*1.21),.04,.04]]
    cloth(a,map,6,false,i,base)
   }
   return
  }
 }
 if(hair===2){
  // Interwoven side braid. Every lock follows the same centre line with
  // a third of a turn separating it from the previous lock.
  const [x,y,z]=root(-6,-18,10)
  const point=(u,off=0)=>{
   const curve=sin(PI*u),pull=u*u,amp=2.26*(1-.5*u)
   return [x-u*13-curve*9-pull*(left*39+r.drag+sin(t*1.56-u*4)*4)+amp*sin(off),
    y+u*63-12*left*pull+curve*2+toss*pull,z+6*curve+6*u+amp*cos(off)+pull*4*sin(t-u*4)]
  }
  for(let i=0;i<3;i++){
   const a=[]
   for(let j=0;j<=18;j+=low?2:1){
    const u=j/18,rad=(3.61-1.42*u)*(.68+.32*min(1,(1-u)*7))
    a.push([...point(u,PI*(j*.62+i*2/3)),rad,rad])
   }
   cloth(a,map,small,false,i*2,base)
  }
  for(const u of [.22,.88])loft([[...point(u),4.6],[...point(u+.037),4.1]],gold,8)
  const q=point(.92)
  ball(q[0],q[1],q[2]+2.9,1.76,2.26,1.4,gem,6)
  cloth([[...q,1.7],[...point(1.05),4.3],[...point(1.18),.1]],map,small,false,1,base)
  return
 }
 const pony=hair===1
 const [x,y,z]=root(-12,pony?-28:-22,0)
 const L=pony?78:id===1?73:id===4?86:id===6?67:44
 if(pony){
  ball(x-3,y-1,z,6,6,6,pal[1],small)
  loft([[x-4,y-2,z,6.35],[x-6,y-2,z,6.33]],gold,small)
 }
 const n=low?3:5
 for(let k=0;k<n;k++){
  const i=k/(n-1)*2-1,tail=[]
  for(let j=0;j<=10;j+=low?2:1){
   const u=j*.1,lag=u*u,q=sin(PI*u)
   const wiggle=sin(1.4*t-u*6+2.6*i)
   const dx=(pony?21:15)*sin(2.2*u)+lag*(left*L*.77+wiggle*6+r.drag)+q*i*4
   const dy=L*u*(.94+.08*i)-lag*left*L*.41+u*(4*wiggle+toss)-sin(min(1,u*2.7)*PI)*(pony?12:0)
   const R=(6.55-1.6*i*i)*(.51+q)*min(1,(1-u)*6)
   tail.push([x-dx,y+dy,z+i*(4+q*7)+lag*8*sin(t-4*u+i)+u*r.twist*31,R,R*.71])
  }
  cloth(tail,map,small,false,i,base)
 }
}
