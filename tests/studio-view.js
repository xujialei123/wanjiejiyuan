import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/studio-view')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1710,height:940}})

 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  window.studioContexts=[]
  HTMLCanvasElement.prototype.getContext=function(key,...args){
   const value=get.call(this,key,...args)
   if(key==='webgl2'&&value&&!window.studioContexts.includes(value))window.studioContexts.push(value)
   return value
  }
 })
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1710" height="940"></canvas></body>');document.close()})
 console.log(await p.evaluate(async()=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {order,pack,originalSex}=await import('/config/identity.js')
  const {branches}=await import('/config/game.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
  const chart=document.querySelector('canvas').getContext('2d')
  chart.fillStyle='#192847';chart.fillRect(0,0,1710,940)
  const cv=document.createElement('canvas'),W=cv.width=450,H=cv.height=508
  const c=cv.getContext('2d',{willReadFrequently:true})
  const render=(r,hero,hardware)=>{
   hero.studio=hardware
   c.clearRect(0,0,W,H);c.save();c.translate(W/2,hero.detail?327:477)
   if(hero.detail){c.scale(6.54,6.54);c.translate(-r.neck[0]*Math.cos(r.yaw),-r.neck[1])}
   else c.scale(2.03,2.03)
   drawModel(c,r,hero,false);c.restore()
   return c.getImageData(0,0,W,H).data
  }
  let maxError=0,minCoverage=1,samples=0
  for(const [i,job] of order.entries()){
   const worker={job,face:1,hp:1,h:0,combo:0,preview:true,inTown:true,pocket:false}
   for(let n=0;n<24;n++){
    const change=n%3!==0
    worker.detail=n%2===0;worker.closeUp=worker.detail;worker.lens=Number(worker.detail)
    worker.route=n>11?branches(job)[n%2]:null
    worker.signet=n>9?((13<<28)|395263)>>>0:0
    worker.look=change?pack(job,{body:(i+n)%2,dye:(i+n)%6,face:n%3,hair:n%3,color:(i+n*5)%6,tone:n%4,dress:(i+n)%3,iris:n%5}):0
    worker.feeling=n%5===1?{jaw:.53,mood:.31,accent:.69,wide:.26}:null
    const r=animate(worker,39+n*3,{})
    r.yaw=n<2?.83:Math.PI*.245*(n-2)
    const a=render(r,worker,false),b=render(r,worker,true)
    if(worker.renderer!=='webgl2')throw Error('Studio not active '+job+' '+n)
    let e=0,on=0,both=0
    for(let k=3;k<a.length;k+=4){
     if(a[k]<128&&b[k]<128)continue
     on++
     if(a[k]<128||b[k]<128)continue
     both++
     e+=Math.abs(a[k-1]-b[k-1])+Math.abs(a[k-2]-b[k-2])+Math.abs(a[k-3]-b[k-3])
    }
    const error=e/(both*3),coverage=both/on
    if(!Number.isFinite(error)||!Number.isFinite(coverage)||on<10000||coverage<.947||error>12)
      throw Error([job,n,error,coverage,on].join(' '))
    maxError=Math.max(error,maxError);minCoverage=Math.min(coverage,minCoverage);samples++
    if(n===0||n===1){
     const x=285*i,y=470*n
     chart.save();chart.beginPath();chart.rect(x,y,285,470);chart.clip()
     chart.drawImage(cv,x-83,y-33);chart.restore()
    }
   }
  }
  if(studioContexts.length!==1)throw Error('Unexpected contexts '+studioContexts.length)
  const gl=studioContexts[0]
  if(gl.getError()!==0)throw Error('GL error during capture')
  const ext=gl.getExtension('WEBGL_lose_context')
  if(!ext)throw Error('Cannot simulate GPU loss')
  ext.loseContext()
  await new Promise(r=>setTimeout(r,140))
  for(const job of order){
   const p={job,face:1,hp:1,h:0,combo:0,preview:true,inTown:true,pocket:true,detail:true,lens:1}
   const r=animate(p,38,{})
   const data=render(r,p,true)
   let filled=0
   for(let i=3;i<data.length;i+=4)if(data[i]>160)filled++
   if(p.renderer!=='canvas'||filled<13000)throw Error('Incomplete fallback '+job+' '+p.renderer)
  }
  const restored=new Promise((yes,no)=>{
   const timeout=setTimeout(()=>no(Error('Studio did not recover')),4000)
   gl.canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(timeout);yes()},{once:true})
  })
  ext.restoreContext()
  await restored
  for(const job of order){
   const p={job,face:1,hp:1,h:0,combo:0,preview:true,inTown:true,pocket:true,detail:false,lens:0}
   const r=animate(p,38,{})
   const data=render(r,p,true)
   let filled=0
   for(let i=3;i<data.length;i+=4)if(data[i]>160)filled++
   if(p.renderer!=='webgl2'||filled<10000)throw Error('Studio failed to resume '+job+' '+p.renderer)
  }
  if(studioContexts.length!==1||gl.getError()!==0)throw Error('Restored resources invalid')
  return {samples,maxError,minCoverage,contexts:studioContexts.length,loss:'six roles retained and restored'}
 }))
 await p.screenshot({path:out+'/studio.png'})
 if(errors.length)throw Error(errors.join(' '))
}finally{await browser?.close();server.kill()}
