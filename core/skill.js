import {jobs,barSkills,skills,rules} from '../config/game.js'
import {limit} from './character.js'
export function inBox(p,m,s){
 const dx=(m.x-p.x)*p.face
 return dx>=-23&&dx<=s.reach&&Math.abs(m.z-p.z)<=s.depth&&Math.abs(m.h-p.h)<(s.height||(m.kind==='gate'?178:101))
}
export function strike(g,p,m,s,scale=1){
 if(m.hp<=0)return
 const react=s.burn&&m.ice>0
 if(react){
  m.ice=0
  if(p.route==='ruin')p.mp=Math.min(100,p.mp+18)
 }
 if(p.route==='orbit'&&s.bolt)p.cd[3]=Math.max(0,p.cd[3]-32)
 p.hits=(p.hits||0)+1;p.comboWindow=80;p.best=Math.max(p.best||0,p.hits)
 const dmg=Math.round(s.power*scale*p.atk*(react?1.85:1)*(m.break?1.45:1)*(s===skills.slash?1+.13*p.combo:1))
 p.damage+=Math.min(m.hp,dmg)
 m.hp=Math.max(0,m.hp-dmg)
 const boss=m.kind==='gate'
 if(!m.break){
  m.poise=Math.max(0,m.poise-s.poise*(p.route==='heavy'?1.5:1))
  if(!m.poise){m.break=boss?130:57;m.warn=null;g.emit('破韧',m)}
 }
 m.flash=7
 if(!boss){
  if(s.pull){
   m.x=limit(m.x*.28+(p.x+p.face*s.pull)*.72,45,rules.width-45)
   m.z+=(p.z-m.z)*.74;m.warn=null
  }else m.x=limit(m.x+p.face*9,45,rules.width-45)
  if(s.lift){m.vy=s.lift;m.warn=null}
  if(s.freeze){m.ice=s.freeze;m.warn=null}
  m.stun=6
 }else if(s.freeze)m.ice=45
 if(p.cast&&!s.bolt)p.cast.hit=true
 if(!s.ultimate)p.star=Math.min(100,p.star+(react?23:s.counter?14:s.cost?10:12))
 if(!s.cost&&!s.ultimate)p.mp=Math.min(100,p.mp+14)
 const fin=s.ultimate&&p.cast?.t>=s.frames.at(-1)
 const weight=fin||s===skills.crush||s===skills.plunge||react?3:s===skills.stab||s.counter||s===skills.rise?2:1
 if(!s.bolt)p.stop=fin?8:s.ultimate||s===skills.dance?1:s===skills.crush||s===skills.plunge?6:s===skills.stab?5:3
 m.impact=p.face*weight
 g.emit(react?'融爆':'hit',m,dmg,p.id,{weight,dir:p.face,element:s.burn?'fire':s.freeze?'ice':p.job,fin:!!fin})
 if(!m.hp)g.emit('death',m)
}
export function playSkill(g,p,keys){
 const old=p.cast,job=jobs[p.job]
 if(p.buffer)keys=[p.buffer.key,...keys]
 const ultimate=keys.includes('v')&&p.star>=100
 const counter=keys.includes('j')&&p.riposte>0
 // Cancels are gated by confirmed contact and the next move's full cost.
 const cancel=old?.hit&&!old.ultimate&&(ultimate||
  (keys.includes('l')&&!p.cd[2]&&p.mp>=40&&
   (old.id==='frost'||old.id==='slash'&&old.air&&p.h>10))||
  (old.id==='slash'&&!old.air&&keys.includes('k')&&!p.cd[1]&&p.mp>=15))
 if(!old||cancel){
  const ids=barSkills(p)
  const i=ultimate||counter?-1:[3,2,1,0].find(i=>ids[i]&&keys.includes('jklx'[i])&&!p.cd[i]&&p.mp>=skills[ids[i]].cost)
  if(i===undefined)return
  if(i===0){p.combo=p.chain?(p.combo+1)%3:0;p.chain=53}
  const air=!!(p.h||p.vy)
  const id=ultimate?job.ultimate:counter?job.counter:
    i===2&&air&&p.job==='blade'?'plunge':!i&&p.job==='blade'&&p.combo===2&&!air?'stab':ids[i],s=skills[id]
  const speed=!i&&p.route==='twin'?1.5:1
  if(ultimate){p.star=0;p.safe=Math.max(p.safe,s.end);g.emit('awaken',p,0,p.id,{skill:id})}
  else if(counter){p.face=Math.sign(p.mark-p.x)||p.face;p.riposte=0;p.safe=Math.max(15,p.safe)}
  else p.cd[i]=Math.ceil(s.cd/speed)
  p.buffer=null;p.mp-=s.cost
  p.cast={id,t:0,hit:false,air,speed,charge:0,ultimate:!!s.ultimate}
 }
 const a=p.cast,s=skills[a.id]
 if(s.charge&&a.t===s.hold&&keys.includes('x')&&a.charge<s.charge){
  a.charge++;return
 }
 const prev=a.t
 a.t+=a.speed
 if(prev<s.frames[0]){
  const n=s.frames[0]
  const progress=t=>t*t*(3-2*t)
  const delta=progress(Math.min(1,a.t/n))-progress(prev/n)
  p.x=limit(p.x+p.face*s.advance*delta,45,rules.width-45)
 }
 if(a.id==='plunge'&&a.t<=9){
  p.vy=0;p.h*=Math.max(0,1-1/(10-a.t))
  if(a.t===9)p.land=8
 }
 const index=s.frames.findIndex(frame=>prev<frame&&frame<=a.t)
 if(index>=0){
  g.emit(a.id,p,index,p.id,{combo:p.combo,route:p.route,charge:a.charge})
  const segment=s===skills.storm&&index===1?{...s,freeze:65,burn:false}:s
  const factor=s.ultimate?(index===s.frames.length-1?s.finish:1):s.charge?1+a.charge/s.charge:s.pull&&index===2?6:1
  if(s.bolt)g.bolts.push({x:p.x,z:p.z,h:p.h,face:p.face,left:s.reach,owner:p.id})
  else for(const m of g.mobs){
   if(!inBox(p,m,s))continue
   if(s===skills.vortex&&index===2&&Math.abs(m.x-(p.x+p.face*s.pull))>126)continue
   strike(g,p,m,segment,factor)
  }
 }
 if(a.t>=s.end)p.cast=null
}
export function fly(g){
 const s=skills.spark
 g.bolts=g.bolts.filter(b=>{
  const p=g.players.find(x=>x.id===b.owner)
  if(!p)return false
  const target=g.mobs.filter(m=>m.hp>0&&inBox(b,m,{...s,reach:s.bolt})).sort((a,c)=>(a.x-c.x)*b.face)[0]
  if(target){strike(g,p,target,s);return false}
  b.x+=b.face*s.bolt;b.left-=s.bolt
  return b.left>0
 })
}
