import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/models')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1440,height:940}})
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1440" height="940"></canvas></body>');document.close()})
 console.log(await p.evaluate(async()=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
  const c=document.querySelector('canvas').getContext('2d')
  c.fillStyle='#849ab0';c.fillRect(0,0,1440,940)
  const list=['blade','tech','mage','shade','soul','saint']
  let ms=0
  for(let n=0;n<18;n++){
   c.save();c.translate(103+n%6*240,285+Math.floor(n/6)*310);c.scale(1.43,1.43)
   const p={job:list[n%6],hp:100,face:1,h:0,walk:n>=12,travel:n*7,inTown:true}
   const r=animate(p,37,{})
   if(n>=6&&n<12)r.yaw=Math.PI/2
   const t=performance.now()
   drawModel(c,r,p,false)
   ms+=performance.now()-t
   c.restore()
  }
  return ms/18
 }))
 await p.screenshot({path:out+'/models.png'})
 await p.evaluate(async()=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const c=document.querySelector('canvas').getContext('2d')
  c.fillStyle='#283856';c.fillRect(0,0,1440,940)
  for(let n=0;n<6;n++){
   c.save();c.translate((n===5?141:242)+(n%3)*473,n<3?430:904);c.scale(2.11,2.11)
   const p={job:'blade',preview:true,hp:100,face:1,h:0,walk:n===3,travel:60,inTown:n<3,combo:0,cast:n>3?{id:'slash',t:n===4?4:9}:null}
   const r=animate(p,40,{})
   r.yaw=[.89,1.57,-1.06,.4,.36,.48][n]
   drawModel(c,r,p,false)
   c.restore()
  }
 })
 await p.screenshot({path:out+'/motion.png'})
 console.log(await p.evaluate(async()=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const c=document.querySelector('canvas').getContext('2d',{willReadFrequently:true})
  c.fillStyle='#283856';c.fillRect(0,0,1440,940)
  const jobs=['blade','tech','mage','shade','soul','saint']
  for(let n=0;n<54;n++){
   c.save()
   const x=n%9*160,y=Math.floor(n/9)*156
   c.beginPath();c.rect(x,y,160,156);c.clip()
   const p={job:jobs[Math.floor(n/9)],preview:true,hp:100,face:1,h:0,inTown:true}
   const r=animate(p,40,{})
   r.yaw=Math.PI/2-n%9*Math.PI/8
   c.translate(x+80,y+128);c.scale(3.08,3.08);c.translate(-r.neck[0],-r.neck[1])
   drawModel(c,r,p,false)
   c.restore()
  }
  return jobs.length+' turntables'
 }))
 await p.screenshot({path:out+'/turn.png'})
 await p.evaluate(async()=>{
  const {beast}=await import('/client/animation/bestiary.js')
  const c=document.querySelector('canvas').getContext('2d')
  c.fillStyle='#849ab0';c.fillRect(0,0,1440,940)
  for(let i=0;i<24;i++){
   c.save();c.translate(130+Math.floor(i%6)*238,208+Math.floor(i/6)*230)
   if(i>=18)c.scale(.77,.77)
   beast(c,{id:'e'+i,kind:i<18?'shell':'gate',skin:i<18?Math.floor(i/3):i-18,breed:i<18?i:undefined,face:-1}, {},400,false)
   c.restore()
  }
 })
 await p.screenshot({path:out+'/bestiary.png'})
}finally{await browser?.close();server.kill()}
