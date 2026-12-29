import test from 'node:test'
import assert from 'node:assert/strict'
import {animate} from '../client/animation/rig.js'
import {skull,cervical,attend} from '../client/animation/skull.js'
import {jobs} from '../config/game.js'
import {order} from '../config/identity.js'
import {curves} from '../client/animation/curves.js'
import {frameSize,previewFrame} from '../client/animation/framing.js'
import {performancePose} from '../client/animation/balance.js'

test('idle brow, mouth and gaze weights stay inside the face and the adjacent rings stay ordered',()=>{
 const expressions=new Set()
 for(const [key,job] of order.entries()){
  const hero={job,hp:1,inTown:true,lens:1}
  for(const id of [key,key+6])for(const shape of [0,1,2]){
   const [face,back]=skull(id,false,shape)
   for(let t=0;t<435;t+=3){
    const rig={clock:t,stance:1},look=attend(rig,hero)
    if(!t)expressions.add(look.lip)
    const y=p=>p[1]-p[6]*look.lip-p[7]*look.brow
    for(let i=0;i<face.points.length;i++){
     const p=face.points[i]
     const u=p[3]+p[8]*look.eyes/191
     assert.ok(u>0&&u<1)
     if(i>=17)assert.ok(y(p)>y(face.points[i-17])+.5)
     if(i%17===0||i%17===16)assert.ok(Math.abs(y(p)-back.points[i][1])<1e-5)
    }
    const spoken=attend(rig,{...hero,feeling:{jaw:1}})
    assert.ok(spoken.lip<look.lip*.2)
   }
  }
  assert.equal(attend({clock:80,stance:0},hero),null)
  assert.equal(attend({clock:80,stance:1},{...hero,inTown:false}),null)
 }
 assert.equal(expressions.size,6)
})
test('full turns in a single frame never shift the preview past its pan budget or cut a weapon off',()=>{
 const {center,width,foot,height}=frameSize
 for(const dt of [0,1000/120,1000/60,1000/30,65]){
  const frame=previewFrame()
  let x=center,k
  const ctx={translate(v,h){assert.equal(h,foot);x=v},scale(u,v){assert.equal(u,v);k=u},beginPath(){},ellipse(){},fill(){}}
  for(const [left,right] of [[-60,130],[-130,60],[-66,134],[-212,100],[-96,216],[-42,38]]){
   const old=x
   frame.prepare('crush',1000,45,left<-100?Math.PI:0,dt)
   frame(ctx,left,-226,right,12)
   assert.ok(k>0&&k<=2.36)
   assert.ok(Math.abs(x-old)<=Math.min(16,dt*.68)+1e-6)
   assert.ok(x+left*k>=6.99999&&x+right*k<=width-6.99999)
   assert.ok(foot-226*k>=6.99999&&foot+12*k<=height-42.0)
  }
 }
})
test('heavy blade greeting folds the wrist smoothly through horizontal, including the return',()=>{
 for(const duration of [88,168,250]){
  for(const start of [0,28,101,176,292]){
   const p={job:'blade',route:'heavy',inTown:true,hp:1,h:0,combo:0,face:1,preview:true},cache={}
   let last,sweeps=0
   for(let t=0;t<=duration;t++){
    p.restAge=t
    const cue=performancePose(p.job,t/duration)
    p.salute=(p.salute||0)+(cue-(p.salute||0))*(1-Math.exp(-1000/60/65))
    const r=animate(p,t+start,cache)
    if(last){
     if(Math.sign(r.a)!==Math.sign(last.a))sweeps++
     for(const i of [1,2])assert.ok(Math.hypot(...r.arm[i].map((v,j)=>v-last.arm[i][j]))<5.5)
    }
    assert.ok(r.tip[0]<127&&r.tip[1]<-6)
    last=r
   }
   assert.equal(sweeps,2)
  }
 }
})
test('all hero and resident meshes share their temples at both detail levels and fit vertex buffer',()=>{
 for(let job=0;job<16;job++)for(let shape=0;shape<3;shape++)for(const low of [true,false]){
  const parts=skull(job,low,shape),[a,b]=parts,N=low?8:16
  for(const {points,indices} of parts){
   assert.ok(points.length<=256&&Math.max(...indices)<points.length)
   for(const p of points){
    assert.ok(p.every(Number.isFinite))
    assert.ok(p[3]>=0&&p[3]<1&&p[4]>=0&&p[4]<1)
   }
  }
  for(let i=0;i<a.points.length;i++)if(i%(N+1)===0||i%(N+1)===N){
   for(const j of [0,1,2,5])assert.ok(Math.abs(a.points[i][j]-b.points[i][j])<.00001)
  }
 }
})
test('continuous world yaw through reversals and bounded neck joint on all six jobs',()=>{
 for(const job of Object.keys(jobs)){
  const cache={}
  let last
  for(let t=0;t<240;t++){
   const r=animate({job,hp:1,h:0,walk:t<166,travel:t*5,inTown:true,face:t%80<40?1:-1},t,cache)
   const {x,y,a}=cervical(r)
   assert.ok(Number.isFinite(a)&&Math.hypot(x-r.neck[0],y-r.neck[1])<3.3)
   if(last)assert.ok(Math.abs(r.yaw-last.yaw)<.9)
   last=r
  }
  assert.ok(last.yaw>Math.PI/2)
 }
})
test('baked cycles contain finite joint controls and keep both feet on cadence',()=>{
 for(const track of Object.values(curves)){
  assert.equal(track.length,32)
  assert.ok(track.every(row=>row.length===13&&row.every(Number.isFinite)))
 }
 for(const job of Object.keys(jobs))for(const stroll of [false,true]){
  const p={job,hp:1,h:0,walk:true,face:1,stroll}
  const cache={}
  let r
  for(let i=0;i<=200;i++){
   const q=animate({...p,travel:(stroll?90:148)*i/200},i,cache)
   if(r)for(let k=0;k<2;k++)assert.ok(Math.hypot(q.feet[k][0]-r.feet[k][0],q.feet[k][1]-r.feet[k][1])<5)
   r=q
  }
 }
})
