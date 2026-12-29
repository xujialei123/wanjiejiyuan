import test from 'node:test'
import assert from 'node:assert/strict'
import {prediction} from '../client/animation/prediction.js'
import {spawn} from '../core/character.js'
function player(){
 const p={job:'blade',online:true}
 spawn(p,0)
 return p
}
test('local control starts before the network response and leaves snapshot intact',()=>{
 const local=prediction(),p=player(),copy=structuredClone(p)
 local.receive(p,1,100)
 local.input(['d','j'],110)
 const shown=local.paint(p,129)
 assert.ok(shown.x>p.x&&shown.cast)
 assert.equal(shown.damage,p.damage)
 assert.equal(shown.mp,p.mp)
 assert.deepEqual(p,copy)
})
test('late pre-input frames cannot erase a short move during a network stall',()=>{
 const local=prediction(),p=player()
 local.receive(p,1,100)
 local.input(['d'],104)
 local.receive(p,3,140)
 local.receive(p,5,171)
 local.input([],209)
 const xs=[]
 for(let now=220;now<506;now+=16)xs.push(local.paint(p,now).x)
 assert.ok(xs[0]>p.x)
 assert.equal(xs.at(-1),Math.max(...xs))
})
test('queued tap survives release within one tick and stops on authoritative hit',()=>{
 const local=prediction(),p=player()
 local.receive(p,1,100)
 local.input(['shift'],103);local.input([],105)
 assert.ok(local.paint(p,122).dash>0)
 const hit={...p,stun:4,ack:2,ackTick:2}
 local.receive(hit,4,185)
 assert.equal(local.paint(hit,188),hit)
})
test('acknowledged movement stops after release and stale snapshots are not extrapolated',()=>{
 const local=prediction(),p=player()
 local.receive(p,0,100)
 local.input(['d'],105)
 const walk={...p,ack:1,ackTick:5,x:335}
 local.receive(walk,6,245)
 assert.ok(local.paint(walk,250).x>walk.x)
 local.input([],252)
 const idle={...p,ack:2,ackTick:13,x:376}
 local.receive(idle,14,390)
 assert.equal(local.paint(idle,393).x,376)
 local.input(['d'],420)
 const latest=local.paint(idle,487)
 assert.ok(latest.x>idle.x)
 assert.equal(local.paint(idle,700).x,latest.x)
 assert.equal(local.paint(idle,850).x,latest.x)
})
