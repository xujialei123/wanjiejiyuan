// The menu uses the mesh's existing bounds instead of reading pixels back
// from the GPU. Ease the camera before a strike, then follow only as far as
// the weapon needs. A released camera returns to the centre gradually.
export const frameSize={width:606,height:656,foot:570,center:279}
const {abs,sin,cos,min,max,exp,PI}=Math
// Reach behind, reach forward, lateral depth and maximum vertical scale.
// Measured from the complete wind-up and recovery in tests/preview-fit.js.
const reach={
 hammer:[136,200,35,1.88],slash:[117,180,33,2.06],stab:[116,211,33,2.22],
 spark:[111,171,40,2.19],sigil:[110,156,42,2.24],fang:[94,161,29,2.19],shot:[58,164,34,2.22],quarrel:[82,184,34,2.12],
 // Full cloak, evolved weapons, a spell disc above a raised staff and
 // both directions of the two-handed swing. Ease out before contact.
 crush:[168,216,40,1.82],dance:[124,193,35,1.98],
 storm:[136,175,40,1.69],vortex:[150,171,41,1.69],
 pack:[121,163,43,1.73],merge:[126,142,43,1.69],
 drone:[121,186,39,1.98],rail:[149,181,37,1.93],
 ambit:[117,176,36,2.04],snare:[121,184,38,1.96],
 aegis:[123,149,41,2.13],sanctuary:[130,174,37,1.89]
}
const ease=v=>.5-.5*cos(PI*min(1,max(0,v)))
export function previewFrame(){
 let size=2.36,x=frameSize.center,goal=x,k=size,dt=16
 function fit(c,left,top,right,bottom){
  const {width,foot,height}=frameSize,pad=7
  const limit=min(k,(width-2*pad)/(right-left),(foot-pad)/max(1,-top),(height-foot-42)/max(1,bottom))
  size=min(limit,size+(k-size)*(1-exp(-dt/115)))
  // A fast turn can expose the whole weapon in one frame. Reserve enough
  // room inside the pan budget and ease back to the intended scale.
  const pan=min(16,dt*.68)
  const next=x+max(-pan,min(pan,goal-x))
  size=min(size,(x+pan-pad)/max(1,-left),(width-x+pan-pad)/max(1,right))
  x=max(pad-left*size,min(width-pad-right*size,next))
  c.translate(x,foot)
  c.fillStyle='#06102c77';c.beginPath();c.ellipse(0,5,47*size,7.6*size,0,0,2*PI);c.fill()
  c.scale(size,size)
 }
 fit.prepare=(id,t,end,yaw,ms)=>{
  dt=ms
  const [back,forward,depth,ceiling]=reach[id]||reach.slash
  const side=cos(yaw),z=depth*abs(sin(yaw))
  const left=abs(side)*(side<0?forward:back)+z
  const right=abs(side)*(side<0?back:forward)+z
  const target=min(ceiling,(frameSize.width-24)/(left+right))
  const action=ease((t+4.6)/8.3)*ease((end+12-t)/12)
  const center=frameSize.center
  k=2.36+(target-2.36)*action
  const aligned=max(12+left*target,min(frameSize.width-12-right*target,center))
  goal=center+(aligned-center)*action
 }
 return fit
}
