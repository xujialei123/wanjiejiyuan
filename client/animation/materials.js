import {design,swatches,faceIndex,safeLook} from '../../config/identity.js'
const {min,max,round}=Math
const dyes=swatches.dye.map(x=>parseInt(x.slice(1),16)||0)
const colors=swatches.color.map(x=>parseInt(x.slice(1),16)||0)
const eyes=swatches.iris.map(x=>parseInt(x.slice(1),16)||0)
const skin=[0xe4aa89,0xe6a57b,0xbe7850,0x84442f]
const guides=[
 [106,150,81,109,130],[101,150,75,111,125],[100,149,74,111,125],
 [106,147,81,106,129],[104,152,80,113,128],[102,147,77,107,126],
 [104,155,79,115,128],[105,156,79,115,128],[100,156,76,115,124],
 [106,149,81,111,131],[105,151,80,109,129],[101,150,77,108,124]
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
 const build=base.body?[12.35+heavy*1.35,8.35+heavy*.7,15.3,5.25]:[15.4+heavy*1.25,10.6+heavy*.75,14.4,6.42]
 spec={...base,id:face,width,bodySize:build.map(n=>n*width),hairColor:colors[base.color],
  jewel:dyes[base.dye],neckSkin:skin[base.tone],irisColor:eyes[base.iris]}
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
