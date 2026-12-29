import {pack} from '/config/identity.js'
import {skills} from '/config/game.js'
import {animate} from './rig.js'
import {drawModel} from './models.js'

// One skeleton for the neck, helmet, weapons and coat. Wind-up is stretched
// to the actual warning period; contact always lands on the server's swing.
function knight(job,route,body,dye,dress,cast){
 return {job,route,look:pack(job,{body,dye,dress,build:job==='saint'?2:0}),signet:0x5ff1,cast}
}
const guard=knight('saint','guard',0,1,2,['judgment','hammer','aegis'])
const oracle=knight('mage','ruin',1,5,2,['flare','frost','nova'])
const crescent=knight('blade','twin',1,4,0,['slash','stab','dance'])
const templates=[guard,null,null,oracle,null,crescent]
export function humanoid(zone){return templates[zone]}
export function champion(cache,p,low,u,hit,dt){
 const spec=templates[p.warden]
 if(cache.suit!==spec){
  cache.suit=spec;cache.skeleton={};cache.march=0
 }
 const step=cache.run*(p.warden===0?204:272)*dt
 if(!p.ice)cache.march+=step
 const hero={...spec,face:1,warden:p.warden,travel:cache.march,walk:p.jog,cast:null,combo:0,hp:1,
  stun:p.stun?Math.min(12,p.stun):p.break?6:0}
 if(p.warn||hit>0){
  const turn=(p.turn||1)-1
  const id=spec.cast[(turn+3)%3],ability=skills[id],first=ability.frames[0]
  hero.cast={id,t:p.warn?u*first:first+(1-Math.min(1,hit))*(ability.end-first)}
 }
 const r=animate(hero,cache.t*60,cache.skeleton)
 r.yaw+=.14*Math.sin(Math.PI*u)
 return drawModel(cache.ctx,r,hero,low,true)
}
