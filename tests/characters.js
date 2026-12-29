import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import {publicGame} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/characters')
const online=process.argv.includes('--online'),guest=process.argv.includes('--guest')
if(online&&guest)throw Error('Local guest test only')
mkdirSync(out,{recursive:true})
const account='qa'+randomBytes(8).toString('hex'),password=randomBytes(24).toString('hex')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,p,phase='init',errors=[],url=publicGame,heroes
async function start(){
 if(online)return
 server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ACCOUNTS:guest?'0':'1',PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
 server.stderr.pipe(process.stderr)
 url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
}
const tap=s=>p.locator(s).first().tap()
const visible=s=>p.waitForSelector(s)
const snap=async n=>{await sleep(300);await p.screenshot({path:out+'/'+n+'.png'})}
const value=()=>p.inputValue('#name')
const verify=async(job,name)=>{
 await visible('#'+job+'.chosen')
 assert.equal(await value(),name)
}
const select=async()=>{await visible('#net.online');await tap('#go');await visible('#portrait')}
const enter=async name=>{
 await tap('#create');await visible('#port')
 await sleep(200)
 if(await p.isVisible('#chronicle[open]'))await tap('#cut')
 assert.equal(await p.innerText('.location h2'),name)
 assert.equal(await p.innerText('.crew span'),name)
}
async function auth(create,user=account){
 if(guest)return
 await visible('#register')
 if(create)await tap('#register')
 await p.fill('#name',user)
 await p.fill('#password',password)
 await tap('#submit')
 await visible('#net.online')
}
async function open(){
 p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?25000:11500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='account'){
   heroes=m.heroes
   if(m.heroes.some(h=>Object.keys(h).sort().join()!=='job,name'))errors.push('unexpected roster data')
  }
 }))
 await p.goto(url)
}
try{
 await start()
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 await open();await auth(true)
 phase='draft after reload'
 await select();await tap('#mage');await p.fill('#name','月落星河')
 await p.reload();await select();await verify('mage','月落星河')
 await tap('#blade');await verify('blade','')
 await tap('#mage');await verify('mage','月落星河')
 phase='in-room refresh'
 await enter('月落星河')
 const code=await p.innerText('.crewList .number')
 await p.reload();await visible('#port')
 assert.equal(await p.innerText('.location h2'),'月落星河')
 assert.equal(await p.innerText('.crewList .number'),code)
 await tap('#leave');await select();await verify('mage','月落星河')
 if(!guest)assert.deepEqual(heroes,[{job:'mage',name:'月落星河'}])
 await snap('saved-mage')
 phase='rename and practice'
 await p.fill('#name','风铃_09');await enter('风铃_09')
 await tap('#leave');await select();await verify('mage','风铃_09')
 await p.fill('#name','练习另取');await tap('#practice')
 await p.waitForSelector('[data-scene=fight]');await sleep(260)
 await p.keyboard.press('Escape');await select();await verify('mage','风铃_09')
 phase='second character'
 await tap('#blade');await verify('blade','')
 await p.fill('#name','逐星而行')
 await enter('逐星而行')
 await tap('#leave')
 console.log('PASS draft, new character, in-room reload, immediate rename, practice and second job')
 if(guest){
  await p.reload()
 }else{
  phase='new browser, login after logout'
  await tap('#logout');await visible('#register');await p.close();p=null
  if(!online){
   const closed=once(server,'exit')
   server.kill();await closed;await start()
  }
  await open();await auth(false)
  assert.deepEqual(heroes,[{job:'blade',name:'逐星而行'},{job:'mage',name:'风铃_09'}])
 }
 await select();await verify('blade','逐星而行')
 await tap('#mage');await verify('mage','风铃_09')
 await snap('two-names')
 for(const [width,height] of [[390,844],[360,740],[667,375],[844,390]]){
  await p.setViewportSize({width,height});await sleep(180);await snap('names'+width)
  const overflow=await p.evaluate(()=>['.nameField','.picks','.view'].filter(s=>{
   const el=document.querySelector(s);return el.scrollWidth>el.clientWidth+2
  }))
  assert.deepEqual(overflow,[])
 }
 await p.fill('#name','');await enter('风铃_09')
 await snap('named-town')
 await tap('#leave')
 if(!guest){
  await tap('#logout');await visible('#register')
  if(!online){
   phase='shared browser'
   await p.evaluate(()=>{localStorage.job='mage';localStorage.explorer='绝不串号'})
   await auth(true,account+'b')
   assert.deepEqual(heroes,[])
   await select();await tap('#mage');await verify('mage','')
   assert.ok(!await p.isVisible('#useOldName'))
   await enter('旅者1');await tap('#leave')
   await p.evaluate(user=>{
    localStorage.job='mage';localStorage.explorer='拾回旧名'
    for(const k of Object.keys(localStorage))if(k.startsWith('intro1.'))localStorage.removeItem(k)
    localStorage.setItem('intro1.'+user+'.0','1')
   },account+'b')
   // A stale seat can occur when refreshing immediately after leaving.
   await visible('#go')
   await p.evaluate(()=>sessionStorage.setItem('seat','expired-seat-test'))
   await p.reload();await select();await verify('mage','')
   await p.waitForFunction(()=>!document.querySelector('#notice').textContent)
   await snap('old-name')
   for(const [width,height] of [[667,375],[390,844],[360,740]]){
    await p.setViewportSize({width,height});await sleep(250)
    const control=await p.locator('#useOldName').boundingBox()
    const field=await p.locator('#name').boundingBox()
    assert.ok(control.x>=field.x+field.width*.42&&control.x+control.width<=field.x+field.width+1)
    assert.ok(control.y>=field.y-1&&control.y+control.height<=field.y+field.height+1)
    await snap('legacy'+width)
   }
   await tap('#useOldName');await verify('mage','拾回旧名')
   assert.ok(!await p.isVisible('#useOldName'))
   await snap('legacy-preview')
   await p.setViewportSize({width:844,height:390})
   await enter('拾回旧名')
   await tap('#leave');await select();await verify('mage','拾回旧名')
   assert.equal(await p.evaluate(()=>localStorage.getItem('explorer')),null)
   console.log('PASS account isolation, server restart and explicit one-time local legacy nickname retrieval')
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS',guest?'local':'authenticated','two jobs, empty name, selected job and phone layouts')
}catch(e){
 console.log('failed phase',phase,errors)
 if(!online&&p)console.log('test selection',heroes,await p.evaluate(()=>({job:document.querySelector('.chosen')?.id,stored:JSON.parse(sessionStorage.getItem('wj.character.form'))?.job,seat:!!sessionStorage.seat})))
 if(p)await p.screenshot({path:out+'/failed.png'}).catch(()=>{})
 throw e
}finally{await browser?.close();server?.kill()}
