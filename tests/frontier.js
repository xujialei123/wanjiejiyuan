import {createBag,generate} from '../server/armory.js'
import {profiles} from '../server/progress.js'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/frontier'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,phase='init',state,bag,issues=[]
try{
 let url=publicGame
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?20000:10500)
 p.on('pageerror',e=>{issues.push(e.name);if(!online)console.log(e.message)})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state')state=m
  if(m.type==='bag')bag=m.bag
  if(m.type==='error')console.log(m.text)
 }))
 if(!online)await p.route('**/faces.webp*',async route=>{
  await sleep(1750);await route.continue()
 })
 if(!online)await p.addInitScript(()=>{
  const Base=window.WebSocket
  window.WebSocket=class extends Base{
   constructor(...args){super(...args);window.dropLocalLink=()=>this.close(4003)}
  }
 })
 await p.addInitScript(()=>{window.Audio=class extends Audio{constructor(...a){super(...a);window.storyVoice=this}}})
 await p.goto(url);if(online)await registerQA(p)
 await p.waitForSelector('#net.online')
 const snap=async n=>{await sleep(290);await p.screenshot({path:out+'/'+n+'.png'})}
 const tap=s=>p.locator(s).first().tap()
 const wait=async(f,ms=9000)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error(String(f));await sleep(20)}}
 if(!online){
  const saves=profiles(out+'/saves'),{key,data}=saves.open(null,'blade'),b=createBag('blade')
  b.items.push(generate(b,'blade','elite',Math.random,{slot:0,set:1,tier:3}))
  saves.save(key,data,b)
  await p.evaluate(key=>localStorage.save_blade=key,key)
  await p.reload();await p.waitForSelector('#net.online')
 }
 phase='lobby'
 if(online){await tap('#go');await tap('#blade')}
 else await tap('#slot0')
 await sleep(250);await snap('cold')
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(v=>v.name.includes('faces.webp')))
 await p.waitForSelector('#portrait[data-ready=true]')
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(v=>v.name.includes('couture.webp')&&v.decodedBodySize>0))
 await sleep(300);await snap('hero');await tap('#create');await p.waitForSelector('#port');await p.waitForSelector('#chronicle[open]');await p.waitForFunction(()=>window.storyVoice?.currentTime>.55&&!storyVoice.paused&&!storyVoice.muted);await snap('intro')
 await tap('#advance');await sleep(700);await snap('cast');await tap('#advance');await sleep(620);await snap('npc');await tap('#cut')
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(v=>v.name.includes('wharf.webp')));await sleep(800);await snap('town')
 if(!online){
  await p.keyboard.down('a');await sleep(700);await p.keyboard.up('a');await sleep(400)
  const code=state.code
  await p.evaluate(()=>window.dropLocalLink())
  await p.waitForSelector('#starLink[open]');await snap('reconnect')
  await p.waitForSelector('#starLink[open]',{state:'hidden'})
  await wait(()=>state.street?.[0]?.x<1800)
  assert.equal(state.code,code)
  await snap('resumedTown')
 }
 phase='wild';await tap('#wild');await p.waitForSelector('#start');await snap('entry')
 await tap('#start');await wait(()=>state.game?.wild,25000);await sleep(700);await snap('camp')
 const me=()=>state.players[0]
 if(!online){
  await tap('#pk');await snap('prompt');await tap('#abstain');assert.ok(!me().pk)
  await tap('#pk');await tap('#proceed');await wait(()=>me().pk);await tap('#pk');await wait(()=>!me().pk)
 }
 const x=me().x,z=me().z
 assert.equal(me().zone,0);assert.equal(state.game.zone,0)
 const cdp=await p.context().newCDPSession(p)
 const box=await p.locator('#stick').boundingBox()
 const stick=(dx,dy)=>({x:box.x+box.width*(.5+dx),y:box.y+box.height*(.5+dy),id:1})
 const multi=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 await multi('Start',stick(0,0));await multi('Move',stick(-.22,-.23))
 await wait(()=>me().x<x-81&&me().z<z-81)
 await multi('End')
 await wait(()=>!me().walk)
 const original=[me().id,me().zone,me().x,me().z,state.code]
 await p.reload()
 await p.waitForSelector('#outpost:not([hidden])')
 await p.waitForFunction(()=>['soil','overland','couture'].every(k=>performance.getEntriesByType('resource').some(v=>v.name.includes(k+'.webp')&&v.decodedBodySize>0)),null,{timeout:25000})
 assert.deepEqual([me().id,me().zone,me().x,me().z,state.code],original)
 console.log('same room and both axes retained after reload')
 await snap('resumedField')
 await p.evaluate(()=>{
  window.frames09=[];window.output09=[]
  const render=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(i,...args){
   if(this.canvas.id==='field'&&output09.length<1100&&i instanceof HTMLCanvasElement&&(i.width===1024&&i.height===1024||i.width===430&&i.height===328||i.width===688&&i.height===525))output09.push([performance.now(),i.width])
   return render.call(this,i,...args)
  }
  const start=performance.now()
  requestAnimationFrame(function tick(t){if(t-start<4700){window.frames09.push(t);requestAnimationFrame(tick)}})
 })
 for(const [key,done] of [['w',()=>me().z<z-350],['s',()=>me().z>=z],['a',()=>me().x<x-200],['d',()=>me().x>x+410]]){
  await p.keyboard.down(key);await wait(done);await p.keyboard.up(key)
 }
 await snap('wild')
 await p.keyboard.down('j');await p.keyboard.down('k')
 await sleep(1400);await snap('attack')
 await p.keyboard.up('j');await p.keyboard.up('k')
 const timing=await p.evaluate(()=>{
  const a=window.frames09,d=a.slice(1).map((v,i)=>v-a[i]).sort((a,b)=>a-b)
  return {samples:d.length,fps:Math.round(d.length*1000/(a.at(-1)-a[0])),p95:Math.round(d[Math.floor(d.length*.95)]),pixels:document.querySelector('#field').width}
 })
 console.log('844x390 Chrome rAF walk+attack',timing)
 const frames=await p.evaluate(()=>{
  const a=output09.filter(([,width])=>width===1024).map(([time])=>time)
  const d=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b)
  return {total:output09.length,gpu:a.length,draws:a.length>1?Math.round(d.length*1000/(a.at(-1)-a[0])):0,p95:d.length?Math.round(d[Math.floor(d.length*.95)]):null}
 })
 console.log('Wild field actor draws',frames)
 assert.ok(frames.total>30)
 if(process.env.GL)assert.ok(frames.gpu>30)
 if(process.env.SOFT)assert.equal(frames.gpu,0)
 await tap('#outpost [role=button]');await snap('chart');await tap('#outpost canvas:not(.radar)')
 await p.setViewportSize({width:390,height:844});await snap('portrait')
 await p.setViewportSize({width:844,height:390})
 await tap('#leavePad');await snap('returnDialog');await tap('#proceed');await wait(()=>state.stage==='lobby')
 await tap('#gearBag');await p.waitForSelector('#forge[open]');await snap('gear')
 if(!online){
  await p.locator('[data-uid="1"]').click()
  assert.equal(await p.locator('[data-op=inherit]').count(),1)
  const source=await p.locator('#choice-inherit').inputValue()
  await p.locator('[data-op=enhance]').click();await wait(()=>bag.items.some(x=>x.level===1))
  await p.locator('[data-op=inherit]').scrollIntoViewIfNeeded();await snap('inheritPreview')
  await tap('[data-op=inherit]');await snap('inheritDialog');await tap('#proceed');await wait(()=>bag.items.find(x=>x.uid===Number(source)).level===1)
  await snap('inherit')
 }
 await tap('[data-op=close]');await tap('#leave')
 assert.deepEqual(issues,[]);console.log('PASS outdoor gate, controls, wild map, town return, gear')
}catch(e){console.error('failure',phase,online?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
