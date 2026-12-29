import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/cinema')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:['--autoplay-policy=no-user-gesture-required']})

 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 const sample=url+'/client/media/line0-0.mp3'
 for(const [range,status,n] of [['0-1',206,2],['-8',206,8],['900000-',416,0]]){
  const res=await fetch(sample,{headers:{Range:'bytes='+range}})
  assert.equal(res.status,status)
  assert.equal((await res.arrayBuffer()).byteLength,n)
 }
 await p.addInitScript(()=>{window.Audio=class extends Audio{
  constructor(...args){super(...args);window.lastVoice=this}
 }})
 await p.goto(url)
 await p.waitForSelector('#net.online')
 await p.evaluate(async()=>{
  window.cinema=await import('/client/ui/cinema.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
 })
 const durations=[]
 for(let i=0;i<4;i++){
  await p.evaluate(i=>window.cinema.playFilm(i,{job:'blade'},true),i)
  for(let j=0;j<(i===0?4:3);j++){
   await p.waitForFunction(path=>new URL(lastVoice.currentSrc).pathname.endsWith(path)&&!lastVoice.paused&&!lastVoice.muted&&lastVoice.currentTime>.42,'line'+i+'-'+j+'.mp3',{timeout:4500})
   durations.push(await p.evaluate(()=>lastVoice.duration))
   await p.screenshot({path:out+'/chapter'+i+'-'+j+'.png'})
   if(!i&&!j){
    await p.tap('#speech');assert.equal(await p.evaluate(()=>lastVoice.muted),true)
    await p.tap('#speech');assert.equal(await p.evaluate(()=>lastVoice.muted),false)
   }
   await p.tap('#advance')
  }
  assert.equal(await p.locator('#chronicle').isVisible(),false)
  await p.evaluate(i=>window.cinema.playFilm(i,{job:'blade'}),i)
  assert.equal(await p.locator('#chronicle').isVisible(),false)
 }
 assert.deepEqual(errors,[])
 console.log('13 voiced lines, pause, replay state, MP3 ranges PASS',durations)
}finally{await browser?.close();server.kill()}
