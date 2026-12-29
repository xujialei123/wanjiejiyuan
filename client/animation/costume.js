// Hand-authored costume pieces. Local +Y points down the bone.
import {rad} from './rig.js'
const ink='#18162f',dark='#191932',steel='#3a3b5f',gold='#e4ac52',light='#fff1b1',white='#fffbf6',silk='#d3cfe8',skin='#ffddb7'
const paths=new Map()
function paint(c,d,fill,edge=ink,w=.85){
 let shape=paths.get(d)
 if(!shape){shape=new Path2D(d);paths.set(d,shape)}
 if(fill){c.fillStyle=fill;c.fill(shape)}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape)}
}
function bone(c,a,b){
 c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2)
}
function gem(c,x,y,size,color){
 c.save();c.translate(x,y);c.scale(size,size)
 paint(c,'M0 -1.5 L1 0 0 1.5 -1 0Z',color,light,.3)
 paint(c,'M0 -1.2 L0 .3 -.7 0Z',white,null);c.restore()
}
function ribbon(c,root,len,width,drop,phase,color,shadow,trim,flow){
 const flutter=8+flow*7
 const f=Math.sin(phase),g=Math.sin(phase-1.6)
 const x=root[0],y=root[1],end=x-len
 function strip(offset){
  c.moveTo(x,y+offset*.32)
  c.bezierCurveTo(x-len*.45,y+f*7+offset,x-len*.65,y+drop*.52+flutter*g+offset,end,y+drop+flutter*f+offset)
 }
 c.beginPath();strip(-width*.55)
 c.lineTo(end+width*.73,y+drop+flutter*f+width*.13)
 c.lineTo(end-width*.14,y+drop+flutter*f+width*.55)
 c.bezierCurveTo(x-len*.61,y+drop*.45+flutter*g+width,x-len*.47,y+5+width+f*7,x,y+width*.45)
 c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.85;c.stroke()
 c.beginPath();strip(-width*.28);c.quadraticCurveTo(x-len*.52,y+drop*.45+flutter*g+width*.6,x,y+width*.15)
 c.fillStyle=shadow;c.fill()
 c.beginPath();strip(-width*.4);c.strokeStyle=trim;c.lineWidth=.9;c.stroke()
}
function cloak(c,r){
 const {flow,clock,mage,neck,hip}=r,t=clock*.092
 const length=53+56*flow
 ribbon(c,hip,length+16,27,64-49*flow,t-.7,mage?'#562f85':steel,dark,gold,flow)
 ribbon(c,hip,length,36,51-50*flow,t,mage?'#743ca3':white,mage?'#3e275d':silk,light,flow)
 ribbon(c,hip,length*.87,15,55-35*flow,t+1,mage?'#412060':'#282746',dark,gold,flow)
 ribbon(c,neck,75+59*flow,13,39-44*flow,t+1.6,mage?'#8240ad':'#971734',mage?'#612381':'#550e27',gold,flow)
 ribbon(c,neck,87+35*flow,17,26-46*flow,t,mage?'#ab5ce5':'#e92847',mage?'#572479':'#801226',mage?'#efbaff':'#ff8681',flow)
 const root=[neck[0]-12,neck[1]-24]
 for(let i=0;i<4;i++){
  ribbon(c,root,38+flow*26+i*7,9+i*1.6,18+i*6-flow*33,t*.9+i*.6,
   mage?'#352450':i%2?'#f7f5ff':'#eee7f5',mage?'#211831':'#a398b9',mage?'#805a99':'#fff',flow)
 }
}
function leg(c,r,b,f,far){
 const mage=r.mage
 bone(c,b[0],b[1])
 paint(c,'M-9 -4 Q-14 3 -8 24 L-6 41 Q0 47 7 41 L10 8 Q11 -8 -9 -4Z',mage?'#31264c':'#f3c9af')
 paint(c,'M-10 -3 L-10 13 8 10 10 -2Z',mage?'#39275a':dark)
 paint(c,'M-9 13 L9 10',null,gold,1.5)
 paint(c,'M-9 19 L9 16 6 40 Q2 47 -6 41Z',far?dark:'#282840')
 paint(c,'M-8 20 L-4 23 -4 40 -6 38Z',steel,null)
 paint(c,'M-9 19 L9 16',null,mage?gold:'#a9a0b7',1)
 c.restore()
 bone(c,b[1],b[2])
 paint(c,'M-6 -3 Q-11 5 -6 21 L-4 40 4 41 6 20 7 0Z',far?'#17152b':'#242338')
 paint(c,'M-5 4 Q-7 12 -2 31 L0 36 -1 18 2 6Z',steel,null)
 paint(c,'M-8 3 L-2 -6 8 -2 6 8 0 14Z',mage?'#482966':steel,gold,1.2)
 paint(c,'M-6 3 L0 -3 0 10Z',mage?'#b879fe':silk,null)
 paint(c,'M-5 37 L0 34 5 36 5 40 -5 40Z',gold)
 c.restore()
 c.save();c.translate(...b[2]);c.rotate(f[2]*rad)
 paint(c,'M-5 -2 L4 -3 Q7 3 16 5 L18 9 2 10 -2 7 -3 10 -7 10Z',far?dark:'#29253e')
 paint(c,'M-3 -1 Q5 6 14 6 L4 4 3 -2Z',steel,null)
 paint(c,'M0 9 L17 8',null,gold,.9);c.restore()
}
function body(c,r,p){
 const {mage,hip,pitch}=r
 c.save();c.translate(...hip);c.rotate(pitch)
 paint(c,'M-9 -47 Q-19 -41 -13 -24 L-10 -8 -16 7 -5 15 14 10 10 -15 Q20 -26 15 -37 L9 -46Z',mage?'#36204e':dark)
 paint(c,'M-9 -43 L-6 -26 -8 -13 -4 -6 -11 -7 -12 -24Z',mage?'#744694':steel,null)
 paint(c,'M-9 -42 L4 -35 10 -43 Q24 -28 12 -22 L10 -6 1 -5 -1 -26Z',white,gold,1.3)
 paint(c,'M0 -26 L13 -25 6 -21 3 -9Z',silk,null)
 paint(c,'M-5 -40 L2 -29 6 -28 12 -39 7 -37 3 -34Z',gold)
 paint(c,'M1 -20 L10 -23 M1 -15 L10 -18',null,'#b67b39',1.1)
 paint(c,'M-12 -7 L12 -11 14 -5 -12 0Z',dark,gold,1.3)
 paint(c,'M-11 -3 L1 -4 -17 29 -32 37 -25 18Z',mage?'#5c327e':white,gold,1.2)
 paint(c,'M-13 3 L-6 2 -24 28Z',mage?'#c279ee':silk,null)
 paint(c,'M0 -3 L11 -6 15 13 6 27 -3 19Z',mage?white:dark,gold,1)
 paint(c,'M-1 -1 L5 2 6 21Z',mage?silk:steel,null)
 gem(c,6,-7,4,mage?'#9b69f2':'#4bcdf9')
 paint(c,'M-6 -56 L5 -56 6 -44 -7 -44Z',skin)
 paint(c,'M-12 -52 Q-5 -45 11 -49 L10 -42 Q-4 -38 -14 -45Z',mage?'#4c2865':'#c11937')
 paint(c,'M-11 -50 Q-3 -45 9 -47',null,mage?gold:'#ff655c',1.5)
 if(p.route){paint(c,'M-9 -39 L-22 -46 -15 -31 -5 -24Z',gold);gem(c,-13,-36,3,'#40eefc')}
 c.restore()
}
function head(c,r,img){
 const mage=r.mage
 c.save();c.translate(...r.neck);c.rotate(r.pitch*.24-.045+(r.clip==='hurt'?-.23:0))
 // Original profile art is a rigid head attachment, in source-atlas coordinates.
 if(img.naturalWidth){
  if(mage){
   c.translate(-248*.475,-95*.475);c.scale(.475,.475)
   c.clip(new Path2D('M196 9 H298 V94 L268 96 246 88 221 103 196 89Z'))
   c.drawImage(img,192,6,109,102,192,6,109,102)
  }else{
   c.translate(-264*.51,-137*.51);c.scale(.51,.51)
   c.clip(new Path2D('M230 65 L250 54 310 56 310 134 268 139 222 115Z'))
   c.drawImage(img,218,49,97,96,218,49,97,96)
  }
 }
 c.restore()
}
function arm(c,r,b,near){
 const mage=r.mage
 bone(c,b[0],b[1])
 paint(c,'M-7 0 L-6 25 Q1 35 6 26 L8 0Z',mage?'#41255c':dark)
 paint(c,'M-6 10 L-3 23 0 22 -1 6Z',mage?'#9049b2':steel,null)
 paint(c,'M-7 20 L6 24',null,gold,1.5)
 paint(c,'M-11 8 Q-12 -10 -1 -11 Q9 -10 12 4 L6 10 -1 13Z',mage?'#582f7b':silk,gold,1.5)
 paint(c,'M-10 5 Q-8 -10 1 -9 L8 -3 -2 -1Z',mage?'#9f66ca':white,null)
 if(near)gem(c,0,2,4,mage?'#bf76ff':'#e3b258')
 c.restore()
 bone(c,b[1],b[2])
 paint(c,'M-5 -2 Q-9 5 -4 27 L4 27 7 4 3 -3Z',dark)
 paint(c,'M-6 7 L0 1 7 5 4 21 -3 23Z',mage?'#4b355e':white,gold,1.1)
 paint(c,'M-4 8 L1 3 -1 17Z',mage?'#b58ce3':silk,null)
 paint(c,'M-5 23 L5 22',null,gold,2)
 c.restore()
}
function grip(c,b,mage){
 c.save();c.translate(...b[2]);c.rotate(Math.atan2(b[2][1]-b[1][1],b[2][0]-b[1][0]))
 paint(c,'M-4 -4 L3 -6 7 -3 6 5 0 6 -5 3Z',mage?skin:dark)
 paint(c,'M0 -4 L5 -3 M1 -1 L6 0 M1 2 L5 3',null,mage?'#bf8460':steel,1)
 c.restore()
}
function weapon(c,r,p,back){
 c.save();c.translate(...(back?r.other:r.arm)[2]);c.rotate(back?(r.clip==='dance'&&r.v[6]>35?.06:-2.8+r.v[2]*.008):r.a)
 const mage=r.mage
 paint(c,'M-17 -2 L16 -3 16 3 -17 2Z',dark,gold)
 gem(c,-16,0,3,mage?'#ca79fe':'#40eeff')
 if(mage){
  paint(c,'M11 -3 L37 -3 40 -13 48 -8 38 0 48 9 38 13 34 4 12 3Z','#966036',light)
  paint(c,'M16 0 H39',null,gold,2)
  paint(c,'M38 0 L48 -8 62 0 49 8Z','#aa5dff','#ffe2fc',1.2)
  paint(c,'M42 0 L50 -6 59 0 51 3Z','#f1beff',null)
  if(p.route==='ruin'){
   for(let i=0;i<5;i++){
    const u=i*Math.PI*.4+r.clock*.04
    gem(c,49+Math.cos(u)*16,Math.sin(u)*16,3,['#ff6a46','#52eaff','#cb63ff','#fff8b6','#464076'][i])
   }
  }
  if(p.route==='orbit'){c.strokeStyle='#ffde9a';c.lineWidth=1.5;c.beginPath();c.ellipse(49,0,17,17,0,0,7);c.stroke()}
 }else{
  if(p.route==='twin')c.scale(.74,.85)
  if(p.route==='heavy')c.scale(1.16,1.75)
  const hue=p.route==='heavy'?'#ff8b38':p.route==='twin'?'#a78dff':'#39ddff'
  paint(c,'M13 -7 L34 -6 37 -4 83 -4 97 0 78 5 31 6 22 9 13 6Z',hue,'#152c58',1.4)
  paint(c,'M18 -6 L28 -11 46 -6 34 -5 27 -3Z',light,gold)
  paint(c,'M15 -1 L58 -2 88 0 56 1 32 4Z','#29517f',null)
  paint(c,'M13 -5 L82 -3 97 0 28 0Z','#f4ffff',null)
  paint(c,'M15 5 L79 3 30 1Z','#4586c8',null)
  paint(c,'M11 0 L6 -15 16 -9 18 -4 35 0 18 4 16 9 6 15Z',gold,ink)
  paint(c,'M9 -11 L20 0 9 11 14 1Z',light,null)
  gem(c,17,0,4,hue)
  if(p.cast)paint(c,'M27 1 L62 -1 98 0 63 2Z','#ffffff',hue,1.3)
 }
 c.restore()
}
export function drawRig(c,r,p,img){
 c.save();c.lineJoin='round';c.lineCap='round'
 cloak(c,r)
 leg(c,r,r.back,r.feet[1],true)
 arm(c,r,r.other,false)
 if(p.route==='twin')weapon(c,r,p,true)
 grip(c,r.other,r.mage)
 leg(c,r,r.front,r.feet[0],false)
 body(c,r,p);head(c,r,img)
 arm(c,r,r.arm,true);weapon(c,r,p,false);grip(c,r.arm,r.mage)
 c.restore()
}
