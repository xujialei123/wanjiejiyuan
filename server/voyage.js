import {current,canRing} from '../config/voyage.js'
export function accept(bag,area,op,choice){
 const v=bag.journal.voyage??={chapter:0,phase:0},q=current(bag.journal)
 if(!q||v.chapter!==area)throw Error('请先前往剧情所在城镇')
 if(op==='begin'&&v.phase===0){v.phase=1;return}
 if(op!=='finish'||v.phase!==3)throw Error('请先完成当前剧情目标')
 if(area===3){
  if(choice!==0&&choice!==1)throw Error('请决定引航灯的方向')
  v.ending=choice
 }
 bag.dust+=q.dust;v.chapter++;v.phase=0
}
export function investigate(j,code){
 const v=j.voyage
 if(v?.phase!==1||v.chapter*2+current(j).well!==code)return false
 v.phase=2;return true
}
export function resolveStory(j,game){
 if(game.result==='won'&&game.chime?.hp===0&&canRing(j,game.map))j.voyage.phase=3
}
