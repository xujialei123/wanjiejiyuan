import test from 'node:test'
import assert from 'node:assert/strict'
import {jobs,routes,finisher,skills,barSkills} from '../config/game.js'
import {createBag,drop,change,syncGear} from '../server/armory.js'
import {totals,rating} from '../config/armory.js'
import {profiles} from '../server/progress.js'
import {Dungeon} from '../core/dungeon.js'
import {strike} from '../core/skill.js'
import {partyService} from '../server/party.js'
function player(job,route){return {id:job,online:true,job,route,pity:0}}
test('twelve distinct finishers, both specializations and all active frames',()=>{
 const ids=new Set()
 for(const job of Object.keys(jobs))for(const route of [null,...Object.keys(routes).filter(k=>routes[k].job===job)]){
  for(const key of [...'jklv',...route?['x']:[]]){
   const p=player(job,route),g=new Dungeon([p],true)
   if(route)ids.add(finisher(p))
   const id=key==='v'?finisher(p):barSkills(p)['jklx'.indexOf(key)]
   g.mobs[0].x=438
   g.step(new Map([[p.id,[key]]]))
   assert.equal(p.cast.id,id)
   for(let i=0;i<94;i++)g.step(new Map())
   assert.ok(p.damage>0,id);assert.ok(g.events.some(e=>e.type===id))
   assert.ok(Number.isFinite(p.hp+p.mp+p.star))
  }
 }
 assert.equal(ids.size,12)
})
for(const job of Object.keys(jobs))for(const map of [0,1,2,3,4,5,6,7])test(job+' solo map '+map,()=>{
 const p=player(job),g=new Dungeon([p],false,map,()=>.23)
 while(!g.result&&g.tick<6000){
  const m=g.mobs.filter(m=>m.hp).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
  const keys=m?[]:['d']
  if(m){
   const dx=m.x-p.x,dz=m.z-p.z,close=['shade','blade','saint'].includes(job)
   if(Math.abs(dx)>(close?94:253)||dx*p.face<0)keys.push(dx>0?'d':'a')
   if(Math.abs(dz)>16)keys.push(dz>0?'s':'w')
   if(g.hazards.some(q=>q.ttl===15)||g.mobs.some(q=>q.warn?.t===15))keys.push(' ')
   if(job==='blade'&&g.mobs.some(q=>q.warn?.t===5&&Math.abs(q.warn.x-p.x)<q.warn.rx)&&p.h<65&&!p.dodge)keys.push('shift')
   if(Math.abs(dx)<(close?165:345)&&Math.abs(dz)<42)keys.push('v','k','l','j')
  }
  g.step(new Map([[p.id,keys]]))
 }
 assert.equal(g.result,'won',job+' '+p.damage)
})
test('pet duration and companion cap, shield overflow and detonation',()=>{
 const p=player('soul','flock'),q=player('saint','priest'),g=new Dungeon([p,q],true)
 q.gear={classMod:true}
 for(let i=0;i<160;i++)g.step(new Map([[p.id,['v','x','k']],[q.id,['k']]]))
 assert.ok(g.units.length>0&&g.units.length<=4)
 assert.ok(p.ward>0&&q.ward>0)
 for(let i=0;i<310;i++)g.step(new Map())
 assert.equal(g.units.length,0)
 const h=player('shade'),arena=new Dungeon([h],true),m=arena.mobs[0]
 strike(arena,h,m,skills.fang);assert.equal(m.seals[h.id],1)
 strike(arena,h,m,skills.execute);assert.ok(!m.seals[h.id])
})
test('legacy migration, recipes, equipment comparisons and saved sets',()=>{
 const db=profiles(),p=player('soul'),b=createBag('soul',{name:'old',atk:6,life:19})
 syncGear(p,b);assert.equal(p.gear.life,19)
 const x=b.items[1].uid
 for(const op of ['wear','enhance','lock','gem','enchant','roll','reforge'])change(b,p.job,op,x,1)
 assert.throws(()=>change(b,p.job,'salvage',x))
 change(b,p.job,'store',0,2);change(b,p.job,'remove',x);change(b,p.job,'load',0,2)
 syncGear(p,b);assert.ok(p.gear.classMod);assert.ok(rating(p.job,p.gear)>rating(p.job,null))
 const key=db.open(null,p.job).key;db.save(key,p,b)
 assert.deepEqual(db.open(key,p.job).data.bag,b)
 b.last={dust:0,recycled:0}
 for(let i=0;i<5;i++)drop(p,b,'gate',0,()=>0)
 assert.ok(b.items.at(-1).tier>=5)
 for(let i=0;i<95;i++)drop(p,b,'gate',1,()=>.93)
 assert.equal(b.items.length,84);assert.ok(b.last.recycled>0)
})
test('set effects change battle damage, cooldown and survivability',()=>{
 for(let set=0;set<3;set++){
  const p=player('blade'),b=createBag('blade')
  for(const x of b.items){x.set=set;change(b,p.job,'wear',x.uid)}
  assert.equal(totals(b).sets[set],6)
  syncGear(p,b)
  const g=new Dungeon([p],true);g.mobs[0].x=455
  for(let i=0;i<11;i++)g.step(new Map([[p.id,['k']]]))
  if(set===0)assert.ok(g.events.some(e=>e.type==='echo'))
  if(set===1)assert.ok(p.cd[1]<124)
  if(set===2)assert.ok(p.ward>0)
 }
})
test('inventory remains private, forged stats ignored, only host selects map',()=>{
 const app=partyService(()=>{}),mock=()=>({readyState:1,bufferedAmount:0,send(raw){const m=JSON.parse(raw);this[m.type]=m}})
 const a=mock(),b=mock()
 app.message(a,{type:'create',job:'tech'})
 app.message(b,{type:'join',job:'saint',code:a.state.code})
 app.message(b,{type:'map',map:1});assert.equal(a.state.map,0)
 app.message(a,{type:'armory',op:'wear',uid:1,atk:999})
 assert.equal(a.bag.bag.worn[0],1);assert.ok(a.state.players[0].gear.atk<100)
 assert.ok(!JSON.stringify(b.state).includes('presets'))
 app.message(a,{type:'gate',map:1});assert.equal(b.state.map,0)
 app.message(a,{type:'walk',x:3685,y:535})
 app.message(a,{type:'gate',map:1});assert.equal(b.state.map,0);assert.match(a.error.text,/星门试炼/)
 app.message(a,{type:'walk',x:155,y:535,arrive:true});app.message(a,{type:'gate',map:0});assert.equal(b.state.gate,true)
})
