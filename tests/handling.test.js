import test from 'node:test'
import assert from 'node:assert/strict'
import {jobs,routes,skills} from '../config/game.js'
import {Dungeon} from '../core/dungeon.js'
import {enemy,think} from '../core/monster.js'
import {spawn,control,interrupt} from '../core/character.js'
import {playSkill,strike} from '../core/skill.js'
import {approach,behind} from '../core/approach.js'
import {spring} from '../client/animation/kinetics.js'
import {animate} from '../client/animation/rig.js'
import {prediction} from '../client/animation/prediction.js'

function setup(route,d=20,offset=0){
 const p={job:routes[route].job,route,id:'u',online:true}
 const g=new Dungeon([p],true),m=enemy(['gate',p.x+d,p.z+offset],0,1)
 g.mobs=[m];m.hp=m.max=1e5;m.poise=1e5;m.cd=5000
 const run=(n,...keys)=>{for(let i=0;i<n;i++)g.step(new Map([['u',keys]]))}
 return {g,p,m,run}
}
test('close-range dance, crush and pursuit stay in front through a held forward input',()=>{
 for(const route of ['twin','heavy','nightblade'])for(const d of [0,5,21,30,51,80,112,162]){
  const {p,run,m}=setup(route,d)
  const s=skills[routes[route].skill]
  run(route==='heavy'?70:route==='twin'?30:26,'x','d')
  assert.equal(p.hits,s.frames.length,route+' at '+d)
  assert.ok(p.x<=m.x)
  assert.ok(p.x>=325)
 }
})
test('unoccupied lunges cover full distance without locking on to the wrong lane, airborne or defeated enemies',()=>{
 for(const type of ['dead','lane','air','behind']){
  const {p,g,m,run}=setup('twin')
  if(type==='dead')m.hp=0
  if(type==='lane')m.z=95
  if(type==='air')m.h=300
  if(type==='behind')m.x=p.x-45
  const x=p.x
  run(6,'x')
  assert.ok(Math.abs(p.x-x-skills.dance.advance)<.001)
  assert.ok(!p.hits)
 }
})
test('a forward lunge preserves lateral and backward steering, dodge cancel, and threat direction',()=>{
 const {p,run}=setup('twin',25)
 run(7,'x','s')
 assert.ok(p.z>0&&p.x===325&&p.cast.hit)
 run(2,'a');assert.ok(p.x<325)
 run(1,'shift');assert.ok(p.dash)
})
test('nightblade turns only when the dash actually crossed a living target',()=>{
 for(const d of [48,70,97,100,170]){
  const {p,run,m,g}=setup('nightblade',d)
  run(19,'k')
  const flipped=d<115
  assert.equal(p.face,flipped?-1:1)
  assert.equal(!!p.backHits,flipped)
  assert.equal(p.hits,2)
  assert.equal(g.events.filter(e=>e.type==='背袭').length,Number(flipped))
  assert.equal(p.damage,Math.round(27*(flipped?1.4:1))*2)
  assert.equal(behind(p,m),flipped)
 }
 const {p,g,run,m}=setup('nightblade',40)
 m.x=1794;p.x=1770
 run(6,'k')
 assert.equal(p.face,1)
 assert.equal(g.events.filter(e=>e.type==='背袭').length,0)
})
test('field facing uses the real approach axis, rejects a rear ally in another pocket',()=>{
 const {p,m}=setup('nightblade',0)
 Object.assign(p,{zone:0,pocket:1,ax:0,az:1,z:200,x:400})
 Object.assign(m,{zone:0,pocket:1,facingX:0,facingZ:1,z:241,x:400})
 assert.equal(behind(p,m),true)
 assert.equal(approach({mobs:[m]},p,skills.ambit),0)
 m.pocket=2
 assert.equal(approach({mobs:[m]},p,skills.ambit),skills.ambit.advance)
 m.z=159
 assert.equal(behind(p,m),false)
})
test('when a vortex is interrupted before its first pulse it refunds half its actual cost once',()=>{
 for(const tick of [3,11,12,22])for(const discount of [true,false]){
  const {p,m,g,run}=setup('orbit',123)
  if(discount)p.gear={sets:[0,4,0]}
  run(tick,'x')
  const mp=p.mp,cd=p.cd[3],refund=tick<12?(discount?13:16):0
  m.warn={t:1,x:p.x,z:p.z,rx:160,rz:95}
  think(g,m,[p])
  assert.equal(p.cast,null);assert.ok(p.stun)
  assert.equal(p.mp,mp+refund);assert.equal(p.cd[3],tick<12?Math.ceil(cd/2):cd)
  interrupt(g,p);assert.equal(p.mp,mp+refund)
  assert.equal(g.events.filter(e=>e.type==='返星').length,tick<12?1:0)
 }
})
test('charge holds in super armor; early interruption, cancel, and death cannot harvest resource',()=>{
 for(const tick of [4,11,26,54]){
  const {p,m,g,run}=setup('heavy',68)
  run(tick,'x')
  const before=p.mp
  m.warn={t:1,x:p.x,z:p.z,rx:160,rz:95}
  think(g,m,[p])
  assert.equal(p.mp,before)
  if(tick>6){assert.equal(p.cast.id,'crush');assert.equal(p.stun,0)}
  else assert.ok(!p.cast&&p.stun)
 }
})
test('a guard tapped during hitstop is buffered once and never triggers during stun or a lockout',()=>{
 for(const mode of ['held','tap','stun','cooldown']){
  const {p,run}=setup('guard',100)
  run(9,'j')
  assert.ok(p.stop&&p.cast.hit)
  if(mode==='cooldown')p.guardCD=20
  run(1,'f')
  if(mode==='stun')p.stun=9
  if(mode==='held')run(5,'f')
  else run(5)
  if(['held','tap'].includes(mode))assert.ok(p.brace&&!p.guardQueue&&!p.cast)
  else assert.ok(!p.brace&&!p.guardQueue)
 }
})
test('0 to 200ms round trips keep the same eight server ticks for a parry and cannot backdate a late tap',()=>{
 for(const delay of [0,3,6,9,12]){
  for(const early of [-2,-1,0,1,2,3,4,5,6,7,8,9,10]){
   const {g,m,p,run}=setup('guard',85)
   g.training=false
   const initial=p.hp
   m.warn={t:30,x:p.x,z:p.z,rx:160,rz:95}
   // Last known timer = downstream + decision time + upstream + margin.
   const react=29-early-delay
   const down=Math.floor(delay/2),up=delay-down
   run(down);run(react);run(up);run(1,'f');run(10)
   const perfect=early>=0&&early<=7
   assert.equal(p.parryCount,+perfect,'round trip '+delay+', lead '+early)
   assert.equal(g.events.filter(e=>e.type==='盾反').length,+perfect)
   assert.equal(g.events.filter(e=>e.type==='守势').length,+(early>=8))
   assert.equal(p.hp===initial,perfect)
   if(early<0)assert.equal(p.guardCD,0)
  }
 }
})
test('damage totals count companions and item procs once and cannot include overkill',()=>{
 const {p,m,g}=setup('flock')
 m.hp=90
 for(const s of [{power:40,poise:0},{power:30,poise:0,pet:true,assist:true},{power:60,poise:0,assist:true}])strike(g,p,m,s)
 assert.deepEqual([p.damage,p.petDamage,p.procDamage],[90,30,20])
 spawn(p,0)
 assert.deepEqual([p.damage,p.petDamage,p.procDamage],[0,0,0])
})
test('predicted close dash uses read-only contact geometry and never mutates the received monster',()=>{
 const {p,m}=setup('twin',15),before=structuredClone(m),v=prediction()
 v.receive(p,1,1000,[m]);v.input(['x','d'],1000)
 const q=v.paint(p,1100)
 assert.ok(q.cast);assert.equal(q.x,p.x)
 assert.deepEqual(m,before);assert.equal(p.damage,0)
})
test('follow-through remains stable at low frame rates and finite across direction changes',()=>{
 for(const fps of [15,30,60,90,120]){
  let node={v:0,x:0}
  for(let i=0;i<fps*3;i++)node=spring(node,4,60/fps,.19,.53)
  assert.ok(Math.abs(node.x-4)<.001)
  for(const job of Object.keys(jobs)){
   const cache={}
   for(let i=0;i<fps*4;i++){
    const t=i*60/fps,p={face:t<77?1:-1,job,hp:1,h:0,walk:t<118,travel:t*5,inTown:true}
    const r=animate(p,t,cache)
    assert.ok([r.gaze,r.flare,r.drag,r.toss].every(Number.isFinite))
    assert.ok(Math.abs(r.toss)<=10&&Math.abs(r.flare)<=4.2)
   }
  }
 }
})
