import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import {publicGame,verifyClient} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/characters')
const online=process.argv.includes('--online'),guest=process.argv.includes('--guest')
if(online&&guest)throw Error('Local guest test only')
mkdirSync(out,{recursive:true})
const account='qa'+randomBytes(8).toString('hex'),password=randomBytes(24).toString('hex')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,p,phase='init',errors=[],url=publicGame,heroes,look,bag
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
const checkCards=async(...names)=>{
 await visible('#slot0')
 assert.deepEqual(await p.locator('.role b').allTextContents(),names)
}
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
  if(m.type==='account'||m.type==='reset'&&m.heroes){
   heroes=m.heroes
   if(m.heroes.some(h=>Object.keys(h).filter(k=>k!=='receipt').sort().join()!=='job,look,name,power,progress,role,route,signet'))errors.push('unexpected roster data')
  }
  if(m.type==='state')look=m.players[0]?.look
  if(m.type==='bag')bag=m.bag
 }))
 await p.goto(url)
}
try{
 await start()
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 await open();await auth(true)
 if(online)await verifyClient(p)
 await visible('#go')
 assert.equal(await p.locator('.role').count(),0)
 await snap('empty')
 if(!guest){
  const boxes=await Promise.all(['#logout','#join'].map(s=>p.locator(s).boundingBox()))
  assert.ok(boxes[0].y>boxes[1].y+boxes[1].height)
 }
 phase='draft after reload'
 await select();await tap('#mage');await p.fill('#name','月落星河')
 await tap('#pickLook');await tap('#pick-body-0');await tap('#pick-hair-2')
 await visible('#closer[aria-pressed=true]')
 await snap('portrait-hair')
 await tap('#closer');assert.equal(await p.getAttribute('#portrait','data-detail'),'false')
 await tap('#pick-color-1');await visible('#portrait[data-detail=true]');await tap('#pick-dye-3');await visible('#portrait[data-detail=false]')
 await p.reload();await select();await verify('mage','月落星河')
 await tap('#pickLook')
 for(const option of ['body-0','hair-2','color-1','dye-3'])assert.equal(await p.getAttribute('#pick-'+option,'aria-pressed'),'true')
 await tap('#pickJobs');await tap('#blade');await verify('blade','')
 await tap('#mage');await verify('mage','月落星河')
 await tap('#pickRoutes');await tap('#path-orbit')
 assert.ok(await p.isVisible('#path-orbit[aria-pressed=true]'))
 await snap('orbit')
 const draftBefore=await p.evaluate(()=>sessionStorage.getItem('wj.character.form'))
 phase='in-room refresh'
 await enter('月落星河')
 const code=await p.innerText('.crewList .number')
 const firstLook=look
 assert.equal(await p.innerText('.crew small'),'元素织法者')
 assert.ok(firstLook>0)
 await tap('#gearBag');await tap('[data-op=wear]');await visible('[data-op=remove]')
 await tap('[data-op=close]')
 await p.reload();await visible('#port')
 assert.equal(await p.innerText('.location h2'),'月落星河')
 assert.equal(await p.innerText('.crewList .number'),code)
 assert.equal(look,firstLook)
 await tap('#leave');await checkCards('月落星河')
 if(!guest){
  assert.equal(heroes[0].look,firstLook)
  assert.ok(heroes[0].power>0&&heroes[0].signet>0&&heroes[0].job==='mage')
  // Simulate losing the creation response after the server committed.
  assert.equal(heroes[0].receipt,JSON.parse(draftBefore).drafts.mage.request)
  await p.evaluate(s=>sessionStorage.setItem('wj.character.form',s),draftBefore)
  await p.reload();await checkCards('月落星河')
  assert.ok(!await p.evaluate(()=>JSON.parse(sessionStorage.getItem('wj.character.form')).drafts.mage))
 }
 await snap('saved-mage')
 phase='rename and practice'
 await tap('#editHero');assert.equal(await value(),'月落星河')
 await p.fill('#name','风铃_09');await tap('#pick-face-2');await tap('#saveLook')
 await checkCards('风铃_09')
 await tap('#go');await tap('#mage');await verify('mage','')
 await p.fill('#name','练习另取');await tap('#practice')
 await p.waitForSelector('[data-scene=fight]');await sleep(260)
 await p.keyboard.press('Escape');await checkCards('风铃_09')
 phase='second character, same job'
 await select();await verify('mage','练习另取')
 await p.fill('#name','海月沉星')
 await tap('#pickLook');await tap('#pick-hair-1');await tap('#pick-iris-2');await tap('#pick-dress-2')
 await tap('#pick-color-3');await tap('#pick-dye-4')
 await snap('weave')
 await enter('海月沉星')
 assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('intro1.')&&k.endsWith('.0')).length),2)
 assert.notEqual(look,firstLook);assert.ok(bag.worn.every(x=>!x))
 const secondLook=look
 await tap('#leave');await checkCards('海月沉星','风铃_09')
 if(!guest)assert.notEqual(heroes[0].role,heroes[1].role)
 phase='third character'
 await tap('#go');await tap('#blade');await verify('blade','')
 await p.fill('#name','逐星而行')
 await enter('逐星而行')
 await tap('#leave');await checkCards('逐星而行','海月沉星','风铃_09')
 console.log('PASS draft, appearance, in-room reload, immediate rename, practice and two independent mages')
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
  assert.deepEqual(heroes.map(h=>h.name),['逐星而行','海月沉星','风铃_09'])
 }
 await checkCards('逐星而行','海月沉星','风铃_09')
 await tap('#slot1');await visible('#slot1[aria-pressed=true]')
 assert.equal(await p.innerText('.castIdentity strong'),'海月沉星')
 await p.reload();await visible('#slot1[aria-pressed=true]')
 phase='layouts'
 const layout=async screen=>{
  const faults=await p.evaluate(()=>{
   const errors=[]
   const selector='.roleList,.jobCards,.palette,.option,.roll,.tailorTabs,.tailorGrid,.pathPreview,.pathCard,.castTools,.castActions,.casting,.rollTitle,.nameBox,.codeBox'
   for(const s of document.querySelectorAll(selector))if(s.clientWidth&&s.clientWidth+2<s.scrollWidth)errors.push(s.className+' overflow '+s.scrollWidth+'/'+s.clientWidth)
   const all=[]
   for(const b of document.querySelectorAll('#logout,#page button,#page input,#tools button')){
    const r=b.getBoundingClientRect()
    if(!r.width||b.closest('.roleList,.tailorGrid'))continue
    if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)errors.push(b.id+' offscreen '+JSON.stringify([r.x,r.y,r.width,r.height,scrollX,scrollY,document.querySelector('main').scrollLeft,document.querySelector('main').scrollTop]))
    for(const [id,a] of all){
     if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1)errors.push(id+' x '+b.id)
    }
    if(!b.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)))errors.push(b.id+' blocked')
    all.push([b.id,r])
   }
   return errors
  })
  assert.deepEqual(faults,[],screen)
 }
 const sizes=[[320,568],[360,740],[390,844],[768,1024],[667,375],[844,390],[1280,720]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await sleep(170)
  await snap('roster'+width);await layout('list '+width)
  if([320,390,667,1280].includes(width)){
   await tap('#go');await tap('#soul')
   await snap('create'+width);await layout('create '+width)
   await tap('#pickRoutes');await tap('#path-union')
   await snap('paths'+width);await layout('preview '+width)
   await tap('#pickLook');await tap('#pick-body-0');await tap('#pick-hair-2');await tap('#pick-dress-2')
   await snap('look'+width);await layout('outfit '+width)
   await tap('#join');await layout('join '+width)
   await tap('#cancelJoin');await tap('#back')
   await visible('#slot1[aria-pressed=true]')
  }
 }
 await p.setViewportSize({width:844,height:390})
 await enter('海月沉星')
 assert.equal(look,secondLook);assert.ok(bag.worn.every(x=>!x))
 await tap('#leave');await checkCards('海月沉星','逐星而行','风铃_09')
 await tap('#slot2');await enter('风铃_09')
 assert.ok(bag.worn.some(Boolean))
 assert.notEqual(look,secondLook)
 await snap('named-town')
 await tap('#leave');await checkCards('风铃_09','海月沉星','逐星而行')
 if(process.argv.includes('--full')&&!online){
  phase='full roster'
  const jobs=['soul','tech','saint','blade','shade','mage']
  for(let i=3;i<24;i++){
   await tap('#go');await tap('#'+jobs[i%6])
   const title='观星台试炼旅行者'+String(i).padStart(2,'0')
   await p.fill('#name',title)
   await tap('#pickLook');await tap('#pick-body-'+(i%2));await tap('#pick-color-'+(i%6))
   await enter(title);await tap('#leave')
   await visible('#slot'+i)
   assert.equal(await p.innerText('#slot0 b'),title)
  }
  await visible('.fullRoster')
  assert.equal(await p.locator('#go').count(),0)
  assert.equal(await p.locator('.role').count(),24)
  for(const [width,height] of [[320,480],[320,568],[360,640],[667,375],[390,844],[844,390],[1280,720]]){
   await p.setViewportSize({width,height});await sleep(200)
   if(width!==320||height!==480){
    const visibleAfterRotate=await p.evaluate(()=>{
     const item=document.querySelector('#slot23'),r=item.getBoundingClientRect()
     const list=item.parentElement.getBoundingClientRect()
     return r.top>=list.top-1&&r.bottom<=list.bottom+1
    })
    assert.ok(visibleAfterRotate,'selected card visible after rotation '+width+'x'+height)
   }
   await tap('#slot0');await layout('full top '+width)
   await snap('top'+width+'x'+height)
   const gap=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const a=rect('.recite'),b=rect('.castIdentity'),d=rect('#slot0 em'),e=rect('.lastPlayed')
    return [b.top-a.bottom,e.left-d.right]
   })
   assert.ok(gap.every(n=>n>1),'name or last played label overlapped at '+width+'x'+height+': '+gap)
   await tap('#slot23')
   await p.reload();await visible('#slot23[aria-pressed=true]')
   await layout('full '+width)
   await snap('full'+width+'x'+height)
   assert.equal(await p.innerText('.castIdentity strong'),'逐星而行')
   const info=await p.evaluate(()=>{
    const card=document.querySelector('#slot23'),canvas=card.querySelector('canvas'),box=card.getBoundingClientRect()
    const frame=card.parentElement.getBoundingClientRect()
    return {box:[box.top,box.bottom,frame.top,frame.bottom],shown:box.top>=frame.top-1&&box.bottom<=frame.bottom+1,
     painted:canvas.getContext('2d').getImageData(0,0,144,144).data.some((x,i)=>i%4===3&&x>50)}
   })
   assert.ok(info.shown,'selected role scrolled into view '+width+'x'+height+' '+info.box)
   assert.ok(info.painted,'deferred portrait was loaded')
  }
  await enter('逐星而行');await tap('#leave');await visible('#slot23')
  assert.equal(await p.innerText('#slot0 b'),'逐星而行')
  console.log('PASS 24 slots, last selection restored after reload and playable in seven layouts')
 }
 if(!guest){
  await tap('#logout');await visible('#register')
  if(!online){
   phase='shared browser'
   await p.evaluate(()=>{localStorage.job='mage';localStorage.explorer='绝不串号'})
   await auth(true,account+'b')
   assert.deepEqual(heroes,[])
   await select();await tap('#mage');await verify('mage','')
   assert.ok(!await p.isVisible('#useOldName'))
   // Simulate the old, unnamed single-slot protocol on the same test server.
   await p.evaluate(()=>new Promise((resolve,reject)=>{
    const w=new WebSocket('ws://'+location.host+'/room')
    w.onerror=reject
    w.onmessage=e=>{
     const m=JSON.parse(e.data)
     if(m.type==='account')w.send(JSON.stringify({type:'create',job:'mage'}))
     if(m.type==='identity')w.send(JSON.stringify({type:'leave'}))
     if(m.type==='reset'){w.close();resolve()}
    }
   }))
   await p.evaluate(user=>{
    localStorage.job='mage';localStorage.explorer='拾回旧名'
    for(const k of Object.keys(localStorage))if(k.startsWith('intro1.'))localStorage.removeItem(k)
    localStorage.setItem('intro1.'+user+'.0','1')
    sessionStorage.setItem('seat','expired-seat-test')
   },account+'b')
   await p.reload();await visible('#slot0');await tap('#editHero');assert.equal(await value(),'')
   await p.waitForFunction(()=>!document.querySelector('#notice').textContent)
   for(const [width,height] of [[667,375],[390,844],[360,740]]){
    await p.setViewportSize({width,height});await sleep(200)
    await visible('#useOldName');await layout('legacy '+width)
   }
   await tap('#useOldName');assert.equal(await value(),'拾回旧名')
   assert.ok(!await p.isVisible('#useOldName'))
   await tap('#saveLook');await checkCards('拾回旧名')
   await enter('拾回旧名')
   await tap('#leave');await checkCards('拾回旧名')
   assert.equal(await p.evaluate(()=>localStorage.getItem('explorer')),null)
   console.log('PASS account isolation, server restart and explicit one-time local legacy nickname retrieval')
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS',guest?'local':'authenticated','distinct outfits, selected slot and 7 layouts')
}catch(e){
 console.log('failed phase',phase,errors)
 if(p)await p.screenshot({path:out+'/failed.png'}).catch(()=>{})
 throw e
}finally{await browser?.close();server?.kill()}
