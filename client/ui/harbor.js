import {catalog} from '/config/codex.js'
import {trailhead} from '/config/wild.js'
import {partyLimit} from '/config/unlocks.js'
import {townStick} from './touch.js'
import {itinerary} from '/config/voyage.js'
import {chapterName} from './voyage.js'
import {jobs,routes,stages} from '/config/game.js'
import {visit,showJourney,marker} from './journey.js'
import {towns,realms,gates,npcX,residents,quests} from '/config/realms.js'
import {inventory} from './armory.js'
import {rating} from '/config/armory.js'
import {street,resident} from '../animation/street.js'
import {chronicle} from '/config/expedition.js'
import {actor} from '../animation/actors.js'
import {text} from './hud.js'
import {star} from '../animation/astral.js'
let emit,room,near
const walkers=new Map()
export function setEmitter(fn){emit=fn}
export function receiveWalker(m){
 const w=walkers.get(m.id)||{x:m.x,y:m.y,travel:0}
 w.dest=m;walkers.set(m.id,w)
}
let cam=1280,x=1920,y=562,face=1,travel=0,aim=null
const buttons=new Set()
addEventListener('keydown',e=>{
 if(!document.querySelector('#port')||document.querySelector('dialog[open]'))return
 if(['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){buttons.add(e.code);aim=null}
 if(e.code==='KeyE'&&!e.repeat)near?.()
})
addEventListener('keyup',e=>buttons.delete(e.code))
addEventListener('blur',()=>buttons.clear())
addEventListener('pause-input',()=>{buttons.clear();aim=null})
export function port(scene,state,id,button){
 if(state.resume||!document.querySelector('#port')||room!==state.code+state.area){
  room=state.code+state.area;walkers.clear();aim=null;cam=1280;x=1920+state.players.findIndex(q=>q.id===id)*87;y=596;face=1
  for(const q of state.street||[]){
   if(q.id===id){x=q.x;y=q.y;face=q.face;cam=Math.max(0,Math.min(2560,x-640))}
   else receiveWalker(q)
  }
 }
 const me=state.players.find(p=>p.id===id),host=id===state.host
 const list=state.players.map(q=>'<div class="crew"><span>'+q.name+'</span><small>'+jobs[q.job].name+'</small><b>'+(!q.online?'离线':state.host===q.id?'队长':q.ready?'就绪':'整备')+'</b></div>').join('')
 const t=towns[state.area],j=inventory()?.journal
 const limit=partyLimit(state)
 const gateLabel=k=>(k>limit?'锁 · ':k===limit?'◆ ':'✓ ')+stages[k].name
 const start=performance.now()-(state.townTime||0)*1000
 const spots=[...gates,...npcX,853,2980],buttonsAt=spots.map((at,i)=>{
  const k=i-2
  const label=i>5?'记忆泉':i<2?gateLabel(t.gates[i]):(marker(j,k)+residents[k][0])
  return '<button class="place '+(i<2?t.gates[i]>limit?'door sealed':'door':i>5?'spring':'resident')+'" id="'+(i<2?'gate'+t.gates[i]:i>5?'well'+(i-6):'npc'+k)+'" style="left:'+(at-cam)/12.8+'%"><span>'+label+'</span></button>'
 }).join('')
 const track=quests.findIndex((q,i)=>j?.active[i]!=null)
 function pin(){
  const el=document.querySelector('#pursuit'),b=inventory()
  if(!el)return
  const focus=b?.target&&catalog(me.job).find(q=>q.id===b.target)
  el.hidden=!focus
  if(focus)el.textContent=(Object.hasOwn(b.codex||{},focus.id)?'✓ ':'☆ ')+focus.name+'　·　'+towns[focus.area].name
 }
 const refresh=()=>{
  pin()
  const journal=inventory()?.journal
  if(!journal)return
  const i=quests.findIndex((q,n)=>journal.active[n]!=null)
  document.querySelector('#tasks').textContent=i<0?'任务手记':quests[i].title+' '+journal.active[i]+'/'+quests[i].goal
  document.querySelector('#plot').textContent='✦ '+chapterName(journal)
  residents.forEach(([label],n)=>document.querySelector('#npc'+n+' span').textContent=marker(journal,n)+label)
 }
 scene('lobby','<div class="harbor"><div class="street"><canvas id="port" width="1280" height="720"></canvas>'+buttonsAt+'</div>'+
 '<div class="location"><small id="district">'+t.region+'　/　'+t.name+'</small><h2>'+me.name+'</h2><b>'+(routes[me.route]?.name||jobs[me.job].name)+'　战力 '+rating(me.job,me.gear)+'</b></div>'+
 '<div class="crewList"><small>房间号　<span class="number">'+state.code+'</span></small>'+list+'</div>'+
 button('plot','✦ '+chapterName(j),'plot')+'<button id="pursuit" hidden></button>'+'<div class="portActions">'+button('leave',state.players.length>1?'离队':'换角色')+button('tasks',track>=0?quests[track].title+' '+j.active[track]+'/'+quests[track].goal:'任务手记')+
 button('gearBag','角色 · 包裹')+button('wild','野外','wildBtn')+button('regions','切换城镇','primary')+(state.gate?button('returnGate','回到入口'):'')+
 '</div><div class="walkTip">'+button('west','◂ 西街记忆泉')+button('middle','中心广场')+button('east','东街记忆泉 ▸')+'</div></div>')
 pin()
 function walk(at,done){buttons.clear();aim={x:at,y:548,done}}
 visit(state,id,emit,walk,refresh)
 const place=i=>{
  if(state.gate)return showJourney('gate')
  if(i<2&&t.gates[i]>limit)return showJourney('areas')
  walk(spots[i],()=>{
   if(i>5){emit('discover');showJourney('memory',i-6);return}
   if(i>=2)showJourney('npc',i-2)
   else if(host)emit('gate',{map:t.gates[i]})
   else showJourney('areas')
  })
  if(i>=2&&i<6)aim.npc=i-2
 }
 document.querySelector('#wild').onclick=()=>{
  if(state.gate)return showJourney('gate')
  if(!host)return showJourney('field')
  walk(trailhead,()=>emit('fieldGate'))
 }
 document.querySelector('#plot').onclick=()=>showJourney('voyage')
 const labels=Array.from(document.querySelectorAll('.place'))
 document.querySelector('#west').onclick=()=>place(6)
 document.querySelector('#east').onclick=()=>place(7)
 document.querySelector('#middle').onclick=()=>walk(1920)
 labels.forEach((el,i)=>el.onclick=()=>place(i))
 near=()=>place(spots.reduce((a,v,i)=>Math.abs(x-v)<Math.abs(x-spots[a])?i:a,0))
 document.querySelector('#tasks').onclick=()=>showJourney('tasks')
 document.querySelector('#regions').onclick=()=>showJourney('areas')
 if(state.gate)document.querySelector('#returnGate').onclick=()=>showJourney('gate')
 const canvas=document.querySelector('#port'),c=canvas.getContext('2d',{alpha:false})
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect()
  const px=cam+(e.clientX-r.left)/r.width*1280,py=(e.clientY-r.top)/r.height*720
  const at=spots.findIndex((v,i)=>Math.abs(px-v)<(i<2?88:52)&&py>300&&py<514)
  if(at>=0)return place(at)
  aim={x:Math.min(3772,Math.max(68,cam+(e.clientX-r.left)/r.width*1280)),y:Math.min(640,Math.max(517,(e.clientY-r.top)/r.height*720))}
 }
 const people=[]
 let lastMove=0,stroll=false
 let cheap=false,late=0,frames=0
 let district=-1,previousCam=-1,last=0,transmit=0,lastX=-1,lastY=-1
 function paint(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(paint)
  if(document.hidden||document.querySelector('dialog[open]')||now-last<(aim||buttons.size||townStick.power?13:30))return
  if(aim||buttons.size||townStick.power){
   if(now-last>27)late++
   if(++frames===54){
    frames=0
    const next=late>=12||cheap&&late>1
    late=0
    if(cheap!==next){
     cheap=next
     const scale=cheap?.75:1
     canvas.width=1280*scale;canvas.height=720*scale;c.setTransform(scale,0,0,scale,0,0)
    }
   }
  }
  const dt=Math.min(.068,(now-last)/1000);last=now
  for(let n=0;n<4;n++){
   const pos=people[n]=itinerary(n,(now-start)/1000,state.area)
   spots[n+2]=pos.x
  }
  if(aim?.npc!=null)aim.x=spots[aim.npc+2]
  const stick=townStick.power
  if(stick)aim=null
  const moveX=stick?townStick.x:aim?aim.x-x:buttons.has('KeyD')-buttons.has('KeyA')
  const moveY=stick?townStick.y:aim?aim.y-y:buttons.has('KeyS')-buttons.has('KeyW')
  const d=Math.hypot(moveX,moveY),speed=d?(aim?Math.min(d,dt*430):dt*381*(stick||1))/d:0
  if(aim&&d<(aim.npc!=null?47:3)){
   const {done,npc}=aim;aim=null
   if(done){emit('walk',{x:Math.round(x),y:Math.round(y),face,arrive:true,npc});done()}
  }
  if(Math.abs(moveX)>.07)face=moveX>0?1:-1
  const old=x,z=y
  x=Math.max(68,Math.min(3772,x+speed*moveX));y=Math.max(505,Math.min(649,y+speed*moveY))
  const dist=Math.hypot(x-old,y-z)
  const slow=!!stick&&stick<(stroll?.54:.45)
  if(stroll!==slow){travel*=slow?90/148:148/90;stroll=slow}
  if(dist&&now-lastMove>140)travel=0
  if(dist)lastMove=now
  travel+=dist
  if(!document.querySelector('dialog[open]')&&now-transmit>105&&(x!==lastX||y!==lastY)){
   emit('walk',{x:Math.round(x),y:Math.round(y),face});lastX=x;lastY=y;transmit=now
  }
  cam=Math.round(Math.max(0,Math.min(2560,x-640)))
  if(cam!==previousCam){
   previousCam=cam
   labels.forEach((el,i)=>{
    if(i>=2&&i<6)return
    const u=spots[i]-cam,pos=i<2?Math.max(116,Math.min(1164,u)):u
    el.style.left=pos/12.8+'%'
    // Tabbing to a spring outside the camera used to scroll the street itself.
    if(i>=6){
     const tab=pos<38||pos>1242?-1:0
     if(el.tabIndex!==tab)el.tabIndex=tab
    }
    if(i<2){
     const key=(pos===u?'':i===0?'◂ ':'')+gateLabel(t.gates[i])+(pos!==u&&i===1?' ▸':'')
     if(el.firstChild.textContent!==key)el.firstChild.textContent=key
    }
   })
   const section=Math.floor(x/1280)
   if(district!==section){
    district=section
    document.querySelector('#district').textContent=t.name+'　/　'+chronicle[state.area][district]
   }
  }
  let lastLabel=-200
  for(const [n,p] of people.entries()){
   const el=labels[n+2],u=p.x-cam
   const left=Math.round(Math.max(66+148*n,Math.min(1214-148*(3-n),u)))
   const pos=Math.max(lastLabel+144,left)
   lastLabel=pos
   const off=Math.abs(u-pos)>80
   if(el._pos!==pos){el.style.left=pos/12.8+'%';el._pos=pos}
   const side=off?(u<pos?'west':'east'):''
   if(el.dataset.side!==side)el.dataset.side=side
  }
  c.save();c.translate(-cam,0)
  street(c,state.area,cam,now,inventory()?.journal?.voyage,cheap)
  for(const [i,at] of gates.entries()){
   if(at<cam-125||at>cam+1405)continue
   c.save();c.translate(at,384)
   if(t.gates[i]>limit){
    c.fillStyle='#192439dc';c.strokeStyle='#a5afc7';c.lineWidth=4
    c.beginPath();c.ellipse(0,0,81,120,0,0,Math.PI*2);c.fill();c.stroke()
    c.beginPath();c.arc(0,-11,16,Math.PI,2*Math.PI);c.stroke()
    c.fillStyle='#c9d2dc';c.fillRect(-24,-11,48,38);c.fillStyle='#223049';c.fillRect(-3,1,6,14)
    c.restore();continue
   }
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
  for(const [n,p] of people.entries())if(p.x>cam-122&&p.x<cam+1402)resident(c,n,p.x,now,p,x)
  for(const [i,q] of state.players.entries()){
   const mine=q.id===id
   const w=walkers.get(q.id)
   let step=0
   if(w){
    const dx=(w.dest.x-w.x)*.42,dy=(w.dest.y-w.y)*.42
    step=Math.hypot(dx,dy);w.x+=dx;w.y+=dy;w.travel+=step
   }
   c.save();c.translate(mine?x:w?.x??1920+i*87,mine?y:w?.y??560)
   c.fillStyle='#32162b62';c.beginPath();c.ellipse(0,0,66,13,0,0,7);c.fill()
   text(c,q.name,0,-204,18,mine?'#fff5b4':'#dcffff')
   actor(c,{...q,light:cheap,inTown:true,stroll:mine&&stroll,id:'port'+q.id,x:0,z:0,h:0,hp:1,dash:0,dodge:0,walk:mine?dist>.1:step>.3,face:mine?face:w?.dest.face||1,travel:mine?travel:w?.travel||0,cast:null,stun:0},now,now*.06,!mine)
   c.restore()
  }
  c.restore()
 }
 requestAnimationFrame(paint)
}
