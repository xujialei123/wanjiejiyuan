// Real player inputs. No game-state edits. Training roles leave no save.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {order} from '../config/identity.js'
import {routes} from '../config/game.js'
import {recorder} from './recorder.js'
import {publicGame,registerQA} from './public.js'

const dir=resolve(process.env.SHOTS||'logs/stride-reel'),online=process.argv.includes('--online')
const sequence=process.env.ROLES?.split(',')||order
mkdirSync(dir,{recursive:true})
let server,browser,page,state,tape
const errors=[],timeline=[],checks=[],skills=new Set()
let peak=0,guard=0,evade=0
const click=s=>page.locator(s).first().click()
const hold=async (k,ms)=>{await page.keyboard.down(k);await wait(ms);await page.keyboard.up(k)}
const until=async condition=>{
 const start=Date.now()
 while(!condition()){
  if(Date.now()-start>11000)throw Error('timeout '+String(condition))
  await wait(20)
 }
}
try{
 let url=publicGame
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:process.env.GAME||'dist',env:{
   ...process.env,PORT:'0',EPOCH_ACCOUNTS:'1',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(dir+'/profiles-')
  },windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
  assert.equal(new URL(url).hostname,'127.0.0.1')
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 page=await browser.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(online?26000:14000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('websocket',w=>w.on('framereceived',({payload})=>{
  const msg=JSON.parse(payload)
  if(msg.type==='error')errors.push(msg.text)
  if(msg.type!=='state')return
  state=msg
  const p=msg.players[0]
  if(p?.cast)skills.add(p.cast.id)
  if(p?.brace||p?.block)guard++
  if(p?.dash)evade++
  peak=Math.max(peak,p?.damage||0)
 }))
 const record=await recorder(page,dir,'stride')
 await page.goto(url)
 await registerQA(page)
 await page.waitForSelector('#net.online')
 const visible=s=>page.waitForSelector(s)
 for(const job of sequence){
  const i=order.indexOf(job)
  assert.ok(i>=0)
  if(await page.isVisible('#go'))await click('#go')
  await click('#'+job);await page.fill('#name',['砚星','晚萤','映岚','枫烬','绯霜','朝露'][i])
  await visible('#portrait[data-ready=true]');await wait(270)
  if(!tape)tape=await record()
  const mark=event=>timeline.push({job,event,time:+tape.time().toFixed(3)})
  const shot=n=>page.screenshot({path:dir+'/'+job+'-'+n+'.png'})
  mark('portrait')
  await wait(350);await shot('select')
  await click('#practice');await until(()=>state?.game?.training&&state.players[0].job===job)
  await wait(380);await page.keyboard.press(i===2?'1':'2')
  await until(()=>state.players[0].route)
  await wait(300)
  skills.clear();peak=guard=evade=0
  const initial=state.players[0].x
  mark('run')
  await page.keyboard.down('d')
  const start=Date.now()
  await wait(255)
  const striding=state.players[0].x
  await shot('run')
  await wait(Math.max(0,523-(Date.now()-start)));await shot('stride')
  await wait(Math.max(125,1050-(Date.now()-start)));await page.keyboard.up('d')
  const moved=state.players[0].x-initial
  assert.ok(moved>125,'跑动距离 '+moved)
  mark('turn')
  // The screenshot capture can span several frames. Return to the
  // front of the group so every weapon can actually hit a target.
  await page.keyboard.down('a')
  await until(()=>state.players[0].x-initial<120)
  await page.keyboard.up('a');await hold('d',245)
  mark('combo');await hold('j',890);await wait(310)
  mark('release')
  await page.keyboard.down('x');await wait(i===3?820:115);await page.keyboard.up('x')
  await wait(131);await shot('cast');await wait(920)
  mark('guard');await hold('f',295);await wait(112)
  mark('ultimate')
  await hold('v',115);await wait(500);await shot('ultimate');await wait(1020)
  mark('dash');await page.keyboard.down('a');await wait(125);await hold('Shift',150);await wait(279)
  await page.keyboard.up('a');await wait(330)
  const route=routes[state.players[0].route]
  checks.push({job,route:state.players[0].route,skills:[...skills],moved,striding,peak,guard,evade})
  console.log(job,'run',Math.round(moved),'skills',[...skills],'damage',peak,'guard',guard,'dash',evade)
  assert.ok(peak>0&&skills.has(route.skill)&&skills.has(route.ultimate)&&guard&&evade,job+' action coverage')
  await page.keyboard.press('Escape')
  await visible('#portrait[data-ready=true]');await wait(420)
  state=null
 }
 await tape.stop()
 writeFileSync(dir+'/actions.json',JSON.stringify(checks,null,1))
 writeFileSync(dir+'/timeline.json',JSON.stringify(timeline,null,1))
 assert.deepEqual(errors,[])
 console.log('PASS',sequence.length,'live run, turn, combo, branch, guard, finisher, evade')
}catch(error){
 console.error(errors)
 await page?.screenshot({path:dir+'/error.png'}).catch(()=>{})
 throw error
}finally{
 await browser?.close();server?.kill()
}
await tape.encode()
