import {jobs,skills,rules} from '../config/game.js'
import {limit} from './character.js'
export function inBox(p,m,s){
 const dx=(m.x-p.x)*p.face
 return dx>=-23&&dx<=s.reach&&Math.abs(m.z-p.z)<=s.depth&&Math.abs(m.h-p.h)<(m.kind==='gate'?178:101)
}
export function strike(g,p,m,s){
 if(m.hp<=0)return
 const react=s.burn&&m.ice>0
 if(react)m.ice=0
 const dmg=Math.round(s.power*p.atk*(react?1.85:1)*(m.break?1.45:1)*(s===skills.slash?1+.13*p.combo:1))
 p.damage+=Math.min(m.hp,dmg)
 m.hp=Math.max(0,m.hp-dmg)
 const boss=m.kind==='gate'
 if(!m.break){
  m.poise=Math.max(0,m.poise-s.poise)
  if(!m.poise){m.break=boss?130:57;m.warn=null;g.emit('破韧',m)}
 }
 m.flash=7
 if(!boss){
  m.x=limit(m.x+p.face*9,45,rules.width-45)
  if(s.lift){m.vy=s.lift;m.warn=null}
  if(s.freeze){m.ice=s.freeze;m.warn=null}
  m.stun=6
 }else if(s.freeze)m.ice=45
 if(p.cast&&!s.bolt)p.cast.hit=true
 if(!s.cost)p.mp=Math.min(100,p.mp+14)
 if(!s.bolt)p.stop=s===skills.stab?5:3
 g.emit(react?'融爆':'hit',m,dmg,p.id)
 if(!m.hp)g.emit('death',m)
}
export function playSkill(g,p,keys){
 if(!p.cast){
  if(p.buffer)keys=[p.buffer.key,...keys]
  const i=[2,1,0].find(i=>keys.includes('jkl'[i])&&!p.cd[i]&&p.mp>=skills[jobs[p.job].skills[i]].cost)
  if(i===undefined)return
  if(!i){p.combo=p.chain?(p.combo+1)%3:0;p.chain=53}
  const air=!!(p.h||p.vy)
  const id=!i&&p.job==='blade'&&p.combo===2&&!air?'stab':jobs[p.job].skills[i],s=skills[id]
  p.buffer=null;p.mp-=s.cost;p.cd[i]=s.cd;p.cast={id,t:0,hit:false,air}
 }
 const a=p.cast,s=skills[a.id]
 a.t++
 if(a.t<=s.frames[0]){
  const n=s.frames[0]
  const progress=t=>t*t*(3-2*t)
  const delta=progress(a.t/n)-progress((a.t-1)/n)
  p.x=limit(p.x+p.face*s.advance*delta,45,rules.width-45)
 }
 if(s.frames.includes(a.t)){
  g.emit(a.id,p)
  if(s.bolt)g.bolts.push({x:p.x,z:p.z,h:p.h,face:p.face,left:s.reach,owner:p.id})
  else for(const m of g.mobs)if(inBox(p,m,s))strike(g,p,m,s)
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
