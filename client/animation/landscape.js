import {atlas,terrain,cell,structures,radius,eventTime,trapActive,distance} from '/config/atlas.js'
import {text} from '../ui/hud.js'
import {glow,star,seal} from './astral.js'
const {sin,cos,PI}=Math
const tau=PI*2
const tint=['#51381313','#2b49676a','#2319343a','#30213c84','#00545574','#14446b4f','#461d5261','#51001e38']
const tiles=new Map()
const cuts=[[4,7,315,304],[323,10,627,304],[631,3,941,307],[950,50,1249,301],[1,320,325,627],[338,315,626,627],[632,310,920,625],[927,315,1252,627],[5,639,300,898],[319,653,609,902],[618,642,913,898],[936,633,1252,906],[37,906,263,1244],[302,965,630,1210],[634,904,913,1243],[938,914,1252,1245]]
function sprite(c,img,id,x,y,w,t=0){
 if(!img.complete||!img.naturalWidth)return
 const [sx,sy,ex,ey]=cuts[id],h=w*(ey-sy)/(ex-sx)
 c.save();c.translate(x,y)
 c.fillStyle='#06122065';c.beginPath();c.ellipse(0,0,w*.51,w*.135,-.065,0,tau);c.fill()
 if(t&&id>=4&&id<=7)c.transform(1,0,sin(t*1.55+x)*.016,1,0,0)
 const scale=img.naturalWidth/1254
 c.drawImage(img,sx*scale,sy*scale,(ex-sx)*scale,(ey-sy)*scale,-w/2,-h*.92,w,h)
 c.restore()
}
function swatch(c,img,id,w){
 const d=img.naturalWidth/2
 c.drawImage(img,(id%2)*d+3,(id>>1)*d+3,d-6,d-6,0,0,w,w)
}
function tile(a,g,i,j,art){
 const key=[a.zone,g.pocket,i,j].join('/')
 if(tiles.has(key)){
  const v=tiles.get(key);tiles.delete(key);tiles.set(key,v);return v
 }
 const img=document.createElement('canvas'),size=384
 img.width=img.height=size
 const c=img.getContext('2d',{alpha:false})
 c.scale(size/cell,size/cell)
 let seed=(i+31)*859+(j+31)*7901+g.zone*145
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rows=terrain(g).rows,code=rows[j]?.[i]
 const solid=!code||code==='#',water=code==='#'&&[0,1,4].includes(g.zone)&&(i+j)%3!==0
 const paved=g.pocket?g.pocket===2:a.zone===0&&Math.abs(i-6)+Math.abs(j-5)<=1
 const id=solid?2:a.soil
 c.save()
 if(i%2){c.translate(cell,0);c.scale(-1,1)}
 if(j%2){c.translate(0,cell);c.scale(1,-1)}
 swatch(c,art.soil,id,cell)
 c.restore()
 if(solid){
  c.fillStyle=water?'#126074c7':'#0b132d81';c.fillRect(0,0,cell,cell)
  for(let k=0;k<(water?44:11);k++){
   const x=rand()*cell,z=rand()*cell
   if(water){c.fillStyle='#92fff944';c.fillRect(x,z,rand()*61+8,rand()*4+1)}
   else sprite(c,art.overland,rand()<.48?8:a.props[Math.floor(rand()*5)],x,z+55,135+rand()*173)
  }
  c.fillStyle='#010d2355';c.fillRect(0,0,cell,cell)
 }else{
  if(paved||code==='S'){
   const cx=(6-i)*cell+240,cy=(5-j)*cell+240
   c.save();c.beginPath()
   // Flagstones follow an irregular rounded plaza and taper into trails.
   for(let n=0;n<168;n++){
    const angle=n*tau/168,u=cos(angle),v=sin(angle)
    const extent=g.zone===0?465:212
    const r=extent*(1+.11*cos(4*angle))+(sin(angle*26)+cos(angle*41))*12
    c.lineTo(cx+u*r,cy+v*r)
   }
   if(!g.pocket){
    c.closePath();c.clip()
    swatch(c,art.soil,g.zone===0||g.zone===5||g.zone===3?1:2,cell)
   }else swatch(c,art.soil,1,cell)
   c.restore()
   if(!g.pocket&&g.zone===0){
    for(let n=0;n<192;n++){
     const angle=n*tau/192,r=454*(1+.11*cos(4*angle))+rand()*54-21
     const x=cx+cos(angle)*r,z=cy+sin(angle)*r
     if(x<0||x>480||z<0||z>480)continue
     const size=12+rand()*39
     c.beginPath();c.ellipse(x,z,size*.5,size*.35,angle,0,tau)
     c.fillStyle=rand()>.5?'#60622591':'#6073377c';c.fill()
    }
   }
  }
  // Layer a wandering, worn road through natural substrate.
  if(!paved&&code!=='S'&&(id===0||id===2)){
   c.lineCap='round'
   for(let k=0;k<4;k++){
    const dx=[1,0,-1,0][k],dz=[0,1,0,-1][k],neighbor=rows[j+dz]?.[i+dx]
    if(!neighbor||neighbor==='#'||(k===1||k===3?i%3===0:j%3===1))continue
    c.beginPath();c.moveTo(238,240);c.quadraticCurveTo(240+dx*120+rand()*74-37,240+dz*120+rand()*96-48,240+dx*255,240+dz*255)
    for(const width of [163,130,103,71]){c.lineWidth=width;c.strokeStyle=id===0?'#ab794530':'#c6af8a13';c.stroke()}
   }
  }
  for(let k=0;k<78;k++){
   const x=rand()*cell,y=rand()*cell
   c.fillStyle=k%2?'#040a2438':'#fff0c446';c.beginPath();c.ellipse(x,y,rand()*6+.8,rand()*2.2,rand()*PI,0,tau);c.fill()
  }
  if(a.zone===2&&!g.pocket&&j===5){
   for(let n=0;n<12;n++){c.fillStyle='#362226';c.fillRect(n*40,175,12,126);c.fillStyle='#975d38';c.fillRect(n*40,175,7,123)}
   for(const z of [190,277]){c.fillStyle='#16141d';c.fillRect(0,z,cell,13);c.fillStyle='#b79877';c.fillRect(0,z,cell,4)}
  }
  if(!paved&&code==='.'){
   for(let n=0;n<3;n++)sprite(c,art.overland,[8,8,3,a.props[1]][Math.floor(rand()*4)],n*200+rand()*65,rand()>.5?90:428,31+rand()*42)
  }
 }
 c.fillStyle=tint[g.zone];c.fillRect(0,0,cell,cell)
 const grad=c.createRadialGradient(120,100,10,240,240,393)
 grad.addColorStop(0,'#ffecb00c');grad.addColorStop(1,'#060a2430');c.fillStyle=grad;c.fillRect(0,0,cell,cell)
 tiles.set(key,img)
 if(tiles.size>40)tiles.delete(tiles.keys().next().value)
 return img
}
function ring(c,x,y,r,color,t){
 c.save();c.translate(x,y);c.rotate(t)
 c.strokeStyle=color;c.lineWidth=2
 c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 c.setLineDash([12,9]);c.beginPath();c.arc(0,0,r-7,0,tau);c.stroke()
 c.fillStyle=color
 for(let k=0;k<8;k++){c.rotate(PI/4);c.fillRect(-3,r-11,6,16)}
 c.restore()
}
function torch(c,x,y,t){
 c.fillStyle='#39242a';c.fillRect(x-6,y-72,12,72);c.fillStyle='#e49a42';c.fillRect(x-13,y-70,26,9)
 glow(c,x,y-80,113,117,'gold',.7+.13*sin(t*9+x))
 const wave=sin(t*12+x)
 for(let i=0;i<3;i++){
  const h=46-i*11+wave*7,w=14-i*4
  c.save();c.translate(x,y-62)
  c.fillStyle=['#f2741a','#ffcb4b','#fff5ba'][i]
  c.beginPath();c.moveTo(-w,0);c.bezierCurveTo(-w*1.35,-h*.6,w*wave,-h*.42,9*wave,-h)
  c.quadraticCurveTo(w*1.8,-h*.26,w,0);c.fill();c.restore()
  c.fillStyle='#fff1a4';c.fillRect(x+12*sin(i+t*2),y-92-((t*42+i*16)%48),2,3)
 }
}
export function landscape(c,g,p,left,top,time,low,art){
 const a=atlas[p.zone],t=time*.001,objects=[],{rows,sites}=terrain(p)
 const ready=art.soil.complete&&art.soil.naturalWidth&&art.overland.complete&&art.overland.naturalWidth
 c.save();c.translate(0,480)
 // Draw complete ground first so sprites crossing a chunk boundary remain intact.
 if(ready)for(let j=Math.floor((top-50)/cell);j<=Math.floor((top+1300)/cell);j++)for(let i=Math.floor((left-80)/cell);i<=Math.floor((left+1830)/cell);i++)
  c.drawImage(tile(a,g,i,j,art),i*cell,j*cell,cell+1,cell+1)
 for(let j=Math.floor((top-50)/cell);j<=Math.floor((top+1300)/cell);j++)for(let i=Math.floor((left-80)/cell);i<=Math.floor((left+1830)/cell);i++){
  const x=i*cell,z=j*cell,code=rows[j]?.[i]

  if(code==='#'||!code){
   const water=code&&[0,1,4].includes(p.zone)&&(i+j)%3!==0
   if(water){
    c.fillStyle='#b2fff984'
    for(let n=0;n<10;n++)c.fillRect(x+48+n*39+22*sin(t+n),z+58+n*39+7*cos(t+n),27,2)
   }
   for(let k=0;k<4;k++){
    const dx=[0,1,0,-1][k],dz=[-1,0,1,0][k],b=rows[j+dz]?.[i+dx]
    if(!b||b==='#')continue
    for(let n=-220;n<241;){
     const f=sin(i*4+j*191+k*11+n),w=water?45+(1+f)*31:95+(1+f)*52
     const d=water?230+19*cos(n):204+29*cos(n)
     const xx=x+240+dx*d+dz*n,zz=z+240+dz*d-dx*n
     const id=water?8:(cos(n+i)>.46?a.props[1]:8)
     sprite(c,art.overland,id,xx,zz+w*.35,w)
     n+=Math.round(w*(k%2?.39:.67))
    }
   }
   objects.push({id:a.props[Math.abs(i*11+j*7)%5],x:x+235,z:z+338,width:water?176:385})
  }else if(code==='.'&&!g.pocket&&[0,1,4,5].includes(g.zone)&&Math.abs(i-6)+Math.abs(j-5)>2&&(i+j*7)%3!==0){
   const f=Math.abs(sin(i*11+j*17)),id=a.props[(i+j*3)%5]
   objects.push({id,x:x+52+f*363,z:z+65,width:150+f*94})
  }else if(code==='E'||code==='m'){
   if(code==='E')ring(c,x+240,z+240,116,'#ffcc7b90',t*.06)
   objects.push({id:code==='E'?a.props[0]:a.props[(i+j)%5],x:x+44,z:z+73,width:125})
   if(!low||code==='E')torch(c,x+409,z+83,t)
  }
 }
 for(const v of structures(p))if(Math.abs(v.x-p.x)<1140&&Math.abs(v.z-p.z)<920)objects.push(v)
 for(const q of sites){
  const {key:k,x,z}=q
  if(Math.abs(x-p.x)>1200||Math.abs(z-p.z)>930)continue
  if(k==='S'){
   c.fillStyle='#36c8a421';c.beginPath();c.arc(x,z,radius,0,tau);c.fill()
   ring(c,x,z,radius,'#76ffe6',t*.04)
   ring(c,x,z,114,'#a2ffe4',-t*.17)
   seal(c,x,z,93,'jade',t*.16,.69)
   for(const dir of [-1,1]){torch(c,x+dir*235,z+158,t);torch(c,x+dir*235,z-175,t)}
  }else if(k==='B'){
   const hue=['blade','jade','gold','fire','jade','ice','void','blood'][p.zone]
   const pair=[[0,4],[5,6],[11,10],[12,13],[7,4],[14,12],[8,15],[15,12]][p.zone]
   ring(c,x,z,229,a.color,t*.08);seal(c,x,z,225,hue,-t*.12,.82)
   for(const d of [-1,1]){
    torch(c,x+d*210,z-125,t)
    objects.push({x:x+d*280,z:z-164,id:pair[d===1?1:0],width:250})
    objects.push({x:x+d*444,z:z-130,id:a.props[d===1?1:2],width:167})
   }
   for(let i=0;i<(low?4:9);i++){
    const u=i*tau/9+t*.17
    star(c,x+cos(u)*218,z+sin(u)*218,8+sin(u+t)*3,hue,u*3)
   }
  }else if(k==='C'){
   const opened=g.opened.includes(x+z*10000)
   if(!opened){glow(c,x,z-31,105,125,'gold');star(c,x,z-105+sin(t*4)*6,19,'gold',t)}
   c.globalAlpha=opened?.48:1
   sprite(c,art.overland,3,x,z,99);text(c,opened?'已开启':'遗失的货箱',x,z-137,21,'#ffe5aa')
   c.globalAlpha=1
  }else if('GHTX'.includes(k)){
   const event=eventTime(g.tick),hidden=k==='H'&&!g.seal
   if(hidden){sprite(c,art.overland,10,x,z,140);text(c,'裂纹 · 攻击破封',x,z-143,20,'#a4edff');continue}
   if(k==='T'&&[3,5,7].includes(p.zone)&&trapActive(g.tick)){
    c.fillStyle='#ed234d65';c.beginPath();c.arc(x,z,158,0,tau);c.fill()
    ring(c,x,z,158,'#ff8159',t);text(c,'地火 · 跳跃',x,z+100,23,'#fff')
   }
   const key=k==='T'?'gold':'mage'
   ring(c,x,z,101,k==='T'?'#ffcd70':'#d6afff',t*.35)
   glow(c,x,z-78,128,178,key,.65);seal(c,x,z-88,80,key,t*.35,.96)
   star(c,x,z-84+sin(t*3)*6,32,key,t)
   text(c,k==='G'?'界门 · '+atlas[p.zone^1].name:k==='T'?'星潮试场 · '+(event.open?'余 ':'等待 ')+event.left+' 秒':k==='X'?'返回 '+a.name:a.hidden,x,z-192,23,'#fff0c3')
  }
 }
 for(const v of g.piles){
  glow(c,v.x,v.z-30,65,112,'gold');star(c,v.x,v.z-24+5*sin(t*4),25,'gold',t*.36)
  text(c,v.name+'  '+v.ttl+'秒',v.x,v.z-87,20,'#ffe392')
 }
 c.restore()
 return objects.map(obj=>({...obj,paint(){
  c.save()
  const z=obj.z+480
  if(obj.z>=p.z-12&&obj.z-p.z<obj.width*1.5&&Math.abs(obj.x-p.x)<obj.width*.55+50||g.mobs.some(m=>obj.z>=m.z&&obj.z-m.z<obj.width*1.4&&Math.abs(obj.x-m.x)<obj.width*.5+55))c.globalAlpha=.4
  sprite(c,art.overland,obj.id,obj.x,z,obj.width,t)
  if(obj.id===2||obj.id===10||obj.id===15)glow(c,obj.x,z-obj.width*.35,82,84,obj.id===10?'blade':'fire',.45+sin(t*4)*.1)
  c.restore()
 }}))
}
export function weather(c,p,time,low){
 const a=atlas[p.zone],t=time*.001
 const shade=c.createRadialGradient(640,350,195,640,350,750)
 shade.addColorStop(0,'#050a2000');shade.addColorStop(1,[2,3,7].includes(p.zone)?'#040216b0':'#03122866')
 c.fillStyle=shade;c.fillRect(0,0,1280,720)
 if([1,4,6].includes(p.zone)){
  c.save();c.globalAlpha=.15;c.scale(1,.3)
  for(let i=0;i<5;i++){
   const x=(t*27+i*446-p.x*.24+6400)%2000-340,y=310+i*421-p.z*.19
   const mist=c.createRadialGradient(x,y,0,x,y,424);mist.addColorStop(0,'#cef7ff');mist.addColorStop(1,'#819ad000');c.fillStyle=mist;c.fillRect(x-424,y-424,848,848)
  }
  c.restore()
 }
 for(let i=0;i<(low?12:37);i++){
  const x=(i*317+sin(t+i)*23-p.x*.52+6500)%1350-35,y=(i*111-t*20-p.z*.35)%810
  c.fillStyle=a.color;c.globalAlpha=.44+.34*sin(t*2+i);c.fillRect(x,(y+810)%810-45,2+i%3,3)
 }
 c.globalAlpha=1
}
