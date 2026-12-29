import test from 'node:test'
import assert from 'node:assert/strict'
import {itinerary,chapters,current,canRing} from '../config/voyage.js'
import {accept,investigate,resolveStory} from '../server/voyage.js'
import {harvest,change,createBag} from '../server/armory.js'
import {value} from '../config/armory.js'
import {Dungeon} from '../core/dungeon.js'
import {crack} from '../core/rooms.js'
import {skills} from '../config/game.js'
import {animate} from '../client/animation/rig.js'
test('NPC travel stays continuous and each itinerary includes a work stop',()=>{
 for(let a=0;a<4;a++)for(let n=0;n<4;n++){
  let last=itinerary(n,0,a),worked=false
  for(let i=1;i<=1800;i++){
   const q=itinerary(n,i/30,a)
   assert.ok(Math.abs(q.x-last.x)<4)
   worked||=q.away
   last=q
  }
  assert.ok(worked)
 }
})
for(const end of [0,1])test('four chapters, one reward per chapter and ending '+end,()=>{
 const b={journal:{},dust:0}
 for(let i=0;i<4;i++){
  const q=chapters[i],j=b.journal
  assert.equal(q,current(j));assert.throws(()=>accept(b,i,'finish',end))
  accept(b,i,'begin');assert.throws(()=>accept(b,i,'begin'))
  assert.equal(investigate(j,2*i+1-q.well),false)
  assert.equal(investigate(j,2*i+q.well),true)
  assert.ok(canRing(j,q.map))
  const p={id:'a',online:true,job:'tech'},friend={id:'b',online:true,job:'mage'}
  const g=new Dungeon([p,friend],false,q.map,()=>.05)
  g.next(1);g.chime={hp:2,x:1020,z:49}
  p.x=800;p.z=50;p.face=1;p.ward=friend.ward=0
  g.result='won'
  resolveStory(j,g);assert.equal(j.voyage.phase,2)
  crack(g,p,skills.shot,g.chime);crack(g,p,skills.shot,g.chime);crack(g,p,skills.shot,g.chime)
  assert.equal(p.ward,40);assert.equal(friend.ward,40)
  g.result='lost';resolveStory(j,g);assert.equal(j.voyage.phase,2)
  g.result='won';resolveStory(j,g);assert.equal(j.voyage.phase,3)
  if(i===3)assert.throws(()=>accept(b,i,'finish',-1))
  accept(b,i,'finish',end);assert.throws(()=>accept(b,i,'finish',end))
 }
 assert.equal(b.dust,150);assert.equal(b.journal.voyage.ending,end);assert.equal(current(b.journal),undefined)
})
test('materials originate from the matching area and apply exactly one core bonus',()=>{
 const b=createBag('blade'),q=b.items[0],base=value(q)
 b.last={}
 for(const [i,key] of ['atk','poise','life','star'].entries()){
  assert.throws(()=>change(b,'blade','temper',q.uid,i))
  harvest(b,{kind:'prism',elite:true},i*2)
  harvest(b,{kind:'gate'},i*2+1)
  assert.equal(b.ore[i],3)
  change(b,'blade','temper',q.uid,i)
  assert.equal(b.ore[i],0)
  assert.deepEqual(value(q),{...base,[key]:base[key]+[5,9,36,3][i]})
 }
 assert.equal(harvest(b,{kind:'gate'},8),undefined)
 assert.deepEqual(b.ore,[0,0,0,0])
})
test('a change in facing turns through a front view and ends in profile',()=>{
 const p={job:'tech',hp:1,face:1,inTown:true},cache={}
 animate(p,0,cache);p.face=-1
 const a=animate(p,1,cache),b=animate(p,2,cache),c=animate(p,9,cache)
 // The camera now observes a single world rotation, without a mirrored canvas.
 assert.ok(a.yaw<Math.PI/2&&Math.abs(b.yaw-Math.PI/2)<.1&&c.yaw>Math.PI-1)
 assert.ok(a.yaw<b.yaw&&b.yaw<c.yaw)
 p.face=1
 const d=animate(p,10,cache),e=animate(p,11,cache),f=animate(p,20,cache)
 assert.ok(d.yaw>e.yaw&&e.yaw>f.yaw&&f.yaw<1)
})
