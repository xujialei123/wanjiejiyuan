// Locks follow the curvature from the parting over the temporal bone,
// ending either behind the ear or out in open space. Vertices at the root
// have no inertia. The last control point is a fine tapered point.
const {sin,cos,sqrt,min,max,PI,abs}=Math
const styles=new Map()
const make=()=>({points:[],indices:[],hair:true})
function connect(mesh,k,cols){
 mesh.indices.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)
}
// Elevation, centre in profile, fore/aft radius, lateral radius and
// the forward limit of the sideburn at each horizontal skull section.
const cap=[
 [-38.19,-2,1.82,3.14,.97],[-37.18,-2,6.81,7.2,.98],
 [-34.48,-2,10.51,10.94,.94],[-31,-1.74,13.18,13.32,.92],
 [-27.37,-2.12,14.57,14.52,.8],[-23.4,-2.32,15.23,14.64,.61],
 [-20.27,-2.6,14.28,14.26,.44],[-17.85,-2.71,14.16,13.38,.32],
 [-15,-3,12.82,12.45,.03],[-12.43,-3.8,11.35,11.35,-.015],
 [-9.19,-4.25,8.27,9.27,-.19],[-7.1,-5.12,6.16,7.69,-.43],
 [-5.97,-6.83,2.56,5,-.72]
]
function scalp(id,s,low){
 const mesh=make(),N=low?6:10
 mesh.scales=true
 const veil=[1,4,5,6,9,11].includes(id),high=id===4||id===7||id===10
 const tight=id===0||id===3||id===10
 const rolled=id===2||id===8
 for(let i=0;i<cap.length;i++){
  if(low&&[1,3,6,8,10,11].includes(i))continue
  const [h,cx,rx,rz,fore]=cap[i]
  const t=i/(cap.length-1),bend=sin(PI*t)
  const front=veil&&i>=7?Math.acos(max(fore,.24)):Math.acos(fore)
  for(let j=0;j<=N;j++){
   const q=j/N,k=mesh.points.length,a=front+(PI-front)*q
   const lift=max(0,1-i*.21)
   const Y=h+lift*(high?.45:rolled?1.33:veil?1.1:1.74)+.24*bend*cos(a*3)
   const x=cx+cos(a)*(rx+(tight?0:.21))*(1-.21*lift)
   const z=(rz+(tight?-.91:0))*(1-.29*lift)*sin(a)+.16*bend*sin(q*13)
   mesh.points.push([x,Y,z*s,.12+.73*q,.018+.956*t,0,
    t*t*.33,0,q,-.158-.1*q+.074*bend])
   if(j&&k>N)connect(mesh,k,N+1)
  }
 }
 return mesh
}
// Catmull-Rom sections. The transverse width lies in the sagittal
// plane; the ridge is raised in depth with a softer shadow at its lip.
function lock(mesh,s,knots,seed,wave,low=false){
 const steps=low?4:7,N=low?2:4
 const anchor=mesh.points.length
 const index=(i,d)=>knots[min(knots.length-1,max(0,i))][d]
 for(let j=0;j<=steps;j++){
  const t=j/steps,use=t*(knots.length-1),i=min(knots.length-2,use|0),f=use-i
  const sample=(d,f2=f)=>{
   const a=index(i-1,d),b=index(i,d),c=index(i+1,d),g=index(i+2,d)
   return b+.5*f2*(c-a+f2*(2*a-5*b+4*c-g+f2*(3*(b-c)+g-a)))
  }
  const x=sample(0),y=sample(1),z=sample(2)
  const dx=sample(0,f+.05)-x,dy=sample(1,f+.05)-y,length=sqrt(dx*dx+dy*dy)||1
  const w=max(.02,sample(3)),drift=wave*t*t
  for(let b=0;b<=N;b++){
   const u=b/N*2-1,edge=1-u*u,k=mesh.points.length
   const ink=.186*edge-.208+sin(t*PI)*.059-.093*u+.061*sin(4.8*t+seed)
   const tx=.5+u*.29+.136*sin(t*2.1+seed)
   const ty=min(.991,max(.009,.52+(t-.56)*.74+.056*u+.07*cos(seed)))
   mesh.points.push([x+dy/length*w*u,y-dx/length*w*u,s*(z+.52*w*edge),tx,ty,0,drift,0,u,ink])
   if(b&&k-anchor>N)connect(mesh,k,N+1)
  }
 }
}
// Continuous UV around the temple. The back of a sweep and the front
// of the next one see the same lock instead of a new tiled hair pattern.
function fibreUV(id,p){
 const [x,y,z]=p,limit=t=>min(.981,max(.019,t))
 const u=(x+16.89)/30,v=(y+37.7)/31
 const side=(abs(z)-10)*.008
 p[10]=limit(u-.13*(v-.5)+.038*sin(4*v)+side)
 p[11]=limit(v+side+.021*sin(6*u))
 if(id===1||id===6)p[10]=limit(.96-.92*u+side)
 if(id===4)p[11]=limit(1-v)
 if(id===2)p[10]=limit(1-u)
}
// Sparse finishing strands. Each section has five transverse samples
// and tapers in both width and thickness. These are only needed up close.
function wisps(id,s){
 const shape=make();shape.fly=true
 const put=(knots,w=.88)=>lock(shape,s,knots,shape.points.length*.47+s,w)
 if([0,3,7,10].includes(id)){
  // Break the contour of the crown, swept from the parting, not radially.
  const side=id===0?1:0
  if(s>0)put([[6.73,-33.95,1,.82],[3.54,-35.46,2.2,1.13],[-.99,-36.53,3.24,.91],
   [-4.6,-36.81,4.95,.68],[-7.1,-35.93,6.62,.026]],.27)
  for(let i=0;i<3;i++){
   const y=-30.8+3.47*i+.28*s
   put([[5.19,y,9+i,.28],[1.61,y+1.21,12.13+i,1.12],[-6.2,y+2.77,14.51+i*.36,1.23],
    [-12.46,y+3.07,14.39-.63*i,.89],[-13.38-1.04*i,y+1.64*s+.61*i,13.26+.66*i+.57*side,.026]],.76)
  }
  put([[3.2,-23.4,12.87,.39],[5.85,-19.35,12.84,1.08],[5.97,-15.93,11.35,.71],[3.1,-14.74,11.11,.03]],.33)
  put([[-4.1,-19.87,12.1,.76],[-5.44,-15.8,12.56,1.4],[-5.38,-12.05,10.71,1.04],[-8.13,-8.81,10.07,.028]],.62)
 }else if(id===2||id===8){
  put([[9.1,-25.52,9.35,.4],[9.33,-19.88,9.26,1.1],[6.72,-15.43,10.09,.83],[7.73,-10.5,11.22,.49],
   [7.34,-6.17,10.4,.36],[5.76,-4.87,9.51,.025]],.95)
  put([[-6.1,-24.1,12.39,.49],[-9.93,-19.27,13.1,.91],[-12.34,-16.13,11.81,.54],[-11.3,-12.54,10,.018]],.42)
 }else if(id===1||id===4||id===6){
  const tail=id===4
  for(let k=0;k<4;k++){
   const h=cos(k*1.53),a=5.82-k*4.1,drop=tail?2:0
   put([[a+2,-30.23+h,9.61,.39],[a+.54,-25.17,13.75+h,.84],
    [a-1,-18.86,16+1.89*sin(k),.91],[a+.79,-11.85,15.14+1.61*sin(k),.73],
    [a+3.36,-6.34+h*1.65,12.47,.49],[a+4.52,-4.75+2.86*h-drop,10.35,.02]],1.15)
  }
  put([[8.2,-23.9,10.91,.51],[8.54,-20.7,10.3,.72],[7.43,-15.8,9.5,.87],
   [7.57,-9.59,9.46,.52],[10.41,-5.3,8.85,.04]],.93)
 }else{
  for(let i=0;i<4;i++){
   const k=i*4.43,t=sin(i*2.1+s)
   put([[5.89-k,-30.43,10,.16],[1.42-k,-24.59+t,13.41,.94],[1.47-k,-20.54+t*1.46,15.09,.86],
    [4.41-k,-15.23+t*1.1,15.84,1.05],[5.31-k,-10,13.62,.97],[1.68-k,-7.41+2*t,10.5,.028]],.69)
  }
  put([[5.34,-19.5,11.78,.44],[7.6,-15.3,10.31,.98],[6.13,-9.71,10.27,1.33],
   [6.7,-5.62,8.64,.84],[9.5,-4.89,7.93,.03]],.97)
 }
 return shape
}
export function locks(id,low){
 const key=id*2+Number(!!low)
 if(styles.has(key))return styles.get(key)
 const list=[]
 const short=id===0||id===3||id===7||id===10,loose=id===1||id===4||id===6
 for(const s of [1,-1]){
  list.push(scalp(id,s,low))
  let mesh=make()
  const add=(knots,w=.49)=>{
   if(mesh.points.length>216){list.push(mesh);mesh=make()}
   lock(mesh,s,knots,mesh.points.length*.79+Math.PI*s,w,low)
  }
  // Separate curled tips framing each temple. The two sides part at different heights.
  if(short){
   const swept=id===0||id===7
   for(let i=0;i<(low?0:3);i++){
    const off=2.6*i+s*.68
    add([[5,-32+off,6,.4],[1.5,-35+off,10.1,1.64],
     [-5.4,-33+off,13.61,1.86],[-11.8,-31.9+off,13.7,1.26],
     [-16.7-i*.96,-34.9+off+(swept?-1:2),10+i*.7,.03]],.72)
   }
   if(!low&&s===1&&swept)add([[10,-30,3,.5],[7,-35,4,1.2],[2,-38.7,3.2,.85],
     [-3.5,-39.3,1,.52],[-7.1,-37.9,.3,.02]],.5)
  }else{
   const long=id===1||id===5||id===4||id===9
   if(!low)add([[7,-29,9,.4],[10.9,-23,10.4,1.22],[10.3,-18,11.86,1.09],
    [8.42,-12,12.6,.73],[long?11:9,long?-5.3+s:-9,10.3,.04]],long?1.31:.68)
  }
  if(short){
   const spiky=id===0||id===3
   const n=low?3:spiky?5:4
   for(let k=0;k<n;k++){
    const t=k/(n-1),lift=id===7?2:0
    const h=-34.74+t*15.11+sin(k*5.72+s)*.92
    const arch=sin(t*PI),x=-14.71-arch*2.61+3.52*cos(6.21*t+s)
    const d=6.1+6.5*t+3.98*arch
    const w=2.48+.94*sin(PI*t)
    add([[8.3-t*3.8,h+.36,5.7+5.56*t,.64],
     [4.6-t*1.7,h-.51-arch*2.21,d-1.12,w],
     [-2.5,h+1.05+arch*.92,d,w*1.12],
     [-9.77,h+3.35+arch*.98,d-.78,w*.74],
     [x,h+1.7+2.52*sin(1.4+k*2.58)+lift+3.8*t*t,d-2.55,.035]],.46+.23*arch)
   }
   for(const k of low?[0]:[0,1,2]){
    const r=k*1.97
    add([[-4-r,-21.85+r*.3,11.73-r*.22,.72],[-5-r,-16.55,12.2-r*.58,2.51],
     [-5.4-r,-12.9,10.11-r*.68,2.68],[-7.6-r,-7.5-r*.28,7.03-r*.7,.03]],.46)
   }
  }else if(loose){
   const n=low?3:5
   for(let k=0;k<n;k++){
    const t=k/(n-1),h=sin(t*PI)
    add([[3.67-12.13*t,-35.53+3.6*t,6.2,.47],
     [4.6-17.11*t,-30.14+1.5*t,10.5+2.05*h,2.8],
     [3.36-19.38*t,-22.96+1.78*cos(k*3.6),12.61+2.45*h-1.87*t,3.61],
     [4.6-19.1*t+1.13*sin(4.22*k),-14.24,12.66+3.91*h-2.52*t,3.47],
     [7.91-18.68*t+.53*cos(k),-8.92+.45*k,10.85+3.46*h-2.2*t,2.38],
     [7.81-14.91*t,-4.29+1.48*sin(k*2.1)+2.41*t,8.42+3.22*h-1.82*t,.03]],1.12)
   }
  }else if(id===2||id===8){
   // Interlocked coils continue from the braid into the knot at the nape.
   for(let i=0;i<(low?4:7);i++){
    const t=i/(low?3:6),a=t*1.78-.09
    const f=(u,w)=>[4.61-19.16*sin(a+u*.28),-20.81-10.48*cos(a+u*.58),
     7.26+1.51*t+6.2*sin(PI*t)+.97*sin(u*PI),w]
    add([f(-.77,.16),f(-.24,2.57),f(.19,3.64),f(.53,2.25),f(.86,.21)],.12)
   }
   add([[2.64,-26.2,11.17,.42],[-2.66,-22.01,13.95,2.77],[-8.72,-20.58,14.17,2.8],
    [-13.14,-19.11,12.85,1.81],[-14.53,-16.25,10.94,.07]],.129)
   add([[-8.83,-20.6,11.36,.33],[-8.93,-15.7,12.3,2.88],[-11.1,-11.4,9.28,2.81],[-6.2,-8.36,6.44,.05]],.12)
   // Return the tucked strand behind the earlobe toward the underside
   // of the knot, where the front and rear coils meet in profile.
   add([[2.4,-17.35,10.72,.48],[-1.39,-16.1,12.05,2.23],[-5.36,-14.15,12.21,2.54],
    [-8.8,-11.31,10.47,1.87],[-9.47,-8.72,7.43,.04]],.22)
   add([[1,-17.1,11.17,.53],[-2.63,-13.97,11.82,2.12],[-4.86,-11.61,11.27,2.36],
    [-7.75,-10.26,9.77,1.79],[-10.41,-10.09,7.86,.08]],.17)
   if(!low)add([[-10.68,-13.76,7.8,1.46],[-7.65,-8.98,9.39,3.28],[-4.75,-8.94,9.73,2.76],
    [-2.38,-11.27,10.1,1.71],[-.33,-14.25,10.88,.1]],.16)
  }else{
   // Loose waves, swept over the ear then curling inward.
   const n=low?3:6
   for(let i=0;i<n;i++){
    const t=i/(n-1),w=sin(PI*t),k=t*15.92
    add([[5.63-k*.8,-33.55+2.77*t,6.46,.42],[5.4-k,-26.7,10.68+w*2.69,3.2],
     [2.51-k,-20.17+1.72*sin(4*i),12.42+w*1.94-1.07*t,3.4],[6.38-k,-14.52+1.61*sin(4*i),13.85+w*2.04-t,3.61],
     [4.32-k,-10.26,12.76+2.17*w-t,2.15],[6.33-k,-6.89+2.82*sin(i*2.21),9.81+w,.08]],.61)
   }
  }
  if(mesh.points.length)list.push(mesh)
  if(!low)list.push(wisps(id,s))
 }
 for(const m of list)for(const point of m.points)fibreUV(id,point)
 styles.set(key,list)
 return list
}
