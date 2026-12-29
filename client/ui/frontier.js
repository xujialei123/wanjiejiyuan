import {waypoint} from '/config/errands.js'
import {bearing} from '/config/atlas.js'
import {inventory} from './armory.js'
import {hunts} from '/config/hunt.js'
import {warning,retreat} from './prompt.js'
import {wildTitle,risk} from '/config/wild.js'
import {atlas,terrain,cell,interact,eventTime,distance,safe} from '/config/atlas.js'
const panel=document.createElement('div')
panel.id='outpost';panel.hidden=true;document.body.append(panel)
panel.innerHTML='<div><b></b><small></small><i></i></div><button id="pk"></button><button id="claimLoot">拾取</button><button id="retreat"></button>'
const [title,label,bar,mode,claim,home]=panel.querySelectorAll('b,small,i,button')
const bridge=document.createElement('button'),chart=document.createElement('canvas'),route=panel.firstChild
bridge.textContent='穿越';bridge.id='cross';panel.insertBefore(bridge,claim)
const mini=document.createElement('canvas')
mini.width=156;mini.height=132;mini.className='radar';mini.onclick=()=>route.click();panel.append(mini)
chart.width=720;chart.height=428;chart.hidden=true;panel.append(chart)
route.setAttribute('role','button');route.tabIndex=0;route.title='野外地图'
route.onclick=chart.onclick=()=>{chart.hidden=!chart.hidden}
route.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')route.click()}
function drawMap(g,p,big=false){
 const c=(big?chart:mini).getContext('2d'),{rows,sites}=terrain(p),a=atlas[p.zone]
 const w=rows[0].length,h=rows.length,unit=Math.min((big?400:150)/w,(big?346:125)/h)
 const x=(big?222:78)-w*unit/2,y=(big?216:66)-h*unit/2
 c.fillStyle='#06132af8';c.fillRect(0,0,c.canvas.width,c.canvas.height)
 c.save();c.translate(x,y)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=rows[j][i]
  c.fillStyle=k==='#'?'#0c182b':k==='S'?'#238d81':'#395665'
  c.fillRect(i*unit,j*unit,unit-.55,unit-.55)
 }
 const dot=(x,z,color,r,letter)=>{
  const xx=unit*x/cell,yy=unit*z/cell
  c.fillStyle=color;c.strokeStyle='#071425';c.lineWidth=1.5;c.beginPath();c.arc(xx,yy,r,0,Math.PI*2);c.fill();c.stroke()
  if(letter&&big){c.fillStyle='#081326';c.font='bold 15px sans-serif';c.textAlign='center';c.fillText(letter,xx,yy+6)}
 }
 for(const q of sites){
  const k=q.key
  if(k==='H'&&!g.seal&&distance(p,q)>750)continue
  if(k==='C'&&g.opened.includes(q.x+q.z*10000))continue
  const color={G:'#c2aaff',X:'#c2aaff',B:g.bossHp?'#ff8088':'#8592a7',S:'#78ffcf',H:'#91dbff',C:'#ffe497',T:'#74dcff',m:'#97adaa'}[k]
  if(color)dot(q.x,q.z,color,k==='m'?big?4:1.75:big?13:4.3,({G:'门',X:'回',B:'王',S:'安',H:'秘',C:'箱',T:'潮'})[k])
 }
 for(const [x,z] of g.elites)dot(x,z,'#ffb450',big?13:3.6,'精')
 const mark=waypoint(inventory()?.journal,p)
 if(mark)dot(mark.x,mark.z,'#ffdc75',big?13:5.7,'信')
 dot(p.x,p.z,'#fff',big?7:4.4)
 c.restore()
 if(!big)return
 c.textAlign='left'
 const line=(str,y,color='#deeafa',n=20)=>{c.fillStyle=color;c.font='bold '+n+'px "Microsoft YaHei"';c.fillText(str,450,y,250)}
 line(p.pocket===1?a.hidden:p.pocket?'星潮试场':a.name,55,'#ffdc95',30)
 line('北 ↑　白点是你',95)
 line(p.pocket===1?'稀有　'+hunts[p.zone].name:'灰点　普通群落',131)
 line(p.pocket===1?'秘藏　'+hunts[p.zone].prize:'王　'+a.boss,171,'#ff9b9d')
 line(p.pocket?'回　'+a.name:'门　'+atlas[p.zone^1].name,209,'#d7bcff')
 const e=eventTime(g.tick)
 line('星潮 '+(e.open?'剩余 ':'等待 ')+e.left+' 秒',250,'#76e3ff')
 line(mark?'信　'+mark.object+' '+bearing(p,mark):p.pocket===1?'警戒　'+hunts[p.zone].attack[0]:'线索　寻找裂纹晶石',294)
 line('历练 '+p.rank+' 阶　增伤 '+p.rank*.5+'%',334,'#9bffda')
 line('轻触地图收起',386,'#d2c5a1',17)
}
const set=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function fieldUi(s,id,send){
 const g=s?.game
 if(!g?.wild){panel.hidden=true;chart.hidden=true;return}
 const p=s.players.find(q=>q.id===id)
 panel.hidden=false
 const secure=safe(p),q=interact(p),a=atlas[p.zone]
 const ready=g.piles.some(q=>distance(p,q)<=115)
 if(!chart.hidden)drawMap(g,p,true)
 drawMap(g,p)
 const star=waypoint(inventory()?.journal,p),investigate=star&&!star.hidden&&distance(p,star)<=120
 const action=investigate?'调查':{G:'去'+atlas[p.zone^1].name,X:'返回',C:q&&!g.opened.includes(q.x+q.z*10000)?'开宝箱':'',H:g.seal?'进密室':'',T:eventTime(g.tick).open?'进试场':''}[q?.key]
 bridge.hidden=!p.hp||!action||p.transit>0
 if(action)set(bridge,action)
 bridge.onclick=()=>send('fieldAction',{op:investigate?'investigate':'cross'})
 set(title,'◇ '+(p.pocket===1?a.hidden:p.pocket?'星潮试场':a.name)+' · '+(secure?'安全区':p.pocket||distance(p,a.point('S'))>2100?'高危区':'危险区')+'　'+g.online+'人')
 set(label,p.hp?star?'信 · '+star.object+' '+bearing(p,star)+' '+Math.round(distance(p,star)/10)+'m　'+(star.hidden?'击破晶石':'靠近调查'):wildTitle(g,p):'营地复活　'+Math.ceil((300-p.down)/60)+' 秒')
 bar.style.width=Math.max(2,g.bossHp)+'%'
 panel.style.setProperty('--color',secure?'#89ffcc':'#ffb188')
 claim.hidden=!ready||!p.hp
 set(mode,p.pk?'自由攻击':'和平')
 set(home,s.host===id?'回城':'离队')
 mode.classList.toggle('armed',p.pk)
 mode.onclick=async()=>{if(p.pk||await warning())send('fieldAction',{op:'mode'})}
 claim.onclick=()=>send('fieldAction',{op:'pickup'})
 home.onclick=async()=>{if(await retreat(s.host===id))s.host===id?send('fieldAction',{op:'return'}):send('leave')}
}
export const fieldHelp=p=>safe(p)?'营地恢复中　·　点上方区域名查看地图':risk(p)
export const fieldName=g=>atlas[g.zone].boss
