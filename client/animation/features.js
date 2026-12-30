// Measurements are in the 192-unit local coordinate system of each
// portrait. Position the landmarks on the head before adding its hair.
// An outward-facing portrait keeps the artist's proportions, including
// the distance from the lower eyelid to the chin. Depth is in rig units.
import {guides} from './materials.js'
const {abs,max,min,sin,cos,PI,sqrt}=Math
// chin, nose tip, back centre, nape, hairline, temple, jaw breadth, lip
// projection. The three cuts of a face do not move the eyes or nose.
export const cuts=[
 [174,137,100,163,7,47,1.08,13.07],
 [171,138,96,167,7,44,.94,12.43],
 [171,138,96,168,5,45,.96,12.48],
 [173,134,102,160,2,46,1.07,13.26],
 [174,140,97,163,3,43,.96,12.54],
 [169,135,98,161,7,45,.98,12.52],
 [179,143,99,169,8,45,.98,12.58],
 [181,143,100,165,2,46,1.04,13.18],
 [181,143,98,161,2,46,1.05,13.17],
 [174,137,102,163,5,44,.96,12.49],
 [177,138,99,168,3,46,1.04,13.11],
 [178,138,97,168,4,46,1.05,13.2]
]
export const faceUnit=.196
// The renderer applies a small correction to the height of all skulls.
export const faceY=(id,v)=>-4.96+(v-cuts[id][0])*(.899/.926)*faceUnit
// The front curl carries the pin. In the reverse chart use clean curls
// beneath it so the same feather never splits in two at grazing angles.
export function rearUV(id,offset,y){
 if((id%6!==5&&id!==8)||offset<=0)return offset
 const t=min(1,offset/29),arch=sin(y*.049+.63)
 return -offset+t*(2.6+1.55*arch)
}
export const feminine=id=>id===1||id===2||id===4||id===5||id===6||id===9
export function boundary(id,y){
 const [,lip,,eye]=guides[id],[chin,,,,,temple,jaw]=cuts[id]
 const d=max(0,y-eye),h=chin-y
 const outer=temple-2.8-.133*d
 const lower=jaw*((feminine(id)?3.1:6)+1.19*h-.0036*h*h)
 return max(1,min(outer,lower,(feminine(id)?30.7:34.4)+(lip-y)*.42))
}
const clamp=t=>min(1,max(0,t))
const cached=new Map()
export function sculpt(id,low,shape=0){
 const key=shape*32+id*2+Number(!!low)
 if(cached.has(key))return cached.get(key)
 const [cx,lip,,eye]=guides[id],[chin,nose,bx,nape,top,temple,jaw,atLip]=cuts[id]
 const female=feminine(id),cut=[1,.945,1.057][shape]
 // y in texture, half breadth, bridge, occiput, ear line and nasal ridge
 const rows=[
  [top+8,4,.6,-4.6,-2],
  [top+16,29,6.54,-9.18,-1.3],
  [top+33,53,11.43,-13.45,-1.3],
  [eye-47,64,14.5,-16.21,-1.14],
  [eye-27,63,14.36,-16.77,-.92],
  [eye-13,57,13.91,-16.38,-.67,.14],
  [eye-1,temple+3,13.44,-15.61,-.58,.49],
  [eye+9,temple+.8,13.25,-14.18,-.16,1.07],
  [nose,temple-6,13.06,-12.67,.22,female?1.46:1.92],
  [(nose+lip)*.5,boundary(id,(nose+lip)*.5)+.98,12.85,-11.41,1.02,.45],
  [lip,boundary(id,lip)+1.67,atLip,-9,1.82,.27],
  [lip+5,boundary(id,lip+5)+2.68,atLip-.27,-6.4,2.94,.17],
  [lip+10,boundary(id,lip+10)+2.44,atLip-.77,-4.51,4.19],
  [chin-5,boundary(id,chin-5)+1.87,atLip-.76,-.51,6.24],
  [chin,female?3.87:6.87,atLip-1.84,2.23,8.61]
 ]
 const sides=[],N=low?8:16
 for(const back of [false,true]){
  const points=[],indices=[]
  for(let i=0;i<rows.length;i++){
   if(low&&[1,3,9,11,13].includes(i))continue
   const [v,width,fore,rear,ear,bridge=0]=rows[i]
   const lower=clamp((v-eye-6)/(chin-eye-6))
   const f=(v-top)/(chin-top)
   for(let j=0;j<=N;j++){
    const a=(j/N-.5)*PI,s=sin(a),c=cos(a),u=width*s
    const z=u*faceUnit*(1+(cut-1)*(.2+.8*lower))
    const side=abs(s),d=abs(u)
    const setback=lower*(.065+width*.033)*side**2
    const y=faceY(id,v)-setback+(female?.08:.49)*clamp((v-lip)/(chin-lip))*(1-.68*side)-(back?lower*(2.35+2.27*lower)*c:0)
    // Use a relatively flat orbital plane, narrowing into the temporal
    // fossa behind the eye. The jaw returns underneath, behind the lips.
    const lids=i===6?.94:i===7?.55:i===5?.27:0
    const hollow=lids*.58*clamp(1-((d-24)/19)**2)*clamp(c*3)
    const round=i<=4?.89:i<9?.85:i<12?.46:.63
    const noseRise=bridge*max(0,1-d/(i===8?13:18))**1.36
    const sweep=max(0,1-(d/max(1,width))**2)
    // Separate the zygomatic ridge, orbital rim, philtrum and hollow below the lower lip.
    const ridge=clamp(1-((d-27)/16)**2)*clamp(1-((v-eye-11)/15)**2)
    const muzzle=clamp(1-(d/18)**2)
    const profile=i===10?.28:i===11?.16:i===12?-.28:i===13?.13:0
    const x=back?ear+(rear-ear)*c:ear+(fore-ear)*sweep**(round*.5)+noseRise-hollow*.83+
      c*((female?.51:.72)*ridge+muzzle*profile)
    const bw=min(80,width*1.1+1)
    const tu=back?bx+rearUV(id,bw*s,v):cx-u*(1-.055*lower*side**2)
    const tv=back?5+(nape-5)*f:v-setback/(faceUnit*.971)
    const point=[x,y,z,tu/192,tv/192,0]
    if(!back&&!low){
     const lipWeight=clamp(1-((d-11)/11)**2)*clamp(1-abs(v-lip)/10)
     const inner=clamp(1-(d-12)**2/441)-.34*clamp((d-23)/12)
     const project=id%6===3?.31:id%6===4?-.16:.06
     point.push(lipWeight*.41*clamp(3*c)*(1+project*Math.sign(u)),inner*clamp(c*3)*clamp(1-abs(v-eye+13)/15),
      clamp(1-((d-24)/17)**2)*clamp(1-abs(v-eye)/11))
    }
    if(!back&&!low)point.push(i===14?-.26:i===13?-.064:(i>=10?-.07*side**5:0))
    points.push(point)
    if(points.length>N+1&&j){
     const k=points.length-1
     indices.push(k-1,k,k-N-1,k-1,k-N-1,k-N-2)
    }
   }
  }
  sides.push({points,indices,side:back?-1:1})
 }
 // A separate surface owns the hair mass, with its own normals and UVs.
 sides.push({points:[],indices:[]})
 cached.set(key,sides)
 return sides
}
