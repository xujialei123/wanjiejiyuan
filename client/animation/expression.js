// Landmarks measured on the original 192px character tiles. The facial
// material is evaluated before projection, so it follows depth and head tilt.
import {guides as hero} from './materials.js'
const profile=[
 [151,139,133,101,0,9],[341,120,322,76,0,9],
 [535,131,522,89,0,10],[141,142,123,104,0,10]
]
const targets=new WeakMap()
const {min,max,sin,PI}=Math
function prepare(src,key,cell){
 const n=src.n,cv=document.createElement('canvas')
 cv.width=cv.height=n
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 const orig=new ImageData(new Uint8ClampedArray((src.pixels||src.texels).buffer),n,n)
 const side=!!cell
 let [x,y,ex,ey,ex2,r=14]=side?profile[key-6]:hero[key]
 if(side){
  const k=1086/576
  x=(x*k-cell[0])*n/cell[2];ex=(ex*k-cell[0])*n/cell[2]
  y=((384+y)*k-cell[1])*n/cell[3];ey=((384+ey)*k-cell[1])*n/cell[3]
  r*=n/192
 }
 const result={ctx,orig,n,x,y,r,side,ex,ey,ex2}
 targets.set(src,result)
 return result
}
export function perform(src,key,cell,face,clock){
 const {ctx:c,orig,n,x,y,r,side,ex,ey,ex2}=targets.get(src)||prepare(src,key,cell)
 if(c.isContextLost?.())return src
 const {jaw=0,wide=0,mood=0,accent=0}=face
 const phase=(clock/60+key*.48)%3.73
 const blink=face.blink??(phase<.176?sin(PI*phase/.176)**2:0)
 const h=Math.min(1,Math.max(0,jaw)),smile=mood*2.7
 // A cached GPU canvas can be discarded between scenes. Rehydrate from
 // the original immutable pixels on every speech frame. The two eyes and
 // the mouth occupy disjoint rectangles on this one software surface.
 c.putImageData(orig,0,0)
 const base=c.canvas
 // The temples stay fixed. Move eyelids and inner brows only.
 for(const e of [ex,ex2]){
  if(!e)continue
  const w=side?13:14,d=side?1:e<x?1:-1
  const emotion=accent*2.9+Math.abs(mood)*1.6
  c.save()
  c.beginPath();c.ellipse(e,ey-4,w+2,15,0,0,2*PI);c.clip()
  c.translate(e,ey+1)
  c.transform(1,d*(mood*.116-accent*.095),0,1-blink*.85,0,0)
  c.drawImage(base,e-w-2,ey-20,2*w+4,40,-w-2,-21-mood*1.1,2*w+4,40)
  c.restore()
  if(blink>.5){
   c.fillStyle=side?(key===7?'#da9367':'#f6c5a6'):['#f6c5a6','#f3be93','#cf9371','#995b45'][src.tone||0]
   c.beginPath();c.ellipse(e,ey,w,7,0,0,PI*2);c.fill()
   c.strokeStyle='#422438';c.lineWidth=2.2
   c.beginPath();c.moveTo(e-w,ey);c.quadraticCurveTo(e,ey+6,e+w,ey-1);c.stroke()
  }
  if(emotion>.12){
   c.strokeStyle='rgba(62,29,39,'+Math.min(.7,emotion*.18)+')';c.lineWidth=1.6
   c.beginPath();c.moveTo(e-10*d,ey-11);c.quadraticCurveTo(e,ey-16-emotion*.5,e+10*d,ey-9-emotion);c.stroke()
  }
 }
 // Reconstruct lip surface from adjacent skin. Open the jaw, then shape
 // the corners, teeth and lower lip independently for rounded vowels.
 if(face.blink===undefined){
 const lift=h*(side?9:10),w=r*(.84+.19*wide-.23*h*(1-wide))
 c.save();c.translate(x,y)
 c.beginPath();c.ellipse(0,0,r+1.6,4.4,0,0,2*PI);c.clip()
 c.drawImage(base,x-r-1,y-7,r*2+2,3,-r-1,-5,r*2+2,10);c.restore()
 c.save();c.translate(x+(side?1.2:0),y-1.6*h)
 c.lineJoin='round';c.lineCap='round'
 c.beginPath();c.moveTo(-w,-smile)
 c.quadraticCurveTo(-w*.1,-h*1.8,w,-smile*.65)
 c.quadraticCurveTo(0,lift*1.9+1,-w,-smile)
 c.fillStyle='#62202b';c.fill()
 c.lineWidth=1.15;c.strokeStyle='#6b3030';c.stroke()
 if(h>.23){
  c.clip();c.fillStyle='#e48475';c.beginPath();c.ellipse(1,lift+1,w*.72,3*h,0,0,2*PI);c.fill()
  c.fillStyle='#fff3db';c.fillRect(-w,-3,2*w,3+1.65*h)
 }
 c.restore()
 }
 const result=new Uint32Array(c.getImageData(0,0,n,n).data.buffer)
 // When readback is unavailable, show the original face until recovery.
 const j=(n>>1)*(n+1)
 if((result[j]>>>24)<64&&((src.texels||src.pixels)[j]>>>24)>128)return src
 return side?{...src,pixels:result}:{...src,texels:result}
}
