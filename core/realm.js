import {routes,skills,stages} from '../config/game.js'
import {relics} from '../config/realms.js'
import {limit} from './character.js'
export function oath(g,p,s,hit=false,react=false,pop=false){
 if(g.map!==8||g.proved||!p.route)return
 const id=p.route
 if(!hit&&s===skills[routes[id].skill]){
  g.acted=true
  if(s.charge&&p.cast.charge>=30)g.proved=true
 }
 if(!g.acted)return
 if(hit){
  if(id==='twin'&&p.best>=5||id==='ruin'&&react||id==='orbit'&&s.bolt||
   (id==='flock'||id==='legion')&&s.assist||id==='union'&&s===skills.claw||
   id==='nightblade'&&pop||id==='trapper'&&s===skills.quarrel||
   id==='guard'&&s===skills.hammer)g.proved=true
 }else if(id==='priest'&&s===skills.bless)g.proved=true
 if(g.proved)g.emit('试炼达成',p,0,p.id)
}
export function instruction(g,p){
 return g.proved?'考验达成 · 击败守关人':relics[p.route]?.[2]
}
export function realmWave(g){
 const spec=stages[g.map],cycle=Math.floor(g.wave/3),index=g.map===8?['blade','tech','soul','saint','mage','shade'].indexOf(g.players[0].job):g.map===9?cycle%6:g.map-2
 g.theme=index
 for(const m of g.mobs){
  m.skin=index
  const boss=m.kind==='gate'
  m.hp=m.max=Math.round(m.max*(boss?spec.scale:1+index*.034)*(1+cycle*.32))
  if(boss){m.blast=55;m.pattern=0}
  if(index===1&&m.kind==='shell')m.poise+=32
  if(index===2&&m.kind==='wing')m.cd=10
  if(index===4&&m.kind==='prism')m.cd=18
 }
 if(g.map===8&&g.wave===0){
  const m=g.mobs[0];m.x=534;m.hp=m.max=365
  g.players[0].mp=100
 }
}
export function erupt(g,king,live){
 const target=live[g.tick%live.length],z=target.z,x=target.x
 if(g.map===1){
  g.hazards.push({z,ttl:57})
  if(king.phase===2)g.hazards.push({z:z<0?73:-73,ttl:78})
  king.blast=king.phase===2?123:175
  return
 }
 const kind=g.theme,turn=king.pattern++,fast=king.phase===2
 const mark=(x,z,rx,rz,ttl)=>g.hazards.push({x,z,rx,rz,ttl,total:ttl,kind})
 if(!kind||kind===5&&turn%2){
  mark(920,z,920,34,52)
  if(fast)mark(920,z>0?-62:62,920,34,84)
 }else if(kind===1||kind===5){
  for(const p of live)mark(p.x,p.z,89,52,55)
  if(fast)mark(limit(x+165*target.face,0,1840),z,82,63,76)
 }else if(kind===2){
  mark(x,z,150,55,61);mark(x+215,z,62,110,86)
 }else if(kind===3){
  mark(x-177,z,129,114,52);mark(x+177,z,129,114,52)
  if(fast)mark(x,z,58,98,90)
 }else mark(x,z,122,87,74)
 king.blast=fast?116:161
}
export function resolveHazard(g,a,live){
 if(a.kind===4&&a.ttl>8)for(const p of live)if(!p.safe&&!p.h&&!p.block&&Math.abs(a.x-p.x)<350)p.x+=limit((a.x-p.x)*.028,-2,2)
 if(--a.ttl>0)return true
 if(!a.total)g.emit('lava',{x:0,z:a.z,face:1},0)
 else g.emit('rupture',{x:a.rx>600?live[0]?.x||900:a.x,z:a.z,face:1},0,null,{color:stages[g.map].color})
 for(const p of live)if(p.h<73&&!p.safe&&!p.block&&Math.abs(p.z-a.z)<(a.rz||38)&&Math.abs(p.x-(a.x??p.x))<(a.rx||2000)){
  const damage=a.kind===5?44:32,n=Math.max(0,damage-p.ward)
  p.ward=Math.max(0,p.ward-damage)
  if(n){
   if(a.kind===2)p.stun=24
   p.hp=Math.max(0,p.hp-n);p.flash=10;p.safe=12;g.emit('hurt',p,n,p.id)
  }
 }
 return false
}
