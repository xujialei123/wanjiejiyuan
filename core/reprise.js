import {limit} from './character.js'
import {intercept} from './guard.js'
import {strike} from './skill.js'
import {rules} from '../config/game.js'

// The room seed, loot rolls and ordinary boss choreography are untouched.
// A separate clock follows one living enemy at a time. A broken or slain
// caster cannot finish a warning and no mark follows the player after lock.
export function startReprise(g){
 g.runes=[];g.beat=0
 g.nextPulse=g.tick+(g.wave===2?47:31)
 for(const m of g.mobs){
  const boss=m.kind==='gate'
  const factor=boss?2.82+.35*g.map:(m.elite?2.68:2.18)+.132*g.map
  m.hp=m.max=Math.round(m.max*factor)
  // Keep a party's first salvo from cancelling every warning. The extra
  // poise belongs to this encounter only and comes back after a break.
  const resistance=(boss?1.39:m.elite?1.3:1.14)+.058*g.map
  m.poise=m.maxPoise=Math.round(m.poise*resistance*(1+(g.crew-1)*.42))
 }
}
function pattern(g,m,p){
 const {x,z}=p,dir=m.x<x?-1:1
 const side=g.beat%2?-1:1
 const wind=limit(z,-65,65),lane=wind>0?-53:53
 const add=(dx,dz,rx,rz,ttl)=>{
  // Clipping at the stage edge must not move a second hit into a safe gap.
  const X=x+dx,Z=z+dz
  if(X+rx<45||X-rx>rules.width-45||Z+rz< -rules.depth||Z-rz>rules.depth)return
  g.runes.push({x:X,z:Z,rx,rz,dir,ttl,total:ttl,source:m.id})
 }
 switch(g.map){
  case 0:add(0,0,101,59,60);add(0,0,127,67,99);break
  case 1:add(-184,0,108,195,56);add(184,0,108,195,56);add(0,0,98,195,95);break
  case 2:add(0,wind-z,449,34,55);add(0,lane-z,449,37,92);break
  case 3:for(let i=0;i<3;i++)add(i*p.face*142,0,87,62,49+22*i);break
  case 4:add(0,0,98,68,58);add(-181,0,100,102,91);add(181,0,100,102,91);break
  case 5:add(-129*side,0,127,112,50);add(129*side,0,127,112,73);add(0,0,103,74,101);break
  case 6:add(0,0,98,195,48);add(0,0,398,49,86);break
  case 7:add(0,0,70,195,51);add(0,0,387,34,51);add(0,0,162,85,93);break
 }
}
function answer(g,p,m,a){
 const inside=(x,z)=>Math.abs(x-a.x)<=a.rx&&Math.abs(z-a.z)<=a.rz
 if(!p.hp||p.h>83)return
 if(p.safe){
  if(p.dodge>=47&&p.dash&&!p.riposte&&inside(p.evadeX,p.evadeZ)){
   p.evades++;p.riposte=55;p.mark=m.x
   p.star=Math.min(100,p.star+30);p.mp=Math.min(100,p.mp+15)
   g.emit('perfect',p,0,p.id)
  }
  return
 }
 if(!inside(p.x,p.z)||p.block)return
 // The chevrons show a locked bearing. The caster can move behind a
 // fighter during the tell, so use the promised direction at impact.
 let damage=intercept(g,p,{x:p.x+a.dir,z:p.z},Math.ceil((26+3*g.map)*(p.gear?.sets?.[2]>=4?.82:1)))
 if(!damage){
  p.mark=m.x;g.returns++
  g.emit('link',p,0,p.id,{tx:m.x,ty:m.z,kind:'return'})
  strike(g,p,m,{assist:true,power:108+g.map*9,poise:75,burst:true})
  return
 }
 const soak=Math.min(damage,p.ward)
 p.ward-=soak;damage-=soak
 p.safe=13
 if(!damage){g.emit('护盾',p,0,p.id);return}
 p.hp=Math.max(0,p.hp-damage);p.flash=10
 g.emit('hurt',p,damage,p.id)
}
export function pulse(g,live){
 if(g.tick>=g.nextPulse&&!g.open&&live.length){
  const alive=g.mobs.filter(m=>m.hp&&!m.break)
  const source=alive.find(m=>m.kind==='gate')||alive.find(m=>m.elite)||alive[0]
  if(source){
   pattern(g,source,live[g.beat%live.length])
   g.beat++;g.nextPulse=g.tick+(source.phase===2?151:191)-g.map*3
  }
 }
 // Simultaneous arms of a cross strike once, even through the centre.
 // Snapshot trim also keeps transfers small after a room has cleared.
 g.runes=g.runes.filter(a=>{
  const m=g.mobs.find(q=>q.id===a.source)
  if(!m?.hp||m.break)return false
  if(--a.ttl>0)return true
  g.emit('beacon',{...a,face:a.dir},0,null,{rx:a.rx,rz:a.rz})
  for(const p of live)if(m.hp)answer(g,p,m,a)
  return false
 })
}
