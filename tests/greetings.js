// Compare identical live portraits with and without the weapon pass.
// Any changed pixels inside a projected eye or lip ellipse are a real
// occlusion. The alternate pass is provided only to this loopback page.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/greetings')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1800,height:1140}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 const source=readFileSync('client/animation/models.js','utf8')
 const drawn=source.replace(/function equipment\([^)]*\)\{/,'$& if(window.hideWeapon)return;')
 assert.notEqual(source,drawn)
 await p.route(url+'/client/animation/models.js',route=>route.fulfill({contentType:'text/javascript',body:drawn}))
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1800" height="1140"></canvas></body>');document.close()})
 const result=await p.evaluate(async quick=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {portraitAngle,facing,performancePose}=await import('/client/animation/balance.js')
  const {turntable}=await import('/client/animation/kinetics.js')
  const {order,pack,originalSex}=await import('/config/identity.js')
  const {cervical}=await import('/client/animation/skull.js')
  const {branches}=await import('/config/game.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
  const chart=document.querySelector('canvas').getContext('2d')
  chart.fillStyle='#192847';chart.fillRect(0,0,1800,1140)
  const cv=document.createElement('canvas'),W=cv.width=300,H=cv.height=190
  const c=cv.getContext('2d',{willReadFrequently:true})
  const {sin,cos}=Math,K=2.57
  const worstImages=document.createElement('canvas')
  worstImages.width=W*3;worstImages.height=H*6
  const issues=worstImages.getContext('2d');issues.fillStyle='#192847';issues.fillRect(0,0,W*3,H*6)
  const result=[]
  for(const [i,job] of order.entries()){
   let worst=0,pose='',worstEyes=0,total=0,obscured=0,area=0
   for(let pass=0;pass<(quick?1:3);pass++){
    const hero={job,hp:1,h:0,combo:0,face:1,inTown:true,preview:true,lens:0,look:pass===2?pack(job,{body:originalSex[i]^1,build:2,hair:1}):0,
     route:pass?branches(job)[pass-1]:null,signet:pass===1?(13<<28)>>>0:0}
    let peak=-1
    const cache={}
    for(let n=0;n<80;n++){
     const age=n<60?n*3:180+(n-60)*12
     const t=age+[29,1126,2371][pass],dt=n<60?50:200
     const f=Math.min(1,age/168),w=Math.max(0,Math.sin(.113*t))
     hero.restAge=age
     hero.salute=(hero.salute||0)+(performancePose(job,f)-(hero.salute||0))*(1-Math.exp(-dt/65))
     hero.feeling=n<56?{jaw:.53+.4*w,mood:.31,accent:w,wide:.26}:null
     const r=animate(hero,t,cache)
     turntable(cache,r,portraitAngle(hero,facing[job],t/.06),dt)
     const head=cervical(r),A=cos(r.yaw),B=sin(r.yaw)
     const left=W*.45-K*head.x*A,top=103-K*head.y
     const paint=no=>{
      window.hideWeapon=no
      c.clearRect(0,0,W,H);c.save();c.translate(left,top);c.scale(K,K)
      drawModel(c,r,hero,false);c.restore()
      return c.getImageData(80,24,120,88).data
     }
     const unarmed=paint(true),normal=paint(false)
     // Include both corners of the open mouth and the eyelids. A lower
     // bound on the region size guards against an empty canvas passing.
     let lip=0,eye=0,visible=0
     for(const [x,y,z,rx,ry] of [[10.5,-8.25,0,4.22,3.54],[10.78,-15.86,5,4.36,3.11],[10.78,-15.86,-5,4.36,3.11]]){
      const U=x*cos(head.twist)-z*sin(head.twist),Z=x*sin(head.twist)+z*cos(head.twist)
      const X=left+K*((head.x+U*cos(head.a)-y*sin(head.a))*A-Z*B)-80
      const Y=top+K*(head.y+U*sin(head.a)+y*cos(head.a))-24
      for(let v=Math.floor(Y-K*ry);v<=Y+K*ry;v++)
       for(let u=Math.floor(X-K*rx);u<=X+K*rx;u++){
        if(((v-Y)/ry)**2+((u-X)/rx)**2>K*K)continue
        const k=(v*120+u)*4
        if(unarmed[k+3]>178)visible++
        if(Math.abs(unarmed[k]-normal[k])+Math.abs(unarmed[k+1]-normal[k+1])+Math.abs(unarmed[k+2]-normal[k+2])>30){
         if(z===0)lip++
         else eye++
        }
       }
     }
     if(visible<540)throw Error(job+' landmark region clipped '+n+' '+visible)
     if(lip+eye>3)obscured++
     if(lip+eye>peak){
      peak=lip+eye
      issues.fillStyle='#192847';issues.fillRect(pass*W,i*H,W,H)
      issues.drawImage(cv,pass*W,i*H)
      issues.fillStyle='white';issues.fillText(job+' '+age+' · '+lip+' / '+eye,pass*W+6,(i+1)*H-6)
     }
     worstEyes=Math.max(worstEyes,eye)
     if(lip+eye>worst){worst=lip+eye;pose='variant '+pass+' tick '+age}
     area+=lip+eye;total++
     if(pass===(!quick&&(job==='shade'||job==='saint')?2:0)&&[0,8,17,28,44,63].includes(n)){
      const j=[0,8,17,28,44,63].indexOf(n)
      chart.drawImage(cv,j*300,i*190)
     }
    }
   }
   result.push({job,total,obscured,worst,worstEyes,area,pose})
  }
  window.issues=worstImages
  return result
 },process.argv.includes('--quick'))
 console.table(result)
 await p.screenshot({path:out+'/greetings.png'})
 await p.evaluate(()=>document.body.replaceChildren(window.issues))
 await p.locator('canvas').screenshot({path:out+'/closest.png'})
 assert.deepEqual(errors,[])
 assert.equal(result.reduce((n,x)=>n+x.obscured,0),0,'greeting weapon crosses eyes or lips')
}finally{await browser?.close();server.kill()}
