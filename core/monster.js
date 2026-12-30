import {intercept} from './guard.js'
import {attacks,style,denStart} from '../config/foes.js'
import {monsterInfo} from '../config/expedition.js'
import {monsters,rules} from '../config/game.js'
import {decay,fall,limit,interrupt} from './character.js'
import {slide,distance,clearRay,safe} from '../config/atlas.js'
export function enemy([kind,x,z],i,count){
 const d=monsters[kind],max=Math.round(d.hp*(1+(count-1)*.68))
 return {kind,x,z,h:0,vy:0,id:'e'+i,hp:max,max,poise:d.poise,stun:0,ice:0,break:0,phase:1,
  face:-1,cd:38,flash:0,warn:null,turn:0}
}
function warn(g,m,target){
 const id=style(m,g.map),s=attacks[id]
 m.turn++
 const t=s.frames-(m.phase===2?8:0),line=s.aim==='line',lock=s.aim==='target'
 if(g.wild){
  const n=distance(m,target)||1,ax=(target.x-m.x)/n,az=(target.z-m.z)/n
  const travel=lock?Math.min(s.travel,n):s.travel
  return {id,x:lock?target.x:m.x+(line?ax*s.width/2:0),z:lock?target.z:m.z+(line?az*s.width/2:0),
   rx:line?s.width/2+12:s.width,rz:line?s.depth+12:Math.max(s.depth,s.width*.77),ax:line?ax:1,az:line?az:0,
   zone:m.zone,pocket:m.pocket,t,total:t,from:m.x,fz:m.z,to:m.x+ax*travel,tz:m.z+az*travel}
 }
 const dx=lock?Math.min(s.travel,Math.abs(target.x-m.x)):s.travel
 return {id,x:lock?target.x:m.x+(line?m.face*s.width/2:0),z:lock?target.z:m.z,
  rx:line?s.width/2+12:s.width,rz:s.depth,t,total:t,from:m.x,to:limit(m.x+m.face*dx,45,(g.width||rules.width)-45)}
}
export function think(g,m,targets){
 if(!targets.length||m.hp<=0)return
 const d=monsterInfo(m,monsters),boss=m.kind==='gate'
 m.jog=false
 fall(m)
 if(m.break===1)m.poise=m.maxPoise??(d.poise+(m.elite?24:0))
 decay(m,['break','flash','cd','stun','ice','recoil'])
 if(boss&&m.phase===1&&m.hp<=m.max/2){
  m.phase=2;m.turn=1;m.cd=30;m.warn=null;g.emit('界门崩裂',m)
 }
 if(m.break||m.h||m.stun||(!boss&&m.ice))return
 if(m.mend&&!--m.mend){
  m.mend=165
  const ally=g.mobs.filter(q=>q.hp&&q.hp<q.max&&q!==m&&distance(q,m)<465&&clearRay(m,q)).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
  if(ally){ally.hp=Math.min(ally.max,ally.hp+36);g.emit('aid',ally,36)}
 }
 const w=m.warn
 if(w){
  const skill=attacks[w.id],fx=skill?.fx
  --w.t
  if(skill){
   const advance=Math.max(0,1-w.t/Math.max(8,w.total*(skill.travel<0?.65:.27)))
   if(advance&&g.wild){
    const d=advance*advance*(3-2*advance)
    slide(m,w.from+(w.to-w.from)*d-m.x,w.fz+(w.tz-w.fz)*d-m.z)
   }else if(advance)m.x=w.from+(w.to-w.from)*advance*advance*(3-2*advance)
   if(g.wild&&fx==='drain'&&w.t>8){
    for(const p of targets)if(!p.safe&&!p.h&&distance(p,w)<w.rx*1.6)slide(p,limit((w.x-p.x)*.04,-1.7,1.7),limit((w.z-p.z)*.04,-1.7,1.7))
   }else if(!g.wild&&fx==='drain'&&w.t>8)for(const p of targets)if(!p.safe&&!p.h&&Math.abs(p.x-w.x)<w.rx*1.6)p.x+=limit((w.x-p.x)*.04,-1.7,1.7)
  }
  if(w.t<=0){
   if(d.ai==='archer')g.emit('link',m,0,null,{tx:w.x+(w.ax??m.face)*w.rx,ty:w.z+(w.az||0)*w.rx,kind:'trap'})
   m.recoil=15;m.move=w.id;g.emit('swing',{...w,face:m.face},0,null,{move:w.id,ax:w.ax,az:w.az,rx:w.rx,rz:w.rz})
   if(fx==='mend')for(const q of g.mobs)if(q.hp>0&&distance(q,m)<287&&clearRay(m,q)){q.hp=Math.min(q.max,q.hp+19);g.emit('aid',q,19)}
   const inside=(x,z)=>Math.abs((x-w.x)*(w.ax??1)+(z-w.z)*(w.az||0))<=w.rx&&Math.abs((z-w.z)*(w.ax??1)-(x-w.x)*(w.az||0))<=w.rz
   for(const p of targets){
    if(g.wild&&(safe(p)||!clearRay(m,p)))continue
    // Check where the evasion started: crossing out of the hitbox is valid.
    if(p.safe&&p.dodge>=47&&p.dash&&!p.riposte&&p.h<=83&&inside(p.evadeX,p.evadeZ)){
     p.riposte=55;p.mark=m.x;p.star=Math.min(100,p.star+30);p.mp=Math.min(100,p.mp+15)
     p.evades=(p.evades||0)+1
     g.emit('perfect',p,0,p.id)
    }
    if(p.safe||p.h>83||!inside(p.x,p.z))continue
    if(p.block){
     p.riposte=55;p.mark=m.x;p.star=Math.min(100,p.star+20)
     g.emit('格挡',p,0,p.id);continue
    }
    let damage=Math.ceil((d.damage+(m.phase===2?10:0))*(p.gear?.sets?.[2]>=4?.82:1))
    if(p.brace){
     damage=intercept(g,p,m,damage)
     if(!damage)continue
    }
    const absorbed=Math.min(p.ward||0,damage)
    p.ward-=absorbed;damage-=absorbed
    if(!damage){g.emit('护盾',p,0,p.id);continue}
    const armored=p.cast?.id==='crush'&&p.cast.t>=7&&p.cast.t<=18
    if(armored){const reduced=Math.ceil(damage*.45);p.hp=Math.max(0,p.hp-reduced);p.flash=6;g.emit('hurt',p,reduced,p.id);continue}
    p.hp=Math.max(0,p.hp-damage);interrupt(g,p);p.stun=fx==='bind'?24:fx==='sting'?7:12;p.safe=28;p.flash=9
    p.knock=(Math.sign(p.x-m.x)||m.face)*(fx==='bash'||fx==='rush'?17:fx==='bind'?0:8)
    if(g.wild){const n=distance(p,m)||1;p.kx=(p.x-m.x)/n;p.kz=(p.z-m.z)/n;p.knock=Math.abs(p.knock)}
    if(fx==='drain'){m.hp=Math.min(m.max,m.hp+Math.floor(damage*.5));p.mp=Math.max(0,p.mp-12)}
    if(fx==='curse')p.star=Math.max(0,p.star-13)
    if(fx==='bite'||fx==='scythe')p.vy=6
    g.emit('hurt',p,damage,p.id)
   }
   m.cd=w.id>=denStart?14:m.phase===2||d.ai==='duelist'?26:46;m.warn=null
  }
  return
 }
 const dist=p=>g.wild?distance(p,m):Math.abs(p.x-m.x)+2*Math.abs(p.z-m.z)
 const target=targets.reduce((a,b)=>dist(a)<dist(b)?a:b)
 const dx=target.x-m.x,dz=target.z-m.z
 m.face=dx<0?-1:1
 if(g.wild){
  const n=distance(m,target)||1,skill=attacks[style(m,g.map)]
  m.facingX=dx/n;m.facingZ=dz/n
  const reach=skill.aim==='target'?Math.max(d.reach,boss?305:m.warden!=null?281:150):Math.min(skill.width*.88,Math.max(d.reach,boss||m.warden!=null?235:0))
  const speed=n>reach*.78?d.speed*(m.phase===2?1.38:1):d.ai==='archer'&&n<133&&m.cd>0?-1.6:0
  if(speed){slide(m,dx/n*speed,dz/n*speed);m.jog=true}
  if(!m.cd&&n<=reach)m.warn=warn(g,m,target)
  return
 }
 if(d.ai==='archer'&&Math.abs(dx)<133&&m.cd>0)m.x=limit(m.x-m.face*1.6,45,(g.width||rules.width)-45)
 const reach=boss?Math.max(d.reach,Math.min(300,attacks[style(m,g.map)].width*.82)):d.reach
 if(Math.abs(dx)>reach*.76){m.jog=true;m.x+=m.face*d.speed*(m.phase===2?1.38:1)}
 if(Math.abs(dz)>8)m.z+=Math.sign(dz)*d.speed*.7
 if(!m.cd&&Math.abs(dx)<reach&&Math.abs(dz)<Math.min(d.depth,attacks[style(m,g.map)].depth))m.warn=warn(g,m,target)
}
