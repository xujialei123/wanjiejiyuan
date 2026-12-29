// Rings from crown through brow, cheekbones, nose, jaw and chin.
// Each row has height, side radius, forehead/chin, occiput, temple x,
// frontal albedo half-width, back half-width (in a 192 texel tile).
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
const fits=[
 [105,10,174,101,10,168],[101,10,172,96,11,166],[100,2,170,96,1,183],
 [105,2,177,102,2,165],[104,2,172,97,1,174],[100,7,170,98,1,164],
 [104,6,181,99,5,177],[105,2,181,100,6,179],[100,1,181,98,1,171],
 [106,4,175,102,3,174],[105,1,178,99,2,174],[101,1,178,97,1,176],
 [113,4,173,96,4,181],[103,4,186,96,4,180],[97,5,175,96,3,179],[96,20,174,95,21,178]
]
// Safe frontal chart widths below the eyes. The original turn sheets
// include the earrings outside the cheek. Use that space for real geometry.
const cheeks=[0,0,0,0,0,0,0,0,54,49,43,38,33,23,6]
// Orbital recess, lip corners and chin return. These base depths keep
// the iris and lip line readable in profile at every level of detail.
const orbit=[0,0,0,0,.26,.78,1,.64,.29]
const lips=[0,0,0,0,0,0,0,0,.12,.44,1,.86,.36,.11]
const chin=[0,0,0,0,0,0,0,0,0,.09,.13,.55,.58,.53,.13]
const skulls=new Map()
export function skull(id,low,shape=0){
 const key=shape*32+id*2+Number(!!low)
 if(skulls.has(key))return skulls.get(key)
 const [cx,top,bottom,bx,bt,bb]=fits[id],N=low?8:16
 const sides=[],long=[1,4,2,5,6,9,12,14,15].includes(id)
 for(const back of [false,true]){
  const points=[],indices=[]
  for(let i=0;i<rings.length;i++){
   // On a battle-sized head these closely spaced loops project to a single
   // row. Keep the nose, brow, eye and chin loops on both half meshes.
   if(low&&(i===1||i===7||i===9||i===11||i===13))continue
   const [f,w,fore,rear,temple,fu,bu]=rings[i]
   // At the jaw the rear chart belongs behind the ear. Leaving its seam at
   // the chin paints the hair atlas onto the lower cheek in a side view.
   const turn=Math.min(1,Math.max(0,(f-.61)/.27))
   const mid=temple-(id<12?turn*(i>=13?i===14?3.5:3.75:2.81):0)
   for(let j=0;j<=N;j++){
    const a=Math.PI*(j/N-.5),s=Math.sin(a),c=Math.cos(a),q=s*s
    const nose=i===8?1.125:i===7?.641:i===6?.27:0
    const setback=id<12&&!back?
     7.7*(orbit[i]||0)*q*c**4+19*(lips[i]||0)*q*c**10+.9*chin[i]*c**3:0
    const x=back?mid+(rear-mid)*c:mid+(fore-mid)*c**(f>.5?.77:1)+nose*c**27-setback
    const jaw=Math.max(0,(f-.69)/.31)
    const shift=id<12?turn:0
    const eyes=id<12?i===5?-.82:i===6?.15:i===7?.61:0:0
    const y=-38+33*f+eyes-jaw*(back?1.64+(1.93+shift)*c:1.64*q)
    const taper=id>=12?1:1-Math.min(1,Math.max(0,(f-.572)/.238))*(long?.246:.203)
    const z=w*s*taper*(id<12?long?.933:.968:long?.968:1.008)*(1+(shape===1?-.083:shape===2?.094:0)*(.23+.77*jaw))
    const side=.62*s+.38*a/Math.PI*2,wide=[0,3,7,8].includes(id)
    const cut=id>=12?0:turn*(wide?.035:.054)*(.52+.48*q)
    let span=fu*side*(1-cut)
    if(i>7&&!back&&id<12){
     const boundary=cheeks[i]*(wide?1.029:1),core=boundary*.785
     const offset=Math.max(0,Math.abs(span)-core)
     if(offset)span=Math.sign(span)*(core+(boundary-core)*Math.tanh(offset/(boundary-core)))
    }
    const u=back?bx+bu*(.53*s+.47*a/Math.PI*2):cx-f*.8-span
    const lift=id<12?turn*q*(4.74+2.1*c**6):0
    const v=back?bt+(bb-bt)*f:top+(bottom-top)*f-lift
    const point=[x,y,z,u/192,v/192,long&&f>.69?Math.pow((f-.69)/.31,2)*q*.36:0]
    // Precompute three independent weights on the front mesh. None
    // touches the temples or the nape, even while the jaw is moving.
    if(!low&&!back&&id<12){
     const ring=Math.abs(j-N*.5)
     const corner=ring===1?.345:ring===2?1:ring===3?.39:0
     const cheek=i===9?.49:i===10?1:i===11?.95:i===12?.31:0
     const brow=i===5?1:i===6?.47:i===7?.06:0
     const focus=i===6?1:i===5?.26:i===7?.12:0
     const half=(id%6===3?.32:id%6===4?-.24:id%6===0?.12:0)*Math.sign(s)
     point.push(corner*cheek*(1+half),brow*(ring===1?1:ring===2?.61:ring===3?-.26:0),focus*(ring===2?1:ring===1||ring===3?.41:0))
    }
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
 const x=r.neck[0]+1.17+1.37*Math.sin(pitch),y=r.neck[1]-1.62+1.62*(1-Math.cos(pitch))
 return {x,y,size:typeof r.job==='string'?.938:1,twist:r.twist||0,a:Math.min(.98,Math.max(-.85,gaze*.87+pitch*.13-.042))}
}
