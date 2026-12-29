let context
export let muted=localStorage.sound==='off'
export function unlock(){
 if(!context)context=new AudioContext()
 if(context.state==='suspended')context.resume()
}
export function toggle(){
 muted=!muted;localStorage.sound=muted?'off':'on'
 tone('click')
}
let voices=0,air
// A shaped noise layer for blade rush, metal contact and low-end shock.
function noise(start,end,length,volume,delay=0){
 if(voices>=12)return
 if(!air){
  air=context.createBuffer(1,Math.ceil(context.sampleRate*.65),context.sampleRate)
  const data=air.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const n=context.createBufferSource(),filter=context.createBiquadFilter(),v=context.createGain()
 n.buffer=air;filter.type='bandpass';filter.Q.value=1.35
 const t=context.currentTime+delay
 filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+length)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+minAttack(length));v.gain.exponentialRampToValueAtTime(.0001,t+length)
 n.connect(filter);filter.connect(v);v.connect(context.destination)
 voices++;n.onended=()=>{voices--;n.disconnect();filter.disconnect();v.disconnect()}
 n.start(t);n.stop(t+length)
}
const minAttack=duration=>Math.min(.045,duration*.095)
export function tone(kind){
 if(!context||muted||voices>=12)return
 if(['slash','dance','eclipse','nova','rise','reprisal','stab'].includes(kind))noise(4200,350,.21,.23)
 if(['hit','hurt','融爆'].includes(kind))noise(8400,920,.115,.32)
 if(['impact','plunge','crush','supernova'].includes(kind)){
  noise(3700,180,.32,.52);noise(530,82,.57,.45,.042)
 }
 if(['frost','mirror','perfect','awaken'].includes(kind))noise(550,7200,.45,.17)
 if(voices>=12)return
 const [start,end,duration,shape]=({
  impact:[167,28,.41,'sine'],plunge:[213,34,.31,'triangle'],supernova:[111,24,.47,'sine'],
  eclipse:[730,82,.19,'triangle'],awaken:[127,1130,.53,'sine'],perfect:[2270,650,.31,'sine'],
  mirror:[610,1740,.26,'sine'],reprisal:[870,76,.18,'triangle'],slash:[369,73,.14,'triangle'],
  crush:[150,23,.34,'triangle'],vortex:[1190,135,.31,'sine'],dance:[621,126,.08,'triangle'],storm:[470,117,.23,'sawtooth'],stab:[640,71,.12,'triangle'],
  hit:[270,58,.09,'triangle'],hurt:[120,44,.16,'sawtooth'],click:[720,960,.09,'sine'],
  death:[155,28,.32,'triangle'],spark:[575,1280,.21,'sine'],frost:[920,230,.38,'sine'],
  flare:[185,45,.4,'sawtooth'],rise:[235,980,.16,'triangle'],nova:[450,65,.2,'triangle']
 })[kind]||[350,65,.13,'triangle']
 const o=context.createOscillator(),v=context.createGain(),t=context.currentTime
 o.type=shape;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(kind==='impact'?.23:shape==='sawtooth'?.028:.085,t+.009)
 v.gain.exponentialRampToValueAtTime(.0001,t+duration)
 voices++;o.onended=()=>{voices--;v.disconnect();o.disconnect()}
 o.connect(v);v.connect(context.destination);o.start();o.stop(t+duration)
}
