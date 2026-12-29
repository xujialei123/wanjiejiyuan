import {jobs,rules} from '../config/game.js'
export const limit=(v,min,max)=>Math.min(max,Math.max(min,v))
export function stats(job,item){
 return {max:jobs[job].hp+(item?.life||0),atk:1+(item?.atk||0)/100}
}
export function spawn(p,i){
 const s=stats(p.job,p.gear)
 Object.assign(p,s,{x:325-i*58,z:(i%2)*37,h:0,vy:0,face:1,hp:s.max,mp:60,cd:[0,0,0],combo:0,
 chain:0,cast:null,walk:false,stun:0,dash:0,dodge:0,safe:0,flash:0,stop:0,damage:0})
}
export function fall(p){
 if(p.h>0||p.vy>0){p.vy-=rules.gravity;p.h=Math.max(0,p.h+p.vy);if(!p.h)p.vy=0}
}
export function decay(p,keys){
 for(const k of keys)if(p[k]>0)p[k]--
}
export function control(p,keys){
 decay(p,['safe','stun','flash','dodge','chain'])
 p.cd=p.cd.map(x=>Math.max(0,x-1))
 p.walk=false
 if(p.stop){p.stop--;return false}
 fall(p)
 if(p.stun)return false
 const dx=Number(keys.includes('d'))-Number(keys.includes('a'))
 const dz=Number(keys.includes('s'))-Number(keys.includes('w'))
 if(dx&&!p.cast&&!p.dash)p.face=dx
 if(keys.includes('shift')&&!p.dodge&&(!p.cast||p.cast.hit&&p.mp>=10)){
  if(p.cast){p.mp-=10;p.cast=null}
  p.dash=rules.dash;p.safe=17;p.dodge=rules.dashCd
 }
 if(p.dash){p.x=limit(p.x+14*p.face,45,rules.width-45);p.dash--;return false}
 if(keys.includes(' ')&&!p.h&&!p.cast)p.vy=rules.jump
 const speed=rules.speed*(p.cast?0.33:1)/(dx&&dz?1.25:1)
 p.walk=!!(dx||dz)
 p.x=limit(p.x+dx*speed,45,rules.width-45)
 p.z=limit(p.z+dz*speed*.67,-rules.depth,rules.depth)
 return true
}
