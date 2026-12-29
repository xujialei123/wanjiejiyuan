import {glow,star} from './astral.js'
const {cos,sin,PI}=Math,tau=PI*2
const gold='#ffc76a',white='#ffefc9',dark='#442941'
// In native scenery coordinates, these apertures separate the far vista from
// the rooftops. The stone floor and building foundations stay in world space.
const skylines=[
 [412,0,412,95,463,95,476,137,535,137,537,227,768,227,768,0],
 [309,0,309,62,388,62,443,55,533,86,578,99,648,156,768,110,768,0],
 [368,0,364,39,354,68,398,80,463,78,492,131,622,137,715,81,716,0],
 [245,0,277,49,328,104,371,109,490,110,531,72,640,72,654,0]
]
const windows=[
 [[103,95,28,47],[221,69,6,36],[306,89,6,32],[50,246,15,32],[180,239,16,24],[338,236,14,24]],
 [[79,127,7,18],[46,227,10,19],[91,231,9,23],[310,241,16,20],[456,210,7,16],[618,241,19,23],[724,237,14,19]],
 [[37,111,12,24],[114,37,8,17],[174,52,10,12],[252,170,18,18],[437,214,11,27],[559,210,25,22],[743,100,10,24]],
 [[66,68,9,24],[191,152,8,16],[229,152,9,16],[303,156,9,16],[532,167,6,11],[637,126,6,12],[701,216,9,21]]
]
function line(c,x,y,u,v,col,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function oval(c,x,y,r,h,fill){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=fill;c.fill()
}
function water(c,x,y,w,h,t){
 c.save();c.translate(x,y)
 for(let i=0;i<24;i++){
  const u=(i*17.53+t*(.8+i%4*.11))%1
  const dx=w*(sin(i*88)*.5)-u*3
  line(c,dx,u*h,dx-.65,u*h+6,'#edffff83',.36+i%3*.45)
  if(i<7)oval(c,dx,h-4*u,3+6*u,u*3,'#e2ffff51')
 }
 c.restore()
}
function orrery(c,x,y,size,t){
 c.save();c.translate(x,y);c.scale(size,size)
 glow(c,0,0,39,39,'gold',.53)
 for(let j=0;j<3;j++){
  const a=t*.3+j*2.08
  c.save();c.rotate(a)
  c.beginPath();c.ellipse(0,0,34,10+5*sin(t*.71+j),0,0,tau)
  c.strokeStyle=dark;c.lineWidth=2.8;c.stroke()
  c.strokeStyle=gold;c.lineWidth=1.6;c.stroke()
  star(c,34*cos(t+j),13*sin(t+j),4,'gold',a)
  c.restore()
 }
 oval(c,0,0,8.5,8.5,'#3471a6')
 star(c,0,0,9,'blade',t*.4)
 c.restore()
}
function flag(c,x,y,t,hue){
 c.save();c.translate(x,y)
 line(c,0,0,0,42,dark,2)
 for(let i=0;i<12;i++){
  const v=i/12,fy=2+v*5*sin(7*v-t*4)+3*v*v
  line(c,i*3,fy,i*3,fy+14-9*v*v,i%4===0?gold:hue,3.2)
 }
 c.restore()
}
function awning(c,x,y,w,t,color){
 // Slats and scallops hang from a common roller, following a travelling gust.
 const u=.5+.5*cos(t*.62),len=11+13*u,n=9
 c.save();c.translate(x,y)
 line(c,0,0,w,0,dark,2.5)
 for(let i=0;i<n;i++){
  const dx=i*w/n,dy=len+sin(i*.67+t*3)*1.6,k=w/n+.5
  c.fillStyle=i%2?'#fff1c8':color
  c.beginPath();c.moveTo(dx,0);c.lineTo(dx+k,0);c.lineTo(dx+k-5,dy)
  c.quadraticCurveTo(dx+k*.5-5,dy+7,dx-5,dy);c.closePath();c.fill()
  line(c,dx-5,dy,dx+k-5,dy,gold,.75)
 }
 c.restore()
}
function lantern(c,x,y,t,col){
 c.save();c.translate(x,y);c.rotate(.19*sin(t*2.4+x))
 line(c,0,0,0,15,dark,1.3)
 glow(c,0,20,19,23,'gold',.7)
 oval(c,0,21,6,8,col);oval(c,0,21,3.5,7,white)
 line(c,-5,13,5,13,dark,2);line(c,-5,29,5,29,dark,2)
 line(c,0,29,2*sin(t*4),40,gold,1.5)
 c.restore()
}
function west(c,a,t){
 c.save();c.scale(1.5,1.5)
 if(!a){
  orrery(c,177,44,1.08,t);water(c,311,158,17,31,t)
  glow(c,69,175,37,31,'fire',.45+.32*sin(t*11))
  for(let i=0;i<14;i++){const u=(t*.56+i*.13)%1;oval(c,68+12*sin(i*7+u),176-u*36,1-u,2-u,white)}
  lantern(c,135,125,t,gold)
 }else if(a===1){
  flag(c,171,24,t,'#b34135');flag(c,123,73,t+2,'#962d31')
  for(let i=0;i<9;i++){
   const h=(i*.22+t*.32)%1
   oval(c,170+h*32,42-h*41,2+9*h,3+6*h,'#e9eadb30')
  }
 }else if(a===2){
  water(c,341,68,25,40,t);water(c,308,119,41,46,t+1)
  for(let j=0;j<6;j++){
   const u=125+j*43+sin(t*.72+j)*12
   line(c,152+j*21,23,u,170,'#fffac132',11)
  }
 }else{
  c.save();c.translate(324,82)
  for(let i=0;i<7;i++){
   c.rotate(tau/7);const u=t*.72+i
   c.beginPath();c.ellipse(0,0,28+i*8,13+i*4,u,0,1.7)
   c.strokeStyle=i%2?'#fd83ffa8':'#c8afff75';c.lineWidth=1.3;c.stroke()
  }
  glow(c,0,0,24,28,'mage',.6+.26*sin(t*3))
  c.restore()
 }
 c.restore()
}
function facade(c,a,t){
 if(!a){
  awning(c,145,176,101,t,'#8e3044')
  lantern(c,130,160,t,gold);lantern(c,307,167,t,'#934b35')
  const h=46+29*sin(t*.95)
  line(c,459,109,459,109+h,dark,1.5)
  c.fillStyle='#704028';c.fillRect(446,109+h,26,21)
  c.strokeStyle=gold;c.lineWidth=1.2;c.strokeRect(446,109+h,26,21)
  line(c,447,110+h,471,129+h,gold,1.4);line(c,447,129+h,471,110+h,gold,1.4)
  orrery(c,200,159,.47,t)
 }else if(a===1){
  awning(c,31,177,138,t,'#df6944')
  awning(c,232,189,136,t+3,'#336cbd')
  awning(c,548,190,135,t+4,'#c95149')
  flag(c,330,68,t,'#b03026')
  lantern(c,457,170,t,gold)
  const dx=16*(.5+.5*cos(t*.87))
  c.fillStyle='#531e27bc';c.fillRect(436-dx,222,2*dx,58)
  line(c,436-dx,222,436-dx,280,gold,1.8)
  line(c,436+dx,222,436+dx,280,gold,1.8)
 }else if(a===2){
  lantern(c,183,149,t,'#eda536');lantern(c,295,149,t,'#e5902a')
  lantern(c,476,145,t,'#7be0dc');lantern(c,633,154,t,'#f9b350')
  water(c,546,72,37,57,t);water(c,595,72,39,60,t+.2)
  for(let j=0;j<11;j++){
   const dx=7*sin(t*1.6+j*.4)
   c.save();c.translate(102+j*54+dx,171+16*sin(j*9));c.rotate(dx*.06)
   for(let k=0;k<4;k++){c.rotate(1.57);oval(c,0,3,2,4,'#fff0c8ab')}
   c.restore()
  }
 }else{
  orrery(c,225,38,1.13,-t);orrery(c,225,224,.78,t)
  lantern(c,371,152,t,'#b3c4ff');lantern(c,412,152,t,'#ccafff')
  for(let i=0;i<2;i++){
   const u=-t*(i?.19:.67)
   line(c,589,147,589+sin(u)*(i?16:21),147+cos(u)*(i?16:21),gold,2)
  }
 }
 for(const [x,y,w,h] of windows[a]){
  const lit=.47+.31*sin(t*1.64+x)+.14*sin(t*.43+y)
  glow(c,x,y,w*2.3,h*1.6,'gold',lit*.84)
  c.save();c.globalAlpha=lit*.38
  oval(c,x,y,w,h,'#ffec93')
  line(c,x-w+2,y+h*.45,x+w-2,y-h*.45,white,1.75)
  c.restore()
 }
}
export function horizon(c,img,k,area,cam,t,story,cheap){
 c.save();c.scale(1280/768,720/432)
 if(!k)west(c,area,t)
 else{
  c.save()
  const poly=skylines[area]
  c.beginPath();c.moveTo(poly[0],poly[1])
  for(let i=2;i<poly.length;i+=2)c.lineTo(poly[i],poly[i+1])
  c.closePath();c.clip()
  const pan=Math.max(-36,Math.min(36,(cam-1280*k)*.11))*(k===2?-1:1)
  c.drawImage(img,-14+pan*.53,-5,800,442)
  if(area===3){
   for(let i=0;i<6;i++){
    const u=((t*.19+i/6)%1),x=280+u*428,y=127-u*138+27*sin(i*9)
    line(c,x,y,x-30,y+9,'#ffdeee86',.8);star(c,x,y,3,'ice',t)
   }
  }else{
   for(let i=0;i<8;i++){
    const x=(t*(11+i%2*4)+i*227+pan*1.2)%997-91,y=29+(i*87)%142
    oval(c,x,y,74,7,'#fffff72b');oval(c,x+28,y-7,37,10,'#fffaf72b')
    oval(c,x+47,y+1,60,6,'#fff5ff33')
   }
  }
  c.restore();facade(c,area,t)
 }
 const dusk=.5+.5*sin(t*.087+area*1.6)
 c.fillStyle='rgba(16,19,78,'+(.03+dusk*.19)+')';c.fillRect(0,0,768,432)
 if(!cheap){
  const u=384+547*sin(t*.24)
  c.save();c.translate(u,0);c.transform(1,0,-.52,1,0,0)
  const beam=c.createLinearGradient(-90,0,90,0)
  beam.addColorStop(0,'#fff2b100');beam.addColorStop(.6,'#ffe9ad24');beam.addColorStop(1,'#ffeeae00')
  c.fillStyle=beam;c.fillRect(-90,0,180,432);c.restore()
 }
 if(story?.chapter>area){
  const key=story.ending===1?'mage':'gold'
  for(let i=0;i<10;i++){
   const y=261-(t*19+i*59)%285
   star(c,43+i*76+sin(t+i)*11,y,3+i%4,key,i+t)
  }
 }
 c.restore()
}
