// A full layer carries the 192px portrait or a large studio swatch.
// In the field four independently dyed pieces of cloth share that space.
// A layer in use by this draw may never be evicted before drawArrays.
export function wardrobeBank(capacity){
 const tiles=Array(capacity*4).fill(null),index=new Map()
 let frame=0
 function allocate(map){
  const count=map.n>96?4:1
  if(map.n>192)throw Error('Studio texture too large')
  let at=-1,oldest=frame
  for(let i=0;i<tiles.length;i+=count){
   let age=0
   for(let j=i;j<i+count;j++)age=Math.max(age,tiles[j]?.age||0)
   if(age<oldest){
    at=i;oldest=age
    if(!age)break
   }
  }
  if(at<0)throw Error('Too many studio textures')
  for(let i=at;i<at+count;i++){
   const old=tiles[i]
   if(!old)continue
   tiles.fill(null,old.slot,old.slot+old.count)
   index.delete(old.map)
  }
  const entry={map,slot:at,count,x:(at&1)*96,y:(at&2)*48,layer:at>>2,age:frame,stamp:-1}
  tiles.fill(entry,at,at+count);index.set(map,entry)
  return entry
 }
 return {
  begin(){frame++},
  use(map){
   const entry=index.get(map)||allocate(map)
   entry.age=frame
   return entry
  }
 }
}
