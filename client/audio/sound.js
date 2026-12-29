import {skills} from '/config/game.js'
let context,bus,stereo
export let muted=localStorage.sound==='off'
export function unlock(){
 if(!context){
  context=new AudioContext({latencyHint:'interactive'})
  bus=context.createDynamicsCompressor()
  bus.threshold.value=-16;bus.knee.value=9;bus.ratio.value=5;bus.attack.value=.002;bus.release.value=.125
  bus.connect(context.destination)
  stereo=context.createStereoPanner?.()
  if(stereo){
   stereo.connect(bus)
   // Two short, filtered reflections give the transient space on small speakers.
   for(const [lag,gain,hz] of [[.039,.26,4600],[.112,.16,2200]]){
    const tap=context.createDelay(),wall=context.createBiquadFilter(),wet=context.createGain()
    tap.delayTime.value=lag;wet.gain.value=gain;wall.frequency.value=hz
    stereo.connect(tap);tap.connect(wall);wall.connect(wet);wet.connect(bus)
   }
  }
 }
 if(context.state==='suspended')context.resume()
}
export function toggle(){
 muted=!muted;localStorage.sound=muted?'off':'on'
 tone('click')
}
let voices=0,air
// A shaped noise layer for blade rush, metal contact and low-end shock.
function noise(start,end,length,volume,delay=0){
 if(voices>=26)return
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
 n.connect(filter);filter.connect(v);v.connect(stereo||bus)
 voices++;n.onended=()=>{voices--;n.disconnect();filter.disconnect();v.disconnect()}
 n.start(t,Math.random()*Math.max(0,.64-length));n.stop(t+length)
}
const minAttack=duration=>Math.min(.045,duration*.095)
const recent=new Map()
function body(hz,to,time,level,offset=0,type='sine'){
 if(voices>=26)return
 const osc=context.createOscillator(),amp=context.createGain(),t=context.currentTime+offset
 osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+time)
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(level,t+.0025)
 amp.gain.exponentialRampToValueAtTime(.0001,t+time)
 osc.connect(amp);amp.connect(stereo||bus);voices++
 osc.onended=()=>{voices--;osc.disconnect();amp.disconnect()}
 osc.start(t);osc.stop(t+time)
}
export function tone(kind,pan=0){
 if(!context||muted||voices>=26)return
 const now=context.currentTime
 if(now-(recent.get(kind)??-1)<(kind==='hit'?.055:.035))return
 recent.set(kind,now)
 if(stereo)stereo.pan.setTargetAtTime(pan,now,.018)
 const fx=skills[kind]?.fx,detune=.94+Math.random()*.12
 if(kind==='盾反'||kind==='守势'||kind==='回击'){
  noise(6400,731,.124,.25);body(168,55,.18,.28)
  if(kind==='盾反'){
   body(1987,1942,.46,.085);body(4382,4240,.33,.041,.016)
   noise(450,2960,.205,.15,.058)
  }
  return
 }
 if(kind==='bounty'){
  noise(410,7000,.34,.11);body(212,47,.44,.27,.15)
  body(1480,1483,.69,.067,.2);body(3340,3345,.79,.047,.24);body(5470,5404,.45,.025,.27)
  return
 }
 if(kind==='loot'||kind==='perfect'||kind==='aid'){
  body(1482,1455,.37,.075);body(3281,3201,.51,.041,.016)
  if(kind==='loot')body(2397,2402,.58,.061,.077)
  return
 }
 if(kind==='link'||kind==='echo')return noise(3100,705,.113,.082)
 if(kind==='hit'||kind==='hurt'){
  body(211*detune,47,.116,.28);noise(4900,360,.105,.51)
  body(1150*detune,569,.064,.067,.004,'triangle');return
 }
 if(kind==='破韧'||kind==='impact'||kind==='lava'||kind==='破印'){
  body(146*detune,32,.37,.52);body(89,38,.44,.28,.046)
  noise(5500,519,.26,.62);noise(641,80,.51,.53,.04)
  if(kind==='破韧')for(let n=0;n<4;n++)body(1920+n*867,1750+n*814,.23,.052,.025*n)
  return
 }
 if(fx==='gun'||fx==='beam'){
  noise(3221,154,.29,.68);noise(602,121,.54,.42,.043);noise(7930,1952,.1,.24,.135);body(198,45,.17,.42);body(979*detune,78,.11,.08,.008,'triangle')
  if(fx==='beam'){body(1098,143,.41,.1,.025,'triangle');noise(240,2700,.49,.37,.03);body(153,63,.41,.18,.09)}
  return
 }
 if(fx==='shadow'||fx==='arrow'||kind==='slash'||kind==='dance'||kind==='nova'){
  noise(1480*detune,7600,.094,.36);noise(5210*detune,409,.22,.33,.041)
  body(1790*detune,870,.14,.05,.024);body(469*detune,81,.16,.12,.038,'triangle');return
 }
 if(fx==='holy'||fx==='earth'||kind==='crush'||kind==='hammer'){
  body(174,49,.29,.4);noise(2763,175,.29,.48)
  body(622,610,.51,.08);body(1539,1527,.29,.056,.005);return
 }
 if(fx==='jade'||fx==='heal'||kind==='frost'||kind==='mirror'||kind==='spark'){
  noise(643,5401,.32,.17)
  body(419*detune,1395,.19,.075);body(2007*detune,1860,.25,.046,.048)
  body(3101*detune,2980,.34,.026,.067);return
 }
 if(['slash','dance','eclipse','nova','rise','reprisal','stab'].includes(kind))noise(4200,350,.21,.23)
 if(['hit','hurt','融爆'].includes(kind))noise(8400,920,.115,.32)
 if(['impact','plunge','crush','supernova'].includes(kind)){
  noise(3700,180,.32,.52);noise(530,82,.57,.45,.042)
 }
 if(['frost','mirror','perfect','awaken'].includes(kind))noise(550,7200,.45,.17)
 if(voices>=26)return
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
 o.type=shape;o.frequency.setValueAtTime(start*detune,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(kind==='impact'?.23:shape==='sawtooth'?.028:.085,t+.009)
 v.gain.exponentialRampToValueAtTime(.0001,t+duration)
 voices++;o.onended=()=>{voices--;v.disconnect();o.disconnect()}
 o.connect(v);v.connect(stereo||bus);o.start();o.stop(t+duration)
}
