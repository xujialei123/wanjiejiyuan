import {hairMap} from './visage.js'
import {goggles} from './hairpins.js'
const {cos,sin,min,PI}=Math
const gold=0xf2c375
// Roots use exactly the same neck transform as the skull. The first joints
// turn with the head, further sections inherit less rotation and more inertia.
export function hairstyle(m,r,spec,pivot,pal,low){
 const {loft,cloth,ball}=m
 const {id,hair}=spec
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
 if(role===3)goggles(m,root,low)
 const toss=(r.toss||0),left=(r.flow*.38+(r.sweep??r.flow)*.62)
 // Ear cartilage, studs and free-swinging drops follow separate joints.
 if(map&&!low){
  for(const s of [-1,1]){
   const ear=(x,y,z,w,h=w)=>[...root(x-1.08,y+.02,s*(z-3.35)),w,h]
   cloth([ear(1.7,-18.48,12.87,.39),ear(1.75,-17.29,13.42,2.22,1.48),
    ear(2.42,-14.51,13.51,2.02,1.37),ear(2.74,-11.92,12.7,1.18,.92),ear(2.88,-11.5,12.26,.15)],m.softSkin(spec.neckSkin),8,true)
   const warm=spec.tone>1?0x9d543a:0xdf8f74
   loft([ear(2.91,-14.1,14.71,.19),ear(2.13,-15.74,15.08,.46),ear(1.4,-16.69,14.77,.21)],warm,5)
   loft([ear(3.55,-13.21,14.13,.14),ear(3.01,-13.72,14.81,.55),ear(2.51,-14.72,15,.35)],warm,5)
   if(role===0||id===8||id===10){
    const [X,Y,Z]=root(2.43,-12.53,s*8.54)
    const chain=(y,h)=>[X+y*(.093*sin(t*1.53+s)-.18*left-.014*toss),Y+y,Z+(y*.052+.046)*s,h]
    const red=id===0?0xb91731:id===6?0x63cfed:0x11aa83
    loft([[X-.65,Y-1.37,Z+.74*s,.36],[X,Y,Z,.49],chain(1.21,.17)],gold,7)
    ball(X,Y,Z,.54,.51,.56,gold,7)
    if(id===8){
     loft([chain(.17,.29),chain(1,.23),chain(6.99,.13)],gold,6)
     loft([chain(1.1,.24),chain(3.46,.45),chain(6.3,.08)],0x3baf76,5)
    }else if(id===10){
     const [u,v,w]=chain(.25,0)
     ball(u,v,w,.78,.67,.69,0xa55e2e,7)
     ball(u+.18,v-.11,w+.43*s,.54,.47,.5,0xffce68,6)
    }else{
     loft([chain(.32,.16),chain(1.21,.22),chain(2.44,1.21),chain(4.31,.077)],0xbf772b,6)
     loft([chain(1.38,.22),chain(2.42,1.33),chain(3.9,.09)],red,5)
     const q=chain(2.2,.44)
     ball(q[0]+.49,q[1]-.11,q[2]+.86*s,.32,.41,.32,0xffcab1,5)
    }
   }
  }
 }
 if(!hair&&id!==4)return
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
 const [x,y,z]=root(-11.38,id===4?-30.51:-28,0)
 const L=id===4?76:72
 // Coiled silk tie nestled in the ponytail rather than a sphere on top.
 const band=(u,k)=>[x-u,y-.43*u,z,k,k*1.23]
 cloth([band(1,3.38),band(3.15,4.05),band(4.58,3.72),band(5.63,3.91),band(6.63,3.42)],role===4?75:63,small,false,1,pal[1])
 if(!low){
  for(const i of [2.7,5.5])loft([band(i-.19,3.92),band(i+.19,4.08)],gold,9)
  for(const s of [-1,1]){
   const wing=(f,w)=>[x-3.7-f*8.94-1.7*f*left,y-2-.98*sin(PI*f)+f*(.5*s+.18*toss),z+s*(4.02+4.7*f),w,w*.49]
   cloth([wing(0,.31),wing(.39,2.07),wing(.72,1.23),wing(1,.061)],role===4?75:67,7,false,.2,pal[1])
  }
 }
 const n=low?3:7
 for(let k=0;k<n;k++){
  const i=k/(n-1)*2-1,tail=[]
  // Staggered lengths and a slight wave keep the tail from reading as one tube.
  const reach=[.86,1.04,.95,1.1,.9,1,.82][k],curl=(k%2?1:-1)
  for(let j=0;j<=10;j+=low?2:1){
   const u=j*.1,lag=u*u,q=sin(PI*u)
   const wiggle=sin(1.4*t-u*6+2.6*i)+.27*sin(t*2.3-u*7+2.2*i)
   const dx=(17.75+2.5*i)*sin(2.2*u)+lag*(left*L*.77+wiggle*6+r.drag)+q*i*4+curl*2.2*sin(u*7+k)*u
   const dy=L*u*reach-lag*left*L*.41+u*(4*wiggle+toss)-sin(min(1,u*2.9)*PI)*9.5
   const R=(5.54-1.72*i*i)*(low?1:.86)*(.54+q)*min(1,(1-u)*3.6)
   tail.push([x-dx,y+dy,z+i*(3.45+q*8.2+u*3)+lag*8*sin(t-4*u+i)+u*r.twist*31+u*(r.hairTurn||0)*.63,R,R*.71])
  }
  cloth(tail,map,small,false,i,base)
 }
}
