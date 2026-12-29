// Standalone cast review. All geometry, poses and speech curves come from the game.
import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.SHOTS||'logs/cast'),movie=resolve(process.env.MOVIE||out+'/cast.mp4')
const quick=process.argv.includes('--proof')
const roster=JSON.parse(readFileSync('docs/voice-manifest.json','utf8')).slice(0,7).map(({id,seconds},i)=>({
 id,seconds,frames:Math.ceil((seconds+(i?1.56:.71))*25)
}))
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
 await p.exposeFunction('frame',(n,data)=>writeFileSync(out+'/'+n+'.jpg',Buffer.from(data.split(',')[1],'base64')))
 await p.evaluate(async ({roster,quick})=>{
  const {drawModel}=await import('/client/animation/models.js'),{animate}=await import('/client/animation/rig.js')
  const {wardrobe,loadArt}=await import('/client/animation/actors.js')
  const {jobs,skills,branches,routes}=await import('/config/game.js')
  const {cast}=await import('/config/cast.js')
  const {performancePose}=await import('/client/animation/balance.js')
  const {expression}=await import('/client/audio/dialogue.js')
  const {star,glow,seal,clamp}=await import('/client/animation/astral.js')
  const {airship}=await import('/client/animation/street.js')
  const bg=loadArt('vista')
  await Promise.all([bg.decode(),wardrobe])
  const cv=document.createElement('canvas');cv.width=1280;cv.height=720
  const c=cv.getContext('2d',{willReadFrequently:true})
  const veil=c.createLinearGradient(0,0,1240,270)
  veil.addColorStop(0,'#060d23f8');veil.addColorStop(.38,'#0c1530e8');veil.addColorStop(.67,'#1015324a');veil.addColorStop(1,'#11193727')
  const shade=c.createLinearGradient(0,0,0,720)
  shade.addColorStop(0,'#01072088');shade.addColorStop(.45,'#10173315');shade.addColorStop(.75,'#0a1a33ad');shade.addColorStop(1,'#050d23f0')
  const {cos,PI,sin}=Math
  function text(s,x,y,font,ink,align='left'){
   c.font=font;c.fillStyle=ink;c.textAlign=align;c.fillText(s,x,y)
  }
  let n=0
  for(const [i,{id,seconds,frames}] of roster.entries()){
   const info=jobs[id],key=['gold','blade','mage','jade','fire','blood','gold'][i],ink=info?.color||'#ffe49d'
   const cache={},me={job:id,preview:true,hp:1,h:0,inTown:true,face:1,combo:1}
   const action=info?.skills[0]
   for(let j=0;j<frames;j++,n++){
    const t=j/25,u=t-.32,f=clamp(u/seconds),pos=j/frames,dt=n/25
    const a=clamp(Math.min(j,frames-1-j)/6),test=quick&&[21,Math.round(frames*.5),Math.round((seconds+.67)*25)].includes(j)
    const attack=(u-seconds-.16)*46
    let r
    if(i){
     me.cast=attack>=0&&attack<skills[action].end?{id:action,t:attack}:null
     me.feeling=u>=0&&u<seconds?expression(id,u,id==='mage'||id==='tech'?.78:-.22):null
     me.salute=(me.salute||0)+(performancePose(id,f)-(me.salute||0))*(1-Math.exp(-40/65))
     r=animate(me,60*(t+2),cache)
     r.yaw=.92+.032*sin(t*1.8)+.032*(me.feeling?.accent||0)+.17*me.salute+.14*cos(pos*PI*2)
    }
    if(quick&&!test)continue
    c.save()
    c.fillStyle='#050b1b';c.fillRect(0,0,1280,720)
    c.drawImage(bg,-61*pos,-12,1344,756)
    c.fillStyle=veil;c.fillRect(0,0,1280,720);c.fillStyle=shade;c.fillRect(0,0,1280,720)
    for(let k=0;k<64;k++){
     const x=(k*169+dt*(6+k%6))%1300,y=(k*117+2200-dt*(7+3*(k%5)))%720
     c.globalAlpha=.32+.22*sin(k+3*dt)
     star(c,x,y,2+(k%6),k%2?key:'gold',dt*.3+k)
    }
    c.globalAlpha=1
    if(i){
     const x=912-24*pos
     glow(c,x,342,360,360,key,.32)
     c.save();c.globalAlpha=.28
     seal(c,x,331,293,key,dt*.061);c.restore()
     glow(c,x,606,304,51,key,.46)
     c.fillStyle='#020c20be';c.beginPath();c.ellipse(x,606,189,34,0,0,2*PI);c.fill()
     c.strokeStyle=ink+'ae';c.lineWidth=1.6;c.stroke()
     c.save();c.globalAlpha=.68;seal(c,x,606,216,key,-dt*.28,.176);c.restore()
     const move=clamp((attack+10)/12)*clamp((skills[action].end+16-attack)/18)
     const zoom=2.66-({hammer:.79,slash:.58,spark:.3,shot:.27,fang:.35,sigil:.25}[action]||.3)*(.5-.5*cos(PI*move))
     c.save();c.translate(x+move*27,600);c.scale(-zoom,zoom)
     drawModel(c,r,me,false);c.restore()
     c.save();c.translate(92-18*(1-clamp(t*2))**2,0)
     text('万 界 纪 元     /     探 索 者   0'+i,0,104,'bold 19px "Microsoft YaHei"','#c9d5ea')
     text(info.name,0,265,'bold 79px KaiTi,serif','#fff3d4')
     text(info.style,3,320,'24px "Microsoft YaHei"',ink)
     c.fillStyle=ink+'8f';c.fillRect(3,365,412*clamp(t*2.7),1)
     star(c,3+412*clamp(t*2.7),365,9,key,0)
     text('「'+cast[id].words+'」',-12,441,'bold 28px KaiTi,serif','#fff9ec')
     text('转职方向',3,558,'18px "Microsoft YaHei"','#abc1df')
     text(branches(id).map(k=>routes[k].name).join('     /     '),2,601,'bold 29px KaiTi,serif','#ffdf9a')
     c.restore()
    }else{
     c.save();c.translate(1090-46*t,315+11*sin(t*1.6));c.scale(-1.85,1.85);airship(c,t);c.restore()
     text('星 港     /     六 位 探 索 者',115,215,'22px "Microsoft YaHei"',ink)
     text('万界纪元',103,370,'bold 128px KaiTi,serif','#fff1d2')
     c.fillStyle=ink;c.fillRect(114,419,390*clamp(t*1.25),1.4);star(c,114+390*clamp(t*1.25),419,12,'gold',t*.35)
     if(t>2){c.globalAlpha=clamp((t-2)*2);text('执灯人，该启航了！',113,500,'bold 36px KaiTi,serif','#ffe6ab');c.globalAlpha=1}
    }
    c.fillStyle='#070e21';c.globalAlpha=1-a;c.fillRect(0,0,1280,720);c.restore()
    await window.frame(quick?id+'-'+j:n,cv.toDataURL('image/jpeg',.952))
   }
  }
 },{roster,quick})
}finally{await browser?.close();server.kill()}
if(!quick&&process.env.FFMPEG){
 const clips=roster.flatMap(x=>['-i','client/media/'+x.id+'.mp3'])
 const chain=roster.map(({frames},i)=>'['+(i+1)+':a]adelay=320,apad=whole_dur='+frames/25+'[s'+i+'];').join('')+roster.map((_,i)=>'[s'+i+']').join('')+'concat=n='+roster.length+':v=0:a=1[a]'
 execFileSync(process.env.FFMPEG,['-nostdin','-v','error','-y','-framerate','25','-i',out+'/%d.jpg',...clips,'-filter_complex',chain,'-map','0:v','-map','[a]','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',movie])
 console.log('Rendered',roster.reduce((s,x)=>s+x.frames,0)/25,'seconds')
}
