import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import {profiles} from '../server/progress.js'
import {createBag} from '../server/armory.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/account'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const name='qa'+randomBytes(8).toString('hex'),password=randomBytes(24).toString('hex')
let server,browser,phase='init',key,otherKey
try{
 let url='https://124.70.65.237:8443/epoch/'
 if(!online){
  const dir=out+'/saves',db=profiles(dir)
  key=db.open(null,'mage').key
  const b=createBag('mage');b.dust=731
  db.save(key,{job:'mage',cleared:true,route:'ruin',playedAt:2222},b)
  otherKey=db.open(null,'mage').key
  db.save(otherKey,{job:'mage',name:'遗记',look:161,playedAt:1000},createBag('mage'))
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ACCOUNTS:'1',PORT:'0',WANJIE_SAVES:dir},windowsHide:true})
  server.stderr.pipe(process.stderr)
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+'/'
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const open=async(first)=>{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(online?20000:10500)
  p.on('websocket',w=>w.on('framereceived',({payload})=>{const m=JSON.parse(payload);if(m.type==='state')p.state=m;if(m.type==='bag')p.bag=m.bag;if(m.type==='identity')assert.ok(!m.save)}))
  if(first&&!online)await p.addInitScript(([k,other])=>{
   if(sessionStorage.seeded)return
   sessionStorage.seeded='1'
   localStorage.setItem('save_mage',k)
   localStorage.setItem('wj.local.roles.v2',JSON.stringify([{job:'mage',save:other},{job:'mage',save:k}]))
  },[key,otherKey])
  await p.goto(url);await p.waitForSelector('#register')
  return p
 }
 const a=await open(true)
 const login=async(p,user,pass)=>{await p.fill('#name',user);await p.fill('#password',pass);await p.tap('#submit')}
 const hero=async (p,expected='',set='')=>{
  await p.waitForSelector('#net.online')
  if(expected||!online&&set){
   await p.waitForSelector('#slot0[aria-pressed=true]')
   if(expected)assert.equal(await p.innerText('#slot0 b'),expected)
   if(!online){
    assert.equal(await p.innerText('#slot1 b'),'遗记')
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('wj.local.roles.v2')||'[]')),[])
   }
   if(set){
    await p.tap('#editHero');assert.equal(await p.inputValue('#name'),expected)
    await p.fill('#name',set);await p.tap('#saveLook');await p.waitForSelector('#slot0')
    assert.equal(await p.innerText('#slot0 b'),set)
   }
  }else{
   await p.tap('#go');await p.tap('#mage');assert.equal(await p.inputValue('#name'),'')
   if(set)await p.fill('#name',set)
  }
  await p.tap('#create');await p.waitForSelector('#port');await p.tap('#cut')
  assert.equal(await p.innerText('.location h2'),set||expected||'旅者1')
 }
 phase='register'
 assert.equal((await a.request.get(url+'client/main.js')).status(),401)
 await a.tap('#register');await a.screenshot({path:out+'/registration.png'})
 if(!online)await a.check('#legacy')
 await login(a,name,password);await hero(a,'','海上星灯')
 if(!online)assert.equal(a.bag.dust,731)
 await a.tap('#gearBag');await a.locator('[data-op=wear]').tap();await a.waitForSelector('[data-op=remove]')
 await a.locator('[data-op=close]').tap();await a.tap('#leave');await a.tap('#logout');await a.waitForSelector('#register')
 assert.equal((await a.request.get(url+'session')).status(),401)
 phase='device login'
 const b=await open(false)
 await login(b,name,password+'wrong');await b.waitForSelector('#hint:text("不正确")')
 await login(b,name,password);await hero(b,'海上星灯');assert.equal(b.bag.worn[0],1)
 if(!online)assert.equal(b.bag.dust,731)
 phase='device takeover'
 const original=b.state
 const c=await open(false)
 await login(c,name,password+'wrong');await c.waitForSelector('#hint:text("不正确")')
 assert.equal((await b.request.get(url+'session')).status(),204)
 await login(c,name,password)
 await b.waitForSelector('#oathPrompt[open] #oathTitle:text("其他设备")')
 await b.screenshot({path:out+'/replaced.png'})
 await c.waitForSelector('#port')
 assert.equal(c.state.code,original.code);assert.equal(c.state.players[0].id,original.players[0].id)
 assert.equal(c.bag.worn[0],1)
 assert.equal(c.state.players[0].name,'海上星灯')
 assert.equal(await c.innerText('.location h2'),'海上星灯')
 assert.equal((await b.request.get(url+'session')).status(),401)
 await b.tap('#proceed');await b.waitForSelector('#register')
 await c.tap('#gearBag');await c.waitForSelector('#forge[open]')
 await c.locator('[data-op=close]').tap();await c.tap('#leave');await c.tap('#logout');await c.waitForSelector('#register')
 console.log('PASS invalid credentials preserve seat, second device reclaims same hero and previous session is revoked')
 if(!online){
  phase='migration ownership'
  const other=await open(true)
  await other.tap('#register');await other.check('#legacy')
  await login(other,name+'b',password);await hero(other)
  assert.equal(other.bag.dust,24)
 }
 console.log('PASS account registration, authenticated assets, login on second device, logout and inventory isolation')
}catch(e){console.error(phase,online?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
