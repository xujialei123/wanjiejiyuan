// Contact sheets for monsters, world bosses, defeat poses, advanced routes
// and town residents. Also checks that every monster pose stays inside its
// layer and reports the average cost of one monster repaint.
import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/model-review'),prior=process.env.PRIOR
const only=process.env.ONLY?.split(',')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',EPOCH_ORIGIN:'',WANJIE_SAVES:out+'/saves'},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({executablePath,headless:true})
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 if(prior)await p.route('**/*',route=>{
  const name=new URL(route.request().url()).pathname.slice(1)
  if(!/^(?:client\/animation|config)\/[a-zA-Z0-9._-]+\.js$/.test(name))return route.continue()
  return route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show',prior+':'+name],{windowsHide:true})})
 })
 await p.goto(url+'/client/login.html')
 await p.evaluate(async()=>{
  const B=await import('/client/animation/bestiary.js')
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {order,pack,originalSex}=await import('/config/identity.js')
  const {branches,stages}=await import('/config/game.js')
  const {atlas}=await import('/config/atlas.js'),{breeds}=await import('/config/expedition.js')
  const {style}=await import('/config/foes.js')
  await (await import('/client/animation/visage.js')).ready
  await (await import('/client/animation/mesh.js')).fabrics
  await new Promise(r=>setTimeout(r,600))
  function sheet(cols,rows,w,h,paint){
   const cv=document.createElement('canvas');cv.width=cols*w;cv.height=rows*h
   const c=cv.getContext('2d')
   c.fillStyle='#33476a';c.fillRect(0,0,cv.width,cv.height)
   for(let i=0;i<cols*rows;i++){
    const x=i%cols*w,y=Math.floor(i/cols)*h
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
    c.translate(x+w/2,y+h-34)
    c.save();const label=paint(c,i);c.restore()
    c.fillStyle='#ffe6b0';c.font='bold 17px sans-serif';c.textAlign='center';c.fillText(label||'',0,24)
    c.restore()
   }
   return cv.toDataURL()
  }
  const kinds=['shell','wing','prism'],names=['拾荒傀','晶翼','棱镜哨卫'],forged=['铸铁獠牙','赤焰隼','熔火哨塔']
  const mobs=[...kinds.map((kind,i)=>({kind,label:names[i]})),...kinds.map((kind,i)=>({kind,forge:true,label:forged[i]})),
   ...breeds.map((b,i)=>({kind:'shell',breed:i,skin:Math.floor(i/3),label:b.name}))]
  const kings=stages.slice(0,9).map((s,i)=>({kind:'gate',crown:i,map:i,label:s.boss,...(i===1?{forge:true}:i>1?{skin:i===8?0:i-2}:{})}))
  const worlds=atlas.map((a,i)=>({kind:'gate',crown:a.crown,world:[0,4,1,5,2,6,7,3][i],skin:[6,0,1,7,2,3,4,5][i],label:a.boss}))
  const foe=(m,i,extra={})=>({id:'e'+i,face:1,hp:1,turn:1,...m,...extra})
  const warn=(m,u=.7)=>({warn:{id:style({turn:0,...m},m.map||0),t:40*(1-u),total:40}})
  function hero(c,h,yaw,zoom=1.9){
   const q={hp:1,h:0,face:1,inTown:true,preview:true,combo:0,...h},r=animate(q,37,{})
   r.yaw=yaw;c.scale(zoom,zoom);drawModel(c,r,q,false)
  }
  window.sheets={
   mobs:()=>sheet(6,4,260,250,(c,i)=>{c.scale(1.15,1.15);B.beast(c,foe(mobs[i],i),{},400,false);return mobs[i].label}),
   windup:()=>sheet(6,4,260,250,(c,i)=>{c.scale(1.05,1.05);B.beast(c,foe(mobs[i],i,warn(mobs[i])),{},400,false);return mobs[i].label}),
   kings:()=>sheet(5,2,340,400,(c,i)=>{const k=kings[i];if(!k)return '';c.scale(.85,.85);B.beast(c,foe(k,i),{},400,false);return k.label}),
   rage:()=>sheet(5,2,340,400,(c,i)=>{const k=kings[i];if(!k)return '';c.scale(.85,.85);B.beast(c,foe(k,i,{phase:2,...warn(k)}),{},400,false);return k.label}),
   worlds:()=>sheet(4,2,360,400,(c,i)=>{c.scale(.85,.85);B.beast(c,foe(worlds[i],i),{},400,false);return worlds[i].label}),
   defeat:()=>sheet(5,4,260,230,(c,i)=>{
    const m=mobs[[0,1,2,7][Math.floor(i/5)]],cache={},q=foe(m,i)
    B.beast(c,q,cache,400,false)
    c.fillStyle='#33476a';c.fillRect(-400,-400,800,800)
    B.fallen?.(c,{...q,hp:0},cache,400,false);B.fallen?.(c,{...q,hp:0},cache,400+[60,200,360,520,680][i%5],false)
    return m.label
   }),
   routes:()=>sheet(6,2,280,480,(c,i)=>{const job=order[i%6],route=branches(job)[i<6?0:1];hero(c,{job,route},.85);return route}),
   'routes-back':()=>sheet(6,2,280,480,(c,i)=>{const job=order[i%6],route=branches(job)[i<6?0:1];hero(c,{job,route},-.6);return route}),
   bodies:()=>sheet(6,2,260,480,(c,i)=>{const job=order[i%6];hero(c,{job,look:pack(job,{body:i<6?0:1,hair:i<6?0:1})},.7,2);return job}),
   gear:()=>sheet(6,2,260,480,(c,i)=>{const job=order[i%6];hero(c,{job,look:pack(job,{body:originalSex[i%6]}),signet:i<6?0:0xfff|6<<12|12<<15},.7,2);return job}),
   folk:()=>sheet(4,2,280,480,(c,i)=>{hero(c,{job:i%4,citizen:true,step:0,speed:0,away:true,dialogue:true,gesture:.16},i<4?.69:-.9,2);return ['领航员','锻造师','转职导师','采药师'][i%4]})
  }
  window.audit=()=>{
   const all=[...mobs,...kings,...worlds],clipped=[]
   let cost=0,n=0
   for(const [i,m] of all.entries())for(const low of [false,true]){
    const cv=document.createElement('canvas');cv.width=cv.height=8
    const c=cv.getContext('2d'),cache={},areas=new Set()
    for(let k=0;k<8;k++){
     const id=style({turn:k%2,...m},m.map||0)
     const q=foe(m,i,{jog:k<2,phase:k>5?2:1,elite:k===1&&m.kind!=='gate',warn:k>=2&&k<5?{id,t:30-k*6,total:30}:null,move:id,recoil:k===5?14:0,break:k===6?40:0,h:k===7?30:0})
     const t=performance.now();B.beast(c,q,cache,1000+k*90,low);if(!low&&k){cost+=performance.now()-t;n++}
     const d=cache.ctx.getImageData(0,0,430,328).data
     let area=0,edge=0
     for(let j=3;j<d.length;j+=4)if(d[j]>190){
      area++;const o=j>>2,x=o%430,y=o/430|0
      if(x<4||x>425||y<4||y>323)edge++
     }
     if(area<700)throw Error('Empty '+m.label)
     if(edge>12)clipped.push(m.label+':'+k+':'+edge)
     areas.add(area)
    }
    if(areas.size<6)throw Error('Frozen '+m.label)
   }
   return {ms:+(cost/n).toFixed(2),clipped}
  }
 })
 for(const name of await p.evaluate(()=>Object.keys(sheets))){
  if(only&&!only.includes(name))continue
  const uri=await p.evaluate(n=>sheets[n](),name)
  writeFileSync(out+'/'+name+'.png',Buffer.from(uri.split(',')[1],'base64'))
 }
 if(!only||only.includes('audit'))console.log(JSON.stringify(await p.evaluate(()=>audit())))
 assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
