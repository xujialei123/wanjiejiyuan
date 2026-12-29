// Capture the real interface in a separate local account. No fixture editing.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdirSync,mkdtempSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const dir=resolve(process.env.SHOTS||'logs/dispatch-reel')
mkdirSync(dir,{recursive:true})
const account='星海旅团',password=randomBytes(12).toString('hex')
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{
 ...process.env,PORT:'0',EPOCH_ACCOUNTS:'1',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(dir+'/profiles-')
},windowsHide:true})
let page,browser
const frames=[],errors=[]
let offset=0,localAudio
const click=selector=>page.locator(selector).first().click()
const fill=async()=>{await page.fill('#name',account);await page.fill('#password',password)}
async function dress(job,name,options=[]){
 await click('#go');await click('#'+job)
 if(options.length){
  await click('#pickLook')
  for(const key of options)await click('#pick-'+key)
 }
 await page.fill('#name',name)
}
async function create(){
 await click('#create');await page.waitForSelector('#port');await click('#cut')
}
async function leave(){
 await click('#leave');await page.waitForSelector('#slot0')
}
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 page=await browser.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(18500)
 page.on('pageerror',e=>errors.push(e.message))
 // Record the local game's original cues and spoken lines through a
 // parallel sound output. No camera, microphone or system capture.
 await page.addInitScript(()=>{
  const native=AudioNode.prototype.connect
  let audio,tape,recorder
  const clips=[],spoken=[]
  AudioNode.prototype.connect=function(node,...args){
   if(node===this.context.destination){
    if(!audio){audio=this.context;tape=audio.createMediaStreamDestination()}
    if(this.context===audio)native.call(this,tape)
   }
   return native.call(this,node,...args)
  }
  window.Audio=class extends window.Audio {
   constructor(...a){
    super(...a)
    spoken.push(this)
    if(audio)audio.createMediaElementSource(this).connect(audio.destination)
   }
  }
  window.spoken=spoken
  window.rolling=async()=>{
   await audio.resume()
   recorder=new MediaRecorder(tape.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000})
   recorder.ondataavailable=e=>clips.push(e.data)
   recorder.start()
   return Date.now()*.001
  }
  window.wrap=async()=>{
   const p=new Promise(y=>recorder.onstop=y)
   recorder.stop()
   await p
   const bytes=new Uint8Array(await new Blob(clips).arrayBuffer())
   let text=''
   for(let i=0;i<bytes.length;i+=16000)text+=String.fromCharCode(...bytes.slice(i,i+16000))
   return btoa(text)
  }
 })
 await page.goto(url);await click('#register');await fill();await click('#submit')
 await page.waitForSelector('#net.online')
 await dress('soul','青岚');await create();await leave()
 await dress('mage','海月沉星');await create();await leave()
 await dress('blade','逐星而行');await create();await leave()
 assert.deepEqual(await page.locator('.role b').allTextContents(),['逐星而行','海月沉星','青岚'])
 const visible=s=>page.waitForSelector(s)
 const shot=async n=>{await wait(180);await page.screenshot({path:dir+'/'+n+'.png'})}
 const step=async(s,ms=670)=>{await click(s);await wait(ms)}
 const action=(k,ms)=>step('[data-desk="'+k+'"]',ms)
 const turn=async (target,dx,ms)=>{
  const rect=await page.locator(target).boundingBox()
  const x=rect.x+rect.width*(dx>0?.16:.82),y=rect.y+rect.height*.44
  const start=Date.now()
  await page.mouse.move(x,y);await page.mouse.down()
  for(;;){
   const u=Math.min(1,(Date.now()-start)/ms)
   await page.mouse.move(x+.5*(1-Math.cos(Math.PI*u))*rect.width*dx,y)
   if(u>=1)break
   await wait(12)
  }
  await page.mouse.up();await wait(160)
 }
 await visible('#portrait[data-ready=true]');await wait(350)
 const cdp=await page.context().newCDPSession(page)
 const record=!!process.env.FFMPEG
 if(record){
  cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
   const t=f.metadata.timestamp
   if(frames.length&&t-frames.at(-1).time<.015)return
   frames.push({time:t,raw:Buffer.from(f.data,'base64')})
  })
  offset=await page.evaluate(()=>rolling())
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }
 const spoken=async id=>page.waitForFunction(k=>window.spoken.some(a=>a.currentSrc.endsWith('/'+k+'.mp3')&&a.ended),id)
 // Everything below is driven through the same buttons and drag handlers
 // a player uses. The only persisted data is a temporary local account.
 await wait(920);await step('#slot1',1150);await shot('mage')
 await turn('#portrait',-.617,1410);await shot('rear')
 await turn('#portrait',.617,1360)
 await spoken('mage');await step('#slot2',630);await turn('#portrait',.128,990)
 await spoken('soul');await wait(250);await step('#slot0',1020);await turn('#portrait',-.29,840);await spoken('blade')
 await turn('#portrait',.166,600)
 await step('#editHero',540);await step('#closer',970);await shot('face')
 await turn('#portrait',-.256,940);await shot('side')
 await turn('#portrait',.39,1100);await wait(390)
 await step('#closer',690);await step('#back',600);await step('#portrait',530);await step('#portrait',830)
 await click('#create');await visible('#port')
 if(await page.isVisible('#chronicle[open]'))await click('#cut')
 await wait(930);await shot('city');await step('#side',1120);await shot('letters')
 await action('go',240);await visible('.sideTalk .speaker canvas')
 await spoken('post0');await wait(150);await action('take',710)
 await action('go',150);await visible('.stampFace');await wait(1240)
 for(const s of ['灯','帆','潮'])await step('[data-stamp="'+s+'"]',485)
 await action('solve',1190);await action('go',110)
 await visible('[data-desk=report]');await spoken('reply0');await action('report',1040)
 await action('receipt',1280);await shot('letter')
 await action('collect',790);await step('#dismiss',450)
 await step('#gearBag',780);await step('[data-op=book]',720);await step('[data-book=sets]',740)
 await step('[data-family="0"]',880);await shot('sets')
 await step('[data-kit=wear]',640);await visible('.turnPose canvas[data-visible]')
 await turn('.turnPose canvas',-.253,905)
 await turn('.turnPose canvas',.168,770)
 await step('#proceed',1050)
 await step('[data-kit=pin]',780);await step('[data-kit=close]',850)
 await leave();await step('#practice',780);await page.waitForSelector('#portrait',{state:'hidden'})
 await page.keyboard.press('2');await wait(310)
 const hold=async (key,ms)=>{await page.keyboard.down(key);await wait(ms);await page.keyboard.up(key)}
 await hold('d',480);await hold('j',1030);await hold('c',116);await wait(930)
 await hold('x',100);await wait(1140)
 await hold('v',100);await wait(590);await shot('strike');await wait(1010)
 await page.keyboard.press('Escape');await visible('#slot0');await wait(1050)
 if(record){
  await cdp.send('Page.stopScreencast')
  const track=await page.evaluate(()=>wrap())
  localAudio=dir+'/local.webm'
  writeFileSync(localAudio,Buffer.from(track,'base64'))
  console.log('audio bytes',track.length*.75)
 }
 assert.deepEqual(errors,[])
 console.log('PASS roster, full rotation, dialogue, street, puzzle, reply, gift, wardrobe and twin trial')
}catch(error){
 console.error(errors)
 await page?.screenshot({path:dir+'/error.png'}).catch(()=>{})
 throw error
}finally{
 await browser?.close()
 server.kill()
}
if(frames.length){
 const end=frames.at(-1).time-frames[0].time,fps=30
 console.log(frames.length,'frames',end.toFixed(2),'seconds')
 assert.ok(end>=37&&end<96)
 const skip=frames[0].time-offset
 assert.ok(skip>-.4&&skip<1.6,'audio clock '+skip)
 const enc=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
  '-ss',String(Math.max(0,skip)),'-i',localAudio,'-af','apad','-shortest','-c:a','aac','-b:a','160k','-vf','scale=1280:720:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','4','-crf','17','-movflags','+faststart',dir+'/dispatch.mp4'],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(enc,'exit')
 let j=0
 for(let i=0;i/fps<end;i++){
  const t=frames[0].time+i/fps
  while(j+1<frames.length&&frames[j+1].time<=t)j++
  if(!enc.stdin.write(frames[j].raw))await once(enc.stdin,'drain')
 }
 enc.stdin.end();assert.equal((await done)[0],0)
 console.log('PASS encoded')
}
