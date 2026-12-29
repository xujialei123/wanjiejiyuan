import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/mobile')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
server.stderr.pipe(process.stderr)
let browser
try{
 const local=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const url=process.env.MOBILE_TEST_URL||local
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const desktop=await browser.newPage()
 for(const page of [phone,desktop]){
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('websocket',w=>w.on('framereceived',({payload})=>{
   const m=JSON.parse(payload)
   if(m.type==='identity')page.pid=m.id
   if(m.type==='state')page.s=m
  }))
  await page.goto(url);await page.waitForSelector('#net.online',{timeout:24000})
 }
 const wait=async(f,ms=3600)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error('timeout '+String(f));await sleep(35)}}
 const shot=async n=>{await sleep(520);await phone.screenshot({path:out+'/'+n+'.png'})}
 const me=()=>phone.s.players.find(q=>q.id===phone.pid)
 const btn=k=>'[data-move="'+k+'"]'
 const tap=async s=>phone.locator(s).tap()
 const cdp=await phone.context().newCDPSession(phone)
 async function point(selector,id,dx=0){
  const b=await phone.locator(selector).boundingBox()
  return {x:b.x+b.width*(.5+dx),y:b.y+b.height*.5,id}
 }
 const multi=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 await shot('home');await tap('#go');await shot('select')
 await tap('#practice');await phone.waitForSelector('#stick')
 await shot('training')
 const base=await point('#stick',1),right=await point('#stick',1,.38),j=await point(btn('j'),2)
 await multi('Start',base);await multi('Move',right);await multi('Start',right,j)
 await wait(()=>me().x>336&&!!me().cast)
 await multi('End')
 await wait(()=>!me().cast&&!me().walk)
 await tap(btn('jump'));await wait(()=>me().h>5)
 await sleep(700)
 await tap(btn('shift'));await wait(()=>me().dodge>0)
 console.log('portrait joystick + attack, jump, dodge OK')
 await phone.setViewportSize({width:844,height:390})
 await shot('landscape')
 for(const [index,route] of [[2,'heavy'],[3,'twin']]){
  await tap('.switches button:nth-child('+index+')')
  await wait(()=>me().route===route)
  await tap(btn('f'));await wait(()=>me().brace>0);await wait(()=>!me().brace)
  await tap(btn('c'));await wait(()=>me().cast?.id==='art_'+route)
  await wait(()=>!me().cast);await shot('new-'+route)
  await tap('.switches button:nth-child(4)');await wait(()=>me().cd[4]===0)
  const x=await point(btn('x'),3)
  await multi('Start',x)
  if(route==='heavy')await wait(()=>me().cast?.charge===45)
  await multi('End');await wait(()=>me().damage>0)
  console.log(route,me().damage)
 }
 await tap('#leavePad');await tap('#go');await tap('#mage')
 await shot('landSelect');await tap('#practice')
 for(const [index,route] of [[2,'ruin'],[3,'orbit']]){
  await tap('.switches button:nth-child('+index+')')
  await wait(()=>me().route===route);await tap(btn('x'));await wait(()=>me().damage>0)
  console.log(route,me().damage)
 }
 await sleep(480);await tap('#leavePad')
 await desktop.click('#go');await desktop.click('#create');await desktop.click('#cut');await desktop.click('#gate0');await desktop.waitForSelector('#start')
 await phone.setViewportSize({width:375,height:667})
 await tap('#join');await phone.fill('#code',desktop.s.code);await shot('join')
 await tap('#enter');await tap('#ready');await shot('team')
 await desktop.click('#start');await wait(()=>phone.s.stage==='fight')
 await phone.setViewportSize({width:667,height:375})
 await tap(btn('j'));await wait(()=>me().cast?.id==='spark')
 await wait(()=>desktop.s.players.find(p=>p.id===phone.pid).damage>0)
 await shot('mixed')
 assert.equal(phone.s.code,desktop.s.code);assert.deepEqual(errors,[])
 console.log('mobile + desktop lobby and damage replication PASS')
}finally{await browser?.close();server.kill()}
