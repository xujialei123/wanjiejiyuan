import test from 'node:test'
import assert from 'node:assert/strict'
import {atlas} from '../config/atlas.js'
import {weights,fieldTier,capacity,ancientReserve,fieldChance,totals} from '../config/armory.js'
import {createBag,drop,wildDrop} from '../server/armory.js'
import {Frontier} from '../server/frontier.js'
function bag(){
 return {...createBag('blade'),last:{recycled:0,dust:0}}
}
const rng=(...values)=>()=>values.shift()??.52
test('ordinary dungeon kills can award ancient gear, without altering boss pity',()=>{
 const b=bag(),p={job:'blade'}
 assert.equal(drop(p,b,'shell',0,rng(.24,.9999)),undefined)
 assert.equal(drop(p,b,'shell',0,rng(.239,.9989)).tier,6)
 assert.equal(drop(p,b,'shell',0,rng(.239,.9991)).tier,7)
 assert.equal(b.dry,0)
 assert.equal(weights.common.reduce((n,x)=>n+x),100)
})
test('all eight zones award ancient items to eligible ordinary kills in the local slot pool',()=>{
 for(let a=0;a<4;a++){
  const f=new Frontier(a,()=>{},()=>{})
  for(const zone of [2*a,2*a+1]){
   const m=f.mobs.find(q=>q.zone===zone&&!q.pocket&&!q.elite&&q.world==null)
   const b=bag(),p={job:'blade',id:'p',zone,pocket:0,x:m.x,z:m.z,online:true,kills:0}
   m.credits.set(p.id,1)
   f.seats.set(p.id,{bag:b,p})
   f.random=rng(.139,.00099)
   f.award(m)
   const x=b.items.at(-1)
   assert.equal(x.origin,a);assert.equal(x.tier,7)
   assert.ok(atlas[zone].slots.includes(x.slot));assert.equal(x.artifact,undefined)
  }
 }
})
test('field tier cutoffs, dual set activation and bounded overflow',()=>{
 assert.equal(fieldTier('mob',.001),6);assert.equal(fieldTier('elite',.00499),7)
 assert.equal(fieldTier('elite',.005),6)
 assert.ok(fieldChance(0)<fieldChance(1)&&fieldChance(1)<fieldChance(2))
 const b=bag()
 for(let slot=0;slot<6;slot++){
  const x=wildDrop(b,'blade',0,'mob',rng(.0001),[slot])
  b.worn[slot]=x.uid
 }
 assert.equal(totals(b).sets[1],6);assert.equal(totals(b).heritage[0],6)
 b.items.length=capacity
 assert.equal(wildDrop(b,'blade',0,'mob',rng(.2)),undefined)
 for(let i=0;i<ancientReserve;i++)assert.equal(wildDrop(b,'blade',0,'mob',rng(0)).tier,7)
 assert.equal(wildDrop(b,'blade',0,'mob',rng(0)),undefined)
 assert.equal(b.items.length,capacity+ancientReserve)
 assert.equal(b.last.recycled,2)
})
