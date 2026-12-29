import {readFileSync,writeFileSync} from 'node:fs'
import {atlas,terrain,cell} from '../config/atlas.js'
import {towns,realms} from '../config/realms.js'
import {stages} from '../config/game.js'
import {regalia} from '../config/wild.js'
import {slots} from '../config/armory.js'
import {breeds,paths} from '../config/expedition.js'
import {style,attacks} from '../config/foes.js'
import {Frontier} from '../server/frontier.js'
const dir=process.env.SHOTS||'logs/maps'
const records=JSON.parse(readFileSync(dir+'/checks.json','utf8'))
const image=(f,label)=>'<figure><img alt="'+label+'" src="data:image/jpeg;base64,'+readFileSync(dir+'/'+f+'.jpg').toString('base64')+'"><figcaption>'+label+'</figcaption></figure>'
const symbol={B:'王',E:'精',m:'兽',C:'箱',T:'潮',G:'门',S:'安',H:'秘',X:'回',R:'稀'}
const tint={B:'#ff9089',E:'#ffc264',m:'#bddbe7',C:'#ffe19b',T:'#78c3fc',G:'#c0a3ff',S:'#78ffcc',H:'#89e8ff',X:'#bdadff',R:'#ff98e1'}
const assets=['蓝旗关楼','瓦顶商铺','锻炉','货箱','阔叶树','枯树','松林','青萤古树','山岩','矿车','蓝晶簇','坑道口','剑士石像','石棺','残柱','赤晶刺']
function grid(rows){
 let out='<svg role="img" aria-label="北朝上，深色区域不可通行" viewBox="0 0 '+(rows[0].length*34+37)+' '+(rows.length*34+36)+'" xmlns="http://www.w3.org/2000/svg"><g font-size="15" font-weight="600" font-family="sans-serif" text-anchor="middle" fill="#b0c1cb">'
 rows.forEach((row,j)=>[...row].forEach((k,i)=>{
  const x=i*34+33,y=j*34+29
  if(!j)out+='<text x="'+(x+16)+'" y="20">'+String.fromCharCode(i+65)+'</text>'
  if(!i)out+='<text x="15" y="'+(y+22)+'">'+(j+1)+'</text>'
  out+='<rect x="'+x+'" y="'+y+'" width="32" height="32" rx="4" fill="'+(k==='#'?'#091722':k==='S'?'#276455':'#2a4452')+'"/>'
  if(symbol[k])out+='<text font-size="17" x="'+(x+16)+'" y="'+(y+22)+'" fill="'+tint[k]+'">'+symbol[k]+'</text>'
 }))
 return out+'</g></svg>'
}
let html=`<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>万界纪元 · 远征图册</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1220px;padding:32px clamp(15px,4vw,48px) 90px;background:#0a1421;color:#d4e4e6;font:16px/1.82 "Microsoft YaHei",sans-serif}h1,h2,h3,b,summary{color:#f3d9a8}h1{font-size:clamp(28px,5vw,50px);margin:10px 0}h2{font-size:33px;line-height:1.3;margin:10px 0;color:var(--ink)}h3{margin:0 0 7px}article{scroll-margin:95px;border-top:1px solid #475261;padding:37px 0}nav{display:flex;position:sticky;top:0;gap:7px;overflow:auto;padding:12px 0;background:#0a1421fa;z-index:2}a{color:#98efda;white-space:nowrap}nav a{border:1px solid #3c5264;text-decoration:none;padding:6px 11px;border-radius:4px}nav a:hover,nav a.active{background:#284654;color:white}header p{max-width:70ch}small,figcaption{color:#9eb3c5}small{letter-spacing:2px}.pair,.layout{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:18px 0}.layout{grid-template-columns:1.04fr 1fr;background:#112130;border:1px solid #22384b;padding:18px;border-radius:8px;align-items:center}figure{margin:0}img{width:100%;display:block;border-radius:6px}figcaption{font-size:14px;padding-top:5px}svg{display:block;width:100%}details{background:#101f2f;padding:12px 16px;margin:9px 0}summary{cursor:pointer}.pass{color:#7ee2c0}.label{color:var(--ink);font-weight:bold}p{margin:7px 0 13px}.mini{display:flex;gap:20px}.mini figure{max-width:190px}
@media(max-width:835px){.pair,.layout{grid-template-columns:1fr}body{font-size:15px}.layout{padding:10px}}@media print{nav{position:static}article{break-before:page}body{print-color-adjust:exact}}
</style><header><small>万界纪元　 /　 ALPHA 0.9.2</small><h1>四城八境 · 远征图册</h1>
<p>从营地自由出发，沿界门深入另一片公共区域。路线图来自游戏的碰撞与刷新配置，图中北朝上。每个地块宽高均为 480，地图全幅 6240 × 5280。为便于核查，图册会显示游戏小地图平时隐藏的密室入口。</p>
<p>营地绿圈外默认存在 PvP 风险，普通死亡掉装概率为 20%，红名为 50%。建议先收藏重要装备。每个城镇保留两个独立横版副本，下面的横版画面按各自主线顺序并列展示。</p>
</header><nav>`+atlas.map(a=>'<a href="#z'+a.zone+'">'+a.name+'</a>').join('')+'</nav>'
for(const a of atlas){
 const i=a.zone,area=i>>1,f=new Frontier(area),boss=f.mobs.find(m=>m.zone===i&&m.world!=null)
 const moves=[0,1].map(turn=>attacks[style({...boss,turn},i)].name).join('、')
 const check=records.find(r=>r.zone===i)
 const points=k=>a.sites.filter(q=>q.key===k).map(q=>String.fromCharCode(65+Math.floor(q.x/cell))+(1+Math.floor(q.z/cell))).join('、')
 const names=k=>[...new Set(f.mobs.filter(m=>m.zone===i&&m.pocket===k&&m.breed!=null).map(m=>breeds[m.breed].name))].join('、')
 const materials=[...new Set([8,3,10,...a.props,...[[0,1,2,4],[5,6],[11,10],[12,13],[7,4],[14,12],[8,15],[15,12]][i]])].map(x=>assets[x]).join('、')
 const set=regalia[area]
 html+=`<article id="z${i}" style="--ink:${a.color}"><small>0${i+1}　/　${towns[area].name}　·　${i%2?'深层':'外围'}</small><h2>${a.name}</h2><p>${a.story}</p>
 ${image('wild'+i,'公共野外 · '+a.boss+'　／　'+moves)}
 <div class="layout"><div>${grid(a.rows)}<figcaption>深色为阻挡区。兽为普通群落，精为精英，王为世界首领。</figcaption></div><div>
 <h3>环路与刷新</h3>
 <p><b>营地 ${points('S')}</b>　半径 318，免战回血。<br><b>界门 ${points('G')}</b>　双向通往${atlas[i^1].name}。</p>
 <p><b>普通群落</b>　${points('m')}。每处两只，18 秒重生。<br>${names(0)}。</p>
 <p><b>精英 ${points('E')}</b>　45 秒重生。<br><b>首领 ${points('B')}</b>　${a.boss}，生命 ${boss.max}，150 秒重生。</p>
 <p><b>宝箱 ${points('C')}</b>　90 秒刷新。<br><b>星潮 ${points('T')}</b>　每 300 秒开放 90 秒，双倍历练和星砂。${[3,5,7].includes(i)?'此处有地火机关，预警时跳开。':''}</p>
 <p><b>秘门 ${points('H')}</b>　攻击裂纹晶石两次，在 60 秒内进入${a.hidden}，寻找${names(1)}。稀有怪 120 秒刷新。</p>
 </div></div>
 <p><span class="label">${set.name}</span>　${a.slots.map(n=>slots[n]).join('、')}。普通怪地区装备概率 ${i%2?20:14}%，远郊凶暴怪 ${i%2?26:20}%。同城首次达标讨伐可获${set.artifact}。</p>
 <div class="pair">${image('camp'+i,a.name+' · 安全营地')}${image('side'+i,'横版副本 · '+stages[i].name+' / '+paths[i][0])}</div>
 <details><summary>密室与试场布局 · 资源清单</summary><div class="mini">${[1,2].map(n=>'<figure>'+grid(terrain({zone:i,pocket:n}).rows)+'<figcaption>'+(n===1?a.hidden:'星潮试场')+' · 回为出口</figcaption></figure>').join('')}</div>
 <p>soil.webp　${['草土','苔砖','矿岩','虚蚀焦土'][a.soil]}。overland.webp　${materials}。横版副本使用 ${['bridge','harbor'][i]||realms[(i-2)>>1]}.webp。</p>
 <p>演员使用运行时骨骼、服装曲面与 faces、angles、couture、crests 图集。装备使用 items 图集。光照、尘粒、火把、传送阵、技能和预警由代码绘制。</p></details>
 <details open><summary class="pass">可玩性回归通过 · ${a.name}</summary><p>从营地四向起步，连通 ${check.cells} 格，验证相邻通路 ${check.edges} 条与 ${check.walls} 处阻挡边。营地到首领最短 ${check.steps} 格。四个自动角色沿路行走、出招，在第 ${check.ticks} 个模拟帧击杀首领，核对首次战利品。</p><p>另用定点场景检查界门冷却与往返、密室破封、重复开箱、试场关闭返程、纵向命中、跨层隔离、普通怪与精英和首领的掉落及刷新。${[3,5,7].includes(i)?'额外验证地火伤害与跳跃躲避。':''}</p></details></article>`
}
html+='<footer>截图来自本地游戏渲染器与服务器场景快照，使用固定机位与测试角色。四人测试从各图营地开始，使用战斗输入，结果不代表玩家平均通关时间。<br>验证脚本　tests/overland.test.js、tests/atlas.js、tests/frontier.js</footer><script>function mark(){document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("active",a.hash===location.hash))}addEventListener("hashchange",mark);mark()</script></html>'
writeFileSync('../万界纪元-四城八境图册.html',html)
