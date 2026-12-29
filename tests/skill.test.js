import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,control,stats} from '../core/character.js'
import {playSkill,inBox,strike} from '../core/skill.js'
import {skills} from '../config/game.js'
import {loot} from '../core/loot.js'
const p={job:'blade'},m={kind:'wing',x:430,z:0,h:0,hp:120,poise:50},g={emit(){},mobs:[m]}
test('front, lane, height, active frame and cooldown',()=>{
 spawn(p,0)
 for(const mod of [{x:100},{z:71},{h:102}])assert.equal(inBox(p,{...m,...mod},skills.slash),false)
 for(let i=0;i<9;i++)playSkill(g,p,['k'])
 assert.equal(m.hp,120)
 playSkill(g,p,['k']);assert.equal(m.hp,65);assert.ok(m.vy>0)
 for(let i=0;i<40;i++)if(control(p,['k']))playSkill(g,p,['k'])
 assert.equal(m.hp,65);assert.equal(p.mp,45)
})
test('ice consumed once by fire',()=>{
 const t={...m,hp:500}
 strike(g,p,t,skills.frost);assert.ok(t.ice)
 strike(g,p,t,skills.flare);assert.equal(t.ice,0);assert.ok(t.break)
})
test('pity, weights and gear recompute',()=>{
 const x={pity:0}
 for(let i=0;i<4;i++)assert.equal(loot(x,()=>0).id,'edge')
 const gear=loot(x,()=>0)
 assert.equal(gear.id,'crown');assert.equal(x.pity,0)
 assert.deepEqual(stats('blade',gear),{max:396,atk:1.12})
 assert.equal(stats('blade',null).max,360)
})
