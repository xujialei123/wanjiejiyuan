import {practice,targets} from './practice.js'
import {waves} from '../config/game.js'
import {spawn,control} from './character.js'
import {playSkill,fly} from './skill.js'
import {enemy,think} from './monster.js'
import {loot} from './loot.js'
export class Dungeon {
 constructor(players,training=false){
  this.training=training
  this.players=players
  players.forEach((p,i)=>{spawn(p,i);p.reward=null})
  this.tick=0;this.events=[];this.serial=0;this.next(0)
  if(training){this.mobs=targets();for(const p of players)p.star=100}
 }
 next(n){
  this.wave=n;this.bolts=[]
  this.mobs=waves[n].map((e,i)=>enemy(e,i,this.players.length))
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
  fly(this)
  if(this.training)return practice(this)
  for(const m of this.mobs)think(this,m,live.filter(p=>p.hp>0))
  if(this.players.every(p=>p.hp<=0))this.result='lost'
  else if(this.mobs.every(m=>m.hp<=0)){
   if(!this.wait)this.wait=66
   if(!--this.wait){
    if(this.wave+1<waves.length)this.next(this.wave+1)
    else {
     this.result='won'
     for(const p of this.players)p.reward=loot(p)
    }
   }
  }
 }
 snapshot(){
  return {training:this.training,tick:this.tick,wave:this.wave,mobs:this.mobs,bolts:this.bolts,events:this.events.splice(0)}
 }
}
