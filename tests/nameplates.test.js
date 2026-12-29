import test from 'node:test'
import assert from 'node:assert/strict'
import {nameplate,headroom,arrange} from '../client/ui/nameplates.js'
import {animate} from '../client/animation/rig.js'
import {order} from '../config/identity.js'
import {actions} from '../tools/motion-audit.js'
import {skills} from '../config/game.js'
const hero=(job,x=590,z=0)=>({id:job,job,name:'星下风渡渡星河',hp:1,face:1,combo:0,h:0,x,z})
const mob=(kind,x,z)=>({kind,x,z,h:0,hp:1,max:1})
function check(tags,guards){
 const boxes=guards.slice()
 for(const l of tags){
  const b={left:l.x-l.half,right:l.x+l.half,top:l.y-l.above,bottom:l.y+l.below}
  assert.ok(Number.isFinite(l.y)&&Number.isFinite(l.x))
  assert.ok(Math.abs(l.x-l.a.x)<=132)
  for(const a of boxes)assert.ok(a.left>=b.right||a.right<=b.left||a.top>=b.bottom||a.bottom<=b.top,'plate touched hero or another plate '+l.title)
  boxes.push(b)
 }
}
test('a contact-range wing HP bar clears the player collar and stays nearby',()=>{
 const p=hero('blade'),g=headroom(p,animate(p,153,{}),true)
 const fly=mob('wing',623,2),tag=nameplate(fly,false)
 assert.ok(tag.y>=g.top&&tag.y<g.bottom)
 const plates=arrange([tag,nameplate(p,true)],[g],0,1280,200)
 check(plates,[g])
 assert.equal(plates[0].x,p.x)
 assert.ok(Math.abs(tag.x-fly.x)<80)
 assert.ok(tag.y-tag.above>200)
})
test('overhead casts, red names, elites and long ally names have separate rows',()=>{
 const group=order.slice(0,4).map((j,i)=>({...hero(j,552+36*i,6*i),red:i===2,name:i===0?'夜渡星河舟上听风雪落':'银叶'}))
 const guards=group.map((p,i)=>headroom(p,animate(p,121,{}),i===0))
 const tags=group.map((p,i)=>nameplate(p,i===0))
 tags.push(nameplate({...mob('shell',541,-14),warden:0,warn:{id:0}},false),nameplate({...mob('prism',699,-23),breed:1,elite:true},false))
 const before=JSON.stringify(group)
 const placed=arrange(tags,guards.slice(),0,1280,112)
 check(placed,guards)
 assert.equal(placed.length,6)
 assert.ok(placed[1].spell&&placed[1].above>40)
 assert.equal(before,JSON.stringify(group))
 assert.ok(Math.min(...placed.map(t=>t.y-t.above))>95)
})
test('the hero remains clear through changing depth, a jump, and both attack facings',()=>{
 let samples=0
 for(const [job,route,id] of actions()){
  const cache={},p={...hero(job),route}
  for(const t of skills[id].frames)for(const facing of [-1,1]){
   p.cast={id,t,charge:0,ultimate:!!skills[id].ultimate};p.face=facing
   p.h=32*Math.max(0,Math.sin(t*.12))
   const guard=headroom(p,animate(p,t+80,cache),true)
   const tags=[nameplate(p,true),nameplate(mob('wing',p.x+15*facing,27),false),nameplate(mob('shell',p.x+32*facing,37),false),nameplate(mob('prism',p.x-22*facing,-7),false)]
   check(arrange(tags,[guard],0,1280,254),[guard])
   samples++
  }
 }
 assert.equal(samples,450)
})
test('a flyer crossing the hero does not switch sides in a single frame',()=>{
 const p={...hero('blade'),name:'望舒'},g=headroom(p,animate(p,153,{}),true)
 let last
 for(let dx=-160;dx<=160;dx++){
  const foe=nameplate(mob('wing',p.x+dx,2),false)
  const tags=arrange([foe,nameplate(p,true)],[g],0,1280,200)
  check(tags,[g])
  if(last)assert.ok(Math.hypot(last.x-foe.x,last.y-foe.y)<5,'label popped at '+dx)
  last=foe
 }
})
test('far labels keep the original anchor and the upper world coordinate',()=>{
 const p=hero('soul',3030,4018),guard=headroom(p,animate(p,97,{}),true)
 const lone=nameplate(mob('prism',3377,4010),false)
 const where=[lone.x,lone.y]
 arrange([lone],[guard],2210,3850,4063)
 assert.deepEqual([lone.x,lone.y],where)
})
