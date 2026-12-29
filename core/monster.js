import {monsterInfo} from '../config/expedition.js'
import {monsters,rules} from '../config/game.js'
import {decay,fall,limit} from './character.js'
export function enemy([kind,x,z],i,count){
 const d=monsters[kind],max=Math.round(d.hp*(1+(count-1)*.68))
 return {kind,x,z,h:0,vy:0,id:'e'+i,hp:max,max,poise:d.poise,stun:0,ice:0,break:0,phase:1,
  face:-1,cd:38,flash:0,warn:null,turn:0}
}
function warn(m,d,target){
 if(d.ai==='orb')return {x:target.x,z:target.z,rx:75,rz:54,t:d.wind,total:d.wind,slam:true}
 const fast=m.phase===2
 const slam=m.kind==='gate'&&m.turn++%2===1
 const reach=slam?260:d.reach, t=d.wind+(slam?15:0)-(fast?11:0)
 const depth=slam?105:d.depth
 return {x:m.x+(slam?0:m.face*reach/2),z:m.z,rx:slam?reach:reach/2+20,rz:depth,t,total:t,slam}
}
export function think(g,m,targets){
 if(!targets.length||m.hp<=0)return
 const d=monsterInfo(m,monsters),boss=m.kind==='gate'
 m.jog=false
 fall(m)
 if(m.break===1)m.poise=d.poise+(m.elite?24:0)
 decay(m,['break','flash','cd','stun','ice','recoil'])
 if(boss&&m.phase===1&&m.hp<=m.max/2){
  m.phase=2;m.cd=36;m.warn=null;g.emit('界门崩裂',m)
 }
 if(m.break||m.h||m.stun||(!boss&&m.ice))return
 if(m.mend&&!--m.mend){
  m.mend=165
  const ally=g.mobs.filter(q=>q.hp&&q.hp<q.max&&q!==m).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
  if(ally){ally.hp=Math.min(ally.max,ally.hp+36);g.emit('aid',ally,36)}
 }
 const w=m.warn
 if(w){
  if(--w.t<=0){
   if(d.ai==='rush')m.x=limit(m.x+m.face*d.reach*.8,45,rules.width-45)
   if(d.ai==='archer')g.emit('link',m,0,null,{tx:w.x+m.face*w.rx,ty:w.z,kind:'trap'})
   m.recoil=11;g.emit('swing',{...w,face:m.face})
   for(const p of targets){
    // Check where the evasion started: crossing out of the hitbox is valid.
    if(p.safe&&p.dodge>=47&&p.dash&&!p.riposte&&p.h<=83&&Math.abs(p.evadeX-w.x)<=w.rx&&Math.abs(p.evadeZ-w.z)<=w.rz){
     p.riposte=55;p.mark=m.x;p.star=Math.min(100,p.star+30);p.mp=Math.min(100,p.mp+15)
     g.emit('perfect',p,0,p.id)
    }
    if(p.safe||p.h>83||Math.abs(p.x-w.x)>w.rx||Math.abs(p.z-w.z)>w.rz)continue
    if(p.block){
     p.riposte=55;p.mark=m.x;p.star=Math.min(100,p.star+20)
     g.emit('格挡',p,0,p.id);continue
    }
    let damage=Math.ceil((d.damage+(m.phase===2?10:0))*(p.gear?.sets?.[2]>=4?.82:1))
    const absorbed=Math.min(p.ward||0,damage)
    p.ward-=absorbed;damage-=absorbed
    if(!damage){g.emit('护盾',p,0,p.id);continue}
    const armored=p.cast?.id==='crush'&&p.cast.t>=7&&p.cast.t<=18
    if(armored){const reduced=Math.ceil(damage*.45);p.hp=Math.max(0,p.hp-reduced);p.flash=6;g.emit('hurt',p,reduced,p.id);continue}
    p.hp=Math.max(0,p.hp-damage);p.cast=null;p.stun=d.ai==='bind'?23:12;p.safe=28;p.flash=9
    p.knock=(Math.sign(p.x-m.x)||m.face)*8.5
    g.emit('hurt',p,damage,p.id)
   }
   m.cd=m.phase===2||d.ai==='duelist'?26:46;m.warn=null
  }
  return
 }
 const dist=p=>Math.abs(p.x-m.x)+2*Math.abs(p.z-m.z)
 const target=targets.reduce((a,b)=>dist(a)<dist(b)?a:b)
 const dx=target.x-m.x,dz=target.z-m.z
 m.face=dx<0?-1:1
 if(d.ai==='archer'&&Math.abs(dx)<133&&m.cd>0)m.x=limit(m.x-m.face*1.6,45,rules.width-45)
 if(Math.abs(dx)>d.reach*.76){m.jog=true;m.x+=m.face*d.speed*(m.phase===2?1.38:1)}
 if(Math.abs(dz)>8)m.z+=Math.sign(dz)*d.speed*.7
 if(!m.cd&&Math.abs(dx)<d.reach&&Math.abs(dz)<d.depth)m.warn=warn(m,d,target)
}
