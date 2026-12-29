import {errands} from './errands.js'
import {chapters,endings} from './voyage.js'
import {quests,residents} from './realms.js'
import {chronicle} from './expedition.js'
import {prologue} from './prologue.js'
export const cast={}
function cue(id,who,words,direction){
 cast[id]={who,words,direction}
}
cue('start',4,'万界纪元。执灯人，该启航了！','大气震撼的游戏开场报幕，浑厚低沉有穿透力，万界纪元四个字掷地有声，短暂停顿，再像在风中高声呼唤远方的执灯人，尾音有力扬起。')
for(const [id,words] of Object.entries({
 blade:'这次，我的剑会更快。',mage:'要试试吗？火焰里，也能开出冰花。',
 soul:'听见了吗？它们在叫我的名字。',tech:'三，二，一。嘿，正中靶心！',
 shade:'嘘。你的影子，已经出卖你了。',saint:'只要我还站着，就一个人也不会少。'
}))cue(id,id,words,'与队友面对面的一句出场词，有呼吸，有节奏。')
for(const [i,lines] of prologue.entries())for(const [j,[name,words,direction]] of lines.entries())cue('line'+i+'-'+j,name==='引航录'?4:chapters[i].npc,words,direction)
residents.forEach(([,name,line],n)=>cue('hi'+n,n,line,['在嘈杂码头与熟人约定，明快，笃定。','先热情招呼，突然看到吓一跳，语气诙谐。','正在指导徒弟练剑，严厉，干练。','轻轻叹气，担忧，小心地请求帮忙。'][n]))
quests.forEach(({npc,story},i)=>cue('task'+i,npc,story,'认真地向同伴交代一件事，干脆自然。'))
chapters.forEach((q,i)=>{
 const text=[q.intro,'请去'+chronicle[i][q.well*2]+'听泉。',q.clue,q.end]
 text.forEach((words,j)=>cue('part'+i+'-'+j,q.npc,words,[
 ['压低声音说起妹妹，读到明天时感到不可思议。','说到儿子时停一下，数字很重，最后一句几乎是自言自语。','捧着花轻声说，怕声音惊落花瓣。','承认自己犯下的错，最后如释重负。'][i],
 '轻声告诉同伴方向，简短清楚。','回想刚看到的异象，惊讶，留一点悬念。',
 ['说起孩子，语气温暖起来，最后郑重道别。','忽然听见孩子的声音，激动地笑了，急切地指路。','托付种子，讲出守钟人的秘密，敬佩又怜惜。','很平静，到了作出决定的时候了，两个选择都要说清楚。'][i]
 ][j]))
})
endings.forEach((v,i)=>cue('end'+i,4,v[1],'像在给久别的朋友读信，释然，最后一句留有余味。'))
for(const q of errands)cue('post'+q.id,q.npc,q.intro,q.direction)
for(const q of errands)cue('reply'+q.id,q.npc,q.answer,q.delivery)
