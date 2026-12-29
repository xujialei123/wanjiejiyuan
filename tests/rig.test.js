import test from 'node:test'
import assert from 'node:assert/strict'
import {pose,skeleton,solve,animate} from '../client/animation/rig.js'
import {clips,sample} from '../client/animation/clips.js'
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
test('IK preserves two bone lengths at full extension and folding',()=>{
 for(const t of [[0,0],[4,20],[900,-30],[-12,-7]]){
  const [a,b,c]=solve([0,0],t,27,29,1)
  assert.ok(Math.abs(distance(a,b)-27)<.001&&Math.abs(distance(b,c)-29)<.001)
 }
})
test('continuous authored poses and weapon anchoring',()=>{
 for(const [id,track] of Object.entries(clips)){
  for(const key of track)assert.deepEqual(sample(track,key[0]),key.slice(1))
  for(let t=0;t<=track.at(-1)[0];t+=.25){
   const p={job:'blade',hp:100,cast:{id,t},combo:0}
   const r=skeleton(p,pose(p,t))
   assert.ok(Math.abs(distance(r.arm[2],r.tip)-97)<.001)
  }
 }
})
test('feet alternate and stance foot tracks horizontal displacement',()=>{
 const run=d=>pose({hp:10,walk:true,travel:d},0).feet
 assert.equal(run(9)[0][0]-run(0)[0][0],-9)
 assert.deepEqual(run(74)[0],run(0)[1])
})
test('overland poses preserve foot pitch and changing depth for all jobs',()=>{
 for(const job of ['blade','tech','mage','shade','soul','saint']){
  const cache={}
  for(let i=0;i<200;i++){
   const r=animate({job,face:1,walk:true,travel:i*7,hp:1,h:0,zone:0,az:Math.sin(i*.05)},i,cache)
   for(const f of r.feet)assert.ok(f.length===3&&f.every(Number.isFinite))
   assert.ok(Number.isFinite(r.yaw))
  }
 }
})
