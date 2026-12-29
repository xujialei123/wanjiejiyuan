import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser
const remote=process.argv.includes('--online')
const lag=process.argv.includes('--delay')
let phase='init'
try{
 let url
 if(remote)url=publicGame
 else{
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0'},windowsHide:true})
  server.stderr.pipe(process.stderr)
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(45000)
 const errors=[]
 p.on('pageerror',()=>errors.push(1))
 await p.addInitScript(delay=>{
  const data=window.bench={raf:[],gaps:[],response:[],draws:[],paints:[],scale:[]}
  const native=window.WebSocket
  const send=native.prototype.send
  if(delay)native.prototype.send=function(s){setTimeout(()=>{if(this.readyState===1)send.call(this,s)},delay)}
  const setter=Object.getOwnPropertyDescriptor(native.prototype,'onmessage')
  Object.defineProperty(native.prototype,'onmessage',{...setter,set(cb){
   setter.set.call(this,e=>{
    const receive=()=>{
     const m=JSON.parse(e.data)
     if(m.stage==='fight'){
      const now=performance.now()
      data.compression=this.extensions
      if(data.last)data.gaps.push(now-data.last)
      data.last=now
      if(m.players[0].walk&&data.input&&!data.ack){data.ack=now;data.response.push(now-data.input)}
     }
     cb.call(this,e)
    }
    if(delay&&data.pauseUntil>performance.now())setTimeout(receive,delay+data.pauseUntil-performance.now())
    else if(delay)setTimeout(receive,delay);else receive()
   })
  }})
  const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
  let drawn=false
  ctx.drawImage=function(image,...args){
   if(this.canvas.id==='field'&&(image.width===430&&image.height===328||image.width===1024&&image.height===1024||image.width===688&&image.height===525)&&!drawn){
    drawn=true;queueMicrotask(()=>drawn=false)
    data.draws.push(performance.now())
    const x=this.getTransform().e*1280/this.canvas.width
    if(data.paused)data.paused.push(x)
    if(data.input&&x>326&&!data.shown){data.shown=performance.now();data.paints.push(data.shown-data.input)}
   }
   return draw.call(this,image,...args)
  }
  addEventListener('keydown',e=>{if(e.code==='KeyD')data.input=performance.now()},true)
  visualViewport.addEventListener('resize',()=>data.scale.push(visualViewport.scale))
  requestAnimationFrame(function tick(t){if(document.querySelector('[data-scene=fight]'))data.raf.push(t);requestAnimationFrame(tick)})
 },lag?70:0)
 phase='page'
 await p.goto(url)
 const t0=Date.now()
 if(remote)await registerQA(p)
 phase='connect'
 await p.waitForSelector('#net.online')
 console.log('connected ms',Date.now()-t0)
 phase='assets'
 await p.waitForLoadState('load')
 await p.waitForFunction(()=>performance.getEntriesByType('resource').filter(x=>/\.(png|webp)/.test(x.name)).length>=5)
 const loaded=await p.evaluate(()=>performance.getEntriesByType('resource').filter(x=>/\.(png|webp)/.test(x.name)).map(x=>[x.name.split('/').pop(),x.transferSize,Math.round(x.duration)]))
 console.log('image requests [file, bytes, ms]',JSON.stringify(loaded))
 console.log('ready ms',Date.now()-t0)
 phase='menu'
 await p.touchscreen.tap(420,65);await sleep(80);await p.touchscreen.tap(420,65)
 phase='practice'
 await p.tap('#go');await p.tap('#practice');await p.waitForSelector('#stick')
 await sleep(600)
 const guarded=await p.evaluate(()=>{
  const canvas=document.querySelector('#field')
  return !canvas.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true}))&&
   [canvas,document.querySelector('[data-move=j]'),document.querySelector('#stick')].every(e=>getComputedStyle(e).touchAction==='none')
 })
 if(!guarded)throw Error('gestures')
 await p.keyboard.down('d');await sleep(330);await p.keyboard.up('d')
 await p.keyboard.down('j');await p.keyboard.down('k');await p.keyboard.down('l')
 await sleep(3200)
 for(const k of ['j','k','l'])await p.keyboard.up(k)
 phase='zoom'
 for(const pt of [[430,150],[430,150],[425,150],[425,150]]){
  await p.touchscreen.tap(...pt);await sleep(85)
 }
 await p.locator('[data-move=j]').tap();await p.locator('[data-move=j]').tap()
 await sleep(400)
 await p.mouse.dblclick(424,140)
 const results=await p.evaluate(()=>{
  const {raf,gaps,response,paints,scale,draws,compression}=window.bench
  const times=raf.slice(1).map((t,i)=>t-raf[i])
  function stats(list){const sorted=list.slice().sort((a,b)=>a-b);return [.5,.95,1].map(q=>Math.round(sorted[Math.ceil(sorted.length*q)-1]))}
  return {compression,renderHz:Math.round(1000*(draws.length-1)/(draws.at(-1)-draws[0])),frames:stats(times),snapshots:stats(gaps),keyToAck:response.map(Math.round),keyToPaint:paints.map(Math.round),maxZoom:Math.max(visualViewport.scale,...scale),zoom:visualViewport.scale}
 })
 console.log(JSON.stringify(results),'page errors',errors.length)
 if(lag){
  phase='stall'
  await p.tap('#pad .switches button:last-child')
  await sleep(500)
  await p.evaluate(()=>{bench.paused=[];bench.pauseUntil=performance.now()+410})
  await p.keyboard.down('d')
  await sleep(105)
  await p.keyboard.up('d')
  await sleep(255)
  const path=await p.evaluate(()=>bench.paused)
  console.log('stall test x',path.map(Math.round))
  if(!path.length||Math.max(...path)<340||path.at(-1)<Math.max(...path)-5)throw Error('reverted during stall')
  await sleep(450)
 }
 await p.tap('#leavePad')
 if(errors.length||results.maxZoom>1.01||!results.keyToPaint.length||!results.compression.includes('permessage-deflate')||lag&&!(results.keyToPaint[0]<results.keyToAck[0]))throw Error('check failed')
}catch(e){console.error('Failed at',phase,e.name);process.exitCode=1}
finally{await browser?.close();server?.kill()}
