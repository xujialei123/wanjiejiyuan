// Warnings share the room floor and the server's rectangular footprint.
// The ornaments shrink inside it. Facing never flips as a caster moves.
const {min,max,sin,cos,PI}=Math,tau=2*PI
function rhombus(c,x,y,w,h,fill){
 c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath()
 if(fill)c.fill()
 else c.stroke()
}
export function beacons(c,marks,low){
 for(let i=marks.length-1;i>=0;i--){
  const a=marks[i],w=a.rx,top=max(-108,a.z-a.rz),bottom=min(108,a.z+a.rz)
  const h=(bottom-top)*.5,t=1-a.ttl/a.total,last=a.ttl<=8
  if(h<=0)continue
  c.save();c.translate(a.x,480+(top+bottom)*.5)
  c.fillStyle=last?'#ffb02d65':'#49200766';c.fillRect(-w,-h,2*w,2*h)
  c.strokeStyle='#462706';c.lineWidth=5;c.strokeRect(-w,-h,2*w,2*h)
  c.strokeStyle=last?'#fffad6':'#ffbe53';c.fillStyle=c.strokeStyle;c.lineWidth=2
  c.strokeRect(-w,-h,2*w,2*h)
  for(const s of [-1,1]){
   c.fillRect(-w,s*h-2,2*w*t,4)
   for(const k of [-1,1])rhombus(c,k*(w-11),s*(h-8),6,4,true)
  }
  const r=min(61,h*1.53,w*.68)
  c.save();c.scale(1,.5)
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  c.fillStyle='#fffbe3';c.strokeStyle=last?'white':'#ffefb5'
  c.lineWidth=last?6:3
  c.beginPath();c.arc(0,0,r*(.26+.74*t),0,tau);c.stroke()
  rhombus(c,0,0,11,15,last)
  if(!low){
   for(let j=0;j<8;j++){
    const b=t*2.65+j*PI/4
    rhombus(c,r*cos(b),r*sin(b),4,6,j%2===0)
   }
  }
  c.restore()
  c.strokeStyle='#fffad0';c.lineWidth=last?5:3
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const x=side*min(w-22,r+14)+a.dir*(12*j-6+6*sin(t*17))
   c.beginPath();c.moveTo(x-7*a.dir,-9);c.lineTo(x,0);c.lineTo(x-7*a.dir,9);c.stroke()
  }
  c.restore()
 }
}
export function beaconBurst(c,e,u,low){
 c.translate(0,73)
 const w=min(199,e.rx),h=min(48,e.rz),a=1-(1-u)**4
 c.globalAlpha*=1-u
 c.strokeStyle='#ffdc82';c.lineWidth=4*(1-u)+1
 c.beginPath();c.ellipse(0,0,w*a,h*a,0,0,tau);c.stroke()
 c.fillStyle='#fff4c6'
 const n=low?5:11
 for(let i=0;i<n;i++){
  const r=(2*i/(n-1)-1)*w
  const y=(41+32*sin(i*2.38))*sin(u*PI)
  rhombus(c,r*a,-y,3,10*(1-u)+2,true)
 }
}
