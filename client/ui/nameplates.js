// Place a label in world coordinates before the camera and touch scaling.
// Bounds include the outline, HP bar and (for wardens) wind-up strip.
import {attacks} from '../../config/foes.js'
import {hunts} from '../../config/hunt.js'
import {breeds} from '../../config/expedition.js'
import {monsters} from '../../config/game.js'

function caption(a,mine){
 if(a.job)return (mine?'▼ ':'')+(a.red?'⚔ ':'')+a.name
 if(a.break)return '破韧'
 if(a.ice)return '冻结'
 if(a.warden!=null)return '◆ '+hunts[a.warden].name
 if(a.breed!=null)return (a.rare?'稀有 · ':a.elite?'精英 · ':a.deep?'凶暴 · ':'')+breeds[a.breed].name
 if(a.forge)return ({wing:'赤焰隼',shell:'铸铁獠牙',prism:'熔火哨塔'})[a.kind]
 return monsters[a.kind].name
}
export function nameplate(a,mine){
 const title=caption(a,mine)
 const spell=a.warden!=null&&a.warn&&attacks[a.warn.id]
 const half=Math.max(title.length*8+4,a.job?22:47,spell?Math.max(63,spell.name.length*9+4):0)
 return {a,mine,title,spell,half,above:spell?46:17,below:a.job?6:18,
  x:a.x,y:480+a.z-a.h-(a.job?201:a.warden!=null?232:a.kind==='wing'?141:178)}
}
export function headroom(a,r,mine){
 const floor=480+a.z-a.h,c=Math.cos(r.yaw)
 const n=a.x+r.neck[0]*c,h=mine?a.x+r.hip[0]*c:n
 return {x:a.x,left:Math.min(n,h,a.x)-34,right:Math.max(n,h,a.x)+34,
  top:floor+Math.min(r.neck[1]-42,-195),bottom:floor+Math.max(r.neck[1]+13,mine?r.hip[1]+12:-150),mine}
}
// Sort by upper edge. Each collision moves the next label past that edge,
// so one pass suffices even for a cluster of overlapping health bars.
function baseline(tag,x,blocked,y=tag.y){
 const left=x-tag.half,right=x+tag.half
 for(const r of blocked){
  if(left>=r.right||right<=r.left||y-tag.above>=r.bottom||y+tag.below<=r.top)continue
  y=r.top-tag.below-3
 }
 return y
}
// As a foe walks through the player, keep the plate on its side until
// clear of the collar, then take it across the space above the name.
// This path is a function of position, so reversing or resuming is stable.
function ease(t){
 t=Math.min(1,Math.max(0,t))
 return t*t*(3-2*t)
}
export function arrange(tags,blocked,left,right,ceiling){
 const hero=blocked.find(r=>r.mine)
 blocked.sort((a,b)=>b.top-a.top)
 tags.sort((a,b)=>Number(b.mine)-Number(a.mine)||Number(!!b.spell)-Number(!!a.spell)||a.y-b.y)
 for(const tag of tags){
  const half=tag.half,origin=tag.x
  let x=origin,preferred=tag.y
  if(!tag.mine&&hero&&tag.y+tag.below>hero.top&&tag.y-tag.above<hero.bottom){
   const sign=origin<hero.x?-1:1
   const edge=sign<0?hero.left-half-4:hero.right+half+4
   const offset=edge-hero.x,d=(origin-hero.x)/offset
   if(d<1&&Math.abs(offset)<225&&edge-half>=left&&edge+half<=right){
    const over=hero.top-tag.below-33
    x=hero.x+offset*ease(d/.47)
    preferred=over+(tag.y-over)*ease((d-.47)/.53)
   }
  }
  let y=baseline(tag,x,blocked,preferred)
  // If a pile-up would put the plate behind the HUD, try a short shift
  // to the nearest side. Keep the hero anchored directly over their feet.
  if(!tag.mine&&hero&&(preferred-y>62||y-tag.above<ceiling&&preferred-y>14)){
   let cost=preferred-y+Math.max(0,ceiling+tag.above-y)*3
   for(const to of [hero.right+half+4,hero.left-half-4,origin+half*2+9,origin-half*2-9]){
    const distance=Math.abs(to-origin)
    if(distance>132||to-half<left||to+half>right)continue
    const base=baseline(tag,to,blocked)
    const value=tag.y-base+24+distance*.88+Math.max(0,ceiling+tag.above-base)*3
    if(value<cost){x=to;y=base;cost=value}
   }
  }
  tag.x=x;tag.y=y
  const top=y-tag.above
  let k=blocked.length
  while(k>0&&blocked[k-1].top<top)k--
  blocked.splice(k,0,{left:x-half-2,right:x+half+2,top,bottom:y+tag.below,warning:!!tag.spell})
 }
 return tags
}
