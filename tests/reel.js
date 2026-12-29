// Render the live models with deterministic time steps for rotation review.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/reel')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage()
 await p.goto(url+'/client/login.html')
 await p.exposeFunction('frame',(n,data)=>writeFileSync(out+'/'+n+'.jpg',Buffer.from(data.split(',')[1],'base64')))
 await p.evaluate(async()=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {wardrobe}=await import('/client/animation/actors.js'),{jobs}=await import('/config/game.js')
  const bg=new Image()
  bg.src='/client/media/vista.webp'
  await Promise.all([bg.decode(),wardrobe])
  const cv=document.createElement('canvas');cv.width=1280;cv.height=720
  const c=cv.getContext('2d',{willReadFrequently:true})
  const veil=c.createLinearGradient(0,0,0,720)
  veil.addColorStop(0,'#051028ec');veil.addColorStop(.52,'#101d39aa');veil.addColorStop(1,'#060f24fc')
  const ids=['blade','mage','shade','soul','tech','saint'],caches=ids.map(()=>({}))
  for(let n=0;n<480;n++){
   const k=n%240,t=k*2,run=t>=354&&t<458
   c.drawImage(bg,0,0,1280,720)
   c.fillStyle=veil;c.fillRect(0,0,1280,720)
   c.font='bold 29px Microsoft YaHei';c.fillStyle='#ffe0a6';c.textAlign='left'
   c.fillText('万界纪元   /   '+(run?'跑步':'角色转身'),46,60)
   c.font='17px Arial';c.fillStyle='#d5e6f4';c.textAlign='right'
   c.fillText('ALPHA    0.9.3       /       0'+(n<240?1:2)+'    —    02',1230,58)
   c.fillStyle='#d9c59575';c.fillRect(45,83,1185,1)
   for(let i=0;i<3;i++){
    const j=i+(n<240?0:3),job=ids[j],x=222+i*418
    const moving=Math.min(1,Math.max(0,(t-321)/34),Math.max(0,(480-t)/20))
    c.save();c.translate(x+(j===0||j===3?68:i===1?10:4)*moving,577)
    c.fillStyle='#030d24a8';c.beginPath();c.ellipse(0,4,126,20,0,0,2*Math.PI);c.fill()
    c.strokeStyle='#e6c482a0';c.lineWidth=1.5;c.stroke()
    const player={job,preview:true,hp:1,h:0,walk:run,travel:Math.max(0,t-354)*4,inTown:true,face:1}
    const r=animate(player,t,caches[j])
    const f=Math.min(1,t/336)
    r.yaw=.93+Math.PI*2*(f-Math.sin(2*Math.PI*f)*.67/(2*Math.PI))-.52*Math.min(1,Math.max(0,(t-336)/21),Math.max(0,(480-t)/23))
    const size=2.2-.55*moving
    c.scale(size,size)
    drawModel(c,r,player,false)
    c.restore()
    c.textAlign='center';c.font='bold 25px Microsoft YaHei';c.fillStyle='#ffdea4'
    c.fillText(jobs[job].name,x,656)
   }
   await window.frame(n,cv.toDataURL('image/jpeg',.965))
  }
 })
}finally{await browser?.close();server.kill()}
