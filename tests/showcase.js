import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/showcase'),remote=process.argv.includes('--online')
const record=process.argv.includes('--record')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,phase='start'
try{
 let url=publicGame
 if(!remote){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage(record?{viewport:{width:1280,height:720}}:{viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(1);if(!remote)console.log(e.message)})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.stage==='fight')p.me=m.players[0]
 }))
 await p.addInitScript(()=>{
  window.framesLog=[]
  let drawn=false
  const original=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(i,...args){
   if(this.canvas.id==='field'&&(i.width===430&&i.height===328||i.width===1024&&i.height===1024||i.width===688&&i.height===525)&&!drawn){framesLog.push(performance.now());drawn=true;queueMicrotask(()=>drawn=false)}
   return original.call(this,i,...args)
  }
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(node,...args){
   if(node===this.context.destination){
    window.captureAudio??=this.context.createMediaStreamDestination()
    connect.call(this,window.captureAudio)
   }
   return connect.call(this,node,...args)
  }
 })
 await p.goto(url);if(remote)await registerQA(p)
 await p.waitForSelector('#net.online')
 const wait=async check=>{for(let i=0;i<220;i++){if(check())return;await sleep(20)}throw Error('timeout '+phase)}
 const btn=async s=>record?p.click(s):p.tap(s)
 const key=async k=>record?p.keyboard.press(k):btn('[data-move='+k+']')
 const shot=async n=>p.screenshot({path:out+'/'+n+'.png'})
 const extended=process.argv.includes('--full')
 for(const job of extended?['soul','tech','shade','saint']:['blade','mage']){
  phase=job
  p.setDefaultTimeout(9000)
  await btn('#go');await btn('#'+job)
  if(extended){await sleep(550);await shot(job+'-select')}
  await btn('#practice')
  await wait(()=>p.me?.job===job&&p.me.star===100)
  await sleep(420)
  await p.evaluate(rec=>{
   window.framesLog=[]
   if(rec){
    const stream=document.querySelector('#field').captureStream(50)
    stream.addTrack(window.captureAudio.stream.getAudioTracks()[0])
    window.chunks=[]
    const recorder=window.recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:8000000})
    recorder.ondataavailable=e=>chunks.push(e.data);recorder.start(500)
   }
  },record)
  if(record){
   await sleep(320)
   if(extended){
    await key('k');await sleep(750);await key('l');await sleep(990)
    for(const route of [1,2]){
     await p.keyboard.press(String(route));await sleep(245)
     await p.keyboard.down('x');await sleep(job==='tech'&&route===2?990:235);await p.keyboard.up('x')
     await sleep(900)
    }
   }else if(job==='blade'){
    await p.keyboard.down('d');await sleep(245);await p.keyboard.up('d')
    await key('k');await wait(()=>p.me.cast?.hit)
    await p.keyboard.press('Space');await wait(()=>p.me.h>24)
    await key('j');await wait(()=>p.me.cast?.id==='slash'&&p.me.cast.hit);await key('l')
    await wait(()=>p.me.cast?.id==='plunge')
   }else{
    await key('k');await wait(()=>p.me.cast?.hit);await key('l')
   }
   if(!extended){
   await sleep(1060)
   await p.keyboard.press('2');await wait(()=>p.me.route===(job==='blade'?'twin':'orbit'))
   await sleep(290);await key('x');await sleep(1350)
   await p.keyboard.press('1');await wait(()=>p.me.route===(job==='blade'?'heavy':'ruin'))
   await sleep(260);await p.keyboard.down('x');await sleep(1060);await p.keyboard.up('x');await sleep(920)
   }
   await p.keyboard.press('0');await wait(()=>!p.me.route);await sleep(300)
  }
  if(extended&&!record){
   await key('k');await wait(()=>p.me.cast?.t>=12);await shot(job+'-skill');await wait(()=>!p.me.cast)
   for(const i of [2,3]){
    const before=p.me.route
    await btn('.switches button:nth-child('+i+')')
    await wait(()=>p.me.route&&p.me.route!==before)
    await key('x');await wait(()=>p.me.cast?.t>=6);await wait(()=>!p.me.cast)
   }
  }
  await key('v');await wait(()=>p.me.cast?.ultimate)
  assert.equal(p.me.star,0)
  if(!record){
   await wait(()=>p.me.cast?.t>=(job==='blade'?17:31));await shot(job+'-windup')
   await wait(()=>p.me.cast?.t>=(job==='blade'||job==='shade'?46:42));await shot(job+'-hit')
  }
  await wait(()=>!p.me.cast&&p.me.damage>0)
  await sleep(470)
  const data=await p.evaluate(()=>{
   const x=framesLog,ds=x.slice(1).map((v,i)=>v-x[i]).sort((a,b)=>a-b)
   return [Math.round(1000*ds.length/(x.at(-1)-x[0])),Math.round(ds[Math.floor(ds.length*.95)]),visualViewport.scale]
  })
  console.log(job,'damage',p.me.damage,'draw Hz, p95 ms, zoom',data)
  assert.ok(data[0]>0);assert.equal(data[2],1)
  if(record){
   const n=await p.evaluate(()=>new Promise(r=>{recorder.onstop=()=>r(chunks.length);recorder.stop()}))
   const sizes=await p.evaluate(()=>chunks.map(c=>c.size))
   console.log('recorded bytes',sizes)
   assert.ok(sizes.reduce((a,b)=>a+b,0)>200000)
   for(let i=0;i<n;i++){
    const s=await p.evaluate(i=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',').at(-1));f.readAsDataURL(chunks[i])}),i)
    assert.equal(Buffer.from(s,'base64').length,sizes[i])
    writeFileSync(out+'/'+job+'.webm',Buffer.from(s,'base64'),{flag:i?'a':'w'})
   }
   await p.keyboard.press('Escape')
  }else await btn('#leavePad')
  await p.waitForSelector('#go')
 }
 assert.equal(errors.length,0)
 console.log('PASS')
}catch(e){console.error('failure',phase,remote?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
