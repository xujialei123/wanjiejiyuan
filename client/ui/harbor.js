import {jobs,routes,stages} from '/config/game.js'
import {visit,showJourney,marker} from './journey.js'
import {towns,realms,gates,npcX,residents,quests} from '/config/realms.js'
import {inventory} from './armory.js'
import {rating} from '/config/armory.js'
import {art,actor} from '../animation/actors.js'
import {text} from './hud.js'
import {star} from '../animation/astral.js'
let emit,room,near
const walkers=new Map()
export function setEmitter(fn){emit=fn}
export function receiveWalker(m){
 const w=walkers.get(m.id)||{x:m.x,y:m.y,travel:0}
 w.dest=m;walkers.set(m.id,w)
}
let x=609,y=562,face=1,travel=0,aim=null
const buttons=new Set()
addEventListener('keydown',e=>{
 if(!document.querySelector('#port')||document.querySelector('dialog[open]'))return
 if(['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){buttons.add(e.code);aim=null}
 if(e.code==='KeyE'&&!e.repeat)near?.()
})
addEventListener('keyup',e=>buttons.delete(e.code))
addEventListener('blur',()=>buttons.clear())
export function port(scene,state,id,button){
 if(room!==state.code+state.area){
  room=state.code+state.area;walkers.clear();aim=null;x=635+state.players.findIndex(q=>q.id===id)*87;y=596
 }
 const me=state.players.find(p=>p.id===id),host=id===state.host
 const list=state.players.map(q=>'<div class="crew"><span>'+q.name+'</span><small>'+jobs[q.job].name+'</small><b>'+(!q.online?'离线':state.host===q.id?'队长':q.ready?'就绪':'整备')+'</b></div>').join('')
 const t=towns[state.area],j=inventory()?.journal
 const spots=[...gates,...npcX],buttonsAt=spots.map((at,i)=>{
  const k=i-2
  const label=i<2?stages[t.gates[i]].name:(marker(j,k)+residents[k][0])
  return '<button class="place '+(i<2?'door':'resident')+'" id="'+(i<2?'gate'+t.gates[i]:'npc'+k)+'" style="left:'+at/12.8+'%"><span>'+label+'</span></button>'
 }).join('')
 const track=quests.findIndex((q,i)=>j?.active[i]!=null)
 const refresh=()=>{
  const journal=inventory()?.journal
  if(!journal)return
  const i=quests.findIndex((q,n)=>journal.active[n]!=null)
  document.querySelector('#tasks').textContent=i<0?'任务手记':quests[i].title+' '+journal.active[i]+'/'+quests[i].goal
  residents.forEach(([label],n)=>document.querySelector('#npc'+n+' span').textContent=marker(journal,n)+label)
 }
 scene('lobby','<div class="harbor"><div class="street"><canvas id="port" width="1280" height="720"></canvas>'+buttonsAt+'</div>'+
 '<div class="location"><small>'+t.region+'　/　'+t.name+'</small><h2>'+me.name+'</h2><b>'+(routes[me.route]?.name||jobs[me.job].name)+'　战力 '+rating(me.job,me.gear)+'</b></div>'+
 '<div class="crewList"><small>房间号　<span class="number">'+state.code+'</span></small>'+list+'</div>'+
 '<div class="portActions">'+button('leave','离队')+button('tasks',track>=0?quests[track].title+' '+j.active[track]+'/'+quests[track].goal:'任务手记')+
 button('gearBag','角色 · 包裹')+button('regions','切换城镇','primary')+(state.gate?button('returnGate','回到入口'):'')+
 '</div><div class="walkTip">点击人物交谈　·　走到两侧入口进本　·　E 互动</div></div>')
 function walk(at,done){buttons.clear();aim={x:at,y:548,done}}
 visit(state,id,emit,walk,refresh)
 const place=i=>{
  if(state.gate)return showJourney('gate')
  walk(spots[i],()=>{
   if(i>=2)showJourney('npc',i-2)
   else if(host)emit('gate',{map:t.gates[i]})
   else document.querySelector('.walkTip').textContent='请等待队长带队进入副本'
  })
 }
 document.querySelectorAll('.place').forEach((el,i)=>el.onclick=()=>place(i))
 near=()=>place(spots.reduce((a,v,i)=>Math.abs(x-v)<Math.abs(x-spots[a])?i:a,0))
 document.querySelector('#tasks').onclick=()=>showJourney('tasks')
 document.querySelector('#regions').onclick=()=>showJourney('areas')
 if(state.gate)document.querySelector('#returnGate').onclick=()=>showJourney('gate')
 const canvas=document.querySelector('#port'),c=canvas.getContext('2d',{alpha:false})
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect()
  aim={x:(e.clientX-r.left)/r.width*1280,y:Math.min(640,Math.max(517,(e.clientY-r.top)/r.height*720))}
 }
 let last=0,transmit=0,lastX=-1,lastY=-1
 function paint(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(paint)
  if(document.hidden||document.querySelector('dialog[open]')||now-last<30)return
  const dt=Math.min(.068,(now-last)/1000);last=now
  const moveX=aim?aim.x-x:buttons.has('KeyD')-buttons.has('KeyA')
  const moveY=aim?aim.y-y:buttons.has('KeyS')-buttons.has('KeyW')
  const d=Math.hypot(moveX,moveY),speed=d?(aim?Math.min(d,dt*430):dt*328)/d:0
  if(aim&&d<3){
   const done=aim.done;aim=null
   if(done){emit('walk',{x:Math.round(x),y:Math.round(y),face,arrive:true});done()}
  }
  if(moveX)face=moveX>0?1:-1
  const old=x,z=y
  x=Math.max(68,Math.min(1210,x+speed*moveX));y=Math.max(505,Math.min(649,y+speed*moveY))
  const dist=Math.hypot(x-old,y-z);travel+=dist
  if(state.players.length>1&&now-transmit>105&&(x!==lastX||y!==lastY)){
   emit('walk',{x:Math.round(x),y:Math.round(y),face});lastX=x;lastY=y;transmit=now
  }
  const image=state.area?art[realms[state.area-1]]:art.harbor
  if(image.naturalWidth)c.drawImage(image,0,0,image.naturalWidth,image.naturalHeight*.496,0,0,1280,720)
  else {c.fillStyle='#192e50';c.fillRect(0,0,1280,720)}
  for(const [i,at] of gates.entries()){
   c.save();c.translate(at,384)
   const light=stages[t.gates[i]].color||['#74edff','#ff9c67'][i]
   const aura=c.createRadialGradient(0,0,6,0,0,96)
   aura.addColorStop(0,'#ffffffe6');aura.addColorStop(.38,light+'c5');aura.addColorStop(1,'#15134347')
   c.scale(1,1.51);c.fillStyle=aura;c.beginPath();c.arc(0,0,83,0,7);c.fill()
   for(let k=0;k<3;k++){
    c.strokeStyle=k===1?'#fff5d5':light;c.lineWidth=k===1?2:4
    c.setLineDash(k===1?[38,5]:[11,7]);c.lineDashOffset=now*(k===1?.06:-.04)
    c.beginPath();c.arc(0,0,73+k*6,0,7);c.stroke()
   }
   c.restore()
   for(let k=0;k<8;k++)star(c,at+Math.cos(k*.8+now*.001)*77,384+Math.sin(k*.8+now*.001)*124,7,'gold',now*.002)
  }
  for(const [n,at] of npcX.entries()){
   const img=art.residents,bob=2*Math.sin(now*.003+n)
   c.save();if(!state.area)c.translate(0,29)
   c.fillStyle='#160f2866';c.beginPath();c.ellipse(at,489,48,9,0,0,7);c.fill()
   if(img.naturalWidth){
    const w=img.naturalWidth/2
    c.drawImage(img,n%2*w,n>1?w:0,w,w-2,at-89,315+bob,178,178-bob)
   }
   c.restore()
  }
  for(let i=0;i<14;i++)star(c,45+i*89,442-(now*.026+i*61)%316,3+i%4,'gold',i+now*.001)
  for(const [i,q] of state.players.entries()){
   const mine=q.id===id
   const w=walkers.get(q.id)
   let step=0
   if(w){
    const dx=(w.dest.x-w.x)*.42,dy=(w.dest.y-w.y)*.42
    step=Math.hypot(dx,dy);w.x+=dx;w.y+=dy;w.travel+=step
   }
   c.save();c.translate(mine?x:w?.x??475+i*122,mine?y:w?.y??560)
   c.fillStyle='#32162b62';c.beginPath();c.ellipse(0,0,66,13,0,0,7);c.fill()
   text(c,q.name,0,-193,18,mine?'#fff5b4':'#dcffff')
   actor(c,{...q,id:'port'+q.id,x:0,z:0,h:0,hp:1,dash:0,dodge:0,walk:mine?dist>.1:step>.3,face:mine?face:w?.dest.face||1,travel:mine?travel:w?.travel||0,cast:null,stun:0},now,now*.06,true)
   c.restore()
  }
 }
 requestAnimationFrame(paint)
}
