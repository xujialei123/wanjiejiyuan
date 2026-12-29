import test from 'node:test'
import assert from 'node:assert/strict'
import {routes,skills,barSkills} from '../config/game.js'
import {specialties} from '../config/specialties.js'
import {Dungeon} from '../core/dungeon.js'
import {intercept,brace} from '../core/guard.js'
import {animate} from '../client/animation/rig.js'
import {clips} from '../client/animation/clips.js'
import {createBag,generate,change,syncGear} from '../server/armory.js'
for(const [route,path] of Object.entries(routes)){
 test(route+' C action and three alternative imprints all land with independent cooldowns',()=>{
  const keys=new Set()
  for(const set of [-1,0,1,2]){
   const p={id:'a',online:true,job:path.job,route}
   const bag=createBag(p.job)
   if(set>=0){
    assert.throws(()=>change(bag,p.job,'outfit',0,set))
    for(let i=0;i<4;i++)bag.items.push(generate(bag,p.job,'common',()=>.5,{set,slot:i,tier:4}))
    change(bag,p.job,'build',0,set);syncGear(p,bag)
    assert.equal(barSkills(p)[4],path.second)
    change(bag,p.job,'outfit',0,set);syncGear(p,bag)
   }
   const id=barSkills(p)[4],s=skills[id]
   assert.equal(id,set<0?path.second:specialties[route][set])
   assert.equal(clips[s.clip].at(-1)[0],s.end)
   keys.add(id)
   const g=new Dungeon([p],true),cache={}
   g.mobs[0].x=433
   g.step(new Map([['a',['c']]]))
   assert.equal(p.cast.id,id);assert.ok(p.mp<60&&p.cd[4]>0&&!p.cd[3])
   for(let i=0;i<=s.end+28;i++){
    const r=animate(p,i,cache)
    assert.ok([...r.neck,...r.tip,...r.arm.flat()].every(Number.isFinite))
    g.step(new Map())
   }
   assert.ok(p.damage>0,id)
   assert.equal(g.events.filter(e=>e.type===id).length,s.frames.length)
   if(set>=0)assert.equal(g.events.filter(e=>e.type==='化形 · '+s.styleName).length,1,id)
   assert.ok(!p.cast&&p.cd[4]>0)
  }
  assert.equal(keys.size,4)
 })
}
test('base class cannot fire a C skill, and validates cost after a promotion',()=>{
 const p={id:'a',job:'mage',online:true},g=new Dungeon([p],true)
 for(const route of [null,'ruin']){
  p.route=route;p.mp=0
  g.step(new Map([['a',['c']]]))
  assert.equal(p.cast,null);assert.equal(p.cd[4],0)
 }
})
test('practice shield intercept, bonus, J follow-up and cooldown',()=>{
 const p={id:'p',job:'saint',route:'guard',online:true},g=new Dungeon([p],true)
 g.spar=true;g.lastParry=0;g.parries=0;g.mobs.length=1;p.star=0
 const step=(...k)=>g.step(new Map([[p.id,k]]))
 for(let i=0;i<500&&g.mobs[0].warn?.t!==5;i++)step()
 assert.equal(g.mobs[0].warn.t,5)
 p.mp=30;step('f');for(let i=0;i<4;i++)step()
 assert.equal(g.parries,1);assert.equal(p.star,25);assert.equal(p.ward,30)
 assert.ok(p.mp>=45);assert.ok(!brace(p))
 step('j');assert.equal(p.cast.reversal,true)
 assert.equal(p.reversal,0);assert.equal(p.riposte,0)
})
test('guard direction, late block, rear hit, perfect window, held key and single use',()=>{
 const p={id:'p',job:'mage',online:true},g=new Dungeon([p],true)
 const hit=(dx,dz=0)=>intercept(g,p,{x:p.x+dx,z:p.z+dz},40)
 const hold=()=>g.step(new Map([[p.id,['f']]]))
 hold();assert.equal(hit(-5),40)
 for(let i=0;i<8;i++)hold()
 assert.equal(hit(10),12);assert.equal(hit(10),40)
 for(let i=0;i<90;i++)hold()
 assert.equal(p.brace,0)
 p.ax=0;p.az=1;p.zone=0
 assert.ok(brace(p));assert.equal(hit(50,1),40);assert.equal(hit(0,20),0)
 assert.equal(hit(0,20),40)
})
