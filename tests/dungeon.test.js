import test from 'node:test'
import assert from 'node:assert/strict'
import {Dungeon} from '../core/dungeon.js'
import {think} from '../core/monster.js'
function party(n){return Array.from({length:n},(_,i)=>({id:i,job:i%2?'blade':'mage',online:true,pity:0}))}
test('locked telegraph misses a dodging player and hits a stationary player',()=>{
 const g=new Dungeon(party(2),false,0,()=>0),m=g.mobs[0]
 m.x=360;m.cd=0;think(g,m,g.players)
 assert.ok(m.warn)
 g.players[0].safe=99
 g.players[1].z=0
 for(let i=0;i<32;i++)think(g,m,g.players)
 assert.equal(g.players[0].hp,g.players[0].max)
 assert.ok(g.players[1].hp<g.players[1].max)
})
test('inactive player can lose, with no reward',()=>{
 const g=new Dungeon(party(1))
 for(let i=0;i<3600&&!g.result;i++)g.step(new Map())
 assert.equal(g.result,'lost')
 assert.equal(g.players[0].reward,null)
})
for(const n of [1,2,3,4])test(n+' players complete three rooms via inputs',()=>{
 const g=new Dungeon(party(n)),keys=new Map()
 let phase=false
 const start=performance.now()
 while(!g.result&&g.tick<6500){
  for(const p of g.players){
   const m=g.mobs.filter(m=>m.hp).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
   if(!m){keys.set(p.id,['d']);continue}
   phase||=m.phase===2
   const x=m.x-p.x,z=m.z-p.z,move=[]
   if(Math.abs(x)>(p.job==='blade'?97:260)||x*p.face<0)move.push(x>0?'d':'a')
   if(Math.abs(z)>21)move.push(z>0?'s':'w')
   if(m.warn?.t===11)move.push(' ')
   keys.set(p.id,[...move,'k','l','j'])
  }
  g.step(keys)
  if(g.tick%2===0)JSON.stringify({...g.snapshot(),players:g.players})
 }
 console.log(n,'players',g.tick,'ticks',Math.round(performance.now()-start),'ms')
 assert.equal(g.result,'won');assert.ok(phase)
 const drop=g.players[0].reward;g.step(keys);assert.ok(drop);assert.equal(g.players[0].reward,drop)
})
