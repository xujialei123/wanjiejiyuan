// Orthographic, depth-tested software renderer. Small reusable targets keep the
// rig independent of WebGL support, browser context limits and GPU readback.
const {sin,cos,min,max,ceil,floor,sqrt,abs}=Math
const tables=new Map(),palettes=new Map()
function palette(rgb){
 let p=palettes.get(rgb)
 if(p)return p
 p=new Uint32Array(24)
 const r=rgb>>16,g=rgb>>8&255,b=rgb&255
 for(let i=0;i<24;i++){
  const l=i<7?.42+.035*i:i<14?.70+.026*(i-7):.9+.023*(i-14),glint=max(0,i-19)*10
  p[i]=((255<<24)|(min(255,b*l+glint+10*(1-l))<<16)|(min(255,g*l+glint)<<8)|min(255,r*l+glint))>>>0
 }
 palettes.set(rgb,p)
 return p
}
function circle(count){
 let a=tables.get(count)
 if(!a){
  a=[]
  for(let i=0;i<count;i++)a.push([cos(i*2*Math.PI/count),sin(i*2*Math.PI/count)])
  tables.set(count,a)
 }
 return a
}
const buffers=[]
export function canvasMesh(high){
 const k=high===2?2:high?1:0
 return buffers[k]??=renderer(k===2?2.45:k?1.6:1)
}
function renderer(scale){
 const canvas=document.createElement('canvas'),W=canvas.width=Math.round(430*scale),H=canvas.height=Math.round(328*scale)
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const pixels=ctx.createImageData(W,H),ink=new Uint32Array(pixels.data.buffer),depth=new Float32Array(W*H)
 const x0=205*scale,y0=302*scale
 const x=new Float32Array(256),y=new Float32Array(256),z=new Float32Array(256)
 let l,t,r,b,cs,sn
 function begin(yaw){
  cs=cos(yaw);sn=sin(yaw)
  l=W;r=0;t=H;b=0
  depth.fill(-1e4);ink.fill(0)
 }
 function vertex(i,X,Y,Z){
  const u=x[i]=x0+(X*cs-Z*sn)*scale,v=y[i]=y0+Y*scale
  z[i]=X*sn+Z*cs
  if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>b)b=v
 }
 function tri(i,j,k,pal){
  const u=x[i],v=y[i],w=z[i],a=x[j]-u,b=y[j]-v,c=z[j]-w,d=x[k]-u,e=y[k]-v,f=z[k]-w
  const area=a*e-b*d
  if(abs(area)<.014)return
  const x1=max(0,ceil(min(u,x[j],x[k]))),x2=min(W-1,floor(max(u,x[j],x[k])))
  const y1=max(0,ceil(min(v,y[j],y[k]))),y2=min(H-1,floor(max(v,y[j],y[k])))
  if(x2<x1||y2<y1)return
  const inv=1/area,dx=(c*e-b*f)*inv,dy=(a*f-c*d)*inv
  const nx=-dx*scale,ny=-dy*scale,L=(.36*nx-.79*ny+.46)/sqrt(nx*nx+ny*ny+1)
  const color=pal[min(23,max(0,10+L*14|0))]
  const ux=e*inv,uy=-d*inv,vx=-b*inv,vy=a*inv
  for(let Y=y1;Y<=y2;Y++){
   let A=(x1-u)*ux+(Y-v)*uy,B=(x1-u)*vx+(Y-v)*vy,Z=w+(x1-u)*dx+(Y-v)*dy
   for(let X=x1,o=Y*W+x1;X<=x2;X++,o++,A+=ux,B+=vx,Z+=dx){
    if(A<-.00001||B<-.00001||A+B>1.00001||Z<depth[o])continue
    depth[o]=Z;ink[o]=color
   }
  }
 }
 // Sweep elliptical sections along a bone chain. At a shared joint the
 // cross-section follows the bisector of the two bones, keeping the skin closed.
 function loft(nodes,color,N=7,vertical=false){
  const ring=circle(N)
  let ca=1,sa=0
  for(let i=0;i<nodes.length;i++){
   const a=nodes[i],p=nodes[i-1]||a,q=nodes[i+1]||a
   if(!vertical){
    const dx=q[0]-p[0],dy=q[1]-p[1],len=sqrt(dx*dx+dy*dy)
    if(len>.001){ca=dy/len;sa=-dx/len}
   }
   const radius=a[3],width=a[4]??radius
   const off=i*N
   for(let j=0;j<N;j++){
    const [u,v]=ring[j]
    vertex(off+j,a[0]+u*radius*ca,a[1]+u*radius*sa,a[2]+v*width)
   }
   if(!i)continue
   const pal=palette(p[5]??color)
   for(let j=0;j<N;j++){
    const u=off+j,v=off+(j+1)%N
    tri(u,v,u-N,pal);tri(v,v-N,u-N,pal)
   }
  }
 }
 function ball(X,Y,Z,rx,ry,rz,rgb,n=7){
  loft([[X,Y-ry,Z,0],[X,Y-ry*.68,Z,rx*.74,rz*.74],[X,Y,Z,rx,rz],[X,Y+ry*.68,Z,rx*.74,rz*.74],[X,Y+ry,Z,0]],rgb,n,true)
 }
 // Orthographic portrait surface. Sample a curved depth shell so raised arms,
 // the collar and a passing sword can cross in front of the face.
 function face({pixels,n,eyeX,eyeY},X,Y,height,a,blink,depthOffset=0){
  const sign=cs<0?-1:1,side=abs(cs),turn=sn-.5
  const h=height*scale,w=h*(.98+side*.06)
  const sx=x0+X*scale*cs+sign*scale*(2-2*side),sy=y0+(Y-1)*scale
  const C=cos(a),S=sin(a)
  const L=max(0,floor(sx-.81*h)),R=min(W-1,ceil(sx+.81*h))
  const T=max(0,floor(sy-1.18*h)),B=min(H-1,ceil(sy+.23*h))
  l=min(l,L);t=min(t,T);r=max(r,R);b=max(b,B)
  for(let j=T;j<=B;j++){
   let u=.5+((L-sx)*sign*C+(j-sy)*S)/w,v=1+((j-sy)*C-(L-sx)*sign*S)/h
   for(let i=L,o=j*W+L;i<=R;i++,o++,u+=sign*C/w,v-=sign*S/h){
    if(u<0||u>=1||v<0||v>=1)continue
    const xx=u-.5,yy=v-.5,q=max(0,1-3.85*(xx*xx+yy*yy))
    const z0=X*sn+5+q*12+depthOffset
    if(z0<depth[o])continue
    const U=u+.092*turn*q
    let V=v
    if(blink&&U>eyeX-.126&&U<.9&&abs(v-eyeY)<.053){
     V+=blink*.063*max(0,1-abs(v-eyeY)*18)*(v>eyeY+.014?-1:1)
    }
    const pixel=pixels[(V*n|0)*n+(U*n|0)]
    if((pixel>>>24)<108)continue
    ink[o]=pixel|0xff000000;depth[o]=z0
   }
  }
 }
 function end(target){
  const L=max(1,floor(l)-2),R=min(W-2,ceil(r)+2),T=max(1,floor(t)-2),B=min(H-2,ceil(b)+2)
  if(L>=R||T>=B)return
  for(let Y=T;Y<=B;Y++){
   for(let X=L,o=Y*W+L;X<=R;X++,o++){
    if(depth[o]<-9000){
     if(depth[o-1]>-9000||depth[o+1]>-9000||depth[o-W]>-9000||depth[o+W]>-9000)ink[o]=0xef281327
    }else if(depth[o]-depth[o+1]>10||depth[o]-depth[o+W]>11){
     const v=ink[o];ink[o]=0xff000000|((v&0xfefefe)>>>1)+0x110610
    }
   }
  }
  ctx.putImageData(pixels,0,0,L-1,T-1,R-L+3,B-T+3)
  target.drawImage(canvas,L,T,R-L+1,B-T+1,L/scale-205,T/scale-302,(R-L+1)/scale,(B-T+1)/scale)
 }
 return {begin,loft,ball,face,end}
}
