// Offline production. Reference recordings are generated solely from original character descriptions.
import {cast} from '../config/cast.js'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {secret} from './voice-key.js'
const roles={
 0:'二十三岁，明亮利落的年轻女领航员，清澈中音，带一点飒爽的笑意，语速偏快，呼吸自然，亲切有主见。',
 1:'六十岁大胡子老师傅，粗哑沧桑的老烟嗓，带北方口音的普通话。粗声大嗓，豪迈爽朗，边说边笑。语速快，连贯一口气。',
 2:'年轻有威严的男教官，清亮偏高的青年声线，语速很快，干脆响亮地喊出口令，斩钉截铁。',
 3:'十九岁的年轻女药师，安静腼腆、清甜柔软的轻声少女，气声细腻，尾音带点犹豫，情绪细微真实。',
 4:'史诗幻想动作游戏的男旁白，四十岁，磁性醇厚的低音，饱满通透，字头坚定，有悠久岁月的沧桑感，语速自然，像一个旅人向你讲述亲历的秘密。',
 blade:'二十一岁潇洒的青年剑客，清亮少年男声，自信带点挑战，重读更快，收尾利落。',
 mage:'二十五岁自信妩媚的女魔法师，华丽慵懒的中低女声，含笑反问，轻快俏皮。',
 soul:'十八岁少女召唤师，轻盈空灵，明亮的高音，先悄声问，然后惊喜地笑起来。',
 tech:'二十三岁热血机械师青年男声，有些痞气，倒数很快，得意大笑。',
 shade:'二十四岁冷艳女刺客，低声气音，嘘声短促，危险又从容，带一点嘲讽。',
 saint:'二十六岁温柔坚定的女骑士，中低女声，有力量，句子后半段扬起，像向同伴许下誓言。'
}
const out=resolve(process.argv[2]||'logs/studio')
const picked=process.argv.slice(3)
mkdirSync(out,{recursive:true})
const key=await secret()
async function produce(id){
 const file=out+'/'+id+'.wav'
 if(existsSync(file))return
 const {who,words,direction}=cast[id]
 const ref=who===4?'line0-0':'hi'+who
 const clone=Number.isInteger(who)&&id!==ref&&id!=='start'
 const model='mimo-v2.5-tts-'+(clone?'voiceclone':'voicedesign')
 const audio={format:'wav'}
 if(clone)audio.voice='data:audio/wav;base64,'+readFileSync(out+'/'+ref+'.wav').toString('base64')
 const prompt='面对面交谈，口语化，语速轻快连贯，不要朗诵腔。'+(clone?'普通话，按原声表演。':roles[who])+direction
 const response=await fetch('https://api.xiaomimimo.com/v1/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(110000),
 headers:{'Content-Type':'application/json','api-key':key},body:JSON.stringify({model,messages:[{role:'user',content:prompt},{role:'assistant',content:words}],audio})})
 const data=await response.json().catch(()=>({}))
 if(!response.ok||!data.choices?.[0]?.message?.audio?.data)throw Error('HTTP '+response.status+' '+String(data.error?.code||'invalid').slice(0,40))
 const wav=Buffer.from(data.choices[0].message.audio.data,'base64')
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.length<5000)throw Error('bad wav')
 writeFileSync(file,wav)
 writeFileSync(file+'.json',JSON.stringify({id,model:data.model||model,reference:clone?ref:null,sha256:createHash('sha256').update(wav).digest('hex')}))
 console.log(id,model,wav.length)
}
const keys=picked.length?picked:Object.keys(cast)
for(const id of keys){
 try{await produce(id)}catch(e){console.error(id,e.message);process.exitCode=1;if(/HTTP 40[13]/.test(e.message))break}
}
