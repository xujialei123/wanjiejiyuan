// Painted albedo for the head surface. Atlas bounds exclude the gutters.
// Cache screen-space mip levels once, never read back the gameplay canvas.
const cells=[
 [0,0,357,344,.65,.56],[363,13,351,332,.64,.57],[723,0,363,359,.68,.57],
 [0,353,358,350,.65,.52],[360,365,364,348,.66,.55],[730,375,356,338,.66,.53],
 [0,720,357,346,.69,.56],[362,718,348,341,.69,.45],[724,724,362,357,.69,.46],
 [0,1086,356,356,.65,.55],[363,1083,360,358,.67,.5],[726,1080,360,360,.68,.49]
]
const slot={blade:0,mage:1,soul:2,tech:3,shade:4,saint:5}
const angles=new Image()
angles.src=new URL('client/media/angles.webp?v=092',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
const atlas=new Image(),masks=new Image(),cache=new Map()
atlas.fetchPriority='high'
masks.fetchPriority='low'
atlas.src=new URL('client/media/faces.webp?v=080b',location.origin+location.pathname.replace(/(?:client\/)?[^/]*$/,'')).href
masks.src=atlas.src.replace('faces.webp','crests.webp')
export const faceReady=atlas.decode().catch(()=>null)
export const ready=Promise.all([atlas.decode(),masks.decode(),angles.decode()]).catch(()=>null)
export function crest(m,index,x,y,size,tilt,depth=0){
 const src=index>=12?atlas:masks
 if(!src.complete||!src.naturalWidth)return false
 const id=-index-1
 let material=cache.get(id)
 if(!material){
  const n=96,cv=document.createElement('canvas');cv.width=cv.height=n
  const c=cv.getContext('2d',{willReadFrequently:true})
  const s=src.naturalWidth/3,j=index%12
  c.imageSmoothingQuality='high'
  c.drawImage(src,j%3*s+1,Math.floor(j/3)*s+1,s-2,s-2,0,0,n,n)
  material={pixels:new Uint32Array(c.getImageData(0,0,n,n).data.buffer),n}
  cache.set(id,material)
 }
 m.face(material,x,y,size,tilt,0,depth)
 return true
}
export function visage(m,r,p){
 if(!atlas.complete||!atlas.naturalWidth||p.citizen&&Math.sin(r.yaw)<-.36)return false
 const i=slot[p.job]??6+p.job,cell=cells[i]
 const depth=Math.sin(r.yaw)
 const view=i<6&&angles.complete&&angles.naturalWidth?(depth>.89?1:depth<-.32?2:0):0
 const n=p.preview?160:p.citizen?48:72,id=view*10000+i*200+n
 let material=cache.get(id)
 if(!material){
  const cv=document.createElement('canvas');cv.width=cv.height=n
  const c=cv.getContext('2d',{willReadFrequently:true})
  c.imageSmoothingQuality='high'
  if(view){
   const j=i+(view-1)*6,d=angles.naturalWidth/3
   const top=[0,5,0,348,349,365,723,728,720,1056,1058,1081][j]
   const bot=[342,345,359,705,722,697,1053,1049,1057,1415,1444,1408][j]
   c.drawImage(angles,j%3*d+1,top*d/362,d-2,(bot-top)*d/362,0,0,n,n)
  }else c.drawImage(atlas,...cell.slice(0,4).map(q=>q*atlas.naturalWidth/1086),0,0,n,n)
  material={pixels:new Uint32Array(c.getImageData(0,0,n,n).data.buffer),n,centered:!!view,eyeX:cell[4],eyeY:cell[5]}
  cache.set(id,material)
 }
 const t=r.clock*.016667,phase=(t+i*.38)%4.37
 const blink=phase<.139?Math.sin(phase*Math.PI/.139):0
 const height=i===7?37:i===6?36:i===3?33.8:32.7
 const nod=(r.gaze||0)+.028*Math.sin(t*2.7+i)+.023*Math.sin(t*1.7)
 m.face(material,r.neck[0],r.neck[1]-3.4,height,nod,blink)
 return true
}
