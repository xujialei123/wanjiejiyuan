// Real browser test. The public path can only operate its own freshly created hero.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import {profiles} from '../server/progress.js'
import {generate,createBag} from '../server/armory.js'
import {migrate} from '../server/journal.js'
import {syncPost} from '../server/post.js'
import {archive} from '../config/codex.js'
import {relay} from '../config/errands.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/post'),online=process.argv.includes('--online'),fixture=process.argv.includes('--fixture')
if(online&&fixture)throw Error('Fixtures are local only')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,p,phase='init',state,bag,errors=[]
const snap=async n=>{await sleep(250);await p.screenshot({path:out+'/'+n+'.png'})}
const tap=s=>p.locator(s).first().tap()
const visible=s=>p.waitForSelector(s)
const wait=async(f,ms=12000)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error(String(f));await sleep(25)}}
const actions=k=>tap('[data-desk="'+k+'"]')
const kit=k=>tap('[data-kit="'+k+'"]')
const box=id=>bag?.journal.inbox?.[id]
const tour=async tag=>{
 const sizes=online?[[844,390],[390,844]]:[[1280,720],[320,568],[360,740],[390,844],[568,320],[667,375],[844,390]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await snap(tag+'-'+width)
  const invalid=await p.evaluate(()=>{
   const root=document.querySelector('dialog[open]')
   return [root,...root.querySelectorAll('header,.letters,.deskList,.deskDetail,.deskActions,.postTabs,.setPage,.setLayout,.setSpine,.setIdentity,.setParts,.bookBody,.bookTop')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth])
  })
  assert.deepEqual(invalid,[],tag+' '+width+' '+JSON.stringify(invalid))
 }
}
try{
 let url=publicGame
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ACCOUNTS:fixture?'0':'1',PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  server.stderr.pipe(process.stderr)
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?24000:12000)
 p.on('pageerror',e=>errors.push(e.stack));p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state')state=m
  if(m.type==='bag')bag=m.bag
  if(m.type==='error')errors.push(m.text)
 }))
 await p.addInitScript(()=>{window.voices=[];window.Audio=class extends Audio{constructor(...a){super(...a);voices.push(this)}}})
 await p.goto(url)
 if(!fixture)await registerQA(p)
 await visible('#net.online')
 if(fixture){
  const saves=profiles(out+'/saves'),{key,data}=saves.open(null,'blade'),b=createBag('blade'),j=migrate(b,data)
  j.progress=8;j.errands={0:{done:true},1:{done:true},2:{done:true},3:{},4:{}}
  for(let n=0;n<10;n++){
   const x=generate(b,'blade','elite',Math.random,{tier:4,set:0,slot:n})
   if(n<6)x.origin=0
   b.items.push(x)
   if(n<4)b.worn[n]=x.uid
  }
  archive(b);syncPost(b)
  for(const id of ['side0','side1','side2'])j.inbox[id]={at:Date.now()}
  saves.save(key,{...data,name:'星河试剑'},b)
  await p.evaluate(key=>localStorage.save_blade=key,key)
  await p.reload();await visible('#net.online');await tap('#slot0')
 }else{await tap('#go');await tap('#blade');await p.fill('#name','月落星港')}
 await tap('#create');await visible('#port');await tap('#cut');await snap('city')
 assert.ok(box('welcome'))
 if(fixture){
  phase='gift from set book'
  await tap('#gearBag');await tap('[data-op=book]');await tap('[data-book=sets]');await tap('[data-family="3"]')
  await tap('[data-letter="set3-6"]');await visible('[data-desk=collect]')
  await wait(()=>box('set3-6').read)
  await snap('gift-link');await actions('collect');await wait(()=>box('set3-6').taken)
  await tap('#dismiss')
  phase='choice';await tap('#mail');await tap('[data-mail=side2]')
  await tour('choice')
  await actions('bulk');await wait(()=>box('welcome').taken)
  assert.ok(!box('side2').taken)
  await tap('[data-pick="9"]');await actions('collect');await tap('#abstain')
  assert.ok(!box('side2').taken)
  await actions('collect');await tap('#proceed')
  await wait(()=>box('side2').taken)
  assert.equal(box('side2').slot,9)
  assert.ok(bag.items.some(x=>x.origin===0&&x.tier===5&&x.slot===9&&x.lock))
  await snap('choice-taken')
  const gift=box('side2').uid
  await actions('inspect');await visible('[data-uid="'+gift+'"].picked');await tap('[data-op=close]')
  phase='six';await tap('#gearBag');await tap('[data-op=book]');await tap('[data-book=sets]');await tap('[data-family="3"]')
  await tour('origin')
  await kit('wear');await visible('.turnPose canvas[data-visible]')
  assert.equal((await p.locator('.turnPose canvas').getAttribute('data-visible'))>>>28,12)
  await snap('six-preview')
  await tap('#proceed')
  await wait(()=>bag.worn.filter(Boolean).length===6)
  await visible('.bonusList .bonusOn:nth-child(3)');await snap('six')
  await kit('close');await p.reload();await visible('#port');await tap('#mail')
  await tap('[data-mail=side2]');await visible('p.met');assert.equal(bag.worn.filter(Boolean).length,6)
  console.log('PASS local choice, cancel, batch, six-piece gear, milestone letters and reload')
 }else{
  phase='first letter';await tap('#mail');await snap('letters');await tap('[data-mail=welcome]')
  await actions('collect');await wait(()=>box('welcome').taken)
  assert.equal(bag.dust,36);await actions('star');await wait(()=>box('welcome').star)
  await actions('archive');await wait(()=>box('welcome').archived);await tap('[data-filter="3"]');await tap('[data-mail=welcome]');await actions('archive');await wait(()=>!box('welcome').archived)
  await actions('compose');await snap('cards');await tap('#dismiss')
  phase='quests';await tap('#side');await visible('[data-story="0"]')
  await tap('[data-city="3"]');await visible('[data-story="12"]');await snap('locked');await tap('[data-city="0"]')
  await tour('stories')
  await actions('go')
  await visible('.sideTalk .speaker canvas')
  await p.waitForFunction(()=>voices.some(a=>a.currentSrc.includes('post0.mp3')&&a.currentTime>.25&&!a.paused))
  await snap('talk');await actions('take')
  await wait(()=>bag.journal.pinnedErrand===0);await visible('[data-desk=go]');await actions('go')
  await visible('.stampFace');await snap('stamp')
  for(const s of ['灯','帆','潮'])await tap('[data-stamp="'+s+'"]')
  await actions('solve');await wait(()=>bag.journal.errands[0].seal===1)
  await actions('go');await visible('[data-desk=report]')
  await p.waitForFunction(()=>voices.some(a=>a.currentSrc.includes('reply0.mp3')&&a.currentTime>.25&&!a.paused))
  assert.ok((await p.innerText('.speaker span')).includes('潮钟响了'))
  await snap('ready')
  await actions('report');await visible('[data-desk=receipt]');await actions('receipt');await visible('[data-desk=collect]')
  await tour('mail')
  await actions('collect');await wait(()=>box('side0').taken)
  assert.equal(bag.dust,50);assert.equal(bag.ore[0],1)
  await tap('#dismiss')
  console.log('PASS new hero, inbox, star, restore, voice, walk, solve, turn in and claim')
  phase='wardrobe';await tap('#gearBag');await tap('[data-op=book]');await tour('book');await tap('[data-book=sets]')
  await tap('[data-family="0"]');await tour('sets')
  assert.equal(await p.locator('[data-part]').count(),12)
  await kit('missing');assert.equal(await p.locator('[data-part]').count(),10);await kit('missing')
  await kit('preview');await visible('.turnPose canvas[data-visible]');await snap('crest')
  await tap('#proceed');assert.ok(bag.worn.every(x=>!x))
  await kit('wear');await visible('.turnPose canvas[data-visible]')
  await tap('[data-look=live]');await visible('.turnPose canvas[data-visible="0"]')
  await tap('[data-look=try]');await visible('.turnPose canvas:not([data-visible="0"])')
  const sizes=online?[[844,390]]:[[1280,720],[320,568],[390,844],[568,320],[844,390]]
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await snap('fitting-'+width)
   assert.ok(await p.locator('#oathPrompt').evaluate(el=>el.clientWidth+1>=el.scrollWidth&&el.getBoundingClientRect().bottom<=innerHeight+1))
  }
  await tap('#abstain');assert.ok(bag.worn.every(x=>!x))
  await kit('wear');await tap('#proceed')
  await wait(()=>bag.worn.filter(Boolean).length===2)
  await kit('pin');await wait(()=>bag.pinSet===0)
  await kit('close');await visible('#pursuit');await snap('tracked')
  const code=state.code
  await p.reload();await visible('#pursuit');assert.equal(state.code,code)
  await tap('#pursuit');await visible('[data-family="0"].picked')
  assert.equal(bag.dust,50);assert.ok(box('side0').taken)
  await tap('[data-family="7"]');assert.equal(await p.locator('[data-part]').count(),2)
  await tap('[data-family="3"]');await tap('[data-part="10"]');await tap('[data-source="d0"]')
  await visible('[data-item="d0"].picked');await tap('[data-book=close]')
  console.log('PASS set threshold, pin, reconnect, collection to den route')
  phase='field rally';await tap('#side');await tap('[data-story="1"]');await actions('go')
  await actions('take');await visible('[data-desk=go]');await actions('go')
  await visible('#start');await tap('#start');await visible('#outpost:not([hidden])')
  await wait(()=>state.game?.wild);await tap('#outpost b')
  await snap('field-map');await tap('#outpost b')
  const dest=relay(0)
  await p.keyboard.down('d')
  await wait(()=>state.players[0].x>dest.x-64)
  await p.keyboard.up('d')
  await visible('#cross');await snap('investigate')
  await tap('#cross');await wait(()=>bag.journal.errands[1].find===1)
  await tap('#leavePad');await tap('#proceed');await visible('#port')
  await tap('#side');await visible('[data-story="1"].picked, [data-story="1"].chosen');await snap('progress');await tap('#dismiss')
  await tap('#leave');if(await p.isVisible('#proceed'))await tap('#proceed')
  await visible('#slot0')
  console.log('PASS actual field investigation and return to roster')
 }
 assert.deepEqual(errors,[])
}catch(e){
 console.log('post test phase',phase,errors)
 if(p)await p.screenshot({path:out+'/failed.png'}).catch(()=>{})
 throw e
}finally{await browser?.close();server?.kill()}
