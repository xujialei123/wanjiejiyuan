// The front of a fitted coat has a different cut and UV chart from the back.
// Ribs, scapulae, waist and pelvis move as one continuous cloth surface.
const {sin,cos,min,max,PI}=Math
const gold=0xefbc68,ivory=0xffeed3,blue=0x20305b
export const styles=[
 // collar, sleeve, outer plate, lining, trouser, cape, lower jacket, belt
 [72,60,70,60,60,54,61,62],
 [73,73,71,55,60,55,55,60],
 [74,74,61,61,60,56,56,63],
 [67,63,71,60,63,57,63,63],
 [75,60,68,58,60,58,58,60],
 [78,60,69,60,60,59,61,62]
]
export function torsoLine(r){
 return (v,w,h,c)=>{
  const level=max(0,min(1,v))
  const x=r.hip[0]+(r.neck[0]-r.hip[0])*v,y=r.hip[1]+(r.neck[1]-r.hip[1])*v
  const q=[x,y,r.sway[2]*(1-level)+(r.spineZ||0)*sin(level*PI),w,h??w,c]
  q[6]=(r.hipYaw||0)*(1-level)+(r.chestYaw||0)*level
  q[7]=(r.hipTilt||0)*(1-level)+r.sway[0]*level*.037
  // Lumbar curve blends into the rib cage; keep both attachment points fixed.
  if(v>0&&v<1)q[0]-=sin(v*PI)*(.94+2.7*sin(r.pitch))+sin(v*PI*2)*.74
  return q
 }
}
// Attach each collar to the upper coat rows that were actually drawn.
// Expand from local elliptical sections as shoulders roll, blending to
// the existing throat opening. Both trim and clasp use the fitted surface.
function drape(p,yoke,r,co,low){
 const v=p[1]-r.neck[1]
 const roll=max(0,Math.abs(r.sway[0])-.85)*(1-co*co)
 // Start following the high shoulder before it reaches the neck line.
 const clearance=.96+min(.6,.44*roll)
 if(v< -clearance||!yoke?.length)return
 const side=co>0?1:-1
 const y=p[1]-r.sway[0]*.037*(p[2]*yoke[0][6]-(p[0]-r.neck[0])*yoke[0][7])+.3*side
 let i=1
 while(i<yoke.length-1&&yoke[i][1]<y)i++
 const a=yoke[i-1],b=yoke[i],u=max(0,min(1,(y-a[1])/max(.01,b[1]-a[1])))
 const cx=a[0]+u*(b[0]-a[0]),cz=a[2]+u*(b[2]-a[2])
 const follow=min(1,(v+clearance)/4.3)
 p[0]+=max(-9,min(9,cx-r.neck[0]))*follow
 p[2]+=cz*follow
 const c=a[6]+u*(b[6]-a[6]),s=a[7]+u*(b[7]-a[7])
 const x=p[0]-cx,z=p[2]-cz
 const j=side===1?3:5
 // More clearance for broad chords in the low detail mesh.
 const margin=low?2.16+1.23*roll:1.36+1.04*roll
 const depth=a[j]+u*(b[j]-a[j])+margin
 const width=a[4]+u*(b[4]-a[4])+margin
 const d=(x*c+z*s)/depth,w=(z*c-x*s)/width
 const shift=max(0,min(.66,1/Math.sqrt(d*d+w*w)-1))*min(1,(v+clearance)*.59)
 p[0]+=x*shift;p[2]+=z*shift
}
export function fittedCoat(m,r,p,theme,spec,chestAt,low){
 const [chest,waist,hip]=spec.bodySize
 const narrow=spec.body===1,priest=theme===5,heavy=theme===3
 const neck=6.55+(heavy?.54:0),shoulder=chest+(narrow?3.14:3.64)
 const belt=waist+1.24,breath=sin(r.clock*.058-.5)*.24
 // Height, front, lateral radius, back and placement on the painted jacket.
 const rows=[
  [1.01,neck,7,neck,.018],[.962,neck+.55,shoulder*.81,neck+1,.065],
  [.907,chest*.69,shoulder*.985,chest*.74,.105],
  [.828,chest*.92,shoulder,chest*.91,.165],[.74,chest+breath,shoulder*.984,chest*.98,.253],
  [.64,chest+(narrow?1.12:.45)+breath,shoulder*.943,chest*.98,.353],
  [.523,chest*(narrow?.91:.985)+breath,shoulder*.844,chest*.9,.476],
  [.39,belt+1.08,waist+4,waist+1.51,.607],[.245,belt,waist+3.1,waist+.86,.758],
  [.165,belt+.43,hip-.57,belt+.19,.88],[.06,12.35,hip-.32,12.86,.985],
  [-.039,12.65,hip-.08,12.6,.996]]
 const seam=[[],[]],yoke=[]
 const N=low?7:p.preview?18:12
 for(const sign of [1,-1]){
  const body=[]
  for(let i=0;i<rows.length;i++){
   if(low&&(i===1||i===4||i===8||i===10))continue
   const [f,front,radius,back,v]=rows[i]
   const [x,y,z,,,,twist,tilt]=chestAt(f,0,0),ct=cos(twist),st=sin(twist)
   if(sign===1&&i<=6)yoke.push([x,y,z,front,radius,back,ct,st])
   const arc=[]
   for(let j=0;j<=N;j++){
    const t=j/N,a=PI*(t-.5),u=sin(a)
    const w=cos(a),panel=(sign===1?front:back)
    const peak=priest||heavy?.86:.943
    const fold=sin(u*15)*sin(PI*v)**2*.36
    const d=sign*panel*w**peak+fold
    const side=radius*u
    const X=x+ct*d-side*st,Y=y+side*tilt+min(1,w*3)*(.52*breath*w-sign*.3),Z=z+st*d+side*ct
    const uv=.5-.495*(.78*u+.22*(2*t-1))
    arc.push([X,Y,Z,uv,v])
    if(sign===1&&!low&&(j===0||j===N))seam[j===0?0:1].push([X,Y,Z,.46])
   }
   body.push(arc)
  }
  m.panel(body,sign===1?48+theme:styles[theme][3])
 }
 if(!low)for(const edge of seam)m.loft(edge,theme===3?0x996c49:0x313251,4)
 return yoke
}
// The non-scarf collars are cut on the bias around the ribcage. Give
// each one its own opening, shoulder spread, edging and front fastener.
const collars={
 // face tile, edge, top, opening, width, back, depth and front drop
 1:[73,0xdac6f6,-4.7,4.35,16.3,6.6,14.4,8.2],
 2:[74,0xffdc90,-3.3,3.8,17.1,2.4,13.4,6.9],
 3:[67,0xcca158,-5.7,2.4,14.7,2.7,13.65,2.1],
 5:[78,0xffcc79,-4.75,2.55,15.25,2.4,13.5,4.15]
}
function gorget(m,r,theme,spec,gem,low,yoke){
 const [tile,edge,top,opening,width,back,front,drop]=collars[theme]
 const [x,y]=r.neck,T=r.clock*.043,turn=r.chestYaw||0
 const c=cos(turn),s=sin(turn),spell=theme===1||theme===2
 const sleeve=spec.body===1?.976:1
 const sides=low?12:22,rows=[],rim=[],leaf=[],band=[]
 let clasp
 for(const f of low?[0,.39,.78,1]:[0,.13,.28,.49,.71,.88,1]){
  const row=[]
  for(let j=0;j<=sides;j++){
   const t=j/sides,a=PI*(t*2-1),co=cos(a),si=sin(a)
   const outside=max(0,-co),face=max(0,co)
   const petal=theme===2?max(0,sin(3*a+.26))**2:0
   const spread=9.37+(width-9.37)*f**1.36
   const height=top+(5.8-top)*f
   const rise=back*outside**2*(1-f*.78)
   const down=(opening*(1-f)+drop*f)*(spell?face**5:face*face)
   const flare=theme===1?2.36*si*si*(1-f):theme===2?2*petal*(1-f):0
   const grain=theme===3?1.69*si+.65*co:theme===5?.29*si:sin(T+a)*.25+.3*si
   const d=(7.61+(front-7.61)*f**1.27+.54*sin(3*PI*f)**2)*co
   const h=spread*sleeve*si
   const x0=x+d*c-h*s-.87+1.79*f
   const Y=y+height+down-rise-flare+grain+r.sway[0]*si*.24
   const point=[x0,Y,d*s+h*c,t,.032+f*.947]
   drape(point,yoke,r,co,low)
   const X=point[0],Z=point[2]
   row.push(point)
   if(!low&&f===1)rim.push([X+.18*co,Y,Z+.17*si,.45])
   if(!low&&f===0)leaf.push([X+.14*co,Y,Z+.14*si,.31])
   if(!low&&f===.71&&(theme===3||theme===5))band.push([X+.23*co,Y,Z+.23*si,.29])
   if(j===sides/2&&f===1)clasp=[X,Y,Z]
  }
  rows.push(row)
 }
 m.panel(rows,tile)
 if(!low){
  m.loft(rim,edge,5);m.loft(leaf,edge,5)
  if(band.length)m.loft(band,theme===3?0x593320:0xb4cafa,5)
 }
 const node=(dx,dy,z,w,h=w)=>[clasp[0]+c*dx-s*z,clasp[1]+dy,clasp[2]+s*dx+c*z,w,h]
 if(theme===3){
  // The brass catches sit on the leather placket.
  for(const z of [-3.1,3.1]){
   const [u,v,w]=node(-.29,-1.34+.121*z,z,1)
   m.ball(u,v,w,.93,.97,.92,edge,low?5:7)
  }
  return
 }
 const jewel=(u,v,w,R,color)=>m.crystal(u,v,w,R,color,r.clock)
 if(theme===1){
  const chain=[node(-1,-6,-10,.18),node(-.41,-3.4,-7,.41),node(.16,-1.15,-3,.34),
   node(.04,-.67,0,.4),node(.16,-1.15,3,.34),node(-.41,-3.4,7,.41),node(-1,-6,10,.18)]
  if(!low)m.loft(chain,edge,5)
  m.loft([node(0,-3.6,0,.1),node(.1,-1.1,0,1.36,2.14),node(.27,.1,0,.96,1.6),node(.5,3.65,0,.08)],0xf2bd6d,7)
  const [u,v,w]=node(1.13,-.85,0,1)
  jewel(u,v,w,1.39,gem)
 }else if(theme===2){
  // Pair of gold-veined ginkgo leaves meeting at the throat.
  if(!low)for(const z of [-1,1]){
   const arc=[node(.53,-.42,.19*z,.26),node(.37,-1.72,2.16*z,.92,1.39),
    node(.23,-3.14,3.18*z,.75,1.32),node(.08,-4.8,5.6*z,.08)]
   m.cloth(arc,66,8,false,z*.72,edge)
   m.loft([node(.92,-.42,.12*z,.19),node(1.32,-1.97,2.52*z,.24),node(.32,-4.5,5.64*z,.08)],edge,5)
  }
  const [u,v,w]=node(.93,-.62,0,1)
  m.ball(u,v,w,1.27,1.84,1.56,edge,7);jewel(u+1,v,w,1.17,gem)
 }else{
  // Enamel wings close over the heavy blue gorget.
  if(!low)for(const z of [-1,1])for(let i=0;i<2;i++){
   const d=i*2.15
   m.loft([node(.07,-.34,z,.34),node(.21,-1.16+i*.68,(3.7-d*.56)*z,.86),
    node(-.52,-2.16+d,(6.6-d)*z,.77),node(-1.09,-4.45+d,(9.28-d)*z,.06)],i?ivory:gold,6)
  }
  const [u,v,w]=node(.72,-.34,0,1)
  m.ball(u,v,w,1.32,2.79,1.94,gold,7);jewel(u+1.02,v,w,1.54,gem)
 }
}
// A sloped, asymmetric cowl rests below the chin. Its high rear edge covers
// the nape. Lowering its front exposes the throat during a head turn.
export function neckline(m,r,p,theme,spec,pivot,low,gem,yoke){
 const [x,y]=r.neck,T=r.clock*.046
 if(collars[theme])return gorget(m,r,theme,spec,gem,low,yoke)
 const n=low?11:19,outer=styles[theme][0],fold=[],piping=[]
 const tilt=r.chestYaw||0
 const k=theme===0?1.33:.94
 const span=spec.body===1?.952:1
 for(const [f,d,w,h] of [[0,8.33,8.81,-5.95],[.14,9.9,10.7,-5.2],[.24,10.53,11.93,-3.36],[.39,10.21,11.22,-2],[.54,12,12.95,-.57],[.67,12.58,13.94,1.74],[.85,13.33,15.46,3.81],[1,13.82,16.76,6.23]]){
  const row=[]
  for(let j=0;j<=n;j++){
   const u=j/n,a=2*PI*u-PI+tilt,c=cos(a),s=sin(a)
   const wind=sin(a+T)*.26+(r.sway[0]||0)*s*.26
   const rise=(c>0?.14:3.92)*c+1.44*s+.34+f*f*max(0,c*2.35)
   const flap=sin((u*2+f*.42)*PI)*k
   const x0=x-.79+d*c+f*1.59+flap*.33
   const Y=y+h+rise+wind+flap+.77*sin(2.6*a+f*2.26)
   const point=[x0,Y,s*(w+flap)*span,u,.029+f*.96]
   drape(point,yoke,r,c,low)
   const X=point[0],Z=point[2]
   row.push(point)
   if(!low&&f===1)piping.push([X+.1*c,Y,Z+.1*s,theme===0?.63:.47])
  }
  fold.push(row)
 }
 m.panel(fold,outer)
 if(!low)m.loft(piping,gold,5)
 // A knot holds the cloak, away from the jacket's centre clasp.
 const z=11.39*span
 const [u,v,w]=[x+9.32,y+4.57,z+.42]
 m.ball(u,v,w,2.38,3.32,2.57,gold,low?5:9)
 m.crystal(u+1.18,v,w+1.55,1.89,gem,r.clock)
 if(!low){
  m.loft([[u,v+2,w,.65],[u+1,v+4,w+1,.84],[u+.5,v+6,w+1.4,.15]],ivory,5)
  m.ball(u+.5,v+7,w+1.4,.91,1.6,.91,gem,6)
 }
}
// The curved cap follows the upper arm. Its outside lip is lowered so that
// the neck, trapezius, deltoid and sleeve remain readable as separate forms.
export function pauldrons(m,r,p,theme,s,R,root,b,upper,plate,low,N,gem){
 const [x,y,z]=root,spell=theme===1||theme===2,light=theme===4
 const knight=theme===0||theme===5,flared=theme===5
 const a=R*(knight?.991:spell?.91:.983)
 const q=(t,dx,dy,d,w,h=w)=>{
  const u=t*.23
  return [x+u*(b[0]-x)+dx*a,y+u*(b[1]-y)+dy*a,z+u*(b[2]-z)+d*s*a,w*a,h*a]
 }
 const cap=[q(0,0,-.856,-.32,.14),q(.02,0,-.768,-.27,.68,.72),q(.04,0,-.57,-.16,.91,.945),
  q(.06,.046,-.25,-.06,1.03,1.06),q(.13,.01,.095,.03,1.06,1.086),q(.24,-.04,.224,.069,1.02,1.08),
  q(.44,-.086,.335,.12,.956,1.052),q(.54,-.093,.393,.135,.942,1.022),
  q(.59,-.106,.439,.132,.925,.993),q(.6,-.11,.457,.09,.747,.84)]
 m.cloth(cap,plate,N,true,1.08*s)
 if(flared){
  // Feathered guard pivots with the shoulder. Gilt edge and the inner
  // shaft converge at each tip, laid back to clear the neck and hair.
  for(let i=0;i<4;i+=low?2:1){
   const reach=2.33-.124*i,h=1.56-.34*i,spread=.55+.211*i
   const node=(t,w,d=0)=>q(.13,-.29-t*reach,-.055-h*t+.47*Math.sin(t*PI)+.17*i,
    .18+t*spread+d+.06*Math.sin(t*PI),w,.71*w)
   m.cloth([node(0,.15),node(.18,.28),node(.36,.33),node(.66,.27),node(.9,.117),node(1,.011)],i===2?70:61,low?5:9,false,s*.82,ivory)
   if(!low)m.loft([node(.06,.069,.17),node(.37,.081,.235),node(.71,.055,.16),node(1.02,.007,.01)],gold,5)
  }
 }
 if(!low){
  const edge=[q(.49,-.091,.365,.129,.962,1.085),q(.56,-.1,.434,.144,.963,1.052),q(.6,-.107,.457,.124,.914,.97)]
  m.loft(edge,light?0xd3544d:theme===1?0xc1baea:gold,N,true)
 }
 if(knight||theme===3){
  m.cloth([upper(.28,a*.778,a*.88),upper(.35,a*.884,a*.869),upper(.514,a*.868,a*.861),upper(.58,a*.77,a*.763)],theme===3?63:62,N,false,s*.82)
  if(!low)m.loft([upper(.46,a*.962),upper(.49,a*.955)],gold,N)
 }
 if(!low&&(knight||spell||theme===3)){
  const [u,v,w]=q(.2,0,0,1.148)
  const width=flared?1.04:spell?.71:.86
  const path=(a,t,d,h,f=h)=>[u+a*width,v+t,w+d*s,h,f]
  m.loft([path(-7,-4,-2.2,.13),path(-4,-1,-.15,1.12),path(0,1.45,.29,1.23),path(4,-1,-.19,1.08),path(7,-3.9,-2.15,.11)],gold,6)
  m.loft([path(0,-3.71,-.26,.12),path(0,-1,.49,1.49),path(0,2,.56,1.12),path(0,5,-.87,.15)],gold,6)
  m.crystal(u,v-.46,w+.56*s,1.345,gem,r.clock)
 }
}
