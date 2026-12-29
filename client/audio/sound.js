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
let voices=0
export function tone(kind){
 if(!context||muted||voices>=12)return
 const [start,end,duration,shape]=({
  crush:[150,23,.34,'triangle'],vortex:[1190,135,.31,'sine'],dance:[621,126,.08,'triangle'],storm:[470,117,.23,'sawtooth'],stab:[640,71,.12,'triangle'],
  hit:[270,58,.09,'triangle'],hurt:[120,44,.16,'sawtooth'],click:[720,960,.09,'sine'],
  death:[155,28,.32,'triangle'],spark:[575,1280,.21,'sine'],frost:[920,230,.38,'sine'],
  flare:[185,45,.4,'sawtooth'],rise:[235,980,.16,'triangle'],nova:[450,65,.2,'triangle']
 })[kind]||[350,65,.13,'triangle']
 const o=context.createOscillator(),v=context.createGain(),t=context.currentTime
 o.type=shape;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(shape==='sawtooth'?.028:.085,t+.009)
 v.gain.exponentialRampToValueAtTime(.0001,t+duration)
 voices++;o.onended=()=>{voices--;v.disconnect();o.disconnect()}
 o.connect(v);v.connect(context.destination);o.start();o.stop(t+duration)
}
