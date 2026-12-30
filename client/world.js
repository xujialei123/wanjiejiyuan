import {beacons} from './animation/beacon.js'
import {waypoint} from '/config/errands.js'
import {inventory} from './ui/armory.js'
import {landscape,weather} from './animation/landscape.js'
import {attacks} from '/config/foes.js'
import {nameplate,headroom,arrange} from './ui/nameplates.js'
import {contents,roomNotice} from './animation/rooms.js'
import {frameBudget} from './animation/budget.js'
import {art,actor,planCostumes,remains} from './animation/actors.js'
import {text,bar,hud} from './ui/hud.js'
import {familiar} from './animation/familiars.js'
import {glow,star} from './animation/astral.js'
import {paintFx,tremor,setupFx} from './vfx.js'
import {realms} from '/config/realms.js'
import {rules,stages} from '/config/game.js'
const c=document.querySelector('#field').getContext('2d',{alpha:false})
const touch=matchMedia('(pointer:coarse)')
const portrait=matchMedia('(orientation:portrait)')
let ground=0,region=null,camera=0,last=0,focus=null,quality=0,frame=0
const evaluateBudget=frameBudget()
// Keep the logical viewport, HUD and combat independent of canvas size.
function adapt(elapsed,party){
 const next=evaluateBudget(elapsed,party&&touch.matches&&(!last||elapsed>250))
 const scale=[1,.8,.65][next]
 if(next!==quality){
  quality=next
  c.canvas.width=1280*scale;c.canvas.height=720*scale
 }
 // OS backgrounding can restore an identity transform on the same canvas.
 c.setTransform(scale,0,0,scale,0,0)
}
function floor(){
 const grad=c.createLinearGradient(0,350,0,622)
 grad.addColorStop(0,'#b1cefb2e');grad.addColorStop(.24,'#52699824');grad.addColorStop(1,'#0c1a4291')
 if(art.bridge.naturalWidth)c.drawImage(art.bridge,0,350,rules.width,274)
 c.fillStyle=grad;c.fillRect(0,350,rules.width,274)
 c.fillStyle='#16253d';c.fillRect(0,624,rules.width,96)
 c.fillStyle='#a1896b';c.fillRect(0,630,rules.width,2)
}
let seals
function mailBeacon(p,time){
 const mark=waypoint(inventory()?.journal,p)
 if(!mark||mark.hidden||Math.abs(p.x-mark.x)>1100||Math.abs(p.z-mark.z)>780)return
 if(!seals){seals=new Image();seals.src='client/media/heraldry.webp?v=130'}
 c.save();c.translate(mark.x,480+mark.z)
 const phase=time*.002
 c.fillStyle='#ffce691a';c.lineWidth=3;c.strokeStyle='#ffdd87'
 c.beginPath();c.ellipse(0,0,70,34,0,0,7);c.fill();c.stroke()
 c.beginPath();c.setLineDash([12,10]);c.lineDashOffset=phase*9;c.ellipse(0,0,82,40,0,0,7);c.stroke()
 c.setLineDash([])
 for(let k=0;k<5;k++)star(c,Math.cos(phase+k*5)*45,-20-(time*.055+k*18)%90,5,'gold',phase)
 c.translate(0,-62+Math.sin(phase*1.6)*7)
 if(seals.naturalWidth){
  c.save();c.beginPath();c.arc(0,0,36,0,7);c.clip()
  c.drawImage(seals,160*(p.zone>>1)+2,322,156,156,-37,-37,74,74)
  c.restore()
 }
 text(c,mark.object,0,-55,23,'#ffe7a7')
 c.restore()
}
export function render(s,id,time){
 const p=s.players.find(q=>q.id===id),g=s.game
 const target=g.wild?p.x-820:Math.max(g.start||0,Math.min((g.width||rules.width)-1280,p.x-593))
 const elapsed=time-last
 adapt(elapsed,!g.wild&&s.players.length>=3)
 camera=elapsed>250||Math.abs(camera-target)>1500||g.room&&g.tick-g.since<10?target:camera+(target-camera)*(1-.87**(elapsed*.06));last=time
 const name=g.wild?g.zone*3+g.pocket:null
 if(g.wild){
  const z=p.z-525,cut=region!==name||Math.abs(ground-z)>560||elapsed>250
  if(cut)camera=target
  ground=cut?z:ground+(z-ground)*(1-.87**(elapsed*.06))
 }
 region=name
 if(portrait.matches&&document.body.classList.contains('touch')){
  const center=g.wild?640:Math.min(908,Math.max(372,p.x-camera+p.face*120))
  if(focus!==Math.round(center)){
   focus=Math.round(center)
   c.canvas.style.setProperty('--focus',focus/1280*100+'%')
  }
 }
 c.fillStyle='#112447';c.fillRect(0,0,1280,720)
 if(!g.wild&&art.vista.naturalWidth)c.drawImage(art.vista,-camera*.14,-90,1360,765)
 if(g.mobs.some(m=>m.phase===2)){c.fillStyle='#ba184d45';c.fillRect(0,0,1280,720)}
 c.save()
 if(g.wild){c.scale(.78,.78);c.translate(0,-480-Math.round(ground))}
 c.translate(-Math.round(camera)+tremor(time),tremor(time,true))
 const image=art[realms[g.theme>>1]]
 let decor=[]
 if(g.wild){decor=landscape(c,g,p,camera,ground,time,quality>0,art);mailBeacon(p,time)}
 else if(g.secret&&art.sanctum.naturalWidth)c.drawImage(art.sanctum,-12,-127,rules.width+24,794)
 else if(g.map>=2&&image?.naturalWidth){
  const half=image.naturalHeight/2
  c.drawImage(image,0,g.theme%2*half+6,image.naturalWidth,half-12,-12,-180,rules.width+24,845)
  c.fillStyle='#06102c22';c.fillRect(0,-10,rules.width,665)
  if(g.map===8){c.fillStyle='#19234460';c.fillRect(0,-10,rules.width,665)}
  if(!quality)for(let i=0;i<14;i++){
   const h=(time*.035+i*132)%374
   c.fillStyle=stages[g.map].color;c.fillRect(i*101+camera+Math.sin(h*.025)*32,455-h,4,3)
  }
 }else if(g.map===1&&art.harbor.naturalWidth){
  c.drawImage(art.harbor,0,630,1254,624,-12,-90,rules.width+24,785)
  for(let i=0;i<22;i++){
   const h=(time*.058+i*159)%347
   c.fillStyle=i%2?'#ffb261':'#ff793d';c.fillRect(61*i+camera+Math.sin(h*.024)*19,410-h,2,4)
  }
 }else floor()
 if(g.room&&!g.secret&&g.wave){
  c.fillStyle=g.wave===2?'#43092844':'#06244844'
  c.fillRect(-10,-10,rules.width+20,730)
 }
 if(!g.wild)contents(c,g,time,camera)
 setupFx(c,s.players,p,camera,quality>0,time)
 for(const a of g.hazards||[]){
  if(a.total){
   const stage=stages[g.map],k=1-a.ttl/a.total,x=a.x-a.rx,y=a.z+480-a.rz
   c.fillStyle='#53032d93';c.fillRect(x,y,2*a.rx,2*a.rz)
   c.strokeStyle=stage.color;c.lineWidth=3;c.strokeRect(x,y,2*a.rx,2*a.rz)
   c.fillStyle=stage.color+'88';c.fillRect(x,y+2*a.rz*(1-k),2*a.rx,2*a.rz*k)
   text(c,stage.hazard+' '+(a.ttl/60).toFixed(1),Math.max(camera+100,Math.min(camera+1180,a.x)),y+a.rz,20,'#fff')
   continue
  }
  c.fillStyle='#fe271079';c.fillRect(0,442+a.z,rules.width,76)
  c.fillStyle='#ffc45d';c.fillRect(0,442+a.z,rules.width,3);c.fillRect(0,516+a.z,rules.width,3)
  text(c,'熔岩喷发  ·  换线或跳起    '+(a.ttl/60).toFixed(1),camera+640,486+a.z,24,'#fff6bb')
 }
 for(const u of g.units||[])familiar(c,u,time,quality>0||u.owner!==id)
 for(const m of g.mobs){
  const w=m.warn
  if(!w||!m.hp)continue
  const x=w.x-w.rx,y=480+w.z-w.rz
  const fraction=1-w.t/w.total
  if(g.wild){
   c.save();c.translate(w.x,480+w.z);c.rotate(Math.atan2(w.az,w.ax))
   c.lineWidth=3;c.strokeStyle='#ffb295';c.fillStyle='#be003689'
   c.fillRect(-w.rx,-w.rz,w.rx*2,w.rz*2);c.strokeRect(-w.rx,-w.rz,w.rx*2,w.rz*2)
   c.fillStyle=w.t<8?'#ff6439cd':'#ff585c8f';c.fillRect(-w.rx,-w.rz,w.rx*2*fraction,w.rz*2)
   if(attacks[w.id].aim==='line'){
    c.beginPath();c.strokeStyle='#ffdfb6';c.lineWidth=2
    for(let i=0;i<3;i++){
     const x=w.rx*((fraction*2+i*2/3)%2-1)
     c.moveTo(x-12,-11);c.lineTo(x,0);c.lineTo(x-12,11)
    }
    c.stroke()
   }else{
    c.strokeStyle='#fff1d2';c.beginPath();c.ellipse(0,0,w.rx*(1-fraction),w.rz*(1-fraction),0,0,Math.PI*2);c.stroke()
   }
   c.restore()
   if(m.warden==null)text(c,attacks[w.id].name,w.x,480+w.z-w.rz-12,20,'#ffeaba')
   continue
  }
  if(attacks[w.id]){
   const skill=attacks[w.id]
   text(c,skill.name,Math.max(camera+60,Math.min(camera+1220,w.x)),y-10,17,'#ffecb3')
   c.save();c.translate(w.x,480+w.z);c.scale(1,w.rz/w.rx)
   c.strokeStyle='#ffcb9c';c.lineWidth=2;c.beginPath();c.arc(0,0,w.rx*(1-.95*fraction),0,Math.PI*2);c.stroke();c.restore()
  }
  c.fillStyle=w.t<=6?'#ff3e42b5':'#e1103d61';c.fillRect(x,y,2*w.rx,2*w.rz)
  c.fillStyle='#ff33485d';c.fillRect(x,y+2*w.rz*(1-fraction),2*w.rx,2*w.rz*fraction)
  c.strokeStyle='#ffaca2';c.strokeRect(x,y,2*w.rx,2*w.rz)
  c.fillStyle='#ff6444';c.fillRect(x,y+2*w.rz-6,2*w.rx*(1-w.t/w.total),6)
 }
 if(g.runes?.length)beacons(c,g.runes,quality>0)
 const visible=a=>a.x-camera>=-310&&a.x-camera<=(g.wild?1910:1590)&&(!g.wild||a.z-ground>=-100&&a.z-ground<=1280)
 const plan=planCostumes(s.players,id,time,quality,++frame,visible,elapsed)
 const labels=[],blocked=[]
 // Only mobs well inside the snapshot range count as defeated when they vanish.
 remains(c,g,time,a=>visible(a)&&(!g.wild||Math.abs(a.x-p.x)<1380&&Math.abs(a.z-p.z)<900),quality>0)
 // Two bodies trading blows on the same depth lane never dissolve into
 // each other. Give the controlled character priority across one footprint.
 const actorDepth=a=>a.z+(a.id===id&&a.job?39:0)
 for(const a of [...s.players,...g.mobs,...decor].sort((a,b)=>actorDepth(a)-actorDepth(b))){
  if(a.paint){a.paint();continue}
  if(!a.job&&!a.hp||!visible(a))continue
  const x=a.x,y=480+a.z,mine=a.id===id
  c.save();c.translate(x,y)
  c.fillStyle='#06102688';c.beginPath();c.ellipse(0,0,a.kind==='gate'?98:54,13,0,0,7);c.fill()
  if(mine){c.strokeStyle='#62fff4';c.stroke()}
  if(mine&&g.wild){
   c.save();c.rotate(Math.atan2(a.az,a.ax));c.fillStyle='#e2fff9'
   c.beginPath();c.moveTo(52,-8);c.lineTo(72,0);c.lineTo(52,8);c.lineTo(57,0);c.fill();c.restore()
  }
  c.translate(0,-a.h)
  if(a.flash>3&&quality<2)c.filter='brightness(1.82)'
  if(a.ward||a.block||a.fusion){
   c.strokeStyle=a.fusion?'#69ffcf':'#fce397';c.lineWidth=2;c.beginPath();c.ellipse(0,-82,71,98,0,0,7);c.stroke()
   glow(c,0,-94,86,137,a.fusion?'jade':'gold',.43)
  }
  if(mine&&quality>0)a.light=true
  const rig=actor(c,a,time,g.tick,!mine&&(quality>0||s.players.length>=3),plan,mine,!g.wild)
  if(a.job&&rig)blocked.push(headroom(a,rig,mine))
  if(a.seals?.[id])text(c,'◆'.repeat(a.seals[id]),0,-115,15,'#ff99bb')
  const counter=mine&&(a.reversal>42||a.riposte>35)
  if(!counter&&a.kind!=='gate'&&(!p.cast?.ultimate||a.job&&!mine))labels.push(nameplate(a,mine))
  c.restore()
 }
 const notice=g.room&&(g.open||g.tick-g.since<=176)
 const ceiling=g.wild?ground+570:notice?(touch.matches?254:200):112
 for(const {a,mine,x,y,spell,title} of arrange(labels,blocked,camera,camera+(g.wild?1640:1280),ceiling)){
  if(spell){
   c.fillStyle='#280e20e5';c.fillRect(x-60,y-42,120,26)
   bar(c,x-60,y-18,120,3,1-a.warn.t/a.warn.total,'#ffb363')
   text(c,spell.name,x,y-29,18,'#ffdd9b')
  }
  if(a.job)text(c,title,x,y,15,a.red?'#ff697d':mine?'#9dfff6':'white')
  else{
   text(c,title,x,y,15,'#fff')
   bar(c,x-44,y+8,88,6,a.hp/a.max,'#ff746d')
  }
 }
 for(const b of g.bolts){
  c.save();c.fillStyle='#ffdaff'
  c.translate(b.x,410+b.z-b.h);if(g.wild)c.rotate(Math.atan2(b.az,b.ax));else c.scale(b.face,1)
  glow(c,-28,0,85,23,'mage');star(c,3,0,23,'mage',time*.01)
  c.beginPath();c.moveTo(-44,0);c.lineTo(0,-9);c.lineTo(17,0);c.lineTo(0,9);c.fill()
  c.fillStyle='#be6aff';c.beginPath();c.moveTo(-26,0);c.lineTo(0,-6);c.lineTo(9,0);c.lineTo(0,6);c.fill();c.restore()
 }
 const field={left:camera+15,right:camera+(g.wild?1625:1265),blocks:blocked,
  top:g.wild?ground+603:119,bottom:g.wild?ground+1205:567}
 paintFx(c,time,quality>0,camera,p,field);c.restore()
 if(g.wild){weather(c,p,time,quality>0);hud(c,s,p);return}
 const off=g.mobs.find(m=>m.hp>0&&(m.x-camera>1270||m.x-camera<10))
 if(off)text(c,off.x<camera+10?'◀ 敌人':'敌人 ▶',off.x<camera+10?58:1222,335,19,'#ffdfa5')
 hud(c,s,p)
 roomNotice(c,g,p)
}
