import {appearance} from './materials.js'
const {abs,cos,sin,min,max,sqrt,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=n=>min(1,max(0,n))
const ramp=n=>{const t=clamp(n);return t*t*(3-2*t)}
// Intersect two spheres, centring the upper arm at the shoulder and
// the forearm at the actual grip. The elbow rides the intersection ring.
// Transport its pole over the previous frame rather than flipping to the
// opposite side of the chest when the projected wrist crosses the shoulder.
function joint(cache,key,arm,side,z,w,open,dt,back){
 const [a,b,h]=arm,dx=h[0]-a[0],dy=h[1]-a[1]
 const span=hypot(dx,dy),near=1-ramp((span-3)/26)
 const far=side<0,maxZ=sqrt(max(0,(far?58.66:57.52)**2-span*span))
 const upper=far?29:28.84,lower=far?29.71:28.8
 // The wrist folds to the outside of the ribcage on a close recovery.
 // A supporting hand slides across depth onto the other grip instead.
 const raise=side*near*16.5*(1-back)
 const dz=max(-maxZ,min(maxZ,w+raise-z))
 const n=max(.001,hypot(dx,dy,dz)),u=dx/n,v=dy/n,q=dz/n
 a[2]=z;h[2]=z+dz
 const polar=cache[key],sx=-.92-.26*v,sy=.63+.33*u,sz=side*(.67+.12*open)
 const dot=sx*u+sy*v+sz*q
 let bx=sx-dot*u,by=sy-dot*v,bz=sz-dot*q
 if(polar){
  const [x,y,t]=polar,D=x*u+y*v+t*q
  // Follow the bend plane when the hand sweeps over the shoulder. A
  // projected pole at grazing incidence keeps its last stable direction.
  const length=hypot(bx,by,bz)
  const weight=(1-.57**dt)*min(1,length*3)/(length||1)
  const drag=.57**dt
  bx=bx*weight+(x-D*u)*drag
  by=by*weight+(y-D*v)*drag
  bz=bz*weight+(t-D*q)*drag
 }
 let l=hypot(bx,by,bz)
 if(l<.0001){
  if(abs(q)<.9){bx=-v;by=u;bz=0}
  else {bx=q;by=0;bz=-u}
  l=hypot(bx,by,bz)
 }
 bx/=l;by/=l;bz/=l
 cache[key]=[bx,by,bz]
 const axis=(upper*upper-lower*lower+n*n)/(2*max(n,abs(upper-lower)+.1))
 const height=sqrt(max(0,upper*upper-axis*axis))
 b[0]=a[0]+u*axis+bx*height
 b[1]=a[1]+v*axis+by*height
 b[2]=z+q*axis+bz*height
}
export function armature(cache,r,p,dt){
 const tech=p.job==='tech'||p.route==='trapper'
 const command=r.clip==='ult_legion'&&r.time>11&&r.time<28
 const grab=command?0:r.both||r.brace?1:0
 const support=cache.support=mix(cache.support??grab,grab,1-(grab?.53:.63)**dt)
 const share=r.support=ramp(support)
 const chest=appearance(p)?.bodySize[0]??[13,20,16,12][p.job]??15
 const spread=chest+2.35,shift=r.spineZ||0
 const moving=r.sleeve||0,reach=(r.flare||0)*.12
 const [shoulder,,wrist]=r.arm
 const crossbow=p.route==='trapper'
 const dx=wrist[0]-shoulder[0]
 // The stock passes outside the ribcage. Tuck it towards the centre
 // only as the firing arm extends. The hand sits below the receiver.
 const lift=r.gripLift=tech?(crossbow?7.34:11.92):0
 if(lift){
  const u=dx-sin(r.a)*lift,v=wrist[1]-shoulder[1]+cos(r.a)*lift
  const k=min(1,55.55/(hypot(u,v)||1))
  wrist[0]=shoulder[0]+u*k;wrist[1]=shoulder[1]+v*k
 }
 const stock=tech?mix(chest+3.46,crossbow?8.3:10.56,ramp((dx-13)/29)):5
 const hold=mix(18+(r.mage?12*r.stance:0)+moving*.65,stock,share)
 const rear=p.job==='blade'?-18-5*r.stance:-16
 const [x,y]=r.arm[2],[a,,h]=r.other
 if(share){
  // Slide the supporting hand along the forestock instead of letting it
  // detach when aim and recoil would stretch the far arm past its reach.
  const c=cos(r.a),s=sin(r.a),down=tech?(crossbow?1.8:1.55):0
  const u=x-down*s-a[0],v=y+down*c-a[1]
  const along=u*c+v*s,cross=v*c-u*s
  const d=tech?max(11,min(crossbow?31:29,sqrt(max(0,49.2**2-cross**2))-along)):-10.82
  const dx=mix(h[0],x+d*c-down*s,share)-a[0],dy=mix(h[1],y+d*s+down*c,share)-a[1]
  const len=hypot(dx,dy),k=min(1,54/(len||1))
  h[0]=a[0]+k*dx;h[1]=a[1]+k*dy
 }
 const left=mix(rear-moving*.57,hold-(tech?3.81:0),share)
 joint(cache,'nearElbow',r.arm,1,spread+shift,hold,reach,dt,share)
 joint(cache,'farElbow',r.other,-1,-spread+shift+share*(tech?6.08:2.7),left,reach,dt,share)
 if(lift){
  r.stock=[wrist[0]+lift*sin(r.a),wrist[1]-lift*cos(r.a),wrist[2]-1.82]
  const barrel=crossbow?107:111.4
  r.tip=[r.stock[0]+barrel*cos(r.a),r.stock[1]+barrel*sin(r.a)]
 }
}
