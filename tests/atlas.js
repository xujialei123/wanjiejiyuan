import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {Frontier} from '../server/frontier.js'
import {Dungeon} from '../core/dungeon.js'
import {atlas} from '../config/atlas.js'
import {createBag,syncGear} from '../server/armory.js'
const out=resolve(process.env.SHOTS||'logs/maps')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 await page.goto(url+'/client/login.html')
 await page.evaluate(async()=>{
  document.open();document.write('<base href="/"><body style="margin:0"><canvas id="field" width="1280" height="720"></canvas></body>');document.close()
  const {render}=await import('/client/world.js'),{art,loadArt,resetActors}=await import('/client/animation/actors.js')
  const {events,clearFx}=await import('/client/vfx.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
  await Promise.all(Object.keys(art).map(k=>loadArt(k).decode()))
  window.capture=s=>{
   resetActors();clearFx()
   const now=performance.now()
   events(s.game.events,1)
   render(s,1,now+90)
   render(s,1,now+105)
   return document.querySelector('#field').toDataURL('image/jpeg',.91).split(',')[1]
  }
 })
 for(const a of atlas){
  const job=['blade','mage','tech','saint','soul','shade','blade','mage'][a.zone]
  const p={job,name:'星旅者',id:1,online:true},bag=createBag(job)
  syncGear(p,bag);bag.last={dust:0,recycled:0}
  const r={inputs:new Map(),area:a.zone>>1,host:1,band:1}
  const seat={p,bag,taps:new Set(),r,ws:{bufferedAmount:0}}
  let msg
  const f=new Frontier(r.area,(_,m)=>{if(m.type==='state')msg=m},()=>{})
  f.enter(seat);p.zone=a.zone
  const save=async(name,s)=>{
   const jpg=await page.evaluate(s=>window.capture(s),JSON.parse(JSON.stringify(s)))
   writeFileSync(out+'/'+name+a.zone+'.jpg',Buffer.from(jpg,'base64'))
  }
  f.step();f.broadcast(seat);await save('camp',msg)
  const point=a.point('B')
  p.x=point.x-218;p.z=point.z+41
  for(let i=0;i<55;i++){r.inputs.set(p.id,i>=45?['k']:[]);f.step()}
  f.broadcast(seat);await save('wild',msg)
  f.remove(seat)
  const d=new Dungeon([p],false,a.zone,()=>.15)
  for(let i=0;i<113;i++)d.step(new Map([[1,i<88?['d']:['j']]]))
  await save('side',{players:[p],game:d.snapshot()})
  console.log(a.name,'OK')
 }
}finally{await browser?.close();server.kill()}
