// The full turn uses one continuous strap per temple. Follow the lens
// border and bury the ends in the clasp on the occipital curve.
const brass=0xe3aa55,edge=0xc28245
const band=[
 [9.36,-26.61,9.81],[7.31,-26.03,11.88],[4.04,-25.3,13.34],
 [1.38,-24.77,13.87],[-1.39,-24.08,14.38],[-4.31,-23.69,14.45],
 [-7.33,-23.31,14.17],[-10.27,-22.74,12.94],[-12.51,-22.18,10.27],
 [-14.31,-22.04,6.91]
]
export function goggles(m,root,low){
 if(low)return
 for(const s of [-1,1]){
  const pt=(i,h,depth=0)=>{
   const [x,y,z]=band[i]
   return root(x,y+h,(z+depth)*s)
  }
  const edgeLine=(h,r)=>band.map((_,i)=>[...pt(i,h,.067),r])
  const rows=[-1.49,-1.16,.27,1.13,1.49].map(h=>band.map((_,i)=>
   [...pt(i,h,.34-.148*h*h),i/(band.length-1),.47+h*.23]))
  m.panel(rows,63,0x56332e)
  m.loft(edgeLine(-1.36,.142),edge,5);m.loft(edgeLine(1.36,.135),edge,5)
  for(const i of [2,3])m.loft([[...pt(i,-1.57,.35),.21],[...pt(i,1.57,.35),.18]],brass,6)
  for(const h of [-1.36,1.36])m.loft([[...pt(2,h,.36),.16],[...pt(3,h,.36),.18]],brass,5)
  m.ball(...pt(4,-.07,.6),.41,.41,.26,brass,6)
 }
}
