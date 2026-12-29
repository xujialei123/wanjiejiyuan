import {enemy,think} from './monster.js'
import {fall,decay} from './character.js'
import {monsters} from '../config/game.js'
export function targets(){
 return [['shell',535,0],['wing',677,-33],['prism',800,23]].map((data,i)=>{
  const m=enemy(data,i,1)
  m.max=m.hp=3500
  return m
 })
}
export function practice(g){
 for(const p of g.players)if(g.tick%6===0)p.mp=Math.min(100,p.mp+2)
 if(g.spar){
  const p=g.players[0],m=g.mobs[0]
  if(!m.hp){g.mobs=[targets()[0]];return}
  p.hp=p.max
  think(g,m,[p])
  if(g.events.some(e=>e.type==='盾反'&&e.n>g.lastParry)){
   g.lastParry=g.serial;g.parries++
  }
  return
 }
 for(let i=0;i<g.mobs.length;i++){
  const m=g.mobs[i]
  if(!m.hp){m.respawn=(m.respawn||0)+1;if(m.respawn>43)g.mobs[i]=targets()[i];continue}
  fall(m)
  if(m.break===1)m.poise=monsters[m.kind].poise
  decay(m,['break','flash','cd','stun','ice'])
 }
}
