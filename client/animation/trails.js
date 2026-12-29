import {seal,glow,star,school,palette,clamp} from './astral.js'
import {socket,sweepPath} from './weaponlight.js'
import {skills} from '/config/game.js'
const {sin,cos,hypot,min,max,PI,abs}=Math
function ribbon(c,points,width,color,offset=0){
 c.beginPath()
 for(let pass=0;pass<2;pass++){
  let prevX,prevY
  for(let i=0;i<points.length;i++){
   const q=points[pass?points.length-1-i:i],k=offset+pass*q.fade*width
   const x=q.X+(q.x-q.X)*k,y=q.Y+(q.y-q.Y)*k
   if(!i)c.lineTo(x,y)
   else c.quadraticCurveTo(prevX,prevY,(prevX+x)*.5,(prevY+y)*.5)
   prevX=x;prevY=y
  }
  c.lineTo(prevX,prevY)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
function glint(c,x,y,dx,dy,w,h,ink){
 c.beginPath();c.moveTo(x+w*dx,y+w*dy)
 c.lineTo(x-h*dy,y+h*dx);c.lineTo(x-w*dx*.67,y-w*dy*.67)
 c.lineTo(x+h*dy,y-h*dx);c.closePath();c.fillStyle=ink;c.fill()
}
function edge(c,r,off,key,wide,cheap){
 const path=sweepPath(r,off,wide?4.1:off?2.45:3.34,cheap?7:13)
 if(path.length<2)return
 // Terminate at a reversal. A return stroke must not fold the ribbon
 // through the previous stroke or draw bright self-intersecting triangles.
 for(let i=path.length-2;i>0;i--){
  const a=path[i-1],b=path[i],d=path[i+1]
  if((b.X-a.X)*(d.X-b.X)+(b.Y-a.Y)*(d.Y-b.Y)<0){
   path.splice(0,i)
   for(let j=0;j<path.length;j++)path[j].fade*=min(1,j/3)
   break
  }
 }
 const [dark,tint,hot]=palette[key]
 const first=path[0],last=path.at(-1),center=path[path.length>>1]
 const travel=hypot(center.X-first.X,center.Y-first.Y)+hypot(last.X-center.X,last.Y-center.Y)
 if(travel<1.4)return
 c.save()
 c.globalAlpha*=min(1,travel/34)*(off?.74:1)
 const width=wide?.85:off?.53:.68
 const wash=c.createLinearGradient(first.X,first.Y,last.X,last.Y)
 wash.addColorStop(0,dark+'07');wash.addColorStop(.51,dark+'b4');wash.addColorStop(1,tint+'88')
 ribbon(c,path,width,wash)
 ribbon(c,path,.32,tint+'95')
 ribbon(c,path,.063,hot)
 if(!cheap){
  for(let i=1;i<path.length;i+=3){
   const q=path[i],k=q.fade*(wide?43:32)+7
   glow(c,q.X,q.Y,k,k,key,.53)
  }
  ribbon(c,path,.015,tint+'ea',-.064)
  ribbon(c,path,.018,hot+'96',.218)
  for(let i=2;i<path.length-1;i+=3){
   const q=path[i],a=path[i-1]
   const dx=q.X-a.X,dy=q.Y-a.Y,k=1/(hypot(dx,dy)||1),d=2+(i*5)%11
   glint(c,q.X-.09*(q.x-q.X)-dy*k*d,q.Y-.09*(q.y-q.Y)+dx*k*d,dx*k,dy*k,3+i*.42,.97,i%2?hot:tint)
  }
  glow(c,last.X,last.Y,wide?31:21,wide?31:21,key,.78)
 }
 c.restore()
}
// The bore, the ring and the bolt travel with the weapon even during
// recoil. The projectile itself is still drawn by the game event layer.
function muzzle(c,r,key,t,dt,bolt,beam,cheap){
 const {x,y,dx,dy}=socket(r,bolt?107:111.4)
 const [,tint,hot]=palette[key]
 const fade=clamp(1-abs(dt)/(dt<0?3.7:6))
 if(fade<=0)return
 const age=clamp(dt/6),radius=(bolt?22:beam?34:27)*(1-.59*age)
 const k=hypot(dx,dy),l=k||1
 c.save();c.translate(x,y)
 c.globalAlpha*=fade
 glow(c,0,0,radius*1.93,radius*1.93,key)
 c.rotate(Math.atan2(dy,dx));c.globalCompositeOperation='lighter'
 if(dt>=0){
  const reach=(beam?83:bolt?66:49)*max(.23,k)*(1-age)
  for(const s of [-1,1]){
   c.fillStyle=tint+'ac';c.beginPath();c.moveTo(-2,0)
   c.quadraticCurveTo(reach*.19,radius*s*.73,reach*.66,radius*s*(bolt?.32:.49))
   c.lineTo(reach*.36,radius*s*.16);c.lineTo(reach,0);c.fill()
  }
  glint(c,reach*.32,0,1,0,reach*.77,beam?6.3:3.6,hot)
  if(!cheap){
   for(let j=0;j<7;j++){
    const a=sin(j*3.59+1.6)*.94,d=9+age*(20+j*4.34)
    glint(c,d*cos(a)*l,d*sin(a),cos(a),sin(a),4.15*(1-age),1,j%2?hot:tint)
   }
  }
 }
 if(!cheap||beam){
  c.translate(max(0,age*19)*k,0)
  c.scale(max(.19,1-.74*k),1)
  c.lineWidth=beam?2.2:1.55
  c.strokeStyle=hot
  c.beginPath();c.arc(0,0,radius*(.42+.68*age),0,2*PI);c.stroke()
  c.rotate(t*.129)
  for(let i=0;i<6;i++){
   c.rotate(PI/3)
   glint(c,radius*.92,0,1,0,bolt?7.2:4.7,1.3,i%2?tint:hot)
  }
 }
 c.restore()
}
function focus(c,p,r,key,t,dt,s,cheap){
 const pact=p.job==='soul'
 const {x,y}=socket(r,pact?33:61)
 const charge=clamp(t/s.frames[0]),end=s.frames.at(-1)
 if(t>end+6)return
 const flash=clamp(1-abs(dt)/4)
 const size=(s.ultimate?50:pact?29:p.cast.id==='spark'?25:38)+flash*6
 const scale=.48+charge*.52
 c.save();c.translate(x,y)
 c.globalAlpha*=clamp((end+6-t)/6)
 c.scale(scale,scale)
 glow(c,0,0,size*1.98,size*1.98,key)
 seal(c,0,0,size,key,t*(pact?-.074:.094),pact?.87:1)
 star(c,0,0,size*(.39+flash*.18),key,t*.113)
 if(!cheap){
  const [,mid,hi]=palette[key],count=pact?5:3
  for(let i=0;i<count;i++){
   const a=i*PI*2/count-t*.093,b=a+(pact?1.22:.26),d=size*(.87+.28*flash+.14*sin(i*3+t*.128))
   const ca=cos(a),sa=sin(a)
   glint(c,ca*d,sa*d,cos(b),sin(b),pact?8:6,2.1,i%2?mid:hi)
   glint(c,ca*(d+8),sa*(d+8),ca,sa,3.8,1.09,hi)
  }
 }
 c.restore()
}
export function trail(c,p,r,cheap=false){
 if(!p.cast||!p.hp||p.stun)return
 const {t,id}=p.cast,s=skills[id]
 if(!s?.frames?.length)return
 let index=0
 for(let i=1;i<s.frames.length;i++)if(abs(t-s.frames[i])<abs(t-s.frames[index]))index=i
 const dt=t-s.frames[index]
 const shade=p.job==='shade',sun=p.job==='saint',bolt=p.route==='trapper'
 const twin=p.route==='twin',wide=p.route==='heavy'||sun
 const key=school(id,index,p.route)
 if(s.charge&&p.cast.charge&&t===s.hold){
  const hand=socket(r,0),amount=clamp(p.cast.charge/s.charge)
  c.save();c.translate(hand.x,hand.y);c.rotate(r.clock*.11)
  glow(c,0,0,48+61*amount,48+61*amount,'gold');seal(c,0,0,32+26*amount,'gold',-.12*r.clock)
  c.strokeStyle='#ffe0a2';c.lineWidth=3;c.beginPath();c.arc(0,0,24,0,PI*2*amount);c.stroke()
  c.restore()
 }
 if(r.mage)return focus(c,p,r,key,t,dt,s,cheap)
 if(p.job==='tech'||bolt)return muzzle(c,r,key,t,dt,bolt,s.fx==='beam'||s.ultimate,cheap)
 const end=socket(r,sun?72:hypot(r.tip[0]-r.arm[2][0],r.tip[1]-r.arm[2][1]))
 const healing=sun&&(s.fx==='heal'||s.art==='priest'),shield=sun&&(s.art==='guard'||id==='aegis')
 if(s.ultimate||id==='crush'||p.star===100)glow(c,end.x,end.y,39,39,key)
 if(healing||shield){
  const target=shield?socket(r,7,true):end
  const size=clamp(t/s.frames[0])*clamp((s.frames.at(-1)+6-t)/6)
  if(size>.01){
   glow(c,target.x,target.y,61*size,61*size,key)
   seal(c,target.x,target.y,(shield?48:38)*size,key,t*.072,shield?1.08:.87)
   star(c,target.x,target.y,14*size,key,-t*.07)
  }
  return
 }
 if(dt< -2.7||dt>6)return
 c.save()
 c.globalAlpha*=min(1,(6-dt)/4,(dt+2.7)/1.52)
 c.globalCompositeOperation='lighter'
 if(r.clip==='thrust'){
  c.translate(end.x,end.y);c.rotate(Math.atan2(end.dy,end.dx))
  c.scale(max(.27,hypot(end.dx,end.dy)),1)
  const [,mid,hi]=palette[key]
  for(const side of [-1,1]){
   c.fillStyle=mid+'bd';c.beginPath();c.moveTo(20,0);c.lineTo(-115,side*15);c.lineTo(-47,side*3);c.fill()
  }
  glint(c,-16,0,1,0,45,2.65,hi)
 }else{
  edge(c,r,false,twin?'mage':key,wide,cheap)
  if(twin||shade)edge(c,r,true,twin?'blade':'fire',false,cheap)
  if(sun){
   const size=clamp((dt+3)/3)*clamp((6-dt)/6)
   glow(c,end.x,end.y,49,49,key,.78)
   if(!cheap)seal(c,end.x,end.y,19+size*10,key,-t*.104)
   star(c,end.x,end.y,21*size,key,t*.104)
  }
 }
 c.restore()
}
