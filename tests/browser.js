import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/screens')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
server.stderr.pipe(process.stderr)
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 console.log('Game server',url)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[]
 async function open(){
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('websocket',w=>w.on('framereceived',({payload})=>{
   const m=JSON.parse(payload)
   if(m.type==='identity')p.pid=m.id
   if(m.type==='state'){p.s=m;p.count=(p.count||0)+1}
  }))
  await p.goto(url);await p.waitForSelector('#net.online')
  p.chosen=new Set()
  return p
 }
 const shot=async(p,id)=>{await p.screenshot({path:out+'/'+id+'.png'})}
 const me=p=>p.s.players.find(q=>q.id===p.pid)
 const wait=async(f,ms=6500)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error('timeout '+String(f));await sleep(45)}}
 const a=await open()
 await sleep(740);await shot(a,'menu')
 await a.click('#go');await a.fill('#name','望舒');await sleep(650);await shot(a,'select')
 await a.click('#create');await a.click('#cut');await a.click('#gate0');await a.click('#start');await wait(()=>a.s?.stage==='fight')
 await a.keyboard.down('d');await sleep(290);await a.keyboard.up('d')
 assert.ok(me(a).x>325)
 await a.keyboard.down('Space');await sleep(175);assert.ok(me(a).h>0);await a.keyboard.up('Space')
 await a.keyboard.down('Shift');await sleep(120);await a.keyboard.up('Shift');assert.ok(me(a).dodge>0)
 await sleep(400);await shot(a,'battle')
 const old=a.pid
 await a.reload();await a.waitForSelector('[data-scene=fight]');assert.equal(a.pid,old)
 console.log('controls and reload OK')
 async function drive(p){
  if(p.s.stage!=='fight')return
  const q=me(p),m=p.s.game.mobs.filter(x=>x.hp).sort((a,b)=>Math.abs(a.x-q.x)-Math.abs(b.x-q.x))[0]
  const keys=new Set(p.s.game.open?['d']:[])
  if(m&&q.hp){
   const dx=m.x-q.x,dz=m.z-q.z
   if(Math.abs(dx)>(q.job==='blade'?97:260)||dx*q.face<0)keys.add(dx>0?'d':'a')
   if(Math.abs(dz)>18)keys.add(dz>0?'s':'w')
   const danger=p.s.game.mobs.some(enemy=>{
    const w=enemy.warn
    return enemy.hp&&w&&w.t<=13&&Math.abs(q.x-w.x)<=w.rx+28&&Math.abs(q.z-w.z)<=w.rz+10
   })
   if(danger&&!q.h){
    if(!q.dodge&&(!q.cast||q.cast.hit&&q.mp>=10))keys.add('Shift')
    else keys.add('Space')
   }
   if(dx*q.face>=-18&&Math.abs(dz)<42){
    if(q.star>=100&&Math.abs(dx)<350)keys.add('v')
    if(Math.abs(dx)<(q.job==='blade'?147:350)){
     keys.add('k')
     if(q.job==='mage'||Math.abs(dx)>68)keys.add('l')
    }
    if(!danger&&Math.abs(dx)<(q.job==='blade'?140:430))keys.add('j')
   }
  }
  for(const k of p.chosen)if(!keys.has(k))await p.keyboard.up(k)
  for(const k of keys)if(!p.chosen.has(k))await p.keyboard.down(k)
  p.chosen=keys
 }
 async function play(pages){
  const start=Date.now(),first=a.count
  await Promise.all(pages.map(p=>p.evaluate(()=>{window.framesSeen=0;window.t0=performance.now();requestAnimationFrame(function tick(){window.framesSeen++;if(document.querySelector('[data-scene=fight]'))requestAnimationFrame(tick)})})))
  let boss=false
  while(a.s.stage==='fight'&&Date.now()-start<55000){
   await Promise.all(pages.map(drive))
   if(!boss&&a.s.game.wave===2&&a.s.game.mobs[0].hp<a.s.game.mobs[0].max*.93){
    boss=true;await shot(a,'boss'+pages.length)
   }
   await sleep(75)
  }
  if(a.s.stage==='lost')throw Error('Trial lost: '+JSON.stringify(a.s.game.mobs))
  await wait(()=>pages.every(p=>p.s.stage==='won'))
  console.log('rAF/s',await Promise.all(pages.map(p=>p.evaluate(()=>Math.round(1000*window.framesSeen/(performance.now()-window.t0))))))
  for(const p of pages){
   assert.deepEqual(p.s.players,a.s.players)
   assert.ok(me(p).damage>0);assert.ok(me(p).reward)
   for(const k of p.chosen)await p.keyboard.up(k)
   p.chosen.clear()
  }
  console.log('Win',pages.length,'players, ticks',a.s.game.tick,'snapshots',a.count-first,'wall ms',Date.now()-start)
 }
 if(process.env.RECORD)await a.evaluate(()=>{
  const rec=window.rec=new MediaRecorder(document.querySelector('#field').captureStream(45),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6800000})
  window.chunks=[]
  rec.ondataavailable=e=>window.chunks.push(e.data)
  rec.start(500)
 })
 await play([a]);
 if(process.env.RECORD){
  const n=await a.evaluate(()=>new Promise(resolve=>{window.rec.onstop=()=>resolve(window.chunks.length);window.rec.stop()}))
  for(let i=0;i<n;i++){
   const data=await a.evaluate(i=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(window.chunks[i])}),i)
   writeFileSync(out+'/solo.webm',Buffer.from(data,'base64'),{flag:i?'a':'w'})
  }
 }
 await sleep(550);await shot(a,'won')
 await a.click('#equip');await wait(()=>!!me(a).gear)
 assert.ok(me(a).cleared)
 await a.click('#leave');await a.waitForSelector('#slot0');await a.click('#create')
 await wait(()=>a.s.stage==='lobby'&&me(a).cleared)
 assert.ok(me(a).gear);console.log('saved qualification + gear OK')
 await a.click('#gate0');await a.click('#start');await wait(()=>a.s.stage==='fight');assert.ok(me(a).max>360)
 await a.keyboard.press('Escape');await a.waitForSelector('#oathPrompt[open]')
 await a.keyboard.press('Escape');await a.waitForSelector('#oathPrompt[open]',{state:'hidden'})
 await a.keyboard.press('Escape');await a.click('#proceed');await a.waitForSelector('#go')
 if(!process.argv.includes('--solo')){
  await a.click('#go');await a.click('#mage');await a.click('#create');await a.click('#cut');await a.click('#gate0');await a.waitForSelector('#start')
  const pages=[a,...await Promise.all([open(),open(),open()])]
  for(const [i,p] of pages.slice(1).entries()){
   await p.click('#join');await p.click(i===1?'#mage':'#blade');await p.fill('#name',['星羽','长风','遥夜'][i])
   await p.fill('#code',a.s.code);await p.click('#enter');await p.click('#ready')
  }
  await wait(()=>a.s.players.filter(p=>p.ready).length===3)
  await sleep(500);await shot(a,'party')
  await a.click('#start');await wait(()=>pages.every(p=>p.s?.stage==='fight'))
  await play(pages);await sleep(550);await shot(a,'coop')
 }
 assert.deepEqual(errors,[])
 console.log('PASS',out)
}finally{await browser?.close();server.kill()}
