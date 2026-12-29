import {jobs,routes,stages} from '/config/game.js'
import {rating} from '/config/armory.js'
import {art,actor} from '../animation/actors.js'
import {text} from './hud.js'
import {star,glow} from '../animation/astral.js'
let emit,room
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
 if(e.code==='KeyE'&&!e.repeat)document.querySelector(x<410?'#gearBag':'#portal')?.click()
})
addEventListener('keyup',e=>buttons.delete(e.code))
addEventListener('blur',()=>buttons.clear())
export function port(scene,state,id,choices,button){
 if(room!==state.code){
  room=state.code;walkers.clear();aim=null;x=475+state.players.findIndex(q=>q.id===id)*122;y=560
 }
 const me=state.players.find(p=>p.id===id),host=id===state.host,map=state.map||0
 const list=state.players.map(q=>'<div class="crew"><span>'+q.name+'</span><small>'+jobs[q.job].name+'</small><b>'+(!q.online?'离线':state.host===q.id?'队长':q.ready?'就绪':'整备')+'</b></div>').join('')
 const maps=stages.map((s,i)=>'<button id="map'+i+'" class="'+(map===i?'picked':'')+'" '+(host?'':'disabled')+'>'+s.name+'</button>').join('')
 scene('lobby','<div class="harbor"><canvas id="port" width="1280" height="720"></canvas>'+
 '<div class="location"><small>星河边境　/　星港</small><h2>'+me.name+'</h2><b>'+(routes[me.route]?.name||jobs[me.job].name)+'　战力 '+rating(me.job,me.gear)+'</b></div>'+
 '<div class="crewList"><small>房间号　<span class="number">'+state.code+'</span></small>'+list+'</div>'+
 button('forgePoint','◇　铁匠铺','stop')+button('portal','✦　远征星门','stop')+
 '<div class="dispatch"><small>远征目的地　·　'+(host?'队长选关':'等待队长选关')+'</small><div>'+maps+'</div><p>'+stages[map].tip+'</p>'+(choices||'<small>通关任意试炼，解锁两条转职路线</small>')+'</div>'+
 '<div class="portActions">'+button('leave','离开星港')+button('gearBag','角色 · 包裹')+
 (host?button('start','出发　'+stages[map].name,'primary'):button('ready',me.ready?'取消准备':'准备就绪','primary'))+
 '</div><div class="walkTip">点击地面移动　·　W A S D　/　E 互动</div></div>')
 const canvas=document.querySelector('#port'),c=canvas.getContext('2d',{alpha:false})
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect()
  aim={x:(e.clientX-r.left)/r.width*1280,y:Math.min(640,Math.max(517,(e.clientY-r.top)/r.height*720))}
 }
 document.querySelector('#forgePoint').onclick=()=>document.querySelector('#gearBag').click()
 document.querySelector('#portal').onclick=()=>{
  const d=document.querySelector('.dispatch')
  d.classList.toggle('focus')
  d.scrollIntoView({block:'nearest'})
 }
 let last=0,transmit=0,lastX=-1,lastY=-1
 function paint(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(paint)
  if(document.hidden||document.querySelector('dialog[open]')||now-last<30)return
  const dt=Math.min(.068,(now-last)/1000);last=now
  const moveX=aim?aim.x-x:buttons.has('KeyD')-buttons.has('KeyA')
  const moveY=aim?aim.y-y:buttons.has('KeyS')-buttons.has('KeyW')
  const d=Math.hypot(moveX,moveY),speed=d?(aim?Math.min(d,dt*328):dt*328)/d:0
  if(aim&&d<3)aim=null
  if(moveX)face=moveX>0?1:-1
  const old=x,z=y
  x=Math.max(68,Math.min(1210,x+speed*moveX));y=Math.max(505,Math.min(649,y+speed*moveY))
  const dist=Math.hypot(x-old,y-z);travel+=dist
  if(state.players.length>1&&now-transmit>105&&(x!==lastX||y!==lastY)){
   emit('walk',{x:Math.round(x),y:Math.round(y),face});lastX=x;lastY=y;transmit=now
  }
  if(art.harbor.naturalWidth)c.drawImage(art.harbor,0,0,1254,625,0,0,1280,720)
  else {c.fillStyle='#192e50';c.fillRect(0,0,1280,720)}
  glow(c,1214,307,97,128,'blade',.45+.2*Math.sin(now*.004))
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
   text(c,q.name,0,-203,18,mine?'#fff5b4':'#dcffff')
   actor(c,{...q,id:'port'+q.id,x:0,z:0,h:0,hp:1,dash:0,dodge:0,walk:mine?dist>.1:step>.3,face:mine?face:w?.dest.face||1,travel:mine?travel:w?.travel||0,cast:null,stun:0},now,now*.06,true)
   c.restore()
  }
 }
 requestAnimationFrame(paint)
}
