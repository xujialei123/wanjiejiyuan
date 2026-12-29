import {hairMap} from './visage.js'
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
  const u=x*ct-z*st
  return [pivot.x+u*C-y*S,pivot.y+u*S+y*C,z*ct+x*st]
 }
 const map=hairMap(spec),base=spec.hairColor||pal[2],gem=pal[4]
 const small=low?5:8
 const toss=(r.toss||0),left=(r.flow*.38+(r.sweep??r.flow)*.62)
 // The two visible sides have slightly different contours. Keep the end of
 // each side lock out of the eyes when turning the head during a salute.
 if(!low)for(const s of [-1,1]){
  const long=body||id===7||id===8
  const w=sin(t+s)*.71+r.drag*.08-toss*.17
  const strand=[[...root(1,-29,s*9),2.7,1.8],[...root(4,-23,s*13),3.7,2.1],
    [...root(5,-18,s*13.4),2.34,1.8],[...root(4+w*.55,-13,s*13.1),1.9,1.05],
    [...root(6+w-(long?3:7),long?-5.7+s*1.1:-10,s*12.7),.12,.13]]
  cloth(strand,map,small,false,s*.6,base)
  if(body||id===10){
   const [x,y,z]=root(.7,-11,s*13.1),dx=sin(t*1.6+s)*.58+r.drag*.13
   loft([[x,y,z,.95],[x+.3,y+1,z+s*.4,1.36],[x+dx,y+4.5,z+s*.4,.39]],gold,6)
   ball(x+dx,y+5.25,z+s*.4,1.1,1.66,1.1,gem,6)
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
    const peak=-35.4+8.9*w*w,flip=sin(t*.72+i)*.4+r.drag*.07
    const long=1.6*Math.max(0,sin(i*12.9))
    const a=[[...root(5,peak+5,z*.8),2.9,3.8],[...root(.7,peak+.9,z*.91),2.46,3.35],
     [...root(-5,peak-.27+1.35*sin(i*8.15),z),1.85,3.1],[...root(-11,peak+2.55+flip,z*1.04),1.21,1.98],
     [...root(-15.9-long,peak+4.4-2.65*cos(5.2*i)+flip,z*1.11),.04,.04]]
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
