// Larger silhouettes that read at field distance: advanced-route regalia,
// visible equipment slots and residents' trade gear. Everything hangs from
// the spine, hips, legs or head pivot of the shared rig.
const {sin,cos,min,max,abs,PI}=Math
const gold=0xe8b866,ivory=0xfff1d6,steel=0x8d97b8
export const routeColors={heavy:0xff6a3c,twin:0x6fdcff,ruin:0xff7a4a,orbit:0xa9a6ff,flock:0x6fffd8,union:0x48f0a8,
 legion:0x57e8ff,cannon:0xff9a3c,nightblade:0xff3f78,trapper:0xc77dff,guard:0x7fb4ff,priest:0xffd36a}
// Per class: plate and cloth used by worn equipment.
const kits=[[70,72],[65,73],[66,74],[71,67],[68,75],[69,78]]

// A tapered leaf or blade from (x,y,z) along angle a, drifting in depth.
function leaf(m,x,y,z,a,len,w,tile,dz=0,bend=0,n=7,base=0x32324c){
 const c=cos(a),s=sin(a)
 const at=(u,k)=>[x+c*len*u-s*bend*u*u,y+s*len*u+c*bend*u*u,z+dz*u,max(.1,w*k),max(.1,w*k*.5)]
 m.cloth([at(0,.3),at(.25,1),at(.6,.75),at(.85,.35),at(1,0)],tile,n,false,1.1,base)
}
function vein(m,x,y,z,a,len,dz,bend,w,depth,col){
 const c=cos(a),s=sin(a)
 m.loft([[.05,w*.6],[.3,w],[.6,w*.7],[.9,.1]].map(([u,r],i)=>[x+c*len*u-s*bend*u*u,y+s*len*u+c*bend*u*u,z+dz*u,r,[.3,1.12,.85,.3][i]*depth]),col,5)
}
function ring(m,point,r,w,col,n=24){
 const pts=[]
 for(let i=0;i<=n;i++){const a=2*PI*i/n;pts.push([...point(r*cos(a),r*sin(a)),w])}
 m.loft(pts,col,5)
}
function ribbon(m,r,x,y,z,len,w,tile,i=0,low=false,spread=0){
 const T=r.clock*.07,wind=min(1.3,.4*r.flow+.6*(r.sweep??r.flow)),pts=[],N=low?5:9
 for(let j=0;j<=N;j++){
  const u=j/N,f=u*u,wave=sin(T*1.6-u*6+i*1.9)
  pts.push([x-6*u-f*(len*.55*wind+(r.drag||0)*.8)+wave*3*u,min(-4,y+len*u*(1-.45*wind*u)+wave*2*u+(r.toss||0)*.3*f),
   z+spread*u+wave*2.5*u,j===N?.1:w*(.7+.5*sin(PI*min(1,u*1.1))),1.3])
 }
 m.cloth(pts,tile,low?5:7,false,1.2)
}

