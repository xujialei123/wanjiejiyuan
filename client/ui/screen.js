export function initScreen(){
 const root=document.documentElement,top=document.querySelector('#full'),fight=document.createElement('button')
 fight.id='battleScreen';fight.setAttribute('aria-label','战斗全屏')
 document.body.append(fight)
 const panel=document.createElement('dialog')
 panel.id='install'
 panel.innerHTML='<h3>全屏游玩</h3><p>当前浏览器没有进入全屏。请在系统浏览器中打开游戏，横屏游玩。</p><p>iPhone 或 iPad　用 Safari 打开，点共享 → 添加到主屏幕 → 作为网页 App 打开，再从桌面启动。</p><p>安卓　用 Chrome 打开，点菜单 → 添加到主屏幕或安装应用。</p><small>公网版请用同一账号登录。旧玩家先在原浏览器注册并绑定角色，再从桌面启动。局域网版按浏览器保存。</small><p><button>知道了</button></p>'
 panel.querySelector('button').onclick=()=>panel.close()
 document.body.append(panel)
 const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
 const active=()=>document.fullscreenElement||document.webkitFullscreenElement
 function sync(){
  const yes=active()
  top.textContent=yes?'退出全屏':standalone()?'已全屏':'⛶ 全屏'
  fight.textContent=yes?'缩小':'全屏'
  fight.hidden=!yes&&!!standalone()
  top.hidden=fight.hidden
  if(!yes)try{screen.orientation?.unlock?.()}catch{}
  dispatchEvent(new Event('resize'))
 }
 async function toggle(){
  try{
   if(active())return await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   const request=root.requestFullscreen||root.webkitRequestFullscreen
   if(!request)return panel.showModal()
   await request.call(root,{navigationUI:'hide'})
   if(document.body.classList.contains('touch'))try{await screen.orientation?.lock?.('landscape')}catch{}
  }catch{if(!active()&&!panel.open)panel.showModal()}
 }
 top.onclick=toggle;fight.onclick=toggle
 document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync)
 window.visualViewport?.addEventListener('resize',()=>dispatchEvent(new Event('resize')))
 sync()
}
