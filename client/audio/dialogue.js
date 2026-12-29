import {speech} from '/config/speech.js'
import {muted} from './sound.js'
export const progressVoice=()=>player?.duration?player.currentTime/player.duration:0
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
let player,key
export const talking=()=>player&&!player.paused&&!player.ended?key:''
function label(){
 for(const b of document.querySelectorAll('[data-voice]')){
  const on=b.dataset.voice===talking()
  b.textContent=on?'Ⅱ 停止':'▷ '+(b.dataset.label||'播放')
  b.setAttribute('aria-pressed',String(on))
 }
}
export function silence(){
 if(player){player.pause();player.onended=null;player=null}
 key=null;label()
}
export function say(id,force=false){
 const stop=force&&id===talking()
 silence()
 if(stop||!speech[id]||(!force&&(muted||localStorage.narration==='off')))return
 key=id
 const a=player=new Audio()
 a.src='client/media/'+id+'.mp3'
 a.onended=()=>{if(player===a)silence()}
 a.play().then(label).catch(()=>{if(player===a)silence()})
}
export function voiceButton(id){
 return '<button class="readLine" data-voice="'+id+'" aria-label="播放或停止对白" aria-pressed="'+(talking()===id)+'">'+(id===talking()?'Ⅱ 停止':'▷ 播放')+'</button>'
}
export function expression(id=talking(),time=player?.currentTime||0,mood=0){
 const seq=speech[id]
 if(!seq)return {jaw:0,wide:.5,mood,accent:0}
 const cursor=time*25,i=Math.floor(cursor),t=cursor-i
 const at=k=>alphabet.indexOf(seq[k]||'A')
 const a=at(i),b=at(i+1)
 const jaw=((a>>2)*(1-t)+(b>>2)*t)/15
 const wide=((a&3)*(1-t)+(b&3)*t)/3
 const accent=((at(i-2)>>2)+(at(i+1)>>2)+(at(i+3)>>2)+jaw*15)/60
 return {jaw,wide,accent,mood:mood*(.6+.4*accent)}
}
