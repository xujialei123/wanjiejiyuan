import {glow,star,seal,cut,palette} from './astral.js'
const paths=new Map()
const familiars=new Image(),tracks=new Map()
familiars.fetchPriority='low'
familiars.src=new URL('client/media/spirits.webp?v=140',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
const kinds=['fox','deer','eagle','rock','turret','drone']
function companion(c,q,t,key,low){
 const id=kinds.indexOf(q.kind)
 if(id<0||!familiars.naturalWidth||!familiars.complete)return false
 let a=tracks.get(q.id)
 if(!a||t-a.t>350||q.ttl>a.life){
  if(tracks.size>=64)tracks.delete(tracks.keys().next().value)
  a={x:q.x,z:q.z,t,cycle:0,cd:q.cd,shot:-1000,last:-1000}
  tracks.set(q.id,a)
 }
 const d=Math.hypot(q.x-a.x,q.z-a.z)
 if(d>.25)a.last=t
 if(q.cd>a.cd&&q.cd>6)a.shot=t
 a.cycle=(a.cycle+Math.min(d,21)/92)%1
 a.x=q.x;a.z=q.z;a.t=t;a.cd=q.cd;a.life=q.ttl
 const flying=id===2||id===5,age=t-a.shot
 const n=age<200?27+Math.floor(age/40):q.cd>0&&q.cd<=4?24+Math.floor((4-q.cd)*.72):
  flying?Math.floor(t/39)%16:t-a.last<90?Math.floor(a.cycle*16):16+Math.floor(t/138)%8
 const y=[-71,-68,-49,-73,-91,-47][id]
 const size=[.83,.82,.87,.95,.91,.81][id]
 c.scale(size,size)
 if(!low)glow(c,0,y+49,61,44,key,.31)
 c.drawImage(familiars,n%16*128,(id*2+(n>>4))*96,128,96,-64,y,128,96)
 if(age<132)star(c,id>=4?40:28,y+49,17*(1-age/132),key,t*.014)
 return true
}
function part(c,path,color,stroke='#171b3e'){
 if(!paths.has(path))paths.set(path,new Path2D(path))
 c.fillStyle=color;c.fill(paths.get(path));c.strokeStyle=stroke;c.lineWidth=1.1;c.stroke(paths.get(path))
}
const pearl='#fffad5',ink='#152347',gold='#ffd38a'
export function familiar(c,q,t,low){
 const k=q.kind,flap=Math.sin(t*.015),turn=t*.004
 const key=({deer:'ice',eagle:'mage',turret:'gold',drone:'blade',fox:'fire',trap:'blood',field:'gold'})[k]||'jade'
 const [dark,mid,high]=palette[key]
 c.save();c.translate(q.x,480+q.z-q.h);c.scale(q.face,1)
 if(companion(c,q,t,key,low)){c.restore();return}
 if(k==='field'||k==='trap'){
  const r=k==='field'?177:86
  seal(c,0,0,r,key,turn,.33);glow(c,0,0,r,48,key,.65)
  for(let i=0;i<5;i++)star(c,Math.sin(i*4+turn)*r*.77,-16-((t*.074+i*15)%68),6,key)
 }else if(k==='turret'||k==='drone'){
  c.translate(0,k==='drone'?flap*6:-17)
  if(k==='turret')part(c,'M-23 16L-13 0 11 0 25 16H13L0 8 -14 16Z',ink,gold)
  else part(c,'M-25 -14L-35 -22 -21 8 18 9 35 -20 16 -10Z',mid,ink)
  part(c,'M-21 -10L-12 -22 8 -22 18 -17 44 -16 44 -6 21 -4 13 3 -12 3Z',ink,gold)
  part(c,'M-11 -18H8L15 -12 2 -10 -3 1 -12 -3Z',mid)
  glow(c,35,-11,25,11,'blade')
  star(c,0,-10,11,'blade',turn)
 }else{
  c.translate(0,k==='eagle'?flap*7:-31+flap*4)
  if(k==='eagle'){
   for(const f of [-1,1]){
    c.save();c.rotate(f*(.74+.46*flap))
    part(c,'M6 3 Q-19 -30 -66 -14 L-29 -9 -52 -3 -12 4 7 11Z',dark,mid)
    part(c,'M-55 -13 Q-15 -25 4 3 L-26 -8Z',high);c.restore()
   }
   part(c,'M-37 12L5 -12 29 -6 37 2 22 0 7 11Z',mid,pearl)
  }else if(k==='rock'){
   for(let i=-1;i<=1;i++){
    c.save();c.translate(i*26,Math.abs(i)*10);c.rotate(i*.3)
    part(c,'M-15 -21L5 -28 18 -12 12 16 -10 18 -18 2Z',ink,mid)
    part(c,'M-11 -17L4 -24 13 -15 -3 0Z',dark,gold);c.restore()
   }
   star(c,0,-7,15,key)
  }else{
   if(k==='fox')for(let i=-1;i<=1;i++){
    c.save();c.rotate(i*.5+flap*.22)
    part(c,'M-9 5Q-55 14 -68 -29 Q-56 -17 -41 -23 Q-21 -27 -9 5Z',mid,pearl)
    part(c,'M-68 -29Q-57 -16 -40 -23L-49 -15 -33 -11Z',pearl,dark);c.restore()
   }
   part(c,'M-25 7L-29 28 -21 28 -13 10 5 10 16 28 21 28 17 2 26 -6 36 -8 23 -16 15 -34 9 -15 -9 -11 -23 -8Z',mid,pearl)
   part(c,'M-24 -6L11 -14 22 -6 8 6 -14 6Z',dark,mid)
   part(c,'M4 -7L9 10 26 -4 30 -9 16 -7Z',pearl,gold)
   if(k==='deer')part(c,'M17 -17L2 -30 -5 -52 5 -40 8 -58 10 -36 21 -49 12 -29 25 -17Z',gold,high)
   star(c,21,-12,6,key)
  }
  if(!low)glow(c,0,0,57,51,key,.45)
 }
 c.restore()
}
export function arts(c,s,i,u,low,key){
 const x=s.reach*.52,w=s.reach,fx=s.fx,arc=1-(1-u)**3,final=s.ultimate&&i===s.frames.length-1
 const power=final?1.5:1
 if(fx==='gun'||fx==='beam'||fx==='arrow'){
  const angle=s.ultimate&&!final?.13*(i-1):0
  cut(c,x+48,-7,w*.52,angle,key,(fx==='beam'?2.1:1)*power*(1-u))
  star(c,124,-4,52*(1-u),key,.1)
  if(fx==='beam'||final){
   for(let j=0;j<4;j++)seal(c,141+arc*w*.53+j*50,-8,66*(1-u*.6),key,arc*2+j,.95)
   if(final)for(let j=0;j<6;j++)cut(c,77+j*71,-110,200,-1.23,key,1-u)
  }
 }else if(fx==='holy'||fx==='heal'){
  const n=final?5:3
  seal(c,x,65,w*.6,key,u,.29)
  for(let j=0;j<n;j++){
   const h=(final?307:155)*(1-u*.44),d=(.55+j)*w/n
   glow(c,d,67-h*.5,46,h,key,.77)
   cut(c,d,53-h*.53,h*.7,1.57,key,1-u)
   star(c,d,52-h*.81,33*power*(1-u),key)
  }
 }else if(fx==='jade'){
  for(let j=0;j<(final?5:3);j++){
   const a=j*2.39+u*5,d=arc*x*.75
   const y=-13+Math.sin(a)*d*.55
   cut(c,x+Math.cos(a)*d,y,79,a+1,key,.64)
   star(c,x+Math.cos(a)*d,y,39*(1-u),key,a)
  }
  seal(c,x,0,140*power*(.35+arc*.8),key,2*u)
 }else return false
 return true
}
