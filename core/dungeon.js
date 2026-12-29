import {follow} from './companions.js'
import {practice,targets} from './practice.js'
import {stages} from '../config/game.js'
import {spawn,control} from './character.js'
import {playSkill,fly,strike} from './skill.js'
import {enemy,think} from './monster.js'
import {loot} from './loot.js'
export class Dungeon {
 constructor(players,training=false,map=0){
  this.map=map;this.pattern=stages[map].waves;this.hazards=[];this.drops=[]
  this.training=training
  this.players=players
  players.forEach((p,i)=>{spawn(p,i);p.reward=null})
  this.units=[];this.defeated=[];this.tick=0;this.events=[];this.serial=0;this.next(0)
  if(training){this.mobs=targets();for(const p of players)p.star=100}
 }
 next(n){
  this.wave=n;this.bolts=[]
  this.mobs=this.pattern[n].map((e,i)=>enemy(e,i,this.players.length))
  if(this.map===1)for(const m of this.mobs){
   m.forge=true
   if(m.kind==='gate'){m.hp=m.max=Math.round(m.max*1.29);m.blast=71}
  }
 }
 emit(type,m,value,by,extra){
  this.events.push({n:++this.serial,type,x:m.x,z:m.z,h:m.h||0,face:m.face,value,by,...extra})
 }
 step(inputs){
  if(this.result)return
  this.tick++
  for(const p of this.players)if(!p.hp)p.down++
  const live=this.players.filter(p=>p.hp>0&&p.online)
  for(const p of live){
   const keys=inputs.get(p.id)||[]
   if(control(p,keys))playSkill(this,p,keys)
  }
  fly(this);follow(this,strike)
  for(const m of this.mobs)if(m.ember&&!--m.ember&&m.hp){
   const p=this.players.find(q=>q.id===m.igniter)
   if(p)strike(this,p,m,{assist:true,power:21,poise:6,burst:true})
  }
  if(this.training)return practice(this)
  const king=this.mobs.find(m=>m.blast&&m.hp)
  if(king&&live.length&&--king.blast<=0){
   const z=live[this.tick%live.length].z
   this.hazards.push({z,ttl:57})
   if(king.phase===2)this.hazards.push({z:z<0?73:-73,ttl:78})
   king.blast=king.phase===2?123:175
  }
  this.hazards=this.hazards.filter(a=>{
   if(--a.ttl>0)return true
   this.emit('lava',{x:0,z:a.z,face:1},0)
   for(const p of live)if(p.h<73&&!p.safe&&!p.block&&Math.abs(p.z-a.z)<38){
    const n=Math.max(0,32-p.ward);p.ward=Math.max(0,p.ward-32)
    if(n){p.hp=Math.max(0,p.hp-n);p.flash=10;this.emit('hurt',p,n,p.id)}
   }
   return false
  })
  for(const m of this.mobs){
   if(!m.hp&&!m.counted){m.counted=true;this.defeated.push(m.kind);this.drops.push(m)}
   think(this,m,live.filter(p=>p.hp>0))
  }
  if(this.players.every(p=>p.hp<=0))this.result='lost'
  else if(this.mobs.every(m=>m.hp<=0)){
   if(!this.wait)this.wait=66
   if(!--this.wait){
    if(this.wave+1<this.pattern.length)this.next(this.wave+1)
    else {
     this.result='won'
     for(const p of this.players)p.reward=loot(p)
    }
   }
  }
 }
 snapshot(){
  return {map:this.map,hazards:this.hazards,training:this.training,tick:this.tick,wave:this.wave,units:this.units,mobs:this.mobs,bolts:this.bolts,events:this.events.splice(0)}
 }
}
