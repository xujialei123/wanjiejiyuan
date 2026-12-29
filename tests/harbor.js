import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/harbor'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,phase='init',state,bag,loot=0,issues=[]
try{
 let url=publicGame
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
 await p.goto(url);if(online)await registerQA(p)
 await p.waitForSelector('#net.online')
 const shot=n=>p.screenshot({path:out+'/'+n+'.png'})
 const tap=s=>p.locator(s).first().tap()
 const op=k=>tap('[data-op="'+k+'"]')
 const wait=async(f,ms=9000)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error(String(f));await sleep(20)}}
 phase='lobby'
 await tap('#go');await tap('#tech');await tap('#create');await p.waitForSelector('#port');await tap('#cut');await sleep(700)
 await p.locator('#port').tap({position:{x:200,y:301}});await sleep(400);await shot('town')
 phase='bag'
 await tap('#gearBag');await p.waitForSelector('#forge[open]');await shot('bag')
 assert.equal(await p.locator('.gearSlots button').count(),12)
 const power=()=>p.locator('#forge header strong').textContent()
 const was=await power()
 await op('wear');await wait(()=>bag.worn[0]>0);await p.waitForSelector('[data-op=remove]')
 assert.notEqual(was,await power())
 await op('enhance');await wait(()=>bag.items[0].level===1)
 await op('store0');await wait(()=>bag.presets[0]);await op('remove');await wait(()=>!bag.worn[0])
 await op('load0');await wait(()=>bag.worn[0]>0)
 await p.setViewportSize({width:390,height:844});await sleep(200);await shot('portrait')
 await op('close')
 await p.setViewportSize({width:844,height:390})
 phase='forge'
 await tap('#gate1');assert.ok(await p.isDisabled('#area1'));await tap('#navigate');await wait(()=>state.map===0&&state.gate)
 await tap('#start');await p.waitForSelector('#stick');await sleep(420)
 await shot('forge')
 const keys=new Set()
 let boss=false,warning=false,drop=false
 const t0=Date.now()
 while(state.stage==='fight'&&Date.now()-t0<55000){
  const me=state.players[0],g=state.game,m=g.mobs.filter(x=>x.hp>0).sort((a,b)=>Math.abs(a.x-me.x)-Math.abs(b.x-me.x))[0]
  const next=new Set(g.open?['d']:[])
  if(m){
   const dx=m.x-me.x,dz=m.z-me.z
   if(dx*me.face<0||Math.abs(dx)>240)next.add(dx>0?'d':'a')
   if(Math.abs(dz)>14)next.add(dz>0?'s':'w')
   if(Math.abs(dx)<420&&Math.abs(dz)<42)for(const k of ['v','l','k','j'])next.add(k)
   if(g.hazards.some(q=>q.ttl<=19&&q.ttl>12)||m.warn?.t<=16&&m.warn.t>10)next.add('Space')
   if(m.kind==='gate')boss=true
   if(!warning&&g.hazards.length){warning=true;await shot('lava')}
  }
  for(const k of [...keys])if(!next.has(k)){keys.delete(k);await p.keyboard.up(k)}
  for(const k of next)if(!keys.has(k)){keys.add(k);await p.keyboard.down(k)}
  if(loot&&!drop){drop=true;await sleep(140);await shot('loot')}
  await sleep(47)
 }
 console.log('trial',state.stage,'boss',boss,'warning',warning,'drops',loot,'page exceptions',issues)
 assert.equal(state.stage,'won');assert.ok(loot>0&&bag.found.length>0&&boss&&bag.journal.progress===1)
 phase='reload'
 for(const k of keys)await p.keyboard.up(k)
 await tap('#town');await p.waitForSelector('#port');await sleep(550);await shot('back')
 await tap('#leave');await p.waitForSelector('#go')
 bag=null;await p.reload();await p.waitForSelector('#net.online')
 await p.waitForSelector('#slot0');await tap('#create');await p.waitForSelector('#port')
 assert.equal(bag.items[0].level,1);assert.equal(bag.worn[0],1);assert.ok(bag.items.length>=7)
 await tap('#gearBag');await op('new');await shot('new');await op('close');await tap('#leave')
 assert.deepEqual(issues,[])
 console.log('PASS town, equipment, first map, drops, persistence')
}catch(e){console.error('failure',phase,online?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
