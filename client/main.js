import {acceptHero,clearSelection,loadHeroes,loaded,submittedName} from './ui/characters.js'
import {say,silence} from './audio/dialogue.js'
import {playFilm,stopFilm,filmOwner} from './ui/cinema.js'
import {ask,retreat,cancelPrompt,reconnecting,connected} from './ui/prompt.js'
import {rules} from '/config/game.js'
import {fieldUi} from './ui/frontier.js'
import {dismiss,journeyError,journalUpdate} from './ui/journey.js'
import {initScreen} from './ui/screen.js'
import {districts} from '/config/expedition.js'
import {realms} from '/config/realms.js'
import {receiveWalker,setEmitter} from './ui/harbor.js'
import {acceptBag,openBag,closeBag,bagError} from './ui/armory.js'
import {guardGestures} from './ui/gestures.js'
import {prediction} from './animation/prediction.js'
import {controller,touch} from './ui/touch.js'
import {jobs,branches} from '/config/game.js'
import {home,select,lobby,scene} from './ui/page.js'
import {render} from './world.js'
import {receive,frameState,resetPlayback} from './animation/playback.js'
import {resetActors,loadArt,wardrobe} from './animation/actors.js'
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
let id,ws,state,job='blade',waitingForNames=false,shopping=false,join=false,solo=false,timer
const held=new Set()
function release(){held.clear();pad.reset();if(state?.stage==='fight'&&ws.readyState===1)sync()}
addEventListener('pause-input',release)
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
   job=loadHeroes(msg)
   if(!state&&!recovering&&!msg.takeover&&(waitingForNames||$('#name')))select(join,job,$('#code')?.value||'')
   waitingForNames=false
   $('#net').className='online';$('#net').textContent='星港已连接'
  }
  if(msg.type==='account'){
   filmOwner(msg.name)
   if(msg.takeover){recovering=true;takingOver=msg.replaced}
   if(msg.replaced&&!msg.takeover)notify('登录成功 · 其他设备已下线')
   let btn=$('#logout')
   if(!btn){btn=document.createElement('button');btn.id='logout';$('#stage').append(btn)}
   btn.textContent=msg.name+'　·　退出登录'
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
   job=msg.job;acceptHero(msg)
  }
  if(msg.type==='fieldNotice')notify(msg.text)
  if(msg.type==='walk')receiveWalker(msg)
  if(msg.type==='ore')events([{...msg,by:id,face:1,h:0}],id)
  if(msg.type==='drop')events([{...msg,type:'loot',by:id,face:1,h:0}],id)
  if(msg.type==='bag'){acceptBag(msg.bag);journalUpdate()}
  if(msg.type==='error'){solo=shopping=false;if(!bagError(msg.text)&&!journeyError(msg.text))notify(msg.text)}
  if(msg.type==='reset'){stopFilm();cancelPrompt();connected();if(recovering)notify('未找到原席位，请重新进入游戏');recovering=false;fieldUi();dismiss();closeBag();sessionStorage.removeItem('seat');state=null;held.clear();pad.reset();home()}
  if(msg.type!=='state')return
  if(recovering){connected();recovering=false;resetPlayback();resetActors();clearFx();notify(takingOver?'原设备已下线 · 已接回角色':'重连成功 · 已同步位置');takingOver=false;if(msg.stage==='lobby')msg.resume=true}
  if(state&&state.stage!==msg.stage)cancelPrompt()
  fieldUi(msg,id,send)
  if(msg.outdoor||msg.game?.wild||msg.stage==='lobby'){loadArt('wilds');loadArt('overland');loadArt('soil')}
  if(msg.stage==='lobby'||msg.map===1)loadArt('harbor')
  if(msg.stage==='lobby'){
   loadArt('items')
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
   local.receive(msg.players.find(q=>q.id===id),msg.game.tick,now)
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
home();connect()
function soundIcon(){$('#audio').textContent=muted?'×':'♪'}
soundIcon()
document.addEventListener('click',async event=>{
 const btn=event.target.closest('button')?.id
 if(!btn)return
 unlock()
 if(btn==='titleVoice'||btn==='jobVoice'){say(btn==='titleVoice'?'start':job,true);return}
 if(btn==='audio'){toggle();if(muted)silence();soundIcon();return}
 tone('click')
 const name=submittedName(job,$('#name')?.value||'')
 const code=$('#code')?.value.trim()||''
 if(btn==='go'||btn==='join'){
  join=btn==='join';say('start')
  if(loaded())select(join,job,'')
  else{waitingForNames=true;notify('正在同步角色…')}
 }
 if(Object.hasOwn(jobs,btn)){job=btn;select(join,job,code);say(job)}
 if(btn==='back'){silence();home()}
 if(btn.startsWith('path_')){send('route',{id:btn.slice(5)||null});return}
 if(btn==='gearBag'||btn==='pursuit')openBag(state.players.find(q=>q.id===id),send,state,btn==='pursuit')
 if(['create','enter','practice','prepare'].includes(btn)){
  const target=event.target.closest('button')
  silence();await wardrobe
  if(!target.isConnected||state)return
  shopping=btn==='prepare'
  if(btn==='enter'&&!/^\d{6}$/.test(code))return notify('请输入六位房间号')
  solo=btn==='practice';send(btn==='enter'?'join':'create',{job,name,code,save:localStorage['save_'+job],training:btn==='practice'})
 }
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
 if(['ready','start','leave','equip','town'].includes(btn))send(btn)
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
