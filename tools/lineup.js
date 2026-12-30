// Compose unmodified game captures. The portrait and model stay at 1:1,
// the two wider panels are crops of actual keyboard play in the browser.
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {order} from '../config/identity.js'
import {jobs,routes,skills} from '../config/game.js'
const output=resolve(process.env.SHOTS||'logs/lineup')
const portrait=resolve(process.argv[2]||'logs/likeness')
const reel=resolve(process.argv[3]||'logs/stride-reel')
mkdirSync(output,{recursive:true})
const from=name=>'data:image/png;base64,'+readFileSync(name+'.png').toString('base64')
const checks=JSON.parse(readFileSync(reel+'/actions.json','utf8'))
const team=order.map(job=>{
 const check=checks.find(q=>q.job===job)
 assert.ok(check&&check.peak>0&&check.moved>125&&check.guard&&check.evade)
 const route=routes[check.route]
 assert.ok(check.skills.includes(route.skill)&&check.skills.includes(route.ultimate))
 const still=key=>from(reel+'/'+job+'-'+key)
 return {job,name:jobs[job].name,route:route.name,ultimate:skills[route.ultimate].name,skill:skills[route.skill].name,color:jobs[job].color,run:still('run'),x:check.striding,finisher:still('ultimate'),cast:still('cast')}
})
const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const browser=await chromium.launch({headless:true,executablePath})
try{
 const p=await browser.newPage()
 const data=await p.evaluate(async({team,chart})=>{
  async function decode(uri){
   const pic=new Image()
   pic.src=uri;await pic.decode()
   return pic
  }
  const faces=await decode(chart)
  if(faces.width!==1476)throw Error('Use a historical comparison sheet')
  const art=document.createElement('canvas')
  const w=art.width=2000,h=art.height=1650
  const c=art.getContext('2d')
  c.imageSmoothingQuality='high'
  const rule=(x,y,x2,y2,ink='#a88550')=>{
   c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.moveTo(x,y+.5);c.lineTo(x2,y2+.5);c.stroke()
  }
  const label=(s,x,y,f=24,clr='#f1f3f9',align='left',font='"Microsoft YaHei UI","Microsoft YaHei",sans-serif',weight=500)=>{
   c.font=weight+' '+f+'px '+font;c.fillStyle=clr;c.textBaseline='middle';c.textAlign=align;c.fillText(s,x,y)
  }
  const gold='#f7d692',slate='#a7bfd5'
  const head='"STZhongsong","SimSun",serif'
  const bg=c.createLinearGradient(0,0,w*.72,h)
  bg.addColorStop(0,'#0f223b');bg.addColorStop(1,'#07101f')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  label('万界纪元',43,66,48,gold,'left',head,800)
  rule(273,44,273,85)
  label('六职业  /  从头像到实战',310,69,30,'#f1f5ff')
  label('星港练习场     ·     0.14.0',1958,66,26,slate,'right')
  rule(42,116,1958,116)
  const x0=170
  for(const [i,s] of ['角色头像','上版正脸','新版正脸','选角视角'].entries())label(s,x0+114+i*228,152,23,i===2?gold:slate,'center')
  label('连续跑动',1252,152,23,slate,'center')
  label('职业觉醒',1699,152,23,gold,'center')
  for(const [i,item] of team.entries()){
   const y=184+232*i
   const {name,route,ultimate,color}=item
   label(String(i+1).padStart(2,'0'),42,y+59,22,color,'left','Georgia,serif')
   label(name,42,y+107,name.length>4?21:25,'#f9e8c8','left',head,700)
   label(route,42,y+148,20,slate)
   c.drawImage(faces,108,56+i*224,912,224,x0,y,912,224)
   c.strokeStyle='#d7b378';c.strokeRect(x0+456+.5,y+.5,227,223)
   const a=await decode(item.run),b=await decode(item.finisher)
   c.drawImage(a,Math.max(0,Math.round(item.x)-134),270,324,224,1090,y,324,224)
   const left=[312,272,299,282,278,304][i]
   c.drawImage(b,left,185,804,336,1422,y,536,224)
   const sh=c.createLinearGradient(1422,0,1682,0)
   sh.addColorStop(0,'#040d23cc');sh.addColorStop(1,'#04112a00')
   c.fillStyle=sh;c.fillRect(1422,y+187,260,37)
   label(ultimate,1436,y+206,18,'#fff1c9')
  }
  rule(42,1589,1958,1589,'#446082')
  label('正脸按同一比例对齐。跑动和觉醒画面取自练习场实录。',43,1618,20,slate)
  label('0.13.0    /    0.14.0',1958,1618,20,slate,'right')
  return art.toDataURL('image/png')
 },{team,chart:from(portrait+'/front')})
 writeFileSync(output+'/lineup.png',Buffer.from(data.split(',')[1],'base64'))
 console.log('Verified six role comparison',output)
}finally{await browser.close()}