export function ascendant(m,r,p,low){
 const id=p.route,col=routeColors[id]
 if(!col||p.detail||p.warden!=null)return
 const [x,y]=r.neck,[hx,hy]=r.hip,T=r.clock*.045,c=cos(r.pitch),s=sin(r.pitch)
 const at=(u,v,z)=>[x+u*c-v*s,y+u*s+v*c,z]
 const node=(u,v,z,w,h=w)=>[...at(u,v,z),w,h]
 const gem=(u,v,z,w,tint=col)=>m.crystal(...at(u,v,z),w,tint,r.clock)
 const open=min(1,(r.flare||0)*.24),bob=sin(T)*2,n=low?5:8
 const L=(u,v,z,a,len,w,tile,dz,bend=0,edge)=>{
  leaf(m,...at(u,v,z),a+r.pitch,len,w,tile,dz,bend,n)
  if(edge&&!low)vein(m,...at(u,v,z),a+r.pitch,len,dz,bend,w*.18,w*.5,edge)
 }
 switch(id){
 case 'heavy':{
  // War banner hung from a crossbar behind the far shoulder.
  m.loft([node(-16,40,6,1.5),node(-26,-40,14,1.5),node(-27,-50,15,.2)],0x4a2a2a,6)
  const bar=v=>[-26-v*18,-40-v*2,14+v*24]
  m.loft([[...at(...bar(0)),1.2],[...at(...bar(1.05)),1.2]],gold,5)
  const rows=[],R=low?3:6
  for(let i=0;i<=R;i++){
   const u=i/R,row=[]
   for(let j=0;j<=4;j++){
    const v=j/4,[a,b,d]=bar(.08+v*.92),wave=sin(T*2.4-u*5+v)*4*u
    row.push([...at(a-u*8-wave,b+u*(42+abs(v-.5)*12),d+wave*.5),v,u])
   }
   rows.push(row)
  }
  m.panel(rows,54,0x9a1c2c)
  gem(-26,-44,14,3.4)
  break}
 case 'twin':
  for(const k of [-1,1]){
   ribbon(m,r,hx-12,hy+2,k*12,74,4.5,k>0?78:61,k,low,k*14)
   L(-18,10,k*16,-2.35,32+open*8,4.2,76,k*20,5)
   L(-18,16,k*16,-2.8,26+open*6,3.4,76,k*18,4)
   gem(-18,12,k*18,2.6)
  }
  break
 case 'ruin':
  // Frost on one side, flame on the other.
  for(const k of [-1,1])for(let i=0;i<(low?2:3);i++){
   const a=-2.6+i*.5,u=-24+cos(a)*12,v=10+sin(a)*12+bob
   L(u,v,k*24,a,28-i*4+open*8,5.5,k>0?72:78,k*16,k>0?8:0,k>0?0xffb04a:0x9fefff)
   if(i===1)gem(u,v,k*28,3.8,k>0?0xff6a3a:0x7fe6ff)
  }
  break
 case 'orbit':{
  // Outer ring around the orrery in insignia.js.
  const angle=.29*sin(r.clock*.046*.36),cs=cos(angle),sn=sin(angle)
  const wave=sin(r.clock*.046)*1.8+(r.toss||0)*.22
  const pl=(a,b)=>at(-26+.5*a*cs,13+b+wave,a-.6*b*sn)
  ring(m,pl,39,1,gold,low?16:30)
  for(let i=0;i<6;i++){
   const a=-T*.4+i*PI/3
   m.crystal(...pl(39*cos(a),39*sin(a)),i%2?2.2:3.4,i%2?ivory:col,r.clock+i*10)
  }
  break}
 case 'flock':
  for(const k of [-1,1]){
   const u=-28+k*10,v=6+k*14+sin(T*1.3+k)*5,z=k*36,flap=sin(T*4+k)*7
   gem(u,v,z,4.2)
   for(const w of [-1,1])L(u,v,z,-2.1+w*.25,18,4.5,61,w*12,-flap)
   if(!low)L(u-2,v+3,z,2.4,16,3,74,0,5)
  }
  break
 case 'union':
  // Spirit tails fan out from the small of the back.
  for(let i=-1;i<=1;i++){
   const pts=[],N=low?5:8
   for(let j=0;j<=N;j++){
    const u=j/N
    pts.push([hx-12-u*42+u*u*12,hy+4-u*u*(50-abs(i)*14)+u*10+sin(T*1.5-u*4+i)*4*u,i*u*30,max(.1,(3+7.5*sin(PI*u))*min(1,(1-u)*4))])
   }
   m.cloth(pts,i?74:61,n,false,1)
   const e=pts[N-1];m.crystal(e[0],e[1],e[2]+3,2.6,col,r.clock)
  }
  break
 case 'legion':
  // Detached mechanical fins.
  for(const k of [-1,1])for(let i=0;i<(low?2:3);i++){
   const a=-2.45+i*.5-open*.15,u=-30+cos(a)*10,v=16+sin(a)*10+bob*k,z=k*20
   L(u,v,z,a,40-i*7,5.5,i%2?71:70,k*(28-i*4),0,col)
   if(!i)gem(u,v,z+k*2,3)
  }
  break
 case 'cannon':{
  // Shoulder-mounted auxiliary cannon.
  const kick=open*6
  m.loft([node(-20,14,14,2.5),node(-18,4,26,2.5)],0x3a3f58,6)
  m.cloth([node(-32-kick,4,27,1),node(-28-kick,3,27,7),node(2-kick,-2,28,5.5),node(14-kick,-4,28,6.5),node(17-kick,-4.5,28,1)],71,low?6:10)
  m.loft([node(8-kick,-3,28,6.6),node(11-kick,-3.5,28,6.8)],gold,8)
  gem(18-kick,-4.5,28,3.4)
  gem(-16,1,34,2.8)
  break}
 case 'nightblade':
  for(const k of [-1,1])for(let i=0;i<(low?3:4);i++)
   L(-12,12,k*10,-2.85+i*.42+sin(T+i)*.05,42-i*6+open*8,5.5,i%2?72:75,k*(32-i*5),10,i%2?0:col)
  break
 case 'trapper':{
  // Quiver across the back with bolts showing over the shoulder.
  const q=(f,w)=>node(-18-f*8,40-f*46,-10+f*30,w)
  m.cloth([q(0,1),q(.05,5),q(.9,6.5),q(1,6.5)],67,n)
  m.loft([q(.9,7),q(.97,7)],gold,n)
  for(let i=0;i<4;i++){
   const u=-26-i*3,z=18+i*3,top=-24+(i%2)*5
   m.loft([node(-26,-4,20,.8),node(u,top,z,.8)],0xd8c8a8,4)
   L(u+1,top+8,z-1,-1.85,12,3.2,73,1)
  }
  for(const k of [-1,1])for(let i=0;i<2;i++)L(-8,10+i*5,k*20,-2.5+i*.5,22-i*5,5,73,k*12,-6)
  break}
 case 'guard':
  for(const k of [-1,1]){
   // A floating ward plate behind each shoulder.
   const u=-26,v=8+bob,z=k*28
   const ward=(i,j,o=0)=>at(u+i*.75+o*.6,v+j,z-i*.65*k+o*.8*k)
   const rows=[],rim=[]
   ;[[-20,.5],[-14,11],[-2,11],[9,7],[20,.5]].forEach(([j,w],q)=>{
    rows.push([-1,-.5,0,.5,1].map(i=>[...ward(i*w,j,2.5*(1-i*i)),i*.5+.5,q/4]))
    rim.push([...ward(-w,j),1])
   })
   for(let q=3;q>=0;q--)rim.push([...rows[q][4].slice(0,3),1])
   m.panel(rows,69,ivory)
   m.loft(rim,gold,5)
   m.crystal(...ward(0,-5,3.5),3.4,col,r.clock)
   m.crystal(...ward(0,-5,-1),3.4,col,r.clock)
  }
  ribbon(m,r,hx+15,hy+3,0,54,6.5,78,0,low)
  break
 case 'priest':{
  const pl=(a,b)=>at(-24+a*.45,-18+bob+b,a)
  ring(m,pl,26,1.5,gold,low?16:28)
  for(let i=0;i<8;i++){
   const a=T*.3+i*PI/4,e=i%2?34:39
   m.loft([[...pl(29*cos(a),29*sin(a)),1.5],[...pl(e*cos(a),e*sin(a)),.1]],gold,4)
  }
  break}
 }
}

