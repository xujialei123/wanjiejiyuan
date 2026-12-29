import {limit} from './character.js'
import {rules} from '../config/game.js'
import {slide,clearRay,distance} from '../config/atlas.js'
const companions={
 fox:[20,145,35,13],eagle:[155,125,44,21],deer:[86,185,51,13],rock:[22,176,49,22],
 turret:[0,202,32,14],drone:[140,190,29,14],trap:[0,215,100,64],field:[0,209,59,15]
}
export function aid(g,p,heal,shield,field){
 for(const ally of g.players||[p]){
  if(g.wild&&(ally.band!==p.band||!clearRay(field||p,ally)))continue
  if(ally.hp<=0||Math.abs(ally.x-(field||p).x)>340||Math.abs(ally.z-(field||p).z)>155)continue
  const relic=p.route==='priest'&&p.gear?.relic==='priest'
  const n=Math.round(heal*(p.route==='priest'?1.4:1)*(relic?1.4:1))
  const gain=Math.min(ally.max-ally.hp,n)
  ally.hp+=gain
  const ward=shield+(heal&&p.job==='saint'&&p.gear?.heir===2?12:0)+(p.gear?.classMod&&p.job==='saint'?n-gain:0)
  ally.ward=Math.min(160,(ally.ward||0)+ward)
  if(field){ally.stun=0;ally.knock=0;ally.blessing=relic?142:86}
  if(gain||ward)g.emit('aid',ally,gain||ward,ally.id,{shield:!gain})
 }
}
export function deploy(g,p,s){
 if(s.fusion)p.fusion=Math.max(p.fusion,s.fusion)
 if(s.block)p.block=s.block
 if(s.heal||s.ward)aid(g,p,s.heal||0,s.ward||0,s.cleanse?p:undefined)
 if(!s.summon||!g.units)return
 if(p.route==='legion')p.ward=Math.min(160,p.ward+30)
 for(const kind of s.summon){
  const [h,ttl]=companions[kind]
  const x=limit(p.x+p.face*(kind==='trap'?193:kind==='field'?73:kind==='turret'?58:-35),24,(p.extent||rules.width)-24)
  const u={id:p.id+kind,kind,owner:p.id,x,z:p.z,h,ttl,cd:5,face:p.face}
  if(g.wild){
   const d=(x-p.x)*p.face
   Object.assign(u,{zone:p.zone,pocket:p.pocket,x:p.x,z:p.z})
   slide(u,p.ax*d,p.az*d)
  }
  const index=g.units.findIndex(v=>u.id===v.id)
  if(index<0)g.units.push(u);else g.units[index]=u
 }
}
export function follow(g,strike){
 g.units=g.units.filter(u=>{
  const p=g.players.find(q=>q.id===u.owner)
  if(!p?.hp||!p.online||--u.ttl<=0)return false
  const k=u.kind,field=k==='field',trap=k==='trap',fixed=trap||field||k==='turret'
  const closest=(x,z)=>Math.abs(x-u.x)+Math.abs(z-u.z)*2
  let m,d=Infinity
  for(const a of g.mobs)if(a.hp&&(!g.wild||distance(a,p)<550&&clearRay(u,a)&&clearRay(p,a))&&closest(a.x,a.z)<d){m=a;d=closest(a.x,a.z)}
  if(!fixed){
   const chase=m&&k!=='drone',target=chase?m:p
   if(g.wild)slide(u,limit(target.x-p.face*(chase?38:50)-u.x,-11,11),limit(target.z-u.z,-11,11))
   else{
   u.x+=limit(target.x-p.face*(chase?38:50)-u.x,-11,11)
   u.z+=limit(target.z-u.z,-5,5)
   }
  }
  if(m)u.face=Math.sign(m.x-u.x)||1
  const [, ,delay,power]=companions[k]
  if(--u.cd>0)return true
  if(field)aid(g,p,20,0,u)
  const reach=trap?98:field?180:k==='rock'||k==='fox'?105:515
  if(!m||Math.abs(m.x-u.x)>reach||Math.abs(m.z-u.z)>91){
   if(field)u.cd=delay
   return true
  }
  const multiple=trap||field||k==='rock'||p.route==='flock'&&k==='deer'
  u.cd=Math.round(delay*(p.route==='flock'?.74:1))
  const s={power,poise:7,pet:true,assist:true,cost:0,freeze:k==='deer'||trap?39:0,mark:trap,burn:k==='fox'}
  for(const q of multiple?g.mobs:[m]){
   if(!q.hp||g.wild&&!clearRay(u,q)||Math.abs(q.x-u.x)>reach||Math.abs(q.z-u.z)>91)continue
   g.emit('link',u,0,p.id,{tx:q.x,ty:q.z-q.h,kind:k})
   strike(g,p,q,s)
   if(p.job==='soul'&&p.gear?.classMod&&q.hp)strike(g,p,q,s,.46)
  }
  return !trap
 })
}
