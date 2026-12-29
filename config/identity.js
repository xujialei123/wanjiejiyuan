import {huntingMark} from './hunt.js'
// The only appearance data sent with a player is this compact style number.
// Zero is always the job's original model. It has no effect on battle rules.
export const maxRoles=24
export const order=['blade','mage','soul','tech','shade','saint']
export const originalSex=[0,1,1,0,1,1]
export const choices={
 body:['男','女'],
 face:['自然','清秀','英挺'],
 hair:['原发型','高马尾','侧编发'],
 color:['原发色','银霜','墨夜','绯红','月海','蜂蜜'],
 iris:['原瞳色','冰蓝','琥珀','翡翠','紫罗兰'],
 tone:['原肤色','暖杏','小麦','棕铜'],
 build:['均衡','轻盈','健壮'],
 dress:['远征礼装','轻装巡游','星卫披风'],
 dye:['原配色','苍蓝','绛红','青羽','暮紫','黑金']
}
export const swatches={
 color:['','#e1e4f6','#26304b','#b5354a','#5b95c1','#ecb963'],
 iris:['','#45beff','#ffbf48','#39daa4','#c493ff'],
 tone:['','#ffd6b5','#d7956b','#97583a'],
 dye:['','#477cd2','#b53751','#238575','#774db1','#493e39']
}
const fields=Object.keys(choices)
const slots=fields.reduce((n,k)=>n*choices[k].length,1)
export function safeLook(n){return Number.isSafeInteger(n)&&n>=0&&n<slots?n:0}
export function design(job,look=0){
 let code=safeLook(look)
 const appearance={}
 for(const k of fields){
  appearance[k]=code%choices[k].length
  code=Math.floor(code/choices[k].length)
 }
 appearance.body^=originalSex[order.indexOf(job)]||0
 return appearance
}
export function pack(job,settings){
 let n=0
 for(let j=fields.length-1;j>=0;j--){
  const k=fields[j],count=choices[k].length
  const i=settings[k],v=Number.isInteger(i)&&i>=0&&i<count?i:0
  n=n*count+(k==='body'?v^(originalSex[order.indexOf(job)]||0):v)
 }
 return n
}
export function faceIndex(job,look){
 const id=order.indexOf(job)
 return id<0?-1:id+6*(safeLook(look)&1)
}
// Bits 28..31 encode an active set. In a tie prefer the permanent
// regional family. 8 identifies the profession's two heirlooms.
export function setMark(bag){
 const parts=[0,0,0,0,0,0,0,0]
 for(const x of bag.items){
  if(!x||!x.uid||bag.worn[x.slot]!==x.uid)continue
  if(x.set>=0&&x.set<=2)parts[x.set]++
  if(x.origin!=null)parts[3+x.origin]++
  if(x.lineage)parts[7]++
 }
 let code=0
 for(let i=0;i<7;i++){
  const n=parts[i]
  if(n>=6)code=9+i
  else if(n>=4&&code<8)code=i+1
 }
 return code||(parts[7]>=2?8:0)
}
// The signet contains a visible equipment mask and the weapon's actual tier
// and enhancement. Inventory contents never need to leave the owner.
export function signet(bag){
 if(!bag?.worn||!bag.items)return 0
 const mask=bag.worn.reduce((v,id,i)=>id?v|(1<<i):v,0)
 const w=bag.items.find(x=>x.uid===bag.worn[0])
 return (mask|(w?(w.tier&7)<<12|Math.min(31,w.level||0)<<15:0)|huntingMark(bag)|setMark(bag)<<28)>>>0
}
export function nickname(value){
 if(typeof value!=='string')return ''
 return [...value.normalize('NFC').replace(/[^\p{L}\p{N}_-]/gu,'')].slice(0,10).join('')
}
