// Portrait, real mesh and turn comparison. No mirror, stretch or paint over
// the rendered model. Optional historical column from the last release.
import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/likeness'),old=process.argv.includes('--compare')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(out+'/profiles-')},windowsHide:true})
const errors=[]
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
 const stage=async prior=>{
  const page=await browser.newPage({viewport:{width:1480,height:1390}})
  page.on('pageerror',e=>errors.push(String(e)))
  if(prior)await page.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1)
   if(!/^(?:client\/(?:animation|media)|config)\/[a-zA-Z0-9._-]+\.(?:webp|js)$/.test(name))return route.continue()
   const body=execFileSync('git',['show','c65ceed:'+name],{maxBuffer:6<<20,windowsHide:true})
   return route.fulfill({contentType:name.endsWith('js')?'text/javascript':'image/webp',body})
  })
  await page.goto(url+'/client/login.html')
  await page.evaluate(async()=>{
   document.open();document.write('<body style="margin:0;background:#0b152d"></body>');document.close()
   const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
   const {order,originalSex,pack}=await import('/config/identity.js')
   const {jobs,skills}=await import('/config/game.js')
   const {ready,paintFace}=await import('/client/animation/visage.js')
   const {cervical}=await import('/client/animation/skull.js')
   const {facing}=await import('/client/animation/balance.js')
   const {guides}=await import('/client/animation/materials.js')
   await ready
   await (await import('/client/animation/mesh.js')).fabrics
   function make(w,h,parent=document.body){
    const cv=document.createElement('canvas')
    cv.width=w;cv.height=h;parent.append(cv)
    return cv
   }
   const scale=1/(.899*.938*.196)
   window.model=(job,i,alternate,frame=0)=>{
    const look=pack(job,{body:originalSex[i]^Number(alternate)})
    const hero={job,look,id:'actor',face:1,hp:1,h:0,combo:0,preview:true,detail:true,lens:1,closeUp:true,inTown:true,studio:true,restAge:38}
    const t=48+frame,rig=animate(hero,t,{})
    return [hero,rig]
   }
   function capture(i,opt,show,cx,cy,c,alt=false){
    const job=order[i],[p,r]=model(job,i,alt,opt.tick||0)
    if(opt.feeling)p.feeling=opt.feeling
    r.yaw=opt.angle??facing[job]
    if(opt.neutral){r.gaze=(.042-.13*r.pitch)/.87;r.twist=0;r.stance=0}
    const pivot=cervical(r)
    c.save();c.beginPath();c.rect(cx-114,cy-112,228,224);c.clip()
    c.translate(cx,cy+108)
    c.scale(scale,scale)
    c.translate(-pivot.x*Math.cos(r.yaw),-pivot.y)
    drawModel(c,r,p,false)
    c.restore()
    return p.renderer
   }
   window.spin=alt=>{
    const cv=make(228*8,224*6),ctx=cv.getContext('2d')
    ctx.fillStyle='#1b2a44';ctx.fillRect(0,0,cv.width,cv.height)
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
     const angle=Math.PI*(.50-.125*j)
     capture(i,{angle,tick:18,neutral:true},true,114+228*j,112+224*i,ctx,alt)
    }
    cv.remove()
    return cv.toDataURL()
   }
   window.column=async alt=>{
    const cv=make(228,224*6),c=cv.getContext('2d')
    for(let i=0;i<6;i++)capture(i,{angle:Math.PI/2,neutral:true},false,114,112+i*224,c,alt)
    cv.remove()
    return cv.toDataURL()
   }
   window.report=async(alt,prior,states)=>{
    const w=228,n=6,cols=6,cv=make(w*cols+108,224*n+56)
    const c=cv.getContext('2d',{willReadFrequently:true}),count={}
    const label=(text,x,y,sz,col)=>{
     c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
     c.font='bold '+sz+'px "Microsoft YaHei",sans-serif';c.fillText(text,x,y)
    }
    c.fillStyle='#0a1429';c.fillRect(0,0,cv.width,cv.height)
    const names=states?['角色头像','平静','专注','释然','对白','闭目']:['角色头像',prior?'0.13.0 正面':'游戏正面',prior?'0.14.0 正面':'微侧','选角角度','正侧','后侧']
    for(let j=0;j<cols;j++)label(names[j],108+w*(j+.5),27,21,j===2?'#ffcb70':'#e1eafa')
    for(let i=0;i<n;i++){
     const y=56+224*i,job=order[i]
     label(jobs[job].name,54,y+112,16,'#ffe2b0')
     const hero=model(job,i,alt)[0],icon=make(192,192);paintFace(icon,hero)
     await Promise.resolve();await Promise.resolve()
     for(let j=0;j<cols;j++){
      const x=108+j*w
      const g=c.createRadialGradient(x+w*.5,y+104,16,x+w*.5,y+104,159)
      g.addColorStop(0,'#435875');g.addColorStop(1,'#1b2a44')
      c.fillStyle=g;c.fillRect(x+1,y+1,w-2,222)
      if(!j){
       const col=i+6*Number(alt)
       const dx=[106,101,100,106,104,102,104,105,100,106,105,101][col]
       const dy=[174,171,171,173,174,169,179,181,181,174,177,178][col]
       c.drawImage(icon,x+114-dx,y+190-dy)
       continue
      }
      if(prior&&!states&&j===1)continue
      const pose=states?[null,{}, {feeling:{mood:-.9,accent:.86,jaw:.12,wide:.38}},
       {feeling:{mood:1,accent:.21,jaw:.18,wide:.9}}, {feeling:{mood:.31,accent:.59,jaw:.8,wide:.68}},{feeling:{blink:1}}][j]:
       j<3?{angle:j===1||prior?Math.PI/2:1.18,neutral:true}:j===3?{}:{angle:j===4?.035:-.92}
      if(states)pose.angle=1.42
      const driver=capture(i,pose,true,x+w*.5,y+112,c,alt)
      count[driver]=(count[driver]||0)+1
      const pixels=c.getImageData(x+41,y+19,146,151).data
      let dark=0,lit=0
      for(let k=0;k<pixels.length;k+=4){
       if(pixels[k]+pixels[k+1]+pixels[k+2]<14)dark++
       if(pixels[k]>118)lit++
      }
      if(dark>150||lit<50)throw Error(job+' view '+j+' invalid material '+dark+'/'+lit)
     }
     icon.remove()
    }
    if(prior&&!states){
     const img=new Image();img.src=prior;await img.decode();c.drawImage(img,108+w,56)
    }
    const comparisons=[]
    if(prior&&!states)for(let i=0;i<6;i++){
     // Same world-to-pixel scale, only translate the nose axis and chin.
     // Compare the artist's fixed landmark patches without fitting offsets.
     const index=i+(alt?6:0),chin=[174,171,171,173,174,169,179,181,181,174,177,178][index]
     const [axis,mouth,left,eye,right]=guides[index]
     const test=[[left,eye,12,8],[right,eye,12,8],[axis,mouth,11,6],[axis,mouth-12,7,6]]
     const diff=[0,0]
     let samples=0
     for(const [x,y,r,h] of test){
      const pixels=j=>c.getImageData(108+w*j+114-axis+x-r,56+224*i+190-chin+y-h,r*2+1,h*2+1).data
      const a=pixels(0),b=pixels(1),d=pixels(2)
      for(let k=0;k<a.length;k++)if(k%4!==3){
       diff[0]+=Math.abs(a[k]-b[k]);diff[1]+=Math.abs(a[k]-d[k]);samples++
      }
     }
     comparisons.push({index,job:order[i],samples,old:+(diff[0]/samples).toFixed(3),current:+(diff[1]/samples).toFixed(3)})
    }
    cv.remove()
    return [cv.toDataURL(),count,comparisons]
   }
  })
  return page
 }
 const last=old?await stage(true):null,page=await stage(false)
 for(const alt of [false,true]){
  if(process.env.SPIN){
   const uri=await page.evaluate(a=>spin(a),alt)
   writeFileSync(out+'/spin'+Number(alt)+'.png',Buffer.from(uri.split(',')[1],'base64'))
  }
  const previous=last?await last.evaluate(alt=>column(alt),alt):null
  for(const expression of [false,true]){
   if(alt&&expression||process.env.QUICK&&expression)continue
   const [uri,count,metrics]=await page.evaluate(args=>report(...args),[alt,previous,expression])
   const name=expression?'speech':alt?'other':'front'
   writeFileSync(out+'/'+name+'.png',Buffer.from(uri.split(',')[1],'base64'))
   console.log(name,count)
   if(metrics.length){
    writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2))
    console.table(metrics)
    for(const row of metrics){
     assert.equal(row.samples,4032)
     assert.ok(row.current<row.old&&row.current<24,'facial landmark error '+JSON.stringify(row))
    }
   }
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
