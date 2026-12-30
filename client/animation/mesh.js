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
const pelts=new Image()
const fabric=new Image(),atelier=new Image(),patches=new Image(),raiment=new Image(),accents=new Image(),swatches=new Map()
fabric.fetchPriority='high'
fabric.src=new URL('client/media/couture.webp?v=092',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
atelier.src=new URL('atelier.webp?v=130',fabric.src).href
patches.src=new URL('heraldry.webp?v=130',fabric.src).href
raiment.src=new URL('brocade.webp?v=140',fabric.src).href
accents.src=new URL('inlay.webp?v=140',fabric.src).href
pelts.fetchPriority='low'
pelts.src=new URL('pelts.webp?v=140',fabric.src).href
export const fabrics=Promise.all([fabric,atelier,patches,raiment,accents].map(img=>img.decode().catch(()=>null)))
function sampleTile(id,n,dye){
 if(id===7||id===8||id===9||id===15)dye=0
 if(id===26||id===29||id===30||id>=32&&id<48||id>=60&&id<64||id>=76)dye=0
 const key=dye*80000+id*1000+n
 if(swatches.has(key))return swatches.get(key)
 const sheet=id>=80?pelts:id>=64?accents:id>=48?raiment:id>=32?patches:id>=16?atelier:fabric
 if(!sheet.complete||!sheet.naturalWidth)return
 // Painted cloth has three different specular responses. The values are
 // attached to materials so that a dye never changes the surface finish.
 const finish=[7,8,9,15,20,24,26,27,29,53,62,64,69,70,71,76,79,80,81,86,88,89,92,93].includes(id)?3:
  [19,23,30,51,57,63,67,68,77].includes(id)?2:1
 id&=15
 const d=sheet.naturalWidth/4
 const cv=document.createElement('canvas');cv.width=cv.height=n
 const c=cv.getContext('2d',{willReadFrequently:true})
 c.imageSmoothingQuality='high'
 c.drawImage(sheet,(id%4)*d+3,(id>>2)*d+3,d-6,d-6,0,0,n,n)
 const bytes=c.getImageData(0,0,n,n).data
 if(dye)dyeFabric(bytes,dye)
 const data={texels:new Uint32Array(bytes.buffer),n,finish,paint:sheet===raiment||sheet===accents||sheet===pelts}
 if(swatches.size>=160)swatches.delete(swatches.keys().next().value)
 swatches.set(key,data)
 return data
}
// Interpolate RG and B in parallel with 8-bit fractional coordinates.
function lerpColor(a,b,w){
 const f=256-w
 return ((((a&0xff00ff)*f+(b&0xff00ff)*w)>>>8)&0xff00ff)|((((a&0xff00)*f+(b&0xff00)*w)>>>8)&0xff00)
}
function filtered(texels,n,u,v){
 const a=u|0,b=v|0,o=a+b*n
 const dx=(u-a)*256|0,dy=(v-b)*256|0
 return lerpColor(lerpColor(texels[o],texels[o+1],dx),lerpColor(texels[o+n],texels[o+n+1],dx),dy)
}
const necks=new Map()
function softSkin(rgb){
 if(necks.has(rgb))return necks.get(rgb)
 const n=32,texels=new Uint32Array(n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const t=y/n,contour=abs(x-15.5)/15.5
  const shade=.978-.199*min(1,max(0,(.628-t)*2.94))-.032*contour**2-.046*max(0,(t-.79)*4)+.031*sin(t*Math.PI)
  const r=min(255,(rgb>>16)*shade+6),g=(rgb>>8&255)*shade,b=(rgb&255)*shade+6
  texels[y*n+x]=0xff000000|(b<<16)|(g<<8)|r
 }
 const map={n,texels,skin:true,paint:true}
 necks.set(rgb,map)
 return map
}
const buffers=[],hardware=new WeakMap()
export function canvasMesh(high,device=null){
 const k=high===4?4:high===3?3:high===2?2:high?1:0
 if(device&&!hardware.has(device))hardware.set(device,[])
 const pool=device?hardware.get(device):buffers
 return pool[k]??=renderer(k===4?2.36:k===3?device?6.55:5.5:k===2?3.4:device?2.35:k?1.6:1,k>=3,device)
}
function renderer(scale,close=false,device=null){
 // A close camera spends the extra samples on the upper body only. The
 // face, its hair and the collar still use the same depth and transform.
 // The field shows a torso at about 60 px. Keep full 160 px fabric
 // on the turntable and 192 px faces at every magnification.
 const sampleSize=scale>=3||close?160:device?96:scale>1?80:48
 const pocket=close&&scale<3,originX=close?77:205,originY=close?217:302
 const W=Math.round((close?154:430)*scale),H=Math.round((close?138:328)*scale)
 let canvas=device?null:document.createElement('canvas')
 if(canvas){canvas.width=W;canvas.height=H}
 let ctx=canvas?.getContext('2d',{willReadFrequently:true})
 const pixels=ctx?.createImageData(W,H),ink=new Uint32Array(pixels?.data.buffer||0),depth=new Float32Array(device?0:W*H)
 const x0=originX*scale,y0=originY*scale,small=scale===1
 const cumulative=new Float32Array(68)
 const x=new Float32Array(256),y=new Float32Array(256),z=new Float32Array(256)
 const U=new Float32Array(256),V=new Float32Array(256)
 const irradiance=new Float32Array(256)
 let l,t,r,b,cs,sn,texture,smooth=false
 depth.fill(-1e4)
 let dye=0,flash=0,hero=false
 function begin(yaw,color=0,bounce){
  hero=bounce!=null;dye=color;flash=bounce||0
  cs=cos(yaw);sn=sin(yaw)
  // Clear only the previous silhouette. A portrait occupies a small fraction
  // of the high-resolution buffer and can share it with a dialogue view.
  if(device)device.begin(x,y,z,U,V,irradiance)
  else if(l<r){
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
 // Keep CPU scan conversion out of the hot path on WebGL. Interpolated
 // materials carry their normals per vertex and need no second light solve.
 const tri=device?submit:rasterize
 function submit(i,j,k,pal,side){
  const u=x[i],v=y[i],a=x[j]-u,b=y[j]-v,d=x[k]-u,e=y[k]-v
  const area=a*e-b*d
  if(side?area*side<.014:abs(area)<.014)return
  if(smooth&&texture){
   device.tri(i,j,k,texture,0,0,true)
   return
  }
  const w=z[i],c=z[j]-w,f=z[k]-w
  const inv=-scale/area,nx=(c*e-b*f)*inv,ny=(a*f-c*d)*inv
  const L=(.36*nx-.79*ny+.46)/sqrt(nx*nx+ny*ny+1)
  if(!texture)device.tri(i,j,k,null,pal[min(23,max(0,10+L*14|0))],0,false)
  else{
   const shade=texture.skin?.992+.045*L:texture.paint?.97+.148*L:max(.55,min(1.17,.878+L*.258))
   device.tri(i,j,k,texture,0,shade,false)
  }
 }
 // Bind one material per connected surface. Pixel loops stay independent
 // of the source object (skin, cloth or a cut-out lock of hair).
 let texels,size=0,alpha=0,blend=false,fringe=false,complexion=false,paint=false
 function bind(){
  if(!texture||device)return
  const map=texture
  texels=map.texels;size=map.n
  complexion=!!map.skin;paint=!!map.paint;fringe=!!map.fringe
  alpha=map.features?0xfe000000:0xff000000
  blend=pocket?complexion:(!small||hero&&complexion)&&(complexion||paint)||scale>2
 }
 function rasterize(i,j,k,pal,side){
  const u=x[i],v=y[i],a=x[j]-u,b=y[j]-v,d=x[k]-u,e=y[k]-v
  const area=a*e-b*d
  // Back faces of continuous solids are hidden by their nearer side.
  // Leave the two faces of open hems and thin ornaments visible.
  if(side?area*side<.014:abs(area)<.014)return
  const x1=max(0,ceil(min(u,x[j],x[k]))),x2=min(W-1,floor(max(u,x[j],x[k])))
  if(x2<x1)return
  const y1=max(0,ceil(min(v,y[j],y[k]))),y2=min(H-1,floor(max(v,y[j],y[k])))
  if(y2<y1)return
  const w=z[i],c=z[j]-w,f=z[k]-w
  const inv=1/area,dx=(c*e-b*f)*inv,dy=(a*f-c*d)*inv
  // Smooth materials are lit once per vertex. In the software path, skip
  // the independent primitive normal entirely for these triangles.
  let shade=0,dl=0,dh=0,color=0
  if(smooth){
   shade=irradiance[i];dl=irradiance[j]-shade;dh=irradiance[k]-shade
  }else{
   const nx=-dx*scale,ny=-dy*scale,L=(.36*nx-.79*ny+.46)/sqrt(nx*nx+ny*ny+1)
   if(!texture)color=pal[min(23,max(0,10+L*14|0))]
   else shade=complexion?.992+.045*L:paint?.97+.148*L:max(.55,min(1.17,.878+L*.258))
  }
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
   const lx=dl*ux+dh*vx,ly=dl*uy+dh*vy
   if(texture){
    const ua=U[j]-U[i],ub=U[k]-U[i],va=V[j]-V[i],vb=V[k]-V[i]
    du=ua*ux+ub*vx;dv=va*ux+vb*vx;su=ua*uy+ub*vy;sv=va*uy+vb*vy
   }
   for(let Y=y1;Y<=y2;Y++){
    const select=xh+(Y-yh)*edge,opposite=Y<ym?xh+(Y-yh)*before:xm+(Y-ym)*after
    const l=max(x1,ceil(min(select,opposite)-.0002)),r=min(x2,floor(max(select,opposite)+.0002))
    if(l>r)continue
    let o=Y*W+l,stop=Y*W+r,Z=w+(l-u)*dx+(Y-v)*dy
    if(!texture){
     for(;o<=stop;o++,Z+=dx)if(Z>=depth[o]){depth[o]=Z;ink[o]=color}
    }else{
     let tu=U[i]+(l-u)*du+(Y-v)*su,tv=V[i]+(l-u)*dv+(Y-v)*sv

     let illumination=shade+lx*(l-u)+ly*(Y-v)
     for(;o<=stop;o++,Z+=dx,tu+=du,tv+=dv,illumination+=lx){
      if(Z<depth[o]||fringe&&(texels[(tu+.5|0)+size*(tv+.5|0)]>>>24)<126)continue
      depth[o]=Z
      const rgb=blend?filtered(texels,size,tu,tv):texels[(tu|0)+size*(tv|0)]
      ink[o]=alpha|(min(255,((rgb>>16)&255)*illumination+3)<<16)|(min(255,((rgb>>8)&255)*illumination)<<8)|min(255,(rgb&255)*illumination)
     }
    }
   }
   return
  }
  for(let Y=y1;Y<=y2;Y++){
   let A=(x1-u)*ux+(Y-v)*uy,B=(x1-u)*vx+(Y-v)*vy,Z=w+(x1-u)*dx+(Y-v)*dy
   for(let X=x1,o=Y*W+x1;X<=x2;X++,o++,A+=ux,B+=vx,Z+=dx){
    if(A<-.00001||B<-.00001||A+B>1.00001||Z<depth[o])continue
    if(!texture){depth[o]=Z;ink[o]=color;continue}

    const tu=U[i]+A*(U[j]-U[i])+B*(U[k]-U[i]),tv=V[i]+A*(V[j]-V[i])+B*(V[k]-V[i])
    if(fringe&&(texels[(tu+.5|0)+size*(tv+.5|0)]>>>24)<126)continue
    depth[o]=Z
    const rgb=blend?filtered(texels,size,tu,tv):texels[(tu|0)+size*(tv|0)]
    const illumination=shade+dl*A+dh*B
    const g=min(255,((rgb>>8)&255)*illumination),r0=min(255,(rgb&255)*illumination),b0=min(255,((rgb>>16)&255)*illumination+3)
    ink[o]=alpha|(b0<<16)|(g<<8)|r0
   }
  }
 }
 // View-space key light + a soft reflected sky. Fold highlights are broad
 // for satin, muted for leather, narrow and grazing for polished plates.
 function lit(nx,ny,nz){
  const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
  nx*=inv;ny*=inv;nz*=inv
  const rim=1-abs(nz),edge=rim*rim*rim
  const fill=.321*nx-.756*ny+.468*nz
  const half=max(0,.237*nx-.53*ny+.814*nz)
  const h=half*half*half*half,shine=h*h
  const glimmer=flash*max(0,.49+.44*nx+.29*ny+.3*rim)
  if(texture.finish===3)return .841+.253*fill+.194*edge+.34*shine*shine*shine+.31*glimmer
  if(texture.finish===2)return .895+.198*fill+.114*edge+.058*shine+.14*glimmer
  if(texture.skin)return .979+.077*fill+.036*edge+.063*glimmer
  return (texture.paint?.891:.864)+.203*fill+.133*edge+.084*h+.19*glimmer
 }
 // An open woven surface uses explicit UVs. It shares the skeleton's depth
 // buffer with the body, even when the wind pulls a fold past a limb.
 function panel(rows,id,base=0x32324c){
  const N=rows[0].length
  texture=sampleTile(id,sampleSize,dye)
  bind()
  const n=texture?texture.n-1:0,pal=texture?null:palette(base)
  for(let i=0;i<rows.length;i++){
   const row=rows[i]
   for(let j=0;j<N;j++){
    const [X,Y,Z,u,v]=row[j],k=i*N+j
    vertex(k,X,Y,Z)
    U[k]=u*n;V[k]=v*n
   }
  }
  smooth=!!texture&&(!small||hero&&texture.paint)
  // Derivatives are centred at the shared vertex in deformed space.
  // Compensate for viewport scale before forming the two-sided normal.
  if(smooth)for(let k=0,last=rows.length*N;k<last;k++){
   const a=k%N?k-1:k,d=(k+1)%N?k+1:k
   const c=k>=N?k-N:k,e=k+N<last?k+N:k
   const ux=x[d]-x[a],uy=y[d]-y[a],uz=(z[d]-z[a])*scale
   const vx=x[e]-x[c],vy=y[e]-y[c],vz=(z[e]-z[c])*scale
   const nz=ux*vy-uy*vx,face=nz<0?-1:1
   irradiance[k]=lit((uy*vz-uz*vy)*face,(uz*vx-ux*vz)*face,abs(nz))
  }
  for(let i=1;i<rows.length;i++)for(let j=1;j<N;j++){
   const k=i*N+j
   tri(k-N-1,k-N,k,pal,0)
   tri(k-N-1,k,k-1,pal,0)
  }
  smooth=false;texture=null
 }
 // Sweep elliptical sections along a bone chain. At a shared joint the
 // cross-section follows the bisector of the two bones, keeping the skin closed.
 function cloth(nodes,id,N=10,vertical=false,axis=0,base=0x32324c){
  texture=typeof id==='number'?sampleTile(id,sampleSize,dye):id
  bind()
  loft(nodes,base,N,vertical,axis)
  texture=null
 }
 function loft(nodes,color,N=7,vertical=false,axis=0){
  smooth=!!texture&&(!small||hero&&texture.paint)
  if(small)N=min(N,texture?hero&&texture.paint?8:6:5)
  const ring=circle(N),C=texture?cos(axis):0,S=texture?sin(axis):0,last=nodes.length-1
  const solid=nodes[0][3]<1.5&&nodes[last][3]<1.5||small&&(nodes[0][3]<2&&nodes[last][3]<2||texture&&last>=3)
  let length=0
  if(texture)for(let k=1;k<=last;k++){
   const a=nodes[k],p=nodes[k-1],dx=a[0]-p[0],dy=a[1]-p[1]
   length+=sqrt(dx*dx+dy*dy)
   cumulative[k]=length
  }
  let ca=1,sa=0,sz=0,cz=1,along=0
  for(let i=0;i<nodes.length;i++){
   const a=nodes[i],p=nodes[i-1]||a,q=nodes[i+1]||a
   if(!vertical){
    const dx=q[0]-p[0],dy=q[1]-p[1],len=sqrt(dx*dx+dy*dy)
    if(len>.001){
     ca=dy/len;sa=-dx/len
     const dz=q[2]-p[2],d=sqrt(len*len+dz*dz)
     sz=dz/d;cz=len/d
    }
   }
   if(texture)along=cumulative[i]*(texture.n-1)/(length||1)
   const radius=a[3],width=a[4]??radius,twist=a[6],bend=a[7]||0
   const tc=twist?cos(twist):1,ts=twist?sin(twist):0
   const off=i*N
   for(let j=0;j<N;j++){
    const u=ring[j][0],v=ring[j][1]
    if(texture){
     U[off+j]=(.5+.498*(u*S-v*C))*(texture.n-1)
     V[off+j]=along
    }
    if(smooth){
     const a=u*max(.12,width),b=v*max(.12,radius)
     const dx=twist||bend?a*tc-b*ts:a*ca+b*sa*sz
     const dy=twist||bend?b*bend:a*sa-b*ca*sz
     const dz=twist||bend?b*tc+a*ts:b*cz
     irradiance[off+j]=lit(dx*cs-dz*sn,dy,dx*sn+dz*cs)
    }
    if(twist||bend)vertex(off+j,a[0]+u*radius*tc-v*width*ts,a[1]+v*width*bend,a[2]+v*width*tc+u*radius*ts)
    else vertex(off+j,a[0]+u*radius*ca+v*width*sa*sz,a[1]+u*radius*sa-v*width*ca*sz,a[2]+v*width*cz)
   }
   if(!i)continue
   const pal=texture?null:palette(p[5]??color)
   const side=solid?(vertical?Math.sign(a[1]-p[1]):1):0
   for(let j=0;j<N;j++){
    const u=off+j,v=off+(j+1)%N
    tri(u,v,u-N,pal,side);tri(v,v-N,u-N,pal,side)
   }
  }
  smooth=false
 }
 // Depth-test each visible point of a polished core against the weapon's
 // setting. Lighting stays in view space as the mount turns with the hand.
 function crystal(X,Y,Z,rad,rgb,time){
  const u=x0+(X*cs-Z*sn)*scale,v=y0+Y*scale,w=X*sn+Z*cs
  const a=rad*scale
  l=min(l,u-a);r=max(r,u+a);t=min(t,v-a);b=max(b,v+a)
  if(device)return device.crystal(u,v,w,rad,a,rgb,time,sn)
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
 function surface({points,indices,side=0,hair=false},map,pivot,blink){
  texture=map
  bind()
  smooth=(side===1&&!small)||hair
  const look=side===1&&pivot.look
  // Hero features use pixel boundaries measured on the complete atlas.
  const n=side===1&&pivot.size<1?map.n:map.n-1
  const C=cos(pivot.a),S=sin(pivot.a),ct=cos(pivot.twist||0),st=sin(pivot.twist||0)
  for(let i=0;i<points.length;i++){
   const point=points[i],[X,v,w,s,q,fall]=point,size=pivot.size||1
   const rise=look?point[6]*look.lip+point[7]*look.brow:0
   const h=((v+5-rise)*.926+fall*3.1)*size-5+(pivot.jaw||0)*max(0,(v+15)*.102),u=X*.901*size
   const drift=hair?point[6]:0
   const wind=drift?drift*(sin(pivot.time*.068+w*.089+q*4)*.53-.13*pivot.carry-1.41*pivot.wind-.8*pivot.drift):0
   const turn=(u+wind)*ct-w*.899*size*st,H=h+drift*(pivot.toss||0)*.24
   vertex(i,pivot.x+turn*C-H*S,pivot.y+turn*S+H*C,w*.899*size*ct+(u+wind)*st+(drift?drift*pivot.tip*.47:0))
   if(hair){
    const side=(u*sn+w*.9*cs)/14
    const lobe=max(0,1-abs(v+25.9+1.52*side+1.31*st)*.251)
    irradiance[i]=(.961+.058*side+.159*lobe*lobe+flash*.098*(.78+.22*side)-.046*drift+(point[9]||0))
   }else if(smooth){
    const jaw=min(1,max(0,(v+15)*.102))
    const edge=min(1,abs(w)*.069)
    irradiance[i]=1.006+.019*st-.169*edge**3-.071*jaw*jaw-.046*edge*jaw+.018*max(0,1-abs(v+16)*.16)+(point[9]||0)
   }
   if(map.temple){U[i]=point[10]*n;V[i]=point[11]*n}
   else{
    U[i]=s*n+(look?point[8]*look.eyes:0)
    V[i]=(blink&&q>.48&&q<.66&&abs(s-.54)<.26?q+blink*(q<.56?-.048:.024):q)*n
   }
  }
  for(let i=0;i<indices.length;i+=3)tri(indices[i],indices[i+1],indices[i+2],null,side)
  smooth=false;texture=null
 }
 // Orthographic portrait surface. Sample a curved depth shell so raised arms,
 // the collar and a passing sword can cross in front of the face.
 function face({pixels,n,eyeX,eyeY,centered},X,Y,height,a,blink,depthOffset=0){
  if(device)throw Error('Legacy face needs the software renderer')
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
 function end(target,frame,direct=false,echo=null){
  const L=max(1,floor(l)-2),R=min(W-2,ceil(r)+2),T=max(1,floor(t)-2),B=min(H-2,ceil(b)+2)
  if(L>=R||T>=B)return
  if(device){
   const w=R-L+1,h=B-T+1,source=device.render(L,T,w,h,scale)
   if(frame)frame(target,L/scale-originX,T/scale-originY,(R+1)/scale-originX,(B+1)/scale-originY)
   target.drawImage(...source,L/scale-originX,T/scale-originY,w/scale,h/scale)
   if(echo)echo.drawImage(...source,L/scale-originX,T/scale-originY,w/scale,h/scale)
   return
  }
  const rim=scale>2&&!pocket,near=ceil(.91*scale),right=near-2*W,left=-near-W
  for(let Y=T;Y<=B;Y++){
   for(let X=L,o=Y*W+L;X<=R;X++,o++){
    if(depth[o]<-9000){
     if(depth[o-1]>-9000||depth[o+1]>-9000||depth[o-W]>-9000||depth[o+W]>-9000)ink[o]=0xef281327
     continue
    }else if((ink[o]>>>24)===254){
     // A soft key line under the jaw is attached to the visible depth edge.
     // Only ink the silhouette where skin lies in front of the throat.
     const down=o+W
     if((ink[down]>>>24)===255&&depth[o]>depth[down]+.88){
      const v=ink[o]
      ink[o]=0xff000000|((v&0xfefefe)>>>1)+0x171526
     }else ink[o]|=0xff000000
    }else if(depth[o]-depth[o+1]>10||depth[o]-depth[o+W]>11){
     const v=ink[o];ink[o]=0xff000000|((v&0xfefefe)>>>1)+0x110610
    }
    // At turntable resolution the sky lights the exposed left contour and
    // warm sunlight grazes the upper right edge. A nearer piece of the
    // costume shields the one beneath it. All taps use the shared Z buffer.
    if(rim&&Y>near&&X>near&&X<W-near-1){
     const z0=depth[o],a=z0-depth[o+right],b=z0-depth[o+left],up=z0-depth[o-near*W]
     if(a>2||b>2||up>2||min(a,b,up)<-1.6){
      const light=min(1,max(0,(a-1.7)*.149))+min(.42,max(0,(up-2.5)*.064))
      const sky=min(1,max(0,(b-2.1)*.142))
      const shade=1-min(.15,max(0,(-min(a,b,up)-1.4)*.034))
      const v=ink[o],r0=(v&255)*shade,g=(v>>8&255)*shade,b0=(v>>16&255)*shade
      const red=r0+(259-r0)*(.287*light+.093*sky)
      const green=g+(248-g)*(.208*light+.187*sky)
      const blue=b0+(257-b0)*(.143*light+.341*sky)
      ink[o]=0xff000000|(min(255,blue)<<16)|(min(255,green)<<8)|min(255,red)
     }
    }
   }
  }
  // Gameplay layers are already 430×328 with the same origin. On a
  // constrained device send the dirty rectangle straight to that layer.
  if(direct&&small){
   target.putImageData(pixels,0,0,L-1,T-1,R-L+3,B-T+3)
   return [L-1,T-1,R-L+3,B-T+3]
  }
  // Pixel storage lives on the CPU. If the temporary 2D canvas is still
  // unavailable after a GPU reset, present it through a fresh one.
  if(ctx.isContextLost?.()){
   canvas=document.createElement('canvas')
   canvas.width=W;canvas.height=H
   ctx=canvas.getContext('2d',{willReadFrequently:true})
  }
  ctx.putImageData(pixels,0,0,L-6,T-6,R-L+13,B-T+13)
  if(frame)frame(target,L/scale-originX,T/scale-originY,(R+1)/scale-originX,(B+1)/scale-originY)
  target.drawImage(canvas,L,T,R-L+1,B-T+1,L/scale-originX,T/scale-originY,(R-L+1)/scale,(B-T+1)/scale)
  if(echo)echo.drawImage(canvas,L,T,R-L+1,B-T+1,L/scale-originX,T/scale-originY,(R-L+1)/scale,(B-T+1)/scale)
 }
 return {begin,loft,cloth,panel,ball,crystal,face,surface,end,softSkin}
}
