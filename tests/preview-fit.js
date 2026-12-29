import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/coverage')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage()
 await p.goto(url)
 await p.waitForSelector('#net.online')
 const expanded=process.argv.includes('--routes')
 const result=await p.evaluate(async expanded=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {wardrobe}=await import('/client/animation/actors.js'),{jobs,skills,routes,branches}=await import('/config/game.js')
  const {pack,design}=await import('/config/identity.js')
  await wardrobe
  const {previewFrame,frameSize:{width,height}}=await import('/client/animation/framing.js')
  const cv=document.createElement('canvas');cv.width=width;cv.height=height
  const c=cv.getContext('2d',{willReadFrequently:true})
  const result={poses:0,margin:Infinity,biggestStep:0}
  for(const [job,info] of Object.entries(jobs)){
   const player={job,preview:true,hp:1,h:0,walk:false,travel:0,inTown:true,face:1,combo:1}
   result[job]=0
   const cases=expanded?branches(job).flatMap((k,i)=>[[k,routes[k].skill,i],[k,'greet',1-i]]):['greet',info.skills[0],...(job==='blade'?['stab']:[])].map(id=>[null,id,0])
   for(const [route,action,body] of cases){
    if(route){
     player.route=route;player.signet=360447
     player.look=pack(job,{...design(job),body,build:2,hair:1+body,dress:2,dye:1})
    }
    const span=[0,0,0,0]
    const limit=height-42
    const greet=action==='greet',duration=greet?10:skills[action].end
    for(let i=0;i<8;i++){
     const cache={},fit=previewFrame()
     let last,frameTime
     player.frame=(ctx,L,T,R,B)=>{
      fit(ctx,L,T,R,B)
      const m=ctx.getTransform()
      result.margin=Math.min(result.margin,m.e+m.a*L,m.f+m.d*T,width-m.e-m.a*R,limit-m.f-m.d*B)
      if(i===0){span[0]=Math.min(span[0],Math.floor(L));span[1]=Math.max(span[1],Math.ceil(R))}
      if(i===2){span[2]=Math.min(span[2],Math.floor(L));span[3]=Math.max(span[3],Math.ceil(R))}
      if(last&&Math.abs(m.e-last.e)>result.biggestStep){
       result.biggestStep=Math.abs(m.e-last.e)
       result.at=[job,action,i,frameTime,Math.round(last.e),Math.round(m.e)]
      }
      last=m
      result.poses++;result[job]++
     }
     for(let t=greet?0:-6;t<=duration+(greet?0:8);t+=greet?2:1){
      frameTime=t
      player.cast=greet||t<0||t>=duration?null:{id:action,t}
      player.salute=greet?t/10:0
      const r=animate(player,t+1,cache)
      r.yaw=i*Math.PI/4
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height)
      fit.prepare(action,greet?1000:t,duration,r.yaw,1000/46)
      drawModel(c,r,player,false)
     }
    }
    result[(route||job)+'-'+action]=span
   }
  }
  return result
 },expanded)
 console.log(JSON.stringify(result))
 if(expanded)assert.ok(result.poses>4000)
 else assert.equal(result.poses,2312)
 assert.ok(result.biggestStep<20,'Do not abruptly pan at the peak of a weapon swing')
 assert.ok(result.margin>=-.01,'Each mesh must fit on-screen, including the weapon tip and trailing cloak')
}finally{await browser?.close();server.kill()}