// Equipment slots that previously had no presence on the body.
// Bits follow config/armory.js slots.
export function worn(m,r,p,theme,pivot,pelvis,tint,low){
 const bits=p.signet||0
 if(!bits||p.warden!=null)return
 const [x,y]=r.hip,n=low?5:8,[plate,cloth]=kits[theme],armored=theme===0||theme===3||theme===5
 if(bits&2&&pivot){
  // Temple wings, using the same head transform as hair.js.
  const k=pivot.size||1,ca=cos(pivot.a),sa=sin(pivot.a),ct=cos(pivot.twist||0),st=sin(pivot.twist||0)
  const at=(u,v,w)=>{
   u*=k*.944;w*=k*.955;const h=(v+5)*k*.957-5,q=u*ct-w*st
   return [pivot.x+q*ca-h*sa,pivot.y+q*sa+h*ca,w*ct+u*st]
  }
  for(const s of [-1,1]){
   const pt=(u,v,w,a,b=a*.5)=>[...at(u,v,w*s),a,b]
   m.loft([pt(6,-24,13,.3),pt(3,-23.5,14.8,1.1),pt(-3,-24,15.6,1.4),pt(-9,-26.5,16.2,1),pt(-13,-30,16,.1)],gold,6)
   if(!low){
    m.cloth([pt(-2,-24.5,15.4,.6),pt(-6,-27,16.6,2),pt(-11,-31,17,1.4),pt(-14,-35,16.8,.1)],armored?plate:61,7,false,s)
    m.loft([pt(-3,-23.5,15.4,.7),pt(-9,-24.5,16.6,.8),pt(-14,-27,16.8,.1)],gold,5)
   }
   m.crystal(...at(0,-24,16.4*s),1.5,tint,r.clock)
  }
 }
 if(p.detail)return
 if(bits&4&&theme!==3)for(const s of [-1,1]){
  // Two overlapping tassets that follow the skirt line.
  const sw=-(r.sweep??r.flow)*8,z=pelvis+5
  for(let i=low?0:1;i>=0;i--){
   const d=i*7,o=s*(z+i*1.4)
   m.cloth([[x-1,y+2+d,o,6,1.4],[x-1+sw*.3,y+6+d,o+s*1.2,8.5-i,2],[x-1.5+sw*.7,y+13+d,o+s*2.4,7.5-i,1.8],[x-2+sw,y+18+d,o+s*3,.5,.4]],armored?plate:cloth,n,true,s)
  }
  if(!low){
   m.loft([[x+7,y+7,s*(z+1.6),.3],[x-1,y+9,s*(z+3.6),.7],[x-9,y+7,s*(z+1.6),.3]],gold,5)
   m.crystal(x-1,y+8.5,s*(z+4),1.6,tint,r.clock)
  }
 }
 if(bits&0xc00&&!p.route){
  // Relic mote orbiting behind the shoulder.
  const a=r.clock*.05,[nx,ny]=r.neck,u=nx-32+cos(a)*5,v=ny-4+sin(a*1.3)*5,z=sin(a)*24
  m.crystal(u,v,z,3.2,tint,r.clock)
  if(!low)ring(m,(i,j)=>[u+i*.8,v+j,z+i*.6],6,.45,gold,12)
  if((bits&0xc00)===0xc00&&!low)m.crystal(nx-32-cos(a)*5,ny+10-sin(a*1.3)*5,-z,2.4,ivory,r.clock)
 }
}
// Knee guards and boot cuffs share the leg stations of footwork().
export function legGear(m,r,p,theme,sign,station,width){
 const bits=p.signet,[plate,cloth]=kits[theme]
 if(bits&8){
  const cap=(u,dx,w,d)=>{const a=station(u,w*width,d*width);a[0]+=dx;return a}
  m.cloth([cap(.84,5.6,.4,.6),cap(.93,6.6,4.6,7.6),cap(1.02,6.9,4.8,7.8),cap(1.16,6.8,3,5),cap(1.26,6.6,.4,.6)],plate,8,true,sign*.46)
  const [kx,ky,kz]=station(1,0)
  leaf(m,kx-1,ky,kz+sign*7.6*width,-2.6,11,2.8,plate,sign*2.5,-2,6)
  if(((bits>>12)&7)>=2)m.crystal(kx+1,ky,kz+sign*9*width,1.5,gold,r.clock)
 }
 if(bits&64){
  const [fx,fy,fz]=station(1.8,0)
  leaf(m,fx-1,fy,fz+sign*5.8*width,-2.5,11,2.6,plate,sign*3,-2,6)
  leaf(m,fx-1,fy+3,fz+sign*5.8*width,-2.9,8,2,cloth,sign*2.5,-1.5,6)
 }
}

