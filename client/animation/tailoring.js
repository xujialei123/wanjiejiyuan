import {styles} from './raiment.js'
import {legGear} from './adornment.js'
// Cut patterns are expressed in local model units. All panels use the same
// projected depth as the boots, weapon and body. A hem follows a running knee,
// while its back seam follows the delayed rotation of the pelvis.
const {sin,cos,min,max,PI,abs}=Math
const gold=0xe6b566,ivory=0xffefcb
const patterns=[
 // waist front / back length, flare, open angle, lining, outer coat, mantle, boot, bracer
 [20,72,6,.83,11,16,19,24,20], // star-blade
 [27,83,15,.34,13,17,13,25,21], // arcanist
 [46,67,13,.27,10,18,14,24,22], // pact
 [18,37,5,.82,7,26,30,26,29], // mechanic
 [15,58,6,.94,7,19,4,30,23], // night
 [44,70,10,.19,11,16,11,27,27] // sun
]
export function pattern(i){return patterns[i]}
export function mantle(m,r,p,theme,spec,pelvis,low){
 const [front,back,flare,slit,lining,outer,silk]=patterns[theme]
 const {flow,drag,clock}=r,trail=r.sweep??flow,light=spec?.dress===1,full=spec?.dress===2
 const [x,y]=r.hip,[nx,ny]=r.neck,T=clock*.042
 const wing=theme===1||theme===2,wind=min(1.34,.4*flow+.6*trail)
 const npc=typeof p.job==='number',lean=(r.leanZ||0),shift=r.sway[2]||0
 const edge=theme===2?0xbfe7b1:theme===4?0xdc9259:gold
 const rows=low?4:p.preview?9:6,cols=low?5:p.preview?11:8
 const opening=light?max(.48,slit):slit
 const sway=r.hemYaw||0
 const lower=theme===1?.92:theme===3?.65:1
 // Separate cuts per body: a fuller, longer skirt or a straighter, squarer hem.
 const soft=spec?.body===1,firm=spec?.body===0
 if(!p.detail)for(const sign of [-1,1]){
  const fabric=[],seam=[],edgeLine=[],leg=sign>0?r.front:r.back
  const lift=max(0,leg[0][1]+41-leg[1][1])*.64,patrol=light?.62:1
  const drive=max(-26,min(34,leg[1][0]-leg[0][0]-7))
  for(let i=0;i<=rows;i++){
   const u=i/rows,f=u*u,arc=[],knee=min(1,u*1.52)
   const bounce=(r.toss||0)*.39*f
   const gust=sin(T*1.8-4*u+sign*.8)+wind*.48*sin(T*3.1-7*u)
   for(let j=0;j<=cols;j++){
    const t=j/cols,d=opening*(.2+.8*u)*(1+wind*.26)
    const a=sign*(d+(PI-d)*t)+sway*f*.53+(r.hipYaw||0)*(1-u)
    const frontness=cos(a),near=sin(a)
    const w=frontness*.5+.5,pleat=sin(t*PI*(wing?8:6)-1.04+gust*.22)
    const length=(front*w+back*(1-w)+(sign>0?1:-1)*sin(PI*t)*(theme===1?10:2))*patrol*(soft?1.05+w*.25:firm?.92:1)
    const fold=pleat*u*(wing?2.45:1.55)*(soft?1.45:1)
    const backdraft=wind*(.26+.73*t)
    const narrow=(1-u)*.3
    const skirt=sin(t*PI*2)*(theme===1?3:1.2)+cos(t*PI*4)*(theme===2?3:1.3)
    const gore=spec?[9,6,4,3,10,5][theme]*(soft?.8*abs(sin(PI*t*3)):Math.pow(abs(sin(PI*t*2)),3)):0
    const bottom=(length+skirt)*u+gore*f
    const push=(max(0,drive)+lift*.38)*knee*w*w
    const skirtX=x+frontness*(13.35+u*(9+flare*.22+(soft?3:0))+fold)+push-(1-w)*u*6
      -backdraft*bottom*.58*u+f*(2.2*gust-.56*drag)+max(0,-drive)*knee*min(0,frontness)*.65
    const skirtY=y-.89+near*pelvis*(r.hipTilt||0)*(1-u)+bottom-lift*w*w*knee*lower-f*backdraft*length*.17+f*gust*2.35+bounce
    const skirtZ=near*(pelvis+1.38+u*(flare+1.62+(soft?6:firm?-1:0))+fold-narrow+wind*u*3.2)+shift*(1-u)+lean+sign*.38
    const point=[skirtX,skirtY,skirtZ,t,u]
    arc.push(point)
    if(!low&&!j)seam.push([skirtX+.08,skirtY,skirtZ+sign*.22,.59])
    if(!low&&i===rows)edgeLine.push([skirtX,skirtY+.03,skirtZ,.64])
   }
   fabric.push(arc)
  }
  m.panel(fabric,spec?styles[theme][6]:outer)
  if(!low){
   m.loft(seam,edge,5);m.loft(edgeLine,edge,5)
   const [u,v,w]=seam.at(-1)
   if(theme===1||theme===2)m.crystal(u,v+.6,w,1.58,theme===1?0xcc86ff:0x65efda,r.clock)
  }
 }
 if(!npc&&!p.detail&&theme===3){
  // Two engraved cartridge cases are hinged at the hip on the support side.
  for(const s of [-1,1]){
   const h=s*(pelvis+2)
   m.cloth([[x-2,y-2,h,4,1.75],[x-3,y+1,h,7,3],[x-4,y+11,h,6,3],[x-5,y+13,h,3,2]],26,7,true,s*1.15)
   if(!low)m.ball(x-3,y+4,h+3*s,1.2,1.25,1.1,gold,5)
  }
 }
 if(light||!full&&(theme===3||npc&&theme!==1))return
 const length=(full?126:[128,116,99,76,105,124][theme])*(npc?.75:1)
 const width=(full?41:wing?33:theme===4?21:34)*(soft?.9:firm?1.06:1)
 const cape=[],rim=[],left=[],right=[]
 const M=low?6:p.preview?14:10
 for(let i=0;i<=rows;i++){
  const u=i/rows,f=u*u,line=[],slack=sin(PI*u)
  const breeze=sin(T*1.18-u*5.2)+wind*.6*sin(T*2.8-u*6+1.2)
  const airflow=(flow*(1-u)+trail*u)
  const curve=sin(u*PI*.52)
  const root=min(1,u*2.1)
  const spine=nx*(1-root)+x*root
  const wave=sin(T*3.8-7.4*u+theme*.29),beat=sin(4*PI*r.phase-u*6.9)
  const feather=(.4+.6*u)*wind*(3.42*wave+1.21*beat)
  const shift=9+curve*(theme===4?29:22)+slack*4+length*airflow*u*.741+u*drag*.92+u*feather
  for(let j=0;j<=M;j++){
   const v=j/M,k=v*2-1,skew=(theme===4?sin(v*PI*2)*8:0)
   const ripple=cos(v*PI*5.7+u+breeze*.39+wind*wave*.27)*(.75+2.38*curve+wind*1.2*u)
   const X=spine-shift+abs(k)**2*7+ripple+f*5.3*sin(T+k-u*4)
   // Convected waves lag toward the long, asymmetric free hem.
   const fly=u*wind*(5.9*slack+4.81*sin(T*3.7-7.1*u+1.6*k)+2.31*beat)+1.46*feather*u
   const split=spec?f*f*(theme===4?22:wing?11:16)*max(0,1-3.5*abs(k)):0
   const Y=ny+7-split+u*length*(1-airflow*.451*u)+f*(breeze*5-abs(k)**2*10+skew+(r.toss||0)*.46+.57*ripple)+fly
   const Z=k*(13+curve*(width-13))+f*(sway*49+5.25*breeze+2.1*sin(T*1.75+k)+wind*4.39*sin(T*2.6-8.1*u+k))
   line.push([X,Y,Z,v,u])
   if(!low){
    if(j===0)left.push([X,Y,Z,.57])
    if(j===M)right.push([X,Y,Z,.57])
    if(i===rows)rim.push([X,Y,Z,.77])
   }
  }
  cape.push(line)
 }
 m.panel(cape,spec&&!full?styles[theme][5]:full?[16,17,18,30,19,16][theme]:silk)
 if(low)return
 for(const trim of [left,right,rim])m.loft(trim,edge,5)
 // Inner lining folds over the shoulders, with a continuous seam across the back.
 const yoke=[cape[0],cape[1],cape[2]].map((row,i)=>row.map(([X,Y,Z,u])=>[X+.8,Y+.2,Z,u,i/2]))
 m.panel(yoke,spec?styles[theme][3]:lining)
 if(full)for(const edge of [left,right]){
  const [u,v,w]=edge.at(-1)
  m.loft([[u,v,w,.75],[u-1,v+2,w,1.92],[u-.75,v+6,w,.12]],ivory,6,true)
 }
}
// The planted ankle is shared by the shin, heel, sole and toe. The heel
// rolls around the same point during a stride. Depth changes never affect IK.
export function footwork(m,r,p,theme,spec,pelvis,slim,low,N){
 const boot=spec?64+theme:patterns[theme][7]
 const shoeTile=spec?[60,55,56,63,60,61][theme]:boot
 const greave=spec?styles[theme][2]:patterns[theme][8],metal=theme===0||theme===5
 const bootWidth=[.974,.881,.926,1.096,.912,.972][theme]*(spec?.width||1)*(spec?(slim?.9:1.06):1)
 const stance=r.stance||0
 const flare=theme===1||theme===2,roll=r.legRoll||0
 for(const sign of [-1,1]){
  const i=sign>0?0:1,[a,b,d]=i?r.back:r.front
  const rootZ=sign*pelvis*.54+r.sway[2]*.74
  const ankleZ=sign*(pelvis*.56+stance*(p.inTown?[6,2,4,8,7,5][theme]:4.3))-r.sway[2]*.32
  const kneeZ=rootZ*.46+ankleZ*.54+sign*(1.9+roll*sign)
  const turn=sign*stance*[.36,.227,.28,.31,.32,.28][theme]
  const pitch=(r.feet[i][2]||0)*PI/180
  const cp=cos(pitch),sp=sin(pitch),ct=cos(turn),st=sin(turn)
  const shoe=(u,v,w,h)=>[d[0]+u*ct*cp-v*sp,d[1]+u*ct*sp+v*cp,ankleZ+u*st,w*bootWidth,h*bootWidth]
  const station=(u,width,depth=width)=>{
   const [q,t,f,A,B]=u<1?[a,b,u,rootZ,kneeZ]:[b,d,u-1,kneeZ,ankleZ]
   return [q[0]+f*(t[0]-q[0]),q[1]+f*(t[1]-q[1]),A+f*(B-A),width,depth]
  }
  const muscle=(slim?8.85:10.18)*(spec?.width||1)
  m.cloth([station(-.1,5),station(.12,muscle,8.2),station(.32,muscle*.99,8.3),station(.54,muscle*.84,7),station(.8,6.74),station(1,6.05),station(1.24,5.78*bootWidth),station(1.5,4.35*bootWidth)],spec?styles[theme][4]:theme===5?10:7,N,false,sign*.77)
  const trim=metal?gold:theme===4?0xdb6972:0xc49158
  const toe=theme===3?20.5:flaredToe(theme,slim)
  const axis=sign*.65
  const at=(u,rad,depth=rad)=>station(u,rad*bootWidth,depth*bootWidth)
  m.cloth([at(flare?.63:.81,flare?8.35:6.98),at(.91,7.44),at(1,7.08),at(1.19,8.22),at(1.37,8.06),at(1.66,6.14),at(1.84,5.27),at(2,5.26)],boot,N,false,spec?.77*sign:axis)
  if(metal||theme===3){
   // A domed knee cup and a second articulated plate, sharing a recessed hinge.
   const cap=(u,dx,w,s)=>{const a=station(u,w,s);a[0]+=dx;return a}
   m.cloth([cap(.797,5.48,.24,.31),cap(.911,6.08,4.31,6.58),cap(1,6.26,4.39,7.1),cap(1.095,6,3.74,6.56),cap(1.248,6.4,.51,.51)],greave,N,true,sign*.46)
   if(!low){
    m.cloth([cap(1.12,5,.6,3),cap(1.24,6.5,2.4,5),cap(1.56,4.8,2,3.9),cap(1.79,4.5,.4,.6)],theme===5&&!spec?8:boot,N,false,axis)
    const [x,y,z]=at(1,0)
    m.ball(x+.8,y,z+sign*7.35,1.84,2,1.3,trim,6)
   }
  }else if(!low){
   m.cloth([at(.61,8.4),at(.66,8.35),at(.8,7.42)],greave,N,false,axis)
   const [x,y,z]=at(.76,0)
   m.crystal(x+3,y,z+sign*6.37,1.63,theme===2?0x72eac9:theme===1?0xc799ff:0xf25777,r.clock)
  }
  if(!low){
   const u=flare?.63:.83
   m.loft([at(u,flare?8.95:7.72),at(u+.04,flare?8.78:7.91)],trim,12)
   m.loft([at(1.811,6.04),at(1.84,5.97)],trim,12)
   if(spec){
    const dark=theme===3?0x432431:0x201e3c
    m.loft([at(1.84,5.95),at(1.891,5.77)],dark,12)
    const [X,Y,Z]=at(1.854,0)
    m.ball(X+.4,Y,Z+sign*5.67,1.46,1.61,.91,trim,6)
   }
  }
  if(spec&&p.signet&&!low&&p.warden==null)legGear(m,r,p,theme,sign,station,bootWidth)
  // Ankle and toe box taper gradually into the outsole, without a gap.
  m.cloth([shoe(-8.2,2.4,2.3,3.5),shoe(-5,.75,6.3,5.3),shoe(-1,0,8.5,6.05),shoe(4,1.4,7.15,6.05),shoe(8,3.1,5.4,5.8),shoe(toe-2,4.9,3.6,4.9),shoe(toe+1.6,5.2,1.15,1.7)],shoeTile,N,false,.34*sign)
  m.loft([shoe(-8.1,5.4,1.5,4.5),shoe(-5.4,6.42,3.6,5.7),shoe(0,6.43,3.4,5.7),shoe(5,6.24,2.2,5.75),shoe(9,7.24,2.5,5.75),shoe(toe-1,7.9,1.7,4.8),shoe(toe+1.4,6.1,.7,1.5)],0x241c2c,8)
  if(!low){
   m.loft([shoe(6,5.6,.24,5.13),shoe(toe-3,6.55,.65,5.32),shoe(toe+.1,5.68,.56,1.6)],trim,6)
   if(metal)m.cloth([shoe(7,2.1,1.9,5.4),shoe(11,2.8,2.25,5.55),shoe(toe-1,4,.57,3)],spec?61:greave,8,false,.67*sign)
  }
 }
}
function flaredToe(theme,slim){return theme===1?19.9:slim?18.35:19.2}
const hues=[0xff8151,0x62e8fd,0x8db6ff,0xa9ffbf,0x74e8fe,0xff9836,0x95f788,0xd18dff]
// The public signet carries only the most prominent active crest.
export function brooch(m,r,code,anchor,width,low){
 const heir=code===8,index=(code&7)-1,icon=heir?3:index<3?index:index+1
 const full=code>8,color=hues[icon],radius=full?6.65:5.22
 const [x,y,z]=anchor
 const ct=cos(r.pitch),st=sin(r.pitch),tw=r.chestYaw||0
 const cc=cos(tw),ss=sin(tw)
 const point=(u,v,bias)=>{
  const d=width+.72+bias
  return [x+cc*d+u*ss-v*st,y+ct*v,z+ss*d-u*cc]
 }
 const center=point(0,0,.7)
 m.ball(...center,2.52,radius+1.16,radius+1.16,0xd29b50,low?6:12)
 if(low){
  m.crystal(...point(0,0,2.68),3.83,color,r.clock)
  return
 }
 const rings=[],N=16
 for(const f of [.006,.76,1]){
  const arc=[]
  for(let i=0;i<=N;i++){
   const a=2*PI*i/N,u=cos(a)*f,v=sin(a)*f
   arc.push([...point(u*radius,v*radius,3.54-f*f),.5+.499*u,.5+.499*v])
  }
  rings.push(arc)
 }
 m.panel(rings,32+icon,0x152642)
 if(full||heir){
  const k=sin(r.clock*.068)*.37+r.drag*.036
  for(const s of [-1,1]){
   const trim=[[0,1],[.53,1.94],[.85,.94],[1,.11]].map(([u,w])=>[...point((radius*.81+6*u)*s,-u*6,1.2-u*4),w,1.1])
   m.loft(trim,gold,6)
  }
  m.loft([[...point(0,radius,1.68),.85],[...point(k*.6,radius+2,1.65),1],[...point(k,radius+5,.67),.36]],ivory,5)
  m.crystal(...point(k,radius+4.4,1.95),1.96,color,r.clock)
 }
}
