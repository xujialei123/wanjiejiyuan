import {locals,breeds} from '../config/expedition.js'
import {enemy} from './monster.js'
export function layout(g,random){
 const pool=locals[g.map]
 const pick=n=>Math.min(n-1,Math.floor(random()*n))
 g.secretAt=pick(2);g.eventAt=1-g.secretAt;g.incident=pick(6)
 const trio=pool.slice()
 if(pick(2))trio.reverse()
 g.order=trio
 g.award=0
}
function create(g,kind,x,z,breed,elite=false){
 const m=enemy([kind,x,z],g.mobs.length,g.players.length)
 const d=breeds[breed]
 m.breed=breed;m.elite=elite
 m.max=m.hp=Math.round(d.hp*(1+(g.players.length-1)*.68)*(elite?1.38:1))
 m.poise=d.poise+(elite?24:0)
 if(d.ai==='healer')m.mend=96
 g.mobs.push(m)
}
export function enterRoom(g,n,secret){
 const first=n===0,final=n===2,[a,b,c]=g.order
 g.room=(g.room||0)+1;g.secret=secret;g.open=false;g.wait=0;g.since=g.tick
 g.event=!secret&&n===g.eventAt?g.incident:null
 g.crystal=!secret&&n===g.secretAt?{x:1260,z:-64,hp:2}:null
 g.exit=null;g.bolts=[];g.hazards=[];g.units=[];g.mobs=[]
 for(const [i,p] of g.players.entries()){
  if(g.room>1)Object.assign(p,{x:304-i*55,z:i%2*37,h:0,vy:0,face:1,walk:false,cast:null,brace:0,reversal:0,riposte:0,buffer:null,dash:0,dodge:0,stun:0,stop:0,knock:0,travel:0,safe:32,chain:0,prevKeys:[]})
  p.swift=g.event===4
  if(g.event===3&&p.hp)p.ward=Math.min(160,p.ward+65)
 }
 if(secret){
  create(g,'prism',748,-27,16,true);create(g,'wing',986,35,15)
 }else if(!final){
  if(g.map===0&&first)g.mobs=g.pattern[0].map((e,i)=>enemy(e,i,g.players.length))
  else{
   create(g,'shell',635,-21,first?a:b)
   create(g,first?'wing':'prism',842,35,first?b:c,!first)
   if(!first||g.map>=2)create(g,'wing',1075,-49,first?c:a)
  }
  if(g.event===2)create(g,'prism',1262,36,1,true)
 }else{
  const group=g.pattern.at(-1)
  g.mobs=group.map((e,i)=>enemy(e,i,g.players.length))
  for(const m of g.mobs)m.x=Math.min(1510,m.x)
 }
}
export function crack(g,p,s,stone=g.crystal){
 if(!stone?.hp||s.assist)return
 const dx=(stone.x-p.x)*p.face
 if(dx>=-35&&dx<=Math.min(s.reach,340)&&Math.abs(stone.z-p.z)<60){
  stone.hp--;g.emit('echo',{...stone,h:0,face:1},0,p.id)
  if(stone===g.chime){
   if(!stone.hp){
    stone.at=g.tick
    for(const q of g.players)if(q.hp){q.ward=Math.min(160,q.ward+40);g.emit('aid',q,40,q.id,{shield:true})}
   }
   return
  }
  if(!stone.hp)g.emit('密门开启',{...stone,h:0,face:1},0,p.id)
 }
}
export function finishRoom(g,live){
 if(!g.open){
  g.open=true;g.opened=g.tick
  if(g.event===0||g.event===1||g.secret)for(const p of live){
   if(g.event===1){p.star=p.mp=100;continue}
   const gain=Math.min(p.max-p.hp,Math.ceil(p.max*.25));p.hp+=gain
   if(gain)g.emit('aid',p,gain,p.id)
  }
  g.award=g.secret?32:g.event===2?18:g.event===5?12:0
  if(g.secret)g.drops.push({kind:'cache',x:1030,z:0})
 }
 const guide=live.find(p=>p.hp&&p.id===g.leader)||live.find(p=>p.hp)
 if(!guide)return
 g.exit=guide.id
 if(g.tick-g.opened<16)return
 const hidden=g.crystal?.hp===0&&Math.abs(guide.x-1260)<99&&guide.z<-34
 if(hidden)g.next(g.wave,true)
 else if(guide.x>1680)g.next(g.wave+1)
}
