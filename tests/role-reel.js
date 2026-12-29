// Capture the real interface in a separate local account. No fixture editing.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdirSync,mkdtempSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const dir=resolve(process.env.SHOTS||'logs/role-reel')
mkdirSync(dir,{recursive:true})
const account='星海旅团',password=randomBytes(12).toString('hex')
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{
 ...process.env,PORT:'0',EPOCH_ACCOUNTS:'1',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(dir+'/profiles-')
},windowsHide:true})
let page,browser
const frames=[],errors=[]
const click=selector=>page.locator(selector).first().click()
async function checkSkin(label){
 const stats=await page.locator('#portrait').evaluate(c=>{
  const data=c.getContext('2d').getImageData(0,0,c.width,Math.round(c.height*.52)).data
  let bad=0,painted=0
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<180)continue
   painted++
   if(data[i]<3&&data[i+1]<3&&data[i+2]<6)bad++
  }
  return {bad,painted}
 })
 assert.ok(stats.painted>1400&&stats.bad<240,label+' portrait '+JSON.stringify(stats))
}
const snap=async n=>{await wait(250);await page.screenshot({path:dir+'/'+n+'.png'});await checkSkin(n)}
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
 page.setDefaultTimeout(11000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url);await click('#register');await fill();await click('#submit')
 await page.waitForSelector('#net.online')
 await dress('soul','青岚',['body-0','tone-1','hair-2','iris-3','dye-3','dress-2'])
 await create();await leave()
 await dress('mage','海月沉星',['hair-1','color-3','iris-2','dress-2','dye-4'])
 await create();await leave()
 await dress('blade','逐星而行')
 await create();await click('#gearBag');await click('[data-op=wear]')
 await page.waitForSelector('[data-op=remove]');await click('[data-op=close]');await leave()
 await click('#logout');await page.waitForSelector('#register');await fill()
 await page.locator('#password').blur()
 const cdp=await page.context().newCDPSession(page)
 const record=!!process.env.FFMPEG
 if(record){
  cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
   const t=f.metadata.timestamp
   if(frames.length&&t-frames.at(-1).time<.020)return
   frames.push({time:t,raw:Buffer.from(f.data,'base64')})
  })
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }
 await wait(720);await click('#submit')
 await page.waitForSelector('#slot0[aria-pressed=true]')
 assert.deepEqual(await page.locator('.role b').allTextContents(),['逐星而行','海月沉星','青岚'])
 await page.waitForSelector('#portrait[data-ready=true]')
 await wait(980);await snap('arrival')
 await click('#slot1');await wait(1200);await snap('roster')
 const rect=await page.locator('#portrait').boundingBox()
 const x=rect.x+rect.width*.46,y=rect.y+rect.height*.5
 await page.mouse.move(x,y);await page.mouse.down()
 for(let i=1;i<=38;i++){
  const t=(1-Math.cos(i/38*Math.PI))*.5
  await page.mouse.move(x+258*t,y);await wait(20)
 }
 await wait(330)
 for(let i=1;i<=36;i++){
  const t=(1+Math.cos(i/36*Math.PI))*.5
  await page.mouse.move(x+258*t,y);await wait(21)
 }
 await page.mouse.up();await wait(290)
 await page.mouse.click(x,y)
 await wait(1150);await click('#slot2');await wait(980)
 await click('#slot0');await wait(420);await click('#create')
 await page.waitForSelector('#port')
 if(await page.isVisible('#chronicle[open]'))await click('#cut')
 await wait(500);await page.keyboard.down('d');await wait(780);await page.keyboard.up('d')
 await wait(340);await page.keyboard.down('a');await wait(580);await page.keyboard.up('a')
 await wait(400);await leave();await wait(600)
 await click('#go');await wait(550);await click('#shade');await wait(820);await snap('create')
 await click('#pickRoutes');await wait(1170);await click('#path-trapper');await wait(1200);await snap('route')
 await click('#pickLook');await wait(470)
 for(const key of ['body-0','hair-2','color-1','dye-1','dress-2']){
  await click('#pick-'+key);await wait(490)
 }
 await snap('style')
 await page.locator('#name').focus();await page.keyboard.insertText('霜行');await wait(850)
 await click('#create');await page.waitForSelector('#port');await wait(970);await click('#cut');await wait(1000)
 assert.equal(await page.innerText('.location h2'),'霜行')
 await leave();await wait(1220)
 assert.equal(await page.locator('.role').count(),4)
 if(record)await cdp.send('Page.stopScreencast')
 await page.setViewportSize({width:844,height:390});await click('#slot2');await snap('wide')
 await page.setViewportSize({width:390,height:844});await wait(150);await snap('phone')
 await page.setViewportSize({width:1280,height:720});await wait(650);await snap('four')
 for(let i=0;i<12;i++){
  const k=i%4
  await click('#slot'+k)
  await page.setViewportSize(i%2?{width:1280,height:720}:{width:390,height:844})
  for(const at of [100,150,180]){
   await wait(at)
   await checkSkin('replay '+i+' '+at)
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS login with 3 heroes, rotate and cast, enter, walk, preview advancements, design new character, return to 4')
}finally{
 await browser?.close()
 server.kill()
}
if(frames.length){
 const end=frames.at(-1).time-frames[0].time,fps=30
 console.log(frames.length,'frames',end.toFixed(2),'seconds')
 assert.ok(end>=15&&end<65)
 const enc=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
  '-an','-vf','scale=1280:720:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','4','-crf','17','-movflags','+faststart',dir+'/roles.mp4'],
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
