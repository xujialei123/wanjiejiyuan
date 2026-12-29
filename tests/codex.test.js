import test from 'node:test'
import assert from 'node:assert/strict'
import {imprint,catalog,archive,sourceLabel} from '../config/codex.js'
import {jobs,branches} from '../config/game.js'
import {capacity} from '../config/armory.js'
import {atlas} from '../config/atlas.js'
import {change,createBag,drop,wildDrop} from '../server/armory.js'
import {certify,redeem,migrate} from '../server/journal.js'
import {forfeit} from '../server/frontier.js'
import {partyService} from '../server/party.js'
for(const job of Object.keys(jobs))test('catalog and actual drops agree for '+job,()=>{
 const rows=catalog(job),all=new Map(rows.map(q=>[q.id,q]))
 assert.equal(rows.length,87)
 assert.equal(all.size,rows.length)
 const b=createBag(job)
 b.last={dust:0,recycled:0}
 migrate(b,{job})
 const matches=x=>{
  const r=all.get(imprint(x))
  assert.ok(r,x.name)
  assert.equal(r.name,x.name)
  assert.equal(r.slot,x.slot)
  assert.ok(sourceLabel(r))
 }
 for(const x of b.items)matches(x)
 assert.equal(Object.keys(b.codex).length,6)
 for(const id of branches(job)){
  certify(b,id);archive(b)
  assert.equal(b.codex['r'+id],undefined)
  redeem(b,job,id);archive(b)
  matches(b.items.at(-1))
  assert.equal(b.codex['r'+id],5)
 }
 for(const area of [0,1,2,3]){
  const t=createBag(job)
  matches(wildDrop(t,job,area,'world',()=>.5))
  for(const a of atlas.slice(area*2,area*2+2))for(const slot of a.slots){
   const x=wildDrop(t,job,area,'normal',()=>.32,[slot])
   matches(x)
   assert.ok(all.get(imprint(x)).source.includes(a.name))
  }
 }
 for(const m of [2,3])matches(drop({job},b,'gate',m))
 const cache=drop({job},b,'cache',0,()=>.32)
 matches(cache)
 const id=imprint(cache)
 change(b,job,'reforge',cache.uid,(cache.set+1)%3)
 assert.equal(imprint(cache),id)
})
test('salvage and defeated players retain their best record, recycled overflow gives no false discovery',()=>{
 const b=createBag('blade'),job='blade'
 b.last={dust:0,recycled:0}
 const first=wildDrop(b,job,1,'world',()=>.01)
 assert.equal(b.codex.a1,7)
 first.lock=false
 change(b,job,'salvage',first.uid)
 const second=wildDrop(b,job,1,'world',()=>.2)
 assert.equal(second.tier,6)
 second.lock=false
 for(const x of b.items)if(x!==second)x.lock=true
 assert.equal(forfeit(b,false,()=>0).uid,second.uid)
 archive(b)
 assert.equal(b.codex.a1,7)
 b.items.length=capacity
 assert.equal(wildDrop(b,job,2,'world',()=>.55),undefined)
 assert.equal(b.codex.a2,undefined)
 assert.deepEqual(b.trophies,[1])
})
test('legacy saves infer only held items, redeemed weapons and existing trophies',()=>{
 const bag=createBag('blade')
 delete bag.codex
 bag.trophies=[0,3]
 bag.journal={proof:['heavy','twin'],claims:['twin']}
 archive(bag)
 assert.equal(Object.keys(bag.codex).length,9)
 assert.equal(bag.codex.a0,-1)
 assert.equal(bag.codex.rheavy,5)
 assert.equal(bag.codex.rtwin,undefined)
})
test('pinned targets are checked against the selected class and private across sessions',()=>{
 const app=partyService(()=>{})
 const client=()=>({readyState:1,bufferedAmount:0,send(raw){const m=JSON.parse(raw);this[m.type]=m}})
 const a=client(),b=client(),c=client()
 app.message(a,{type:'create',job:'blade'})
 app.message(b,{type:'join',job:'mage',code:a.state.code})
 app.message(a,{type:'armory',op:'pin',key:'rorbit'})
 assert.match(a.error.text,/未知图鉴/)
 app.message(a,{type:'armory',op:'pin',key:'rheavy'})
 assert.equal(a.bag.bag.target,'rheavy')
 assert.equal(b.bag.bag.target,undefined)
 assert.ok(!JSON.stringify(b.state).includes('rheavy'))
 app.message(a,{type:'leave'})
 app.message(c,{type:'create',job:'blade',save:a.identity.save})
 assert.equal(c.bag.bag.target,'rheavy')
 app.message(c,{type:'armory',op:'pin',key:null})
 assert.equal(c.bag.bag.target,null)
})
