import test from 'node:test'
import assert from 'node:assert/strict'
import {animate} from '../client/animation/rig.js'
import {skull,cervical} from '../client/animation/skull.js'
import {jobs} from '../config/game.js'
import {curves} from '../client/animation/curves.js'

test('all hero meshes share their temples at both detail levels and fit vertex buffer',()=>{
 for(let job=0;job<12;job++)for(let shape=0;shape<3;shape++)for(const low of [true,false]){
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
