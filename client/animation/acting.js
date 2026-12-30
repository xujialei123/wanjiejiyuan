// Facial acting follows the same clock as the rig. The character can
// glance, tighten the brow and breathe without opening the speaking jaw.
import {skills} from '../../config/game.js'
import {guides} from './materials.js'
import {feminine} from './features.js'
import {attend} from './skull.js'
const {max,min,abs,sin,PI,round}=Math
const clamp=t=>min(1,max(0,t))
const smooth=t=>t*t*(3-2*t)
const performanceByJob=[
 // exertion, half smile, brow lead, gaze, blink spacing in ticks
 [.81,.13,.88,.82,249],[.52,.4,.54,.77,213],[.4,.67,.35,.91,227],
 [.71,.83,.63,.75,276],[.6,.16,1,.84,259],[.46,.52,.51,.92,206]
]
export function intent(r,p,id,low=false){
 const [force,smirk,set,aim,period]=performanceByJob[id%6]
 const idle=attend(r,p),f=p.feeling,s=skills[p.cast?.id]
 const age=p.cast?.t??0,contact=s?.frames?.[0]??6
 const last=s?.frames?.at(-1)??contact,remain=(s?.end??last+6)-age
 const lead=p.cast?smooth(clamp((age+2)/(contact+2)))*smooth(clamp(remain/6)):0
 const release=lead*smooth(clamp((age-contact+2)/3))*smooth(clamp((last+7-age)/6))
 const recoil=p.stun?smooth(clamp(p.stun/6)):0
 const grimace=!p.hp?1:recoil
 const active=p.block||p.brace?.71:p.dash?.79:p.walk&&!p.stroll?.39:0
 const focus=max(active,lead,recoil)
 const emphasis=f?.accent||0,meaning=f?.mood||0
 const jaw=f?clamp(f.jaw||0):max(recoil*.28,release*force*(p.cast?.ultimate?.89:.42))
 const t=r.clock,when=(t+id*63+47)%period
 const local=when<10?when:when>51&&when<60&&id%3===2?when-51:10
 // Fast close, brief contact, slower release. Do not blink across a hit.
 const closure=local<3?smooth(local/3):1-smooth(clamp((local-4)/6))
 const blink=f?.blink??max(closure*(1-focus),grimace*(p.hp?.8:1))
 const glance=idle?.eyes||0
 const eyes=(glance*.88+focus*aim*.7)*clamp(1-blink*1.4)
 const lip=(idle?.lip||0)*.62+meaning*.41-.31*focus+smirk*release*.16
 const brow=(idle?.brow||0)*.5+.63*meaning-.21*emphasis-focus*set*.98+.33*recoil
 const smile=clamp(meaning*.52+smirk*emphasis*.22)-.35*focus+min(0,meaning)*.38
 const tension=max(set*focus,emphasis*.19,-meaning*.79)
 return {
  jaw,smile,wide:f?.wide??(.42+.24*release),blink,tension,
  look:low?null:{lip,brow,eyes:0},
  // A separate pupil translation leaves corners, lashes and hair fixed.
  track:(p.detail||p.dialogue||f)&&!low?eyes:0
 }
}
const faces=new WeakMap()
function buffer(src){
 let state=faces.get(src)
 if(!state){
  const map={n:src.n,texels:src.texels.slice(),skin:true,features:true,version:0}
  state={map,key:-1}
  faces.set(src,state)
 }
 return state
}
// Bytewise mixing retains both the limbal line and the tiny twin highlights.
function mix(a,b,t){
 if(t<=0)return a
 if(t>=1)return b
 const f=round(t*256),g=256-f
 return (0xff000000|(((a&0xff00ff)*g+(b&0xff00ff)*f)>>>8&0xff00ff)|(((a&65280)*g+(b&65280)*f)>>>8&65280))>>>0
}
function eyelid(dst,src,cx,cy,out,blink,tension,track,female){
 const lid=clamp(blink+tension*(1-blink)*.216)
 // The lower lid follows the cornea only during a full blink. The tiny
 // tightening at the start of a guard should leave the pupil visible.
 const upperGain=smooth(clamp((lid-.025)*2.83))
 const lowerGain=smooth(clamp((blink-.39)*1.68))
 const lashGain=smooth(clamp(lid*2.85))
 for(let x=-15;x<=16;x++){
  const a=x/14,arch=clamp(1-a*a)
  const axis=-2.35*a-.26
  const top=axis-(female?5.78:4.58)*arch-.63
  const bottom=axis+arch*(female?6.43:4.88)
  const closed=axis+arch*3.87
  const lash=top+(closed-top)*lid
  const lower=bottom+(closed-bottom)*blink
  const column=cx+x*out
  const cut=clamp((15.75-abs(x-.5))*.48)
  // Sample skin from inside this particular cheek, respecting skin dye.
  const cheek=src[cx+max(-7,min(7,x))*out+192*(cy+11)]
  const cover=mix(cheek,0xff5d394c,.16+.08*arch)
  for(let y=-10;y<=8;y++){
   const k=(cy+y)*192+column
   const v=src[k]
   let ink=v
   if(track&&abs(x)<9&&y>top+.6&&y<bottom){
    const d=track*clamp(1.64-abs(x)*.185)*clamp(bottom-y)*clamp(y-top-.6)
    ink=mix(v,src[k+Math.sign(d)],abs(d))
   }
   if(lid>.01){
    // Upper lid occludes the unscaled iris. Lower lid only moves near
    // closure. The lash tapers at both corners and flares on the outside.
    const upper=clamp(y-top+2.13)*clamp(lash-y+1.1)
    const under=clamp(bottom-y+1.74)*clamp(y-lower+.36)
    const amount=max(upper*upperGain,under*lowerGain)*cut
    ink=mix(ink,y<lash?mix(cover,cheek,.52+.45*clamp((y-top)*.17)):cheek,amount)
    const weight=(.4+arch*.24+.41*clamp(a+.3))*(female?1.22:1)
    const edge=clamp(1.06+weight-abs(y-lash))*cut*lashGain
    ink=mix(ink,0xff2a142d,edge*.96)
   }
   dst[k]=ink
  }
 }
}
function speak(dst,src,cx,y,jaw,wide,smile,female,id){
 // Upper lip, teeth, tongue, occlusion and the lower lip are independent.
 // The corners follow intent, never the amplitude of the voice track.
 const w=(female?10.4:13.16)*(1-.36*jaw*(1-wide)+.033*wide)
 const tilt=[.115,-.09,.044,-.263,.184,.038][id%6]
 const rise=smile*3.25,depth=jaw*(female?7.39:8.06)
 const fade=clamp(jaw*3.58)
 const lip=female?0xff6255be:0xff4a468d
 const ruby=0xff32255a
 for(let x=-16;x<=16;x++){
  const a=x/w,arc=clamp(1-a*a),edge=clamp(1.28*(w-abs(x)+.41))
  const arch=-rise*(1-arc)*(1+a*tilt)-jaw*(.82+.72*arc)+.25*Math.cos(2*PI*a)
  const lower=arch+depth*arc**.84+.41
  const skin=src[(y+9)*192+cx+x]
  for(let off=-5;off<=10;off++){
   const k=(y+off)*192+cx+x
   const cleanup=clamp(4.61-abs(off))*clamp((female?13.92:16.61)-abs(x))
   let color=mix(src[k],skin,cleanup*.86)
   const rim=clamp(1.16-min(abs(off-arch),abs(off-lower)))
   const inside=clamp(off-arch+.51)*clamp(lower-off+.48)
   const enamel=clamp(arch+min(1.93,depth*.34)-off+.26)*clamp(depth-1.18)
   const tongue=clamp(off-lower+3.21*arc)*clamp(depth-2.05)
   const cavity=mix(mix(ruby,0xff7465d5,tongue*.86),0xffd4ebff,enamel*.94)
   color=mix(color,lip,rim*edge*(off<=arch?.94:.61))
   color=mix(color,cavity,inside*edge)
   const shine=clamp(1.16-abs(off-lower-1.32))*clamp(1-abs(x+.75)/4.4)
   color=mix(color,0xffdeedff,shine*.51)
   dst[k]=mix(src[k],color,fade)
  }
 }
}
export function act(src,id,f){
 const lids=round(clamp(f.blink)*9),tension=round(clamp(f.tension)*4)
 const jaw=round(clamp(f.jaw)*14),track=round(min(1,max(-1,f.track))*4)
 if(!lids&&!jaw&&!track&&!tension)return src
 const width=jaw?round(clamp(f.wide)*5):0,smile=jaw?round(f.smile*7):0
 const key=((((lids*5+tension)*15+jaw)*10+track+5)*6+width)*17+smile+8
 const state=buffer(src)
 if(state.key===key)return state.map
 const {map}=state
 const [x,y,le,ey,re]=guides[id],female=feminine(id)
 const dst=map.texels,s=src.texels
 // Only two small patches change. The rest of the immutable head texture
 // and the hair texture never go through a Canvas readback or resampling.
 const start=ey-10,end=y+11
 dst.set(s.subarray(start*192,(ey+9)*192),start*192)
 dst.set(s.subarray((y-5)*192,end*192),(y-5)*192)
 if(lids||tension||track){
  eyelid(dst,s,le,ey,-1,lids/9,tension/4,track*.25,female)
  eyelid(dst,s,re,ey,1,lids/9,tension/4,track*.25,female)
 }
 if(jaw)speak(dst,s,x,y,jaw/14,width/5,smile/7,female,id)
 state.key=key
 map.version++
 map.window=[min(le-17,x-16),start,max(re+17,x+17),end]
 return map
}
