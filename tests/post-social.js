// Two isolated local profiles. No public login or production delivery.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdirSync,existsSync,mkdtempSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {cards} from '../config/post.js'
const out=resolve(process.env.SHOTS||'logs/social')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server.cjs'],{cwd:'dist',env:{...process.env,PORT:'0',EPOCH_ACCOUNTS:'1',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(out+'/profiles-')},windowsHide:true})
let browser,url
const errors=[],visitors=[]
async function until(f){
 for(let i=0;i<240;i++){if(f())return;await delay(35)}
 throw Error('timeout '+String(f))
}
const tap=(p,t)=>p.locator(t).first().tap()
const op=(p,k)=>tap(p,'[data-desk="'+k+'"]')
async function join(job,name,room){
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 visitors.push(p)
 p.setDefaultTimeout(10500)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('websocket',w=>w.on('framereceived',({payload})=>{
  const m=JSON.parse(payload)
  if(m.type==='bag')p.bag=m.bag
  else if(m.type==='state')p.state=m
  else if(m.type==='postNotice')p.note=m
  else if(m.type==='error')errors.push(m.text)
 }))
 await p.goto(url);await tap(p,'#register')
 await p.fill('#name','qa'+randomBytes(6).toString('hex'))
 await p.fill('#password',randomBytes(14).toString('hex'));await tap(p,'#submit')
 await p.waitForSelector('#net.online');await tap(p,room?'#join':'#go')
 await tap(p,'#'+job);await p.fill('#name',name)
 if(room)await p.fill('#code',room)
 await tap(p,room?'#enter':'#create');await p.waitForSelector('#port')
 await until(()=>p.bag?.journal.inbox?.welcome)
 await delay(500)
 if(await p.isVisible('#cut'))await tap(p,'#cut')
 return p
}
try{
 url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const a=await join('blade','归航')
 const b=await join('soul','绮风',a.state.code)
 await until(()=>a.state.players.length===2)
 const inbox=()=>b.bag.journal.inbox
 await tap(a,'#mail');await op(a,'compose');await tap(a,'[data-recipient]');await tap(a,'[data-card="2"]')
 await a.screenshot({path:out+'/sending.png'})
 await op(a,'send');await tap(a,'#abstain')
 assert.equal(inbox().card1,undefined)
 await op(a,'send');await tap(a,'#proceed')
 await until(()=>inbox().card1&&a.note?.sent)
 assert.equal(inbox().card1.card,2);assert.equal(inbox().card1.from,'归航')
 assert.equal(a.bag.journal.inbox.card1,undefined)
 await tap(b,'#mail');await tap(b,'[data-mail=card1]')
 assert.ok((await b.locator('.deskDetail').textContent()).includes(cards[2][1]))
 await op(b,'star');await until(()=>inbox().card1.star)
 assert.ok(!await b.isVisible('[data-desk=discard]'))
 await b.screenshot({path:out+'/card.png'})
 await tap(b,'#dismiss');await b.reload();await b.waitForSelector('#port');await tap(b,'#mail')
 await tap(b,'[data-filter="2"]');await tap(b,'[data-mail=card1]');await op(b,'star')
 await until(()=>!inbox().card1.star)
 await tap(b,'[data-filter="0"]');await tap(b,'[data-mail=card1]')
 await op(b,'discard');await tap(b,'#proceed')
 await until(()=>!inbox().card1)
 await op(b,'compose');await op(b,'mute');await until(()=>b.bag.journal.muteCards)
 assert.deepEqual(errors,[])
 console.log('PASS local party, cancel, receive, private card, star, reconnect, remove and mute')
}catch(e){
 for(const [i,p] of visitors.entries())await p.screenshot({path:out+'/failed'+i+'.png'}).catch(()=>{})
 console.log(errors);throw e
}finally{await browser?.close();server.kill()}
