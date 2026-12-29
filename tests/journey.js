import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/harbor'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,phase='init',state,bag,loot=0,issues=[]
try{
 const story=process.argv.includes('--story')
 const hidden=process.argv.includes('--hidden')
 let url='https://124.70.65.237:8443/epoch/'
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
 await p.goto(url);if(online){
  await p.tap('#register');await p.fill('#name','qa'+randomBytes(8).toString('hex'))
  await p.fill('#password',randomBytes(24).toString('hex'));await p.tap('#submit')
 }
 await p.waitForSelector('#net.online')
 const shot=n=>p.screenshot({path:out+'/'+n+'.png'})
 const tap=s=>p.locator(s).first().tap()
 const op=k=>tap('[data-op="'+k+'"]')
 const wait=async(f,ms=4700)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error(String(f));await sleep(20)}}

 const snap=async n=>{await sleep(330);await shot(n)}
 phase='fullscreen'
 await tap('#full');await sleep(280)
 const full=()=>p.evaluate(()=>!!document.fullscreenElement)
 if(await full()){await tap('#full');await sleep(300);assert.equal(await full(),false);console.log('native fullscreen toggle OK')}
 else{await tap('#install button');console.log('fallback OK')}
 await tap('#go');await tap('#tech');if(story){await snap('hero');await tap('#portrait');await sleep(450)}await tap('#create');await p.waitForSelector('#port');await tap('#cut');await sleep(900)
 await snap('port')
 assert.equal(bag.journal.progress,0)
 await tap('#gate1');await p.waitForSelector('#area1');await snap('locked')
 for(const k of [1,2,3])assert.ok(await p.isDisabled('#area'+k))
 assert.match(await p.innerText('#area1'),/熔心铸场/)
 await tap('#dismiss')
 if(story){
  phase='town controls'
  const pad=await p.locator('#stick').boundingBox()
  assert.ok(pad?.width>=80)
  const link=await p.context().newCDPSession(p)
  const joy=(cmd,dx=0,dy=0)=>link.send('Input.dispatchTouchEvent',{type:'touch'+cmd,touchPoints:cmd==='End'?[]:[{x:pad.x+pad.width*(.5+dx),y:pad.y+pad.width*(.5+dy),id:1}]})
  await p.evaluate(()=>{
   const c=document.querySelector('#port')
   if(c){
    const rec=window.rec=new MediaRecorder(c.captureStream(30),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6400000})
    window.chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.start(500)
   }
  })
  await sleep(1750)
  await p.evaluate(()=>{
   const q=document.querySelector('#port').getContext('2d'),orig=q.fillRect
   let last=0;window.ticks=[]
   q.fillRect=function(...a){const now=performance.now();if(now-last>7){ticks.push(now);last=now}return orig.apply(this,a)}
  })
  await joy('Start');await joy('Move',.15,-.034);await sleep(1200)
  await joy('Move',.39);await sleep(3030);await snap('joystick')
  assert.match(await p.innerText('#district'),/船坞/)
  await joy('End')
  console.log('moving town render fps',await p.evaluate(()=>Math.round((ticks.length-1)*1000/(ticks.at(-1)-ticks[0]))))
  await sleep(570);await joy('Start');await joy('Move',-.42,.04)
  await sleep(3090);await joy('End');await sleep(900)
  assert.match(await p.innerText('#district'),/广场/)
  const n=await p.evaluate(()=>new Promise(r=>{rec.onstop=()=>r(chunks.length);rec.stop()}))
  for(let i=0;i<n;i++){
   const data=await p.evaluate(i=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',').at(-1));f.readAsDataURL(chunks[i])}),i)
   writeFileSync(out+'/town.webm',Buffer.from(data,'base64'),{flag:i?'a':'w'})
  }
  phase='story'
  await tap('#plot');await snap('voyage');await tap('#track0')
  await p.waitForSelector('#sail');await snap('npc');await tap('#sail')
  await wait(()=>bag.journal.voyage?.phase===1);await tap('#trace')
  await wait(()=>bag.journal.voyage?.phase===2,12000);await snap('trace')
  await tap('#voyage');await tap('#trail');await p.waitForSelector('#start',{timeout:16000})
 }
 if(hidden){
  phase='street'
  await tap('#gearBag');await op('build0');await wait(()=>bag.focus===0);await snap('builds');await op('close')
  if(!online){
   await p.evaluate(()=>{
    const rec=window.rec=new MediaRecorder(document.querySelector('#port').captureStream(30),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6500000})
    window.chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.start(500)
   })
   await sleep(2300)
   await p.keyboard.down('d');await sleep(3140);await p.keyboard.up('d')
   await sleep(2200);await shot('wharf')
   const n=await p.evaluate(()=>new Promise(r=>{rec.onstop=()=>r(chunks.length);rec.stop()}))
   for(let i=0;i<n;i++){
    const data=await p.evaluate(i=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',').at(-1));f.readAsDataURL(chunks[i])}),i)
    writeFileSync(out+'/street.webm',Buffer.from(data,'base64'),{flag:i?'a':'w'})
   }
  }
  await tap('#east');await wait(()=>bag.journal.memories?.includes(1),10000);await snap('page');await tap('#dismiss')
  await tap('#tasks');await tap('#library');await snap('library');await tap('#dismiss')
  await tap('#middle');await sleep(2760)
 }
 if(!story){
 phase='tasks'
 await tap('#npc0');await p.waitForSelector('#take0');await snap('navigator');await tap('#take0');await wait(()=>bag.journal.active[0]===0)
 await tap('#dismiss');await tap('#tasks');await snap('book');await tap('#dismiss')
 }
 async function battle(n,trial=false){
  phase='battle '+n
  await tap('#start');await wait(()=>state.stage==='fight');await sleep(370);await shot(n)
  const keys=new Set()
  let secret=false,boss=false,warning=false,drop=false
  let last='',lastAt=0
  const t0=Date.now()
  while(state.stage==='fight'&&Date.now()-t0<88000){
   const me=state.players[0],g=state.game,m=g.mobs.filter(x=>x.hp>0).sort((a,b)=>Math.abs(a.x-me.x)-Math.abs(b.x-me.x))[0]
   const next=new Set(g.open?['d']:[])
   if(last!==g.room+'-'+g.open||Date.now()-lastAt>6500){
    last=g.room+'-'+g.open;lastAt=Date.now()
    console.log(n,g.tick,last,Math.round(me.x),Math.round(me.z),m?.hp,me.hp,me.cast?.id)
   }
   if(story&&g.wave===1&&g.open&&g.chime?.hp){
    const c=g.chime,dx=c.x-me.x
    next.clear()
    if(me.z<37)next.add('s')
    if(dx>202||me.face<0&&dx>120)next.add('d')
    else if(dx<98||me.face<0)next.add('a')
    else next.add('j')
    if(!secret){secret=true;await shot('bell')}
   }
   if(hidden&&g.open&&g.crystal){
    const c=g.crystal,dx=c.x-me.x
    next.clear()
    if(me.z>c.z+12)next.add('w')
    if(c.hp){
     if(dx>202||me.face<0&&dx>120)next.add('d')
     else if(dx<98||me.face<0)next.add('a')
     else next.add('j')
    }else if(dx>53)next.add('d');else if(dx< -53)next.add('a')
   }
   if(!secret&&g.secret){secret=true;await sleep(350);await shot('secret')}
   if(m){
    const dx=m.x-me.x,dz=m.z-me.z
    if(dx*me.face<0||Math.abs(dx)>240)next.add(dx>0?'d':'a')
    if(Math.abs(dz)>14)next.add(dz>0?'s':'w')
    if(trial&&!g.proved)next.add('x')
    else if(Math.abs(dx)<420&&Math.abs(dz)<42)for(const k of ['v','l','k','j'])next.add(k)
    if(g.hazards.some(q=>q.ttl<=19&&q.ttl>12)||m.warn?.t<=16&&m.warn.t>10)next.add('Space')
    if(!boss&&m.kind==='gate'){boss=true;await shot(n+'-boss')}
    if(!warning&&g.hazards.length){warning=true;await shot(n+'-warn')}
   }
   for(const k of [...keys])if(!next.has(k)){keys.delete(k);await p.keyboard.up(k)}
   for(const k of next)if(!keys.has(k)){keys.add(k);await p.keyboard.down(k)}
   await sleep(47)
  }
  for(const k of keys)await p.keyboard.up(k)
  console.log(n,state.stage,boss,warning,issues)
  assert.equal(state.stage,'won')
  if(story){
   await snap('victory');assert.ok(bag.ore[0]>=3)
   await tap('#gearBag');await snap('gear');await op('temper')
   await wait(()=>bag.items.some(x=>x.core===0));await snap('tempered');await op('close')
  }
  if(hidden){assert.ok(secret);assert.ok(bag.items.some(q=>q.name.startsWith('星藏')))}
  await tap('#town');await p.waitForSelector('#port')
 }
 if(!story)await tap('#gate0');await p.waitForSelector('#start');await snap('gate')
 await battle('old')
 assert.equal(bag.journal.progress,1)
 await tap('#regions');assert.ok(await p.isDisabled('#area1'));await snap('first');await tap('#dismiss')
 if(story){
  assert.equal(bag.journal.voyage.phase,3)
  await tap('#plot');await tap('#track0');await tap('#anchor');await wait(()=>bag.journal.voyage?.chapter===1)
  await snap('reward');assert.deepEqual(issues,[]);await tap('#dismiss');await tap('#leave')
  console.log('PASS town joystick, NPC tracking, bell and chapter hand-in')
 }else if(hidden){assert.deepEqual(issues,[]);console.log('PASS animated street, lore, builds and optional treasure vault');await tap('#leave')}
 else{
 phase='claim'
 await tap('#npc0');await tap('#claim0');await wait(()=>bag.journal.done.includes(0));await tap('#take1');await wait(()=>bag.journal.active[1]===0);await tap('#dismiss')
 phase='trial'
 await tap('#npc2');await p.waitForSelector('#exam_cannon');await snap('mentor');await tap('#exam_cannon');await p.waitForSelector('#start');await snap('oath')
 await battle('exam',true)
 assert.ok(bag.journal.proof.includes('cannon'))
 await tap('#npc2');await tap('#prize_cannon');await wait(()=>bag.items.at(-1)?.relic==='cannon');await tap('#dismiss')
 await tap('#gearBag');await op('wear');await wait(()=>bag.worn[0]===bag.items.at(-1).uid);await snap('relic');await op('close')
 phase='areas'
 assert.equal(bag.journal.progress,1)
 await tap('#regions');await tap('#navigate');await p.waitForSelector('#start')
 await battle('forge')
 assert.equal(bag.journal.progress,2)
 await tap('#regions');await snap('regions');await tap('#area1');await tap('#cut');await p.waitForSelector('#gate2');await snap('camp');await tap('#gate2');await p.waitForSelector('#start')
 await battle('campfight')
 assert.equal(bag.journal.active[1],1)
 assert.ok(bag.items.some(x=>x.lineage==='tech'&&x.slot===7))
 if(!online)for(let k=3;k<=7;k++){
  if(k%2===0){
   await tap('#regions');await tap('#area'+(k/2))
   await p.waitForSelector('#chronicle[open]');await snap('chapter'+k);await tap('#cut')
   await p.waitForSelector('#gate'+k);await snap('area'+k)
  }
  await tap('#gate'+k);await p.waitForSelector('#start');await battle('map'+k);assert.equal(bag.journal.progress,k+1)
 }
 await tap('#leave');await p.waitForSelector('#go');bag=null
 await p.reload();await p.waitForSelector('#slot0');await tap('#create');await p.waitForSelector('#port')
 assert.equal(bag.journal.progress,online?3:8)
 assert.ok(bag.journal.proof.includes('cannon'));assert.equal(bag.journal.active[1],1);assert.equal(state.players[0].gear.relic,'cannon')
 await tap('#leave');assert.deepEqual(issues,[]);console.log('PASS quests trial relic reload')
}
}catch(e){console.error('failure',phase,online?e.name:e);process.exitCode=1}
finally{await browser?.close();server?.kill()}
