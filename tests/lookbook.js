// Open the generated artifact from disk with no network. Exercise actual
// controls on the historical and current rigs, including the touch drawer.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {setTimeout as wait} from 'node:timers/promises'
import {order} from '../config/identity.js'
import {jobs,branches,routes,skills} from '../config/game.js'
const file=resolve(process.argv[2]||'../万界纪元-0.13.0-角色试衣间.html')
const path=resolve(process.env.SHOTS||'logs/lookbook')
const quick=process.argv.includes('--quick')
mkdirSync(path,{recursive:true})
const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser=await chromium.launch({executablePath,headless:true,args:process.env.SOFT?['--disable-webgl']:[]})
const bad=[],external=[]
const p=await browser.newPage({viewport:{width:1440,height:900},isMobile:true,hasTouch:true,offline:true})
p.setDefaultTimeout(7500)
p.on('pageerror',e=>bad.push(e.message.slice(0,320)))
p.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,260))})
p.on('request',req=>{if(req.url().startsWith('http'))external.push(req.url())})
const tap=s=>p.locator(s).first().tap()
const active=s=>p.getAttribute(s,'aria-pressed')
const text=s=>p.innerText(s)
const snap=async n=>{await wait(460);await p.screenshot({path:path+'/'+n+'.png'})}
const hash=async split=>p.locator('#figure').evaluate((cv,compare)=>{
 const c=cv.getContext('2d')
 const halves=[]
 const ratio=cv.width/cv.height
 const stacked=compare&&ratio<.92
 for(let k=0;k<(compare?2:1);k++){
  const w=Math.trunc(cv.width/(compare&&!stacked?2:1)),h=Math.trunc(cv.height/(stacked?2:1))
  const a=c.getImageData(k*w*Number(!stacked),k*h*Number(stacked),w,h).data
  let h0=0,num=0
  for(let n=0;n<a.length;n+=4){
   if(a[n+3]>235)num++
   h0=Math.imul(h0,31)+a[n]|0
  }
  halves.push({h0,num})
 }
 return halves
},split)
async function visible(split=false){
 const v=await hash(split)
 assert.ok(v.every(x=>x.num>1200),'missing character '+JSON.stringify(v))
 if(split)assert.notEqual(v[0].h0,v[1].h0)
 return v
}
async function size(width,height){
 await p.setViewportSize({width,height})
 await wait(210)
 const clipped=await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>{
  const b=e.getBoundingClientRect()
  if(!b.width||e.closest('#ward'))return false
  return b.x<-.8||b.right>innerWidth+.8||b.y<-.8||b.bottom>innerHeight+.8
 }).map(e=>e.id||e.textContent))
 assert.deepEqual(clipped,[],width+' navigation')
}
try{
 await p.goto(pathToFileURL(file).href)
 await p.waitForSelector('#root[data-ready=true]')
 await snap('main');await visible()
 await tap('#compare');await snap('compare');await visible(true)
 await tap('#closeup');await snap('face');await visible(true)
 await tap('#back');await snap('back');await visible(true)
 await tap('#home')
 await tap('[data-pick=body-1]');await tap('[data-pick=color-3]');await tap('[data-pick=iris-2]')
 await snap('recolor')
 await tap('#reset');await tap('#spin');await wait(275);await tap('#spin')
 await tap('[data-action=run]');await tap('#speed');await tap('#pause');await wait(450)
 const before=await hash(true)
 await wait(280)
 assert.deepEqual(before,await hash(true),'pause must hold')
 await tap('#step');await wait(190)
 assert.notDeepEqual(before,await hash(true),'step must advance')
 await tap('#pause');await tap('#speed')
 await tap('[data-job=mage]');await tap('[data-pick=dress-2]');await tap('[data-pick=dye-3]')
 await tap('[data-path=orbit]');await tap('[data-action=ult]');await snap('spell');await visible(true)
 await tap('[data-action=voice]');await p.waitForFunction(()=>document.querySelector('#subtitle').textContent.length>2)
 await snap('line')
 assert.equal(await active('[data-action=voice]'),'true')
 await tap('[data-action=idle]');await tap('#compare')
 if(!quick)for(const job of order){
  await tap('[data-job='+job+']');await tap('#reset')
  assert.equal(await text('#name'),jobs[job].name)
  for(const key of ['',...branches(job)]){
   await tap('[data-path="'+key+'"]')
   for(const action of ['skill','ult']){
    await tap('[data-action='+action+']')
    await wait(355)
    const ability=key?(action==='skill'?routes[key].skill:routes[key].ultimate):(action==='skill'?jobs[job].skills[0]:jobs[job].ultimate)
    assert.equal(await text('#state'),skills[ability].name)
    await visible()
   }
  }
  await tap('[data-action=voice]');await wait(500)
  assert.equal(await active('[data-action=voice]'),'true')
 }
 await tap('[data-job=soul]');await tap('#reset')
 for(const [w,h] of [[1280,720],[844,390],[568,320],[768,1024],[390,844],[320,568]]){
  await size(w,h);await snap('stage-'+w);await visible()
  if(w!==1280){
   await tap('#open');await tap('[data-tab=face]');await snap('drawer-'+w);await visible()
   assert.ok(await p.evaluate(()=>{
    const a=document.querySelector('#display').getBoundingClientRect(),b=document.querySelector('#ward').getBoundingClientRect()
    return a.width>=142&&a.height>=160&&(a.right<=b.left+.75||a.bottom<=b.top+.75)
   }),'wardrobe overlaps model '+w)
   await tap('[data-pick=hair-1]');await tap('#close')
   await tap('#compare');await snap('two-'+w);await visible(true)
   await tap('#compare');await tap('#closeup')
  }
 }
 assert.deepEqual(external,[]);assert.deepEqual(bad,[])
 console.log('PASS offline comparison, both rigs, appearance, play, pause, step and six sizes',quick?'quick':'36 skills and awakenings + 6 voices')
}catch(e){
 await p.screenshot({path:path+'/failure.png'}).catch(()=>{})
 console.log(bad.slice(0,4));throw e
}finally{await browser.close()}
