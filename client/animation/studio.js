// A single offscreen WebGL 2 context follows the local hero from the
// roster and fitting room through town and into battle. It uses the same
// triangles, UVs and vertex light as the CPU path, without pixel readback.
import {wardrobeBank} from './bank.js'
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec4 material;
layout(location=2) in vec4 color;
uniform vec4 region;
out vec3 uvLight;
flat out int layer;
flat out vec4 ink;
void main(){
 vec2 uv=(position.xy-region.xy+0.5)/region.zw;
 gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,-position.z/384.,1.);
 int tile=int(material.w);
 uvLight=material.xyz;layer=tile;ink=color;
 if(tile>=0){
  uvLight.xy+=vec2(float(tile & 1)*96.,float(tile & 2)*48.);
  layer=tile >> 2;
 }
}`
const fragment=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray bank;
uniform vec2 motion;
in vec3 uvLight;
flat in int layer;
flat in vec4 ink;
out vec4 result;
void main(){
 gl_FragDepth=gl_FragCoord.z;
 if(layer>=0){
  vec4 cloth=texture(bank,vec3((uvLight.xy+.5)/192.,float(layer)));
  if(ink.a<.994&&cloth.a<.49)discard;
  result=vec4(cloth.rgb*uvLight.z+vec3(0.,0.,.01176),ink.a<.994?1.:ink.a);
 }else if(layer==-1){
  result=ink;
 }else{
  vec2 v=uvLight.xy;
  float q=dot(v,v);
  if(q>1.) discard;
  float front=sqrt(1.-q);
  gl_FragDepth-=front*uvLight.z/768.;
  vec2 l=v+vec2(.32+motion.y,.38),r=v-vec2(.36,.56);
  float beam=abs(v.x*.72+v.y-.24+motion.y);
  float g=max(0.,1.-dot(l,l)*20.),edge=max(0.,1.-abs(q-.81)*6.);
  float glint=g*g+max(0.,1.-dot(r,r)*77.)+.28*max(0.,1.-7.*beam);
  edge*=edge;
  float light=.25+front*.48+v.y*.29+.4*edge+.37*max(0.,1.-4.*q);
  float specular=glint*272.+edge*39.+(36.+motion.x*48.)*max(0.,1.-q*2.7);
  result=vec4(ink.rgb*light+(vec3(specular)+vec3(0.,0.,13.))/255.,1.);
 }
}`
const fullscreen=`#version 300 es
void main(){
 vec2 a=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(a*2.-1.,0.,1.);
}`
const finishing=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D base;
uniform sampler2D heightMap;
uniform ivec2 last;
uniform int reach;
out vec4 result;
float height(ivec2 p){
 return texelFetch(heightMap,clamp(p,ivec2(0),last),0).r;
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy),x=ivec2(1,0),y=ivec2(0,1);
 vec4 coat=texelFetch(base,p,0);
 float east=height(p+x),south=height(p-y);
 if(coat.a<.5){
  float west=height(p-x),north=height(p+y);
  if(min(min(east,south),min(west,north))<.999){
   float alpha=.94;
   if(reach>=4){
    float taps=dot(step(vec4(east,south,west,north),vec4(.999)),vec4(1.));
    alpha=min(.94,.39+.21*taps);
   }
   result=vec4(.144,.070,.15,alpha);
  }else result=vec4(0.);
  return;
 }
 float z=height(p);
 vec3 c=coat.rgb;
 if(coat.a<.998){
  if((south-z)*768.>.88&&texelFetch(base,p-y,0).a>.998)c=.5*c+vec3(.149,.082,.09);
 }else if((east-z)*768.>10.||(south-z)*768.>11.){
  c=.5*c+vec3(.063,.024,.067);
 }
 float a=(height(p+x*reach+y*2)-z)*768.;
 float b=(height(p-x*reach+y)-z)*768.;
 float top=(height(p+y*reach)-z)*768.;
 float sun=clamp((a-1.7)*.149,0.,1.)+clamp((top-2.5)*.064,0.,.42);
 float sky=clamp((b-2.1)*.142,0.,1.);
 c*=1.-clamp((-min(min(a,b),top)-1.4)*.034,0.,.15);
 vec3 sunlight=vec3(.287,.208,.143);
 if(reach>=4){
  // Carry the local hue into thin violet and silver strands.
  sunlight=mix(sunlight,vec3(.176,.138,.224),smoothstep(.027,.123,c.b-c.g));
  // Ease selected internal depth steps without blurring facial detail.
  if(coat.a>=.998){
   if(east<.999&&abs(east-z)>.009)c=mix(c,texelFetch(base,min(p+x,last),0).rgb,.14);
   if(south<.999&&abs(south-z)>.009)c=mix(c,texelFetch(base,max(p-y,ivec2(0)),0).rgb,.14);
  }
 }
 c+= (vec3(1.0157,.9725,1.008)-c)*(sun*sunlight+sky*vec3(.093,.187,.341));
 result=vec4(c,1.);
}`
const extent=1024,capacity=48
let studio,screen,blocked=false,suspended=false
// The same frame can immediately fall back to the CPU in a webview that
// blocks WebGL, reports low memory or loses its context in the background.
export function studioDevice(){
 if(blocked||suspended)return null
 try{
  if(!screen){
   screen=document.createElement('canvas')
   screen.width=screen.height=extent
   // Restoring invalidates every buffer, shader and texture. Rebuild only
   // on demand on the very same surface and keep the CPU path until then.
   screen.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    suspended=true;studio=null
   })
   screen.addEventListener('webglcontextrestored',()=>{
    suspended=false;studio=null
   })
  }
  studio??=createStudio(screen)
  return studio.failed()?null:studio
 }catch{
  blocked=true
  return null
 }
}
export function stopStudio(){
 if(!suspended&&!studio?.failed())blocked=true
 studio=null
}
function createStudio(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,
  stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<extent||gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)<capacity)throw Error('Studio unsupported')
 const program=(vert,frag)=>{
  const p=gl.createProgram()
  for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,src);gl.compileShader(shader)
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Studio shaders unavailable')
  return p
 }
 const dress=program(vertex,fragment),finish=program(fullscreen,finishing)
 const region=gl.getUniformLocation(dress,'region'),motion=gl.getUniformLocation(dress,'motion')
 const last=gl.getUniformLocation(finish,'last'),reach=gl.getUniformLocation(finish,'reach')
 gl.useProgram(dress);gl.uniform1i(gl.getUniformLocation(dress,'bank'),0)
 gl.useProgram(finish);gl.uniform1i(gl.getUniformLocation(finish,'base'),1);gl.uniform1i(gl.getUniformLocation(finish,'heightMap'),2)
 const fbo=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 function surface(unit,type,attachment){
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D,1,type,extent,extent)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0)
 }
 surface(1,gl.RGBA8,gl.COLOR_ATTACHMENT0)
 surface(2,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Studio target unavailable')
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture())
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,192,192,capacity)
 for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,dir,gl.CLAMP_TO_EDGE)
 for(const mag of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D_ARRAY,mag,gl.LINEAR)
 gl.disable(gl.DITHER);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0)
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 const data=new Float32Array(73728*8),bytes=new Uint32Array(data.buffer)
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(const i of [0,1,2])gl.enableVertexAttribArray(i)
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,12)
 gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,32,28)
 if(gl.getError()!==gl.NO_ERROR)throw Error('Studio allocation failed')
 const bank=wardrobeBank(capacity)
 let current=-1,previous=null,cursor=0,glow=.5,wave=0,X,Y,Z,U,V,I
 function material(map){
  if(previous===map)return current
  previous=map
  const entry=bank.use(map)
  current=entry.slot
  if(entry.stamp===-1){
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,entry.x,entry.y,entry.layer,map.n,map.n,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(map.texels.buffer))
   entry.stamp=map.version||0
  }else if(map.version&&map.version!==entry.stamp){
   // A moving eye or lip dirties only this part of its portrait.
   const [x,y,r,b]=map.window
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,map.n)
   try{
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,entry.x+x,entry.y+y,entry.layer,r-x,b-y,1,gl.RGBA,gl.UNSIGNED_BYTE,
     new Uint8Array(map.texels.buffer,(y*map.n+x)*4))
    entry.stamp=map.version
   }finally{gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)}
  }
  return current
 }
 function begin(x,y,z,u,v,light){
  bank.begin()
  cursor=0;previous=null;current=-1
  X=x;Y=y;Z=z;U=u;V=v;I=light
 }
 function put(i,texture,light,color){
  const n=cursor;cursor+=8
  data[n]=X[i];data[n+1]=Y[i];data[n+2]=Z[i]
  data[n+3]=U[i];data[n+4]=V[i];data[n+5]=light;data[n+6]=texture
  bytes[n+7]=color
 }
 function tri(i,j,k,map,color,shade,smooth){
  const l=map?material(map):-1
  if(map)color=map.features?0xfeffffff:map.fringe?0xfdffffff:0xffffffff
  put(i,l,smooth?I[i]:shade,color)
  put(j,l,smooth?I[j]:shade,color)
  put(k,l,smooth?I[k]:shade,color)
 }
 const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]
 function crystal(x,y,z,rad,size,rgb,t,turn){
  glow=.5+.5*Math.sin(t*.056);wave=.15*Math.sin(t*.034+turn*1.8)
  const color=0xff000000|((rgb&255)<<16)|(rgb&65280)|(rgb>>16)
  for(let i=0;i<corners.length;i+=2){
   const u=corners[i],v=corners[i+1],n=cursor
   data[n]=x+size*u;data[n+1]=y+size*v;data[n+2]=z
   data[n+3]=u;data[n+4]=v;data[n+5]=rad;data[n+6]=-2
   bytes[n+7]=color;cursor+=8
  }
 }
 function render(L,T,width,height,scale){
  if(!cursor||cursor>data.length)throw Error('Studio geometry limit')
  const k=Math.min(1,extent/width,extent/height)
  const w=Math.min(extent,Math.ceil(width*k)),h=Math.min(extent,Math.ceil(height*k))
  gl.bindVertexArray(vao);gl.viewport(0,0,w,h)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.enable(gl.DEPTH_TEST)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.useProgram(dress);gl.uniform4f(region,L,T,width,height);gl.uniform2f(motion,glow,wave)
  gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,cursor)
  gl.drawArrays(gl.TRIANGLES,0,cursor/8)
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST)
  // Canvas 2D filtering can sample a texel just outside this frame's
  // source rectangle. Do not let a larger previous pose bleed into it.
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(finish);gl.uniform2i(last,w-1,h-1)
  gl.uniform1i(reach,Math.ceil(scale*k*.91))
  gl.drawArrays(gl.TRIANGLES,0,3)
  if(gl.isContextLost())throw Error('Studio interrupted')
  return [canvas,0,extent-h,w,h]
 }
 return {failed:()=>gl.isContextLost(),begin,tri,crystal,render}
}
