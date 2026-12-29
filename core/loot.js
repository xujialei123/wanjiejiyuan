import {drops} from '../config/game.js'
export function loot(p,random=Math.random){
 const total=drops.reduce((sum,d)=>sum+d.weight,0)
 let n=random()*total
 const item=p.pity>=4?drops.at(-1):drops.find(d=>(n-=d.weight)<0)
 p.pity=item.id==='crown'?0:p.pity+1
 return {...item,atk:item.atk+Math.floor(random()*4)}
}
