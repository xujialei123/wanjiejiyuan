// Rings from crown through brow, cheekbones, nose, jaw and chin.
// Each row has height, side radius, forehead/chin, occiput, temple x,
// frontal albedo half-width, back half-width (in a 192 texel tile).
import {sculpt} from './features.js'
const rings=[
 [0,.45,0,-1,-.5,2,2],
 [.06,7.86,6.81,-9.6,-1,22,25],
 [.17,12.79,11.38,-14.53,-1,48,46],
 [.31,15.2,15,-16,-1,62,60],
 [.447,16.3,15.2,-17,-1,72,69],
 [.536,15.75,13.63,-16.97,-1,74,72],
 [.621,15.1,13.11,-16.68,-1,72,71],
 [.692,13.8,13.14,-15.86,-1,67,65],
 [.742,12.85,13.42,-14.91,-.76,62,60],
 [.777,12.19,12.71,-14.12,-.32,58,56],
 [.837,11.28,12.84,-12.9,.26,52,48],
 [.882,9.78,12.23,-10.65,.71,44,41],
 [.925,7.44,12.12,-7.42,1.54,35,32],
 [.974,4.52,10.94,-4.95,2.38,21,19],
 [1,1.62,8.85,-1.7,4.87,6,6]
]
// Town residents share a simpler low-cost head.
const fits=[
 [113,4,173,96,4,181],[103,4,186,96,4,180],[97,5,175,96,3,179],[96,20,174,95,21,178]
]
const skulls=new Map()
export function skull(id,low,shape=0){
 if(id<12)return sculpt(id,low,shape)
 const key=shape*32+id*2+Number(!!low)
 if(skulls.has(key))return skulls.get(key)
 const [cx,top,bottom,bx,bt,bb]=fits[id-12],N=low?8:16
 const sides=[],long=id!==13
 for(const back of [false,true]){
  const points=[],indices=[]
  for(let i=0;i<rings.length;i++){
   // On a battle-sized head these closely spaced loops project to a single
   // row. Keep the nose, brow, eye and chin loops on both half meshes.
   if(low&&(i===1||i===7||i===9||i===11||i===13))continue
   const [f,w,fore,rear,temple,fu,bu]=rings[i]
   const mid=temple
   for(let j=0;j<=N;j++){
    const a=Math.PI*(j/N-.5),s=Math.sin(a),c=Math.cos(a),q=s*s
    const nose=i===8?1.125:i===7?.641:i===6?.27:0
    const x=back?mid+(rear-mid)*c:mid+(fore-mid)*c**(f>.5?.77:1)+nose*c**27
    const jaw=Math.max(0,(f-.69)/.31)
    const y=-38+33*f-jaw*(back?1.64+1.93*c:1.64*q)
    const z=w*s*(long?.968:1.008)*(1+(shape===1?-.083:shape===2?.094:0)*(.23+.77*jaw))
    const side=.62*s+.38*a/Math.PI*2
    const u=back?bx+bu*(.53*s+.47*a/Math.PI*2):cx-f*.8-fu*side
    const v=back?bt+(bb-bt)*f:top+(bottom-top)*f
    const point=[x,y,z,u/192,v/192,long&&f>.69?Math.pow((f-.69)/.31,2)*q*.36:0]
    points.push(point)
    if(i&&j){
     const n=points.length-1
     indices.push(n-1,n,n-1-N,n-1,n-1-N,n-N-2)
    }
   }
  }
  sides.push({points,indices,side:back?-1:1})
 }
 // Overlapping temple locks hide the UV seam. Each strand shares the
 // skull pivot and tapers into the sideburns or the nape.
 const locks={points:[],indices:[]}
 const short=!long
 for(const sign of [-1,1]){
  const count=low?2:short?6:4
  for(let k=0;k<count;k++){
   const h=k/(count-1),base=locks.points.length
   const rear=short?4+h*5:1+h*3
   const y0=-35+15.3*h,dy=11.8-h*4
   const tip=short?4+2*Math.sin(k*7.3):1
   const steps=low?2:4
   for(let j=0;j<=steps;j++){
    const u=j/steps,f=Math.sin(Math.PI*u),w=(1-u*u)*3.95*(.28+Math.sin(Math.PI*u))
    for(let b=-1;b<=1;b++){
     const x=(short?5:3)-h*2.7-u*(rear+tip+5.4)
     const y=y0+dy*(u*.88+.31*f)+b*w
     const z=Math.sqrt(Math.max(0,1-((y+21)/17)**2-(x/17)**2))*16
     const edge=(b===0?2.45:.25)*f
     const s=(bx+sign*(18+42*(u-.5)+4*k))/192,v=(bt+(bb-bt)*(.11+.42*h+.24*u)+b*w*4)/192
     locks.points.push([x,y,sign*(z+edge+u*u*tip*.69),s,v,0])
     const n=locks.points.length-1
     if(j&&b>-1)locks.indices.push(n-1,n,n-3,n-1,n-3,n-4)
    }
   }
  }
 }
 sides.push(locks)
 skulls.set(key,sides)
 return sides
}
// Idle facial movements, in model units for lips and brows, texels for the
// eye line. A small fixation change precedes a glance at the raised hand.
const resting={
 blade:[.48,.29,1],mage:[.51,.21,-1],soul:[.91,.44,1],
 tech:[.65,.32,-1],shade:[.28,.15,-1],saint:[.89,.5,1]
}
export function attend(r,p){
 const cue=resting[p.job]
 if(!cue||!p.inTown||!p.hp||!r.stance)return null
 const [smile,brow,side]=cue,t=r.clock
 const attention=(p.restAge??t)%435
 const lift=Math.max(0,Math.min(1,(attention-62)/12,(178-attention)/18))
 const glance=.5-.5*Math.cos(Math.PI*lift)
 const breath=Math.sin(t*.034+.42)
 const strength=r.stance*(.8+.2*(p.lens||0))
 const mouth=strength*(1-.82*(p.feeling?.jaw||0))
 return {
  lip:smile*mouth*(.94+.10*breath+.17*glance),
  brow:brow*strength*(1+.16*Math.sin(.049*t)+.18*glance),
  eyes:strength*(side*glance*1.04+.36*Math.sin(.022*t)+.21*Math.sin(.068*t))
 }
}
export function cervical(r){
 const pitch=Math.max(-.8,Math.min(.92,r.pitch)),gaze=r.gaze??0
 // One pivot for skull, hair roots, throat and collar. Drag rotates the
 // entire model in the renderer, with no separate camera-dependent pose.
 const lift=r.job==='soul'?-.22:r.job==='tech'?.47:1.62
 const x=r.neck[0]+1.17+1.37*Math.sin(pitch),y=r.neck[1]-lift+lift*(1-Math.cos(pitch))
 return {x,y,size:typeof r.job==='string'?(r.job==='tech'?.852:r.job==='blade'?.846:.874):1,twist:r.twist||0,a:Math.min(.98,Math.max(-.85,gaze*.87+pitch*.13-.042))}
}
