// One emulated touch display and three ordinary protocol clients. All four
// cast together in a fresh local dungeon without modifying any server state.
import {design,pack} from '../config/identity.js'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',...(process.env.SHOTS?{WANJIE_SAVES:resolve(process.env.SHOTS,'saves')}:{})},windowsHide:true})
const peers=[]
let browser,state,bursts=0
async function wait(cond){
 for(let i=0;i<200;i++){if(cond())return;await sleep(25)}
 throw Error('timeout '+String(cond))
}
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:Number(process.env.DPR||2)})
 const cpu=Number(process.env.CPU_RATE||1)
 if(cpu>1){
  const debug=await p.context().newCDPSession(p)
  await debug.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 }
 const errors=[]
 const dye=!!process.env.COSTUME
 if(process.env.MEMORY){
  await p.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const get=HTMLCanvasElement.prototype.getContext
   const seen=new WeakSet()
   const m=window.mem={contexts:0,layers:0,depth:0,colors:0,vertices:0,copies:0,traffic:0,lost:0,replaced:0,accelerated:0,software:0}
   HTMLCanvasElement.prototype.getContext=function(key,arg){
    const ctx=get.call(this,key,arg)
    if(ctx&&!seen.has(ctx)){
     seen.add(ctx)
     if(key==='webgl2'){
      m.contexts++
      this.addEventListener('webglcontextlost',()=>m.lost++)
      this.addEventListener('webglcontextrestored',()=>m.replaced++)
     }
     if(this.width===430&&this.height===328&&key==='2d'){
      if(arg?.willReadFrequently)m.software++
      else m.accelerated++
     }
    }
    return ctx
   }
   for(const name of ['texStorage3D','texStorage2D','texSubImage3D','bufferData']){
    const fn=gl[name]
    gl[name]=function(...args){
     if(name==='texStorage3D')m.layers+=4*args[3]*args[4]*args[5]
     if(name==='texStorage2D'&&args[2]===this.RGBA8)m.colors+=4*args[3]*args[4]
     if(name==='texStorage2D'&&args[2]===this.DEPTH_COMPONENT24)m.depth+=4*args[3]*args[4]
     if(name==='bufferData')m.vertices+=args[1]?.byteLength||args[1]
     if(name==='texSubImage3D'){m.copies++;m.traffic+=args[5]*args[6]*args[7]*4}
     return fn.apply(this,args)
    }
   }
  })
 }
 const profiler=process.env.PROFILE==='1'?await p.context().newCDPSession(p):null
 p.on('pageerror',e=>errors.push(e.message))
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state'){
   state=m;bursts=Math.max(bursts,m.players.filter(q=>q.cast).length)
  }
 }))
 await p.goto(url);await p.waitForSelector('#net.online')
 await p.tap('#go');await p.tap('#soul')
 if(dye){
  await p.tap('#pickLook')
  for(const key of ['body-0','dye-1','dress-0','hair-1','color-5'])await p.tap('#pick-'+key)
 }
 await p.tap('#create');await p.tap('#cut');await wait(()=>state?.stage==='lobby')
 await p.tap('#gate0');await p.waitForSelector('#start')
 const send=(w,type,data={})=>w.send(JSON.stringify({type,...data}))
 for(const job of ['tech','shade','saint']){
  const w=new WebSocket(url.replace('http:','ws:')+'/room')
  peers.push(w);await once(w,'open')
  const i=peers.length
  const look=dye?pack(job,{...design(job),body:i>>1,dye:i+1,dress:i%3,hair:1+i%2,color:5-i}):0
  send(w,'join',{job,code:state.code,look});send(w,'ready')
 }
 await wait(()=>state.players.filter(q=>q.ready).length===3)
 if(dye)assert.equal(new Set(state.players.map(q=>q.look)).size,4)
 await p.tap('#start');await p.waitForSelector('#stick')
 await p.evaluate(()=>{
  let drawn=false
  window.draws=[];window.heroes={gpu:0,layers:0}
  const orig=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(i,...args){
   if(this.canvas.id==='field'&&i.width===1024&&i.height===1024&&i instanceof HTMLCanvasElement)heroes.gpu++
   if(this.canvas.id==='field'&&i.width===430&&i.height===328)heroes.layers++
   if(this.canvas.id==='field'&&(i.width===430&&i.height===328||i.width===1024&&i.height===1024||i.width===688&&i.height===525)&&!drawn){drawn=true;draws.push(performance.now());queueMicrotask(()=>drawn=false)}
   return orig.call(this,i,...args)
  }
 })
 const baseline=process.env.MEMORY?await p.evaluate(()=>({...window.mem})):null
 if(profiler){
  await profiler.send('Profiler.enable');await profiler.send('Profiler.start')
 }
 const rounds=Number(process.env.ROUNDS||10)
 for(let i=0;i<rounds;i++){
  const keys=i<2?['d']:['l','k','j']
  for(const w of peers)send(w,'keys',{keys})
  if(i===0)await p.keyboard.down('d')
  if(i===2){await p.keyboard.up('d');for(const k of keys)await p.keyboard.down(k)}
  await sleep(425)
 }
 if(profiler){
  const {profile}=await profiler.send('Profiler.stop')
  const rows=new Map()
  for(const node of profile.nodes){
   const f=node.callFrame,name=(f.functionName||'anonymous')+' '+f.lineNumber
   rows.set(name,(rows.get(name)||0)+node.hitCount)
  }
  console.log('CPU samples',profile.samples.length,[...rows].sort((a,b)=>b[1]-a[1]).slice(0,22))
 }
 if(baseline){
  const after=await p.evaluate(()=>({...window.mem}))
  console.log('Graphics allocation',after,'uploads during combat',after.copies-baseline.copies,'bytes',after.traffic-baseline.traffic)
  if(process.env.GL)assert.equal(after.contexts,1)
  assert.equal(after.lost,0)
 }
 assert.equal(bursts,4);assert.deepEqual(errors,[])
 const result=await p.evaluate(()=>{
  const a=window.draws,d=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b)
  return {gpu:heroes.gpu,stamps:heroes.layers,long:d.filter(t=>t>60).length,max:Math.round(d.at(-1)),renderHz:Math.round(d.length*1000/(a.at(-1)-a[0])),p95ms:Math.round(d[Math.floor(d.length*.95)]),width:document.querySelector('#field').width}
 })
 console.log('simultaneous skills',bursts,'CPU factor',cpu,result)
 if(rounds>12)console.log('draws per second',await p.evaluate(()=>Array.from({length:Math.floor((draws.at(-1)-draws[0])/1000)},(_,i)=>draws.filter(t=>t-draws[0]>=1000*i&&t-draws[0]<1000*i+1000).length)))
 assert.ok(result.renderHz>0&&result.stamps>0)
 if(process.env.SOFT)assert.equal(result.gpu,0)
 if(process.env.GL)assert.ok(result.gpu>0)
}finally{for(const w of peers)w.terminate();await browser?.close();server.kill()}
