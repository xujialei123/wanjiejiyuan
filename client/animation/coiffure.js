// Curved outer and inner lobes of the coiffure. The material has a
// cut-out edge, so even a narrow stray hair keeps its painted silhouette.
// Curvature, thickness, notches and the lower line vary by character.
import {locks} from './locks.js'
import {guides} from './materials.js'
import {faceY,faceUnit,cuts,rearUV} from './features.js'
const {min,max,sqrt,PI,sin,cos}=Math
// Front opening measured from the facial axis, by height. Closed styles
// (the black bob and the loose blonde waves) turn under the chin.
const openings=[
 [14,32,41,42,40,38,35,36,37,38,140],
 [5,20,36,39,38,36,34,34,33,30,181],
 [9,26,41,43,43,41,38,35,33,29,190],
 [34,36,41,43,44,42,38,35,35,36,146],
 [11,25,35,39,39,36,35,34,33,31,189],
 [13,27,38,41,40,37,34,33,29,25,183],
 [12,27,41,43,41,40,38,35,32,30,171],
 [8,23,38,41,43,41,39,37,34,33,155],
 [17,31,40,43,45,45,42,40,38,35,155],
 [8,25,36,40,40,37,35,32,31,27,178],
 [12,28,38,43,46,44,41,39,36,36,137],
 [15,31,39,42,43,42,40,38,36,34,150]
]
const stops=[59,81,99,111,120,129,139,149,160,177]
function opening(id,y){
 if(y<=38)return 0
 const line=openings[id]
 let start=38,value=0
 for(let i=0;i<stops.length;i++){
  const end=stops[i]
  if(y<=end)return value+(y-start)*(line[i]-value)/(end-start)
  start=end;value=line[i]
 }
 return value
}
const cache=new Map()
function mantle(id,back,low){
 const key=id*4+Number(back)*2+Number(low)
 if(cache.has(key))return cache.get(key)
 const [cx,,,eye]=guides[id],[chin,,bx,nape,top]=cuts[id]
 const wide=[0,3,9,10].includes(id)
 const center=back?bx:cx
 const points=[],indices=[],N=low?5:7
 const stop=back?[159,175,167,156,184,170,163,157,156,169,146,161][id]:openings[id][10]
 const levels=low?[1,18,44,70,97,116,137,159,stop]:[1,9,22,38,54,68,81,94,106,118,129,140,152,163,177,stop]
 for(const s of [-1,1]){
  const from=points.length
  for(let i=0;i<levels.length;i++){
   const y=levels[i]
   if(i<levels.length-1&&y>=stop-2)continue
   const inner=back?0:opening(id,y)
   // The jade pin lies on the front coil. End the nape at the braid,
   // before the reverse chart's decorative pin. Preserve texel density.
   const coil=back&&id===2?min(1,max(0,(y-18)/19),max(0,(116-y)/24)):0
   const left=back?s<0:s>0
   const width=min(93-35*coil,left?center-1:190-center)
   const height=max(-1,min(1,(y-87)/89)),base=sqrt(max(.03,1-height*height))
   const radius=(back?16.45:16.14)*base
   const breadth=(wide?78:81)*(.66+.34*base)
   const taper=min(1,max(0,(y-eye-7)/52))
   for(let j=0;j<=N;j++){
    const t=j/N,z=inner+(width-inner)*sin(t*1.52)
    const arc=sqrt(max(0,1-(z/breadth)**2))
    const path=arc-(z>breadth?(z-breadth)/72:0)
    const ridge=sin(PI*t)*(.37*sin(.07*y+z*.31+s)+.26*cos(z*.42-y*.05))
    const fall=min(1,max(0,(y-eye+12)/65))**2
    const d=back?-1.3-(radius+1.62*base)*path-ridge:
     -.83+radius*path+ridge+taper*(id===1||id===4?.82:.38)
    const crown=max(0,1-y/59)
    const Y=faceY(id,back?top+(y-4)*(chin-10-top)/nape:y)+(back?1.21:0)*crown
    const tuft=(back?1.3:.88)*fall*t*(.64+sin(z+.087*y))
    const roll=back?0:min(1,max(0,(y-eye+35)/36))
    const recess=roll*roll*(3-2*roll)
    // Curl the temple behind the eye socket. The gap between the ear
    // and the cheek stays open in profile; the fringe lies across it.
    const x=d+tuft-(back?0:(5.87-1.63*taper)*recess*max(0,1-t*1.24))
       +min(1,max(0,(y-16)/17)-1)*(back?-1:1)*1.6
    // Roll the cut ends of the short temple locks into the head.
    // A straight final row otherwise leaves a square tab above the ear.
    const temple=!back&&(id===0||id===3||id===10)?max(0,1-(stop-y)/18):0
    const tip=temple*temple
    const end=Y+tip*(.78*cos(12*t+s)-.57-.79*t)+crown*crown*(!back&&(id===6||id===8)?1.24:0)
    const size=(back?.985:1)*faceUnit*(1-tip*.18)
    const k=points.length
    points.push([x-2.7*tip,end,s*z*size,(center+(back?rearUV(id,s*z,y):-s*z))/192,y/192,0,fall,0,t])
    if(j&&k-from>N)indices.push(k-N-2,k-N-1,k,k-N-2,k,k-1)
   }
  }
 }
 const mesh={points,indices,hair:true}
 cache.set(key,mesh)
 return mesh
}
export function coiffure(m,r,pivot,spec,front,back,low){
 const wind=r.flow||0
 const q={...pivot,wind,carry:r.drag||0,toss:r.toss||0,time:r.clock||0,
  drift:r.drift||0,tip:r.hairTurn||0}
 for(const side of locks(spec.id,low)){
  const map=back.weft||back.strand
  m.surface(side,map,q,0)
 }
 m.surface(mantle(spec.id,true,low),back.cut,q,0)
 m.surface(mantle(spec.id,false,low),front.cut,q,0)
}
