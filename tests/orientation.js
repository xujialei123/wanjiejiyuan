// Check the town header after rotating, including tiny displays and long names.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {publicGame,registerQA} from './public.js'
import {mkdirSync,existsSync,mkdtempSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/orientation')
mkdirSync(out,{recursive:true})
const online=process.argv.includes('--online')
const server=!online&&spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ORIGIN:'',EPOCH_ACCOUNTS:'1',PORT:'0',WANJIE_SAVES:mkdtempSync(out+'/saves-')},windowsHide:true})
let browser
try{
 const url=online?publicGame:(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?26000:12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 if(online)await registerQA(p)
 else{
  await p.tap('#register');await p.fill('#name','qa'+randomBytes(8).toString('hex'))
  await p.fill('#password',randomBytes(24).toString('hex'));await p.tap('#submit')
 }
 await p.waitForSelector('#net.online')
 await p.tap('#go');await p.tap('#soul')
 await p.fill('#name','夜渡星河舟上听风雪落')
 await p.tap('#create');await p.tap('#cut')
 for(const [width,height] of [[320,640],[360,740],[844,390],[390,844],[667,375]]){
  await p.setViewportSize({width,height});await delay(400)
  const invalid=await p.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   const name=document.createRange()
   name.selectNodeContents(document.querySelector('.location h2'))
   const header=name.getBoundingClientRect(),stick=rect('#stick')
   const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
   const blocked=[...document.querySelectorAll('#stick,.walkTip button,#tools button,.resident')].filter(el=>{
    if(!el.offsetWidth)return false
    const a=el.getBoundingClientRect(),at=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)
    return !el.contains(at)||a.top<0||a.bottom>innerHeight+.1||a.left<0||a.right>innerWidth+.1
   }).map(el=>el.id)
   if(header.top<0||overlap(header,rect('#tools')))blocked.push('header')
   const member=document.querySelector('.crew span')
   if(innerWidth<innerHeight&&member.scrollWidth>member.clientWidth+1)blocked.push('roster name')
   for(const el of document.querySelectorAll('.walkTip button,.portActions button')){
    if(overlap(stick,el.getBoundingClientRect()))blocked.push('stick over '+el.id)
   }
   return blocked
  })
  if(invalid.length){
   console.log('viewport diagnostic',errors.slice(0,3),await p.evaluate(names=>names.map(name=>{
    const el=document.getElementById(name),b=el?.getBoundingClientRect()
    return [name,b?.toJSON(),b&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.outerHTML.slice(0,110),document.querySelector('.street').getBoundingClientRect().toJSON()]
   }),invalid))
   await p.screenshot({path:out+'/invalid'+width+'.png'})
  }
  assert.deepEqual(invalid,[],String(width)+' obscured controls: '+invalid.join(','))
  assert.equal(await p.innerText('.location h2'),'夜渡星河舟上听风雪落')
  await p.screenshot({path:out+'/town'+width+'.png'})
 }
 console.log('PASS five mobile layouts with long role name, no covered header or controls')
 await p.setViewportSize({width:320,height:640});await delay(400)
 const cdp=await p.context().newCDPSession(p)
 const ring=await p.locator('#stick').boundingBox()
 const touch=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:dx==null?[]:[{x:ring.x+ring.width*(.5+dx),y:ring.y+ring.height/2,id:1}]})
 const position=()=>p.locator('#well0').evaluate(el=>parseFloat(el.style.left))
 const from=await position()
 await touch('Start',0);await touch('Move',.38);await delay(540);await touch('End')
 assert.ok((await position())<from-6)
 for(const direction of ['west','east']){
  await p.tap('#'+direction)
  await p.waitForSelector('#journey[open] .gateView')
  await p.tap('#dismiss');await p.waitForSelector('#journey[open]',{state:'hidden'})
  await delay(260)
  const well=p.locator(direction==='west'?'#well0':'#well1')
  assert.equal(await well.evaluate(el=>getComputedStyle(el).outlineStyle),'none')
  const signs=await p.locator('.resident span').evaluateAll(nodes=>nodes.map(el=>{
   const a=el.getBoundingClientRect()
   return el.scrollWidth<=el.clientWidth+1&&el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))
  }))
  assert.deepEqual(signs,[true,true,true,true])
  await p.screenshot({path:out+'/'+direction+'.png'})
 }
 await p.tap('#middle')
 await p.waitForFunction(x=>Math.abs(parseFloat(document.querySelector('#well0').style.left)-x)<2,from)
 await p.tap('#npc0 span');await p.waitForSelector('#journey[open] .speaker')
 await p.tap('#dismiss');await p.waitForSelector('#journey[open]',{state:'hidden'})
 await p.reload();await p.waitForSelector('#port');await delay(350)
 assert.equal(await p.innerText('.location h2'),'夜渡星河舟上听风雪落')
 await p.tap('#leave');await p.waitForSelector('#go')
 await p.tap('#logout');await p.waitForSelector('#register')
 assert.deepEqual(errors,[])
 console.log('PASS town joystick, both wells, city center and name after reload')
}finally{
 await browser?.close()
 if(server)server.kill()
}
