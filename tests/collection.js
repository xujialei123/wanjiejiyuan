import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import assert from 'node:assert/strict'
import {cast} from '../config/cast.js'
const out=resolve(process.env.SHOTS||'logs/collection'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,p,phase='init',state,bag,errors=[]
try{
 let url=publicGame
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?20000:10500)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state')state=m
  if(m.type==='bag')bag=m.bag
  if(m.type==='error')errors.push(m.text)
 }))
 await p.addInitScript(()=>{window.voices=[];window.Audio=class extends Audio{constructor(...a){super(...a);voices.push(this)}}})
 await p.goto(url);if(online)await registerQA(p)
 await p.waitForSelector('#net.online')
 const snap=async n=>{await sleep(200);await p.screenshot({path:out+'/'+n+'.png'})}
 const tap=s=>p.locator(s).first().tap()
 const speaking=async id=>{
  await p.waitForFunction(id=>voices.some(v=>!v.paused&&!v.muted&&v.currentTime>.2&&new URL(v.currentSrc).pathname.endsWith('/'+id+'.mp3')),id)
  assert.equal(await p.evaluate(()=>voices.filter(v=>!v.paused&&!v.muted).length),1)
 }
 phase='voice selection'
 await tap('#go');await speaking('start')
 await tap('#jobVoice');await speaking('blade')
 await tap('#titleVoice');await speaking('start')
 await tap('#titleVoice')
 assert.equal(await p.evaluate(()=>voices.every(a=>a.paused)),true)
 for(const job of ['mage','soul','tech','saint','shade','blade']){
  await tap('#'+job);await speaking(job);await snap('selection-'+job)
 }
 await tap('#create');await speaking('line0-0')
 await tap('#advance');await speaking('line0-1')
 await tap('#advance');await speaking('line0-2')
 await snap('lips');await tap('#cut')
 assert.equal(await p.evaluate(()=>voices.every(a=>a.paused)),true)
 phase='npc'
 await p.waitForSelector('#port');await sleep(600)
 await p.locator('#npc0 span').tap()
 await p.waitForSelector('.speaker canvas');await speaking('hi0')
 await snap('greeting')
 await tap('[data-voice="part0-0"]');await speaking('part0-0')
 await snap('speaking')
 await tap('[data-voice="task0"]');await speaking('task0')
 await tap('#dismiss')
 assert.equal(await p.evaluate(()=>voices.every(a=>a.paused)),true)
 console.log('entry, six heroes, intro, NPC, task and chapter playback OK')
 phase='book'
 await tap('#gearBag');await snap('inventory')
 await tap('[data-op=book]')
 const list='.bookShelf button[data-item]'
 await p.waitForSelector(list)
 assert.equal(await p.locator(list).count(),95)
 assert.equal(await p.locator(list+' .engraved').count(),6)
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(v=>v.name.includes('legends.webp')&&v.responseEnd))
 assert.equal(await p.locator(list+'.owned').count(),6)
 await snap('collection')
 await tap('[data-group="圣物"]')
 assert.equal(await p.locator(list).count(),4)
 await tap('[data-item="a3"]')
 assert.match(await p.innerText('.bookEntry'),/未开放/)
 assert.equal(await p.locator('[data-book=go]').count(),0)
  await tap('[data-group="秘藏"]')
  assert.equal(await p.locator(list).count(),11)
  await tap('[data-item="d3"]')
  assert.match(await p.innerText('.bookEntry'),/无字王冢/)
  assert.match(await p.innerText('.bookEntry'),/未开放/)
  await tap('[data-item="d0"]')
  assert.match(await p.innerText('.bookEntry'),/断缆航铃/)
  assert.match(await p.innerText('.bookEntry'),/保底还需 6 次/)
  await snap('den')
 await tap('[data-group="界域"]')
 assert.equal(await p.locator(list).count(),40)
 await p.fill('.bookFilter input','晶背蛛')
 assert.equal(await p.locator(list).count(),10) // Both the valley and the tomb have crystal spiders.
 await tap('[data-item="w0-1"]')
 await tap('[data-book=pin]');await p.waitForSelector('[data-book=pin].picked')
 assert.equal(bag.target,'w0-1')
 await snap('focus')
 await tap('[data-book=close]');await p.waitForSelector('#pursuit:visible');await snap('tracked')
 phase='restore'
 const code=state.code
 await p.reload();await p.waitForSelector('#pursuit:visible')
 assert.equal(state.code,code)
 await tap('#pursuit')
 await p.waitForSelector('.bookShelf .picked[data-item="w0-1"]')
 for(const [w,h] of [[1280,720],[667,375],[390,844],[360,740],[844,390]]){
  await p.setViewportSize({width:w,height:h});await sleep(230)
  await snap('codex'+w)
  const overflow=await p.evaluate(()=>['#forge','.bookBody','.bookList','.bookEntry','.bookFilter','.bookShelf','.bookTop'].filter(s=>{
   const el=document.querySelector(s)
   return el.scrollWidth>el.clientWidth+2
  }))
  assert.deepEqual(overflow,[],String(w)+' layout '+overflow)
 }
 await tap('[data-book=pin]');await p.waitForSelector('[data-book=pin]:not(.picked)')
 assert.equal(bag.target,null)
 await tap('[data-group="通用"]');await tap('[data-item="s0-0"]')
 await tap('[data-book=inspect]');await p.waitForSelector('#forge .detail')
 await tap('[data-op=book]');await tap('[data-group="界域"]')
 await tap('[data-item="w0-1"]');await tap('[data-book=go]')
 await p.waitForSelector('.riskBox');await snap('lead')
 await tap('#dismiss')
 console.log('gear catalog, locked areas, search, tracking, reconnect, inspect and navigate OK')
 phase='audio decode'
 const n=await p.evaluate(async ids=>{
  const ctx=new AudioContext()
  for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(async id=>{
   const req=await fetch('client/media/'+id+'.mp3')
   const decoded=await ctx.decodeAudioData(await req.arrayBuffer())
   if(decoded.duration<.8)throw Error(id+' too short')
  }))
  await ctx.close()
  return ids.length
 },Object.keys(cast))
 assert.deepEqual(errors,[])
 console.log('PASS',n,'decoded MP3 files')
}catch(e){
 console.log('failed phase',phase,errors)
 if(p)await p.screenshot({path:out+'/failed.png'}).catch(()=>{})
 throw e
}finally{await browser?.close();server?.kill()}
