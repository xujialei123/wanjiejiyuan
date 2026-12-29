// Orthographic, depth-tested software renderer. Small reusable targets keep the
// rig independent of WebGL support, browser context limits and GPU readback.
import {dyeFabric} from './materials.js'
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
// Painted materials are mapped to the rotating mesh in local bone space.
const fabric=new Image(),swatches=new Map()
fabric.fetchPriority='high'
fabric.src=new URL('client/media/couture.webp?v=092',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
export const fabrics=fabric.decode().catch(()=>null)
function sampleTile(id,n,dye){
 if(id===7||id===8||id===9||id===15)dye=0
 const key=dye*20000+id*1000+n
 if(swatches.has(key))return swatches.get(key)
 if(!fabric.complete||!fabric.naturalWidth)return
 const d=fabric.naturalWidth/4
 const cv=document.createElement('canvas');cv.width=cv.height=n
 const c=cv.getContext('2d',{willReadFrequently:true})
 c.imageSmoothingQuality='high'
 c.drawImage(fabric,(id%4)*d+3,(id>>2)*d+3,d-6,d-6,0,0,n,n)
 const bytes=c.getImageData(0,0,n,n).data
 if(dye)dyeFabric(bytes,dye)
 const data={texels:new Uint32Array(bytes.buffer),n}
 if(swatches.size>=124)swatches.delete(swatches.keys().next().value)
 swatches.set(key,data)
 return data
}
const buffers=[]
export function canvasMesh(high){
 const k=high===2?2:high?1:0
 return buffers[k]??=renderer(k===2?3.4:k?1.6:1)
}
function renderer(scale){
 const canvas=document.createElement('canvas'),W=canvas.width=Math.round(430*scale),H=canvas.height=Math.round(328*scale)
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const pixels=ctx.createImageData(W,H),ink=new Uint32Array(pixels.data.buffer),depth=new Float32Array(W*H)
 const x0=205*scale,y0=302*scale,small=scale===1
 const cumulative=new Float32Array(68)
 const x=new Float32Array(256),y=new Float32Array(256),z=new Float32Array(256)
 const U=new Float32Array(256),V=new Float32Array(256)
 let l,t,r,b,cs,sn,texture
 depth.fill(-1e4)
 let dye=0
 function begin(yaw,color=0){
  dye=color
  cs=cos(yaw);sn=sin(yaw)
  // Clear only the previous silhouette. A portrait occupies a small fraction
  // of the high-resolution buffer and can share it with a dialogue view.
  if(l<r){
   const left=max(0,floor(l)-3),right=min(W,ceil(r)+4)
   for(let j=max(0,floor(t)-3);j<min(H,ceil(b)+4);j++){
    depth.fill(-1e4,j*W+left,j*W+right)
    ink.fill(0,j*W+left,j*W+right)
   }
  }
  l=W;r=0;t=H;b=0
 }
 function vertex(i,X,Y,Z){
  const u=x[i]=x0+(X*cs-Z*sn)*scale,v=y[i]=y0+Y*scale
  z[i]=X*sn+Z*cs
  if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>b)b=v
 }
 function tri(i,j,k,pal,side){
  const u=x[i],v=y[i],w=z[i],a=x[j]-u,b=y[j]-v,c=z[j]-w,d=x[k]-u,e=y[k]-v,f=z[k]-w
  const area=a*e-b*d
  // Back faces of continuous solids are hidden by their nearer side.
  // Leave the two faces of open hems and thin ornaments visible.
  if(side?area*side<.014:abs(area)<.014)return
  const x1=max(0,ceil(min(u,x[j],x[k]))),x2=min(W-1,floor(max(u,x[j],x[k])))
  if(x2<x1)return
  const y1=max(0,ceil(min(v,y[j],y[k]))),y2=min(H-1,floor(max(v,y[j],y[k])))
  if(y2<y1)return
  const inv=1/area,dx=(c*e-b*f)*inv,dy=(a*f-c*d)*inv
  const nx=-dx*scale,ny=-dy*scale,L=(.36*nx-.79*ny+.46)/sqrt(nx*nx+ny*ny+1)
  const map=texture
  const shade=map?.skin ? .97+.065*L : max(.47,min(1.16,.85+L*.30))
  const color=map?0:pal[min(23,max(0,10+L*14|0))]
  const ux=e*inv,uy=-d*inv,vx=-b*inv,vy=a*inv
  // Slender triangles on fingers, coat tails and weapon rails cover only a
  // few pixels of a large box. Walk their two visible edges, not the box.
  if(x2-x1>=5&&y2-y1>=2){
   let h=i,m=j,g=k,swap
   if(y[h]>y[m]){swap=h;h=m;m=swap}
   if(y[m]>y[g]){swap=m;m=g;g=swap}
   if(y[h]>y[m]){swap=h;h=m;m=swap}
   const xh=x[h],yh=y[h],xm=x[m],ym=y[m],xg=x[g],yg=y[g]
   const edge=(xg-xh)/(yg-yh),before=ym>yh?(xm-xh)/(ym-yh):0,after=yg>ym?(xg-xm)/(yg-ym):0
   let du=0,dv=0,su=0,sv=0
   if(map){
    const ua=U[j]-U[i],ub=U[k]-U[i],va=V[j]-V[i],vb=V[k]-V[i]
    du=ua*ux+ub*vx;dv=va*ux+vb*vx;su=ua*uy+ub*vy;sv=va*uy+vb*vy
   }
   for(let Y=y1;Y<=y2;Y++){
    const select=xh+(Y-yh)*edge,opposite=Y<ym?xh+(Y-yh)*before:xm+(Y-ym)*after
    const l=max(x1,ceil(min(select,opposite)-.0002)),r=min(x2,floor(max(select,opposite)+.0002))
    if(l>r)continue
    let o=Y*W+l,stop=Y*W+r,Z=w+(l-u)*dx+(Y-v)*dy
    if(!map){
     for(;o<=stop;o++,Z+=dx)if(Z>=depth[o]){depth[o]=Z;ink[o]=color}
    }else{
     let tu=U[i]+(l-u)*du+(Y-v)*su,tv=V[i]+(l-u)*dv+(Y-v)*sv
     const {texels,n}=map
     for(;o<=stop;o++,Z+=dx,tu+=du,tv+=dv){
      if(Z<depth[o])continue
      depth[o]=Z
      const rgb=texels[(tu|0)+n*(tv|0)]
      ink[o]=0xff000000|(min(255,((rgb>>16)&255)*shade+3)<<16)|(min(255,((rgb>>8)&255)*shade)<<8)|min(255,(rgb&255)*shade)
     }
    }
   }
   return
  }
  for(let Y=y1;Y<=y2;Y++){
   let A=(x1-u)*ux+(Y-v)*uy,B=(x1-u)*vx+(Y-v)*vy,Z=w+(x1-u)*dx+(Y-v)*dy
   for(let X=x1,o=Y*W+x1;X<=x2;X++,o++,A+=ux,B+=vx,Z+=dx){
    if(A<-.00001||B<-.00001||A+B>1.00001||Z<depth[o])continue
    depth[o]=Z
    if(!texture){ink[o]=color;continue}
    const {texels,n}=texture
    const tu=U[i]+A*(U[j]-U[i])+B*(U[k]-U[i]),tv=V[i]+A*(V[j]-V[i])+B*(V[k]-V[i])
    const rgb=texels[(tu|0)+n*(tv|0)]
    const g=min(255,((rgb>>8)&255)*shade),r0=min(255,(rgb&255)*shade),b0=min(255,((rgb>>16)&255)*shade+3)
    ink[o]=0xff000000|(b0<<16)|(g<<8)|r0
   }
  }
 }
 // Sweep elliptical sections along a bone chain. At a shared joint the
 // cross-section follows the bisector of the two bones, keeping the skin closed.
 function cloth(nodes,id,N=10,vertical=false,axis=0,base=0x32324c){
  texture=typeof id==='number'?sampleTile(id,scale>2?160:scale>1?80:48,dye):id
  loft(nodes,base,N,vertical,axis)
  texture=null
 }
 function loft(nodes,color,N=7,vertical=false,axis=0){
  if(small)N=min(N,texture?6:5)
  const ring=circle(N),C=texture?cos(axis):0,S=texture?sin(axis):0,last=nodes.length-1
  const solid=small&&(nodes[0][3]<2&&nodes[last][3]<2||texture&&last>=4&&nodes[last][3]>3)
  let length=0
  if(texture)for(let k=1;k<=last;k++){
   const a=nodes[k],p=nodes[k-1],dx=a[0]-p[0],dy=a[1]-p[1]
   length+=sqrt(dx*dx+dy*dy)
   cumulative[k]=length
  }
  let ca=1,sa=0,along=0
  for(let i=0;i<nodes.length;i++){
   const a=nodes[i],p=nodes[i-1]||a,q=nodes[i+1]||a
   if(!vertical){
    const dx=q[0]-p[0],dy=q[1]-p[1],len=sqrt(dx*dx+dy*dy)
    if(len>.001){ca=dy/len;sa=-dx/len}
   }
   if(texture)along=cumulative[i]*(texture.n-1)/(length||1)
   const radius=a[3],width=a[4]??radius
   const off=i*N
   for(let j=0;j<N;j++){
    const u=ring[j][0],v=ring[j][1]
    if(texture){
     U[off+j]=(.5+.498*(u*S-v*C))*(texture.n-1)
     V[off+j]=along
    }
    vertex(off+j,a[0]+u*radius*ca,a[1]+u*radius*sa,a[2]+v*width)
   }
   if(!i)continue
   const pal=texture?null:palette(p[5]??color)
   const side=solid?(vertical?Math.sign(a[1]-p[1]):1):0
   for(let j=0;j<N;j++){
    const u=off+j,v=off+(j+1)%N
    tri(u,v,u-N,pal,side);tri(v,v-N,u-N,pal,side)
   }
  }
 }
 // Depth-test each visible point of a polished core against the weapon's
 // setting. Lighting stays in view space as the mount turns with the hand.
 function crystal(X,Y,Z,rad,rgb,time){
  const u=x0+(X*cs-Z*sn)*scale,v=y0+Y*scale,w=X*sn+Z*cs
  const a=rad*scale
  l=min(l,u-a);r=max(r,u+a);t=min(t,v-a);b=max(b,v+a)
  const L=max(0,ceil(u-a)),R=min(W-1,floor(u+a)),T=max(0,ceil(v-a)),B=min(H-1,floor(v+a))
  const red=rgb>>16,green=rgb>>8&255,blue=rgb&255
  const glow=.5+.5*sin(time*.056),wave=.15*sin(time*.034+sn*1.8)
  for(let j=T;j<=B;j++){
   const Y=(j-v)/a
   for(let i=L;i<=R;i++){
    const X=(i-u)/a,q=X*X+Y*Y
    if(q>1)continue
    const front=sqrt(1-q),D=w+rad*front,o=j*W+i
    if(D<depth[o])continue
    depth[o]=D
    const d=(X+.32+wave)**2+(Y+.38)**2
    const fleck=(X-.36)**2+(Y-.56)**2
    const beam=abs(X*.72+Y-.24+wave)
    const glint=max(0,1-d*20)**2+max(0,1-fleck*77)+.28*max(0,1-7*beam)
    const edge=max(0,1-abs(q-.81)*6)**2
    const light=.25+front*.48+Y*.29+.4*edge+.37*max(0,1-4*q)
    const specular=glint*272+edge*39+(36+glow*48)*max(0,1-q*2.7)
    const redOut=min(255,max(0,red*light+specular)),greenOut=min(255,max(0,green*light+specular)),blueOut=min(255,max(0,blue*light+specular+13))
    ink[o]=0xff000000|(blueOut<<16)|(greenOut<<8)|redOut
   }
  }
 }
 function ball(X,Y,Z,rx,ry,rz,rgb,n=7){
  loft([[X,Y-ry,Z,0],[X,Y-ry*.68,Z,rx*.74,rz*.74],[X,Y,Z,rx,rz],[X,Y+ry*.68,Z,rx*.74,rz*.74],[X,Y+ry,Z,0]],rgb,n,true)
 }
 // Project both halves in the same bone coordinates as the jacket.
 function surface({points,indices},map,pivot,blink){
  texture=map
  const C=cos(pivot.a),S=sin(pivot.a),n=map.n-1,ct=cos(pivot.twist||0),st=sin(pivot.twist||0)
  for(let i=0;i<points.length;i++){
   const [X,v,w,s,q,fall]=points[i],h=(v+5)*.94-5+fall*3.1,u=X*.9
   const turn=u*ct-w*.89*st
   vertex(i,pivot.x+turn*C-h*S,pivot.y+turn*S+h*C,w*.89*ct+u*st)
   U[i]=s*n
   V[i]=(blink&&q>.48&&q<.66&&abs(s-.54)<.26?q+blink*(q<.56?-.048:.024):q)*n
  }
  for(let i=0;i<indices.length;i+=3)tri(indices[i],indices[i+1],indices[i+2],null,0)
  texture=null
 }
 // Orthographic portrait surface. Sample a curved depth shell so raised arms,
 // the collar and a passing sword can cross in front of the face.
 function face({pixels,n,eyeX,eyeY,centered},X,Y,height,a,blink,depthOffset=0){
  const sign=centered?1:cs<0?-1:1,side=abs(cs),turn=centered?-cs*.69:sn-.5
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
    if(blink&&!centered&&U>eyeX-.126&&U<.9&&abs(v-eyeY)<.053){
     V+=blink*.063*max(0,1-abs(v-eyeY)*18)*(v>eyeY+.014?-1:1)
    }
    const pixel=pixels[(V*n|0)*n+(U*n|0)]
    if((pixel>>>24)<108)continue
    ink[o]=pixel|0xff000000;depth[o]=z0
   }
  }
 }
 function end(target,frame,direct=false){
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
  // Gameplay layers are already 430×328 with the same origin. On a
  // constrained device send the dirty rectangle straight to that layer.
  if(direct&&small){
   target.putImageData(pixels,0,0,L-1,T-1,R-L+3,B-T+3)
   return [L-1,T-1,R-L+3,B-T+3]
  }
  ctx.putImageData(pixels,0,0,L-1,T-1,R-L+3,B-T+3)
  if(frame)frame(target,L/scale-205,T/scale-302,(R+1)/scale-205,(B+1)/scale-302)
  target.drawImage(canvas,L,T,R-L+1,B-T+1,L/scale-205,T/scale-302,(R-L+1)/scale,(B-T+1)/scale)
 }
 return {begin,loft,cloth,ball,crystal,face,surface,end}
}
