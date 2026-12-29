// Real touch events. Count model and street redraws instead of display vsync.
// This test is intentionally local and never uses existing character files.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const dir=resolve(process.env.SHOTS||'logs/street-render')
mkdirSync(dir,{recursive:true})
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{
 ...process.env,PORT:'0',EPOCH_ACCOUNTS:'0',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(dir+'/profiles-')
},windowsHide:true})
let page,browser
const errors=[]
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
 const width=Number(process.env.WIDTH||844),height=width<500?844:390
 const rate=Number(process.env.CPU_RATE||3)
 page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:Number(process.env.DPR||2)})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',q=>console.log('unavailable',new URL(q.url()).pathname,q.failure().errorText))
 page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,180))})
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Emulation.setCPUThrottlingRate',{rate})
 await page.addInitScript(({inspect,drop})=>{
  window.paintSamples=[];window.target=''
  window.loss=[]
  const get=HTMLCanvasElement.prototype.getContext
  const canvases=new WeakSet()
  HTMLCanvasElement.prototype.getContext=function(...args){
   const ctx=get.apply(this,args)
   if(args[0]==='webgl2'&&ctx&&drop)window.gl=ctx
   if(!canvases.has(this)){
    canvases.add(this)
    for(const ev of ['webglcontextlost','webglcontextrestored','contextlost','contextrestored']){
     this.addEventListener(ev,e=>loss.push([this.id||args[0],ev,~~performance.now(),e.statusMessage]))
    }
   }
   return ctx
  }
  const {drawImage,fillText}=CanvasRenderingContext2D.prototype
  window.townChecks=[]
  let next=false,n=0,probe
  if(inspect){
   probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
   probe.canvas.width=probe.canvas.height=72
   CanvasRenderingContext2D.prototype.fillText=function(s,...args){
    if(this.canvas.id==='port'&&s==='旅者1')next=true
    return fillText.call(this,s,...args)
   }
  }
  let pending=false
  CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
   if(target&&this.canvas.id===target&&!pending){
    pending=true
    paintSamples.push(performance.now())
    queueMicrotask(()=>pending=false)
   }
   const value=drawImage.call(this,source,...args)
   if(next&&this.canvas.id==='port'&&source instanceof HTMLCanvasElement){
    next=false
    if(++n%8===0&&!this.isContextLost()&&!probe.isContextLost()){
     probe.clearRect(0,0,72,72)
     drawImage.call(probe,source,...(args.length===8?args.slice(0,4):[0,0,source.width,source.height]),0,0,72,72)
     const data=probe.getImageData(0,0,72,72).data
     let count=0
     for(let j=3;j<data.length;j+=4)if(data[j]>120)count++
     townChecks.push([~~performance.now(),source.width,count])
    }
   }
   return value
  }
 },{inspect:!!process.env.INSPECT,drop:!!process.env.DROP})
 const tap=s=>page.locator(s).first().tap()
 await page.goto(url);await page.waitForSelector('#net.online')
 await tap('#go');await tap('#soul');await page.waitForSelector('#portrait[data-ready=true]')
 const contact=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1}]})
 const sample=async(id,label,action)=>{
  await page.evaluate(id=>{window.target=id;window.paintSamples=[]},id)
  const profile=process.env.PROFILE==='1'
  if(profile){await cdp.send('Profiler.enable');await cdp.send('Profiler.start')}
  await action()
  if(profile){
   const {profile:{nodes}}=await cdp.send('Profiler.stop')
   const hits=new Map()
   for(const node of nodes){
    const key=node.callFrame.functionName+' '+node.callFrame.columnNumber
    hits.set(key,(hits.get(key)||0)+node.hitCount)
   }
   console.log([...hits].sort((a,b)=>b[1]-a[1]).slice(0,8))
   await cdp.send('Profiler.disable')
  }
  const data=await page.evaluate(()=>{
   target=''
   const trim=paintSamples.filter(t=>t-paintSamples[0]>=700)
   const d=trim.slice(1).map((t,i)=>t-trim[i]).sort((a,b)=>a-b)
   const p=r=>Math.round(d[Math.floor(r*d.length)])
   return {draws:trim.length,hz:Math.round(d.length*1e3/(trim.at(-1)-trim[0])),p50:p(.5),p95:p(.95),p99:p(.99),over100:d.filter(x=>x>100).length}
  })
  console.log(label,JSON.stringify(data))
  assert.ok(data.hz>0&&data.draws>25,'animation must keep painting')
 }
 const spin=async()=>{
  const b=await page.locator('#portrait').boundingBox()
  const x=b.x+.485*b.width,y=b.y+b.height*.48
  await contact('Start',x,y)
  const start=Date.now()
  while(Date.now()-start<4800){
   const t=(Date.now()-start)/1000
   await contact('Move',x+b.width*.38*Math.sin(t*2.7),y)
   await wait(6)
  }
  await contact('End')
 }
 console.log({width,height,rate})
 await wait(1100);await sample('portrait','full turn',spin)
 await wait(240);await tap('#pickLook');await tap('#closer');await wait(700)
 await sample('portrait','close turn',spin)
 const renderer=await page.getAttribute('#portrait','data-renderer')
 console.log('studio',renderer)
 if(process.env.SOFT)assert.equal(renderer,'canvas')
 if(process.env.GL)assert.equal(renderer,'webgl2')
 await page.screenshot({path:dir+'/detail.png'})
 await tap('#closer');await wait(400);await tap('#create');await tap('#cut')
 const stick=await page.locator('#stick').boundingBox()
 assert.ok(stick)
 const x=stick.x+stick.width*.5,y=stick.y+stick.height*.5
 if(process.env.DROP)await page.evaluate(()=>{
  const ext=window.gl?.getExtension('WEBGL_lose_context')
  if(!ext)throw Error('Missing context')
  setTimeout(()=>ext.loseContext(),1300)
  setTimeout(()=>ext.restoreContext(),3330)
  setTimeout(()=>document.querySelector('#port').dispatchEvent(new Event('contextrestored')),3890)
 })
 const trips=Math.min(8,Math.max(1,Number(process.env.TRIPS)||1))
 for(let trip=0;trip<trips;trip++)for(const sign of [-1,1]){
  await contact('Start',x,y);await contact('Move',x+sign*stick.width*.437,y)
  await sample('port',sign<0?'west':'east',()=>wait(trip?9580:sign<0?4275:7500))
  await contact('End')
  await page.screenshot({path:dir+'/'+(sign>0?'east':'west')+'.png'})
 }
 // Reset the 2D context's state while retaining its size and current tier.
 // In real browsers an OS-induced reset also discards the transform.
 await page.locator('#port').evaluate(v=>v.width=v.width)
 await wait(340)
 const scene=await page.locator('#port').evaluate(v=>({size:[v.width,v.height],holder:v.getBoundingClientRect().toJSON(),
  transform:v.getContext('2d').getTransform().toJSON().a,loss:loss.filter(row=>row[0]!=='2d')}))
 console.log('street',scene)
 if(process.env.CONTINUOUS)assert.deepEqual(scene.loss,[],'unexpected interruption during normal touch input')
 if(process.env.INSPECT){
  const checks=await page.evaluate(()=>townChecks)
  const failed=checks.filter(q=>q[2]<70)
  console.log('costume checks',checks.length,'bad',failed.length,failed.slice(0,4),'last',checks.slice(-3))
  assert.ok(checks.length>=14&&failed.length===0)
 }
 await tap('#leave')
 await page.waitForSelector('#portrait[data-ready=true]')
 await wait(850)
 const again=await page.getAttribute('#portrait','data-renderer')
 console.log('on return',again)
 assert.equal(scene.transform,scene.size[0]/1280,'restored scene scale')
 if(process.env.GL)assert.equal(again,'webgl2')
 if(process.env.SOFT)assert.equal(again,'canvas')
 assert.deepEqual(errors,[])
}finally{
 await browser?.close()
 server.kill()
}
