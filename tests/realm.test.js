import test from 'node:test'
import assert from 'node:assert/strict'
import {routes,branches} from '../config/game.js'
import {relics} from '../config/realms.js'
import {Dungeon} from '../core/dungeon.js'
import {drop,createBag,change,syncGear} from '../server/armory.js'
import {migrate,certify,redeem,quest,count} from '../server/journal.js'
import {partyService} from '../server/party.js'
for(const [id,r] of Object.entries(routes)){
 test('prove '+id+' in combat, claim its weapon once',()=>{
  const p={job:r.job,route:id,online:true,id:'p'}
  const b=createBag(p.job),j=migrate(b,p)
  const g=new Dungeon([p],false,8)
  for(let i=0;i<420&&!g.proved;i++){
   const keys=i<(['heavy','cannon'].includes(id)?51:35)?['x']:id==='priest'?['k','j']:id==='nightblade'?['l','j']:['j']
   if(['guard','union','twin','nightblade'].includes(id)&&p.x<420)keys.push('d')
   g.step(new Map([['p',keys]]))
  }
  assert.ok(g.proved,relics[id][2]+' '+JSON.stringify(g.events.map(e=>e.type)))
  certify(b,id);redeem(b,p.job,id);certify(b,id)
  assert.deepEqual(j.routes,[id]);assert.deepEqual(j.claims,[])
  assert.throws(()=>redeem(b,p.job,id))
  const x=b.items.at(-1)
  assert.ok(x.lock);change(b,p.job,'wear',x.uid);syncGear(p,b)
  assert.equal(p.gear.relic,id)
 })
}
test('a late hazard cannot kill the last survivor after defeating the boss',()=>{
 const p={job:'blade',online:true}
 const g=new Dungeon([p],false,7);g.next(2)
 p.hp=1;g.hazards=[{x:p.x,z:p.z,rx:140,rz:120,total:50,ttl:1}]
 for(const m of g.mobs)m.hp=0
 for(let i=0;i<70;i++)g.step(new Map())
 assert.equal(p.hp,1);assert.equal(g.result,'won')
})
test('six private accessory pairs with actual matching equipment and reforge',()=>{
 for(const job of ['blade','mage','shade','soul','tech','saint']){
  const b=createBag(job),p={job}
  b.last={dust:0,recycled:0}
  for(const map of [2,3]){
   const x=drop(p,b,'gate',map,()=>.89)
   const name=x.name
   assert.equal(x.lineage,job);assert.ok(x.lock)
   change(b,job,'reforge',x.uid,(x.set+1)%3);assert.equal(name,x.name)
   change(b,job,'wear',x.uid)
  }
  syncGear(p,b);assert.equal(p.gear.heir,2)
 }
})
test('legacy advancement and full bag keep the reward available',()=>{
 const b=createBag('blade'),j=migrate(b,{job:'blade',cleared:true})
 assert.deepEqual(j.routes,branches('blade'))
 b.items.length=84;certify(b,'twin');assert.throws(()=>redeem(b,'blade','twin'))
 assert.deepEqual(j.claims,['twin'])
})
test('unmet oath fails and endless cycles scale',()=>{
 const p={job:'tech',route:'cannon',online:true}
 const g=new Dungeon([p],false,8)
 for(const m of g.mobs)m.hp=0
 for(let i=0;i<70;i++)g.step(new Map())
 assert.equal(g.result,'lost')
 const arena=new Dungeon([p],false,9),hp=arena.mobs[0].hp
 for(let i=0;i<201;i++){
  for(const m of arena.mobs)m.hp=0
  arena.step(new Map())
 }
 assert.equal(arena.wave,3);assert.ok(arena.mobs[0].max>hp)
})
test('quest transitions reject repeat rewards, locked quests and false reports',()=>{
 const b=createBag('soul');migrate(b,{job:'soul'})
 assert.throws(()=>quest(b,1,'take'))
 quest(b,0,'take');assert.throws(()=>quest(b,0,'claim'));count(b,0)
 quest(b,0,'claim');assert.throws(()=>quest(b,0,'claim'));quest(b,1,'take')
 quest(b,9,'take');count(b,-1,12);quest(b,9,'claim')
 quest(b,8,'take');count(b,9,2);count(b,9,1);assert.equal(b.journal.active[8],2)
})
test('entry requires correct area and proximity, solo trial requires a clear',()=>{
 const service=partyService(()=>{}),ws={readyState:1,bufferedAmount:0,send(x){const m=JSON.parse(x);this[m.type]=m}}
 const act=(type,opts)=>service.message(ws,{type,...opts})
 act('create',{job:'tech'});act('start');assert.equal(ws.state.stage,'lobby')
 act('walk',{x:137,y:550,arrive:true});act('gate',{map:2});assert.equal(ws.state.gate,false)
 act('area',{area:1});assert.equal(ws.state.area,0);assert.match(ws.error.text,/熔心铸场/);act('gate',{map:2});assert.equal(ws.state.gate,false)
 act('walk',{x:137,y:550,arrive:true});act('gate',{map:2});assert.equal(ws.state.gate,false)
 act('gate',{map:0});assert.equal(ws.state.gate,true)
 act('cancelGate');act('area',{area:0});act('walk',{x:2070,y:550,arrive:true});act('gate',{map:8,id:'legion'})
 assert.equal(ws.state.gate,false)
})
