// All combs are fitted to the skull. The side and rear ornaments follow
// its pivot through a full turn. Only suspended stones have a free swing.
const {sin,cos,PI}=Math
const brass=0xedb14f,star=0xffe6ab,ink=0x34244c
export function combs(m,r,spec,root,gem,low){
 const {id,body}=spec,j=id%6,t=r.clock*.056
 if(low&&j!==2||j===0)return
 const {cloth,ball,loft,crystal}=m
 for(const s of [-1,1]){
  const tip=(x,y,z,w,h=w,color)=>[...root(x,y,z*s),w,h,color]
  const at=(x,y,z)=>root(x,y,z*s)
  const sway=sin(t+s)*.39+r.drag*.111+r.toss*.076
  if(j===2){
   // Jade leaves are pinned into the braid. Their gold midrib is raised
   // just above the green enamel and forms a pin under the central bead.
   const count=low?1:3
   for(let i=0;i<count;i++){
    const dx=-1.89+1.02*i,h=5.86-i*.38,w=1.86-i*.29
    const l=(f,k,off=0)=>tip(6+f*dx*4.4, -23.1-h*f*(1.5+.1*i), 12.62+f*(5.14-i*2.15)+off,k,k*.73)
    cloth([l(0,.71),l(.23,w),l(.51,w*1.04),l(.83,w*.54),l(1,.05)],74,6,false,s*.32,0x186c5c)
    if(!low)loft([l(.04,.31,1),l(.48,.36,w*.8),l(.84,.24,w*.38),l(1.07,.08)],brass,5)
   }
   ball(...at(6.11,-23.48,13.09),1.85,1.98,1.91,brass,7)
   crystal(...at(6.38,-23.1,14.16),1.34,0x40f6bf,r.clock)
   if(!low)for(let k=0;k<4;k++)ball(...at(5.41-k*1.6,-22.6+k*.45,14.32+.31*k),.52,.47,.52,star,5)
  }else if(j===1&&s===1){
   const x=7.81,y=-25.54
   const frame=(a,k,h,d)=>tip(x+sin(a)*k,y-cos(a)*k,13.45-.66*sin(a)*k+d,h)
   for(let i=0;i<8;i++){
    const a=PI*.25*i-.25,w=i%2?.47:.78,l=i%2?3.16:i===0?6.61:4.71
    loft([frame(a,0,w,.17),frame(a,1.65,w,.34),frame(a,l,.047,.16)],i%2?brass:star,5)
   }
   ball(...at(x,y,13.43),1.75,1.81,1.44,brass,8)
   crystal(...at(x,y,14.62),1.32,0xae6bf8,r.clock)
   loft([tip(x-1,y+2,14.09,.21),tip(x-1+sway,y+4.4,14.43,.23),tip(x-.2+sway,y+6.6,14.52,.26)],star,4)
   crystal(...at(x-.2+sway,y+6.71,14.53),.78,gem,r.clock)
  }else if(j===5&&s===1){
   // Small white magnolia with an open centre and swept feathers.
   for(let i=0;i<(body?3:2);i++){
    const feather=(k,w)=>tip(6.4-(11.73-i*4)*k,-23.6-(6.48+i*2.85)*k-.88*sin(k*PI),13.56+sin(k*PI)*2.11-.84*k,w,.71*w)
    cloth([feather(0,.68),feather(.24,1.46),feather(.47,1.37),feather(.8,.87),feather(1,.05)],61,6,false,1.6,0xffe6bd)
   }
   for(let i=0;i<6;i++){
    const a=i*PI/3+.21
    const petal=(k,w,d)=>tip(7.21+cos(a)*k,-24.12+sin(a)*k,13.81+d-cos(a)*k*.36,w,w*.64)
    loft([petal(0,.21,.25),petal(1.46,1.08,.87),petal(2.62,1.03,.52),petal(3.43,.12,.19)],i%2?0xffead7:0xfff9f0,7)
   }
   crystal(...at(7.31,-24.02,15.23),1.31,0xffc15e,r.clock)
  }else if(j===3){
   // Brass goggle strap, continuing around both sides from the lenses.
   cloth([tip(7.92,-26.23,11.02,1.48,.67),tip(3,-24.41,14.35,1.61,.64),tip(-3.31,-23.23,15.01,1.65,.58),tip(-8.62,-22.53,12.41,1.62,.63),tip(-13.61,-22.38,7.44,1.49,.62)],63,6,false,s,ink)
   for(let i=0;i<2;i++)loft([tip(-.47+i*3,-25.15,15.03,.26),tip(.11+i*3,-22,15.03,.33)],brass,5)
  }else if(j===4){
   loft([tip(-6.14,-28.3,11.03,.58),tip(-4.65,-27.7,13.32,.68),tip(1.48,-25.24,15.06,.34),tip(3.27,-25,14.81,.06)],brass,5)
   crystal(...at(-4.24,-27.64,13.75),1.07,0xff5353,r.clock)
  }
 }
}
// Tapered, asymmetric flyaways break up the spherical hairline. Keep a
// clean contour at gameplay scale and reserve narrow wisps for inspection.
export function fringe(m,r,spec,root,map,base){
 const j=spec.id%6,short=!spec.body,breeze=sin(r.clock*.046)*.52+r.drag*.067
 const lock=(rows,offset)=>{
  const nodes=rows.map(([x,y,z,w,h])=>[...root(x,y,z),w,h||w*.86])
  m.cloth(nodes,map,7,false,offset,base)
 }
 if(j===0||j===3||j===4&&!spec.body){
  const k=j===3?1.26:1.04
  for(let i=0;i<3;i++){
   const a=i*3.13-2.86,w=1.26*Math.abs(a)*.5
   lock([[6,-32+k+w,a+2.5,2.1,3.8],[3.25,-36.64+k+w,a+1.65,2.04-i*.24,3.67],
    [-1.57,-38.63+k+w,a*.77,1.26,2.21],[-5.5-i,-39.34+k+w,a-2.2,.72,1.26],
    [-11.64-i,-37.8+w*1.28+breeze,a-7.86,.035]],i*.67)
  }
  for(const s of [-1,1])for(let i=0;i<(short?3:1);i++){
   const a=2.91*i,flip=s===1?1:-1
   lock([[3,-33.5+a,5.25*s,2.65,3.11],[.65,-32.04+a,10.5*s,2.31,3.06],[-1.42,-30.37+a,13.45*s,1.87,2.45],
    [-5,-29.17+a,15.17*s,1.15],[-9.66+flip,-29.71+a+.76*breeze,(17.4-i*.64)*s,.032]],i*.79)
  }
 }
 for(const s of [-1,1]){
  const t=s===1?1:0,drift=breeze*(.75+.16*s)
  const long=spec.body||j===1||j===2
  // These wisps grow out of the side part rather than from the ear.
  lock([[5.21,-33,6.91*s,1.38,2.3],[8.49,-30,9.58*s,2.31,2.18],[10.61,-26.5,10.48*s,1.73],
    [11.77,-22.6,10.85*s,.91],[11.62+drift,-18.48-t,(11.43+.4*t)*s,.034]],1.61*s)
  lock([[2.24,-25.01,12.3*s,1.46],[4.12,-21.6,13.9*s,1.38],[5.91,-17.21,13.2*s,1.12],
   [5.51+drift,-13.75,12.77*s,.56],[5.72+drift*1.4,long?-8.61:-11.12,12.94*s,.04]],.89*s)
 }
}
