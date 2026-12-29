import {skills} from '/config/game.js'
// Original vector effects. Reuse radial gradients and engraved seals across
// all casts. Time is in seconds or normalized to [0,1], never render frames.
const {PI,sin,cos,min,max}=Math,tau=PI*2
export const clamp=t=>max(0,min(1,t))
export const palette={
 jade:['#063955','#20eaac','#eeffcd'],blood:['#550834','#ff215c','#ffdfbb'],
 ice:['#1450c5','#35e6ff','#deffff'],fire:['#a11c46','#ff7928','#fff5ac'],
 blade:['#2037bb','#18cfff','#edffff'],mage:['#511ab4','#c47bff','#ffdbff'],
 gold:['#b34517','#ffc047','#fffcd6'],void:['#331186','#7750ff','#ffe7ca']
}
export function school(k,i,route){
 if(skills[k]?.art==='ruin')return i?'fire':'ice'
 if(skills[k]?.art==='twin')return 'blade'
 const fx=skills[k]?.fx
 if(fx)return ({shadow:'blood',arrow:'blood',beam:'blade',gun:'gold',jade:'jade',storm:i===1?'ice':'fire',heal:'jade',holy:'gold',earth:'gold',void:'void'})[fx]||'blade'
 if(k==='storm')return i===1?'ice':'fire'
 if(['supernova','vortex'].includes(k))return 'void'
 if(k==='flare')return 'fire'
 if(k==='mirror'||k==='frost')return 'ice'
 if(k==='spark'||k==='dance'||route==='twin'&&k!=='eclipse')return 'mage'
 if(k==='crush'||k==='plunge'||route==='heavy'&&k!=='eclipse')return 'gold'
 return 'blade'
}
const textures=new Map()
function texture(id,size,draw){
 if(!textures.has(id)){
  const cv=document.createElement('canvas');cv.width=cv.height=size
  const q=cv.getContext('2d',{willReadFrequently:true})
  q.translate(size/2,size/2);draw(q)
  cv.addEventListener('contextlost',()=>{if(textures.get(id)===cv)textures.delete(id)})
  textures.set(id,cv)
 }
 return textures.get(id)
}
export function glow(c,x,y,w,h,key,a=1){
 const img=texture('g'+key,128,q=>{
  const [ink,mid,hi]=palette[key],g=q.createRadialGradient(0,0,0,0,0,64)
  for(const [t,col] of [[0,hi],[.09,mid+'d9'],[.28,mid+'76'],[.63,ink+'40'],[1,ink+'00']])g.addColorStop(t,col)
  q.fillStyle=g;q.fillRect(-64,-64,128,128)
 })
 c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter'
 c.drawImage(img,x-w,y-h,w*2,h*2);c.restore()
}
// A rotating four-point glint is the same shape at every angle. Rasterise
// its two bevels once per palette and reuse them across all town lamps,
// dust, water drops and weapon flashes. Keep the additive halo separate.
export function star(c,x,y,r,key,angle=0){
 if(r<=.014)return
 const size=r<12?48:144
 const shape=texture('spark'+size+key,size,q=>{
  const [,mid,hi]=palette[key],R=size*.473
  for(let i=0;i<2;i++){
   q.fillStyle=i?hi:mid;q.beginPath();q.moveTo(0,-R)
   for(let j=0;j<4;j++){q.bezierCurveTo(.075*R,-.12*R,.1*R,-.055*R,R,0);q.rotate(PI/2)}
   q.fill();q.scale(.62,.95);q.rotate(.025)
  }
 })
 c.save();c.translate(x,y);c.rotate(angle)
 glow(c,0,0,r*.86,r*.86,key)
 const extent=r/.946
 c.drawImage(shape,-extent,-extent,2*extent,2*extent)
 c.restore()
}
function ring(c,r,w,color,start=0,end=tau){
 c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,start,end);c.stroke()
}
export function seal(c,x,y,r,key,theta,tilt=1){
 const img=texture('r'+key,512,q=>{
  const [ink,mid,hi]=palette[key]
  q.fillStyle=ink+'49';q.beginPath();q.arc(0,0,227,0,tau);q.fill()
  for(const size of [115,174,181,206,222,228])ring(q,size,size===222?4:1.6,size%2?mid:hi)
  for(let i=0;i<96;i++){
   q.rotate(tau/96)
   q.fillStyle=i%4?mid:hi;q.fillRect(-1,211,2,i%4?5:10)
  }
  for(let i=0;i<12;i++){
   q.rotate(tau/12);ring(q,234,3,mid,.05,.41)
   q.strokeStyle=hi;q.lineWidth=1.6
   q.beginPath();q.moveTo(0,-174);q.lineTo(151,87);q.lineTo(-151,87);q.closePath()
   if(i<4)q.stroke()
   q.beginPath();q.moveTo(0,-94);q.quadraticCurveTo(-65,-142,0,-169);q.quadraticCurveTo(65,-142,0,-94);q.stroke()
   q.beginPath();q.moveTo(0,-249);q.lineTo(9,-219);q.lineTo(0,-195);q.lineTo(-9,-219);q.closePath()
   q.fillStyle=ink;q.fill();q.stroke()
   q.fillStyle=hi;q.fillRect(-2,-231,4,19)
   for(let j=0;j<4;j++){
    q.save();q.rotate(.108*(j+1));q.beginPath();q.moveTo(-5,-200);q.lineTo(1,-187);q.lineTo(5,-199);q.lineTo(-3,-193);q.stroke();q.restore()
   }
  }
 })
 // Pre-filter small seals once. Thin moving lines otherwise sparkle at
 // the edge of a tilted circle, especially on scaled mobile canvases.
 const layer=r<=92?texture('mini'+key,128,q=>{
  q.imageSmoothingQuality='high';q.drawImage(img,-64,-64,128,128)
 }):img
 c.save();c.translate(x,y);c.scale(1,tilt);c.rotate(theta);c.drawImage(layer,-r,-r,r*2,r*2);c.restore()
}
const swoop=new Path2D('M-122 -92 C12 -126 160 -74 155 -7 C153 69 36 114 -142 88 Q19 94 93 29 C176 -43 34 -97 -122 -92Z')
const edge=new Path2D('M-128 -92 C54 -126 163 -69 155 -5 C150 76 5 113 -145 88 C-6 102 139 60 145 -8 C152 -69 42 -121 -128 -92Z')
const inner=new Path2D('M-30 -79 C122 -70 142 -8 91 37 Q68 57 20 69 Q138 18 98 -34 Q66 -69 -30 -79Z')
export function crescent(c,x,y,rx,ry,angle,key,flip){
 const [ink,mid,hi]=palette[key]
 c.save();c.translate(x,y);c.rotate(angle);c.scale(rx/155,(flip?-1:1)*ry/100)
 const wash=c.createLinearGradient(-115,0,160,0)
 wash.addColorStop(0,ink+'00');wash.addColorStop(.52,ink+'ac');wash.addColorStop(.86,mid+'ec');wash.addColorStop(1,hi)
 c.fillStyle=wash;c.fill(swoop)
 c.fillStyle=mid;c.fill(inner)
 c.strokeStyle=mid;c.lineWidth=1.3;c.stroke(edge)
 c.fillStyle=hi;c.fill(edge);c.scale(1.055,1.08);c.globalAlpha*=.68;c.fill(edge)
 c.restore()
}
export function cut(c,x,y,r,angle,key,w=1){
 c.save();c.translate(x,y);c.rotate(angle)
 const [ink,mid,hi]=palette[key]
 glow(c,0,0,r,w*61,key,.9)
 for(const [color,h,len] of [[ink+'bb',16,1],[mid,8,.95],[hi,3,1.12]]){
  c.fillStyle=color;c.beginPath();c.moveTo(-r*len,0);c.lineTo(-r*.21,h*w);c.lineTo(r*len,0);c.lineTo(.23*r,-h*w);c.fill()
 }
 c.restore()
}
export function shards(c,u,key,seed,count,power=1){
 const [ink,mid,hi]=palette[key],t=1-(1-u)**3
 c.save();c.globalAlpha*=1-u*u
 for(let i=0;i<count;i++){
  const a=i*2.399+seed,d=(19+t*(62+((i*137)%183)))*power
  const x=cos(a),y=sin(a)*.75,l=(6+i%4*11)*(1-u)*power,w=1+i%3
  const px=x*d,py=y*d+u*u*73
  c.fillStyle=i%3===0?hi:i%3===1?mid:ink;c.beginPath()
  c.moveTo(px+x*l,py+y*l);c.lineTo(px-y*w,py+x*w);c.lineTo(px-x*l*.44,py-y*l*.44);c.lineTo(px+y*w,py-x*w);c.fill()
 }
 c.restore()
}
export function meteor(c,x,y,r,key,t){
 c.save();c.translate(x,y);c.rotate(.43)
 const [ink,mid,hi]=palette[key]
 for(let i=-3;i<=3;i++){
  const d=i*r*.26
  c.beginPath();c.moveTo(d-r*.24,0);c.lineTo(d*1.6,-r*(4+sin(i*4+t*8)*2));c.lineTo(d+r*.26,0)
  c.fillStyle=i%2?mid+'6d':hi+'94';c.fill()
 }
 glow(c,0,0,r*2.3,r*2.3,key)
 c.fillStyle='#140c38';c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 ring(c,r,4,hi);ring(c,r*.83,6,mid,t*7,t*7+4.9)
 c.rotate(t*2);seal(c,0,0,r*1.31,key,-t*3)
 star(c,0,0,r*1.45,'gold',-.38)
 c.restore()
}
export function eruption(c,u,key,reach,low){
 const ice=key==='ice',count=low?6:9
 const [ink,mid,hi]=palette[key]
 for(let i=0;i<count;i++){
  const t=clamp((u-i*.019)*1.23)
  if(t===0||t===1)continue
  const x=reach*(i+.48)/count,h=(96+88*(.55+.45*sin(i*9.3)))*min(1,t*5)*(1-t**3)
  c.save();c.translate(x,0);c.rotate(.15+sin(i*2)*.21)
  const w=h*.17
  const g=c.createLinearGradient(0,0,0,-h);g.addColorStop(0,mid);g.addColorStop(.45,ink+'de');g.addColorStop(1,mid+'a8')
  c.fillStyle=g;c.beginPath();c.moveTo(-w,0)
  if(ice||key==='gold'){c.lineTo(-w*.8,-h*.54);c.lineTo(w*.44,-h);c.lineTo(w,-h*.38)}
  else{c.bezierCurveTo(-w*2,-h*.6,w*1.6,-h*.53,-w*.35,-h);c.quadraticCurveTo(w*1.8,-h*.56,w,-h*.27)}
  c.lineTo(w,0);c.fill();c.strokeStyle=mid;c.lineWidth=1.2;c.stroke()
  c.fillStyle=hi;c.beginPath();c.moveTo(-w*.74,-3);c.lineTo(w*.32,-h*.91);c.lineTo(w*.18,-h*.41);c.lineTo(w*.56,-h*.42);c.lineTo(0,0);c.fill()
  if(!low&&i%2===0)star(c,-w,-h*.65,12,key,t)
  c.restore()
 }
 glow(c,reach/2,0,reach*.68,62,key)
}
