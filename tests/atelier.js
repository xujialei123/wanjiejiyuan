// Screenshot the shipping character preview. Also check handovers to and
// from the collar camera, and observe a complete posture change per job.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {order} from '../config/identity.js'
import {publicGame,registerQA} from './public.js'
const online=process.argv.includes('--online')
const out=resolve(process.env.SHOTS||'logs/atelier')
mkdirSync(out,{recursive:true})
const server=online?null:spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',EPOCH_ACCOUNTS:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=online?publicGame:(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,isMobile:true})
 const tap=s=>p.locator(s).first().tap()
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.setDefaultTimeout(online?25000:11000)
 await p.goto(url)
 if(online)await registerQA(p)
 await p.waitForSelector('#net.online');await tap('#go')
 await p.waitForSelector('#portrait[data-ready=true]')
 const snap=async n=>{await delay(400);await p.screenshot({path:out+'/'+n+'.png'})}
 const measure=async tag=>{
  const data=await p.locator('#portrait').evaluate(c=>{
   const values=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   const edges=[c.width,c.height,0,0]
   let bad=0,count=0,hash=0
   for(let i=0;i<values.length;i+=4){
    if(values[i+3]<171)continue
    count++
    if(values[i]<3&&values[i+1]<3&&values[i+2]<6)bad++
    const x=(i/4)%c.width,y=Math.floor(i/(4*c.width))
    if(x<edges[0])edges[0]=x;if(y<edges[1])edges[1]=y
    if(x>edges[2])edges[2]=x;if(y>edges[3])edges[3]=y
    hash=Math.imul(hash,31)^values[i]
   }
   return {edges,count,bad,hash}
  })
  assert.ok(data.count>6000&&data.bad<280,tag+' incomplete model '+JSON.stringify(data))
  assert.ok(data.edges[1]>1,tag+' head cropped '+JSON.stringify(data))
  return data.hash
 }
 const list=new Set()
 for(const job of order){
  await tap('#'+job)
  await snap(job+'-selection')
  const k=await measure(job)
  await delay(1420)
  await snap(job+'-gesture')
  assert.notEqual(await measure(job),k)
  await tap('#pickLook')
  await tap('#closer')
  await snap(job+'-bust')
  list.add(await measure(job))
  const c=p.locator('#portrait')
  for(let i=0;i<8;i++){
   await c.press('ArrowLeft');await delay(100)
   await measure(job+' rotation '+i)
   if(i===2||i===5)await snap(job+'-turn-'+i)
  }
  await tap('#headOn');await delay(580)
  assert.equal(await p.getAttribute('#closer','aria-pressed'),'true')
  await measure(job+' return to front')
  const avatar=await p.locator('#headOn canvas').evaluate(cv=>cv.getContext('2d').getImageData(64,70,1,1).data[3])
  assert.ok(avatar>200)
  await tap('#closer');await tap('#pickJobs')
  await c.tap();await delay(390);await measure(job+' strike')
  await c.press('ArrowRight');for(let i=0;i<7;i++)await c.press('ArrowRight')
 }
 assert.equal(list.size,6)
 await tap('#blade');await tap('#pickLook')
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1280,720]]){
  await p.setViewportSize({width,height})
  await tap('#pick-body-0');await tap('#pick-hair-0')
  const dims=await p.locator('.lensBar').evaluate(el=>[el.clientWidth,el.scrollWidth])
  assert.ok(dims[1]<=dims[0]+1,'lens bar clipped at '+width+': '+dims)
  await tap('#headOn')
  await snap('face-'+width);await measure('face-'+width)
  await tap('#pick-dress-0');await snap('body-'+width);await measure('body-'+width)
  assert.equal(await p.getAttribute('#portrait','data-detail'),'false')
 }
 assert.deepEqual(errors,[])
 console.log('PASS six moving full-body and detailed portraits, 48 rotations, six strikes, 5 touch layouts')
}finally{await browser?.close();server?.kill()}
