// A top-layer dialog also works over the forge and in mobile fullscreen.
const panel=document.createElement('dialog')
panel.id='oathPrompt'
panel.setAttribute('aria-labelledby','oathTitle')
panel.setAttribute('aria-describedby','oathBody')
panel.innerHTML='<header><span>✦</span><h2 id="oathTitle"></h2></header><section id="oathBody"></section><footer><button autofocus id="abstain">取消</button><button id="proceed"></button></footer>'
document.body.append(panel)
const [heading,body,no,yes]=panel.querySelectorAll('h2,section,button')
let pending
function finish(value){
 if(!pending)return
 const done=pending;pending=null
 panel.close();done(value)
}
export const cancelPrompt=()=>finish(false)
panel.oncancel=e=>{e.preventDefault();cancelPrompt()}
no.onclick=cancelPrompt;yes.onclick=()=>finish(true)
panel.addEventListener('keydown',e=>e.stopPropagation())
export function ask(title,content,action,danger=false,notice=false){
 if(pending)return Promise.resolve(false)
 dispatchEvent(new Event('pause-input'))
 panel.classList.toggle('danger',danger)
 no.hidden=notice
 heading.textContent=title
 if(content instanceof HTMLElement)body.replaceChildren(content)
 else body.textContent=content
 yes.textContent=action
 panel.showModal()
 body.scrollTop=0;(notice?yes:no).focus({preventScroll:true})
 return new Promise(resolve=>{pending=resolve})
}
export function retreat(host){
 return host?ask('返回城镇','全队将一起离开野外，已获得的战利品会保留。','带队回城'):
 ask('离开队伍','离队后将退出野外，已获得的战利品会保留。','退出野外')
}
export function warning(){
 return ask('开启自由攻击','离开营地后可攻击其他队伍。攻击白名玩家会红名 180 秒，死亡掉装概率将升至 50%。','开启攻击',true)
}
const reconnect=document.createElement('dialog')
reconnect.id='starLink';reconnect.setAttribute('aria-label','正在重新连接')
reconnect.innerHTML='<header><span>✦</span><h2>正在重连</h2></header><section></section>'
reconnect.oncancel=e=>e.preventDefault()
document.body.append(reconnect)
let timer
export function reconnecting(seconds){
 if(reconnect.open)return
 cancelPrompt()
 dispatchEvent(new Event('pause-input'))
 reconnect.showModal()
 const end=Date.now()+seconds*1000
 const tick=()=>{
  const left=Math.ceil((end-Date.now())/1000)
  reconnect.querySelector('section').textContent=left>0?'正在恢复队伍与位置　·　约 '+left+' 秒':'等待网络恢复，席位可能已过期'
 }
 tick();timer=setInterval(tick,1000)
}
export function connected(){
 clearInterval(timer)
 reconnect.close()
}
