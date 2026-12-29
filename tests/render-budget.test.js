import test from 'node:test'
import assert from 'node:assert/strict'
import {frameBudget,remotePaints} from '../client/animation/budget.js'
test('a background tab or a single long frame does not lower visual quality',()=>{
 const estimate=frameBudget()
 for(const dt of [0,16,70,16,17,1000,16,33,16,33,15,16])assert.equal(estimate(dt),0)
})
test('expensive scenes ease down quickly and detailed rendering recovers gradually',()=>{
 const estimate=frameBudget()
 let q
 for(let i=0;i<5;i++)q=estimate(55)
 assert.equal(q,1)
 for(let i=0;i<5;i++)q=estimate(44)
 assert.equal(q,2)
 for(let i=0;i<270;i++)q=estimate(16)
 assert.equal(q,2)
 for(let i=0;i<20;i++)q=estimate(16)
 assert.equal(q,1)
 for(let i=0;i<300;i++)q=estimate(16)
 assert.equal(q,0)
})
test('remote shading keeps a fair turn for each hero at 30 Hz including simultaneous casts',()=>{
 const players=[0,1,2,3,4].map(id=>({id,face:1,walk:true,cast:{id:'spark'}}))
 const cache=new Map(players.map(p=>[p.id,{drawn:0,face:1}]))
 const counts=[0,0,0,0,0]
 for(let frame=1;frame<=60;frame++){
  const time=frame*1000/30,plan=remotePaints(players,0,time,2,cache,frame,p=>p.id!==4)
  assert.ok(plan.size>0&&plan.size<=2)
  for(const id of plan){
   counts[id]++
   cache.set(id,{drawn:time,face:1,action:'spark'})
  }
 }
 assert.equal(counts[0],0);assert.equal(counts[4],0)
 for(const n of counts.slice(1,4))assert.ok(n>=28&&n<=32)
 assert.equal(remotePaints(players,0,1000,0,cache,3,()=>true),null)
 assert.equal(remotePaints(players.slice(0,2),0,1000,2,cache,3,()=>true),null)
})
test('a newly cast skill is prioritised over idle allies',()=>{
 const players=[0,1,2,3].map(id=>({id,face:1,cast:id===3?{id:'slash'}:null}))
 const cache=new Map(players.map(p=>[p.id,{drawn:p.id===3?90:15,face:1}]))
 assert.deepEqual([...remotePaints(players,0,100,2,cache,2,()=>true)],[3])
})
