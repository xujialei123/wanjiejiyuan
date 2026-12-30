import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=s=>document.querySelector(s)
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
r.setPixelRatio(Math.min(devicePixelRatio,2));$('#view').prepend(r.domElement)
const scene=new T.Scene,c=new T.OrthographicCamera(-1,1,1,-1,.01,50)
let root,mix,action,clips={},yaw=.39,pitch=.02,zoom=1,h=.80,play=true,turn=false,time=0,mode='Idle',speed=1,review=false
let t0=performance.now(),faces=[],expr='Auto',clock=0
function express(){
 const w={Blink:0,Determined:0,Shout:0,Smile:0}
 if(expr==='Auto'){
  const f=time*30
  if(mode==='Run')w.Determined=.8
  if(mode==='Slash'){w.Shout=Math.max(0,Math.min(1,(f-11)/4,(30-f)/8));w.Determined=.7*(1-w.Shout)}
  if(mode==='Idle'){const b=(review?time:clock)%2.4;w.Blink=Math.max(0,1-Math.abs(b-1.6)/.12)}
 }else if(expr in w)w[expr]=1
 for(const o of faces)for(const k in w){const i=o.morphTargetDictionary[k];if(i!==undefined)o.morphTargetInfluences[i]=w[k]}
}
const skin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 N=normalize(normal);
 float key=dot(N,normalize(vec3(-.46,.73,.57)));
 float light=.61+.18*smoothstep(-.15,-.07,key)+.14*smoothstep(.15,.21,key)+.20*smoothstep(.55,.98,key);
 float rim=pow(1.-abs(N.z),3.)*smoothstep(.02,.65,N.x+.42*N.y);
 float shiny=step(.34,diffuseColor.r)*smoothstep(.7,.99,dot(N,normalize(vec3(-.24,.54,.82))));
 outgoingLight=diffuseColor.rgb*mix(vec3(.72,.73,.96),vec3(1.09,1.04,1.06),light)*light+.13*shiny*diffuseColor.rgb+rim*vec3(.22,.34,.45);
 #include <opaque_fragment>`)}
const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256
let ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128)
grad.addColorStop(0,'rgba(0,0,0,.72)');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
const ground=new T.Mesh(new T.PlaneGeometry(1.64,.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));ground.rotation.x=-Math.PI/2;scene.add(ground)
function size(w=innerWidth,H=innerHeight){r.setSize(w,H);let v=Math.max(1.14,w/H<.74?1.58:1.32)/zoom;c.top=v;c.bottom=-v;c.right=v*w/H;c.left=-c.right;c.updateProjectionMatrix()}
function draw(){
 const t=Math.cos(pitch)
 c.position.set(5*Math.sin(yaw)*t,h+5*Math.sin(pitch),5*Math.cos(yaw)*t);c.lookAt(0,h,0)
 if(action){action.time=time+1/30;mix.update(0)}
 express();r.render(scene,c)
}
function select(n){
 mix.stopAllAction();root.traverse(o=>{if(o.isSkinnedMesh&&o.name.includes('Sword'))o.visible=n!='Bind'})
 mode=n;time=0;action=null
 root.traverse(o=>{if(o.isSkinnedMesh)o.pose()})
 if(clips[n]){action=mix.clipAction(clips[n]);action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()}
 document.querySelectorAll('[data-mode]').forEach(el=>el.classList.toggle('on',el.dataset.mode===n))
}
function loop(now){
 let dt=Math.min(.06,(now-t0)*.001);t0=now
 if(review)return
 if(turn)yaw+=dt*.49
 if(action){
  let d=clips[mode].duration-1/30
  if(play)time=(time+dt*speed)%d
  $('#seek').value=time/d
  $('#tick').textContent=String(1+Math.round(time*30)).padStart(2,'0')+' / '+(1+Math.round(d*30))
 }
 draw();requestAnimationFrame(loop)
}
new GLTFLoader().parse(Uint8Array.from(atob(window.asset),a=>a.charCodeAt(0)).buffer,'',g=>{
 root=g.scene;scene.add(root);root.traverse(o=>{if(o.isMesh){o.material=skin;o.frustumCulled=false;if(o.morphTargetDictionary)faces.push(o)}})
 mix=new T.AnimationMixer(root);for(const a of g.animations)clips[a.name]=a
 select('Idle');size();draw();$('#loading').remove()
 window.capture=(n,t,a,z=1,H=.94,w=720,V=960,b=.02,e='Auto')=>{
  expr=e
  review=true;document.body.classList.add('review');r.setPixelRatio(1)
  if(mode!==n)select(n)
  time=t;yaw=a;zoom=z;h=H;pitch=b;size(w,V);draw()
  return r.domElement.toDataURL('image/png')
 }
 window.report=()=>({draws:r.info.render.calls,tri:r.info.render.triangles,clips:Object.keys(clips),morphs:faces.length?Object.keys(faces[0].morphTargetDictionary):[],expr,weights:faces.length?[...faces[0].morphTargetInfluences]:[]})
 requestAnimationFrame(loop)
},e=>$('#loading').textContent=e.message)
let last,dist;const touch=new Map()
const v=r.domElement
v.onpointerdown=e=>{turn=false;$('#turn').classList.remove('on');v.setPointerCapture(e.pointerId);touch.set(e.pointerId,e);last=e}
v.onpointermove=e=>{
 if(!touch.has(e.pointerId))return
 touch.set(e.pointerId,e)
 if(touch.size===2){let [a,b]=touch.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(dist)scale(d/dist);dist=d}
 else if(last){yaw-=(e.clientX-last.clientX)*.009;pitch=Math.max(-1.28,Math.min(1.28,pitch+(e.clientY-last.clientY)*.006))}
 last=e
}
v.onlostpointercapture=e=>{touch.delete(e.pointerId);last=null;dist=null}
function scale(n){zoom=Math.max(.48,Math.min(6,zoom*n));h=.8+.90*Math.min(1,Math.max(0,(zoom-1)/2.1));size()}
v.onwheel=e=>{e.preventDefault();scale(Math.exp(-.001*e.deltaY))}
onresize=()=>size()
document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{select(el.dataset.mode);play=true;$('#play').textContent='暂停';$('#bar').hidden=mode==='Bind'})
$('#play').onclick=()=>{play=!play;$('#play').textContent=play?'暂停':'播放'}
$('#turn').onclick=()=>{turn=!turn;$('#turn').classList.toggle('on',turn)}
$('#reset').onclick=()=>{yaw=0;pitch=.02;h=.80;zoom=1;size()}
$('#face').onclick=()=>{zoom=4.6;h=1.687;pitch=0;size()}
$('#seek').oninput=e=>{play=false;$('#play').textContent='播放';time=e.target.value*(clips[mode].duration-1/30-.0001)}
$('#slow').onclick=()=>{speed=speed===1?.35:1;$('#slow').textContent=speed===1?'1.0 ×':'0.35 ×'}
document.querySelectorAll('[data-expr]').forEach(el=>el.onclick=()=>{expr=el.dataset.expr;document.querySelectorAll('[data-expr]').forEach(b=>b.classList.toggle('on',b===el))})
