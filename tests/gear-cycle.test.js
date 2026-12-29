import test from 'node:test'
import assert from 'node:assert/strict'
import {order,signet} from '../config/identity.js'
import {forgeKeys} from '../config/wild.js'
import {capacity,ancientReserve,slots} from '../config/armory.js'
import {change,createBag,drop,generate,wildDrop} from '../server/armory.js'

test('all 72 job/slot pairs retain their provenance when swapping a full forge',()=>{
 for(const job of order)for(const slot of slots.keys()){
  const b=createBag(job)
  const base=generate(b,job,'common',()=>.2,{slot,tier:7,set:2})
  const target=generate(b,job,'elite',()=>.9,{slot,tier:4,set:0})
  Object.assign(base,{level:10,gem:2,enchant:1,core:3})
  if(slot===0)Object.assign(base,{name:'试炼武器',relic:'original'})
  if([7,8].includes(slot))Object.assign(base,{name:'专属首饰',lineage:job})
  Object.assign(target,{name:'界域战利品',origin:1})
  if(slot>=10)target.artifact=1
  b.items.push(base,target)
  b.worn[slot]=target.uid
  const serial=JSON.stringify(b),before=structuredClone(b)
  const old=signet(b)
  change(b,job,'inherit',target.uid,base.uid)
  for(const [a,was,other] of [[base,before.items.at(-2),before.items.at(-1)],[target,before.items.at(-1),before.items.at(-2)]]){
   for(const k of forgeKeys)assert.equal(a[k],other[k])
   for(const k of ['uid','slot','tier','atk','life','relic','lineage','origin','artifact'])assert.equal(a[k],was[k])
   if(a.relic||a.lineage||a.origin!=null)assert.equal(a.name,was.name)
  }
  assert.equal(!!(signet(b)&1<<slot),true)
  if(slot===0){assert.equal(signet(b)>>15,10);assert.equal(signet(b)>>12&7,4)}
  else assert.equal(signet(b),old)
  assert.deepEqual(b.worn,before.worn)
  change(b,job,'inherit',target.uid,base.uid)
  assert.equal(JSON.stringify(b),serial)
 }
})
test('failed transfers leave gear, presets and forge materials untouched',()=>{
 const b=createBag('blade'),x=b.items[0]
 const second=generate(b,'blade','elite',()=>.3,{slot:0,set:1,tier:5})
 b.items.push(second)
 for(const [a,c] of [[x,x],[x,b.items[1]],[x,null],[x,{...second,lock:true}],[{...x,lock:true},second],[{...x,set:-1},second]]){
  const copy=structuredClone(b)
  copy.items=copy.items.map(t=>t.uid===a.uid?a:t.uid===c?.uid?c:t)
  const before=JSON.stringify(copy)
  assert.throws(()=>change(copy,'blade','inherit',a.uid,c?.uid))
  assert.equal(JSON.stringify(copy),before)
 }
})
test('overflow from a cache, dungeon or wild drop credits the exact dust once',()=>{
 const b=createBag('blade'),p={job:'blade'},rng=()=>.069
 while(b.items.length<capacity)b.items.push(generate(b,p.job,'common',rng))
 b.last={dust:0,recycled:0}
 const start=b.dust
 const actions=[()=>drop(p,b,'cache',0,rng),()=>drop(p,b,'gate',0,rng),
  ()=>drop(p,b,'prism',0,rng),()=>drop(p,b,'shell',0,rng),
  ()=>wildDrop(b,p.job,0,'world',()=>.19),()=>wildDrop(b,p.job,1,'elite',rng),
  ()=>wildDrop(b,p.job,2,'mob',rng)]
 for(const [i,action] of actions.entries()){
  assert.equal(action(),undefined)
  assert.equal(b.last.recycled,i+1)
  assert.equal(b.dust-start,b.last.dust)
 }
 assert.equal(b.trophies,undefined)
 for(let i=0;i<ancientReserve;i++)assert.equal(wildDrop(b,p.job,1,'mob',()=>0).tier,7)
 assert.equal(b.items.length,capacity+ancientReserve)
 assert.equal(b.last.recycled,actions.length)
 const dust=b.dust
 assert.equal(wildDrop(b,p.job,2,'elite',()=>0),undefined)
 assert.equal(b.dust-dust,9)
 assert.equal(b.dust-start,b.last.dust)
 assert.equal(b.last.recycled,actions.length+1)
})