// Trade gear for the four residents: navigator, smith, mentor, herbalist.
export function trade(m,r,job,pelvis,low,dialogue){
 const [x,y]=r.hip,[nx,ny]=r.neck,n=low?6:9
 const along=(a,b,f,w)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,w]
 if(job===0){
  // Star-chart case rising over the shoulder and a compass at the belt.
  const a=[x-17,y-2,-12],b=[nx-27,ny+6,20]
  if(!dialogue){
   m.cloth([along(a,b,0,1),along(a,b,.03,5),along(a,b,.97,5),along(a,b,1,1)],78,n,false,.6,0x1c5487)
   for(const f of [.1,.86])m.loft([along(a,b,f,5.5),along(a,b,f+.06,5.5)],gold,n)
   m.loft([along(a,b,.98,3.6),along(a,b,1.12,3.6),along(a,b,1.13,1)],ivory,n)
  }
  m.ball(x+8,y+10,pelvis+5,4.6,4.6,2,gold,n)
  m.crystal(x+8,y+10,pelvis+6.8,2.8,0x77edff,r.clock)
 }else if(job===1){
  // Tool pack, a spare hammer and hanging tongs.
  m.cloth([[x-17,y-20,0,1,8],[x-20,y-17,0,7,13],[x-20,y-2,0,7,13],[x-17,y+1,0,1,8]],63,n,true,1.57,0x5a3424)
  if(!dialogue)m.loft([[x-22,y-14,6,1.8],[nx-30,ny+8,20,1.8]],0x7a4a30,6)
  if(!dialogue)m.cloth([[nx-37,ny+12,22,1],[nx-35,ny+11,22,5],[nx-25,ny+5,18,5],[nx-23,ny+4,18,1]],62,n,false,.6,steel)
  m.loft([[x+2,y,pelvis+5,1.3],[x-2,y+26,pelvis+7,1.1],[x+1,y+30,pelvis+7,.6]],steel,5)
  m.loft([[x+5,y,pelvis+5,1.3],[x+5,y+26,pelvis+7,1.1],[x+2,y+30,pelvis+7,.6]],steel,5)
 }else if(job===2){
  // The mentor's sheathed longsword.
  const a=[x+14,y-6,pelvis+4],b=[x-46,y+34,pelvis+12]
  m.cloth([along(a,b,0,3.6),along(a,b,.9,3),along(a,b,1,.5)],73,n,false,.6,0x59488a)
  for(const f of [.04,.8])m.loft([along(a,b,f,4),along(a,b,f+.07,4)],gold,n)
  m.loft([along(a,b,0,2.2),along(a,b,-.28,2)],0x2a2440,6)
  m.loft([[a[0]-4,a[1]-7,a[2],.3],[a[0],a[1],a[2],2.4,5],[a[0]+4,a[1]+7,a[2],.3]],gold,6)
  const e=along(a,b,-.3,0);m.crystal(e[0],e[1],e[2],2.6,0xaca4ff,r.clock)
 }else if(job===3){
  // Herb basket carried on the back.
  const bx=x-28,by=y-22
  m.cloth([[bx,by-6,0,10,14],[bx,by-4,0,11,15],[bx+1,by+16,0,8,11],[bx+1,by+19,0,1,4]],57,n,true,.4,0xa87a48)
  m.loft([[bx,by-7,0,11.5,15.5],[bx,by-4.5,0,11.5,15.5]],0xc89a5a,n,true)
  for(let i=0;i<5;i++)leaf(m,bx,by-5,-12+i*6,-2.6+i*.3,dialogue?18:24,4.5,74,(i-2)*3,4,6,0x4f9a50)
  for(let i=0;i<3;i++)m.ball(bx-8+i*6,by-11-(i%2)*4,-8+i*8,3,3,3,i%2?0xffd36a:0xff9ab8,6)
 }
}
