import {spirit,eclipse,wings,engine} from './aether.js'
import {clamp,glow,palette,star,seal,crescent,cut,shards} from './astral.js'
const {cos,sin,PI,min,max}=Math,tau=2*PI
const ward=new Path2D('M0 -88 Q24 -62 71 -55 L63 2 Q51 62 0 90 Q-51 62 -63 2 L-71 -55 Q-24 -62 0 -88Z')
const blade=new Path2D('M0 -121L14 -78L9 -12L42 -25L29 -2L8 4L4 37L0 44L-4 37L-8 4L-29 -2L-42 -25L-9 -12L-14 -78Z')
const pinion=new Path2D('M0 0 Q28 -52 112 -61 Q89 -40 59 -34 L92 -38 Q66 -16 42 -18 L74 -15 Q37 5 0 0Z')
const mask=new Path2D('M0 -61L35 -51L85 -89L65 -17L84 -25L54 21L33 27L23 56L0 72L-23 56L-33 27L-54 21L-84 -25L-65 -17L-85 -89L-35 -51Z')
const barrel=new Path2D('M-65 -9L-52 -23L-9 -18L5 -12L60 -12L66 -6L66 8L10 9L-6 20L-45 18Z')
const arch=new Path2D('M-23 81V-20Q-19 -58 0 -80Q19 -58 23 -20V81Z')
const hues={heavy:'gold',twin:'blade',ruin:'fire',orbit:'void',flock:'jade',union:'jade',legion:'gold',cannon:'blade',nightblade:'blood',trapper:'mage',guard:'gold',priest:'jade'}
const base={blade:'twin',mage:'orbit',soul:'flock',tech:'legion',shade:'nightblade',saint:'priest'}
function jewel(c,path,key,x,y,size,angle=0){
 const [ink,mid,hi]=palette[key]
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 c.fillStyle=ink+'de';c.strokeStyle=mid;c.lineWidth=5;c.fill(path);c.stroke(path)
 c.lineWidth=1.65;c.strokeStyle=hi;c.stroke(path)
 c.scale(.81,.8);c.fillStyle=mid+'64';c.fill(path);c.stroke(path)
 c.restore()
}
function orbit(c,x,y,width,height,angle,key,alpha=1){
 c.save();c.translate(x,y);c.rotate(angle)
 c.strokeStyle=palette[key][1];c.lineWidth=4;c.globalAlpha*=alpha
 c.beginPath();c.ellipse(0,0,width,height,0,0,tau);c.stroke()
 c.strokeStyle=palette[key][2];c.lineWidth=1.45;c.stroke();c.restore()
}
function shield(c,x,y,r,key,t){
 const metal=spirit(c,7,x,y,197*r,0,.9)
 if(!metal)jewel(c,ward,key,x,y,r)
 c.save();c.translate(x,y);c.scale(r,r)
 if(!metal)seal(c,0,-4,52,key,t)
 star(c,0,-3,metal?32:58,key,t*.32)
 cut(c,0,0,71,PI/2,key,.72)
 c.restore()
}
export function guardAura(c,p){
 c.save();c.translate(p.x+52*p.face,480+p.z-p.h-88)
 const precise=p.brace>20
 c.scale(p.face*(precise?.63:.45),1)
 shield(c,0,0,precise?.93:.83,precise?'gold':'ice',p.brace*.06)
 c.restore()
}
export function parryFx(c,u,strong,low){
 const key=strong?'gold':'ice',r=1-(1-u)**4
 c.save();c.translate(46,0)
 c.globalAlpha*=1-u
 glow(c,0,0,125,155,key,.56)
 orbit(c,0,0,r*65,r*122,-.16,key)
 if(strong){
  cut(c,0,0,191*r,-.68,key,1.5)
  cut(c,0,0,132*r,.49,'ice',.7)
  shards(c,u,'gold',23,low?7:15,1.25)
 }
 star(c,0,0,76*(1-u),key,.31)
 c.restore()
}
// Draw underneath actors. Kinetic silhouettes build towards the actual final strike.
export function awakening(c,p,s,low){
 const id=p.route||base[p.job],key=hues[id],t=p.cast.t,end=s.frames.at(-1)
 const q=clamp(t/s.frames[0]),f=clamp((t-end+11)/11),burst=f*f,w=clamp((t-end)/15)
 const x=s.pull||s.reach*.5,y=-141+7*sin(t*.17),n=low?3:6
 c.save()
 if(p.zone!=null&&p.az)c.rotate(Math.atan2(p.az*p.face,p.ax*p.face))
 glow(c,x,y,243,216,key,.55)
 seal(c,x,-3,s.reach*.54*q,key,.031*t,.215)
 if(id==='heavy'){
  for(let i=-1;i<=1;i++){
   const h=i?1:1.75,X=x+i*136,Y=-269+Math.abs(i)*68+burst*218
   if(!spirit(c,3,X,Y-24,h*181*q,PI-i*.23,.94,1.28,.38))jewel(c,blade,'gold',X,Y,h*q,PI-i*.23)
   cut(c,X,Y+50,131*h,PI/2,'fire',.7)
   star(c,X,Y,35,'gold',t*.06)
  }
  for(let i=0;i<n;i++)cut(c,x+sin(i*4)*145,-40-((t*4+i*49)%224),42,PI/2,'gold',.5)
 }else if(id==='twin'){
  for(let i=0;i<n;i++){
   const a=t*.076+i*tau/n,R=(153+q*59)*(1-.8*burst)
   const X=x+R*cos(a),Y=y+R*.56*sin(a)
   const turn=a+PI*(.55+.89*burst)
   if(!spirit(c,i%2?4:3,X,Y,98+27*sin(a),turn,.95))jewel(c,blade,i%2?'mage':'blade',X,Y,.61,a+1.57)
   cut(c,X,Y,83,a+1.57,'blade',.58)
  }
  crescent(c,x,y,179,93,t*.093,key,false)
  crescent(c,x,y,202,105,t*.093+PI,'mage',true)
 }else if(id==='ruin'){
  for(const z of [-1,1]){
   const k=z<0?'ice':'fire',a=t*.104,X=x+z*cos(a)*142*(1-burst),Y=y+z*sin(a)*105*(1-burst)
   crescent(c,x,y,173,140,a+(z<0?PI:0),k,false)
   glow(c,X,Y,92,92,k,.84)
   if(!spirit(c,z>0?1:0,X,Y,z>0?187:112,z*.084*t,.97))seal(c,X,Y,56,k,z*t*.08)
   star(c,X,Y,34+12*sin(t*.5),k,t*.076)
  }
 }else if(id==='orbit'||id==='nightblade'){
  const R=(id==='orbit'?92:72)*q*(1-burst*.67+w)
  eclipse(c,x,y,R,t,id==='nightblade',low,burst)
  if(id==='nightblade'){
   crescent(c,x,y,138,130,.4-t*.04,key,false)
   for(let i=0;i<n;i++)cut(c,x+sin(i*8)*149,y+cos(i*13)*84,165,(i%2?1:-1)*.84,key,.63)
  }
 }else if(id==='flock'){
  for(let i=0;i<n;i++){
   const a=t*.079+i*tau/n,X=x+193*cos(a)*(1-burst),Y=y+sin(a)*95
   for(const z of [-1,1]){
    const beat=sin(t*.38+i),h=(77+19*beat)*(1+.17*sin(a))
    c.save();c.translate(X,Y);c.scale(z,1)
    if(!spirit(c,i%2?8:2,0,0,h,1.14+beat*.51,.94,1.1,.935))jewel(c,pinion,i%2?'jade':'gold',0,0,.57,.34)
    else if(!low)spirit(c,8,0,0,h*.7,1.67+.43*beat,.88,1.18,.94)
    c.restore()
   }
   star(c,X,Y,19,'jade',a)
  }
 }else if(id==='union'){
  if(!spirit(c,6,x,y-7,267*q+61*burst,.03*sin(t*.24)))jewel(c,mask,key,x,y,1.54*q+.38*burst)
  if(!low)for(const side of [-1,1])star(c,x+side*(32*q+6*burst),y+22,12+5*sin(t*.31),'gold',.15*t)
  for(const z of [-1,1]){
   cut(c,x+z*48,y-5,33,-z*.41,'gold',1.14)
   for(let i=0;i<3;i++)cut(c,x+z*(165+i*22)*(1-burst*.71),y+24,123,z*.99,key,.9)
  }
 }else if(id==='legion'){
  for(let i=0;i<(low?3:5);i++){
   const X=-85+i*94,Y=-249+sin(t*.19+i)*11-(i%2)*37,a=Math.atan2(-47-Y,x-X)
   engine(c,X,Y,45,t+i*11,.9,low)
   jewel(c,barrel,i%2?'gold':'blade',X,Y,.72,a)
   const r=(t+4*i)%14/14
   if(q>.75)cut(c,(x+X)/2,(Y-47)/2,Math.hypot(X-x,Y+47)*.5,a,'gold',1.2*(1-r))
  }
 }else if(id==='cannon'){
  for(let i=0;i<4;i++){
   const X=93+i*77+burst*i*25,r=(62+i*20)*(.52+.48*q)*(1+.05*sin(t*.27-i))
   if(low&&i===1)continue
   if(!engine(c,X,-97,r,t*(i%2?-1:1)+i*4,.26+.038*i,low)){
    seal(c,X,-97,75+i*22,key,-t*.095+i,.98)
    orbit(c,X,-97,15+i*3,84+i*21,0,'gold')
   }
  }
  if(!low)for(let i=0;i<12;i++){
   const u=(t*.053+i/12)%1
   const z=sin(16*u+t*.21)
   cut(c,83+u*290,-97+z*(16+59*u),15+u*24,.29*cos(16*u+t*.21),'ice',.36)
  }
  cut(c,x,-97,x,0,key,.64+burst*3)
 }else if(id==='trapper'){
  for(let i=0;i<n;i++){
   const a=t*.026+i*tau/n,d=(1-.75*burst)*(1+.09*sin(t*.21+i))
   const X=x+cos(a)*192*d,Y=y+sin(a)*121*d
   if(!spirit(c,4,X,Y,112*d+24,a-PI/2,.98))jewel(c,blade,'mage',X,Y,.53,a-PI/2)
   cut(c,X,Y,76,a,'blood',.41)
   cut(c,(x+X)/2,(y+Y)/2,Math.hypot(X-x,Y-y)/2,Math.atan2(Y-y,X-x),'mage',.42)
  }
  seal(c,x,y,89*(1-burst*.55),'blood',-.03*t)
 }else if(id==='guard'){
  for(let i=-1;i<=1;i++)shield(c,x+118*i,y+42*Math.abs(i),q*(i?.84:1.4)+w*.25,i?'blade':'gold',t*.028)
 }else if(id==='priest'){
  for(let i=-2;i<=2;i++){
   const X=x+i*66,Y=y+16*Math.abs(i)
   c.save();c.globalAlpha*=.35
   jewel(c,arch,i%2?'jade':'gold',X,Y,1.72-.27*Math.abs(i));c.restore()
   cut(c,X,Y,131*(q+burst*.51),PI/2,'gold',.75)
  }
  if(!wings(c,x,y,t,q,burst,w,low))for(const z of [-1,1]){
   c.save();c.translate(x,y);c.scale(z,1)
   for(let i=0;i<3;i++)jewel(c,pinion,'gold',0,i*17,1.65-i*.14,-.33+i*.26+.16*sin(.26*t))
   c.restore()
  }
  star(c,x,y,74,'jade',0)
 }
 if(!low)for(let i=0;i<14;i++)star(c,x+cos(i*43)*214,-(i*59+t*3)%315,4+3*sin(t*.2+i),i%3?key:'gold',i)
 c.restore()
}
export function artImpact(c,s,e,u,key,low){
 const f=1-(1-u)**3,x=s.reach*.54,side=e.value%2?-1:1
 c.save();c.globalAlpha*=1-u
 if(s.style!=null){
  const k=['fire','ice','gold'][s.style]
  seal(c,x,64,130*f,k,side*u,.24)
 }
 if(s.art==='heavy'||s.art==='guard'){
  for(let i=0;i<(low?3:6);i++){
   const q=clamp(f*1.6-i*.11),X=59+i*44
   jewel(c,blade,key,X,66-59*q,.78*q,.28)
   cut(c,X,27,83*q,-1.23,key,.8)
  }
 }else if(s.art==='orbit'||s.art==='ruin'||s.art==='priest'){
  const R=(s.art==='orbit'?1-f*.78:f)*146
  orbit(c,x,0,R,R*.45,-.22,key);seal(c,x,0,R,key,side*u*2)
  cut(c,x,-32,177*f,PI/2,key,1.25)
 }else if(s.art==='flock'){
  for(const z of [-1,1])jewel(c,pinion,z===1?'gold':'jade',x*f,30*z,1.1,z*.41)
 }else if(s.art==='cannon'||s.art==='trapper'||s.art==='legion'){
  const X=s.reach*f
  cut(c,X*.5,0,X*.5,0,key,1.43)
  star(c,X,0,47,key,u)
  if(s.art==='trapper')jewel(c,blade,key,X,0,.48,PI/2)
  else orbit(c,X,0,14,54,0,key)
 }else{
  const count=s.art==='union'?3:1
  for(let i=0;i<count;i++)crescent(c,x*.7+29*f,i*21-12,112,65,side*(f*1.3-.63),key,side===1)
  if(s.art==='nightblade')cut(c,x,0,x*1.23,-.15,key,1.6)
 }
 c.restore()
}
