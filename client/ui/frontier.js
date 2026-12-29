import {landmark,safe,span,north,end,crossing,ridge,wildTitle,risk,wilds} from '/config/wild.js'
const panel=document.createElement('div')
panel.id='outpost';panel.hidden=true;document.body.append(panel)
panel.innerHTML='<div><b></b><small></small><i></i></div><button id="pk"></button><button id="claimLoot">拾取</button><button id="retreat"></button>'
const [title,label,bar,mode,claim,home]=panel.querySelectorAll('b,small,i,button')
const bridge=document.createElement('button'),chart=document.createElement('canvas'),route=panel.firstChild
bridge.textContent='穿越';bridge.id='cross';panel.insertBefore(bridge,claim)
chart.width=680;chart.height=222;chart.hidden=true;panel.append(chart)
route.setAttribute('role','button');route.tabIndex=0;route.title='野外地图'
route.onclick=chart.onclick=()=>{chart.hidden=!chart.hidden}
route.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')route.click()}
function drawMap(g,p){
 const c=chart.getContext('2d')
 const coords=x=>x>=north?[132+(x-north)*301/(end-north),65]:[35+x/span*610,145]
 c.fillStyle='#06132af8';c.fillRect(0,0,680,222)
 c.font='bold 22px "Microsoft YaHei"';c.textAlign='center';c.fillStyle='#ffdc95'
 c.fillText(wilds[g.area].name+'　·　'+ridge[g.area],340,33)
 c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#7687bc'
 c.beginPath();c.moveTo(35,145);c.lineTo(645,145);c.moveTo(158,145);c.lineTo(158,65);c.lineTo(405,65);c.lineTo(489,145);c.stroke()
 const dot=(x,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(...coords(x),r,0,Math.PI*2);c.fill()}
 for(const x of [320,4200])dot(x,13,'#68f3be')
 for(const x of g.elites)dot(x,8,'#ffc554')
 for(const x of [1740,6430,11180,14520])dot(x,10,'#c29bff')
 dot(7900,16,g.bossHp?'#ff647c':'#838290')
 dot(p.x,12,'#12253a');dot(p.x,8,'#fff')
 c.fillStyle='#f0f3ff';c.font='19px sans-serif'
 c.fillText('前哨',59,121);c.fillText('守望营地',331,121);c.fillText('世界首领',590,121)
 c.fillStyle='#ffdba2';c.fillText('白点 自己　　紫点 界碑　　金点 精英　　绿点 营地',340,199)
}
const set=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function fieldUi(s,id,send){
 const g=s?.game
 if(!g?.wild){panel.hidden=true;chart.hidden=true;return}
 const p=s.players.find(q=>q.id===id)
 panel.hidden=false
 const secure=safe(p.x)
 const ready=g.piles.some(q=>Math.abs(p.x-q.x)<=112&&Math.abs(p.z-q.z)<85)
 if(!chart.hidden)drawMap(g,p)
 bridge.hidden=!p.hp||!crossing(p.x)||p.transit>0
 bridge.onclick=()=>send('fieldAction',{op:'cross'})
 set(title,'◇ '+landmark(g.area,p.x)+' · '+(secure?'安全区':'危险区')+'　'+g.online+'人')
 set(label,p.hp?wildTitle(g,p):'营地复活　'+Math.ceil((300-p.down)/60)+' 秒')
 bar.style.width=Math.max(2,(p.x>=north?(p.x-north)/(end-north):p.x/span)*100)+'%'
 panel.style.setProperty('--color',secure?'#89ffcc':'#ffb188')
 claim.hidden=!ready||!p.hp
 set(mode,p.pk?'自由攻击':'和平')
 set(home,s.host===id?'回城':'离队')
 mode.classList.toggle('armed',p.pk)
 mode.onclick=()=>{if(p.pk||confirm('开启自由攻击？离开营地后可攻击其他队伍。攻击白名将红名 180 秒，死亡爆装概率升至 50%。'))send('fieldAction',{op:'mode'})}
 claim.onclick=()=>send('fieldAction',{op:'pickup'})
 home.onclick=()=>{if(confirm(s.host===id?'带队回城？已获得的战利品会保留。':'离开队伍并退出野外？'))s.host===id?send('fieldAction',{op:'return'}):send('leave')}
}
export const fieldHelp=p=>safe(p.x)?'营地恢复中　·　点上方区域名查看地图':risk(p)
export const fieldName=g=>wilds[g.area].boss
