import {home,select,lobby,scene} from './ui/page.js'
import {render} from './world.js'
import {receive,frameState,resetPlayback} from './animation/playback.js'
import {resetActors} from './animation/actors.js'
import {events,clearFx} from './vfx.js'
import {muted,unlock,tone,toggle} from './audio/sound.js'
const $=s=>document.querySelector(s)
function resize(){document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1280,innerHeight/720))}
resize();addEventListener('resize',resize)
for(let i=0;i<56;i++){
 const dot=document.createElement('i')
 dot.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s'
 $('#dust').append(dot)
}
let id,ws,state,job=localStorage.job==='mage'?'mage':'blade',join=false,solo=false,timer
const held=new Set()
function notify(s){clearTimeout(timer);$('#notice').textContent=s;timer=setTimeout(()=>$('#notice').textContent='',2600)}
function send(type,data={}){
 if(ws.readyState===1)ws.send(JSON.stringify({type,...data}))
 else notify('服务器断开，正在重新连接')
}
function connect(){
 ws=new WebSocket('ws://'+location.host+'/room')
 ws.onopen=()=>{
  $('#net').className='online';$('#net').textContent='星港已连接'
  if(sessionStorage.seat)send('resume',{token:sessionStorage.seat})
 }
 ws.onclose=()=>{
  held.clear();$('#net').className='';$('#net').textContent='正在重连…';setTimeout(connect,900)
 }
 ws.onmessage=e=>{
  const msg=JSON.parse(e.data)
  if(msg.type==='identity'){id=msg.id;sessionStorage.seat=msg.token}
  if(msg.type==='error'){solo=false;notify(msg.text)}
  if(msg.type==='reset'){sessionStorage.removeItem('seat');state=null;held.clear();home()}
  if(msg.type!=='state')return
  const enter=state?.stage!==msg.stage
  state=msg
  if(msg.stage==='fight'){
   if(enter){scene('fight');clearFx();resetPlayback();resetActors();held.clear()}
   receive(msg,performance.now());events(msg.game.events,id)
  }else{
   held.clear()
   if(solo){solo=false;send('start')}
   else lobby(msg,id)
  }
 }
}
home();connect()
function soundIcon(){$('#audio').textContent=muted?'×':'♪'}
soundIcon()
document.addEventListener('click',event=>{
 const btn=event.target.closest('button')?.id
 if(!btn)return
 unlock()
 if(btn==='audio'){toggle();soundIcon();return}
 tone('click')
 const name=$('#name')?.value??localStorage.explorer??''
 const code=$('#code')?.value.trim()||''
 if(btn==='full'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();return}
 if(btn==='go'||btn==='join'){join=btn==='join';select(join,job,name,'')}
 if(btn==='blade'||btn==='mage'){job=btn;select(join,job,name,code)}
 if(btn==='back')home()
 if(['create','enter','solo'].includes(btn)){
  if(btn==='enter'&&!/^\d{6}$/.test(code))return notify('请输入六位房间号')
  localStorage.job=job;localStorage.explorer=name
  solo=btn==='solo';send(btn==='enter'?'join':'create',{job,name,code})
 }
 if(['ready','start','leave','equip'].includes(btn))send(btn)
})
const sync=()=>send('keys',{keys:[...held]})
const map={KeyA:'a',KeyW:'w',KeyD:'d',KeyS:'s',Space:' ',KeyJ:'j',KeyK:'k',KeyL:'l',ShiftLeft:'shift',ShiftRight:'shift'}
function key(e){
 if(state?.stage!=='fight'||e.repeat)return
 if(e.code==='Escape'&&e.type==='keydown'){
  held.clear();sync()
  if(confirm('退出当前房间？本房间的界器会丢失。'))send('leave')
  return
 }
 const k=map[e.code]
 if(!k)return
 e.preventDefault()
 if(e.type==='keydown')held.add(k);else held.delete(k)
 sync()
}
addEventListener('keydown',key);addEventListener('keyup',key)
addEventListener('blur',()=>{held.clear();if(state?.stage==='fight')sync()})
setInterval(()=>{if(held.size&&state?.stage==='fight'&&ws.readyState===1)sync()},400)
function frame(t){if(state?.stage==='fight')render(frameState(t),id,t);requestAnimationFrame(frame)}
requestAnimationFrame(frame)
