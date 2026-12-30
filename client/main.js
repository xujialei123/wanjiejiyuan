import {acceptHero,acceptOutfit,clearSelection,loadHeroes,updateList} from './ui/characters.js'
import {showReport} from './ui/report.js'
import {characterMenu} from './ui/roster.js'
import {silence} from './audio/dialogue.js'
import {playFilm,stopFilm,filmOwner,filmRole} from './ui/cinema.js'
import {ask,retreat,cancelPrompt,reconnecting,connected} from './ui/prompt.js'
import {rules} from '/config/game.js'
import {fieldUi} from './ui/frontier.js'
import {showJourney,dismiss,journeyError,journalUpdate,journeyNotice} from './ui/journey.js'
import {initScreen} from './ui/screen.js'
import {districts} from '/config/expedition.js'
import {realms} from '/config/realms.js'
import {receiveWalker,setEmitter} from './ui/harbor.js'
import {acceptBag,openBag,closeBag,bagError} from './ui/armory.js'
import {guardGestures} from './ui/gestures.js'
import {prediction} from './animation/prediction.js'
import {controller,touch} from './ui/touch.js'
import {branches} from '/config/game.js'
import {lobby,scene} from './ui/page.js'
import {render} from './world.js'
import {receive,frameState,resetPlayback} from './animation/playback.js'
import {resetActors,loadArt} from './animation/actors.js'
import {events,clearFx} from './vfx.js'
import {muted,unlock,tone,toggle} from './audio/sound.js'
guardGestures()
let local=prediction(),lastPad=0,uiDirty=false
const $=s=>document.querySelector(s)
function resize(){document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1280,innerHeight/720))}
resize();addEventListener('resize',resize)
for(let i=0;i<56;i++){
 const dot=document.createElement('i')
 dot.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s'
 $('#dust').append(dot)
}
let id,ws,state,shopping=false,solo=false,timer
const held=new Set()
function release(){held.clear();pad.reset();if(state?.stage==='fight'&&ws.readyState===1)sync()}
addEventListener('pause-input',release)
addEventListener('open-letter',({detail})=>{
 if(!document.getElementById('port'))return
 send('post',{op:'read',id:detail})
 showJourney('mail',detail)
})
async function leaveFight(){
 release()
 if(state?.game?.wild){
  if(await retreat(state.host===id))state.host===id?send('fieldAction',{op:'return'}):send('leave')
  return
 }
 if(state?.game?.training||await ask('退出当前战斗','你将离开队伍，本次未完成的进度会重置。','退出战斗',true))send('leave')
}
const pad=controller(()=>{if(state?.stage==='fight'&&ws.readyState===1)sync()},(type,data)=>type==='exit'?leaveFight():send(type,data))
initScreen()
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
addEventListener('orientationchange',release)
function notify(s){clearTimeout(timer);$('#notice').textContent=s;timer=setTimeout(()=>$('#notice').textContent='',2600)}
function send(type,data={}){
 if(ws.readyState===1)ws.send(JSON.stringify({type,...data}))
 else notify('服务器断开，正在重新连接')
}
setEmitter(send)
const menu=characterMenu({scene,notify,launch(type,data,id){
 if(state||recovering||ws.readyState!==1){notify('正在恢复连接，请稍后重试');return false}
 shopping=id==='prepare';solo=id==='practice'
 send(type,data)
 return true
}})
let recovering=false,retry=0,takingOver=false
function connect(){
 clearTimeout(retry)
 const endpoint=new URL('room',location.href)
 endpoint.protocol=location.protocol==='https:'?'wss:':'ws:'
 ws=new WebSocket(endpoint)
 ws.onopen=()=>{
  if(sessionStorage.seat){recovering=true;send('resume',{token:sessionStorage.seat})}
  else {connected();recovering=false}
 }
 ws.onclose=async event=>{
  menu.unlock()
  silence()
  stopFilm()
  if(event.code===4002){
   clearTimeout(retry);sessionStorage.removeItem('seat');clearSelection();recovering=false
   cancelPrompt();connected();held.clear();pad.reset();closeBag()
   $('#net').className='';$('#net').textContent='已在其他设备登录'
   await ask('账号已在其他设备登录','本设备已下线。新设备可以继续操作角色。若不是你本人登录，请尽快联系管理员。','返回登录',false,true)
   location.replace('./');return
  }
  if(event.code===4001){
   sessionStorage.removeItem('seat');connected()
   notify('当前角色已在另一窗口恢复连接')
   location.reload();return
  }
  if(sessionStorage.seat){recovering=true;reconnecting(rules.grace)}
  held.clear();pad.reset();$('#net').className='';$('#net').textContent='正在重连…'
  if(location.protocol==='https:'||$('#logout')){
   try{if((await fetch('session',{cache:'no-store',signal:AbortSignal.timeout(3500)})).status===401){location.reload();return}}catch{}
  }
  retry=setTimeout(connect,1400)
 }
 ws.onmessage=e=>{
  const msg=JSON.parse(e.data)
  if(msg.type==='account'||msg.type==='local'){
   // An expiring seat can still produce a reset after the account arrives.
   // Keep the preferred slot even when resume fails.
   loadHeroes(msg)
   if(!state&&!recovering&&!msg.takeover)menu.show()
   $('#net').className='online';$('#net').textContent='星港已连接'
  }
  if(msg.type==='account'){
   filmOwner(msg.name)
   if(msg.takeover){recovering=true;takingOver=msg.replaced}
   if(msg.replaced&&!msg.takeover)notify('登录成功 · 其他设备已下线')
   let btn=$('#logout')
   if(!btn){btn=document.createElement('button');btn.id='logout';$('#stage').append(btn)}
   btn.innerHTML='<span></span>退出登录'
   btn.firstElementChild.textContent=msg.name
   btn.onclick=async()=>{
    try{
     if(!(await fetch('logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).ok)throw Error()
     sessionStorage.removeItem('seat');clearSelection();localStorage.removeItem('explorer');location.replace('./')
    }catch{notify('退出失败，请重新尝试')}
   }
   if(sessionStorage.claimCount!=null){notify('已绑定 '+sessionStorage.claimCount+' 个旧角色');sessionStorage.removeItem('claimCount')}
  }
  if(msg.type==='identity'){
   local=prediction();id=msg.id;sessionStorage.seat=msg.token
   filmRole(msg,menu.fresh());acceptHero(msg,menu.fresh())
  }
  if(msg.type==='outfit'){
   acceptOutfit(msg);menu.show();notify('角色修改已保存')
  }
  if(msg.type==='postNotice'&&!journeyNotice(msg)&&!bagError(msg.text))notify(msg.text)
  if(msg.type==='fieldNotice')notify(msg.text)
  if(msg.type==='walk')receiveWalker(msg)
  if(msg.type==='ore')events([{...msg,by:id,face:1,h:0}],id)
  if(msg.type==='drop')events([{...msg,type:'loot',by:id,face:1,h:0}],id)
  if(msg.type==='bag'){acceptBag(msg.bag);journalUpdate()}
  if(msg.type==='error'){menu.unlock();solo=shopping=false;if(!bagError(msg.text)&&!journeyError(msg.text))notify(msg.text)}
  if(msg.type==='reset'){stopFilm();cancelPrompt();connected();if(recovering)notify('未找到原席位，请重新进入游戏');recovering=false;fieldUi();dismiss();closeBag();sessionStorage.removeItem('seat');state=null;solo=shopping=false;held.clear();pad.reset();updateList(msg);menu.show()}
  if(msg.type!=='state')return
  if(recovering){connected();recovering=false;resetPlayback();resetActors();clearFx();notify(takingOver?'原设备已下线 · 已接回角色':'重连成功 · 已同步位置');takingOver=false;if(msg.stage==='lobby')msg.resume=true}
  if(state&&state.stage!==msg.stage)cancelPrompt()
  fieldUi(msg,id,send)
  if(msg.outdoor||msg.game?.wild||msg.stage==='lobby'){loadArt('wilds');loadArt('overland');loadArt('soil')}
  if(msg.stage==='lobby'||msg.map===1)loadArt('harbor')
  if(msg.stage==='lobby'){
   loadArt('items');loadArt('stations')
   loadArt(districts[msg.area])
   if(msg.area)loadArt(realms[msg.area-1])
  }
  if(msg.gate&&msg.map<8){
   if(msg.game?.crystal||msg.game?.secret)loadArt('sanctum')
  }
  if(msg.map>=2&&(msg.gate||msg.stage==='fight')){
   loadArt(realms[msg.map>=8?(msg.game?.theme||0)>>1:(msg.map-2)>>1])
  }
  // Job portraits share the same atlas as the in-world avatars.
  const enter=state?.stage!==msg.stage
  const restart=!enter&&msg.stage==='fight'&&msg.game.tick<state.game.tick
  const newRoom=msg.stage==='fight'&&(msg.game.room!==state?.game?.room||msg.game.zone!==state?.game?.zone||msg.game.pocket!==state?.game?.pocket)
  const arrived=msg.stage==='lobby'&&!msg.gate&&!msg.resume&&!solo&&!shopping&&(!state||msg.area!==state.area)
  if(msg.stage!=='lobby'||msg.gate||arrived)stopFilm()
  state=msg
  if(msg.stage==='fight'){
   if(enter||restart||newRoom){
    dismiss();closeBag();scene('fight');clearFx();resetPlayback();resetActors();if(enter||restart){held.clear();pad.reset();lastPad=0}
    local=prediction()
    if(newRoom)sync()
   }
   const now=performance.now()
   local.receive(msg.players.find(q=>q.id===id),msg.game.tick,now,msg.game.mobs)
   uiDirty=true
   receive(msg,now);events(msg.game.events,id)
  }else{
   held.clear();if(enter||msg.stage!=='lobby')pad.reset()
   if(solo){solo=false;send('start')}
   else {lobby(msg,id);if(arrived)playFilm(msg.area,msg.players.find(q=>q.id===id));if(shopping){shopping=false;openBag(msg.players.find(q=>q.id===id),send,msg)}}
  }
 }
}
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
scene('roster','<div class="opening"><img src="client/ui/star.svg" alt="">正在读取角色…</div>');connect()
function soundIcon(){$('#audio').textContent=muted?'×':'♪'}
soundIcon()
document.addEventListener('click',async event=>{
 const btn=event.target.closest('button')?.id
 if(!btn)return
 unlock()
 if(btn==='audio'){toggle();if(muted)silence();soundIcon();return}
 tone('click')
 if(menu.act(event.target.closest('button')))return
 if(/^report[0-3]$/.test(btn)&&state){showReport(state,Number(btn.slice(-1)));return}
 if(btn.startsWith('path_')){send('route',{id:btn.slice(5)||null});return}
 if(btn==='gearBag'||btn==='pursuit')openBag(state.players.find(q=>q.id===id),send,state,btn==='pursuit')
 if((btn==='start'||btn==='ready')&&state?.outdoor){
  const button=event.target.closest('button')
  if(button.disabled)return
  const label=button.textContent
  button.disabled=true;button.textContent='载入野外…'
  try{
   await Promise.all(['soil','overland'].map(key=>{
    const img=loadArt(key)
    if(img.complete&&!img.naturalWidth)img.src=img.src.split('&')[0]+'&retry='+Date.now()
    return img.decode()
   }))
  }catch{button.disabled=false;button.textContent='加载失败 · 重试';return}
  if(!button.isConnected||!state?.outdoor)return
  button.textContent=label;button.disabled=false
 }
 if(btn==='ready'||btn==='start')send(btn,{ticket:state?.ticket})
 else if(['leave','equip','town'].includes(btn))send(btn)
})
function sync(){
 const keys=[...new Set([...held,...pad.keys()])]
 send('keys',{keys,seq:local.input(keys,performance.now())})
}
const map={KeyA:'a',KeyW:'w',KeyD:'d',KeyS:'s',Space:' ',KeyJ:'j',KeyK:'k',KeyL:'l',KeyX:'x',KeyC:'c',KeyF:'f',KeyV:'v',ShiftLeft:'shift',ShiftRight:'shift'}
function key(e){
 if(document.querySelector('dialog[open]')||state?.stage!=='fight'||e.repeat||ws.readyState!==1)return
 if(e.code==='Escape'&&e.type==='keydown'){
  e.preventDefault()
  leaveFight()
  return
 }
 if(state.game.training&&e.type==='keydown'){
  if(e.code==='KeyT'){send('spar');return}
  if(e.code==='KeyR'){send('resetPractice');return}
  if(/^Digit[012]$/.test(e.code)){
   const current=state.players.find(p=>p.id===id)
   send('route',{id:branches(current.job)[Number(e.key)-1]||null});return
  }
 }
 const k=map[e.code]
 if(!k)return
 e.preventDefault()
 if(e.type==='keydown')held.add(k);else held.delete(k)
 sync()
}
addEventListener('keydown',key);addEventListener('keyup',key)
addEventListener('blur',release)
setInterval(()=>{if((held.size||pad.keys().length)&&state?.stage==='fight'&&ws.readyState===1)sync()},400)
let lastDraw=0
function frame(t){
 requestAnimationFrame(frame)
 if(state?.stage!=='fight'||document.hidden||t-lastDraw<10)return
 lastDraw=t
 const now=performance.now()
 if(touch&&uiDirty&&(!lastPad||now-lastPad>=49)){
  pad.update(state,id);lastPad=now;uiDirty=false
 }
 const view=frameState(now)
 const players=view.players.map(p=>p.id===id?local.paint(state.players.find(q=>q.id===id),now):p)
 render({...view,players},id,now)
}
requestAnimationFrame(frame)
