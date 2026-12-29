import test from 'node:test'
import assert from 'node:assert/strict'
import {Frontier} from '../server/frontier.js'
import {createBag,change,denPrize,generate,wildDrop} from '../server/armory.js'
import {hunts,denLimit} from '../config/hunt.js'
import {capacity,totals,value} from '../config/armory.js'
import {catalog,imprint} from '../config/codex.js'
import {atlas,safe} from '../config/atlas.js'
import {order,signet} from '../config/identity.js'
import {attacks,style,denStart} from '../config/foes.js'
import {think} from '../core/monster.js'

const field=zone=>new Frontier(zone>>1,()=>{},()=>{},()=>.9)
const fixture=()=>({...createBag('soul'),last:{dust:0,recycled:0}})
test('eight den guardians have distinct silhouettes, signature attacks and a short follow-up',()=>{
 const ids=new Set(),types=new Set()
 for(const h of hunts){
  const g=field(h.zone),list=g.mobs.filter(m=>m.zone===h.zone&&m.rare)
  assert.equal(list.length,1)
  const [m]=list
  assert.ok(m.elite&&m.pocket===1&&!safe(m))
  assert.ok(atlas[m.zone].pool.includes(m.breed))
  types.add(m.breed)
  const p={id:'a',x:m.x-42,z:m.z,zone:m.zone,pocket:m.pocket,hp:500,mp:30,star:0,ward:0,h:0}
  m.cd=0
  assert.equal(style(m,g.map),denStart+h.zone)
  think(g,m,[p])
  assert.equal(attacks[m.warn.id].name,h.attack[0])
  ids.add(m.warn.id)
  for(let n=0;n<h.attack[4];n++)think(g,m,[p])
  assert.equal(m.warn,null);assert.equal(m.cd,14)
  assert.ok(g.events.some(e=>e.type==='swing'))
  assert.equal(style(m,g.map),h.follow)
  Object.assign(p,{x:m.x-28,z:m.z})
  for(let i=0;i<15&&!m.warn;i++)think(g,m,[p])
  assert.equal(m.warn?.id,h.follow,h.name)
  assert.equal(style(m,g.map),m.breed)
  const i=g.mobs.indexOf(m);g.populate(i)
  assert.equal(g.mobs[i].turn,0);assert.equal(g.mobs[i].warden,h.zone)
 }
 assert.equal(ids.size,8);assert.equal(types.size,8)
})
test('real den awards retain standard loot, advance per-player guarantees, and add exactly one named discovery',()=>{
 for(const h of hunts){
  const g=field(h.zone),m=g.mobs.find(q=>q.warden===h.zone),b=fixture()
  const p={id:'a',job:'soul',zone:m.zone,pocket:1,hp:300,online:true,kills:0,x:m.x,z:m.z,band:'one'}
  const other=fixture()
  g.seats.set('a',{p,bag:b});m.credits.set('a',90)
  g.seats.set('spectator',{p:{...p,id:'spectator',band:'two'},bag:other})
  for(let i=0;i<denLimit;i++){
   g.award(m)
   assert.equal(b.huntPity[h.zone],(i+1)%denLimit)
  }
  assert.equal(other.huntPity,undefined)
  assert.equal(other.items.length,6)
  assert.equal(b.items.length,6+denLimit+1)
  const x=b.items.at(-1),r=catalog(p.job).find(r=>r.id===imprint(x))
  assert.equal(x.name,r.name);assert.equal(x.name,h.prize)
  assert.equal(r.slot,h.slot);assert.equal(r.hunt,h.zone)
  assert.equal(x.origin,h.zone>>1);assert.equal(x.lock,true)
  assert.equal(b.codex['d'+h.zone],5)
  assert.ok(r.source.includes(atlas[h.zone].hidden)&&r.source.includes(h.name))
  assert.equal(value(x)[h.stat]-value({...x,hunt:undefined})[h.stat],h.amount)
  change(b,p.job,'wear',x.uid)
  assert.equal(totals(b).heritage[x.origin],1)
  assert.equal(signet(b)>>>20,1<<h.zone)
  assert.equal(b.dust,b.last.dust+24)
 }
})
test('the cap counts independently per den and survives an inventory overflow, JSON save and forge swap',()=>{
 const b=fixture(),job='soul',miss=()=>.95
 for(let i=0;i<denLimit-1;i++)assert.equal(denPrize(b,job,4,miss),undefined)
 assert.equal(denPrize(b,job,3,miss),undefined)
 const paired=wildDrop(b,job,0,'world',miss)
 const donor=generate(b,job,'common',miss,{slot:10,tier:3,set:1})
 b.items.push(donor)
 while(b.items.length<capacity)b.items.push(generate(b,job,'common',miss))
 const count=b.serial,dust=b.dust
 assert.equal(denPrize(b,job,4,miss),null)
 assert.equal(b.dust,dust);assert.equal(b.serial,count)
 assert.equal(b.codex.d4,undefined)
 const copy=JSON.parse(JSON.stringify(b))
 copy.items.pop()
 const x=denPrize(copy,job,4,miss)
 assert.equal(x.hunt,4);assert.equal(copy.huntPity[4],0);assert.equal(copy.huntPity[3],1)
 assert.throws(()=>change(copy,job,'inherit',x.uid,donor.uid))
 change(copy,job,'lock',x.uid);change(copy,job,'inherit',x.uid,donor.uid)
 assert.equal(imprint(x),'d4');assert.equal(x.name,hunts[4].prize)
 assert.equal(copy.items.find(q=>q.uid===donor.uid).hunt,undefined)
 assert.equal(copy.items.find(q=>q.uid===paired.uid).artifact,0)
})
test('both belt seals display independently and all six catalogs contain 150 distinct named items overall',()=>{
 const b=fixture()
 for(const i of [1,6]){
  const x=denPrize(b,'soul',i,()=>0)
  assert.equal(x.tier,7)
  change(b,'soul','wear',x.uid)
 }
 assert.equal(signet(b)>>>20,(1<<1)|(1<<6))
 const rows=order.flatMap(catalog)
 assert.equal(new Set(rows.map(r=>r.name)).size,150)
})
