// Painted emissive materials, in coordinates of the original 1254 px sheet.
// A single 864 px texture is reused for every player. Each feather, shard
// and satellite gets its own trajectory in the skill's local frame.
import {clamp,glow,star,palette} from './astral.js'
const {PI,cos,sin,abs,max,min}=Math,tau=2*PI
const crops=[
 [40,37,340,338], [431,11,394,393], [965,8,151,387],
 [134,396,159,382], [529,393,194,376], [849,399,385,362],
 [28,793,367,366], [468,785,318,403], [957,784,167,408]
]
const atlas=new Image()
atlas.fetchPriority='low'
atlas.src=new URL('client/media/aether.webp?v=140',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
export const luminous=atlas.decode().then(()=>true,()=>false)
export function spirit(c,id,x,y,h,a=0,gain=1,stretch=1,base=.5){
 if(!atlas.naturalWidth||!atlas.complete)return false
 if(h<.4||gain<=0)return true
 const [u,v,w,d]=crops[id],s=atlas.naturalWidth/1254,b=h*w*stretch/d
 c.save()
 c.translate(x,y);c.rotate(a)
 c.globalAlpha*=min(1,gain)
 c.drawImage(atlas,u*s,v*s,w*s,d*s,-b*.5,-h*base,b,h)
 c.restore()
 return true
}
// Resolve far and near halves on either side of the planet. The satellite
// behind its horizon must disappear; glints approaching the camera grow.
export function eclipse(c,x,y,R,t,red,low,burst){
 if(R<.26)return
 const key=red?'blood':'void'
 c.save();c.translate(x,y)
 const sheets=low||red?2:3
 function half(front){
  for(let i=0;i<sheets;i++){
   const ring=i===0?'gold':red?'blood':i===1?'mage':'ice'
   const a=(i-1)*.78+t*(red?-.018:.012)
   const w=R*(2.3-.18*i),h=R*(.41+i*.061)
   const start=front?0:PI
   c.save();c.rotate(a)
   c.beginPath();c.ellipse(0,0,w,h,0,start,start+PI)
   c.strokeStyle=palette[ring][1];c.lineWidth=front?2.35:1.55;c.stroke()
   c.strokeStyle=palette[ring][2];c.lineWidth=front?.86:.45;c.stroke()
   const u=(t*(.106+i*.021)+i*2.35)%tau
   if((u<=PI)===front){
    const X=w*cos(u),Y=h*sin(u),size=front?17:9
    star(c,X,Y,size,ring,t*.08)
    if(!low){
     for(let j=1;j<=6;j++){
      const d=u-j*.054
      c.fillStyle=palette[ring][j>2?1:2]
      c.beginPath();c.arc(w*cos(d),h*sin(d),3-j*.36,0,tau);c.fill()
     }
    }
   }
   c.restore()
  }
 }
 half(false)
 c.fillStyle=red?'#230c28':'#171238'
 c.beginPath();c.arc(0,0,R,0,tau);c.fill()
 const spin=t*(red?-.027:.026)+burst*.8
 if(!spirit(c,red?1:0,0,0,R*(red?4.13:2.18),spin,.97)){
  glow(c,0,0,R*1.1,R*1.1,key,.82)
 }
 if(!red){
  glow(c,-.13*R,-.21*R,R,R,'ice',.27)
  star(c,0,0,R*(.29+.2*burst),key,spin)
 }else if(!low)spirit(c,1,0,0,R*3.41,-spin,.43)
 c.lineWidth=1.26;c.strokeStyle=red?'#ff8263':'#efe9ff'
 c.beginPath();c.arc(0,0,R,0,tau);c.stroke()
 if(!low){
  for(let i=0;i<24;i++){
   const a=i*2.4+t*.062,d=R*(1.07+.71*((i*.382+t*.014)%1))
   const k=cos(i*5+t*.19)
   c.fillStyle=i%2?'#fff2d6':palette[key][1]
   c.beginPath();c.arc(cos(a)*d,sin(a)*d*.91,1.38+1.17*k,0,tau);c.fill()
  }
 }
 half(true)
 c.restore()
}
// Each primary fans up from the shoulder joint. The coverts overlap their
// roots; a few loose tips lift off after the last healing pulse.
export function wings(c,x,y,t,q,burst,w,low){
 if(!atlas.naturalWidth)return false
 const N=low?6:9,phase=.21*t
 for(const side of [-1,1]){
  c.save();c.translate(x,y);c.scale(side,1)
  const reach=1-w*.28
  for(let j=N-1;j>=0;j--){
   const k=j/(N-1),open=clamp((q-.18*k)*1.24)
   const lift=sin(phase-1.7*k)*.091-.25*burst
   const tilt=.34+k*1.44+lift+(1-open)*.81
   const height=(247-96*k)*(1-.2*k*k)*open*reach
   const X=(7+k*24)*reach,Y=7+18*k
   spirit(c,j%3===2?8:2,X,Y,height,tilt,.91,1.03,.941)
   if(!low&&j%2===0){
    const l=height*.878
    star(c,X+sin(tilt)*l,Y-cos(tilt)*l,6+4*sin(phase+k*9),'gold',tilt)
   }
  }
  for(let j=0;j<(low?3:5);j++){
   const k=j*.25
   spirit(c,2,6,21,(136-55*k)*q*reach,.81+1.26*k+.085*sin(phase-k),.98,1.16,.94)
  }
  if(!low)for(let i=0;i<5;i++){
   const u=(i/5+t*.014)%1
   const X=66+i*24+49*u+25*cos(t*.06+i),Y=-187+256*u+16*sin(i*8)
   spirit(c,i%2?2:8,X,Y,24+22*sin(i*4.7)**2,.86+u*2.8+.47*sin(u*9),sin(u*PI)*q)
  }
  c.restore()
 }
 return true
}
// A pair of wind vanes orbit a luminous core. The two passes reverse
// their depth order as the arcane engine discharges.
export function engine(c,x,y,r,t,stretch,low){
 if(!spirit(c,5,x,y,r*2.23,.016*sin(t*.14),.94,stretch))return false
 c.save();c.translate(x,y);c.scale(stretch,1)
 for(const sign of [-1,1]){
  const a=t*.073+(sign===1?PI:0),X=r*cos(a),Y=r*sin(a)
  c.strokeStyle='#f9dea1';c.lineWidth=1.7
  c.beginPath();c.arc(0,0,r,a-1.64,a);c.stroke()
  star(c,X,Y,11,'ice',a)
  if(!low){
   c.strokeStyle='#7eeaff'
   c.beginPath();c.arc(0,0,.86*r,-a,-a+1.06);c.stroke()
  }
 }
 c.restore()
 return true
}
