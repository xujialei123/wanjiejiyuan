import {brace} from './guard.js'
import {jobs,rules,routes,skills} from '../config/game.js'
import {slide} from '../config/atlas.js'
export const limit=(v,min,max)=>Math.min(max,Math.max(min,v))
export function stats(job,item){
 return {max:jobs[job].hp+(item?.life||0),atk:1+(item?.atk||0)/100}
}
export function spawn(p,i){
 const s=stats(p.job,p.gear)
 Object.assign(p,s,{x:325-i*58,z:(i%2)*37,h:0,vy:0,face:1,hp:s.max,mp:60,heat:0,fusion:0,block:0,ward:0,blessing:0,star:0,riposte:0,mark:null,cd:[0,0,0,0,0],hits:0,comboWindow:0,best:0,combo:0,
 brace:0,guardCD:0,reversal:0,resCD:0,swift:false,travel:0,land:0,down:0,buffer:null,prevKeys:[],knock:0,chain:0,cast:null,walk:false,stun:0,dash:0,dodge:0,safe:0,flash:0,stop:0,damage:0,petDamage:0,procDamage:0,evades:0,parryCount:0,backHits:0,guardQueue:0})
}
export function fall(p){
 if(p.h>0||p.vy>0){p.vy-=rules.gravity;p.h=Math.max(0,p.h+p.vy);if(!p.h)p.vy=0}
}
export function decay(p,keys){
 for(const k of keys)if(p[k]>0)p[k]--
}
export function interrupt(g,p){
 const cast=p.cast
 // Return half the *paid* cost on a forced interruption before the first
 // pulse. Once a star has been summoned, the cooldown stays committed.
 if(cast?.id==='vortex'&&cast.t<12&&cast.paid&&p.hp>0){
  const refund=Math.min(100-p.mp,Math.floor(cast.paid/2))
  p.mp+=refund;p.cd[3]=Math.ceil(p.cd[3]/2)
  g.emit('返星',p,refund,p.id)
 }
 p.cast=null;p.guardQueue=0
}
export function control(p,keys){
 decay(p,['brace','guardCD','reversal','safe','stun','flash','dodge','chain','land','resCD','riposte','fusion','block','blessing'])
 if(p.heat>0&&!p.cast)p.heat=Math.max(0,p.heat-1)
 if(p.comboWindow>0&&!--p.comboWindow)p.hits=0
 p.cd=p.cd.map(x=>Math.max(0,x-1))
 p.walk=false
 if(p.buffer&&--p.buffer.life<=0)p.buffer=null
 const parry=keys.includes('f')&&!p.prevKeys.includes('f')
 const tap=keys.find(k=>!p.prevKeys.includes(k)&&['v','k','l','x','c',' ','shift','j'].includes(k))
 p.prevKeys=keys
 if(tap&&(p.cast||p.stop||p.stun||p.dash))p.buffer={key:tap,life:tap==='v'||p.dash?13:9}
 if(p.guardQueue>0)p.guardQueue--
 if(p.stop){
  // A tap during hit-stop should survive until the first actionable frame.
  if(parry&&p.stop<=7&&p.cast?.hit&&!p.cast.ultimate&&!p.guardCD&&!p.stun)p.guardQueue=8
  p.stop--;return false
 }
 const airborne=p.h>0
 fall(p)
 if(airborne&&!p.h)p.land=7
 if(p.knock){
  if(p.zone!=null)slide(p,p.knock*(p.kx??1),p.knock*(p.kz||0));else p.x=limit(p.x+p.knock,p.edge||45,(p.extent||rules.width)-45);p.knock*=.71
  if(Math.abs(p.knock)<.25)p.knock=0
 }
 if(p.stun){p.brace=0;p.guardQueue=0;return false}
 if(parry||p.guardQueue){
  p.guardQueue=0
  if(brace(p)){
   // A touch stick and guard can arrive in the same input packet. Commit
   // that heading before locking the stance, without taking a free step.
   const x=Number(keys.includes('d'))-Number(keys.includes('a'))
   const z=Number(keys.includes('s'))-Number(keys.includes('w'))
   if(x)p.face=x
   if(p.zone!=null&&(x||z)){
    const d=Math.hypot(x,z);p.ax=x/d;p.az=z/d
   }
  }
 }
 if(p.brace){
  if(keys.includes('shift')&&!p.dodge)p.brace=0
  else return false
 }
 if(p.buffer&&!keys.includes(p.buffer.key))keys=[...keys,p.buffer.key]
 if(p.cast?.id==='rise'&&p.cast.hit&&p.cast.t>=10&&p.cast.t<=21&&keys.includes(' ')&&p.mp>=5&&!p.h){
  p.mp-=5;p.cast=null;p.buffer=null;p.vy=rules.jump*.82
 }
 const dx=Number(keys.includes('d'))-Number(keys.includes('a'))
 const dz=Number(keys.includes('s'))-Number(keys.includes('w'))
 if(!p.cast&&!p.dash){
  if(dx)p.face=dx
  if(p.zone!=null&&(dx||dz)){
   const n=Math.hypot(dx,dz)
   p.ax=dx/n;p.az=dz/n
  }
 }
 if(keys.includes('shift')&&!p.cast?.ultimate&&!p.dodge&&(!p.cast||p.cast.hit&&p.mp>=10)){
  if(p.cast){p.mp-=10;p.cast=null}
  if(p.route==='twin')p.mp=Math.min(100,p.mp+18)
  if(p.zone!=null&&(dx||dz)){
   const n=Math.hypot(dx,dz)
   p.ax=dx/n;p.az=dz/n;if(dx)p.face=dx
  }
  p.evadeX=p.x;p.evadeZ=p.z
  p.buffer=null;p.dash=rules.dash;p.safe=17;p.dodge=rules.dashCd
 }
 if(p.dash){if(p.zone!=null)slide(p,14*p.ax,14*p.az);else p.x=limit(p.x+14*p.face,p.edge||45,(p.extent||rules.width)-45);p.dash--;return false}
 if(keys.includes(' ')&&!p.h&&!p.vy&&!p.cast){p.vy=rules.jump;p.buffer=null}
 if(p.cast?.ultimate||p.cast?.id==='plunge')return true
 // Keep a held forward key from adding a second lunge through the target.
 // Lateral control, retreat and a confirmed dodge cancel remain available.
 const opening=!p.cast&&keys.includes('x')&&!p.cd[3]&&['twin','nightblade','heavy'].includes(p.route)
 const locked=p.cast?.advance!=null||opening&&p.mp>=Math.ceil(skills[routes[p.route].skill].cost*(p.gear?.sets?.[1]>=4?.8:1))
 const speed=rules.speed*(p.cast?0.33:1)/(dx&&dz?1.25:1)
 const x=p.x,z=p.z
 if(p.zone!=null){
  const v=rules.speed*(p.cast?.33:1)*1.24/(dx&&dz?Math.SQRT2:1)
  const drive=locked?Math.max(0,dx*p.ax+dz*p.az):0
  slide(p,(dx-drive*p.ax)*v,(dz-drive*p.az)*v)
 }else{
 p.x=limit(p.x+(locked&&dx===p.face?0:dx*speed),p.edge||45,(p.extent||rules.width)-45)
 p.z=limit(p.z+dz*speed*.67,-rules.depth,rules.depth)
 }
 const dist=Math.hypot(p.x-x,p.z-z)
 p.walk=dist>.01
 if(!p.h)p.travel+=dist
 return true
}
