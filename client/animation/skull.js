// Rings from crown through brow, cheekbones, nose, jaw and chin.
// Each row has height, side radius, forehead/chin, occiput, temple x,
// frontal albedo half-width, back half-width (in a 192 texel tile).
const rings=[
 [0,.45,0,-1,-.5,2,2],
 [.06,7,6,-9,-1,22,25],
 [.17,12,11,-14,-1,48,46],
 [.31,15.2,15,-16,-1,62,60],
 [.46,16.3,15.2,-17,-1,72,69],
 [.54,15.8,13.3,-16.8,-1,74,72],
 [.618,15.2,13,-16,-1,72,71],
 [.694,14.2,13.75,-15,-1,67,65],
 [.74,13.5,13.75,-14,-.7,62,60],
 [.78,12.6,13.1,-13,0,57,55],
 [.85,10.8,12.8,-10,.6,50,48],
 [.935,7.3,12.6,-5,2,32,31],
 [1,1.3,10.2,-1,5,4,5]
]
const fits=[
 [105,10,174,101,10,168],[101,10,172,96,11,166],[100,2,170,96,1,183],
 [105,2,177,102,2,165],[104,2,172,97,1,174],[100,7,170,98,1,164],
 [104,6,181,99,5,177],[105,2,181,100,6,179],[100,1,181,98,1,171],
 [106,4,175,102,3,174],[105,1,178,99,2,174],[101,1,178,97,1,176]
]
const skulls=new Map()
export function skull(id,low,shape=0){
 const key=shape*32+id*2+Number(!!low)
 if(skulls.has(key))return skulls.get(key)
 const [cx,top,bottom,bx,bt,bb]=fits[id],N=low?8:16
 const sides=[],long=[1,4,2,5,6,9].includes(id)
 for(const back of [false,true]){
  const points=[],indices=[]
  for(let i=0;i<rings.length;i++){
   const [f,w,fore,rear,mid,fu,bu]=rings[i]
   for(let j=0;j<=N;j++){
    const a=Math.PI*(j/N-.5),s=Math.sin(a),c=Math.cos(a),q=s*s
    const nose=i===8?1.35:i===7?.74:i===6?.45:0
    const x=back?mid+(rear-mid)*c:mid+(fore-mid)*c**(f>.5?.77:1)+nose*c**27
    const jaw=Math.max(0,(f-.72)/.28)
    const y=-38+33*f-jaw*(back?1.75+.48*c:1.75*q)
    const z=w*s*(long?.964:1.017)*(1+(shape===1?-.083:shape===2?.094:0)*(.23+.77*jaw))
    const u=back?bx+bu*(.53*s+.47*a/Math.PI*2):cx-f*.8-fu*(.62*s+.38*a/Math.PI*2)
    const v=back?bt+(bb-bt)*f:top+(bottom-top)*f
    points.push([x,y,z,u/192,v/192,long&&f>.69?Math.pow((f-.69)/.31,2)*q:0])
    if(i&&j){
     const n=points.length-1
     indices.push(n-1,n,n-1-N,n-1,n-1-N,n-N-2)
    }
   }
  }
  sides.push({points,indices})
 }
 // Overlapping temple locks hide the UV seam. Each strand shares the
 // skull pivot and tapers into the sideburns or the nape.
 const locks={points:[],indices:[]}
 const short=!long
 for(const sign of [-1,1]){
  const count=low?3:short?6:4
  for(let k=0;k<count;k++){
   const h=k/(count-1),base=locks.points.length
   const rear=short?4+h*5:1+h*3
   const y0=-35+17*h,dy=(short?12:12)-h*4
   const tip=short?4+2*Math.sin(k*7.3):1
   for(let j=0;j<=4;j++){
    const u=j/4,f=Math.sin(Math.PI*u),w=(1-u*u)*3.95*(.28+Math.sin(Math.PI*u))
    for(let b=-1;b<=1;b++){
     const x=(short?6:3)-h*2-u*(rear+tip+5)
     const y=y0+dy*(u*.88+.31*f)+b*w
     const z=Math.sqrt(Math.max(0,1-((y+21)/17)**2-(x/17)**2))*16
     const edge=(b===0?2.45:.25)*f
     const s=(bx+sign*(18+42*(u-.5)+4*k))/192,v=(bt+(bb-bt)*(.11+(id===3?.16:.42)*h+(id===3?.075:.24)*u)+b*w*4)/192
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
export function cervical(r){
 const pitch=Math.max(-.8,Math.min(.92,r.pitch)),gaze=r.gaze??0
 // One pivot for skull, hair roots, throat and collar. Drag rotates the
 // entire model in the renderer, with no separate camera-dependent pose.
 const x=r.neck[0]+1.17+1.37*Math.sin(pitch),y=r.neck[1]-1.62+1.62*(1-Math.cos(pitch))
 return {x,y,twist:r.twist||0,a:Math.min(.98,Math.max(-.85,gaze*.87+pitch*.13-.042))}
}
