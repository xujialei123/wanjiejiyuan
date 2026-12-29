import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {publicGame,registerQA} from './public.js'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/focus'),online=process.argv.includes('--online')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let server,browser,p,phase='init',errors=[]
try{
 let url=publicGame
 if(!online){
  server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
  url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 }
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const styles=el=>({id:el.id,ring:getComputedStyle(el).outlineStyle,active:el.matches(':focus-visible'),label:getComputedStyle(el.firstChild).outlineStyle,box:[el.offsetWidth,el.offsetHeight],scroll:el.parentNode.scrollLeft})
 for(const touch of [false,true]){
  const mode=touch?'mobile':'desktop'
  phase=mode+' login'
  p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1600,height:900},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(online?22000:9500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url);if(online)await registerQA(p)
  await p.waitForSelector('#net.online')
  const hit=s=>touch?p.tap(s):p.click(s)
  const snap=async n=>{
   await sleep(175)
   const image=await p.screenshot({path:out+'/'+mode+'-'+n+'.png'})
   assert.ok(image.length>(touch?210000:480000),'missing street layer at '+n)
  }
  await hit('#go');await hit('#create');await hit('#cut')
  await p.waitForSelector('#port');await sleep(550)
  phase=mode+' west'
  if(await p.isVisible('#west'))await hit('#west')
  else{
   await p.keyboard.down('a')
   await p.waitForFunction(()=>parseFloat(document.querySelector('#well0').style.left)>34)
   await p.keyboard.up('a')
   await hit('#well0 span')
  }
  await p.waitForSelector('#journey[open] .gateView')
  await hit('#dismiss')
  await p.waitForSelector('#journey[open]',{state:'hidden'})
  await sleep(350)
  phase=mode+' well'
  await hit('#well0 span')
  await p.waitForSelector('#journey[open]')
  await p.keyboard.press('Escape')
  await sleep(280)
  await p.keyboard.press('a')
  await snap('walk')
  console.log(mode,'after Escape and walking',await p.locator('#well0').evaluate(styles))
  await p.keyboard.press('Tab')
  if(!process.argv.includes('--inspect')){
   assert.equal(await p.locator('#well1').evaluate(el=>el.tabIndex),-1)
   assert.equal(await p.locator('#well0').evaluate(el=>el.parentNode.scrollLeft),0)
  }
  await p.locator('#well0').focus()
  await p.mouse.move(1,1)
  await snap('keyboard')
  const well=await p.locator('#well0').evaluate(styles)
  console.log(mode,'keyboard',well)
  const covered=await p.locator('.place').evaluateAll(nodes=>nodes.flatMap(node=>{
   const rect=node.firstChild.getBoundingClientRect()
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2
   if(x<0||x>innerWidth||y<0||y>innerHeight)return []
   const top=document.elementFromPoint(x,y)
   return node.contains(top)?[]:[[node.id,top?.closest('button')?.id]]
  }))
  console.log(mode,'covered labels',covered)
  if(!process.argv.includes('--inspect')){
   assert.ok(well.active)
   assert.equal(well.ring,'none')
   assert.equal(well.label,'solid')
   assert.equal(well.scroll,0)
   assert.deepEqual(covered,[])
  }
  await p.keyboard.press('Enter')
  await p.waitForSelector('#journey[open] .gateView')
  await hit('#dismiss')
  if(!process.argv.includes('--inspect')){
   phase=mode+' resident'
   await hit('#npc0 span');await p.waitForSelector('#journey[open] .speaker')
   await p.keyboard.press('Escape')
   await p.keyboard.press('Tab')
   for(const selector of ['#npc0','#gate0']){
    await p.locator(selector).focus()
    const result=await p.locator(selector).evaluate(styles)
    assert.equal(result.ring,'none')
    assert.equal(result.label,'solid')
    assert.equal(result.scroll,0)
   }
   await p.keyboard.press('Tab')
   await snap('after')
  }
  await p.close();p=null
 }
 assert.deepEqual(errors,[])
 console.log('PASS',out)
}catch(e){
 console.log('failed phase',phase,errors)
 if(p)await p.screenshot({path:out+'/failed.png'}).catch(()=>{})
 throw e
}finally{await browser?.close();server?.kill()}
