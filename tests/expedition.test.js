import test from 'node:test'
import assert from 'node:assert/strict'
import {Dungeon} from '../core/dungeon.js'
import {strike} from '../core/skill.js'
import {skills,jobs,routes} from '../config/game.js'
import {builds,effects,when} from '../config/builds.js'
import {change,createBag,syncGear} from '../server/armory.js'
import {totals} from '../config/armory.js'
import {breeds,locals} from '../config/expedition.js'
const hero=(id='a')=>({job:'blade',online:true,id})
const clear=g=>{
 for(const m of g.mobs)m.hp=0
 for(let i=0;i<18;i++)g.step(new Map())
}
test('密门两击，离线队长由在线队员带队，宝库仅结算一次',()=>{
 const a=hero(),b=hero('b'),g=new Dungeon([a,b],false,0,()=>0)
 g.leader=a.id;a.online=false
 clear(g)
 assert.equal(g.exit,b.id)
 b.x=1100;b.z=-65
 for(let i=0;i<36;i++)g.step(new Map([[b.id,['j']]]))
 assert.equal(g.crystal.hp,0)
 b.x=1260;g.step(new Map())
 assert.ok(g.secret);assert.equal(g.room,2)
 clear(g);assert.equal(g.award,32);g.award=0;clear(g)
 assert.equal(g.award,0);assert.equal(g.drops.filter(x=>x.kind==='cache').length,1)
 b.x=1690;g.step(new Map())
 assert.equal(g.room,3);assert.equal(g.wave,1);assert.equal(g.secret,false);assert.equal(g.crystal,null)
 assert.equal(g.event,0);assert.equal(g.exit,null)
 clear(g);b.x=1690;g.step(new Map());assert.equal(g.wave,2);assert.ok(g.mobs.some(x=>x.kind==='gate'))
})
test('主路不强迫进密室，六种事件效果与实际一致',()=>{
 for(let i=0;i<6;i++){
  const p=hero(),g=new Dungeon([p],false,2,()=>0)
  g.incident=i;clear(g);p.x=1699;p.hp=160;g.step(new Map())
  assert.equal(g.event,i);assert.equal(g.room,2)
  if(i===2)assert.equal(g.mobs.length,4)
  clear(g)
  if(i===0)assert.equal(p.hp,250)
  if(i===1)assert.equal(p.star,100)
  if(i===3)assert.equal(p.ward,65)
  assert.equal(p.swift,i===4);assert.equal(g.award,i===2?18:i===5?12:0)
 }
 assert.equal(new Set(locals.flat()).size,breeds.length)
})
test('流派自动穿戴、换装停用、方案还原及缺件保护',()=>{
 const b=createBag('blade')
 for(let i=0;i<3;i++){change(b,'blade','build',0,i);assert.equal(totals(b).focus,i)}
 change(b,'blade','store',0,1)
 change(b,'blade','remove',b.worn[2]);assert.equal(totals(b).focus,undefined)
 change(b,'blade','load',0,1);assert.equal(totals(b).focus,2)
 assert.throws(()=>change(b,'blade','build',0,3))
 b.items=b.items.filter(x=>x.slot!==1)
 const before=b.worn.slice()
 assert.throws(()=>change(b,'blade','build',0,0))
 assert.deepEqual(b.worn,before)
})
test('六个基础职业和十二转职各有三个战斗内触发效果',()=>{
 for(const key of [...Object.keys(jobs),...Object.keys(routes)]){
  assert.equal(builds[key].length,3)
  for(const [i,[name,trigger,effect]] of builds[key].entries()){
   const p={...hero(),job:routes[key]?.job||key,route:routes[key]?key:null}
   const bag=createBag(p.job);change(bag,p.job,'build',0,i);syncGear(p,bag)
   const g=new Dungeon([p],false,2,()=>0),m=g.mobs[0]
   assert.ok(when[trigger]||skills[trigger]);assert.ok(effects[effect])
   m.hp=5000;m.face=p.face;m.ice=22;m.seals={a:3};p.hits=4;p.ward=8;p.hp-=45
   const s=skills[trigger]||({pet:{power:12,poise:7,assist:true,pet:true},pop:skills.execute,ice:skills.frost,mark:skills.fang,vent:skills.laser,burn:skills.flare,melt:skills.flare})[trigger]||skills.slash
   strike(g,p,m,s);strike(g,p,m,s)
   assert.equal(g.events.filter(e=>e.type===name).length,1,key+name)
  }
 }
})
