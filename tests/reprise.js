// Local old-format role at eight normal clears. After initial login the
// only input is via actual browser controls, including a reload mid-room.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {profiles} from '../server/progress.js'
import {createBag,change} from '../server/armory.js'
import {migrate} from '../server/journal.js'
import {pilot} from './pilot.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/reprise')
mkdirSync(out,{recursive:true})
const saves=mkdtempSync(out+'/profiles-')
const profilesLocal=profiles(saves),job='tech'
const {key,data}=profilesLocal.open(null,job),b=createBag(job)
migrate(b,data).progress=8
b.dust=220
for(const item of b.items){
 change(b,job,'wear',item.uid)
 for(let i=0;i<6;i++)change(b,job,'enhance',item.uid)
}
profilesLocal.save(key,{...data,name:'黎明引航',cleared:true},b)
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ACCOUNTS:'0',EPOCH_ORIGIN:'',PORT:'0',WANJIE_SAVES:saves},windowsHide:true})
server.stderr.pipe(process.stderr)
let browser,p,stage='launch',state,bag,held=[],checks=0
const errors=[],records=[]
const wait=async(f,ms=10000)=>{
 const end=Date.now()+ms
 while(!f()){
  if(errors.length)throw Error(JSON.stringify(errors))
  if(Date.now()>end)throw Error('Timeout '+String(f))
  await delay(10)
 }
}
async function hold(list){
 const keys=list.map(k=>k===' '?'Space':k==='shift'?'Shift':k)
 for(const k of held)if(!keys.includes(k))await p.keyboard.up(k)
 for(const k of keys)if(!held.includes(k))await p.keyboard.down(k)
 held=keys
}
const tap=s=>p.locator(s).first().tap()
const shot=name=>p.screenshot({path:out+'/'+name+'.png'})
async function sizes(tag){
 for(const [width,height] of [[1280,720],[320,568],[390,844],[568,320],[844,390]]){
  await p.setViewportSize({width,height});await delay(205)
  const bad=await p.evaluate(()=>[...document.querySelectorAll('#journey[open],#journey header,#journey section,#journey footer,.beaconModes,.beaconRoad,.beaconCrew,.beaconGuide')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>[e.className,e.scrollWidth,e.clientWidth]))
  await shot(tag+'-'+width)
  assert.deepEqual(bad,[],tag+' '+width+' horizontal clipping '+JSON.stringify(bad))
  checks++
 }
}
async function fight(map){
 stage='fight '+map
 await tap('#start');await wait(()=>state.stage==='fight')
 assert.ok(state.game.reprise)
 const before=state.players[0].name,code=state.code
 let restored=false,king=false,risk=false,replies=0
 if(map===0){
  await wait(()=>state.game.runes?.length>0)
  await shot('warning')
  const rect=await p.locator('[data-move=f]').boundingBox()
  await wait(()=>state.game.tick>=82)
  await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
  await wait(()=>state.game.tick>=95)
  await shot('parry')
  console.log('touch parry',state.game.returns,state.players[0].parryCount)
 }
 const end=Date.now()+100000
 while(state.stage==='fight'&&Date.now()<end){
  const g=state.game,me=state.players[0]
  replies=Math.max(replies,g.returns)
  if(!risk&&g.runes.length){risk=true;if(map)await shot('warning-'+map)}
  if(!king&&g.wave===2&&g.runes.length){king=true;await shot('boss-'+map)}
  if(map===0&&!restored&&g.open&&g.wave===0){
   restored=true
   await hold([]);await delay(360)
   const x=state.players[0].x,z=state.players[0].z,t=state.game.tick
   await p.reload();await p.waitForSelector('#stick');await wait(()=>state.game.tick>t)
   assert.equal(state.code,code);assert.equal(state.players[0].name,before)
   assert.ok(state.reprise&&state.game.reprise&&state.game.open)
   assert.equal(state.players[0].x,x);assert.equal(state.players[0].z,z)
   await shot('resume')
   continue
  }
  await hold(pilot(me,g))
  await delay(28)
 }
 await hold([]);await delay(310);await shot('result-'+map)
 const info={map,stage:state.stage,tick:state.game.tick,hp:state.players[0].hp,replies,restored,king,risk}
 console.log(info)
 assert.equal(state.stage,'won');assert.ok(risk)
 assert.equal(bag.journal.progress,8);assert.equal(bag.journal.echoes,map+1)
 assert.ok(bag.journal.inbox['echo'+map]);assert.ok(bag.last.reprise.first)
 if(!map)assert.ok(restored)
 records.push(info)
 await tap('#town');await p.waitForSelector('#port')
}
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 p.setDefaultTimeout(12500)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state')state=m
  if(m.type==='bag')bag=m.bag
  if(m.type==='error')errors.push(m.text)
 }))
 await p.goto(url);await p.waitForSelector('#net.online')
 await p.evaluate(key=>localStorage.save_tech=key,key)
 await p.reload();await p.waitForSelector('#net.online')
 await tap('#slot0');await tap('#create');await tap('#cut');await p.waitForSelector('#port')
 stage='guide'
 await tap('#regions');await p.waitForSelector('#followEcho');await sizes('map')
 await tap('#followEcho');await p.waitForSelector('#ordinaryGate')
 assert.equal(state.map,0)
 stage='gate'
 await tap('#echoGate');await p.waitForSelector('.echoing')
 assert.equal(state.reprise,true);await sizes('gate')
 await tap('#ordinaryGate');await wait(()=>state.reprise===false)
 await tap('#echoGate');await wait(()=>state.reprise===true)
 await fight(0)
 await tap('#gate1');await p.waitForSelector('#echoGate')
 await tap('#echoGate');await wait(()=>state.reprise===true&&state.map===1)
 await fight(1)
 stage='choose gift'
 await tap('#mail');await tap('[data-mail=echo1]')
 await tap('[data-desk=bulk]');await wait(()=>bag.journal.inbox.echo0.taken)
 assert.ok(!bag.journal.inbox.echo1.taken)
 await tap('[data-pick="10"]');await delay(200);await shot('gift')
 await tap('[data-desk=collect]');await tap('#proceed')
 await wait(()=>bag.journal.inbox.echo1.taken)
 const uid=bag.journal.inbox.echo1.uid
 assert.ok(bag.items.some(x=>x.uid===uid&&x.lock&&x.origin===0&&x.tier===6&&x.slot===10))
 await tap('#dismiss');await tap('#leave');await tap('#slot0')
 await p.waitForSelector('.castIdentity small')
 const label=await p.locator('.castIdentity small').innerText()
 assert.match(label,/归星回响\s*2\s*\/\s*8/)
 await shot('saved-role')
 await tap('#create');await p.waitForSelector('#port')
 assert.equal(bag.journal.echoes,2);assert.ok(bag.items.some(x=>x.uid===uid))
 assert.deepEqual(errors,[])
 assert.ok(records[0].replies>0,'first golden cue reflected by actual guard button')
 writeFileSync(out+'/results.json',JSON.stringify({records,checks},null,2))
 console.log('PASS difficulty toggles, 2 beacons, preserved identity and location, mythic reward, layouts',checks)
}catch(e){
 if(p)await shot('failed')
 console.error(stage,errors);throw e
}finally{await browser?.close();server.kill()}
