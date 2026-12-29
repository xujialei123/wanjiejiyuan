// Capture the in-game intro UI one frame at a time for review at 25 fps.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const records=JSON.parse(readFileSync('docs/voice-manifest.json','utf8'))
const lengths=[0,1,2,3].map(i=>records.find(row=>row.id==='line0-'+i).seconds)
const boundaries=[0]
for(const duration of lengths)boundaries.push(boundaries.at(-1)+Math.ceil((duration+.42)*25))
const out=resolve(process.env.SHOTS||'logs/prologue')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})

 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(url)
 await p.waitForSelector('#net.online')
 await p.evaluate(async lengths=>{
  const {playFilm}=await import('/client/ui/cinema.js')
  const {wardrobe,loadArt}=await import('/client/animation/actors.js')
  await Promise.all([wardrobe,loadArt('vista').decode(),loadArt('wharf').decode(),(await import('/client/animation/visage.js')).ready,(await import('/client/animation/mesh.js')).fabrics])
  window.filmTime=4096
  performance.now=()=>filmTime
  window.requestAnimationFrame=fn=>{if(fn.name==='paint')window.filmPaint=fn;return 0}
  window.setTimeout=()=>0
  window.Audio=class{
   play(){return Promise.resolve()}
   pause(){}
   set src(v){this.duration=lengths[Number(/-(\d)\.mp3/.exec(v)[1])]}
  }
  playFilm(0,{job:'blade'},true)
 },lengths)
 console.log("Cut frames",boundaries)
 for(let n=0;n<boundaries.at(-1);n++){
  await p.evaluate(([n,cuts])=>{
   window.filmTime=4096+n*40
   if(cuts.includes(n))document.querySelector('#advance').click()
   window.filmPaint(filmTime)
  },[n,boundaries.slice(1)])
  await p.screenshot({path:out+'/'+n+'.jpg',quality:94})
 }
}finally{await browser?.close();server.kill()}
