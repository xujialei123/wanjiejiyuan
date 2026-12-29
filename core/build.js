import {behind} from './approach.js'
import {builds,internal} from '../config/builds.js'
import {skills} from '../config/game.js'
import {aid} from './companions.js'
export function resonate(g,p,m,s,react,pop,strike){
 if(p.resCD||p.gear?.focus==null||s.assist&&!s.pet)return
 const spec=builds[p.route||p.job]?.[p.gear.focus]
 if(!spec)return
 const [name,key,mode]=spec
 const ready={chain:p.hits>=3,burn:s.burn,ice:s.freeze,melt:react,vent:s.vent,pet:s.pet,pop,mark:s.mark,back:behind(p,m),ward:p.ward>0}
 if(!(ready[key]||s===skills[key]))return
 p.resCD=internal
 g.emit(name,p,0,p.id)
 if(mode==='wind')p.cd=p.cd.map((v,i)=>i?Math.max(0,v-48):v)
 if(mode==='flash')p.star=Math.min(100,p.star+18)
 if(mode==='heat')p.heat=Math.min(100,p.heat+38)
 if(mode==='shield')p.ward=Math.min(160,p.ward+38)
 if(mode==='fort'||mode==='heal')aid(g,p,mode==='heal'?16:0,mode==='fort'?24:0)
 if(mode==='drain'){
  const gain=Math.min(20,p.max-p.hp)
  p.hp+=gain;g.emit('aid',p,gain,p.id)
 }
 if(mode==='quake'||mode==='drain'||mode==='shock'){
  g.emit('echo',m,0,p.id)
  for(const a of mode==='shock'?g.mobs:[m]){
   if(!a.hp||a.zone!==m.zone||a.pocket!==m.pocket||Math.hypot(a.x-m.x,a.z-m.z)>220)continue
   if(a!==m)g.emit('link',m,0,p.id,{tx:a.x,ty:a.z-a.h,kind:'trap'})
   strike(g,p,a,{assist:true,power:mode==='shock'?36:mode==='drain'?24:70,poise:mode==='quake'?45:8})
  }
 }
}
