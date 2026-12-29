import {actor,art} from './actors.js'
import {star,glow,seal} from './astral.js'
import {districts} from '/config/expedition.js'
const {cos,sin,PI}=Math,tau=PI*2
const gold='#f9cd7e',night='#262039',sky='#a2f5ff'
function dot(c,x,y,w,h,fill,edge){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.stroke()}
}
function poly(c,fill,stroke,...p){
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=fill;c.fill()
 if(stroke){c.lineWidth=1.5;c.strokeStyle=stroke;c.stroke()}
}
function line(c,a,b,x,y,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
}
function airship(c,t){
 c.save();c.scale(.79,.79);c.rotate(.04*sin(t))
 for(const s of [-1,1]){
  line(c,s*51,6,s*26,54,2,night)
  line(c,s*75,12,s*44,49,2,night)
 }
 poly(c,'#2c5278',gold,-74,36,-8,50,73,28,44,58,-42,60)
 poly(c,'#19395f',gold,-101,1,-125,-33,-74,-22,-57,0,-94,22,-127,20)
 dot(c,-3,0,96,39,'#b46739',night)
 dot(c,1,-3,94,34,'#fee6ba',gold)
 dot(c,2,-6,93,26,'#fff6df',gold)
 dot(c,2,-6,93,16,'#fffdef',gold)
 for(let i=-2;i<=2;i++){c.beginPath();c.ellipse(i*31,0,12,39-i*i*2.7,.04*i,1.57,4.71);c.strokeStyle='#935738';c.stroke()}
 line(c,-96,0,104,0,4,'#af6938')
 dot(c,5,-2,15,16,'#26578a',gold);star(c,5,-2,11,'gold',t*.55)
 for(let i=-2;i<=2;i++)dot(c,i*14,52,3,3,sky)
 line(c,-65,46,-84,46,5,night);line(c,-84,46+18*sin(t*21),-84,46-18*sin(t*21),4,gold)
 c.restore()
}
function mill(c,t){
 poly(c,'#a77854',night,-11,-11,-32,122,32,122,11,-11)
 poly(c,'#efcb8c',gold,0,8,-20,119,4,119)
 c.save();c.rotate(.52*t)
 for(let n=0;n<4;n++){
  c.rotate(PI/2);line(c,0,0,0,97,5,'#53363b')
  poly(c,'#fff2c9','#ad7644',1,21,24,28,24,92,1,99)
  for(let i=0;i<5;i++)line(c,0,30+14*i,24,30+14*i,1.6,'#a88457')
 }
 dot(c,0,0,13,13,'#6e4542',gold);dot(c,0,0,6,6,gold);c.restore()
}
function fountain(c,x,t){
 c.save();c.translate(x,493)
 dot(c,0,1,116,24,'#1d224791')
 dot(c,0,-11,110,24,'#887562',gold);dot(c,0,-21,112,23,'#eee4c6',night);dot(c,0,-21,101,17,'#248aaf',sky)
 poly(c,'#cdc7ab',gold,-25,-22,-10,-78,10,-78,25,-22)
 dot(c,0,-76,50,12,'#72cbea',gold)
 for(let j=0;j<20;j++){
  const u=(t*1.1+j*.151)%1,s=j%2?1:-1
  const dx=s*(13+74*u),y=-76-118*u+174*u*u
  line(c,dx,y,dx+s*2,y+u*5-3,3,'#baffff')
  dot(c,4*sin(j*6),-78-63*u,3,4,'#e3ffff')
  if(j<5)dot(c,66*sin(j*8),-19,2+14*u,3*u,'#ffffff33','#affeef86')
 }
 seal(c,0,-134,34,'blade',t);star(c,0,-134,19,'gold',t*.45)
 c.restore()
}
function pillar(c,x,t,area){
 const base=['#364572','#773827','#215649','#442258'][area]
 c.save();c.translate(x,0)
 c.fillStyle=night;c.fillRect(-21,0,42,491)
 c.fillStyle=base;c.fillRect(-16,0,32,491)
 for(const y of [62,276,425,482]){c.fillStyle=gold;c.fillRect(-28,y,56,9)}
 for(const s of [-1,1]){
  const sway=9*sin(t*2+s)
  poly(c,base,gold,s*23,69,s*70,69,s*70+sway,191,s*48+sway,226,s*23+sway,191)
  line(c,0,67,s*78,67,6,night);star(c,s*48+sway*.48,135,18,'gold',.05*sin(t))
 }
 c.restore()
}
function wing(c,x,y,u){
 c.save();c.translate(x,y)
 for(const s of [-1,1]){
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*5,-10+sin(u)*7,16*s,sin(u)*10)
  c.lineWidth=2.4;c.strokeStyle='#f9f9ff';c.stroke()
 }
 c.restore()
}
export function street(c,area,cam,now){
 const bg=art[districts[area]],remote=art[['harbor','frontier','grove','rift'][area]]
 c.fillStyle='#192e50';c.fillRect(cam,0,1280,720)
 const t=now*.001
 for(let k=0;k<3;k++){
  const left=k*1280
  if(left>cam+1280||left+1280<cam)continue
  const img=k===0?remote:bg
  if(img.naturalWidth){
   c.save();c.translate(left+(k===2?1280:0),0);if(k===2)c.scale(-1,1)
   c.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*(k===0?.496:1),0,0,1280,720)
   if(k===2){c.fillStyle=area===3?'#3e213348':'#41254c32';c.fillRect(0,0,1280,720)}
   c.restore()
  }
 }
 if(cam>1340)eastern(c,area,cam,t)
 if(area===1){
  c.save();c.translate(2170,177);mill(c,t);c.restore()
 }
 if(area<2&&cam<2410&&cam>288){
  c.save();c.translate(1980+sin(t*.19)*284,132+17*sin(t*1.3));c.scale(cos(t*.19)>0?1:-1,1);airship(c,t);c.restore()
 }
 if(area===3){
  for(let i=0;i<14;i++){
   const x=cam+((i*229-cam*.57+1540)%1540+1540)%1540-90+12*sin(t+i),y=421-(i*87+t*28)%451
   glow(c,x,y,40,52,'fire',.57);dot(c,x,y,7,10,'#ffb559',gold)
   line(c,x,y+12,x+sin(t*3)*6,y+25,2,gold)
  }
 }else for(let j=0;j<6;j++)wing(c,cam+(t*97+j*41+2350-cam*.25)%1690-180,129+24*sin(t+j)+j*10,8*t+j)
 for(const k of [1280,2560])if(Math.abs(k-cam-640)<760)pillar(c,k,t,area)
 for(const x of [853,2980])if(Math.abs(x-cam-640)<790)fountain(c,x,t)
 for(let i=0;i<33;i++){
  const a=(i*41+now*.026)%520,b=cam+i*41+Math.sin(a*.025)*32
  if(area===2){c.save();c.translate(b,a);c.rotate(a*.034);dot(c,0,0,6,2.4,'#ffcae5');c.restore()}
  else if(i%2)star(c,b,487-a,3+i%5,area===3?'mage':'gold',i+t)
 }
 for(const i of [0,1,2]){
  const u=(t*91+i*1330)%6300,px=280+Math.min(u,6300-u)
  if(px<cam-100||px>cam+1380)continue
  c.save();c.translate(px,522+12*i);c.scale(.73,.73)
  dot(c,0,0,55,10,'#18163466')
  actor(c,{id:'street'+i,job:['blade','mage','shade'][i],hp:1,walk:true,stroll:true,travel:u/.73,x:0,z:0,h:0,face:u>3150?-1:1,stun:0,dash:0,dodge:0},now,now*.06,true)
  c.restore()
 }
}
const fabric=['#174b7a','#853e25','#322d63','#3c7247']
export function resident(c,n,x,now){
 const t=now*.001+n*1.8,breathe=sin(t*2),job=n===1,cycle=(t*.71)%1
 const blow=job?Math.max(0,1-Math.abs(cycle-.58)*7):0
 const width=job?27:18,ink=fabric[n]
 c.save();c.translate(x,514)
 if(n>1)c.scale(-1,1)
 c.lineCap='round'
 dot(c,0,0,48,9,'#17133265')
 for(const s of [-1,1]){
  line(c,8*s,-68,14*s,-10,13,night);line(c,14*s,-7,14*s+9,-6,10,'#52372c')
 }
 c.translate(0,-68+breathe*2+5*blow);c.rotate(.025*sin(t*1.4)+blow*.17)
 const flap=8*sin(t*3)
 poly(c,ink,gold,-width,-44,4,-43,26,34,-55+flap,54,-38+flap,22)
 poly(c,n===2?'#e7e6ec':ink,gold,-width,-49,width,-49,width*.75,-4,width+10,32,4,job?21:50,-width-8,34,-width*.79,-5)
 poly(c,job?'#693522':'#ffedcd',gold,-12,-49,0,-43,10,-49,4,-7,-5,-9)
 poly(c,'#060f285c',null,-width+1,-42,-6,-16,-4,29,-width-4,33,-width+4,0)
 poly(c,'#ffffff27',null,9,-38,width-2,-38,width*.6,-11,width+6,25,11,8)
 poly(c,job?'#613628':'#1b243d',gold,-width,-48,-8,-49,7,-24,18,-48,width,-44,4,-12)
 line(c,-width,-4,width,-4,9,'#412839');star(c,0,-4,10,'gold',0)
 line(c,3,4,7,23,2,gold);dot(c,7,24,3,4,sky)
 for(let j=0;j<3;j++)dot(c,11,-26+j*7,1.8,1.8,gold)
 line(c,-width-4,29,-3,job?16:44,2,gold)
 if(n===2){line(c,-42,18,41,-13,7,night);line(c,26,-16,32,0,4,gold)}
 const img=art.residents
 if(img.naturalWidth){
  const k=img.naturalWidth/1254
  const [sx,sy,w,h]=[[190,0,224,145],[837,0,185,134],[213,626,169,149],[840,632,177,154]][n]
  c.save();c.translate(1,-44);c.rotate(.06*sin(t*1.75)-blow*.18)
  if(n>1)c.scale(-1,1)
  c.drawImage(img,sx*k,sy*k,w*k,h*k,-w*.19,-h*.35,w*.38,h*.38)
  c.restore()
 }
 const u=job?-1.35+1.94*Math.min(1,Math.max(0,(cycle-.37)*5.5))-Math.max(0,cycle-.6)*4.85:.38*sin(t*2.3)
 const ax=job?31+19*cos(u):n===2?21:43+6*sin(t),ay=job?-26+30*sin(u):n===0?-38+12*sin(t*2):n===2?-13:-11+6*sin(t)
 for(const [a,b,d,e] of [[-width+3,-40,-27,-12],[-27,-12,n===2?16:1,-8],[width-2,-38,30,-21],[30,-21,ax,ay]]){
  line(c,a,b,d,e,job?18:14,night);line(c,a,b,d,e,job?15:11,job?'#da8657':ink)
 }
 dot(c,ax,ay,6,6,'#ffcf97',night)
 if(job){
  c.save();c.translate(ax,ay);c.rotate(u+.32);line(c,-9,4,28,-7,6,'#583126')
  poly(c,'#293749',gold,16,-24,36,-29,46,4,26,10);c.restore()
  poly(c,'#29364b',gold,45,13,107,13,93,29,79,31,96,66,47,66,59,32)
  line(c,56,12,99,12,6,'#ffd891')
  const spark=(cycle-.55+1)%1
  if(spark<.35)for(let i=0;i<8;i++)star(c,72+sin(i*17)*spark*166,11-spark*(212+60*cos(i))+400*spark*spark,6-13*spark,'fire',i+spark*8)
 }else if(n===0){
  dot(c,ax+6,ay-9,12,12,night,gold);star(c,ax+6,ay-9,11,'gold',t)
 }else if(n===3){
  dot(c,42,2,21,15,'#af6d35',gold)
  for(let i=0;i<6;i++)dot(c,32+4*i,-6-7*Math.abs(sin(i+1)),5,6,i%2?'#ffd18d':'#7bca6e')
 }
 c.restore()
}

