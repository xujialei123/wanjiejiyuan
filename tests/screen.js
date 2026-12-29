import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/harbor'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,phase='init',state,bag,loot=0,issues=[]
try{
 let url=pathToFileURL(resolve('../万界纪元-私测入口.html')).href
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(online?20000:8000)
 p.on('pageerror',e=>{issues.push(e.name);if(!online)console.log(e.message)})
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='state')state=m
  if(m.type==='bag')bag=m.bag
  if(m.type==='drop')loot++
 }))
 await p.goto(url);if(online)await p.click('a')
 await p.waitForSelector('#net.online')
 const shot=n=>p.screenshot({path:out+'/'+n+'.png'})
 const tap=s=>p.locator(s).first().tap()
 const op=k=>tap('[data-op="'+k+'"]')
 const wait=async(f,ms=4700)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error(String(f));await sleep(20)}}

 const snap=async n=>{await sleep(550);await shot(n)}
 phase='manifest'
 const app=await p.evaluate(async()=>{
  const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
  const url=document.querySelector('link[rel=manifest]').href
  const icons=await Promise.all(manifest.icons.map(async icon=>(await fetch(new URL(icon.src,url))).ok))
  return {icons,display:manifest.display,start:new URL(manifest.start_url,url).pathname}
 })
 assert.equal(app.start,online?'/epoch/':'/');assert.deepEqual(app.icons,[true,true]);assert.equal(app.display,'fullscreen')
 await p.evaluate(()=>{document.documentElement.requestFullscreen=undefined;document.documentElement.webkitRequestFullscreen=undefined})
 await tap('#full');await p.waitForSelector('#install[open]');await snap('install');await tap('#install button')
 phase='portrait'
 await p.setViewportSize({width:390,height:844});await tap('#go');await tap('#mage');await tap('#create');await p.waitForSelector('#port');await sleep(800);await snap('portrait')
 await tap('#npc3');await tap('#take9');await wait(()=>bag.journal.active[9]===0);await snap('herbs');await tap('#dismiss')
 await p.setViewportSize({width:844,height:390});await snap('town')
 await tap('#regions');await snap('travel');await tap('#area3');await p.waitForSelector('#gate6');await snap('rift')
 await tap('#npc0');await p.waitForSelector('#abyss');await snap('npc');await tap('#abyss');await p.waitForSelector('#start');await snap('challenge')
 await tap('#start');await wait(()=>state.stage==='fight'&&state.map===9);await snap('infinite')
 await tap('#battleScreen');await p.waitForSelector('#install[open]');await tap('#install button')
 p.once('dialog',d=>d.accept());await tap('#leavePad');await p.waitForSelector('#go')
 assert.deepEqual(issues,[]);console.log('PASS manifest, fallback, portrait npc, travel, endless, exit')
}catch(e){console.error('failure',phase,online?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
