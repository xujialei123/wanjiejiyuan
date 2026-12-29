// Offline integration test with real registrations, account saves and game inputs.
// One mobile Chrome display, three ordinary party clients, no edits to game state.
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,mkdirSync,mkdtempSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {pack,design} from '../config/identity.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/party-restore')
mkdirSync(out,{recursive:true})
const saves=mkdtempSync(out+'/saves-')
const team=(process.env.PETS?['soul','tech','soul','tech']:['soul','tech','shade','saint']).map((job,i)=>({
 look:pack(job,{...design(job),body:i>>1,dye:i+1,dress:i%3,hair:1+i%2,color:5-i}),
 job,label:['夜渡星河舟上听风雪落','空港-01','晨曦_7','映山海'][i],
 credentials:{name:'qa'+randomBytes(8).toString('hex'),password:randomBytes(20).toString('hex')}
}))
const [leader,...others]=team
const cpu=Number(process.env.CPU_RATE||1),rounds=Number(process.env.MATCHES||2)
let browser,server,url,page,held=[],phase='startup',matches=0,allTicks=0,units=0,burst=0
const errors=[],samples=[]
const wait=async(f,ms=12000)=>{
 const end=Date.now()+ms
 while(!f()){
  if(errors.length)throw Error(errors.join(', '))
  if(Date.now()>end)throw Error('timeout '+String(f))
  await delay(32)
 }
}
async function boot(){
 server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,EPOCH_ORIGIN:'',EPOCH_ACCOUNTS:'1',PORT:'0',WANJIE_SAVES:saves},windowsHide:true})
 server.stderr.pipe(process.stderr)
 url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
}
function observe(p,m){
 if(m.type==='error')errors.push(m.text)
 if(m.type==='identity'){
  p.id=m.id;p.token=m.token
  if(m.name!==p.label||m.job!==p.job||m.save||m.hero.look!==p.look)errors.push('invalid identity '+p.job)
 }
 if(m.type==='bag')p.bag=m.bag
 if(m.type==='account')p.roster=m.heroes
 if(m.type==='state'){
  p.state=m
  if(m.stage==='fight'){
   burst=Math.max(burst,m.players.filter(q=>q.cast).length)
   units=Math.max(units,m.game.units.length)
   if(m.players.length!==4||m.players.some((q,i)=>q.name!==team[i].label||q.job!==team[i].job||q.look!==team[i].look))
    errors.push('party changed during combat')
  }
 }
}
async function connect(p,action){
 if(action){
  const res=await fetch(url+'/'+action,{method:'POST',headers:{origin:url,'Content-Type':'application/json'},body:JSON.stringify(p.credentials)})
  assert.equal(res.status,200)
  p.cookie=res.headers.get('set-cookie').split(';')[0]
 }
 p.roster=null
 const ws=p.ws=new WebSocket(url.replace('http:','ws:')+'/room',{headers:{cookie:p.cookie,origin:url}})
 ws.on('message',raw=>observe(p,JSON.parse(raw)))
 ws.on('error',e=>errors.push(e.message))
 await once(ws,'open');await wait(()=>p.roster)
}
const send=(p,type,msg={})=>p.ws.send(JSON.stringify({type,...msg}))
const get=(p,state=leader.state)=>state.players.find(q=>q.id===p.id)
const positions=(state=leader.state)=>state.players.map(q=>[q.id,q.name,q.x,q.z,q.look,q.signet,q.damage,q.petDamage,q.procDamage,q.evades,q.parryCount])
async function keys(next){
 for(const k of held)if(!next.includes(k))await page.keyboard.up(k)
 for(const k of next)if(!held.includes(k))await page.keyboard.down(k)
 held=next
}
function drive(q,g){
 if(!q.hp)return []
 if(g.open)return ['d']
 const dist=m=>Math.abs(m.x-q.x)+Math.abs(m.z-q.z)
 const m=g.mobs.filter(x=>x.hp).sort((a,b)=>dist(a)-dist(b))[0]
 if(!m)return []
 const dx=m.x-q.x,dz=m.z-q.z,d=Math.abs(dx)
 const ranged=q.job==='tech'||q.job==='soul',input=[]
 if(dx*q.face<0||d>(ranged?220:90))input.push(dx>0?'d':'a')
 if(Math.abs(dz)>15)input.push(dz>0?'s':'w')
 const danger=g.mobs.some(enemy=>{
  const w=enemy.warn
  return enemy.hp&&w&&w.t<=13&&Math.abs(q.x-w.x)<=w.rx+28&&Math.abs(q.z-w.z)<=w.rz+10
 })
 if(danger&&!q.h)input.push(!q.dodge&&(!q.cast||q.cast.hit&&q.mp>=10)?'shift':' ')
 if(dx*q.face>=-18&&Math.abs(dz)<42){
  if(q.star>=100&&d<350)input.push('v')
  if(d<(ranged?350:145))input.push('k','l')
  if(!danger&&d<(ranged?430:140))input.push('j')
 }
 return input
}
async function sample(){
 const result=await page.evaluate(()=>{
  const a=window.renderTimes,d=[]
  for(let i=1;i<a.length;i++)d.push(a[i]-a[i-1])
  window.renderTimes=[]
  return {d,width:document.querySelector('#field').width}
 })
 samples.push(...result.d)
}
async function reconnect(index){
 phase='reconnect after room one'
 for(const p of others)send(p,'keys',{keys:[]})
 await keys([]);await delay(540)
 await wait(()=>leader.state.players.every(q=>!q.cast&&!q.dodge&&!q.h&&!q.walk))
 const expected=positions(),before=leader.state.code
 assert.ok(expected[0][2]>230)
 if(index===0){
  await sample();leader.state=null
  await page.reload();await page.waitForSelector('[data-scene=fight]')
 }else{
  const p=team[index],old=p.token
  p.ws.close();await once(p.ws,'close')
  await wait(()=>!get(p).online)
  await connect(p);send(p,'resume',{token:old})
  await wait(()=>p.token!==old)
 }
 await wait(()=>team.every(p=>p.state?.players.every(q=>q.online)))
 assert.equal(leader.state.code,before)
 assert.deepEqual(positions(),expected)
 for(const p of team)assert.deepEqual(positions(p.state),expected)
 console.log('reconnected',team[index].job,'same characters, room, gear, coordinates and combat breakdown')
}
async function play(index){
 const previous=leader.state?.game
 const itemCounts=team.map(p=>p.bag.items.length)
 for(const p of others)send(p,'ready')
 await wait(()=>leader.state.players.filter(q=>q.ready).length===3)
 await page.tap('#start');await page.waitForSelector('#stick')
 await wait(()=>leader.state.game!==previous&&leader.state.stage==='fight')
 let restored=false
 const start=Date.now(),first=samples.length
 while(leader.state.stage==='fight'){
  if(errors.length)throw Error(errors.join(', '))
  if(Date.now()-start>62000)throw Error('long fight')
  const s=leader.state,g=s.game
  if(!restored&&g.open){
   await reconnect(index%4)
   restored=true;phase='next room';continue
  }
  for(const p of others)send(p,'keys',{keys:drive(get(p,s),g)})
  await keys(drive(get(leader,s),g).map(k=>k==='shift'?'Shift':k===' '?'Space':k))
  await delay(67)
 }
 await keys([]);await sample()
 assert.equal(leader.state.stage,'won')
 assert.ok(restored)
 await wait(()=>team.every(p=>p.state.stage==='won'))
 for(const [i,p] of team.entries()){
  const hero=get(p)
  assert.ok(hero.damage>0)
  assert.ok(hero.reward&&p.bag.items.length>itemCounts[i])
  assert.equal(p.bag.items.filter(x=>x.uid===hero.reward.uid).length,1)
  assert.equal(p.bag.journal.progress,1)
  assert.deepEqual(p.state.players,leader.state.players)
 }
 const d=samples.slice(first).sort((a,b)=>a-b)
 const fps=Math.round(1000*d.length/d.reduce((s,n)=>s+n,0))
 assert.ok(fps>0)
 allTicks+=leader.state.game.tick
 const heap=await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576))
 console.log('victory',++matches,'ticks',leader.state.game.tick,'renderHz',fps,'p95ms',Math.round(d[Math.floor(d.length*.95)]),'JS MiB',heap)
}
try{
 await boot()
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true,args:['--enable-precise-memory-info']})
 page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(15000)
 if(cpu>1)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:cpu})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('websocket',w=>w.on('framereceived',({payload})=>observe(leader,JSON.parse(payload))))
 await page.addInitScript(()=>{
  window.renderTimes=[]
  const original=CanvasRenderingContext2D.prototype.drawImage
  let rendered=false
  CanvasRenderingContext2D.prototype.drawImage=function(i,...args){
   if(this.canvas.id==='field'&&(i.width===430&&i.height===328||i.width===1024&&i.height===1024||i.width===688&&i.height===525)&&!rendered){
    rendered=true;window.renderTimes.push(performance.now());queueMicrotask(()=>rendered=false)
   }
   return original.call(this,i,...args)
  }
 })
 await page.goto(url);await page.tap('#register');await page.fill('#name',leader.credentials.name)
 await page.fill('#password',leader.credentials.password);await page.tap('#submit');await page.waitForSelector('#net.online')
 await page.tap('#go');await page.tap('#'+leader.job);await page.fill('#name',leader.label)
 await page.tap('#pickLook')
 for(const option of ['body-0','dye-1','dress-0','hair-1','color-5'])await page.tap('#pick-'+option)
 await page.tap('#create');await page.tap('#cut')
 for(const [width,height] of [[320,640],[360,740],[844,390]]){
  await page.setViewportSize({width,height});await delay(400)
  await page.screenshot({path:out+'/town'+width+'.png'})
  const identity=await page.locator('.location h2').evaluate(el=>({
   lines:Math.round(el.clientHeight/parseFloat(getComputedStyle(el).lineHeight)),name:el.innerText
  }))
  assert.deepEqual(identity,{lines:1,name:leader.label})
 }
 await page.tap('#gate0');await page.waitForSelector('#start')
 phase='join'
 for(const p of others){
  await connect(p,'register');send(p,'join',{job:p.job,name:p.label,code:leader.state.code,fresh:true,look:p.look,request:randomBytes(16).toString('hex')})
  await wait(()=>p.id&&p.bag&&p.state)
 }
 for(let i=0;i<rounds;i++){
  phase='fight '+i
  await play(i)
 }
 phase='after victory'
 await page.waitForSelector('[data-scene=won]')
 for(const p of team)assert.ok((await page.innerText('.party')).includes(p.label))
 for(const [width,height] of [[844,390],[360,740],[320,640],[667,375],[1280,720]]){
  await page.setViewportSize({width,height})
  await delay(500)
  await page.screenshot({path:out+'/won'+width+'.png',animations:'disabled'})
  const result=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   const view=document.querySelector('.view'),buttons=rect('.actions')
   const hiddenNames=[...document.querySelectorAll('.entry b')].filter(e=>e.scrollWidth>e.clientWidth+1)
   const visible=[...document.querySelectorAll('.actions button,#tools button')].filter(b=>b.offsetWidth).every(b=>{
    const a=b.getBoundingClientRect()
    return a.left>=0&&a.right<=innerWidth+.01&&a.bottom<=innerHeight+.01&&document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)===b
   })
   view.scrollTop=view.scrollHeight
   const left=rect('.spoils'),right=rect('.side')
   return {lootGap:Math.round(buttons.top-left.bottom),sideGap:Math.round(buttons.top-right.bottom),visible,hiddenNames:hiddenNames.length}
  })
  console.log('rewards',width,result)
  assert.ok(result.lootGap>3&&result.sideGap>3)
  assert.ok(result.visible)
  assert.equal(result.hiddenNames,0)
  await page.evaluate(()=>document.querySelector('.view').scrollTop=0)
  await page.tap('#report0')
  await page.waitForSelector('#oathPrompt[open] .breakdown')
  const sources=(await page.locator('.breakdown .source b').allTextContents()).map(Number)
  assert.equal(sources.reduce((sum,n)=>sum+n,0),get(leader,leader.state).damage)
  assert.ok(sources[0]>0&&sources[1]>0)
  await page.screenshot({path:out+'/report'+width+'.png'})
  await page.tap('#proceed')
 }
 const inventories=team.map(p=>({gear:p.bag.items,dust:p.bag.dust,progress:p.bag.journal.progress}))
 await browser.close();browser=null
 for(const p of others)p.ws.terminate()
 const stopped=once(server,'exit');server.kill();await stopped
 await boot()
 phase='after server restart'
 for(const [i,p] of team.entries()){
  p.state=p.bag=null
  await connect(p,'login')
  assert.deepEqual(p.roster.map(({job,name,progress})=>({job,name,progress})),[{job:p.job,name:p.label,progress:1}])
  assert.ok(p.roster[0].role&&p.roster[0].power>0&&!p.roster[0].save)
  assert.equal(p.roster[0].look,p.look)
  send(p,'create',{job:p.job,role:p.roster[0].role})
  await wait(()=>p.state&&p.bag)
  assert.equal(get(p,p.state).name,p.label)
  assert.deepEqual({gear:p.bag.items,dust:p.bag.dust,progress:p.bag.journal.progress},inventories[i])
 }
 assert.deepEqual(errors,[])
 assert.equal(matches,rounds)
 assert.ok(units>0)
 console.log('PASS',JSON.stringify({matches,cpu,allTicks,draws:samples.length,units,burst}), 'all four names, loot and progress retained after restart')
}catch(e){
 console.error('Failure during',phase,errors.slice(0,3))
 if(page&&!page.isClosed())await page.screenshot({path:out+'/failure.png'}).catch(()=>{})
 throw e
}finally{
 for(const p of team)p.ws?.terminate()
 await browser?.close()
 server?.kill()
}
