import {glow,star} from './astral.js'
import {routesOfPost} from '/config/errands.js'
const {cos,sin,PI}=Math
const slots=[
 [40,1,240,316],[326,17,309,288],[691,0,216,316],[986,0,262,320],
 [0,380,319,222],[329,344,285,286],[640,379,320,209],[1049,320,147,319]
]
const amber='#ffc577',snow='#fff7e2'
function stamp(c,src,tile,x,y,w,h){
 if(!src.naturalWidth)return
 c.drawImage(src,...slots[tile],x-w*.5,y-h,w,h)
}
function ellipse(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill()
}
function shadow(c,x,y,r){
 for(const [a,b] of [[1,'#29132e27'],[.76,'#2d173c3f'],[.51,'#2516373f']])ellipse(c,x,y,r*a,r*.141*a,b)
}
function stroke(c,x,y,u,v,col,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
export function flying(c,img,t){
 c.save();c.rotate(.043*sin(t))
 stamp(c,img,6,0,67,211,129)
 for(let i=0;i<3;i++)glow(c,-5+i*14,40,9,10,'blade',.82+.17*sin(t*3+i))
 // The engine trails and flickering propeller share the gondola's pivot.
 stroke(c,-73,42-16*sin(t*17),-73,42+16*sin(t*17),'#e8c180cf',3)
 for(let i=0;i<6;i++){
  const u=(t*.84+i/6)%1
  c.save();c.globalAlpha=.66*(1-u)
  ellipse(c,-82-76*u,42-u*24+5*sin(7*u),4+11*u,3+6*u,'#edffff')
  c.restore()
 }
 star(c,0,4,9+sin(t)*3,'gold',t*.31)
 c.restore()
}
export function basin(c,img,x,t){
 shadow(c,x,497,126)
 stamp(c,img,4,x,507,236,136)
 c.save();c.translate(x,393);c.lineCap='round'
 for(let i=0;i<12;i++){
  const d=(t*.9+i*.083)%1
  const side=i%2?1:-1
  if(i<2){
   c.strokeStyle='#ccffffce';c.lineWidth=2
   c.beginPath();c.moveTo(side*6,1)
   c.quadraticCurveTo(side*47,-94+sin(t*3)*6,side*76,43)
   c.stroke()
  }
  const a=side*(8+69*d),b=44*d*d-(159-sin(t*3)*10)*d*(1-d)
  ellipse(c,a,b,1.9,3.8,'#e7fbff')
  ellipse(c,4*sin(i*10),-41*d,1.9,3.8,'#c4f8ff')
  if(i<5)ellipse(c,62*side+5*cos(17*i),44+4*sin(11*i),3+12*d,2*d,'#cdfbff95')
 }
 glow(c,0,-53,47,66,'blade',.77)
 for(let j=0;j<3;j++){
  c.save();c.translate(0,-54);c.rotate(j*PI/3+t*.52)
  c.strokeStyle=j?'#f3d089c7':'#daffff';c.lineWidth=1.3
  c.beginPath();c.ellipse(0,0,24,9,0,0,PI*2);c.stroke()
  c.restore()
 }
 star(c,0,-54,16,'gold',t*.72)
 c.restore()
}
export function workbench(c,img,t){
 shadow(c,1830,511,49)
 stamp(c,img,5,1830,514,84,86)
 glow(c,1831,435,35,12,'fire',.45+.22*sin(t*2.83))
}
export function stone(c,img,x,t,area){
 shadow(c,x,492,113)
 const col=['#95efff','#ffbe65','#bcffba','#cf91ff'][area]
 // The capital crosses the top of the scene so there is no vertical sky cut.
 stamp(c,img,7,x,502,147,524)
 for(const dir of [-1,1]){
  const X=x+dir*56
  c.save();c.translate(X,90);c.rotate(sin(t*2.24+dir)*.087)
  stroke(c,0,0,0,47,'#462c2b',3)
  stroke(c,0,0,0,47,amber,1)
  ellipse(c,0,54,10,21,'#693e22')
  ellipse(c,0,54,7,18,col)
  stroke(c,0,75,0,93,amber,1.8)
  glow(c,0,55,31,37,['gold','fire','jade','mage'][area],.6+.2*cos(t+dir))
  star(c,0,95,5,'gold',t*.43)
  c.restore()
 }
 star(c,x+3,164,9+2*cos(t*2.4),'gold',t*.11)
 for(let n=0;n<6;n++){
  const u=(t*.22+n/6)%1
  c.save();c.globalAlpha=sin(u*PI)
  ellipse(c,x+74*sin(7*u+n*3),437-217*u,1.6,2.4,col)
  c.restore()
 }
}
// Each object remains on its street once restored. The repair modifies its
// visible mechanism, even after handing the letter in and visiting again.
export function station(c,img,area,time,cam,state){
 if(!img.naturalWidth)return
 const x=routesOfPost[area].x
 if(x<cam-140||x>cam+1420)return
 const fixed=!!state?.seal,active=state&&!fixed
 const key=['blade','fire','jade','mage'][area]
 const t=fixed?time:0
 const w=[96,119,89,113][area],h=[128,104,121,135][area]
 c.save();c.translate(x,498)
 shadow(c,0,0,w*.6)
 if(active||fixed)glow(c,0,-64,108,119,key,active?.52+.17*sin(time*3):.33)
 stamp(c,img,area,0,3,w,h)
 if(!area){
  const y=-76
  for(const [a,len] of [[-.31*t+1.18,26],[-.049*t-1.11,21]]){
   const u=sin(a)*len,v=y-cos(a)*len
   stroke(c,0,y,u,v,'#542c22',4.4);stroke(c,0,y,u,v,snow,2.55)
  }
  ellipse(c,0,y,4.1,4.1,amber)
  if(fixed)star(c,0,y,10,'ice',time)
 }else if(area===1){
  if(fixed){
   glow(c,-28,-66,46,46,'gold',.63+.2*sin(t*4.8))
   star(c,-28,-66,8,'gold',t*.5)
   for(let j=0;j<6;j++){
    const a=PI*j/3+t
    ellipse(c,-6+cos(a)*14,-32+sin(a)*14,2,2,snow)
   }
  }
 }else if(area===2){
  if(fixed)for(let i=0;i<13;i++){
   const u=(t*.34+i/13)%1
   c.save();c.globalAlpha=sin(u*PI)
   ellipse(c,36*sin(u*7+i*14),-49-91*u,1.6,3.43,'#ffbebe')
   c.restore()
  }
 }else if(fixed){
  c.save();c.translate(-32,-106);c.rotate(-.05+.075*sin(t*.4))
  const g=c.createLinearGradient(-179,-99,0,0)
  g.addColorStop(0,'#83bdff00');g.addColorStop(1,'#b4eeff81')
  c.fillStyle=g;c.beginPath();c.moveTo(0,-6);c.lineTo(-117,-132);c.lineTo(-199,-57);c.lineTo(-4,7);c.fill()
  star(c,0,0,13,'ice',t*.81);c.restore()
 }
 if(active)for(let j=0;j<7;j++){
  const u=(time*.48+j/7)%1
  star(c,w*(j%2?-.46:.42)+8*sin(j*91+u*5),-u*h,1+6*sin(PI*u),'gold',u*2)
 }
 c.restore()
}
// Feather two real pavement textures only where their edges meet. The
// lower foreground stays aligned to world coordinates while walking.
let seam,used
export function pavement(c,mid,west,area){
 if(!mid.naturalWidth||!west.naturalWidth)return
 if(used!==area){
  used=area
  seam=document.createElement('canvas')
  seam.width=360;seam.height=235
  const q=seam.getContext('2d')
  q.save();q.translate(180,0);q.scale(-1,1)
  q.drawImage(mid,0,-485,1280,720)
  q.drawImage(west,0,0,west.naturalWidth,west.naturalHeight*.496,-1280,-485,1280,720)
  q.restore()
  q.globalCompositeOperation='destination-in'
  const mix=q.createLinearGradient(0,0,360,0)
  for(const [u,a] of [[0,0],[.25,.13],[.5,.5],[.75,.13],[1,0]])mix.addColorStop(u,'rgba(0,0,0,'+a+')')
  q.fillStyle=mix;q.fillRect(0,0,360,235)
  q.globalCompositeOperation='source-atop'
  q.fillStyle='#10134e29';q.fillRect(0,0,360,235)
 }
 c.drawImage(seam,1100,485)
}
