import test from 'node:test'
import assert from 'node:assert/strict'
import {Dungeon} from '../core/dungeon.js'
import {skills,routes} from '../config/game.js'
import {control} from '../core/character.js'
import {profiles} from '../server/progress.js'
import {tween} from '../client/animation/playback.js'
function practice(route){
 const p={job:routes[route]?.job||'blade',route,id:'u',online:true}
 const g=new Dungeon([p],true)
 const run=(n,...keys)=>{for(let i=0;i<n;i++)g.step(new Map([['u',keys]]))}
 return {g,p,run}
}
test('heavy charge holds strike then doubles damage',()=>{
 const {p,run}=practice('heavy')
 run(56,'x');assert.equal(p.cast.charge,45);assert.equal(p.damage,0)
 run(5);assert.equal(p.damage,skills.crush.power*2)
})
test('twin combo lands five hits and dodging restores resource',()=>{
 const {p,run}=practice('twin')
 run(31,'x');assert.equal(p.hits,5)
 const mp=p.mp;run(1,'shift');assert.equal(p.mp,mp+8);assert.ok(p.dash)
})
test('storm consumes its ice mark and refunds resonance',()=>{
 const {p,g,run}=practice('ruin')
 run(25,'x');assert.ok(g.mobs[0].ice)
 run(15);assert.equal(g.mobs[0].ice,0);assert.ok(p.mp>65)
})
test('vortex pulls before delayed star, practice never pays out',()=>{
 const {p,g,run}=practice('orbit')
 run(14,'x');assert.ok(g.mobs[1].x<590)
 const early=p.damage;run(45);assert.ok(p.damage>early*4)
 run(400,'j','k','l','x');assert.ok(!g.result&&!p.reward)
})
test('jump cancel costs five and needs confirmed rise',()=>{
 const {p,g,run}=practice(null);g.mobs[0].x=419
 run(10,'k');assert.ok(p.cast.hit)
 run(3);const mp=p.mp;control(p,[' ']);assert.equal(p.mp,mp-5);assert.ok(p.vy>0);assert.equal(p.cast,null)
})
test('snapshot interpolation preserves hitstop and rejects identity changes',()=>{
 const a={id:'a',x:10,cast:{id:'rise',t:10}},b={...a,x:30}
 assert.equal(tween(a,b,.5).x,20);assert.equal(tween(a,b,.5).cast.t,10)
 assert.equal(tween(a,{...b,id:'b'},0).x,30)
})
test('profile only restores committed items for matching class',()=>{
 const db=profiles(),first=db.open(null,'blade')
 db.save(first.key,{job:'blade',route:'heavy',cleared:true,gear:{atk:7},reward:{atk:900}})
 const next=db.open(first.key,'blade')
 assert.equal(next.data.route,'heavy');assert.equal(next.data.gear.atk,7);assert.equal(next.data.reward,undefined)
 assert.equal(db.open(first.key,'mage').data.cleared,false)
})
