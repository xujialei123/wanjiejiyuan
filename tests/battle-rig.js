// Compare the local and remote actor paths in the same poses. Isolate
// their actual last costume draw from particles and prior ghost layers.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {actions} from '../tools/motion-audit.js'
const out=resolve(process.env.SHOTS||'logs/battle-rig')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(key,...args){
   const ctx=get.call(this,key,...args)
   if(key==='webgl2'&&ctx)window.battleGL=ctx
   return ctx
  }
 })
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1280" height="720"></canvas></body>');document.close()})
 const report=await p.evaluate(async ({all,soft})=>{
  const {actor,wardrobe,resetActors}=await import('/client/animation/actors.js')
  const {order,pack,design}=await import('/config/identity.js')
  const {skills,rules}=await import('/config/game.js')
  await wardrobe
  const cv=document.createElement('canvas'),W=cv.width=430,H=cv.height=328
  const c=cv.getContext('2d',{willReadFrequently:true})
  const layer=document.createElement('canvas')
  layer.width=W;layer.height=H
  const smooth=layer.getContext('2d',{willReadFrequently:true})
  const chart=document.querySelector('canvas').getContext('2d')
  chart.fillStyle='#192847';chart.fillRect(0,0,1280,720)
  const orig=c.drawImage
  let gpu=false,ghosts=0,poses=0
  c.drawImage=function(i,...args){
   if(i instanceof HTMLCanvasElement&&(i.width===430&&i.height===328||i.width===1024&&i.height===1024||i.width===688&&i.height===525)){
    if(this.globalAlpha<.30){
     ghosts++
     const a=i.getContext('2d').getImageData(0,0,i.width,i.height).data
     let n=0
     for(let j=3;j<a.length;j+=4)if(a[j]>128)n++
     if(n<1800)throw Error('Empty ghost '+n)
    }
    else{
     gpu=i.width===1024;poses++
     smooth.clearRect(0,0,W,H)
     smooth.save();smooth.translate(205,302)
     smooth.drawImage(i,...args)
     smooth.restore()
    }
   }
   orig.call(this,i,...args)
  }
  function draw(hero,local,t,party=false){
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
   c.translate(205,302);poses=ghosts=0
   actor(c,{...hero,id:local?'mine':party?'ally':'field'},t*1000/60,t,false,null,local,party)
   if(poses!==1||c.getTransform().e!==205||c.globalAlpha!==1||c.globalCompositeOperation!=='source-over')throw Error('Missing hero or leaked state '+[hero.job,t,poses])
   return smooth.getImageData(0,0,W,H).data
  }
  let maxError=0,minCoverage=1,maxParty=0,minParty=1,samples=0,gpuFrames=0,echoes=0,worst
  const compare=document.createElement('canvas')
  compare.width=860;compare.height=328
  document.body.appendChild(compare)
  const pair=compare.getContext('2d')
  for(const [job,route,id] of all){
   const spec=skills[id]
   for(let i=0;i<2;i++){
    resetActors()
    const hero={job,hp:1,x:250,z:0,h:0,combo:0,face:i?-1:1,route,light:!!i,look:pack(job,{...design(job),body:i,dye:i*2,dress:i})}
    for(const t of spec.frames){
     hero.cast={id,t,charge:0,ultimate:!!spec.ultimate}
     const a=draw(hero,false,t+12),ally=draw(hero,false,t+12,true),b=draw(hero,true,t+12)
     if(gpu)gpuFrames++
     if(ghosts)echoes++
     let on=0,both=0,delta=0,full=0,common=0,offset=0
     for(let k=3;k<a.length;k+=4){
      if(ally[k]>=128||b[k]>=128){
       full++
       if(ally[k]>=128&&b[k]>=128){
        common++
        offset+=Math.abs(ally[k-1]-b[k-1])+Math.abs(ally[k-2]-b[k-2])+Math.abs(ally[k-3]-b[k-3])
       }
      }
      if(a[k]<128&&b[k]<128)continue
      on++
      if(a[k]<128||b[k]<128)continue
      both++
      delta+=Math.abs(a[k-1]-b[k-1])+Math.abs(a[k-2]-b[k-2])+Math.abs(a[k-3]-b[k-3])
     }
     const error=delta/(both*3),coverage=both/on
     minParty=Math.min(minParty,common/full)
     maxParty=Math.max(maxParty,offset/(common*3))
     if(!Number.isFinite(error)||!Number.isFinite(coverage)||on<1800||coverage<.9||error>35)
      throw Error([job,id,t,i,error,coverage,on].join(' '))
     if(!worst||error>maxError){worst=[job,id,t,i];pair.putImageData(new ImageData(a,W,H),0,0);pair.putImageData(new ImageData(b,W,H),W,0)}
     maxError=Math.max(error,maxError);minCoverage=Math.min(coverage,minCoverage);samples++
    }
   }
  }
  let switches=0
  for(const [i,job] of order.entries()){
   resetActors()
   const p={job,hp:1,h:0,x:0,z:0,combo:0,face:1}
   for(let t=0;t<=25;t++){
    p.dodge=t>=2?rules.dashCd-t+2:0
    p.dash=t>=2?Math.max(0,rules.dash-1-t+2):0
    if(p.dash)p.x+=14
    draw(p,true,t+40)
    if(gpu!==!soft)throw Error('Unexpected renderer '+[job,gpu,t])
    if(t>=3&&t<19&&!ghosts||t>=19&&ghosts)throw Error('Missing or stale afterimage '+[job,ghosts,t])
    if(t===14||t===25){
     const x=426*(i%3),y=180*((i>=3?2:0)+(t===25?1:0))
     chart.drawImage(cv,x+15,y-76,340,260)
    }
    if(t===2||t===14)switches++
   }
  }
  let recovered=0
  if(!soft){
   const gl=window.battleGL
   if(!gl||gl.getError()!==0)throw Error('Missing battle device')
   const ext=gl.getExtension('WEBGL_lose_context')
   if(!ext)throw Error('Context control unavailable')
   const event=name=>new Promise((yes,no)=>{
    const timer=setTimeout(()=>no(Error('No context event '+name)),7000)
    gl.canvas.addEventListener(name,()=>{clearTimeout(timer);yes()},{once:true})
   })
   const team=['soul','blade','tech','mage'].map((job,i)=>({job,id:'member'+i,hp:1,x:250,h:0,z:0,combo:0,face:i%2?-1:1,walk:true,travel:60}))
   resetActors()
   function frame(at){
    for(const [i,p] of team.entries()){
     c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.translate(205,302)
     poses=ghosts=0
     actor(c,p,at*16.67,at,i!==0,new Set(),i===0,true)
     const pixels=smooth.getImageData(0,0,W,H).data
     let visible=0
     for(let k=3;k<pixels.length;k+=4)if(pixels[k]>=128)visible++
     if(poses!==1||visible<1800||i===0&&gpu!==(at!==31))throw Error('Failed handover '+[at,i,visible,gpu])
     recovered++
    }
   }
   frame(30)
   const paused=event('webglcontextlost')
   ext.loseContext();await paused
   // The loss event has to finish dispatch before the browser permits
   // a restore. A promise resolved in the handler still runs inside it.
   await new Promise(resolve=>setTimeout(resolve,150))
   frame(31)
   const resumed=event('webglcontextrestored')
   ext.restoreContext();await resumed
   frame(32)
   if(gl.getError()!==0||window.battleGL!==gl)throw Error('Restored resources invalid')
  }
  return {samples,maxError,minCoverage,maxParty,minParty,gpuFrames,echoes,switches,worst,recovered}
 },{all:actions(),soft:!!process.env.SOFT})
 await p.screenshot({path:out+'/dash.png'})
 await p.locator('canvas').nth(1).screenshot({path:out+'/worst.png',omitBackground:true})
 console.log('Combat render',report)
 assert.equal(report.samples,450)
 assert.equal(report.switches,12)
 assert.equal(report.recovered,process.env.SOFT?0:12)
 assert.ok(report.minParty>.965&&report.maxParty<6)
 assert.ok(report.echoes>0)
 if(process.env.SOFT)assert.equal(report.gpuFrames,0)
 else assert.equal(report.gpuFrames,report.samples)
 assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
