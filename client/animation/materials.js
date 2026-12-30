import {design,swatches,faceIndex,safeLook} from '../../config/identity.js'
const {min,max,round}=Math
const dyes=swatches.dye.map(x=>parseInt(x.slice(1),16)||0)
const colors=swatches.color.map(x=>parseInt(x.slice(1),16)||0)
const eyes=swatches.iris.map(x=>parseInt(x.slice(1),16)||0)
// In shadow the neck and ears still pick up the undertone of the cheeks.
const skin=[0xf8c6a9,0xf3b693,0xd29070,0xa06049]
const rose=[0xffd1bf,0xf9bca4,0xdf9a7e,0xa56650]
const guides=[
 [106,150,81,109,130],[101,150,75,111,125],[100,149,74,111,125],
 [106,147,81,106,129],[104,152,80,113,128],[102,147,77,107,126],
 [104,155,79,115,128],[105,156,79,115,128],[100,156,76,115,124],
 [106,149,81,111,131],[105,151,80,109,129],[101,150,77,108,124],
 [114,150,90,113,136,12],[103,139,79,98,126,17],[97,149,72,105,121,13],[96,150,73,114,118,12]
]
export {guides}
const profiles=new Map()
export function appearance(p){
 const look=safeLook(p.look),face=faceIndex(p.job,look)
 if(face<0)return null
 const key=look*16+face
 let spec=profiles.get(key)
 if(spec)return spec
 const base=design(p.job,look)
 const width=[1,.94,1.083][base.build]
 const heavy=p.job==='saint'||p.job==='tech'
 const build=base.body?[12.55+heavy*.84,8.63+heavy*.44,15.12,5.13]:[14.45+heavy*1.31,10.62+heavy*.75,15.18,6.28]
 spec={...base,id:face,width,bodySize:build.map(n=>n*width),hairColor:colors[base.color],
  jewel:dyes[base.dye],neckSkin:(base.body?rose:skin)[base.tone],irisColor:eyes[base.iris]}
 if(profiles.size>=96)profiles.delete(profiles.keys().next().value)
 profiles.set(key,spec)
 return spec
}
// Map the original value range onto a dye ramp, retaining metallic embroidery,
// the deepest folds and the brightest specular highlights. Called on cache miss only.
function mix(v){return max(0,min(255,round(v)))}
function tint(r,g,b,rgb,k,lum){
 const u=lum*.0069,h=max(0,(lum-149)*1.46)
 return [r*(1-k)+min(255,(rgb>>16)*u+h)*k,
  g*(1-k)+min(255,(rgb>>8&255)*u+h)*k,
  b*(1-k)+min(255,(rgb&255)*u+h)*k]
}
export function dyeFabric(data,index){
 const rgb=dyes[index]
 if(!rgb)return
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2]
  if(r>g*.98&&g>b+14&&g>78)continue
  const lum=.3*r+.47*g+.23*b
  const result=tint(r,g,b,rgb,index===5?.86:.77,lum)
  data[i]=result[0];data[i+1]=result[1];data[i+2]=result[2]
 }
}
// The fronts contain hair and flat jewellery outside the original facial
// contour. Extend the cheek albedo for the 3D cheek and jaw returns so
// jewellery is only drawn on the ear mesh. Derive colour from the tinted
// skin on each side of the nose. Keep icons, eye whites and lip UVs intact.
export function cheekReturn(data,spec){
 const [cx,lip,,eye]=guides[spec.id]
 const stop=lip+32
 for(const sign of [-1,1]){
  const tone=[0,0,0]
  let count=0
  for(let y=eye+14;y<eye+22;y++)for(let x=14;x<24;x++){
   const k=4*(y*192+cx+x*sign)
   if(data[k+3]<164||data[k]<data[k+1]+7||data[k]<data[k+2]+9||data[k]<106)continue
   for(let c=0;c<3;c++)tone[c]+=data[k+c]
   count++
  }
  if(!count)continue
  for(let c=0;c<3;c++)tone[c]/=count
  for(let y=eye+4;y<=stop;y++){
   const d=y-eye
   const outer=max(5,42.3-.19*d-.34*max(0,d-11)-.32*max(0,d-32))
   const centre=min(1,(d-4)*.145)
   for(let x=Math.floor(outer-5);x<81;x++){
    const k=4*(y*192+cx+x*sign)
    let fade=min(1,max(0,(x-outer+5)/8.25))*centre
    fade=fade*fade*(3-2*fade)
    const shade=1-.118*min(1,x/65)**2-.091*min(1,max(0,d-25)/34)
    for(let c=0;c<3;c++){
     const target=tone[c]*shade+(c===0?3:c===2?2:0)
     data[k+c]+=fade*(target-data[k+c])
    }
    data[k+3]+=fade*(255-data[k+3])
   }
  }
 }
}
// Compensate for the two bilinear samples on the way to the canvas.
// Limit the gain to facial ink and keep the portrait source untouched.
export function featureInk(data,source,spec){
 const [cx,lip,,eye]=guides[spec.id]
 for(let y=eye-29;y<=lip+7;y++)for(let x=-43;x<=43;x++){
  const w=max(0,min(1,(43-Math.abs(x))*.16,(29-Math.abs(y-eye))*.14))
  const mouth=max(0,min(1,(18-Math.abs(x))*.14,(8-Math.abs(y-lip))*.25))
  const gain=.71*w+.39*mouth
  if(gain<=0)continue
  const i=(y*192+x+cx)*4
  for(let k=i;k<i+3;k++){
   const edge=source[k]-.25*(source[k-4]+source[k+4]+source[k-768]+source[k+768])
   data[k]+=min(26,max(-26,edge*gain))
  }
 }
}
// Use the original iris, lid and lash positions, including for custom dyes.
// Indirect sky light catches under the iris and a smaller glint sits above it.
export function eyeshine(pixels,spec){
 const [,,left,centre,right]=guides[spec.id]
 const feminine=spec.body===1
 for(const x of [left,right]){
  const y=centre+(spec.id===4?1:0),radius=feminine?6.55:6.23
  for(let t=-14;t<=14;t++)for(let d=-18;d<=18;d++){
   const k=((y+t)*192+x+d)*4
   const arc=(d/radius)**2+((t-.85)/6.43)**2
   const w=max(0,min(1,1.58-arc*1.52))
   const glow=w*min(1,max(0,t*.32))
   const glint=max(0,1-((d+2.55)**2+(t+.91)**2)*.34)
   const fleck=max(0,1-((d-2.95)**2+(t-3.1)**2)*.68)
   for(let c=0;c<3;c++){
    const v=pixels[k+c]
    const light=v+(c===0?10:c===1?13:17)*glow-.182*(v-22)*w*min(1,max(0,-t*.54))
    pixels[k+c]=mix(light+(255-light)*(glint*.72+fleck*.47))
   }
  }
 }
}
export function shadeHead(pixels,spec,back){
 const [cx,,le,ey,re]=guides[spec.id]
 const tone=[[1,1,1],[1,.98,.91],[.89,.76,.65],[.66,.47,.4]][spec.tone]
 const rgb=spec.hairColor,eye=spec.irisColor
 if(!rgb&&!eye&&!spec.tone)return
 for(let i=0;i<pixels.length;i+=4){
  if(pixels[i+3]<8)continue
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
  const x=(i/4)%192,y=(i/768)|0
  const dx=(x-cx)/63,dy=(y-ey-2)/66
  const inFace=!back&&dx*dx+dy*dy<1.07
  const irisD=((min(Math.abs(x-le),Math.abs(x-re)))/6.7)**2+((y-ey-.65)/5.9)**2
  const iris=inFace&&irisD<1
  const lum=.3*r+.51*g+.19*b
  let c
  if(iris&&eye&&lum>22&&lum<208){
   // Fade into the iris rim without tinting the whites, lashes or eyelids.
   const irisStrength=min(1,(1-irisD)*2.8,min(1,(lum-22)/31))
   c=tint(r,g,b,eye,irisStrength*.86,lum*1.12)
  }else if(inFace&&r>b+8&&r>g+6&&g>b-20&&r>83&&(y>ey-20||lum>145)){
   if(!spec.tone)continue
   const soft=.85+.15*min(1,max(0,(y-ey+26)/16))
   c=[r*(1+(tone[0]-1)*soft),g*(1+(tone[1]-1)*soft),b*(1+(tone[2]-1)*soft)]
  }else if(iris||inFace&&y>=ey-3&&y<=ey+12&&min(Math.abs(x-le),Math.abs(x-re))<=13)continue
  else if(rgb){
   if(!back&&r>g+32&&g>b+30&&lum>117&&y<ey-16)continue
   const ref=[188,75,165,104,75,169,170,75,144,114,74,152][spec.id]
   c=tint(r,g,b,rgb,.88,min(255,lum*137/ref))
  }else continue
  pixels[i]=mix(c[0]);pixels[i+1]=mix(c[1]);pixels[i+2]=mix(c[2])
 }
}
