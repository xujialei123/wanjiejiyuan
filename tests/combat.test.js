import test from 'node:test'
import assert from 'node:assert/strict'
import {Dungeon} from '../core/dungeon.js'
import {jobs,skills} from '../config/game.js'
function match(job,training=true){
 const p={job,online:true,id:1}
 const g=new Dungeon([p],training)
 function frame(...keys){g.step(new Map([[1,keys]]))}
 function run(n,...keys){for(let i=0;i<n;i++)frame(...keys)}
 return {g,p,frame,run}
}
for(const j of ['blade','mage']){
 test(j+' finisher consumes once and respects active frames',()=>{
  const {p,frame,run,g}=match(j)
  const s=skills[jobs[j].ultimate]
  frame('v');assert.equal(p.star,0)
  run(s.frames[0]-2)
  assert.equal(p.damage,0)
  frame();assert.ok(p.damage>0)
  run(109,'v')
  assert.equal(p.star,0);assert.equal(p.cast,null)
  assert.equal(g.events.filter(e=>e.type==='awaken').length,1)
  assert.ok(g.events.some(e=>e.fin))
  const live=match(j,false)
  live.frame('v');assert.equal(live.p.cast,null)
 })
 test(j+' perfect evasion awards one short counter window',()=>{
  const {p,frame,run,g}=match(j,false)
  const m=g.mobs[0]
  m.x=p.x+50;m.warn={x:p.x,z:0,rx:52,rz:54,t:3,total:30}
  frame('shift');run(2)
  assert.equal(p.hp,p.max);assert.equal(p.star,30);assert.ok(p.riposte)
  run(11);frame('j')
  assert.equal(p.cast.id,jobs[j].counter);assert.equal(p.face,-1)
  assert.equal(p.riposte,0);run(9);assert.ok(p.damage>0)
 })
}
test('early dodge is safe but cannot be cashed in as a counter',()=>{
 const {p,frame,run,g}=match('blade',false)
 g.mobs[0].warn={x:p.x,z:0,rx:250,rz:54,t:9,total:30}
 frame('shift');run(9)
 assert.equal(p.hp,p.max);assert.equal(p.riposte,0)
})
test('launcher to aerial tap cancels into a grounded impact with cost and cooldown',()=>{
 const {p,g,run,frame}=match('blade')
 g.mobs[0].x=433
 run(10,'k');frame(' ');run(3)
 assert.ok(p.vy>0)
 run(6,'j');assert.ok(p.cast.air&&p.cast.hit)
 run(3);const mp=p.mp;frame('l')
 assert.equal(p.cast.id,'plunge');assert.ok(p.mp<=mp-38&&p.cd[2]>0)
 run(8);assert.equal(p.h,0);assert.ok(p.cast.hit)
})
test('frost contact permits a paid early cancel, whiff does not',()=>{
 for(const hit of [true,false]){
  const {p,run,frame,g}=match('mage')
  if(!hit)p.face=-1
  run(15,'k');run(3);frame('l')
  assert.equal(p.cast.id,hit?'flare':'frost')
  if(hit){run(19);assert.ok(g.events.some(e=>e.type==='融爆'))}
 }
})
