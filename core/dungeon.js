import {startReprise,pulse} from './reprise.js'
import {realmWave,erupt,resolveHazard} from './realm.js'
import {layout,enterRoom,finishRoom} from './rooms.js'
import {follow} from './companions.js'
import {practice,targets} from './practice.js'
import {stages} from '../config/game.js'
import {spawn,control} from './character.js'
import {playSkill,fly,strike} from './skill.js'
import {enemy,think} from './monster.js'
import {loot} from './loot.js'
export class Dungeon {
 constructor(players,training=false,map=0,random=Math.random,reprise=false){
  this.map=map;this.pattern=stages[map].waves;this.hazards=[];this.drops=[]
  this.training=training
  this.explore=!training&&map<8
  if(this.explore)layout(this,random)
  if(this.explore&&reprise){this.reprise=true;this.returns=0;this.crew=players.length}
  this.players=players
  players.forEach((p,i)=>{spawn(p,i);p.reward=null})
  this.units=[];this.defeated=[];this.tick=0;this.events=[];this.serial=0;this.next(0)
  if(training){this.mobs=targets();for(const p of players)p.star=100}
 }
 next(n,secret=false){
  this.wave=n;this.bolts=[];this.hazards=[]
  if(this.explore)enterRoom(this,n,secret)
  else this.mobs=this.pattern[n%this.pattern.length].map((e,i)=>enemy(e,i,this.players.length))
  if(this.map>=2)realmWave(this)
  for(const m of this.mobs)if(m.kind==='gate')m.crown=this.map===9?m.skin+2:this.map
  if(this.map===1)for(const m of this.mobs){
   m.forge=true
   if(m.kind==='gate'){m.hp=m.max=Math.round(m.max*1.29);m.blast=71}
  }
  if(this.reprise)startReprise(this)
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
  if(!king)this.hazards.length=0
  if(king&&live.length&&--king.blast<=0)erupt(this,king,live)
  this.hazards=this.hazards.filter(a=>resolveHazard(this,a,live))
  if(this.reprise)pulse(this,live.filter(p=>p.hp>0))
  for(const m of this.mobs){
   if(!m.hp&&!m.counted){m.counted=true;this.defeated.push(m.kind);this.drops.push(m)}
   think(this,m,live.filter(p=>p.hp>0))
  }
  if(this.players.every(p=>p.hp<=0))this.result='lost'
  else if(this.mobs.every(m=>m.hp<=0)){
   if(this.explore&&this.wave<2){finishRoom(this,live);return}
   if(!this.wait)this.wait=66
   if(!--this.wait){
    if(this.map===9){
     if(this.wave%3===2)for(const p of live)p.hp=Math.min(p.max,p.hp+Math.round(.25*p.max))
     this.next(this.wave+1)
    }else if(this.map===8&&!this.proved)this.result='lost'
    else if(this.wave+1<this.pattern.length)this.next(this.wave+1)
    else {
     this.result='won'
     for(const p of this.players)p.reward=loot(p)
    }
   }
  }
 }
 snapshot(){
  return {reprise:this.reprise,runes:this.runes,returns:this.returns,spar:this.spar,parries:this.parries,chime:this.chime,room:this.room,since:this.since,event:this.event,secret:this.secret,exit:this.exit,crystal:this.crystal,open:this.open,proved:this.proved,theme:this.theme,map:this.map,hazards:this.hazards,training:this.training,tick:this.tick,wave:this.wave,units:this.units,mobs:this.mobs,bolts:this.bolts,events:this.events.splice(0)}
 }
}
