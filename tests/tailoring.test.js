import test from 'node:test'
import assert from 'node:assert/strict'
import {animate} from '../client/animation/rig.js'
import {order,pack} from '../config/identity.js'
import {appearance} from '../client/animation/materials.js'
import {cervical} from '../client/animation/skull.js'
import {fittedCoat,neckline,torsoLine} from '../client/animation/raiment.js'
// Intersect a ray through the collar sample with the front jacket. Use the
// exact diagonal split of mesh.panel. A negative result is free space.
function envelope(rows,p){
 const [x,y,z]=p
 let high=-Infinity
 function tri(a,b,c){
  if(y<Math.min(a[1],b[1],c[1])||y>Math.max(a[1],b[1],c[1]))return
  const u=b[1]-a[1],v=b[2]-a[2],w=c[1]-a[1],r=c[2]-a[2],D=u*r-v*w
  if(Math.abs(D)<1e-8)return
  const A=((y-a[1])*r-(z-a[2])*w)/D,B=((z-a[2])*u-(y-a[1])*v)/D
  if(A>=-1e-7&&B>=-1e-7&&A+B<=1.0000001)
   high=Math.max(high,(a[0]+A*(b[0]-a[0])+B*(c[0]-a[0])-x))
 }
 for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
  const a=rows[i-1][j-1],b=rows[i-1][j],c=rows[i][j-1],d=rows[i][j]
  tri(a,b,d);tri(a,d,c)
 }
 return high
}
const {sin,cos,PI}=Math
for(const [theme,job] of order.entries())test(job+' collar stays over the coat on both body types and three widths',ctx=>{
 for(const low of [false,true]){
  let at,total=0,fail=0,high=-Infinity
  for(const body of [0,1])for(const build of [0,1,2]){
   const cache={},hero={job,look:pack(job,{body,build}),face:1,inTown:true,hp:1,h:0,combo:0,preview:true}
   for(let t=0;t<=435;t++){
    hero.salute=t<65?sin(t*PI/65):0
    hero.walk=t>299;hero.travel=t*4.2
    const r=animate(hero,t,cache)
    const panels=[]
    const mesh={panel(rows){panels.push(rows)},ball(){},loft(){},cloth(){},crystal(){}}
    const spec=appearance(hero)
    const q=fittedCoat(mesh,r,hero,theme,spec,torsoLine(r),low)
    neckline(mesh,r,hero,theme,spec,cervical(r),low,0xfab267,q)
    const [front,,fold]=panels
    const S=fold[0].length-1
    const check=(p,j,i)=>{
     // The collar tucks under the shoulder pads on either side.
     const dir=cos(PI*(2*j/S-1))
     if(dir<.4)return
     const excess=envelope(front,p)
     if(!Number.isFinite(excess))return
     total++
     if(excess>0)fail++
     if(excess>high){high=excess;at=[body,build,t,j,i]}
    }
    for(let i=0;i<fold.length;i++)for(let j=0;j<=S;j++){
     const p=fold[i][j]
     check(p,j,i)
     if(i>0&&j>0)check(p.map((v,k)=>(v+fold[i-1][j-1][k])*.5),j-.5,i-.5)
    }
   }
  }
  assert.ok(total>40000,'insufficient overlap to validate the front panel')
  ctx.diagnostic((low?'low':'full')+' detail '+total+' checks, minimum clearance '+(-high).toFixed(4))
  assert.equal(fail,0,'jacket crossed collar by '+high+' at [body,build,tick,column,row] '+JSON.stringify(at))
 }
})
