import {approach,crossed,behind} from './approach.js'
import {resonate} from './build.js'
import {crack} from './rooms.js'
import {oath} from './realm.js'
import {deploy} from './companions.js'
import {jobs,finisher,barSkills,skills,rules} from '../config/game.js'
import {limit} from './character.js'
import {slide,clearRay,distance,same} from '../config/atlas.js'
export function inBox(p,m,s){
 if(p.zone!=null){
  if(!same(p,m))return false
  const dx=m.x-p.x,dz=m.z-p.z,forward=dx*p.ax+dz*p.az,side=dz*p.ax-dx*p.az
  return forward>=-24&&forward<=s.reach&&Math.abs(side)<=s.depth+12&&Math.abs(m.h-p.h)<(s.height||(m.kind==='gate'?178:101))&&clearRay(p,m)
 }
 const dx=(m.x-p.x)*p.face
 return dx>=-23&&dx<=s.reach&&Math.abs(m.z-p.z)<=s.depth&&Math.abs(m.h-p.h)<(s.height||(m.kind==='gate'?178:101))
}
export function strike(g,p,m,s,scale=1){
 if(m.hp<=0||g.wild&&(!g.attackable(p,m)))return
 if(g.wild)scale*=1+(p.rank||0)*.005
 const [sea,ore,tree,night]=p.gear?.heritage||[],arts=p.gear?.artifacts||[]
 if(sea>=6&&s.ultimate)scale*=1.22
 if(ore>=4&&m.break)scale*=1.2
 if(night>=4&&m.hp<m.max*.5)scale*=1.14
 if(night>=6&&m.kind==='gate')scale*=1.22
 const kit=p.gear,sets=kit?.sets||[0,0,0],extra=kit?.classMod
 if((m.breed===13||m.breed===16)&&!m.break&&m.face!==p.face&&!m.warn)scale*=.72
 if(s.prime){
  m.seals??={}
  m.seals[p.id]=Math.min(5,(m.seals[p.id]||0)+s.prime)
 }
 // Once per cast, even for overlapping enemies or multiple impacts.
 if(s.art&&p.cast&&!p.cast.proc){
  p.cast.proc=true
  p.mp=Math.min(100,p.mp+(s.refund||0))
  p.star=Math.min(100,p.star+(s.chargeStar||0))
  p.cd[3]=Math.max(0,p.cd[3]-(s.reset||0))
  p.cd[1]=Math.max(0,p.cd[1]-(s.resetK||0))
  p.dodge=Math.max(0,p.dodge-(s.evade||0))
  if(s.prolong)p.fusion+=s.prolong
  if(s.leech){
   const gain=Math.min(s.leech,p.max-p.hp)
   p.hp+=gain
   if(gain)g.emit('aid',p,gain,p.id)
  }
  if(s.styleName)g.emit('化形 · '+s.styleName,m,0,p.id)
 }
 const marks=m.seals?.[p.id]||0
 if(s.mark){m.seals??={};m.seals[p.id]=Math.min(5,marks+1)}
 const pop=s.detonate&&marks>0
 if(pop){delete m.seals[p.id];scale*=1+marks*(kit?.heir===2?.36:.24);g.emit('破印',m,0,p.id)}
 const back=p.route==='nightblade'&&behind(p,m)
 if(back){
  scale*=1.4
  if(!s.assist&&p.cast&&!p.cast.back){
   p.cast.back=true;p.backHits=(p.backHits||0)+1
   g.emit('背袭',m,0,p.id)
  }
 }
 if(p.blessing)scale*=1.15
 if(sets[0]>=2&&s.cost)scale*=1.1
 if(sets[0]>=6&&m.break)scale*=1.3
 if(extra&&p.job==='mage'&&s.burn){m.ember=24;m.igniter=p.id}
 const react=s.burn&&m.ice>0
 if(react){
  m.ice=0
  if(p.route==='ruin')p.mp=Math.min(100,p.mp+18)
 }
 if(p.route==='orbit'&&s.bolt)p.cd[3]=Math.max(0,p.cd[3]-32)
 if(kit?.heir===2){
  if(p.job==='blade'&&(p.h>0||p.combo===2&&!s.cost&&!s.ultimate)||p.job==='soul'&&s.assist)scale*=1.25
  if(p.job==='mage'&&(s.freeze||s.burn))scale*=1.2
 }
 const relic=kit?.relic
 if(relic&&relic===p.route){
  if(relic==='twin'&&p.hits>=3||relic==='guard'&&p.ward)scale*=1.3
  if(relic==='heavy'&&s.charge||relic==='trapper'&&marks&&s===skills.quarrel)scale*=1.4
  if(relic==='ruin'&&react)scale*=1.5
  if(relic==='orbit'&&s.bolt)p.cd[3]=Math.max(0,p.cd[3]-38)
  if(relic==='flock'&&s.assist||relic==='cannon'&&s.vent&&p.vent>=30)scale*=1.45
  if(relic==='union'&&p.fusion||relic==='nightblade'&&back)scale*=1.35
  if(relic==='legion'&&s.assist)p.ward=Math.min(160,p.ward+6)
 }
 p.hits=(p.hits||0)+1;p.comboWindow=80;p.best=Math.max(p.best||0,p.hits)
 oath(g,p,s,true,react,pop)
 const dmg=Math.round(s.power*scale*p.atk*(react?1.85:1)*(m.break?1.45:1)*(s===skills.slash?1+.13*p.combo:1))
 const dealt=Math.min(m.hp,dmg)
 if(g.wild)g.record(p,m,dealt)
 p.damage+=dealt
 if(s.pet)p.petDamage=(p.petDamage||0)+dealt
 else if(s.assist)p.procDamage=(p.procDamage||0)+dealt
 m.hp=Math.max(0,m.hp-dmg)
 const boss=m.kind==='gate'
 if(!m.break){
  m.poise=Math.max(0,m.poise-s.poise*(1+(kit?.poise||0)/100)*(arts.includes(1)&&s.poise>=20?1.25:1)*(p.route==='heavy'?1.5:1))
  if(!m.poise){if(ore>=6)p.cd=p.cd.map(v=>Math.max(0,v-120));m.break=boss?130:57;m.warn=null;g.emit('破韧',m)}
 }
 m.flash=7
 if(!boss){
  if(g.wild){
   if(s.pull){slide(m,(p.x+p.ax*s.pull-m.x)*.72,(p.z+p.az*s.pull-m.z)*.72);m.warn=null}
   else if(!s.assist)slide(m,p.ax*9,p.az*9)
  }else if(s.pull){
   m.x=limit(m.x*.28+(p.x+p.face*s.pull)*.72,p.edge||45,(p.extent||rules.width)-45)
   m.z+=(p.z-m.z)*.74;m.warn=null
  }else if(!s.assist)m.x=limit(m.x+p.face*9,p.edge||45,(p.extent||rules.width)-45)
  if(s.lift){m.vy=s.lift;m.warn=null}
  if(s.freeze){m.ice=s.freeze;m.warn=null}
  if(!s.assist)m.stun=6
 }else if(s.freeze)m.ice=45
 if(!s.assist){
 if(p.cast&&!s.bolt)p.cast.hit=true
 if(sets[2]>=6)p.ward=Math.min(160,p.ward+8)
 if(p.fusion&&p.route==='union')p.hp=Math.min(p.max,p.hp+4)
 if(!s.ultimate)p.star=Math.min(100,p.star+(kit?.star||0)+(react?23:s.counter?14:s.cost?10:12))
 if(!s.cost&&!s.ultimate)p.mp=Math.min(100,p.mp+(sets[1]>=6?20:14))
 }
 const fin=s.ultimate&&p.cast?.t>=s.frames.at(-1)
 const weight=fin||pop||s.burst||s===skills.rail||s===skills.judgment||s===skills.crush||s===skills.plunge||react?3:s===skills.stab||s.counter||s===skills.rise?2:1
 if(!s.bolt&&!s.assist)p.stop=fin?8:s===skills.rail?7:s===skills.hammer?4:s===skills.fang||s===skills.shot?1:s.ultimate||s===skills.dance?1:s===skills.crush||s===skills.plunge?6:s===skills.stab?5:3
 m.impact=p.face*weight
 g.emit(react?'融爆':'hit',m,dmg,p.id,{weight,dir:p.face,element:s.burn?'fire':s.freeze?'ice':jobs[p.job].element||({tech:'gold',shade:'blood',soul:'jade',saint:'gold'}[p.job]||p.job),fin:!!fin})
 if(sea>=4&&s.cost&&!s.assist)p.mp=Math.min(100,p.mp+6)
 if(!m.hp&&arts.includes(3))p.star=Math.min(100,p.star+12)
 const regen=(tree>=4&&p.hits%5===0?12:0)+(arts.includes(2)&&p.hits%10===0?18:0)
 if(regen){
  p.hp=Math.min(p.max,p.hp+regen)
  if(tree>=6)p.ward=Math.min(160,p.ward+12)
  g.emit('aid',p,regen,p.id)
 }
 if(!m.hp)g.emit('death',m)
 resonate(g,p,m,s,react,pop,strike)
 if(s.assist)return
 const echo=sets[0]>=4||extra&&((p.job==='blade'&&s===skills.slash)||(p.job==='tech'&&s.vent))
 if(echo&&m.hp){
  g.emit('echo',m,0,p.id)
  strike(g,p,m,{power:Math.ceil(s.power*.25),poise:3,assist:true})
 }
 if(pop&&extra)for(const other of g.mobs||[])if(other!==m&&other.hp&&distance(other,m)<240&&clearRay(m,other)){
  g.emit('link',m,0,p.id,{tx:other.x,ty:other.z-other.h,kind:'trap'})
  strike(g,p,other,{power:marks*10,poise:10,assist:true})
 }
}
export function playSkill(g,p,keys){
 const old=p.cast,job=jobs[p.job]
 const price=s=>Math.ceil(s.cost*(p.gear?.sets?.[1]>=4?.8:1))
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
  const i=ultimate||counter?-1:[4,3,2,1,0].find(i=>ids[i]&&keys.includes('jklxc'[i])&&!p.cd[i]&&p.mp>=price(skills[ids[i]]))
  if(i===undefined)return
  if(i===0){p.combo=p.chain?(p.combo+1)%3:0;p.chain=53}
  const air=!!(p.h||p.vy)
  const id=ultimate?finisher(p):counter?job.counter:
    i===2&&air&&p.job==='blade'?'plunge':!i&&p.job==='blade'&&p.combo===2&&!air?'stab':ids[i],s=skills[id]
  if(g.wild&&(!keys.some(k=>'wasd'.includes(k))||counter)){
   const q=g.aim(p,s)
   if(q){const d=distance(p,q)||1;p.ax=(q.x-p.x)/d;p.az=(q.z-p.z)/d;if(Math.abs(p.ax)>.02)p.face=Math.sign(p.ax)}
  }
  const speed=!i&&p.route==='twin'?1.5:1
  if(ultimate){p.star=0;p.safe=Math.max(p.safe,s.end);g.emit('awaken',p,0,p.id,{skill:id})}
  else if(counter){p.face=Math.sign(p.mark-p.x)||p.face;p.riposte=0;p.safe=Math.max(15,p.safe)}
  else p.cd[i]=Math.ceil(s.cd/speed*(p.swift?.75:1)*(1-(p.gear?.haste||0)/100))
  p.buffer=null;p.mp-=price(s)
  if(s.heat)p.heat=Math.min(100,p.heat+s.heat+(p.gear?.heir===2?8:0))
  if(s.vent){p.vent=p.heat;p.heat=0}
  if(s.guard)p.block=Math.max(p.block,s.guard)
  if(s.veil)p.safe=Math.max(p.safe,s.veil)
  const reversal=!!(counter&&p.reversal)
  if(counter)p.reversal=0
  p.cast={id,t:0,hit:false,air,speed,charge:0,ultimate:!!s.ultimate,reversal}
  if(s===skills.dance||s===skills.crush||s===skills.ambit)p.cast.advance=approach(g,p,s)
  if(s===skills.vortex)p.cast.paid=price(s)
  if(reversal)g.emit('回击',p,0,p.id)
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
  const distance=(a.advance??s.advance)*delta
  if(distance){
   if(p.zone!=null)slide(p,p.ax*distance,p.az*distance)
   else p.x=limit(p.x+p.face*distance,p.edge||45,(p.extent||rules.width)-45)
  }
 }
 if(a.id==='plunge'&&a.t<=9){
  p.vy=0;p.h*=Math.max(0,1-1/(10-a.t))
  if(a.t===9)p.land=8
 }
 const index=s.frames.findIndex(frame=>prev<frame&&frame<=a.t)
 if(index>=0){
  if(s.turnBack&&index===1||index===0&&p.route==='nightblade'&&s===skills.ambush&&crossed(g,p,s)){
   p.face*=-1
   if(p.zone!=null){p.ax*=-1;p.az*=-1}
  }
  g.emit(a.id,p,index,p.id,{combo:p.combo,route:p.route,charge:a.charge})
  if(index===0){deploy(g,p,s);oath(g,p,s)}
  const segment=s===skills.storm&&index===1||s.elements&&index===0?{...s,freeze:65,burn:false}:s
  const boost=s.vent?1+(p.vent||0)*(p.route==='cannon'?.009:.006):1
  const factor=a.reversal?1.5:s.ultimate?(index===s.frames.length-1?s.finish:1):s.charge?1+a.charge/s.charge:s.pull&&index===2?6:1
  if(g.crystal)crack(g,p,s)
  if(g.chime?.hp&&g.wave===1&&!g.secret)crack(g,p,s,g.chime)
  if(g.wild){g.breakSeal(p,s);if(!s.bolt)g.duel(p,segment,factor*boost)}
  if(s.bolt)g.bolts.push({x:p.x,z:p.z,h:p.h,face:p.face,left:s.reach,owner:p.id,zone:p.zone,pocket:p.pocket,ax:p.ax,az:p.az})
  else for(const m of g.mobs){
   if(!inBox(p,m,p.gear?.classMod&&p.job==='blade'?{...s,depth:s.depth+35}:s))continue
   if(!g.wild&&s===skills.vortex&&index===2&&Math.abs(m.x-(p.x+p.face*s.pull))>126)continue
   strike(g,p,m,segment,factor*boost)
  }
 }
 if(a.t>=s.end)p.cast=null
}
export function fly(g){
 const s=skills.spark
 g.bolts=g.bolts.filter(b=>{
  const p=g.players.find(x=>x.id===b.owner)
  if(!p)return false
  if(g.wild&&(!p.hp||!same(p,b)))return false
  if(g.wild&&g.duel(p,{...s,reach:s.bolt},1,b))return false
  const target=g.mobs.filter(m=>m.hp>0&&inBox(b,m,{...s,reach:s.bolt})).sort((a,c)=>(a.x-c.x)*b.face)[0]
  if(target){strike(g,p,target,s);return false}
  if(g.wild){
   const q={...b,x:b.x+b.ax*s.bolt,z:b.z+b.az*s.bolt}
   if(!clearRay(b,q))return false
   Object.assign(b,q)
  }else b.x+=b.face*s.bolt
  b.left-=s.bolt
  return b.left>0
 })
}
