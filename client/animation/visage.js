import {coiffure} from './coiffure.js'
import {perform} from './expression.js'
import {appearance,shadeHead,cheekReturn,eyeshine,featureInk} from './materials.js'
import {act,intent} from './acting.js'
import {skull,cervical} from './skull.js'
// Painted albedo for the head surface. Atlas bounds exclude the gutters.
// Cache screen-space mip levels once, never read back the gameplay canvas.
const cells=[
 [0,0,357,344,.65,.56],[363,13,351,332,.64,.57],[723,0,363,359,.68,.57],
 [0,353,358,350,.65,.52],[360,365,364,348,.66,.55],[730,375,356,338,.66,.53],
 [0,720,357,346,.69,.56],[362,718,348,341,.69,.45],[724,724,362,357,.69,.46],
 [0,1086,356,356,.65,.55],[363,1083,360,358,.67,.5],[726,1080,360,360,.68,.49]
]
const slot={blade:0,mage:1,soul:2,tech:3,shade:4,saint:5}
const angles=new Image()
angles.src=new URL('client/media/angles.webp?v=092',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
const atlas=new Image(),masks=new Image(),cache=new Map()
atlas.fetchPriority='high'
masks.fetchPriority='low'
atlas.src=new URL('client/media/faces.webp?v=080b',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
masks.src=atlas.src.replace('faces.webp','crests.webp')
const hunters=new Image()
hunters.fetchPriority='low'
hunters.src=angles.src.replace('angles.webp?v=092','hunters.webp?v=140')
const profiles=new Image(),citizens=new Image(),locksAtlas=new Image()
locksAtlas.src=angles.src.replace('angles.webp?v=092','locks.webp?v=140')
citizens.src=angles.src.replace('angles.webp?v=092','citizens.webp?v=130')
const townsfolk=[0,1,2,3].map(i=>({id:i+12,face:i===1?2:0,body:i===0||i===3?1:0,tone:i===1?2:0,iris:0,color:0}))
profiles.src=angles.src.replace('angles.webp?v=092','profiles.webp?v=120')
export const faceReady=Promise.allSettled([atlas.decode(),angles.decode(),profiles.decode(),citizens.decode(),locksAtlas.decode()])
export const ready=Promise.allSettled([faceReady,masks.decode(),hunters.decode()])
export function crest(m,index,x,y,size,tilt,depth=0){
 const src=index>=24?hunters:index>=12?atlas:masks
 if(!src.complete||!src.naturalWidth)return false
 const id=-index-1
 let material=cache.get(id)
 if(!material){
  const n=96,cv=document.createElement('canvas');cv.width=cv.height=n
  const c=cv.getContext('2d',{willReadFrequently:true})
  const s=src.naturalWidth/3,j=index%12
  c.imageSmoothingQuality='high'
  const inset=src===hunters?3.75:1
  c.drawImage(src,j%3*s+inset,Math.floor(j/3)*s+inset,s-2*inset,s-2*inset,0,0,n,n)
  material={pixels:new Uint32Array(c.getImageData(0,0,n,n).data.buffer),n}
  cache.set(id,material)
 }
 m.face(material,x,y,size,tilt,0,depth)
 return true
}
const tinted=new Map()
// The twelve swatches wrap around the volume of each haircut.
function profileCloth(spec){
 if(!locksAtlas.naturalWidth)return null
 const cv=document.createElement('canvas'),n=cv.width=cv.height=192
 const c=cv.getContext('2d',{willReadFrequently:true}),d=locksAtlas.naturalWidth/3
 c.drawImage(locksAtlas,spec.id%3*d+2,Math.floor(spec.id/3)*d+2,d-4,d-4,0,0,n,n)
 const image=c.getImageData(0,0,n,n)
 if(spec.color)shadeHead(image.data,spec,true)
 return {n,texels:new Uint32Array(image.data.buffer),temple:true}
}
function neckReturn(texels,spec){
 const rgb=spec.neckSkin
 for(let y=97;y<192;y++){
  const ink=Math.max(0,Math.min(1,(y-97)/17)),shade=.879-.134*Math.min(1,Math.max(0,(y-127)/40))
  for(let x=0;x<192;x++){
   const j=y*192+x,v=texels[j]
   const r=(v&255)*(1-ink)+(rgb>>16)*ink*shade
   const g=(v>>8&255)*(1-ink)+(rgb>>8&255)*ink*(shade-.028)
   const b=(v>>16&255)*(1-ink)+(rgb&255)*ink*shade
   texels[j]=0xff000000|(b<<16)|(g<<8)|r
  }
 }
}
function albedo(spec,back=false){
 const key=(((spec.id*6+spec.color)*5+spec.iris)*4+spec.tone)*2+Number(back)
 if(tinted.has(key)){
  const hit=tinted.get(key)
  if(back&&spec.id<12&&!hit.weft&&locksAtlas.naturalWidth)hit.weft=profileCloth(spec)
  return hit
 }
 const npc=spec.id>=12,columns=npc?4:3
 const i=npc?spec.id-12+(back?4:0):spec.id%6+(back?6:0)
 const source=npc?citizens:spec.id>=6?profiles:angles
 const cv=document.createElement('canvas'),n=cv.width=cv.height=192
 const c=cv.getContext('2d',{willReadFrequently:true}),d=source.naturalWidth/columns
 c.drawImage(source,i%columns*d,Math.floor(i/columns)*d,d,d,0,0,n,n)
 const image=c.getImageData(0,0,n,n)
 if(!npc)shadeHead(image.data,spec,back)
 if(!npc&&!back)eyeshine(image.data,spec)
 const raw=new Uint8ClampedArray(image.data),icon=back?null:raw
 if(!npc&&!back){
  featureInk(image.data,raw,spec)
  cheekReturn(image.data,spec)
 }
 const texels=new Uint32Array(image.data.buffer)
 // Extend hair at transparent UV margins without sampling adjacent tiles.
 for(let v=0;v<n;v++)for(const dir of [-1,1]){
  let last=texels[v*n+96]
  for(let x=96;x>=0&&x<n;x+=dir){
   const j=v*n+x
   if((texels[j]>>>24)>145)last=texels[j]
   else texels[j]=last
  }
 }
 // Clamp the cropped crown, chin and alpha gutters to the nearest
 // opaque row. Bilinear filtering must never draw a black seam.
 for(const dir of [-1,1])for(let row=96;row>=0&&row<n;row+=dir){
  if((texels[row*n+96]>>>24)>145)continue
  const src=(row-dir)*n
  texels.copyWithin(row*n,src,src+n)
 }
 const map={n,texels,skin:true,features:!back,icon,tone:spec.tone}
 if(!npc)map.cut={n,texels:new Uint32Array(raw.buffer),fringe:true}
 if(back){
  // Use only the uninterrupted lock of hair over the nape for the moving
  // strands. The full back atlas also includes earrings and skin.
  const side=80,subset=new Uint32Array(side*side)
  for(let j=0;j<side;j++){
   const skipBand=spec.id===3||spec.id===9
   const off=(skipBand?16+(j>>1):j+36)*n+56
   subset.set(texels.subarray(off,off+side),j*side)
  }
  map.strand={n:side,texels:subset}
  if(!npc){
   map.weft=profileCloth(spec)
   neckReturn(texels,spec)
  }
 }
 if(tinted.size>=28)tinted.delete(tinted.keys().next().value)
 tinted.set(key,map)
 return map
}
// The equipment panel and roster read the same eye, hair and skin dye as
// the head mesh. A disconnected card is never repainted by a late download.
export function paintFace(canvas,hero){
 const spec=appearance(hero)
 if(!canvas||!spec)return
 faceReady.then(()=>{
  if(!canvas.isConnected||!angles.naturalWidth)return
  const head=albedo(spec)
  const cv=document.createElement('canvas')
  cv.width=cv.height=192
  cv.getContext('2d').putImageData(new ImageData(head.icon,192,192),0,0)
  const ctx=canvas.getContext('2d'),n=canvas.width
  ctx.clearRect(0,0,n,n);ctx.imageSmoothingQuality='high'
  ctx.drawImage(cv,0,0,192,185,0,0,n,n*185/192)
 })
}
export function instructorHair(){
 return citizens.naturalWidth?albedo(townsfolk[2],true).strand:null
}
export function hairMap(spec){
 if(!angles.naturalWidth||spec.id>=6&&!profiles.naturalWidth)return
 const map=albedo(spec,true)
 return map.weft||map.strand
}
export function headReady(p){
 return p.citizen?citizens.naturalWidth:angles.naturalWidth&&(!(p.look&1)||profiles.naturalWidth)
}
export function visage(m,r,p,low){
 const npc=typeof p.job==='number',job=npc?p.job:slot[p.job]
 if(npc?citizens.naturalWidth:job!=null&&angles.naturalWidth&&(!(p.look&1)||profiles.naturalWidth)){
  const spec=npc?townsfolk[job]:appearance(p)
  const [front,back,locks]=skull(spec.id,low,spec.face),pivot=cervical(r)
  const phase=(r.clock/60+job*.38)%4.37
  const rear=albedo(spec,true)
  const pose=npc?null:intent(r,p,spec.id,low)
  if(pose)pivot.jaw=pose.jaw
  m.surface(back,rear,pivot,0)
  m.surface(locks,rear,pivot,0)
  const skin=albedo(spec)
  if(!npc){
   coiffure(m,r,pivot,spec,skin,rear,low)
   pivot.look=pose.look
   m.surface(front,act(skin,spec.id,pose),pivot,0)
   return true
  }
  adorn(m,r,p,pivot,rear,low)
  pivot.jaw=p.feeling?.jaw||0
  const blink=phase<.152?Math.sin(phase*Math.PI/.152)**2:0
  const face=p.feeling||(!low&&blink>.02?{blink}:null)
  m.surface(front,face?perform(skin,spec.id,null,face,r.clock):skin,pivot,face?0:blink)
  return true
 }
 if(!atlas.complete||!atlas.naturalWidth||p.citizen&&Math.sin(r.yaw)<-.36)return false
 const i=slot[p.job]??6+p.job,cell=cells[i]
 const n=p.preview?192:p.citizen?48:72,id=i*200+n
 let material=cache.get(id)
 if(!material){
  const cv=document.createElement('canvas');cv.width=cv.height=n
  const c=cv.getContext('2d',{willReadFrequently:true})
  c.imageSmoothingQuality='high'
  c.drawImage(atlas,...cell.slice(0,4).map(q=>q*atlas.naturalWidth/1086),0,0,n,n)
  material={pixels:new Uint32Array(c.getImageData(0,0,n,n).data.buffer),n,eyeX:cell[4],eyeY:cell[5]}
  cache.set(id,material)
 }
 const t=r.clock*.016667,phase=(t+i*.38)%4.37
 const blink=phase<.139?Math.sin(phase*Math.PI/.139):0
 const height=i===7?37:i===6?36:i===3?33.8:32.7
 const nod=(r.gaze||0)+.028*Math.sin(t*2.7+i)+.023*Math.sin(t*1.7)
 const express=p.feeling&&p.citizen
 m.face(express?perform(material,i,cell,p.feeling,r.clock):material,r.neck[0],r.neck[1]-3.4,height,nod,express?0:blink)
 return true
}
// NPC headwear is attached in skull space. It stays behind the eyelids
// and travels through depth during a greeting, turn or spoken nod.
function adorn(m,r,p,pivot,rear,low){
 const {a,twist}=pivot,C=Math.cos(a),S=Math.sin(a),ct=Math.cos(twist),st=Math.sin(twist)
 const at=(x,y,z,rad,w=rad)=>{
  const u=x*ct-z*st
  return [pivot.x+u*C-y*S,pivot.y+u*S+y*C,x*st+z*ct,rad,w]
 }
 const ornament=(x,y,z,w,h,d,c)=>m.ball(...at(x,y,z).slice(0,3),w,h,d,c,low?5:9)
 const gold=0xe7b958
 if(p.job===0){
  m.cloth([at(-5,-39,-3,1),at(-5,-38,-2,8,9),at(-4,-35,-1,14,14),at(-2,-31,0,16,16),at(0,-28,0,13,14)],rear.strand,low?6:14,true,.6)
  m.loft([at(-2,-30,0,16.3,16.2),at(-2,-29.3,0,16.4,16.35)],gold,12,true)
  ornament(12,-32,7,1.3,1.9,1.7,gold)
  if(!low)for(let k=0;k<5;k++){
   const a=k*1.257-.31
   m.loft([at(11.9,-32,7,.94),at(12.1,-32+3*Math.sin(a),7+3*Math.cos(a),.08)],gold,5)
  }
  ornament(-14,-27,9,3.8,5.1,4,0x263361)
 }else if(p.job===1){
  m.cloth([at(3,-11,0,2,7),at(5,-8,0,5.4,10.6),at(7,-5,0,5,8),at(9,-1,0,3.8,5.2),at(11,1,0,.4,.7)],rear.strand,10,true)
  for(const s of [-1,1]){
   if(!low)ornament(.1,-15,14*s,1.1,2.1,1.35,gold)
  }
 }else if(p.job===2){
  for(const s of [-1,1]){
   ornament(-7,-23,13*s,1.7,3.2,1.6,gold)
   if(!low)m.cloth([at(3,-23,13*s,1.8),at(5,-16,13*s,2.3),at(5,-10,12*s,1.3),at(7,-5+r.toss*.18,12*s,.1)],rear.strand,7,false,.6*s)
  }
 }else{
  for(const s of [-1,1]){
   m.cloth([at(-9,-36,12*s,1),at(-9,-34,13*s,4),at(-8,-30,14*s,6.25),at(-8,-25,14*s,5.5),at(-9,-22,13*s,1)],rear.strand,9,true,s)
   for(let j=0;j<(low?2:5);j++){
    const t=j*1.257
    ornament(-3+2*Math.cos(t),-27+2*Math.sin(t),s*17,1.65,1.68,1.3,0xfff0d7)
   }
   ornament(-3,-27,s*18,1.45,1.4,1.4,gold)
  }
 }
}
