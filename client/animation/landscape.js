import {wilds,span,throne,crossings,north,end} from '/config/wild.js'
import {glow,star,seal} from './astral.js'
import {text} from '../ui/hud.js'
import {colors} from '/config/armory.js'
const {sin,cos,PI}=Math
const dyes=[['#57715c','#89ab6a','#676775','#354157'],['#916440','#ffca62','#9d7358','#40344a'],['#194945','#57cfa6','#4b6759','#212539'],['#44253b','#e46361','#534258','#191931']]
const floors=new Map()
function terrace(area){
 if(floors.has(area))return floors.get(area)
 const cv=document.createElement('canvas');cv.width=1280;cv.height=432
 const q=cv.getContext('2d'),[deep,high,stone,dark]=dyes[area]
 let r=6152;const rand=()=>((r=r*16807%2147483647)/2147483647)
 const tuft=(Y,H,n)=>{
  for(let i=0;i<n;i++){
   const x=rand()*1280,y=Y+rand()*22,h=H*(.15+rand())
   q.fillStyle=i%4?deep:high
   q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x,y-h*.7,x+h*.32,y-h);q.lineTo(x+2+rand()*6,y);q.fill()
   if(i%13===0){q.fillStyle=['#a6cfff','#ffe49d','#cfafff','#ff6f77'][area];q.fillRect(x+h*.32,y-h,3,3)}
  }
 }
 tuft(94,49,1350)
 q.fillStyle=dark;q.fillRect(0,91,1280,350)
 for(let row=0;row<8;row++){
  const h=22+row*2,y=93+22*row+row*(row-1),w=1280/(13-row)
  for(let i=-1;i<1280/w+1;i++){
   const x=w*(i+(row%2)*.5),bend=(640-x)*.04
   q.fillStyle=stone;q.beginPath();q.moveTo(x,y);q.lineTo(x+w-1,y);q.lineTo(x+w-2-bend,y+h-2);q.lineTo(x+1-bend,y+h-1);q.fill()
   q.fillStyle='#ffefd732';q.fillRect(x+3,y,w-6,2)
   q.fillStyle='rgba(15,21,44,'+rand()*.21+')';q.fillRect(x,y+1,w,h)
  }
 }
 for(let i=0;i<7500;i++){
  const x=rand()*1280,y=96+rand()*224
  q.fillStyle=i%3?'#1f283522':'#ffedcd25';q.fillRect(x,y,rand()*13,rand()*3)
 }
 const shade=q.createLinearGradient(0,80,0,380)
 for(const [f,a] of [[0,.77],[.23,.12],[.48,0],[.73,.42],[1,1]])shade.addColorStop(f,'rgba(9,13,35,'+a+')')
 q.fillStyle=shade;q.fillRect(0,94,1280,338)
 tuft(332,33,800);q.fillStyle='#0a1326bb';q.fillRect(0,334,1280,98)
 floors.set(area,cv);return cv
}
function beacon(c,x,t,hue,label,gate){
 c.save();c.translate(x,360)
 c.fillStyle='#171d36';c.strokeStyle='#e7c47a';c.lineWidth=2
 for(let j=0;j<3;j++){
  c.beginPath();c.moveTo(-26+j*5,10-j*12);c.lineTo(-14,-51-j*18);c.lineTo(0,-82-j*21);c.lineTo(16,-44-j*18);c.lineTo(25-j*5,10-j*12);c.closePath();c.fill();c.stroke()
 }
 glow(c,0,-103,102,148,hue)
 seal(c,0,-109,46,hue,t*.38);star(c,0,-109+sin(t*3)*6,28,hue,t)
 if(gate){c.fillStyle='#0b1830dd';c.fillRect(-94,-197,188,33);text(c,label,0,-174,18,'#fff6ca')}
 c.restore()
}
export function landscape(c,g,camera,time,low,img){
 const i=g.area,w=wilds[i],t=time*.001,upper=camera>=north,pos=upper?1-(camera-north)/(end-north-1280):camera/(span-1280)
 if(img.naturalWidth){
  const h=img.naturalHeight/4
  c.drawImage(img,0,h*i+2,img.naturalWidth,h-4,camera-pos*1910-5,-117,3200,513)
 }
 if(upper){
  c.fillStyle='#24225959';c.fillRect(camera-12,-12,1304,744)
  for(let k=0;k<6;k++){
   const x=(k+Math.floor(camera/260))*260
   c.fillStyle='#131b39a9';c.fillRect(x,0,37,405);c.fillRect(x-9,24,55,30)
   c.strokeStyle=w.color+'8e';c.lineWidth=2;c.strokeRect(x+4,0,29,395)
   glow(c,x+18,207,54,97,'mage')
  }
 }
 const hue=['blade','gold','jade','blood'][i]
 const col=w.color
 const start=Math.floor(camera/1280)
 for(let j=start-1;j<=start+1;j++)c.drawImage(terrace(i),j*1280,284)
 for(const [x,name] of [[320,'前哨营地'],[670,'边界 · 前方危险'],[3880,'安全区'],[4200,'守望营地'],[4520,'边界 · 前方危险'],[7000,w.arena]]){
  if(x<camera-120||x>camera+1400)continue
  const edge=x===670||x===3880||x===4520
  beacon(c,x,t,edge?'gold':hue,name,true)
  if(edge){
   c.fillStyle='#f7ce804f';c.fillRect(x-9,370,18,214)
   c.fillStyle='#fff4bf';c.fillRect(x-2,370,4,214)
  }
 }
 for(const [x] of crossings){
  if(Math.abs(x-camera-640)>775)continue
  beacon(c,x,t,'mage',upper?'返回主路':'通往支路',true)
  seal(c,x,485,101,'mage',t,.35)
 }
 if(!upper&&throne-camera<1540){
  glow(c,throne,302,236,237,hue,.65);seal(c,throne,278,139,hue,t*.14,.55)
 }
 c.fillStyle=col+'b9'
 for(let k=0;k<(low?13:39);k++){
  const x=((k*201+t*21-camera*.23)%1340+1340)%1340-30,y=195+(k*91%177)+sin(t+k)*34
  c.fillRect(camera+x,y,k%4+1,2)
 }
 for(const v of g.piles){
  const color=colors[v.tier]
  c.save();c.translate(v.x,480+v.z);glow(c,0,-20,60,101,'gold')
  star(c,0,-21+5*sin(t*4),24,'gold',t*.35)
  c.fillStyle='#09132eea';c.fillRect(-112,-81,224,31)
  text(c,v.name+'  '+v.ttl+'秒',0,-59,17,color);c.restore()
 }
}