function eastern(c,area,cam,t){
 c.save();c.translate(3310,237)
 // The shipyard and mine share the same moving cable mechanism.
 if(area<2){
  if(area===0){
   c.save();c.translate(-242+91*sin(t*.4),-119+7*cos(t));c.scale(1.43,1.43);airship(c,t);c.restore()
  }
  const beam=area?'#703d32':'#274057'
  for(const s of [-1,1]){
   line(c,105,6,105+73*s,269,17,beam)
   line(c,105,6,105+73*s,269,3,gold)
  }
  for(let j=0;j<4;j++)line(c,105-14*j,45+51*j,119+14*j,96+51*j,8,beam)
  poly(c,beam,gold,48,120,168,120,150,79,71,79)
  poly(c,'#ffe7a4',beam,66,119,150,119,150,151,66,151)
  for(let j=0;j<4;j++)line(c,74+j*22,120,74+j*22,150,5,beam)
  const lift=65+47*sin(t*1.1),x=-91+47*cos(t*.62)
  line(c,105,-58,-151,17,6,beam)
  line(c,105,-58,172,17,6,beam)
  line(c,105,-62,105,37,11,beam)
  line(c,-160,15,176,15,16,beam)
  line(c,-160,15,176,15,3,gold)
  dot(c,x,15,13,13,beam,gold)
  star(c,x,15,10,'gold',t*.6)
  line(c,x,29,x,lift+31,3,night)
  for(const s of [-1,1])line(c,x,lift+28,x+37*s,lift+77,3,night)
  c.translate(x,lift+76)
  if(area===1)for(let k=-1;k<=1;k++){
   c.save();c.translate(k*14,0);c.rotate(k*.47)
   poly(c,'#3392e4',sky,-12,-29,0,-52,12,-29,8,4,-8,4)
   line(c,0,-49,3,0,3,sky);c.restore()
  }
  poly(c,'#915534',gold,-43,0,43,0,37,56,-37,56)
  for(const s of [-1,1])line(c,-34*s,4,34*s,52,5,'#e0ad6e')
  star(c,0,28,13,'gold',0)
 }else if(area===2){
  for(let j=-4;j<=4;j++){
   const h=13+3*j,y=33+11*j+33*sin(t*.9+j*.75)
   c.save();c.translate(-100+j*86,y)
   c.rotate(.18*sin(t*1.4+j))
   glow(c,0,0,71,78,'fire',.45)
   dot(c,0,0,21+h*.24,34,'#c24c39',gold)
   dot(c,0,0,15,31,'#ffb358',gold)
   line(c,-15,31,15,31,7,night);line(c,-15,-31,15,-31,7,night)
   line(c,0,35,3*sin(t*2),52,3,gold);star(c,0,0,12,'gold',t*.3)
   c.restore()
  }
 }else{
  c.translate(0,39)
  for(const s of [-1,1])line(c,92*s,76,112*s,216,23,night)
  dot(c,0,0,135,135,'#202344',gold)
  seal(c,0,0,130,'mage',t*.14)
  for(let j=0;j<12;j++){c.rotate(PI/6);line(c,0,84,0,105,5,gold)}
  for(const [speed,size] of [[-.31,76],[-.077,53]]){
   c.save();c.rotate(t*speed)
   poly(c,gold,night,0,-size,-8,-32,0,19,8,-32);c.restore()
  }
  star(c,0,0,16,'gold',t)
 }
 c.restore()
}
