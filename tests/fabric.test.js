import test from 'node:test'
import assert from 'node:assert/strict'
import {animate,clipName} from '../client/animation/rig.js'
import {clips} from '../client/animation/clips.js'
import {skills,routes} from '../config/game.js'
import {order,pack} from '../config/identity.js'
import {audit} from '../tools/motion-audit.js'
import {mantle,footwork,brooch} from '../client/animation/tailoring.js'
import {fittedCoat,neckline,pauldrons,styles,torsoLine} from '../client/animation/raiment.js'
import {palmLight} from '../client/animation/rest.js'
import {appearance} from '../client/animation/materials.js'
import {cervical} from '../client/animation/skull.js'
test('elbows, wrists and feet do not flip across 105 windups, contacts and releases',()=>{
 const reports=audit(12)
 assert.ok(reports.length>=105)
 for(const r of reports)for(const [k,limit] of Object.entries({near:16,far:16,grip:15,hand:15,neck:8,foot:4,yaw:.07,twist:.08})){
  const {delta,t}=r[k]
  assert.ok(delta<=limit,r.job+' '+r.id+' '+k+' delta '+delta+' at tick '+t)
 }
})
test('twelve distinct awakening performances play on hit ticks and repeated ticks are stable',()=>{
 const used=new Set()
 for(const [route,{job,ultimate:id}] of Object.entries(routes)){
  const skill=skills[id],p={job,route,hp:1,h:0,combo:0,face:1},cache={}
  const frames=[]
  for(let t=-7;t<skill.end+8;t++){
   p.cast=t>=0&&t<skill.end?{id,t,ultimate:true}:null
   const r=animate(p,t+9,cache)
   if(skill.frames.includes(t)){
    assert.equal(r.clip,clipName(p))
    assert.ok(clips[r.clip])
    used.add(r.clip);frames.push(t)
   }
   const other=animate(p,t+9,cache)
   for(const name of ['arm','other','front','back','v','tip']){
    const b=other[name].flat()
    assert.ok(r[name].flat().every((n,i)=>Math.abs(n-b[i])<1e-6),route+' '+t+' '+name)
   }
   for(const key of ['gaze','sweep','follow','yaw','hipYaw','chestYaw','offAngle','support'])
    assert.ok(Math.abs(r[key]-other[key])<1e-6,key+' changed on repeated tick')
  }
  assert.deepEqual(frames,skill.frames)
 }
 assert.equal(used.size,12)
})
const finite=n=>Number.isFinite(n)
test('all fitted jackets, boots, split capes and brooches fit the vertex buffer on both render tiers',()=>{
 let parts=0
 function span(points,n){
  assert.ok(points.length*n<=256)
  for(const p of points){
   assert.ok(p.slice(0,4).every(finite))
   assert.ok(p[3]>=0)
  }
  parts++
 }
 const tile=id=>assert.ok(Number.isInteger(id)&&id>=0&&id<80)
 const mesh={
  loft:(nodes,c,N=7)=>span(nodes,N),
  cloth:(nodes,id,N=10)=>{tile(id);span(nodes,N)},
  ball:(...a)=>assert.ok(a.every(finite)),
  crystal:(...a)=>assert.ok(a.every(finite)),
  panel(rows,id){
   tile(id)
   const n=rows[0].length
   assert.ok(rows.length*n<=256)
   for(const row of rows){
    assert.equal(row.length,n)
    for(const p of row){
     assert.ok(p.every(finite))
     assert.ok(p[3]>=0&&p[3]<=1&&p[4]>=0&&p[4]<=1)
    }
   }
   parts++
  }
 }
 for(const [theme,job] of order.entries())for(const body of [0,1])for(const dress of [0,1,2])for(const low of [false,true]){
  const p={id:'dummy',job,look:pack(job,{body,dress,build:dress}),face:1,preview:true,hp:1,combo:0,h:0}
  const cache={},spec=appearance(p),hip=spec.bodySize[2],N=low?8:16
  const ult=Object.values(routes).find(a=>a.job===job).ultimate
  for(const [t,opt] of [[0,{inTown:true}],[154,{inTown:true}],[163,{walk:true,travel:53}],[173,{h:32,vy:9}],[179,{cast:{id:ult,t:21,ultimate:true}}],[188,{face:-1}]]){
   const hero={...p,...opt},r=animate(hero,t,cache)
   const chestAt=torsoLine(r)
   const at=(t,w,h=w)=>[0,-42+28*t,1,w,h]
   const yoke=fittedCoat(mesh,r,hero,theme,spec,chestAt,low)
   neckline(mesh,r,hero,theme,spec,cervical(r),low,0xfab267,yoke)
   pauldrons(mesh,r,hero,theme,1,9,r.arm[0],r.arm[1],at,styles[theme][2],low,N,0xff88a2)
   footwork(mesh,r,hero,theme,spec,hip,body,low,N)
   mantle(mesh,r,hero,theme,spec,hip,low)
   palmLight(mesh,r,hero,low)
   for(const code of [1,8,11,15])brooch(mesh,r,code,[0,-120,0],14,low)
  }
 }
 assert.ok(parts>10000)
})
test('idle poses finish with a planted stance, including name-based actor IDs',()=>{
 for(const job of order){
  const p={job,id:'member',face:1,hp:1,h:0,inTown:true},cache={}
  let ankle,last,spread=0
  for(let t=0;t<=439;t++){
   const r=animate(p,t,cache)
   assert.ok([...r.arm.flat(),...r.other.flat(),...r.feet.flat(),r.gaze].every(finite))
   if(ankle===undefined)ankle=r.feet[1][0]
   if(last)assert.ok(Math.abs(last-r.feet[1][0])<1.6)
   last=r.feet[1][0];spread=Math.max(spread,last-ankle)
  }
  assert.ok(spread>=3&&last===ankle)
 }
})
test('sword tip clears the floor through greetings, slow strides and interrupted turns',()=>{
 for(const route of [undefined,'heavy','twin']){
  const p={job:'blade',route,inTown:true,hp:1,h:0,combo:0,face:1,preview:true},cache={}
  for(let t=0;t<1575;t++){
   p.salute=.5-.5*Math.cos(t*.053)
   p.walk=t%252>=148
   p.stroll=t%508<248;p.travel=t*3.43
   const r=animate(p,t,cache)
   assert.ok(r.tip[1]<=-6,route+' sword below floor at '+t+' '+r.tip[1])
   const [x,y]=r.arm[2]
   const length=Math.hypot(r.tip[0]-x,r.tip[1]-y)
   assert.ok(Math.abs(length-(route==='heavy'?112.52:route==='twin'?71.78:97))<1e-5)
  }
 }
})
test('the idle knife flourish keeps the elbow below the shoulder through a full breathing cycle',()=>{
 const cache={},p={job:'shade',id:'guest',face:1,hp:1,h:0,inTown:true}
 for(let t=0;t<=4096;t++){
  const {arm:[shoulder,elbow,hand]}=animate(p,t,cache)
  assert.ok(elbow[1]>shoulder[1]+11,'overraised arm at '+t)
  assert.ok(hand[1]>elbow[1],'folded wrist at '+t)
 }
})
