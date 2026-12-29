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
 // Inspect the exact same textured meshes at the lens resolution. A neutral
 // camera makes cheek seams and accessories easy to compare between classes.
 for(const side of ['profile','reverse-profile']){
  await p.evaluate(async alternate=>{
   const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
   const {order,pack,originalSex}=await import('/config/identity.js')
   const c=document.querySelector('canvas').getContext('2d')
   c.fillStyle='#283856';c.fillRect(0,0,1440,940)
   for(let j=0;j<18;j++){
    const i=j%6,job=order[i],row=Math.floor(j/6)
    const p={job,look:pack(job,{body:originalSex[i]^Number(alternate)}),hp:1,face:1,h:0,combo:0,inTown:true,preview:true,detail:true,closeUp:true,lens:1}
    const r=animate(p,48,{})
    r.yaw=[Math.PI/2,1.02,.083][row]
    const x=i*240,y=row*313
    c.save();c.beginPath();c.rect(x,y,240,313);c.clip();c.translate(x+120,y+228);c.scale(5.3,5.3);c.translate(-r.neck[0]*Math.cos(r.yaw),-r.neck[1])
    drawModel(c,r,p,false);c.restore()
   }
  },side==='reverse-profile')
  await p.screenshot({path:out+'/'+side+'.png'})
 }
 for(const view of ['outfits','tailored','rear','field','advanced','advanced-turn','sets']){
  console.log(view,await p.evaluate(async view=>{
   const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
   const {order,pack}=await import('/config/identity.js')
   const {branches}=await import('/config/game.js')
   const c=document.querySelector('canvas').getContext('2d')
   const samples=[]
   c.fillStyle='#21395a';c.fillRect(0,0,1440,940)
   for(let j=0;j<12;j++){
    const job=order[j%6],side=j<6?0:1,body=side
    const look=pack(job,view==='outfits'?{body}:{body,build:j%3,hair:(j+side)%3,face:j%3,color:(j+1)%6,tone:j%4,iris:j%5,dye:(j+3)%6,dress:(j+1)%3})
    const h={job,look,preview:view!=='field',inTown:view!=='field',hp:1,h:0,face:1,signet:view==='outfits'?0:393215}
    if(view==='sets')h.signet=(((j<7?j+9:j-6)<<28)|393215)>>>0
    if(view.startsWith('advanced')){h.route=branches(job)[side];h.look=0}
    const r=animate(h,37,{})
    r.yaw=view==='rear'?-1.03:view==='advanced-turn'?.27:1
    const x=(j%6)*240,y=Math.floor(j/6)*470
    c.save();c.beginPath();c.rect(x,y,240,470);c.clip();c.translate(x+118,y+439);const zoom=view.startsWith('advanced')?1.79:2.12;c.scale(zoom,zoom)
    drawModel(c,r,h,view==='field');c.restore()
    const bytes=c.getImageData(x+66,y+35,108,406).data
    let digest=0
    for(let i=0;i<bytes.length;i+=13)digest=Math.imul(digest,31)^bytes[i]
    samples.push(digest)
   }
   if(new Set(samples).size<12)throw Error('Missing costume variant')
   return samples.length+' silhouettes'
  },view))
  await p.screenshot({path:out+'/'+view+'.png'})
 }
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
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const c=document.querySelector('canvas').getContext('2d')
  c.fillStyle='#182a42';c.fillRect(0,0,1440,940)
  for(let n=0;n<24;n++){
   c.save()
   const x=n%6*240,y=Math.floor(n/6)*235,job=Math.floor(n/6)
   c.beginPath();c.rect(x,y,240,235);c.clip()
   const p={job,preview:true,citizen:true,dialogue:true,gesture:.16,away:true,hp:100,face:1,h:0,walk:false,step:0,speed:0,inTown:true}
   if(n%6===1||n%6===4)p.feeling={jaw:.95,wide:.75,mood:.62,accent:.32}
   const r=animate(p,40,{})
   r.yaw=[Math.PI/2,1.14,.55,.01,-.74,-1.56][n%6]
   c.translate(x+120,y+178);c.scale(4.1,4.1);c.translate(-r.neck[0],-r.neck[1])
   drawModel(c,r,p,false)
   c.restore()
  }
 })
 await p.screenshot({path:out+'/residents.png'})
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
 await p.evaluate(async()=>{
  const {beast}=await import('/client/animation/bestiary.js')
  const {hunts}=await import('/config/hunt.js')
  const {denStart}=await import('/config/foes.js')
  const c=document.querySelector('canvas').getContext('2d')
  c.fillStyle='#192a47';c.fillRect(0,0,1440,940)
  for(const [i,h] of hunts.entries()){
   c.save();c.translate(180+(i%4)*360,307+Math.floor(i/4)*457)
   c.scale(1.23,1.23)
   beast(c,{id:'e'+i,kind:'shell',elite:true,warden:i,rare:true,skin:Math.floor(h.breed/3),breed:h.breed,face:1,
    warn:{t:39,total:50,id:denStart+i}}, {},680,false)
   c.fillStyle='#ffde9a';c.font='bold 22px Microsoft YaHei';c.textAlign='center'
   c.fillText(h.name,0,63);c.fillStyle='#bfdeff';c.font='17px Microsoft YaHei'
   c.fillText(h.attack[0]+'　/　'+h.prize,0,89)
   c.restore()
  }
 })
 await p.screenshot({path:out+'/dens.png'})
 console.log('moving guardians',await p.evaluate(async()=>{
  const {beast}=await import('/client/animation/bestiary.js')
  const {hunts}=await import('/config/hunt.js')
  const {denStart}=await import('/config/foes.js')
  const cv=document.createElement('canvas');cv.width=520;cv.height=450
  const c=cv.getContext('2d',{willReadFrequently:true})
  let frames=0
  for(const [i,h] of hunts.entries())for(const low of [false,true]){
   const cache={},areas=new Set()
   const p={id:'e'+i,kind:'shell',elite:true,hp:1,warden:i,rare:true,skin:Math.floor(h.breed/3),breed:h.breed,face:1}
   for(let j=0;j<3;j++){
    const id=[denStart+i,h.follow,h.breed][j]
    for(const n of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]){
     p.jog=n<2;p.face=j===1?-1:1;p.turn=j+1
     p.warn=n>=2&&n<11?{id,t:10-n+1,total:9}:null
     p.move=id;p.recoil=n>=11?15-4*(n-11):0
     c.clearRect(0,0,520,450);c.save();c.translate(260,392)
     beast(c,p,cache,100+frames*72,low);c.restore()
     const pixels=cache.ctx.getImageData(0,0,430,328).data
     let opaque=0
     for(let q=3;q<pixels.length;q+=4)if(pixels[q]>190)opaque++
     if(opaque<700)throw Error('Missing model '+h.name+' '+n)
     areas.add(opaque);frames++
    }
   }
   if(areas.size<14)throw Error('Frozen '+h.name)
  }
  return frames
 }))
}finally{await browser?.close();server.kill()}
