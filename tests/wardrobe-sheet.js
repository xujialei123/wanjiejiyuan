import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/wardrobe')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:1920,height:1240}})
 await p.goto(url+'/client/login.html')
 await p.evaluate(()=>{document.open();document.write('<body style="margin:0"><canvas width="1920" height="1240"></canvas></body>');document.close()})

 // A contact sheet rendered with the live rig, backdrop and lighting.
 // Each mesh is drawn once with the same code as the roster. Assert that
 // the longest shaft, cloak and shoes are inside the frame.
 for(const mode of ['company','wardrobe','portrait']){
  console.log(mode,await p.evaluate(async mode=>{
   const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
   const {order,pack,originalSex}=await import('/config/identity.js')
   const {jobs,branches,routes}=await import('/config/game.js')
   await (await import('/client/animation/visage.js')).ready
   await (await import('/client/animation/mesh.js')).fabrics
   const c=document.querySelector('canvas').getContext('2d')
   const sky=new Image()
   sky.src='/client/media/observatory.webp';await sky.decode()
   await document.fonts.ready
   const shades=['#4378b8','#7736ac','#16695f','#ad6734','#a62444','#3057c4']
   const margins=[]
   for(const [i,job] of order.entries()){
    const close=mode==='portrait',alternate=mode==='wardrobe'
    const look=alternate?pack(job,{body:originalSex[i]^1,hair:[2,0,1,1,0,0][i],dye:[1,4,0,5,2,3][i],dress:[2,1,2,0,1,2][i],face:[1,2,2,1,2,0][i]}):0
    const hero={job,look,hp:1,h:0,combo:0,face:1,inTown:true,preview:true,detail:close,closeUp:close,lens:close?1:0}
    const k=alternate?[39,48,42,45,38,53][i]:[30,165,161,27,162,28][i]
    const rig=animate(hero,k,{})
    rig.yaw=close?[1.24,1.66,1.12,1.88,1.23,1.03][i]:[.895,1.1,1.14,.91,1.09,.94][i]
    const x=(i%3)*640,y=Math.floor(i/3)*620
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,640,620);c.clip()
    c.drawImage(sky,-389,-12,1140,641.25)
    const grad=c.createLinearGradient(0,0,0,620)
    grad.addColorStop(0,'rgba(8,17,45,.4)')
    grad.addColorStop(.4,'rgba(8,15,37,.04)')
    grad.addColorStop(.73,'rgba(8,14,30,.19)')
    grad.addColorStop(.907,'rgba(7,14,36,.94)')
    grad.addColorStop(1,'#060d20')
    c.fillStyle=shades[i];c.globalAlpha=.237;c.fillRect(0,0,640,620);c.globalAlpha=1
    c.fillStyle=grad;c.fillRect(0,0,640,620)
    const centre=320+[45,7,5,-58,6,6][i],baseline=489,zoom=2.32
    c.save()
    if(!close){
     c.translate(centre,baseline)
     const shadow=c.createRadialGradient(0,0,8,0,0,142)
     shadow.addColorStop(0,'rgba(4,9,21,.78)');shadow.addColorStop(.6,'rgba(4,9,21,.43)');shadow.addColorStop(1,'rgba(4,9,21,0)')
     c.save();c.scale(1,.167);c.fillStyle=shadow;c.fillRect(-142,-142,284,284);c.restore()
     hero.frame=(ctx,l,t,r,b)=>{
      const margin=Math.round(Math.min(centre+l*zoom,baseline+t*zoom,640-centre-r*zoom,527-baseline-b*zoom))
      if(margin<2)throw Error(job+' clipped '+margin)
      margins.push(margin)
     }
     c.scale(zoom,zoom)
    }else{
     c.translate(320,334);c.scale(7.21,7.21);c.translate(-rig.neck[0]*Math.cos(rig.yaw),-rig.neck[1])
    }
    drawModel(c,rig,hero,false)
    c.restore()
    if(close){
     const smoke=c.createLinearGradient(0,420,0,620)
     smoke.addColorStop(0,'rgba(5,13,35,0)');smoke.addColorStop(.63,'rgba(5,13,35,.95)');smoke.addColorStop(1,'#050d23')
     c.fillStyle=smoke;c.fillRect(0,420,640,200)
    }
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffdfa3';c.font='bold 34px "SimSun",serif'
    c.shadowColor='#081327';c.shadowBlur=6;c.fillText(jobs[job].name,320,543);c.shadowBlur=0
    const route=branches(job).map(k=>routes[k].name)
    c.font='19px "Microsoft YaHei"';c.fillStyle='#cee1fd'
    c.fillText(route.join('　·　'),320,582)
    c.strokeStyle='rgba(240,198,119,.44)';c.lineWidth=1;c.strokeRect(4.5,4.5,631,611)
    c.strokeStyle='#e7c384'
    for(const s of [-1,1]){
     const w=320+s*116;c.beginPath();c.moveTo(w,543);c.lineTo(w+s*53,543);c.stroke()
     c.save();c.translate(w-s*6,543);c.rotate(Math.PI/4);c.fillStyle='#eecb81';c.fillRect(-3,-3,6,6);c.restore()
    }
    c.restore()
   }
   return margins
  },mode))
  await p.screenshot({path:out+'/'+mode+'.png'})
 }
}finally{await browser?.close();server.kill()}
