// A number keeps its path in world space even when the caster turns or
// the camera shakes. Test the trajectory as well as the opening position.
const {abs,max,min,sign}=Math
const choices=[[0,0],[1,0],[0,1],[1,1],[-1,0],[-1,1],[0,-1],[1,-1],[2,0],[2,1],[0,2],[-1,2],[2,-1],
 [1,2],[-1,-1],[2,2],[-2,0],[-2,1],[0,3],[1,3],[-1,3],[2,3],[3,0],[3,1],[-2,2],[-2,-1],[3,2],[3,-1],[4,0],[4,1],[4,-1],[-3,0],[-3,1],[-3,-1],[0,-2],[1,-2],[2,-2],
 [3,-2],[-1,-2],[-2,-2],[-3,-2],[4,-2],[4,2],[5,0],[5,1],[5,2],[5,-1],[5,-2]]
const drift=t=>30*t
const rise=t=>-27-83*t+12*max(0,t-.72)**2
function conflict(path,X,Y,w,h){
 const overlap=(w+path.w)*.5+4-abs(path.X-X)
 if(overlap<=0)return 0
 const dy=(h+path.h)*.5+3-abs(path.Y-Y)
 return dy>0?25+overlap*dy*.047:0
}
export function positionImpact(e,t,player,placed,field){
 const large=e.power>1,letters=String(e.value).length
 const tag=e.type==='破韧',extra=e.count||e.type==='融爆'
 const w=tag?(e.count?94:58):(large?24:18)*letters+18,h=tag?28:(large?46:34)+(extra?21:0)
 const dx=e.x-(player?.x??e.x),dz=e.z-e.h-(player?.z??e.z)+(player?.h||0)
 const side=abs(dx)<14?(player?.face||1):sign(dx)
 const flight=tag?.54:1,up=tag?-87:0
 const a0=tag?0:extra?-14:0
 const D=drift(t)*flight,R=rise(t)*flight+up
 let best=Infinity,spec=e.path
 if(!spec){
  const near=abs(dz)<132
  const gap=near?max(0,41+w*.5-abs(dx)):0
  // Give a new label room through its initial pop and the next hit.
  const later=min(tag?.49:.86,t+.86)
  const dh=(rise(later)-rise(t))*flight,dw=(drift(later)-drift(t))*flight
  const check={X:0,Y:0,w,h}
  const span=max(0,(later-t)*(tag?680:535))
  for(const [a,b] of choices){
   const x=side*(max(gap,tag?4:21)+(w+6)*a),y=-b*(h+4)
   const X=e.x+x+side*D,Y=e.z-e.h+y+R+a0
   let cost=abs(a)*.76+abs(b)*.84
   if(near&&abs(dx+x)<34+w*.5)cost+=15
   if(near&&dz+y+R< -171)cost+=5
   if(cost>=best)continue
   if(field){
    const left=X-w*.5+min(0,dw*side),right=X+w*.5+max(0,dw*side)
    const top=407+Y-h*.5+dh,bottom=407+Y+h*.5
    if(left<field.left||right>field.right)cost+=120
    if(top<field.top||bottom>field.bottom)cost+=45
    for(const block of field.blocks){
     if(left>=block.right||right<=block.left||bottom<=block.top||top>=block.bottom)continue
     cost+=block.mine?180:block.warning?140:8
    }
   }
   if(cost>=best)continue
   for(const p of placed){
    const now=conflict(p,X,Y,w,h)
    if(now)cost+=now
    else if(p.until>0){
     const time=min(p.until,span),other=time/p.until,self=time/(span||1)
     check.X=p.X+p.dx*other;check.Y=p.Y+p.dy*other
     cost+=conflict(check,X+dw*side*self,Y+dh*self,p.w,p.h)*.81
    }
    if(cost>=best)break
   }
   if(cost<best){spec={x,y,w,h,side};best=cost}
   if(cost===0)break
  }
  e.path=spec
 }
 const x=spec.x+spec.side*D,y=spec.y+R
 spec.X=e.x+x;spec.Y=e.z-e.h+y+a0
 const dt=min(tag?.49:.86,t+.86)
 spec.until=(dt-t)*(tag?680:535);spec.dx=spec.side*(drift(dt)-drift(t))*flight;spec.dy=(rise(dt)-rise(t))*flight
 placed.push(spec)
 return [x,y]
}
