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
  if(!await (await import('/client/animation/aether.js')).luminous)throw Error('Missing emissive sheet')
  const {setupFx,paintFx,events,clearFx}=await import('/client/vfx.js')
  const {routes,skills}=await import('/config/game.js')
  const {trail}=await import('/client/animation/trails.js')
  const list=['heavy','twin','ruin','orbit','flock','union','legion','cannon','nightblade','trapper','guard','priest']
  let serial=0,clock=0
  for(const [index,route] of list.entries()){
   const info=routes[route],cache={},p={job:info.job,id:'demo',route,hp:1,h:0,walk:false,face:1,preview:true,x:365,z:0,combo:0}
   const previous=performance.now.bind(performance)
   performance.now=()=>clock
   for(const id of [info.second,info.ultimate]){
    const s=skills[id],step=2
    clearFx()
    const out=s.ultimate?84:48
    for(let t=0;t<out;t+=step){
     p.cast=t<s.end?{id,t,charge:0,ultimate:!!s.ultimate}:null
     p.face=s.turnBack&&t>=14?-1:1
     p.x=p.face===-1?657:365+(s.advance||0)*Math.min(t/s.frames[0],1)
     s.frames.forEach((f,i)=>{
      if(f<=t&&t-f<step)events([{type:id,value:i,x:p.x,z:0,h:0,n:serial+1,by:p.id,route,face:p.face}],p.id)
     })
     c.drawImage(bg,0,0,1280,720)
     c.fillStyle=veil;c.fillRect(0,0,1280,720)
     c.save();c.translate(-80,-9);c.scale(1.23,1.23)
     setupFx(c,[p],p,0,false,clock)
     const r=animate(p,clock*.06,cache)
     c.save();c.translate(p.x,480);trail(c,p,r)
     c.fillStyle='#06102cb8';c.beginPath();c.ellipse(0,5,75,12,0,0,Math.PI*2);c.fill()
     drawModel(c,r,p,false)
     c.restore()
     paintFx(c,clock,false,0)
     c.restore()
     c.textAlign='left';c.fillStyle='#f9d79c';c.font='bold 25px Microsoft YaHei'
     c.fillText('万界纪元    /    '+jobs[p.job].name+'    /    '+info.name,52,61)
     c.textAlign='right';c.fillStyle='#fbead6';c.font='19px Georgia';c.fillText(String(index+1).padStart(2,'0')+'     /     12',1220,61)
     c.fillStyle='#d9c59575';c.fillRect(52,86,1176,1)
     c.textAlign='center';c.fillStyle='#fff4cb';c.font='bold 35px KaiTi'
     c.fillText((s.ultimate?'觉醒  ·  ':'专属  ·  ')+s.name,640,658)
     await window.frame(serial++,cv.toDataURL('image/jpeg',.942))
     clock+=1000/30
    }
   }
   performance.now=previous
  }
  console.log(serial)
 })
}finally{await browser?.close();server.kill()}
