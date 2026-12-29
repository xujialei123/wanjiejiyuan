// Simulation, minimap and world use the same coordinates. A pocket is its own instance.
export const cell=480, radius=318
const grids=[
 ["..H.m.##...G.",".m.##....B...","..#...E....#.",".m#m.###..m..","C...#...#...#",".#.m..S..m.#.",".#..#...##...","..E...m....E.","...##...#m..#",".m...T..#..m.","..##...C....."],
 ["G..#..H...##.","...#...#..m..",".m...E.#....C",".##.##...##m.","...m....m.#..","T.##..S.....E","....#...##...","m#.E..#...m..",".#...m#.#..##","...B....#.m..","m....##m..C.."],
 ["C...##....H..","..m....m.##.E",".#.###...m#..",".#..m.#E...m#","..m.#...#.#..","....#.S...m.G","#.#....##.#..","..E.#.m....m#","##..#....##..","..m...#..B...","T...C.#.....m"],
 ["...#..G..#...",".B..m#.#m..m.","...#..m..#...","##.##...##.##","..E..#.#..E..","H..m..S..m..C",".m#.#...#.#..",".##.m.T.m.##.","....#.#.#....",".m..#.E.#..m.","..C...#......"],
 ["....#..T..m..",".m..#..##...#","..#m..m.m.E..","#...##..#...H","..E.....###..",".C..#.S..m..G",".##.#...#..#.","..m....E..m#.","...#.m...#...",".B.#..##...m.",".....C.m##..."],
 ["H..m...#m.C..",".#...E...#...","m..#..#..#.B.",".#.m..#E.....",".#..#...#..#.","G..m..S...m..",".##......#..#","...E#...##...",".C..#.m....m.","..#.m..#.#...","T.m.##..m..##"],
 ["...H.#...m...",".m#..#.##..B.","..#m...E#....","C..##.m...###","##..#...#..G.","..E...S..m.#.",".#.##...#....",".#...#m.###.E","..m..#...m#..","#..#m..##..m.","T..#.C..m.#.."],
 ["..G..##m.H...",".#.m....##.m.",".#...##.m....","..E#..m.#.E#.","#..##...#...C","..m...S..m##.",".##.#...#..m.","..E...#..#...",".#..m.#....#.","..##...m.B...","C.m..T.#....."]
]
const concepts=[
 ['星河边境','负星巨兽 · 昼鲸',11,[0,1,2,16],[0,2,6,8],0,'#ffdb85',[4,6,8,4,5],'古关外的商队沿溪扎营，野猪与盘踞草滩的弓匪截断运粮道。','沉锚地窟'],
 ['迷雾山谷','毒巢猎王 · 断牙',2,[4,2,1,0],[1,3,4,5,7,9],0,'#9ccbd4',[5,8,6,5,4],'白雾吞没废弃烽台，沿枯树与碎岩绕向西南，追踪毒巢的猎王。','蜕壳巢'],
 ['锈铁矿区','巡矿巨像 · 铸日',3,[3,5,4,13],[0,1,4,5],2,'#ffaf61',[8,9,10,8,11],'失控矿灯仍在地下巡查，旧轨穿过蓝晶矿脉，东井可下到帝国陵区。','蓝髓暗井'],
 ['遗忘石墓','石棺执政 · 缄誓',1,[16,14,10,5],[2,3,6,7,8,9],1,'#c7ab8a',[12,13,14,13,8],'石棺环列在祭祀长廊。北门回矿井，南边的铜盘每隔数息引爆地火。','无字王冢'],
 ['古树秘境','荒庭圣兽 · 春烬',4,[6,7,9,8],[0,2,3,7],0,'#73f8c7',[7,4,6,7,8],'树根吞没年轮神龛，穿过翡翠色水洼与菇群能抵达失落文明的后庭。','根下灵泉'],
 ['回声遗庭','遗庭司辰 · 月轮',5,[8,5,11,16],[1,4,5,6,8,9],1,'#92d6ef',[14,12,4,14,8],'倒塌白柱间，司辰者的旧法器仍在鸣响。东北角的祭台沉睡着月轮。','星盘内殿'],
 ['裂界峡谷','裂隙领主 · 噬光',6,[13,12,16,15],[0,3,5,9],2,'#dcacfa',[8,5,10,8,15],'黑岩峭壁间留着前线哨岗，穿过碎裂山道向东抵达最后一重界门。','裂隙哨塔'],
 ['虚蚀深渊','无冕皇帝 · 永夜',7,[17,15,14,12],[1,2,4,6,7,8],3,'#ff7f72',[15,12,8,15,5],'王座随黑日沉入地壳，燃烧的地脉与禁军拱卫最后的皇帝。','烬冠王库']
]
function points(rows){
 return rows.flatMap((row,j)=>[...row].flatMap((key,i)=>'.#'.includes(key)?[]:[{key,x:cell*(i+.5),z:cell*(j+.5)}]))
}
const pockets=[null,['..C.','.R..','..X.'],['.Em.','m..E','..X.']]
export const atlas=concepts.map(([name,boss,crown,pool,slots,soil,color,props,story,hidden],zone)=>{
 const rows=grids[zone],sites=points(rows)
 return {name,boss,crown,pool,slots,soil,color,props,story,hidden,zone,rows,sites,point:key=>sites.find(q=>q.key===key)}
})
const rooms=pockets.map(rows=>rows&&({rows,sites:points(rows)}))
export const terrain=p=>rooms[p.pocket]||atlas[p.zone]
export const camp=p=>atlas[p.zone].point('S')
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const same=(a,b)=>a.zone===b.zone&&a.pocket===b.pocket
export const safe=p=>!p.pocket&&distance(p,camp(p))<=radius
export const heading=(x,z)=>Math.round((Math.atan2(z,x)*4/Math.PI+8))%8
export const bearing=(p,q)=>'→↘↓↙←↖↑↗'[heading(q.x-p.x,q.z-p.z)]
export const free=(p,x,z)=>{
 const v=terrain(p).rows[Math.floor(z/cell)]?.[Math.floor(x/cell)]
 return !!v&&v!=='#'
}
export function structures(p){
 if(p.pocket)return []
 const s=camp(p),a=atlas[p.zone]
 return [[-358,-311,0],[358,-311,1],[-358,311,2],[358,311,3]].map(([x,z,k])=>({x:s.x+x,z:s.z+z,id:p.zone===0?[0,1,2,3][k]:a.props[k],width:k===3?143:252}))
}
const blocks=atlas.map(a=>structures(a))
export function fits(p,x,z,r=22){
 if(!p.pocket&&blocks[p.zone].some(q=>Math.abs(q.x-x)<q.width*.38+r&&Math.abs(q.z-z)<54+r))return false
 return free(p,x-r,z-r)&&free(p,x+r,z-r)&&free(p,x-r,z+r)&&free(p,x+r,z+r)
}
export function slide(p,dx,dz){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/16))
 for(let i=0;i<n;i++){
  if(dx&&fits(p,p.x+dx/n,p.z))p.x+=dx/n
  if(dz&&fits(p,p.x,p.z+dz/n))p.z+=dz/n
 }
}
// Exact supercover traversal. A corner between two solids is not a firing lane.
export function clearRay(p,q){
 if(!same(p,q))return false
 if(p.zone==null)return true
 const dx=q.x-p.x,dz=q.z-p.z,ix=Math.sign(dx),iz=Math.sign(dz)
 if(!p.pocket)for(const obj of blocks[p.zone]){
  const hx=obj.width*.38
  if(Math.max(p.x,q.x)<obj.x-hx||Math.min(p.x,q.x)>obj.x+hx||Math.max(p.z,q.z)<obj.z-54||Math.min(p.z,q.z)>obj.z+54)continue
  const a=(obj.x-hx-p.x)/(dx||1e-10),b=(obj.x+hx-p.x)/(dx||1e-10)
  const c=(obj.z-54-p.z)/(dz||1e-10),d=(obj.z+54-p.z)/(dz||1e-10)
  if(Math.max(0,Math.min(a,b),Math.min(c,d))<=Math.min(1,Math.max(a,b),Math.max(c,d)))return false
 }
 let x=Math.floor(p.x/cell),z=Math.floor(p.z/cell)
 const rows=terrain(p).rows,open=(a,b)=>!!rows[b]?.[a]&&rows[b][a]!=='#'
 const sx=cell/Math.abs(dx),sz=cell/Math.abs(dz)
 let tx=ix?((x+(ix>0))*cell-p.x)/dx:Infinity,tz=iz?((z+(iz>0))*cell-p.z)/dz:Infinity
 while(open(x,z)){
  if(Math.min(tx,tz)>1)return true
  if(Math.abs(tx-tz)<1e-8){
   if(!open(x+ix,z)||!open(x,z+iz))return false
   x+=ix;z+=iz;tx+=sx;tz+=sz
  }else if(tx<tz){x+=ix;tx+=sx}else{z+=iz;tz+=sz}
 }
 return false
}
export function eventTime(tick){
 const elapsed=tick%18000
 return {open:elapsed<5400,left:Math.ceil(((elapsed<5400?5400:18000)-elapsed)/60)}
}
export const interact=(p)=>terrain(p).sites.find(q=>'CHGTX'.includes(q.key)&&distance(q,p)<152)
export const trapActive=tick=>tick%240>=166
