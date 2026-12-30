// A controlled side-by-side render of both game builds, plus a six-role
// motion test using real joint clocks. No static pose frames are imported.
import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,writeFileSync,mkdtempSync} from 'node:fs'
import {once} from 'node:events'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/review'),movie=process.argv.includes('--motion')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,EPOCH_ORIGIN:'',PORT:'0',WANJIE_SAVES:mkdtempSync(out+'/profiles-')},windowsHide:true})
const errors=[]
let browser,encoder
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 async function stage(old=false){
  const p=await browser.newPage({viewport:{width:1920,height:1280}})
  p.on('pageerror',e=>errors.push(String(e)))
  if(old)await p.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1)
   if(!/^(?:client\/(?:animation|media)|config)\/[a-zA-Z0-9._-]+\.(?:webp|js)$/.test(name))return route.continue()
   const body=execFileSync('git',['show','c65ceed:'+name],{maxBuffer:6<<20,windowsHide:true})
   return route.fulfill({contentType:name.endsWith('js')?'text/javascript':'image/webp',body})
  })
  await p.goto(url+'/client/login.html')
  await p.evaluate(async()=>{
   document.open();document.write('<body style="margin:0;background:#0b152d"><canvas width="1920" height="1280"></canvas></body>');document.close()
   const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
   const {order}=await import('/config/identity.js')
   const {jobs,skills,branches,routes}=await import('/config/game.js')
   const {turntable}=await import('/client/animation/kinetics.js')
   const {trail}=await import('/client/animation/trails.js')
   await (await import('/client/animation/visage.js')).ready
   await (await import('/client/animation/mesh.js')).fabrics
   const c=document.querySelector('canvas').getContext('2d',{willReadFrequently:true})
   const sky=new Image()
   sky.src='/client/media/observatory.webp';await sky.decode()
   await document.fonts.ready
   const poses=order.map((job,i)=>({hero:{job,look:0,combo:0,hp:1,h:0,inTown:true,preview:true,face:1},
    angle:[.895,1.10,1.14,.91,1.09,.94][i],cache:{}}))
   const text=(x,y,s,size=24,color='#ffd68d',face='Microsoft YaHei',bold=false)=>{
    c.font=(bold?'bold ':'')+size+'px "'+face+'",sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color;c.shadowColor='#080c22';c.shadowBlur=6;c.fillText(s,x,y);c.shadowBlur=0
   }
   function prepare(i){
    const x=i%3*640,y=(i>2?640:0)
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,640,640);c.clip()
   }
   function shadow(x,y,scale){
    const tint=c.createRadialGradient(x,0,1,x,0,68*scale)
    tint.addColorStop(0,'rgba(3,8,26,.76)');tint.addColorStop(1,'rgba(3,8,26,0)')
    c.save();c.translate(0,y);c.scale(1,.15);c.fillStyle=tint;c.fillRect(x-70*scale,-70*scale,140*scale,140*scale);c.restore()
   }
   window.drawPair=old=>{
    c.clearRect(0,0,1920,1280)
    const margins=[]
    for(const [i,{hero,angle}] of poses.entries()){
     const cx=160+(old?0:320)
     prepare(i)
     const r=animate(hero,37,{})
     r.yaw=angle
     hero.frame=(ctx,L,T,R,B)=>{
      const scale=1.96
      const x=cx-(L+R)*.5*scale
      margins.push(Math.round(160-(R-L)*.5*scale))
      shadow(x,487,scale*.86)
      ctx.translate(x,487);ctx.scale(scale,scale)
     }
     drawModel(c,r,hero,false);c.restore()
    }
    return {image:c.canvas.toDataURL(),margins}
   }
   window.compare=async data=>{
    c.fillStyle='#061127';c.fillRect(0,0,1920,1280)
    for(const [i,{hero}] of poses.entries()){
     prepare(i)
     const gradient=c.createRadialGradient(320,262,25,320,262,487)
     gradient.addColorStop(0,'#274267');gradient.addColorStop(1,'#0a142d')
     c.fillStyle=gradient;c.fillRect(3,3,634,634)
     c.strokeStyle='#e2bc7061';c.strokeRect(4.5,4.5,631,631)
     c.fillStyle='#eac68150';c.fillRect(320,111,1,382)
     for(const s of [-1,1]){
      const x=320+s*115;c.fillStyle='#e9c384'
      c.save();c.translate(x,54);c.rotate(Math.PI*.25);c.fillRect(-3,-3,6,6);c.restore()
      c.fillStyle='#ffe39c88';c.fillRect(x,54,s*67,1)
     }
     text(320,53,jobs[hero.job].name,34,'#ffe9b7','SimSun',true)
     for(let q=0;q<2;q++){
      const x=q?480:160
      text(x,552,q?'0.14.0':'0.13.0',27,q?'#ffe9ad':'#d7dcf3','Georgia',true)
      text(x,596,q?'归星回响':'四城来信',20,q?'#e7cca0':'#bccce3')
     }
     c.restore()
    }
    for(const src of data){
     const layer=new Image();layer.src=src;await layer.decode();c.drawImage(layer,0,0)
    }
   }
   const {cos,sin,PI,min,max}=Math,ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
   const backgrounds=[]
   function skyLayer(i){
    if(backgrounds[i])return backgrounds[i]
    const pane=document.createElement('canvas')
    pane.width=pane.height=640
    const a=pane.getContext('2d',{willReadFrequently:true})
    a.drawImage(sky,-389,0,1140,641.25)
    a.fillStyle=['#4860a0','#77369c','#126952','#955032','#b7295a','#3254a2'][i]
    a.globalAlpha=.245;a.fillRect(0,0,640,640);a.globalAlpha=1
    const grad=a.createLinearGradient(0,0,0,640)
    grad.addColorStop(0,'#0715329e');grad.addColorStop(.4,'#0c13331c')
    grad.addColorStop(.73,'#15193129');grad.addColorStop(.92,'#09162eee');grad.addColorStop(1,'#040c23')
    a.fillStyle=grad;a.fillRect(0,0,640,640)
    backgrounds[i]=pane
    return pane
   }
   window.drawMotion=frame=>{
    const f=frame/30,k=f*60
    const turn=ease((f-.72)/6.7),gait=ease((f-8.8)/.8)*ease((12.58-f)/.6)
    const attack=ease((f-12.4)/.78)*ease((23.18-f)/.9)
    const stage=f<7.7?'旋转展示':f<9.5?'待机':f<12.5?'奔跑':f<15.8?'试招':f<19.2?'觉醒 Ⅰ':f<22.79?'觉醒 Ⅱ':'待机'
    let margin=10000
    for(const [i,{hero:p,cache,angle}] of poses.entries()){
     const job=p.job,route=f<15.8||f>22.78?null:branches(job)[f<19.2?0:1]
     const id=route?routes[route].ultimate:jobs[job].skills[0]
     const start=route?f<19.2?16.38:19.93:f<14.34?13.38:14.5
     const t=(f-start)*(route?29:31)
     p.route=route;p.cast=t>=0&&t<skills[id].end?{id,t,ultimate:!!route}:null
     p.combo=f>14.34&&f<15.8?1:0
     p.walk=f>=9.53&&f<12.14
     p.travel=max(0,(f-9.53)*317)
     p.restAge=f<7.3?k:f<12?84+(f-7.3)*43:max(0,k-1367)
     const body=animate(p,k+37,cache)
     turntable(cache,body,angle+turn*2*PI+(.22-angle)*gait+(.54-angle)*attack+.046*sin(f*1.8),1000/30)
     prepare(i)
     c.drawImage(skyLayer(i),0,0)
     for(let q=0;q<16;q++){
      const u=(q*131+57*i+11*f+gait*70*sin(2*f))%641,v=535-((q*17+10*i+25*f)%510)
      c.globalAlpha=.08+.21*(1+sin(q+2.7*f))
      c.fillStyle='#ffeab2';c.beginPath();c.arc(u,v,q%4?1.57:2.6,0,2*PI);c.fill()
     }
     c.globalAlpha=1
     const m=1-gait*.17-attack*.285
     const z=2.305*m,y=500-attack*13
     const center=320+[31,5,0,-59,12,2][i]*(1-attack-gait*.87)*cos(turn*2*PI)-(job==='tech'?59:25)*attack
     p.frame=(ctx,L,T,R,B)=>{
      const scale=min(z,612/(R-L), (y-7)/-T, 73/max(.1,B))
      const x=max(10-L*scale,min(center,630-R*scale))
      margin=min(margin,x+L*scale,y+T*scale,640-x-R*scale,580-y-B*scale)
      shadow(x,y,scale)
      ctx.translate(x,y);ctx.scale(scale,scale)
      if(p.cast){ctx.save();trail(ctx,p,body);ctx.restore()}
     }
     c.save();drawModel(c,body,p,false);c.restore()
     text(320,555,route?routes[route].name:jobs[job].name,34,'#ffe9b7','SimSun',true)
     text(320,599,stage+(route||stage==='试招'?'    ·    '+skills[id].name:''),21,'#dfeafa')
     c.strokeStyle='#e2bc7061';c.strokeRect(4.5,4.5,631,631)
     c.restore()
    }
    return {image:c.canvas.toDataURL('image/jpeg',.962).split(',')[1],margin}
   }
  })
  return p
 }
 const page=await stage()
 if(!movie){
  const old=await stage(true)
  const before=await old.evaluate(()=>drawPair(true))
  const after=await page.evaluate(()=>drawPair(false))
  console.log('Pose margins',before.margins,after.margins)
  assert.ok(Math.min(...before.margins,...after.margins)>1)
  await page.evaluate(a=>compare(a),[before.image,after.image])
  await page.screenshot({path:out+'/comparison.png'})
 }else{
  const path=out+'/motion.mp4'
  encoder=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-an','-vf','scale=1620:1080:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-movflags','+faststart',path],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  let min=1000
  for(let n=0;n<720;n++){
   const {image,margin}=await page.evaluate(n=>drawMotion(n),n)
   assert.ok(Number.isFinite(margin)&&margin>=0,'Incomplete frame '+n+' '+margin)
   min=Math.min(min,margin)
   const bytes=Buffer.from(image,'base64')
   if([0,105,154,245,323,412,512,621,666].includes(n))writeFileSync(out+'/pose'+n+'.jpg',bytes)
   if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
   if(n%120===119)console.log(n+1,'frames')
  }
  encoder.stdin.end();assert.equal((await done)[0],0)
  console.log('720 frames, 4320 poses, minimum margin',min)
 }
 assert.deepEqual(errors,[])
}finally{
 if(encoder&&encoder.exitCode==null)encoder.kill()
 await browser?.close()
 server.kill()
}
