// Exercise every contact at both effect budgets using the real renderer.
// Take a still of each job with the camera at the same three-quarter angle.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {actions} from '../tools/motion-audit.js'
const out=resolve(process.env.SHOTS||'logs/weaponlight')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1800,height:1080}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1800" height="1080"></canvas></body>');document.close()})
 const report=await p.evaluate(async actions=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {order}=await import('/config/identity.js')
  const {trail}=await import('/client/animation/trails.js')
  const {jobs,skills}=await import('/config/game.js')
  await (await import('/client/animation/actors.js')).wardrobe
  const chart=document.querySelector('canvas').getContext('2d')
  const cv=document.createElement('canvas'),W=cv.width=480,H=cv.height=350
  const c=cv.getContext('2d',{willReadFrequently:true})
  const totals=[0,0],missing=[]
  for(const [job,route,id] of actions){
   const spec=skills[id],cache={},p={job,hp:1,h:0,combo:0,face:1,preview:true,route}
   for(let t=-1;t<=spec.end;t++){
    p.cast=t>=0&&t<spec.end?{id,t,charge:0,ultimate:!!spec.ultimate}:null
    const r=animate(p,t+9,cache)
    if(!spec.frames.includes(t))continue
    for(let i=0;i<2;i++){
     c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
     c.translate(W/2,300)
     r.yaw=i?Math.PI-.43:.43
     const before=c.getTransform()
     trail(c,p,r,!!i)
     const after=c.getTransform()
     if(before.toString()!==after.toString()||c.globalAlpha!==1||c.globalCompositeOperation!=='source-over')throw Error('state leak '+id)
     const a=c.getImageData(0,0,W,H).data
     let visible=0
     for(let j=3;j<a.length;j+=4)if(a[j]>14)visible++
     if(visible<4)missing.push([job,id,t,i,visible])
     totals[i]++
    }
   }
  }
  const layer=new Image()
  layer.src='/client/media/observatory.webp';await layer.decode()
  await document.fonts.ready
  for(const [i,job] of order.entries()){
   const id=jobs[job].skills[0],spec=skills[id],cache={}
   const p={job,hp:1,h:0,combo:0,face:1,preview:true,inTown:true}
   const x=i%3*600,y=i>=3?540:0
   chart.save();chart.translate(x,y)
   chart.beginPath();chart.rect(0,0,600,540);chart.clip()
   chart.drawImage(layer,-315,-6,970,546)
   const fog=chart.createLinearGradient(0,0,0,540)
   fog.addColorStop(0,'#051639b3');fog.addColorStop(.66,'#10173580')
   fog.addColorStop(.9,'#06122de7');fog.addColorStop(1,'#040c23')
   chart.fillStyle=fog;chart.fillRect(0,0,600,540)
   chart.fillStyle='#06132cb5';chart.beginPath();chart.ellipse(196,416,128,16,0,0,2*Math.PI);chart.fill()
   const action=spec.frames[0]+[1,0,0,.5,1.5,1][i]
   let rig
   for(let t=-4;t<=action;t+=.5){
    p.cast=t>=0?{id,t,charge:0}:null
    rig=animate(p,t+35,cache)
   }
   rig.yaw=.43
   const scale=[1.463,1.87,1.52,1.82,1.81,1.453][i]
   chart.save();chart.translate(i===3?178:212,414);chart.scale(scale,scale)
   trail(chart,p,rig);drawModel(chart,rig,p,false);chart.restore()
   chart.fillStyle='#ffe9be';chart.textAlign='center';chart.font='bold 31px SimSun, serif';chart.fillText(jobs[job].name,300,472)
   chart.fillStyle='#c9dfff';chart.font='20px Microsoft YaHei';chart.fillText(spec.name,300,511)
   chart.strokeStyle='#e2bc7061';chart.strokeRect(4.5,4.5,591,531)
   chart.restore()
  }
  return {total:actions.length,totals,missing}
 },actions())
 await p.screenshot({path:out+'/contacts.png'})
 console.log(JSON.stringify(report))
 assert.deepEqual(errors,[])
 assert.deepEqual(report.missing,[])
}finally{await browser?.close();server.kill()}
