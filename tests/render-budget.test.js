import test from 'node:test'
import assert from 'node:assert/strict'
import {frameBudget,remotePaints,crowdPaints,sampleEnemy} from '../client/animation/budget.js'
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
test('a touch party can start at medium, recover to full or keep a cheaper tier',()=>{
 const estimate=frameBudget()
 assert.equal(estimate(800,true),1)
 for(let i=0;i<288;i++)estimate(16)
 assert.equal(estimate(16),0)
 assert.equal(estimate(800,true),1)
 for(let i=0;i<5;i++)estimate(45)
 assert.equal(estimate(800,true),2)
 assert.equal(frameBudget()(800),0)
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
test('software allies get equal samples even under back pressure',()=>{
 const group=[0,1,2,3].map(id=>({id,face:1,walk:true}))
 const cache=new Map(group.map(p=>[p.id,{drawn:0,face:1}]))
 const turns=[0,0,0,0]
 for(let i=1;i<=301;i++){
  const now=i*23
  if(i===43)group[3].cast={id:'slash'}
  const next=remotePaints(group,0,now,1,cache,i,()=>true,29,true)
  if(i===43)assert.ok(next.has(3))
  assert.ok(next.size<=1)
  for(const id of next){
   turns[id]++
   cache.set(id,{drawn:now,face:1,action:group[id].cast?.id})
  }
 }
 assert.equal(turns[0],0)
 for(const n of turns.slice(1))assert.ok(n>=99&&n<=101)
})
test('simultaneous spawns stagger their next layers, warnings and stagger remain instant',()=>{
 const actors=Array.from({length:6},(_,id)=>({at:0,impact:0,id:'e'+id,count:0}))
 let peak=0
 for(let i=1;i<=360;i++){
  const time=i*1000/60
  let active=0
  for(const a of actors)if(sampleEnemy(a,time,a.id,true,undefined,0)){
   a.at=time;a.count++;active++
  }
  peak=Math.max(peak,active)
 }
 assert.ok(peak<=3)
 for(const a of actors){
  assert.ok(a.count>=72&&a.count<=76)
  assert.ok(sampleEnemy(a,a.at+1,a.id,true,'rush',0))
  assert.ok(sampleEnemy(a,a.at+1,a.id,true,undefined,.8))
  assert.ok(!sampleEnemy(a,a.at+1,a.id,true,undefined,0))
 }
})
test('street repaint slots rotate and exclude pedestrians outside the camera',()=>{
 const group=[['visitor',1],['smith',1],['ally',2],['flower',0],['captain',0]]
 for(const [quality,hz] of [[2,30],[1,45],[0,60]]){
  const tracks=new Map(group.map(([id])=>[id,{drawn:0}]))
  tracks.set('outside',{drawn:0})
  const totals=new Map(group.map(([id])=>[id,0]))
  let worst=0
  for(let i=1;i<=hz*6;i++){
   const time=i*1000/hz,chosen=crowdPaints(group,time,tracks,quality,true)
   assert.ok(!chosen.has('outside'))
   assert.ok(chosen.size<=(quality===2?2:3))
   for(const id of chosen){
    worst=Math.max(worst,time-tracks.get(id).drawn)
    tracks.get(id).drawn=time
    totals.set(id,totals.get(id)+1)
   }
  }
  assert.ok(worst<=170,'a street actor waited '+worst+'ms')
  assert.ok(Math.min(...totals.values())>=34)
  assert.ok(totals.get('ally')>=totals.get('flower'))
 }
})
